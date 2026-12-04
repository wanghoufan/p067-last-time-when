> **历史提案状态：SUPERSEDED / NOT_IMPLEMENTED（2026-11-03）。** 用户已明确批准“IndexedDB 本地数据 + 手机 JSON 手动导出/导入 + GitHub Pages”，不实施本文件的 Supabase Auth/云数据库/离线云同步或数据库管理员审批。当前可执行新计划：docs/plan/P067-Local-Only-PWA-Execution-Plan-V1.3.md。保留本文件只用于决策历史，禁止误作为当前开发基线。

# P067｜跨设备云数据库与部署架构变更计划 V1.2
- 时间：2026-11-03
- 状态：CHANGE REQUEST / AWAITING ORCA DB-ADMIN REVIEW；未获得数据库管理员 APPROVED_FOR_EXECUTION，禁止数据库 DDL、Expose/GRANT/RLS 生产调整
- 旧基线：docs/plan/P067-Development-Execution-Plan-V1.1.md（已经 GUI_SENT 给 TRAE CN 的 P067 主开发者；不得复用其 task_id 或覆盖回执）
- 用户反馈：换手机自动找回记录、统一Supabase共享数据库、选择明确的静态PWA托管、支持手机本地导出/导入JSON；按中央Supabase/SQL/Docker/后台服务SOP及DB管理员独立审批执行
- 适用性：保留C紧凑高效视觉、B增强间隔、首页/历史两Tab；不要顺带添加新页面/统计/推送。
- 权威约束：项目 docs/sop/supabase.md V1.4；docs/sop/docker.md V1.1；docs/sop/sqlite.md；docs/sop/background-services.md；docs/roles/db-admin.md；数据库管理员仓库接入包 00/01/02 和审核三态结论。
- 路径 /Users/zzymima0000/.agents/AGENTS.md：用户指定的中央文件；Mac Mini Project Reader 禁止绝对路径读取，已通过本项目同步下发的SOP做可验证约束。由本地开发者在实际Mac直接核查该中央文件及更高优先级新版本，不得以本次镜像副本取代中央真源。

## 1. 结论与部署选型
架构：**PWA 静态站点（优先 GitHub Pages，前提是仓库公开状态经GitHub实时核验；Cloudflare Pages Free为同级可行备选/回退） + 共享 Supabase personal-use 项目 + 独立业务 Schema last_time_when**。
- GitHub Pages：用户2026-11-03明确表示P067仓库已公开，若实时公开状态核验通过，GitHub Free即可托管静态PWA，优先使用；不需要本地后台服务或Docker常驻。**本轮两次GitHub连接器仍显示private，必须在正式发布前复核仓库可见性与Pages设置，不得虚报已public/已上线**。Cloudflare Pages静态资产请求免费、Free每月500次构建，作为等价备选/回退。
- GitHub Pages资格：GitHub Free 支持从公开仓库发布；P067 owner用户报告已公开，但GitHub连接器最新元数据暂仍返回private，可能存在状态未同步或目标仓库不一致。上线前再次检查Settings→General可见性、Settings→Pages权限以及外部匿名访问；不擅自改仓库权限。Pages上线网站公开，不能把密钥/个人记录打进静态构建产物。
- GitHub Pages非无限额，官方限制网站≤1GB、soft bandwidth约100GB/月、构建soft 10次/小时。若用户现有订阅支持private Pages也可正式评估。
- 当前 Supabase MCP读到两个在线项目：personal-use `yacgnikzvutbpoqvokth`（共享正式目标，ap-south-1）；backup-test-use `pgcynnllqjfxdvdbotlh`（非授权生产写入目标，不擅自当隔离验证库）。personal-use数据库读出约19MB；Free定价上限每project数据库500MB、5GB egress/月、50000MAU，1周无活动可能暂停、总共2个active免费项目。
- P067只需轻量文本元数据；即使18位用户、每人上千次事件通常不构成容量瓶颈；但必须按业务数据加索引与审计并定期量化数据库增长，不能对行数/空间保证无限。
- 不创建新Docker容器、LaunchAgent、后台守护程序；将来若改为Mac mini自托管，须按Docker四目录和后台服务登记制度另开变更。

