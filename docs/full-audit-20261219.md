# LTspice 模型构建器 全量审查报告

- 站点：https://www.spice.wx-seastar.cn/ （源码 `qwenwork/canvas/mw749nb404jchhte/react-vite`，发布产物 `site/`）
- 版本：2.1.1（`VERSION` / `package.json` / `src/lib/siteConfig.js` 三处一致）
- 审查日期：2026-12-19
- 审查范围：源码（29 类器件生成器、导出层、请求层、React 组件、测试）、生成产物、理论公式依据、部署脚本与文档一致性
- 方法：逐行静态审查 + 生成 29 类器件示例输出（Level 1/3 变体）逐条比对 + 用脚本按 SPICE 器件方程做解析/数值复核 + 对每条公式用独立公开资料交叉核对
- 限制：本机当时没有 LTspice / ngspice，**未做 SPICE 实机仿真**；所有量化结论来自对方程的解析求解与数值求解（脚本已实际执行），语法类结论需在 LTspice 24.x 实机确认后关闭。（2026-12-20 更新：本机已装 LTspice 26.2.1 并完成 9 类网表实机核对，见文末「附二」）

---

## 1. 结论摘要

| 级别 | 编号 | 对象 | 问题一句话 | 结论 |
|---|---|---|---|---|
| P0 | TH-01 | 双向 TVS 二极管 | 用「反并联稳压管」实现，正向 1A 即 1.05V 导通，钳位特性完全错误 | 不可用于钳位仿真，必须改拓扑 |
| P0 | TH-02 | 压敏电阻 MOV | 同样是反并联稳压管，正常 230V 交流下每半周都经正向二极管 ~1V 短路；幂律 `I=k·V^α` 未实现（alpha 只打日志） | 模型失效，必须改行为源/背靠背结构 |
| P0 | TH-03 | 运放 Op-Amp | 限流钳位放在增益级之前，输出压摆率被 `avol/1000` 放大：示例标称 0.6V/µs，实际 60V/µs（100×） | 与标称严重不符，必须修 |
| P1 | TH-04 | LDO 稳压器 | 压差 Vdo 没有真正约束输出；Vin 低于 Vout+Vdo 时仍强行稳压，误差放大器输出（栅极）节点无钳位，可摆到 −1138V（示例 Vin=3.0V） | 压差特性未建模，物理不可接受，必须修 |
| P1 | TH-05 | 电阻（仅 TC 分支） | 输出 `.MODEL name RES (R=1 TC1=... TC2=...)` 以及 `R1 in+ in- name 10k`，LTspice 电阻标准语法为 `Rxxx n1 n2 <value> [tc=tc1,tc2]`；`.model R` 在新版有解析回归报告 | 语法风险，改用 `tc=` 或 `R={...}` 表达式并实机验证 |
| P1 | TH-06 | 电阻（同时有 Ls/Cp 与 TC） | 示例里 `ls=1n, cp=0.1p, tc1=100` 走寄生子电路分支，TC1/TC2 被静默丢弃，日志也不提示 | 信息丢失，需合并或至少明确告警 |
| P2 | TH-07 | 电感 | `Rac = ωL/Q` 作为固定串联电阻叠加在 DCR 后：示例 DC 串联电阻 1.482Ω = DCR 的 28.5 倍；在 796kHz 处 Q=33.8 而非 35（DCR 重复计入约 3.6%） | 频率相关损耗被建模成固定电阻；建议改为并联 Rp=Q·ωL 或行为 R(f) |
| P2 | TH-08 | IGBT | KP 用 `2Ic/(Vce_sat·(Vge−Vth))`，子电路含 Vsat=Vce/2；示例在 Vce=1.85V 时约 19.0A（目标 20A），20A 对应 Vce≈1.90V（+2.7%） | 可接受的工程近似，建议在日志标注误差 |
| P2 | ENG-01 | 外部工具残留 | 6 个组件仍透传 `qoderProps` / `data-qoder-id` / `data-qoder-source`，构建产物 JS 中仍有 qoder 字符串；存在死文件 `src/qoder-design-runtime.jsx`、`canvas-design.html`、`public/canvas-selection-bridge.js`、`dist/canvas-selection-bridge.js` | 清洁度问题，建议清理后重建 |
| P2 | ENG-02 | 测试 | `tests/core.test.mjs` 仅冒烟（生成不报错），没有断言任何理论数值；`VERSION` 用 5 层 `../` 相对路径读取，目录层级一变即断 | 建议补数值回归测试并改为稳定路径 |
| — | 通过项 | 见 §4 | Shockley/Is 推导、MOSFET KP 与 Ciss/Coss/Crss、晶体 BVD、磁珠并联 R-L、SCR 双晶体管、IGBT 电容映射、NTC 热敏电阻、比较器极点量纲复核 | 通过 |

