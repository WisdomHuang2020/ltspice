# RELEASE_NOTES · LTspice 模型构建器

版本号单一来源：`VERSION`（同步 `src/lib/siteConfig.js` 的 `VERSION`、`react-vite/package.json`、
`package-lock.json`；`deploy.sh` 会在发布前校验三者一致）。

## v2.3.0 · 2026-12-20（验证测试台 + MCP 实测 + 工程加固）

**新增「验证测试台 .cir」导出：29 类器件一键在本地 LTspice 用 `.meas` 核对模型；并用本机官方 MCP 实测 29/29 通过。**

- **验证测试台（.cir 模板）**：新增 `src/lib/testbench.js`，为 29 类器件各生成一份纯文本网表：`.lib <base>.lib`（同目录基础名引用）+ 示例激励 + 恰好一条分析指令 + `.meas` 自动测量 + `.end`。输出面板新增「验证 .cir」按钮；「全部打包 (.zip)」自动加入 `<base>.cir`（含子电路 5 文件 / 无子电路 4 文件）；README 增加运行与 `.meas` 对照说明。
  - 关键测试口径：电感 1A→52mV、电阻 1mA→10V；三电容 1mA 恒流充电 ΔV/Δt 求 `C_eff`；磁珠 100MHz `|Z|=599Ω`；晶体 fs 附近 `Zmin=50Ω`；MOV 369V→1mA/±710V→±100A；TVS 1A→13.69V、31.1A→20.17V；运放跟随器 SR=0.600V/µs；比较器 1V/4V→−1.25mV/5.001V；LDO 满载 3.0/3.8/4.4/5.0V→2.0520/2.8512/3.3007/3.3009V。
- **LTspice MCP 审核与实测**：确认本机 LTspice 26.2.1 自带官方 `ltspice-mcp-bridge.exe`（MCP 2025-03-26，附着 GUI pid 32976 / 127.0.0.1:7764，token 鉴权），暴露 19 工具 + 14 份官方参考资源；自建只读 MCP 客户端 `tools/ltspice-mcp.mjs` 与回归脚本 `tools/verify-testbenches-mcp.mjs`，经 MCP `open_design → start_simulation → 轮询 → get_spice_log` 实机跑完 29 类测试台 **29/29 PASS，0 告警 0 错误**（`get_raw_info` 读取 LM358 `.raw` 12519 点正常）。报告：`docs/ltspice-mcp-audit-20261220.md`，原始产物 `.deploy-artifacts/ltspice-mcp-20261220/`。
  - 实测修正：LTspice 仅允许一条分析指令（磁珠测试台改单一 `.ac`）；AC `mag()` 默认 dB → 加 `.options meascplxfmt=polar`；`.step temp` 下 `.meas OP` 只输出首点 → 热敏改单 `.temp 25` + 注释；电容/晶体加 1G 避免浮空告警；运放阶跃脉宽 20µs→24µs 使 24µs 终值采样落在高电平；IGBT/SCR/TRIAC/TVS/齐纳注释参考值按实测校正。
- **工程加固（吸收 ADI/LTspice/QSPICE 实践）**：
  - `ErrorBoundary` 兜底：组件崩溃不再整页白屏（带重新加载/复制错误信息）。
  - 参数模板备份：新增 `src/lib/templateStore.js`，支持导出/导入 JSON、校验器件与字段、按内容去重、合并去重、30 条上限；模板条新增「导出备份 / 导入备份」。
  - 器件搜索增强：支持中文/英文/型号/厂商/别名（LDO、TVS、MOV、MOS、运放、晶振等），搜索结果显示示例型号，方向键上下选择、Enter 确认、Esc 清空。
  - 测试 21 → **24 项**：新增 29 类 `.cir` 结构断言、关键测试台口径断言、模板备份往返/校验/去重/上限断言；zip 断言更新为含 `.cir` 与 README 验证步骤。
