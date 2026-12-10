/* ============================================================================
 * Cairn · decompose.js
 * ---------------------------------------------------------------------------
 * 大任务拆解引擎。两条通道，同一份输出结构：
 *
 *   1) 本地规则库（默认，永远可用）
 *      关键词分类 → 任务模板 → 套用「原子化原则」生成 2~15 分钟的小步骤。
 *      完全离线、零成本、结果稳定（同一输入永远得到同一结果）。
 *
 *   2) DeepSeek AI 拆解（可选，需要 Key + 联网）
 *      提示词被约束成"只输出 JSON"，并且对返回结果做结构校验与耗时兜底：
 *      只要出现超过 45 分钟的步骤，就判定为"模型没有真的拆小"，自动回退本地
 *      规则库，避免把一个新的"大石头"丢回给用户。
 *
 * 原子化原则（来自 ADHD 可及性设计的实践经验，写在这里作为引擎的注释说明）：
 *   · 第一步必须能在 2 分钟内开始，而且不需要做任何决定
 *   · 每一步只包含一个动作，动词开头，不出现"然后""以及"
 *   · 单体不超过 15 分钟 —— 超过就不是原子步骤，而是又一个任务
 *   · 用"打开""写下""找出""复制"这类机械动词降低启动阻力
 *   · 允许"做一个很烂的版本"，先破除完美主义导致的启动瘫痪
 * ==========================================================================*/

/* ---------------------------------------------------------------------------
 * 一、分类：把用户那句话归到某个模板
 * -------------------------------------------------------------------------*/