**总体判定**：作为教学/选型估算工具可用；**浪涌保护类（双向 TVS、MOV）与运放压摆率、LDO 压差四类模型在关键特性上与数据手册/理论不符，不能直接用于定量仿真**。建议先修 P0/P1，再重新构建发布。

---

## 2. 理论核对明细

### TH-01 双向 TVS：反并联 ≠ 双向钳位（P0）

- 代码位置：`src/lib/modelEngine.js` `genDiode()`（1288 行起），分支 `dtype === "TVS Diode" && p.bidirectional === "Yes"`（1358–1366 行）
- 当前生成结构：

```
.SUBCKT <name> 1 2
D1 1 2 <name>_DZ
D2 2 1 <name>_DZ
.ENDS
```

- 理论口径：双向 TVS 是两个稳压/雪崩结**背靠背（共阴极串联或共阳极串联）**，任一极性下都是一个结反向击穿、另一个结正向导通，因此钳位电压 ≈ BV + Vf；正常工作时只有微安级漏电。多方来源一致：Littelfuse/TDK/Vishay 的 TVS 原理与选型资料、Altair PSIM 社区、Electronics StackExchange 关于 bidirectional TVS 的建模讨论。
- 量化复核（示例 SMBJ12A 双向变体：BV=13.3V，Vclamp=19.9V @31.1A，Rs=(19.9−13.3)/31.1=0.212Ω，Is=1e-14，N=1）：
  - 正极性 +1A：D2 正向导通，V = nVt·ln(I/Is) + Rs·I = 0.833 + 0.212 = **1.05V**（而不是 13.3V 以上才开始钳位）
  - 正极性 +31.1A：V ≈ 0.922 + 0.212×31.1 = **7.5V**（标称 19.9V）
  - 负极性完全对称，同样在 ~1V 就导通
- 结论：模型在任何工作电压下都相当于一个 ~1V 的双向二极管，保护区变成短路/削波器，**不能用于钳位与浪涌仿真**。源码注释本身也承认「不能保证正负 BV 钳位」，但当前仍直接输出该结构，属于已知缺陷未修。
- 修复建议：改为共阴极背靠背结构：

```
D1 1 3 <name>_DZ
D2 2 3 <name>_DZ
```

  并按 `BV ≈ Vclamp − Vf` 校准（或直接以两管串联击穿电压对应手册 Vclamp），Rs 仍按 `(Vclamp − BV)/Iclamp` 分摊处理；补测试：+1A 时 |V| 应接近 Vclamp 量级而非 1V。

### TH-02 压敏电阻 MOV：反并联稳压管 + 幂律缺失（P0）

- 代码位置：`genVaristor()`（1726–1769 行）
- 当前生成结构：`D1 1 2 DZENER_<name>` / `D2 2 1 DZENER_<name>`，`BV = 0.85×Vnom`，`IBV = 1mA`，`Rs = (Vcl − Vnom)/Icl`
- 理论口径：MOV 的 I-V 为非线性幂律 `I = k·|V|^α`（α 典型 20–60，ZnO 压敏电阻），箝位电压随电流近似 `V = Vref·(I/Iref)^(1/α)`；工程上可用行为电流源或分段/查表实现。来源：TDK SIOV「压敏电阻方程概述」、IEC 61051 相关技术资料、NIST/学术论文对 ZnO varistor 幂律拟合的公开表述。
- 量化复核（示例 V14E275P：Vnom=369V，Vcl=710V，Icl=100A，alpha=40）：
  - Rs = (710−369)/100 = 3.41Ω，BV = 313.65V
  - 正极性 +1A：正向二极管导通 → **4.24V**；+100A → 0.92 + 341 = **342V**
  - 若把它并到 230Vrms（峰值 325V）交流线上：正半周超过 1V 后即由 D2 正向导通，模型等效为 ~1–4V 钳位，**完全偏离实际**（真实 MOV 在 325V 峰值下仅漏微安~毫安级，约 710V 才大电流导通）
  - `alpha=40` 仅写入日志（1736–1738 行明确写 "reference only — not used"），没有参与任何计算
