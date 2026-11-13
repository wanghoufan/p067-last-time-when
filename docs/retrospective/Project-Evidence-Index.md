# P067《上次啥时候》复盘证据索引 V1.0

- 生成时间：2026-11-08（Asia/Shanghai）
- 角色：主开发者终审配套索引
- 用途：让任何人不必重跑全部取证，就能按本文直接定位「结论 → 原文件 → 行号 / 目录 / 提交」
- 边界：本文件只登记**已实际打开或实测**的证据；未核实项在 §8 明列

---

## 0. 项目标识与复盘基线

| 项 | 值 | 取证命令 / 位置 |
|---|---|---|
| 项目根 | `<工作区>/067-ing-上次啥时候` | — |
| 项目名 | 上次啥时候（P067） | `public/manifest.webmanifest` `name` |
| 技术栈 | Vite + TypeScript 原生 DOM；Dexie/IndexedDB；Service Worker；Capacitor 安卓壳 | `package.json`、`src/`、`android/` |
| HEAD | `4880758` | `git rev-parse --short HEAD` |
| origin/main | `4880758`（与 HEAD 同点，无 ahead/behind） | `git rev-parse --short origin/main` |
| 提交总数 | 4 | `git log --reverse --oneline` |
| 工作树 | 35 项未跟踪 / 0 项已跟踪改动 | `git status --porcelain \| wc -l` |
| 版本 | `package.json` `0.1.2`；`android/app/build.gradle` `versionCode 1` / `versionName "0.1.2"` | Read |
| 复盘时点 | 2026-11-08 | — |
| 复盘前是否改动代码 | 否（未 commit / 未 push / 未建分支 / 未装应用） | — |

**基线要点**：`b0d17c1` 提交信息为「以产品源码重建公开历史」→ **Git 不含真实开发过程**；`docs/`（72 文件）、`AGENTS.md`、`scripts/`（30 文件）、`agent.md` 全部处于未跟踪状态。任何「从历史提交看需求怎么变」的推断在本项目都不成立。

---

## 1. 需求与计划类原始文档

| 文档 | 字节 | 作用 | 关键锚点 |
|---|---|---|---|
| `docs/pm/PRODUCT_PLAN.md` | 11,168 | 产品计划（目标用户、不做云、离线优先） | `:12` 目标设备；「不做云」边界 |
| `docs/plan/P067-Development-Execution-Plan-V1.1.md` | 10,614 | 首版执行计划 | 阶段划分与验收口径 |
| `docs/plan/P067-Architecture-Change-V1.2.md` | 16,435 | 架构变更（原生 DOM + Dexie 分层） | 目录分层：`domain / storage / ui / i18n / platform` |
| `docs/plan/P067-Local-Only-PWA-Execution-Plan-V1.3.md` | 17,986 | **最终执行计划 V1.3**（本地-only PWA） | 备份/恢复、SW、可安装性 |
| `docs/plan/P067-Product-Review-V1.0.md` | 7,191 | 产品审查（范围与取舍） | 功能取舍依据 |
| `docs/plan/P067-SDD-V1.0.md` | 5,748 | SDD 摘要 | 数据模型与状态 |
| `docs/plan/TASKS.md` | 8,531 | 任务清单 | `:20` 写「无设备」（与 `agent.md:27` 矛盾，见 §8） |
| `docs/design/C-DIRECTION-DECISION-V1.0.md` | 2,418 | 方向决策 | `:10` 为「验收顺序颠倒」的上溯锚点（B V1.1 §1 D10） |
| `docs/design/UX-CONTRACT-V1.0.md` | 6,130 | UX 契约 | 交互与状态约定 |
| `docs/design/P067-Cloud-Sync-UX-Addendum-V1.2.md` | 2,887 | 云同步附录（后被本地-only 取代） | 形态反复的证据 |
| `docs/plan/*.template.md`、`docs/qa/*.template.md` | 3,282 / 3,109 / 3,762 | 母版模板 | 非项目实质需求 |

---

## 2. 验收 / QA / 证据

| 材料 | 规模 | 位置 | 说明 |
|---|---|---|---|
| AC 矩阵 | 21,251 B，**34 行**（24 PASS / 7 SUPERSEDED / 2 OPEN / 1 BLOCKED） | `docs/qa/P067-AC-Matrix.md` | `:5` 为发布状态唯一真源（「0.1.1 上线、0.1.2 出壳、签收仍 OPEN」） |
| 设计验证 | 2,000 B | `docs/qa/P067-Design-Verification-V1.0.md` | 视觉/交互核对 |
| 产品验收追踪矩阵 | 2,256 B | `docs/qa/产品验收追踪矩阵.md` | 功能级追踪 |
| 证据目录 | **62 个条目** | `docs/qa/evidence-P067/` | `ls \| wc -l` |
| E2E 证据（根） | 55 个文件 | `e2e-evidence/` | `find -type f \| wc -l`；与证据目录部分重复 |

