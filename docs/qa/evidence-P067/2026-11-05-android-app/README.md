# P067 Android 原生壳验收（2026-11-05）

设备：Redmi Note 12 Pro（Android 14 / HyperOS V816，USB，1080×2400）；Redmi Note 12T Pro（Android 15 / HyperOS V816）。

## 产物

- APK：`android/app/build/outputs/apk/debug/app-debug.apk`（4.6 MB）
- 包名：`com.wanghoufan.whenlast`；versionName `0.1.2` / versionCode `1`
- 签名：Android Debug（非发布包）
- 技术形态：Capacitor 8 + Vite 构建产物，本地 IndexedDB，无后端

## 实测通过

| 项 | 结果 | 证据 |
|---|---|---|
| adb 覆盖安装 | PASS；锁屏时会被 MIUI 拒绝（INSTALL_FAILED_USER_RESTRICTED），解锁后成功 | 安装回执 |
| 启动与首页 | PASS；深色主题、底部导航、状态栏/手势区均未被遮挡 | `08-app-home.png` |
| 新增记录 | PASS；输入「喝咖啡」保存后出现「今天已记」 | CDP 读取 DOM |
| 重启持久化 | PASS；`page.reload()` 与覆盖安装后数据仍在 | 同上 |
| 返回键 | PASS；弹层打开时关闭弹层；根页面退出到桌面 | adb keyevent 4 + dumpsys |
| 原生导出 | PASS；写入缓存后拉起系统分享面板，文件为 `whenlast-backup-*.json` | `01-native-share-sheet.png` |
| 取消分享 | PASS；不再误报「导出失败」，无假成功提示 | 复验截图 |
| 原生导入入口 | PASS；`<input type=file>` 拉起系统文件选择器，可见历史 JSON | `02-native-file-picker.png` |
| 主题三态 | PASS；浅色/深色/跟随系统切换，`data-theme` 与主题色同步 | CDP 读取 |
| 弹层安全区 | PASS；含输入框弹层顶部距页面 47 CSS px，位于状态栏下方 | CDP boundingBox |
| 桌面图标（方案 A，墨蓝 #2F4A7E） | 安装包内已是新图标；系统「应用信息」页显示正确 | `06-appinfo-icon.png` |
| 紧凑列表 | 卡片高度 152→86 CSS px；一屏约 6–7 条（原不到 3 条）；系统字体 1.17× 下不换行 | `11-compact-v3.png` |
| Android 15 安全区 | PASS；WebView 通过 Capacitor 注入的 `--safe-area-inset-*` 取安全区，状态栏与手势区不再压住内容 | `12/13-note12tpro-*.png` |
| 12T Pro 安装与启动 | PASS；应用信息页显示墨蓝新图标、版本 0.1.2 | `15-note12tpro-appinfo.png` |
| MIUI 桌面图标 | 仍显示旧缓存图标；需重启手机/桌面刷新 | `04/05/07` |

## 已知限制

- 桌面图标缓存由 MIUI 桌面持有，覆盖安装不会立即刷新（应用信息页已是新图标）。
- 当前为 debug 签名，不可作为正式发布包；release keystore 需用户授权后再配置。
- 旧 PWA 与本 APK 是不同 origin（`https://wanghoufan.github.io/...` vs `https://localhost`），数据不互通，迁移走导出/导入 JSON。
