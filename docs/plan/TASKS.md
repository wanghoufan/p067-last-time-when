# P067 开发任务跟踪｜Execution Plan V1.1

- 2026-11-02：详细计划 `docs/plan/P067-Development-Execution-Plan-V1.1.md` 已生成。
- 2026-11-03：T01-T10、T13 完成；T11 红米部分完成、iPhone BLOCKED（无设备）；T12 未授权，未执行生产发布与首次签收。
- 执行原则：完成 T01-T13 的全部可自主任务后才统一进入首次发布 Human Gate；普通 Task/审查/QA 检查点不是停工许可。
- 云转桌事实：P067已登记；V1.1已于2026-11-02 23:38:42通过TRAE CN GUI_SENT，当前SENT，不可重发。\n- 2026-11-03新增V1.2架构变更草案：共享Supabase云端主库/独立Schema、手机JSON备份导入、Cloudflare Pages候选与DB-admin审批；不将原T01-T10已完成的本机功能作废；新功能须增量开发/验收。\n- 数据库生产变更仍未获db-admin APPROVED_FOR_EXECUTION，勿用新需求倒推已实施或重写旧QA。

| Task | 优先级 | 状态 | 结果/证据 |
|---|---|---|---|
| T01 环境与C设计基线 | P0 | DONE | C 方向经用户确认；`docs/design/C-DIRECTION-DECISION-V1.0.md`；build PASS（`docs/qa/evidence-P067/build.log`） |
| T02 工程初始化 | P0 | DONE | `package.json`、Vite 7 + TS 5 构建通过；`docs/qa/evidence-P067/e2e-result.json` BUILD PASS |
| T03 IndexedDB事务 | P0 | DONE | 48/48 tests PASS（`npm test`，含 repository/records）；`docs/qa/evidence-P067/e2e-result.json` |
| T04 日期算法 | P0 | DONE | 48/48 tests PASS（`npm test`，含 date）；`docs/qa/evidence-P067/e2e-result.json` |
| T05 首页及快捷记录 | P0 | DONE | E2E AC-01/02/18 PASS；`docs/qa/evidence-P067/e2e-result.json` |
| T06 历史与更正 | P0 | DONE | E2E AC-04/05/06 PASS；`docs/qa/evidence-P067/e2e-result.json` |
| T07 数据备份恢复 | P0 | DONE | E2E AC-03/08/17 PASS；`docs/qa/evidence-P067/e2e-result.json` |
| T08 主题语言与品牌 | P0 | DONE | E2E AC-09/10/11/13 PASS；`docs/qa/evidence-P067/e2e-result.json` |
| T09 离线PWA | P0 | DONE | E2E PWA-OFFLINE/PWA-STATIC PASS；`docs/qa/evidence-P067/sw-state.json`、`pwa-static.json` |
| T10 浏览器集成QA | P0 | DONE | 41/41 浏览器 E2E PASS（system Chrome + playwright-core）；`docs/qa/evidence-P067/e2e-result.json` |
| T11 红米与iPhone真机验收 | P0 | PARTIAL | 红米 Redmi Note 11 5G + 小米浏览器 20.29 完成（device-01~11.png、pwa-static.json）；iPhone Safari BLOCKED（无设备，未验） |
| T12 部署与首次签收 | P0 | BLOCKED | 未获用户授权，未执行生产发布与首次签收；仅完成本地 build + preview（`preview.log`） |
| T13 搜索及长列表优化 | P1 | DONE | 搜索已实现且 AC-19 PASS（`AC-19-1-搜索.png`）；长列表未做专项性能压测 |
| T14 PWA 软键盘遮挡修复（0.1.2） | P0 | DONE | 根因：PWA 独立窗口下拿不到任何键盘视口信号；改为触屏含输入框弹层贴顶。Note 12 Pro + 小米浏览器 PWA 实测：弹层/输入框可见、微信输入法可输入、保存成功；浏览器标签页回归 PASS。证据 `docs/qa/evidence-P067/2026-11-03-keyboard-fix/`。**正式站仍 0.1.1，未发布** |

