# 多设备推送证据 · 0.2.0(5)

- 时间：2026-11-13 15:04–15:07
- APK：`android/app/build/outputs/apk/debug/app-debug.apk`（4.6 MB）
- SHA-256：`4401d1272f11050de1c46a46e9a80ee8b6a37d375c0405d49adb158d802f2712`
- 构建 commit：`0ab40ac7e54a07370d3ef80358aacd1530a8b763-dirty`（工作区有未提交改动，包不可从 commit 复现）
- 方式：逐台 `adb -s <serial> install -r`，未卸载、未 `pm clear`

## 逐台结果

| # | 型号 | 结果 | 版本 | firstInstallTime | 包 SHA-256 |
|---|---|---|---|---|---|
| 1 | OPPO PLG110 | Success | 0.2.0(5) | 未变（2026-11-08 12:45:01） | 一致 |
| 2 | Redmi Note 11T Pro+ | Success（首次安装） | 0.2.0(5) | 2026-11-13 15:04:01 | 一致 |
| 3 | Redmi Note 12T Pro | Success | 0.2.0(5) | 未变（2026-11-06 00:06:40） | 一致 |
| 4 | Redmi Note 12 Pro | Success | 0.2.0(5) | 未变（2026-11-05 23:21:45） | 一致 |

- 四台均能启动（`pidof` 有进程），截图 `device1–4.png`。
- 数据条数：项目未定义 adb 可读的数据计数口径，未做条数比对；截图可见 1/3/4 号机原有记录仍在，2 号机为新装空库。
- 版本台账：`009-软件管家/版本台账.md` §H 已登记，回读 ✓；索引/CSV/VERSION.md 已更新为 0.2.0(5)。
