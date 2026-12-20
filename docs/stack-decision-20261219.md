# 技术选型决议表 — LTspice 模型构建器

- **日期**：2026-12-19
- **档位**：A · 内部业务台（按本站实际裁剪，不照搬 v0.14.0 全套基线）
- **决策人**：wisdom
- **依据**：system-framework-choice 复盘模式；阶段 0 现场实测 + Q1–Q4/Q7 问答

## 1. 需求画像

| 维度 | 结论 | 来源 |
|---|---|---|
| 使用规模 | ≤20 人，单机部署；线上 20 名额按 IP 去重 | Q1 + 实测 |
| 核心产出 | 参数配置 → 生成 `.lib`/`.asy`/`.asc` 工程文件；29 类器件纯前端计算 | Q2 + 实测 |
| 部署环境 | 一台云机多站点，`/etc/nginx/conf.d/spice.conf` + systemd + Let's Encrypt，原子发布/回滚 | Q3 + 实测 |
| 维护人力 | 1 人兼职 vibe coding | Q4 |
| 报表精度 | 不适用，产物是纯文本而非打印件 | Q2 推断 |
| 存量数据 | **全新开始**：新架构建独立库，线上旧 `feedback.db`/凭据/会话另做一次性导入或归档 | Q7 |

**关键约束**（非功能需求，一条一句）：

- 登录管控链路必须保留：匿名 302 → 登录 200 → 带 Cookie 拿页面 → 退出 401 → 第 21 个登录挤掉最早。
- 登录页在 `<站点目录>/shared/__wd/`，不进 releases（否则回滚把人锁在门外）。
- `conf.d/spice.conf` 含反馈上传/管理等增强路由，发布**不得覆盖**；`auth_basic` 与 `auth_request` 不得同时生效。
- 《网站部署信息表.txt》为机密：IP/域名/密钥不落代码、配置、文档；每次部署现读。
- 单人维护：不引入需专职运维的组件（MQ、K8s、微服务、外部监控）。
- 现有纯前端产物已可跑（主 JS 249 KB 未压缩）；改造不得破坏首屏与 8 套配色主题。

## 2. 推荐栈

| 层 | 选择 | 版本 | 为什么 | 代价 |
|---|---|---|---|---|
| 仓库结构 | 单包 Vite SPA；`modelEngine.js` 提升为无 DOM/IO 的纯内核并加单测 | 现状 | 唯一值得隔离的是计算内核 | 暂无共享契约包；加 API 时再补 |
| 前端框架 | **保持 React + Vite**，不引 React Router | 18.3.1 / 5.4.21（lock 实测） | 0 路由；主包 249 KB 未压缩，未达拆包阈值 | 长期停留在 18；将来多页面需一次集中升级 |
| UI 组件 | 沿用 `wd-theme.css` 8 套 `--t-*` + `styles.css`，不引组件库 | 现状 | 器件树+参数面板+代码输出，非表格密集后台 | 控件可用性靠自己兜，需补一轮可用性规范与回归截图（lessons 2） |
| 表单/校验 | 参数校验留在计算内核；新增请求体走服务端统一 `parse_body` | 现状+新增 | 现网无接口，暂不需要 react-hook-form/zod | 接口增多后需引入 schema 一处定义 |
| 服务端状态 | 无（纯前端 + 会话 Cookie） | 现状 | 不引 TanStack Query，无服务端缓存需求 | 将来有列表/轮询时再评估 |
| 后端 | **沿用并扩展 Python stdlib `auth_server.py`**，不换 Node 后端 | 线上增强版 | 已有角色/反馈/上传/管理接口、凭据哈希与会话状态 | 无中间件/契约层，需自己补薄路由表 + `parse_body` + 契约登记 |
| 后端模块化 | 新增能力按 `routes → service → repo` 放 `server/`，旧服务不动 | 新增 | 渐进解耦，不一次性重写 | 一段时间两种风格并存 |
| API 契约 | `CONTRACTS` 表（method+path→字段）+ 统一 `parse_body`；未登记成功 JSON 在测试环境 fail closed | 新增 | 对应 lessons 9/11，防漏登记与手写断言 | 每加接口必须登记并补拦截测试 |
| 前端代码组织 | `src/lib/` 内核 + `src/api/http.js` 统一请求层 + `src/components/` | 新增 api 层 | 请求与契约解析集中，组件不含 fetch | 多一层目录 |
| ORM / 迁移 | 不用 ORM；版本化 SQL 迁移文件，禁止启动补列 | 新增 | 对应 lessons 4，本地/线上库不漂移 | 迁移需人工写并纳入版本库 |
| 数据库 | SQLite（反馈库）；凭据仍 PBKDF2 哈希 JSON，不进 DB | 现状 | ≤20 人单机最优解，不是妥协 | 复杂关联查询回落原生 SQL |
| CSS | `wd-theme.css` + `styles.css`，不引 Tailwind 4 | 现状 | 8 套主题令牌与 IO/magnetics 互通 | 主题新增需手写令牌 |
| PDF / Excel | 不适用；产物 `.lib`/`.asy`/`.asc` 由 `exportHelpers.js` 生成 | 现状 | 无打印报表 | — |
| 测试 | Vitest 单测（29 类器件关键公式）+ 契约拦截测试 + 复用 Playwright 系统 Chrome E2E，**断言真实产物**（`.lib` 含 `.MODEL`/`.SUBCKT`、`.asc` 为 UTF-16LE `FF FE`） | 新增 | 只看截图查不出导出错误（lessons 6/13） | 要维护测试夹具与临时库 |
| 可观测性 | 结构化单行 JSON 日志 + 按路由模板的慢接口统计、慢阈值 env、指标端点受角色保护 | 补强 | 现有只有 `log()` | 进程内指标重启清零 |
| CI 门禁 | 把 `deploy.sh` 8 步当 verify+deploy，补 `test` 与产物断言；暂不上云端 CI | 现状 | 当前是 Win + Git Bash 本地发布 | 无独立 CI job，门禁依赖人跑脚本 |
| 发版/记录 | `VERSION` 单一来源 + `RELEASE_NOTES`，沿用 `releases/<ts>/` + `current` + `rollback.sh` | 补 VERSION | 现在版本散在目录时间戳与部署记录里 | 多一处需同步的文件 |
| 部署 | nginx conf.d 配置不覆盖 + 静态站原子切换 + 登录服务 systemd | 现状 | 保住登录与增强路由 | 配置手工改动需另走流程 |

