'use strict';
(() => {
 const C=Cairn,site=document.querySelector('#site');
 const key='cairn.quiet-arcade.w12.preferences';
 const read=()=>{try{return JSON.parse(sessionStorage.getItem(key))||{};}catch{return {};}};
 C.data={favorites:[],hidden:false,motion:true,night:false,...read()};
 C.save=()=>{try{sessionStorage.setItem(key,JSON.stringify(C.data));return true;}catch{return false;}};
 C.say=text=>{document.querySelector('#announcement').textContent=text;};
 const icon=(inverse=false)=>'<img src="assets/mark'+(inverse?'-inverse':'')+'.svg" alt="" width="31" height="31">';
 const entrance=()=>'<main class="entrance" id="main"><div class="entrance-rail"><span>'+icon()+'<b>CAIRN</b><i></i> QUIET ARCADE</span><a href="#/lobby" class="direct-top">直接进入网站 <b>↗</b></a></div><div class="entrance-content"><div class="portal"><span class="portal-corner tl"></span><span class="portal-corner tr"></span><span class="portal-corner bl"></span><span class="portal-corner br"></span><i class="chip a" aria-hidden="true"></i><i class="chip b" aria-hidden="true"></i><i class="chip c" aria-hidden="true"></i><i class="chip d" aria-hidden="true"></i><button class="stone-button entrance-stone" aria-label="点击 B V2 石头精灵进入网站" type="button" data-entrance-stone><span data-stone-art></span></button></div><div class="entrance-title"><h1 tabindex="-1">A small step.<br><em>A new journey.</em></h1><p>把大任务，拆成下一小块。</p><a class="button primary enter" href="#/lobby">CLICK TO ENTER <span aria-hidden="true">↗</span></a></div></div><div class="entrance-foot"><span>SMALL STEPS GO FAR.</span><button type="button" data-motion-toggle class="plain" aria-pressed="'+C.data.motion+'">'+(C.data.motion?'关闭动效':'开启动效')+'</button></div></main>';
 const labelButton=()=>'<button type="button" class="plain" data-motion-toggle aria-pressed="'+C.data.motion+'">'+(C.data.motion?'关闭动效':'开启动效')+'</button>';
 function shell(body){
   const theme='<button class="plain" type="button" data-theme aria-pressed="'+C.data.night+'">'+(C.data.night?'浅色':'夜间')+'</button>';
   const primary=new Set(['library','circle',C.nav.some(([key])=>key===C.route)&&!['library','circle'].includes(C.route)?C.route:'lobby']);
   const navigation=C.nav.map(([key,en,zh])=>'<a href="#/'+key+'" class="'+(primary.has(key)?'nav-primary':'nav-secondary')+'"'+(C.route===key?' aria-current="page"':'')+'><span>'+en+'</span><small>'+zh+'</small></a>').join('');
   return '<div class="station"><header class="device-bar"><a class="brand" href="#/lobby" aria-label="Cairn 大厅">'+icon(true)+' CAIRN FIELD STATION</a><div class="device-controls"><span data-comp-dock class="comp-dock"></span><button class="plain" type="button" data-recall>隐藏精灵</button>'+labelButton()+theme+'</div></header><div class="chassis"><nav class="station-nav" aria-label="主导航"><button class="nav-more" type="button" aria-expanded="false">更多<span aria-hidden="true"> ▾</span></button>'+navigation+'</nav><main class="screen" id="main" tabindex="-1">'+body+'</main><div class="terminal-foot"><span>● CAIRN / QUIET ARCADE</span><a href="#/" class="plain">回到互动入口 ↗</a></div></div><footer class="site-footer"><div>'+icon()+'<strong>CAIRN</strong><p>把大任务，拆成下一小块。</p></div><nav aria-label="页尾导航"><a href="#/story">品牌故事</a><a href="#/experience">软件体验</a><a href="#/circle">同路人</a></nav><span>SMALL STEPS GO FAR.</span></footer></div><div data-floating-host></div>';
 }
 const galleryPositions=new Map();
 if('scrollRestoration' in history)history.scrollRestoration='manual';
 const parts=()=>location.hash.replace(/^#\/?/,'').split('/').filter(Boolean);
 let identity,initial=true;
 function render(){
   const [route='',child='',id='']=parts();
   const hasSection=/^[123]$/.test(child);
   const current=route+'/'+(hasSection?'':child+'/'+id);
   if(identity!==current){
     const previousRoute=C.route;
     C.library.remember();
     C.stopCompanions();
     identity=current;
     C.route=route;
     document.body.classList.toggle('in-entrance',!route);
     document.body.classList.toggle('motion-off',!C.data.motion);
     document.body.classList.toggle('night-site',Boolean(route&&C.data.night));
     let body;
     if(route==='circle'){
       const view=({post:'post',category:'category',share:'share',mine:'own'})[child]||'home';
       body=C.community[view](id);
       C.flash=null;
     }
     else if(route==='library')body=child==='read'?C.library.read(id):C.library.home();
     else if(route==='objects'&&child==='item')body=C.inner.object(id);
     else if(Object.hasOwn(C.pages,route))body=C.pages[route]();
     else body=C.pages.missing();
     site.innerHTML=route?shell(body):entrance();
     C.bindCompanions();
     const galleries=[...document.querySelectorAll('[data-gallery]')];
     galleries.forEach((g,i)=>mountGallery(g,route+'/'+i));
     if(previousRoute===route&&galleries.length&&galleryPositions.has(route+'/0')&&!hasSection){
       requestAnimationFrame(()=>galleries[0].scrollIntoView({block:'center'}));
     }
     document.title=route?(C.nav.find(item=>item[0]===route)?.[2]||(route==='about'?'关于 Cairn':'页面'))+' · CAIRN — Quiet Arcade':'CAIRN — Quiet Arcade';
   }
   if(hasSection&&document.querySelector('#heading-'+child)){
     const heading=document.querySelector('#heading-'+child);
     heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});
     for(const a of document.querySelectorAll('.stage-nav a'))a.toggleAttribute('data-current',a.hash===location.hash);
   }else if(route==='library'){
     C.library.restore(child==='read'?id:'',initial);
   }else{
     window.scrollTo(0,0);
     for(const a of document.querySelectorAll('.stage-nav a'))a.removeAttribute('data-current');
     if(!initial)document.querySelector('h1')?.focus({preventScroll:true});
   }
   initial=false;
 }
 function mountGallery(gallery,key){
   const track=gallery.querySelector('.track');
   const count=gallery.querySelector('.gallery-count');
   const previous=gallery.querySelector('[data-gallery-move="-1"]'),next=gallery.querySelector('[data-gallery-move="1"]');
   const step=()=>track.children[1]?.offsetLeft-track.children[0]?.offsetLeft||track.clientWidth;
   const position=()=>{
     const max=track.scrollWidth-track.clientWidth;
     const left=track.scrollLeft,right=left+track.clientWidth;
     const visible=[...track.children].map((el,i)=>({el,i:i+1})).filter(({el})=>Math.min(el.offsetLeft+el.offsetWidth,right)-Math.max(el.offsetLeft,left)>10);
     const first=visible[0]?.i||1,last=visible.at(-1)?.i||first;
     const number=n=>String(n).padStart(2,'0');
     count.textContent='可见 '+number(first)+(first===last?'':'–'+number(last))+' / '+number(track.children.length);
     galleryPositions.set(key,left);
     previous.disabled=track.scrollLeft<2;
     next.disabled=track.scrollLeft>=max-2;
   };
   const change=direction=>track.scrollBy({left:direction*step(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||!C.data.motion?'instant':'smooth'});
   previous.addEventListener('click',()=>change(-1));next.addEventListener('click',()=>change(1));
   track.addEventListener('scroll',position,{passive:true});
   const observer=new ResizeObserver(()=>{
     if(!track.isConnected){observer.disconnect();return;}
     position();
   });
   observer.observe(track);
   track.addEventListener('keydown',e=>{
     if(e.target!==track||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
     e.preventDefault();
     if(e.key==='Home'||e.key==='End')track.scrollTo({left:e.key==='Home'?0:track.scrollWidth,behavior:'instant'});
     else change(e.key==='ArrowRight'?1:-1);
   });
   let x=0,left=0,pointer=null,moved=false;
   track.addEventListener('pointerdown',e=>{
     if(e.pointerType!=='mouse'||e.button!==0)return;
     pointer=e.pointerId;moved=false;x=e.clientX;left=track.scrollLeft;
   });
   track.addEventListener('dragstart',e=>e.preventDefault());
   track.addEventListener('pointermove',e=>{
     if(pointer!==e.pointerId||!e.buttons)return;
     const dx=e.clientX-x;
     if(!moved&&Math.abs(dx)<7)return;
     if(!moved){track.setPointerCapture(pointer);track.classList.add('moving');moved=true;}
     track.scrollLeft=left-dx;
   });
   for(const name of ['pointerup','pointercancel','lostpointercapture']){
     track.addEventListener(name,()=>{pointer=null;track.classList.remove('moving');setTimeout(()=>{moved=false;},0);});
   }
   track.addEventListener('click',e=>{if(moved&&e.detail){e.stopPropagation();e.preventDefault();}},true);
   track.scrollLeft=galleryPositions.get(key)||0;
   position();
 }
 function setFeature(key,focus=false){
   for(const tab of document.querySelectorAll('[data-feature]')){
     const active=key===tab.dataset.feature;
     tab.tabIndex=active?0:-1;
     tab.setAttribute('aria-selected',String(active));
     if(active&&focus)tab.focus();
   }
   const panel=document.querySelector('#feature-panel');
   panel.setAttribute('aria-labelledby','feature-'+key);
   panel.innerHTML=C.inner.feature(key,false);
 }
 window.addEventListener('hashchange',render);
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'){
     const nav=e.target.closest('.station-nav.is-expanded');
     if(nav){
       const button=nav.querySelector('.nav-more');
       nav.classList.remove('is-expanded');button.setAttribute('aria-expanded','false');button.focus();
       e.preventDefault();return;
     }
   }
   if(!e.target.matches('[data-feature]'))return;
   const tabs=[...document.querySelectorAll('[data-feature]')],i=tabs.indexOf(e.target);
   const target={ArrowLeft:(i-1+tabs.length)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
   if(target!==undefined){e.preventDefault();setFeature(tabs[target].dataset.feature,true);}
 });
 document.addEventListener('click',e=>{
   if(e.target.closest('[data-skip]')){e.preventDefault();const main=document.querySelector('main');main.tabIndex=-1;main.focus();return;}
   const current=e.target.closest('button');
   if(!current)return;
   if(current.matches('.nav-more')){
     const expanded=current.getAttribute('aria-expanded')==='true';
     current.setAttribute('aria-expanded',String(!expanded));
     current.closest('.station-nav').classList.toggle('is-expanded',!expanded);
     return;
   }
   if(current.matches('[data-theme]')){
     C.data.night=!C.data.night;
     C.save();
     document.body.classList.toggle('night-site',C.data.night);
     current.setAttribute('aria-pressed',String(C.data.night));
     current.textContent=C.data.night?'浅色':'夜间';
     return;
   }
   if(current.matches('[data-motion-toggle]')){
     C.data.motion=!C.data.motion;C.save();
     document.body.classList.toggle('motion-off',!C.data.motion);
     current.setAttribute('aria-pressed',String(C.data.motion));
     current.textContent=C.data.motion?'关闭动效':'开启动效';
     document.dispatchEvent(new Event('cairn-motion'));return;
   }
   if(current.matches('[data-feature]'))setFeature(current.dataset.feature);
   if(current.matches('[data-feature-theme]')){
     const on=current.getAttribute('aria-pressed')!=='true';
     const panel=document.querySelector('#feature-panel');panel.innerHTML=C.inner.feature('focus',on);panel.querySelector('button').focus();
   }
   const id=parts()[2];
   if(current.matches('[data-favorite]')){
     const added=!C.data.favorites.includes(id);
     C.data.favorites=added?[...C.data.favorites,id]:C.data.favorites.filter(x=>id!==x);const saved=C.save();
     current.setAttribute('aria-pressed',String(added));current.textContent=added?'移出本地收藏':'加入本地收藏';
     document.querySelector('.favorite-status').textContent=saved?(added?'已加入本地收藏。':'已移出本地收藏。'):'浏览器存储不可用。收藏仅在当前页面暂存。';
   }
 });
 render();
})();
