# V1.3 安卓真机验收证据（Redmi + 小米浏览器）

- 日期：2026-11-03
- 设备：Redmi `21091116AC`（product `evergo`），Android 11
- 浏览器：`com.android.browser`（小米系统浏览器，WebView `Chrome/135.0.7049.79`，UA `Android 11; 21091116AC … Mobile Safari/537.36`）
- 运行路径：Mac 侧 `vite preview` 监听 `127.0.0.1:4180`，`adb reverse tcp:4180 tcp:4180`；手机上打开 `http://127.0.0.1:4180/`
- 交互通道：WebView CDP（`browser_webview_devtools_remote_<pid>` → `adb forward tcp:9335`），微信/浏览器内点击用 `Input.dispatchMouseEvent`（可信点击）；系统原生对话框用 `adb shell input tap`；DocumentsUI 文件选择用 `KEYCODE_DPAD_DOWN` + `KEYCODE_ENTER`
- 设备数据：测试前为空（本机 0 事项/0 记录）；先导入固定备份 AC-03（散步：2026-10-01、2026-10-20），再从设备导出真实 JSON 并回导

## 1. 导入（固定备份 → 设备）

| 步骤 | 操作 | 实际结果 |
|---|---|---|
| 1 | `adb push fixtures/AC-03-fixed-backup.json /sdcard/Download/v13-migration-backup.json` | 806 bytes 落盘 |
| 2 | 打开设置 → 点「从文件恢复」→ CDP `DOM.setFileInputFiles` 选择该文件 | 预检出现 |
| 3 | 读取预检 | `事项：1 / 记录：2 / 导出时间：2026/11/1 16:00:00 / 本机现有事项：0 / 本机现有记录：0 / 恢复会用备份内容替换本机数据，不会合并。/ 取消 / 替换当前全部数据` |
| 4 | 点「替换当前全部数据」 | 确认弹层出现 |
| 5 | 读取确认文案 | `备份中的 1 个事项、2 条记录将替换本机现有的 0 个事项、0 条记录，且无法撤销。` |
| 6 | 确认替换 | 首页出现「散步」，`最近两次间隔 19 天`、`14 天前` |

证据：`redmi-01-import-preview.png`、`redmi-02-import-confirm.png`

## 2. 导出（设备真实文件）

| 步骤 | 操作 | 实际结果 |
|---|---|---|
| 1 | 设置 →「备份到手机」 | 浏览器弹出系统「保存文件」对话框：`whenlast-backup-20261103-121430.json`、`小于 1 KB`、按钮「立即下载」 |
| 2 | 点「立即下载」 | 文件实际落盘 |
| 3 | `find /sdcard -iname 'whenlast-backup-*'` | `/sdcard/Download/DLManager/whenlast-backup-20261103-121430.json`，805 bytes |
| 4 | `adb pull` + `JSON.parse` | `app=whenlast`、`schemaVersion=1`、`items=1`、`events=2`、`occurredOn=[2026-10-20, 2026-10-01]`、`exportedAt=2026-11-03T04:14:30.451Z` |

证据：`redmi-exported-backup.json`（设备导出原文件）

### 发现（已回写产品文案）

- 小米浏览器点击带 `download` 的链接后，**不会直接保存**，而是弹出「保存文件」对话框，必须再点「立即下载」。
- 因此设置页提示已改为：「若出现「保存文件」对话框，请点「立即下载」；完成后到浏览器的下载项里确认文件，并另存一份到别处。」
- 该浏览器无 `navigator.share` / `navigator.canShare`，Web Share 渐进增强按钮不出现（符合设计：不支持则不渲染）。

## 3. 换机闭环（导出 → 清空 → 从文件恢复）

| 步骤 | 操作 | 实际结果 |
|---|---|---|
| 1 | 设置 →「清除全部数据」→ 确认 | 首页空态，`items=0` |
| 2 | 「从文件恢复」→ 系统文件选择器（DocumentsUI，「最近」可见导出的 JSON）→ 选中 | 预检 `事项：1 / 记录：2 / 本机现有事项：0 / 本机现有记录：0` |
| 3 | 确认替换 | 首页恢复「散步」，`19 天` / `14 天前`；历史两条 `2026-10-20`、`2026-10-01` |

证据：`redmi-05-after-clear.png`、`redmi-06-restore-confirm.png`、`redmi-07-restored-home.png`

## 4. 重复恢复不产生重影

| 步骤 | 操作 | 实际结果 |
|---|---|---|
| 1 | 本机已有 1 事项/2 记录时再次选择同一备份 | 预检 `本机现有事项：1 / 本机现有记录：2`，并出现「先备份本机数据」按钮与「建议先备份当前数据」提示 |
| 2 | 确认文案 | `备份中的 1 个事项、2 条记录将替换本机现有的 1 个事项、2 条记录，且无法撤销。` |
| 3 | 确认替换后核对 | 仍为 1 事项/2 记录、间隔 19 天、历史 2 条 —— 没有静默合并或重复 |

证据：`redmi-08-preview-existing-data.png`、`redmi-09-confirm-with-counts.png`、`redmi-10-restored-home.png`

## 5. 真实文件选择器（非 CDP 注入）

- 点「从文件恢复」→ 浏览器底部「文件」→ `DocumentsUI`（`com.google.android.documentsui`）。
- 「最近」列出 `whenlast-backup-20261103-121430.json`（`12:14, 805 B, JSON 文档`）。
- **注意**：`adb shell input tap` 在 DocumentsUI 内不生效（同一命令在浏览器「保存文件」对话框内有效）；改用 `KEYCODE_DPAD_DOWN` 聚焦文件行 + `KEYCODE_ENTER` 完成选择，随后回到浏览器并出现预检。
- 结论：用户可真实从系统文件管理器选中导出文件完成恢复；自动化需用键盘事件而非坐标点击。

## 6. 更新后数据不丢

- 新构建（`index-CuK3tXdr.js` / `sw.js` 新版本）后，设备端 `location.reload()` 重载：`散步` 仍在、间隔 19 天；设置提示已是新文案。

## 7. 未覆盖 / BLOCKED

- iPhone Safari 的文件下载、文件选择、添加到主屏幕：**BLOCKED**（模拟器无 Safari UI 自动化通道；老 iPhone 7/iOS 14 无 Web Inspector 注入通道）。
- 「添加到主屏幕」与分享链路：未验证。
- 软键盘遮挡、超长列表性能：未专项验证。
- 设置弹层较长（主题/语言/数据/换手机/隐私），数据区需滚动一屏才完整可见；功能可用，但属 V1.3 可优化项（未改版式）。