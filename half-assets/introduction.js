// One continuous timeline for the opening and room reveal.
function makeIntroduction(frame,bodies,{reduced=false,onPlay=()=>{}}={}){
 const overlay=document.querySelector('.introduction');
 const cover=overlay.querySelector('.opening-cover'),quotation=document.querySelector('.room-quotation');
 const begin=overlay.querySelector('.opening-begin');
 const continueButton=document.querySelector('.quote-continue');
 const heading=cover.querySelector('.opening-heading');
 const inventory=cover.querySelector('.opening-inventory'),images=[...inventory.querySelectorAll('img')];
 const randomIndex=length=>Math.floor(Math.random()*length);
 function shuffled(indices){
  const order=[...indices];
  for(let i=order.length-1;i>0;i--){
   const j=randomIndex(i+1);
   [order[i],order[j]]=[order[j],order[i]];
  }
  return order;
 }
 const initialOrder=shuffled(images.map((_,index)=>index));
 const slotCount=images.length-1;
 const initialCount=1+randomIndex(slotCount);
 const sides=[initialOrder.slice(0,initialCount),initialOrder.slice(initialCount)];
 sides.forEach(slots=>{
  while(slots.length<slotCount)slots.push(null);
 });
 const duration=2240,rest=900;
 let phase='opening',phaseStart=0,quoteElapsed=0,layoutNeeded=true,ready=false;
 let elapsed=duration,restElapsed=0,lastNow=0;
 let moving,lastMoved,slotPositions=[],widths=[];
 const smooth=t=>t*t*t*(10+t*(-15+6*t));
 function setPhase(value){phase=value;frame.dataset.phase=value;document.body.dataset.phase=value;frame.inert=value!=='play';}
 function place(index,x){
  images[index].style.transform='translate3d('+x.toFixed(3)+'px,0,0)';
 }
 function updateGroups(){
  const counts=sides.map((slots,side)=>{
   const occupied=slots.filter(index=>index!==null);
   occupied.forEach(index=>{images[index].dataset.group=side?'right':'left';});
   return occupied.length;
  });
  inventory.dataset.groups=counts.join('–');
  return counts;
 }
 function slotX(side,slot,index){
  return slotPositions[side][slot]-widths[index]/2;
 }
 function paint(t){
  const {index,start,target}=moving;
  place(index,start+(target-start)*smooth(t));
 }
 function measure(){
  const width=inventory.clientWidth;
  if(width<=0||!images.every(image=>image.complete&&image.naturalWidth))return;
  const clearance=Math.min(40,Math.max(12,width*.03));
  const sideWidth=Math.max(0,(width-heading.getBoundingClientRect().width)/2-clearance);
  const gap=Math.min(12,width*.007,sideWidth/(3*slotCount));
  const cell=(sideWidth-gap*(slotCount-1))/slotCount;
  // Slots extend out from the title. Moving into an empty slot leaves every other object in place.
  slotPositions=[0,1].map(side=>Array.from({length:slotCount},(_,slot)=>{
   const offset=cell/2+slot*(cell+gap);
   return side?width-sideWidth+offset:sideWidth-offset;
  }));
  widths=images.map(image=>{
   const style=getComputedStyle(image);
   const maxWidth=parseFloat(style.maxWidth)||image.naturalWidth,maxHeight=parseFloat(style.maxHeight)||image.naturalHeight;
   return Math.min(cell,image.naturalWidth,maxWidth,maxHeight*image.naturalWidth/image.naturalHeight);
  });
  images.forEach((image,index)=>{image.style.width=widths[index]+'px';});
  sides.forEach((slots,side)=>slots.forEach((index,slot)=>{
   if(index!==null)place(index,slotX(side,slot,index));
  }));
  updateGroups();
  ready=true;elapsed=duration;
  inventory.classList.add('is-ready');
  layoutNeeded=false;restElapsed=0;
 }
 function advance(){
  const counts=sides.map(slots=>slots.filter(index=>index!==null).length);
  const eligibleSides=[0,1].filter(side=>counts[side]>1);
  const side=eligibleSides[randomIndex(eligibleSides.length)],destination=1-side;
  const sourceSlots=sides[side],destinationSlots=sides[destination];
  const available=sourceSlots.map((index,slot)=>index!==null&&index!==lastMoved?slot:-1).filter(slot=>slot!==-1);
  const sourceSlot=available[randomIndex(available.length)];
  const destinationSlot=destinationSlots.indexOf(null);
  const index=sourceSlots[sourceSlot];
  moving={index,start:slotX(side,sourceSlot,index),target:slotX(destination,destinationSlot,index)};
  sourceSlots[sourceSlot]=null;
  destinationSlots[destinationSlot]=index;
  lastMoved=index;
  images.forEach((image,i)=>{image.style.zIndex=i===index?'1':'0';});
  updateGroups();
  elapsed=0;restElapsed=0;
 }
 const invalidate=()=>{layoutNeeded=true;};
 const observer=new ResizeObserver(invalidate);observer.observe(inventory);observer.observe(heading);
 window.addEventListener('resize',invalidate,{passive:true});
 images.forEach(image=>image.addEventListener('load',invalidate,{once:true}));
 const resetClock=()=>{lastNow=0;};document.addEventListener('visibilitychange',resetClock);
 bodies.forEach(b=>{b.x=b.originalX;b.y=world.floor-b.h/2;b.a=0;});
 function revealRoom(now){
  if(phase!=='quote')return;
  continueButton.hidden=true;
  setPhase('flying');phaseStart=now;
  if(reduced)finish(now);
 }
 continueButton.addEventListener('click',()=>revealRoom(performance.now()));
 quotation.addEventListener('keydown',event=>{
  if(phase==='quote'&&(event.key==='Enter'||event.key===' ')){
   event.preventDefault();
   continueButton.click();
  }
 });
 begin.addEventListener('click',()=>{
  setPhase('quote');quoteElapsed=0;lastNow=0;
  quotation.hidden=false;
  continueButton.hidden=false;
  quotation.focus({preventScroll:true});
  overlay.inert=true;
  if(reduced){overlay.hidden=true;return;}
  overlay.classList.add('is-leaving');
  quotation.animate([{opacity:0},{opacity:1}],{
   delay:1120,duration:620,easing:'ease-in-out',fill:'backwards'
  });
 },{once:true});
 function finish(now){
  setPhase('play');overlay.hidden=true;observer.disconnect();window.removeEventListener('resize',invalidate);document.removeEventListener('visibilitychange',resetClock);
  frame.classList.add('room-ready');onPlay(now);
 }
 setPhase('opening');
 return {get phase(){return phase;},update(now){
  const dt=lastNow&&!document.hidden?Math.min(50,Math.max(0,now-lastNow)):0;lastNow=now;
  if(phase==='opening'){
   if(layoutNeeded)measure();
   if(ready&&!reduced){
    if(elapsed<duration){
     elapsed=Math.min(duration,elapsed+dt);
     paint(elapsed/duration);
    }else{restElapsed+=dt;if(restElapsed>=rest)advance();}
   }
  }
  if(phase==='quote'){
   quoteElapsed+=dt;if(quoteElapsed>=(reduced?4150:5530))revealRoom(now);
  }
  if(phase==='flying'&&now-phaseStart>1250)finish(now);
 }};
}
