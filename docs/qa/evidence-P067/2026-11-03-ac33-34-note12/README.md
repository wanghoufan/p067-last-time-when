# AC-33 / AC-34 真机验收证据（Redmi Note 12 Pro · 小米浏览器 · 正式 HTTPS）

- 测试时间：2026-11-03 12:40–13:20（Asia/Shanghai）
- 设备：Redmi Note 12 Pro（型号 22101316C / product ruby）
- 系统：Android 14，HyperOS V816（OS2.0.20.0.UMOCNXM）
- 浏览器：小米自带浏览器 `com.android.browser` 20.29.1031010（versionCode 202910300）
- 正式站点：https://wanghoufan.github.io/p067-last-time-when/（HTTP 200；manifest MIME `application/manifest+json`）
- 入口类型：浏览器创建的固定快捷方式（`isShortCut=true`），点击后由 `com.android.browser/.webapps.pwa.PWAActivity` 打开，无浏览器地址栏/工具栏；manifest `displayMode=3`（standalone）。不是 WebAPK，也不是普通浏览器标签页。

## AC-33 添加桌面

1. 小米浏览器打开正式站点，自动出现系统提示「是否将该网站添加到桌面以便离线查看」（`02-add-prompt.png`）。
2. 点「确定」完成创建；回到系统桌面，翻到第 2 屏可见「上次啥时候」图标（`05-home-page-1.png`）。
3. 手指点击图标：`adb shell dumpsys window` 显示焦点为 `com.android.browser/.webapps.pwa.PWAActivity`；页面无地址栏，首页、底栏「首页/历史」、设置入口完整（`06-launch-from-icon.png`）。
4. `dumpsys shortcut` 记录：Pinned 上次啥时候、`displayMode=3`、`startUrl=scope=https://wanghoufan.github.io/p067-last-time-when/`、`isShortCut=true`、活动 `PWADispatcherActivity`（见 `shortcut-metadata.txt`）。

结果：PASS。桌面图标真实存在且点击可用；类型为小米浏览器 PWA 独立窗口（系统快捷方式指向 PWAActivity）。

## AC-34 从桌面图标启动后的完整可用性

| 步骤 | 操作 | 结果 | 证据 |
|---|---|---|---|
| 5 | 添加事项 `QA-Note12-01` → 保存并记录今天 | 首页出现事项，最近 2026-11-03，今天 | `07-add-dialog.png`、`08-item-saved.png` |
| 5 | 进入历史 | 历史出现 2026-11-03 QA-Note12-01 | `10-history.png`、`11-history-detail.png` |
| 5 | 删除该条记录后点「记一次」 | 由「暂无记录」恢复为今天记录（按钮同日禁用行为符合设计） | `12-after-delete-record.png`、`13-log-once-success.png` |
| 6 | HOME → 点桌面图标重开 | 事项与记录仍在（`QA-Note12-01`、`Carwash`） | `14-reopen-persist.png` |
| 7 | 飞行模式（无默认网络）→ 点图标启动 → 新增 `QA-Offline` | 离线可打开、可新增；恢复网络后重开数据仍在 | `15-offline-open.png`、`16-offline-add.png`、`17-online-reopen.png` |
| 8 | 图标应用内「备份到手机」→ 保存文件 → 文件管理器核对 | 弹出「保存文件」，点「立即下载」落盘 `/sdcard/Download/DLManager/whenlast-backup-20261103-125257.json`（1610 B，items=3/events=3） | `18-settings.png`、`19-export-dialog.png`、`20-export-done.png`、`whenlast-backup-20261103-125257.json` |
| 8 | 导入预检 → 取消 → 再导入 → 确认替换 | 预检显示备份 3/3、本机 4/4；取消后本机 4 项不变；确认后恢复为 3 项，`QA-Temp-Import` 消失 | `27-import-preview.png`、`28-import-cancelled.png`、`29-import-restored.png` |
| 8 | 回到桌面图标重开 | 图标应用内看到恢复后的 3 个事项（同一 origin 数据） | `30-pwa-restored-data.png`、`36-final-launch.png` |
| 9 | 语言切 English | 界面全英文，数据保留 | `31-english.png` |
| 9 | 三主题切换（深色/跟随系统/浅色） | 设置值分别持久化为 DARK/SYSTEM/LIGHT（导出 JSON 复核：`whenlast-backup-20261103-131327.json`=SYSTEM，`whenlast-backup-light.json`=LIGHT） | `32-dark.png`、`33-light.png` |
| 9 | 首页/历史 Tab、小屏（720×1600） | Tab 可切换；小屏下页面重排仍可操作；底栏处于固定导航位置，下方保留系统手势区 | `34-history-tab.png`、`35-small-screen.png` |
| 9 | 系统夜间模式 | 系统处于深色模式，应用可正常操作 | 全部截图均在该模式下取得 |

### 已知限制（浏览器侧，不是本次产品代码缺陷）

- **小米浏览器 PWA 独立窗口不支持系统文件选择器**：在图标打开的 `PWAActivity` 里点击「从文件恢复 / 选择文件」无任何系统弹层；同一页面在 `BrowserActivity` 标签页内点击则正常出现「文件」选择器并可选 JSON（`24-picker-browser-tab.png`、`25-documents-ui.png`）。
- 因此本次导入步骤在**同一站点的浏览器标签页**完成；同一 origin 的 IndexedDB，恢复后回到桌面图标应用可见恢复结果（`30-pwa-restored-data.png`）。
- **小米浏览器夜间模式强制深色**：设置 LIGHT 后导出 JSON 的 `settings.theme=LIGHT` 已持久化，但页面视觉仍为浏览器强制的深色；设回 SYSTEM 后正常。属浏览器覆盖，不是应用主题逻辑错误（与既有踩坑一致）。

## 结论

- AC-33：PASS（真实 HTTPS + 小米浏览器添加桌面 + 系统图标 + 点击启动）。
- AC-34：PASS（导出/重开/离线/导入恢复/主题语言/底栏均真实完成），并记录上述浏览器侧文件选择器限制。
