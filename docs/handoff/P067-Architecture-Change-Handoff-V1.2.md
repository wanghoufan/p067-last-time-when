> **历史提案状态：SUPERSEDED / NOT_IMPLEMENTED（2026-11-03）。** 用户已明确批准“IndexedDB 本地数据 + 手机 JSON 手动导出/导入 + GitHub Pages”，不实施本文件的 Supabase Auth/云数据库/离线云同步或数据库管理员审批。当前可执行新计划：docs/plan/P067-Local-Only-PWA-Execution-Plan-V1.3.md。保留本文件只用于决策历史，禁止误作为当前开发基线。

# P067 V1.2 变更交接说明（ORCA Task Manager及主开发者）
- 本地已核实V1.1旧任务`TASK-P067-20261102-DEVELOPMENT-EXECUTION-V1.1`状态`SENT`，2026-11-02 23:38:42+08:00 TRAE CN真实GUI_SENT。禁止将旧SENT回滚READY、重复投递或伪造新回执。
- 2026-11-03 用户提出架构更改：数据换机云恢复、共享Supabase Schema、手机本地JSON导入导出、明确托管平台、按中央SOP数据库管理员审查。
- 新方案：`docs/plan/P067-Architecture-Change-V1.2.md`；UX补充`docs/design/P067-Cloud-Sync-UX-Addendum-V1.2.md`；AC-20—AC-26。
- 开发者读`/Users/zzymima0000/.agents/AGENTS.md`及项目内`docs/sop/supabase.md`V1.4、`docs/sop/docker.md`、`docs/sop/background-services.md`，不依赖云端猜测中央文件。
- 当前可以继续做UI、B间隔算法、离线、手机文件导入导出；**不要**以仅本地库作为最终架构，不要对Supabase执行DDL/GRANT/RLS/Expose/Auth全局变更。
- 请由现有ORCA Task Manager直派db-admin子代理到固定`000-alw-数据库管理专家`；材料必须提交管理员唯一工作区（按接入包00指引与01模板25项+02自查清单），不可把业务仓作为正式审核资料的第二真源。
- db-admin按规范给出APPROVED_FOR_EXECUTION / CHANGES_REQUIRED / BLOCKED，附独立PG16验证三件套及实际证据，审核人不能被主开发者自审替代。生产Migration由【平台丨共享 Supabase 数据库】仓唯一发布流程管理。
- 用户2026-11-03报告P067仓库已公开。部署首选改为GitHub Pages（公开状态实时核实并确保Vite base/SW/manifest符合子路径），Cloudflare Pages备选；GitHub连接器同日仍报private，尚不能宣称公开状态已验证。仓库公开不代表已开启Pages，也不能自动push或上线。
- **当前V1.2是变更草案，未获最新计划专门批准，不能创建新READY；新变更进入既有云转桌队列前，先核验旧SENT与回执，避免重复任务。**
