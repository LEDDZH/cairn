const art=String.raw`<svg class="stone-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" aria-hidden="true">
<defs>
 <g id="grain-defs"></g>
 <clipPath id="rock-cut"><path id="cut"/></clipPath>
 <radialGradient id="contact-ink"><stop stop-color="#21241c" stop-opacity=".49"/><stop offset="1" stop-color="#21241c" stop-opacity="0"/></radialGradient>
</defs>
<ellipse id="ground" cx="120" cy="176" rx="86" ry="10" fill="url(#contact-ink)"/>
<g id="rig">
 <path id="outline" fill="#343a32"/>
 <g clip-path="url(#rock-cut)">
  <path id="shoulder" fill="#737768" opacity=".36"/>
  <path id="baseShade" fill="#262b26" opacity=".55"/>
  <path id="facet" fill="#8b8b71" opacity=".12"/>
  <g id="grain" opacity=".60"></g>
  <path id="bed" fill="none" stroke="#a7a384" stroke-width="1.25" stroke-opacity=".43" stroke-linecap="round"/>
  <path id="flank" fill="none" stroke="#a29b78" stroke-width="1" stroke-opacity=".29" stroke-linecap="round"/>
  <path id="chip" fill="none" stroke="#888971" stroke-width="1.1" stroke-opacity=".53" stroke-linecap="round"/>
 </g>
 <g id="face" clip-path="url(#rock-cut)"></g>
</g>
</svg>`;