- 版本 2.3.0 四端同步；`npm test` 24/24、`npm run build` 通过；线上发布 release `20261220-201742`（上一版 `20261220-195522` 可回滚），`assets/index-DJUayyyY.js`（281,384 B，gzip 91,857 B）+ `assets/index-C-a4ukyl.css`；`verify_site.js` PASS 11 / WARN 1 / FAIL 0；无头 Chrome 线上 13/13 通过（含下载 `.cir`、zip 5 文件含 `.cir`、模板备份 JSON、搜索/键盘选择），线上 zip 解压后经 MCP 再跑通过。

## v2.2.2 · 2026-12-20（已发布，release 20261220-195522）

**P3 三项一起落地：`.asy` 符号细节、MOV 注释记号一致性、一键 zip 打包。**

- **`.asy` 符号细节**：
  - 新增 `SYMATTR ModelFile <基础文件名>.lib`（仅基础名，不写路径），与 LTspice 26.0.0+ 自动生成符号行为一致；同目录 `.lib` 随包分发。全部 20 类子电路示例生成的符号均带该属性。
  - `Description` 过滤为纯可打印 ASCII：全角破折号/连字符统一为 `-`，中文等非 ASCII 字符去除；整份 `.asy` 为 ASCII 文本，避免 LTspice 按 ANSI 读写时乱码（如 `LM358 - Texas Instruments`）。
- **MOV 注释/日志记号一致性**：`(|V|/Vcl)^α`、`Vcl^α`、`A/V^α` 统一改为 `pow(|V|/Vcl, α)` / `A/V**α`（LTspice 中 `^` 是布尔 XOR，网表本身一直用 `pow()`）；扫描全部 29 类示例生成的网表与日志，不再出现 `^`。
- **一键 zip 打包**：新增零依赖 ZIP（store 方式 + CRC32，UTF-8 文件名）打包器；输出面板新增「全部打包 (.zip)」按钮，一次下载 `<fileBase>.zip`，内含：
  - `<base>.lib`、`<base>.asy`（仅 `.SUBCKT` 模型）、`<base>.asc`（仍为 UTF-16LE BOM）、`README.txt`（同目录摆放步骤 + `.lib`/`ModelFile` 基础名引用说明 + 内置符号用法 + 单位后缀提醒）。
  - 无子电路模型不含 `.asy`，README 给出内置符号说明。zip 可被 Python `zipfile` / 资源管理器正常解析，CRC 全部通过。
- **测试 18 → 21 项**：新增 `.asy`（ModelFile 仅基础名、Description ASCII 化）、带子电路 zip 打包（解析中央目录/本地头、CRC32、.asc BOM 与内容逐字节比对）、无子电路 zip（无 .asy + README 内置符号说明）；MOV 回归补充无 `^` 断言。
- 版本 2.2.2 四端同步；新产物 `assets/index-D1aDJWUg.js`（239.55 kB，gzip 86.03 kB）+ `assets/index-DCwk-cjt.css`；
  `deploy.sh` 门禁 21/21 通过；**已发布上线**（release `20261220-195522`），`verify_site.js` PASS 11 / WARN 1 / FAIL 0；
  线上实测 `v2.2.2`、新产物无 qoder 字样，登录态实测下载 `LM393.zip`（4171B，4 个文件，`zipfile.testzip()` 返回 None，`.asy` 含 `ModelFile LM393.lib`）。
  回滚上一版 `releases/20261220-194615`。

## v2.2.1 · 2026-12-20（已发布，release 20261220-194615）

**按 ADI/LTspice 学习报告（`docs/adi-ltspice-study-20261220.md`）修复 P1 项；并用本机 LTspice 26.2.1
完成首次实机仿真核对（追加修复 LDO 与钳位二极管）**

- **电感显式 `Rser=0`**：全部生成器的 L 元件（电阻 `Lser`、3 类电容 `Lesl`、电感 `Lmain`、磁珠 `Lfb`、
  晶体 `Lm`）统一追加 `Rser=0`，关闭 LTspice 默认 1mΩ 串联电阻（26.0.0 起默认值）。
  示例影响：薄膜电容 ESR 10m→不再被加至 11m；电感直流电阻精确等于 DCR 52mΩ；测试遍历全部 29 类示例断言所有 L 行。
