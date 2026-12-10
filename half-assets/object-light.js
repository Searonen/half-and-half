// Chroma sampled from the shadows and lit wall of each existing room photograph.
// The same ramps apply to the six cutouts, whether their pixels come from the
// relighting canvas or directly from the original image.
function makeObjectPalette(b){
 const svg='http://www.w3.org/2000/svg';
 const filter=document.createElementNS(svg,'filter');
 filter.id='object-palette-'+b.id;
 filter.setAttribute('color-interpolation-filters','sRGB');
 const transfer=document.createElementNS(svg,'feComponentTransfer');
 const channels=['R','G','B'].map(channel=>{
  const curve=document.createElementNS(svg,'feFunc'+channel);
  curve.setAttribute('type','table');
  transfer.append(curve);
  return curve;
 });
 filter.append(transfer);
 document.querySelector('body > svg defs').append(filter);
 const levels=Array.from({length:17},(_,i)=>i*255/16);
 const chroma=rgb=>{
  const gray=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
  return rgb.map(channel=>channel-gray);
 };
 const ramp=(shadow,highlight)=>{
  const dark=chroma(shadow),light=chroma(highlight);
  return levels.map(tone=>{
   const t=tone/255;
   const offsets=dark.map((offset,c)=>offset+(light[c]-offset)*t);
   // Keep neutral endpoints and leave room for the photographic tonal range.
   const strength=Math.min(1.16,tone/-Math.min(...offsets),(255-tone)/Math.max(...offsets));
   return offsets.map(offset=>offset*strength);
  });
 };
 const father=ramp([89,94,124],[139,132,153]);
 // Match the gentle warm shift applied to the right room.
 const mother=ramp([125,117,79],[153,140,101]);
 let previousTint=-1,previousMix=-1;
 return (tint,mix)=>{
  if(!tint||(tint===previousTint&&mix===previousMix))return;
  channels.forEach((curve,c)=>{
   const table=levels.map((tone,i)=>{
    const offset=father[i][c]+(mother[i][c]-father[i][c])*mix;
    return ((tone+offset*tint)/255).toFixed(5);
   });
   curve.setAttribute('tableValues',table.join(' '));
  });
  if(previousTint<0)b.el.style.setProperty('--object-palette','url(#'+filter.id+')');
  previousTint=tint;previousMix=mix;
 };
}

