# 架构与构建事实｜上次啥时候（WhenLast / P067）

> 常驻事实位：只放「改代码前必须知道」的稳定事实。踩坑进根 `agent.md`，风险进 `docs/risks.md`，现势进 `docs/handoff/HANDOFF.md`。
> 上限 150 行 / 10,240 字节，超了先删过时事实再保留新的。

## 1. 这是什么

- 一句话定位：本地优先的「上次做某事是什么时候」记录工具，记录事项与发生日期，显示距今天数、最近两次间隔与全局历史。
- 交付形态：响应式 Web / PWA（可添加到主屏幕，离线可用）。
- 部署位置：GitHub Pages 已上线（详见 §5），首次发布签收待用户。

## 2. 技术栈与目录

| 项 | 值 |
|---|---|
| 语言 / 框架 | TypeScript 5.9 + Vite 7；vanilla DOM（无 UI 框架） |
| 构建命令 | `npm run build`（`tsc --noEmit` + `vite build` + `node scripts/build-sw.mjs`） |
| 启动命令 | `npm run dev`（开发）；`npm run preview`（预览构建产物） |
| 测试命令 | `npm test`（vitest run，5 文件 67 用例）；`npm run qa:e2e`（浏览器 E2E 48 条）；`node scripts/verify-subpath.mjs`（子路径 PWA）；`node scripts/scan-public.mjs`（公开仓敏感扫描） |
| 数据库 | 原生 IndexedDB，库名 `whenlast`，版本 `1` |

| 路径 | 职责 |
|---|---|
| `src/domain/` | 日期算法、记录计算、类型 |
| `src/storage/` | IndexedDB 连接与升级、仓储事务、导入导出 |
| `src/ui/` | 首页、历史、详情、设置、弹层、确认、主题等 DOM 渲染 |
| `src/i18n/` | 中文 `zh-CN` 与英文 `en` 字典、语言解析 |
| `src/pwa/` | Service Worker 注册 |
| `public/` | `manifest.webmanifest`、`sw.js` 模板、`icons/` |
| `scripts/` | `build-sw.mjs`（预缓存注入、manifest/index 链接断言）、`e2e-qa.mjs`、`gen-icons.mjs`、`verify-subpath.mjs`、`scan-public.mjs` |
| `tests/` | date / records / repository / importExport 单测 |
| `docs/pm/` | 产品计划 |
| `docs/qa/` | 验收矩阵与证据 |
| `docs/design/` | 设计方向与原型 |

## 3. 关键约定

- 构建基址：`vite.config.ts` 中 `base: './'`，产物按相对路径引用，适配子路径部署。
- IndexedDB schema v1：`items`（`nameKey` 唯一索引）、`events`（`itemId`、`occurredOn`、复合 `itemDate` 唯一索引）、`settings`；升级入口集中在 `src/storage/db.ts` 的 `upgradeDb`。
- 同日唯一：由 `itemDate` 复合唯一索引约束，同日重复记录不得写入。
- 日期以 `YYYY-MM-DD` 纯日期字符串存储与计算，避免时区漂移。
- 主题：`LIGHT` / `DARK` / `SYSTEM`，写入 `documentElement.dataset.theme`，偏好持久化到 `settings`。
- 多语言：`FOLLOW_SYSTEM` / `zh-CN` / `en`；不支持的系统语言回退 `zh-CN`。
- PWA：`public/sw.js` 为模板，`npm run build` 时由 `scripts/build-sw.mjs` 注入预缓存清单并断言 `dist/sw.js`、`dist/manifest.webmanifest`、`dist/index.html` 存在，**并断言 index.html 含相对路径的 manifest 与 apple-touch-icon 链接**；SW 注册仅在 `import.meta.env.PROD` 生效。
- 构建产物：`dist/`（已 gitignore）。
- 分支与提交口径：公开仓已发布（单 commit）；后续 push / commit 需用户明确指令。
- 环境变量与配置来源：无必需环境变量，不含密钥。
- Tab 结构：三 Tab（首页/统计/历史）+ 设置/记录/详情弹层；统计页只读派生，不写库。
- 记录（events）可选字段：`amountCents`（分，正整数）与 `nextDueOn`（YYYY-MM-DD）；缺省表示只记时间。IndexedDB 无索引变更，`DB_VERSION` 仍为 1。
- 月均口径：`总花费 ÷ (首条带价记录日期 → 最后一条的 nextDueOn 或按平均间隔推算) 天数 × 30`；无下次买且无间隔样本时不估算。
- 标签（2026-12-04）：`Item.tags?: string[]`，预置 `chores|health|sport`（显示 杂事/健康/运动），自定义标签存原文；`MAX_TAGS=5`、单标签 ≤8 字；空数组不落库；导出仅非空时带 `tags`，导入做数组/长度/去重校验（错码 `INVALID_TAGS`）。
- 首页分区：按距上次天数 0 / 1–7 / 8–30 / 31–90 / 91–180 / >180（未来日期与 null 归「更久」）；卡片一行＝名称＋金额（仅上次记录带价时）＋`今天/N 天前`＋行内「记一次/修改/补填」；「下次买/剩余天数」已从首页、详情、记一次、事件编辑全部移除，`nextDueOn` 字段保留但不再展示/写入/排序。
- 标签筛选：`AppState.tagFilter: string|null` 首页与统计共用（null=全部，`__untagged`=未分类）；筛选 chips 只列已被使用过的标签，未用过的不显示。
- Android 构建：Gradle 需 JDK 21（`export JAVA_HOME=/opt/homebrew/opt/openjdk@21`），Capacitor 8 插件声明 toolchain 21，JDK17 会失败。

