'use strict';
(() => {
 const C=Cairn, key='cairn.quiet-arcade.w12.community';
 const empty=()=>({posts:[],replies:{},reactions:{},reports:{}});
 const context=id=>C.contexts.find(row=>row[0]===id);
 const help=id=>C.helpKinds.find(row=>row[0]===id)?.[1]||C.helpKinds[0][1];
 const esc=value=>C.esc(value);
 const a=(href,label,cls='button')=>'<a class="'+cls+'" href="#/circle'+href+'">'+label+'</a>';
 const lab=value=>'<span class="label">'+value+'</span>';
 const caption='虚构示例';
 const caution='互动只保存在此浏览器。';
 const temporary='浏览器无法写入存储。本次内容仅在当前页面暂存，刷新后可能丢失。';
 const warning='如果你或他人可能马上受伤，请立即联系所在地紧急服务，或前往最近的急诊。若可以，联系可信任的人陪你一起求助。面临自伤想法时，可以联系当地专业危机援助或医疗机构。这里的留言不会被实时查看。';
 let data=empty(),storageProblem=false,writeFailed=false;
 try{
   const saved=JSON.parse(localStorage.getItem(key));
   if(saved&&Array.isArray(saved.posts)&&saved.replies&&saved.reactions&&saved.reports)data=saved;
 }catch{storageProblem=true;}
 function persist(next){
   data=next;
   try{
     localStorage.setItem(key,JSON.stringify(next));
     storageProblem=false;writeFailed=false;return true;
   }catch{
     storageProblem=true;writeFailed=true;return false;
   }
 }
 function change(fn){const next=structuredClone(data);fn(next);return persist(next);}
 const all=()=>[...data.posts,...C.storyExamples];
 const mine=id=>data.posts.some(p=>p.id===id);
 const routeTools=()=>'<div class="community-routes">'+a('','← 同路人社区','back')+a('/mine','我的分享','back')+a('/share','分享故事 ↗','button primary')+'</div>';
 const notice=()=>'<p class="community-note">'+caution+'</p><p class="storage-note" role="status"'+(storageProblem?'':' hidden')+'>'+(writeFailed?temporary:'浏览器存储当前不可用。新的互动可能只能在此页面暂存。')+'</p>';
 const locator=()=>'<p class="device-caption">'+lab('CAIRN COMMUNITY')+' '+a('/3','互助规则与紧急援助 ↗','back')+'</p>';
 const cards=(posts)=>posts.length?posts.map(p=>'<article class="story-row '+(mine(p.id)?'local-story':'')+'"><div class="story-code">'+''+'<span>'+esc(context(p.topic)?.[2]||'日常')+'</span></div><div class="story-content">'+lab(mine(p.id)?'本地演示内容':caption)+'<h3>'+a('/post/'+p.id,esc(p.title),'story-link')+'</h3><p>'+esc(p.body.length>82?p.body.slice(0,82)+'…':p.body)+'</p><small>'+esc(p.author)+' · '+esc(help(p.help))+'</small></div>'+a('/post/'+p.id,'阅读 <span aria-hidden="true">↗</span>','story-read')+'</article>').join(''):'<p class="community-empty">暂时找不到故事。试试换一个词，或者看看全部情境。</p>';
 function categories(selected=''){
   return '<nav class="context-index" aria-label="五种生活情境">'+C.contexts.map(([id,en,zh,desc,symbol],i)=>'<a href="#/circle/category/'+id+'"'+(id===selected?' aria-current="page"':'')+'><span class="context-sign" aria-hidden="true">'+symbol+'</span><span>'+'<strong>'+zh+'</strong><small>'+desc+'</small></span><span class="context-arrow" aria-hidden="true">↗</span></a>').join('')+'</nav>';
 }
 function safety(){
   return '<section class="community-safety" id="stage-3"><header class="stage-heading">'+lab('CARE & SAFETY')+'<h2 id="heading-3" tabindex="-1">照顾彼此，也照顾自己。</h2></header><div class="safety-grid"><div><h3>分享经验，先听对方需要什么</h3><p>可以说自己的经历。请尊重对方选择，避免羞辱和攻击，也不要诊断别人或建议擅自调整药物。这里提供同伴支持，不提供诊断或治疗。</p></div><div><h3>需要马上求助时</h3><p>'+warning+'</p></div></div><details><summary>隐私、举报和清除本地演示记录</summary><p>没有登录、上传或同步。其他人看不到你的发布。举报仅保存演示标记，没有后台或审核员。</p><p>清除会移除你在此演示中的发布、回复、互助和举报记录，保留虚构的示例故事。</p><button type="button" class="button" data-reset-community>清除我的本地记录</button><p class="reset-result" role="status"></p></details></section>';
 }
 function home(){
   return '<div class="community-page">'+locator()+'<header class="community-hero"><div><h1 tabindex="-1">You are <em>not alone.</em></h1><p class="community-lede">有些事情很难解释，<br>但总有人能够理解。</p><p>可以先读，想说的时候再说。</p><div class="community-cta">'+a('/share','分享我的故事 ↗','button primary')+a('/2','读读同路人的故事 ↓','back')+'<a class="back" href="#/library">ADHD 生活故事馆 ↗</a>'+'</div></div><figure class="community-figure"><img src="assets/stone.svg" alt="Cairn 石头精灵安静地坐着"><figcaption>在这里，按自己的节奏。</figcaption></figure></header>'+notice()+
   '<section class="community-section" id="stage-1"><header class="stage-heading"><h2 id="heading-1" tabindex="-1">从熟悉的生活开始</h2></header>'+categories()+'</section>'+
   '<section class="community-section" id="stage-2"><header class="stage-heading"><h2 id="heading-2" tabindex="-1">同路人短分享</h2></header>'+search('','')+'</section>'+
   '<section class="community-invite"><div><h2>不知道怎么说，也可以开始。</h2><p>从一个具体时刻写起。你可以说自己希望被倾听，或者邀请别人分享一个小方法。</p></div>'+a('/share','Share Your Story ↗','button primary')+'</section>'+safety()+'</div>';
 }
 function search(topic,mineOnly){
   const list=(mineOnly?data.posts:all()).filter(p=>!topic||p.topic===topic);
   return '<div data-story-search data-topic="'+(topic||'')+'" data-mine="'+Boolean(mineOnly)+'"><div class="story-tools"><label>搜索故事 <input type="search" data-story-query placeholder="例如：开始、复习、忘记"></label>'+(!mineOnly?'<label>生活情境 <select data-story-topic><option value="">全部情境</option>'+C.contexts.map(([id,,name])=>'<option value="'+id+'"'+(id===topic?' selected':'')+'>'+name+'</option>').join('')+'</select></label>'+a('/mine','我的分享','back'):'')+'</div><p class="search-count" role="status">'+list.length+' 则故事</p><div class="story-list">'+cards(list)+'</div></div>';
 }
 function category(id){
   const ctx=context(id);
   if(!ctx)return unavailable();
   return '<div class="community-page">'+routeTools()+'<header class="context-hero">'+lab(ctx[1])+'<h1 tabindex="-1">'+ctx[2]+'</h1><p>'+ctx[3]+'</p></header>'+notice()+'<div class="community-section">'+categories(id)+search(id,false)+'</div>'+safety()+'</div>';
 }
 function own(){
   return '<div class="community-page">'+routeTools()+'<header class="context-hero">'+lab('MY STORIES')+'<h1 tabindex="-1">我的本地分享</h1><p>你可以进入故事详情，删除自己写的内容。</p></header>'+notice()+'<div class="community-section">'+search('',true)+'</div>'+safety()+'</div>';
 }
 function unavailable(){
   return '<article class="sub-detail"><h1 tabindex="-1">这则故事暂时不可用</h1><p>本地分享可能已移除，或保存在另一个浏览器中。</p>'+a('','回到同路人')+'</article>';
 }
 const makeId=()=> 'local-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
 function share(topic){
   return '<div class="community-page">'+routeTools()+'<header class="context-hero">'+lab('SHARE YOUR STORY')+'<h1 tabindex="-1">和我们说说那一刻。</h1><p>每个问题写一两句就好。你也可以跳过感受，或者用匿名身份。</p></header>'+notice()+
   '<form id="community-share" class="guided-share" method="dialog" aria-label="引导式分享">'+
   '<label class="prompt"><span><b>01</b> 你遇到了什么问题？</span><input name="title" maxlength="80" placeholder="用一句话给它起个标题" required></label><label class="prompt">当时发生了什么？<textarea name="body" rows="5" maxlength="1600" placeholder="比如：我走到门口才发现……" required></textarea></label>'+
   '<label class="prompt"><span><b>02</b> 它发生在哪种生活情境？</span><select name="topic" required><option value="">选择一种情境</option>'+C.contexts.map(([id,,title])=>'<option value="'+id+'"'+(topic===id?' selected':'')+'>'+title+'</option>').join('')+'</select></label>'+
   '<label class="prompt"><span><b>03</b> 它带给你什么感受？ <small>选填</small></span><textarea name="feeling" rows="3" maxlength="400" placeholder="如果暂时还说不清，可以留空"></textarea></label>'+
   '<fieldset><legend><b>04</b> 你希望其他人怎么帮助你？</legend>'+C.helpKinds.map(([id,label],i)=>'<label class="radio-row"><input type="radio" name="help" value="'+id+'"'+(i===0?' checked':'')+'>'+label+'</label>').join('')+'</fieldset>'+
   '<fieldset><legend>用什么身份分享？</legend><label class="radio-row"><input type="radio" name="identity" value="anon" checked>匿名</label><label class="radio-row"><input type="radio" name="identity" value="name">使用昵称</label><label class="prompt" data-nick hidden>昵称<input name="nickname" maxlength="20" autocomplete="off" placeholder="仅使用虚构昵称"></label></fieldset>'+
   '<p class="fine">请勿填写真实姓名、联系方式或具体住址。<a href="#/circle/3">互助规则与紧急援助</a></p><button type="submit" class="button primary">保存本地演示故事</button><p class="form-result" role="status"></p><a class="button pending-story" hidden>查看当前暂存的故事 ↗</a></form>'+safety()+'</div>';
 }
 const choices=[['similar','我也经历过','I have been there too.'],['thanks','谢谢你愿意分享','Thank you for sharing.'],['idea','我有一个小方法','I have a small idea.']];
 function replies(p){
   const combined=[...p.replies.map(text=>({text,example:true})),...(data.replies[p.id]||[])];
   return combined.length?combined.map(v=>'<article class="community-reply">'+lab(v.example?caption:'本地演示内容')+'<p class="user-text">'+esc(v.text)+'</p></article>').join(''):'<p>可以先给一点支持，也可以分享一段你自己的经历。</p>';
 }
 function post(id){
   const p=all().find(i=>i.id===id);
   if(!p)return unavailable();
   const actions=data.reactions[id]||{},ctx=context(p.topic);
   return '<div class="community-page">'+routeTools()+'<article class="community-post" data-story="'+p.id+'"><header><h1 tabindex="-1">'+esc(p.title)+'</h1><p class="byline">'+esc(p.author)+' · '+a('/category/'+p.topic,esc(ctx?.[2]||'日常'),'source')+' · '+(mine(id)?'本地演示内容':caption)+'</p></header>'+
   '<div class="request-band">'+lab('希望获得的支持')+esc(help(p.help))+'</div><p class="user-text post-body">'+esc(p.body)+'</p>'+
   (p.feeling?'<div class="feeling"><h2>那一刻的感受</h2><p class="user-text">'+esc(p.feeling)+'</p></div>':'')+
   (C.flash?.id===id?'<p class="publish-result" role="status">'+esc(C.flash.message)+'</p>':'')+'<p class="fine">'+(mine(id)?'仅此浏览器可见。':'')+' <a href="#/circle/3">互助规则与紧急援助</a></p><p class="storage-note" role="status"'+(storageProblem?'':' hidden')+'>'+temporary+'</p>'+
   '<section class="support-panel"><h2>给一点支持。</h2><div class="support-buttons">'+choices.map(([key,zh,en])=>'<button type="button" class="button" data-support="'+key+'" aria-pressed="'+Boolean(actions[key])+'"><span>'+zh+'</span></button>').join('')+'</div><p class="support-result" role="status"></p></section>'+
   '<section class="reply-panel"><h2>同路人的回应</h2><div data-story-replies>'+replies(p)+'</div><form id="community-reply" class="guided-share" method="dialog"><label class="prompt">写一段来自你自己的经验<textarea name="body" rows="4" maxlength="700" required placeholder="我自己的经历是……" aria-describedby="reply-privacy"></textarea></label><p class="fine" id="reply-privacy">请勿填写真实姓名、地址或其他可识别个人身份的信息。</p><button type="submit" class="button primary">保存本地回应</button><p class="form-result" role="status"></p></form></section>'+
   '<div class="story-management"><button class="button" type="button" data-report-story aria-pressed="'+Boolean(data.reports[id])+'">模拟举报</button>'+(mine(id)?'<button class="button danger" type="button" data-delete-story>删除我的故事</button>':'')+'<p class="report-result" role="status">举报只作演示，本地没有审核员。</p></div></article>'+safety()+'</div>';
 }
 function updateSearch(el){
   const searchEl=el.closest('[data-story-search]');
   const query=searchEl.querySelector('input').value.trim().toLocaleLowerCase();
   const topic=searchEl.querySelector('select')?.value||'';
   const matches=(searchEl.dataset.mine==='true'?data.posts:all()).filter(p=>(!topic||topic===p.topic)&&
     (!query||[p.title,p.body,p.author,context(p.topic)?.[2],help(p.help)].join(' ').toLocaleLowerCase().includes(query)));
   searchEl.querySelector('.search-count').textContent=matches.length+' 则故事';
   searchEl.querySelector('.story-list').innerHTML=cards(matches);
 }
 C.community={home,category,own,share,post};
 const field=(form,name)=>String(new FormData(form).get(name)||'').trim();
 const statusText=(ok,success)=>ok?success:temporary;
 function showStorageState(){
   for(const el of document.querySelectorAll('.storage-note')){
     el.hidden=!storageProblem;
     el.textContent=temporary;
   }
 }
 document.addEventListener('input',e=>{if(e.target.matches('[data-story-query]'))updateSearch(e.target);});
 document.addEventListener('change',e=>{
   if(e.target.matches('[data-story-topic]'))updateSearch(e.target);
   if(e.target.matches('#community-share input[name="identity"]')){
     const nick=e.target.form.querySelector('[data-nick]');
     nick.hidden=e.target.value!=='name';
     nick.querySelector('input').required=!nick.hidden;
   }
 });
 document.addEventListener('submit',e=>{
   const form=e.target;
   if(!form.matches('#community-share,#community-reply'))return;
   e.preventDefault();
   const result=form.querySelector('.form-result'),body=field(form,'body');
   if(!body){result.textContent='可以先写下一句。';return;}
   const privacyPattern=/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|(?:\+?86[\s-]?)?1[3-9](?:[\s-]?\d){9}/i;
   const sensitive=[...new FormData(form).values()].join(' ');
   if(privacyPattern.test(sensitive)){result.textContent='内容里可能有电话或邮箱。请先删去联系方式，再保存。';return;}
   if(form.id==='community-share'){
     const title=field(form,'title'),topic=field(form,'topic'),wants=field(form,'help');
     if(!title||!context(topic)||!C.helpKinds.some(row=>row[0]===wants)){result.textContent='请写一个标题，并选择生活情境与希望获得的帮助。';return;}
     const named=field(form,'identity')==='name',nickname=field(form,'nickname');
     if(named&&!nickname){result.textContent='请填写虚构昵称，或者切换为匿名。';return;}
     const id=form.dataset.pending||makeId();
     const story={id,title,topic,author:named?nickname:'匿名同路人',help:wants,body,feeling:field(form,'feeling'),replies:[]};
     const ok=change(next=>{next.posts=[story,...next.posts.filter(p=>p.id!==id)];});
     showStorageState();
     if(ok){
       C.flash={id,message:'本地演示内容已保存在此浏览器。'};
       location.hash='/circle/post/'+id;
     }else{
       form.dataset.pending=id;
       result.textContent=temporary;
       const link=form.querySelector('.pending-story');
       link.href='#/circle/post/'+id;link.hidden=false;
     }
     return;
   }
   const id=form.closest('[data-story]').dataset.story;
   const row={id:form.dataset.pending||makeId(),text:body,type:form.dataset.kind||'reply'};
   const ok=change(next=>{
     const list=next.replies[id]||[];
     next.replies[id]=[...list.filter(r=>r.id!==row.id),row];
   });
   showStorageState();
   form.closest('[data-story]').querySelector('[data-story-replies]').innerHTML=replies(all().find(p=>p.id===id));
   result.textContent=statusText(ok,'回应已保存在此浏览器。');
   if(ok){form.reset();delete form.dataset.pending;delete form.dataset.kind;}
   else form.dataset.pending=row.id;
 });
 document.addEventListener('click',e=>{
   const button=e.target.closest('button');
   if(!button)return;
   const story=button.closest('[data-story]'),id=story?.dataset.story;
   if(button.matches('[data-support]')){
     const k=button.dataset.support,active=!data.reactions[id]?.[k];
     const ok=change(next=>{(next.reactions[id]||={})[k]=active;});
     showStorageState();
     button.setAttribute('aria-pressed',String(active));
     story.querySelector('.support-result').textContent=statusText(ok,active?'互助回应已保存在此浏览器。':'已撤回这条本地互助回应。');
     if(k==='idea'&&active){
       const form=story.querySelector('#community-reply');
       form.dataset.kind='idea';form.elements.body.focus();
     }
   }
   if(button.matches('[data-report-story]')){
     const active=!data.reports[id],ok=change(next=>{next.reports[id]=active;});
     button.setAttribute('aria-pressed',String(active));
     story.querySelector('.report-result').textContent=statusText(ok,active?'演示标记已保存在此浏览器，没有提交给审核人员。':'本地演示标记已撤回。');
     showStorageState();
   }
   if(button.matches('[data-delete-story]')&&mine(id)&&confirm('删除这则本地故事及其回应？')){
     const ok=change(next=>{
       next.posts=next.posts.filter(p=>p.id!==id);
       delete next.replies[id];delete next.reactions[id];delete next.reports[id];
     });
     C.say(statusText(ok,'已从此浏览器删除故事。'));
     location.hash='/circle/mine';
   }
   if(button.matches('[data-reset-community]')&&confirm('清除所有本地演示互动？')){
     const ok=persist(empty());
     showStorageState();
     const current=button.closest('.community-page');
     current.querySelector('.reset-result').textContent=statusText(ok,'已清除此浏览器的本地演示记录。');
     for(const field of current.querySelectorAll('[data-story-query]'))updateSearch(field);
     if(id&&mine(id))location.hash='/circle/mine';
     if(current.querySelector('[data-story]'))location.hash='/circle/mine';
     for(const form of current.querySelectorAll('form')){form.reset();delete form.dataset.pending;}
   }
 });
})();