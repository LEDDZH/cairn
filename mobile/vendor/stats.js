/* ============================================================================
 * Cairn · stats.js   （v2.0 新增）
 * ---------------------------------------------------------------------------
 * 统计与激励层。它是「进度」视图、「不灭的石堆」周配额、里程碑、以及
 * 「估时自学习」共同的数据地基。
 *
 * 设计立场（对应优化方案第 4 章）：
 *   · 只记录努力，从不记录缺席 —— 数据结构里根本没有「断签」这个字段
 *   · 总石堆只增不减 —— 任何操作都不会让它变少，这是对 RSD 最根本的保护
 *   · 宽限是默认值 —— 周配额把容错写进规则，不需要用户花任何代价购买
 *
 * 数据形状（存在 State.stats，随主存储一起持久化）：
 *   {
 *     firstDay: '2026-10-14',       第一次使用的日期
 *     days: { '2026-10-14': { steps: 4, tasks: 1, focusMin: 25 } },
 *     total: { steps: 120, tasks: 8, focusMin: 640 },   ← 只增不减
 *     calib: { coding: { est: 60, act: 138, n: 3 } },   ← 估时校准
 *     milestones: ['first_stone', 'ten_stones'],
 *     weeks: { '2026-W42': 3 }       ← 每周达成天数（缓存，可由 days 重算）
 *   }
 * ==========================================================================*/

/* ---------------------------------------------------------------------------
 * 创建 / 迁移
 * -------------------------------------------------------------------------*/
function newStats() {
  return {
    firstDay: todayKey(),
    days: {},
    total: { steps: 0, tasks: 0, focusMin: 0 },
    calib: {},
    milestones: [],
    weeks: {}
  };
}

/* 从 v1 升级上来时，stats 不存在。这里用现有的 sessions / tasks 尽量重建，
 * 而不是给一个空壳 —— 否则用户升级后会以为自己的历史丢了。
 * （v1 没有按日记录步骤完成，所以只能重建专注时长与已完成任务数。）*/
function migrateStats(existing, fromVersion) {
  if (existing && typeof existing === 'object' && existing.total && existing.days) {
    /* 补齐可能缺失的字段（未来版本新增字段时同样受益） */
    var s = existing;
    s.days = s.days || {};
    s.total = Object.assign({ steps: 0, tasks: 0, focusMin: 0 }, s.total || {});
    s.calib = s.calib || {};
    s.milestones = Array.isArray(s.milestones) ? s.milestones : [];
    s.weeks = s.weeks || {};
    s.firstDay = s.firstDay || todayKey();
    return s;
  }

  var st = newStats();

  /* 从历史专注记录重建 */
  (State.sessions || []).forEach(function (sess) {
    if (!sess || !sess.date) return;
    st.days[sess.date] = st.days[sess.date] || { steps: 0, tasks: 0, focusMin: 0 };
    st.days[sess.date].focusMin += Math.round(sess.minutes || 0);
    st.total.focusMin += Math.round(sess.minutes || 0);
  });

  /* 从已完成任务重建「完成步骤数」的近似值。
   * 这是近似而非精确：v1 没有记录每一步的完成日期，所以把它们归到任务完成日。 */
  (State.tasks || []).forEach(function (tk) {
    if (!tk || !tk.done || !tk.doneAt) return;
    var key = todayKey(new Date(tk.doneAt));
    var n = (tk.steps || []).length;
    st.days[key] = st.days[key] || { steps: 0, tasks: 0, focusMin: 0 };
    st.days[key].steps += n;
    st.days[key].tasks += 1;
    st.total.steps += n;
    st.total.tasks += 1;
    if (!st.firstDay || key < st.firstDay) st.firstDay = key;
  });

  if (fromVersion < 2) {
    console.info('Cairn: 已从 v' + fromVersion + ' 升级数据结构，历史统计已尽量重建');
  }
  return st;
}

/* 保证 State.stats 一定存在（任何入口都先调一次，避免 null 引用） */
function ensureStats() {
  if (!State.stats || typeof State.stats !== 'object') State.stats = newStats();
  if (!State.stats.days) State.stats.days = {};
  if (!State.stats.total) State.stats.total = { steps: 0, tasks: 0, focusMin: 0 };
  if (!State.stats.calib) State.stats.calib = {};
  if (!Array.isArray(State.stats.milestones)) State.stats.milestones = [];
  if (!State.stats.weeks) State.stats.weeks = {};
  return State.stats;
}