## 2. 数据真实来源与换机流程
1. 登录前：本机可离线建临时事项/事件，但标示“仅保存在本机”，绝不显示“已同步”；允许本机JSON导出。
2. 登录后且云端可用：Supabase是唯一权威云端数据源；同账号在新手机登录后从 last_time_when Schema读取属于自己的完整事项/事件，恢复首页与历史。
3. 本机IndexedDB是离线队列与读取缓存，不是另一套云端主库。登录时，未登录的本机草稿要显示预览、数量、重复项和明确“导入我的云端记录”选择，禁止自动静默整库合并/覆盖。
4. 断网可新增/编辑/删除，写入outbox并显示“待同步”；重连顺序记录级上云；收到成功回执且重新拉取记录（另一手机验证跨端）才能显示“已同步”。不能用Realtime事件当保存成功。
5. 跨设备并发：revision版本条件更新；0行返回冲突→获取云端现值、标示冲突并由用户决定保留哪个版本，不用本地updated_at时间戳默默覆盖。已删除事件需tombstone（deleted_at/revision）或等价同步删除协议，防离线手机把旧记录重新上传。
6. 数据私密：所有表owner_user_id归属auth.uid()，每个用户只能访问自身。不得用前端user_metadata或客户端自报owner判断权限。
7. 退出账户不会清除云端数据；设备清理本地数据前明确告知未同步队列可能丢失。

## 3. 数据模型候选（仅供管理员审查；不是生产DDL）
Schema: last_time_when（业务隔离，不用public，不复用habit_tracker/prompt_manager；Schema只有管理员批准后由共享平台仓Migration创建）。
表：items、events；settings(本机主题/语言)保留本地，不新增云端表。
- items: id uuid PK, owner_user_id uuid NOT NULL references auth.users(id), client_id uuid NOT NULL（稳定客户端幂等键）, name text(非空长度限制), created_at,updated_at timestamptz, revision int NOT NULL DEFAULT1, deleted_at nullable。
- events: id uuid PK, owner_user_id uuid NOT NULL, item_id uuid NOT NULL, client_id uuid NOT NULL, occurred_on date NOT NULL, created_at,updated_at timestamptz, revision int NOT NULL DEFAULT1, deleted_at nullable。
- items需要 unique(id,owner_user_id)、unique(owner_user_id,client_id)；events跨表外键 (item_id,owner_user_id) references items(id,owner_user_id)，unique(owner_user_id,client_id)。同一事项同一发生日期仅一条**有效**记录；软删除/重记如何约束需管理员审查索引设计（例如where deleted_at is null的部分唯一索引）。
- 删除/更新应通过受控条件revision流程；DB trigger确保 revision 单调增加，owner不可变；不用客户端传入的owner未经服务器校验。JSONB不替代常规结构列。
- Expose+GRANT+RLS+Policy四层逐项审核；RLS显式 TO authenticated，并对SELECT/INSERT/UPDATE/DELETE分别限定 auth.uid()=owner_user_id（UPDATE同时USING和WITH CHECK）；默认禁止匿名访问、跨Schema访问。
- 不需要Supabase Storage（手机JSON下载由浏览器生成文件），不需要Realtime（首版以页面进入/重连/手动刷新后主动读为准），无SECURITY DEFINER Function；如为revision服务需触发器，不得给PUBLIC可执行权限。
- 任何新要求如共享记录、匿名公开查看、MCP令牌、全文搜索、复杂统计，单独送审，不在本次权限范围内。

## 4. 身份认证与迁移
- 优先复用共享项目现有认证模式；建议免密码邮箱登录（Magic Link / OTP）或已有Google登录，取决于现有provider配置和移动自带浏览器真实可用性。不能为了P067擅改共享Auth Site URL、邮件/SMTP/OAuth全局设置。
- 先只读检查已有Auth provider、redirect白名单与现有项目回调；新PWA HTTPS域名加入Redirect列表须经数据库管理员审批与所有受影响项目回归。
- 不暴露 service_role/数据库密码/secret，浏览器仅包含公开 URL 与publishable key，所有权限由RLS执行。
- 若已有本机旧JSON：预览版本/来源/重复项→选择“仅导入本机”或“导入我的云端”→对云端逐条验证幂等插入或显式冲突处理；不提供无警告“一键全量替换云端”。

