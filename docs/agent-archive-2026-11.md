# 踩坑归档｜2026-11-03 批次（原文保留）

> 从 `agent.md` 迁出，仅因体积预算（agent.md ≤10KB）。内容原文未改，需要查旧账时读本文件。
> 迁出时间：2026-12-09；迁出条目：2026-11-03 的 15 条通用踩坑（多标记「建议进用户级」）。

| 坑 | 现象 | 根因 | 下次怎么做 |
|---|---|---|---|
| 2026-11-03 口令未触发 Skill | 用户说「你是主开发者」，直接开工读计划，未调用 `main-developer-orchestrator-local-zh`，被用户反问 | 把口令当成普通自然语言理解，未把「口令→必须调 Skill」当强制路由 | 见到 `你是主开发者`／`锁定手机 xx`／`阶段复盘` 等口令，先查 available_skills 并调用，再动工 建议进用户级 |
| 2026-11-03 CodeArts 单任务输出被截断 | 退出码 0，但日志「思考内容较长，已达到模型输出长度上限」，目标文件未生成 | 单任务粒度过大（一次写十几个文件），超出模型单次输出上限 | 按文件组拆成 2–3 个串行任务；验收查目标文件存在与内容，不只看 exit code 建议进用户级 |
| 2026-11-03 注入坐标在 WebView/DocumentsUI 无效 | 页面按钮与系统文件列表都不吃 `input tap` | 小米 WebView 与 Android 11 DocumentsUI 不响应注入点击 | 页面走 CDP（socket→forward→click）；文件选择用 DPAD_DOWN+ENTER，不盲点 建议进用户级 |
| 2026-11-03 导航与坐标误操作打开无关界面 | `KEYCODE_MENU` 弹出最近任务（可能含他人隐私）；盲点坐标误开支付宝等 App | 把 MENU 当返回；坐标随滚动/文件夹变化且连点太快 | 只用 `KEYCODE_BACK`/`HOME` 或 CDP 导航；每次操作前 dump 当前页与 mCurrentFocus、按最新 bounds 点，点后核对焦点 建议进用户级 |
| 2026-11-03 E2E 用例与实现不稳 | 单弹层设计下多弹层用例红；新 UI 后「第一个某 class」取到错误段落 | 用例假设与设计契约不符；选择器依赖位置 | 判缺陷前先对 UX 契约；断言改用语义化稳定 class（`.privacy-text`、`.export-download-hint`），新 UI 先给专用 class |
| 2026-11-03 账本硬失败 APP-BASELINE-MISSING | 文档看似齐备，`check-ledger.mjs` 仍 exit 1 | 校验器要求品牌/导航关键词与「关键：是」写法，文档只写了普通标记 | 收工前先跑 `node scripts/model/check-ledger.mjs docs/model`，按校验器实际规则补齐再报完工 建议进用户级 |
| 2026-11-03 误用 Chrome 做 Android 真机验收 | 用户明确要求手机端 PWA 测试与验收第一优先级用手机自带浏览器；我用 `am start -a VIEW` 让 Chrome 接管了链接 | 未指定 component，系统默认把 https 交给 Chrome | 一律显式组件启动自带浏览器（红米/小米：`am start -n com.android.browser/.BrowserActivity -a android.intent.action.VIEW -d <url>`）；先 `am force-stop com.android.chrome`；开屏广告等倒计时结束再截图 建议进用户级 |
| 2026-11-03 预览进程消失与 curl 000 | nohup 起的 preview 在沙箱内退出；`curl` 本地端口返回 000 | 沙箱回收后台子进程；shell 继承 `ALL_PROXY`，本地请求被送进代理 | 用 `run_in_background` 启预览；本地探测加 `curl --noproxy '*'` 建议进用户级 |
| 2026-11-03 iOS14 Safari 无法程序化驱动 | `webinspector`/`dvt` 无法注入 URL 或点击 | iOS14 默认关 Web 检查器，无签名装不了 WDA/XCUITest，CoreDevice 仅 iOS17+ | 老真机只能 `dvt launch` 起 App；自动化改用模拟器 + XCUITest 建议进用户级 |
| 2026-11-03 小米浏览器导出/选文件有坑 | 导出无文件、PWA 独立窗口无文件选择器 | 下载需二次确认；PWA 窗口未实现选择器 | 先 dump 查「保存文件」弹窗；导入改用同 origin 标签页 建议进用户级 |
| 2026-11-03 PWA 缺 manifest 链接 | manifest.webmanifest 存在且 200，但浏览器不认可安装、装桌面只得快捷方式 | index.html 从未 `<link rel="manifest">`，build 校验只查文件存在 | 构建期断言 index.html 链接 manifest 与 apple-touch-icon；评审 PWA 时先验 link 再验文件 建议进用户级 |
| 2026-11-03 小米浏览器/PWA 交付核对缺失 | 夜间模式强制覆盖页面主题；桌面快捷方式名漏 `.pwa` | 未区分浏览器自身覆盖与产品主题；未核对 manifest `short_name` 后缀 | 判主题缺陷前先查浏览器强制主题；PWA 交付前核对 `short_name` 以 `.pwa` 结尾并在 build 加断言 建议进用户级 |
| 2026-11-03 单点修复却顺手跑全量 | 用户要求只修「添加到桌面」，我又把添加/历史/离线/导出跑了一遍，被当场斥责 | 把「继续推进开发」当成重跑全量 AC 的许可，没区分修复验证与完整回归 | 用户点名一个修复点时，只验该修复点＋必要回归；新设备/新版本不等于重跑全量 建议进用户级 |
| 2026-11-03 HANDOFF 状态过期 | HANDOFF 写「未 push、线上 V1.3 未发布」，实际 origin/main 与线上已是 V1.3 | 接手时只读文档没核对 git/origin/live，也没注意文档记录时间 | 接手先只读核对 `git log origin/main`＋线上资源；文档状态与实际冲突时以实测为准并写回，但 push 仍须用户明确指令 |
| 2026-11-03 设置弹层切语言标题不刷新 | 弹层内容变英文，标题仍「设置/关闭」 | 弹层标题在 openSheet 时生成，语言切换只重建内容 | 判 i18n 缺陷前先关闭重开确认；修复时同步重建 sheet 头部 建议进用户级 |