- 结论：与 TVS 同源的结构性错误，且更严重（持续导通）。必须重做。
- 修复建议：
  - 首选行为模型：`B1 1 2 I = sgn(V(1,2)) * k * pow(abs(V(1,2)), alpha)`，由 Vnom@1mA、Vcl@Icl 两点标定 `k` 与 `alpha`（或直接采用手册给的 α），并联电容 C；
  - 或至少改为背靠背稳压管串（共阴极）并按 Vcl 校准 BV、Rs，同时在日志/输出头标注「近似，仅小信号」；
  - 补测试：1mA 时电压接近 Vnom，100A 时电压接近 Vcl。

### TH-03 运放 Op-Amp：压摆率被增益级放大 100 倍（P0）

- 代码位置：`genOpamp()`（1828 行起），关键片段（1861–1874 行）：

```
Bgm 0 MID I=min(max(1.0000e-03*(V(inP)-V(INN)), -i_sr), i_sr)
Rp  MID 0 1Meg
Cp  MID 0 <cp_val>
Egain 8 0 MID 0 <avol/1000>
```

其中 `i_sr = (sr×1e6) × cp_val`，`cp_val = 1/(2π·fp·1e6)`（`1e6` 是 Rp=1Meg 的阻值，量纲本身正确）。
- 理论口径：压摆率限制来自对补偿电容的充放电电流 `SR = Imax / Cc`（TI AN-856、Boyle 宏模型资料、Bohrium 运放压摆率词条）。**SR 必须定义在最终输出级（或与限流同一级）**，不能在经过后级增益放大之前钳位。
- 量化复核（示例 LM358：avol=100dB → avol=1e5，gbw=1MHz，sr=0.6V/µs，fp=10Hz，Cp=15.9nF）：
  - MID 节点最大斜率 = `i_sr / Cp = 0.6 V/µs`
  - 节点 8 = `(avol/1000) × V(MID)`，`avol/1000 = 100`
  - 输出 8→OUT 经 Rout 无电容，输出斜率 = **100 × 0.6 = 60 V/µs**
  - 模型头注释与日志都写「SR = 0.6V/µs」，实际为标称值的 **100 倍**（倍数随 avol 变化：`avol/1000`）
- 结论：明确的实现与理论不一致。小信号（GBW、Avol）正确，但大信号瞬态响应完全失真，用作比较器/大信号驱动时会严重高估速度。
- 修复建议：把限流与积分电容放在同一高增益节点（例如让 Bgm 直接驱动输出节点 8 的 Cp，并在 8 处钳位 `I = ±SR·Cp`，同时保留 DC 增益路径），或在当前结构下把钳位电流改为 `i_sr = SR·Cp / (avol/1000)`（不推荐，因为还影响后续增益级线性）；修复后用单位增益阶跃跟随器验证 dVout/dt ≈ SR。补测试：断言生成子电路满足「钳位电流 / 该节点电容 × 后续到输出增益 = SR」。

### TH-04 LDO 稳压器：压差未约束、栅极节点可到 −kV（P1）

- 代码位置：`genLDO()`（1979 行起）。核心：
  - `Gea 0 3 2 1 1e-2`、`Rea 3 0 1Meg`、`M1 OUT 3 IN IN PMOS_LDO W=1u L=1u`
  - `KP = 2·Imax / Vdo²`、`Vto = −max(0.5, Vdo/2)`
- 理论口径：LDO 调整管在压差点的过驱动电压由栅极驱动决定，`Vdo` 是「维持稳压所需的最小 Vin−Vout」；PMOS 尺寸通常按饱和区 `(W/L) = 2Id/(KP·Vov²)`（`Vov = Vgs−|Vth|`），并需要误差放大器输出摆幅/栅极钳位来限制最深栅压。来源：TI LDO 应用笔记、AMS1117 数据手册（Vdo@1A 典型 1.1V）、EDAboard/AMS 设计资料。
- 代码做法的问题：把 `Vdo` 当成过驱动电压代入 KP，但误差放大器节点 3 没有任何摆幅限制，`V(3) = 1e4·(Vfb − Vref)` 可任意负摆；PMOS 因此得到远超设计的 Vsg，压差随输入电压一路"变好"。
- 量化复核（按该子电路方程对示例 AMS1117-3.3 参数做 DC 数值求解：vout=3.3V，vdo=1.1V，iout_max=1A，iq=5mA，负载 1A）：

| Vin | Vout（模型解） | 误差放大器输出 V(3) | 说明 |
|---|---|---|---|
| 4.40V（=3.3+1.1） | 3.3007V | +2.75V | 设计点恰好吻合（KP 按此点反推） |
| 3.80V | 3.3005V | +1.79V | 已低于标称压差，仍稳压 |
| 3.40V | 3.2992V | **−3.20V** | Vsg=6.6V，栅压越过源极 |
| 3.30V | 3.2877V | **−46.5V** | 非物理 |
| 3.00V | 2.9995V | **−1138V** | 栅极节点千伏级，模型失效 |

