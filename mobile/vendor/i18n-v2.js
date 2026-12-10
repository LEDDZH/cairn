/* ============================================================================
 * Cairn · i18n-v2.js   （v2.0 新增词条）
 * ---------------------------------------------------------------------------
 * 所有 v2.0 新功能的文案。
 *
 * 为什么单独一个文件而不是往 i18n.js 里塞：
 *   i18n.js 已经 451 行，再加 100 多条会让"这次改了什么"变得难以审阅。
 *   单独成文件的好处是 v2 的所有文案集中在一处，中英对照一目了然，
 *   将来要做 v3 也能沿用同样的做法。
 *
 * 加载顺序：i18n.js 之后、任何视图之前。
 * ==========================================================================*/

(function () {
  var V2 = {
    zh: {
      /* --- 导航 --- */
      navProgress: '进度',

      /* --- 欢迎回来（P0-1） --- */
      wbTitle: '欢迎回来',
      wbAway: '你离开了 {n} 天。',
      wbAwayOne: '你离开了一天。',
      wbNoBlame: '不会扣你任何东西。',
      wbLastAt: '上次停在：{step}',
      wbLastTask: '上次那件事是「{task}」',
      wbNoTasks: '之前的事都收尾了。',
      wbContinue: '从这里继续',
      wbRepick: '重新挑一件',
      wbJustLook: '先随便看看',

      /* --- 周配额与石堆（P0-2） --- */
      weekTitle: '本周的石堆',
      weekMet: '本周已经立住了 ✓',
      weekNotYet: '还差 {n} 天（还有 {left} 天）',
      weekNoChance: '这周就到这儿。',
      weekQuotaHint: '一周动 {q} 天算立住。没有断签。',
      weekDays: '一二三四五六日',
      pileToday: '今天的石堆',
      pileWeek: '本周',
      pileTotal: '总石堆',
      pileTotalHint: '只增不减',
      pileSteps: '{n} 块石头',
      pileUnit: '块石头',
      pileEmpty: '还没有石头',
      consecutiveWeeks: '连续 {n} 周立住',
      consecutiveWeeksNone: '还没连成周',

      /* --- 里程碑 --- */
      msTitle: '里程碑',
      msFirstStone: '第一块石头',
      msTenStones: '十块石头',
      msFifty: '五十块石头',
      msHundred: '百块石头',
      msThreeHundred: '三百块石头',
      msCardTitle: '石堆又高了一点',
      msCardOne: '这是你的第 {n} 块石头。',
      msCardDesc: '每一块都还在。',
      msKeep: '收下',
      msShare: '做成图片',
      msShared: '已保存到下载文件夹',
      msNext: '还差 {n} 块',

      /* --- 进度视图（P0-3） --- */
      progressTitle: '我的进度',
      progressSub: '只记堆了多少。',
      progressTotalSteps: '累计堆下的石头',
      progressTotalTasks: '完成的事',
      progressFocusMin: '专注分钟',
      progressActiveDays: '有努力的日子',
      progressHeat: '最近两周',
      progressCalib: '估时习惯',
      progressCalibLine: '「{cat}」通常花 {f} 倍时间。',
      progressCalibDone: '已自动调整。',
      progressCalibNone: '再用一阵，这里会告诉你哪类事情容易低估。',
      progressCalibOff: '自动校正已在设置里关闭。',
      progressSince: '从 {date} 开始',
      progressEmpty: '完成第一个步骤后，这里就会长出来。',

      /* --- 首次使用引导（P0-4） --- */
      obSkip: '跳过',
      obNext: '下一步',
      obStart: '开始用',
      ob1Title: '如果你知道该做什么，但就是开始不了',
      ob1Body: '只做一件事：把大任务拆成你现在就能动手的一小块。',
      ob1Foot: '不打卡、不断签、不扣分。',
      ob2Title: '它是这样工作的',
      ob2Body: '输入一件大事 → 它拆成 15 分钟以内的小步骤 → 屏幕上只给你看当前这一步。',
      ob2Foot: '数据只存在本机，不上传。',
      ob3Title: '先试一件真实的事',
      ob3Body: '写一件你不想做、但要做的事。不用写清楚。',
      ob3Placeholder: '例如：写实习报告、给导师发邮件、收拾房间…',
      ob3Button: '拆成小事',
      ob3DoneTitle: '这就是你的第一步',
      ob3DoneBody: '剩下的步骤和进度，它都替你记着。',
      ob3Go: '去堆第一块石头',

      /* --- 估时自学习（P1-2） --- */
      estAdjusted: '已按你的习惯调整为 {m} 分钟',
      estAdjustedShort: '自动调整',
      estOriginal: '你填的是 {n} 分钟',

      /* --- 时间线自动重排（P1-1） --- */
      projEnd: '今天 {time} 结束',
      projEndNone: '今天还没有安排',
      projOver: '今天要到 {time} 结束',
      reflowDone: '时间已重排',
      reflowHint: '任务变动后自动接上',
      autoReflow: '时间线自动重排',
      autoReflowHint: '关掉后时间块不动。',

      /* --- 设置新增 --- */
      settingsQuota: '每周目标天数',
      settingsQuotaHint: '一周动几天算达标。',
      settingsCalibrate: '按历史习惯自动校正预估耗时',
      settingsCalibrateHint: '会记住你的实际耗时。',
      settingsOnboarding: '重新看一次新手引导',
      settingsResetStats: '只清空统计数据',
      settingsResetStatsHint: '任务保留。',
      settingsResetStatsConfirm: '确定清空累计统计吗？任务和时间块会保留。',

      /* --- 通用 --- */
      v2Badge: '新',
      backToTop: '回到顶部',

      /* --- PWA / 手机安装（v2.1） --- */
      pwaSection: '装到手机',
      pwaExplain: '断网也能用。',
      pwaInstallBtn: '安装到桌面',
      pwaHowTo: '怎么装到桌面',
      pwaInstallTitle: '把 Cairn 装到手机桌面',
      pwaNotInstalled: '未安装',
      pwaInstalledShort: '已安装',
      pwaInstalledHint: '从桌面图标打开就行。',
      pwaUnavailableHint: '此环境不支持。',
      pwaInstalled: '已装到桌面',
      pwaAlreadyInstalled: '已经装好了',
      pwaInstallLater: '好，以后想装的时候在设置里找',
      /* 步骤用 | 分隔，代码里会拆成有序列表 */
      pwaIosSteps: '用 Safari 打开这个网址（微信里打开的不行，要先点「…」→「在浏览器中打开」）|点底部中间的「分享」按钮|往下滑，选「添加到主屏幕」|右上角点「添加」|桌面上就有图标了',
      pwaAndroidSteps: '用 Chrome 打开这个网址|点右上角三个点|选「安装应用」|确认安装|桌面上就有图标了',
      pwaDesktopSteps: '用 Chrome 或 Edge 打开这个网址|点地址栏右侧的安装图标|确认|以后从桌面直接打开',
      pwaDemoHint: '想立刻看完整效果：设置 → 载入演示数据。'
    },

    en: {
      navProgress: 'Progress',

      wbTitle: 'Welcome back',
      wbAway: 'You were away for {n} days.',
      wbAwayOne: 'You were away for a day.',
      wbNoBlame: 'Nothing is taken away.',
      wbLastAt: 'You stopped at: {step}',
      wbLastTask: 'The last thing was "{task}"',
      wbNoTasks: 'Everything before is wrapped up.',
      wbContinue: 'Continue here',
      wbRepick: 'Pick something else',
      wbJustLook: 'Just look around',

      weekTitle: "This week's pile",
      weekMet: 'This week is standing ✓',
      weekNotYet: '{n} more day(s) — {left} left',
      weekNoChance: "That's it for this week.",
      weekQuotaHint: 'Move on {q} days and the week counts. No streaks to break.',
      weekDays: 'M T W T F S S',
      pileToday: "Today's pile",
      pileWeek: 'This week',
      pileTotal: 'Total pile',
      pileTotalHint: 'only grows',
      pileSteps: '{n} stones',
      pileUnit: 'stones',
      pileEmpty: 'No stones yet',
      consecutiveWeeks: '{n} weeks standing in a row',
      consecutiveWeeksNone: 'No full weeks yet',

      msTitle: 'Milestones',
      msFirstStone: 'First stone',
      msTenStones: 'Ten stones',
      msFifty: 'Fifty stones',
      msHundred: 'A hundred stones',
      msThreeHundred: 'Three hundred stones',
      msCardTitle: 'The pile grew',
      msCardOne: 'That is stone number {n}.',
      msCardDesc: 'Every stone is still there.',
      msKeep: 'Keep it',
      msShare: 'Save as image',
      msShared: 'Saved to your downloads folder',
      msNext: '{n} more to the next marker',

      progressTitle: 'My progress',
      progressSub: 'Counts what you piled.',
      progressTotalSteps: 'Stones placed',
      progressTotalTasks: 'Things finished',
      progressFocusMin: 'Focus minutes',
      progressActiveDays: 'Days with effort',
      progressHeat: 'Last two weeks',
      progressCalib: 'Your estimate habit',
      progressCalibLine: '"{cat}" takes about {f}× your estimate.',
      progressCalibDone: 'Adjusted automatically.',
      progressCalibNone: 'A bit more use and this will show where you underestimate.',
      progressCalibOff: 'Auto-correction is off in settings.',
      progressSince: 'Since {date}',
      progressEmpty: 'Finish your first step and this starts growing.',

      obSkip: 'Skip',
      obNext: 'Next',
      obStart: 'Start',
      ob1Title: 'If you know what to do but cannot start',
      ob1Body: 'It does one thing: turn a big task into the next small piece you can start now.',
      ob1Foot: 'No streaks. No penalties. No losing anything.',
      ob2Title: 'How it works',
      ob2Body: 'Type one big thing → it breaks into steps under 15 minutes → the screen shows you only the current one.',
      ob2Foot: 'Your data stays on this device.',
      ob3Title: 'Try one real thing',
      ob3Body: 'Write something you do not want to do but need to do. It need not be clear.',
      ob3Placeholder: 'e.g. write an internship report, email my advisor, tidy the room…',
      ob3Button: 'Break it down',
      ob3DoneTitle: 'This is your first step',
      ob3DoneBody: 'It remembers the rest of the steps and how far you got.',
      ob3Go: 'Place the first stone',

      estAdjusted: 'Adjusted to {m} min based on your history',
      estAdjustedShort: 'auto-adjusted',
      estOriginal: 'you entered {n} min',

      projEnd: 'Your day ends {time}',
      projEndNone: 'Nothing scheduled today',
      projOver: 'Your day ends at {time}',
      reflowDone: 'Timeline reflowed',
      reflowHint: 'Blocks reconnect when things change',
      autoReflow: 'Auto-reflow the timeline',
      autoReflowHint: 'Off: blocks stay put.',

      settingsQuota: 'Target days per week',
      settingsQuotaHint: 'How many days count as a full week.',
      settingsCalibrate: 'Correct estimates from your history',
      settingsCalibrateHint: 'It remembers your real timings.',
      settingsOnboarding: 'Watch the intro again',
      settingsResetStats: 'Clear statistics only',
      settingsResetStatsHint: 'Keeps tasks.',
      settingsResetStatsConfirm: 'Clear all accumulated statistics? Tasks and blocks are kept.',

      v2Badge: 'new',
      backToTop: 'Back to top',

      /* --- PWA / mobile install (v2.1) --- */
      pwaSection: 'Install on phone',
      pwaExplain: 'Works offline.',
      pwaInstallBtn: 'Install to home screen',
      pwaHowTo: 'How to install',
      pwaInstallTitle: 'Install Cairn on your phone',
      pwaNotInstalled: 'Not installed',
      pwaInstalledShort: 'Installed',
      pwaInstalledHint: 'Open it from your home screen.',
      pwaUnavailableHint: 'Not available here.',
      pwaInstalled: 'Installed to home screen',
      pwaAlreadyInstalled: 'Already installed',
      pwaInstallLater: 'Fine — you can find this in Settings later',
      pwaIosSteps: 'Open this address in Safari (inside WeChat, tap "…" → "Open in browser")|Tap the Share button|Scroll down and choose "Add to Home Screen"|Tap "Add"|The icon is on your home screen now',
      pwaAndroidSteps: 'Open this address in Chrome|Tap the three-dot menu|Choose "Install app"|Confirm|The icon is on your home screen now',
      pwaDesktopSteps: 'Open this address in Chrome or Edge|Click the install icon in the address bar|Confirm|Launch it from your desktop from now on',
      pwaDemoHint: 'To see the full UI: Settings → Load demo data.'
    }
  };

  /* 合并进主词条表。用 Object.assign 而不是直接覆盖整个对象，
   * 这样 i18n.js 里的原有词条一个都不会丢。 */
  if (typeof I18N === 'undefined') {
    console.error('i18n-v2.js 必须在 i18n.js 之后加载');
    return;
  }
  Object.keys(V2).forEach(function (lang) {
    I18N[lang] = Object.assign(I18N[lang] || {}, V2[lang]);
  });
})();
