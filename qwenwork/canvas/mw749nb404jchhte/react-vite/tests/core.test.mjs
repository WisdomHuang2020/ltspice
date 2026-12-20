// 零依赖测试（Node 22 内置 node:test）：覆盖纯计算内核、理论数值回归、导出产物与契约层。
// 决议里写的是 Vitest；本机未安装且要避免新增依赖，改用内置 runner，用例可直接迁移。
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

import { ModelEngine } from "../src/lib/modelEngine.js";
import { readSubcircuit, symbolText, schematicText, ascBlob, zipBlob } from "../src/lib/exportHelpers.js";
import { crc32 } from "node:zlib";
import { testbenchText } from "../src/lib/testbench.js";
import { templateBackupText, mergeTemplates, MAX_TEMPLATES } from "../src/lib/templateStore.js";
import { VERSION, FEEDBACK_ALLOWED_MIME } from "../src/lib/siteConfig.js";
import { ApiError, getSession } from "../src/api/http.js";

const SRC_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// 向上逐级查找文件：不依赖 tests/ 与仓库根的固定层数
function findUp(file, start) {
  let dir = start;
  for (let i = 0; i < 12; i++) {
    const p = join(dir, file);
    if (existsSync(p)) return p;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(`向上找不到 ${file}`);
}
const gen = (comp, example, level = 3) => {
  const { part_number, manufacturer, ...params } = example;
  return ModelEngine.routeGenerate(comp, params, part_number, manufacturer, level);
};

test("器件目录：29 类器件、参数表与示例覆盖完整", () => {
  const names = Object.values(ModelEngine.COMPONENTS).flat();
  assert.equal(names.length, 29);
  assert.equal(new Set(names).size, names.length, "器件名不应重复");
  for (const name of names) {
    assert.ok(ModelEngine.PARAMS[name], `${name} 缺少参数定义`);
    assert.ok(Object.keys(ModelEngine.PARAMS[name]).length > 0);
  }
});

test("parseSI：遵循 LTspice 语义（M=毫、Meg=兆、F=飞法）并支持 RKM 记法", () => {
  const P = ModelEngine.parseSI;
  const near = (a, b) => assert.ok(Math.abs(a - b) <= Math.abs(b) * 1e-12, `${a} != ${b}`);
  near(P("10k"), 1e4);
  near(P("1Meg"), 1e6);
  near(P("2Meg"), 2e6);
  near(P("2M"), 2e-3); // LTspice: M/m 均为毫
  near(P("4.7m"), 4.7e-3);
  near(P("100F"), 1e-13); // LTspice: F 为飞法，不是法拉
  near(P("100n"), 1e-7);
  near(P("10uF"), 10e-6);
  near(P("3k4"), 3.4e3);
  near(P("4R7"), 4.7);
  near(P("R5"), 0.5);
  near(P("1M5"), 1.5e-3);
  near(P("2Meg2"), 2.2e6);
  near(P("10mil"), 254e-6);
  near(P("1.5e3"), 1500);
});

test("单位歧义提示：大写 M/F 按 LTspice 语义解析并在日志顶部告警", () => {
  const run = (comp, overrides) => {
    const ex = ModelEngine.EXAMPLES[comp];
    const { part_number, manufacturer, ...params } = { ...ex, ...overrides };
    return ModelEngine.routeGenerate(comp, params, part_number, manufacturer, 3);
  };
  const [spM, logM] = run("Resistor", { resistance: "10M" });
  assert.match(spM, /(?:R1 in\+ in-|Rmain 10 2) 10m\b/);
  assert.ok(logM.some((l) => l.startsWith("⚠ 单位提示") && l.includes("M") && l.includes("毫")), "10M 应给出毫提示");
  const [spF, logF] = run("Capacitor (Ceramic)", { cap: "100F", esl: "0", srf: "0" });
  assert.ok(logF.some((l) => l.startsWith("⚠ 单位提示") && l.includes("飞")), "100F 应给出飞法提示");
  assert.ok(spF.includes("100f"), `100F 应生成 100f 等级电容：\n${spF}`);
  const [spMeg, logMeg] = run("Op-Amp", { gbw: "1Meg" });
  assert.ok(!logMeg.some((l) => l.startsWith("⚠ 单位提示")), "1Meg 不应告警");
  assert.ok(logMeg.some((l) => l.includes("GBW = 1.000MHz")), "1Meg 应解析为 1MHz");
});

test("电感 Rser=0：全部示例生成的所有 L 元件均显式关闭默认 1mΩ", () => {
  let lCount = 0;
  for (const [comp, example] of Object.entries(ModelEngine.EXAMPLES)) {
    const { part_number, manufacturer, ...params } = example;
    const [spice] = ModelEngine.routeGenerate(comp, params, part_number, manufacturer, 3);
    const ls = spice.split(/\r?\n/).filter((line) => /^\s*L\S+\s+\S+\s+\S+\s/.test(line));
    for (const line of ls) {
      lCount++;
      assert.match(line, /\sRser=0\b/, `${comp} 的 L 行缺少 Rser=0: ${line}`);
    }
  }
  assert.ok(lCount >= 6, `应至少覆盖 6 类含 L 的示例，实际 ${lCount}`);
});

test("名称与文件名清洗：挡掉路径与非法字符", () => {
  assert.equal(ModelEngine.sanitizeName("  LM358/N  "), "LM358_N");
  assert.equal(ModelEngine.sanitizeFilename("a:b*c?"), "a_b_c_");
  assert.ok(!ModelEngine.sanitizeFilename("../evil").includes("/"));
});

test("生成内核：示例器件能产出 SPICE 文本且带工具头", () => {
  const name = "Resistor";
  const { part_number, manufacturer, ...params } = ModelEngine.EXAMPLES[name];
  const [spice, logs] = ModelEngine.routeGenerate(name, params, part_number, manufacturer, 3);
  assert.ok(spice.length > 100);
  assert.ok(spice.includes(".MODEL") || spice.includes(".SUBCKT"));
  assert.ok(Array.isArray(logs));
  assert.doesNotMatch(spice, /^\* ERROR/);
});

test("导出产物：符号/原理图文本与 .asc 为真 UTF-16LE", async () => {
  const result = {
    partNumber: "LM393", fileBase: "LM393",
    spice: ".SUBCKT LM393 1 2 3\n.ends LM393",
    subckt: { name: "LM393", pins: ["1", "2", "3"] },
  };
  assert.equal(readSubcircuit(result.spice).name, "LM393");
  const sym = symbolText(result);
  assert.match(sym, /PIN/);
  assert.match(sym, /^SYMATTR Prefix X$/m);
  assert.match(sym, /^SYMATTR Value LM393$/m);
  assert.match(sym, /^SYMATTR ModelFile LM393\.lib$/m, "符号应只写基础文件名 ModelFile");
  assert.match(sym, /^[\x20-\x7E\r\n]*$/, ".asy 全文应为可打印 ASCII（Description 不含全角符号）");
  assert.match(schematicText(result), /\.lib/);
  const buf = Buffer.from(await ascBlob(schematicText(result)).arrayBuffer());
  assert.equal(buf[0], 0xff);
  assert.equal(buf[1], 0xfe, ".asc 必须是 UTF-16LE BOM");
  assert.ok(buf.length > 100);
});

test("VERSION 单一来源：siteConfig 与仓库 VERSION 一致", () => {
  const file = readFileSync(findUp("VERSION", SRC_ROOT), "utf8").trim();
  assert.equal(VERSION, file, "改版本要同步 VERSION 与 src/lib/siteConfig.js");
  const pkg = JSON.parse(readFileSync(join(SRC_ROOT, "package.json"), "utf8"));
  assert.equal(pkg.version, file, "改版本要同步 package.json");
});

test("附件白名单与服务端一致", () => {
  assert.equal(FEEDBACK_ALLOWED_MIME.length, 7);
  assert.ok(FEEDBACK_ALLOWED_MIME.includes("image/png"));
  assert.ok(FEEDBACK_ALLOWED_MIME.includes("application/pdf"));
  assert.ok(!FEEDBACK_ALLOWED_MIME.includes("application/zip"));
});

test("请求层：错误响应统一抛 ApiError", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response(
    JSON.stringify({ ok: false, error: "forbidden" }),
    { status: 403, headers: { "content-type": "application/json" } }
  );
  try {
    await assert.rejects(() => getSession(), (e) =>
      e instanceof ApiError && e.status === 403 && e.data.error === "forbidden");
  } finally {
    globalThis.fetch = original;
  }
});