var TEMPLATES = [
  /* ---------------------------------------------------------- 写作 / 论文 */
  {
    id: 'writing',
    zh: { name: '写作类' },
    en: { name: 'Writing' },
    kw: ['论文', '报告', '作文', '文章', '写作', 'essay', 'report', 'paper', 'thesis',
         'dissertation', 'write a', 'writing', 'blog', '总结', '心得', '文献综述'],
    steps: [
      { zh: '打开文档，只写下标题（内容留空）', en: 'Open the document. Type only the title.', m: 5, e: 'low' },
      { zh: '写下 3 个你想写的小标题，不求好', en: 'Write 3 rough section headings. They can be bad.', m: 10, e: 'high' },
      { zh: '只给第一个小标题找 1 条能用的资料', en: 'Find just 1 usable source for the first heading.', m: 15, e: 'high' },
      { zh: '只写第一段，允许写得很烂', en: 'Write only the first paragraph. Bad is allowed.', m: 15, e: 'high' },
      { zh: '设 10 分钟，把想到的都倒出来不修改', en: 'Set 10 minutes. Dump everything, edit nothing.', m: 10, e: 'high' },
      { zh: '读一遍刚写的，只改错字', en: 'Read it back. Fix typos only.', m: 10, e: 'low' }
    ]
  },
  /* ---------------------------------------------------------- 编程 / 项目 */
  {
    id: 'coding',
    zh: { name: '编程类' },
    en: { name: 'Coding' },
    kw: ['代码', '编程', '程序', 'bug', '调试', '功能', '开发', 'code', 'coding', 'program',
         'debug', 'feature', '网站', '接口', 'api', '脚本', 'python', 'javascript', 'java',
         '作业题', '算法', '数据库'],
    steps: [
      { zh: '打开项目文件夹，什么都不改', en: 'Open the project folder. Change nothing.', m: 2, e: 'low' },
      { zh: '打开出问题的那一个文件', en: 'Open the one file that is involved.', m: 3, e: 'low' },
      { zh: '用一句话写下"哪里不对"', en: 'Write in one sentence what is wrong.', m: 5, e: 'high' },
      { zh: '只跑一次，看报错的第一行', en: 'Run it once. Read the first error line only.', m: 5, e: 'low' },
      { zh: '复制报错信息，只搜这一条', en: 'Copy the error. Search that one line.', m: 10, e: 'high' },
      { zh: '改一行代码，再跑一次', en: 'Change one line. Run it again.', m: 10, e: 'high' },
      { zh: '写下下一步要做什么，然后停', en: 'Write down the next move, then stop.', m: 5, e: 'low' }
    ]
  },
  /* ---------------------------------------------------------- 学习 / 复习 */
  {
    id: 'study',
    zh: { name: '学习类' },
    en: { name: 'Studying' },
    kw: ['复习', '考试', '背诵', '单词', '学习', '预习', '课程', '考试周', 'study', 'revise',
         'exam', 'memorize', 'vocabulary', 'read the chapter', '看书', '教材', '刷题', '笔记'],
    steps: [
      { zh: '把书/资料翻到要学的那一页，放在桌上', en: 'Open the material to the right page. Leave it there.', m: 2, e: 'low' },
      { zh: '拿一张纸，抄下这一节的小标题', en: 'On paper, copy the headings of this section.', m: 5, e: 'low' },
      { zh: '只读第一段，划出 1 个不懂的词', en: 'Read only the first paragraph. Mark 1 unknown term.', m: 5, e: 'high' },
      { zh: '把那个词查清楚，写一句话解释', en: 'Look that term up. Explain it in one sentence.', m: 8, e: 'high' },
      { zh: '合上书，凭记忆写出 3 个要点', en: 'Close the book. Write 3 points from memory.', m: 10, e: 'high' },
      { zh: '只看刚才写错的那几个地方', en: 'Review only what you got wrong.', m: 8, e: 'high' }
    ]
  },
  /* ---------------------------------------------------------- 沟通 / 回复 */
  {
    id: 'comm',
    zh: { name: '沟通类' },
    en: { name: 'Communication' },
    kw: ['回复', '邮件', '发消息', '联系', '打电话', '问老师', '请假', '沟通', 'reply', 'email',
         'message', 'call', 'contact', 'ask', 'wechat', '微信', '回信', '预约', '报名'],
    steps: [
      { zh: '打开空白输入框，什么都不写', en: 'Open a blank message box. Type nothing yet.', m: 2, e: 'low' },
      { zh: '胡乱打字 2 分钟，不修改', en: 'Type messily for 2 minutes. Do not edit.', m: 2, e: 'low' },
      { zh: '删掉多余的，只留 1 个核心请求', en: 'Cut everything except 1 clear request.', m: 5, e: 'high' },
      { zh: '加上称呼和一句问候', en: 'Add a greeting.', m: 3, e: 'low' },
      { zh: '读一遍，检查有没有写错名字', en: 'Read it once. Check the name.', m: 3, e: 'low' },
      { zh: '发出去，然后关掉这个窗口', en: 'Send it. Close the window.', m: 2, e: 'low' }
    ]
  },
  /* ---------------------------------------------------------- 家务 / 整理 */
  {
    id: 'chores',
    zh: { name: '家务类' },
    en: { name: 'Chores' },
    kw: ['收拾', '打扫', '整理', '洗', '房间', '桌面', '衣柜', '厨房', '洗碗', '倒垃圾',
         'clean', 'tidy', 'laundry', 'dishes', 'room', 'declutter', 'organize', '拖地', '擦'],
    steps: [
      { zh: '只把桌面上的垃圾扔掉', en: 'Throw away only the rubbish on the desk.', m: 3, e: 'low' },
      { zh: '只收杯子/碗，拿去厨房', en: 'Gather only cups and plates. Take them to the kitchen.', m: 4, e: 'low' },
      { zh: '设 10 分钟，能收多少收多少，时间到就停', en: 'Set 10 minutes. Stop when it rings, no matter what.', m: 10, e: 'low' },
      { zh: '只把衣服放进洗衣篮', en: 'Put only the clothes into the basket.', m: 5, e: 'low' },
      { zh: '给"待处理"的东西找一个箱子，先扔进去', en: 'Find one box for "later". Toss things in.', m: 6, e: 'low' },
      { zh: '擦一次桌面，结束', en: 'Wipe the desk once. Done.', m: 4, e: 'low' }
    ]
  },
  /* ---------------------------------------------------------- 行政 / 表格 */
  {
    id: 'admin',
    zh: { name: '行政类' },
    en: { name: 'Admin' },
    kw: ['表格', '申请', '填表', '报销', '办证', '手续', '注册', '报名表', 'form', 'apply',
         'application', 'register', 'paperwork', 'visa', '签证', '银行', '缴费', '预约系统'],
    steps: [
      { zh: '找到那张表/那个网站，打开它', en: 'Find the form or site. Open it.', m: 3, e: 'low' },
      { zh: '先只填姓名和日期这两栏', en: 'Fill in only two fields: name and date.', m: 3, e: 'low' },
      { zh: '把需要准备的材料列成清单', en: 'List the documents you will need.', m: 8, e: 'high' },
      { zh: '只去找清单上的第一样', en: 'Go find only the first item on that list.', m: 10, e: 'low' },
      { zh: '拍照/扫描，存到一个固定文件夹', en: 'Scan or photograph it into one fixed folder.', m: 8, e: 'low' },
      { zh: '提交，截图保存确认页', en: 'Submit. Screenshot the confirmation.', m: 5, e: 'low' }
    ]
  },
  /* ---------------------------------------------------------- 创作 / 设计 */
  {
    id: 'creative',
    zh: { name: '创作类' },
    en: { name: 'Creative' },
    kw: ['设计', '画', '海报', '视频', '剪辑', '音乐', 'ppt', '幻灯片', '原型', 'logo',
         'design', 'draw', 'poster', 'video', 'edit', 'slides', 'presentation', 'ui', '插画'],
    steps: [
      { zh: '新建画布/文件，只设定尺寸', en: 'Create the file. Set the size only.', m: 3, e: 'low' },
      { zh: '找 3 张你喜欢的参考图，存下来', en: 'Collect 3 references you like.', m: 8, e: 'low' },
      { zh: '用最丑的方式先摆出大概布局', en: 'Block out the layout as ugly as possible.', m: 12, e: 'high' },
      { zh: '只做标题/主视觉这一个部分', en: 'Do only the title or key visual.', m: 15, e: 'high' },
      { zh: '退后看 10 秒，只改一个最碍眼的地方', en: 'Step back 10 seconds. Fix the worst thing only.', m: 8, e: 'high' },
      { zh: '导出，存成带日期的一版', en: 'Export a dated version.', m: 5, e: 'low' }
    ]
  },
  /* ---------------------------------------------------------- 运动 / 身体 */
  {
    id: 'body',
    zh: { name: '运动类' },
    en: { name: 'Movement' },
    kw: ['运动', '健身', '跑步', '锻炼', '拉伸', '瑜伽', '散步', '游泳', 'exercise', 'workout',
         'run', 'gym', 'stretch', 'yoga', 'walk', '骑车', '跳绳'],
    steps: [
      { zh: '换上运动鞋，只做这一件事', en: 'Put your trainers on. That is the whole task.', m: 3, e: 'low' },
      { zh: '做 10 次开合跳/原地踏步', en: '10 jumping jacks or march in place.', m: 2, e: 'low' },
      { zh: '只做 5 分钟，时间到可以停', en: 'Move for 5 minutes. You may stop after.', m: 5, e: 'low' },
      { zh: '补一组拉伸，慢慢来', en: 'One round of stretching. Slow.', m: 8, e: 'low' },
      { zh: '喝水，记一句今天的感觉', en: 'Drink water. Note one word about how it felt.', m: 3, e: 'low' }
    ]
  },
  /* ---------------------------------------------------------- 求职 / 申请 */
  {
    id: 'career',
    zh: { name: '求职类' },
    en: { name: 'Career' },
    kw: ['简历', '求职', '面试', '投递', '招聘', '实习', '找工作', 'resume', 'cv', 'interview',
         'job', 'apply for', 'internship', 'portfolio', '作品集', '自我介绍'],
    steps: [
      { zh: '打开简历文件，只加一个空行', en: 'Open the CV. Add one blank line.', m: 2, e: 'low' },
      { zh: '把最近一段经历写成 3 条要点', en: 'Turn your latest experience into 3 bullets.', m: 12, e: 'high' },
      { zh: '只改一处措辞，让它更具体', en: 'Rewrite one phrase to be more specific.', m: 8, e: 'high' },
      { zh: '导出 PDF，命名成"姓名_岗位"', en: 'Export PDF named "Name_Role".', m: 5, e: 'low' },
      { zh: '只投 1 家，投完就停', en: 'Apply to exactly 1 place. Then stop.', m: 10, e: 'high' },
      { zh: '把投过的记在一张表里', en: 'Log it in one simple table.', m: 4, e: 'low' }
    ]
  },
  /* ---------------------------------------------------------- 吃饭 / 采购 */
  {
    id: 'food',
    zh: { name: '吃饭类' },
    en: { name: 'Food' },
    kw: ['做饭', '吃饭', '买菜', '采购', '超市', '外卖', '菜谱', 'cook', 'meal', 'grocery',
         'shopping', 'dinner', 'lunch', 'recipe', '冰箱', '零食'],
    steps: [
      { zh: '打开冰箱看一眼，只记下有的两样东西', en: 'Open the fridge. Note just 2 things you have.', m: 3, e: 'low' },
      { zh: '决定只做一道菜', en: 'Pick exactly one dish.', m: 3, e: 'high' },
      { zh: '把要买/要用的东西写成 3 条', en: 'Write 3 items you need.', m: 5, e: 'low' },
      { zh: '先洗一样菜，切好放一边', en: 'Wash and chop one ingredient.', m: 8, e: 'low' },
      { zh: '开火，只做这一步', en: 'Turn on the heat. Just this step.', m: 12, e: 'high' },
      { zh: '吃完把碗泡上水，别的明天再说', en: 'Soak the dishes. The rest can wait.', m: 3, e: 'low' }
    ]
  },
  /* ---------------------------------------------------------- 缴费 / 生活杂务 */
  {
    id: 'life',
    zh: { name: '生活杂务' },
    en: { name: 'Life admin' },
    kw: ['缴费', '交费', '快递', '寄', '退换', '取件', '话费', '水电', '账单', '订票',
         'bill', 'pay', 'package', 'return', 'renew', 'subscription', '续费', '订'],
    steps: [
      { zh: '找出账单/单号，放在手边', en: 'Find the bill or tracking number.', m: 3, e: 'low' },
      { zh: '打开对应的 App 或网站', en: 'Open the matching app or site.', m: 2, e: 'low' },
      { zh: '只完成付款/下单这一个动作', en: 'Do only the payment or the order.', m: 5, e: 'low' },
      { zh: '截图保存凭证', en: 'Screenshot the receipt.', m: 2, e: 'low' },
      { zh: '在日历上标一个提醒日期', en: 'Put one reminder on the calendar.', m: 3, e: 'low' }
    ]
  },
  /* ---------------------------------------------------------- 冲突 / 难谈的话 */
  {
    id: 'hard',
    zh: { name: '难谈的事' },
    en: { name: 'Hard talk' },
    kw: ['谈谈', '沟通一下', '解释', '道歉', '冲突', '拒绝', '协商', 'confront', 'apologize',
         'boundary', 'break up', '说不出口', '不好意思', '沟通'],
    steps: [
      { zh: '在备忘录里写下你最想说的那一句', en: 'Write the one sentence you most need to say.', m: 5, e: 'high' },
      { zh: '写下你希望对方听到什么', en: 'Write what you want them to hear.', m: 6, e: 'high' },
      { zh: '把开头改成"我"开头的一句，去掉指责', en: 'Rewrite the opener to start with "I".', m: 8, e: 'high' },
      { zh: '对着镜子/空气说一遍', en: 'Say it out loud once.', m: 6, e: 'high' },
      { zh: '约定一个具体时间，而不是"以后聊"', en: 'Agree on a specific time, not "sometime".', m: 5, e: 'high' }
    ]
  },
  /* ---------------------------------------------------------- 汇报 / 演讲 */
  {
    id: 'talk',
    zh: { name: '汇报类' },
    en: { name: 'Presenting' },
    kw: ['汇报', '演讲', '答辩', '讲稿', 'prezi', '路演', '开题', 'presentation', 'pitch',
         'defense', 'speech', '讲一遍'],
    steps: [
      /* 第一步刻意压到 2 分钟、零决策：打开一个空白页写下主题就结束。
       * 汇报类最大的阻力是"不知道从哪讲起"，而不是"没时间"。 */
      { zh: '新建一页空白，只写下这次讲的主题', en: 'Open a blank page. Write only the topic.', m: 2, e: 'low' },
      { zh: '写下这次要讲的核心一句话', en: 'Write the one sentence this talk is about.', m: 6, e: 'high' },
      { zh: '把要讲的点写成 5 条短句', en: 'Turn it into 5 short bullets.', m: 10, e: 'high' },
      { zh: '每一条只配 1 张图或 1 个数字', en: 'Give each bullet 1 image or 1 number.', m: 12, e: 'high' },
      { zh: '对着空气讲一遍，计时', en: 'Say it out loud once. Time it.', m: 10, e: 'high' },
      { zh: '只改最卡的那一个地方', en: 'Fix only the spot where you got stuck.', m: 8, e: 'high' },
      { zh: '写下开场的第一句，背下来', en: 'Write and memorise the opening line.', m: 6, e: 'low' }
    ]
  },
  /* ---------------------------------------------------------- 活动 / 组织 */
  {
    id: 'event',
    zh: { name: '组织类' },
    en: { name: 'Organising' },
    kw: ['组织', '策划', '活动', '团建', '聚会', '生日', '旅行', '行程', '攻略', 'organise',
         'organize', 'event', 'party', 'trip', 'travel', 'itinerary', '会议'],
    steps: [
      { zh: '只定下日期和人数', en: 'Fix only the date and the headcount.', m: 5, e: 'high' },
      { zh: '写下一个必须完成的环节', en: 'Name one part that must happen.', m: 6, e: 'high' },
      { zh: '只联系一个人确认关键事项', en: 'Contact exactly one person about the key thing.', m: 8, e: 'high' },
      { zh: '在群里发一条通知', en: 'Post one message in the group chat.', m: 5, e: 'low' },
      { zh: '设一个提前一天的提醒', en: 'Set one reminder for the day before.', m: 3, e: 'low' }
    ]
  },
  /* ---------------------------------------------------------- 技术 / 设置 */
  {
    id: 'setup',
    zh: { name: '设置类' },
    en: { name: 'Setting up' },
    kw: ['安装', '配置', '设置', '环境', '装个', '下载', '升级', 'update', 'install', 'setup',
         'configure', '环境变量', 'node', '软件', '备份', '迁移'],
    steps: [
      { zh: '确认现在装的是哪个版本', en: 'Check which version you already have.', m: 3, e: 'low' },
      { zh: '只下载安装包，先不安装', en: 'Download the installer only. Do not install yet.', m: 6, e: 'low' },
      { zh: '安装，全程点默认', en: 'Install with all defaults.', m: 8, e: 'low' },
      { zh: '打开它，看到主界面就算成功', en: 'Open it. Seeing the main screen counts as success.', m: 4, e: 'low' },
      { zh: '只做一次最小验证，不做完整配置', en: 'Run one minimal check, not full config.', m: 8, e: 'high' }
    ]
  }
];

