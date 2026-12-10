const frame=document.querySelector('.frame'),layer=document.querySelector('.objects'),poem=document.querySelector('.poem');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let boundary=.5,intensity=1,held=null,voice='',submitted=false;
const submitRow=document.querySelector('.submit-row'),submitButton=document.querySelector('.submit-arrangement');
const verse=poem.querySelector('.verse'),storyOpening=verse.querySelector('.story-opening');
const speaker=storyOpening.querySelector('.speaker'),storyLead=storyOpening.querySelector('.story-lead');
function updateReadingOverflow(){
 const needsScroll=!poem.hidden&&poem.scrollHeight>poem.clientHeight+1;
 poem.classList.toggle('can-scroll',needsScroll);
 if(needsScroll)poem.tabIndex=0;
 else poem.removeAttribute('tabindex');
}
const readingObserver=new ResizeObserver(updateReadingOverflow);
readingObserver.observe(poem);
readingObserver.observe(verse);
const specs=[
 ['clock','Dad’s mantel clock',62,101,77,2],
 ['piano','Upright piano',260,259,198,8],
 ['snoopy','Snoopy',435,64,109,1],
 ['bed','Wooden double bed',600,253,198,6],
 ['ring','Diamond ring',780,70,52,1],
 ['painting','Framed drawing of a girl',900,100,115,2]
];
const poemOrder=['bed','clock','snoopy','painting','piano','ring'];
function arrangeEnding(){
 const voices={mother:[],father:[]};
 for(const id of poemOrder){
  const {side}=bodies.find(body=>body.id===id);
  voices[side].push(stories[id][side].ending);
 }
 const {mother,father}=voices;
 const majority=mother.length>=father.length?'mother':'father';
 const minority=majority==='mother'?'father':'mother';
 const pattern={
  0:[majority,majority,majority,majority,majority,majority],
  1:[majority,majority,majority,majority,majority,minority],
  2:[majority,minority,majority,majority,minority,majority],
  3:['mother','father','mother','father','mother','father']
 }[voices[minority].length];
 return pattern.map((side,index)=>{
  const startsThought=side!==pattern[index-1];
  const line=voices[side].shift().replace(/\.$/,'');
  const text=startsThought?line:line.replace(/^(Mom|Dad) said /,'That ');
  return {side,startsThought,text};
 });
}
const bodies=specs.map(([id,name,x,w,h,mass])=>{
 const el=document.createElement('button');el.className='item item-'+id;el.setAttribute('aria-label',name+'. Move using the arrow keys.');el.style.width=w/10+'%';el.style.height=h/10+'cqw';
 const image=new Image();
 const file={clock:'family-clock',ring:'diamond-ring',painting:'framed-ink-drawing',piano:'piano-shared',snoopy:'snoopy-shared'}[id]||id;
 image.src='half-assets/'+file+'.png';
 image.className='plate-shared';image.alt='';image.draggable=false;el.append(image);
 const images=[image];
 el.style.setProperty('--silhouette','url("'+images[0].src+'")');
 const detail=new Image();
 detail.src=images[0].src;
 detail.className='sharp-detail';
 detail.alt='';detail.draggable=false;el.append(detail);
 layer.append(el);
 const body={id,name,el,images,x,originalX:x,w,h,mass,y:world.floor-h/2,a:0,vx:0,vy:0,spin:0,tint:0};
 body.paintPalette=makeObjectPalette(body);
 return body;
});
layer.inert=true;
const introduction=makeIntroduction(frame,bodies,{reduced,onPlay(){
 layer.inert=false;
 frame.focus({preventScroll:true});
}});
const torn=new Set();
const paper=makePaperTear(frame);
paper.draw(6);
function speak(b){
 const key=b.id+'/'+b.side;
 if(key===voice)return;
 voice=key;
 const mother=b.side==='mother';
 poem.classList.toggle('right',mother);
 poem.classList.toggle('left',!mother);
 const {lead,lines}=stories[b.id][b.side];
 speaker.textContent=mother?'Mom said':'Dad said';
 storyLead.textContent=' '+lead;
 const entries=lines.map(text=>{
  const entry=document.createElement('span');
  entry.textContent=text;
  return entry;
 });
 const storyLines=[storyOpening,...entries];
 verse.replaceChildren(...storyLines);
 poem.hidden=false;
 poem.dataset.object=b.id;
 poem.getAnimations().forEach(animation=>animation.cancel());
 if(!reduced){
  const offset=mother?-1:1;
  poem.animate([
   {opacity:0,transform:'translateX('+offset*26+'px)'},
   {opacity:1,transform:'translateX(0)'}
  ],{duration:640,easing:'cubic-bezier(.22,.61,.36,1)'});
  storyLines.forEach((line,index)=>line.animate([{opacity:0},{opacity:1}],{
   duration:480,delay:90+Math.min(Math.max(0,index-1)*52,470),easing:'ease-out',fill:'backwards'
  }));
 }
 poem.scrollTop=0;
 updateReadingOverflow();
}

