# P067 SDD 开发交接包 V1.0（仅计划，不代表启动编码授权）
## 0 基线、范围和状态
产品真源 docs/pm/PRODUCT_PLAN.md；交互真源 docs/design/UX-CONTRACT-V1.0.md；此前批准 docs/plan/P067-Product-Review-V1.0.md。当前PLAN，Human 1已经选定C紧凑高效风，品牌规格已认可，但原型真实运行证据及正式Design Freeze尚未完成；不得把本文件写入READY或自动开始开发。
首版是两主页面离线PWA，B增强间隔模式，禁止新增AI/云端/账号/复杂报表。
## 1 软件架构与模块
建议轻量TypeScript + Vite（具体版本/许可由开发前Reuse Audit确认）+ IndexedDB标准API或成熟薄封装+已有成熟i18n；静态托管。分离 domain/dateMath、domain/records、storage/repository、storage/importExport、ui/home、ui/history、ui/sheets、ui/settings、pwa/offline。
所有业务操作走repository事务；视图不得自己修改缓存真相。Service Worker只缓存静态壳与必要资源，不缓存个人数据到不受控外部服务。
## 2 模型与约束
Item{id:UUID,name:string,createdAt:ISO,updatedAt:ISO}; Event{id:UUID,itemId:UUID,occurredOn:'YYYY-MM-DD',createdAt:ISO,updatedAt:ISO}; Settings{schemaVersion:number,theme:'LIGHT'|'DARK'|'SYSTEM',language:'FOLLOW_SYSTEM'|'zh-CN'|'en'}。
索引：events按 itemId+occurredOn 唯一、occurredOn全局倒序。删除事项关联事件在同一事务内完成；UI默认不暴露硬删事项。日期是local plain date，不做UTC瞬时解析回推。
计算：event最新日期 Dn、次新 Dn-1，today本地日期 T；elapsed=calendarDays(T)-calendarDays(Dn)，lastGap=calendarDays(Dn)-calendarDays(Dn-1)。对事件排序后实时计算；数据为空返回null，不输出负天数。必须有闰年/DST/年末/时区模拟测试。
## 3 完整Task分解与依赖顺序
| Task | P级 | 前置 | 交付与验证 |
|---|---|---|---|
| T01 | P0 | 已选C并认可品牌规格；需原型真实测试/设计冻结证据 | 冻结Design token、视觉状态、导航、原型对应图 |
| T02 | P0 | T01 | 初始化项目与静态构建，锁依赖版本/License，基础路由和无障碍 |
| T03 | P0 | T02 | Item/Event schema、版本迁移、事务CRUD、唯一约束 |
| T04 | P0 | T03 | 日历日算法与测试（跨年、闰日、DST、跨区） |
| T05 | P0 | T03-T04 | 首页、空态、快捷记一次、添加、已有事项选择 |
| T06 | P0 | T03-T05 | 详情、补记、重命名、时间线、编辑/删除、确认 |
| T07 | P0 | T03 | JSON导出导入、完整性校验、原子导入/失败回滚 |
| T08 | P0 | T02 | 主题三态、英文中文、系统跟随、持久化 |
| T09 | P0 | T05-T08 | PWA manifest、Splash、图标、SW、离线缓存及异常反馈 |
| T10 | P0 | T05-T09 | 自动化集成、导航/键盘/safe-area/无障碍/输入异常 |
| T11 | P0 | T10 | 手机自带浏览器与Safari实机取证、修复、回归 |
| T12 | P0 | T11 | 安全HTTPS部署、备份恢复演练、首次发布用户签收 |
| T13 | P1 nonblocking | T05 | 搜索及最久/最近排序，不影响P0主流程 |
全部Task推进时独立验证不可把代码编译当最终产品验收。
## 4 API/无外部依赖
无网络业务API、无Key、无用户账号，个人记录不上云。仅静态资源部署走HTTPS。可先用开发者既有账号/临时域名，不采购域名。PWA自带浏览器安装能力存在差异，以实机证据决定提示文案，不能强制“安装成功”。
## 5 A/B/C/D全阶段前置反查
A（开工前硬阻塞）：Design Freeze最终品牌四项与交互原型用户批准；MCP写入项目目前已可用，但转发登记尚未完成，故不能READY。
B（开发者自办）：本地构建、UI组件复用审计、DB事务、测试、构建和预览、PWA资产、可访问性、备份保护。
C（可替代）：正式域名/部署平台暂不可达则使用localhost或临时HTTPS预览；GitHub未核验不妨碍本地实现和测试，绝不擅自push。
D（发布和实机才需）：用户登录授权目标部署平台（未核实）、提供或保持真实Redmi设备及自带浏览器测试条件、iPhone Safari测（未核实）、首次发布用户签收。
反事实：若无正式域名，T01-T10仍可完成；若设备不可用，T01-T10继续但T11不能声明PASS；若GitHub push未授权，所有本地阶段仍可推进；若数据导入失败则不允许替换原库。
## 6 测试矩阵
T03重复名称、同日唯一、删除最后事件；T04日历差；T05重复点击/离线保存；T06补记插入与编辑冲突；T07损坏JSON/版本不符/跨库重复/中断/导入后对账；T08三主题/系统切换/英文长文案/持久化；T09安装、安全区、离线刷新；T11真实Redmi浏览器/iOS Safari；T12部署/回滚/签收。
测试取证回写 docs/qa/P067-AC-Matrix.md（AC唯一结论），不在其它表伪造PASS。每项附路径/录屏/设备/步骤/结果。
## 7 代码质量、安全与操作约束
- Web输入作为纯文本渲染；禁止innerHTML插入用户事项名称；无遥测、无个人事件上传；数据导出告知敏感性。
- 导入数据大小限制、schema和日期严格校验、事务原子性、重复检测；不可逆删除二次确认。
- 禁止通过GUI模拟或任意CLI向开发者投递任务；使用现有唯一云转桌链，在000登记及获批后另行创建READY。
- 不改变已确认B模式；不要重造现有 ORCA 工具/角色；主目标小而深，不以新增页面换“完成度”。
## 8 Done Definition
代码、测试、真机与首次发布签收全部可核证后才可声明正式软件完成。本文件为开发交接计划完成，不是应用完成；首次发布前需Design Freeze与Human Gate。