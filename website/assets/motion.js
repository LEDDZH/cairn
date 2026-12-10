const track=(frames,property='transform')=>frames.map(([offset,value,easing])=>({offset,[property]:value,easing:easing||'ease-in-out'}));
const pose=(x=0,y=0,r=0,sx=1,sy=1)=>`translate(${x}px,${y}px) rotate(${r}deg) scale(${sx},${sy})`;
const neutral=pose();
const blinkAt=(close,hold)=>[[0,1],[close,.055,'linear'],[hold,.055],[1,1]];
const settle=[[0,neutral],[1,neutral]];
const compress=pose(0,0,-.7,1.039,.94);
function glance(dir){return [[0,neutral],[.19,pose(dir*5,-1)],[.68,pose(dir*4,-1)],[1,neutral]];}
function lean(dir,peek){return [[0,neutral],[.17,neutral],[.51,pose(dir*(peek?4:1),peek?-6:0,dir*(peek?5:3),1,peek?1.019:1)],[.72,pose(dir*(peek?4:1),peek?-5:0,dir*(peek?4:2))],[1,neutral]];}
function jumper(height){
 return [[0,neutral,'cubic-bezier(.4,0,.7,1)'],[.22,compress,'cubic-bezier(.16,.63,.38,1)'],
 [.40,pose(2,-height,-2.1,.987,1.025),'cubic-bezier(.62,.09,.92,.68)'],
 [.60,pose(-1,0,.5),'cubic-bezier(.17,.59,.4,1)'],
 [.67,pose(0,.3,1.1,1.045,.925),'cubic-bezier(.23,.7,.3,1)'],
 [.78,pose(0,-2,-1.5,.993,1.018)],[.90,pose(0,0,.7)],[1,neutral]];
}
const shadowPulse=[[0,1],[.22,1.03],[.4,.71],[.60,1],[.67,1.10],[1,1]];
const lookUp=[[0,neutral],[.23,pose(1,-4)],[.63,pose(1,-3)],[1,neutral]];
const motions={
 blink:{label:'正常眨眼',ms:215,lid:blinkAt(.43,.51)},
 slow:{label:'慢眨眼',ms:390,lid:blinkAt(.42,.59)},
 drowsy:{label:'困倦闭眼',ms:1100,lid:blinkAt(.31,.72),body:[[0,neutral],[.38,pose(0,1,1,1.01,.985)],[.72,pose(0,1,1,1.01,.985)],[1,neutral]]},
 breath:{label:'自然呼吸',ms:1920,body:[[0,neutral],[.48,pose(0,-.4,-.3,1.003,1.014)],[1,neutral]]},
 left:{label:'向左看',ms:860,pupil:glance(-1)},
 right:{label:'向右看',ms:860,pupil:glance(1)},
 up:{label:'向上看',ms:810,pupil:lookUp},
 curious:{label:'好奇歪头',ms:1270,pupil:glance(1),body:lean(1,false),yaw:[[0,0],[.18,0],[.34,14],[.68,12],[1,0]]},
 peek:{label:'探头观察',ms:1570,
  pupil:[[0,neutral],[.15,pose(-5,1),'ease-out'],[.70,pose(-5,1),'linear'],[.78,pose(-1,-3)],[1,neutral]],
  body:[[0,neutral],[.19,pose(1,1,1,1.01,.99),'cubic-bezier(.22,.56,.27,1)'],[.49,pose(-15,-5,-9)],[.68,pose(-16,-5,-9),'cubic-bezier(.5,0,.72,.52)'],[.79,pose(2,0,2)],[.91,pose(-1,0,-.8)],[1,neutral]],
  shadow:[[0,1],[.49,.87],[.7,.84],[.84,1.04],[1,1]]},
 shift:{label:'移动重心',ms:1170,body:[[0,neutral],[.41,pose(-2,0,-2.8,1.007,.994)],[.65,pose(-1.6,0,-2.1)],[1,neutral]]},
 tap:{label:'轻弹回应',ms:530,body:jumper(6),shadow:shadowPulse,lid:[[0,1],[.2,.54],[.45,1],[1,1]]},
 hop:{label:'轻跳落地',ms:820,body:jumper(16),shadow:shadowPulse,pupil:lookUp},
 jump:{label:'重石跳跃',ms:1370,
  body:[[0,neutral],[.15,pose(-2,1,-2,1.016,.971),'cubic-bezier(.37,0,.66,1)'],[.27,pose(0,1,-1,1.048,.929),'cubic-bezier(.08,.58,.28,1)'],[.43,pose(5,-34,-5,.982,1.031),'cubic-bezier(.53,.04,.94,.75)'],[.60,pose(5,0,2)],[.655,pose(4,.5,1.5,1.051,.916),'ease-out'],[.746,pose(3,-6,-1,.993,1.014)],[.82,pose(2,0,1,1.028,.969)],[.881,pose(1,-2,-.8)],[.94,pose(0,0,.45,1.01,.989)],[1,neutral]],
  pupil:[[0,neutral],[.25,pose(1,-4)],[.47,pose(2,-2)],[.65,pose(0,3)],[.84,pose(0,-1)],[1,neutral]],
  shadow:[[0,1],[.27,1.04],[.43,.62],[.6,1],[.66,1.11],[.75,.90],[.83,1.04],[.89,.98],[1,1]]},
 bounce:{label:'落地回弹',ms:1100,body:jumper(19).slice(0,5).concat([[.76,pose(0,-5,-1.6,.996,1.019)],[.87,pose(0,0,.8,1.019,.971)],[.94,pose(0,0,-.4)],[1,neutral]]),shadow:shadowPulse},
 roll:{label:'轻微滚动',ms:1550,
  body:[[0,neutral],[.16,pose(-3,0,-5)],[.36,pose(7,-1,12)],[.54,pose(20,-6,23)],[.68,pose(24,-1,14)],[.81,pose(11,-.8,-7)],[.93,pose(1,0,2)],[1,neutral]],
  yaw:[[0,0],[.16,-7],[.54,28],[.68,35],[.88,4],[1,0]],
  ground:[[0,'none'],[.54,'translateX(17px) scaleX(.75)'],[.72,'translateX(21px) scaleX(.9)'],[1,'none']],
  pupil:[[0,neutral],[.16,pose(5,0)],[.55,pose(4,1)],[.74,pose(-4,2)],[1,neutral]]},
 turn:{label:'左右转面',ms:2920,turn:true},
 surprise:{label:'惊喜回应',ms:760,body:jumper(11),lid:[[0,1],[.30,1.105],[.55,1.01],[1,1]],pupil:lookUp,shadow:shadowPulse},
 happy:{label:'开心庆祝',ms:1770,
  body:[[0,neutral],[.12,pose(0,0,-2,1.025,.95),'ease-out'],[.27,pose(-5,-20,-7,.99,1.02)],[.39,pose(-5,0,-3,1.025,.96)],[.52,pose(3,-10,7)],[.65,pose(5,0,4,1.025,.966)],[.74,pose(4,0,-5)],[.84,pose(2,0,3)],[.94,pose(1,0,-.9)],[1,neutral]],
  smile:[[0,0],[.14,0],[.27,1],[.81,1],[.94,.55],[1,0]],
  shadow:[[0,1],[.27,.74],[.39,1.09],[.52,.88],[.65,1.08],[1,1]]},
 rest:{label:'休息复位',ms:2680,
  body:[[0,neutral],[.26,pose(0,1,1.5,1.017,.962)],[.46,pose(0,1,1.5,1.02,.945)],[.68,pose(0,.6,1.5,1.013,.963)],[.79,pose(0,1,1.2,1.017,.953)],[1,neutral]],
  pupil:[[0,neutral],[.25,pose(-1,2)],[.79,pose(-1,1.5)],[1,neutral]],
  lid:[[0,1],[.35,.54],[.57,.47],[.77,.49],[.91,.9],[1,1]]},
 steady:{label:'安静陪伴',ms:1580,lid:[[0,1],[.27,.80],[.48,.82],[.75,.94],[1,1]],body:[[0,neutral],[.40,pose(0,0,.65,1,.992)],[1,neutral]]}
};
function perform(rig,name,seek,onFault){
 const m=motions[name];
 const animated=[];
 let raf=0,cancelled=false,failed=false;
 const initial=rig.getAngle();
 function cancel(){
  if(cancelled)return;
  cancelled=true;
  cancelAnimationFrame(raf);
  for(const animation of animated){try{animation.cancel();}catch{}}
  if(m.turn||m.yaw){try{rig.setAngle(initial);}catch{}}
 }
 function failure(error){
  if(cancelled||failed)return;
  failed=true;
  cancel();
  if(onFault)onFault(error);
 }
 try{
  if(typeof Element.prototype.animate!=='function')throw new Error('WAAPI unavailable');
 const animate=(el,frames)=>{
  if(typeof el?.animate!=='function')throw new Error('WAAPI unavailable for track');
  const a=el.animate(frames,{duration:m.ms,fill:'both'});
  animated.push(a);
  Promise.resolve(a.finished).then(()=>{},failure);
  if(seek!==undefined){a.pause();a.currentTime=clamp(seek,0,m.ms);}
 };
 if(m.body)animate(rig.by('rig'),track(m.body));
 if(m.pupil)for(const e of rig.svg.querySelectorAll('.pupil'))animate(e,track(m.pupil));
 if(m.lid)for(const e of rig.svg.querySelectorAll('.eye-lid'))animate(e,track(m.lid.map(([t,v,e])=>[t,`scaleY(${v})`,e])));
 if(m.smile){
  for(const e of rig.svg.querySelectorAll('.happy-eye'))animate(e,track(m.smile,'opacity'));
  for(const e of rig.svg.querySelectorAll('.eye-lid'))animate(e,track(m.smile.map(([t,v])=>[t,1-v]),'opacity'));
 }
 if(m.ground)animate(rig.by('ground'),track(m.ground));
 if(m.shadow)animate(rig.by('ground'),track(m.shadow.map(([t,v])=>[t,`scaleX(${v})`])));
 const anglePoints=m.turn?[[0,initial],[.25,-90],[.46,0],[.72,90],[1,initial]]:
  m.yaw?.map(([p,delta])=>[p,initial+delta]);
 if(anglePoints){
  const started=performance.now();
  const draw=elapsed=>{
   const p=clamp(elapsed/m.ms,0,1);
   const next=anglePoints.findIndex(([t])=>t>=p);
   const [u,x]=anglePoints[Math.max(0,next-1)], [v,y]=anglePoints[Math.max(0,next)];
   const r=v===u?0:(p-u)/(v-u);
   rig.setAngle(lerp(x,y,r*r*(3-2*r)));
   return p;
  };
  const step=now=>{
   if(cancelled)return;
   try{if(draw(now-started)<1)raf=requestAnimationFrame(step);}
   catch(error){failure(error);}
  };
  if(seek===undefined)raf=requestAnimationFrame(step);
  else draw(seek);
 }
 }catch(error){
  cancel();
  throw error;
 }
 return cancel;
}
