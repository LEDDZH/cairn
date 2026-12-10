/* ============================================================================
 * Cairn · core.js
 * ---------------------------------------------------------------------------
 * 数据模型、本地存储、通用工具。
 *
 * 数据全部保存在浏览器 localStorage（键名 cairn.v1）。不需要登录、不需要
 * 云端、不做任何网络请求 —— 这样在机房断网的电脑上表现完全一致。
 * ==========================================================================*/

var APP_VERSION = '2.3.1';
var STORE_KEY = 'cairn.v1';      /* 存储键名保持不变，靠 data.v 字段做迁移 */
var DATA_VERSION = 2;

/* ---------------------------------------------------------------------------
 * 默认设置
 * -------------------------------------------------------------------------*/
function defaultSettings() {
  return {
    lang: 'zh',
    theme: 'light',            /* light | dim */
    density: 'normal',         /* normal | compact */
    motion: 'full',            /* full | reduced */
    focusLen: 25,              /* 一分钟为一单位 */
    breakLen: 5,
    brainDumpFirst: false,
    aiKey: '',
    aiBase: 'https://api.deepseek.com',
    aiModel: 'deepseek-chat',
    lastEngine: 'local',       /* local | ai */

    /* --- v2.0 新增 --- */
    onboarded: false,          /* 是否走完首次引导 */
    weeklyQuota: 3,            /* 一周里要达成几天，才算「本周石堆立住了」 */
    autoReflow: true,          /* 时间线是否自动重排 */
    calibrate: true,           /* 是否按历史偏差自动校正预估耗时 */
    lastSeenAt: null           /* 上次打开的时间戳，用于「欢迎回来」判断 */
  };
}

/* ---------------------------------------------------------------------------
 * 状态
 * -------------------------------------------------------------------------*/
var State = {
  settings: defaultSettings(),
  tasks: [],
  blocks: [],
  sessions: [],
  ideas: [],
  events: [],

  /* --- v2.0 新增：为「进度」「周配额」「估时自学习」提供数据基础 --- */
  stats: null,                 /* 按日聚合 + 估时偏差校准，由 stats.js 创建 */

  view: 'breakdown',           /* breakdown | now | progress | timeline | focus | ideas | settings */
  focusIdx: -1,                /* 「当前」视图里正在看第几条任务 */
  draftSteps: null,            /* 拆解结果，尚未加进任务列表 */
  draftSource: '',
  draftEngine: '',
  focus: {                     /* 计时器运行时状态，不持久化 */
    running: false,
    remaining: 0,
    total: 0,
    taskId: null,
    stepId: null,
    label: '',
    tick: null,
    startedAt: 0
  },

  /* --- v2.0 新增：只在内存里存在的界面态 --- */
  welcomeBack: null,           /* 「欢迎回来」卡片的内容；null = 不显示 */
  milestone: null,             /* 待展示的里程碑；null = 没有 */
  onboardStep: 0,              /* 首次引导当前第几屏 */

  ui: { toast: null, modal: null }
};

/* ---------------------------------------------------------------------------
 * 本地存储
 * -------------------------------------------------------------------------*/
function loadState() {
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (!raw) return false;
    var data = JSON.parse(raw);

    /* 旧版本没有的字段用默认值补齐 —— 这样 v1 的数据能直接升到 v2，
     * 用户不需要重新设置任何东西。 */
    State.settings = Object.assign(defaultSettings(), data.settings || {});
    State.tasks = Array.isArray(data.tasks) ? data.tasks : [];
    State.blocks = Array.isArray(data.blocks) ? data.blocks : [];
    State.sessions = Array.isArray(data.sessions) ? data.sessions : [];
    State.ideas = Array.isArray(data.ideas) ? data.ideas : [];
    State.events = Array.isArray(data.events) ? data.events : [];

    /* v2 新增：统计层。缺失（即从 v1 升级上来）时由 stats.js 从现有数据重建，
     * 而不是给一个空对象 —— 否则用户的历史会凭空消失。 */
    State.stats = migrateStats(data.stats, data.v || 1);
    restoreFocus(data.focusCheckpoint);

    return true;
  } catch (e) {
    console.warn('读取本地数据失败，使用空状态', e);
    return false;
  }
}

