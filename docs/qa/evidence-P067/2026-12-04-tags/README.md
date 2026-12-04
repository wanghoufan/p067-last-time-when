# 标签体系 + 首页一行卡 · 真机证据（工作区构建，未登记发版）

- 设备：Redmi Note 11 5G（21091116AC / evergo），Android 11，序列号按红线不入库
- 安装方式：debug 包先做 CDP 验收 → release 包 `install -r` 覆盖安装（同一 debug keystore，不卸载）
- 该机安装前**未装本应用**（`pm list packages` 无 `com.wanghoufan.whenlast`），因此不存在被覆盖的用户数据；覆盖安装保数据另见断言 6
- APK：`android/app/build/outputs/apk/release/app-release.apk`
  SHA-256 `b09ac84f9ca02ef683da4b6b8c79204af90e4e21d3b14cb1a2edf1082c425494`
  debug 包 SHA-256 `14f8a56f6760a1d4d2ad5988d107578a1dfbab0fbccd4d0f89414abe959ffbab`
- 应用内版本仍为 0.2.0 / versionCode 5（未走 version-registry，正式发版前须 bump + 登记，当前包不能当作 0.2.0(5) 复用）
- 验证手段：WebView DevTools socket + 原始 CDP（Playwright `connectOverCDP` 对 Android WebView 不可用，改 Node 内置 WebSocket 直连页面 socket）；画面用 `Page.captureScreenshot` 与 `adb exec-out screencap`
- 测试基线：单测 72/72、`tsc --noEmit`、`vite build` + SW 校验 PASS

## 本轮断言（真机全 PASS）

1. 首页一行卡：名称 + 金额（仅记过时出现）+ 今天/N 天前 + 行内「记一次/修改」，无第二行、无「下次买/还有几天」提示。
2. 自动分区按距今天数落位：今天 / 本周 / 一个月内 / 六个月内 / 更久（本轮样本无 31–90 天条目，故「三个月内」档未出现；该档在本地浏览器同构建验收中出现，见 `docs/qa/evidence-P067/2026-12-04-tags/` 之外的浏览器验证记录）。
3. 标签筛选：点「健康」只剩「体检」；「全部」恢复 7 条；存在「未分类」入口。
4. 添加事项一次完成：名称「番茄」+ 金额 5.5 + 勾「健康」→ 保存后首页「今天 · ¥5.5 · 修改」。
5. 详情改标签：鲜牛奶 由「杂事」加「运动」→ 提示「标签已更新」，重建后两枚均勾选。
6. 统计跟随标签：全部 → 月均 ¥105.38/月，3 项计入；按标签小计「杂事 ¥105.38 / 月」「运动 ¥38.1 / 月」；点「健康」→ 标题变「每月平均花费 · 健康」，因该标签样本无带价记录显示「—」。
7. 覆盖安装保数据：release `install -r` 后重启，8 事项 / 11 记录与全部标签保留（截图 06）。
8. 清理自建测试数据后回到空态（截图 07），该机无残留、无用户数据损失。

## 截图

| 文件 | 内容 |
|---|---|
| 01-home.png | 首页：一行卡 + 今天/本周/一个月内/六个月内/更久 |
| 02-filter-health.png | 标签筛选「健康」只剩体检 |
| 03-add-with-tag.png | 添加番茄 ¥5.5（勾健康）后的首页 |
| 04-detail-tags.png | 详情标签编辑：杂事 + 运动，标签已更新 |
| 05-stats.png | 统计：月均、按标签小计、逐项排行 |
| 06-release-after-upgrade.png | release 覆盖安装后数据与标签保留 |
| 07-clean.png | 清理测试数据后的空态 |

## 未覆盖 / 风险

- `scripts/e2e-qa.mjs` 仍是 0.2.0 之前的断言（期望 2 Tab、`.item-gap` 等），本轮未作为验收依据，需按新首页改写后再跑。
- OPPO（PLG110）未安装、未触碰（按用户 2026-12-04 指令，等待通知）。
- commit / push / Pages / release 正式签名均未执行。
- 多标签事项在「按标签小计」会分别计入各标签（界面已有说明文字），合计可能大于总月均。
