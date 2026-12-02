// Depth in room units, authored to match each photographed object's planes.
// This is a 2.5D surface model, not a claim to recover geometry from a photograph.
const objectSurface=(()=>{
 const cap=(u,v,cx,cy,rx,ry,height)=>height*Math.sqrt(Math.max(0,1-((u-cx)/rx)**2-((v-cy)/ry)**2));
 const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
 return (id,u,v)=>{
  if(id==='bed'){
   // The duvet recedes towards the headboard, then turns over a rounded lip.
   let z=v<.21?10:16+smooth(.29,.66,v)*62;
   z+=cap(u,v,.29,.285,.22,.09,17)+cap(u,v,.70,.285,.22,.09,17);
   if(v>.66)z-=smooth(.66,.75,v)*9;
   z+=cap(u,v,.5,.52,.52,.25,9);
   return z;
  }
  if(id==='piano'){
   // Upright front, protruding keyboard, recessed lower panel, cylindrical legs.
   let z=12+smooth(.37,.405,v)*34-smooth(.49,.535,v)*29;
   if(u<.085||u>.915)z=Math.max(z,20+cap(u%(.915),v,.043,.65,.045,.4,19));
   if(v>.88)z+=smooth(.88,.94,v)*10;
   return z;
  }
  if(id==='snoopy')return Math.max(cap(u,v,.52,.19,.40,.23,23),cap(u,v,.53,.36,.32,.19,30),cap(u,v,.50,.64,.27,.26,19),cap(u,v,.26,.68,.16,.13,12),cap(u,v,.32,.94,.26,.09,13),cap(u,v,.72,.94,.24,.09,13));
  if(id==='clock')return Math.max(cap(u,v,.50,.47,.36,.43,23),cap(u,v,.5,.87,.49,.13,12));
  if(id==='ring'){
   const r=Math.hypot((u-.5)/.5,(v-.48)/.46);
   return 11*Math.sqrt(Math.max(0,1-((r-.79)/.24)**2))+cap(u,v,.50,.80,.16,.17,15);
  }
  // A painting is planar; only the moulded frame catches a bevel highlight.
  const edge=Math.min(u,1-u,v,1-v);
  return 4+5*Math.exp(-(((edge-.065)/.032)**2));
 };
})();
