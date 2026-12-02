const frame=document.querySelector('.frame'),layer=document.querySelector('.objects'),poem=document.querySelector('.poem');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let boundary=.5,intensity=1,held=null,voice='',submitted=false;
const submitRow=document.querySelector('.submit-row'),submitButton=document.querySelector('.submit-arrangement');
const speaker=poem.querySelector('.speaker'),verse=poem.querySelector('.verse');
function updateReadingOverflow(){
 const needsScroll=!poem.hidden&&poem.scrollHeight>poem.clientHeight+1;
 poem.classList.toggle('can-scroll',needsScroll);
 if(needsScroll)poem.tabIndex=0;
 else poem.removeAttribute('tabindex');
}
const readingObserver=new ResizeObserver(updateReadingOverflow);
readingObserver.observe(poem);
readingObserver.observe(verse);
const roomQuotation=document.querySelector('.room-quotation');
function retireQuotation(){
 if(roomQuotation.hidden||roomQuotation.classList.contains('is-leaving'))return;
 roomQuotation.classList.add('is-leaving');
 roomQuotation.setAttribute('aria-hidden','true');
 if(reduced){roomQuotation.hidden=true;return;}
 const fade=roomQuotation.animate([{opacity:1},{opacity:0}],{duration:620,easing:'ease-out',fill:'forwards'});
 fade.onfinish=()=>{roomQuotation.hidden=true;};
}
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
 const images=['shared','father','mother'].map(t=>{const im=new Image();const plate=id==='piano'||id==='snoopy';
 const file={clock:'family-clock',ring:'diamond-ring',painting:'framed-ink-drawing'}[id]||id;
 im.src='half-assets/'+file+(plate?'-'+t:'')+'.png';
 im.className='plate-'+t;im.style.opacity=t==='shared'?1:0;im.alt='';im.draggable=false;el.append(im);return im;});
 el.style.setProperty('--silhouette','url("'+images[0].src+'")');
 const detail=new Image();
 detail.src=images[0].src;
 detail.className='sharp-detail';
 detail.alt='';detail.draggable=false;el.append(detail);
 layer.append(el);return {id,name,el,images,x,originalX:x,w,h,mass,y:world.floor-h/2,a:0,vx:0,vy:0,spin:0,tint:0};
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
 poem.classList.toggle('right',b.side==='mother');
 poem.classList.toggle('left',b.side==='father');
 const {lines}=stories[b.id][b.side];
 speaker.textContent=lines.length ? (b.side==='mother'?'Mom said:':'Dad said:') : '';
 const entries=lines.map(text=>{
  const entry=document.createElement('span');
  entry.className='verse-line';
  entry.textContent=text+' ';
  return entry;
 });
 speaker.getAnimations().forEach(animation=>animation.cancel());
 verse.replaceChildren(...entries);
 poem.hidden=!lines.length;
 poem.dataset.object=b.id;
 if(lines.length&&!reduced){
  const reveal=(entry,delay)=>entry.animate([{opacity:0},{opacity:1}],{
   duration:555,delay,easing:'ease-out',fill:'backwards'
  });
  reveal(speaker,0);
  entries.forEach((entry,index)=>reveal(entry,105+Math.min(index*60,540)));
 }
 poem.scrollTop=0;
 updateReadingOverflow();
}
const stampAudio=document.querySelector('.stamp-audio');
let landingAudio;

function soundStamp(){
 if(stampAudio.readyState>0)stampAudio.currentTime=0;
 // Start directly inside the button click's browser activation.
 void stampAudio.play().catch(()=>{});
}
function enableLandingSound(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return;
 try{
  landingAudio ||= new Audio();
  if(landingAudio.state!=='running')void landingAudio.resume().catch(()=>{});
 }catch{
  // Audio is optional when the browser cannot create a context.
 }
}
document.querySelector('.opening-begin').addEventListener('click',enableLandingSound);
function soundLanding(){
 if(landingAudio?.state!=='running')return;
 const now=landingAudio.currentTime;
 // A low bell body and uneven overtones, with a faint later reflection.
 for(const [pitch,volume,decay,delay] of [
  [392,.026,.88,0],
  [591,.010,.62,0],
  [963,.006,.37,0],
  [1485,.003,.18,0],
  [392,.005,.63,.11],
  [591,.0025,.40,.16]
 ]){
  const tone=landingAudio.createOscillator(),level=landingAudio.createGain();
  const start=now+delay;
  tone.frequency.value=pitch;
  level.gain.setValueAtTime(0,start);
  level.gain.linearRampToValueAtTime(volume,start+.014);
  level.gain.exponentialRampToValueAtTime(.00003,start+decay);
  tone.connect(level).connect(landingAudio.destination);
  tone.start(start);
  tone.stop(start+decay+.02);
  tone.onended=()=>{tone.disconnect();level.disconnect();};
 }
}
document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-sound]:enabled');
 if(button)void soundStamp();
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
 retireQuotation();
 b.el.classList.add('touched');
 enableLandingSound();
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
  // Let the colour develop from the point where the object was held.
  const c=Math.cos(b.a), s=Math.sin(b.a);
  const inkX=clamp(.5+(b.ox*c+b.oy*s)/b.w,0,1);
  const inkY=clamp(.5+(b.oy*c-b.ox*s)/b.h,0,1);
  el.style.setProperty('--contact',inkX*100+'% '+inkY*100+'%');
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
 return introduction.phase==='play'&&!submitted&&!held&&bodies.every(b=>b.side&&b.tint===1);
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
   b.el.style.setProperty('--ink-radius',(b.tint*155)+'%');
  }
  b.el.dataset.side=tintSide;
  b.images[1].style.opacity=colored&&tintSide==='father'?b.tint:0;
  b.images[2].style.opacity=colored&&tintSide==='mother'?b.tint:0;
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
 // Let the strike finish before reloading clears the audio context.
 setTimeout(()=>{
  window.scrollTo(0,0);
  location.reload();
 },Math.round((stampAudio.duration||.19)*1000)+40);
}
document.querySelector('.restart').onclick=returnToOpening;
document.querySelector('.back-to-opening').onclick=returnToOpening;