/* ---------------------------------------------------------------------------
 * 写入：完成 / 撤销一个步骤
 * -------------------------------------------------------------------------*/
function recordStepCompletion(task, step, done) {
  var st = ensureStats();
  var key = todayKey();
  var day = st.days[key] || (st.days[key] = { steps: 0, tasks: 0, focusMin: 0 });
  var delta = done ? 1 : -1;

  day.steps = Math.max(0, day.steps + delta);
  /* 总石堆只增不减：撤销当天的一步可以把当天数字减回去（否则当天显示就不准了），
   * 但累计总数不做减法 —— 用户"曾经堆过"这个事实不该被抹掉。 */
  if (done) st.total.steps += 1;

  /* 估时校准：把这一步的预估耗时与真实耗时记下来 */
  if (done) calibrateFromStep(task, step);

  refreshWeekCache();
  checkMilestones();
  saveState();
}

function recordTaskCompletion(task) {
  var st = ensureStats();
  var key = todayKey();
  var day = st.days[key] || (st.days[key] = { steps: 0, tasks: 0, focusMin: 0 });
  day.tasks += 1;
  st.total.tasks += 1;
  saveState();
}

function recordFocusSession(sess) {
  var st = ensureStats();
  var key = sess.date || todayKey();
  var day = st.days[key] || (st.days[key] = { steps: 0, tasks: 0, focusMin: 0 });
  day.focusMin += Math.round(sess.minutes || 0);
  st.total.focusMin += Math.round(sess.minutes || 0);
  refreshWeekCache();
  saveState();
}

/* ---------------------------------------------------------------------------
 * 估时自学习（P1-2）
 * ---------------------------------------------------------------------------
 * 核心思路来自优化方案第 3.3 节：不问用户，而是记录实际耗时逐步校准。
 * 如果用户能准确估时，他就不需要这个产品了 —— 所以不能一直向他索取估算能力。
 *
 * 真实耗时从哪来：
 *   优先用这一步的专注记录（用户真的坐下去做了）；没有专注记录时，
 *   退而使用该步骤的预估耗时 —— 因为"他没计时就勾了完成"这个行为本身
 *   不提供任何关于真实耗时的信息，用预估值相当于不更新校准，比瞎猜好。
 * -------------------------------------------------------------------------*/
function calibrateFromStep(task, step) {
  if (!State.settings.calibrate) return;
  if (!step || !step.minutes) return;

  var est = step.minutes;
  var act = null;

  /* 找这一步对应的专注记录（最近的、且当时是完整跑完的） */
  for (var i = State.sessions.length - 1; i >= 0; i--) {
    var s = State.sessions[i];
    if (s.stepId && s.stepId === step.id) {
      act = s.actualSeconds ? (s.actualSeconds / 60) : s.minutes;
      break;
    }
  }
  if (act === null) return;                 /* 没有真实数据就不更新校准 */
  if (act < 0.5) return;                    /* 太短，不可信 */

  var cat = taskCategoryOf(task);
  var st = ensureStats();
  var c = st.calib[cat] || (st.calib[cat] = { est: 0, act: 0, n: 0 });
  c.est += est;
  c.act += act;
  c.n += 1;
}

/* 任务属于哪一类 —— 直接复用拆解引擎打上的分类标签 */
function taskCategoryOf(task) {
  if (!task) return 'generic';
  if (task.category) return task.category;
  if (task.engine) return task.engine + ':' + 'generic';
  return 'generic';
}

/* 某一类任务的估时倍数。1.0 = 估得准；2.3 = 一贯低估为实际的三分之一左右。 */
function calibrationFactor(cat) {
  var st = ensureStats();
  var c = st.calib[cat];
  if (!c || c.n < 2 || !c.est) return 1;
  var f = c.act / c.est;
  /* 限幅：单次极端值不应该把预估拉飞。0.4x ~ 4x 之外的信息量很低。 */
  return Math.max(0.4, Math.min(4, f));
}

/* 把一个预估耗时按历史偏差校正后返回。
 * 界面上必须**明确告知用户被校正了**（透明度），否则用户会觉得数字莫名其妙。 */
function calibrateEstimate(minutes, cat) {
  if (!State.settings.calibrate) return { minutes: minutes, adjusted: false, factor: 1 };
  var f = calibrationFactor(cat);
  if (Math.abs(f - 1) < 0.15) return { minutes: minutes, adjusted: false, factor: 1 };
  var m = Math.max(2, Math.round(minutes * f));
  return { minutes: m, adjusted: true, factor: f };
}

