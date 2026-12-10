// A single pinhole camera projects every wall and floor corner.
// The partition moves in world space: its back edge and front edge cannot move equally.
function makeRoomArchitecture(canvas){
 const ctx=canvas.getContext('2d');
 if(!ctx)return ()=>{};
 const width=1000,height=2000/3;
 canvas.width=1500;canvas.height=1000;
 const photos={};
 for(const side of ['father','mother']){const im=new Image();im.src='half-assets/wall-'+side+'.jpg';photos[side]=im;}
 const camera={x:500,y:300,distance:1000,focal:1016,vx:440,vy:300};
 const ceiling=600,back=600,front=-220;
 function project(p){const scale=camera.focal/(camera.distance+p[2]);return [camera.vx+(p[0]-camera.x)*scale,camera.vy+(camera.y-p[1])*scale];}
 function path(points){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();}
 function triangle(image,source,destination){
  const [s0,s1,s2]=source,[p0,p1,p2]=destination;
  const denominator=(s1[0]-s0[0])*(s2[1]-s0[1])-(s2[0]-s0[0])*(s1[1]-s0[1]);
  if(Math.abs(denominator)<.001)return;
  const a=((p1[0]-p0[0])*(s2[1]-s0[1])-(p2[0]-p0[0])*(s1[1]-s0[1]))/denominator;
  const c=((s1[0]-s0[0])*(p2[0]-p0[0])-(s2[0]-s0[0])*(p1[0]-p0[0]))/denominator;
  const b=((p1[1]-p0[1])*(s2[1]-s0[1])-(p2[1]-p0[1])*(s1[1]-s0[1]))/denominator;
  const d=((s1[0]-s0[0])*(p2[1]-p0[1])-(s2[0]-s0[0])*(p1[1]-p0[1]))/denominator;
  const center=[(p0[0]+p1[0]+p2[0])/3,(p0[1]+p1[1]+p2[1])/3];
  const clip=destination.map(p=>{const dx=p[0]-center[0],dy=p[1]-center[1],n=Math.hypot(dx,dy)||1;return [p[0]+dx/n*.45,p[1]+dy/n*.45];});
  ctx.save();path(clip);ctx.clip();ctx.transform(a,b,c,d,p0[0]-a*s0[0]-c*s0[1],p0[1]-b*s0[0]-d*s0[1]);ctx.drawImage(image,0,0);ctx.restore();
 }
 function face(corners,side,shade,crop=[.12,.04,.76,.74]){
  const points=corners.map(project),image=photos[side];
  ctx.save();path(points);ctx.clip();ctx.fillStyle=side==='father'?'#514779':'#998947';ctx.fill();
  if(image.complete&&image.naturalWidth){
   const subdivisions=6;
   const at=(u,v)=>{
    const p=corners[0].map((_,i)=>(1-v)*((1-u)*corners[0][i]+u*corners[1][i])+v*((1-u)*corners[3][i]+u*corners[2][i]));
    return {p:project(p),uv:[(crop[0]+u*crop[2])*image.naturalWidth,(crop[1]+v*crop[3])*image.naturalHeight]};
   };
   for(let y=0;y<subdivisions;y++)for(let x=0;x<subdivisions;x++){
    const q=[at(x/subdivisions,y/subdivisions),at((x+1)/subdivisions,y/subdivisions),at((x+1)/subdivisions,(y+1)/subdivisions),at(x/subdivisions,(y+1)/subdivisions)];
    for(const ids of [[0,1,2],[0,2,3]])triangle(image,ids.map(i=>q[i].uv),ids.map(i=>q[i].p));
   }
  }
  if(shade){ctx.fillStyle='rgba(8,8,13,'+shade+')';ctx.fillRect(0,0,width,height);}
  ctx.restore();
 }
 let last=-Infinity;
 return (now,boundary)=>{
  if(now-last<40)return;last=now;
  ctx.setTransform(1.5,0,0,1.5,0,0);ctx.clearRect(0,0,width,height);ctx.fillStyle='#38333e';ctx.fillRect(0,0,width,height);
  // The front edge is exactly the existing interaction boundary in screen space.
  const split=camera.x+(boundary*width-camera.vx)*camera.distance/camera.focal,thickness=10;
  const left=split-thickness/2,right=split+thickness/2;
  // Floor, back wall and outer walls share the same coordinates and camera.
  face([[0,0,front],[left,0,front],[left,0,back],[0,0,back]],'father',.20,[.05,.85,.9,.14]);
  face([[right,0,front],[1000,0,front],[1000,0,back],[right,0,back]],'mother',.14,[.05,.85,.9,.14]);
  face([[0,ceiling,back],[left,ceiling,back],[left,0,back],[0,0,back]],'father',.03);
  face([[right,ceiling,back],[1000,ceiling,back],[1000,0,back],[right,0,back]],'mother',.02);
  face([[0,ceiling,front],[0,ceiling,back],[0,0,back],[0,0,front]],'father',.24);
  face([[1000,ceiling,back],[1000,ceiling,front],[1000,0,front],[1000,0,back]],'mother',.16);
  // Only the side facing the camera is visible. Its projected width follows depth.
  if(camera.x<left)face([[left,ceiling,back],[left,ceiling,0],[left,0,0],[left,0,back]],'father',.32);
  if(camera.x>right)face([[right,ceiling,0],[right,ceiling,back],[right,0,back],[right,0,0]],'mother',.24);
  face([[left,ceiling,0],[right,ceiling,0],[right,0,0],[left,0,0]],camera.x<split?'father':'mother',.17,[.42,.04,.025,.74]);
  // Base lines meet their corners; there is no independent decorative rectangle.
  for(const x of [0,left,right,1000]){
   const p=project([x,0,back]),q=project([x,0,x===0||x===1000?front:0]);
   ctx.strokeStyle='#09080d35';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke();
  }
  const frontEdge=project([split,0,0]),backEdge=project([split,0,back]);
  canvas.dataset.frontEdge=frontEdge[0].toFixed(2);canvas.dataset.backEdge=backEdge[0].toFixed(2);
  canvas.dataset.roomDepth=String(back);
 };
}