/* 通用保底模板：任何没被识别的任务都用这一套。
 * 关键在于前三步都是"零决策"动作 —— 这是破除任务瘫痪的核心。 */
var GENERIC_STEPS = [
  { key: 'tiny', zh: '只花 2 分钟：把和这件事有关的东西放到桌上', en: 'For 2 minutes only: put what you need on the desk.', m: 2, e: 'low' },
  { key: 'name', zh: '写下它的名字（哪怕只写 3 个字）', en: 'Write its name down. Three words is enough.', m: 3, e: 'low' },
  { key: 'what', zh: '列出这件事包含的 3 个小部分', en: 'List the 3 parts this thing is made of.', m: 8, e: 'high' },
  { key: 'pick', zh: '挑出最容易的那个部分', en: 'Pick the easiest of those parts.', m: 2, e: 'low' },
  { key: 'draft', zh: '做一个很烂的第一版，允许难看', en: 'Make a deliberately rough first version.', m: 15, e: 'high' },
  { key: 'timer', zh: '设 10 分钟，只推进一点点，时间到就停', en: 'Set 10 minutes. Advance a little. Stop when it rings.', m: 10, e: 'high' },
  { key: 'note', zh: '写一句"下次从哪继续"，然后收工', en: 'Write one line on where to resume. Then stop.', m: 3, e: 'low' }
];

