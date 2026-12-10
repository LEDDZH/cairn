'use strict';
const $=s=>document.querySelector(s), screen=$('#screen'), modal=$('#modal');
const pages=['home','tasks','focus','stats','profile'], names=['首页','任务','专注','统计','我的'];
const symbols=['M3 10l9-7 9 7v10H3z','M4 6h16M4 12h16M4 18h16','M12 4a8 8 0 1 0 .01 0M12 7v5l3 2','M4 19V11m5 8V7m5 12V4m5 15v-6','M8 8a4 4 0 1 0 8 0 4 4 0 0 0-8 0M4 21c0-7 16-7 16 0'];
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+symbols[i]+'"/></svg>';
const button=(label,action,primary=false)=>'<button type="button" data-action="'+action+'"'+(primary?' class="primary"':'')+'>'+label+'</button>';
const actions=body=>'<div class="actions">'+body+'</div>';
const card=body=>'<section class="card">'+body+'</section>';
const label=(name,value)=>'<p class="eyebrow">'+name+'</p><h2>'+esc(value)+'</h2>';
const iso=d=>todayKey(d);
const length=s=>Math.max(0,Math.round(s||0));
const duration=s=>Math.floor(length(s)/3600)+' 小时 '+Math.floor(length(s)%3600/60)+' 分 '+length(s)%60+' 秒';
const clock=s=>String(Math.floor(length(s)/60)).padStart(2,'0')+':'+String(length(s)%60).padStart(2,'0');
let timer=null, period='day', anchor=new Date(), messageTimer, installPrompt, waitingWorker, toneContext, companion;
let runReference=null;
const mobileVersion='M1.2';
STORE_KEY='cairn.mobile.m1.v1';
function focusCheckpoint(){if(timer?.running)elapsed();return timer;}
function restoreFocus(value){runReference=null;timer=value&&['down','up'].includes(value.mode)&&Number.isFinite(value.elapsed)&&value.elapsed>=0&&Number.isFinite(value.target)&&value.target>0&&Number.isFinite(value.started)?value:null;}
function toast(message){$('#status').textContent=message;clearTimeout(messageTimer);messageTimer=setTimeout(()=>{$('#status').textContent='';},3200);}
function cue(){
 if(!State.settings.sound||!toneContext||toneContext.state!=='running'||document.hidden)return;
 try{const source=toneContext.createOscillator(), gain=toneContext.createGain(), now=toneContext.currentTime;source.frequency.value=392;gain.gain.setValueAtTime(.025,now);gain.gain.exponentialRampToValueAtTime(.001,now+.26);source.connect(gain).connect(toneContext.destination);source.start();source.stop(now+.28);}catch{}
}
function setupAudio(){if(!State.settings.sound)return;try{toneContext ||= new AudioContext();if(toneContext.state==='suspended')toneContext.resume().catch(()=>{});}catch{}}
function elapsed(now=Date.now()){
 if(!timer)return 0;
 if(!timer.running)return timer.elapsed;
 const wall=timer.elapsed+Math.max(0,(now-timer.started)/1000);
 const monotonic=runReference?runReference.seconds+(performance.now()-runReference.at)/1000:0;
 const value=Math.max(wall,monotonic,Number.isFinite(timer.observed)?timer.observed:0);
 timer.observed=timer.mode==='down'?Math.min(timer.target,value):value;
 return timer.observed;
}
function emit(type,task,suffix){companion?.receive({type,task:task||'mobile',step:suffix});}
function finish(complete=false){
 if(!timer)return;
 const seconds=Math.floor(elapsed()), old=timer;
 timer=null;runReference=null;
 if(seconds>0){const saved=logSession(seconds/60,old.taskId,old.label,complete,old.stepId,seconds);saved.category=old.category;saveState(true);}else saveState(true);
 emit('focus-end',old.taskId);if(complete)cue();
 toast(complete?'这一段专注已完成。':'专注已结束。');render();
}
function settle(){if(timer?.running&&timer.mode==='down'&&elapsed()>=timer.target){finish(true);return true;}return false;}
function run(){
 if(!timer){setFocus();return;}
 if(timer.running)return;
 clearTimeout(messageTimer);$('#status').textContent='';
 setupAudio();timer.started=Date.now();timer.running=true;timer.observed=timer.elapsed;runReference={at:performance.now(),seconds:timer.elapsed};saveState(true);emit('focus-start',timer.taskId);render();
}
function pause(){
 if(!timer?.running||settle())return;
 timer.elapsed=elapsed();timer.running=false;runReference=null;saveState(true);emit('focus-pause',timer.taskId);render();
}
function route(){const id=location.hash.slice(1);return id==='about'?'profile':pages.includes(id)?id:'home';}
function navTo(page){if(location.hash==='#'+page){render();return;}location.hash=page;}
function openDialog(title,body,submit){
 modal.innerHTML='<form><header class="sheet-heading"><h2 id="sheet-title">'+title+'</h2><button type="button" id="cancel" aria-label="关闭">×</button></header>'+body+'<div class="actions"><button class="primary" type="submit">确定</button></div></form>';
 modal.setAttribute('aria-labelledby','sheet-title');modal.querySelector('#cancel').onclick=()=>modal.close();
 modal.querySelector('form').onsubmit=event=>{event.preventDefault();const before=location.hash;const result=submit(new FormData(event.currentTarget));if(result===false)return;modal.close();if(location.hash===before)render();};
 if(!modal.open)modal.showModal();
}
function editTask(id){
 const task=findTask(id);
 openDialog(task?'编辑任务':'添加任务','<label>任务名称<input required maxlength="140" name="title" value="'+esc(task?.title||'')+'"></label><label>类别<input maxlength="32" name="category" list="category-options" value="'+esc(task?.category||'')+'"><datalist id="category-options"><option value="学习"><option value="工作"><option value="生活"><option value="创作"></datalist></label>'+(task?'':'<label><span>拆解方式</span><select name="split"><option value="yes">自动拆成小步（离线）</option><option value="no">保留单一步骤</option></select></label>'),data=>{
  const title=String(data.get('title')).trim(),category=String(data.get('category')).trim();
  if(!title)return false;
  if(task){task.title=title;task.category=category||null;saveState(true);}
  else{const result=data.get('split')==='yes'?decomposeLocal(title,'zh'):{steps:[{title,minutes:5,energy:'low'}]};addTask(makeTask(title,{steps:result.steps,category:category||result.category}));saveState(true);}
  navTo('tasks');
 });
}
function setFocus(id){
 if(timer){toast('已有一段专注。');navTo('focus');return;}
 const options='<option value="">自由专注</option>'+State.tasks.filter(t=>!t.done).map(t=>'<option value="'+esc(t.id)+'"'+(t.id===id?' selected':'')+'>'+esc(t.title)+'</option>').join('');
 openDialog('同步专注','<div class="link-fields"><label>关联任务<select name="task">'+options+'</select></label><label>计时方式<select name="mode"><option value="down">倒计时</option><option value="up">正计时</option></select></label><label>倒计时时长（分钟）<input name="minutes" type="number" min="1" max="180" required value="'+(Number(State.settings.focusLen)||25)+'"></label></div>',data=>{
  const task=findTask(data.get('task'));
  timer={mode:data.get('mode')==='up'?'up':'down',target:(Number(data.get('minutes'))||25)*60,elapsed:0,running:false,started:0,taskId:task?.id||null,stepId:task?nextStep(task)?.id||null:null,label:task?.title||'自由专注',category:task?.category||'未分类'};
  saveState(true);navTo('focus');
 });
 const mode=modal.querySelector('[name=mode]');
 const minutes=modal.querySelector('[name=minutes]');
 mode.onchange=()=>{minutes.disabled=mode.value==='up';minutes.closest('label').hidden=minutes.disabled;};
}
function taskCard(task){
 const id=esc(task.id);
 return '<section class="card task '+(task.done?'done':'')+'"><div class="summary"><div>'+label(esc(task.category||'未分类')+' · '+(task.done?'已完成':'进行中'),task.title)+'</div><button type="button" class="task-state" aria-label="'+(task.done?'取消完成':'完成任务')+'" data-action="task:'+id+'">'+(task.done?'✓':'○')+'</button></div>'+
  '<details data-task-actions><summary>步骤与操作</summary>'+(task.steps.length?'<ul class="steps">'+task.steps.map(step=>'<li>'+button((step.done?'✓ ':'○ ')+esc(step.title),'step:'+id+':'+esc(step.id))+'</li>').join('')+'</ul>':'')+
  actions(button('同步专注','sync:'+id)+button('编辑','edit:'+id)+button('删除','delete:'+id))+'</details></section>';
}
function home(){
 const current=currentTask(), step=current&&nextStep(current);
 return '<p class="eyebrow">今天 · '+esc(iso(new Date()))+'</p><h1>下一小步</h1>'+
 card(current?label('当前任务',current.title)+(step?'<p>'+esc(step.title)+'</p>'+actions(button('完成这一步','step:'+esc(current.id)+':'+esc(step.id),true)+button('同步专注','sync:'+esc(current.id))):actions(button('查看任务','go:tasks'))):label('当前任务','从一件小事开始')+actions(button('添加任务','add',true)))+
 card('<h2>专注</h2><p>'+(timer?(timer.running?'进行中':'已设置 · 可继续'):'给今天留一点专注时间')+'</p>'+actions(button(timer?'打开专注':'快速专注 2 分钟','quickfocus')))+
 '<p class="minor">今日共有 '+todayTasks().length+' 项待做任务。</p>';
}
function tasks(){
 const total=State.tasks.length, count=State.tasks.filter(t=>t.done).length, percent=total?Math.round(count/total*100):0;
 return '<h1 class="page-label">任务</h1><section class="card task-overview"><div class="ring" style="--progress:'+percent+'%" role="img" aria-label="已完成 '+percent+'%"><span aria-hidden="true">'+percent+'%</span></div><div><p>已完成</p><div class="metric">'+count+'<small> / '+total+'</small></div></div></section>'+
 (total?State.tasks.slice().sort((a,b)=>Number(a.done)-Number(b.done)).map(taskCard).join(''):'<p class="empty">还没有任务。</p>')+
 '<div class="task-add"><button type="button" class="primary add-task" data-action="add"><span aria-hidden="true">＋</span><span class="sr">添加任务</span></button></div>';
}
function focus(){
 const value=elapsed(), total=timer?.target||(Number(State.settings.focusLen)||25)*60;
 const up=timer?.mode==='up', phase=timer?.running?'running':timer&&value>0?'paused':'ready';
 const timing=up?'<div class="elapsed-line" aria-hidden="true"></div>':'<progress id="timer-progress" aria-label="倒计时进度" value="'+Math.min(total,value)+'" max="'+total+'"></progress>';
 const main=phase==='running'?'暂停':phase==='paused'?'继续':'开始';
 const folder='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h7l2 2h9v11H3z"/></svg>';
 return '<section class="focus-stage" data-phase="'+phase+'"><div class="focus-tools">'+button(icon(2)+'<span class="sr">专注记录</span>','history')+button(folder+esc(timer?.label||'关联任务'),'configure')+'</div>'+
 '<div class="focus-center"><h1 class="sr">专注</h1><div class="clock" id="clock">'+clock(up?Math.floor(value):Math.ceil(total-value))+'</div>'+
 (phase==='ready'&&!timer?button('倒计时 / 正计时','configure'):'<p class="focus-state"><span aria-hidden="true">'+(phase==='running'?'●':phase==='paused'?'Ⅱ':'○')+'</span> '+(up?'正计时 · 已用时间':'倒计时')+' · '+(phase==='running'?'专注中':phase==='paused'?'已暂停':'待开始')+'</p>'+timing)+'</div>'+
 '<div class="focus-controls">'+button(State.settings.sound?'静音':'结束音','sound')+'<button type="button" class="primary focus-main" data-action="'+(timer?.running?'pause':timer?'run':'start')+'"><span aria-hidden="true">'+(phase==='running'?'Ⅱ':'▶')+'</span><span class="sr">'+main+'</span></button>'+(timer?button('结束','finish'):'')+'</div></section>';
}
function range(kind,d){
 const a=new Date(d.getFullYear(),d.getMonth(),d.getDate());
 if(kind==='week')a.setDate(a.getDate()-(a.getDay()+6)%7);
 if(kind==='month')a.setDate(1);
 if(kind==='year'){a.setDate(1);a.setMonth(0);}
 const b=new Date(a);
 if(kind==='year')b.setFullYear(b.getFullYear()+1);else if(kind==='month')b.setMonth(b.getMonth()+1);else b.setDate(b.getDate()+(kind==='week'?7:1));
 return [a,b];
}
const seconds=s=>Number.isFinite(s.actualSeconds)?s.actualSeconds:length(s.minutes)*60;
function stats(){
 const kinds=['day','week','month','year'], words=['日','周','月','年'];
 const [a,b]=range(period,anchor), start=iso(a), end=iso(b), rows=State.sessions.filter(s=>s.date>=start&&s.date<end);
 const groups=new Map(),days=new Map(),yearly=period==='year';
 let sum=0;
 for(const row of rows){const n=seconds(row), category=row.category||findTask(row.taskId)?.category||'未分类';sum+=n;groups.set(category,(groups.get(category)||0)+n);days.set(row.date,(days.get(row.date)||0)+n);}
 const cells=yearly?Array.from({length:12},(_,i)=>{const key=iso(new Date(a.getFullYear(),i,1)).slice(0,7);return {caption:(i+1)+'月',key,value:[...days].filter(([date])=>date.startsWith(key)).reduce((n,[,v])=>n+v,0)};}):
  Array.from({length:period==='week'?7:period==='month'?new Date(b.getFullYear(),b.getMonth(),0).getDate():1},(_,i)=>{const day=new Date(a.getFullYear(),a.getMonth(),a.getDate()+i),key=iso(day);return {caption:day.getDate(),key,value:days.get(key)||0};});
 const title=yearly?start.slice(0,4)+'年':period==='month'?a.getFullYear()+'年'+(a.getMonth()+1)+'月':period==='week'?start+' – '+iso(new Date(b-1)):start;
 const ranked=[...groups].sort((a,b)=>b[1]-a[1]), max=Math.max(1,...cells.map(c=>c.value)), month=period==='month';
 let cursor=0;
 const tones=['#171717','#555555','#888888','#adadad','#cecece'];
 const slices=ranked.filter(([,v])=>v>0).map(([,v],i)=>{const from=cursor;cursor+=100*v/sum;return tones[i%tones.length]+' '+from.toFixed(3)+'% '+cursor.toFixed(3)+'%';});
 const summary='<div class="stat-value"><span>专注时长</span><strong>'+duration(sum)+'</strong></div><div class="stat-value"><span>专注次数</span><strong>'+rows.length+'<span class="sr"> 次</span></strong></div>';
 const chart=card('<h2>时长分布</h2><div class="donut" style="--segments:'+(slices.length?'conic-gradient('+slices.join(',')+')':'var(--wash)')+'"><div><strong>'+Math.floor(sum/60)+'</strong><span>分钟</span></div></div>');
 const headings=month||period==='week'?'<div class="grid weekday" aria-hidden="true"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>':'';
 const pad=month?'<i aria-hidden="true"></i>'.repeat((a.getDay()+6)%7):'';
 const calendar=card('<h2>'+(yearly?'年度分布':month?'月度热力图':'专注日历')+'</h2>'+headings+'<div class="grid '+(yearly?'months':'')+'">'+pad+cells.map(c=>'<span class="heat-'+(c.value?Math.max(1,Math.ceil(3*c.value/max)):0)+(c.key===iso(new Date())?' today':'')+'" title="'+c.key+' · '+duration(c.value)+'" aria-label="'+c.key+' · '+duration(c.value)+'">'+c.caption+'</span>').join('')+'</div>');
 const bars=card('<h2>分类时长</h2>'+(ranked.length?'<div class="categories">'+ranked.map(([n,v])=>'<div class="category"><span>'+esc(n)+'</span><progress aria-label="'+esc(n)+'类别时长" max="'+Math.max(1,sum)+'" value="'+v+'"></progress><small>'+duration(v)+'</small></div>').join('')+'</div>':'<p class="empty">暂无专注记录。</p>'));
 return '<div class="page-top"><h1 class="page-label">统计</h1><label class="period-pick"><span class="sr">统计周期</span><select id="period">'+kinds.map((v,i)=>'<option value="'+v+'"'+(v===period?' selected':'')+'>'+words[i]+'</option>').join('')+'</select></label></div><div class="date"><button type="button" data-action="previous" aria-label="上一个周期">‹</button><button type="button" class="date-pick" data-action="date" aria-label="选择日期，当前 '+title+'">'+title+'</button><button type="button" data-action="following" aria-label="下一个周期">›</button></div>'+card(summary)+(month||yearly?calendar+chart+bars:chart+bars+(period==='week'?calendar:''));
}
function profile(){
 const hidden=companion?companion.isHidden():loadCompanionPrefs()?.hidden===true;
 const row=(name,action,value)=>'<button type="button" class="setting-row" data-action="'+action+'">'+name+'<span>'+(value||'›')+'</span></button>';
 if(location.hash==='#about')return '<header class="about-top">'+button('‹ 返回','go:profile')+'<h1>关于 Cairn</h1></header><section class="about-brand"><img src="assets/mark.svg" alt="Cairn 标志：静坐人物与石座"><h2>Cairn</h2><p>Mobile '+mobileVersion+'</p></section><div class="card settings">'+row('隐私政策','info:privacy')+row('服务说明','info:service')+'</div>';
 return '<h1 class="page-label">我的</h1><section class="card profile-brand"><img src="assets/mark.svg" alt=""><div><strong>本机用户</strong><p>任务与专注记录</p></div></section>'+
 '<div class="card settings">'+row('深色模式','theme',State.settings.theme==='dim'?'开启':'关闭')+row('减少动态','motion',State.settings.motion==='reduced'?'开启':'跟随系统')+row('石头伙伴','stone',hidden?'已隐藏':'显示中')+row('结束提示音','sound',State.settings.sound?'开启':'静音')+'</div>'+
 '<div class="card settings">'+row('使用说明','info:guide')+row('意见反馈','info:feedback')+'</div>'+
 '<div class="card settings">'+row('关于 Cairn','go:about')+'</div>'+
 '<div class="card settings">'+row('添加到主屏幕','install')+row('导出本机数据','export')+row('恢复备份','import')+(waitingWorker?row('应用可用的更新','update'):'')+'</div>';
}
const info={
 guide:['使用说明','添加任务，完成一个小步骤，或把某一步关联到专注。统计来自本机记录。'],
 feedback:['意见反馈','目前没有在线收件箱。可通过提供演示的人反馈复现步骤、设备与版本，避免附带个人任务内容。'],
 privacy:['隐私政策','任务、专注、统计和设置保存在当前浏览器。本版不登录、不上传业务数据，系统清理站点数据后需从本地备份恢复。'],
 service:['服务说明','Cairn 是任务规划与专注工具。首次成功加载后可离线使用。锁屏或退到后台时，浏览器可能无法播放结束提示。']
};
function render(){
 const id=route();
 document.documentElement.dataset.theme=State.settings.theme;
 document.documentElement.dataset.page=id;
 document.documentElement.toggleAttribute('data-about',location.hash==='#about');
 document.documentElement.dataset.motion=State.settings.motion;
 $('.mast strong').textContent=id==='home'?'Cairn':names[pages.indexOf(id)];
 $('#nav').innerHTML=pages.map((p,i)=>'<a href="#'+p+'"'+(p===id?' aria-current="page"':'')+' aria-label="'+names[i]+'">'+icon(i)+'<span>'+names[i]+'</span></a>').join('');
  const expanded=[...screen.querySelectorAll('details[open][data-task-actions]')].map(detail=>detail.closest('.task').querySelector('.task-state').dataset.action);
 screen.innerHTML=({home,tasks,focus,stats,profile})[id]();
 screen.querySelectorAll('details[data-task-actions]').forEach(detail=>{detail.open=expanded.includes(detail.closest('.task').querySelector('.task-state').dataset.action);});
 emit('layout');
}
function saveBackup(){
 const {aiKey,...settings}=State.settings;
 const value={v:DATA_VERSION,settings,tasks:State.tasks,blocks:State.blocks,sessions:State.sessions,ideas:State.ideas,events:State.events,stats:State.stats,companion:loadCompanionPrefs()};const blob=new Blob([JSON.stringify(value,null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download='cairn-mobile-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function loadCompanionPrefs(){try{return JSON.parse(localStorage.getItem('cairn.mobile.companion.v1'));}catch{return null;}}
async function restoreBackup(file){
 const d=JSON.parse(await file.text()), positive=n=>Number.isFinite(n)&&n>=0;
 if(!d||d.v!==DATA_VERSION||!Array.isArray(d.tasks)||!Array.isArray(d.sessions)||!d.tasks.every(t=>t&&typeof t.id==='string'&&typeof t.title==='string'&&Array.isArray(t.steps)&&t.steps.every(s=>s&&typeof s.id==='string'&&typeof s.title==='string'))||!d.sessions.every(s=>s&&typeof s.date==='string'&&positive(s.minutes)&&(s.actualSeconds==null||positive(s.actualSeconds))))throw Error('备份格式无法识别');
 const safe={v:DATA_VERSION,tasks:d.tasks,sessions:d.sessions,settings:{
 theme:d.settings?.theme==='dim'?'dim':'light',motion:d.settings?.motion==='reduced'?'reduced':'full',sound:d.settings?.sound===true,focusLen:Math.max(1,Math.min(180,Number(d.settings?.focusLen)||25))
 },blocks:Array.isArray(d.blocks)?d.blocks:[],ideas:Array.isArray(d.ideas)?d.ideas:[],events:Array.isArray(d.events)?d.events:[],stats:d.stats&&typeof d.stats==='object'?d.stats:null,focusCheckpoint:null};
 localStorage.setItem(STORE_KEY,JSON.stringify(safe));
 let restoredCompanion=true;
 if(d.companion&&typeof d.companion==='object'){
  try{localStorage.setItem('cairn.mobile.companion.v1',JSON.stringify(d.companion));}
  catch{restoredCompanion=false;}
 }
 companion?.dispose();companion=null;loadState();mount();render();
 toast(restoredCompanion?'已恢复历史任务、专注记录和设置。':'任务与专注已恢复，石头伙伴偏好未能写入。');
}
function mount(){
 if(State.settings.motion==='reduced'){const host=document.getElementById("stone");host.innerHTML='<img src="assets/stone.svg" alt="石头伙伴" class="still-companion">';host.querySelector('img').hidden=loadCompanionPrefs()?.hidden===true;return;}document.getElementById("stone").replaceChildren();
 companion=window.Gate34Companion?.mount($('#stone'),{key:'cairn.mobile.companion.v1',protect:screen,modal});
 if(timer?.running)emit('focus-start',timer.taskId);
}
document.addEventListener('click',event=>{
 const el=event.target.closest('[data-action]');if(!el)return;
 const [cmd,id,step]=el.dataset.action.split(':');const task=id&&findTask(id);
 switch(cmd){
  case 'go':navTo(id);break;
  case 'add':editTask();break;
  case 'edit':if(task)editTask(id);break;
  case 'delete':if(task)openDialog('删除任务','<p>'+esc(task.title)+'。已记录的专注仍保留。</p>',()=>{deleteTask(task);saveState(true);});break;
  case 'step':if(task){const before=task.done;toggleStep(task,step);saveState(true);if(!before&&task.done)emit('complete',id,step);render();}break;
  case 'task':if(task){if(task.steps.length){const done=task.done;task.steps.filter(s=>s.done===done).forEach(s=>toggleStep(task,s.id));}else if(task.done){task.done=false;task.doneAt=null;}else completeTask(task);saveState(true);if(task.done)emit('complete',id);render();}break;
  case 'sync':setFocus(id);break;
  case 'quickfocus':if(!timer){timer={mode:'down',target:120,elapsed:0,running:false,started:0,taskId:null,label:'快速专注',category:'未分类'};run();}navTo('focus');break;
  case 'start':{
   const target=(Number(State.settings.focusLen)||25)*60;
   timer={mode:'down',target,elapsed:0,running:false,started:0,taskId:null,label:'自由专注',category:'未分类'};
   run();break;
  }
  case 'configure':setFocus();break;
  case 'run':run();break;
  case 'pause':pause();break;
  case 'finish':if(!settle())finish();break;
  case 'sound':State.settings.sound=!State.settings.sound;if(State.settings.sound)setupAudio();saveState(true);render();break;
  case 'history':{
   const rows=State.sessions.slice().reverse().slice(0,30);
   openDialog('专注记录',rows.length?'<ul class="session-list">'+rows.map(row=>'<li><strong>'+esc(row.label||'自由专注')+'</strong><small>'+esc(row.date)+' · '+duration(seconds(row))+'</small></li>').join('')+'</ul>':'<p>暂无专注记录。</p>',()=>{});
   break;
  }
  case 'date':openDialog('选择日期','<label>日期<input type="date" name="date" value="'+iso(anchor)+'" required></label>',data=>{
   const next=new Date(data.get('date')+'T12:00:00');
   if(!Number.isFinite(next.getTime()))return false;
   anchor=next;
  });break;
  case 'previous':case 'following':{const [a,b]=range(period,anchor);anchor=cmd==='following'?b:new Date(a-1);render();break;}
  case 'theme':State.settings.theme=State.settings.theme==='dim'?'light':'dim';saveState(true);render();break;
  case 'motion':State.settings.motion=State.settings.motion==='reduced'?'full':'reduced';if(companion){companion.dispose();companion=null;}mount();saveState(true);render();break;
  case 'stone':if(companion){companion.setHidden(!companion.isHidden());render();}else{
  const prefs=loadCompanionPrefs()||{};prefs.hidden=!prefs.hidden;
  try{localStorage.setItem('cairn.mobile.companion.v1',JSON.stringify(prefs));mount();render();}catch{toast('无法写入本地存储。');}
 }break;
  case 'install':if(installPrompt){installPrompt.prompt();installPrompt=null;}else openDialog('添加到主屏幕','<p>iPhone：Safari 分享菜单 → 添加到主屏幕。Android：浏览器菜单 → 安装应用或添加到主屏幕。请使用 HTTPS 地址。</p>',()=>{});break;
  case 'export':saveBackup();break;
  case 'import':openDialog('恢复备份','<p>确认后替换当前浏览器的 Cairn Mobile 数据。</p><label>选择 JSON 备份<input type="file" accept="application/json,.json" required name="file"></label>',data=>{restoreBackup(data.get('file')).catch(()=>toast('备份无法读取，现有数据仍保留。'));});break;
  case 'info':if(info[id])openDialog(info[id][0],'<p>'+info[id][1]+'</p>',()=>{});break;
  case 'update':waitingWorker?.postMessage('activate-update');break;
 }
});
screen.addEventListener('change',event=>{if(event.target.id==='period'){period=event.target.value;render();$('#period').focus();}});
$('#quick').onclick=()=>editTask();
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
window.addEventListener('pagehide',()=>saveState(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveState(true);else if(!settle())render();});
window.addEventListener('pageshow',event=>{if(event.persisted&&!settle())render();});
loadState();if(timer?.running)runReference={at:performance.now(),seconds:elapsed()};mount();if(!settle())render();
setInterval(()=>{
 if(!timer?.running||settle())return;
 const output=$('#clock');if(output){const sec=elapsed();output.textContent=clock(timer.mode==='up'?Math.floor(sec):Math.ceil(timer.target-sec));const progress=$('#timer-progress');if(progress)progress.value=sec;}
},250);
if('serviceWorker'in navigator&&window.isSecureContext){
 let controlled=Boolean(navigator.serviceWorker.controller);
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled)location.reload();else controlled=true;});
 navigator.serviceWorker.register('sw.js').then(reg=>{
  const track=()=>{waitingWorker=reg.active&&navigator.serviceWorker.controller?reg.waiting:null;if(waitingWorker){toast('更新已准备好，可在「我的」应用更新。');if(route()==='profile')render();}};
  track();reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',track));
 }).catch(()=>toast('离线缓存暂不可用。'));
}



