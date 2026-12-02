// One continuous timeline. No delayed animations, cancellation or vertical bounce.
function makeIntroduction(frame,bodies,{reduced=false,onPlay=()=>{}}={}){
 const overlay=document.querySelector('.introduction');
 const cover=overlay.querySelector('.opening-cover'),quotation=document.querySelector('.room-quotation');
 const begin=overlay.querySelector('.opening-begin');
 const continueButton=document.querySelector('.quote-continue');
 const stage=quotation.closest('.photograph');
 const inventory=cover.querySelector('.opening-inventory'),images=[...inventory.querySelectorAll('img')];
 const groups={left:[0,1,2],right:[3,4,5]};
 const duration=1420,rest=850;
 let phase='opening',phaseStart=0,quoteElapsed=0,layoutNeeded=true,ready=false;
 const layoutKey=group=>group.left.join(',')+'|'+group.right.join(',');
 const recentLayouts=[layoutKey(groups)];
 const randomIndex=length=>Math.floor(Math.random()*length);
 let elapsed=duration,restElapsed=0,lastNow=0;
 let starts=[],targets=[],positions=[],widths=[];
 function setPhase(value){phase=value;frame.dataset.phase=value;document.body.dataset.phase=value;frame.inert=value!=='play';}
 function calculateTargets(){
  const width=inventory.clientWidth,smallGap=width<400?9:18,groupGap=Math.min(88,Math.max(38,width*.14));
  const naturalTotal=widths.reduce((sum,value)=>sum+value,0);
  const scale=Math.min(1,(width-groupGap-smallGap*4)/naturalTotal);
  let x=(width-naturalTotal*scale-smallGap*4-groupGap)/2;
  const order=[...groups.left,...groups.right],result=[];
  order.forEach((index,slot)=>{
   result[index]=x;images[index].style.width=widths[index]*scale+'px';
   images[index].dataset.group=slot<groups.left.length?'left':'right';
   x+=widths[index]*scale+(slot===groups.left.length-1?groupGap:smallGap);
  });
  inventory.dataset.groups=groups.left.length+'–'+groups.right.length;
  return result;
 }
 function paint(){images.forEach((image,index)=>{image.style.transform='translate3d('+positions[index].toFixed(3)+'px,0,0)';});}
 function measure(){
  if(inventory.clientWidth<=0||!images.every(image=>image.complete&&image.naturalWidth))return;
  // Measure the CSS size limits without clearing an already visible inline width.
  widths=images.map(image=>{
   const style=getComputedStyle(image);
   const maxWidth=parseFloat(style.maxWidth)||image.naturalWidth,maxHeight=parseFloat(style.maxHeight)||image.naturalHeight;
   return image.naturalWidth*Math.min(1,maxWidth/image.naturalWidth,maxHeight/image.naturalHeight);
  });
  const newTargets=calculateTargets();
  if(!ready||reduced){positions=[...newTargets];starts=[...newTargets];targets=newTargets;ready=true;elapsed=duration;paint();inventory.classList.add('is-ready');}
  else {starts=[...positions];targets=newTargets;elapsed=0;}
  layoutNeeded=false;restElapsed=0;
 }
 function advance(){
  let candidate=null;
  for(let attempt=0;attempt<24;attempt++){
   const proposed={left:[...groups.left],right:[...groups.right]};
   const choices=[];
   if(proposed.left.length>1)choices.push('right');
   if(proposed.right.length>1)choices.push('left');
   const action=choices[randomIndex(choices.length)];
   const destination=proposed[action],source=proposed[action==='left'?'right':'left'];
   const [object]=source.splice(randomIndex(source.length),1);
   destination.splice(randomIndex(destination.length+1),0,object);
   if(!recentLayouts.includes(layoutKey(proposed))){candidate=proposed;break;}
  }
  // Keep the last settled arrangement if random trials only repeat recent states.
  if(!candidate){restElapsed=rest-250;return;}
  groups.left=candidate.left;groups.right=candidate.right;
  recentLayouts.push(layoutKey(groups));if(recentLayouts.length>8)recentLayouts.shift();
  starts=[...positions];targets=calculateTargets();elapsed=0;restElapsed=0;
 }
 const invalidate=()=>{layoutNeeded=true;};
 const observer=new ResizeObserver(invalidate);observer.observe(inventory);
 window.addEventListener('resize',invalidate,{passive:true});
 images.forEach(image=>image.addEventListener('load',invalidate,{once:true}));
 const resetClock=()=>{lastNow=0;};document.addEventListener('visibilitychange',resetClock);
 bodies.forEach(b=>{b.x=b.originalX;b.y=world.floor-b.h/2;b.a=0;});
 function fitRoom(){
  stage.style.setProperty('--quotation-height',quotation.offsetHeight+'px');
 }
 const quotationObserver=new ResizeObserver(fitRoom);
 quotationObserver.observe(quotation);
 function centerQuotation(){
  fitRoom();
  const previousOffset=parseFloat(quotation.style.getPropertyValue('--quote-offset'))||0;
  const box=quotation.getBoundingClientRect();
  const baseTop=box.top-previousOffset;
  quotation.style.transition='none';
  quotation.style.setProperty('--quote-offset',(window.innerHeight/2-baseTop-box.height/2)+'px');
 }
 function revealRoom(now){
  if(phase!=='quote')return;
  continueButton.hidden=true;
  quotation.style.transition='';
  quotation.style.setProperty('--quote-offset','0px');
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
  quotation.hidden=false;centerQuotation();
  continueButton.hidden=false;
  setPhase('quote');quoteElapsed=0;lastNow=0;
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
     const t=elapsed/duration,ease=t*t*t*(10+t*(-15+6*t));
     positions=starts.map((start,index)=>start+(targets[index]-start)*ease);paint();
    }else{restElapsed+=dt;if(restElapsed>=rest)advance();}
   }
  }
  if(phase==='quote'){
   if(layoutNeeded){centerQuotation();layoutNeeded=false;}
   quoteElapsed+=dt;if(quoteElapsed>=(reduced?4150:5530))revealRoom(now);
  }
  if(phase==='flying'&&now-phaseStart>1250)finish(now);
 }};
}