// Relight photographic albedo, instead of laying a light texture over the photo.
// Each pixel has a surface depth and normal. The room's foliage light is sampled
// along the incoming ray, so its projection bends as surface depth changes.
function makeObjectLight(bodies){
 const roomLight=document.querySelector('.daylight'),roomContext=roomLight.getContext('2d'),maps=[];
 const focusPoints={
  clock:[.48,.46],piano:[.47,.58],snoopy:[.57,.3],
  bed:[.54,.64],ring:[.59,.59],painting:[.45,.48]
 };
 function photograph(ctx,image,w,h,[focusX,focusY]){
  ctx.drawImage(image,0,0,w,h);
  const source=ctx.getImageData(0,0,w,h);
  ctx.clearRect(0,0,w,h);
  ctx.save();
  ctx.filter='blur('+clamp(Math.max(w,h)*.006,.8,2)+'px)';
  ctx.drawImage(image,0,0,w,h);
  ctx.restore();
  const soft=ctx.getImageData(0,0,w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4,dx=x/w-focusX,dy=y/h-focusY;
   // Keep one part of the photo in focus and let the edges fall away gently.
   const mix=clamp((dx+.22*dy)**2*2.1+dy*dy*3.8,.03,.88);
   const sharpAlpha=source.data[i+3]*(1-mix),softAlpha=soft.data[i+3]*mix;
   const coverage=sharpAlpha+softAlpha;
   if(coverage<1)continue;
   for(let c=0;c<3;c++)source.data[i+c]=(source.data[i+c]*sharpAlpha+soft.data[i+c]*softAlpha)/coverage;
   source.data[i+3]=coverage;
  }
  return source;
 }
 for(const b of bodies){
  const canvas=document.createElement('canvas');canvas.className='object-light';canvas.setAttribute('aria-hidden','true');b.el.append(canvas);
  const ctx=canvas.getContext('2d');
  const prepare=()=>{
   const w=canvas.width=Math.max(60,Math.round(b.w*1.3)),h=canvas.height=Math.max(60,Math.round(b.h*1.3));
   let source;
   try{source=photograph(ctx,b.images[0],w,h,focusPoints[b.id]);}
   catch(error){
    if(error.name==='SecurityError'){canvas.remove();return;}
    throw error;
   }
   const out=ctx.createImageData(w,h),depth=new Float32Array(w*h),distance=new Float32Array(w*h),normals=new Float32Array(w*h*3),luminance=new Float32Array(w*h);
   for(let i=0;i<distance.length;i++)distance[i]=source.data[i*4+3]<128?0:1000;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;distance[i]=Math.min(distance[i],x?distance[i-1]+1:1,y?distance[i-w]+1:1);}
   for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;distance[i]=Math.min(distance[i],x<w-1?distance[i+1]+1:1,y<h-1?distance[i+w]+1:1);}
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=i*4;
    const z=objectSurface(b.id,x/(w-1),y/(h-1));
    // A narrow bevel at the alpha edge avoids turning flat panels into balloons.
    depth[i]=z-Math.max(0,1-distance[i]/Math.max(2,w*.025))*Math.min(z*.18,5);
    luminance[i]=source.data[k]*.2126+source.data[k+1]*.7152+source.data[k+2]*.0722;
   }
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,n=i*3;
    const nx=-(depth[y*w+Math.min(w-1,x+1)]-depth[y*w+Math.max(0,x-1)])/(2*b.w/w);
    const ny=-(depth[Math.min(h-1,y+1)*w+x]-depth[Math.max(0,y-1)*w+x])/(2*b.h/h);
    const length=Math.hypot(nx,ny,1);normals[n]=nx/length;normals[n+1]=ny/length;normals[n+2]=1/length;
   }
   maps.push({b,ctx,w,h,source,out,depth,normals,luminance});ctx.clearRect(0,0,w,h);b.el.classList.add('relit');
  };
  if(b.images[0].complete&&b.images[0].naturalWidth)prepare();else b.images[0].addEventListener('load',prepare,{once:true});
 }
 function sample(light,x,y){
  const px=clamp(x,0,1)*(light.width-1),py=clamp(y,0,1)*(light.height-1),ix=Math.floor(px),iy=Math.floor(py),tx=px-ix,ty=py-iy;
  const at=(a,b)=>light.data[(Math.min(light.height-1,b)*light.width+Math.min(light.width-1,a))*4+3]/198;
  return (at(ix,iy)*(1-tx)+at(ix+1,iy)*tx)*(1-ty)+(at(ix,iy+1)*(1-tx)+at(ix+1,iy+1)*tx)*ty;
 }
 let last=-Infinity;
 return (now,boundary)=>{
  if(now-last<60||!maps.length)return;last=now;
  const light=roomContext.getImageData(0,0,roomLight.width,roomLight.height);
  for(const map of maps){
   const {b,ctx,w,h,source,out,depth,normals,luminance}=map;
   const sign=b.x/world.w>boundary?-1:1,cs=Math.cos(b.a),sn=Math.sin(b.a);
   // A raking source makes the mattress top and the piano keyboard distinct
   // from their vertical faces. Ambient bounce keeps photographed detail open.
   const lx=sign*.53,ly=-.72,lz=.45;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=i*4,n=i*3,alpha=source.data[k+3];
    if(alpha<3){out.data[k+3]=0;continue;}
    const u=x/(w-1),v=y/(h-1),nx=normals[n],ny=normals[n+1],nz=normals[n+2];
    const rx=nx*cs-ny*sn,ry=nx*sn+ny*cs;
    const incidence=Math.max(0,lx*rx+ly*ry+lz*nz);
    const dx=(u-.5)*b.w,dy=(v-.5)*b.h,z=depth[i];
    // Trace the surface point back to the wall's projection plane.
    const px=(b.x+dx*cs-dy*sn-lx/lz*z)/world.w;
    const py=(b.y+dx*sn+dy*cs-ly/lz*z)/world.h;
    const canopy=sample(light,px,py);
    const direct=Math.pow(clamp(canopy*1.45,0,1),.85);
    const fill=.76+incidence*.10;
    const reflectedLight=direct*(.21+incidence*.30);
    const metal=b.id==='ring'?.095:b.id==='clock'?.025:.009;
    const specular=metal*Math.pow(Math.max(0,rx*lx*.55+ry*ly*.55+nz*.86),28)*direct;
    const gray=luminance[i];
    const ambient=gray*fill;
    const headroom=clamp((255-ambient)/110,0,1);
    const tone=ambient+(gray*reflectedLight+specular*170)*headroom;
    out.data[k]=out.data[k+1]=out.data[k+2]=tone;
    out.data[k+3]=alpha;
   }
   ctx.putImageData(out,0,0);
  }
 };
}