/* 已经是小事的信号：不需要拆解，硬拆反而增加认知负担。
 *
 * 早期版本只判断"字符串里包含某个信号词"，结果 "买菜做饭" 里的 "买" 命中了，
 * 一件真需要规划的事被压成一条 5 分钟步骤。现在要求信号词出现在最前面，
 * 且去掉虚词后剩余部分足够短，才认定这本来就是一件小事。
 * 同时去掉 "买" 这种过分宽泛的词 —— 买东西本身经常是一整件事。 */
var SMALL_SIGNALS = ['回复', '回个', '发个', '拿', '取', '打印', '缴费', '交给', '确认', '签到',
                     'reply', 'send', 'print', 'pick up', 'confirm', 'submit'];

/* 英文虚词可以安全忽略，避免 "clean my room" 因为 my / room 被算成长输入 */
function stripFiller(s) {
  return String(s).toLowerCase()
    .replace(/\b(a|an|the|my|our|your|this|that|to|for|of|it|some|up)\b/g, ' ')
    .replace(/[，。、！？,.!?;:()"'“”‘’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* 关键词强度：两个维度相乘。
 *
 *   1) 信息密度 —— 中日韩文字"一字即一语素"，2 个字的"论文"已是一个完整语义
 *      单元；英文往往要 6~10 个字母才等价。早期版本用 `Math.min(length, 6)`
 *      统一打分，结果中文关键词全部拿不到分，所有中文任务都掉进了通用模板。
 *   2) 区分度（逆文档频率）—— 一个词出现在越多模板里，越不能说明问题。
 *      "写作"同时出现在写作类和创作类，"report"同理；而 "bug" 只属于编程类。
 *      所以用 maxRaw / 该词原始分 作为权重：独一无二的词权重为 1，到处都是的
 *      词权重被压到 1/N。
 *
 * 这样 "bug"（12 字母、仅编程类）得 8 分，比 "写作"（被两个模板共用）更有决定性。 */
var _kwDocFreq = null;
var _kwMaxRaw = 0;

function rawKeywordScore(kw) {
  var k = String(kw);
  if (!k) return 0;
  /* 中日韩：一字即一语素，基准 7 分/字。
   * 英文：每字母 1 分，最低 3 分 —— 否则 "bug"（编程类独有、极强信号）
   * 会因为只有 3 个字母而拿不到分，被误判成通用任务。 */
  if (/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff]/.test(k)) {
    return 7 * Math.min(k.length, 4);
  }
  return Math.max(3, Math.min(k.length, 12));
}

