function releaseLetters() {
  const heading = document.querySelector('.law-heading');
  if (heading.dataset.released) return;
  heading.dataset.released = 'true';
  heading.setAttribute('aria-live','polite');
  const svg = document.querySelector('.scattered-type');
  const card=document.querySelector('.photo-card');
  const main=heading.closest('main');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const smooth=n=>{const v=Math.min(1,Math.max(0,n));return v*v*(3-2*v);};
  const variation=n=>{const value=Math.sin(n*127.1+311.7)*43758.5453;return value-Math.floor(value);};
  let elapsed=0, previous=performance.now(), launched=false;
  let active=[];

  function launch(){
    const box=svg.getBoundingClientRect(), frame=card.getBoundingClientRect();
    const size=parseFloat(getComputedStyle(heading).fontSize);
    const left=frame.left-box.left, right=frame.right-box.left;
    const top=frame.top-box.top, bottom=frame.bottom-box.top;
    const inset=Math.max(7,Math.min(size*1.9,frame.left-size*.55,
      document.documentElement.clientWidth-frame.right-size*.55));
    const outerLeft=left-inset, outerRight=right+inset;
    const above=top-size*.7, below=bottom+inset;
    const radius=Math.min(32,inset+8);
    const route=document.createElementNS(svg.namespaceURI,'path');
    route.setAttribute('d',`M 0 ${above} H ${outerRight-radius}
      Q ${outerRight} ${above} ${outerRight} ${above+radius}
      V ${below-radius} Q ${outerRight} ${below} ${outerRight-radius} ${below}
      H ${outerLeft+radius} Q ${outerLeft} ${below} ${outerLeft} ${below-radius}
      V ${top+size}`);
    const length=route.getTotalLength();
    const entrance=outerRight-radius+size*4;
    const routeEnd=length-(bottom-top)*.28;
    const range=document.createRange(), node=heading.firstChild;
    for(const word of node.data.matchAll(/\S+/g)){
      for(let k=0;k<word[0].length;k++){
        const i=word.index+k, fraction=i/(node.length-1);
        range.setStart(node,i);range.setEnd(node,i+1);
        const rect=range.getBoundingClientRect();
        const glyph=document.createElementNS(svg.namespaceURI,'text');
        glyph.textContent=node.data[i];
        glyph.setAttribute('font-size',size);
        svg.append(glyph);
        active.push({glyph,route,length,start:rect.left-box.left,
          baseline:rect.bottom-box.top-size*.19,above,
          stop:entrance+fraction*(routeEnd-entrance)+(variation(i+23)-.5)*size*2.8,
          depart:elapsed+(node.length-1-i)*.105+variation(i)*.9,
          pace:.86+.28*variation(i+91),
          sway:variation(i+44), phase:i*.72});
      }
    }
    heading.style.opacity='0';
    launched=true;
  }

  function draw(now){
    if(main.classList.contains('arrangement-complete'))return;
    elapsed+=Math.min(.08,(now-previous)/1000);previous=now;
    if(!launched && elapsed>=1.4)launch();
    active=active.filter(letter=>{
      const {glyph,route,length,start,baseline,above,stop,depart,pace,sway,phase}=letter;
      const age=Math.max(0,elapsed-depart);
      const speed=length/25*pace;
      const travel=speed*(age-2.3*(1-Math.exp(-age/2.3)));
      const remaining=Math.max(0,stop-start-travel);
      const braking=Math.min(1,remaining/135);
      const distance=reduced.matches?stop:stop-remaining*(.5+.5*braking);
      const point=route.getPointAtLength(distance);
      const next=route.getPointAtLength(Math.min(length,distance+2));
      const peel=smooth(age/5.5);
      const tangent=Math.atan2(next.y-point.y,next.x-point.x);
      const flutter=Math.sin(phase+distance*.015);
      const angle=tangent*180/Math.PI*.57+(sway-.5)*52+flutter*11;
      const drift=peel*(4+16*sway+flutter*(2+5*sway));
      const x=point.x-Math.sin(tangent)*drift;
      const y=point.y+(baseline-above)*(1-peel)+Math.cos(tangent)*drift;
      glyph.setAttribute('transform',`translate(${x} ${y}) rotate(${angle*peel})`);
      if(distance===stop && letter.arrived===undefined)letter.arrived=elapsed;
      const dissolve=letter.arrived===undefined?0:smooth((elapsed-letter.arrived)/14);
      glyph.setAttribute('opacity',(1-(.33+sway*.20)*peel)*(1-.42*dissolve));
      glyph.setAttribute('fill',peel>.3?'#c4c0ba':'#cfc9bd');
      if(distance<stop)return true;
      if(dissolve<1)return true;
      return false;
    });
    if(active.length||!launched)requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