// ─────────────────────────────────────────────────────────────
// 理论数值回归（2026-12-20 全量审查修复项）
// ─────────────────────────────────────────────────────────────

test("数值回归·双向 TVS：背靠背共阴极，Vclamp = BV + Vf + 2·Rs·I", () => {
  const [spice] = gen("TVS Diode", {
    ...ModelEngine.EXAMPLES["TVS Diode"],
    part_number: "SMBJ12CA",
    bidirectional: "Yes",
  });
  // 结构：两只齐纳共阴极（节点 3），不再是反并联
  assert.match(spice, /D1 1 3 SMBJ12CA_DZ/);
  assert.match(spice, /D2 2 3 SMBJ12CA_DZ/);
  assert.doesNotMatch(spice, /D1 1 2 /);
  assert.doesNotMatch(spice, /D2 2 1 /);

  const bv = parseFloat(spice.match(/BV=([0-9.]+)/)[1]);
  const rs = parseFloat(spice.match(/Rs=([0-9.eE+-]+)/)[1]);
  const is = parseFloat(spice.match(/Is=([0-9.eE+-]+)/)[1]);
  const n = 1;
  const vt = 0.02585 * ((25 + 273.15) / 300);
  const vAt = (i) => bv + n * vt * Math.log(i / is) + 2 * rs * i;
  // 标称钳位点（19.9V @ 31.1A）吻合
  assert.ok(Math.abs(vAt(31.1) - 19.9) / 19.9 < 0.01, `Vclamp(31.1A)=${vAt(31.1)}V`);
  // 小电流不应在 ~1V 提前导通（旧反并联模型的病态）
  assert.ok(vAt(1) > bv * 0.9, `1A 时端电压仅 ${vAt(1)}V，疑似仍存在正向早导通`);
});

