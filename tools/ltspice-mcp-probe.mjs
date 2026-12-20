import { spawn } from "node:child_process";
const exe = process.env.LTSPICE_MCP_BRIDGE || "C:/Program Files/ADI/LTspice/ltspice-mcp-bridge.exe";
const child = spawn(exe, [], { stdio: ["pipe", "pipe", "pipe"] });
let buf = "";
const pending = new Map();
let nextId = 1;
child.stdout.on("data", (d) => {
  buf += d.toString("utf8");
  let idx;
  while ((idx = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, idx).trim();
    buf = buf.slice(idx + 1);
    if (!line) continue;
    try {
      const msg = JSON.parse(line);
      if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    } catch { process.stderr.write("NONJSON: " + line.slice(0, 200) + "\n"); }
  }
});
child.stderr.on("data", (d) => process.stderr.write("[bridge] " + d.toString()));
function send(method, params, isNotification = false) {
  const msg = isNotification ? { jsonrpc: "2.0", method, params } : { jsonrpc: "2.0", id: nextId++, method, params };
  child.stdin.write(JSON.stringify(msg) + "\n");
  if (isNotification) return Promise.resolve(null);
  return new Promise((resolve) => pending.set(msg.id, resolve));
}
const init = await send("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "ltspice-mcp-audit", version: "1.0.0" } });
console.log("INIT:", JSON.stringify(init).slice(0, 1200));
await send("notifications/initialized", {}, true);
const tools = await send("tools/list", {});
const list = tools.result?.tools || [];
console.log("TOOLS:", list.length);
for (const t of list) {
  const props = t.inputSchema?.properties ? Object.keys(t.inputSchema.properties).join(",") : "";
  console.log("-", t.name, "| req:", (t.inputSchema?.required || []).join(","), "| props:", props.slice(0, 220));
}
const resources = await send("resources/list", {});
console.log("RESOURCES:", JSON.stringify(resources.result || resources.error || {}).slice(0, 600));
child.kill();
process.exit(0);
