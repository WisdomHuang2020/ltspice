# 验证测试台（.cir）与 LTspice MCP 实测审核（2026-12-20 · v2.3.0）

> 对象：本站 `ModelEngine` 29 类器件生成的模型；新增「验证测试台」导出；
> 工具：本机 LTspice **26.2.1**（Windows）+ 官方 `ltspice-mcp-bridge.exe`（MCP，协议 `2025-03-26`）
> 实测产物：`.deploy-artifacts/ltspice-mcp-20261220/`（29 份 `.cir/.lib/.log/.raw`、`summary.txt`、`mcp-audit.json`）
> 复现：`node tools/verify-testbenches-mcp.mjs`（先打开 LTspice GUI；或 `tools/ltspice-mcp.mjs` 单独调用）
> 结论：**29/29 类测试台经 MCP 在真实 LTspice 26.2.1 中运行并全部通过（0 告警 0 错误）**。

---

## 一、验证测试台（.cir 模板）

每个模型现在多输出一份 `${fileBase}.cir`（纯文本 ASCII/UTF-8 网表），与 `.lib` 同目录即可运行：

- **界面**：输出面板新增「验证 .cir」按钮；「全部打包 (.zip)」自动包含 `<base>.cir`（zip 由 4 文件变为 5 文件，无子电路 4 文件）。
- **结构**：`* 标题/用法注释` → `.lib <base>.lib`（仅基础文件名 → 同目录） → 激励源 + 器件/`X1` → **恰好一条分析指令**（`.op`/`.dc`/`.ac`/`.tran`） → `.meas` 自动测量 → `.end`。
- **测量口径**：直接在 SPICE Output Log 输出 `.meas` 结果行（key: value），与测试台注释的参考值对照；固定偏置是示例条件，可按规格修改。
- **生成的 `.cir` 同时被单测约束**：29 类全覆盖、单分析指令、至少一条 `.meas`、无 `${}` 占位符、无 `^`、无绝对路径、不依赖 `.asy`；关键器件（运放/比较器/LDO/晶体/磁珠/热敏/MOV/TVS）有专项断言。

典型网表（LDO）：

```spice
* AMS1117-3.3 验证测试台 — LDO Regulator
.lib AMS1117-3.3.lib
Vin vin 0 DC 4.4
Iload out 0 DC 1
X1 vin out 0 AMS1117-3.3
.dc Vin 3.0 5.0 0.05
.meas DC Vout_3V0 FIND V(out) AT 3.0
.meas DC Vout_3V8 FIND V(out) AT 3.8
.meas DC Vout_4V4 FIND V(out) AT 4.4
.meas DC Vout_5V0 FIND V(out) AT 5.0
.end
```

### 关于 ADI / LTspice / QSPICE 的吸收

- **ADI/LTspice 官方口径**：`.cir` 网表 + `.meas` 后处理（LTspice 26.2.1 实际行为已核对）；LTspice 每次只执行一条分析指令；`^` 是 XOR（幂用 `**`/`pow()`）；`.options meascplxfmt=polar` 让 AC `mag()` 输出线性幅值而非 dB；`.options plotwinsize=0 numdgt=7` 提高瞬态/测量精度；理想二极管 `D(Ron/Roff/Vfwd/Epsilon)` 属于 LTspice 扩展。
- **QSPICE 可移植性**：`.cir` 是纯网表，标准 SPICE 语法（`R/C/L/D/Q/M/X`、`.op/.dc/.ac/.tran/.meas/.param/.step/.temp`）不依赖 `.asc/.asy` 符号，迁移到 QSPICE 的障碍主要是 LTspice 专有模型（理想二极管参数、B 源语法细节）；本机未安装 QSPICE，**未对 QSPICE 做实机核对**，文档不宣称 QSPICE 已通过。测试台已避免使用原理图专有特性，作为跨仿真器的网表验证入口。

---

## 二、MCP 审核（本机）