- 结论：压差特性实际未被建模，只是让 KP 在 Vin=Vout+Vdo 这个单点上凑出 1A；继续降压时模型仍"稳压"且内部栅压无界。原理图瞬态/DC 扫描会出现非物理电压，且无法反映真实 LDO 的压差跌落。
- 修复建议：给误差放大器输出加物理钳位，使 `Vsg ≤ Vdo + |Vth|`（例如节点 3 对地/对 IN 加二极管-电压源钳位，或直接用 `B` 源实现栅压上限 `Vg_min = Vin − (Vdo + |Vth|)`），并按标准过驱动定义重算 KP；或者干脆用行为级实现：`Vout = clamp(Vref·(1+R1/R2), 0, Vin − Vdo·I/Ilimit 近似)`。补测试：扫描 Vin 从 Vout+Vdo 往下，检查 Vout 开环跌落与 V(3) 下限。

### TH-05 电阻温度系数分支的 `.MODEL ... RES` 语法风险（P1）

- 代码位置：`genResistor()`（1008–1021 行）：仅当 `tc1/tc2` 非零且无 `ls/cp` 时输出

```
.MODEL <name> RES (R=1 TC1=1.000e-04 TC2=0.000e+00)
* 使用示例： R1 in+ in- <name> 10k
```

- 对照：LTspice 内置 Help 对电阻元件的语法为 `Rxxx n1 n2 <value> [tc=tc1,tc2] [temp=...]`，值可以直接是阻值或 `R=表达式`；`.MODEL` 的电阻模型支持并非各版本一致的标准写法，且 Analog Devices EngineerZone 有帖报告 LTspice 24.1.1 对 `.model Rname R(...)` 的解析回归，回复给出的可用写法是 `RL 1 2 RLMOD 7E+007`（把模型名放在值的位置）。本工具恰好生成"模型名+数值"，何时可用取决于版本，**不可靠**。
- 另外该分支示例把模型名当成阻值引出，若 `.MODEL` 不被识别，网表会退化为「电阻值=模型名」的报错。
- 结论：属于兼容性风险高于纯理论错误，但影响用户拿到网表能否直接仿真，列为 P1。
- 修复建议（不依赖 `.MODEL RES`）：直接生成参数化电阻

```
R1 in+ in- {10k} tc=1.0e-4, 0
```

  或 `R=10k*(1+tc1*(temp-27)+tc2*(temp-27)^2)` 的行为表达式；若坚持保留 `.MODEL`，先在目标 LTspice 24.x 实机验证并加版本说明。

### TH-06 电阻同时给 Ls/Cp 与 TC 时 TC 被静默丢弃（P1）

- 代码位置：`genResistor()` 992–1007 行（`if (ls > 0 || cp > 0) { ... }`）与 `else if (tc1 !== 0 || tc2 !== 0)`（1008 行）互斥。
- 示例 `Resistor` 恰好同时给了 `ls=1n, cp=0.1p, tc1=100, tc2=0`，因此实际输出只有寄生子电路，**TC1=100ppm/°C 完全没有出现在网表和日志里**（日志只打了 R、Ls、Cp、Vc）。
- 影响：用户以为填了温漂就会生效，实际温度扫描结果不变；属静默信息丢失。
- 修复建议：寄生分支里也给 `Rmain` 加 `tc=` 或 `R={R*(1+tc1*...)}`，或至少 `logs.push("⚠ 同时存在 Ls/Cp 与 TC 时当前仅实现寄生，TC 未纳入")`；补测试。

### TH-07 电感：固定 Rac 串联导致 DC 电阻偏大 28.5 倍（P2）

- 代码位置：`genInductor()`（1100 行起）。`Rac = 2π·qf·L / Q`，输出为 `Rdcr`、`Lmain`、`Rac`、`Rwire=0.001Ω` 串联。
- 示例 LQH32CN100K23L：L=10µH，DCR=52mΩ，Q=35 @796kHz，SRF=27MHz
  - ωL = 50.015Ω，Rac = 50.015/35 = **1.429Ω**
  - 串联总直流电阻 = 0.052 + 1.429 + 0.001 = **1.482Ω ≈ 28.5 × DCR**
  - 在 796kHz 处 Q = 50.015/1.482 = **33.75**（标称 35，偏低 3.6%，因为 Q 已经包含 DCR，这里又被重复加了一次）
