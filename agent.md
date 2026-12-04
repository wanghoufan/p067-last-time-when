# 项目踩坑与审查约定

> 本文件是项目自己的踩坑位：**踩过一次就记一条**，写「现象 → 根因 → 下次怎么做」。
> 上限 200 行 / 12,288 字节，超了先合并同类项再精简。通用治理规则不写在这里（那些在 `AGENTS.md` 与 `docs/sop/`）。

## 审查交付约定

要求审查/评估时，必须一次交付完整结果：结论与是否通过、按优先级的问题+证据+影响+修订建议、待拍板项的倾向与风险、可直接转交执行的完整提示词（目标/范围/约束/验收/交付）。不得只列问题就停。

## 本项目踩坑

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
| 2026-11-05 MIUI 安装与桌面图标缓存需真机配合 | 锁屏/熄屏时 `adb install` 被拒（INSTALL_FAILED_USER_RESTRICTED）；换图标后应用信息页已更新、桌面仍旧图 | MIUI 在屏幕未解锁时自动取消 USB 安装；桌面缓存图标且不响应 PACKAGE_CHANGED 广播 | 安装前 `KEYCODE_WAKEUP` + `wm dismiss-keyguard`，必要时 `svc power stayon usb`（装完恢复）；换图标后告知重启手机刷新 建议进用户级 |
| 2026-11-05 Android 15 内容压到系统栏 | Note 12T Pro 上标题与 Tab 被状态栏/手势区压住，顶部弹层也顶到状态栏 | targetSdk 36 强制 edge-to-edge，WebView 未提供 env()，Capacitor 注入的是 `--safe-area-inset-*` | CSS 统一用 `var(--safe-area-inset-top, env(safe-area-inset-top, 0px))`；固定顶/底元素逐个过真机安全区检查 建议进用户级 |
| 2026-11-05 系统字体缩放让布局比设计大 17% | 13px 计算样式 15.08px，一屏卡片数比预估少 2 条，用户两次打回布局 | 手机 font_scale=1.17，WebView 跟随缩放；按 CSS px 估算密度会失真 | 真机量 boundingBox 与可见条数，不按设计稿推算；布局按放大后的字号调 建议进用户级 |
| 2026-11-05 Capacitor Share 取消被当失败 | 用户取消系统分享时弹出「导出失败」 | SharePlugin 在 resultCode 非 OK 时 reject('Share canceled') | 捕获含 cancel 的报错当作用户取消，不提示失败也不弹「已导出」；只有真正异常才报错 |
| 2026-11-05 旧 PWA 数据不能自动进 APK | 包壳后 App 列表为空，旧 PWA 的 Carwash 不在 | PWA 与 Capacitor 壳是不同 origin（wanghoufan.github.io vs localhost），IndexedDB 不共享 | 迁移只能从旧 PWA 导出 JSON 再在 App 导入；不要承诺「装上就有数据」 建议进用户级 |
| 2026-11-12 先出包后提交导致 dirty 构建 | 版本登记写入的构建 commit 是 `df95527…-dirty`，该包无法从任何 commit 重建（2026-11-13 0.2.0 再次出现：`0ab40ac-dirty`） | 改动未提交就执行 `assembleRelease`，工作区脏，登记脚本如实标 `-dirty` | 顺序固定为「bump + 改动本地提交 → 出包 → 登记」；登记出现 `-dirty` 时该包不得当作可复现版本分发，需提交后 bump 再出包 建议进用户级 |
| 2026-11-12 真机验收被前台占用打断 | `am start` 后前台变成微信朋友圈／fragmentplayer，三项验收未取到 | 上一步用 BACK 退出本应用会落回下层应用，且未先确认手机是否有人在用 | 取证只用 `am start` + `dumpsys activity activities \| grep topResumedActivity`，不用 BACK 退出；前台一变先查任务栈再停手报告，不抢 建议进用户级 |
| 2026-11-13 触屏弹层聚焦即上移致误关 | 点金额框瞬间弹层从底部跳到顶部，抬手落在遮罩上，弹层被当成点遮罩关闭 | 点击的按下与抬起落在不同元素，遮罩 click 只看抬起目标 | 遮罩关闭加 pointerdown 起点判定：按下在面板内就不关 建议进用户级 |
| 2026-11-13 吸附保存栏遮挡字段 | 贴底吸附后保存栏压住「下次买」选项；贴顶时又压住输入框 | 吸附栏脱离文档流，滚动区未给底部留空间 | 滚动容器加 scroll-padding-bottom≈吸附栏高度，并实测输入框与按钮矩形不相交 |
| 2026-11-13 打开即贴顶把弹层压成半屏 | 含输入框的弹层一打开就贴顶 50dvh，选项与保存按钮被挤出或覆盖 | 用「含输入框」推断键盘必弹，实际可延迟到真正聚焦时 | 触屏贴顶改到 focusin（文本输入）后再切换；日志类弹层 autoFocus=false |
| 2026-11-13 补录过去日期提示错 | 今天已有记录时补录 9-20，Toast 仍提示「已更新今天的记录」 | Toast 判定用打开弹层时的 todayEvent 快照 | 保存后按实际 occurredOn 查是否已存在，再决定新增/更新提示 |
| 2026-11-13 CDP fill 不触发软键盘 | 用 fill 输入的键盘/贴顶布局断言与实际不符；脚本跑完不退出导致命令超时 | fill 走协议赋值不一定聚焦；connectOverCDP 保持连接使 node 不退出 | 键盘类验证必须真实 click 聚焦＋真机截图；脚本结尾显式 process.exit，勿 browser.close（会带走 WebView） 建议进用户级 |
| 2026-11-13 清理脚本静默跳过 | 真机测试数据没删掉，因为清理前先在 Stats 页数 .item | 选择器按当前页面 DOM 计数，Stats 页没有卡片 | 清理流程先切回 Home 再计数；count=0 时打印原因，不静默 return |
| 2026-11-13 Gradle 工具链要 JDK21 | JAVA_HOME 指 JDK17，构建报 Cannot find Java installation matching languageVersion=21 | Capacitor 8 插件声明 Java toolchain 21，不跟随 JAVA_HOME 的 17 | Android 构建用 /opt/homebrew/opt/openjdk@21；报语言版本不符先查插件 toolchain 建议进用户级 |
| 2026-11-13 多机安装成功≠装对包 | 4 台 install -r 全 Success，仍要逐台回读版本/SHA/启动；固定 9222 端口被本机 Chrome 占用 | adb Success 只代表安装事务完成；forward 端口无冲突检测 | 逐台核 versionName+versionCode+base.apk SHA+pid；forward 前 lsof 探空闲端口 建议进用户级 |

