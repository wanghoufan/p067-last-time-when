# A 路｜Day 1 初始需求反推 V1.0

## 文首元信息

- **生成时间**：2026-11-08（Asia/Shanghai）
- **A 路模型**：deepseek-v4.1-flash（继承主模型）
- **任务性质**：只读复盘，不修改任何业务代码、不做 git 写操作、不碰设备
- **输入范围**（全部为项目内相对路径）：
  - 需求真源：`docs/pm/PRODUCT_PLAN.md`
  - 审查与计划：`docs/plan/P067-Product-Review-V1.0.md`、`docs/plan/P067-Local-Only-PWA-Execution-Plan-V1.3.md`、`docs/plan/P067-Architecture-Change-V1.2.md`、`docs/plan/P067-Development-Execution-Plan-V1.1.md`、`docs/plan/TASKS.md`
  - 设计与 UX：`docs/design/UX-CONTRACT-V1.0.md`、`docs/design/C-DIRECTION-DECISION-V1.0.md`、`docs/design/P067-Cloud-Sync-UX-Addendum-V1.2.md`
  - 验收：`docs/qa/P067-AC-Matrix.md`、`docs/qa/evidence-P067/`（9 个批次目录，仅核对目录名与矩阵转述）
  - 交接与事实：`docs/handoff/HANDOFF.md`、`docs/architecture-facts.md`、`docs/risks.md`、`agent.md`、`经验一句话.md`、`README.md`
  - 代码与构建：`src/ui/*.ts`、`src/storage/*.ts`、`src/platform/backup-file.ts`、`src/i18n/index.ts`、`src/pwa/register.ts`、`src/main.ts`、`src/styles.css`、`index.html`、`public/manifest.webmanifest`、`capacitor.config.ts`、`android/app/build.gradle`、`android/variables.gradle`、`android/app/src/main/AndroidManifest.xml`、`package.json`、`scripts/build-sw.mjs`、`scripts/verify-subpath.mjs`、`scripts/scan-public.mjs`
  - git：`b0d17c1` → `8d77967` → `9adb5a1` → `4880758`（HEAD 与 origin/main 同步）
  - 线上实测：`https://wanghoufan.github.io/p067-last-time-when/` 产物内含 `0.1.2+20261103`，SW 缓存名 `whenlast-v1-98f27e104821-mw4arqlt`
- **未覆盖范围**：
  - 未读 `docs/retrospective/B-Gap-RootCause-V1.0.md`（按任务要求第一轮隔离，该文件已存在于同目录）
  - 未读 `docs/qa/evidence-P067/` 内图片与原始日志内容，仅采信 `docs/qa/P067-AC-Matrix.md` 的结论与限制描述
  - 未做任何真机操作、未安装 APK、未启动服务
  - 未读 `docs/sop/` 细则条文
- **主要证据缺口**：
  1. iPhone / Safari 侧无任何真机证据（`docs/qa/P067-AC-Matrix.md` 记 AC-32 为 BLOCKED），本报告关于 iOS 的结论均属「推断」。
  2. 分享链路（把链接发到聊天工具再从聊天工具打开）未实测，见 `docs/risks.md` R2。
  3. 超长列表（数百条）性能未实测，`docs/qa/P067-AC-Matrix.md` 行 60 自认未覆盖。
  4. release 签名与正式分发策略未落地（`docs/risks.md` R19，行 114 记 versionCode 仍为 1、仅 debug 包）。
  5. `经验一句话.md` 现存 10 条几乎全是其他项目（P045/P056/ORCA 母版）的历史经验，本项目专属经验主要沉淀在 `agent.md`，因此「经验一句话」不能作为本项目独立证据源。
  6. 首次发布签收（用户书面确认）始终 OPEN，见 `docs/qa/P067-AC-Matrix.md` 行 5 与 `docs/handoff/HANDOFF.md` 行 45。

---

## 0. 一句话结论

真实终点是「本地优先的双形态应用」：同一份 Vite 产物，既是 GitHub Pages 上的可安装 PWA，又被 Capacitor 8 包成 Android APK 装进两台小米真机（`docs/architecture-facts.md` 行 71、行 78–83）。而从 Day 1 文档看，立项时只定了「可安装 PWA」（`docs/pm/PRODUCT_PLAN.md` 行 12），原生 APK 被明确列为 P2 非目标（同行行 10）、审查稿再次排除（`docs/plan/P067-Product-Review-V1.0.md` 行 16、行 55）、C 方向非目标再排除一次（`docs/design/C-DIRECTION-DECISION-V1.0.md` 行 9）、执行计划第三次写明「不实施…APK」（`docs/plan/P067-Local-Only-PWA-Execution-Plan-V1.3.md` 行 18）。**交付形态这一项，Day 1 没有定死，后面被推翻了四次。**

---

## 1. 当前产品真实形态（0.1.2 实际有什么）

### 1.1 形态与载体

| 形态 | 事实 | 证据 |
|---|---|---|
| 网页 / PWA | 部署在 GitHub Pages 子路径 `/p067-last-time-when/`，可添加到桌面、可离线 | `docs/architecture-facts.md` 行 66–67；`public/manifest.webmanifest` |
| Android APK | Capacitor 8 封装同一份 `dist`，appId `com.wanghoufan.whenlast`，应用名「上次啥时候」 | `docs/architecture-facts.md` 行 82–83；`capacitor.config.ts` |
| 版本 | `package.json` 0.1.2；软件内「关于」显示 `0.1.2+20261103`；APK versionName 0.1.2 / versionCode 1 | `package.json`；`android/app/build.gradle`；`src/ui/settings.ts` |
| 线上实测 | 线上 JS 产物含 `0.1.2+20261103`，非 0.1.1 | 本次只读实测（curl 首页 → 拉 `assets/index-*.js` 检索版本串） |