- 理论口径：电感的等效串联电阻是频率相关量（DCR + 趋肤/邻近效应 + 磁芯损耗），Q(f)=ωL/Rs(f) 本身包含 DCR，不能再用一个与频率无关的电阻去和 DCR 串联；常见集总模型是用并联 R-L 网络表示高频损耗，让直流路径只走 DCR。来源：Murata/TDK 电感 Q 定义资料、Altium/ADI 磁珠-电感等效电路文档。
- 结论：低频/DC 工作点电阻被夸大一个数量级以上；高频 Q 仅略偏。列为 P2（对 DC 压降/效率仿真是明显错误，对 AC 阻抗影响小）。
- 修复建议：把高频损耗改为与 L 并联的 `Rp = Q·ωL`（示例约 1750Ω），DCR 留在串联路径；或 `B` 源实现 R(f)。补测试：DC 串联电阻应等于 DCR（误差 <1%），在 q_freq 处 Q 应 ≈ 标称值。

### TH-08 IGBT：近似误差约 2.7%，可接受（P2）

- 代码位置：`genIGBT()`（1546 行起）：`KP = 2·Ic/(Vce_sat·(Vge−Vth))`，`M1 C G 10 E NMOS W=1u L=1u`，`Vsat 10 E = Vce_sat×0.5`，`LAMBDA=0.01`。
- 示例 IRG4PC40W：Vth=5.5V，Vce_sat=1.85V@20A，Vge=15V，Cies=1590p，Coes=180p，Cres=45p，tf=50n
  - `ovd = 9.5V`，`KP = 40/(1.85×9.5) = 2.276 A/V²`
  - 在 Vce=1.85V：MOS 的 Vds = 1.85−0.925 = 0.925V，Vgs=15V（Vov=9.5V）；按 Level-1 三极管区估算 `Id ≈ 2.276×(9.5×0.925 − 0.925²/2) = 19.0A`，乘 LAMBDA（≈×1.01）约 19.2A（目标 20A）
  - 达到 20A 需要 Vce≈1.90V（较标称高 ≈0.05V，+2.7%）
  - 结论：方向正确、误差在工程可接受范围；建议日志里注明「约 3% 近似，精确应用制造商模型」。
- 电容映射 `Cge=Cies−Cres`、`Cgc=Cres`、`Cce=Coes−Cres` 与 IGBT 数据手册的 Cies=Cge+Cgc、Coes=Cce+Cgc、Cres=Cgc 定义一致，通过。
- 续流二极管 `TT = tf/2.4` 属经验换算，注释应明确；不影响主结论。

---

## 3. 已核对通过的项（正向对照）

| 项目 | 代码位置 | 复核结果 |
|---|---|---|
| 二极管 Is 推导（Shockley） | `diodeIs()` 901 行 | `vt = 0.02585·((T+273.15)/300)`，T=25℃ 得 0.02569V，与 kT/q≈25.69mV 吻合（0.06% 内）；`Is = If / (e^(Vf/(n·Vt)) − 1)` 与 Shockley 一致（Georgia Tech 讲义、LTspice 二极管方程资料）。LED/Schottky/Rectifier 默认 n=1.8/1.05/1.75 与常见工艺范围相符 |
| MOSFET KP / Rds(on) | `genMosfet()` | `KP = 1/(Rdson·(Vgs−Vth))` 对应 W/L=1 的三极管区 `Ron = 1/(KP·(W/L)·(Vgs−Vth))`，与 Level-1 模型口径一致；子电路用 `W=1u L=1u` 保证 W/L=1，自洽（MIT OCW Spectre mos1、Georgia Tech 器件讲义） |
| MOSFET 电容 | `genMosfet()` | `Cgs=Ciss−Crss`、`Cds=Coss−Crss`、`Cgd=Crss`，与 Toshiba/Renesas/ROHM 数据手册定义一致 |
| 晶体 BVD | `genCrystal()` / `crystalParams()` | `Lm = Rs·Q/ω`、`Cm = 1/(ω²Lm)`、`Co = Cm/((fp/fs)²−1)` 及 fp 交叉校验逻辑与 TI/Abracon 应用资料一致，且当用户给 Co 与 fp 推导值差 >20% 时会告警 |
| 磁珠并联 R-L 拟合 | `genFerriteBead()` | 100MHz 处用并联 Rfb/Lfb 精确拟合 R/X，再串 DCR，并回算 `|Z|@100MHz` 校验；与 Altium/ADI 的 ferrite bead 建模思路一致 |
| SCR 双晶体管 | `genSCR()` | PNPN 交叉耦合 NPN/PNP，发射极串联 Rser，门极经 Rg/Rgk 耦合，结构与教材双晶体管模型一致；日志明确 VDRM/Ih 未精确校准 |
| NTC 热敏电阻 | `genThermistor()` | `R = R25·exp(B·(1/T − 1/298.15))`，行为表达式电阻，与 Vishay NTC 方程一致 |
| 比较器极点量纲（复核排除疑点） | `genComparator()` | 审查中曾怀疑 `fbw × 1e6` 量纲错误；核对后 `×1e6` 对应 Rp=1Meg，实际极点 `1/(2π·Rp·Cp) = fbw = 0.35/tpd`，量纲自洽，**不是缺陷**（仅 tpd 与 0.35/BW 的近似关系较粗） |
| 版本一致性 | `VERSION` / `package.json` / `siteConfig.js` | 均为 2.1.1，一致 |
| 单元测试 | `tests/core.test.mjs` | `npm test` 8/8 通过（51ms）；`.asc` BOM、白名单、29 类覆盖等断言有效 |