- **输入解析遵循 LTspice 语义（P1）**：`Units.parse` 大小写不敏感（`M/m`=毫、`Meg`=兆、`F/f`=飞法 1e-15、
  `mil`=25.4µ）；支持 RKM 记法（`3k4`=3.4k、`4R7`=4.7、`R5`=0.5、`1M5`=1.5m、`2Meg2`=2.2Meg、
  `10uF`/`10kΩ` 尾部单位词）；示例与帮助中兆改 `Meg`（55Meg/10Meg/27Meg/8Meg/8.002Meg/1Meg）；
  `10M`、`100F` 等歧义写法在生成日志顶部给出「⚠ 单位提示」（M=毫、F=飞法），不再静默误读；
  参数面板提示更新为 LTspice 约定。
- **LTspice 26.2.1 实机核对追加修复**：
  - **LDO**：v2.2.0 在 1A 满载、Vin=4.4V 时因饱和区零余量 + 钳位落在 0.17V 锁死；PMOS 模型增加
    `LAMBDA=0.02` 并改用理想二极管钳位，`Vgmax=Vdo+|Vth|`；W/L 改 100u/100u（同比值，消除“尺寸偏小”提示）。
    实测 4.4V→3.3007V、5V→3.3009V、3.8V→2.8512V、3.0V→2.0520V。
  - **钳位二极管**：运放/比较器/LDO 改 LTspice 理想二极管模型（`Ron/Roff/Vfwd/Epsilon`），
    消除极小 N（1e-3/0.05/0.01）“too small, numerical problems”告警；
    实测运放输出钳位 ±15.00025V，比较器输出 −1.25mV / 5.00125V（0/5V 轨内）。
- **实机仿真结果（LTspice 26.2.1，Windows；详见 `docs/ltspice-sim-verify-20261220.md`）**：
  电感 1A→52.0mV（=0.052Ω）；电阻 TC 1mA@27°C→10.0V、127°C→10.1V；双向 TVS ±14.495V@±1A、
  ±20.155V@±31A；MOV 369V→1.000mA、±710V→±100.0A（对称）；运放跟随器 ±5V 阶跃
  SR=0.5974V/µs（标称 0.6，−0.4%）、终值 4.997V；LDO 与比较器同上；最终测试日志 0 告警 0 错误。
- **测试 15 → 18 项**：更新单位解析用例（LTspice 语义 + RKM）、新增大写 M/F 歧义日志提示、全部示例 L 行
  `Rser=0` 检查、比较器钳位检查；LDO 用例补 `LAMBDA/100u` 与理想二极管断言。
- 版本 2.2.1 四端同步；新产物 `assets/index-C6I9eSTt.js`（235.99 kB，gzip 84.39 kB）；
  `deploy.sh` 门禁 18/18 通过；**已发布上线**（release `20261220-194615`），`verify_site.js` PASS 11 / WARN 1 / FAIL 0，
  线上实测加载 `index-C6I9eSTt.js`、顶栏 `v2.2.1`、无 qoder 字样。回滚上一版 `releases/20261220-182916`。

## v2.2.0 · 2026-12-20（已发布，release 20261220-182916）

**按全量审查报告 `docs/full-audit-20261219.md` §5 修复模型理论错误**

- 双向 TVS：反并联 → 背靠背共阴极双齐纳（`D1 1 3` / `D2 2 3`），Rs 按
  `Vclamp = BV + Vf(Iclamp) + 2·Rs·Iclamp` 重新校准（示例 SMBJ12CA：每管 Rs=91.38mΩ；
  31.1A 时 19.9V，1A 时约 14.3V，不再 1V 早导通）。
- MOV：反并联稳压管 → 对称幂律行为源 `Bmov` + 泄漏 `Rleak`
  （`I=sgn(V)·Iref·(|V|/Vcl)^α + V/Rleak`），`alpha` 真正参与计算；示例在 369V 约 1mA、
  710V 为 100A，325V 峰值漏电流约 1mA 量级。单段幂律仅保证这两个标定点，输出注释已说明。