结论：0.1.2 是**双形态**，且两种形态数据不互通（不同 origin）。

### 1.2 功能面（逐项标证据）

- **两页结构**：首页（事项卡片列表 + 搜索 + 底部「添加事项」）与历史（全局扁平时间线，日期倒序）。见 `src/ui/app.ts`、`src/ui/home.ts`、`src/ui/history.ts`；需求侧见 `docs/pm/PRODUCT_PLAN.md` 行 34（FR-12 两 Tab、底栏固定、安全区）。
- **新建事项 / 快捷记一次 / 补记 / 编辑 / 删除 / 重命名**：全部为底部弹层实现，见 `src/ui/sheet.ts`、`src/ui/detail.ts`。
- **同日去重**：同一天再点「记一次」，按钮禁用、文案变「今天已记」。需求 `docs/pm/PRODUCT_PLAN.md` 行 9；实现依赖 `items`/`events` 的复合唯一索引 `itemDate`，见 `docs/architecture-facts.md` 行 38–48；验收 `docs/qa/P067-AC-Matrix.md` AC-02 PASS。
- **日历日差算法**：按日历日计算，不是毫秒差除 86400000；未来日期拒绝。证据同上 architecture-facts 行 38–48；验收 AC-03（10-01→10-20＝19 天）、AC-04（未来日期被拒）PASS。
- **间隔双口径**：主口径「距上次 N 天」，辅口径「最近两次间隔 M 天」（B 增强模式）。需求 `docs/plan/P067-Product-Review-V1.0.md` 行 18；实现见 `src/ui/home.ts` 卡片。
- **搜索**：首页搜索框，按名称过滤。见 `src/ui/home.ts`。注意：**没有「按最近/最久排序」**——`docs/pm/PRODUCT_PLAN.md` 行 10 把排序收缩为「若增加操作复杂度只保留搜索」，实际只保留搜索。
- **设置**：主题三态、语言、数据（备份到手机 / 从文件恢复）、换手机三步说明、隐私、清除全部、版本行。见 `src/ui/settings.ts`。
- **主题三态**：LIGHT / DARK / SYSTEM，写 `documentElement.dataset.theme` 并持久化到 settings，同时更新 meta theme-color（浅 `#f6f7fa` / 深 `#11131b`）。见 `src/ui/theme.ts`；`src/styles.css` 行 8（`--accent: #2F4A7E`）。
- **多语言**：zh-CN / en，FOLLOW_SYSTEM 默认，未知语言回退 zh-CN。见 `src/i18n/index.ts`。
- **离线**：仅生产环境注册 Service Worker，构建期注入预缓存清单并断言产物。见 `src/pwa/register.ts`、`scripts/build-sw.mjs`；验收 AC-30 PASS（子路径 200、SW 受控、离线新增）。
- **备份 / 恢复**：JSON v1，`schemaVersion=1`，5 MiB 上限，导出文件名 `whenlast-backup-YYYYMMDD-HHmmss.json`，导入做结构/版本/引用/重复/未来日期预检，确认后 `replaceAll` **整库替换**（非合并）。见 `src/storage/importExport.ts`、`src/storage/repository.ts`；验收 AC-08、AC-28、AC-29 PASS。
- **原生导出路径**：Android 走 Filesystem 写 Cache 再调系统分享面板；Web 走 Blob 下载。见 `src/platform/backup-file.ts`；踩坑见 `agent.md` 行 37（分享取消被误报为失败，已修）。
- **Android 返回键四态**、**状态栏跟随主题**、**edge-to-edge 安全区**：见 `docs/architecture-facts.md` 行 78–88、`agent.md` 行 35。

### 1.3 明确仍然缺的东西

- iPhone / Safari 未验（AC-32 BLOCKED，`docs/qa/P067-AC-Matrix.md` 行 5）。
- 首次发布未签收（同上）。
- 无 release 签名、无正式分发策略，versionCode 仍为 1（`docs/risks.md` R19，行 114）。
- 旧 PWA 数据不会自动进 APK，用户已明确「不用了」（`docs/handoff/HANDOFF.md` 行 52；`agent.md` 行 38）。
- 小米浏览器 PWA 独立窗口不支持系统文件选择器，恢复必须回同一 origin 的浏览器标签页（`docs/handoff/HANDOFF.md` 行 33；`docs/risks.md` 行 66；AC-34 限制）。
- 设置弹层切语言时标题不刷新（`docs/risks.md` R15，已知未修）。

### 1.4 文档漂移（形态取证时顺带发现，属于真实状态的一部分）

- `README.md` 行 64–66 版本仍写 `0.1.0`，且全文无 Android 壳/APK/`.pwa` 说明。
- `docs/handoff/HANDOFF.md` 行 49 写「0.1.2 未发布」、行 76 写「线上仍是 0.1.1」，但行 22 与行 51 写「已 push `4880758`、线上已是 0.1.2」——同一文件内部自相矛盾。
- `docs/plan/TASKS.md` T14 仍写「正式站仍 0.1.1，未发布」，已过期。
- `docs/risks.md` 行 106 仍写「正式站仍是 0.1.1」，已过期。
- `docs/architecture-facts.md` 行 9 交付形态仍只写「响应式 Web / PWA」，与行 78 的 Android 壳章节不一致。

这些漂移不是代码问题，但它们**恰好证明「交付形态」在项目内部一直没有单一真源**。

---

## 2. 完整使用旅程

### 2.1 安装（两种入口，互不相通）