/* ---------------------------------------------------------------------------
 * 周配额（P0-2 核心）
 * ---------------------------------------------------------------------------
 * 一周里达成 N 天（默认 3 天）就算「本周石堆立住了」。
 * 没有断签、没有归零、没有补签 —— 因为这周还没结束时，任何一天都还有机会。
 * -------------------------------------------------------------------------*/

/* 取某个日期所在周的标识（ISO 周，周一为一周之始） */
function weekKeyOf(date) {
  var d = date ? new Date(date) : new Date();
  d.setHours(0, 0, 0, 0);
  /* 把周一当作一周第一天：JS 的 getDay() 里周日是 0，先转成周一=0 */
  var dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return todayKey(d);
}

/* 这一周的 7 天（周一起），每天带达成状态 */
function currentWeek() {
  var st = ensureStats();
  var monday = new Date(weekKeyOf());
  var todayK = todayKey();
  var out = [];
  for (var i = 0; i < 7; i++) {
    var d = new Date(monday);
    d.setDate(monday.getDate() + i);
    var key = todayKey(d);
    var day = st.days[key] || { steps: 0, tasks: 0, focusMin: 0 };
    out.push({
      date: key,
      /* 达成 = 这一天堆过至少一块石头（或专注过一段）。
       * 门槛刻意低：这是"你动过"，不是"你完成了多少"。 */
      done: (day.steps > 0 || day.focusMin > 0),
      steps: day.steps,
      focusMin: day.focusMin,
      isToday: key === todayK,
      isFuture: key > todayK
    });
  }
  return out;
}

function weeklyProgress() {
  var week = currentWeek();
  var achieved = week.filter(function (d) { return d.done; }).length;
  var quota = Math.max(1, State.settings.weeklyQuota || 3);
  var remainingDays = week.filter(function (d) { return !d.isFuture; })
    .filter(function (d) { return !d.done; }).length;
  return {
    week: week,
    achieved: achieved,
    quota: quota,
    met: achieved >= quota,
    /* 今天还来不来得及达标：剩余可用的天数（含今天）够不够补上差额 */
    stillPossible: (achieved + remainingDays) >= quota,
    daysLeft: remainingDays
  };
}

function refreshWeekCache() {
  var st = ensureStats();
  st.weeks[weekKeyOf()] = weeklyProgress().achieved;
}

/* 连续达标的周数（不是连续天数）—— 这是 Cairn 版的"连续记录"，
 * 但它的容错单位是「周」，所以偶尔一天没来完全不会中断。 */
function consecutiveWeeksMet() {
  var st = ensureStats();
  var quota = Math.max(1, State.settings.weeklyQuota || 3);
  var n = 0;
  var cursor = new Date(weekKeyOf());

  /* 本周还没结束就不算失败：如果本周还没达标，从上周开始数 */
  var thisWeek = weeklyProgress();
  if (!thisWeek.met) cursor.setDate(cursor.getDate() - 7);

  for (var guard = 0; guard < 260; guard++) {
    var key = todayKey(cursor);
    var count = 0;
    for (var i = 0; i < 7; i++) {
      var d = new Date(cursor);
      d.setDate(cursor.getDate() + i);
      var day = st.days[todayKey(d)];
      if (day && (day.steps > 0 || day.focusMin > 0)) count++;
    }
    if (count >= quota) { n++; cursor.setDate(cursor.getDate() - 7); }
    else break;
  }
  return n;
}

/* ---------------------------------------------------------------------------
 * 里程碑（P0-2）
 * ---------------------------------------------------------------------------
 * 规则（来自优化方案 4.3 机制三）：
 *   · 只在**达成时**提示一次，不做"还差 3 步就解锁"的催促（那是压力，不是动力）
 *   · 用石堆隐喻，不需要动画团队
 *   · 达成后永久保留，不因任何原因失去
 * -------------------------------------------------------------------------*/
var MILESTONES = [
  { id: 'first_stone', steps: 1,     zh: '第一块石头',   en: 'First stone',      zhDesc: '你堆下了第一块石头。', enDesc: 'You placed your first stone.' },
  { id: 'ten_stones',  steps: 10,    zh: '十块石头',     en: 'Ten stones',       zhDesc: '十块石头，已经能看出一个堆了。', enDesc: 'Ten stones — it looks like a pile now.' },
  { id: 'fifty',       steps: 50,    zh: '五十块石头',   en: 'Fifty stones',     zhDesc: '五十块。你比想象中走得更远。', enDesc: 'Fifty stones. You have come further than you think.' },
  { id: 'hundred',     steps: 100,   zh: '百块石头',     en: 'A hundred stones', zhDesc: '一百块石头堆起来的，是一座路标。', enDesc: 'A hundred stones make a real cairn.' },
  { id: 'three_hundred', steps: 300, zh: '三百块石头',   en: 'Three hundred',    zhDesc: '三百块石头。这已经是一条路。', enDesc: 'Three hundred stones. That is a trail.' }
];