| 2026-12-04 批量脚本退到桌面还在滑 | 打标签脚本 BACK 关弹层失败后落到桌面，仍继续 swipe，手机屏上下滑，被斥 | 未校验前台就继续发输入；BACK 去向不确定 | 每次输入前查前台包名，关弹层点「关闭」不用 BACK；异常先停脚本再报 |
| 2026-12-04 WebView 事项名不在 text | 按名字找不到卡片，dump 只看到「N 天前」 | 卡片操作做成 content-desc「详情: 名称」，名称不是 text 节点 | 用 content-desc 定位点击；text 只读时间/标签，不按 text 猜卡片 |
| 2026-12-04 覆盖安装后首屏像丢数据 | 更新后首张截图只有 1 条，滚动后才见 17 条，一度以为数据被清 | 截图早于列表渲染/分区展开，未滚动核对 | 等 ≥3 秒并滚到底再判数据，先比标签 chips 与记录数，不以首屏一屏下结论 |
| 2026-12-04 Playwright 连不上 Android WebView | `connectOverCDP` 报 Browser context management is not supported | WebView 只开页面级 DevTools socket，Playwright 需浏览器级 | 用 Node WebSocket 直连页面 socket 发 `Runtime.evaluate`；debug 包才开 socket 建议进用户级 |