**入口 A：PWA（浏览器）**
1. 用手机自带浏览器打开 `https://wanghoufan.github.io/p067-last-time-when/`（需求明确优先红米/小米浏览器及 Safari，见 `docs/pm/PRODUCT_PLAN.md` 行 12）。
2. 浏览器菜单 → 添加到桌面。
3. 图标名应为「上次啥时候.pwa」（`public/manifest.webmanifest`；`scripts/build-sw.mjs` 有后缀断言；0.1.1 修复，见 `docs/handoff/HANDOFF.md` 行 24–26）。
4. 点击图标进入 standalone 独立窗口（AC-33 PASS，机型 Redmi Note 12 Pro / Android 14 / HyperOS V816 / 小米浏览器 20.29.1031010）。

**入口 B：Android APK**
1. 安装 debug APK（约 4.6 MB，`docs/architecture-facts.md` 行 78–88）。
2. 桌面图标名「上次啥时候」（**不带** `.pwa` 后缀，符合「原生 APP 不加后缀」的命名纪律）。
3. 首次启动列表为空——**不会**继承 PWA 数据（`agent.md` 行 38）。

### 2.2 日常记录

1. 首页看到卡片：事项名、上次日期与间隔、距今天数大字、两个按钮「记一次」「详情」（`src/ui/home.ts`）。
2. 点「记一次」→ 当天记一次；当天再点变灰并显示「今天已记」（AC-02）。
3. 新建事项：底部「添加事项」→ 底部弹层输入名称 → 保存。
4. 补记：进详情 → 选一个过去的日期补一条；选未来日期会被拒（AC-04）。
5. 软键盘：输入时弹层贴顶，避免被键盘遮挡（`src/ui/sheet.ts` 的 `.sheet-overlay--keyboard`；`docs/handoff/HANDOFF.md` 行 31；`docs/risks.md` R17）。

### 2.3 回看历史

1. 底部 Tab 切「历史」→ 全局扁平时间线，日期倒序（`src/ui/history.ts`）。
2. 点某一行 → 打开该次事件的弹层，可编辑/删除。
3. 回首页 → 卡片上的「距上次 N 天」与「间隔 M 天」同步更新。

### 2.4 备份

1. 设置 → 数据 → 「备份到手机」。
2. Web：浏览器下载 JSON（`whenlast-backup-YYYYMMDD-HHmmss.json`）。
3. Android：写入 Cache 后弹系统分享面板，用户选「保存到文件」落盘（AC-27 实测落 `/sdcard/Download/DLManager/whenlast-backup-20261103-121430.json`，805 B）。
4. 小米浏览器会额外弹「保存文件」二次确认，不点确认就"看起来失败了"（`agent.md` 行 28；`docs/risks.md` R11）。

### 2.5 换机恢复

1. 旧机导出 JSON → 通过任意方式传到新机（聊天工具/数据线/网盘）。
2. 新机在同一 origin 的**浏览器标签页**打开应用（不是桌面图标窗口）→ 设置 → 「从文件恢复」→ 选文件。
3. 预检显示「将导入 items/events 计数」与「当前库计数」→ 确认后**整库替换**（AC-28、AC-29）。
4. 回到桌面图标应用，可见恢复结果（AC-34 已验证此路径）。
5. **跨形态不成立**：PWA 导出的 JSON 只能在 PWA 里导入，APK 里要重新导入一次（origin 隔离，`docs/risks.md` R10 行 47–49）。

### 2.6 旅程里的三个"卡点"

| 卡点 | 现象 | 证据 |
|---|---|---|
| 桌面图标窗口不能选文件 | 点「从文件恢复」无系统弹层 | `docs/handoff/HANDOFF.md` 行 33；AC-34 限制 |
| 小米浏览器夜间模式强制深色 | 用户在设置里选 LIGHT 也不生效（值已持久化） | `docs/handoff/HANDOFF.md` 行 33 |
| 装壳后列表为空 | 用户以为数据丢了 | `agent.md` 行 38；`docs/handoff/HANDOFF.md` 行 52 |

---

## 3. 后来才明确的需求（Day 1 本该问清）

按「返工代价」从高到低排：

### 3.1 交付形态：要不要安卓 App（返工代价最高）

- Day 1 文档结论：PWA 优先，原生 APK 明确排除。证据四处：
  - `docs/pm/PRODUCT_PLAN.md` 行 10（P2 含原生 APK）
  - `docs/plan/P067-Product-Review-V1.0.md` 行 16、行 55
  - `docs/design/C-DIRECTION-DECISION-V1.0.md` 行 9
  - `docs/plan/P067-Local-Only-PWA-Execution-Plan-V1.3.md` 行 18（「**不实施**…APK」）
- 真实终点：Capacitor 8 APK 已装两台真机，commit `4880758`（85 文件 +2,650 行）。证据 `docs/architecture-facts.md` 行 71、行 78–83；`docs/handoff/HANDOFF.md` 行 22、行 32。
- 代价：新增一整套 Android 工程（`android/`）、JDK 21 + Android SDK 36 环境、返回键四态、状态栏跟随主题、edge-to-edge 安全区、图标与启动图生成脚本、真机安装与 MIUI 限制排查。
- **Day 1 该问的一句**：「这个软件你希望怎么用？是打开浏览器点图标就行，还是希望像普通 App 一样装在手机桌面、不用开浏览器？」

### 3.2 数据口径：只存本机也要能备份换机

- Day 1 文档：云同步被列为 P2 非目标（`docs/pm/PRODUCT_PLAN.md` 行 10），但**没有同步回答「没有云同步时换机怎么办」**。
- 中途反复：2026-11-03 一度做 Supabase 云同步方案（`docs/plan/P067-Architecture-Change-V1.2.md`、`docs/design/P067-Cloud-Sync-UX-Addendum-V1.2.md`），随后被用户否掉，回退到本地唯一 + JSON 换机（`docs/pm/PRODUCT_PLAN.md` 行 73–86）。
- 真实终点：IndexedDB 本地唯一 + JSON v1 备份（5 MiB、整库替换）+ 换手机三步说明。
- 代价：一整套云同步设计文档作废；导入导出、预检、replaceAll、真机落盘路径、文件选择器限制，全部是后补的。
- **Day 1 该问的一句**：「数据只存在这台手机里可以吗？如果换手机、或者手机坏了，你希望怎么把记录搬过去？」