function buildKeywordStats() {
  if (_kwDocFreq) return;
  _kwDocFreq = {};
  _kwMaxRaw = 0;
  TEMPLATES.forEach(function (tpl) {
    tpl.kw.forEach(function (k) {
      var key = String(k).toLowerCase();
      _kwDocFreq[key] = (_kwDocFreq[key] || 0) + 1;
      _kwMaxRaw = Math.max(_kwMaxRaw, rawKeywordScore(key));
    });
  });
}

function keywordScore(kw) {
  buildKeywordStats();
  var key = String(kw).toLowerCase();
  var raw = rawKeywordScore(key);
  if (!raw) return 0;
  var df = _kwDocFreq[key] || 1;
  return raw / df;      /* 原始强度 ÷ 共享该词的模板数 */
}

/* 抽象名词：中文里同一个动词后面接的东西决定了它属于哪一类。
 * "整理房间"是家务，"整理想法"是思考 —— 后者不该被塞进家务模板。
 * 命中关键词后如果紧跟这些词，就削弱这次命中的权重。 */
var ABSTRACT_NOUNS = ['想法', '思路', '思绪', '情绪', '感受', '计划', '方案', '逻辑', '资料',
                      '信息', '笔记', '知识', '概念', 'idea', 'ideas', 'thoughts', 'feelings',
                      'plan', 'plans', 'notes', 'concept'];

