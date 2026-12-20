// 用本机 LTspice 的官方 MCP（ltspice-mcp-bridge.exe）实机验证 29 类验证测试台：
//   - 通过 MCP 列出工具/资源、确认附着实例（pid/port/版本）；
//   - 每类器件：open_design(.cir) -> start_simulation -> poll is_simulation_running -> get_spice_log；
//   - 解析 .meas 行并与示例参考值比对（容差判定）。
// 运行前需先打开 LTspice（GUI 或由 --headless 启动）；本脚本只读模型/写临时产物。
//
// 用法: node tools/verify-testbenches-mcp.mjs [--out <dir>]
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LtspiceMcpClient } from "./ltspice-mcp.mjs";
import { ModelEngine } from "../qwenwork/canvas/mw749nb404jchhte/react-vite/src/lib/modelEngine.js";
import { testbenchText } from "../qwenwork/canvas/mw749nb404jchhte/react-vite/src/lib/testbench.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const outArg = args.indexOf("--out");
const OUT_DIR = outArg >= 0 && args[outArg + 1] ? path.resolve(args[outArg + 1]) : path.join(ROOT, ".deploy-artifacts", "ltspice-mcp-20261220");

// 关键指标期望（来自 2026-12-20 CLI/实机核对；相对容差 tol）
const EXPECT = {
  Resistor: { v_1ma: [10, 0.01], r_eff: [10000, 0.01] },
  "Capacitor (Ceramic)": { c_eff: [1.000001e-7, 0.02] },
  "Capacitor (Electrolytic)": { c_eff: [1.0000002e-3, 0.02] },
  "Capacitor (Film)": { c_eff: [4.700001e-7, 0.02] },
  Inductor: { v_1a: [0.052, 0.01], rdc: [0.052, 0.01] },
  "Ferrite Bead": { z_100mhz: [599.0, 0.02] },
  "Crystal (XTAL)": { zmin: [50.0, 0.02] },
  "Varistor (MOV)": { i_369v: [0.001, 0.02], i_m369v: [0.001, 0.02], i_710v: [100, 0.02], i_m710v: [100, 0.02] },
  "Thermistor (NTC)": { v_100ua: [1, 0.005], r_eff: [10000, 0.005] },
  "Thermistor (PTC)": { v_100ua: [0.01, 0.005], r_eff: [100, 0.005] },
  "Diode (Signal)": { vf_10ma: [0.694, 0.03] },
  "Diode (Schottky)": { vf_100ma: [0.253, 0.05] },
  "Diode (Zener)": { vz_5ma: [5.3, 0.01] },
  "TVS Diode": { vclamp_1a: [13.69, 0.02], vclamp_31a: [20.17, 0.01] },
  "Rectifier Diode": { vf_1a: [0.898, 0.03] },
  LED: { vf_20ma: [2.174, 0.02] },
  Photodiode: { irev_5v: [2.005e-9, 0.05] },
  "BJT (NPN)": { ic_100ua: [0.0216, 0.05], vbe_100ua: [0.723, 0.03] },
  "BJT (PNP)": { ic_100ua: [0.0185, 0.05], veb_100ua: [0.727, 0.03] },
  "MOSFET (N-Channel)": { vds: [0.0441, 0.05] },
  "MOSFET (P-Channel)": { vds: [-0.118, 0.05] },
  IGBT: { vce_20a: [2.02, 0.05] },
  "SCR / Thyristor": { va_on_10ma: [0.426, 0.05] },
  TRIAC: { vmt2_on_10ma: [0.427, 0.05] },
  "GaN FET": { vds: [0.014, 0.05] },
  "SiC MOSFET": { vds: [0.1305, 0.05] },
  "Op-Amp": { vout_24us: [5.002, 0.01], sr_vperus: [0.6, 0.02] },
  Comparator: { vout_inp1: [-0.00125, 0.1], vout_inp4: [5.00125, 0.01] },
  "LDO Regulator": { vout_3v0: [2.052, 0.01], vout_3v8: [2.851, 0.01], vout_4v4: [3.3007, 0.01], vout_5v0: [3.3009, 0.01] },
};

function parseLogPayload(text) {
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed.text === "string") return parsed.text;
  } catch {
    /* 已是纯文本 */
  }
  return text;
}