var _saveTimer = null;
function saveState(immediate) {
  if (_saveTimer && !immediate) return;
  var doIt = function () {
    _saveTimer = null;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        v: DATA_VERSION,
        settings: State.settings,
        tasks: State.tasks,
        blocks: State.blocks,
        sessions: State.sessions,
        ideas: State.ideas,
        events: State.events,
        stats: State.stats,
        focusCheckpoint: focusCheckpoint(),
        savedAt: new Date().toISOString()
      }));
    } catch (e) {
      /* 隐私模式或配额满：给用户一个明确提示，而不是静默丢数据 */
      toast('无法写入本地存储：' + (e && e.name ? e.name : '未知错误'), 'warn');
    }
  };
  if (immediate) { doIt(); return; }
  _saveTimer = setTimeout(doIt, 220);
}

function resetAll() {
  resetFocus();
  State.tasks = []; State.blocks = []; State.sessions = []; State.ideas = []; State.events = [];
  State.draftSteps = null;
  State.settings = defaultSettings();
  State.focusIdx = -1;
  State.stats = newStats();
  State.welcomeBack = null;
  State.milestone = null;
  State.onboardStep = 0;
  saveState(true);
}

/* ---------------------------------------------------------------------------
 * 通用工具
 * -------------------------------------------------------------------------*/
function uid(prefix) {
  return (prefix || 'id') + '_' + Date.now().toString(36) + '_' +
         Math.random().toString(36).slice(2, 7);
}

function pad2(n) { return n < 10 ? '0' + n : String(n); }