## V1.2增量Task（独立跟踪，不覆盖旧证据）

| 变更Task | 状态 | 说明 |
|---|---|---|
| C01 已实现功能保全 | VERIFIED_DOCS_ONLY | 已有48/48单测与41/41浏览器E2E文件回执；后续改动需重跑，非当前重新实测 |
| C02 数据库管理员接入方案 | NOT_STARTED | 唯一DB管理员仓提交25项模板、PG16三件套、独立审核 |
| C03 Supabase云端Schema/Auth | BLOCKED_DB_APPROVAL | 未获APPROVED_FOR_EXECUTION，不得生产DDL/Expose/RLS/Auth更改 |
| C04 IndexedDB离线outbox及revision | NOT_STARTED | 复用本地存储但改为缓存/队列，避免双主库 |
| C05 手机JSON导出/导入增强 | NOT_STARTED | 先保留已通过的本地导入导出，实现云端记录级安全恢复 |
| C06 双设备登录与冲突测试 | NOT_STARTED | Redmi+Safari实际登录，换机恢复/离线/删除同步 |
| C07 静态托管发布 | NOT_STARTED | GitHub Pages（public核验后）首选，Cloudflare Pages回退；权限、HTTPS、子路径、Redirect、首次签收另验 |

## 完成判据
任何 PASS 需链接 docs/qa/P067-AC-Matrix.md 中真实操作证据；失败先修复复验。不写与已有证据矛盾的状态。

## V1.3 本地换机收口（2026-11-03，正式执行基线新增）
- 用户批准：仅IndexedDB本地存储、手机JSON备份/导入、GitHub Pages首选；**V1.2云同步提案取消，未执行、未审批、未对共享Supabase进行任何DDL**。以 docs/plan/P067-Local-Only-PWA-Execution-Plan-V1.3.md 为增量唯一执行计划。
- 上方V1.2 C02-C07 属**历史提案未实施，不需要继续**；不要把它们当阻塞；V1.1已有T01-T10的测试证据保留。
- 旧V1.1投递 SENT 与 GUI_SENT 回执完整保留。2026-11-03 用户已批准增量 V1.3 并授权创建新 READY：`TASK-P067-20261103-LOCAL-ONLY-PWA-V1.3`。云转桌 MCP 当前任务已回读 READY，**未执行GUI发送**；L01–L11 仍待桌面开发者承接。
| 任务 | 级别 | 状态 | 验收 |
|---|---|---|---|
| L01 现状和公开安全预检 | P0 | DONE | 源码/AGENTS/Git 状态已核；增量缺口清单见 HANDOFF §1；公开仓 45 个跟踪文件仅产品源码 |
| L02-L03 手机导出与兼容 | P0 | DONE | `backupFileName` 秒级命名、下载提示、Web Share 渐进增强、先备份入口；AC-27 真机 PASS |
| L04-L05 导入预览、原子恢复 | P0 | DONE | 预检双计数/替换确认含两套数量/本机非空先备份；E2E AC-28/29 PASS；真机闭环 PASS |
| L06 换机说明及隐私 | P0 | DONE（iOS 部分 BLOCKED）| 设置内 3 步换机指引+数据丢失提醒+中英文案；AC-32 安卓 PASS、iOS BLOCKED |
| L07 GitHub项目站适配 | P0 | DONE（本机）| `verify-subpath.mjs` 7 项 PASS；修复 index.html 缺失 manifest/apple-touch-icon 并为 build-sw 加断言；AC-31 scan PASS；线上发布待 L10 |
| L08 浏览器回归 | P0 | DONE | 浏览器 E2E 48/48 PASS（新增 AC-27/28/29/32 共 7 条）；单测 51/51；build PASS |
| L09 真机跨机迁移 | P0 | DONE（iOS 部分 BLOCKED）| Redmi Note 12 Pro + 小米浏览器 20.29.1031010 + 正式 HTTPS：桌面图标启动→添加/历史→重开→飞行模式离线新增→图标应用导出 JSON（1610 B，3/3）→预检 4/4 vs 3/3→取消不变→确认替换→图标应用可见恢复结果（AC-34）；iOS 文件链路仍 BLOCKED |
| L10 Pages上线/首次签收 | P0 | PARTIAL（线上已部署，签收待用户）| 线上 `https://wanghoufan.github.io/p067-last-time-when/` 已提供 V1.3（origin/main = 8d77967，线上 index 与本地 dist SHA-256 一致）；首页/manifest/sw/资源 200；Note 12 Pro 线上 AC-33/34 复验 PASS。**首次发布签收仍需用户明确确认** |
| L11 文档收口 | P1 | DONE | AC 矩阵、TASKS、HANDOFF、risks、architecture-facts、agent.md、证据目录已更新 |

