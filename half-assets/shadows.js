function makeObjectShadows(frame, bodies) {
 const canvas = document.createElement('canvas');
 canvas.className = 'cast-shadows';
 canvas.setAttribute('aria-hidden', 'true');
 frame.querySelector('.print').append(canvas);
 canvas.width = world.w;
 canvas.height = Math.round(world.h);
 const ctx = canvas.getContext('2d');
 const masks = new Map();

 for (const body of bodies) {
  const image = body.images[0];
  function prepare() {
   const mask = document.createElement('canvas');
   mask.width = Math.ceil(body.w * 2);
   mask.height = Math.ceil(body.h * 2);
   const ink = mask.getContext('2d', {willReadFrequently: true});
   ink.drawImage(image, 0, 0, mask.width, mask.height);
   const {data} = ink.getImageData(0, 0, mask.width, mask.height);

   // Keep the lowest opaque point in each column, including separate furniture feet.
   const lowerEdge = [];
   for (let x = 0; x < mask.width; x += 2) {
    for (let y = mask.height - 1; y >= 0; y--) {
     if (data[(y * mask.width + x) * 4 + 3] < 128) continue;
     lowerEdge.push([
      ((x + .5) / mask.width - .5) * body.w,
      ((y + .5) / mask.height - .5) * body.h
     ]);
     break;
    }
   }
   ink.globalCompositeOperation = 'source-in';
   ink.fillStyle = '#211b28';
   ink.fillRect(0, 0, mask.width, mask.height);
   masks.set(body, {mask, lowerEdge});
  }
  if (image.complete && image.naturalWidth) prepare();
  else image.addEventListener('load', prepare, {once: true});
 }

 let last = -Infinity;
 return (now, boundary) => {
  if (now - last < 32) return;
  last = now;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (const body of bodies) {
   const prepared = masks.get(body);
   if (!prepared) continue;
   const {mask, lowerEdge} = prepared;
   const {x, y, a, w, h} = body;
   const c = Math.cos(a), s = Math.sin(a);
   const feet = lowerEdge.map(([u, v]) => ({x: x + u * c - v * s, y: y + u * s + v * c}));
   const actualBottom = feet.reduce((lowest, foot) => Math.max(lowest, foot.y), 0);
   const lift = Math.max(0, world.floor - actualBottom);

   // The two rooms are lit towards the seam. An object crossing it moves
   // through both lights rather than suddenly flipping its cast shadow.
   const lightX = clamp((boundary * world.w - x) / 85, -1, 1) * .54;
   const reach = lift / (1 + lift / 180);
   const compression = 1 / (1 + lift / 320);
   const depth = .26 * compression;

   ctx.save();
   ctx.beginPath();
   ctx.rect(0, world.h * .815, world.w, world.h * .185 + 1);
   ctx.clip();
   ctx.globalAlpha = .34 * Math.exp(-lift / 290);
   ctx.filter = 'blur(' + (1.25 + reach * .037) + 'px)';
   // Rotate the original alpha mask with the body, then shear and flatten
   // its silhouette along the direction of the light onto the floor.
   ctx.translate(x - lightX * reach, world.floor - reach * .29 - (actualBottom - y) * depth);
   ctx.transform(1, 0, lightX * compression, depth, 0, 0);
   ctx.rotate(a);
   ctx.drawImage(mask, -w / 2, -h / 2, w, h);
   ctx.restore();

   if (lift >= 24) continue;
   ctx.save();
   ctx.globalAlpha = .49 * (1 - lift / 24);
   ctx.filter = 'blur(1.9px)';
   ctx.fillStyle = '#18141d';
   ctx.beginPath();
   for (const foot of feet) {
    const distance = world.floor - foot.y;
    if (distance > 13) continue;
    const halfWidth = 1.6 + w * .009;
    ctx.rect(foot.x - halfWidth, world.floor + 1 - (13 - distance) * .20, 2 * halfWidth, 2 + (13 - distance) * .32);
   }
   ctx.fill();
   ctx.restore();
  }
 };
}