/* 稳定的伪随机：同样的输入永远得到同样的输出，避免每次刷新拆解结果都变 */
function hashStr(s) {
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

function pick(list, seedStr) {
  if (!list || !list.length) return null;
  return list[hashStr(seedStr || '') % list.length];
}

function esc(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function todayKey(d) {
  var t = d || new Date();
  return t.getFullYear() + '-' + pad2(t.getMonth() + 1) + '-' + pad2(t.getDate());
}

function isToday(iso) {
  if (!iso) return false;
  return todayKey(new Date(iso)) === todayKey();
}

function startOfDay(d) {
  var t = new Date(d || Date.now());
  t.setHours(0, 0, 0, 0);
  return t;
}

function minutesToHM(m) {
  m = Math.max(0, Math.round(m || 0));
  var h = Math.floor(m / 60), mm = m % 60;
  return { h: h, m: mm };
}

/* 时长文案：45 → "45 分钟"，75 → "1 小时 15 分" */
function fmtDuration(m) {
  var hm = minutesToHM(m);
  if (hm.h <= 0) return hm.m + ' ' + t('min');
  if (hm.m === 0) return hm.h + ' ' + t('hour');
  return hm.h + ' ' + t('hour') + ' ' + hm.m + ' ' + t('min');
}

/* 时钟：09:30（中英通用 24 小时制，避免上午/下午带来的额外阅读负担） */
function fmtClock(minOfDay) {
  var m = ((Math.round(minOfDay) % 1440) + 1440) % 1440;
  return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
}

function nowMinOfDay() {
  var d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

/* ---------------------------------------------------------------------------
 * 任务
 * -------------------------------------------------------------------------*/
function makeStep(title, minutes, energy, source) {
  return {
    id: uid('st'),
    title: String(title || '').trim(),
    minutes: minutes || 5,
    energy: energy || 'low',
    done: false,
    doneAt: null,
    source: source || 'engine'
  };
}

function makeTask(title, opts) {
  opts = opts || {};
  return {
    id: uid('tk'),
    title: String(title || '').trim(),
    createdAt: new Date().toISOString(),
    lastTouchedAt: null,           /* v2：最近一次被推进的时间，用于「从这里继续」 */
    done: false,
    doneAt: null,
    energy: opts.energy || null,
    estimateMin: opts.estimateMin || null,
    steps: (opts.steps || []).map(function (s) {
      return makeStep(s.title, s.minutes, s.energy, s.source);
    }),
    engine: opts.engine || 'local',
    category: opts.category || null,   /* v2：拆解引擎给出的分类，供估时自学习按类聚合 */
    source: opts.source || null,
    notes: opts.notes || ''
  };
}

/* 任务加入「今天」：按序号排在已有任务之后 */
function addTask(task) {
  State.tasks.push(task);
  logEvent('task_add', { id: task.id, steps: task.steps.length, engine: task.engine });
  saveState();
  return task;
}

function findTask(id) {
  for (var i = 0; i < State.tasks.length; i++) if (State.tasks[i].id === id) return State.tasks[i];
  return null;
}

/* 「今天」的清单：未完成优先，其次按创建时间 */
function todayTasks() {
  return State.tasks
    .filter(function (tk) { return !tk.done; })
    .sort(function (a, b) { return a.createdAt < b.createdAt ? -1 : 1; });
}

/* 单任务视图要展示的那一条。刻意只给一条 —— 这是整个产品的核心主张。 */
function currentTask() {
  var list = todayTasks();
  if (!list.length) return null;
  if (State.focusIdx < 0 || State.focusIdx >= list.length) State.focusIdx = 0;
  return list[State.focusIdx];
}

function taskProgress(task) {
  var total = task.steps.length;
  var done = task.steps.filter(function (s) { return s.done; }).length;
  return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0 };
}

function nextStep(task) {
  for (var i = 0; i < task.steps.length; i++) if (!task.steps[i].done) return task.steps[i];
  return null;
}

/* 完成一个小步骤；全部完成时任务自动结束 */
function toggleStep(task, stepId) {
  var step = null;
  task.steps.forEach(function (s) { if (s.id === stepId) step = s; });
  if (!step) return;
  step.done = !step.done;
  step.doneAt = step.done ? new Date().toISOString() : null;

  var p = taskProgress(task);
  logEvent(step.done ? 'step_done' : 'step_undo', { taskId: task.id, stepId: step.id });

  /* v2.0：每完成一步就落进统计层。
   * 这是「进度」视图、周配额、以及石堆成长的数据来源。
   * 撤销一步也对称地记录下来，避免统计与实际不符。 */
  if (typeof recordStepCompletion === 'function') {
    recordStepCompletion(task, step, step.done);
  }

  if (p.total > 0 && p.done === p.total && !task.done) {
    task.done = true;
    task.doneAt = new Date().toISOString();
    logEvent('task_done', { id: task.id, steps: p.total });
    if (typeof recordTaskCompletion === 'function') recordTaskCompletion(task);
  } else if (task.done && p.done < p.total) {
    task.done = false;
    task.doneAt = null;
  }
  saveState();
  return { taskCompleted: task.done, progress: p };
}

/* 完成整条任务 */
function completeTask(task) {
  task.steps.forEach(function (s) { s.done = true; s.doneAt = s.doneAt || new Date().toISOString(); });
  task.done = true;
  task.doneAt = new Date().toISOString();
  logEvent('task_done', { id: task.id, steps: task.steps.length });
  saveState();
}

/* 情绪安全：跳过不等于失败。不做任何扣分、不断签、不显示"未完成"。 */
function skipTask(task) {
  task.done = false;
  task.skippedAt = new Date().toISOString();
  logEvent('task_skip', { id: task.id });
  saveState();
}

function deleteTask(task) {
  State.tasks = State.tasks.filter(function (tk) { return tk.id !== task.id; });
  State.blocks = State.blocks.filter(function (b) { return b.taskId !== task.id; });
  logEvent('task_delete', { id: task.id });
  saveState();
}

/* ---------------------------------------------------------------------------
 * 时间块
 * -------------------------------------------------------------------------*/
function makeBlock(startMin, durMin, title, opts) {
  opts = opts || {};
  return {
    id: uid('bl'),
    date: opts.date || todayKey(),
    start: Math.max(0, Math.round(startMin)),
    dur: Math.max(5, Math.round(durMin)),
    title: String(title || '').trim() || t('timelinePlan'),
    taskId: opts.taskId || null,
    energy: opts.energy || null,
    done: false,
    engine: opts.engine || 'local'
  };
}

function todayBlocks() {
  var key = todayKey();
  return State.blocks
    .filter(function (b) { return b.date === key; })
    .sort(function (a, b) { return a.start - b.start; });
}

function addBlock(block) {
  State.blocks.push(block);
  logEvent('block_add', { start: block.start, dur: block.dur });
  saveState();
  return block;
}

function deleteBlock(id) {
  State.blocks = State.blocks.filter(function (b) { return b.id !== id; });
  saveState();
}

/* 两个时间块是否重叠 */
function blocksOverlap(a, b) {
  return a.start < b.start + b.dur && b.start < a.start + a.dur;
}

function findOverlaps(block, excludeId) {
  return todayBlocks().filter(function (b) {
    return b.id !== excludeId && b.id !== block.id && blocksOverlap(block, b);
  });
}

/* 今天还剩多少没被安排的时间（按 08:00–23:00 的可支配区间算） */
function todayLoad() {
  var blocks = todayBlocks();
  var planned = blocks.reduce(function (sum, b) { return sum + b.dur; }, 0);
  var span = 15 * 60;                     /* 08:00 → 23:00 */
  return { planned: planned, free: Math.max(0, span - planned), span: span };
}

/* ---------------------------------------------------------------------------
 * 专注记录
 * -------------------------------------------------------------------------*/
function logSession(minutes, taskId, label, completed, stepId, actualSeconds) {
  var s = {
    id: uid('ss'),
    at: new Date().toISOString(),
    date: todayKey(),
    minutes: Math.round(minutes),
    taskId: taskId || null,
    stepId: stepId || null,          /* v2：关联到具体步骤，供估时自学习使用 */
    label: label || '',
    completed: !!completed,
    /* 实际坐在计时器前的时间（秒）。用它而不是 minutes 去校准估时，
     * 因为 minutes 是四舍五入后的整数，短步骤会引入很大误差。 */
    actualSeconds: typeof actualSeconds === 'number' ? Math.round(actualSeconds) : null
  };
  State.sessions.push(s);
  logEvent('focus', { minutes: s.minutes, completed: !!completed });
  /* v2：专注时长也要进统计层（进步的日热力条会用到） */
  if (typeof recordFocusSession === 'function') recordFocusSession(s);
  saveState(true);
  return s;
}

function todayFocus() {
  var key = todayKey();
  var list = State.sessions.filter(function (s) { return s.date === key; });
  return {
    minutes: list.reduce(function (a, s) { return a + s.minutes; }, 0),
    rounds: list.length
  };
}

/* ---------------------------------------------------------------------------
 * 灵感收集箱
 * -------------------------------------------------------------------------*/
function makeIdea(text) {
  return {
    id: uid('id'),
    text: String(text || '').trim(),
    createdAt: new Date().toISOString(),
    converted: false,
    taskId: null
  };
}

function addIdea(text) {
  var idea = makeIdea(text);
  if (!idea.text) return null;
  State.ideas.unshift(idea);
  logEvent('idea_add', {});
  saveState();
  return idea;
}

/* 灵感 → 任务：先随手记下的东西，等有空再决定要不要做 */
function ideaToTask(idea) {
  var task = makeTask(idea.text, { source: 'brain_dump' });
  addTask(task);
  idea.converted = true;
  idea.taskId = task.id;
  logEvent('idea_convert', { id: idea.id });
  saveState(true);
  return task;
}

function deleteIdea(id) {
  State.ideas = State.ideas.filter(function (i) { return i.id !== id; });
  saveState();
}

/* ---------------------------------------------------------------------------
 * 评估事件记录
 * ---------------------------------------------------------------------------
 * 只记录"发生了什么 + 数量 + 耗时"，绝不记录用户输入的内容本身。
 * 用途：课程作业里的可用性评估（任务启动耗时、拆解成功率等）。
 * -------------------------------------------------------------------------*/
function logEvent(type, data) {
  State.events.push({
    t: new Date().toISOString(),
    type: type,
    data: data || {}
  });
  /* 防止无限增长 */
  if (State.events.length > 4000) State.events = State.events.slice(-3000);
}

/* 关键指标：从"打开拆解页"到"出现第一步"的耗时，是衡量任务启动阻力的核心数据 */
function logBreakdownStart(text) {
  State._bdStart = { at: Date.now(), len: (text || '').length };
  logEvent('breakdown_start', { len: (text || '').length });
}

function logBreakdownDone(stepCount, engine) {
  var ms = State._bdStart ? (Date.now() - State._bdStart.at) : null;
  logEvent('breakdown_done', { steps: stepCount, engine: engine, ms: ms });
  return ms;
}

/* ---------------------------------------------------------------------------
 * 示例数据 —— 课堂演示用，一键铺满
 * -------------------------------------------------------------------------*/
function loadSampleData() {
  resetAllSilent();
  State.settings.sample = true;

  /* 任务带上分类 —— 估时自学习是按分类聚合的，示例数据也得有 */
  var t1 = addTask(makeTask('写课程论文', {
    energy: 'high', estimateMin: 35, engine: 'local', category: '写作类'
  }));
  t1.steps = [
    makeStep('打开文档，只写下标题', 5, 'low'),
    makeStep('列出 3 个想写的小标题', 10, 'high'),
    makeStep('给每个小标题找 1 条资料', 15, 'high'),
    makeStep('只写第一段，不修改', 15, 'high')
  ];

  var t2 = addTask(makeTask('准备小组汇报', { energy: 'high', estimateMin: 25, category: '汇报类' }));
  t2.steps = [
    makeStep('确认汇报时长和分工', 5, 'high'),
    makeStep('把要讲的点写成 5 条', 10, 'high'),
    makeStep('对着空气讲一遍', 10, 'low')
  ];

  var t3 = addTask(makeTask('收拾房间', { energy: 'low', estimateMin: 15, category: '家务类' }));
  t3.steps = [
    makeStep('只收桌面上的杯子', 5, 'low'),
    makeStep('把衣服丢进洗衣篮', 5, 'low'),
    makeStep('设 10 分钟，能收多少收多少', 10, 'low')
  ];

  var base = 9 * 60;
  addBlock(makeBlock(base, 25, '写论文第一段', { taskId: t1.id, energy: 'high' }));
  addBlock(makeBlock(base + 30, 15, '休息 + 喝水', { energy: 'low' }));
  addBlock(makeBlock(base + 60, 25, '准备汇报要点', { taskId: t2.id, energy: 'high' }));
  addBlock(makeBlock(base + 150, 30, '收拾房间', { taskId: t3.id, energy: 'low' }));

  State.ideas = [
    makeIdea('想给计时器加一个海浪声（先记下，不急着做）'),
    makeIdea('问老师能不能用这个当期末项目'),
    makeIdea('日历视图好像可以拖拽，去查一下怎么做')
  ];

  /* 专注记录走正常的 logSession 通道，这样统计层也会被正确更新。
   * 早期版本是直接往 State.sessions 里 push 对象，绕过了统计层 ——
   * 结果是示例数据下「进度」页永远是空的。 */
  State.sessions = [];
  logSession(25, t1.id, '写论文第一段', true, null, 25 * 60);
  logSession(15, null, '', true, null, 15 * 60);
  /* 把时间往前挪，让两条记录看起来是过去发生的 */
  if (State.sessions[0]) State.sessions[0].at = new Date(Date.now() - 3600e3).toISOString();
  if (State.sessions[1]) State.sessions[1].at = new Date(Date.now() - 1800e3).toISOString();

  /* 让「进度」页有内容可看：走真实的 toggleStep 通道堆几块石头，
   * 而不是直接改 done 标志 —— 否则统计层收不到任何东西。
   * 顺序上先布置好较早日期的记录，再补今天的，避免时间线错乱。 */
  seedSampleHistory();

  State.focusIdx = 0;
  saveState(true);
  return true;
}

/* 为示例数据铺一段"过去两周努力过"的历史。
 * 直接写 State.stats.days —— 这是**刻意的**：示例数据的目的是让界面有内容可看，
 * 不是在伪造用户行为。真实使用中的记录一律走 recordStepCompletion 通道。 */
function seedSampleHistory() {
  var st = ensureStats();
  var pattern = [3, 0, 5, 0, 0, 4, 6, 0, 2, 5, 0, 7, 3, 0];   /* 最近 14 天的石头数 */
  var today = todayKey();

  pattern.forEach(function (steps, idx) {
    var d = new Date();
    d.setDate(d.getDate() - (13 - idx));
    var key = todayKey(d);
    if (key === today) return;                    /* 今天由后面的真实操作产生 */
    if (steps === 0) return;                      /* 空白日不写记录 —— 界面也不该标记 */
    st.days[key] = {
      steps: steps,
      tasks: steps >= 5 ? 1 : 0,
      focusMin: steps >= 5 ? 25 : (steps >= 3 ? 15 : 0)
    };
    st.total.steps += steps;
    st.total.tasks += steps >= 5 ? 1 : 0;
    st.total.focusMin += steps >= 5 ? 25 : (steps >= 3 ? 15 : 0);
  });

  /* 让累计数达到能触发前两个里程碑的量级，这样演示时能看到石堆成形 */
  st.total.tasks = Math.max(st.total.tasks, 5);
  st.total.focusMin = Math.max(st.total.focusMin, 190);

  if (!st.firstDay || st.firstDay > Object.keys(st.days).sort()[0]) {
    st.firstDay = Object.keys(st.days).sort()[0] || today;
  }

  /* 本周：让前三天已达成，这样周配额条不是全空的。
   * 注意 currentWeek() 返回的就是那 7 天的数组本身（不是 {week:[...]} 对象）——
   * 这里曾经误写成 wk.week.forEach，导致整个 boot 抛异常、界面全白。 */
  var wk = currentWeek();
  wk.forEach(function (day, i) {
    if (day.isFuture || day.isToday) return;
    if (i >= 3) return;
    st.days[day.date] = st.days[day.date] || { steps: 0, tasks: 0, focusMin: 0 };
    if (st.days[day.date].steps === 0) {
      st.days[day.date].steps = 2;
    }
  });

  /* 累计数最后统一抬到 47 —— 这是为了让演示时的石堆已有形状。
   * 放在最后是为了让上面按日铺的数据不被这个下限覆盖掉。 */
  st.total.steps = Math.max(st.total.steps, 47);

  /* 示例数据也要跑一次里程碑检查，否则「进度」页的里程碑区会全是灰的，
   * 看起来像功能没做完。 */
  checkMilestones();
  State.milestone = null;   /* 示例数据不该一进来就弹里程碑卡片 */

  /* 估时校准的样例：写作类一贯超时，让「它对你的了解」有内容可显示 */
  st.calib['写作类'] = { est: 45, act: 104, n: 3 };
  st.calib['家务类'] = { est: 20, act: 14, n: 2 };

  refreshWeekCache();
}

function resetAllSilent() {
  State.tasks = []; State.blocks = []; State.sessions = []; State.ideas = []; State.events = [];
  State.focusIdx = -1; State.draftSteps = null;
  State.stats = newStats();
  State.welcomeBack = null;
  State.milestone = null;
}