1. **发现**：`C:\Program Files\ADI\LTspice\` 下除 `LTspice.exe` 外，还有 `ltspice-mcp-bridge.exe`；LTspice 26.2.1 运行中时生成状态文件 `%LOCALAPPDATA%\LTspice\ltspice-mcp-servers\32976.json`。
2. **桥接器**：`ltspice-mcp-bridge.exe --help` 表明其为 **MCP stdio ↔ TCP 桥**：`--pid N` / `--port N` 附着已有实例，`--headless` 可启动隐藏实例；无参数时自动附着最新运行的 GUI（`--list` 列出 `pid=32976 port=7764 version=26.2.1 mode=gui mcp=2025-03-26`）。
3. **监听面**：`netstat -ano` 显示 `127.0.0.1:7764 LISTENING pid=32976`（仅本机回环，未监听 0.0.0.0）；注册文件 `32976.json` 含 `transport: tcp-jsonrpc`、`mcpVersion: 2025-03-26` 与 36 字符 `token`（**未写入仓库/文档**），桥接器握手时校验 token。
4. **协议与会话**：`initialize` 返回 `protocolVersion=2025-03-26`、`serverInfo.name=ltspice-bridge`、能力 `tools.listChanged`、`resources`；`status` 返回 `state=gui-attached`、`backendPid=32976`，`headlessLaunchAvailable=true`。
5. **工具 19 个**：`list_open_designs`、`open_design`、`get_active_design_path`、`get_spice_log`、`get_design_content`、`get_symbol_content`、`get_schematic_netlist`、`start_simulation`、`is_simulation_running`、`set_design_content`、`bring_to_front`、`get_raw_info`、`read_raw_waveforms`、`export_raw_waveforms`、`list_ltspice_reference_docs`、`get_ltspice_reference`、`status`、`attach`、`start_headless`。
6. **资源 14 份**：`ADI-DESIGN-TOOLS-REFERENCE.md`、`CIRCUIT-ELEMENTS-REFERENCE.md`、`DEVICE-MODELS-GUIDE.md`、`FAQ-AND-TIPS.md`、`LTSPICE-KEYBOARD-SHORTCUTS.md`、`LTSPICE-MENU-REFERENCE.md`、`LTSPICE-QUICKSTART.md`、`MEAS-REFERENCE.md`、`MEASURE-DATABASE-REFERENCE.md`、`SCHEMATIC-REFERENCE.md`、`SIMULATION-COMMANDS-REFERENCE.md`、`SPICE-SYNTAX-REFERENCE.md`、`TROUBLESHOOTING-GUIDE.md`、`WAVEFORM-VIEWER-GUIDE.md`。
7. **波形读取能力**：对 LM358 瞬态输出调用 `get_raw_info` 成功返回 `analysis=Transient Analysis`、`n_points=12519`、`precision=single`、信号列表（`V(in)`、`V(out)`、`V(vcc)`、`V(vee)`、`I(...)`、`Ix(x1:...)` 等），`read_raw_waveforms`/`export_raw_waveforms` 可用。
8. **风险提示**：MCP 附着的是用户正在使用的 GUI 实例——`start_simulation`/`set_design_content` 会操作用户当前窗口；批处理验证建议使用 `--headless` 或独立小工程。本地回环 + token 防护仅限本机同用户；不要将桥接端口暴露到局域网。`open_design` 的路径为后端本机绝对路径。

### 自建只读客户端

`tools/ltspice-mcp.mjs`：零依赖 Node ESM MCP 客户端（stdio 换行分隔 JSON-RPC），封装 `initialize`、`tools/list`、`resources/list`、`tools/call`，以及 `simulate(path)`（open → start → 轮询 `is_simulation_running` → `get_spice_log`）。用法：

```bash
node tools/ltspice-mcp.mjs status
node tools/ltspice-mcp.mjs tools
node tools/ltspice-mcp.mjs call open_design '{"path":"E:/.../x.cir"}'
node tools/ltspice-mcp.mjs run E:/.../x.cir 30000
```

---

## 三、29 类测试台 MCP 实测结果

全部经 MCP `open_design → start_simulation → 轮询 → get_spice_log` 实机运行，逐项与期望值比对（脚本内 `EXPECT` 容差表）；原始日志见 `.deploy-artifacts/ltspice-mcp-20261220/*.log` 与 `mcp-audit.json`。

| # | 器件（示例型号） | 关键 `.meas` 结果 | 判定 |
|---|---|---|---|
| 1 | Resistor（RC0402FR-0710KL） | `v_1ma=10V`、`r_eff=10000Ω` | ✅ |
| 2 | Capacitor (Ceramic) | `c_eff=1.000001e-7 F`（100nF） | ✅ |
| 3 | Capacitor (Electrolytic) | `c_eff=0.0010000002 F`（1mF） | ✅ |
| 4 | Capacitor (Film) | `c_eff=4.700001e-7 F`（470nF） | ✅ |
| 5 | Inductor（LQH32CN100K23L） | `v_1a=0.052V`、`r_dc=0.052Ω`（无附加 1mΩ） | ✅ |
| 6 | Ferrite Bead（BLM21PG601SN1D） | `Z@100MHz=599.01Ω`（目标 600Ω） | ✅ |
| 7 | Crystal（ABM8-8.000MHZ） | `Zmin=49.995Ω`（Rs=50Ω，fs 附近） | ✅ |
| 8 | MOV（V14E275P） | `I(±369V)=1.0000004mA`、`I(±710V)=±99.9999A` | ✅ |
| 9 | NTC（NTCLE100E3103） | `R(25°C)=10000Ω`（`v=1V@100µA`） | ✅ |
| 10 | PTC（PTGL05AS101） | `R(25°C)=100Ω`（`v=0.01V@100µA`） | ✅ |
| 11 | Diode Signal（1N4148） | `Vf@10mA=0.6942V` | ✅ |
| 12 | Diode Schottky（BAT54） | `Vf@100mA=0.2531V` | ✅ |
| 13 | Diode Zener（BZX84C5V1） | `Vz@5mA=5.300V` | ✅ |
| 14 | TVS（SMBJ12A） | `Vclamp@1A=13.691V`、`@31.1A=20.168V` | ✅ |
| 15 | Rectifier（1N4007） | `Vf@1A=0.8977V` | ✅ |
| 16 | LED（HSMG-C190） | `Vf@20mA=2.1743V` | ✅ |
| 17 | Photodiode（VEMD2000X01） | `Irev@−5V=2.005nA` | ✅ |
| 18 | BJT NPN（2N2222A） | `Ic=21.59mA`、`Vbe=0.723V`（Ib=100µA） | ✅ |
| 19 | BJT PNP（2N2907A） | `|Ic|=18.54mA`、`Veb=0.727V` | ✅ |
| 20 | MOSFET N（IRF540N） | `Vds@1A=44.1mV`（Vgs=10V） | ✅ |
| 21 | MOSFET P（IRF9540N） | `Vds@1A=-118.0mV`（Vgs=-10V） | ✅ |
| 22 | IGBT（IRG4PC40W） | `Vce@20A=2.0196V`（Vge=15V） | ✅ |
| 23 | SCR（MCR100-8） | `Va_on@10mA=0.4261V`（Ig=2mA） | ✅ |
| 24 | TRIAC（BTA16-600B） | `Vmt2_on@10mA=0.4272V`（Ig=5mA） | ✅ |
| 25 | GaN FET（GS61008P） | `Vds@2A=14.02mV`（Vgs=6V） | ✅ |
| 26 | SiC MOSFET（C3M0065090D） | `Vds@2A=130.49mV`（Vgs=20V） | ✅ |
| 27 | Op-Amp（LM358） | 跟随器 `SR=0.60016V/µs`、`Vout(24µs)=5.00195V` | ✅ |
| 28 | Comparator（LM393） | `IN+=1V→-1.247mV`、`IN+=4V→5.00125V` | ✅ |
| 29 | LDO（AMS1117-3.3） | `3.0V→2.0520V`、`3.8V→2.8512V`、`4.4V→3.30073V`、`5.0V→3.30089V` | ✅ |

**TOTAL 29/29 PASS，最终日志 0 告警 0 错误**。

---

## 四、实测暴露并修正的问题

| 问题 | 现象 | 处理 |
|---|---|---|
| 多条分析指令 | 磁珠测试台同时写 `.op/.dc/.ac`，LTspice 报 `More than one analysis specified` 并中止 | 按官方限制改为单一 `.ac`（100MHz），DCR 复核写入注释（改 `.op`/DC） |
| AC `mag()` 单位 | 晶体 `.meas AC ... mag(...)` 默认输出 dB 元组 `(33.98dB,0°)`，不是 50Ω 线性值 | 测试台加 `.options meascplxfmt=polar`，得到线性 `49.995` |
| `.step temp` + `.meas OP` | 热敏测试台两个温度步点只输出第一点 | 改为 `.temp 25` + 单点 `.op/.meas`，注释提示改 `.temp` 复核高温/居里点 |
| 悬空节点告警 | 电容/晶体测试台 `.op` 时内部节点浮空（`WARNING: Node x1:10/x1:11 is floating`） | 电容加 1G 泄放电阻、晶体加 1G `Rbleed`（相对主特性 <0.1ppm 影响） |
| 运放测试窗口 | 阶跃脉宽 20µs 时 24µs 采样点已回落，终值读到 3.20V | 脉宽改 24µs（周期 50µs）；终值正确读到 5.00195V（=输入 5V + Vos 2mV） |
| 注释参考值 | IGBT/SCR/TVZ/齐纳等注释与实机值偏差（如 IGBT 20A 处 Vce=2.02V 而非 1.85V） | 按实测更新注释参考值，避免误导用户 |

---

## 五、结论与后续

- 29 类模型 + 29 份 `.cir` 在真实 LTspice 26.2.1 中全部可运行且指标符合；测试台与 `.lib` 基础文件名引用、同目录部署方式有效。
- 测试台是**示例偏置**，用于快速验证模型是否按设计工作；器件进入实际项目仍需结合数据手册与系统条件验证（尤以 IGBT/SCR/TRIAC 简化模型为甚）。
- MCP 审计建议：后续如需批量自动仿真，优先 `--headless`（避免占用用户 GUI），并保留 `tools/verify-testbenches-mcp.mjs` 作为回归入口；升级 LTspice 版本后重跑一遍即可。
