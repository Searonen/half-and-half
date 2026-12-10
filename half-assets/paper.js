// The alpha edge of PNGimg's torn newspaper is sampled as a paper-fibre contour.
// Source: https://pngimg.com/image/110831 (CC BY-NC 4.0). Adapted to a photo edge.
function makePaperTear(frame) {
  const print = frame.querySelector('.print');
  const canvas = print.querySelector('.tear');
  const width = canvas.width = 1500, height = canvas.height = 1000;
  const context = canvas.getContext('2d');
  const strip = document.createElement('canvas');
  strip.width = width;
  strip.height = height;
  const ink = strip.getContext('2d');
  const seam = new Float32Array(height);
  let seed = 3097, shown = 0, second = null;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function draw(level) {
    const rows = Math.min(height, Math.round(height * level / 6));
    if (rows > shown) context.drawImage(strip, 0, shown, width, rows-shown, 0, shown, width, rows-shown);
    shown = rows;
  }
  function prepare(edge) {
    seed = 3097;
    ink.clearRect(0,0,width,height);
    let wander = 0, fringe = 4;
    for (let y=0; y<height; y++) {
      wander = .985*wander + (random()-.5)*2.7;
      const x = width/2 + (edge ? edge[y] : wander+15*Math.sin(y/147)+7*Math.sin(y/48));
      seam[y] = x;
      fringe = Math.max(1.3, Math.min(10, fringe*.97 + .13 + (random()-.5)*1.7));
      const l = x-fringe-random()*1.8, r = x+.6+random()*1.5;
      ink.fillStyle='rgba(54,46,36,.38)';
      ink.fillRect(l-.75,y,r-l+1.4,1);
      ink.fillStyle='rgb(222,216,201)';
      ink.fillRect(l,y,r-l,1);
      for(let j=0;j<4;j++) {
        const tone=Math.round(174+random()*75);
        ink.fillStyle='rgb('+tone+','+(tone-3)+','+(tone-10)+')';
        ink.fillRect(l+random()*(r-l),y,.6+random()*2,1);
      }
      ink.fillStyle='rgba(80,74,63,.52)';
      ink.fillRect(x,y,.7,1);
    }
  }
  prepare(null);
  // Keep a local edge for offline viewing. Never change a tear already in progress.
  const source = new Image();
  source.crossOrigin='anonymous';
  source.onload=()=>{
    if(shown) return;
    const sample=document.createElement('canvas');
    sample.width=700;sample.height=height;
    const ctx=sample.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(source,0,0,700,height);
    const data=ctx.getImageData(0,0,700,height).data, edges=[];
    for(let y=0;y<height;y++){
      let x=0;
      while(x<700 && data[(700*y+x)*4+3]<180)x++;
      if(x<699)edges.push(x);
    }
    if(edges.length<100)return;
    const first=Math.floor(edges.length*.15),last=Math.floor(edges.length*.85);
    const path=Array.from({length:height},(_,y)=>edges[first+Math.floor(y*(last-first)/height)]);
    const mean=path.reduce((sum,x)=>sum+x,0)/height;
    const spread=Math.max(...path)-Math.min(...path);
    if(spread>2)prepare(path.map(x=>(x-mean)*Math.min(1.3,64/spread)));
  };
  source.src='https://images.weserv.nl/?url=pngimg.com/uploads/newspaper/newspaper_PNG6.png&w=900&output=png';
  function edgeAt(y) {
    return seam[Math.round(y*(height-1))]/width-.5;
  }
  function shapes(boundary) {
    const points=[];
    for(let y=0;y<=height-1;y++){
      const fraction=y/(height-1);
      points.push((100*(boundary+edgeAt(fraction))).toFixed(3)+'% '+(100*fraction).toFixed(2)+'%');
    }
    return [
      'polygon(0 0,'+points.join(',')+',0 100%)',
      'polygon(100% 0,'+points.join(',')+',100% 100%)'
    ];
  }
  function copyPrint(source) {
    const copy = source.cloneNode(true);
    const canvases = copy.querySelectorAll('canvas');
    source.querySelectorAll('canvas').forEach((c,i)=>canvases[i].getContext('2d').drawImage(c,0,0));
    copy.setAttribute('aria-hidden','true');
    copy.inert = true;
    return copy;
  }
  function cutSilhouettes(target,bodies) {
    const mask = document.createElement('canvas');
    const edge = document.createElement('canvas');
    mask.width = edge.width = width;
    mask.height = edge.height = height;
    edge.className = 'cut-edges';
    const alpha = mask.getContext('2d');
    const rim = edge.getContext('2d');
    const scaleX = width / world.w, scaleY = height / world.h;
    alpha.filter = 'blur(.65px)';
    for(const {images,x,y,a,w,h} of bodies) {
      const image = images[0];
      if(!image.complete || !image.naturalWidth) continue;
      alpha.save();
      alpha.scale(scaleX, scaleY);
      alpha.translate(x, y);
      alpha.rotate(a);
      alpha.drawImage(image, -w / 2, -h / 2, w, h);
      alpha.restore();
    }
    const silhouette = alpha.getImageData(0,0,width,height).data;
    const holes = alpha.createImageData(width,height), paperEdge = rim.createImageData(width,height);
    const opacityAt = (x,y) => x>=0&&x<width ? (silhouette[(y*width+x)*4+3]||0) : 0;
    for(let y=0;y<height;y++) {
      for(let x=0;x<width;x++) {
        const pixel=(y*width+x)*4;
        const cut = silhouette[pixel+3];
        holes.data[pixel+3] = 255-cut;
        // The exposed paper catches light on one side of the cut.
        const lit = Math.max(0,opacityAt(x+1,y+2)-cut);
        const shadow = Math.max(0,opacityAt(x-1,y-2)-cut);
        const lightSide = lit >= shadow;
        paperEdge.data[pixel] = lightSide ? 224 : 36;
        paperEdge.data[pixel+1] = lightSide ? 211 : 29;
        paperEdge.data[pixel+2] = lightSide ? 186 : 23;
        paperEdge.data[pixel+3] = lightSide ? lit*.72 : shadow*.43;
      }
    }
    alpha.putImageData(holes,0,0);
    rim.putImageData(paperEdge,0,0);
    target.append(edge);
    target.style.setProperty('--cutout-mask','url("'+mask.toDataURL()+'")');
    target.classList.add('is-cut');
  }
  function separate(boundary,bodies){
    if(second)return;
    frame.style.setProperty('--seam',boundary*100+'%');
    second=copyPrint(print);
    const cut=copyPrint(print);
    cut.querySelectorAll('.objects,.impressions,.cast-shadows').forEach(el=>el.remove());
    cutSilhouettes(cut,bodies);
    const ending=frame.querySelector('.ending');
    const back=frame.closest('.photograph').querySelector('.restart');
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:2350;
    const movement={duration,easing:'cubic-bezier(.48,0,.22,1)',fill:'forwards'};
    const clips=shapes(boundary);
    for(const [index,intact] of [print,second].entries()){
      const piece=document.createElement('div');
      piece.className='paper-piece';
      piece.style.clipPath=clips[index];
      piece.inert=true;
      frame.append(piece);
      piece.append(index===0?cut:copyPrint(cut));
      if(duration) {
        intact.classList.add('paper-intact');
        piece.append(intact);
        const dissolve=intact.animate([{opacity:1},{opacity:0}],{
          duration:1080,delay:300,easing:'ease-in-out',fill:'forwards'
        });
        dissolve.onfinish=()=>intact.remove();
      }else{
        intact.remove();
      }
      const direction=index===0?-1:1;
      const transform='translateX(calc('+direction+' * var(--ending-shift)))';
      piece.animate([{transform:'none'},{transform}],movement);
    }
    const lines=ending.querySelectorAll('.ending-verse span');
    const lineDelay=duration+620, lineDuration=920, lineStagger=135;
    if(duration) {
      lines.forEach((line,index)=>line.animate([
        {opacity:0},{opacity:1}
      ],{duration:lineDuration,delay:lineDelay+index*lineStagger,fill:'backwards',easing:'ease-out'}));
    }
    const readingStart=duration ? lineDelay+(lines.length-1)*lineStagger+lineDuration : 0;
    setTimeout(()=>{
      back.hidden=false;
      if(duration) back.animate([{opacity:0},{opacity:1}],{duration:460,easing:'ease-out'});
    },readingStart+2200);
  }
  return {draw,edgeAt,shapes,separate};
}
