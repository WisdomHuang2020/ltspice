// 导出与代码高亮辅助：迁移自原 workbench-controller 的 .lib / .asy / .asc 生成逻辑。
// 这些函数不修改生成的 SPICE 语句，只负责符号、原理图与语法高亮渲染。
import { ModelEngine } from "./modelEngine.js";
import { testbenchText } from "./testbench.js";

const { sanitizeName, sanitizeComment } = ModelEngine;

const htmlEscapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (character) => htmlEscapes[character]);

export function readSubcircuit(text) {
  const declaration = text.split(/\r?\n/).find((line) => /^\s*\.SUBCKT\s/i.test(line));
  if (!declaration) return null;
  const [name, ...pins] = declaration.trim().split(/\s+/).slice(1);
  return { name, pins };
}

export function symbolLayout(pins) {
  const leftSize = Math.ceil(pins.length / 2);
  const rightSize = pins.length - leftSize;
  const height = Math.max(leftSize, rightSize, 1) * 16 + 16;
  const positions = pins.map((label, index) => {
    const left = index < leftSize;
    const count = left ? leftSize : rightSize;
    const row = left ? index : index - leftSize;
    return {
      label,
      order: index + 1,
      x: left ? -64 : 64,
      y: Math.round(((row - (count - 1) / 2) * 32) / 8) * 8,
      direction: left ? "LEFT" : "RIGHT",
    };
  });
  return { height, positions };
}

// .asy 的 Description 保持纯可打印 ASCII（LTspice 符号文件按 ANSI/ASCII 读写，避免全角破折号/中文乱码）。
function asciiComment(raw) {
  return sanitizeComment(raw)
    .normalize("NFKD")
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/[^\x20-\x7E]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[-\s]+|[-\s]+$/g, "")
    .trim();
}

export function symbolText(result) {
  const { name, pins } = result.subckt;
  const { height, positions } = symbolLayout(pins);
  const base = result.fileBase || sanitizeName(name) || "model";
  const rows = ["Version 4", "SymbolType BLOCK", `RECTANGLE Normal -64 -${height} 64 ${height}`];
  for (const pin of positions) {
    rows.push(`PIN ${pin.x} ${pin.y} ${pin.direction} 8`);
    rows.push(`PINATTR PinName ${pin.label}`);
    rows.push(`PINATTR SpiceOrder ${pin.order}`);
  }
  rows.push(`WINDOW 0 0 -${height + 16} Center 2`);
  rows.push(`WINDOW 3 0 ${height + 16} Center 2`);
  rows.push("SYMATTR Prefix X", `SYMATTR Value ${name}`);
  // LTspice 26.0.0 起自动生成符号的 ModelFile 只写基础文件名（不写绝对路径），与同目录 .lib 一起分发。
  rows.push(`SYMATTR ModelFile ${base}.lib`);
  const description = [result.partNumber, result.manufacturer]
    .map(asciiComment)
    .filter(Boolean)
    .join(" - ");
  if (description) rows.push(`SYMATTR Description ${description}`);
  return rows.join("\n") + "\n";
}

function builtinSymbol(component) {
  const symbols = {
    Resistor: "res（或 res2）",
    "BJT (NPN)": "npn",
    "BJT (PNP)": "pnp",
    "MOSFET (N-Channel)": "nmos",
    "MOSFET (P-Channel)": "pmos",
  };
  return symbols[component] || (component === "LED" ? "LED" : "diode");
}