test("数值回归·MOV：对称幂律行为源，Vnom@1mA 与 Vcl@Icl 两标定点吻合", () => {
  const [spice, movLogs] = gen("Varistor (MOV)", ModelEngine.EXAMPLES["Varistor (MOV)"]);
  assert.doesNotMatch(spice, /^D1 /m);
  // LTspice 中 ^ 是布尔 XOR：网表注释与日志统一改 pow()/** 写法，不再出现 ^
  assert.doesNotMatch(spice, /\^/, "MOV 模型中不应再出现 ^ 记号");
  assert.ok(!movLogs.join("\n").includes("^"), "MOV 日志中不应再出现 ^ 记号");
  const m = spice.match(
    /Bmov 1 2 I=sgn\(V\(1,2\)\)\*([0-9.eE+-]+)\*pow\(abs\(V\(1,2\)\)\/([0-9.eE+-]+),([0-9.eE+-]+)\)/
  );
  assert.ok(m, "缺少幂律行为源 Bmov");
  const iref = parseFloat(m[1]);
  const vcl = parseFloat(m[2]);
  const alpha = parseFloat(m[3]);
  assert.ok(alpha > 1, "alpha 应参与模型");
  const rleak = ModelEngine.parseSI(spice.match(/Rleak 1 2 (\S+)/)[1]);
  const iAt = (v) => iref * Math.pow(v / vcl, alpha) + v / rleak;
  const iNom = iAt(369);
  assert.ok(Math.abs(iNom - 1e-3) / 1e-3 < 0.1, `I(369V)=${iNom}A，应约 1mA`);
  assert.ok(Math.abs(iAt(710) - 100) / 100 < 0.02, `I(710V)=${iAt(710)}A，应约 100A`);
  // 230Vrms 峰值 325V 附近应远小于钳位电流（不再像反并联管那样每半周短路）
  assert.ok(iAt(325) < 2e-3, `I(325V)=${iAt(325)}A，漏电流应在 mA 级`);
  // 正负对称
  assert.match(spice, /sgn\(V\(1,2\)\)\*.*abs\(V\(1,2\)\)/);
});