### 3.3 「添加到桌面」本身是一条硬验收

- Day 1 文档：只写「可安装 PWA」（`docs/pm/PRODUCT_PLAN.md` 行 12）。
- 2026-11-03 用户追加为 P0 硬性验收，并写成阻断项（`docs/plan/P067-Local-Only-PWA-Execution-Plan-V1.3.md` 行 95–119，AC-33/AC-34）。
- 代价：为一条「装到桌面」补了两轮真机验收、一次 `.pwa` 后缀修复（`9adb5a1`）、一次桌面图标缓存排查（旧快捷方式藏在桌面文件夹导致菜单变灰，`docs/handoff/HANDOFF.md` 行 25）。
- **Day 1 该问的一句**：「你说的『能装到手机桌面』，是指浏览器里点一下能加到桌面、点图标能全屏打开，不看到浏览器地址栏，对吗？」

### 3.4 一屏能看几条 + 字号不能太小

- Day 1 文档：C 方向要求「触摸区仍应≥44px…不要把紧凑理解成字太小」（`docs/design/C-DIRECTION-DECISION-V1.0.md` 行 6）、UX 契约要求「触控区尽量≥44x44px」（`docs/design/UX-CONTRACT-V1.0.md` 行 40）。**但没有给出「一屏几条」这个可验收的数字。**
- 真实终点：首页卡片 152 → 86 CSS px，一屏约 6–7 条（`docs/handoff/HANDOFF.md` 行 32）。这个数字是 0.1.2 才定的。
- 代价：`agent.md` 行 36 记录——系统字体缩放 font_scale=1.17 使 13px 实算 15.08px，一屏比预估少 2 条，**用户两次打回布局**。
- 实现现状与文档要求仍有落差：`src/styles.css` 行 133/261/293/367 为 13px，行 291 按钮 `min-height: 36px`，低于 44px 触控建议，也低于用户全局「任何文本不得小于 14px」的下限。
- **Day 1 该问的一句**：「首页一屏你希望看到几条记录？字不能小到看不清，大概多大你能接受？」

### 3.5 网页版和 App 的数据要不要互通

- Day 1 完全没问。
- 真实终点：不同 origin，IndexedDB 不共享（`agent.md` 行 38；`docs/risks.md` R10）。用户对「旧数据要不要搬进 App」的回答是「不用了」（`docs/handoff/HANDOFF.md` 行 52）。
- **Day 1 该问的一句**：「如果以后既有网页版又有 App，两边记录要能互通吗？」

### 3.6 桌面图标名称要不要加后缀

- Day 1 没提；来自用户全局分发纪律，0.1.1 才补（`docs/handoff/HANDOFF.md` 行 24–26，commit `9adb5a1`）。
- 真实终点：PWA 图标名「上次啥时候.pwa」，APK 名「上次啥时候」。
- **Day 1 该问的一句**（更准确说是"该确认"）：「桌面上如果同时有网页版和 App 两个图标，希望名字上能区分开吗？」

### 3.7 主题与语言

- Day 1 有写：设置含主题/语言（`docs/pm/PRODUCT_PLAN.md` 行 9），但**没写三态、没写默认跟随系统、没写未知语言回退**。
- 真实终点：LIGHT/DARK/SYSTEM 三态、默认 SYSTEM、zh-CN/en、FOLLOW_SYSTEM、未知回退 zh-CN（`src/ui/theme.ts`、`src/i18n/index.ts`）。
- 另有一个 Day 1 无法预见的环境事实：小米浏览器夜间模式会强制深色，覆盖用户 LIGHT 选择（`docs/handoff/HANDOFF.md` 行 33）。
- **Day 1 该问的一句**：「白天晚上会自动切换深浅色吗？你希望跟着手机走，还是自己手动选？需要英文界面吗？」

### 3.8 软键盘 / 小屏 / 系统深色

- Day 1 未列为验收项，`docs/qa/P067-AC-Matrix.md` 行 57 才补上「不得漏测边界（软键盘、320px、长列表、英文长文案、系统深色）」，行 60 自认仍有未覆盖。
- 代价：0.1.2 专门修软键盘遮挡（`docs/handoff/HANDOFF.md` 行 31、行 67）。

---

## 4. 关键 UI / 操作模式

### 4.1 首页卡片密度

- 结构：事项名 / 上次日期+间隔 / 距今天数大字 / 两按钮「记一次」「详情」（`src/ui/home.ts`）。
- 密度：卡片 86 CSS px，一屏 6–7 条（`docs/handoff/HANDOFF.md` 行 32）。
- 排序：按 `createdAt` 创建顺序，**没有**「最近/最久」排序（与 `docs/pm/PRODUCT_PLAN.md` 行 10 收缩为只保留搜索一致）。
- 风险点：系统字体放大 17% 时一屏少 2 条（`agent.md` 行 36）。这是「密度」这个需求必须在 Day 1 给数字的直接理由。

### 4.2 底部弹层（sheet）是唯一交互容器

- 新建、补记、编辑、详情、设置全部走底部弹层，见 `src/ui/sheet.ts`。只有两个 Tab 是页面级。
- 约束：不得新增第三个 Tab（`docs/architecture-facts.md` 行 38–48）。
- 关闭方式：遮罩点击 / 关闭按钮 / Android 返回键（返回键四态，见 architecture-facts 行 78–88）。

