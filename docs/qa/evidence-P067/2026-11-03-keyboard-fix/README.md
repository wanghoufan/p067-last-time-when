# 软键盘遮挡添加弹层修复证据（2026-11-03）

设备：Redmi Note 12 Pro（22101316C / Android 14 / HyperOS V816），小米浏览器 20.29.1031010
被测构建：0.1.2+20261103（`assets/index-CiECjlLH.js`）
窗口：`com.android.browser/.webapps.pwa.PWAActivity`（桌面图标「上次啥时候」启动，standalone，无地址栏）

## 根因（实测，非推测）

- 弹层 `.overlay` 为 `position: fixed; inset: 0`，`.sheet` 贴底。
- 小米浏览器 PWA 独立窗口 + 微信输入法弹起后：Android 侧内容区确实缩小（IME frame 占底部），
  但 WebView 内 `innerHeight`=771、`visualViewport.height`=771、`visualViewport.offsetTop`=0、
  `documentElement.clientHeight`=771 全部不变；`resize` / `visualViewport.resize|scroll` /
  `virtualKeyboard.geometrychange` 一个都不触发。
- 因此 fixed 贴底弹层停留在键盘后面，整块被盖住。
- 运行时注入 `interactive-widget=resizes-content` 无效；小米 PWA 也不暴露
  `matchMedia('(display-mode: standalone)')`（实测返回 false），不能据此判断。

## 修复

`src/ui/sheet.ts`：触屏设备（`pointer: coarse`）且弹层内存在 `input/textarea/contenteditable` 时，
给 overlay 加 `sheet-overlay--keyboard`；`src/styles.css` 让该 overlay `align-items: flex-start` +
`padding-top: 12px`，弹层最大高度 `min(50dvh, calc(100% - 24px))`，顶部进入动画。
保留原 visualViewport 同步逻辑供其他浏览器使用。

## 验收结果

| 项 | 结果 | 证据 |
|---|---|---|
| PWA 独立窗口：点「添加事项」→ 微信输入法升起 → 输入框可见 | PASS：sheet=[0,12,393,238]css，input=[16,114,377,164]css，全在键盘上方 | 01-pwa-standalone-kb-open.png |
| PWA 独立窗口：可输入并提交保存 | PASS：输入后点「保存并记录今天」→ 弹层关闭、列表出现记录、toast「已添加并记录今天」 | 02-pwa-standalone-saved.png |
| 浏览器标签页回归 | PASS：豆包输入法键盘升起后弹层仍在顶部，输入框/保存按钮可见；输入 `browser-regress` 保存成功、toast 正常；随后删除测试数据 | 03-browser-kb-open.png |
| 主题/语言/数据未回归 | PASS：设置弹层版本显示 0.1.2+20261103；切 English 标题即时变 Settings、lang=en；切回跟随系统 lang=zh-CN；IndexedDB 记录增删正常 | CDP 读数（见本文件） |
| 修复前对照 | 键盘整块盖住弹层 | 00-before-keyboard-covers.png（Redmi Note 11 5G，修复前） |

## 说明与限制

- 测试时把桌面图标 PWA 窗口通过 CDP 导航到本机 `http://127.0.0.1:4180/`（同 WebView / 同 standalone 窗口），
  验证完成后已导航回正式地址；生产站仍是 0.1.1，需要发布后用户才会拿到修复。
- 设备默认输入法原为豆包输入法，测试中临时切换为微信输入法（`com.tencent.wetype/.plugin.hld.WxHldService`），
  结束后已恢复豆包输入法。
- 测试数据已删除；adb forward / reverse 已移除；本地 preview 服务已停止。