test("数值回归·运放：压摆率 SR = I_slew / Cp，输出级不再放大", () => {
  const [spice] = gen("Op-Amp", ModelEngine.EXAMPLES["Op-Amp"]);
  assert.doesNotMatch(spice, /^Egain /m, "不应再有增益级把限流钳位放大");
  assert.match(spice, /Rout MID OUT /);
  const b = spice.match(
    /Bgm 0 MID I=min\(max\(([0-9.eE+-]+)\*\(V\([^)]+\)-V\([^)]+\)\),(-?[0-9.eE+-]+)\),(-?[0-9.eE+-]+)\)/
  );
  assert.ok(b, "缺少 Bgm 跨导/限流源");
  const gm = parseFloat(b[1]);
  const iClamp = Math.abs(parseFloat(b[3]));
  const cp = parseFloat(spice.match(/Cp MID 0 ([0-9.eE+-]+)/)[1]);
  const srCalc = iClamp / cp / 1e6; // V/µs
  assert.ok(Math.abs(srCalc - 0.6) / 0.6 < 0.01, `实际 SR=${srCalc}V/µs（标称 0.6）`);
  // 直流开环增益 = gm × Rp = Avol
  const avol = Math.pow(10, 100 / 20);
  assert.ok(Math.abs((gm * 1e6) / avol - 1) < 0.01, "DC 增益应保持 Avol=100dB");
  // 钳位采用 LTspice 理想二极管（不再用极小 N）
  assert.match(spice, /\.MODEL D_CL_\S+ D \(Ron=1u Roff=1G Vfwd=0 Epsilon=1m\)/);
});

test("数值回归·LDO：栅极钳位使 Vdo 真正约束输出", () => {
  const [spice] = gen("LDO Regulator", ModelEngine.EXAMPLES["LDO Regulator"]);
  // 结构：有栅极上下钳位与钳位源
  assert.match(spice, /Vgmax IN 6 DC ([0-9.]+)/);
  assert.match(spice, /DclampL 6 3 DCL_/);
  assert.match(spice, /DclampH 3 IN DCL_/);
  const mdl = spice.match(/\.MODEL PMOS_LDO_\S+ PMOS \(LEVEL=1 VTO=(-?[0-9.]+) KP=([0-9.eE+-]+)(?: LAMBDA=[0-9.]+)?\)/);
  assert.ok(mdl, "缺少 LDO PMOS 模型");
  const vth = Math.abs(parseFloat(mdl[1]));
  const kp = parseFloat(mdl[2]);
  const vdo = 1.1;
  const imax = 1;
  // KP 按满载压差点标定：KP·Vdo²/2 = Imax
  assert.ok(Math.abs((kp * vdo * vdo) / 2 - imax) / imax < 0.02);
  // 钳位源设定值 = Vdo+|Vth|（理想二极管钳位几乎无附加压降）
  const vgmax = parseFloat(spice.match(/Vgmax IN 6 DC ([0-9.]+)/)[1]);
  assert.ok(Math.abs(vgmax - (vdo + vth)) < 0.01, `Vgmax=${vgmax}`);
  assert.ok(Math.abs(vth - vdo / 2) < 1e-6);
  // 调整管含 LAMBDA（避免满载压差边界的饱和区退化/零输出锁死），钳位用 LTspice 理想二极管
  assert.match(spice, /LAMBDA=0\.02/);
  assert.match(spice, /W=100u L=100u/);
  assert.match(spice, /\.MODEL DCL_\S+ D \(Ron=1m Roff=1G Vfwd=0 Epsilon=10m\)/);

  const idAt = (vov, vsd) => (vsd < vov ? kp * (vov * vsd - 0.5 * vsd * vsd) : 0.5 * kp * vov * vov);
  // Vin = Vout + Vdo（4.4V）时刚好能供满载 1A → 压差设计点成立
  assert.ok(Math.abs(idAt(vdo, vdo) - imax) / imax < 0.02);
  // Vin = 3.8V（余量 0.5V < Vdo）时满载电流能力明显不足 → 输出必须跌落到 ~2.7V
  assert.ok(idAt(vdo, 0.5) < 0.8 * imax, "低于压差时不应仍能稳压");
  let vsdDrop = null;
  for (let x = 1e-4; x < 2; x += 1e-4) {
    if (idAt(vdo, x) >= imax) { vsdDrop = x; break; }
  }
  assert.ok(vsdDrop !== null && Math.abs(vsdDrop - vdo) / vdo < 0.03, `跌落压差=${vsdDrop}V`);
  assert.ok(Math.abs(3.8 - vsdDrop - 2.7) < 0.05, "Vin=3.8V 时 Vout 应落到约 2.7V");
});

