---
name: android-auth-race-device-test-local-zh
description: "P067 云端认证/会话持久化/云端备份改动前后的真机竞态取证门禁（机制二）。凡改 src/data/cloudbaseAuth*.ts、cloudBackup.ts、设置页云端区，或在 OPPO 上验收登录/刷新/退出/401/断网/存储受限，必须先调用本 Skill：用临时 QA 调试包 + CDP/Fetch 逐项验证 A1/A2/A3/A5/A7，收尾装回正式包并输出【认证竞态真机回执】；缺回执不算完成，无法验记 BLOCKED 并写原因。"
---

# P067 认证竞态真机取证（机制二）

## 触发方式（机制二，不设用户口令）

本 Skill 不靠用户口播。`AGENTS.md` 已点名：**凡涉及 P067 云端认证、会话持久化、云端备份的代码改动，或在真机上验收登录/刷新/退出/401/断网/存储受限，必须先执行本 Skill 并输出固定回执**；缺回执不得报 PASS 或收工。

## 目的

把「刷新不带 Authorization、断网不清会话、存储失败提示、刷新中退出不复活、401 刷新重试、冷启动恢复」这些认证竞态，在真机上做出可复核的证据；避免只看单测或旧 PASS 就放行。

## 适用范围

- 项目：`067-ing-上次啥时候`，包名 `com.wanghoufan.whenlast`。
- 设备：用户真实数据所在的 OPPO（本轮为 PLG110，serial `<device-serial-redacted>`）；换机时以实际 serial 为准。
- 不适用：纯 UI/样式改动；与认证、会话、云端备份无关的功能。

## 前置条件（缺一不开始）

1. 已有一份可读回的本机备份（应用内导出 JSON），并核对事项数、记录数、最早/最晚日期与界面一致。
2. 工作区可构建；Android 构建需要 `JAVA_HOME=/opt/homebrew/opt/openjdk@21` 与 Android SDK 36。
3. 手机已解锁、USB 调试已授权、`adb devices` 能看到目标 serial。
4. 已确认包内会话存储键（默认 `whenlast.cloud.session`）与云端环境地址；不要把 token、密码写进日志或对话。

## 取证装备：临时 QA 调试包（必须可还原）

CDP 需要 WebView 调试开关；正式包默认关闭。流程固定：

```bash
# 1) 备份正式包与原配置
cp android/app/build/outputs/apk/release/app-release.apk .local/build-qa/app-release-clean-<版本>.apk
cp android/app/src/main/assets/capacitor.config.json .local/build-qa/capacitor.config.json.bak

# 2) 只在 android 段临时加开关（不要提交）
#    "webContentsDebuggingEnabled": true

# 3) 构建 QA 包
export JAVA_HOME=/opt/homebrew/opt/openjdk@21
cd android && ./gradlew assembleRelease && cd ..

# 4) 覆盖安装（禁止卸载）
adb -s <serial> install -r android/app/build/outputs/apk/release/app-release.apk
```

## 连接 CDP

```bash
PID=$(adb -s <serial> shell pidof com.wanghoufan.whenlast | tr -d '\r')
adb -s <serial> forward tcp:9222 localabstract:webview_devtools_remote_$PID
node android-auth-race-device-test-local-zh/scripts/auth-race-cdp.mjs session
```

脚本依赖 Node ≥ 22（内置 WebSocket）与可访问的 CDP 端口；支持 `CDP_BASE`、`WL_SESSION_KEY`。`login`/`a3` 命令需 macOS `security`，并设置 `WL_KEYCHAIN_SERVICE`、`WL_KEYCHAIN_ACCOUNT`、`WL_USERNAME`；不打印密码。

## 必测项与判定

