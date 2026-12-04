# P067 阶段复盘 · 2026-12-04 · 标签体系 + 首页一行卡

> 范围：一行卡/六档分区/标签体系从方案 → 实现 → 单测 → Note 11 5G 真机 → OPPO 覆盖安装 → 旧数据打标签（进行中被叫停）。
> 版式稿：`docs/design/mockups-2026-12-04/`（01–04）。
> 证据：`docs/qa/evidence-P067/2026-12-04-tags/`（README + 7 张真机图）、`docs/architecture-facts.md` §3、`docs/risks.md` R24。

## 一、踩坑（已写入根 `agent.md`）

1. 批量脚本 BACK 关弹层失败后退到桌面继续滑动 → 每次输入前先核前台包名，关弹层点「关闭」不用 BACK，异常先停脚本。
2. WebView 事项名不在 `text` 节点 → 用 `content-desc="详情: 名称"` 定位卡片，`text` 只读时间/标签。
3. 覆盖安装后首屏只 1 条，误判数据被清 → 等 ≥3 秒并滚到底再判，先比 chips 与记录数。
4. Playwright `connectOverCDP` 连不上 Android WebView → 用原始 WebSocket 直连页面 socket（仅 debug 包有），`Runtime.evaluate` 取证。
5. 追加观察（未单列）：`install -r` 在签名相同时确实保数据；但「同 versionCode 不同内容包」会埋台账对不上的雷（见 R24）。

## 二、规则（中央上收）

- 本轮无新增中央规则。`批量 UI 脚本先核前台`、`raw CDP 连 WebView` 两条在 `agent.md` 已标「建议进用户级」，等管家周巡查取走。

## 三、自动化候选

- 无 ≥B 级候选。理由：真机批量打标签是「一次性数据整理」，不是周期任务；把它做成定时器只会在用户手机上乱点。后续同类整理仍由用户点名、单次执行。

## 四、skill 建议

- 机制二（并入流程）：`安卓批量 UI 操作前台守卫` 属「每次批量点界面前的一次性门禁」，评分 F3 I4 S2 R3 P3＝B（3.4 边缘）→ 按规则不新建 skill，只记 `agent.md`；相关能力已由 `android-true-device-qa-orchestrator-local-zh` 覆盖，重复建档无收益。
- 机制一（用户触发）：无候选。标签/分区是产品功能，不是可复用流程。

## 五、口令优化

- 改前：【完成后先用 note11 5g 测试，不要动 oppo，等我通知再用 oppo】
- 改后：【本轮只在 Note 11 5G 验收；OPPO PLG110 等我说「装 OPPO」再动】
- 理由：原句与后继「oppo 现在装」直接冲突，没有「以最新一条为准」的收口，容易让执行者两头猜。

## 沉淀结论

- 一次性劳动已转为：4 条踩坑、1 条版本并存风险（R24）、1 份真机证据包、4 条标签/分区事实。
- 标签收尾状态：7 项已打（医院看病/眼睑热敷→健康，匹克球/网球训练→运动，剃毛毛/剃腋毛/鲜牛奶鸡蛋→杂事）；其余 10 项用户自行处理（网球换线→运动；买茶叶/麦片/鸡胸肉/咖啡豆/洗电动车/老爸换牙刷头→杂事；眼结石/睡眠耳塞/洗牙→健康）。
- 版本与提交：0.3.0(6) 已 bump、出包（`717216…b1`，构建 commit `44d61f9`）并正式登记；标签版 `af0e52c` 已 push 且 Pages 部署成功。未完成：E2E 脚本仍按旧结构断言；0.3.0 尚未装机。

## 对齐回执

已核对真源：`src/domain/types.ts`、`src/domain/tags.ts`、`src/ui/home.ts`、`src/ui/stats.ts`、`src/ui/add.ts`、`android/app/build.gradle`、`package.json`、`VERSION.md` ／ 派生：`README.md`（已补分区/标签）、`docs/qa/P067-AC-Matrix.md`（已补 AC-36）、`docs/handoff/HANDOFF.md`（已重写）、版本台账（未登记）、自动化任务登记表（无候选，未改） ／ 结论：已补齐 3 处；待确认 2 处——版本台账仍指旧 0.2.0(5) 哈希（R24），应用内 `APP_VERSION='0.2.0+20261113'` 未随本轮构建更新。