test("数值回归·电感：高频损耗为并联 Rp，DC 电阻 = DCR", () => {
  const [spice] = gen("Inductor", ModelEngine.EXAMPLES.Inductor);
  assert.doesNotMatch(spice, /^Rac /m, "不应再有固定串联 Rac");
  const dcr = ModelEngine.parseSI(spice.match(/Rdcr \S+ \S+ (\S+)/)[1]);
  assert.ok(Math.abs(dcr - 0.052) < 1e-9, `DCR=${dcr}`);
  const l = ModelEngine.parseSI(spice.match(/Lmain \S+ 2 (\S+)/)[1]);
  const rp = ModelEngine.parseSI(spice.match(/Rp \S+ 2 (\S+)/)[1]);
  assert.ok(rp > 100, "Rp 应为千欧级并联损耗电阻");
  // 直流：Lmain 短路 Rp，串联电阻就是 DCR
  assert.ok(Math.abs(dcr - 0.052) < 1e-9);
  // 796kHz 处 Q = ωL / (DCR + (ωL)²/Rp) = ωL / (ωL/Q标称)
  const wl = 2 * Math.PI * 796e3 * l;
  const q = wl / (dcr + (wl * wl) / rp);
  assert.ok(Math.abs(q - 35) / 35 < 0.02, `796kHz 处 Q=${q}，应≈35`);
});

test("数值回归·电阻：TC 改用 tc= 语法；寄生+TC 并存时不丢失", () => {
  // 仅 TC1
  const [sp1] = gen("Resistor", { part_number: "R_TC", resistance: "10k", tc1: "100", tc2: "0" });
  assert.doesNotMatch(sp1, /\.MODEL .* RES/);
  assert.match(sp1, /R1 in\+ in- 10k tc=1\.000e-4/);
  // 仅 TC2（需保留一阶占位）
  const [sp2] = gen("Resistor", { part_number: "R_TC2", resistance: "10k", tc1: "0", tc2: "50" });
  assert.match(sp2, /tc=0\.000e\+0,5\.000e-5/);
  // 示例同时有 Ls/Cp 与 TC1：TC 必须写进 Rmain 且日志可见
  const [sp3, lg3] = gen("Resistor", ModelEngine.EXAMPLES.Resistor);
  assert.match(sp3, /Rmain 10 2 10k tc=1\.000e-4/);
  assert.ok(lg3.some((l) => l.includes("TC1 = 100")), "日志应包含 TC1 换算结果");
});

test("数值回归·IGBT：日志给出 Vce(sat) 近似误差", () => {
  const [, logs] = gen("IGBT", ModelEngine.EXAMPLES.IGBT);
  assert.ok(logs.some((l) => l.includes("近似复核") && l.includes("%")), "缺少 IGBT 近似误差日志");
});

test("数值回归·比较器：钳位用低阻 LTspice 理想二极管，输出不越出电源轨", () => {
  const [spice] = gen("Comparator", ModelEngine.EXAMPLES.Comparator);
  assert.match(spice, /\.MODEL D_OD_\S+ D \(Ron=1u Roff=1G Vfwd=0 Epsilon=1m\)/);
  assert.doesNotMatch(spice, /N=1\.0000e-02/);
});

