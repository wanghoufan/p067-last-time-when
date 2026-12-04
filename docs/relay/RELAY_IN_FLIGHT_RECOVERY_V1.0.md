# P067 投递卡死恢复指令 V1.0
task_id: TASK-P067-20261102-DEVELOPMENT-EXECUTION-V1.1
case: EXISTING_IN_FLIGHT_NOT_CONFIRMED
do_not_change_user_project_code: true

## 实际证据（以本轮新读取为准）
P067 docs/relay/CURRENT_TASK.md 为 READY，真实批准。docs/relay/receipts/TASK-P067-20261102-DEVELOPMENT-EXECUTION-V1.1.md 已记录 2026-11-02 23:26:30 的 IN_FLIGHT，接收端为当前已运行 TRAE CN 的 P067 项目新会话。
截屏显示输入框里出现路径短句（缺「读取并执行：」），绿色发送按钮未点击，未有GUI已发送气泡。该条 IN_FLIGHT 不得当作 GUI_SENT 或归为已完成。

## 立即恢复，同一会话且仅一次
1. 不启动/重开任何已关闭的开发工具，不切换工作区，不新建第二个会话。只使用已经打开的 P067 TRAE CN 窗口，以 Computer Use 再核实当前选中工作区等于 067-ing-上次啥时候，且非RUNNING、无审批。
2. 先观察当前消息列表：如**已存在**同 task_id 对应的完整已发送气泡，禁止再发送，按000原规则补写 GUI_SENT 证据并改 SENT。若只有草稿且可确认它是本轮转发员留下的未发送内容，才允许在原输入框中完整替换，不能追加到路径后面。
3. 本任务权威 send_text 是「读取并执行：docs/plan/P067-Development-Execution-Plan-V1.1.md」。回执末尾提到「用户要求你是主开发者前缀」但与 CURRENT_TASK.md 字面冲突，**不准私自把二者拼接后发送**。如能在当轮正式用户批准或现有计划中找到该前缀明确写入 send_text 的授权，在项目收件箱经合法一致性更新后使用新的一整行；否则严格使用 CURRENT_TASK.md 的原始单行（开发者角色可在计划文件内读取），无需增加前缀。
4. 原输入框若能安全编辑并确认无用户其它草稿：全选替换为经校验的完整 send_text，点击一次绿色真实发送按钮，目视会话里出现已发送气泡/运行状态才写入原回执 GUI_SENT 并重读同一 task_id 后标 SENT。
5. 如果无法安全修改当前草稿、接收者状态变化，或用户内容和系统草稿混杂：**停止尝试**，保留 READY 与 IN_FLIGHT，追加 BLOCKED_DRAFT_UNSAFE/状态证据，不再每轮重复打开窗口尝试。
6. 防重复：已有 IN_FLIGHT 的任务优先进入「恢复/核对」而不是重新挑选接收者和新建会话。两条心跳/人工转发并发必须排它；在不确定是否已发送时，禁止发第二遍。

## 长期修复建议（需000转发管家合规审查）
- 每轮转发建立有界状态：READY → IN_FLIGHT → GUI_SENT/SENT，任何已输入草稿不能永久停留在 IN_FLIGHT 而不记录恢复结果。
- 记录 staged_text 与 send_text 的字节级一致性，发现缺「读取并执行：」视为 INVALID_DRAFT，不点击发送。
- 在可安全编辑的原始草稿上自动恢复一次后，再终结为 SENT 或 BLOCKED；绝不因心跳已结束就编造 GUI_SENT。
- 只操作已经运行的目标软件；窗口未找到就保持 READY。不创建第二个自动化、不关启应用。