const profiles=[
 [[71,168],[56,154],[51,130],[54,108],[69,88],[94,67],[111,53],[130,44],[149,48],[164,68],[178,98],[187,117],[192,146],[181,164],[158,172],[102,174]],
 [[57,169],[44,154],[39,129],[43,105],[59,88],[83,77],[105,57],[129,47],[152,47],[170,66],[186,86],[198,113],[201,141],[195,163],[167,170],[92,174]],
 [[50,167],[38,155],[30,131],[32,108],[48,91],[76,78],[105,61],[132,48],[152,44],[173,55],[185,78],[202,100],[209,129],[204,156],[183,171],[87,174]],
 [[56,169],[43,153],[38,128],[43,106],[62,85],[85,75],[112,57],[135,43],[156,45],[171,62],[184,86],[197,106],[202,131],[198,154],[174,171],[90,174]],
 [[67,169],[55,156],[50,133],[55,112],[69,88],[91,71],[111,56],[130,42],[149,44],[166,63],[177,84],[189,110],[192,136],[186,158],[166,171],[95,174]]
];
const rad=Math.PI/180;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const xy=(x,y)=>x.toFixed(2)+','+y.toFixed(2);
function roundedPath(p){
 const at=i=>p[(i+p.length)%p.length];
 let d='M'+xy(...p[0]);
 for(let i=0;i<p.length;i++){
  const [a,b,c,e]=[at(i-1),at(i),at(i+1),at(i+2)];
  d+='C'+xy(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6)+' '+xy(c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6)+' '+xy(...c);
 }
 return d+'Z';
}
function rigStone(root,grainData,{eyeStrategy='occlusion'}={}){
 root.innerHTML=art;
 const svg=root.querySelector('svg');
 const by=id=>svg.querySelector('#'+id);
 const stripCount=32;
 by('grain-defs').innerHTML='<image id="mineral-map" width="264" y="19" height="178" preserveAspectRatio="none"/>'+
  Array.from({length:stripCount},(_,i)=>`<clipPath id="strip-${i}"><rect y="19" height="178"/></clipPath>`).join('');
 by('mineral-map').setAttribute('href',grainData);
 by('grain').innerHTML=Array.from({length:stripCount},(_,i)=>`<g clip-path="url(#strip-${i})"><use href="#mineral-map"/></g>`).join('');
 const strips=Array.from(by('grain').children,(group,i)=>({group,use:group.firstElementChild,cut:by('strip-'+i).firstElementChild}));

 by('face').innerHTML=[0,1].map(i=>`<g id="eye${i}"><defs><clipPath id="iris${i}"><path d="M-17 1C-18-8-10-16 0-16C10-16 16-10 17 0C17 10 10 16 0 16C-10 17-17 10-17 1Z"/></clipPath></defs><g class="eye-lid"><path d="M-17 1C-18-8-10-16 0-16C10-16 16-10 17 0C17 10 10 16 0 16C-10 17-17 10-17 1Z" fill="#eee7d7"/><g clip-path="url(#iris${i})"><path d="M-19-18H19V-12Q1-7-19-12Z" fill="#aa9c80" opacity=".44"/><g class="pupil"><ellipse cx="1" cy="1" rx="9.6" ry="10.6" fill="#202720"/><ellipse cx="-2.4" cy="-3.2" rx="1.5" ry="1.2" fill="#e8dabb" opacity=".7"/></g></g></g><path class="happy-eye" d="M-13 3 Q-.5 -12 13 2" fill="none" stroke="#eee7d7" stroke-width="4.4" stroke-linecap="round" opacity="0"/></g>`).join('');
 const eyeEls=[by('eye0'),by('eye1')];
 let angle=0;
 function setAngle(value){
  angle=clamp(value,-90,90);
  const theta=angle*rad;
  const step=(angle+90)/45;
  const a=Math.min(3,Math.floor(step)), t=step-a;
  const points=profiles[a].map((point,i)=>point.map((v,j)=>{
   const s=profiles[a+1][i][j];
   const tangentA=(s-profiles[Math.max(0,a-1)][i][j])/2;
   const tangentB=(profiles[Math.min(4,a+2)][i][j]-v)/2;
   const t2=t*t,t3=t2*t;
   return (2*t3-3*t2+1)*v+(t3-2*t2+t)*tangentA+(-2*t3+3*t2)*s+(t3-t2)*tangentB;
  }));
  const path=roundedPath(points);
  by('cut').setAttribute('d',path);
  by('outline').setAttribute('d',path);
  const span=86-14*Math.abs(Math.sin(theta));
  const drift=25*Math.sin(theta);
  const dx=u=>120+(span+3)*Math.sin(u+theta);
  for(let i=0;i<stripCount;i++){
   const {group,use,cut}=strips[i];
   const u0=lerp(-Math.PI,Math.PI,i/stripCount);
   const u1=lerp(-Math.PI,Math.PI,(i+1)/stripCount);
   const u=Math.max(u0,-Math.PI/2-theta), v=Math.min(u1,Math.PI/2-theta);
   if(v-u<.0001){group.setAttribute('display','none');continue;}
   group.removeAttribute('display');
   const w=dx(v)-dx(u), source=(u+Math.PI)*264/(2*Math.PI);
   const k=w/((v-u)*264/(2*Math.PI));
   cut.setAttribute('x',dx(u).toFixed(3));
   cut.setAttribute('width',(w+.22).toFixed(3));
   use.setAttribute('transform',`matrix(${k.toFixed(5)} 0 0 1 ${(dx(u)-source*k).toFixed(3)} 0)`);
  }
  by('ground').setAttribute('rx',String(span));
  by('ground').setAttribute('cx',String(120+Math.sin(theta)*1.3));
  by('shoulder').setAttribute('d',`M21 135Q${56+drift} 67 ${107+drift} 58L158 24L208 53Q${166+drift*.5} 67 ${145+drift} 74Q${97+drift} 74 74 111L47 153Z`);
  by('baseShade').setAttribute('d',`M27 144Q${83+drift} 166 119 152Q${157+drift} 149 207 116L225 187H20Z`);
  by('facet').setAttribute('d',`M${104+drift} 77Q${135+drift} 66 ${161+drift} 72L213 106 192 136Q${153+drift} 126 ${124+drift} 112Z`);
  function line(from,to,faceY,slope){
   let d='',visible=false;
   for(let k=0;k<=64;k++){
    const u=lerp(from,to,k/64), v=u+theta;
    if(Math.cos(v)<=0.015){visible=false;continue;}
    const x=dx(u);
    const y=faceY+slope*Math.sin(u*.87)+2*Math.cos(v)+2.1*Math.sin(u*9)+.6*Math.sin(u*23);
    d+=(visible?'L':'M')+xy(x,y);
    visible=true;
   }
   return d;
  }
  by('bed').setAttribute('d',line(-2.8,-2.16,138,-6)+line(-1.96,-1.34,143,-8)+line(-1.19,-.79,144,-8)+line(.53,.88,151,8)+line(1.02,1.44,149,8)+line(1.58,2.5,150,8));
  by('flank').setAttribute('d',line(-2.45,-1.7,153,-5)+line(-1.35,-1.09,150,-4)+line(.74,1.3,160,3)+line(1.65,2.27,162,3));
  by('chip').setAttribute('d',line(-1.9,-.56,76,6)+line(.79,1.24,159,-5));
  function horizontalBounds(y){
   const xs=[];
   for(let i=0;i<points.length;i++){
    const [x0,y0]=points[i], [x1,y1]=points[(i+1)%points.length];
    if((y0<=y&&y<y1)||(y1<=y&&y<y0))xs.push(lerp(x0,x1,(y-y0)/(y1-y0)));
   }
   return [Math.min(...xs),Math.max(...xs)];
  }
  const eyes=[-.36,.29].map((u,i)=>{
   const v=u+theta;
   const depth=Math.cos(v);
   const projected=120+(span-11)*Math.sin(v);
   const y=(i===0?105:109)+2*(1-depth);
   const width=Math.max(.025,depth)*(i===0?1.05:.95);
   const height=(i===0?1.015:.94);
   const top=horizontalBounds(y-12), bottom=horizontalBounds(y+12);
   const margin=18*width+4.5;
   const x=clamp(projected,Math.max(top[0],bottom[0])+margin,Math.min(top[1],bottom[1])-margin);
   return {x,y,width,height,depth,lo:Math.max(top[0],bottom[0])+margin,hi:Math.min(top[1],bottom[1])-margin,
    opacity:clamp((depth-.008)/.16,0,1)};
  });
  const left=eyes[0],right=eyes[1];
  const far=left.depth<right.depth?left:right;
  const edge=17.7;
  const gap=()=>right.x-left.x-edge*(left.width+right.width);
  if(eyeStrategy==='spacing'&&gap()<4){
   const signed=far===left?-1:1;
   far.x=clamp(far.x+signed*(4-gap()),far.lo,far.hi);
   far.width=Math.min(far.width,Math.max(.025,far.width+(gap()-1.4)/edge));
  }
  if(eyeStrategy!=='baseline'){
   const fade=clamp((gap()-.04)/1.24,0,1);
   const edgeBand=.13;
   const eased=fade<edgeBand?fade*fade/(2*edgeBand*(1-edgeBand)):
    fade>1-edgeBand?1-(1-fade)**2/(2*edgeBand*(1-edgeBand)):(fade-edgeBand/2)/(1-edgeBand);
   far.opacity*=eased;
  }
  eyes.forEach(({x,y,width,height,opacity},i)=>{
   eyeEls[i].setAttribute('transform',`translate(${x} ${y}) scale(${width} ${height})`);
   eyeEls[i].setAttribute('opacity',String(opacity));
  });
 }
 setAngle(0);
 return {svg,by,setAngle,getAngle:()=>angle};
}