## 5. 手机备份导入导出（必须实现，不依赖Supabase Storage）
- 设置弹层有“备份到手机”和“从文件恢复”；不新增第三Tab。优先使用标准浏览器Blob文件下载；支持系统分享/Files保存时可选用navigator.share(files)与权限检测，但必须回退到普通下载，尤其兼容小米/红米内置浏览器与iOS Safari。
- 导出范围：用户当前选择的“已同步云端数据”快照或“本机未同步草稿”两类，标签和文件名明确；不得混淆；可增加用户明确选择的“完整备份（含待同步数据）”且记录来源/同步状态。
- JSON格式可版本化：schema_version、exported_at、app_name、items、events、source_mode、counts；不含账号凭证/token、密码、外部用户数据。下载文件的保管/共享与敏感性在用户操作时提醒。
- 导入大小限制、格式/版本/日期/UUID/归属映射/孤儿引用/重复事件/未来日期校验；展示“新事项多少、事件多少、冲突多少”，用户确认后才执行。
- 本机导入使用IndexedDB事务；云端导入执行记录级幂等上传并检查确认，失败保留待处理状态并可重试，不整库覆盖。不得在未获审计批准时提供“替换整个云端数据库”。
- 真实换机演练：旧手机记录→登录新手机看到数据→新手机补记→旧手机重读同步→导出手机JSON→断网本机导入→重新登录明确处理导入冲突。验证删除、改名、重复导入不产生重影。

## 6. 数据库管理员审批与责任（严格按照本地SOP）
独立审查由 ORCA Task Manager 直派 **db-admin**（固定本机`000-alw-数据库管理专家`工作区，实际规范指定材料目录`alw丨数据库管理专家/项目审查丨P067-上次啥时候/`，以管理员当前仓库真源为准）。
- 新接入材料：01_接入申请模板 25项无空项；含 Schema/表/列/主键/复合归属FK/唯一约束/索引/四层权限/并发/幂等/导入/备份/发布方案。对照02_自查清单全部标注真实证据。
- 管理员审核结果仅三态：APPROVED_FOR_EXECUTION、CHANGES_REQUIRED、BLOCKED；未批准禁止生产DDL/Exposed Schemas/GRANT/RLS/Auth全局修改或生产Migration。
- Migration正式真源只在【平台丨共享 Supabase 数据库】仓库；业务仓不得维护第二份生产migration。隔离PG16需要：可复现验证脚本+全部auth等桩+结果文件，正确顺序，至少两次迁移运行零错；包括RLS越权、策略角色、PUBLIC执行授权、owner复合外键、revision条件更新、客户端幂等、恢复验证。
- Database admin仅审核、提出问题与明确下一阶段；唯一发布人受控发布到共享正式库，发布前备份、发布后RLS/Advisors与跨项目回归；Supervisor监督审查，不得由业务开发者冒充管理员批准。
- 本次云端工具可提供只读事实（personal-use active healthy、约19MB、目标共享ref），**没有进行生产DDL变更、没有拿到db-admin结论，也没有运行PG16隔离验证**。
- 本次工具没有“创建子代理/向ORCA db-admin直派”的实际能力：因此此处明确交给 P067 已运行的 TRAE主开发者按当前 ORCA/主开发者职责发起接入材料与审核；不得假称已调用管理员或获批。