## 3. 明确放弃的方案

| 候选 | 放弃理由（在什么条件下它才对） |
|---|---|
| Next.js App Router / SSR | 登录后内部工具，SEO/首屏收益为零，RSC 边界与缓存语义是纯心智成本 |
| React 19 + Vite 8 + React Router 7（A 档基线前端） | 现网 18/5 稳定、0 路由；**要上多页面/后台路由时再升** |
| Ant Design 5 / Tailwind 4 / shadcn | 与 8 套 `--t-*` 主题令牌冲突、要重做映射；**管理面板复杂到表格密集时再评估** |
| Hono / Fastify / NestJS | 换栈要迁移 PBKDF2 凭据哈希与会话格式，单人维护不划算；**要独立 API 服务时再议** |
| npm workspaces + `packages/{shared,core,charts}` | 12 文件单页工具；**出现第二个内核消费方（CLI/API）再拆包** |
| PostgreSQL / BullMQ / K8s / Redis / 对象存储 / 多租户 | ≤20 人单机、反馈量小，全是纯负担 |
| 成熟鉴权库（Auth.js/Clerk） | 已有会话服务且只服务单站，换库要重做一次性票据 SSO |
| HTML→PDF / Excel 当排版引擎 | 本站没有打印报表，产物是纯文本 |
| 路由级 `React.lazy` 拆包 | 0 路由；主包 249 KB 未压缩，**低于 872 KB 拆包收益线** |

## 4. 本次不做的事

- 不重写登录服务（保留 `auth_request` 链路与 `shared/__wd/` 登录页），不覆盖 `conf.d/spice.conf`。
- 不迁移线上旧 `feedback.db` 进新库（Q7 全新开始 → 另做一次性导入/归档）。
- 不引入 TS / zod 全量契约（第一阶段保持 JS；待独立 API 落地再引）。
- 不引入 React Router / 路由级懒加载（0 路由，包体未达阈值）。
- 不接云端 CI（先固化 `deploy.sh` 门禁）。
- 不做移动端原生 App（响应式网页足够），不做多租户与对外注册。
- 不引入消息队列、K8s、微服务、外部监控。

## 5. 自检结论

| 检查项 | 结论 |
|---|---|
| 报表/打印由谁负责 | 不适用；交付物由 `exportHelpers.js` 生成纯文本，非 Excel 排版 |
| 控件是否来自组件库 | **否**，已列为已知代价；补可用性规范 + 桌面/移动回归截图兜底 |
| 数据库迁移方式 | 版本化 SQL 文件，库内不补列 |
| 入参校验位置 | 服务端统一 `parse_body` + `CONTRACTS`，不手写 `as` 断言 |
| 响应契约覆盖 | 全部成功 JSON 登记；未登记路由测试环境直接失败、生产告警 |
| 前端懒加载 | 0 路由，不适用；已用实测包体（249 KB 未压缩）判定不需拆包 |
| 产物级测试 | `.lib` 内容断言、`.asc` UTF-16LE 字节断言；Playwright 系统 Chrome E2E |
| CI 门禁顺序 | `deploy.sh`：审查 → 打包 → 部署 → 冒烟 → E2E；build 在 E2E 之前，补 test 步骤 |
| 可观测性 | 结构化日志 + 路由模板指标 + 慢阈值 env；指标端点仅 admin |
| 运行时版本约束 | 待补 `engines`：Node ≥ 22、Python 3（线上 systemd 单元已固定） |
| 发版单一来源 | `VERSION` 同步 `RELEASE_NOTES` 与部署记录；一版一提交、原子切换 |
| 是否有过度设计 | 无：未引入 K8s/MQ/微服务/外部监控，A 档进程内指标足够 |

## 6. 待定事项

| 事项 | 需要谁定 | 期限 |
|---|---|---|
| 旧 `feedback.db` 是导入还是归档 | wisdom | 改造第二阶段前 |
| 管理面板规模是否触发组件库引入 | wisdom | 面板成型后 |
| 是否升级 React / Vite | wisdom | 出现多页面需求时 |