- 运放：压摆率限流从增益级之前移到唯一高阻节点，去掉产生 100× 放大的 `Egain` 后级
  （改为 `gm=Avol/Rp`，`Rout MID OUT`）；实际输出 SR = `I_slew/Cp` = 标称值
  （示例 LM358：0.6V/µs，原先实际 60V/µs），DC 开环增益仍为 Avol=100dB。
- LDO：新增栅极钳位（`Vgmax` + `DclampL`/`DclampH`，`Vsg ≤ Vdo+|Vth|`），
  满载压差 Vdo 真正约束输出（Vin=4.4V→3.3V，Vin=3.8V→约 2.7V）；
  误差放大器输出不再摆到 −kV 级，PMOS VTO/KP 计算同步。
- 电阻：TC 分支改用标准 `tc=` 语法（去掉 `.MODEL ... RES` 写法与模型名占位示例）；
  Ls/Cp 与 TC 并存时 TC 写入 `Rmain` 并在日志给出换算结果（不再静默丢弃）。
- 电感：固定串联 `Rac` 改为并联损耗 `Rp=(ωL)²/(ωL/Q−DCR)`；DC 电阻恢复 = DCR
  （示例 52mΩ，不再被抬高到 1.48Ω），796kHz 处 Q 保持 35.0。
- IGBT：新增近似复核日志（示例 Vce_sat 处按三极管区估算 Id≈19.2A，目标 20A，偏差 −4.0%）。
- 清理 qoder 残留：6 个组件去掉 `qoderProps` / `data-qoder-*`；删除死文件
  `src/qoder-design-runtime.jsx`、`canvas-design.html`、`canvas-selection-bridge.js`
  （根目录 / public / dist）与 `dev:design` 脚本；新构建产物无 qoder 字样。
- 测试 8 → 15 项：新增双向 TVS / MOV / 运放 SR / LDO 压差 / 电感 DC 电阻 / 电阻 TC 数值回归，
  `VERSION` 改为向上查找（不再依赖 `tests/` 固定层数）。
- 版本 2.2.0（`VERSION` / `package.json` / `package-lock.json` / `siteConfig.js` 同步）；
  `site/` 已同步新产物 `assets/index-B5UBXyCp.js`（234.47 kB，gzip 83.51 kB）。
- **已发布上线**（2026-12-20，release `20261220-182916`）：按用户决定未等 LTspice 24.x 实机核对，
  直接经 `deploy.sh` 发布并冒烟/真浏览器实证通过（PASS 11 / WARN 1 / FAIL 0）；
  线上顶栏显示 `v2.2.0`，加载 `assets/index-B5UBXyCp.js`（无 qoder 字样）。
  LTspice 24.x 实机核对（双向 TVS、MOV、运放跟随器阶跃、LDO 扫描、带 TC 电阻/电感）建议后续补做；
  如发现语法或结果问题可回滚上一版 `releases/20261219-172037`。

## v2.1.1 · 2026-12-19

**意见反馈管理页签可用**

- 站点凭据中的管理员账号角色由 `viewer` 升为 `admin`（原地转换记录格式并沿用原口令哈希，
  未改口令、未动其它账号）；同时刷新服务器会话文件里的角色，已登录页面刷新即可看到
  「反馈管理」页签，不必重新登录。
- 反馈管理页签实测通过：顶栏出现「管理员」标识；面板两个页签（提交反馈 / 反馈管理）；
  首轮验证时现存留言 #1 正常显示、条数文案与删除按钮齐全。随后 17:19:19 一条来自浏览器（Edge）
  的删除请求把 #1 删除（非脚本所为；脚本只建并删了临时留言 #2）。
  最终以临时留言 #3 走完整链路：界面提交 → 列表可见 → 界面删除 → 恢复空态，
  专项实证 `PASS 21 / FAIL 0`；库内当前 0 条留言。