// ─────────────────────────────────────────────────────────────
// P3（v2.2.2）：符号细节与一键打包
// ─────────────────────────────────────────────────────────────

test("符号细节：.asy 的 ModelFile 仅基础名，Description 过滤为纯 ASCII", () => {
  const result = {
    partNumber: " LM358 ",
    manufacturer: "德州仪器 — TI",
    fileBase: "LM358",
    subckt: { name: "LM358", pins: ["IN+", "IN-", "VCC", "VEE", "OUT"] },
  };
  const sym = symbolText(result);
  assert.match(sym, /^SYMATTR ModelFile LM358\.lib$/m);
  assert.doesNotMatch(sym, /ModelFile .*[\\/]/, "ModelFile 不能带路径");
  assert.match(sym, /^SYMATTR Description LM358 - TI$/m, "Description 应去掉中文并把破折号换为 ASCII '-'");
  assert.match(sym, /^[\x20-\x7E\r\n]*$/, "整份 .asy 应为纯 ASCII");
});

function readZip(buf) {
  const bytes = new Uint8Array(buf);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50, "缺少 EOCD");
  const count = view.getUint16(bytes.length - 22 + 10, true);
  const cdSize = view.getUint32(bytes.length - 22 + 12, true);
  const cdOffset = view.getUint32(bytes.length - 22 + 16, true);
  assert.equal(cdOffset + cdSize, bytes.length - 22, "中央目录应紧邻 EOCD");
  const entries = [];
  let p = cdOffset;
  for (let i = 0; i < count; i++) {
    assert.equal(view.getUint32(p, true), 0x02014b50, "中央目录签名错误");
    const method = view.getUint16(p + 10, true);
    const crc = view.getUint32(p + 16, true);
    const compSize = view.getUint32(p + 20, true);
    const size = view.getUint32(p + 24, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const localOff = view.getUint32(p + 42, true);
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    assert.equal(method, 0, "应为 store 方式");
    assert.equal(compSize, size);
    assert.equal(view.getUint32(localOff, true), 0x04034b50, "本地头签名错误");
    const lNameLen = view.getUint16(localOff + 26, true);
    const lExtraLen = view.getUint16(localOff + 28, true);
    assert.equal(view.getUint32(localOff + 14, true), crc);
    const start = localOff + 30 + lNameLen + lExtraLen;
    const data = bytes.subarray(start, start + size);
    assert.equal(crc32(data), crc, `${name} CRC32 校验失败`);
    entries.push({ name, data });
    p += 46 + nameLen + extraLen + commentLen;
  }
  assert.equal(p, bytes.length - 22, "中央目录长度应与 EOCD 记录一致");
  return entries;
}

test("一键打包：zip 含 .lib/.asy/.asc/.cir/README，可被标准 ZIP 解析且 CRC 正确", async () => {
  const result = {
    component: "Comparator",
    partNumber: "LM393",
    manufacturer: "TI",
    fileBase: "LM393",
    spice: "* LM393\n.SUBCKT LM393 1 2 3\n.ENDS LM393\n",
    subckt: { name: "LM393", pins: ["1", "2", "3"] },
  };
  const blob = zipBlob(result);
  assert.equal(blob.type, "application/zip");
  const entries = readZip(await blob.arrayBuffer());
  assert.deepEqual(entries.map((e) => e.name), ["LM393.lib", "LM393.asy", "LM393.asc", "LM393.cir", "README.txt"]);
  const get = (name) => entries.find((e) => e.name === name).data;
  const utf8 = new TextDecoder();
  assert.equal(utf8.decode(get("LM393.lib")), result.spice);
  assert.equal(utf8.decode(get("LM393.asy")), symbolText(result));
  const asc = get("LM393.asc");
  assert.equal(asc[0], 0xff);
  assert.equal(asc[1], 0xfe, ".asc 在 zip 内仍为 UTF-16LE BOM");
  assert.equal(new TextDecoder("utf-16le").decode(asc.subarray(2)), schematicText(result).replace(/\r?\n/g, "\r\n"));
  const cir = utf8.decode(get("LM393.cir"));
  assert.match(cir, /^\.lib LM393\.lib$/m, ".cir 应引用同目录基础文件名 .lib");
  assert.match(cir, /\.meas /, ".cir 应包含自动测量 .meas");
  assert.match(cir, /^\.end$/m);
  const readme = utf8.decode(get("README.txt"));
  assert.match(readme, /同一文件夹/);
  assert.match(readme, /LM393\.asy/);
  assert.match(readme, /ModelFile=LM393\.lib/);
  assert.match(readme, /LM393\.cir/);
  assert.match(readme, /-b -Run LM393\.cir/);
  assert.match(readme, /\.meas/);
});

