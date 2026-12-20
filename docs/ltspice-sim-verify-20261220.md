# LTspice 26.2.1 实机仿真核对记录（2026-12-20）

> 工具：`C:/Program Files/ADI/LTspice/LTspice.exe`（LTspice 26.2.1 for Windows，命令行 `-b -Run` 批处理）
> 对象：本站 `ModelEngine` 生成的模型网表（v2.2.1）＋ 自建测试台
> 原始输出：`.deploy-artifacts/ltspice-sim-verify-20261220.txt`
> 结论：**9 类网表全部通过，最终日志 0 告警 0 错误**；核对中发现并修复 LDO 满载锁死（v2.2.0 缺陷）与钳位二极管 N 过小告警。

## 一、测试台与结果

| # | 器件/模型 | 测试台（.cir 摘要） | 实测结果 | 判定 |
|---|---|---|---|---|
| 1 | 电感 LQH32CN100K23L | 1A 直流源 → 子电路，`.op` 测端压 | V=0.052V → **DCR=52mΩ**（无附加 1mΩ） | ✅ |
| 2 | 电阻 TC（子电路 `Rmain tc=1e-4`） | 1mA 激励，`.temp 27` / `.temp 127` | 10.0V → 10k@27°C；10.1V → 10.1k@127°C（+1%） | ✅ |
| 2b | 电阻直接语法 `R 10k tc=1e-4` | 同上 | 127°C 时 10.1V | ✅ 语法有效 |
| 3 | 双向 TVS SMBJ12CA | 电流源 `.dc -35…35A`，`.meas V(1)` | ±1A：±14.4952V；±31A：±20.1553V；正负对称 | ✅ |
| 4 | MOV V14E275P | 电压源 `.dc -800…800V`，`.meas I(V1)` | 369V→1.0000mA；+710V→−100.000A；−710V→+100.000A | ✅ |
| 5 | 运放 LM358 跟随器 | ±5V 阶跃（1ns 沿），`.tran 0 25u 0 2n`，`.meas` −4V→+4V 时间 | SR=8/Δt=**0.5974V/µs**（标称 0.6，−0.4%）；终值 4.997V | ✅ |
| 5b | 运放开环饱和（±15V 供电） | 0.1V 差模，`.op` | +15.00025V / −15.00025V（钳位在轨内 ~0.25mV） | ✅ |
| 6 | LDO AMS1117-3.3，1A 负载 | `.dc Vin 3.0…5.0 0.05` | 4.4V→**3.30073V**；5.0V→3.30089V；3.8V→2.85125V；3.0V→2.05197V | ✅ |
| 7 | 比较器 LM393（开漏近似） | `Vcc=5V`，INN=2.5V，`.dc INP 0…5V`，10k 负载 | INP=1V→−1.247mV；INP=4V→5.00125V（0/5V 轨内 ~1.3mV） | ✅ |
| 8 | 输入解析（构建产物，无头 Chrome） | 界面输入 `3k4`→`R1 in+ in- 3.4k`；`10M`→`10m` 且日志出现「⚠ 单位提示」 | 通过 | ✅ |

## 二、核对中发现并修复的问题

1. **LDO 满载锁死（v2.2.0 遗漏）**：v2.2.0 模型在 1A 负载、Vin=4.4V 时仿真输出 **0.1718V**（应有 3.3V）。
   原因：栅极钳位把 Vsg 限在 Vdo+|Vth|（1.65V），在压差边界饱和区 M1 电流恰好 =1A；无沟道长度调制时
   饱和电流与 Vsd 无关，低输出电压也成为平衡点，且钳位二极管微导通压降使有效 Vov 略低于 Vdo。
   修复：PMOS 加 `LAMBDA=0.02`（饱和电流随 Vsd 微增，提供启动/恢复余量），`Vgmax` 改 `Vdo+|Vth|`
   （理想二极管钳位无 30mV 压降补偿），W/L 由 1u/1u 改 100u/100u（同比值，消除尺寸告警）。修复后结果见上表。
2. **钳位二极管 N 过小告警**：v2.2.0 用 `D(Is=... N=1e-3/0.05/0.01)` 近似理想钳位，LTspice 26.2.1 报
   “Emission coefficient … too small, this might lead to numerical problems”。改为 LTspice 理想二极管
   `D(Ron/Roff/Vfwd/Epsilon)`（运放/比较器 `Ron=1u Roff=1G Vfwd=0 Epsilon=1m`；LDO `Ron=1m Roff=1G Epsilon=10m`），
   告警全部消失；运放/比较器输出钳位精度 ~mV（见上表）。

## 三、复现方式

```bash
# 将 ModelEngine 生成的网表 .SUBCKT/.MODEL 写入 cir，再加测试台：
"/c/Program Files/ADI/LTspice/LTspice.exe" -b -Run test.cir
# 结果在 test.log（.meas 数值）；Windows 下也可用 C:/Program Files/ADI/LTspice/LTspice.exe
```

要点：`.meas` 名不能含非法字符；比较器/运放测试台不要用裸数字当节点名（如 `2.5`），用独立电压源命名节点；
`.op` 内层级节点名不要用 `X1:2` 形式（可展开子电路调试）；LTspice CLI 即使成功退出码也可能非 0，成功以 `.log` 是否生成结果为准。


## 四、后续：验证测试台模板与 MCP 实测（v2.3.0）

- 上述核对电路已模板化为 29 类器件各自的 `.cir` 验证测试台（`src/lib/testbench.js`），随 zip 与「验证 .cir」按钮导出；用户本地一键运行即可看到 `.meas` 指标。
- 2026-12-20 用官方 LTspice MCP（`ltspice-mcp-bridge.exe`，附着 LTspice 26.2.1 GUI）经 `open_design/start_simulation/get_spice_log` 实机重跑全部 29 类测试台：29/29 PASS、0 告警 0 错误。详见 `docs/ltspice-mcp-audit-20261220.md`。
- 实测中与本文档口径的差异：单向 TVS SMBJ12A 实测 1A→13.69V、31.1A→20.17V（本文 §一 的双向 ±14.495V/±20.155V 为双向配置）；运放跟随器 24µs 终值 5.00195V（含 Vos=2mV），SR=0.6002V/µs 与 §一一致。
