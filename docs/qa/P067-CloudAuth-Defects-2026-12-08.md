# P067｜CloudBase 认证缺陷登记（云端备份功能）

- 登记日期：2026-12-08
- 代码基线：`b1f67c0963a8831eb74fedfb8e7dc084145a9635`（working tree clean）
- 范围：`src/data/cloudbaseAuth.ts`、`src/data/cloudBackup.ts`、`src/ui/settings.ts`、`src/main.ts`
- 关联功能：**云端备份**（手动上传/列表/下载/删除）。不是本地 IndexedDB 主库缺陷。
- 证据级别：**代码确定、真机未复现**。行号以本基线源码为准；本轮未运行 P067，也未操作真机。
- 与 P043 的关系：P043 已在 0.3.15(52) 实测确认「刷新接口带 `Authorization: Bearer <publishableKey>` 必返 401 / error_code 16」；P067 复用同一 CloudBase 契约，代码形态相同，故列为同源缺陷。

## 缺陷清单

| ID | 缺陷 | 位置 | 后果 | 优先级 | 证据级别 |
|---|---|---|---|---|---|
| A1 | 刷新请求携带 `Authorization: Bearer <publishableKey>` | `src/data/cloudbaseAuth.ts:132-138`（头在 136，body 在 137） | 按 P043 实测，`POST /auth/v1/token` 带该头必返 401 / error_code 16「token hash not match」；access token 过期后每次刷新必失败，最终掉登录 | **P0** | 代码确定、真机未复现 |
| A2 | 刷新任何失败都清会话（断网、超时、429、5xx 均清掉有效 refresh_token） | `src/data/cloudbaseAuth.ts:132-150`（非 2xx 139、异常 148-150 一律 `null`）；`181-191`（`getCloudSession` 收到 `null` 即 `persist(null)`，189） | 临时断网/超时/限流/服务端 5xx 会被当成凭证失效，清掉仍然有效的 refresh_token，用户被迫重新输密码 | **P0** | 代码确定、真机未复现 |
| A3 | 存储失败静默吞掉，内存已更新，形成假持久化 | `src/data/cloudbaseAuth.ts:75-83`（76 先写 `cached`，80-82 空 catch） | localStorage 配额满/隐私模式写入失败时，界面本次仍显示已登录；刷新或重开页面后会话消失，表现为「又掉线了」，且没有任何错误提示 | **P1** | 代码确定、真机未复现 |
| A4 | 刷新响应缺 `sub` 时被判非法并清会话，没有旧 `userId` 兜底 | `src/data/cloudbaseAuth.ts:113-130`（`userId` 只取 `payload.sub`，121-122）；调用点 `140-144` 只给 refresh 兜底，未给 userId 兜底 | 若 token 接口响应不带 `sub`（契约差异或网关裁剪），有效刷新结果被判 `null`，随后 `getCloudSession` 清会话 | **P1** | 代码确定、真机未复现 |
| A5 | 退出与在途刷新无代际隔离，旧结果可把会话写回 | `src/data/cloudbaseAuth.ts:186-196`（`refreshInFlight` 复用）、`146`（刷新成功直接 `persist(next)`）、`203-205`（`signOut` 只清本机，不取消/不校验在途请求） | 用户在刷新进行中点退出，旧刷新完成后仍会把会话写回；下次读取又显示已登录，属于隐私/安全问题 | **P0** | 代码确定、真机未复现 |
| A6 | 无启动自动恢复，只在打开设置页时懒恢复 | `src/main.ts:39-64`（`boot()` 不调用 auth）；`src/ui/settings.ts:863-869`（只在设置弹层打开时 `getCloudSession()`） | 应用启动后不会主动恢复/续期；用户直接点云端备份时可能仍拿过期 access token，首个请求即失败 | **P1** | 代码确定、真机未复现 |
| A7 | 业务 401 不刷新重试，直接抛错 | `src/data/cloudBackup.ts:49-90`（请求封装无刷新分支）；`77-79`（401/403 直接抛 `CLOUD_AUTH`） | access token 到期但 refresh_token 仍有效时，列表/上传/下载/删除全部立即报「登录已失效」，用户被误导去重新登录 | **P1** | 代码确定、真机未复现 |

> 优先级口径：P0＝会必然导致掉登录、清有效凭证或会话回写；P1＝显著影响云端备份可用性或错误提示正确性；本轮无 P2 项。

## 逐条说明

### A1 刷新请求携带 publishableKey

- 文件行号：`src/data/cloudbaseAuth.ts:132-138`
- 现状：`postJson('/auth/v1/token', { Authorization: \`Bearer ${cloudPublishableKey()}\` }, { grant_type, refresh_token })`
- 后果：CloudBase 刷新接口不接受该头；P043 实测同形态请求返回 401 / 16。access token 过期后刷新必败。
- 优先级：P0
- 备注：**代码确定、真机未复现**（P067 未跑真机，按 P043 同源契约判定）。

