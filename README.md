# LTspice 模型构建器（ltspice-model-builder）

[![CI](https://github.com/WisdomHuang2020/ltspice/actions/workflows/ci.yml/badge.svg)](https://github.com/WisdomHuang2020/ltspice/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/WisdomHuang2020/ltspice?sort=semver)](https://github.com/WisdomHuang2020/ltspice/releases)
[![Version](https://img.shields.io/badge/version-2.3.0-blue)](VERSION)

面向硬件工程师的**纯前端** LTspice 模型生成工具：选择器件类型、填写数据手册参数，一键生成符合 LTspice 26.x 语义的 `.lib` 模型、`.asy` 符号、`.asc` 示例原理图与 `.cir` 验证测试台，并可整包下载（`.zip`）。

> 在线站点 <https://www.spice.wx-seastar.cn/> 为授权成员登录制；本仓库是可直接构建、测试、本地运行的完整源码。

## 功能特性

- **29 类器件，5 大分组**
  - Passives（7）：Resistor、Capacitor (Ceramic / Electrolytic / Film)、Inductor、Ferrite Bead、Crystal (XTAL)
  - Protection（3）：Varistor (MOV)、Thermistor (NTC / PTC)
  - Diodes（7）：Diode (Signal / Schottky / Zener / Rectifier)、TVS Diode、LED、Photodiode
  - Transistors（9）：BJT (NPN / PNP)、MOSFET (N / P)、IGBT、SCR、TRIAC、GaN FET、SiC MOSFET
  - ICs（3）：Op-Amp、Comparator、LDO Regulator
- **面向 LTspice 26.x 的语义处理**：`M/m`=毫、`Meg`=兆、`F`=飞法；支持 `3k4 / 4R7 / 1M5` 等 RKM 记法；对易歧义写法实时提示；理想二极管 `D(Ron= Roff= Vfwd= Epsilon=)` 用于钳位/限幅。
- **可运行的验证测试台 `.cir`**：每类器件自带一份纯文本测试网表——`.lib` 基础名引用 + 示例激励 + 单条分析指令 + `.meas` 自动指标，在本地 LTspice 运行即可把结果与注释中的参考值对照。
- **一键打包**：`全部打包 (.zip)` 输出 `<型号>.lib`、`<型号>.asy`（有子电路时）、`<型号>.asc`、`<型号>.cir`、`README.txt`，解压到同一目录即可使用。
- **模板与体验**：参数模板保存、JSON 备份导入导出（去重、校验、上限 30 条）；型号/厂商/别名搜索（如 LDO、TVS、MOV）与键盘导航；深/浅色主题；`ErrorBoundary` 兜底。
- **零依赖测试**：`node --test` 运行 24 项测试，覆盖模型公式数值、LTspice 语义回归、导出产物（`.asy` 纯 ASCII、`.asc` UTF-16LE BOM、ZIP 结构与 CRC32）和测试台结构。

## 快速开始

要求 Node.js ≥ 18（CI 使用 Node 22）。

```bash
cd qwenwork/canvas/mw749nb404jchhte/react-vite
npm ci          # 安装依赖
npm run dev     # 本地开发（http://127.0.0.1:5173）
npm test        # 运行 24 项单元测试
npm run build   # 产出 dist/
```

## 验证生成的模型（本地 LTspice）

下载的 `.zip` 解压到同一文件夹后：

```bash
# 命令行批处理：输出 <型号>.log，查看 .meas 行与参考值对照
"LTspice.exe" -b -Run <型号>.cir
```

仓库 `tools/` 提供 LTspice 26.2.1 官方 MCP 桥接客户端与回归脚本（零依赖）：

```bash
node tools/ltspice-mcp.mjs status          # 查看本机 LTspice MCP 实例
node tools/verify-testbenches-mcp.mjs      # 29 类测试台实机回归（需已打开 LTspice）
```

相关核对记录见 [`docs/`](docs)：理论审查、LTspice 学习笔记、实机仿真核对、MCP 实测报告。

## 目录结构

```
VERSION                     版本单一来源（SemVer）
RELEASE_NOTES.md            版本变更记录
spice_基础版.html           早期单文件版存档（含 MIT 许可声明，不参与构建）
docs/                       理论审查、LTspice 学习与实机核对报告
tools/                      LTspice MCP 客户端与验证台回归脚本
qwenwork/canvas/mw749nb404jchhte/react-vite/
  src/lib/modelEngine.js    纯计算内核：29 类器件参数 → SPICE / .asy / .asc
  src/lib/testbench.js      .cir 验证测试台模板
  src/lib/exportHelpers.js  .asy/.asc/ZIP 打包与下载
  src/lib/templateStore.js  模板 JSON 备份（校验/去重/上限）
  src/components/           Header、DeviceTree、ParamsPanel、OutputPanel 等
  tests/core.test.mjs       24 项零依赖测试
.github/workflows/          CI（测试 + 构建）与 Release（标签触发）
```

## 版本管理与发版约定

- **版本号单一来源**：根目录 `VERSION` 与 `react-vite/package.json`、`package-lock.json`、`src/lib/siteConfig.js` 的 `VERSION` 四处必须一致，CI 与发布流程均会校验。
- **仓库对象格式**：本仓库使用 Git **SHA-256** 对象格式；工作流已设置 `GIT_DEFAULT_HASH=sha256` 以兼容 `actions/checkout`，克隆请使用 Git ≥ 2.42（GitHub 2026-12 起公开预览的 SHA-256 仓库，普通 clone 会自动匹配格式）。
- **分支模型**：`main` 保持可构建可测试；功能与修复走短分支 / PR，CI 通过后合并。
- **发布流程**：更新四处版本号与 `RELEASE_NOTES.md` → 提交 → 打附注标签 `vX.Y.Z` 并推送；标签触发 `Release` 工作流自动校验版本一致、跑测试与构建、生成构建产物包并创建 GitHub Release。
- **发布记录**：线上部署细节见私有运维记录（不入库）；公开变更以 [GitHub Releases](https://github.com/WisdomHuang2020/ltspice/releases) 与 `RELEASE_NOTES.md` 为准。

## 声明

- 模型面向工程估算与教学演示，属于基于数据手册参数的简化近似（如 IGBT/SCR/TRIAC 采用简化双晶体管锁存，误差已在生成日志中标注），不替代厂商官方 SPICE 模型、数据手册或真实工况验证。
- 本项目未附 License 文件；如需开源授权请先与作者确认。