let soundContext;
const landingSounds={
 clock:[390,.18],piano:[305,.23],snoopy:[425,.15],
 bed:[280,.21],ring:[465,.16],painting:[350,.19]
};

function enableSound(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return;
 try{
  soundContext ||= new Audio();
  if(soundContext.state!=='running')return soundContext.resume().catch(()=>{});
 }catch{
  // The experience can continue if audio is unavailable.
 }
}

function softTap(pitch,duration,volume){
 if(soundContext?.state!=='running')return;
 const now=soundContext.currentTime;
 const partials=[[1,1,duration],[2.12,.15,duration*.46]];
 for(const [ratio,level,decay] of partials){
  const tone=soundContext.createOscillator(),gain=soundContext.createGain();
  tone.frequency.setValueAtTime(pitch*ratio*1.095,now);
  tone.frequency.exponentialRampToValueAtTime(pitch*ratio,now+.045);
  gain.gain.setValueAtTime(.0001,now);
  gain.gain.exponentialRampToValueAtTime(volume*level,now+.013);
  gain.gain.exponentialRampToValueAtTime(.0001,now+decay);
  tone.connect(gain).connect(soundContext.destination);
  tone.start(now);
  tone.stop(now+decay);
  tone.onended=()=>{tone.disconnect();gain.disconnect();};
 }
}

function soundLanding(body){
 const [pitch,duration]=landingSounds[body.id];
 softTap(pitch,duration,.09);
}

document.addEventListener('click',async event=>{
 if(!event.target.closest('button[data-sound]:enabled'))return;
 await enableSound();
 softTap(450,.13,.05);
},true);

