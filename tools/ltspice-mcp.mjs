// 极简 MCP 客户端：通过 ADI 官方 ltspice-mcp-bridge.exe（stdio <-> TCP）驱动本机 LTspice。
// 仅用 Node 内置模块，零依赖；供 tools/verify-testbenches-mcp.mjs 与人工排查使用。
//
// CLI:
//   node tools/ltspice-mcp.mjs tools
//   node tools/ltspice-mcp.mjs status
//   node tools/ltspice-mcp.mjs call <toolName> '<json-args>'
//   node tools/ltspice-mcp.mjs run <design.cir> [timeoutMs]
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const DEFAULT_BRIDGE = "C:/Program Files/ADI/LTspice/ltspice-mcp-bridge.exe";
export const DEFAULT_PROTOCOL = "2025-03-26";

export class LtspiceMcpClient {
  constructor({ bridgePath = process.env.LTSPICE_MCP_BRIDGE || DEFAULT_BRIDGE, args = [], log = () => {} } = {}) {
    this.bridgePath = bridgePath;
    this.args = args;
    this.log = log;
    this.child = null;
    this.buffer = "";
    this.nextId = 1;
    this.pending = new Map();
    this.stderr = "";
  }

  async connect() {
    if (!existsSync(this.bridgePath)) throw new Error(`找不到 LTspice MCP bridge: ${this.bridgePath}`);
    this.child = spawn(this.bridgePath, this.args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    this.child.stdout.on("data", (chunk) => this._onData(chunk));
    this.child.stderr.on("data", (chunk) => {
      const text = chunk.toString("utf8");
      this.stderr += text;
      for (const line of text.split(/\r?\n/)) if (line.trim()) this.log(line.trim());
    });
    this.child.on("exit", (code) => {
      for (const { reject } of this.pending.values())
        reject(new Error(`MCP bridge 已退出 (code=${code})：${this.stderr.slice(-400)}`));
      this.pending.clear();
    });
    const init = await this.request("initialize", {
      protocolVersion: DEFAULT_PROTOCOL,
      capabilities: {},
      clientInfo: { name: "ltspice-model-builder-audit", version: "1.0.0" },
    });
    if (init.error) throw new Error(`initialize 失败：${JSON.stringify(init.error)}`);
    this.serverInfo = init.result?.serverInfo || null;
    this.capabilities = init.result?.capabilities || {};
    this.instructions = init.result?.instructions || "";
    this.notify("notifications/initialized", {});
    return init.result;
  }

  _onData(chunk) {
    this.buffer += chunk.toString("utf8");
    let index;
    while ((index = this.buffer.indexOf("\n")) >= 0) {
      const line = this.buffer.slice(0, index).trim();
      this.buffer = this.buffer.slice(index + 1);
      if (!line) continue;
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        this.log(`[non-json] ${line.slice(0, 200)}`);
        continue;
      }
      if (message.id !== undefined && this.pending.has(message.id)) {
        this.pending.get(message.id).resolve(message);
        this.pending.delete(message.id);
      } else if (message.method === "notifications/tools/list_changed") {
        this.log("[mcp] tools/list_changed");
      }
    }
  }

  _write(message) {
    if (!this.child?.stdin?.writable) throw new Error("MCP bridge 未连接");
    this.child.stdin.write(`${JSON.stringify(message)}\n`);
  }

  notify(method, params = {}) {
    this._write({ jsonrpc: "2.0", method, params });
  }

  request(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      try {
        this._write({ jsonrpc: "2.0", id, method, params });
      } catch (error) {
        this.pending.delete(id);
        reject(error);
      }
    });
  }

  async listTools() {
    const response = await this.request("tools/list", {});
    if (response.error) throw new Error(`tools/list 失败：${JSON.stringify(response.error)}`);
    return response.result?.tools || [];
  }

  async listResources() {
    const response = await this.request("resources/list", {});
    if (response.error) throw new Error(`resources/list 失败：${JSON.stringify(response.error)}`);
    return response.result?.resources || [];
  }

  // 返回 { text, images, raw }；把 MCP content 数组里的 text 项拼起来。
  async callTool(name, args = {}) {
    const response = await this.request("tools/call", { name, arguments: args });
    if (response.error) throw new Error(`tools/call ${name} 失败：${JSON.stringify(response.error)}`);
    const result = response.result || {};
    const texts = (result.content || []).filter((c) => c.type === "text").map((c) => c.text);
    return {
      isError: Boolean(result.isError),
      text: texts.join("\n"),
      images: (result.content || []).filter((c) => c.type === "image"),
      raw: result,
    };
  }

  // 打开网表 -> 启动仿真 -> 轮询结束 -> 读取 SPICE 日志。
  async simulate(designPath, { timeoutMs = 120000, pollMs = 250 } = {}) {
    const abs = path.resolve(designPath);
    const opened = await this.callTool("open_design", { path: abs });
    const start = await this.callTool("start_simulation", { path: abs });
    const startedAt = Date.now();
    let running = true;
    let last = null;
    while (Date.now() - startedAt < timeoutMs) {
      await new Promise((resolve) => setTimeout(resolve, pollMs));
      last = await this.callTool("is_simulation_running", { path: abs });
      const text = last.text.trim().toLowerCase();
      if (text.includes("false") || text.includes('"result": false') || text === "false") {
        running = false;
        break;
      }
    }
    if (running) throw new Error(`仿真超时（${timeoutMs}ms）：${abs}`);
    const log = await this.callTool("get_spice_log", { path: abs });
    return { opened, start, last, log, elapsedMs: Date.now() - startedAt };
  }

  async close() {
    if (!this.child) return;
    try {
      this.child.stdin.end();
    } catch {
      /* 已关闭 */
    }
    this.child.kill();
    this.child = null;
  }
}

export async function withLtspiceMcp(fn, options = {}) {
  const client = new LtspiceMcpClient(options);
  try {
    await client.connect();
    return await fn(client);
  } finally {
    await client.close();
  }
}

async function main() {
  const [command = "help", ...rest] = process.argv.slice(2);
  if (command === "help") {
    console.log("用法: node tools/ltspice-mcp.mjs tools | status | call <tool> '<json>' | run <design.cir> [timeoutMs]");
    return;
  }
  const client = new LtspiceMcpClient({ log: (line) => console.error(line) });
  try {
    const init = await client.connect();
    console.log(`server=${JSON.stringify(client.serverInfo)} protocol=${init.protocolVersion}`);
    if (command === "tools") {
      const tools = await client.listTools();
      for (const tool of tools) console.log(`- ${tool.name}`);
    } else if (command === "resources") {
      for (const r of await client.listResources()) console.log(`- ${r.name} (${r.uri})`);
    } else if (command === "status") {
      console.log((await client.callTool("status", {})).text);
    } else if (command === "call") {
      const [name, json = "{}"] = rest;
      if (!name) throw new Error("缺少 tool 名称");
      const result = await client.callTool(name, JSON.parse(json));
      console.log(result.text);
    } else if (command === "run") {
      const [file, timeout = "120000"] = rest;
      if (!file) throw new Error("缺少 .cir 路径");
      const result = await client.simulate(file, { timeoutMs: Number(timeout) });
      console.log(`--- open ---\n${result.opened.text}\n--- start ---\n${result.start.text}\n--- log ---\n${result.log.text}`);
    } else {
      throw new Error(`未知命令: ${command}`);
    }
  } finally {
    await client.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main().catch((error) => {
    console.error(error.message || error);
    process.exitCode = 1;
  });
}