### 4.3 软键盘

- 现象：Android PWA 独立窗口拿不到 visualViewport 变化信号，键盘弹起时输入框被盖住（`docs/risks.md` R17）。
- 修法：`pointer: coarse` 且弹层内含输入框时，加 `.sheet-overlay--keyboard` 把弹层贴到顶部（`src/ui/sheet.ts`；`docs/handoff/HANDOFF.md` 行 31）。
- 结论：这是**平台限制导致的必要 hack**，Day 1 无法预知，属于第 9 节「不可避免的迭代」。

### 4.4 系统字体缩放

- 事实：手机 font_scale=1.17，13px 实算 15.08px，布局整体放大 17%（`agent.md` 行 36）。
- 影响：按设计稿 CSS px 估算「一屏几条」必然失真；必须真机量 boundingBox 与可见条数。
- 现状隐患：`src/styles.css` 仍有 13px（行 133/261/293/367），在放大 17% 后约 15.2px，勉强可见但低于用户全局「任何文本不小于 14px」的要求；`min-height: 36px`（行 291）在放大后约 42px，仍低于 44px 触控建议。

### 4.5 主题

- 三态，默认 SYSTEM，持久化到 settings，更新 `dataset.theme` 与 meta theme-color（`src/ui/theme.ts`）。
- 视觉：品牌墨蓝 `#2F4A7E`（`src/styles.css` 行 8；manifest `theme_color`），但浏览器地址栏/状态栏用的是 `#f6f7fa` / `#11131b`，与品牌色不一致（`index.html`、`src/ui/theme.ts`）——属已知小不一致，不影响使用。

### 4.6 语言

- zh-CN / en，FOLLOW_SYSTEM 默认，未知回退 zh-CN（`src/i18n/index.ts`）。
- 已知缺陷：设置弹层里切语言，弹层标题不刷新（`docs/risks.md` R15）。
- 布局约束：320px 屏与英文长词不截断（`docs/design/UX-CONTRACT-V1.0.md` 行 40），已在 AC-34 里以小屏 720×1600 抽验。

### 4.7 安全区

- Android 15 / targetSdk 36 强制 edge-to-edge，WebView 不提供 `env()`，Capacitor 注入 `--safe-area-inset-*`（`agent.md` 行 35）。
- 统一写法：`var(--safe-area-inset-top, env(safe-area-inset-top, 0px))`，固定顶/底元素逐个过真机（`src/styles.css` 多处；`docs/risks.md` R18）。

---

## 5. V1 必须有 / 明确不做

### 5.1 V1 必须有（已交付且应保留）

1. 两页结构：首页 + 历史，底栏固定、不遮挡内容、过安全区。
2. 新建事项（名称）。
3. 快捷「记一次」，同一天二次点击禁用并提示「今天已记」。
4. 补记过去日期；拒绝未来日期。
5. 日历日差计算：「距上次 N 天」+「最近两次间隔 M 天」双口径。
6. 编辑 / 删除 / 重命名事项，编辑 / 删除历史事件。
7. 离线可用（Service Worker 预缓存 + 离线新增）。
8. 数据只存本机（IndexedDB），无后端。
9. JSON 备份导出 + 导入预检 + 整库替换恢复。
10. 换手机三步说明 + 「数据只在本机」提示。
11. 设置：主题三态、语言、隐私说明、清除全部、版本行。
12. 空态 / 异常态 / 加载态。
13. 可安装到桌面（PWA standalone）+ 桌面图标名 `.pwa` 后缀。
14. 搜索（按名称过滤）。
15. Android APK 形态（0.1.2 实际交付；见 5.3 说明这是"后来加进来的必须项"）。

### 5.2 明确不做（V1 边界，均有文档依据）

| 不做 | 依据 |
|---|---|
| **云同步** | `docs/pm/PRODUCT_PLAN.md` 行 10（P2）、行 82–86（最终不实施 Supabase）；`docs/plan/P067-Local-Only-PWA-Execution-Plan-V1.3.md` 行 18 |
| **账号 / 登录** | 同上；`docs/plan/P067-Product-Review-V1.0.md` 行 55（「不引入账号」）；`docs/design/C-DIRECTION-DECISION-V1.0.md` 行 9 |
| 付费 API / AI | `docs/plan/P067-Product-Review-V1.0.md` 行 55 |
| 云数据库 / SQL / 数据库管理员 | `docs/plan/P067-Local-Only-PWA-Execution-Plan-V1.3.md` 行 18 |
| 通知推送 / 提醒 | 同上；Product-Review 行 55 |
| 社交 / 分享社区 | Product-Review 行 55 |
| 日历统计图 / 趋势图 / 周期均值 | Product-Review 行 55；`docs/design/C-DIRECTION-DECISION-V1.0.md` 行 9 |
| 第三个 Tab（设置 Tab） | `docs/architecture-facts.md` 行 38–48；`docs/plan/P067-Development-Execution-Plan-V1.1.md` 行 12 |
| 分类标签 / 备注 | `docs/design/C-DIRECTION-DECISION-V1.0.md` 行 9 |
| 「按最近/最久」排序 | `docs/pm/PRODUCT_PLAN.md` 行 10 收缩为只保留搜索 |
| 后台守护 / Docker 服务 | `docs/plan/P067-Local-Only-PWA-Execution-Plan-V1.3.md` 行 18 |

### 5.3 一个必须说清的边界事实

「原生 APK」在 Day 1 文档里属于**不做**（四处证据见 3.1），但 0.1.2 实际做了。所以 V1 清单要分两栏理解：

- **需求边界**：V1 = PWA。
- **交付现实**：V1 最终 = PWA + APK。