## 7. V1.1 Task更改与工作并行
- T01/T02（环境与工程）：继续；读取/.agents/AGENTS.md与权威SOP先行核对。
- T03（存储）：改为双层：Supabase登录后云端主库 + 本机IndexedDB缓存/离线outbox；数据库DDL只在db-admin审批之后实施。
- T04（日期算法）：不变，纯日历日期差；不得时区漂移。
- T05/T06（首页历史）：不变，增加云端保存/未同步/冲突状态轻量反馈，避免首屏复杂化。
- T07（备份）：扩为手机本地JSON双向导入导出 + 云端逐条安全导入/去重冲突；真实小米和Safari浏览器实测。
- T08（主题品牌）：不变；增加已有Supabase Auth轻量登录弹层和账户状态，设置仍在抽屉。
- T09（PWA）：不变，静态托管优先GitHub Pages（实际public核验后），Cloudflare Pages回退；预览可用临时HTTPS。GitHub项目站必须将Vite base、manifest start_url/scope、SW注册scope、静态资产路径设为`/p067-last-time-when/`；不使用根路径硬编码。
- T10（集成QA）：增加RLS、双设备CRUD、重连幂等、并发revision、云端保存刷新、备份隔离恢复、配额观察及跨工具权限验证。
- T11（真机）：升级为两手机跨端同步+小米系统浏览器文件保存/导入+Safari文件选择。
- T12（发布）：优先GitHub Pages，目标项目地址预计为`https://wanghoufan.github.io/p067-last-time-when/`（**仅预期地址，当前未核验实际已部署**）；核对实际Pages启用状态、Actions/发布源与登录redirect、HTTPS、缓存更新与PWA安装。若无法满足则选Cloudflare Pages。生产push/Pages设置更改需要授权，首次发布签收仍需用户。
- T13（优化）：不变。
- 新增T03A（数据库管理员接入申请与独立审查）：与界面/日期/本地离线层并行推进；未获审批，其他非DB任务不能停工。

## 8. 阶段依赖、预算与阻塞分类
A（不能越过的真实门）：DB管理员三态放行后才实施共享库DDL/Expose/RLS/Auth改动；真实生产发布及Auth全局配置须具体授权。当前已投递V1.1，需在同项目交接新变更避免开发者继续按旧版建本地主库。
B（开发者可自行做）：Cloudflare Pages静态预览/试运行配置（如果现有权限）、本地IndexedDB+outbox、日历/界面、JSON下载上传、PG16隔离测试材料、Auth客户端集成与UI。
C（可替代）：GitHub Pages若连接器仍显示private或Pages不可用，则先使用Cloudflare Pages/临时HTTPS预览，绝不擅自更改仓库可见性；无正式域名不阻塞开发。
D（最后由用户操作）：现有认证提供者需登录/授权、Cloudflare生产权限、手机浏览器真实登录/文件导入/跨设备操作、首次发布用户签收。当前这些平台权限不能臆测已具备。
部署预算：GitHub Pages并非无限额，受网站体积、带宽soft limit与Actions构建配额约束；不要将网站发布等同于云数据同步。按Supabase项目总DB占用、egress与Auth MAU而非单Schema统计；少量文本占用低，需监控真实增长与免费暂停风险。Cloudflare Free静态资源请求免费，builds上限500/月（回退方案）。GitHub repo为public时源码公开；发布前检查没有.env、service_role、令牌、个人JSON和私密数据。禁开发时顺带开付费项目、购买域名、部署常驻容器。
## 9. 测试证据与交接要求
数据库审核材料按SOP放入DB管理员唯一工作区，P067业务仓只保存产品/代码和对其审批结论的引用，不自建数据库治理正本。P067 `docs/qa/P067-AC-Matrix.md`追加换机、云端持久化、导入/导出/权限/预算告警的AC，并记录原型和正式APP验收分层。
当前V1.2是变更草案及实施建议，不是已经通过数据库管理员的生产执行许可。旧V1.1已经GUI_SENT，不能更改旧回执或重复投递。下一步由TM发起同项目明确变更任务并确保开发者收到新规范，db-admin独立审查后执行数据库变更。

## 10. 2026-11-03 仓库可见性变更核查
- 用户声明：「仓库已公开」。GitHub Apps 的get_repo与search_repositories在当次核验仍报告`visibility=private`，故当前证据结论是“用户报告公开，连接器尚未确认”，不是“已验证public”。不必重复要求用户确认，继续安排可做工作。
- 首选托管顺序调整为**GitHub Pages（public核实后）→ Cloudflare Pages Free备选**。PWA采用GitHub项目子路径`/p067-last-time-when/`，需要构建base、资源URL、manifest scope/start_url、Service Worker及OAuth/Magic Link回跳路径全部一致。登录回调受共享Supabase Auth全局配置约束，管理员审查前不擅改。
- 上线前需检查真实构建、有效URL与外部访问；不自动开启Pages或push代码。已公开的源码仓及GitHub Pages公开站不得放置账号密钥、数据库密码、个人备份JSON或生产数据。