---

## 4. 工程/质量/安全审查

1. **qoder 外部工具残留（ENG-01）**
   - 6 个源文件透传 `qoderProps`（`App.jsx`、`Header.jsx`、`DeviceTree.jsx`、`ParamsPanel.jsx`、`OutputPanel.jsx`、`ThemeSwitch.jsx`），每处都带 `data-qoder-id` / `data-qoder-source`。
   - 已构建产物 `site/assets/index-CtWV-xI5.js` 中仍能 grep 到 `qoder` 字符串（2 处）。
   - 死文件：`src/qoder-design-runtime.jsx`（100 行，无任何入口引用）、`canvas-design.html`、根目录与 `public/` 下的 `canvas-selection-bridge.js`、`dist/canvas-selection-bridge.js`；`package.json` 的 `dev:design` 脚本也指向 canvas 设计页。
   - 建议：确认设计预览不再需要后，删除组件里的 `qoderProps` 透传与相关属性，清理死文件与 `dev:design` 脚本，重新 `npm run build` 并检查产物无 `qoder` 字样。此项不影响功能与安全，但影响交付整洁度与包体。

2. **测试覆盖与路径（ENG-02）**
   - 现有 8 项测试只验证目录/解析/示例可生成/导出格式/版本/白名单，没有任何**数值正确性**断言，所以 TH-01～TH-04 这类错误全部漏过。
   - `tests/core.test.mjs` 顶部用 `../../../../../VERSION` 读版本，依赖仓库恰好有 5 层目录；目录调整即断。
   - 建议新增回归用例：
     - 运放：解析生成文本，断言 `限流值 / 节点电容 × 增益系数 == SR`（或直接断言修复后的 SR 关系）；
     - LDO：把生成的 PMOS/KP/Vto 与误差放大器网络参数按方程求解，断言 Vin=4.8V 时 Vout≈3.3 且 Vin=3.8V 时 Vout 明显跌落（即压差被约束）；
     - 双向 TVS / MOV：断言生成结构为背靠背或行为源，正向 1A 时端电压 > 0.8×Vclamp（TVS）/≈Vnom 量级（MOV）；
     - 电感：断言 DC 路径电阻 ≈ DCR；
     - 电阻：断言同时给 TC 与 Ls/Cp 时 TC 出现在输出或日志中明确告警。
   - 版本读取改为 `readFileSync(new URL("../../../VERSION", import.meta.url))` 或直接从 `package.json` 取，避免硬编码层数。

3. **安全/部署侧复核（本轮未发现新增高危）**
   - 站点仍由 nginx `auth_request` + `wd-auth-spice.service` 守门，反馈 API 经 `/__wd/api/` 反代；前端白名单 MIME 7 项、正文 4000 字、3 附件、单文件 2MB 与服务端一致（`siteConfig.js` 与服务端配置同步）。
   - 前次已记录的「两套站点归属库（`/var/lib/wd-owners/` 与 `/var/lib/site-owner/`）」「线上 nginx 不随 deploy.sh 覆盖」等运维注意点仍然有效，本轮未做变更。
   - 站内无用户上传文件的本地持久化路径（反馈附件由服务端管理），本轮审查未发现新增注入点。

4. **文档一致性**
   - `VERSION`/`package.json`/`siteConfig.js` 为 2.1.1；`RELEASE_NOTES.md` 记录到 v2.1.1；`部署记录.md` 已含门禁表与运维说明。本次审查结论尚未写入发布记录，待修复后一并更新。