复盘结论：如果 Day 1 就把 APK 写进「必须有」，5.2 里所有「不做 APK」的条文都不会存在，也不会出现「文档说没做、代码里做了」的长期矛盾。

---

## 6. 验收方法

### 6.1 普通用户怎么确认能用（不碰命令行）

给用户一份 12 步清单，全程在手机上完成：

1. 用手机自带浏览器（红米/小米用小米浏览器，iPhone 用 Safari）打开线上地址。
2. 菜单 → 添加到桌面；确认图标名带 `.pwa`。
3. 点桌面图标，确认**看不到浏览器地址栏**（全屏）。
4. 新建一个事项，比如「浇花」。
5. 点「记一次」，确认显示「0 天」或「今天」。
6. 再点一次「记一次」，确认按钮变灰、显示「今天已记」。
7. 进详情 → 补记一个过去的日期，确认间隔数字变了。
8. 试着补记一个明天，确认被拒绝。
9. 切到「历史」，确认能看到刚才两条记录，日期倒序。
10. 手机开飞行模式，回桌面图标重开，再加一条，确认能加上（离线可用）。
11. 设置 → 备份到手机，确认文件真的落到「文件管理/下载」里（不是只弹了个提示）。
12. 设置 → 从文件恢复（**在浏览器标签页里做，不要在桌面图标里做**），选刚才的备份，确认预检计数对、恢复后条数对。

验收判据（普通用户版）：
- 第 3 步看不到地址栏 = 「装到桌面」成立。
- 第 6 步变灰 = 「同日不重复」成立。
- 第 10 步能加 = 「断网可用」成立。
- 第 11 步文件真的在 = 「备份可用」成立。
- 第 12 步条数对 = 「换机恢复可用」成立。

对应证据：AC-33（第 2–3 步）、AC-02（第 6 步）、AC-30（第 10 步）、AC-27（第 11 步）、AC-28/29（第 12 步），见 `docs/qa/P067-AC-Matrix.md`。

### 6.2 开发者怎么确认能用

命令与数量（`docs/architecture-facts.md` 行 19）：

| 检查 | 命令 | 通过标准 |
|---|---|---|
| 单元测试 | `npm test`（vitest） | 4 文件 51 用例全绿 |
| 构建 | `npm run build` | `dist/` 产出，`scripts/build-sw.mjs` 断言通过（manifest 相对链接、apple-touch-icon、`.pwa` 后缀、预缓存清单） |
| 浏览器 E2E | `npm run qa:e2e` | 48 条全过 |
| 子路径自检 | `npm run verify-subpath` | 7 项全过 |
| 公开仓扫描 | `npm run scan-public` | 无敏感/内部路径命中（AC-31，跟踪 45 文件） |
| 线上回读 | 抓首页 → 拉 `assets/index-*.js` 搜版本串 | 命中当前版本（如 `0.1.2+20261103`） |
| SW 回读 | 拉 `sw.js` 搜缓存名 | 缓存名随版本变化 |

真机侧（开发者必做，不能只跑自动化）：

1. 用 `adb -s <serial>` 显式启动厂商自带浏览器，**不用 Chrome**（`agent.md` 行 25 记录过误用 Chrome 做验收）。
2. 真机量 boundingBox 与「一屏可见条数」，不按设计稿推算（`agent.md` 行 36）。
3. 逐项过安全区：标题、Tab、底部弹层（`agent.md` 行 35）。
4. 导出落盘后用 `adb shell ls` 确认文件真实存在与字节数，不以「有 toast」为准。
5. APK 侧：`adb install -r` 覆盖安装 → `am start -n <pkg>/<launcher>` 拉起 → 截图确认前台是目标应用 → 核对设置页版本行。

### 6.3 验收纪律（本项目踩过的坑，复盘后应固化为规则）

- 不得只凭退出码判成功（`agent.md` 行 20 记录 CodeArts `exit 0` 但文件未生成）。
- 不得用 Chrome 代替厂商自带浏览器做真机验收（`agent.md` 行 25）。
- 不得把静态代码分析当运行测试。
- 不得单点修复却顺手跑全量回归（`agent.md` 行 34，用户曾明确斥责）。
- 不得用过期 HANDOFF 当现状（`agent.md` 行 32，HANDOFF 曾写「未发布」而线上已发布）。

---

## 7. 开发前置资源清单（四档）

### A 档｜开工硬阻塞（缺一样就不能开工）

| 资源 | 为什么阻塞 | 证据 |
|---|---|---|
| 线上托管地址（GitHub Pages 子路径） | 没有真实 HTTPS origin，就测不了 SW、添加到桌面、离线 | `docs/architecture-facts.md` 行 65–67 |
| 一台红米/小米真机 + 系统自带浏览器 | 主验收载体；Chrome 通过不算通过 | `docs/pm/PRODUCT_PLAN.md` 行 12；`docs/plan/P067-Product-Review-V1.0.md` 行 70 |
| 明确「要不要安卓 App」的决定 | 决定是否要 JDK/SDK/Capacitor 一整套工程 | 见 3.1 |
| 明确「数据只存本机 + 备份换机」的口径 | 决定是否做后端，直接影响工期量级 | 见 3.2 |
| 明确「一屏几条 + 字号下限」 | 决定布局，事后改会打回重做 | `agent.md` 行 36 |
| 明确「添加到桌面」算不算验收通过 | 决定是否需要真机 WebAPK/PWAActivity 取证 | `docs/plan/P067-Local-Only-PWA-Execution-Plan-V1.3.md` 行 95–119 |

### B 档｜开发者自办（不需要用户提供，但必须提前准备）