- 移动端修复顶栏横向溢出：`≤660px` 时 `.header-right` 允许换行（原有在线徽标、管理员徽标、
  反馈按钮、配色、登录账号菜单单行放不下，会顶出横向滚动条）；截图确认无溢出、底部抽屉正常。
- 补登记站点归属：`owner_gate.sh` 读服务器 `/var/lib/site-owner/`，与 `site_owner.py` 的
  `/var/lib/wd-owners/` 是两套库；已两处都登记 `wisdom`，发布第 1/6 步均通过。

**说明**：该账号为管理员后，知道访问口令的人都能查看/删除反馈；后续要收紧可拆独立管理员账号。

## v2.1.0 · 2026-12-19

**架构（按 `docs/stack-decision-20261219.md` 的 A 档裁剪决议）**

- 新增 `src/api/http.js` 统一请求层：会话、反馈、管理接口只从这里走，错误统一抛 `ApiError`。
- 新增 `src/lib/siteConfig.js`：版本、API 前缀、能力开关、反馈白名单单一来源。
- 新增 `tests/core.test.mjs`（Node 内置 test runner，零新依赖，8 项）：29 类器件目录、单位后缀、
  名称清洗、生成内核、导出产物、白名单、契约错误、版本一致性；`deploy.sh` 发布前必跑。
- 新增 `VERSION` 与 `RELEASE_NOTES.md`；`deploy.sh` 增加「版本一致 + 单测」门禁。

**接入线上登录服务增强能力**

- 重启 `wd-auth-spice.service` 加载磁盘上的增强版 `auth_server.py`（角色、反馈库、附件、管理接口），
  会话落盘，重启不掉线。
- 新增意见反馈面板：正文/联系方式/同意勾选/最多 3 个附件（base64，白名单与服务端一致），
  自动带当前页面；Esc 关闭、点遮罩关闭、窄屏底部抽屉。
- 顶栏显示在线人数 `n/20`、管理员标识、反馈入口；角色 admin 时多出「反馈管理」页签
  （列表、附件下载、删除）。当时账号为 `viewer`。
- 实测：缺 consent 返回 400 `consent_required`；成功提交返回 `{ok:true,id}`；
  `viewer` 读列表返回 403。

**界面与功能**

- 参数模板：保存 / 载入 / 删除当前器件与参数（localStorage，最多 30 套）。
- 快捷键 `Ctrl/Cmd + Enter` 直接生成模型。
- 新增徽标、模板条、反馈面板样式，全部走 `--t-*` 派生令牌，8 套配色自动适配。
- 清理 11-09 外部工具注入的 `data-qoder-*` 标记，修复 `ParamsPanel.jsx` 的双逗号语法错误，
  主 JS 从 249 KB 降到 234 KB（gzip 82.55 kB）。

**修复**

- `.asc` 导出补上 UTF-16LE BOM（字节 `FF FE`）：此前缺 BOM，LTspice 可能按 ANSI 读成乱码。
  由产物级测试断言守住。
- 发布链路同步到新服务器：《网站部署信息表.txt》的 IP 与 SSH 私钥更新为当前有效值；
  在新服务器补登记站点归属（管理人 wisdom）；`deploy.sh` 默认不再覆盖
  `/etc/nginx/conf.d/spice.conf`（含反馈/管理增强路由），只有 `--regen-conf` 才下发。
- `deploy.sh` 清理临时私钥时先做 `cygpath -u` 归一化，避免带盘符路径被 `rm` 拒绝而残留密钥。
- 在线上限对齐线上 20（按 IP 去重名额），站点名对齐 `LTspice 模型构建器`。

**实证**：发布后 `PASS 11 / WARN 1 / FAIL 0`（冒烟 + 桌面/移动截图，控制台 0 报错）；
反馈面板专项 `PASS 11 / FAIL 0`；匿名首页与 `/assets/*` 均 302；
第 21 个登录挤掉最早会话（`?r=kicked`）。

**已知遗留**：反馈库里有一条自动化验证留言（id=1），需管理员删除；
`docs/stack-decision-20261219.md` 里写的是 Vitest，本机未安装，改用 Node 内置 runner（用例可直接迁移）。