---

## 5. 修复优先级与验收建议

**第一批（P0，修改生成器并补测试）**
1. 双向 TVS 改背靠背共阴极结构 + BV 按 Vclamp 校准。
2. MOV 改幂律行为源（或至少背靠背 + 明确近似标注），让 `alpha` 真正参与计算。
3. Op-Amp 把压摆率限制移到输出级（或补偿 `avol/1000` 系数），保证实际 SR = 标称值。

**第二批（P1）**
4. LDO 增加栅极/误差放大器输出钳位，使压差 Vdo 真正限制输出；按标准 `(W/L)=2Id/(KP·Vov²)` 重新核对 KP 定义。
5. 电阻 TC 输出改 `tc=` 或 `R={...}` 表达式；同时存在 Ls/Cp 与 TC 时合并或至少告警。

**第三批（P2）**
6. 电感高频损耗改并联 Rp 或行为 R(f)，保证 DC 电阻 = DCR。
7. 清理 `qoderProps`/`data-qoder-*` 与死文件，重建产物。
8. 补数值回归测试，修 `VERSION` 读取路径；IGBT 日志补近似误差说明。

**验收方式**：改后 `npm test` 全绿 + 新增数值用例全绿；在装有 LTspice 24.x 的机器上对 5 个代表性网表（双向 TVS、MOV、Op-Amp 跟随器阶跃、LDO 线性/负载扫描、带 TC 电阻与电感）做一次实际仿真核对后再发版。

---

## 6. 核对来源（检索时使用的公开资料类别）

- LTspice 内置 Help / Analog Devices EngineerZone（电阻语法、`.model R` 24.1.1 回归帖、温度相关电阻表达式建议）
- Georgia Tech（ECE 器件讲义：二极管 Shockley 方程、MOSFET 工作区）、MIT OCW（Spectre mos1 模型）
- TI 应用笔记（AN-856 运放压摆率与宏模型、LDO 压差与调整管尺寸、晶体 BVD 参数）、ADI 技术文章（Ferrite Beads Demystified、EngineerZone 运放/晶闸管讨论）
- Toshiba / Renesas / ROHM MOSFET 与 IGBT 数据手册（Ciss/Coss/Crss/Cies/Coes/Cres 定义）
- Littelfuse / TDK / Vishay（TVS 双向结构、MOV 幂律与 SIOV 方程概述）、IEC 61051 相关资料
- Abracon / Murata / Vishay 器件手册（晶体、电感 Q、NTC 方程）
- Rashid《Power Electronics》等教材（SCR 双晶体管模型）
- Altair PSIM 社区、Electronics StackExchange（双向 TVS 拓扑与建模讨论）
- NIST / 学术公开论文（ZnO 压敏电阻幂律拟合）

---

## 附：修复落地状态（v2.2.0 · 2026-12-20）

按本报告 §5 已全部修复并发布上线（2026-12-20，release `20261220-182916`；按用户决定未等 LTspice 24.x 实机核对，实机核对建议后续补做）：

| 编号 | 状态 | 落地内容 |
|---|---|---|
| TH-01 双向 TVS | 已修复 | 改背靠背共阴极（`D1 1 3` / `D2 2 3`）；Rs 按 `Vclamp = BV + Vf(Iclamp) + 2Rs·Iclamp` 校准（示例 SMBJ12CA：Rs=91.38mΩ/管，31.1A→19.9V） |
| TH-02 MOV | 已修复 | 改对称幂律行为源 `Bmov` + `Rleak`：`I = sgn(V)·Iref·(|V|/Vcl)^α + V/Rleak`；α 参与计算，369V≈1mA、710V=100A；输出注释说明单段幂律的适用边界 |
| TH-03 运放 SR | 已修复 | 去掉 `Egain` 后级放大，改 `gm=Avol/Rp`、`Rout MID OUT`；`I_slew=SR·Cp` 直接钳位唯一高阻节点，实际 SR=标称 0.6V/µs；DC 增益仍 100dB |
| TH-04 LDO 压差 | 已修复 | 新增 `Vgmax` + `DclampL`/`DclampH` 栅极钳位（`Vsg ≤ Vdo+|Vth|`）；Vin=4.4V→3.3V，Vin=3.8V→约 2.7V；节点 3 不再出现 −kV 电压 |
| TH-05 电阻 TC 语法 | 已修复 | TC 分支改标准 `tc=` 参数（去掉 `.MODEL ... RES` 与模型名占位示例） |
| TH-06 电阻 TC 丢失 | 已修复 | Ls/Cp 与 TC 并存时 TC 写入 `Rmain` 并写日志 |
| TH-07 电感 Rac | 已修复 | 改并联 `Rp=(ωL)²/(ωL/Q−DCR)`；DC 电阻=DCR（示例 52mΩ），796kHz 处 Q=35.0 |
| TH-08 IGBT | 已补充 | 日志新增近似复核：示例 Vce_sat 处 Ic≈19.2A vs 20A（−4.0%） |
| ENG-01 qoder 残留 | 已清理 | 6 个组件去掉 `qoderProps`/`data-qoder-*`；删除 `src/qoder-design-runtime.jsx`、`canvas-design.html`、根/public/dist 的 `canvas-selection-bridge.js` 与 `dev:design`；新产物无 qoder 字样 |
| ENG-02 测试 | 已补强 | 8 → 15 项（双向 TVS / MOV / 运放 SR / LDO 压差 / 电感 DC 电阻 / 电阻 TC / IGBT 日志数值回归）；`VERSION` 改 `findUp` 向上查找 |

