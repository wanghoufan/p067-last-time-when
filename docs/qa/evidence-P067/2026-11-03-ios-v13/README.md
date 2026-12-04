# P067 「上次啥时候」V1.3 · iOS 模拟器 Safari 可见性/主题验收

- 采集时间：2026-11-03 12:04–12:06 CST（2026-11-03T04:04–04:06Z）
- 执行方式：`xcrun simctl`（iOS 模拟器 + 系统 Safari），无 UI 自动化通道
- 被测产物：`dist/`（vite preview 静态预览服务，**未重启、未占用新端口**）
- 页面 URL：http://127.0.0.1:4180/

## 1. 设备与运行时

```
$ xcrun simctl list devices booted
== Devices ==
-- iOS 26.5 --
    iPhone 17 Pro (535B1F2C-0DF4-4808-84EE-E75AA06D1378) (Booted)

$ xcrun simctl list runtimes | grep -i ios
iOS 26.5 (26.5 - 23F77) - com.apple.CoreSimulator.SimRuntime.iOS-26-5
```

| 项 | 值 |
| --- | --- |
| 模拟器机型 | iPhone 17 Pro |
| iOS 版本 | iOS 26.5（运行时 build 23F77） |
| UDID | 535B1F2C-0DF4-4808-84EE-E75AA06D1378 |
| 浏览器 | 模拟器内置 Safari（系统默认浏览器，未使用 Chrome） |
| 截图分辨率 | 1206 × 2622（@3x，逻辑 402 × 874） |

## 2. 被测构建一致性（确认测的是当前 V1.3 产物）

```
$ curl -s -o /dev/null -w "%{http_code} %{size_download}\n" http://127.0.0.1:4180/
200 3666
$ curl -s http://127.0.0.1:4180/ | grep -o '<title>[^<]*</title>\|assets/[a-zA-Z0-9._-]*\.js'
<title>上次啥时候 · WhenLast</title>
assets/index-Bnm6D-zP.js
$ head -1 dist/sw.js
/* WhenLast service worker build: 2026-11-03T04:02:55.190Z | manifest: 43cbf5114d81 | files: 8 */
```

- 服务端引用的 `assets/index-Bnm6D-zP.js` 与本机 `dist/` 中同名文件一致（dist 构建时间 2026-11-03 12:02 CST），可判定预览服务正在服务本次构建。
- 静态资源可用性抽查：`/` 200 · `/manifest.webmanifest` 200（886B, application/manifest+json）· `/sw.js` 200（3069B）· `/icons/icon-192.png` 200（4738B, image/png）。

## 3. 步骤与结果

### 步骤 A｜浅色 + 打开页面

```
$ xcrun simctl ui booted appearance light
$ xcrun simctl openurl booted "http://127.0.0.1:4180/"
$ sleep 5
$ xcrun simctl io booted screenshot docs/qa/evidence-P067/2026-11-03-ios-v13/ios-01-home-light.png
Wrote screenshot to: .../ios-01-home-light.png
```

结果：页面正常渲染（非白屏、非报错页）。截图内容为应用首页空状态：
标题「上次啥时候」、副标题「记住生活中的每一次」、「还没有记录」「添加第一件事，点一下就能记下今天。」、底部导航「首页 / 历史」，地址栏显示 `127.0.0.1`。

### 步骤 B｜白屏复核（隔 2 秒再截一张）

```
$ sleep 2
$ xcrun simctl io booted screenshot .../ios-01b-home-light-confirm.png
```

结果：与 A 步截图 **逐字节相同**（MD5 均为 `aca86d7e85ce9dd8e01280f807757557`），说明首次 openurl 已成功、页面稳定，无需重试，未触发"重试一次 openurl"分支。

### 步骤 C｜切系统深色（验证 SYSTEM 主题跟随）

```
$ xcrun simctl ui booted appearance dark
$ sleep 3
$ xcrun simctl io booted screenshot .../ios-02-home-dark.png
$ xcrun simctl ui booted appearance light     # 马上恢复浅色
```

结果：**页面在系统切到深色后 3 秒内自动变深**，截图平均色从 `RGB(240,240,244)` 变为 `RGB(28,30,41)`，纯白像素占比由 86.2% 降至 0.0%，文案与布局不变（OCR 文本与浅色截图一致）。