function classify(text) {
  var s = String(text || '').toLowerCase();
  var ranked = [];

  TEMPLATES.forEach(function (tpl, order) {
    var top = 0, topKw = null, topCJK = false;
    tpl.kw.forEach(function (k) {
      var key = String(k).toLowerCase();
      var at = s.indexOf(key);
      if (at === -1) return;
      var score = keywordScore(key);
      /* 关键词后面（同一次输入里）出现抽象名词 → 判定为误报，直接压到阈值以下。
       * 要往后扫几个字，因为中间可能有"一下""我的"这类填充词：
       * "整理一下我的想法" 里 "整理" 后面第 4 个字才是 "想法"。
       * 惩罚系数 0.25 而不是 0.4：0.4 时 "整理"(14) 还剩 5.6，刚好卡在
       * 阈值 5 之上，仍然会误判成家务类。必须一次压到底。 */
      var tail = s.slice(at + key.length, at + key.length + 8);
      var abstract = ABSTRACT_NOUNS.some(function (n) { return tail.indexOf(n) !== -1; });
      if (abstract) score *= 0.25;
      if (score > top) { top = score; topKw = key; topCJK = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(key); }
    });
    if (top > 0) ranked.push({ tpl: tpl, score: top, kw: topKw, cjk: topCJK, order: order });
  });

  if (!ranked.length) return { tpl: null, score: 0, topCJK: false };

  ranked.sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    /* 平分时优先"更具体的关键词"：长词比短词更能说明问题。
     * "配置开发环境" 里 coding 靠 "开发"(2字) 和 setup 靠 "配置"(2字) 同分，
     * 但 setup 还命中了 "环境"，用命中词总长做最终裁决更符合直觉。 */
    var la = a.tpl.kw.filter(function (k) { return s.indexOf(String(k).toLowerCase()) !== -1; })
      .join('').length;
    var lb = b.tpl.kw.filter(function (k) { return s.indexOf(String(k).toLowerCase()) !== -1; })
      .join('').length;
    if (lb !== la) return lb - la;
    return a.order - b.order;
  });

  var win = ranked[0];
  return { tpl: win.tpl, score: win.score, topCJK: win.cjk, kw: win.kw };
}

/* 分类阈值。中日韩关键词基准分高（≥7），英文单词基准分低（bug = 3）。
 * 所以按"最强的那一个关键词"分别设阈值，而不是把分数加总 ——
 * 加总会让一篇堆满泛词的任务压过只有一个精准关键词的任务。 */
function isConfident(c) {
  if (!c.tpl) return false;
  return c.score >= (c.topCJK ? 5 : 3);
}

/* 看起来是"小事"就不要再拆 —— 直接给一步，并说明原因。
 *
 * 判定链：长度门槛 → 剥掉所有开头的信号词（"回复""发个"…）→ 剩余部分必须很短。
 *
 * 这里走了两次弯路，记下来免得回退：
 *   第一版只判"字符串里包含信号词"，"买菜做饭" 里的 "买" 命中，一件真需要
 *   规划的事被压成一条步骤。于是改成"必须出现在开头"。
 *   第二版又加了"能归类就不算小事"，结果 "回复邮件" 被套上沟通类模板拆成
 *   6 步 —— 对一件两分钟的事来说，6 步模板本身就是新的认知负担。
 *   现在回到最简单也最符合直觉的规则：短、信号词在开头、剩下的内容极少。
 */
function looksSmall(text) {
  var raw = String(text || '').trim();
  if (!raw) return false;
  var s = stripFiller(raw);
  if (!s) return false;
  if (s.length > 12) return false;

  /* 剥掉开头连续出现的信号词 */
  var changed = true, remainder = s;
  while (changed) {
    changed = false;
    for (var i = 0; i < SMALL_SIGNALS.length; i++) {
      var k = SMALL_SIGNALS[i];
      if (remainder.indexOf(k) === 0) {
        remainder = stripFiller(remainder.slice(k.length));
        changed = true;
        break;
      }
    }
  }
  if (remainder === s) return false;          /* 一个信号词都没命中 */

  return stripFiller(remainder).length <= 5;
}

/* 语言选择：按当前界面语言取模板文案，英文缺失时回退中文 */
function pickLang(obj, lang) {
  if (!obj) return '';
  if (lang === 'en' && obj.en) return obj.en;
  return obj.zh || obj.en || '';
}

/* 把用户那句话塞进模板，让步骤读起来像"针对这件事"而不是通用废话。
 * 注意两个语言分支都要产出目标语言的文案 —— 早期版本英文分支写了 `en:`，
 * 但英文模板数据只有 `en` 字段，导致英文界面第一步退回中文。 */
function personalize(title, tpl, lang) {
  var short = String(title || '').trim();
  if (short.length > 16) short = short.slice(0, 16) + '…';
  var out = tpl.map(function (s) { return { zh: s.zh, en: s.en, m: s.m, e: s.e }; });
  if (!short) return out;
  if (lang === 'en') {
    out[0].en = out[0].en + ' (' + short + ')';
  } else {
    out[0].zh = out[0].zh + '（' + short + '）';
  }
  return out;
}

/* ---------------------------------------------------------------------------
 * 本地拆解主入口
 * -------------------------------------------------------------------------*/