| 资源 | 说明 |
|---|---|
| Node 与包管理器 | 项目用 Vite 7 + TypeScript 5.9，见 `package.json` |
| 构建产物目录 `dist/` | `webDir: dist`，见 `capacitor.config.ts` |
| Service Worker 构建脚本 | `scripts/build-sw.mjs`（注入预缓存清单 + 产物断言） |
| 子路径自检脚本 | `scripts/verify-subpath.mjs` |
| 公开仓扫描脚本 | `scripts/scan-public.mjs` |
| 单元测试与 E2E 脚手架 | vitest 4 文件 51 用例；E2E 48 条（`docs/architecture-facts.md` 行 19） |
| 图标与启动图生成脚本 | `scripts/gen-android-assets.mjs`（`docs/architecture-facts.md` 行 78–88） |
| adb 与真机调试环境 | 显式 `-s` 指定设备；不用无 `-s` 操作 |

### C 档｜可延后（不影响 V1 主线）

| 资源 | 为什么可延后 |
|---|---|
| iPhone / Safari 真机 | AC-32 BLOCKED，但 PWA 主线已在小米侧通过；iPhone 可后补 |
| release keystore 与正式分发 | `docs/risks.md` R19；debug 包已够内测 |
| 分享链路实测 | `docs/risks.md` R2；不阻塞核心记录功能 |
| 超长列表性能优化 | 数百条量级未到，可后置 |
| 设置弹层切语言标题刷新修复 | `docs/risks.md` R15，小缺陷 |
| 主题色与 meta theme-color 统一 | 视觉小不一致 |

### D 档｜最终验收才需要

| 资源 | 何时需要 |
|---|---|
| 用户书面签收（首次发布） | 发布前最后一步，至今 OPEN（`docs/handoff/HANDOFF.md` 行 45） |
| 两台真机同时在线（换机闭环） | 验收 AC-29 时（旧机导出 → 新机导入） |
| 真实数据量的备份文件 | 验收 5 MiB 上限与预检计数（AC-28）时 |
| 桌面图标缓存清理 / 重启手机 | 验收 AC-33 图标名时（`docs/handoff/HANDOFF.md` 行 32 记 MIUI 图标缓存需重启刷新） |
| 飞行模式 / 断网环境 | 验收离线新增（AC-30、AC-34）时 |

---

## 8. Day 1 中文自然语言提示词（可直接复制给云端计划者）

> 使用说明：以下整段可直接复制。全部用普通用户口吻，不含技术名词。粘贴后计划者会反问你，如实回答即可。

```text
我想做一个很小的手机软件，帮我从零规划并做出来。

【它解决什么问题】
我有些事不是每天做，隔几天做一次，比如浇花、换床单、给车加油、剪指甲。我老是忘记上次是什么时候做的。我想要一个东西，打开就能一眼看到「每件事距离上次做已经过了多少天」，做完点一下就记一次。

【我最想要的界面】
1. 打开就是一张清单，一件事一张卡片，卡片上写：事情名字、上次是哪天、距离今天多少天。
2. 每张卡片上有两个按钮，一个「记一次」，一个「看详情」。
3. 今天已经记过的事，那个「记一次」按钮要变灰，并且显示「今天已记」，防止我手滑点两次。
4. 一屏我希望能看到 6 到 7 件事，不用一直往下滑。但字不能小到看不清，我手机字号调大过，界面不能因此乱掉或者字被切掉。
5. 底部只有两个切换：一个「首页」，一个「历史」。历史里按时间倒序列出我所有的记录，点一条能改能删。
6. 新建、补记、改、删、设置，都用从底部弹上来的小面板，不要跳来跳去换页面。
7. 我打字的时候，键盘弹上来不能把输入框挡住。

【记录规则】
1. 一件事可以补记以前做过的日期，但不能记未来的日期。
2. 天数要按日历算，不能算错，跨月跨年、闰年二月都要对。
3. 除了「距离上次多少天」，我还想知道「最近两次之间隔了多少天」。

【数据怎么存，这是我最在意的】
1. 我不想要注册账号，也不想登录，更不想把我的记录传到别人的服务器上。数据就存在我这台手机里。
2. 但是！只存在手机里我也怕丢。所以必须有「备份到手机」：点一下，能存成一个文件，我自己保存到手机里或者发给自己的另一个设备。
3. 换新手机的时候，我要能拿这个文件恢复回来。恢复前要先告诉我「这个文件里有多少条记录、我现在的手机里有多少条」，我确认了才替换，不能悄悄覆盖。
4. 备份和恢复这两件事，必须是普通人在手机上点几下就能做完，不需要连电脑、不需要敲命令。

【网络和安装】
1. 我经常在信号不好的地方用，断网也必须能打开、能记录、能看历史。联网只是第一次打开时需要用。
2. 我要能把它「装到手机桌面」：点一下桌面上的图标就能全屏打开，看不到浏览器的地址栏，像正常软件一样。
3. 装到桌面后，图标名字我希望带个标记，能和别的图标区分开。

【要不要安卓 App，我不确定，请你帮我判断】
1. 我主要用小米/红米手机，也用 iPhone。
2. 如果网页版装到桌面已经够用（能全屏、能离线、能备份恢复），那就先只做网页版，别多做。
3. 如果你判断必须做成能直接安装的安卓软件才靠谱，请先告诉我：多花多少时间、多出哪些麻烦（比如装的时候手机要额外设置、以后升级怎么办）、以及网页版和 App 里的记录能不能互通。
4. 不管选哪种，请明确告诉我：网页版和 App 之间，我的记录是不是同一份。如果不是，怎么搬过去。

【外观】
1. 白天用浅色，晚上用深色，默认跟着手机系统走，但我可以手动锁定成浅色或深色。重启后要记住我的选择。
2. 界面要干净紧凑，但不要为了紧凑把字做小。
3. 我偶尔需要看英文界面，请同时准备中文和英文，默认跟着手机语言走；手机语言既不是中文也不是英文时，显示中文。

【不要做的东西】
不要账号、不要登录、不要云同步、不要服务器数据库、不要推送通知和提醒、不要社交分享、不要统计图表和趋势图、不要第三个底部标签页、不要分类标签和备注。这一版就要小而稳。

【怎么算做完】
请给我一份「我自己能在手机上逐条点完」的验收清单，至少包括：装到桌面后看不到地址栏、同一天不能重复记、补记过去的日期能改间隔、补记未来日期会被拒绝、断网还能加一条、备份文件真的出现在手机的下载里、用备份文件恢复到新手机后条数对得上。每一项都要告诉我具体点哪里、看到什么算通过。

【最后】
先别写代码。先把你理解的需求复述一遍，把我上面没说清的地方列成问题问我，等我确认后再动手。
```