### A2 任何刷新失败都清会话

- 文件行号：`src/data/cloudbaseAuth.ts:132-150`、`181-191`
- 现状：`refreshSession` 对非 2xx、网络异常、超时、解析失败统一返回 `null`；`getCloudSession` 收到 `null` 后执行 `persist(null)`。
- 后果：断网、超时、429、5xx 都会清掉有效 refresh_token，无法区分「暂时不可用」与「凭证确定失效」。
- 优先级：P0
- 备注：**代码确定、真机未复现**。

### A3 存储失败静默吞掉

- 文件行号：`src/data/cloudbaseAuth.ts:75-83`
- 现状：`persist()` 先 `cached = next`，再 `try { localStorage.setItem(...) } catch { /* 空 */ }`。
- 后果：写盘失败后内存仍认为已登录，重开页面才暴露；属于假持久化。
- 优先级：P1
- 备注：**代码确定、真机未复现**。

### A4 缺 `sub` 被判非法并清会话

- 文件行号：`src/data/cloudbaseAuth.ts:113-130`（`toSession`）、`140-144`（刷新调用）
- 现状：`userId` 只接受 `payload.sub`；刷新时仅用旧 `refreshToken` 兜底，没有用旧 `userId` 兜底。
- 后果：响应缺 `sub` 时返回 `null`，随后清会话；即便 refresh_token 已成功轮换也会被丢弃。
- 优先级：P1
- 备注：**代码确定、真机未复现**。

### A5 退出与在途刷新无代际隔离

- 文件行号：`src/data/cloudbaseAuth.ts:186-196`、`146`、`203-205`
- 现状：`refreshInFlight` 只做 single-flight，没有 generation/epoch 校验；`signOut()` 只清本机存储。
- 后果：退出后旧刷新完成仍会 `persist(next)`，把会话写回；下次读取显示已登录。
- 优先级：P0
- 备注：**代码确定、真机未复现**。

### A6 无启动自动恢复

- 文件行号：`src/main.ts:39-64`、`src/ui/settings.ts:863-869`
- 现状：启动只读本地快照与主题/语言，不触碰 auth；`getCloudSession()` 只在设置弹层打开时调用。
- 后果：冷启动不恢复/不续期，云端备份首个操作可能直接撞过期 token。
- 优先级：P1
- 备注：**代码确定、真机未复现**。

### A7 业务 401 不刷新重试

- 文件行号：`src/data/cloudBackup.ts:49-90`、`77-79`
- 现状：`request()` 取一次 token 用到底；401/403 直接抛 `CLOUD_AUTH`，没有「刷新一次再重试」。
- 后果：refresh_token 仍有效时也会被误报为登录失效，用户被迫重新登录。
- 优先级：P1
- 备注：**代码确定、真机未复现**。

## 修复边界

- 只改认证与请求层：`cloudbaseAuth.ts`、`cloudBackup.ts` 的请求封装、`settings.ts` 的接线（如需要）。
- **不改**：IndexedDB schema、业务数据结构、备份 payload 格式、UI 功能与交互。
- 不引入第二套账号系统；继续复用 CloudBase E-01 与现有 `p067_snapshots`。
- 修复任务见 `docs/plan/TASKS.md` 的「2026-12-08 云端备份认证缺陷修复」节；2026-12-08 已完成代码修复，当前状态见文末「修复记录（2026-12-08）」。

---

## 修复记录（2026-12-08）

> 当前状态以此节为准：A1/A2/A3/A5/A6/A7 已于 **2026-12-09 在 OPPO PLG110 真机验收通过（PASS）**；A4 仍只有单测，设备端需服务端裁剪响应才能复现，记 UNTESTED_DEVICE。
> 真机证据：`docs/qa/evidence-P067/2026-12-09-cloud-auth-device/device-acceptance.json`（含 A1–A7 逐项方法/观测/截图）。
> 验证证据：`tests/cloudAuth.test.ts`（13 用例）+ `tests/cloudBackup.test.ts`（2 用例）；
> `docs/qa/evidence-P067/2026-12-08-cloud-auth/result.json`（结构化结果：87/87 PASS、typecheck/build EXIT=0）；
> 同目录 `unit-test.log`、`typecheck.log`、`build-check.log` 为原始日志（`*.log` 被 .gitignore 忽略，仅本机留存）；
> build 使用隔离输出 `.local/build-check/cloud-auth`，未覆盖生产 `dist/`。