function commit(b,side,velocityX=0,velocityY=0){

 const impression = new Image();
 impression.src = b.images[0].src;
 impression.alt = '';
 impression.style.width = b.w / world.w * 100 + '%';
 impression.style.height = b.h / world.h * 100 + '%';
 impression.style.left = (b.originalX - b.w / 2) / world.w * 100 + '%';
 impression.style.top = (world.floor - b.h) / world.h * 100 + '%';
 if(!torn.has(b))frame.querySelector('.impressions').append(impression);
 const center=boundary*world.w;
 const margin=15;
 b.divider=side==='father'?center-margin:center+margin;
 b.side=side;
 b.inFlight=true;
 b.awaitingLanding=true;
 b.rest=0;
 b.vx=velocityX;
 b.vy=velocityY;
 b.spin=clamp(velocityX/180/(1+b.mass*.15),-1.8,1.8);
 constrain(b);
 b.el.classList.add('placed');
 b.el.setAttribute('aria-label',b.name+(side==='mother'?'. With Mom.':'. With Dad.')+' Move again with the arrow keys.');
 torn.add(b);
 b.el.classList.add('touched');
 void enableSound();
 speak(b);
}
function local(e){const r=frame.getBoundingClientRect();return {x:(e.clientX-r.left)*world.w/r.width,y:(e.clientY-r.top)*world.h/r.height};}
function move(b,x,y){
 const distance=Math.hypot(x-b.x,y-b.y),steps=Math.max(1,Math.ceil(distance/7));
 const sx=b.x,sy=b.y;
 for(let i=1;i<=steps;i++){
  b.x=sx+(x-sx)*i/steps;b.y=sy+(y-sy)*i/steps;constrain(b);
  for(let j=0;j<3;j++){resolvePairs(bodies);bodies.forEach(other=>{if(!other.side)constrain(other);});}
  // At a wall or floor the free object can no longer yield.
  b.held=false;
  for(const other of bodies){if(other===b)continue;other.held=true;collide(b,other);other.held=false;constrain(b);}
  b.held=true;
 }

}
for(const b of bodies){
 const el=b.el;
 el.onclick=()=>{if(introduction.phase==='play'&&!submitted&&b.side)speak(b);};
 el.onpointerdown=e=>{
  if(introduction.phase!=='play'||submitted||held||e.button!==0)return;
  const {side,inFlight,awaitingLanding,vx,vy,spin}=b;
  b.beforeDrag={side,inFlight,awaitingLanding,vx,vy,spin};
  b.dragged=false;
  b.awaitingLanding=false;
  frame.classList.add('has-interacted');
  b.previousSide=b.side;b.side=null;b.inFlight=false;
  b.el.classList.add('is-held');
  const p=local(e);
 
  el.classList.add('touched');
  held=b;b.held=true;b.pointer=e.pointerId;b.startX=p.x;b.startY=p.y;b.ox=p.x-b.x;b.oy=p.y-b.y;
  b.samples=[{...p,time:e.timeStamp}];
  b.vx=b.vy=b.spin=0;
  el.setPointerCapture(e.pointerId);
 };
 el.onpointermove=e=>{
  if(held!==b||e.pointerId!==b.pointer)return;
  const p=local(e);
  if(!b.dragged&&Math.hypot(p.x-b.startX,p.y-b.startY)<=3)return;
  b.dragged=true;

  move(b,p.x-b.ox,p.y-b.oy);
  b.samples=b.samples.filter(sample=>e.timeStamp-sample.time<=110);
  b.samples.push({...p,time:e.timeStamp});
 };
 el.onpointerup=e=>{
  if(held!==b||e.pointerId!==b.pointer)return;
  const p=local(e);
  if(!b.dragged&&Math.hypot(p.x-b.startX,p.y-b.startY)<=3){
   Object.assign(b,b.beforeDrag);
   b.held=false;held=null;b.el.classList.remove('is-held');
   el.releasePointerCapture(e.pointerId);return;
  }
  const x=p.x-b.ox;
  const y=clamp((p.y-b.oy)/world.h,0,1);
  const side=x/world.w<boundary+paper.edgeAt(y)?'father':'mother';
  const recent=b.samples.filter(sample=>e.timeStamp-sample.time<=110);
  const start=recent[0],last=recent[recent.length-1];
  const duration=start&&last?(last.time-start.time)/1000:0;
  const factor=duration>.008?.70*Math.exp(-(e.timeStamp-last.time)/65)/duration:0;
  const vx=factor?clamp((last.x-start.x)*factor,-470,470):0;
  const vy=factor?clamp((last.y-start.y)*factor,-280,350):0;
  move(b,x,p.y-b.oy);
  commit(b,side,vx,vy);
  b.held=false;held=null;b.el.classList.remove('is-held');
  el.releasePointerCapture(e.pointerId);
 };
 el.onpointercancel=e=>{if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);};
 el.onlostpointercapture=()=>{
  if(held!==b)return;
  b.held=false;held=null;
  b.el.classList.remove('is-held');
  if(!b.dragged)Object.assign(b,b.beforeDrag);
  else if(!b.side&&b.previousSide)commit(b,b.previousSide);
 };
 el.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  if(introduction.phase!=='play'||submitted||held)return;
  el.classList.add('touched');
  frame.classList.add('has-interacted');
  const side=e.key==='ArrowLeft'?'father':'mother';
  b.side=null;
  b.x=clamp(b.x+(side==='father'?-65:65),b.w/2,world.w-b.w/2);
  if(side==='father')b.x=Math.min(b.x,boundary*world.w-b.w/2-20);
  else b.x=Math.max(b.x,boundary*world.w+b.w/2+20);
  commit(b,side);
 };
}
const drawDaylight=makeDaylight(frame.querySelector('.daylight'));

