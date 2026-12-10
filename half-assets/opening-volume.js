// Photo-based relief volumes: a shaped front, a back and solid contour walls.
// These deliberately retain the source photograph rather than inventing unseen details.
function makeOpeningVolumes(bodies){
 const renderers=[];
 const vertex=`attribute vec3 position;attribute vec3 normal;attribute vec2 uv;
 uniform vec2 rotation;uniform float diameter;varying vec2 tex;varying vec3 n;varying float face;
 mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
 mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
 void main(){mat3 r=ry(rotation.y)*rx(rotation.x);vec3 p=r*position;float perspective=diameter*2.8/(diameter*2.8-p.z);
 gl_Position=vec4(p.xy*2./diameter*perspective,-p.z/diameter,1.);tex=uv;n=r*normal;face=normal.z;}`;
 const fragment=`precision mediump float;uniform sampler2D photo;uniform float warm;uniform float time;varying vec2 tex;varying vec3 n;varying float face;
 void main(){vec4 image=texture2D(photo,tex);if(abs(face)>.5&&image.a<.25)discard;
 float lum=dot(image.rgb,vec3(.2126,.7152,.0722));
 vec3 tint=mix(vec3(.70,.61,.85),vec3(.93,.84,.49),warm);
 vec3 pigment=mix(image.rgb,lum*tint, .72);
 if(face<.5)pigment=mix(pigment,vec3(lum)*tint,.7)*.72;
 vec3 light=normalize(vec3(-.6+warm*1.2,-.65,1.));
 float diffuse=max(0.,dot(normalize(n),light));
 float glint=pow(max(0.,dot(reflect(-light,normalize(n)),vec3(0.,0.,1.))),24.);
 float dapple=.91+.09*sin(tex.x*23.+tex.y*19.+time*.6);
 gl_FragColor=vec4(pigment*(.7+diffuse*.65)*dapple+vec3(1.,.93,.79)*glint*.14,1.);}`;
 for(const b of bodies){
  const canvas=document.createElement('canvas');canvas.className='opening-volume';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
  if(!gl)continue;
  const shader=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh;};
  let program;
  try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))continue;}catch(error){console.warn('Volume unavailable',error);continue;}
  const prepare=()=>{
   const grid=64,side=grid+1,source=document.createElement('canvas');source.width=source.height=side;
   const ctx=source.getContext('2d');ctx.drawImage(b.images[0],0,0,side,side);
   const pixels=ctx.getImageData(0,0,side,side).data,occupied=[];
   const at=(x,y)=>pixels[(y*side+x)*4+3]>90;
   for(let y=0;y<grid;y++)for(let x=0;x<grid;x++)occupied[y*grid+x]=at(x,y)&&at(x+1,y)&&at(x,y+1)&&at(x+1,y+1);
   const depth=(x,y)=>objectSurface(b.id,x/grid,y/grid);
   const back=-Math.min(b.w,b.h)*(b.id==='painting'?.025:.065),positions=[],normals=[],uvs=[];
   function point(x,y,z){return [(x/grid-.5)*b.w,(.5-y/grid)*b.h,z];}
   function quad(points,normal,coords){for(const j of [0,1,2,0,2,3]){positions.push(...points[j]);normals.push(...normal);uvs.push(...coords[j]);}}
   function frontPoint(x,y){return point(x,y,depth(x,y));}
   if(b.id!=='bed')for(let y=0;y<grid;y++)for(let x=0;x<grid;x++){
    if(!occupied[y*grid+x])continue;
    const coords=[[x/grid,y/grid],[(x+1)/grid,y/grid],[(x+1)/grid,(y+1)/grid],[x/grid,(y+1)/grid]];
    const front=[frontPoint(x,y),frontPoint(x+1,y),frontPoint(x+1,y+1),frontPoint(x,y+1)];
    const rear=[point(x,y,back),point(x+1,y,back),point(x+1,y+1,back),point(x,y+1,back)];
    const dx=(depth(x+1,y)-depth(x,y))/(b.w/grid),dy=(depth(x,y+1)-depth(x,y))/(b.h/grid),length=Math.hypot(dx,dy,1);
    quad(front,[-dx/length,dy/length,1/length],coords);quad(rear,[0,0,-1],coords);
    const edges=[[x===0||!occupied[y*grid+x-1],0,3,[-1,0,0]],[x===grid-1||!occupied[y*grid+x+1],1,2,[1,0,0]],[y===0||!occupied[(y-1)*grid+x],0,1,[0,1,0]],[y===grid-1||!occupied[(y+1)*grid+x],3,2,[0,-1,0]]];
    for(const [exposed,a,c,n] of edges)if(exposed)quad([front[a],front[c],rear[c],rear[a]],n,[coords[a],coords[c],coords[c],coords[a]]);
   }
   // The bed has its own long mattress, rails, headboard and four legs.
   // A generic extrusion of its frontal photograph cannot express its length.
   let bedLength=0;
   if(b.id==='bed'){
    const width=b.w*.87,length=bedLength=width*1.85;
    const wood=[.18,.045,.82,.17],linen=[.20,.37,.80,.58];
    function box(cx,cy,cz,w,h,d,region){
     const x0=cx-w/2,x1=cx+w/2,y0=cy-h/2,y1=cy+h/2,z0=cz-d/2,z1=cz+d/2;
     const [u0,v0,u1,v1]=region,uv=[[u0,v1],[u1,v1],[u1,v0],[u0,v0]];
     quad([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],uv);
     quad([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],uv);
     quad([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],uv);
     quad([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],uv);
     quad([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],uv);
     quad([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],uv);
    }
    // Bed length extends in the room, rather than stretching the photo vertically.
    box(0,-20,0,width,28,length,linen);
    box(0,-39,0,width+8,14,length+4,wood);
    box(0,6,-length/2,width+12,112,13,wood);
    box(0,-30,length/2,width+12,32,11,wood);
    for(const x of [-1,1])for(const z of [-1,1])box(x*(width/2-6),-64,z*(length/2-7),12,52,12,wood);
    // Rounded pillow surfaces sit on top of the mattress at the head end.
    for(const sign of [-1,1]){
     const cx=sign*width*.24,cz=-length*.34,cols=18,rows=12;
     const pillow=(x,z)=>{const u=x/cols,v=z/rows;return [cx+(u-.5)*width*.44,-5+15*Math.pow(Math.max(0,Math.sin(u*Math.PI)*Math.sin(v*Math.PI)),.55),cz+(v-.5)*length*.19];};
     for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      const u0=(sign<0?.18:.53)+x/cols*.28,u1=u0+.28/cols,v0=.24+y/rows*.065,v1=v0+.065/rows;
      quad([pillow(x,y+1),pillow(x+1,y+1),pillow(x+1,y),pillow(x,y)],[0,1,0],[[u0,v1],[u1,v1],[u1,v0],[u0,v0]]);
     }
    }
   }
   const diameter=(b.id==='bed'?Math.hypot(b.w,170,bedLength):Math.hypot(b.w,b.h,Math.max(b.w,b.h)*.7))*1.16;
   canvas.width=canvas.height=Math.min(600,Math.max(180,Math.round(diameter*1.7)));
   canvas.style.width=diameter/b.w*100+'%';canvas.style.height=diameter/b.h*100+'%';
   gl.useProgram(program);
   function attribute(name,data,size){const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);}
   attribute('position',positions,3);attribute('normal',normals,3);attribute('uv',uvs,2);
   const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b.images[0]);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
   gl.uniform1f(gl.getUniformLocation(program,'diameter'),diameter);
   const rotation=gl.getUniformLocation(program,'rotation'),warm=gl.getUniformLocation(program,'warm'),time=gl.getUniformLocation(program,'time');
   b.el.append(canvas);b.el.classList.add('has-volume');b.volumeRenderer=true;
   renderers.push(now=>{gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(rotation,(b.orbit?.rx||0)+(b.id==='bed'?.55:0),b.orbit?.ry||0);gl.uniform1f(warm,clamp(b.x/world.w,0,1));gl.uniform1f(time,now*.001);gl.drawArrays(gl.TRIANGLES,0,positions.length/3);});
  };
  if(b.images[0].complete&&b.images[0].naturalWidth)prepare();else b.images[0].addEventListener('load',prepare,{once:true});
 }
 let last=-Infinity;
 return now=>{if(now-last<40)return;last=now;for(const draw of renderers)draw(now);};
}