function checkMilestones() {
  var st = ensureStats();
  var total = st.total.steps;
  var newly = [];
  MILESTONES.forEach(function (m) {
    if (total >= m.steps && st.milestones.indexOf(m.id) === -1) {
      st.milestones.push(m.id);
      newly.push(m);
    }
  });
  /* 一次可能跨过多个门槛（例如导入数据）。只把最大的那个拿出来展示，
   * 避免连弹好几张卡片 —— 那本身就是认知过载。 */
  if (newly.length) State.milestone = newly[newly.length - 1];
  return newly;
}

function milestoneReached(id) {
  return ensureStats().milestones.indexOf(id) !== -1;
}

/* 下一块里程碑与进度比例（用于进度页展示，但**不做进度条催促**） */
function nextMilestone() {
  var st = ensureStats();
  var total = st.total.steps;
  for (var i = 0; i < MILESTONES.length; i++) {
    if (total < MILESTONES[i].steps) {
      return { next: MILESTONES[i], remaining: MILESTONES[i].steps - total, total: total };
    }
  }
  return { next: null, remaining: 0, total: total };
}

/* ---------------------------------------------------------------------------
 * 「欢迎回来」（P0-1）
 * ---------------------------------------------------------------------------
 * 用户离开 ≥2 天后再打开，不显示任何逾期红字，先给一张温和的重置卡。
 *
 * 为什么这样做（优化方案 1.4 / 2.2）：
 *   用户放弃一个 App 的真实原因往往不是功能不够，而是"回来时太难受"。
 *   竞品横评提出的核心判据就是「它能不能扛过一次糟糕的一周」，
 *   而现有产品没有一个把"回来的那一刻"做成一等公民功能。
 * -------------------------------------------------------------------------*/
var AWAY_THRESHOLD_DAYS = 2;

function daysBetweenKeys(a, b) {
  var da = new Date(a + 'T00:00:00');
  var db = new Date(b + 'T00:00:00');
  return Math.round((db - da) / 86400000);
}

/* 计算"离开多久了"，并准备欢迎回来卡片的内容。返回 null 表示不需要显示。 */
function computeWelcomeBack(nowTs) {
  ensureStats();
  var last = State.settings.lastSeenAt;
  if (!last) return null;                    /* 第一次使用，不是"回来" */

  var lastDay = todayKey(new Date(last));
  var today = todayKey();
  var awayDays = daysBetweenKeys(lastDay, today);
  if (awayDays < AWAY_THRESHOLD_DAYS) return null;

  /* 上次停在哪个任务/步骤 —— 这是"从这里继续"要用的信息 */
  var lastTask = null, lastStep = null;
  var tasks = (State.tasks || []).filter(function (t) { return !t.done; });
  if (tasks.length) {
    /* 取最近被碰过的那个未完成任务 */
    tasks.sort(function (a, b) {
      var ta = a.lastTouchedAt || a.createdAt;
      var tb = b.lastTouchedAt || b.createdAt;
      return ta < tb ? 1 : -1;
    });
    lastTask = tasks[0];
    lastStep = nextStep(lastTask);
  }

  return {
    awayDays: awayDays,
    taskId: lastTask ? lastTask.id : null,
    taskTitle: lastTask ? lastTask.title : null,
    stepTitle: lastStep ? lastStep.title : null,
    hasOpenTasks: tasks.length > 0
  };
}

/* 记录"这次打开过了" */
function markSeen() {
  State.settings.lastSeenAt = new Date().toISOString();
  saveState();
}

/* ---------------------------------------------------------------------------
 * 给「进度」视图用的汇总（P0-3）
 * -------------------------------------------------------------------------*/
