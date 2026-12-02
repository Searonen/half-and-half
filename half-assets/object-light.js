// Relight photographic albedo, instead of laying a light texture over the photo.
// Each pixel has a surface depth and normal. The room's foliage light is sampled
// along the incoming ray, so its projection bends as surface depth changes.
function makeObjectLight(bodies){
 const roomLight=document.querySelector('.daylight'),roomContext=roomLight.getContext('2d'),maps=[];
 const palettes={
  father:[[.204,.169,.286],[.459,.412,.553],[.698,.608,.725],[.875,.796,.847],[1,.953,.929]],
  mother:[[.16,.13,.09],[.37,.32,.16],[.66,.55,.29],[.89,.77,.51],[1,.95,.80]]
 };
 function color(luma,side){
  const p=palettes[side],v=clamp(luma,0,.99999)*4,j=Math.floor(v),t=v-j;
  const rgb=p[j].map((x,c)=>(x+(p[j+1][c]-x)*t)*255);
  const gray=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
  return rgb.map(x=>clamp(gray+(x-gray)*(side==='father'?1.58:1.45),0,255));
 }
 for(const b of bodies){
  const canvas=document.createElement('canvas');canvas.className='object-light';canvas.setAttribute('aria-hidden','true');b.el.append(canvas);
  const ctx=canvas.getContext('2d');
  const prepare=()=>{
   const w=canvas.width=Math.max(60,Math.round(b.w*1.3)),h=canvas.height=Math.max(60,Math.round(b.h*1.3));
   ctx.drawImage(b.images[0],0,0,w,h);
   const source=ctx.getImageData(0,0,w,h),out=ctx.createImageData(w,h),depth=new Float32Array(w*h),distance=new Float32Array(w*h),normals=new Float32Array(w*h*3),albedo=new Float32Array(w*h*7);
   for(let i=0;i<distance.length;i++)distance[i]=source.data[i*4+3]<128?0:1000;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;distance[i]=Math.min(distance[i],x?distance[i-1]+1:1,y?distance[i-w]+1:1);}
   for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;distance[i]=Math.min(distance[i],x<w-1?distance[i+1]+1:1,y<h-1?distance[i+w]+1:1);}
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=i*4,luma=(source.data[k]*.2126+source.data[k+1]*.7152+source.data[k+2]*.0722)/255;
    const z=objectSurface(b.id,x/(w-1),y/(h-1));
    // A narrow bevel at the alpha edge avoids turning flat panels into balloons.
    depth[i]=z-Math.max(0,1-distance[i]/Math.max(2,w*.025))*Math.min(z*.18,5);
    const a=i*7;albedo[a]=luma*255;
    const cool=color(luma,'father'),warm=color(luma,'mother');
    for(let c=0;c<3;c++){albedo[a+1+c]=cool[c];albedo[a+4+c]=warm[c];}
   }
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,n=i*3;
    const nx=-(depth[y*w+Math.min(w-1,x+1)]-depth[y*w+Math.max(0,x-1)])/(2*b.w/w);
    const ny=-(depth[Math.min(h-1,y+1)*w+x]-depth[Math.max(0,y-1)*w+x])/(2*b.h/h);
    const length=Math.hypot(nx,ny,1);normals[n]=nx/length;normals[n+1]=ny/length;normals[n+2]=1/length;
   }
   maps.push({b,ctx,w,h,source,out,depth,normals,albedo,mix:null});ctx.clearRect(0,0,w,h);b.el.classList.add('relit');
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
  if(now-last<60)return;const elapsed=last===-Infinity?60:Math.min(120,now-last);last=now;
  const light=roomContext.getImageData(0,0,roomLight.width,roomLight.height);
  for(const map of maps){
   const {b,ctx,w,h,source,out,depth,normals,albedo}=map;
   const warm=b.x/world.w>boundary,sign=warm?-1:1,cs=Math.cos(b.a),sn=Math.sin(b.a),tint=b.el.classList.contains('touched')?b.tint:0;
   if(map.mix===null)map.mix=warm?1:0;
   map.mix+=((warm?1:0)-map.mix)*(1-Math.exp(-elapsed/180));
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
    const warmTint=tint*map.mix;
    const coolTint=tint*(1-map.mix);
    const illumination=.63-warmTint*.045-coolTint*.02+incidence*(.12+direct*(.92+warmTint*.11+coolTint*.09));
    const metal=b.id==='ring'?.24:b.id==='clock'?.045:.018;
    const specular=metal*Math.pow(Math.max(0,rx*lx*.55+ry*ly*.55+nz*.86),28)*direct;
    // Small photographic creases already live in the source; preserve them.
    const a=i*7;
    for(let c=0;c<3;c++){
     const colored=albedo[a+1+c]+(albedo[a+4+c]-albedo[a+1+c])*map.mix;
     const pigment=albedo[a]+(colored-albedo[a])*tint;
     const bounce=(warm?[6,5,3]:[5,4,8])[c]*tint;
     out.data[k+c]=clamp(pigment*illumination+bounce+specular*190,0,255);
    }
    out.data[k+3]=alpha;
   }
   ctx.putImageData(out,0,0);
  }
 };
}
