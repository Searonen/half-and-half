// Room coordinates. Bodies are rigid rectangles with a fixed time step.
const roomRatio=Number(getComputedStyle(document.documentElement).getPropertyValue('--photo-ratio'))||1.5;
const world={w:1000,h:1000/roomRatio,floor:907.5/roomRatio}, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function corners(b){
 const c=Math.cos(b.a),s=Math.sin(b.a);
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>({x:b.x+i*b.w*c/2-j*b.h*s/2,y:b.y+i*b.w*s/2+j*b.h*c/2}));
}
function reportLanding(body,onLanding){
 if(!onLanding||!body.awaitingLanding)return;
 body.awaitingLanding=false;
 onLanding(body);
}
function constrain(b,onLanding){
 const p=corners(b), xs=p.map(v=>v.x),ys=p.map(v=>v.y);
 const left=b.side==='mother'?b.divider:0;
 const right=b.side==='father'?b.divider:world.w;
 const dx=Math.max(0,left-Math.min(...xs))-Math.max(0,Math.max(...xs)-right);
 const ceiling=Math.max(0,-Math.min(...ys)),floor=Math.max(0,Math.max(...ys)-world.floor);
 if(floor&&b.vy>0&&!b.held)reportLanding(b,onLanding);
 b.x+=dx;b.y+=ceiling-floor;
 if(dx&&b.vx*dx<0)b.vx=b.inFlight?-b.vx*.26:0;
 if(ceiling)b.vy=Math.max(0,b.vy);
 if(floor){ b.vy=b.inFlight&&b.vy>55?-b.vy*.22:0;b.vx*=.88;if(!b.held){b.a*=.955;b.spin*=.75;if(Math.abs(b.a)<.001)b.a=0;} }
}
function collide(a,b,onLanding){
 const pa=corners(a),pb=corners(b);let depth=Infinity,n;
 for(const angle of [a.a,a.a+Math.PI/2,b.a,b.a+Math.PI/2]){
  const x=Math.cos(angle),y=Math.sin(angle),project=p=>p.map(v=>v.x*x+v.y*y);
  const u=project(pa),v=project(pb),overlap=Math.min(Math.max(...u),Math.max(...v))-Math.max(Math.min(...u),Math.min(...v));
  if(overlap<=0)return;
  if(overlap<depth){depth=overlap;const sign=(b.x-a.x)*x+(b.y-a.y)*y<0?-1:1;n={x:x*sign,y:y*sign};}
 }
 const ia=a.held||(a.side&&!a.inFlight)?0:1/a.mass,ib=b.held||(b.side&&!b.inFlight)?0:1/b.mass,sum=ia+ib;
 if(!sum)return;
 const approach=(b.vx-a.vx)*n.x+(b.vy-a.vy)*n.y;
 if(approach<0&&Math.abs(n.y)>.65){
  const upper=n.y>0?a:b;
  if(upper.vy>0&&!upper.held)reportLanding(upper,onLanding);
 }
 for(const [body,q] of [[a,-ia/sum],[b,ib/sum]]){
  body.x+=q*n.x*depth;body.y+=q*n.y*depth;
  if(approach<0){body.vx-=q*n.x*approach;body.vy-=q*n.y*approach;}
 }
}
function resolvePairs(bodies,onLanding){
 for(let i=0;i<bodies.length;i++){
  for(let j=i+1;j<bodies.length;j++){
   const a=bodies[i],b=bodies[j];
   const reach=(a.w+a.h+b.w+b.h)/2;
   if(Math.abs(a.x-b.x)<reach && Math.abs(a.y-b.y)<reach)collide(a,b,onLanding);
  }
 }
}
function floorGap(body){
 return world.floor-Math.max(...corners(body).map(point=>point.y));
}
function nearestFloorSpace(body,bodies){
 const left=(body.side==='mother'?body.divider:0)+body.w/2;
 const right=(body.side==='father'?body.divider:world.w)-body.w/2;
 if(left>right)return;
 const floorTop=world.floor-body.h;
 const occupied=bodies.filter(other=>other!==body&&!other.held).map(other=>corners(other))
  .filter(points=>Math.max(...points.map(p=>p.y))>floorTop&&Math.min(...points.map(p=>p.y))<world.floor)
  .map(points=>[Math.min(...points.map(p=>p.x))-body.w/2-2,Math.max(...points.map(p=>p.x))+body.w/2+2]);
 const candidates=[clamp(body.x,left,right),left,right,...occupied.flat()];
 return candidates.filter(x=>x>=left&&x<=right&&occupied.every(([from,to])=>x<=from||x>=to))
  .sort((a,b)=>Math.abs(a-body.x)-Math.abs(b-body.x))[0];
}
function step(bodies,dt,onLanding){
 for(const b of bodies){
  if(!b.held&&(!b.side||b.inFlight)){
   b.vy+=1000*dt;
   b.x+=b.vx*dt;
   b.y+=b.vy*dt;
   b.a=clamp(b.a+b.spin*dt,-.35,.35);
   b.spin*=.98;
   constrain(b,onLanding);
  }
 }
 for(let i=0;i<8;i++){
  resolvePairs(bodies,onLanding);
  for(const b of bodies)if(!b.side||b.inFlight)constrain(b,onLanding);
 }
 for(const b of bodies){
  if(!b.inFlight)continue;
  const still=Math.hypot(b.vx,b.vy)<12&&Math.abs(b.spin)<.08;
  b.rest=still?b.rest+dt:0;
  if(b.rest>.18){
   if(floorGap(b)<=1){
    b.inFlight=false;
    b.vx=b.vy=b.spin=0;
   }else{
    // Keep gravity active on a stack so an object falls when its support moves.
    const space=nearestFloorSpace(b,bodies);
    b.rest=0;
    if(space!==undefined&&Math.abs(space-b.x)>2){
     b.vx=clamp((space-b.x)*2,-165,165);
    }
   }
  }
 }
}
