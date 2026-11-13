# P067 阶段复盘 · 2026-11-13 · 复购记录与花费统计 0.2.0

> 范围：0.2.0 从示意图 → 实现 → 真机验收 → 四机推送 → 版本登记。
> 证据：`docs/qa/evidence-P067/2026-11-13-spending/`、`docs/qa/evidence-P067/2026-11-13-push/`、`docs/qa/P067-AC-Matrix.md` AC-35。

## 一、踩坑（已写入根 `agent.md`）

1. 触屏弹层聚焦上移，抬手落遮罩导致弹层误关 → 遮罩关闭改看 pointerdown 起点。
2. 吸附保存栏压住“下次买”选项/输入框 → scroll-padding-bottom + 几何实测。
3. 含输入框弹层打开即贴顶，内容被压成半屏 → 真正聚焦文本输入后再切贴顶。
4. 补录过去日期时 Toast 误报“更新今天” → 按实际保存日期判断新增/更新。
5. Playwright `fill` 不弹软键盘；connectOverCDP 不退出 → 键盘验证要真实 click + 真机截图，脚本显式 `process.exit`。
6. 真机清理脚本在 Stats 页数 `.item` 得 0，静默跳过删除 → 先切回 Home 再计数并打印原因。
7. Gradle 工具链要求 JDK21，`JAVA_HOME` 指 17 构建失败 → 构建用 `/opt/homebrew/opt/openjdk@21`。
8. 多机 `install -r` 全 Success 仍逐台回读版本/SHA/启动；adb forward 固定端口会被本机 Chrome 占用。

## 二、规则（中央上收）

- 本轮无新增中央规则；JDK21 与“Success≠装对包”两条已标 `建议进用户级`，等管家巡查。

## 三、自动化候选

- 无 ≥B 级候选。理由：多机版本漂移检查是事件触发（每次发版）且已由 `android-multi-device-push-local-zh` 覆盖；周期跑在多台手机经常离线时只会产生噪声。

## 四、skill 建议

- 机制二（并入流程）：本轮 3 个弹层问题属“写移动端表单前的一次性门禁”，B 级 → 按规则不新建 skill，仅记入 `agent.md`。
- 机制一（用户触发）：无候选；同类能力已由 `android-webview-cdp-acceptance-local-zh`、`android-true-device-qa-orchestrator-local-zh` 覆盖。

## 五、口令优化

- `【推送】` 与 `【阶段复盘】` 本轮均无歧义，维持原样（见对话内对照）。

## 沉淀结论

- 本轮一次性劳动已转为：8 条踩坑 + 1 份复购功能证据 + 推送证据 + 版本台账 0.2.0(5)。
- 未 commit / 未 push（无用户指令）；包为 `-dirty` 工作区产物，不作为可复现版本。