test("一键打包：无子电路模型不含 .asy，README 给出内置符号说明", async () => {
  const result = {
    component: "Resistor",
    partNumber: "R10K",
    fileBase: "R10K",
    spice: "R1 a b 10k\n",
    subckt: null,
  };
  const entries = readZip(await zipBlob(result).arrayBuffer());
  assert.deepEqual(entries.map((e) => e.name), ["R10K.lib", "R10K.asc", "R10K.cir", "README.txt"]);
  const readme = new TextDecoder().decode(entries.find((e) => e.name === "README.txt").data);
  assert.match(readme, /内置符号/);
  assert.match(readme, /无 \.asy/);
  const cir = new TextDecoder().decode(entries.find((e) => e.name === "R10K.cir").data);
  assert.match(cir, /\.lib R10K\.lib/);
  assert.match(cir, /\.meas OP V_1mA/);
});

// ─────────────────────────────────────────────────────────────
// v2.3.0：验证测试台（.cir）与模板备份
// ─────────────────────────────────────────────────────────────

function makeResult(comp, example) {
  const { part_number, manufacturer, ...params } = example;
  const [spice, logs] = ModelEngine.routeGenerate(comp, params, part_number, manufacturer, 3);
  return {
    component: comp,
    partNumber: part_number,
    manufacturer,
    fileBase: ModelEngine.sanitizeFilename(ModelEngine.sanitizeName(part_number) || "model"),
    spice,
    subckt: readSubcircuit(spice),
    logs,
    params,
  };
}

test("验证测试台：29 类示例均可生成 .cir（单分析指令、.meas、相对 .lib、无占位符）", () => {
  let count = 0;
  for (const items of Object.values(ModelEngine.COMPONENTS)) {
    for (const comp of items) {
      const result = makeResult(comp, ModelEngine.EXAMPLES[comp]);
      const cir = testbenchText(result);
      const base = result.fileBase;
      count++;
      assert.ok(cir.startsWith(`* ${base} `), `${comp}: 首行应为 * 标题`);
      assert.match(cir, new RegExp(`^\\.lib ${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.lib$`, "m"), `${comp}: 应引用同名 .lib`);
      assert.match(cir, /^\.end\s*$/m, `${comp}: 缺少 .end`);
      // LTspice 每次只执行一条分析指令（否则报 More than one analysis specified）
      const analyses = cir.split(/\r?\n/).filter((line) => /^\s*\.(op|dc|ac|tran)\b/i.test(line));
      assert.equal(analyses.length, 1, `${comp}: 应恰好一条分析指令，实际 ${analyses.join(" | ")}`);
      assert.ok(cir.split(/\r?\n/).some((line) => /^\s*\.meas\s/i.test(line)), `${comp}: 缺少 .meas 测量`);
      assert.ok(!cir.includes("${"), `${comp}: 存在未替换的占位符`);
      assert.ok(!cir.includes("^"), `${comp}: .cir 注释/指令不应使用 ^（LTspice 中是 XOR）`);
      assert.ok(!/[A-Za-z]:[\\/]/.test(cir), `${comp}: 不应包含绝对路径`);
      assert.ok(!cir.includes(".asy"), `${comp}: 测试台不应依赖符号`);
      count += 0;
    }
  }
  assert.equal(count, 29);
});