---

## 9. 不可避免的真实迭代（即使 Day 1 说全也会发生）

| 迭代 | 为什么不可避免 | 证据 |
|---|---|---|
| 软键盘遮挡修复 | Android PWA 独立窗口不派发 visualViewport 变化，只能在真机上撞见，再用 `pointer: coarse` 贴顶绕开 | `docs/risks.md` R17；`docs/handoff/HANDOFF.md` 行 31 |
| 系统字体放大 17% 导致布局重排 | 用户手机 font_scale=1.17，设计稿按 CSS px 推算必然偏小；只有真机量 boundingBox 才知道 | `agent.md` 行 36 |
| 桌面图标名加 `.pwa` 后缀 | 来自分发纪律而非产品需求，Day 1 用户不会主动提；只有同机出现两个图标时才暴露 | `docs/handoff/HANDOFF.md` 行 24–26（`9adb5a1`） |
| 桌面图标"添加到桌面"变灰 | 旧快捷方式被用户拖进桌面文件夹，浏览器判定已添加；这是用户操作历史造成的，代码无法预知 | `docs/handoff/HANDOFF.md` 行 25 |
| Android 15 edge-to-edge 安全区 | targetSdk 36 强制全屏，WebView 不给 `env()`，Capacitor 另注入变量；只有装到新系统真机才发现 | `agent.md` 行 35；`docs/risks.md` R18 |
| 小米浏览器夜间模式强制深色 | 厂商浏览器行为，覆盖应用内 LIGHT 设置；无法通过代码完全规避 | `docs/handoff/HANDOFF.md` 行 33 |
| 小米浏览器 PWA 独立窗口无文件选择器 | 厂商实现缺失，不是标准问题；只能引导用户回浏览器标签页完成导入 | AC-34 限制；`docs/risks.md` 行 66 |
| 导出需二次确认「保存文件」 | 浏览器安全策略，blob 下载必弹确认；用户不点就以为失败 | `agent.md` 行 28；`docs/risks.md` R11 |
| Capacitor 分享取消被当失败 | 插件在用户取消时 reject，语义与「失败」混淆，需要特判 | `agent.md` 行 37 |
| 装壳后列表为空 | 不同 origin 的 IndexedDB 天然隔离，这是浏览器安全模型，不是 bug | `agent.md` 行 38；`docs/risks.md` R10 |
| 真机自动化点不动（WebView / 系统文件选择器） | 注入坐标点击在 WebView 与 DocumentsUI 不生效，必须改走 CDP 或 DPAD | `agent.md` 行 21 |
| 误用 Chrome 做安卓验收 | 工具默认行为就是拉 Chrome，需要显式组件启动厂商浏览器 | `agent.md` 行 25 |
| MIUI 桌面图标缓存不刷新 | 系统缓存策略，需重启手机才刷新 | `docs/handoff/HANDOFF.md` 行 32 |
| 首次发布签收迟迟不落 | 用户对「已上线」与「已验收」的判断标准不同，属流程性迭代 | `docs/qa/P067-AC-Matrix.md` 行 5；`docs/handoff/HANDOFF.md` 行 45 |
| 文档状态漂移（README 0.1.0 / HANDOFF 自相矛盾） | 多轮迭代中「代码已改、文档未跟」是常态；需要固定的回写纪律 | `README.md` 行 64–66；`docs/handoff/HANDOFF.md` 行 49 与行 51/76 冲突；`docs/risks.md` 行 106 |

### 9.1 这些迭代的共同特征（可作为下次立项的预警清单）

1. **平台行为类**：厂商浏览器、系统 WebView、Android 版本策略。特征是「文档写得再全也测不出来，必须上真机」。
2. **环境差异类**：字体缩放、屏幕尺寸、深色模式、安全区。特征是「设计稿与真机永远有偏差」。
3. **用户操作历史类**：桌面图标已在文件夹里、旧快捷方式未清。特征是「用户环境不干净」。
4. **跨 origin 类**：装壳、换域名、http→https。特征是「数据看起来凭空消失」。
5. **流程类**：签收、文档回写、版本号 bump。特征是「不是技术问题，但会拖住交付」。

**给下一次立项的一句话**：Day 1 把「形态、数据、密度、验收口径」四件事定死，能消掉大约一半返工；剩下的一半来自真机环境，只能靠「先上真机再定稿」的节奏消化，不可能靠需求文档提前消灭。

---

## 附：本报告的推断标注

- 第 3 节「代价」中的工期量级判断属**推断**，项目内无工时记录可引用。
- 第 1.3 节 iPhone 相关结论属**推断**，因 AC-32 无证据。
- 第 9 节「能消掉大约一半返工」属**推断**，无量化数据支撑，仅为定性判断。
- 其余结论均可按文中给出的相对路径 + 行号 + git hash 定位。