export function schematicText(result) {
  const rows = ["Version 4", "SHEET 1 880 680"];
  const base = result.fileBase;
  if (result.subckt) {
    const { name, pins } = result.subckt;
    const { height, positions } = symbolLayout(pins);
    const origin = { x: 320, y: 320 };
    rows.push(`SYMBOL ${base} ${origin.x} ${origin.y} R0`);
    rows.push("SYMATTR InstName X1", `SYMATTR Value ${name}`);
    for (const pin of positions)
      rows.push(`FLAG ${origin.x + pin.x} ${origin.y + pin.y} ${pin.label}`);
    rows.push(`TEXT 40 40 Left 2 !.lib "${base}.lib"`);
    rows.push(
      `TEXT 40 ${
        origin.y + height + 96
      } Left 2 ;请将 ${base}.lib、${base}.asy 与本 .asc 文件保存在同一文件夹。`
    );
    rows.push(
      `TEXT 40 ${origin.y + height + 112} Left 2 ;引脚网络标签（${pins.join(
        ", "
      )}）为占位名称，请按实际电路重命名或连接。`
    );
  } else {
    rows.push(`TEXT 40 40 Left 2 !.lib "${base}.lib"`);
    rows.push(
      "TEXT 40 72 Left 2 ;此输出未生成自定义子电路符号；请参照 .lib 中的模型类型及使用示例。"
    );
    rows.push(
      `TEXT 40 88 Left 2 ;可放置 LTspice 内置的 "${builtinSymbol(
        result.component
      )}" 符号，再按模型说明设置其属性。`
    );
    rows.push(
      `TEXT 40 104 Left 2 ;右击并选择新模型（Pick New Model），或将值（Value）设置为 "${
        sanitizeName(result.partNumber) || "在 .lib 文件中显示的模型名称"
      }".`
    );
  }
  return rows.join("\n") + "\n";
}

function ascBytes(text) {
  const normalized = text.replace(/\r\n|\r|\n/g, "\r\n");
  // LTspice 靠 UTF-16LE BOM（字节 FF FE）识别 .asc；缺 BOM 时会被当成 ANSI 读成乱码。
  // 产物级测试断言这两个字节，防止以后改导出逻辑又把它弄丢。
  const bytes = new Uint8Array(normalized.length * 2 + 2);
  bytes[0] = 0xff;
  bytes[1] = 0xfe;
  const view = new DataView(bytes.buffer);
  for (let index = 0; index < normalized.length; index++)
    view.setUint16(index * 2 + 2, normalized.charCodeAt(index), true);
  return bytes;
}

export function ascBlob(text) {
  return new Blob([ascBytes(text)], { type: "text/plain;charset=utf-16le" });
}

export function highlightedCode(text) {
  return text
    .split("\n")
    .map((line) => {
      if (line.trimStart().startsWith("*"))
        return `<span class="sp-comment">${escapeHtml(line)}</span>`;
      const directive = line.match(/^(\s*)(\.SUBCKT|\.ENDS|\.MODEL|\.PARAM|\.END)(\s+)/i);
      if (!directive) return `<span class="sp-plain">${escapeHtml(line)}</span>`;
      return `${escapeHtml(directive[1])}<span class="sp-keyword">${escapeHtml(
        directive[2]
      )}</span>${escapeHtml(directive[3] + line.slice(directive[0].length))}`;
    })
    .join("\n");
}

// ---- 零依赖 ZIP（store 存储，不压缩）----
// 仅打包 3~4 个小文本文件，store 方式无需任何第三方库，Windows 资源管理器/7-Zip/macOS 归档工具均原生支持。
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function dosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  return {
    time:
      ((date.getHours() & 0x1f) << 11) |
      ((date.getMinutes() & 0x3f) << 5) |
      ((date.getSeconds() >> 1) & 0x1f),
    date: (((year - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0x0f) << 5) | (date.getDate() & 0x1f),
  };
}

function buildZipBytes(entries) {
  const encoder = new TextEncoder();
  const parts = [];
  const central = [];
  const { time, date } = dosDateTime();
  const flags = 0x0800; // 文件名 UTF-8
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data =
      entry.data instanceof Uint8Array ? entry.data : encoder.encode(String(entry.data ?? ""));
    const crc = crc32(data);

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, flags, true);
    lv.setUint16(8, 0, true); // store
    lv.setUint16(10, time, true);
    lv.setUint16(12, date, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    parts.push(local, data);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, flags, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, time, true);
    cv.setUint16(14, date, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);
    central.push(cd);
    offset += local.length + data.length;
  }

  const centralSize = central.reduce((n, c) => n + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const out = new Uint8Array(offset + centralSize + 22);
  let p = 0;
  for (const part of parts) {
    out.set(part, p);
    p += part.length;
  }
  for (const c of central) {
    out.set(c, p);
    p += c.length;
  }
  out.set(eocd, p);
  return out;
}