test("验证测试台：关键器件覆盖实机核对口径（波形/扫描/温漂/理想钳位）", () => {
  const tb = (comp) => testbenchText(makeResult(comp, ModelEngine.EXAMPLES[comp]));
  const opamp = tb("Op-Amp");
  assert.match(opamp, /PULSE\(-5 5 1u 1n 1n 24u 50u\)/);
  assert.match(opamp, /\.meas TRAN SR_VperUs PARAM 8\/\(T_p4-T_m4\)\/1e6/);
  assert.match(tb("Comparator"), /\.dc Vin 1 4 1/);
  const ldo = tb("LDO Regulator");
  for (const name of ["Vout_3V0", "Vout_3V8", "Vout_4V4", "Vout_5V0"]) assert.match(ldo, new RegExp(`\\.meas DC ${name} `));
  assert.match(tb("Crystal (XTAL)"), /\.ac lin 4001 7\.9995Meg 8\.0005Meg/);
  assert.match(tb("Ferrite Bead"), /\.ac lin 1 100Meg 100Meg/);
  assert.match(tb("Thermistor (NTC)"), /\.temp 25/);
  const tvs = tb("TVS Diode");
  assert.match(tvs, /AT 31\.1/);
  assert.match(tb("Varistor (MOV)"), /abs\(I\(V1\)\) AT 710/);
});

test("模板备份：JSON 往返、校验器件/名称、内容去重与 30 条上限", () => {
  const templates = [
    { id: "a", name: "10k 0402", component: "Resistor", params: { resistance: "10k", tc1: "100" }, partNumber: "RC0402", manufacturer: "Yageo", level: 3, savedAt: 1000 },
  ];
  const backup = templateBackupText(templates);
  const parsed = JSON.parse(backup);
  assert.equal(parsed.format, "ltspice-templates");
  assert.equal(parsed.version, 1);
  assert.match(parsed.exportedAt, /^\d{4}-\d{2}-\d{2}T/);

  // 导入自己的备份：内容相同 → 去重（skipped 计数），不新增
  const same = mergeTemplates(templates, backup, 2000);
  assert.equal(same.added, 0);
  assert.equal(same.skipped, 1);
  assert.equal(same.total, 1);

  // 非法条目跳过；有效内容合并；自定义 id 冲突时重分配
  const incoming = {
    templates: [
      { id: "a", name: "同 id 新内容", component: "Op-Amp", params: { gbw: "1Meg" }, savedAt: 5000 },
      { id: "x", name: "坏器件", component: "Unknown Part", params: {}, savedAt: 6000 },
      { id: "y", name: "   ", component: "Resistor", params: {} },
      { id: "z", name: "非法键", component: "Resistor", params: { "bad key": "1", resistance: 4700 } },
    ],
  };
  const merged = mergeTemplates(templates, incoming, 9000);
  assert.equal(merged.added, 2);
  assert.equal(merged.skipped, 2);
  assert.equal(merged.total, 3);
  const opamp = merged.templates.find((t) => t.component === "Op-Amp");
  assert.ok(opamp && opamp.id !== "a", "同 id 不同内容应重分配 id，不能覆盖现有模板");
  const clean = merged.templates.find((t) => t.name === "非法键");
  assert.deepEqual(clean.params, { resistance: "4700" }, "非法参数键应剔除、数值转字符串");
  assert.equal(clean.level, 3, "level 仅允许 1/3");

  // 超过上限截断
  const many = Array.from({ length: 40 }, (_, i) => ({
    id: `m${i}`, name: `模板 ${i}`, component: "Resistor", params: { resistance: `${i + 1}k` }, savedAt: 10000 + i,
  }));
  const capped = mergeTemplates([], { templates: many }, 20000);
  assert.equal(capped.total, MAX_TEMPLATES);
  assert.equal(capped.templates.length, 30);
  assert.equal(capped.templates[0].name, "模板 39", "保留最新模板");
  assert.equal(capped.added, 40);

  assert.throws(() => mergeTemplates([], { nope: true }), /无效|有效/);
});