证据目录结构与内容（实测）：

- 批次子目录：`2026-11-03-keyboard-fix/`、`2026-11-03-v13-device/`、`2026-11-03-android-note12pro/`、`2026-11-03-ac33-34-note12/`、`2026-11-03-ac33-34-note12tpro/`、`2026-11-03-ios-simulator/`、`2026-11-03-ios-v13/`、`2026-11-05-android-app/`
- 逐条 AC 截图：`AC-01-1` … `AC-22-1`（含 `AC-21-1/2/3` 离线三连、`AC-10-2-法文回退中文.png`、`AC-11-1-跟随系统深色草稿保留.png`）
- 机器产物：`e2e-result.json`、`pwa-static.json`、`sw-state.json`、`build.log`、`console.log`、`network.log`、`preview.log`、`fixtures/`
- iPhone：仅 `2026-11-03-iphone7-ios14.7.1-home.png` 与 `...-safari-opening.png` 两张**打开页面**截图，无功能链路 → AC-32 BLOCKED

---

## 3. 事实 / 风险 / 交接类

| 文件 | 规模 | 已核实问题 |
|---|---|---|
| `docs/handoff/HANDOFF.md` | 81 行 | `:49` / `:76` 写「0.1.2 未发布」，与 `:22` / `:51` 及 AC 矩阵 `:5` 矛盾 → 文档账本漂移 |
| `docs/risks.md` | 115 行 | R9–R17 出现**两套编号**（`:42-98` 与 `:103-115`）；`R15`（设置弹层切语言标题不刷新）在 `:68` |
| `agent.md` | 38 行 | **20 条**踩坑（B V1.0 误记 19 条，A 反纠）；`:36` 记 font_scale 1.17 与视口 771 px |
| `docs/architecture-facts.md` | — | 架构事实（分层、构建、SW 策略） |
| `AGENTS.md` | 未跟踪 | 项目级治理约束 |

---

## 4. Git 提交证据表

| commit | 日期 | 提交信息 | 变更 | 归属复盘结论 |
|---|---|---|---|---|
| `b0d17c1` | 2026-11-03 | `chore: 以产品源码重建公开历史` | 45 文件 +9,275 / −0 | 首版含 `public/manifest.webmanifest`，但 `index.html` **无** `<link rel="manifest">` → R-02 |
| `8d77967` | 2026-11-03 | `feat: 手机备份/恢复闭环与 PWA 可安装性修复（V1.3）` | 11 文件 +1,035 / −52 | `git log -S'manifest' -- index.html` 命中本提交 → manifest 链接在此补上 |
| `9adb5a1` | 2026-11-03 | `fix: PWA 桌面快捷方式名加 .pwa 后缀（0.1.1）` | 4 文件 +7 / −4 | R-03 |
| `4880758` | 2026-11-06 | `feat: 新增 Capacitor 安卓壳，墨蓝配色与紧凑列表（0.1.2）` | 85 文件 +2,650 / −98 | 形态扩展 + 字号/触控区重做 → R-04、G-07 |

**主开发者复验的关键判定（防误引）**：

- `git show b0d17c1:index.html` → 无 manifest 链接；`git ls-tree -r b0d17c1 | grep manifest` → `public/manifest.webmanifest` 已存在。
- 现 `index.html:9` 与 `dist/index.html:9` 均为 `<link rel="manifest" href="./manifest.webmanifest" />`（相对路径，Pages 子路径可用）。
- 结论：B V1.0「manifest 从未被链接」**不成立**，应收窄为「首版有文件无链接，`8d77967` 补上」。

---

## 5. 交付物（实测）

| 产物 | 路径 | 大小 | 指纹 |
|---|---|---|---|
| PWA 构建 | `dist/`（`index.html` 3,666 B、`manifest.webmanifest` 891 B、`sw.js` 3,160 B） | — | 构建时间 2026-11-06 00:07 |
| 构建资产 | `dist/assets/` | `index-B3X7MmPH.css`、`index-DeVNIESG.js`、`web-CBc8iMki.js`、`web-CeCKdtC1.js`、`web-qM4ytpMG.js` | 可用于线上回读比对 |
| 图标 | `dist/icons/` | `icon-192.png`、`icon-512.png`、`icon-512-maskable.png`、`apple-touch-icon-180.png` | 与 manifest `icons` 四项一致 |
| 安卓调试包 | `android/app/build/outputs/apk/debug/app-debug.apk` | **5,127,371 B** | SHA-256 `5683a4864ef32b73174f2d1b1d147dd042d7cdcc0a605d4398e464a2b2d04415` |
| 线上站点 | GitHub Pages（`wanghoufan/p067-last-time-when`） | 未回读 | G-02 待签收 |

**版本一致性**：`package.json` 0.1.2 = `build.gradle` versionName 0.1.2；`versionCode 1`（首版，未随补丁递增）→ 认包只能靠 SHA-256。