function readmeText(result) {
  const base = result.fileBase;
  const hasSubckt = Boolean(result.subckt);
  return [
    `LTspice 模型包 — ${base}`,
    `器件: ${result.component || "未指定"}${result.partNumber ? ` / ${result.partNumber}` : ""}`,
    "",
    "包含文件:",
    `  ${base}.lib    SPICE 模型 / 子电路定义`,
    hasSubckt
      ? `  ${base}.asy    对应符号（Prefix X，Value=${result.subckt.name}，ModelFile=${base}.lib）`
      : "  （无 .asy：此模型使用 LTspice 内置符号，详见 .asc 内说明）",
    `  ${base}.asc    示例原理图（UTF-16LE，含 .lib "${base}.lib" 指令）`,
    `  ${base}.cir    验证测试台（纯文本：激励源 + 分析指令 + .meas 指标，自动核对模型）`,
    "  README.txt    本说明",
    "",
    "使用步骤:",
    "  1. 将压缩包内全部文件解压到同一文件夹，保持文件名不变；符号 ModelFile、.asc 与 .cir 均按基础文件名引用 .lib。",
    `  2. 用 LTspice 打开 ${base}.asc 运行仿真；若提示找不到模型，请确认 .lib 与 .asc 位于同一目录。`,
    hasSubckt
      ? `  3. 在空白原理图中放置：按 F2 选择符号 ${base}（来自 ${base}.asy），或放置 X 器件并将 Value 设为 ${result.subckt.name}。`
      : "  3. 在空白原理图中放置 .asc 说明的内置符号，并将其 Value 设为 .lib 中的模型名。",
    `  4. 验证模型：用 LTspice 打开 ${base}.cir 按 Run（或命令行 LTspice.exe -b -Run ${base}.cir），`,
    "     在 SPICE Output Log 查看 .meas 行并与注释中的参考值对照；测试条件为示例，可按规格修改。",
    "  注意: LTspice 中 M/m=毫、Meg=兆、F=飞法（不是法拉）；数值后缀大小写不敏感但语义如上。",
  ].join("\r\n") + "\r\n";
}

// 打包内容：.lib +（有子电路时）.asy + .asc + .cir 验证测试台 + README.txt；全部为同目录平铺文件。
export function packageFiles(result) {
  const base = result.fileBase;
  const files = [{ name: `${base}.lib`, text: result.spice }];
  if (result.subckt) files.push({ name: `${base}.asy`, text: symbolText(result) });
  files.push({ name: `${base}.asc`, bytes: ascBytes(schematicText(result)) });
  files.push({ name: `${base}.cir`, text: testbenchText(result) });
  files.push({ name: "README.txt", text: readmeText(result) });
  return files;
}

export function zipBlob(result) {
  const entries = packageFiles(result).map((f) => ({
    name: f.name,
    data: f.bytes ?? new TextEncoder().encode(f.text),
  }));
  return new Blob([buildZipBytes(entries)], { type: "application/zip" });
}

// 触发浏览器下载；asc 使用 UTF-16LE 以兼容 LTspice，zip 一次打包全部产物。
export function downloadFile(result, extension) {
  const render = {
    lib: () => new Blob([result.spice], { type: "text/plain" }),
    asy: () => new Blob([symbolText(result)], { type: "text/plain" }),
    asc: () => ascBlob(schematicText(result)),
    cir: () => new Blob([testbenchText(result)], { type: "text/plain;charset=utf-8" }),
    zip: () => zipBlob(result),
  };
  if (!render[extension]) throw new Error(`不支持的导出类型：${extension}`);
  const blob = render[extension]();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${result.fileBase}.${extension}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