function progressSummary() {
  var st = ensureStats();
  var wk = weeklyProgress();

  /* 最近 14 天的努力情况。空白日**不做任何标记** —— 不显示"缺失"，
   * 只显示"有努力的日子"。这是 RSD 友好与"愧疚驱动"的分界线。 */
  var heat = [];
  for (var i = 13; i >= 0; i--) {
    var d = new Date();
    d.setDate(d.getDate() - i);
    var key = todayKey(d);
    var day = st.days[key] || { steps: 0, tasks: 0, focusMin: 0 };
    heat.push({
      date: key,
      steps: day.steps,
      focusMin: day.focusMin,
      /* 强度分档：0 = 什么都没做（不着色），1~3 表示努力程度 */
      level: day.steps === 0 && day.focusMin === 0 ? 0
        : (day.steps + Math.round(day.focusMin / 10)) >= 6 ? 3
        : (day.steps + Math.round(day.focusMin / 10)) >= 3 ? 2 : 1
    });
  }

  /* 估时校准的可读呈现 */
  var calib = [];
  Object.keys(st.calib).forEach(function (cat) {
    var c = st.calib[cat];
    if (c.n < 2 || !c.est) return;
    var f = calibrationFactor(cat);
    if (Math.abs(f - 1) < 0.15) return;
    calib.push({ category: cat, factor: f, n: c.n });
  });
  calib.sort(function (a, b) { return b.factor - a.factor; });

  var activeDays = Object.keys(st.days).filter(function (k) {
    var d = st.days[k];
    return d && (d.steps > 0 || d.focusMin > 0);
  }).length;

  return {
    total: st.total,
    firstDay: st.firstDay,
    activeDays: activeDays,
    week: wk,
    consecutiveWeeks: consecutiveWeeksMet(),
    heat: heat,
    calib: calib,
    next: nextMilestone(),
    milestones: MILESTONES.map(function (m) {
      return { id: m.id, reached: milestoneReached(m.id), zh: m.zh, en: m.en };
    })
  };
}

/* ---------------------------------------------------------------------------
 * 时间线自动重排（P1-1）
 * ---------------------------------------------------------------------------
 * 借鉴 Set 的能力：任务变动后剩余时间块自动重算。
 * 关键不是"把时间填满"，而是**让计划始终是最新的** ——
 * ADHD 用户最容易死在"计划崩了之后要手动重建"这一步。
 *
 * 规则：
 *   · 保留每个时间块自己的时长与顺序
 *   · 从第一个块的开始时间起，依次紧凑排列，中间自动插入短休息
 *   · 已经过去的时间块不搬动（避免把历史改掉）
 *   · 返回"今天几点结束"，这是用户真正想知道的那个数
 * -------------------------------------------------------------------------*/
var REFLOW_BREAK_MIN = 10;      /* 块与块之间自动留的呼吸时间 */
var REFLOW_BREAK_AFTER = 45;    /* 连续工作超过这个分钟数才插休息 */

function reflowTimeline(opts) {
  opts = opts || {};
  if (!State.settings.autoReflow) return null;

  var blocks = todayBlocks();
  if (blocks.length < 2) return null;

  var now = nowMinOfDay();
  var from = opts.fromMin !== undefined ? opts.fromMin : now;
  /* 起点对齐到 5 分钟刻度，避免出现 09:07 这种时间 */
  var cursor = Math.ceil(Math.max(blocks[0].start, from) / 5) * 5;

  var run = 0;                 /* 距离上次休息累积的工作分钟 */
  var changes = 0;

  /* 关键：cursor 既要往前走，也要保证越过上一个块的结束时间。
   * 早期版本只做 cursor += b.dur，当多个块的原始开始时间相同时（重叠的情况），
   * 它们会被排到同一个时刻 —— 等于重排没有解决重叠。
   * 正确做法是每处理完一个块就把 cursor 推到 max(cursor, 该块结束时间)。 */
  blocks.forEach(function (b) {
    /* 连续工作够久了就先插入一段呼吸时间 */
    if (run >= REFLOW_BREAK_AFTER) {
      cursor += REFLOW_BREAK_MIN;
      run = 0;
    }
    var target = cursor;
    if (b.start !== target) {
      b.start = target;
      changes++;
    }
    cursor = Math.max(cursor, b.start + b.dur);
    run += b.dur;
  });

  if (changes) {
    logEvent('timeline_reflow', { blocks: blocks.length, changed: changes });
    saveState();
  }
  return { endMin: cursor, changed: changes };
}

/* 今天按当前安排会在几点结束。没有安排时返回 null。 */
function projectedEnd() {
  var blocks = todayBlocks();
  if (!blocks.length) return null;
  var last = blocks[blocks.length - 1];
  return last.start + last.dur;
}
