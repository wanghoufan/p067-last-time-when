# 0.3.1(7) 覆盖安装与 APK 归档（2026-12-09）

## 1. 装前备份

- 文件：`.local/backup/whenlast-backup-20261209-213805.json`
- 大小：14978 bytes
- SHA-256：`9d4e815dbf29c537e365ba70e28d45d9acbde649fd2c10c5ec58d776fe41fda5`
- 计数：19 事项 / 38 条记录 / settings 3
- `exportedAt`：`2026-12-09T13:38:05.332Z`

## 2. 覆盖安装

```bash
adb -s 3B15CW00KND00000 install -r android/app/build/outputs/apk/release/app-release.apk
```

- 未执行 `uninstall`，未清数据。
- 安装后回读：
  - `versionName=0.3.1`，`versionCode=7`
  - 包内 `base.apk` SHA-256：`30be796f1b5c687b4cb05a38fef3a02c9b72240520c6ccbe414dfcb1a5100b6c`
  - `firstInstallTime=2026-11-08 12:45:01`（未变）
  - `lastUpdateTime=2026-12-09 21:42:51`
- 数据核对：IndexedDB `items=19 / events=38 / settings=1`；历史首屏六条新增与旧记录完整。
- **证据边界（必须保留）**：最终 release 包内未直接读取 IndexedDB。19/38 的精确计数来自同签名 debug 包；随后已 `install -r` 装回 release 30be。最终 release 只回读了版本、包 SHA、`firstInstallTime` 与界面历史。该临时步骤不改变 `firstInstallTime`，最终装机包 SHA 仍为 30be。下一次必须动手机（换签演练）时，补一次最终包内 IndexedDB 的直接读数，写进本文件。

## 3. APK 归档

- 目录：`.local/artifacts/0.3.1-7/`
- APK：`whenlast-0.3.1-vc7-30be796f.apk`（3.3 MB）
- 校验：`SHA256SUMS.txt`
- SHA-256：`30be796f1b5c687b4cb05a38fef3a02c9b72240520c6ccbe414dfcb1a5100b6c`

归档原因：`android/app/build` 会被磁盘清理扫掉；不归档后续无法按哈希复现装机包。

### 外置副本

- 路径：`/Volumes/西数硬盘 ziyuan/P067-ARTIFACTS/0.3.1-7/`
- 文件：`whenlast-0.3.1-vc7-30be796f.apk`、`SHA256SUMS.txt`
- SHA-256：与上方一致 `30be796f…`
- 用途：避免 `.local/artifacts` 单点丢失；外置盘为可移动介质，换机或本机磁盘清理后仍可取回。

## 4. R26

已关闭：OPPO 装机包与登记包已对齐为同一 SHA `30be796f…`，版本 0.3.1(7)，数据 19/38。