- 仓库公开状态 2026-11-03 已核实：GitHub get_repo/search_repositories 均显示 `wanghoufan/p067-last-time-when` 为 `public`（main分支）。L07无需再等待仓库转公开；Pages启用和真实发布、push授权仍待验证。

## AC-33/34 用户硬性验收（2026-11-03）
- **本期 P0 BLOCKING**：真实小米/红米手机的**自带小米浏览器**，必须实际点击“添加到桌面/添加到主屏幕/安装应用”，确认系统桌面出现「上次啥时候」图标；必须从真实图标点击启动、能添加/记一次/历史、关掉重开数据保留、飞行模式离线启动并新记录、手机JSON文件导出导入闭环。
- 测试优先 Redmi Note 12 Pro 自带浏览器；另可用 Note 11 5G 小米浏览器20.29；记录系统/浏览器版本及图标属于 WebAPK/独立窗口/网页快捷方式，网页快捷方式不得冒称独立PWA。**仅 Chrome、系统模拟器、manifest校验、SW注册或浏览器标签页测试不算PASS。**
- AC-33/34 真实录屏或连续截图、system desktop真实图标、导入导出文件证据为必须。任一未PASS→不报完整交付/不要求用户首次签收。
- 当前状态：**AC-33 PASS；AC-34 PASS（含小米浏览器 PWA 窗口不支持系统文件选择器的限制，导入在同一 origin 浏览器标签页完成）**。证据：`docs/qa/evidence-P067/2026-11-03-ac33-34-note12/`。首次发布签收仍待用户。
- V1.3 READY已经指向同一份原计划；手动转发时用其绝对路径。不另开重复云转桌任务，不改旧V1.1 SENT回执。

## 2026-11-13 新增：复购记录与花费统计（0.2.0 / versionCode 5）

| 交付 | 状态 | 验收 |
|---|---|---|
| events 可选 `amountCents` / `nextDueOn`，备份读写兼容 | DONE | 单测覆盖写入/清除/非法值/备份回环 |
| 「记一次」弹层：金额选填、下次买快捷项、同日补填/修改 | DONE | 真机 CDP：金额与下次买落盘、卡片联动、提示正确 |
| 统计 Tab：每项月均 + 合计，只记时间不计入 | DONE | 真机 ¥68.93 与手算一致；均价/间隔正确 |
| 详情与历史显示金额；事件编辑可改金额/下次买 | DONE | 真机详情 2 条价格记录 PASS |
| 真机验收与清理 | DONE | AC-35 PASS；`docs/qa/evidence-P067/2026-11-13-spending/`；用户原数据 3/3 不变 |
| commit / push / 发布 / 台账登记 | 待用户指令 | — |

## 2026-12-08 云端备份认证缺陷修复（代码已修，单测通过；真机未验收）