---

## 6. 代码级实测（结论锚点）

| 结论 | 位置 | 实测内容 |
|---|---|---|
| 字号低于下限 | `src/styles.css:133` | `.tagline` → `font-size: 13px` |
| 同上 | `src/styles.css:261` | `.item-sub` → 13px |
| 同上 | `src/styles.css:293` | `.item-actions .btn` → 13px |
| 同上 | `src/styles.css:367` | 第四处 13px |
| 触控区不足 | `src/styles.css:291` | 同块 `min-height: 36px`（< 44） |
| 可安装性 | `index.html:9` / `dist/index.html:9` | manifest 相对路径链接存在 |
| 快捷方式名 | `public/manifest.webmanifest` | `short_name: "上次啥时候.pwa"` |
| 主题色 | 同上 | `theme_color: "#2F4A7E"`（墨蓝，与 0.1.2 配色一致） |
| 安卓配置 | `android/app/build.gradle:7-11` | `applicationId "com.wanghoufan.whenlast"`、`versionCode 1`、`versionName "0.1.2"` |
| 数据层 | `src/domain/`、`src/storage/` | 纯逻辑与存储分离，51 条单元测试覆盖 |

---

## 7. 本轮复盘六件实测

| 文件 | 字节 | 字符数 |
|---|---|---|
| `A-Day1-Reconstruction-V1.0.md` | 39,619 | 21,944 |
| `B-Gap-RootCause-V1.0.md` | 29,258 | 13,993 |
| `A-Day1-Reconstruction-V1.1.md` | 57,912 | 28,274 |
| `B-Gap-RootCause-V1.1.md` | 39,735 | 20,396 |
| `Project-Lessons-V1.0.md` | 20,469 | 11,017 |
| `Project-Evidence-Index.md` | 11,312 | 8,283 |
| **合计** | **198,305** | **103,907** |

> 口径：`wc -c`（UTF-8 字节）/ `wc -m`（字符）。A V1.1 由补齐轮追加 §4–§6 并清理重复段落后落定，478 行。

---

## 8. 证据缺口（8 项）

| # | 缺口 | 为什么没结论 | 建议复核 |
|---|---|---|---|
| G-01 | iPhone Safari 全链路 | 只有两张开页截图；无添加桌面/离线/备份/恢复 | 真机四步，落证据目录 |
| G-02 | 首次发布签收 | AC-15、AC-16 OPEN，AC 矩阵 `:5` 自陈未签收 | 用户签收后回写矩阵 |
| G-03 | 加壳的发起时点/发起方 | 无用户原话、无决策记录 | 用户确认 |
| G-04 | 13px 是否按「元信息」豁免 | 中央规则无 13px 合法档 | 保留则改规则，否则统一 |
| G-05 | 「原不到 3 条」数字口径 | 与 152 px/卡、771 px 窗口不自洽 | 仅作现象记录，不作定量引用 |
| G-06 | E2E「48 条」 | 主开发者未复跑，数字来自 A 转述 | `npm run qa:e2e` 实测 |
| G-07 | release 签名与 versionCode | `docs/risks.md` R19 自陈未定；`build.gradle` 无 signingConfig | 分发前补齐并递增 |
| G-08 | 超长列表 / 分享链路 | `docs/risks.md` R2、R8 未专项覆盖 | 300 条灌数据 + 两台真机分享 |

---

## 9. 只读复核命令块

```bash
cd "<工作区>/067-ing-上次啥时候"

# 0 基线
git rev-parse --short HEAD origin/main
git log --reverse --pretty='%h|%ad|%s' --date=short
git status --porcelain | wc -l

# 1 提交规模
for c in b0d17c1 8d77967 9adb5a1 4880758; do git show --stat --oneline $c | tail -2; done

# 2 manifest 链接历史（B 的错误断言在此被推翻）
git show b0d17c1:index.html | grep -c manifest        # 期望 0
git ls-tree -r b0d17c1 | grep manifest                # 期望存在 public/manifest.webmanifest
git log -S'manifest' --oneline -- index.html          # 期望命中 8d77967

# 3 验收与证据
awk -F'|' '/^\| AC-[0-9]+/{gsub(/^[ \t]+|[ \t]+$/,"",$(NF-1)); c[$(NF-1)]++} END{for(k in c) printf "%s=%d\n",k,c[k]}' docs/qa/P067-AC-Matrix.md
ls docs/qa/evidence-P067 | wc -l                      # 期望 62

# 4 合规扫描
grep -n 'font-size: 1[0-4]px' src/styles.css
grep -n 'min-height: 3[0-9]px' src/styles.css
grep -n 'manifest' index.html dist/index.html

# 5 产物
ls -l android/app/build/outputs/apk/debug/app-debug.apk
shasum -a 256 android/app/build/outputs/apk/debug/app-debug.apk

# 6 六件体积
wc -c docs/retrospective/*.md
```