## 4. 验证与门禁

- 本地自测：`npm test` → 67/67 PASS。
- 构建：`npm run build` → typecheck + vite build + SW 断言通过。
- 浏览器 E2E：先 `npm run build`，再 `npm run qa:e2e`；脚本自行管理 `preview`（默认 4179）并驱动 system Chrome（playwright-core），当前 48/48 PASS。
- 子路径验收：`node scripts/verify-subpath.mjs` 把 dist 挂到 `/p067-last-time-when/` 后自检 7 项，须 `SUBPATH-RESULT: PASS`。
- 公开仓扫描：`node scripts/scan-public.mjs` 须 `PUBLIC-SCAN-RESULT: PASS`（跟踪文件 45 个，仅产品源码）。
- 发布前必须通过：单测、build、E2E；真机（Redmi 已完成，iPhone 待补）；首次发布用户签收。
- 线上门禁：Pages 发布后回读首页、`manifest.webmanifest`、`sw.js`、图标与主 JS，均须 200 且 SW 版本为新产物。
- 已知不稳定项：`qa:e2e` 依赖本机 Chrome 与 4179 端口可用。

## 5. 部署与托管

| 项 | 值 |
|---|---|
| 仓库 | `wanghoufan/p067-last-time-when`（PUBLIC）https://github.com/wanghoufan/p067-last-time-when |
| 线上地址 | GitHub Pages https://wanghoufan.github.io/p067-last-time-when/ |
| Pages 配置 | `build_type=workflow`：由 GitHub Actions 构建并发布，非分支直发 |
| workflow | `.github/workflows/deploy-pages.yml`（push `main` 或 `workflow_dispatch`；Node 20 → `npm ci` → `npm run build` → 上传 `dist` → `deploy-pages`） |
| 构建命令 | `npm run build`（typecheck + vite build + SW 注入），产物 `dist/` |
| 子路径适配 | `vite.config.ts` 中 `base: './'`，产物资源按相对路径引用 |
| 部署 run | V1.1：`41558124929`＝success；V1.3：`8d77967` 上线；0.1.1：`main` = `9adb5a1`（`.pwa` 后缀修正）；0.1.2：`main` = `4880758`，run `42144195692` success（Capacitor 壳 + 墨蓝 + 紧凑列表） |
| 线上 SW 版本 | `whenlast-v1-98f27e104821-mw4arqlt`（2026-11-06 部署，`sw.js` 200；manifest 哈希 `98f27e104821`） |
| 线上回读 | 2026-11-03：首页、`manifest.webmanifest`（`application/manifest+json`）、`sw.js`、`icons/icon-192.png`、`assets/index-CuK3tXdr.js`、`assets/index-DlyVke7t.css` 均 200；Note 12 Pro 离线从桌面图标启动并新增记录 |
| 包与版本 | 包名 `whenlast`，`package.json` `version: 0.3.1`；软件内「关于」显示 `0.3.1+20261209`；已装 OPPO PLG110（2026-12-09）。正式登记构建：0.3.1(7)，SHA `30be796f…`，commit `21d40e4`；OPPO 已于 2026-12-09 21:42 覆盖安装该包（versionCode 7，firstInstallTime 未变，数据 19 事项/38 条） |
| 历史与备份 | 单 commit `b0d17c1`（45 文件，仅产品源码）；旧 head `44703fb` 被 force-with-lease 覆盖、GitHub 上不可达；旧 `.git` 备份于 `~/.local/share/p067-backup/git-before-public-20261103.tar.gz` |
| 治理文件 | `docs/`、`AGENTS.md`、`agent.md`、`.project.yaml`、`经验一句话.md`、`scripts/model` 等不随 git 跟踪，仅本地保留 |

## 6. Android 原生壳（Capacitor 8）

| 项 | 值 |
|---|---|
| 形态 | Capacitor 8 封装现有 Vite 产物（`webDir: dist`），数据仍在本地 IndexedDB，无后端 |
| 应用标识 | appId `com.wanghoufan.whenlast`；应用名「上次啥时候」；versionName `0.3.1` / versionCode `7`；release 包仍用 debug 证书（正式签名 R19 未开始） |
| 构建 | `npm run build` → `npx cap sync android` → `cd android && ./gradlew assembleDebug`；JDK 21 + Android SDK 36 |
| 产物 | `android/app/build/outputs/apk/debug/app-debug.apk`（约 4.6 MB） |
| 原生适配 | SW 在原生壳内跳过；导出=Filesystem Cache + Share 分享面板；导入=SAF 文件选择器；返回键=弹层→关闭 / 历史→首页 / 根→退出；状态栏图标跟随应用主题；图标方案 A、主色墨蓝 `#2F4A7E`，由 `scripts/gen-android-assets.mjs` 生成 mipmap 与 splash |
| 真机 | Redmi Note 12 Pro（Android 14 / HyperOS V816）；adb 安装须先解锁屏幕，否则 `INSTALL_FAILED_USER_RESTRICTED` |
| 证据 | `docs/qa/evidence-P067/2026-11-05-android-app/` |