function decomposeLocal(rawTitle, lang) {
  var title = String(rawTitle || '').trim();
  lang = lang || 'zh';
  var t0 = Date.now();

  /* 情况零：本来就已经是一件小事 */
  if (looksSmall(title)) {
    return {
      engine: 'local',
      kind: 'small',
      category: null,
      steps: [{
        zh: '直接做：' + title, en: 'Just do it: ' + title, m: 5, e: 'low'
      }].map(function (s) { return normStep(s, lang); }),
      note: {
        zh: '这件事本身已经够小了，就不拆了。拆得越细反而越累。',
        en: 'This one is already small. Breaking it further would just add work.'
      },
      ms: Date.now() - t0,
      classification: 'already-small'
    };
  }

  var c = classify(title);
  var tpl, category = null, note = null, classification;

  if (isConfident(c)) {
    tpl = personalize(title, c.tpl.steps, lang);
    category = (lang === 'en' ? c.tpl.en.name : c.tpl.zh.name);
    classification = c.tpl.id;
  } else {
    /* 未识别 → 通用原子化模板 */
    tpl = GENERIC_STEPS.map(function (s) {
      return { zh: s.zh, en: s.en, m: s.m, e: s.e };
    });
    if (title) {
      tpl[3] = {
        zh: '挑出最容易的那个部分（' + clip(title, 14) + '）',
        en: 'Pick the easiest part of ' + clip(title, 22) + '.',
        m: 2, e: 'low'
      };
    }
    note = {
      zh: '没认出这属于哪一类，用的是通用拆法：前三步都不需要动脑，先把手动起来。',
      en: 'Could not match a template, so this uses the generic split: the first three steps need no thinking at all.'
    };
    /* 只有"真的用了模板"才记模板名。
     * 早期版本这里写 c.tpl.id，于是在未命中、实际走通用模板时，埋点却记下了
     * 一个模板名（例如 "整理一下我的想法" 被记成 chores）。评估报告要靠这些
     * 字段统计分类准确率，埋点撒谎比功能出错更危险。 */
    classification = 'generic';
  }

  var steps = tpl.map(function (s) {
    return normStep(s, lang);
  });

  /* 拆得太长也不好：超过 7 步就截断，避免又变成一张吓人的清单 */
  if (steps.length > 7) steps = steps.slice(0, 7);

  return {
    engine: 'local',
    kind: 'task',
    category: category,
    steps: steps,
    note: note,
    ms: Date.now() - t0,
    classification: classification
  };
}

function normStep(s, lang) {
  return {
    title: lang === 'en' ? (s.en || s.zh) : (s.zh || s.en),
    altTitle: lang === 'en' ? s.zh : s.en,
    minutes: s.m || 5,
    energy: s.e || 'low'
  };
}

function clip(s, n) {
  s = String(s || '').trim();
  return s.length > n ? s.slice(0, n) + '…' : s;
}

/* ---------------------------------------------------------------------------
 * DeepSeek AI 拆解
 * ---------------------------------------------------------------------------
 * 提示词设计要点：
 *   · 强制 JSON 输出，避免解析自然语言
 *   · 明确"2~15 分钟"与"动词开头"，否则模型会给出"研究一下"这种假动作
 *   · 明确禁止鼓励性/解释性文字，因为低刺激界面不欢迎大段文本
 * -------------------------------------------------------------------------*/
var AI_SYSTEM_PROMPT =
  'You are a task-decomposition assistant for people with ADHD. ' +
  'Break the user\'s vague, overwhelming task into the smallest possible physical next actions. ' +
  'Rules: (1) every step must be doable in 2 to 15 minutes; ' +
  '(2) start each step with a concrete physical verb (open, write, find, copy, send, set a timer); ' +
  '(3) the first step must require no decision and take under 2 minutes; ' +
  '(4) never output vague verbs like "research", "plan", "think about", "work on"; ' +
  '(5) 3 to 6 steps total; ' +
  '(6) mark each step energy as "high" (needs thinking) or "low" (mechanical); ' +
  '(7) no encouragement, no explanations, no markdown. ' +
  'Respond with JSON only, exactly this shape: ' +
  '{"category":"short label","steps":[{"title":"...","minutes":5,"energy":"low"}]} ' +
  'Write step titles in the same language as the user input.';

function aiHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + State.settings.aiKey
  };
}

function aiEndpoint() {
  var base = (State.settings.aiBase || 'https://api.deepseek.com').replace(/\/+$/, '');
  return base + '/chat/completions';
}

/* 把模型返回的内容解析成步骤数组。容错三层：纯 JSON → 代码块里的 JSON → 逐行文本 */
function parseAI(raw) {
  var text = String(raw || '').trim();
  if (!text) return null;

  var candidates = [text];
  var fence = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  if (fence) candidates.push(fence[1].trim());
  var brace = text.indexOf('{');
  var lastBrace = text.lastIndexOf('}');
  if (brace !== -1 && lastBrace > brace) candidates.push(text.slice(brace, lastBrace + 1));

  for (var i = 0; i < candidates.length; i++) {
    try {
      var obj = JSON.parse(candidates[i]);
      var steps = obj && (obj.steps || obj.tasks || obj.subtasks);
      if (Array.isArray(steps) && steps.length) {
        return { category: obj.category || obj.name || null, steps: steps };
      }
    } catch (e) { /* 试下一种 */ }
  }

  /* 最后兜底：按行拆，每行当一步。仍然比失败好。 */
  var lines = text.split('\n')
    .map(function (l) { return l.replace(/^\s*(?:[-*•]|\d+[.、)])\s*/, '').trim(); })
    .filter(function (l) { return l.length > 1 && l.length < 80; });
  if (lines.length >= 2) {
    return {
      category: null,
      steps: lines.slice(0, 6).map(function (l) { return { title: l, minutes: 10, energy: 'low' }; })
    };
  }
  return null;
}