| 项 | 做法（脚本命令） | PASS 判据 |
|---|---|---|
| A1 刷新不带 Authorization | `a1`：把 expiresAt 改到过去 → 重载；钩子记录请求头 | `/auth/v1/token` 仅 `Content-Type`；刷新后 access token 变化、expiresAt 延长 |
| A2 断网不清会话、回网续期 | `a2prep` → 开飞行模式 → `a2offline` → 关飞行模式 → `a2online` | 断网后 localStorage 会话仍在；回网后再次刷新、expiresAt 延长 |
| A3 存储失败提示 | `a3`：注入 `Storage.prototype.setItem` 对会话键抛错 → 登录 | 出现「登录成功，但本机存储不可用…」；会话键为 null；重载回登录表单 |
| A5 刷新中退出不复活 | 先登录并打开设置拿到「退出登录」按钮引用 → `a5f`：Date.now 前移 2 小时 → 关/开设置触发刷新并用 Fetch 挂起 → 调旧按钮引用 signOut → 放行 | 退出后会话为 null；放行刷新后仍为 null；界面回登录表单 |
| A6 冷启动恢复 | force-stop 后冷启动 → 直接开设置 | 无需点「刷新列表」即显示已登录并自动出云端列表 |
| A7 真实 401 刷新重试 | `a7b`：保持 expiresAt 有效、把 accessToken 改成无效值 → 重载 → 开设置 | 列表 401 → 一次 `/auth/v1/token` → 列表重试成功；无「登录已失效」提示 |

A4（刷新响应缺 `sub` 兜底）设备端需服务端裁剪响应，默认记 UNTESTED_DEVICE，不因此阻塞其他项。

## 收尾（必须）

```bash
cp .local/build-qa/capacitor.config.json.bak android/app/src/main/assets/capacitor.config.json
adb -s <serial> install -r .local/build-qa/app-release-clean-<版本>.apk
# 回读：versionCode/versionName、base.apk SHA-256、数据条数、设置页已登录
```

确认：`webContentsDebuggingEnabled` 计数为 0；已装 APK SHA 与备份正式包一致；事项/记录数与验收前一致；临时 QA 包不留在手机。

## 固定回执（缺回执不算完成）

```text
【认证竞态真机回执】
设备/版本：<型号 serial> / <versionName>(<versionCode>)，SHA-256 <前12位…>
数据：<事项数> 事项 / <记录数> 条（验收前后一致：是/否）
A1 <PASS/BLOCKED>｜A2 …｜A3 …｜A5 …｜A6 …｜A7 …｜A4 <UNTESTED_DEVICE/…>
证据目录：docs/qa/evidence-P067/<YYYY-MM-DD>-cloud-auth-device/
正式包已还原：是/否（base.apk SHA 一致：是/否；config 开关=0：是/否）
结论：可放行 / 不可放行（原因）
```

## 红线

- 禁止 `adb uninstall` / 清数据；只允许 `install -r`。
- 临时调试开关、QA 包只允许本轮使用；收尾必须还原并回读，不得留在手机或提交进仓库。
- 不打印 access_token、refresh_token、密码；证据只记长度/前缀/哈希。
- 不修改业务代码来「迁就测试」；测试导致的会话/数据变更要还原或说明。
- 拿不到证据就记 BLOCKED 并写原因，不得把单测或旧 PASS 当本轮真机 PASS。

## 验收标准

- A1/A2/A3/A5/A6/A7 全部有本轮真机证据或明确 BLOCKED；A4 状态如实。
- 回执五项齐全（设备版本、数据、六项结论、证据目录、正式包还原）。
- `docs/qa/evidence-P067/<日期>-cloud-auth-device/` 下有 JSON 与截图，路径可打开。
- 手机最终装的是正式包，数据条数与验收前一致。

## 依赖

- Node.js ≥ 22、adb、Android SDK 36、JDK 21；macOS/Linux 命令按 POSIX 写，Windows 用等价 PowerShell 路径。
- 脚本只使用 Node 标准库，不依赖 `ws`、Playwright 或浏览器驱动。

## 变更记录

| 日期 | 版本 | 变更 |
|---|---|---|
| 2026-12-09 | 1.0.0 | 从 P067 2026-12-09 CloudAuth 真机验收沉淀；机制二，强制回执，AGENTS.md 点名。 |
