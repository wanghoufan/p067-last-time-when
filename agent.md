# 项目踩坑与审查约定

> 本文件是项目自己的踩坑位：**踩过一次就记一条**，写「现象 → 根因 → 下次怎么做」。
> 上限 200 行 / 10KB（2026-12-09 按阶段复盘口径收紧）。2026-11-03 及更早的 15 条通用踩坑已原文归档到 `docs/agent-archive-2026-11.md`。通用治理规则不写在这里（那些在 `AGENTS.md` 与 `docs/sop/`）。

## 审查交付约定

要求审查/评估时，必须一次交付完整结果：结论与是否通过、按优先级的问题+证据+影响+修订建议、待拍板项的倾向与风险、可直接转交执行的完整提示词（目标/范围/约束/验收/交付）。不得只列问题就停。

## 本项目踩坑

> 旧账：`docs/agent-archive-2026-11.md`（2026-11-03 批次，原文保留）。

| 坑 | 现象 | 根因 | 下次怎么做 |
|---|---|---|---|
| 2026-11-05 MIUI 安装与桌面图标缓存需真机配合 | 锁屏/熄屏时 `adb install` 被拒（INSTALL_FAILED_USER_RESTRICTED）；换图标后应用信息页已更新、桌面仍旧图 | MIUI 在屏幕未解锁时自动取消 USB 安装；桌面缓存图标且不响应 PACKAGE_CHANGED 广播 | 安装前 `KEYCODE_WAKEUP` + `wm dismiss-keyguard`，必要时 `svc power stayon usb`（装完恢复）；换图标后告知重启手机刷新 建议进用户级 |
| 2026-11-05 Android 15 内容压到系统栏 | Note 12T Pro 上标题与 Tab 被状态栏/手势区压住，顶部弹层也顶到状态栏 | targetSdk 36 强制 edge-to-edge，WebView 未提供 env()，Capacitor 注入的是 `--safe-area-inset-*` | CSS 统一用 `var(--safe-area-inset-top, env(safe-area-inset-top, 0px))`；固定顶/底元素逐个过真机安全区检查 建议进用户级 |
| 2026-11-05 系统字体缩放让布局比设计大 17% | 13px 计算样式 15.08px，一屏卡片数比预估少 2 条，用户两次打回布局 | 手机 font_scale=1.17，WebView 跟随缩放；按 CSS px 估算密度会失真 | 真机量 boundingBox 与可见条数，不按设计稿推算；布局按放大后的字号调 建议进用户级 |
| 2026-11-05 Capacitor Share 取消被当失败 | 用户取消系统分享时弹出「导出失败」 | SharePlugin 在 resultCode 非 OK 时 reject('Share canceled') | 捕获含 cancel 的报错当作用户取消，不提示失败也不弹「已导出」；只有真正异常才报错 |
| 2026-11-05 旧 PWA 数据不能自动进 APK | 包壳后 App 列表为空，旧 PWA 的 Carwash 不在 | PWA 与 Capacitor 壳是不同 origin（wanghoufan.github.io vs localhost），IndexedDB 不共享 | 迁移只能从旧 PWA 导出 JSON 再在 App 导入；不要承诺「装上就有数据」 建议进用户级 |
| 2026-11-12 先出包后提交导致 dirty 构建 | 版本登记写入的构建 commit 是 `df95527…-dirty`，该包无法从任何 commit 重建（2026-11-13 0.2.0 再次出现：`0ab40ac-dirty`；2026-12-09 0.3.1(7) 第三次） | 改动未提交就执行 `assembleRelease`，工作区脏，登记脚本如实标 `-dirty` | 顺序固定为「bump + 改动本地提交 → 出包 → 登记」；登记出现 `-dirty` 时该包不得当作可复现版本分发，需提交后 bump 再出包 建议进用户级 |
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
| 2026-12-09 `adb input text` 填登录表单被 `&` 与中文输入法破坏 | 密码含 `&` 被远端 shell 当后台符截断；微信输入法中文态把 `p067-whenlast` 转成乱码；键盘弹出后坐标漂移，密码填进账号框 | 把 `adb shell input text` 当成可移植的文本注入，未先切英文、未用页面赋值 | 真机表单优先用 CDP 的 value setter + input 事件（或系统粘贴）；必须用 input text 时先切英文并转义 `&` 等元字符；坐标每次按最新 bounds 重取 建议进用户级 |
| 2026-12-09 QA 调试包装上后忘记还原 | 为抓请求临时给 capacitor.config 加 `webContentsDebuggingEnabled` 出 QA 包；验完直接结束会留下调试 socket，正式包被替换 | 把「临时调试开关」当普通构建改动，没有收尾清单 | 装 QA 包前备份正式 APK 与原 config；验完立即 `install -r` 装回正式包、还原 config，回读 base.apk SHA-256、versionCode、config 关键字=0 再收工 建议进用户级 |
| 2026-12-09 刷新挂起时设置页没有退出按钮，A5 竞态无法按 UI 顺序复现 | 刷新进行中 `getSession` 返回 null，设置页只渲染登录表单；等刷新结束再点退出已不在「刷新中」 | 认证状态读取与刷新单飞共用一条路径，UI 在刷新窗口内不可操作 | 会话正常时先抓住「退出登录」按钮的 DOM 引用；用 Date.now 前移制造临期并重开设置触发真实刷新（Fetch 域挂起），点击旧引用执行真实 signOut，放行前后都核对 localStorage 为 null 建议进用户级 |
| 2026-12-09 装机版 0.3.1(7) 与 VERSION.md 0.3.0(6) 脱节，正式登记被拒 | 手机已是 0.3.1(7)（SHA `34551e…`），VERSION.md 仍写 0.3.0(6)；`register-version --dry-run` 报 E_DIRTY_WORKTREE / E_UNTRACKED_INPUT / E_DOCS_ONLY_COMMIT / E_NO_BUILD_RECORD | F01–F07 源码未提交就出包，出包未用 build-record，装机后没跑软件登记 | 出包前先提交源码，再用 `build-record.mjs` 在干净工作区出包；装机后跑 `register-version.mjs` 正式登记并回读 VERSION.md；dirty 包只作内测 建议进用户级 |