**产物**：版本 2.2.0；`npm test` 15/15 通过；`npm run build` 通过，`dist`/`site` 同步为 `assets/index-B5UBXyCp.js`（234.47 kB，gzip 83.51 kB）；本地无头 Chrome 冒烟通过（页面渲染、选器件/填示例/生成运放、无控制台报错、显示 2.2.0）。

**待办**：按 §5 验收，在装有 LTspice 24.x 的机器上对 5 类代表性网表实机核对（双向 TVS、MOV、运放跟随器阶跃、LDO 扫描、带 TC 电阻/电感）后执行 `deploy.sh` 发布。

---

## 附二：v2.2.1 实机核对与追加修复（2026-12-20）

本机安装 **LTspice 26.2.1（Windows）** 后，以命令行批处理（`LTspice.exe -b -Run xxx.cir`）对生成网表做了 9 类实机仿真，
并修复核对中发现的 2 个遗留问题（记录：`docs/ltspice-sim-verify-20261220.md`、`.deploy-artifacts/ltspice-sim-verify-20261220.txt`）：

| 编号 | 项 | 结果 |
|---|---|---|
| 核对-01 | 双向 TVS（SMBJ12CA） | ±14.495V@±1A、±20.155V@±31A，正负对称（标称 19.9V@31.1A 偏差约 1.3%）✅ |
| 核对-02 | MOV（V14E275P） | 369V→1.000mA，±710V→±100.0A ✅ |
| 核对-03 | 运放（LM358）跟随器 ±5V 阶跃 | SR=0.5974V/µs（标称 0.6，−0.4%），终值 4.997V；输出钳位 ±15.00025V ✅ |
| 核对-04 | LDO（AMS1117-3.3）1A 负载 | **v2.2.0 实测 4.4V 输入时输出锁死 0.17V（缺陷）** → v2.2.1 修复：PMOS 加 `LAMBDA=0.02`、W/L=100u/100u、`Vgmax=Vdo+|Vth|`、理想二极管钳位；修复后 4.4V→3.3007V、5V→3.3009V、3.8V→2.8512V、3.0V→2.0520V ✅ |
| 核对-05 | 电阻 TC `tc=` | 1mA@27°C→10.0V（10k）、127°C→10.1V（10.1k）；直接 `R 10k tc=1e-4` 同结果 ✅ |
| 核对-06 | 电感 DCR / Rser=0（v2.2.1 P1） | 1A→52.0mV 精确等于 DCR 0.052Ω，无默认 1mΩ 附加 ✅ |
| 核对-07 | 比较器（LM393） | 1V/4V 输入→−1.25mV / 5.00125V，未越出 0–5V 轨；钳位改低阻理想二极管 ✅ |
| 核对-08 | 钳位二极管告警 | 原 N=1e-3/0.05/0.01 的 PN 结近似产生“Emission coefficient too small”告警；改 LTspice 理想二极管 `D(Ron/Roff/Vfwd/Epsilon)` 后 0 告警 0 错误 ✅ |
| 核对-09 | 输入解析（v2.2.1 P1） | 按 LTspice 语义 `10M`=10m、`100F`=100fF、`3k4`=3.4k、`4R7`=4.7；歧义输入日志告警；构建产物无头 Chrome 实测通过 ✅ |

**版本**：v2.2.1，18/18 单测，已发布（release `20261220-194615`），`verify_site.js` PASS 11 / WARN 1 / FAIL 0。