- 归属：**云端备份功能下的认证缺陷**，不是本地主库、不是业务数据结构问题。缺陷登记：`docs/qa/P067-CloudAuth-Defects-2026-12-08.md`。
- 证据级别：**代码确定、真机未复现**；代码基线 `b1f67c0`（working tree clean）。
- 约束：只改认证/请求层与必要接线；**不改业务功能与数据结构**（IndexedDB schema、备份 payload、UI 功能均不动）。
- 修复完成前不标 DONE；每条需补单测/定向验证，涉及真机的项按真机流程另行取证。
- 2026-12-08：F01–F07 代码修复完成，单测 87/87 PASS、typecheck/build PASS；**2026-12-09 已在 OPPO PLG110 完成真机验收：A1/A2/A3/A5/A6/A7 PASS，A4 设备端未复现（单测通过）**。证据：`tests/cloudAuth.test.ts`（13 用例）、`tests/cloudBackup.test.ts`（2 用例）、`docs/qa/evidence-P067/2026-12-08-cloud-auth/result.json`（原始 `*.log` 被 .gitignore 忽略，仅本机留存；build 为隔离输出，未覆盖 `dist/`）。

| 任务 | 对应缺陷 | 优先级 | 状态 | 修复范围 | 完成判据 | 证据 |
|---|---|---|---|---|---|---|
| F01 刷新请求去掉 publishableKey 头 | A1 | P0 | PASS_DEVICE（2026-12-09 真机通过） | `cloudbaseAuth.ts` 刷新分支 | 刷新请求不带 `Authorization`；新增守卫断言登录带头、刷新不带头 | `cloudAuth.test.ts`「刷新请求不带 Authorization，登录请求仍带 Publishable Key」；`cloudBackup.test.ts` |
| F02 刷新失败分类：仅确定性失效才清会话 | A2 | P0 | PASS_DEVICE（2026-12-09 真机通过） | `cloudbaseAuth.ts` 错误分类/退避 | 断网/超时/429/5xx 保留 refresh_token；仅 `invalid_grant`/`401+16` 清会话；负向单测覆盖 | `cloudAuth.test.ts` 失败分类 4 条用例 |
| F03 存储失败可识别，不假报持久化 | A3 | P1 | PASS_DEVICE（2026-12-09 真机通过） | `cloudbaseAuth.ts` `persist()` | 写入失败返回明确状态/置 `persistent=false`，调用方可感知；单测覆盖 | `cloudAuth.test.ts`「写入失败时返回会话但标记未持久化」；`settings.ts` 提示接线 |
| F04 刷新响应缺 `sub` 时用旧 userId 兜底 | A4 | P1 | FIXED_UNIT（设备端未复现，单测通过） | `cloudbaseAuthCore.ts` `buildSession()`/刷新调用 | 缺 `sub` 仍能保留有效会话；单测覆盖缺字段响应 | `cloudAuth.test.ts`「刷新响应缺 sub 时用旧 userId 兜底」 |
| F05 退出/切号与在途刷新代际隔离 | A5 | P0 | PASS_DEVICE（2026-12-09 真机通过） | `cloudbaseAuth.ts` 状态机 | 退出后旧刷新不得写回；并发单测覆盖 | `cloudAuth.test.ts`「并发读取只发一次刷新请求」「退出后在途刷新结果不得写回会话」 |
| F06 启动自动恢复/续期 | A6 | P1 | PASS_DEVICE（2026-12-09 真机通过） | `main.ts` 或 auth 初始化接线 | 冷启动主动 hydrate/refresh，失败退避且不阻塞本地功能 | `cloudAuth.test.ts`「restore 冷启动读盘」；`main.ts` 接线；`online` 监听器已在 A2 回网续期真机验证 |
| F07 业务 401 刷新一次后重试 | A7 | P1 | PASS_DEVICE（2026-12-09 真机通过） | `cloudBackup.ts` 请求封装 | 401 时刷新一次并重试；仍失败才抛 `CLOUD_AUTH`；单测覆盖 | `cloudBackup.test.ts` 两条用例 |

- **不新增**修复任务以外的功能；不把本表当作 SDD Lite 迁移，继续沿用现有 `docs/qa`、`docs/plan` 结构。
- commit / push / 真机验证仍需用户明确指令。