function parseMeasurements(log) {
  const out = {};
  for (const rawLine of log.split(/\r?\n/)) {
    const line = rawLine.trim();
    const m = /^([a-z][a-z0-9_]*):\s*(.+)$/i.exec(line);
    if (!m) continue;
    const [, key, rest] = m;
    if (key.toLowerCase() === "options" || key.toLowerCase() === "circuit") continue;
    let value = NaN;
    const complex = /^\(([-+0-9.eE]+),/.exec(rest.split("=").pop() || "");
    if (complex) value = Number(complex[1]);
    else {
      const eq = rest.indexOf("=");
      if (eq >= 0) {
        const tail = rest.slice(eq + 1).trim();
        const num = /^([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/.exec(tail);
        if (num) value = Number(num[1]);
      }
    }
    if (Number.isFinite(value)) out[key.toLowerCase()] = { value, line };
  }
  return out;
}

function logProblems(log) {
  const bad = [];
  for (const rawLine of log.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/syntax error|fatal error|error:|unknown subcircuit|could not open|more than one analysis|timestep too small|singular matrix|floating node|WARNING/i.test(line)) {
      if (/^measurement|^tnom|^temp|^maximum thread/i.test(line)) continue;
      bad.push(line);
    }
  }
  return bad;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const client = new LtspiceMcpClient({ log: () => {} });
  const audit = { startedAt: new Date().toISOString(), outDir: OUT_DIR, mcp: {}, results: [] };
  try {
    const init = await client.connect();
    audit.mcp = {
      protocolVersion: init.protocolVersion,
      serverInfo: init.serverInfo,
      capabilities: init.capabilities,
      tools: [],
      resources: [],
    };
    const tools = await client.listTools();
    audit.mcp.tools = tools.map((t) => ({ name: t.name, description: (t.description || "").slice(0, 160), required: t.inputSchema?.required || [] }));
    const resources = await client.listResources();
    audit.mcp.resources = resources.map((r) => ({ name: r.name, uri: r.uri, description: r.description || "" }));
    const status = await client.callTool("status", {});
    audit.mcp.statusText = status.text;

    let passed = 0;
    let failed = 0;
    for (const items of Object.values(ModelEngine.COMPONENTS)) {
      for (const comp of items) {
        const example = ModelEngine.EXAMPLES[comp];
        const { part_number, manufacturer, ...params } = example;
        const [spice, logs] = ModelEngine.routeGenerate(comp, params, part_number, manufacturer, 3);
        const fileBase = ModelEngine.sanitizeFilename(ModelEngine.sanitizeName(part_number) || "model");
        const result = {
          component: comp,
          partNumber: part_number,
          manufacturer,
          fileBase,
          spice,
          subckt: null,
          logs,
          params,
        };
        const cir = testbenchText(result);
        writeFileSync(path.join(OUT_DIR, `${fileBase}.lib`), spice, "utf8");
        writeFileSync(path.join(OUT_DIR, `${fileBase}.cir`), cir, "utf8");

        const startedAt = Date.now();
        let record = { component: comp, partNumber: part_number, fileBase, ok: false };
        try {
          const run = await client.simulate(path.join(OUT_DIR, `${fileBase}.cir`), { timeoutMs: 60000, pollMs: 200 });
          const logText = parseLogPayload(run.log.text);
          writeFileSync(path.join(OUT_DIR, `${fileBase}.log`), logText, "utf8");
          const meas = parseMeasurements(logText);
          const problems = logProblems(logText);
          const expected = EXPECT[comp] || {};
          const checks = [];
          for (const [key, [target, tol]] of Object.entries(expected)) {
            const got = meas[key]?.value;
            const ok = Number.isFinite(got) && (target === 0 ? Math.abs(got) <= tol : Math.abs(got - target) / Math.abs(target) <= tol);
            checks.push({ key, target, tol, got: Number.isFinite(got) ? got : null, ok });
          }
          const ok = problems.length === 0 && checks.length > 0 && checks.every((c) => c.ok);
          record = {
            ...record,
            ok,
            elapsedMs: Date.now() - startedAt,
            rawLogPath: path.join(OUT_DIR, `${fileBase}.log`),
            measurements: Object.fromEntries(Object.entries(meas).map(([k, v]) => [k, v.value])),
            checks,
            problems,
          };
        } catch (error) {
          record = { ...record, ok: false, error: error.message || String(error), elapsedMs: Date.now() - startedAt };
        }
        if (record.ok) passed++;
        else failed++;
        audit.results.push(record);
        console.log(`${record.ok ? "PASS" : "FAIL"} ${comp} (${part_number}) ${record.elapsedMs}ms${record.ok ? "" : ` ${JSON.stringify(record.error || record.problems || record.checks?.filter((c) => !c.ok))}`}`);
      }
    }

    // MCP 附加能力核对：读波形信息（LM358 瞬态 .raw）
    try {
      const opamp = audit.results.find((r) => r.component === "Op-Amp");
      if (opamp) {
        const rawInfo = await client.callTool("get_raw_info", { path: path.join(OUT_DIR, `${opamp.fileBase}.cir`) });
        audit.mcp.rawInfoSample = rawInfo.text.slice(0, 1200);
      }
    } catch (error) {
      audit.mcp.rawInfoSample = `ERROR: ${error.message || error}`;
    }

    audit.summary = { total: audit.results.length, passed, failed, finishedAt: new Date().toISOString() };
    writeFileSync(path.join(OUT_DIR, "mcp-audit.json"), JSON.stringify(audit, null, 2), "utf8");
    const lines = [
      `LTspice MCP 实测 ${new Date().toISOString()}`,
      `MCP: protocol=${audit.mcp.protocolVersion} server=${JSON.stringify(audit.mcp.serverInfo)} tools=${audit.mcp.tools.length} resources=${audit.mcp.resources.length}`,
      ...audit.results.map((r) => `${r.ok ? "PASS" : "FAIL"} ${r.partNumber} (${r.component}) ` +
        Object.entries(r.measurements || {}).map(([k, v]) => `${k}=${v}`).join(", ") +
        (r.ok ? "" : ` | problems=${JSON.stringify(r.problems || r.error)}`)),
      `TOTAL ${passed}/${audit.results.length} PASS, ${failed} FAIL`,
    ];
    writeFileSync(path.join(OUT_DIR, "summary.txt"), lines.join("\r\n") + "\r\n", "utf8");
    console.log(lines[0]);
    console.log(lines[1]);
    console.log(lines[lines.length - 1]);
    if (failed > 0 || audit.results.length < 29) process.exitCode = 1;
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
