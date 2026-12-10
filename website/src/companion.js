'use strict';
(() => {
 const C=Cairn, reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const limit=(n,min,max)=>Math.max(min,Math.min(max,n));
 const disabled=()=>reduced.matches||!C.data.motion||document.hidden;
 let serial=0;
 function stone(button,onStatic=()=>{}){
   const host=button.querySelector('[data-stone-art]');
   const fallback=()=>{host.innerHTML='<img src="assets/stone.svg" alt="">';};
   let rig, active=[], end=0, frame=0, angle=0, broken=false;
   try{
     const init=rigStone(host,CAIRN_GRAIN);
     const elements=new Map([...init.svg.querySelectorAll('[id]')].map(el=>[el.id,el]));
     // The inherited rig queries local IDs while posing. Keep its query scoped
     // to the instance when SVG references are renamed for the shared document.
     const nativeQuery=init.svg.querySelector.bind(init.svg);
     init.svg.querySelector=(selector)=>elements.get(selector.slice(1))||nativeQuery(selector);
     const prefix='w1-stone-'+(++serial)+'-';
     for(const el of [init.svg,...init.svg.querySelectorAll('*')]){
       for(const {name,value} of [...el.attributes]){
         if(name==='id')el.setAttribute(name,prefix+value);
         else if(value.includes('url(#')||((name==='href'||name==='xlink:href')&&value.startsWith('#')))el.setAttribute(name,value.replace(/#/g,'#'+prefix));
       }
     }
     rig=init;
   }catch{fallback();}
   function degrade(){
     clear();
     broken=true;
     rig=null;
     fallback();
     onStatic();
   }
   if(!rig||typeof Element.prototype.animate!=='function')degrade();
   function clear(){
     clearTimeout(end);
     cancelAnimationFrame(frame);
     end=frame=0;
     for(const anim of active)anim.cancel();
     active=[];
     if(rig){
       rig.setAngle(angle);
       rig.svg.querySelectorAll('.pupil').forEach(el=>el.style.removeProperty('transform'));
     }
   }
   function play(name){
     clear();
     const m=motions[name];
     if(!rig||broken||disabled()||!m)return;
     const {svg,by,setAngle}=rig;
     const animate=(el,frames)=>{
       active.push(el.animate(frames,{duration:m.ms,fill:'none',easing:'linear'}));
     };
     try{
       if(m.body)animate(by('rig'),track(m.body));
       if(m.pupil)svg.querySelectorAll('.pupil').forEach(el=>animate(el,track(m.pupil)));
       if(m.lid)svg.querySelectorAll('.eye-lid').forEach(el=>animate(el,track(m.lid.map(([at,v,ease])=>[at,'scaleY('+v+')',ease]))));
       if(m.shadow)animate(by('ground'),track(m.shadow.map(([at,v,ease])=>[at,'scaleX('+v+')',ease])));
       if(m.happy)svg.querySelectorAll('.happy-eye').forEach(el=>animate(el,track(m.happy,'opacity')));
       if(m.yaw){
         const start=performance.now();
         const update=now=>{
           const ratio=(now-start)/m.ms;
           if(ratio>=1||disabled())return;
           const right=m.yaw.findIndex(([time])=>time>ratio);
           if(right>0){
             const [a,v]=m.yaw[right-1], [b,w]=m.yaw[right];
             setAngle(angle+v+(w-v)*limit((ratio-a)/(b-a),0,1));
             frame=requestAnimationFrame(update);
           }
         };
         frame=requestAnimationFrame(update);
       }
       end=setTimeout(clear,m.ms+15);
     }catch{
       degrade();
     }
   }
   function look(event){
     if(!rig||end||disabled()||event.pointerType==='touch')return;
     const r=button.getBoundingClientRect();
     const dx=limit((event.clientX-r.x-r.width/2)/18,-4,4);
     const dy=limit((event.clientY-r.y-r.height/2)/18,-3,3);
     rig.svg.querySelectorAll('.pupil').forEach(el=>el.style.transform='translate('+dx+'px,'+dy+'px)');
   }
   function turn(to){
     clear();
     if(!rig)return;
     const from=angle;
     angle=to;
     if(disabled()){rig.setAngle(to);return;}
     const start=performance.now();
     const step=now=>{
       const phase=limit((now-start)/450,0,1);
       rig.setAngle(from+(to-from)*(phase*phase*(3-2*phase)));
       if(phase<1)frame=requestAnimationFrame(step);
     };
     frame=requestAnimationFrame(step);
   }
   return {clear,play,look,turn,isStatic:()=>broken,resetLook:()=>{if(rig&&!end)rig.svg.querySelectorAll('.pupil').forEach(el=>el.style.removeProperty('transform'));}};
 }
 function drag(button,{start,move,drop}){
   let gesture, suppress=false;
   button.addEventListener('pointerdown',e=>{
     if(e.button!==0||gesture)return;
     suppress=false; gesture={id:e.pointerId,x:e.clientX,y:e.clientY,active:false};
   });
   button.addEventListener('pointermove',e=>{
     if(!gesture||gesture.id!==e.pointerId)return;
     const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
     if(!gesture.active&&Math.hypot(x,y)>7){
       button.setPointerCapture(e.pointerId);
       gesture.active=true; start();
     }
     if(gesture.active)move(x,y);
   });
   for(const name of ['pointerup','pointercancel','lostpointercapture']){
     button.addEventListener(name,e=>{
       if(!gesture||gesture.id!==e.pointerId)return;
       const wasActive=gesture.active;
       gesture=null;
       if(wasActive){
         suppress=true; drop();
         setTimeout(()=>{suppress=false;},0);
       }
     });
   }
   button.addEventListener('click',e=>{if(suppress&&e.detail){e.stopImmediatePropagation();e.preventDefault();}},true);
 }
 const floatHTML='<div class="companion" id="companion"><button class="stone-button dock-stone" type="button" data-floating aria-label="点击石头精灵；可拖动调整位置"><span data-stone-art></span></button><p class="companion-caption" role="status" hidden></p></div>';
 let teardown=()=>{};
 C.stopCompanions=()=>teardown();
 C.bindCompanions=()=>{
   const controller=new AbortController(), signal=controller.signal;
   const on=(el,type,fn,options={})=>el.addEventListener(type,fn,{...options,signal});
   const entrance=document.querySelector('[data-entrance-stone]');
   const dock=document.querySelector('[data-comp-dock]');
   const floatHold=document.querySelector('[data-floating-host]');
   if(floatHold)floatHold.innerHTML=floatHTML;
   const floating=document.querySelector('[data-floating]');
   const toggle=document.querySelector('[data-recall]');
   const studio=document.querySelector('[data-studio-stone]');
   const instances=[];
   const create=(el,staticMode)=>{const actor=stone(el,staticMode);instances.push(actor);return actor;};
   let blink=0, captionTimer=0, layoutFrame=0, beginEntrance=0, dragging=false, pose=null, studioTimer=0;
   function later(){
     clearTimeout(blink);
     if(disabled())return;
     blink=setTimeout(()=>{
       if(!['circle','library'].includes(C.route)&&!dragging&&!document.activeElement.matches('input,textarea,select')&&!document.querySelector('[aria-modal="true"]')){
         for(const [actor,el] of idleActors)if(!el.closest('[hidden]'))actor.play('blink');
       }
       later();
     },6200+Math.random()*4200);
   }
   const idleActors=[];
   if(entrance){
     const actor=create(entrance);
     idleActors.push([actor,entrance]);
     on(document,'pointermove',e=>{
       const r=entrance.getBoundingClientRect();
       if(Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)<240)actor.look(e);else actor.resetLook();
     },{passive:true});
     on(entrance,'click',()=>{
       if(beginEntrance)return;
       actor.play('tap');
       if(disabled()){location.hash='/lobby';return;}
       beginEntrance=setTimeout(()=>{location.hash='/lobby';},190);
     });
   }
   function position(){
     if(!floating||dragging)return;
     const wrapper=floating.parentElement;
     const bubble=wrapper.querySelector('p');
     const hidden=C.data.hidden;
     toggle.setAttribute('aria-pressed',String(!hidden));
     toggle.textContent=hidden?'召回精灵':'隐藏精灵';
     wrapper.hidden=hidden;
     if(hidden){bubble.hidden=true;return;}
     const w=document.documentElement.clientWidth,h=innerHeight,size=70;
     const x=pose?.x??(C.data.position?C.data.position.x*w:w-78),y=pose?.y??(C.data.position?C.data.position.y*h:h*.66);
     const obstacles=[...document.querySelectorAll('.screen,.device-bar,.site-footer')].map(el=>el.getBoundingClientRect()).filter(r=>r.width>0);
     const safe=(a,b)=>a>=2&&b>=4&&a+size<=w-2&&b+size<=h-5&&obstacles.every(r=>a+size+3<=r.left||a-3>=r.right||b+size+3<=r.top||b-3>=r.bottom);
     let best,dist=Infinity;
     const test=(a,b)=>{
       const d=(a-x)**2+(b-y)**2;
       if(d<dist&&safe(a,b)){dist=d;best=[a,b];}
     };
     test(x,y);
     if(w>=940)for(let a=4;a<=w-size;a+=8)for(let b=8;b<=h-size;b+=18)test(a,b);
     const moveTo=target=>{
       if(wrapper.parentElement===target)return;
       const focused=document.activeElement===floating;
       target.append(wrapper);
       if(focused)floating.focus({preventScroll:true});
     };
     if(best){
       moveTo(floatHold);wrapper.classList.remove('parked');
       wrapper.style.left=best[0]+'px';wrapper.style.top=best[1]+'px';
     }else{
       moveTo(dock);wrapper.classList.add('parked');
       wrapper.style.removeProperty('left');wrapper.style.removeProperty('top');
     }
     const r=wrapper.getBoundingClientRect();
     wrapper.classList.toggle('bubble-left',r.left>w/2);
     wrapper.classList.toggle('bubble-up',r.bottom>h*.7);
     return best;
   }
   let reflowCaption=()=>{};
   function requestPosition(){
     cancelAnimationFrame(layoutFrame);
     layoutFrame=requestAnimationFrame(()=>{position();reflowCaption();});
   }
   if(floating){
     const actor=create(floating);
     idleActors.push([actor,floating]);
     const wrapper=floating.parentElement;
     const bubble=wrapper.querySelector('p');
     const readout=document.createElement('p');
     readout.className='companion-readout';
     readout.setAttribute('role','status');
     readout.hidden=true;
     dock.closest('.device-bar').after(readout);
     let startX=0,startY=0,index=0,caption='';
     const closeCaption=()=>{clearTimeout(captionTimer);caption='';bubble.hidden=true;readout.hidden=true;};
     const fits=r=>r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=document.documentElement.clientWidth;
     const intersects=(r,b)=>r.right>b.left&&r.left<b.right&&r.top<b.bottom&&r.bottom>b.top;
     const displayCaption=()=>{
       if(!caption||wrapper.hidden){bubble.hidden=true;readout.hidden=true;return;}
       bubble.hidden=true;
       if(!wrapper.classList.contains('parked')){
         bubble.textContent=caption;
         bubble.hidden=false;
         const rect=bubble.getBoundingClientRect();
         if(fits(rect)&&![...document.querySelectorAll('.screen,.device-bar,.site-footer,.station-nav')].some(el=>intersects(rect,el.getBoundingClientRect()))){
           readout.hidden=true;
           return;
         }
         bubble.hidden=true;
       }
       readout.hidden=false;
       readout.textContent=caption;
       if(!fits(readout.getBoundingClientRect()))readout.hidden=true;
     };
     reflowCaption=displayCaption;
     on(floating,'click',()=>{
       if(!['circle','library'].includes(C.route))actor.play('curious');
       caption=C.captions[index++%C.captions.length];
       clearTimeout(captionTimer);
       displayCaption();
       if(readout.hidden&&bubble.hidden)C.say(caption);
       captionTimer=setTimeout(closeCaption,2600);
     });
     on(floating,'pointermove',e=>{if(!dragging)actor.look(e);});
     on(floating,'pointerleave',()=>{if(!dragging)actor.resetLook();});
     on(toggle,'click',()=>{
       C.data.hidden=!C.data.hidden;
       C.save();actor.clear();closeCaption();position();
       C.say(C.data.hidden?'石头精灵已隐藏。':'石头精灵已召回。');
     });
     drag(floating,{
       start(){
         const r=wrapper.getBoundingClientRect();
         startX=r.left;startY=r.top;dragging=true;closeCaption();actor.clear();
         // Keep the captured pointer attached to its original DOM parent.
         wrapper.classList.remove('parked');wrapper.classList.add('dragging');
         wrapper.style.left=startX+'px';wrapper.style.top=startY+'px';
       },
       move(x,y){
         pose={x:limit(startX+x,2,innerWidth-72),y:limit(startY+y,4,innerHeight-74)};
         wrapper.style.left=pose.x+'px';wrapper.style.top=pose.y+'px';
       },
       drop(){
         dragging=false;wrapper.classList.remove('dragging');
         const safe=position();
         if(safe){
           C.data.position={x:safe[0]/document.documentElement.clientWidth,y:safe[1]/innerHeight};C.save();
         }else C.say('精灵已停靠到标题栏，避免遮住内容。');
         pose=null;actor.play('tap');
       }
     });
     on(window,'resize',requestPosition);
     on(window,'scroll',requestPosition,{passive:true});
     position();
   }
   if(studio){
     const status=document.querySelector('.studio-status');
     const staticMode=()=>{
       status.hidden=false;
       status.textContent='石头已切换为静态展示。当前保留正面，动作和转面暂停。';
       for(const button of document.querySelectorAll('[data-angle],[data-motion]')){
         button.disabled=true;
         if(button.hasAttribute('data-angle'))button.setAttribute('aria-pressed','false');
       }
     };
     const actor=create(studio,staticMode);
     const stage=studio.parentElement;
     const caption=stage.querySelector('p');
     let sx=0,sy=0,x=0,y=0;
     const message=text=>{clearTimeout(studioTimer);caption.textContent=text;studioTimer=setTimeout(()=>{caption.textContent='';},2600);};
     on(studio,'click',()=>{actor.play('tap');if(!actor.isStatic())message('我在这儿陪你。');});
     on(studio,'pointermove',e=>actor.look(e));
     on(studio,'pointerleave',()=>actor.resetLook());
     for(const a of document.querySelectorAll('[data-angle]'))on(a,'click',()=>{
       for(const b of document.querySelectorAll('[data-angle]'))b.setAttribute('aria-pressed',String(a===b));
       actor.turn(Number(a.dataset.angle));
     });
     for(const a of document.querySelectorAll('[data-motion]'))on(a,'click',()=>{
       actor.play(a.dataset.motion);if(!actor.isStatic())message(({curious:'让我看看。',happy:'这一步也算数。',rest:'歇一会儿也很好。'})[a.dataset.motion]);
     });
     const theme=document.querySelector('[data-studio-theme]');
     on(theme,'click',()=>theme.setAttribute('aria-pressed',String(stage.classList.toggle('night'))));
     drag(studio,{
       start(){sx=x;sy=y;actor.clear();studio.classList.add('dragging');},
       move(dx,dy){
         x=limit(sx+dx,-stage.clientWidth*.22,stage.clientWidth*.22);
         y=limit(sy+dy,-stage.clientHeight*.23,stage.clientHeight*.18);
         studio.style.transform='translate('+x+'px,'+y+'px)';
       },
       drop(){studio.classList.remove('dragging');actor.play('tap');}
     });
   }
   const pause=()=>{instances.forEach(actor=>actor.clear());later();};
   on(document,'visibilitychange',pause);
   on(reduced,'change',pause);
   on(document,'cairn-motion',pause);
   later();
   teardown=()=>{
     controller.abort();instances.forEach(actor=>actor.clear());
     clearTimeout(blink);clearTimeout(captionTimer);clearTimeout(beginEntrance);clearTimeout(studioTimer);
     cancelAnimationFrame(layoutFrame);
   };
 };
})();