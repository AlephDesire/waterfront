import * as T from 'three';
import { Batch, mul, random } from './geo.js';

/**
 * BW Residences. Distances are in metres. The two towers face each other
 * across an independently modelled shared podium. OSM perimeter at grade,
 * stepped sections and curtain wall proportions estimated from photographs.
 * https://www.creinternational.com/projects/residential/bw-residences/
 * https://commons.wikimedia.org/wiki/File:Belgrade_Waterfront_Predrag_Vuckovic_BW_RESIDENCES.jpg
 * The terrace furnishings, glazing and rooftop equipment are illustrative.
 */
export function createResidences(b) {
  const north = b.id === 'w609544187';
  const group = new T.Group();
  group.name = b.name;
  const solid = new Batch(), windows = new Batch(), rail = new Batch(), fittings = new Batch();
  const rnd = random(north ? 48969 : 49071);
  const W = north ? 19.89 : 19.53;
  // u runs from the freestanding end towards the shared inner terraces,
  // v from the river-facing elevation to the street.
  const [ox, oz] = north ? b.foot[0][0] : b.foot[0][7];
  const [tx, tz] = north ? b.foot[0][8] : b.foot[0][0];
  const L = Math.hypot(tx-ox,tz-oz), ax = (tx-ox)/L, az = (tz-oz)/L;
  const bx = north ? az : -az, bz = north ? -ax : ax;
  const footprint = b.foot[0].map(([x,z]) => [(x-ox)*ax+(z-oz)*az,(x-ox)*bx+(z-oz)*bz]);
  if(north) footprint.reverse();
  const deck = 8.6, floorH = 3.1;
  const stone = 0xedece8, shadow = 0x766f64, steel = 0x43505a;
  const bronze = 0x755844, charcoal = 0x242c32;
  const wood = 0xb98f6b, nickel = 0xa2adb0;
  // Local rectangular brick. Arguments give the limits, not the centre.
  function box(x0,x1,z0,z1,y,h,col,top=col,batch=solid) {
    if (x1-x0 < .001 || z1-z0 < .001 || h <= 0) return;
    batch.strip([x0,(z1+z0)/2],[x1,(z1+z0)/2],0,z1-z0,y,h,col,top);
  }
  function plate(x0,x1,z0,z1,y,col,batch=solid) {
    batch.quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],col);
  }
  // An upright ribbon with separate top and sill colours. Gradients are
  // stored in vertex colours, so the GLB needs no textures or custom shaders.
  function panel(batch,a,c,y,h,base,sky=base,lean=1) {
    const k=batch.c.length;
    batch.quad([a[0],y,a[1]],[a[0],y+h,a[1]],[c[0],y+h,c[1]],[c[0],y,c[1]],base);
    if(sky===base && lean===1)return;
    const t=mul(sky,1), d=mul(base,lean);
    for(let i=0;i<3;i++){
      batch.c[k+3+i]=t[i]; batch.c[k+6+i]=t[i]*lean; batch.c[k+9+i]=d[i];
    }
  }
  function line(a,c){
    const len=Math.hypot(c[0]-a[0],c[1]-a[1]);
    const ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len;
    return {len,at:(u,d=0)=>[a[0]+u*ux+d*uz,a[1]+u*uz-d*ux]};
  }
  // Repeating room modules, each with a bronze pier, recessed glazing,
  // slim vertical profiles and occasional blinds in slightly different tones.
  function facade(a,c,y,h,level,kind='flat'){
    const {len,at}=line(a,c);
    const shop=kind==='shop', patio=kind==='patio', end=kind==='end';
    const pitch=shop?3.2:patio?3.85:end?3.92:4.15;
    const count=Math.max(1,Math.round(len/pitch)), high=level/20;
    const anchored=kind==='flat' && level<19;
    const reverse=anchored && a[0]>c[0];
    panel(solid,a,c,y,h,charcoal);
    for(let k=0;k<count;k++){
      const u=anchored?k*pitch:k*len/count, v=k===count-1?len:anchored?u+pitch:(k+1)*len/count;
      const left=reverse?len-v:u,right=reverse?len-u:v, grid=v-u;
      const pier=grid*(shop?.065:patio?.095:end?.49:([.36,.16,.51,.36,.19,.47,.23,.49,.21,.38,.31,.52,.34,.19][k%14]));
      const edge=left+pier, n=shop||patio?3:Math.max(1,Math.round((grid-pier)/1.27));
      const tint=mul(shop?steel:bronze,.82+.29*rnd()+.06*Math.cos(k*1.7));
      panel(solid,at(left,.067),at(edge,.067),y,h,tint,mul(tint,.76),1.04);
      // A warm highlight on the metal reveal.
      panel(solid,at(edge,.068),at(edge,.008),y,h,shop?nickel:0xb28d65);
      if(!shop&&pier>1.3) {
        const mid=left+pier*.49;
        panel(solid,at(mid,.073),at(mid+.024,.073),y,h,0x453531);
      }
      const clear=grid-pier, span=clear/n;
      for(let j=0;j<n;j++){
        const s=edge+span*j, t=s+span;
        const blind=rnd(), r=.78+.49*rnd()+.22*Math.sin(k*1.1+high*4);
        const mid=mul(shop?0x72909d:0x789bac,r*(.83+.28*high));
        const lintel=mul(shop?0x374852:0x324a5c,r);
        const sill=mul(shop?0x354754:0x374755,r);
        const A=at(s+.04,.031),C=at(t-.036,.031);
        const bottom=y+.08, size=h-.16;
        if(!shop && blind<.22){
          const drape=mul(blind<.078?0xdec7a4:0xabb9ba,.68+.31*rnd());
          const dh=size*(blind<.135?1:.32+rnd()*.48);
          if(dh<size)panel(windows,A,C,bottom,size-dh,sill,mid,.94);
          panel(windows,A,C,bottom+size-dh,dh,drape,mul(drape,.54),.88);
          if(blind<.12){
            for(let f=0;f<3;f++){
              const fold=s+.09+(t-s)*.125*f;
              panel(windows,at(fold,.04),at(fold+.043,.04),bottom+size-dh,dh,mul(drape,.81),mul(drape,.46));
            }
          }
        }else{
          panel(windows,A,C,bottom,size*.65,sill,mid,1.08);
          panel(windows,A,C,bottom+size*.65,size*.35,mid,lintel,1.08);
        }
        panel(solid,at(s,.057),at(s+.023,.057),y,h,0x748288);
      }
      if(shop)panel(solid,at(left,.076),at(right,.076),y+h*.69,.09,steel);
      else {
        // Shallow lintel and joints in the bronze rainscreen.
        panel(solid,at(left,.074),at(right,.074),y+h-.14,.14,0x443f3a);
        for(let band=1;band<4;band++)panel(solid,at(left,.073),at(edge,.073),y+h*band*.25,.014,0x544336);
      }
    }
  }
  // The reflecting edge of a laminated glass balustrade. The small gaps
  // between its panels and the pale cap keep it legible from a distance.
  function balustrade(a,c,y,ht=1.02){
    const {len,at}=line(a,c);
    const n=Math.max(1,Math.round(len/1.53)), pitch=len/n;
    for(let k=0;k<n;k++){
      const s=k*pitch, t=s+pitch;
      const v=.70+.45*rnd();
      panel(rail,at(s+.012),at(t-.012),y,ht-.032,mul(0x435967,v),mul(0x9eb5b9,v),.94);
      panel(fittings,at(s,.003),at(s+.022,.003),y,ht,0x9ca8a7);
    }
    panel(fittings,a,c,y,.09,0x758080);
    panel(fittings,a,c,y+ht-.035,.039,0xb7c5c6);
    const l=at(0,-.055),r=at(len,-.055);
    fittings.quad([a[0],y+ht,a[1]],[l[0],y+ht,l[1]],[r[0],y+ht,r[1]],[c[0],y+ht,c[1]],0xd3dad6);
  }
  // Base follows the independent OSM outlines and closes the gaps at the
  // edge where the neighbouring garden deck meets the buildings.
  solid.top([footprint],deck-.07,shadow);
  solid.top([footprint],0,0x38414a);
  footprint.forEach((a,i)=>{
    const c=footprint[(i+1)%footprint.length],{len,at}=line(a,c);
    facade(a,c,.04,4.84,0,'shop');
    facade(a,c,4.88,3.32,1,'shop');
    solid.strip(a,c,0,.26,.02,.22,steel);
    solid.strip(a,c,0,.3,4.72,.34,0x5d6161);
    solid.strip(a,c,0,.4,8.15,.42,stone);
    for(let j=1;j<len/8;j++){
      const n=j*8-.1;
      if(n+.3>len)continue;
      solid.strip(at(n),at(n+.3),.05,.32,.05,8.1,0x999686);
    }
  });
  // Street-side lobby and separate recessed shopfronts.
  function street(u){
    let h=0;
    footprint.forEach(([x,z],i)=>{
      const [X,Z]=footprint[(i+1)%footprint.length];
      if ((x<u)!==(X<u)) h=Math.max(h,z+(Z-z)*(u-x)/(X-x));
    });
    return h;
  }
  const lobby=north?37:38, edge=street(lobby);
  box(lobby-4,lobby+4,edge-.28,edge+.35,.1,4.7,0x47474a);
  for(const s of [-1,1]){
    const p=lobby+s*3.55;
    box(p-.23,p+.23,edge+.25,edge+.58,.05,4.61,0xb59a78);
    const door=lobby+s*.86;
    panel(windows,[door+.814,edge+.38],[door-.814,edge+.38],.22,3.43,0x456470,0x1d313e);
    const handle=lobby+s*.16;
    box(handle-.032,handle+.032,edge+.41,edge+.48,.88,1.22,nickel);
    const fixed=lobby+s*2.52;
    panel(windows,[fixed+.733,edge+.389],[fixed-.733,edge+.389],.22,3.43,0x355462,0x202e3a);
  }
  box(lobby-5,lobby+5,edge-.52,edge+2.35,3.78,.22,bronze,0x827a69);
  box(lobby-5,lobby+5,edge+2.24,edge+2.38,3.76,.12,0xe3c69d);
  box(lobby-3.68,lobby+3.68,edge+.13,edge+1.91,.06,.12,0xbfb9ab);
  for(const u of [8.2,15.2,60.7,67.1]){
    const z=street(u);
    solid.quad([u-2.5,3.84,z-1.42],[u-2.5,3.06,z+1.64],[u+2.5,3.06,z+1.64],[u+2.5,3.84,z-1.42],0x384a51);
    box(u-2.5,u+2.5,z+1.58,z+1.7,2.88,.18,0x283941);
  }

  // Distinct terrace flights. The reduction of floor depth slows down
  // towards the top, forming the mirrored concave profiles over the garden.
  const reach=[83.25,83.25,83.25,82.5,79,75.6,72.55,69.75,67.2,64.9,62.8,60.95,59.15,57.55,56.15,54.85,53.7,52.62,51.6,50.7,49.75];
  const sideBays=[[2.45,6.53],[10.78,15.5],[21.5,25.35],[30.5,35.65],[41.45,45.21],[52.27,56.15],[63.61,67.98]];
  function smallTerrace(lo,hi,side,y,depth,j){
    const z=side<0?.29:W-.29, front=z+side*depth, tip=front-side*.13;
    box(lo,hi,Math.min(z,front),Math.max(z,front),y-.37,.37,stone,wood);
    const a=lo+.085,c=hi-.085;
    balustrade([a,tip],[c,tip],y);
    balustrade([a,z],[a,tip],y);
    balustrade([c,tip],[c,z],y);
    if(j%4===0){
      const zz=z+side*.41;
      box(lo+.12,lo+.91,zz-.24,zz+.24,y,.68,0x43494b,0x848582,fittings);
      for(let n=0;n<3;n++)panel(fittings,[lo+.18,zz+side*.25],[lo+.85,zz+side*.25],y+.15+n*.125,.05,0x303c43);
    }else if(j%5===1){
      const zz=z+side*.54;
      box(hi-1.11,hi-.22,zz-.21,zz+.21,y,.41,0x736052,0x504537,fittings);
      box(hi-1.05,hi-.27,zz-.19,zz+.19,y+.4,.28,0x536638,0x74814a,fittings);
    }else if(j%4===2){
      const zz=z+side*.96, x=lo+.73+(hi-lo-1.5)*rnd();
      box(x-.035,x+.035,zz-.035,zz+.035,y,.68,steel,steel,fittings);
      box(x-.36,x+.36,zz-.32,zz+.32,y+.68,.049,0xb7aa94,0xdbcdb7,fittings);
      box(x+.52,x+.94,zz-.22,zz+.23,y+.09,.38,0x765844,wood,fittings);
      box(x+.91,x+.99,zz-.22,zz+.23,y+.46,.41,wood,wood,fittings);
    }
  }
  for(let i=0;i<20;i++){
    const y=deck+i*floorH, end=reach[i],next=reach[i+1];
    const pent=i===19, slab=i===0?.37:pent?.56:.4;
    const start=pent?3.8:.41, face=next-(pent?2.36:1.75);
    const z=pent?1.28:.33;
    const setback=pent?.94:0;
    box(setback,end,-.18,W+.18,y-slab,slab,stone,0xa68d74);
    // Pale trim on the projecting slab edge and a timber deck.
    panel(solid,[end+.003,-.18],[end+.003,W+.18],y-slab+.033,.034,0xc0b9ab);
    plate(face+.06,end-.14,.03,W-.03,y+.009,0xb48f69);
    for(let j=face+.41;j<end-.25;j+=.34)
      plate(j,j+.018,.12,W-.12,y+.019,0x80654e,fittings);
    facade([start,z],[face,z],y,floorH-(i===18?.56:.4),i);
    facade([face,W-z],[start,W-z],y,floorH-(i===18?.56:.4),i);
    facade([start,W-z],[start,z],y,floorH-(i===18?.56:.4),i,'end');
    facade([face,z],[face,W-z],y,floorH-(i===18?.56:.4),i,'patio');
    if(!pent){
      for(const s of [-1,1]){
        for(let j=0;j<sideBays.length;j++){
          const [a,c]=sideBays[j],shift=(s<0?.55:0)+((i+j)%3===0?.58:0);
          if(c+shift>face-1.85 || (i===0&&j%2))continue;
          smallTerrace(a+shift,c+shift,s,y,1.68+(j%3)*.18,i+j+(s<0?2:0));
        }
      }
    }else{
      balustrade([setback+.16,.035],[setback+.16,W-.035],y);
      balustrade([setback+.16,.035],[face,.035],y);
      balustrade([setback+.16,W-.035],[face,W-.035],y);
    }
    // Deep terraces on the recessed end, with white structural columns.
    balustrade([face,.035],[end-.14,.035],y);
    balustrade([end-.14,.035],[end-.14,W-.035],y);
    balustrade([end-.14,W-.035],[face,W-.035],y);
    for(const zz of [.66,W-.66,W*.51]){
      const x=next-.62;
      box(x-.24,x+.24,zz-.245,zz+.245,y,floorH-.36,stone);
    }
    if(i>1 && i%4!==2){
      const x=face+.8;
      box(x-.33,x+.33,2.4,4.22,y,.41,0x857162,0x685340,fittings);
      box(x-.23,x+.24,2.51,4.13,y+.4,.56,0x566742,0x738a56,fittings);
      const t=face+1.07;
      if(end-t>1.54){
        box(t-.35,t+.35,12.15,14.4,y+.03,.33,0x6a5849,0xc0ad8e,fittings);
        box(t-.36,t+.36,12.16,12.7,y+.36,.24,0xe2d6c3,0xe1d6c1,fittings);
      }
    }
  }
  // Cap, mechanical enclosures, ventilation slots and red obstruction lights.
  const roof=deck+20*floorH;
  box(2.42,49.75,.48,W-.48,roof-.4,.66,stone,0xb5b3aa);
  for(const zz of [.49,W-.8])box(2.42,49.75,zz,zz+.31,roof+.26,.25,stone);
  for(const x of [2.43,49.43])box(x,x+.31,.8,W-.8,roof+.26,.25,stone);
  for(let i=0;i<19;i++)plate(3.41+i*2.46,3.44+i*2.46,1,W-1,roof+.268,0x83837e,fittings);
  for(const x of [8.5,26.8,39.4]){
    box(x,x+6.25,7.45,12.85,roof+.26,1.03,0x888a84,0xc3c3b9,fittings);
    box(x-.14,x+6.39,7.31,13,roof+1.27,.13,0xe5e1d4,0xc8cac4,fittings);
    for(let k=0;k<6;k++){
      panel(fittings,[x+.37,7.439],[x+5.88,7.439],roof+.39+k*.13,.066,0x45535b);
      panel(fittings,[x+5.88,12.861],[x+.37,12.861],roof+.39+k*.13,.066,0x45535b);
    }
    for(const z of [4.6,15.8])for(let n=0;n<3;n++){
      const u=x+n*1.81;
      box(u,u+1.52,z-.72,z+.72,roof+.26,.72,0x757b7a,0xd1d2c8,fittings);
      plate(u+.17,u+1.35,z-.59,z+.59,roof+.99,0x404c50,fittings);
      for(let r=1;r<6;r++)plate(u+.17,u+1.35,z-.59+r*.19,z-.547+r*.19,roof+1.006,0xb3b4aa,fittings);
    }
  }
  for(const u of [3.1,48.95])for(const v of [1.32,W-1.32]){
    box(u-.047,u+.047,v-.047,v+.047,roof+.26,.87,steel);
    box(u-.11,u+.11,v-.11,v+.11,roof+1.13,.185,0xd5543f);
  }
  const add=(batch,label,roughness,metalness=0)=>{
    const m=batch.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness}),label);
    const geo=m.geometry, p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getZ(i);
      p.setXYZ(i,ox+ax*u+bx*v,p.getY(i),oz+az*u+bz*v);
    }
    if(north){
      const idx=geo.index.array;
      for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];
    }
    geo.computeVertexNormals();geo.computeBoundingSphere();group.add(m);
  };
  add(solid,'Ivory ribbons and bronze rainscreen',.72);
  add(windows,'Window bays and lobby glazing',.29,.12);
  add(rail,'Laminated balcony panels',.28,.13);
  add(fittings,'Metal trim, furniture and roof services',.57,.05);
  return group;
}