/* 校验：模型有没有真的把任务拆小 */
function validateAI(parsed) {
  if (!parsed || !parsed.steps || !parsed.steps.length) {
    return { ok: false, reason: '模型没有返回可用的步骤' };
  }
  var steps = parsed.steps.slice(0, 6).map(function (s) {
    var title = String(s.title || s.text || s.action || '').trim();
    var minutes = parseInt(s.minutes || s.min || s.duration || 10, 10);
    var energy = (String(s.energy || s.effort || '').toLowerCase() === 'high') ? 'high' : 'low';
    if (!isFinite(minutes) || minutes < 1) minutes = 10;
    return { title: title, minutes: minutes, energy: energy };
  }).filter(function (s) { return s.title.length > 1; });

  if (steps.length < 2) return { ok: false, reason: '模型返回的步骤太少' };
  /* 关键兜底：出现超过 45 分钟的步骤，说明它没有真的拆小 */
  var tooBig = steps.filter(function (s) { return s.minutes > 45; });
  if (tooBig.length) return { ok: false, reason: '模型给出的步骤超过 45 分钟，没有真正拆小' };
  steps.forEach(function (s) { s.minutes = Math.min(s.minutes, 15); });
  return { ok: true, steps: steps, category: parsed.category };
}

async function decomposeAI(rawTitle, lang) {
  var title = String(rawTitle || '').trim();
  if (!State.settings.aiKey) return { ok: false, reason: 'NO_KEY' };

  var ctrl = new AbortController();
  var timer = setTimeout(function () { ctrl.abort(); }, 25000);
  try {
    var resp = await fetch(aiEndpoint(), {
      method: 'POST',
      headers: aiHeaders(),
      signal: ctrl.signal,
      body: JSON.stringify({
        model: State.settings.aiModel || 'deepseek-chat',
        temperature: 0.3,
        max_tokens: 700,
        messages: [
          { role: 'system', content: AI_SYSTEM_PROMPT },
          { role: 'user', content: (lang === 'en' ? 'Task: ' : '任务：') + title }
        ]
      })
    });
    clearTimeout(timer);

    if (!resp.ok) {
      var body = '';
      try { body = await resp.text(); } catch (e) {}
      var msg = 'HTTP ' + resp.status;
      if (resp.status === 401) msg = 'API Key 无效或已过期';
      else if (resp.status === 402) msg = '账户余额不足';
      else if (resp.status === 429) msg = '请求过于频繁，稍后再试';
      else if (resp.status >= 500) msg = '服务端错误 ' + resp.status;
      return { ok: false, reason: msg, detail: body.slice(0, 200) };
    }

    var data = await resp.json();
    var content = data && data.choices && data.choices[0] &&
                  data.choices[0].message && data.choices[0].message.content;
    var parsed = parseAI(content);
    var v = validateAI(parsed);
    if (!v.ok) return { ok: false, reason: v.reason, detail: String(content || '').slice(0, 200) };
    return { ok: true, steps: v.steps, category: v.category, usage: data.usage || null };
  } catch (e) {
    clearTimeout(timer);
    var reason = (e && e.name === 'AbortError')
      ? '请求超时（25 秒）。可能是网络不通或需要代理。'
      : ('网络错误：' + (e && e.message ? e.message : '未知'));
    return { ok: false, reason: reason };
  }
}

/* ---------------------------------------------------------------------------
 * 统一入口：AI 优先（用户显式选择时），失败自动回退本地规则库
 * -------------------------------------------------------------------------*/
async function decompose(rawTitle, engine) {
  var lang = State.settings.lang;
  logBreakdownStart(rawTitle);

  if (engine === 'ai' && State.settings.aiKey) {
    var r = await decomposeAI(rawTitle, lang);
    if (r.ok) {
      var ms = logBreakdownDone(r.steps.length, 'ai');
      return {
        engine: 'ai',
        kind: 'task',
        category: r.category,
        steps: r.steps.map(function (s) {
          return { title: s.title, minutes: s.minutes, energy: s.energy };
        }),
        note: null,
        ms: ms,
        fallback: false
      };
    }
    /* 失败 → 回退本地，并把原因带回界面（不静默失败，用户需要知道为什么） */
    var local = decomposeLocal(rawTitle, lang);
    local.fallback = true;
    local.fallbackReason = r.reason;
    return local;
  }

  if (engine === 'ai' && !State.settings.aiKey) {
    var l2 = decomposeLocal(rawTitle, lang);
    l2.fallback = true;
    l2.fallbackReason = 'NO_KEY';
    return l2;
  }

  var l3 = decomposeLocal(rawTitle, lang);
  logBreakdownDone(l3.steps.length, 'local');
  return l3;
}