| ID | 状态 | 修复要点 | 单测证据 |
|---|---|---|---|
| A1 | 已修·单测+真机通过（2026-12-09） | 刷新分支不再发送 `Authorization`，登录仍带 Publishable Key | `cloudAuth.test.ts`「刷新请求不带 Authorization，登录请求仍带 Publishable Key」 |
| A2 | 已修·单测+真机通过（2026-12-09） | 失败分类：仅 `invalid_grant`/4001 与 `401+error_code 16` 清会话；断网/超时/429/5xx/403 保留 refresh_token 并指数退避 | 同文件「断网/超时保留 refresh_token」「429 与 5xx 保留会话，并进入退避」「仅 invalid_grant 与 401+error_code 16 清会话」「401 无 16 / 403 不当作凭证失效」 |
| A3 | 已修·单测+真机通过（2026-12-09） | `persist()` 返回写入结果并置 `persistent=false`；新增 `isCloudSessionPersistent()`，设置页登录后提示「本机存储不可用」 | 同文件「写入失败时返回会话但标记未持久化」；`settings.ts` 接线 |
| A4 | 已修·单测通过·设备端未复现 | 刷新响应缺 `sub` 时沿用旧 `userId`；缺 `refresh_token` 时沿用旧值 | 同文件「刷新响应缺 sub 时用旧 userId 兜底」 |
| A5 | 已修·单测+真机通过（2026-12-09） | 引入 generation：登录/退出即推进，在途刷新结果过期即丢弃；刷新单飞 | 同文件「并发读取只发一次刷新请求」「退出后在途刷新结果不得写回会话」 |
| A6 | 已修·单测+真机通过（2026-12-09） | 新增 `restoreCloudSession()` 冷启动恢复与 `installCloudAuthResilience()`（`online`/`visibilitychange`）；`main.ts` 非阻塞接线 | 同文件「restore 冷启动读盘：未临期不请求，临期才续期」；监听器属浏览器路径，单测未覆盖 |
| A7 | 已修·单测+真机通过（2026-12-09） | 业务请求 401/403 先强制刷新一次，token 变化才重试一次；仍失败才抛 `CLOUD_AUTH` | `cloudBackup.test.ts` 两条用例 |

### 旧格式迁移

- 落盘升级为 v2（带 `version` 字段），但仍保留完整会话字段；读到无 `version` 的旧记录直接可用并原地重写为 v2。
- `username` 缺失时用 `userId` 兜底，升级不会让已登录用户掉一次登录。
- 证据：`cloudAuth.test.ts`「旧格式会话直接可用，并重写为 v2（不掉登录）」。

### 真机验收记录（2026-12-09，OPPO PLG110，`<device-serial-redacted>`）

> 证据：`docs/qa/evidence-P067/2026-12-09-cloud-auth-device/device-acceptance.json`；截图同目录 `20`–`24`。

| # | 项 | 结果 | 关键观测 |
|---|---|---|---|
| 1 | 到期刷新不带 `Authorization` | **PASS** | `POST /auth/v1/token` 请求头仅 `Content-Type`；刷新后 access token 1276→1198、expiresAt +7195s |
| 2 | 飞行模式失败不清会话、回网续期 | **PASS** | 飞行模式下会话完整保留（refresh_token 37 位仍在）；关飞行模式后第二次刷新成功、expiresAt +7194s |
| 3 | 存储受限提示与不持久化 | **PASS** | 提示「登录成功，但本机存储不可用：关闭页面后需要重新登录。」；localStorage 无会话；重载回登录表单 |
| 4 | 刷新中退出不复活 | **PASS** | 刷新请求挂起时点退出，会话为 null；放行刷新 4 秒后仍为 null |
| 5 | 冷启动恢复与列表自动加载 | **PASS** | force-stop 后冷启动，设置页直接「已登录」并自动出云端列表 |
| 6 | 真实 401 刷新后重试 | **PASS** | 坏 token → 列表 401 → 一次刷新 → 列表重试成功；无「登录已失效」提示 |

A4（刷新响应缺 `sub` 兜底）不在六项真机缺口内：单测已覆盖，设备端需服务端裁剪响应才可复现，记 UNTESTED_DEVICE。

### 改动文件

- 认证层：`src/data/cloudbaseAuthCore.ts`（新增纯逻辑）、`src/data/cloudbaseAuth.ts`（状态机重写）。
- 请求层：`src/data/cloudBackup.ts`（401 刷新重试）。
- 接线：`src/main.ts`、`src/ui/settings.ts`、`src/i18n/zh-CN.ts`、`src/i18n/en.ts`。
- 测试：`tests/cloudAuth.test.ts`、`tests/cloudBackup.test.ts`。
- 未改：IndexedDB schema、`p067_snapshots` 表结构、备份 payload、业务 UI 功能。
