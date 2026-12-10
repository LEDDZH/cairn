'use strict';
window.Cairn = {};
Cairn.nav = [
 ['lobby','Lobby','大厅'],['understand','Understand','认识 ADHD'],['experience','Experience','体验 Cairn'],
 ['library','Stories','生活故事'],['circle','Circle','同路人'],['objects','Objects','品牌周边'],['story','Our story','品牌故事']
];
Cairn.chapters = [
 {id:'understand',no:'01',en:'UNDERSTAND',title:'认识 ADHD',desc:'从日常生活与研究中认识 ADHD。'},
 {id:'experience',no:'02',en:'EXPERIENCE',title:'体验 Cairn',desc:'拆解一项任务，试着完成第一步。'},
 {id:'circle',no:'03',en:'CIRCLE',title:'同路人',desc:'读读示例留言，或在本机试着分享。'},
 {id:'objects',no:'04',en:'OBJECTS',title:'品牌周边',desc:'看看围绕「下一小步」设计的日常小物。'}
];
Cairn.principles = [
 ['START SMALL','只看下一小步','先做眼前能做的一小步。'],
 ['PAUSE FREELY','随时停一停','累了就暂停，准备好再继续。'],
 ['RETURN ANYTIME','回来就好','停下来没关系，想继续时再回来。'],
 ['EVERY STEP COUNTS','这一步也算数','每一点进展，都值得记下来。']
];
Cairn.scenes = [
 ['明明有时间，却迟迟没开始','打开文档后盯着空白页。知道要交报告，还是说不清现在该先做什么。'],
 ['事情太多，找不到开头','桌上有三张便签，手机里还有一份清单。每件事都重要，结果哪一件也没动。'],
 ['从一件事跳到另一件','回一条消息，顺手查个词，再去开一个新页面。原来的任务已经找不到了。'],
 ['以为只过了十分钟','出门前想整理一下桌面。再看时间，公交车已经快到了。'],
 ['被打断之后接不上','离开座位接了一个电话。回来只记得自己刚才在忙，却忘了下一步。'],
 ['投入时忘了别的安排','做图做得入神，直到天黑才发现还没吃晚饭。'],
 ['小事也有很多步骤','只是想去退个包裹，却要找盒子、核对地址、打印单子，再挑时间出门。']
];
Cairn.stats = [
 ['11.4%','曾获诊断的美国儿童','2022 年美国全国儿童健康调查。3–17 岁，由家长报告曾经获诊 ADHD，估计约 710 万人。','https://pmc.ncbi.nlm.nih.gov/articles/PMC11334226/','2022 NSCH 原始研究'],
 ['6.0%','当时有诊断的美国成人','2023 年 10–11 月美国国家卫生统计中心快速调查。美国 18 岁及以上成人自报当时有 ADHD 诊断，估计约 1,550 万人。','https://www.cdc.gov/mmwr/volumes/73/wr/mm7340a1.htm','CDC MMWR 成人调查']
];
Cairn.features = [
 ['now','当前','先找到今天可以做的一小步。打开当前页，就能回到下一步。'],
 ['tasks','任务','将大任务拆解成清楚的步骤，按进展查看或继续。'],
 ['focus','专注','开始一段专注，需要时暂停，回来时接着进行。'],
 ['progress','进度','用石堆与近期趋势，看见已经做过的小事。']
];
Cairn.objects = [
 ['notebook','STONE NOTEBOOK','下一步笔记本','留一行给接下来要做的事。','石墨色布面封皮，内页留出「现在」与「回来之后」两处书写位置。','开工前写下一件足够小的事。'],
 ['cards','FOCUS CARDS','专注行动卡','把一件大事拆在桌面上。','米白厚卡与清楚的书写线，留出可调整顺序的卡片。','将当前一步摆在手边，其他卡片暂时收起。'],
 ['stone','DESK OBJECT','桌面路标','留在手边的一块石头。','天然矿物触感的宽底桌面物件，表面保留没有抛光的颗粒。','用作书镇，或放在桌角作为回到当下的提示。'],
 ['timer','DAILY TOOLS','视觉计时器','看看这段时间还剩多少。','概念转盘用形状和明暗表达剩余时间。','阅读、收拾桌面或短暂休息时使用。'],
 ['collection','CAIRN COLLECTION','小步系列','把几件常用的小物收在一起。','包含概念笔记本、行动卡与桌面物件，统一采用暖纸与石墨色。','在要留出一点空间的日子，把最需要的物件取出来。']
];
Cairn.objectConcepts = [
 {title:'木质造型积木',image:'wood-figures.png',width:800,height:800,alt:'多组棱角木块拼成人物姿态，右上角为 MAO·DUO 水印',description:'用不同形状的木块拼出人物姿态，换个摆法，造型也会跟着变。',type:'外部灵感参考 · MAO·DUO'},
 {title:'木质平衡摆件',image:'wood-balance.png',width:1200,height:1200,alt:'深浅不同的木块向上叠成一座平衡摆件，右上角为 MAO·DUO 水印',description:'把不同形状的木块一块块叠起来，试着找到能稳住的位置。',type:'外部灵感参考 · MAO·DUO'},
 {title:'Cairn 随身触感石',image:'pocket-stone.png',width:1312,height:1792,alt:'四枚不同纹理的石头分别放在 Cairn 品牌卡片上',description:'将触感石与 Cairn 卡片搭配，做成可以带在身边的小物概念。'}
];
Cairn.captions = ['慢慢来，不着急。','我在这儿陪你。','这一步也算数。'];
