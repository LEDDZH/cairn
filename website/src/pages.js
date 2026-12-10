'use strict';
(() => {
const C = Cairn;
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const go = (path, text, classes='button') => '<a class="'+classes+'" href="#/'+path+'">'+text+'</a>';
const pic = (file, alt='', classes='') => '<img class="'+classes+'" src="assets/'+file+'" alt="'+alt+'" decoding="async">';
const marker = text => '<span class="label">'+text+'</span>';
const para = text => '<p>'+text+'</p>';
const section = (n,title,body) => '<section class="stage" id="stage-'+n+'" aria-labelledby="heading-'+n+'"><header class="stage-heading">'+marker('STAGE 0'+n)+'<h2 id="heading-'+n+'" tabindex="-1">'+title+'</h2></header>'+body+'</section>';
const stages = names => '<nav class="stage-nav" aria-label="内容分区">'+names.map((name,i)=>'<a href="#/'+C.route+'/'+(i+1)+'">'+String(i+1).padStart(2,'0')+' / '+name+'</a>').join('')+'</nav>';
const chapter = (title,en,desc,names,body) => '<div class="detail-bar">'+go('lobby','← 返回大厅','back')+'</div><header class="detail-hero">'+'<h1 tabindex="-1">'+title+'</h1>'+para(desc)+'</header>'+stages(names)+body;
const cardCover = ({id}) => {
  if(id==='understand') return '<div class="cover cover-type"><span>ADHD<br>IN REAL<br>LIFE.</span><i aria-hidden="true">+</i></div>';
  if(id==='experience') return '<div class="cover cover-app">'+pic('app-now.png','Cairn 当前页运行截图')+'</div>';
  if(id==='circle') return '<div class="cover cover-circle"><span>我想听听你的经历。</span><span>我也有过这样的时刻。</span><span aria-hidden="true">●</span></div>';
  return '<div class="cover">'+pic('notebook.jpg','石墨布面笔记本概念样品')+'</div>';
};
function gallery(items,tip='体验画廊'){
 return '<div class="gallery" data-gallery><div class="gallery-controls"><span class="gallery-count label" aria-live="polite">01 / '+('0'+items.length).slice(-2)+'</span><div><button type="button" class="square" data-gallery-move="-1" aria-label="上一张">←</button> <button type="button" class="square" data-gallery-move="1" aria-label="下一张">→</button></div></div><div class="track" tabindex="0" role="region" aria-label="'+tip+'">'+items.join('')+'</div></div>';
}
function lobby(){
 return '<div class="feature-hero"><div class="hero-copy">'+''+'<h1 tabindex="-1">Small steps<br>go far<span>.</span></h1><p>把大任务，拆成下一小块。</p><p class="hero-note">Cairn 是一款为 ADHD 日常设计的任务工具。开始、暂停，再回来。每一步都算数。</p>'+go('experience','体验 Cairn <span aria-hidden="true">↗</span>','button primary')+' '+go('about','关于 Cairn ↗','back')+'</div><figure class="hero-photo">'+pic('cairn-stack.jpg','三块深色天然岩石稳稳叠成山径路标')+'<figcaption>FIG. 01 <span>CAIRN / 山径路标</span></figcaption></figure></div>'+
 '<section class="lobby-community"><div>'+''+'<h2>You are <em>not alone.</em></h2><p>有些事情很难解释，但总有人能够理解。</p></div>'+go('library','读 ADHD 生活故事 ↗','button primary')+'</section><section class="lobby-content" aria-labelledby="experiences"><div class="section-row"><div><h2 id="experiences">Cairn Experiences</h2></div></div>'+
 gallery(C.chapters.map(x=>'<article class="gallery-card"><div class="card-top">'+go(x.id,'查看详情 ↗','mini-link')+'</div><a class="cover-link" href="#/'+x.id+'" aria-label="'+x.title+'">'+cardCover(x)+'</a><div class="card-body">'+'<h3>'+x.title+'</h3>'+para(x.desc)+'</div></article>'))+
 '</section><section class="lobby-content principles"><div class="section-row"><div><h2>走自己的节奏。</h2></div>'+go('story','品牌故事 ↗','back')+'</div><div class="principle-grid">'+C.principles.map(([en,zh,desc])=>'<div>'+marker(en)+'<h3>'+zh+'</h3>'+para(desc)+'</div>').join('')+'</div></section>';
}
function understand(){
 return chapter('认识 ADHD','UNDERSTAND ADHD','注意力、行动与日常节奏，可以有不同的样子。',['生活情境','数据与研究','延伸阅读'],
 section(1,'从一个熟悉的时刻开始','<p>以下为综合性虚构情境。每个人的体验各不相同。</p><div class="scene-lead"><div>'+marker('走神之后')+'<h3>'+C.scenes[4][0]+'</h3><p>'+C.scenes[4][1]+'</p>'+go('library/read/open-office','读一篇相关生活故事 ↗','button primary')+go('circle/category/work','看看同路人的留言 ↗','back')+'</div><figure>'+pic('cairn-stack.jpg','山径石堆')+'<figcaption>Cairn 山径路标 · 概念图</figcaption></figure></div><div class="scene-lines">'+C.scenes.filter((_,i)=>i!==4).map(([title,body])=>'<details><summary>'+title+'</summary><p>'+body+'</p></details>').join('')+'</div>'+go('circle/1','按生活情境找故事 ↗','back'))+
 section(2,'数据和它的含义','<div class="stat-grid">'+C.stats.map(([value,title,body,url,label])=>'<article class="stat"><strong>'+value+'</strong><h3>'+title+'</h3>'+para(body)+'<a class="source" href="'+url+'" target="_blank" rel="noopener">'+label+' ↗</a></article>').join('')+'</div>'+para('这两项研究分别统计儿童曾经获诊和成人当时有诊断的数据，不能放在同一时间序列里比较，也不能推及全球。'))+
 section(3,'继续了解','<p>ADHD 是一种神经发育障碍，相关表现包括注意、活动水平与冲动控制等方面。<a class="source" href="https://www.nimh.nih.gov/health/topics/attention-deficit-hyperactivity-disorder-adhd" target="_blank" rel="noopener">NIMH 资料 ↗</a></p><p><a class="source" href="https://www.cdc.gov/adhd/data/" target="_blank" rel="noopener">CDC 儿童 ADHD 数据 ↗</a></p><p class="notice">内容用于教育与信息参考，不能用于自我诊断，也不替代专业诊断或医疗建议。</p>'));
}
function experience(){
 return chapter('体验 Cairn','THE CAIRN EXPERIENCE','把复杂的任务拆开，看看现在能做哪一步。',['产品理念','四个界面','石头精灵'],
 section(1,'行动从下一步开始','<div class="reading"><p>大任务常常把目标、选择和动作挤在一起。Cairn 先把这些分开，让你只处理眼前能做的事。</p><p>你可以暂停计时，回来再继续。完成一个步骤，进度就留下一块石头。</p></div><a class="button primary" href="../mobile/" target="_blank" rel="noopener noreferrer">打开 Cairn 手机版 ↗</a>')+
 section(2,'从当前到进度','<div class="tab-list" role="tablist" aria-label="Cairn 软件页面">'+C.features.map(([key,label],i)=>'<button class="tab" type="button" id="feature-'+key+'" data-feature="'+key+'" role="tab" aria-controls="feature-panel" aria-selected="'+(i===0)+'" tabindex="'+(i===0?0:-1)+'">'+label+'</button>').join('')+'</div><div id="feature-panel" role="tabpanel" aria-labelledby="feature-now" tabindex="0">'+feature('now',false)+'</div>')+
 section(3,'Stone Companion','<div class="studio"><div class="studio-stage" data-studio data-safe-zone><button type="button" class="stone-button studio-stone" aria-label="与 B V2 石头精灵互动" data-studio-stone><span data-stone-art></span></button><p class="studio-caption" role="status"></p></div><div class="studio-controls"><p>点一碰这块小石头，看看它怎样观察、庆祝，或者安静坐一会儿。</p><div class="control-row"><button type="button" class="button" data-motion="curious">好奇 <small>Curious</small></button><button type="button" class="button" data-motion="happy">庆祝 <small>Celebrate</small></button><button type="button" class="button" data-motion="rest">休息 <small>Rest</small></button></div><p class="studio-status" role="status" hidden></p><details class="studio-more"><summary>探索视角与夜间背景</summary><div class="angle-list" aria-label="角色视角">'+[-90,-45,0,45,90].map(x=>'<button type="button" class="tab" data-angle="'+x+'" aria-pressed="'+(x===0)+'">'+x+'°</button>').join('')+'</div><button type="button" class="button" data-studio-theme aria-pressed="false">切换夜间背景</button></details></div></div>'));
}
function feature(key,dark){
 const [id,label,desc]=C.features.find(f=>f[0]===key);
 return '<figure class="app-view">'+pic('app-'+id+(dark&&id==='focus'?'-dark':'')+'.png','Cairn 手机版'+label+'页截图')+'<figcaption>'+desc+(key==='focus'?' <button type="button" class="mini-link" data-feature-theme aria-pressed="'+dark+'">切换专注主题</button>':'')+'</figcaption></figure>';
}
function conceptCard({title,image,width,height,alt,description,type='品牌周边概念'}){
 return '<article class="object-concept"><div class="object-concept-image"><img src="assets/'+esc(image)+'" width="'+width+'" height="'+height+'" loading="lazy" decoding="async" alt="'+esc(alt)+'"></div>'+
 '<div class="object-concept-copy"><p class="object-concept-type">'+esc(type)+'</p><h3>'+esc(title)+'</h3><p>'+esc(description)+'</p></div></article>';
}
function objects(){
 return chapter('品牌周边','CAIRN OBJECTS','从桌面到随身，看看 Cairn 的周边设计。',['浏览小物','设计思路','本地收藏'],
 section(1,'留在手边的小物','<div class="object-concepts">'+C.objectConcepts.map(conceptCard).join('')+'</div><h3>更多周边概念</h3><figure class="collection-hero">'+pic('collection.jpg','Cairn 概念周边系列：布面笔记本、任务卡、石头物件与计时器')+'<figcaption>小步系列 · 概念设计</figcaption></figure>'+gallery(C.objects.map(([id,,title,desc])=>'<article class="gallery-card"><div class="card-top">'+go('objects/item/'+id,'查看详情 ↗','mini-link')+'</div><a class="cover cover-link" href="#/objects/item/'+id+'" aria-label="'+title+'">'+pic(id+'.jpg',title+'概念图')+'</a><div class="card-body"><h3>'+title+'</h3>'+para(desc)+'</div></article>'),'周边概念画廊'))+
 section(2,'让下一步随手可及','<div class="reading"><p>在暖纸上写下一步，把常用的小物留在手边。</p><p>周边仍处于概念阶段，暂不销售。</p></div>')+
 section(3,'你的本地收藏','<div class="reading" id="favorites">'+(C.data.favorites.map(id=>{const o=C.objects.find(x=>x[0]===id);return o?para(go('objects/item/'+id,o[2],'source')):'';}).join('')||para('在「更多周边概念」的详情页收藏后，可在这里查看。'))+'</div>'));
}
function object(id){
 const item=C.objects.find(o=>o[0]===id);
 if(!item)return missing('没找到这件周边。','objects');
 const [,en,title,desc,details,use]=item;
 const saved=C.data.favorites.includes(id);
 return '<div class="detail-bar">'+go('objects/1','← 返回周边','back')+marker(en)+'</div><article class="object-detail"><figure>'+pic(id+'.jpg',title+'概念效果图')+'<figcaption>CONCEPT DESIGN</figcaption></figure><div><h1 tabindex="-1">'+title+'</h1>'+para(desc)+'<h2>设计细节</h2>'+para(details)+'<h2>使用场景</h2>'+para(use)+'<button class="button primary" type="button" data-favorite aria-pressed="'+saved+'">'+(saved?'移出本地收藏':'加入本地收藏')+'</button><p class="favorite-status" role="status"></p></div></article>';
}
function story(){
 return chapter('为什么叫 Cairn','OUR STORY','山路上的石堆，提醒后来的人这里还有路。',['认识','开始','回来'],
 section(1,'认识自己的困难','<div class="story-split"><div><p>一件事看起来太大、被打断后接不上，或到了休息时间还觉得自己做得不够。Cairn 从这些日常时刻出发，试着让下一步更清楚。</p>'+go('circle','听听同路人的经历 ↗','back')+'</div>'+pic('mark.svg','Cairn 标志：静坐人物与石座')+'</div>')+
 section(2,'开始一小步','<div class="step-story">'+pic('mark.svg','Cairn 标志：静坐人物与石座')+'<div><p>Cairn 得名于山路上的石堆。Cairn 标志里的静坐人物与石座，提醒我们可以先停一停，再想下一步。</p>'+go('experience','看看这一步怎样完成 ↗','back')+'</div></div>')+
 section(3,'允许自己回来','<div class="return-story"><div><blockquote>You can always return.</blockquote><p>石头伙伴可以回应，也可以安静地等。暂停后，已经完成的步骤还在。</p></div>'+pic('stone.svg','Cairn B V2 石头精灵在等待')+'</div>'));
}
function missing(message='这个页面暂时不可用。',path='lobby'){
 return '<div class="sub-detail"><h1 tabindex="-1">'+message+'</h1>'+go(path,'返回 ↗','button')+'</div>';
}
function about(){return chapter('关于 Cairn','ABOUT CAIRN','把大任务，拆成下一小块。',['产品','为何关注 ADHD','我们的原则'],section(1,'一个可以重新开始的任务工具','<div class=\"reading\"><p>Cairn 把复杂任务分成小步骤。当前页留下一件可做的事，专注可以暂停，进度用石堆留下痕迹。</p></div>'+go('experience','体验 Cairn ↗','button primary'))+section(2,'从生活中看见困难','<div class=\"reading\"><p>想开始却没能行动、被打断后找不回步骤、任务太多时难以选择。Cairn 围绕这些实际体验设计。</p></div>'+go('understand','认识 ADHD ↗','button'))+section(3,'允许自己用小步前进','<div class=\"principle-grid\">'+C.principles.map(([en,zh,desc])=>'<div>'+marker(en)+'<h3>'+zh+'</h3>'+para(desc)+'</div>').join('')+'</div>'+go('story','了解品牌故事 ↗','back')));}
C.pages={lobby,about,understand,experience,objects,story,missing};
C.inner={object,feature};
C.esc=esc;
})();
