# ADI / LTspice 官方资料学习笔记（2026-12-20）

> 目的：围绕本站 **LTspice 模型构建器（v2.2.0 审查；P1/P2 部分已在 v2.2.1 落地）**，从 ADI 官方站点、官方帮助文档与官方社区（EngineerZone）
> 系统吸取第三方模型导入、符号制作、SPICE 语法、版本行为与验证方法等方面的有价值信息，
> 并与本站当前实现逐项对照。所有来源链接见文末，访问日期均为 **2026-12-20**。

---

## 一、来源清单（官方 / 官方社区）

| 主题 | 来源 | 关键价值 |
|---|---|---|
| LTspice 下载与版本 | [analog.com LTspice 主页](https://www.analog.com/en/resources/design-tools-and-calculators/ltspice-simulator.html) | Windows 26.1.1 / macOS 26.0.2 / ARM 26.0.2；模型库更新日期 |
| 版本更新清单 | [ltspice.analog.com/download/updates.txt](https://ltspice.analog.com/download/updates.txt) | 24.0 → 26.2.1 全部 Feature/Enhancement/BugFix；当前推送 26.2.1.3 |
| 24.1 新特性 | [What's New in LTspice 24.1（ADI EngineerZone FAQ）](https://ez.analog.com/design-tools-and-calculators/ltspice/a/faqs-docs/fd561/what-s-new-in-ltspice-24-1) | 字符串参数、`.savestate/.loadstate`、`.option debugtran`、语法检查增强、`3k4` 记法 |
| 第三方模型导入 | [LTspice How to: Importing Third-Party Models（2025-09-09）](https://www.analog.com/en/resources/technical-articles/ltspice-how-to-import-third-party-models.html) | `.MODEL` 与 `.SUBCKT` 两类导入流程、符号前缀/引脚顺序/ModelFile 规范 |
| 通用符号绑定第三方模型 | [Using an Intrinsic Symbol for a Third-Party Model](https://www.analog.com/en/resources/technical-articles/ltspice-using-an-intrinsic-symbol-for-a-third-party-model.html) | Prefix 改 `X`、Value=子电路名、引脚顺序必须一致 |
| 从子电路创建符号 | [Create a Symbol from ADI Subcircuit or Library File（EZ FAQ）](https://ez.analog.com/design-tools-and-calculators/ltspice/a/faqs-docs/FD3270/create-a-symbol-from-adi-subcircuit-or-library-file) | 符号与 `.lib` 同目录；搜索路径可递归、库搜索不递归 |
| 元件语法参考 | [LTspice Circuit Elements Reference（ADI 开源文档）](https://analogdevicesinc.github.io/ltspice-reference/ai_ref/CIRCUIT-ELEMENTS-REFERENCE.html) | R/L/C/D/B 等语法、默认参数、B 源函数表、`^` 与 `**` 区别 |
| 理想二极管模型 | [LTspice: Simple Idealized Diode（ADI 技术文章）](https://www.analog.com/en/resources/technical-articles/ltspice-simple-idealized-diode.html) | `D` 模型 `Ron/Roff/Vfwd/Vrev/Ilimit/Epsilon` 分段线性连续特性 |
| SPICE 数值方法差异 | [SPICE Differentiation（ADI 技术文章）](https://www.analog.com/en/resources/technical-articles/spice-differentiation.html) | LTspice 器件方程连续性与 modified trap 特点、收敛根因 |
| 瞬态测试波形建模 | [Models of ISO 7637-2 & ISO 16750-2 Transients](https://www.analog.com/en/resources/technical-articles/ltspice-models-of-iso-7637-2-iso-16750-2-transients.html) | 汽车瞬态参数化激励源组织方式、`Ri`/`t0`/12V 与 24V 分体系 |
| 提速/收敛实践 | [LTspice: Speed Up Your Simulations](https://www.analog.com/en/resources/technical-articles/ltspice-speed-up-your-simulations.html) | `.ic`、`.save`、`.savebias/.loadbias`、跳过初始工作点等 |
| 仿真手册（镜像） | [LTspice Help Manual：L. Inductor](https://ltspicehelpmanual.azurewebsites.net/LInductor.htm)、[R. Resistor](https://ltspicehelpmanual.azurewebsites.net/RResistor.htm) | 电感默认 1mΩ Rser 的机制与禁用方式；电阻 `tc=` 语法 |

---

## 二、LTspice 版本与工具链现状

1. **版本已到 26.x**：下载页当前列 Windows `26.1.1`、macOS / Windows ARM `26.0.2`；官方 `updates.txt`
   已推送 `26.2.1.3`（Windows x64，下载页"模型更新日期"为 2026-12-13）。
   本站文档中"LTspice 24.x"的表述已偏旧，建议改为 **"LTspice 24.1–26.x"**。
2. **24.1 关键变化**（与我们生成/分享模型相关）：
   - 引入**字符串参数**，便于对模型与子电路做 `.step`；
   - 新增 `.savestate` / `.loadstate`（保存/恢复完整瞬态状态）与 `.option debugtran`（日志输出收敛诊断）；
   - 增强网表语法检查；"3k4" 始终按 3.4k 接受（不再可选）；器件 flag 可设为 0。
3. **26.x 关键变化**（未来校验/自动化直接相关）：
   - **26.0.0**：删除 `Hacks > Always default inductors to Rser=0`，明确电感默认串联电阻 **1mΩ**，
     需在单个电感写 `Rser=0` 或全电路加 `.options thev_induc=1`；从 `.subckt` 自动生成的符号
     **ModelFile 只写基础文件名、不写完整路径**；可用同名符号决定子电路端口顺序；
   - **26.1.1**：新增 **LTspice MCP server**（配合第三方 AI 工具）；
   - **26.2.1**：全自动频率响应分析（FRA）、MCP 增强。
4. **模型库管理**：官方建议用 `Tools > Update Components` 更新库；不要手工编辑 `%LOCALAPPDATA%\LTspice`
   下 ADI 提供的库文件，自定义器件放 `Documents\LTspice\user.*`（`user.dio/mos/res/cap/ind/bead/...`）。
5. **对我们的意义**：26.1.1+ 的 MCP server 意味着"本机装 LTspice → 让 AI 自动跑网表验证"在工具链上已可行，
   可作为后续补齐"真实 LTspice 仿真验证"缺口的路径（本机目前未安装 LTspice）。

---

## 三、第三方模型与符号的官方规范（逐项对照本站）

| 官方规则 | 来源 | 本站 v2.2.0 现状 | 判定 |
|---|---|---|---|
| 模型分两类：`.MODEL` 语句与 `.SUBCKT` 子电路 | 导入文章 | 29 类器件按类型分别输出 `.MODEL` 或 `.SUBCKT` | ✅ 一致 |
| `.SUBCKT` 符号必须：`Prefix X`、`Value=子电路名` | 导入文章 / 通用符号文章 | `symbolText` 输出 `SYMATTR Prefix X`、`SYMATTR Value <name>` | ✅ 一致 |
| 符号引脚顺序（Pin Table / `SpiceOrder`）与 `.SUBCKT` 引脚顺序一致 | 导入文章 / 通用符号文章 | `readSubcircuit` 按 `.SUBCKT` 声明顺序取 pins，`symbolLayout` 生成 `SpiceOrder 1..N` | ✅ 一致 |
| `.MODEL` 器件用 LTspice 内置通用符号（如 opamp2、zener、diode），Value=模型名 | 导入文章 | 非子电路输出在 `.asc` 注释里提示使用内置符号并设置 Value | ✅ 一致 |
| 不要硬编码 `ModelFile` 的绝对路径（提高可移植性） | 导入文章 / 26.0.0 更新 | `.asy` 不写 `ModelFile`；`.asc` 用 `.lib "${base}.lib"` | ✅ 可移植；可选补 `ModelFile <base>.lib`（仅基础名） |
| `.lib <文件名>` 与 `.asc/.asy/.lib` 同目录；文件名 ≠ 模型名；单文件可含多个模型 | 导入文章 | `.asc` 已写 `.lib "${base}.lib"` 并附同目录说明 | ✅ 一致 |
| 符号搜索路径可递归，但模型库搜索路径不递归 | EZ FAQ | 当前为单文件同目录使用，不受影响 | ℹ️ 运维提示 |
| 分享时把 `.asc/.asy/.lib` 打包在一起 | 导入文章 | 现在分三个按钮分别下载；界面已提示同目录保存 | ⚠️ 可考虑一键导出 zip |

**结论**：本站符号/子电路导出流程与 ADI 官方 2025 年最新导入指南基本完全吻合；剩余可优化点
是"可选的一键打包"和"在 `.asy` 里补基础文件名的 `ModelFile`"。

---

## 四、关键语法与数值行为核对（含量化）

### 4.1 电感默认串联电阻 `Rser=1mΩ`（新发现，直接影响精度）

- **官方依据**：ADI 元件参考明确 L 的 `Rser` 默认值 **1m（1mΩ，用于 SMPS；写 `Rser=0` 禁用）**；
  LTspice 帮助手册（L. Inductor / Inductor Models）说明：默认 1mΩ 使电感按 Norton 等效积分，
  不需要时**必须显式 `Rser=0`**；26.0.0 更新又删除了全局"默认 Rser=0"选项，只保留 `.options thev_induc=1`。
- **本站现状**：29 类示例中共有 **7 处**生成 L 元件，全部**未写 `Rser=0`**，因此每个电感都会多出 1mΩ 串联电阻：

| 器件/示例 | 生成的电感行 | 串联电阻/ESR | 附加 1mΩ 后的影响 |
|---|---|---|---|
| 薄膜电容 MKS2B… | `Lesl 1 10 5n` | 10mΩ | **ESR +10%** |
| 电感 LQH32CN100K23L | `Lmain 10 2 10u` | DCR 52mΩ | DCR +1.92%（成 53mΩ） |
| 电解电容 UKW1H102MHD | `Lesl 1 10 20n` | 55mΩ | ESR +1.82% |
| 陶瓷电容 GRM188… | `Lesl 1 10 800p` | 100mΩ | ESR +1.00% |
| 磁珠 BLM21PG601SN1D | `Lfb 10 2 1.729u` | DCR 300mΩ | DCR +0.33% |
| 晶体 ABM8-8MHz | `Lm 1 10 79.58m` | Rs 50Ω | 相对影响可忽略（约 0.002%） |
| 电阻 RC0402… | `Lser 1 10 1n` | 主电阻 10kΩ | 对直流无影响；高频 ESL 支路多 1mΩ 损耗 |

- **建议修复（P1）**：所有生成的 L 行统一追加 **`Rser=0`**（如 `Lmain 10 2 10u Rser=0`），
  由于每处 L 外部已有 Rdcr/ESR/Rs，不存在"无阻尼纯电感"问题，且精度可控。
  备选 `.options thev_induc=1` 属全局开关，不如逐电感 `Rser=0` 清晰、局部。

### 4.2 单位后缀：本站格式器正确，但输入解析与 LTspice 语义有分歧

- **LTspice 规则**：`m`=毫、`Meg`=兆、`f`=飞法（不是法拉）、`u/n/p/k/G/T` 等；
  24.1 起 `3k4` 始终等于 `3.4k`；26.0.2 在主界面输入框对"电阻/频率用 `M`、电容用 `F`"给出警告。
- **本站输出**：`displayScales` 输出 `Meg / k / m / u / n / p / f`，单位写法与 LTspice 完全兼容 ✅。
- **本站输入**（`Units.parse`）实测与 LTspice 不一致：

| 输入 | 本站解析结果 | LTspice 含义 | 风险 |
|---|---|---|---|
| `10M` | 1e7（10MΩ） | 10m（10 毫欧/毫赫） | 从 LTspice 复制数值会误读 |
| `100F` | 100（法拉） | 100f（100 飞法） | 电容值差 15 个数量级 |
| `3k4` | 3 | 3.4k=3400 | 静默变成错误值 |
| `4k7` | 4 | 4.7k=4700 | 同上，常见电阻记法失效 |

- **建议修复（P1/P2）**：支持 `RKM` 记法（`3k4`/`4R7`/`2M2`/`1u5`）；对 `M`、`F` 二义写法在界面加提示或明确采用
  LTspice 语义（`M`=毫，`Meg`=兆），至少不要静默解析成错误数值。

### 4.3 行为源（B 源）函数与运算符

- ADI 元件参考确认 B 源支持：`sgn`、`pow`、`pwr`、`pwrs`、`limit`、`min/max`、`if`、`abs`、`table` 等；
  变量 `V(node)`、`V(n1,n2)`、`I(Vname)`、`time`、`pi`；**`^` 是布尔 XOR，幂运算必须用 `**` 或 `pow()`**。
- 本站 MOV 修复后的表达式：
  `Bmov 1 2 I=sgn(V(1,2))*9.9998e+1*pow(abs(V(1,2))/710.000,40.000)`
  语法、函数、节点差写法均符合 ADI 参考 ✅；`Rleak` 并联提供 369V/1mA 漏电流。
- 小瑕疵：生成注释/日志里仍用 `(|V|/Vcl)^α` 的数学写法（仅注释，不影响网表）；建议改成 `**` 或 `pow()` 写法，
  避免阅读者误以为网表里可以用 `^` 做幂运算。
- 含快沿的 B 源可考虑 `tripdv`/`tripdt` 提升跟踪质量（本模型 MOV 为平滑幂律，暂非必需）。

### 4.4 钳位二极管：可用 LTspice 理想二极管模型降低刚性

- ADI 文章《Simple Idealized Diode》给出 LTspice 专用 `D` 模型参数：`Ron/Roff/Vfwd/Vrev/Ilimit/RevIlimit/Epsilon/RevEpsilon`，
  其分段线性 I-V 在导通/关断/击穿过渡处**值与斜率连续**（`Epsilon`/`RevEpsilon` 控制二次过渡区），
  适合有源负载、限流与**钳位**。
- 本站 v2.2.0 新增的钳位：
  - LDO：`DclampL/DclampH` 用 `DCL_*`（`N=0.050`）；
  - 运放：`D_clampH/D_clampL` 用 `D_CL_*`（`N=1.0e-3`）。
  二者靠极小理想因子获得近理想钳位，但指数斜率极陡，**存在收敛风险且未在真 LTspice 验证**。
- **建议（P2）**：实机测试这两处；如出现收敛慢/不收敛，可改用 LTspice 理想二极管参数
  （或行为源 `limit()`）实现平滑钳位，并保留真实 PN 模型作为对比方案。

### 4.5 其它已确认的语法点

- **电阻温漂**：`Rxxx n1 n2 <value> tc=tc1, tc2`，`R=R0·(1+dt·tc1+dt²·tc2+...)`，官方帮助与 ADI 参考一致；
  v2.2.0 删除 `.MODEL ... RES` 的修复正确。
- **`.lib` / `.include`**：两者功能等价；`.lib` 通常用于多模型库文件，`.inc` 用于单个模型；文件名与模型名可不同，
  元件值必须引用**模型名**而非文件名（ADI 导入文章）。
- **收敛诊断**：实机仿真遇收敛问题可用 `.option debugtran` 看日志诊断报告（24.1+）；
  瞬态可先从 `.tran 0 <stop> <start> <maxstep>` 控制最大步长；与 SPICE Differentiation 的结论一致：
  器件方程连续性是 LTspice 收敛好的基础。
- **瞬态激励模板**（ISO 7637-2/16750-2 文章）：参数化 PWL/行为源 + **强制保留源阻抗 `Ri`** + `t0` 施加时刻 +
  12V/24V 分体系 + 最恶劣默认值；若后续要给 TVS/MOV 做规范级验证，可借鉴此组织方式。
- **`.asy` 编码小项**：当前 `.asy` 以 UTF-8 文本生成，`Description` 中含全角破折号" — "；
  LTspice 符号文件通常为 ASCII/ANSI 文本，建议实机核对是否乱码（或先改为纯 ASCII 分隔符 `-`）。

---

## 五、对本站 v2.2.0 的可落地改进清单（按优先级）

| 优先级 | 项 | 具体动作 | 影响 |
|---|---|---|---|
| **P1** | 电感 `Rser=0` | 在 7 处生成 L 行（电阻 ESL、3 类电容 ESL、电感、磁珠、晶体）追加 `Rser=0`，并补测试断言 | 消除隐藏 1mΩ；薄膜电容 ESR 误差 10%→0，电感 DCR 1.9%→0 |
| **P1** | 输入解析兼容 | 支持 `3k4/4k7/R5/RKM`；明确 `M/F` 语义（建议在输入框提示"兆请写 Meg/M，毫写 m；F 不作法拉"或按 LTspice 语义解析并警告） | 避免静默得到错误数值（当前 `3k4→3`） |
| **P2** | 钳位收敛性 | 实机验证 LDO/运放钳位；必要时换用 LTspice 理想二极管参数或 `limit()` | 消除极端 `N` 带来的收敛风险 |
| **P2** | 版本与文档 | 文档由"LTspice 24.x"改为"24.1–26.x"；注明 26.x 已带 MCP/FRA；记录默认 `Rser=1mΩ` 与 `3k4` 规则 | 文档与官方一致 |
| **P2** | 真仿真验证 | 在 Windows 安装 LTspice 26.x（免费），对 5 类代表网表跑 `.op/.dc/.tran`；后续可用 26.1.1+ MCP 做自动化 | 补齐一直缺失的"实机验证" |
| **P3** | 符号细节 | `.asy` 可选加 `SYMATTR ModelFile <base>.lib`（仅基础名，符合 26.0.0 行为）；`Description` 改 ASCII | 更接近官方自动生成符号；避免乱码 |
| **P3** | 注释一致性 | MOV 注释/日志中的 `^` 改为 `**` 或 `pow()` | 避免与 LTspice `^`=XOR 混淆 |
| **P3** | 一次打包 | 导出 `lib+asy+asc` 为 zip 或提供"全部下载"，附同目录说明 | 符合 ADI 分享建议，减少漏文件 |

---

## 六、下次实机验证清单（给未来自己/有 LTspice 的机器）

1. **电感/电容隐藏 Rser**：`Rser=0` 修复前后，用 `.op` 测电感端电压/电流比（应精确等于 DCR）；电容看 ESR。
2. **B 源 MOV**：`.dc` 扫 −800V…+800V，核对 369V≈1mA、710V=100A、对称性；再用 8/20µs 浪涌电流源看残压。
3. **双向 TVS**：`.dc` 扫 −35V…+35V，核对 ±1A 时约 14.3V、±31.1A 时约 19.9V，正负对称。
4. **运放 SR**：单位增益跟随器、±5V 阶跃，用 `.meas` 测 10%–90% 斜率应≈0.6V/µs；开环 DC 增益约 100dB。
5. **LDO**：Vin 3.3→5V 直流扫描，满载 1A：4.4V 输入时 Vout≈3.3V，3.8V 时约 2.7V；查看节点 3 是否被钳位在合理范围、收敛是否顺利（必要时 `.option debugtran`）。
6. **输入解析**：在界面输入 `3k4`、`10M`、`100F` 观察解析/提示是否符合预期。
7. **符号/导出**：把 `.lib/.asy/.asc` 放同一目录打开，确认引脚连接、`.lib` 载入、中文注释与 Description 显示正常。
8. （可选，借鉴 ISO 7637-2/16750-2）做参数化 PWL 脉冲 + `Ri` 的 TVS/MOV 浪涌验证模板。

---

## 七、参考链接

- https://www.analog.com/en/resources/design-tools-and-calculators/ltspice-simulator.html
- https://ltspice.analog.com/download/updates.txt
- https://ez.analog.com/design-tools-and-calculators/ltspice/a/faqs-docs/fd561/what-s-new-in-ltspice-24-1
- https://www.analog.com/en/resources/technical-articles/ltspice-how-to-import-third-party-models.html
- https://www.analog.com/en/resources/technical-articles/ltspice-using-an-intrinsic-symbol-for-a-third-party-model.html
- https://ez.analog.com/design-tools-and-calculators/ltspice/a/faqs-docs/FD3270/create-a-symbol-from-adi-subcircuit-or-library-file
- https://analogdevicesinc.github.io/ltspice-reference/ai_ref/CIRCUIT-ELEMENTS-REFERENCE.html
- https://www.analog.com/en/resources/technical-articles/ltspice-simple-idealized-diode.html
- https://www.analog.com/en/resources/technical-articles/spice-differentiation.html
- https://www.analog.com/en/resources/technical-articles/ltspice-models-of-iso-7637-2-iso-16750-2-transients.html
- https://www.analog.com/en/resources/technical-articles/ltspice-speed-up-your-simulations.html
- https://ltspicehelpmanual.azurewebsites.net/LInductor.htm
- https://ltspicehelpmanual.azurewebsites.net/RResistor.htm


---

## 八、落地状态（v2.2.1 · 2026-12-20）

本报告 §五 的 P1 两项、P2 的钳位/版本/实机验证已随 **v2.2.1** 落地并上线（release `20261220-194615`）：

| 项 | 状态 | 落地内容 |
|---|---|---|
| P1 电感 `Rser=0` | 已完成 | 电阻 Ls、3 类电容 ESL、电感 Lmain、磁珠 Lfb、晶体 Lm 共 5 处生成点（覆盖全部 29 类示例的 L 行）统一追加 `Rser=0`；测试遍历全部示例断言 |
| P1 输入解析兼容 | 已完成 | `Units.parse` 改 LTspice 语义（大小写不敏感：M/m=毫、Meg=兆、F/f=飞法、mil=25.4µ），支持 RKM（3k4/4R7/R5/1M5/2Meg2）与尾部单位词；示例/帮助的兆统一改 Meg；大写 M/F 歧义在日志顶部发「⚠ 单位提示」；参数面板提示同步 |
| P2 钳位收敛性 | 已完成 | 运放/比较器/LDO 钳位改 LTspice 理想二极管 `D (Ron/Roff/Vfwd/Epsilon)`，消除 N 过小告警；实测运放输出 ±15.00025V、比较器 −1.25mV/5.00125V |
| P2 真仿真验证 | 已完成 | 本机 LTspice 26.2.1 实机 9 类网表全过（记录见 `docs/ltspice-sim-verify-20261220.md`）；并追加修复 LDO 满载压差锁死（PMOS 加 `LAMBDA=0.02`、W/L=100u/100u、`Vgmax=Vdo+|Vth|`） |
| P2 版本与文档 | 已完成 | 文档按 LTspice 24.1–26.x 口径；新版 §六清单已由实机核对完成 |
| P3 符号细节/一键打包 | 已完成（v2.2.2） | `.asy` 已加 `SYMATTR ModelFile <base>.lib`（仅基础名）且整份纯 ASCII；MOV 注释/日志 `^` 改 `pow()`/`**`；新增「全部打包 (.zip)」（store+CRC32，含 `.lib/.asy/.asc/README.txt`），测试 18→21 项 |

**实机结果摘要**：电感 1A→52.0mV（DCR 0.052Ω，无附加 1mΩ）；电阻 TC 27°C→10.0V、127°C→10.1V；
双向 TVS ±14.495V@±1A、±20.155V@±31A；MOV 369V→1.000mA、±710V→±100A；
运放跟随器 SR=0.5974V/µs、终值 4.997V；LDO 4.4V→3.3007V、5V→3.3009V、3.8V→2.8512V、3.0V→2.0520V；
比较器 1V/4V 输入→−1.25mV/5.00125V；最终测试日志无告警无错误。

---

## 九、P3 落地（v2.2.2 · 2026-12-20）

按 §五 P3 三项全部完成并发布（release `20261220-195522`）：

- `.asy`：`SYMATTR ModelFile <base>.lib` 仅基础文件名；Description 去除非 ASCII、破折号改 `-`，整份符号 ASCII 文本。
- MOV：输出注释与日志统一 `pow(...)`/`**`，全部 29 类示例网表与日志扫描 0 处 `^`。
- 一键打包：`zipBlob` 零依赖生成 store+CRC32 ZIP；`<base>.zip` 内含 `.lib/.asy（如有）/.asc/README.txt`；
  Python `zipfile.testzip()` 通过；线上登录态实测下载 `LM393.zip` 4 文件 4171B 正常。
