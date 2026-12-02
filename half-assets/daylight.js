// Sample two depths of foliage between the sun and the photographed surface.
function makeDaylight(canvas, padding=0, bounds=null) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const span=1+2*padding;
  const extent=bounds||{x:-padding,y:-padding,width:span,height:span};
  const resolution=Math.min(360,900/Math.max(extent.width,extent.height));
  const w = canvas.width = Math.max(1,Math.round(resolution*extent.width)), h = canvas.height = Math.max(1,Math.round(resolution*extent.height*198/360));
  const pixels = ctx.createImageData(w, h);
  const size = 256, mask = size - 1;
  let seed = 7047;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function field() {
    const values = Float32Array.from({length:size*size}, random);
    return (x,y) => {
      const i=Math.floor(x), j=Math.floor(y);
      let u=x-i,v=y-j; u=u*u*(3-2*u);v=v*v*(3-2*v);
      const top=(j&mask)*size, bottom=((j+1)&mask)*size;
      const left=i&mask,right=(i+1)&mask;
      return (values[top+left]*(1-u)+values[top+right]*u)*(1-v)
        +(values[bottom+left]*(1-u)+values[bottom+right]*u)*v;
    };
  }
  const near=field(),far=field();
  const surface=Array.from({length:w*h},(_,i)=>{
    const x=(i%w)/w*extent.width+extent.x,y=Math.floor(i/w)/h*extent.height+extent.y;
    const outside=bounds?Math.min(1,Math.max(0,-x,x-1,-y,y-1)*4):0;
    const depth=Math.max(0,y-.82)*(1-outside);
    // The same rays spread across more floor when seen from the front.
    const u=x+.30*y+depth*.92,v=y+depth*3.6;
    const band=(v-.36-.31*Math.sin(u*5.4))/.32;
    const sun=(.85*Math.exp(-band*band)+.56*Math.exp(-((v-1.17)**2)/.12))*(1-outside)+.85*outside;
    const shaftWidth=.024+.018*y;
    const floor=Math.min(1,depth/.025);
    const pool=Math.exp(-((v-1.18)**2)/.19);
    return {u,v,sun,y,shaftWidth,floor,pool};
  });
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let last=-Infinity;
  return (now,boundary,intensity,beamMix=0)=>{
    if(now-last<40)return;
    last=now;
    const t=motion.matches?0:now*.001;
    const gust=.58*Math.sin(t*.84)+.30*Math.sin(t*1.54+.5)+.12*Math.sin(t*2.3);
    const drift=Math.sin(t*.69+1.9);
    const breeze=.5+.5*Math.sin(t*.48+.65*Math.sin(t*.31));
    const beamLeft=.39+.029*gust, beamRight=.79-.026*drift;
    const inks=[[167,153,249],[234,220,172]].map(side=>
      side.map((val,j)=>[242,233,211][j]+(val-[242,233,211][j])*intensity));
    for(let i=0;i<surface.length;i++){
      const {u,v,sun,y,shaftWidth,floor,pool}=surface[i];
      const shaft=Math.exp(-(((u-beamLeft)/shaftWidth)**2))+.72*Math.exp(-(((u-beamRight)/(shaftWidth*1.2))**2));
      const sampleX=(i%w)/w*extent.width+extent.x;
      const distance=boundary-sampleX;
      const fold=Math.max(0,1-Math.abs(distance)/.042)*intensity;
      const projectedU=u+fold*.055*(1-floor);
      const projectedV=v-fold*.07*(1-floor);
      const sway=gust*(.4+.55*y)+.28*Math.sin(v*6+t*.93);
      const opening=.56*near(projectedU*24+sway*1.7,projectedV*11+drift*.15)
        +.30*far(projectedU*41-sway*.92,projectedV*19+gust*.30)
        +.14*near(projectedU*69+drift*.31,projectedV*33-sway);
      let a=Math.max(0,Math.min(1,(opening-.43)*3.9));
      a=a*a*(3-2*a)*Math.min(1,sun)*(.81+.19*breeze)+shaft*(.13+.27*breeze)*(.23+opening*opening);
      // Open the foliage pattern without lifting the unlit wall uniformly.
      a=.08*sun+Math.pow(Math.max(0,a),1.21)*1.17;
      a=a*(1+intensity*(floor*pool*.50-.19*(1-floor)))+fold*fold*(.035+.08*opening)*y;
      // Keep exactly the room's canopy pattern and motion. Subtract only its
      // ambient floor in the opening, so unlit areas remain genuinely black.
      if(beamMix>0){
       const darkCanopy=Math.max(0,a-.075);
       a=a*(1-beamMix)+darkCanopy*beamMix;
      }
      const ink=inks[sampleX<boundary?0:1].map(c=>c*(1-beamMix)+245*beamMix), k=i*4;
      const core=Math.min(.34,Math.max(0,opening-.58)*sun*1.8);
      for(let c=0;c<3;c++)pixels.data[k+c]=ink[c]+(255-ink[c])*core;
      pixels.data[k+3]=Math.round(a*(174+24*intensity));
    }
    ctx.putImageData(pixels,0,0);
    if(bounds)ctx.clearRect(-extent.x/extent.width*w,-extent.y/extent.height*h,w/extent.width,h/extent.height);
  };
}

// Render a continuation in viewport coordinates; only its opacity changes on entry.
function makeAtmosphereLight(canvas,frame){
 let draw=()=>{},dirty=true;
 const invalidate=()=>{dirty=true;};
 window.addEventListener('resize',invalidate,{passive:true});
 window.addEventListener('scroll',invalidate,{passive:true});
 new ResizeObserver(invalidate).observe(frame);
 return (now,boundary,intensity)=>{
  if(dirty){
   const rect=frame.getBoundingClientRect();
   draw=makeDaylight(canvas,0,{x:-rect.left/rect.width,y:-rect.top/rect.height,width:window.innerWidth/rect.width,height:window.innerHeight/rect.height});
   dirty=false;
  }
  draw(now,boundary,intensity,1);
 };
}