判定依据（源码侧佐证，未改动源码，仅阅读）：
- `src/ui/theme.ts` 中 `preference` 默认值为 `'SYSTEM'`，`resolve()` 在 SYSTEM 下读取 `matchMedia('(prefers-color-scheme: dark)')`，且 `applyTheme()` 为 SYSTEM 注册了 `change` 监听。
- `src/styles.css` 的深色变量挂在 `:root[data-theme='dark']`；`@media (prefers-color-scheme: dark)` 仅作用于 `:root:not([data-theme])`。
- 因此截图能变深，只能来自应用解析出的 SYSTEM→dark（`data-theme='dark'`），而非 CSS 媒体查询兜底；同时"已加载页面在 3 秒内变色"证明 `change` 监听实时生效。

### 步骤 D｜恢复浅色确认

```
$ sleep 2
$ xcrun simctl io booted screenshot .../ios-03-restored-light.png
$ xcrun simctl ui booted appearance
light
```

结果：页面回到浅色（平均色 `RGB(240,240,244)`，纯白占比 86.2%），模拟器外观状态确认为 `light`，环境已复原。

## 4. 截图清单（尺寸 / 字节）

| 文件 | 分辨率 | 字节 | 状态 |
| --- | --- | --- | --- |
| ios-01-home-light.png | 1206 × 2622 | 177,022 B | 浅色首页，正常渲染 |
| ios-01b-home-light-confirm.png | 1206 × 2622 | 177,022 B | 与上一张字节相同（白屏复核通过） |
| ios-02-home-dark.png | 1206 × 2622 | 177,313 B | 系统深色，应用自动跟随 |
| ios-03-restored-light.png | 1206 × 2622 | 177,619 B | 恢复系统浅色后的确认 |

像素统计（本机 python3 自带 Pillow 11.3.0，**已做像素分析**，非仅尺寸推断）：

| 文件 | 纯白像素占比 | 近黑像素占比 | 平均 RGB | 采样去重色数 |
| --- | --- | --- | --- | --- |
| ios-01-home-light.png | 86.2% | 0.9% | (240,240,244) | 520 |
| ios-01b-home-light-confirm.png | 86.2% | 0.9% | (240,240,244) | 520 |
| ios-02-home-dark.png | 0.0% | 1.4% | (28,30,41) | 617 |
| ios-03-restored-light.png | 86.2% | — | (240,240,244) | — |

> 说明：浅色截图纯白占比高（86.2%）是因为首页处于空状态、中部为大面积空白背景，属正常版式，并非白屏；判定非白屏的三条独立证据为：① 采样去重色数 520（白屏仅 1 色）；② macOS Vision OCR 识别出真实界面文案；③ 与深色截图对比可见同版式的深色反色渲染。

文本层校验（macOS Vision OCR，简体中文 + 英文，accurate 模式）识别结果（浅色截图）：
`上次啥时候` / `记住生活中的每一次` / `还没有记录` / `添加第一件事，点一下就能记下今天。` / `首页` / `历史` / `127.0.0.1`。

## 5. 限制与 BLOCKED 项（如实记录）

1. **Safari 内下载/导入/添加到主屏幕未做实操。** 本次仅有 `simctl openurl` + `simctl io screenshot` + `simctl ui appearance` 三条通道，模拟器没有提供可脚本化的 Safari UI 点击/分享菜单操作，无法完成"点击分享 → 添加到主屏幕 / 下载 JSON / 选择导入文件"的界面级验收。
2. **iOS 文件迁移仍为 BLOCKED。** Safari 下载 JSON、文件 App 选取、导入到应用 IndexedDB 的完整链路本次未验证，状态保持 **BLOCKED**。
3. **PWA 安装未验证、且不宣称安装成功。** 仅确认 `manifest.webmanifest`、`sw.js`、图标资源均可被服务端 200 返回；未验证 Service Worker 是否注册成功、是否可离线启动、是否可作为 standalone 安装。
4. **未做多页面/多路由巡检。** 本次只打开根路径 `/`，未覆盖历史页、设置页、详情页等。
5. **未验证数据持久化。** 未在 Safari 内创建记录，因此未验证 IndexedDB 写入与刷新后保留。
6. **未使用 Chrome 或其它浏览器替代 Safari**，全部证据均来自模拟器内置 Safari。
7. 主题验收仅覆盖"SYSTEM 跟随系统"这一路径；应用内 `LIGHT` / `DARK` 手动切换（设置页选项）未做点击验证。

## 6. 结论（仅限本次可观测范围）

- 在 iPhone 17 Pro / iOS 26.5 模拟器 Safari 中，V1.3 构建的首页可正常加载与渲染，浅色、深色两套主题均正确呈现。
- SYSTEM 主题可在系统外观变化后被实时跟随（3 秒内生效），并在恢复浅色后正确回退。
- 上述为"可见性 + 主题"范围内的 PASS；**不构成 PWA 安装、离线可用、iOS 文件迁移或数据持久化的通过结论**，这些仍待真机 Safari 手动验收。