const objectLight=makeObjectLight(bodies);

const drawShadows=makeObjectShadows(frame,bodies);
for(const b of bodies)b.el.style.setProperty('--hint-delay', (b.id==='snoopy'?1.2:b.id==='ring'?4:30)+'s');
let previous=0,debt=0;
function canFinishDivision(){
 return introduction.phase==='play'&&!submitted&&!held&&
  bodies.every(b=>b.side&&b.tint===1&&b.paletteMix===Number(b.side==='mother'));
}

function animate(now){
 const dt=Math.min(.05,(now-previous)/1000);previous=now;
 introduction.update(now);
 if(introduction.phase==='opening'||introduction.phase==='quote'){requestAnimationFrame(animate);return;}
 debt=introduction.phase==='play'?debt+dt:0;

 while(debt>=1/120){step(bodies,1/120,soundLanding);debt-=1/120;}

 const diff=bodies.reduce((n,b)=>n+(b.side==='father'?1:b.side==='mother'?-1:0),0);
 const ease=1-Math.exp(-dt*(reduced?30:1.7));
 let leftLimit=.33,rightLimit=.67;
 for(const b of torn){
  if(b.held)continue;
  if(b.side==='father')leftLimit=Math.max(leftLimit,(b.x+b.w/2+15)/world.w);
  else rightLimit=Math.min(rightLimit,(b.x-b.w/2-15)/world.w);
 }
 const breath=introduction.phase==='play'&&!reduced?.007*Math.sin(now*.00019):0;
 const target=clamp(.5+diff*.06+breath,leftLimit,rightLimit);
 boundary+=(target-boundary)*ease;
 intensity=1;
 for(const b of torn){
  if(b.held)continue;
  b.divider=boundary*world.w+(b.side==='father'?-15:15);
 }
 drawDaylight(now,boundary,intensity);

 frame.style.setProperty('--boundary',boundary*100+'%');frame.style.setProperty('--intensity',intensity);
 for(const b of bodies){
  const tintSide=b.side || (b.x/world.w<boundary+paper.edgeAt(clamp(b.y/world.h,0,1))?'father':'mother');
  const colored=b.el.classList.contains('touched');
  if(colored){
   b.tint=reduced?1:Math.min(1,b.tint+dt/.32);
   const targetMix=Number(tintSide==='mother');
   const previousMix=b.paletteMix??targetMix;
   const mix=targetMix+(previousMix-targetMix)*Math.exp(-dt/.11);
   b.paletteMix=reduced||Math.abs(mix-targetMix)<.005?targetMix:mix;
   b.paintPalette(b.tint,b.paletteMix);
  }
  b.el.dataset.side=tintSide;
  b.el.style.left=b.x/10+'%';b.el.style.top=b.y/world.h*100+'%';b.el.style.transform='translate(-50%,-50%) rotate('+b.a+'rad)'+(b.openingTransform||'');
 }
 objectLight(now,boundary);

 drawShadows(now,boundary);
 submitRow.hidden=!(introduction.phase==='play'&&!submitted&&torn.size===bodies.length);
 submitButton.disabled=!canFinishDivision();
 if(!submitted)requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

submitButton.onclick=()=>{
 if(!canFinishDivision())return;
 submitted=true;
 submitRow.hidden=true;
 poem.hidden=true;
 frame.closest('main').classList.add('arrangement-complete');
 const ending=frame.querySelector('.ending'),output=ending.querySelector('.ending-verse');
 for(const {side,startsThought,text} of arrangeEnding()){
  const line=document.createElement('span');
  if(startsThought)line.dataset.voice=side;
  line.textContent=text;
  output.append(line);
 }
 ending.hidden=false;
 paper.separate(boundary,bodies);
 ending.focus({preventScroll:true});
};
function returnToOpening(){
 this.disabled=true;
 history.scrollRestoration='manual';
 // Let the navigation tap finish before reloading clears the audio context.
 setTimeout(()=>{
  window.scrollTo(0,0);
  location.reload();
 },170);
}
document.querySelector('.restart').onclick=returnToOpening;
document.querySelector('.back-to-opening').onclick=returnToOpening;
