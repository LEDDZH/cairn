'use strict';
(() => {
 const C=Cairn, identity='原创综合虚构案例，并非真实用户投稿，不对应某一个具体人物。';
 const all=()=>[...C.originals,...C.readings];
 const label=e=>e.url?'公开经历选读':'原创虚构故事';
 const balancedTitle=text=>{
   const tail=text.match(/[\p{Script=Han}]{2,3}[，。！？：；、）】」』》]*$/u);
   if(!tail)return C.esc(text);
   return C.esc(text.slice(0,tail.index))+'<span class="title-tail">'+C.esc(tail[0])+'</span>';
 };
 const anchor=(e,text)=>'<a href="#/library/read/'+e.id+'">'+balancedTitle(text)+'</a>';
 const key='cairn.quiet-arcade.w14.reading';
 let state={topic:'',y:0,opened:'',articles:{}};
 try{const saved=JSON.parse(sessionStorage.getItem(key));if(saved&&saved.articles)state=saved;}catch{}
 function save(){try{sessionStorage.setItem(key,JSON.stringify(state));}catch{}}
 function rows(items){
   return items.length?items.map(e=>'<article class="library-row"><p>'+label(e)+'</p><h3>'+anchor(e,e.title)+'</h3><p>'+e.tags.map(t=>C.libraryTopics[t]).slice(0,3).join(' · ')+'</p></article>').join(''):'<p>这个主题下暂时没有故事。</p>';
 }
 const select=entries=>entries.filter(e=>state.topic===''||e.tags.includes(Number(state.topic)));
 function home(){
   const e=C.originals[0],read=select(C.readings),original=select(C.originals);
   return '<div class="library"><header class="library-hero"><div><h1 tabindex="-1">ADHD <span>生活故事</span></h1><div class="control-row"><button type="button" data-public-start class="button primary">看公开经历选读 ↓</button><a class="back" href="#/circle">同路人短分享 ↗</a></div></div><figure><img src="assets/stone.svg" alt="B V2 石头精灵"></figure></header>'+
   '<section class="library-index"><div class="library-index-head"><h2>按生活主题阅读</h2><label>生活主题 <select data-library-topic><option value="">全部</option>'+C.libraryTopics.map((name,i)=>'<option value="'+i+'"'+(String(i)===state.topic?' selected':'')+'>'+name+'</option>').join('')+'</select></label></div><p class="library-count" role="status">'+(read.length+original.length)+' 篇阅读</p>'+
   '<section><h3 class="library-group" data-public-heading tabindex="-1">公开经历选读</h3><div data-reading-rows>'+rows(read)+'</div></section></section>'+
   '<section class="library-feature"><div class="cover-quiet" aria-hidden="true"><span>Clay<br>after dark.</span></div><div><p class="library-kicker">精选 · 原创虚构故事</p><h2>'+anchor(e,e.title)+'</h2><p>'+balancedTitle(e.deck)+'</p><a class="button primary" href="#/library/read/'+e.id+'">读完整故事 ↗</a></div></section>'+
   '<section class="library-index"><section><h3 class="library-group">Cairn 原创故事</h3><div data-original-rows>'+rows(original)+'</div></section>'+
   '<section class="library-invite"><h2>同路人短分享</h2><div class="control-row"><a href="#/circle" class="button">看看留言</a><a href="#/circle/share" class="button primary">分享我的经历 ↗</a></div></section></section></div>';
 }
 const headings={clay:['一炉杯子','晚到的人'],laundry:['谁先想起来','把那串事写下来'],'quiet-room':['课后的纸','换一间教室'],name:['一格空白','从椅子说起']};
 const bodyParagraph=p=>{
   const chars=[...p],split=chars.length-5;
   return '<p>'+C.esc(chars.slice(0,split).join(''))+'<span class="reader-tail">'+C.esc(chars.slice(split).join(''))+'</span></p>';
 };
 function read(id){
   const e=all().find(x=>x.id===id);
   if(!e)return C.pages.missing('没有找到这篇故事。','library');
   const related=all().filter(x=>x.id!==id).sort((a,b)=>b.tags.filter(t=>e.tags.includes(t)).length-a.tags.filter(t=>e.tags.includes(t)).length).slice(0,2);
   const shorts=e.shorts.map(id=>C.storyExamples.find(p=>p.id===id));
   const copy=e.url?[
     '<p class="library-kicker">公开经历选读 · Cairn 中文导读</p>',
     '<p class="reader-meta">'+e.type+' · '+e.author+' · '+e.publisher+(e.date?' · '+e.date:' · 原站未标明发表日期')+'</p>'
   ]:['<p class="library-kicker">原创虚构故事</p>','<p class="reader-meta">'+identity+'</p>'];
   return '<div class="library"><div class="library-return"><a class="back" href="#/library">← 返回故事馆</a></div><article class="reader" data-reading-id="'+e.id+'"><header class="reader-title">'+copy[0]+'<h1 tabindex="-1">'+balancedTitle(e.title)+'</h1>'+(e.deck?'<p class="reader-deck">'+balancedTitle(e.deck)+'</p>':'')+copy[1]+'</header>'+
    '<div class="reader-body">'+e.paragraphs.map((p,i)=>(!e.url&&[0,2].includes(i)?'<h2>'+headings[e.id][i===0?0:1]+'</h2>':'')+bodyParagraph(p)).join('')+'</div>'+
    (e.observation?'<aside class="editor-note"><h2>Cairn 编辑观察</h2><p>'+C.esc(e.observation)+'</p></aside>':'')+
    (e.url?'<section class="source-panel"><h2>原始来源</h2><a class="source" href="'+e.url+'" target="_blank" rel="noopener noreferrer">阅读原文 · '+C.esc(e.originalTitle)+' ↗</a></section>':'')+
    '<section class="reader-next"><h2>看相关短分享</h2><p>'+e.discussion+'</p><p class="reader-meta">虚构示例 · 含示例回复</p><ul class="related-shorts">'+shorts.map(p=>'<li><a href="#/circle/post/'+p.id+'">'+balancedTitle(p.title)+'</a></li>').join('')+'</ul><div class="control-row"><a href="#/circle/share/'+e.context+'" class="button primary">分享自己的经历 ↗</a><a href="#/circle/category/'+e.context+'" class="button">浏览相关生活情境</a></div><div class="control-row reader-out"><a href="#/library" class="back">返回故事馆</a><a href="#/experience" class="back">了解 Cairn 软件 ↗</a></div></section>'+
    '<section class="reader-related"><h2>继续阅读</h2>'+related.map(x=>'<p>'+anchor(x,x.title)+'</p>').join('')+'</section></article></div>';
 }
 document.addEventListener('change',e=>{
   if(!e.target.matches('[data-library-topic]'))return;
   state.topic=e.target.value;state.opened='';save();
   const read=select(C.readings),original=select(C.originals);
   document.querySelector('[data-reading-rows]').innerHTML=rows(read);
   document.querySelector('[data-original-rows]').innerHTML=rows(original);
   document.querySelector('.library-count').textContent=(read.length+original.length)+' 篇阅读';
 });
 document.addEventListener('click',e=>{
   if(e.target.closest('[data-public-start]')){
     const heading=document.querySelector('[data-public-heading]');
     heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});return;
   }
   const link=e.target.closest('a[href^="#/library/read/"]');
   if(!link||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
   const id=link.hash.split('/').at(-1);
   if(document.querySelector('.library-hero'))state.opened=id;
   delete state.articles[id];save();
 });
 function remember(){
   const article=document.querySelector('[data-reading-id]');
   if(article)state.articles[article.dataset.readingId]=window.scrollY;
   else if(document.querySelector('.library-hero'))state.y=window.scrollY;
   else return;
   save();
 }
 function restore(id,initial){
   const root=document.querySelector('.library');
   if(!root)return;
   const y=id?(state.articles[id]||0):(state.y||0);
   const selected=!id&&[...root.querySelectorAll('.library-row h3 a,.library-feature h2 a')].find(a=>a.hash.endsWith('/'+state.opened));
   const fallback=root.querySelector('[data-library-topic],h1');
   window.scrollTo(0,y);
   if(selected){selected.focus({preventScroll:true});}
   else if(!initial)(id?root.querySelector('h1'):fallback)?.focus({preventScroll:true});
 }
 window.addEventListener('pagehide',remember);
 C.library={home,read,remember,restore};
})();