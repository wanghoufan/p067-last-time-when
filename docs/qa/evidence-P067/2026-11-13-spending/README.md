# 复购记录与花费统计 · 真机证据（0.2.0 / versionCode 5）

- 设备：Redmi Note 12T Pro（型号代码 23054RA19C，Android 15 / HyperOS V816）
- 安装包：`android/app/build/outputs/apk/debug/app-debug.apk`（debug 签名，`install -r` 覆盖安装）
- APK SHA-256：`4401d1272f11050de1c46a46e9a80ee8b6a37d375c0405d49adb158d802f2712`
- 应用内版本：`Version 0.2.0+20261113`；`dumpsys package`：versionName 0.2.0 / versionCode 5
- 验证方式：WebView DevTools socket + Playwright `connectOverCDP` 操作页面；画面证据用 `adb exec-out screencap`
- 用户数据：测试前 3 事项 / 3 记录，测试后仍为 3 / 3（测试事项已删除）；用户英文界面与深色主题未改动

## 本轮断言（全部 PASS）

1. 底栏为 3 个 Tab（Home / Stats / History），393 宽与真机竖屏无横向溢出。
2. 新建事项当天无金额时，卡片按钮显示「Add price」；补填 ¥98 并选「In 1 month」后：
   - 卡片显示 `Last 2026-11-13 · ¥98`、`Next 2026-12-13`、`30 days left`；
   - 按钮变为「Edit today」；数据库事项 +1、记录 +2（含补录）。
3. 通过改日期补录 2026-09-20 ¥95，提示为普通记录（不是“更新今天”）。
4. 统计页：月均 `¥68.93 / mo`（总花费 ¥193 ÷ 09-20→12-13 共 84 天 × 30），均价 ¥96.5，约 54 天一次；只记时间的用户事项显示“time only, not counted”。
5. 详情页显示 2 条价格记录与月均；历史页显示金额。
6. 同日再次保存弹出「Updated · ¥98」；点击输入框弹层保持打开并切到贴顶模式，吸附的 Cancel/Save 不遮挡输入框。
7. 覆盖安装 + 强制停止重启后：事项/记录数不变，统计结果不变，版本显示 0.2.0+20261113。
8. 删除测试事项后，事项/记录数回到测试前基线；用户原 3 条数据完好。

## 截图

| 文件 | 内容 |
|---|---|
| 01-log-sheet-open.png | 记一次弹层：标题、日期、金额（选填）、下次买（不填/1 个月/3 个月/自定义）、底部吸附保存 |
| 02-log-sheet-keyboard.png | 聚焦金额输入框：弹层贴顶，输入框在吸附栏上方，键盘打开 |
| 03-home-with-price.png | 首页卡片：上次 ¥98、下次日期、30 天倒计时、Edit today |
| 04-stats.png | 统计 Tab：月均 ¥68.93、逐项条、只记时间说明 |
| 05-detail.png | 详情：月均/均价/间隔 + 两条价格记录 |
| 06-home-final.png | 清理后首页：用户原有 3 事项，无测试残留 |

## 未覆盖

- 按用户红线未跑全量浏览器 E2E（48 条）；本轮只跑聚焦流程与 67 条单测。
- commit / push / 发布、release 签名均未执行（需用户明确指令）。
- 首次发布签收、AC-15 品牌冻结签收仍待用户。
