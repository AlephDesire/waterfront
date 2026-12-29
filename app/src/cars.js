import * as T from 'three';
import {lite} from './wear.js';
import {random} from './geo.js';

// Two original, unbranded road vehicles. Local +X is the front. Dimensions
// are in metres. The same parametric cross sections drive all three LODs.
const tau=2*Math.PI,lerp=(a,b,t)=>a+(b-a)*t,each=[-1,1];
const P=0,G=1,R=2,M=3,L=4,V=5;
const tyre=0x171a20,black=0x141920,steel=0x69747e,silver=0xc0c8ce,
 charcoal=0x383e43,rim=0xc7cdd3,white=0xffffff,upholstery=0x171c22;
const paintList=[0xe9e9e5,0xf4f3ef,0x939da5,0xb7b9b8,0x42494f,0x21242a,0x213a50,0x384353,0x223d42,0x783533,0x4d565b,0xddd8cc,0x9ca5ae,0x34373c,0xdee0e2];
const tint=new T.Color(),geometries=new Map();
function material(channel,dry=false){
 const o={side:T.DoubleSide,vertexColors:true};
 // Lacquer over the paint and real reflections in the glass.
 const gloss=!lite&&(channel===P||channel===G||channel===V);
 const m=new (gloss?T.MeshPhysicalMaterial:T.MeshStandardMaterial)({...o,...(gloss?{clearcoat:1,clearcoatRoughness:channel===P?.045:.015}:{}),roughness:[.245,.125,.79,.33,.31,.135][channel],metalness:[.38,.29,.02,.71,.13,.19][channel]});
 if(channel===V){m.transparent=true;m.opacity=.62;m.depthWrite=false}
 if(channel===L)m.emissive.set(0x392211);
 if(dry)m.defines.NO_WEATHER='';
 m.name=['Clearcoat paint','Smoked glass','Rubber and trim','Satin alloy','Lamp lenses','Tinted glazing'][channel];
 return m
}
function geometry(type,level){
 const id=type*10+level;if(geometries.has(id))return geometries.get(id);
 const suv=type===1,near=level===2,mid=level>0;
 const bins=Array.from({length:near?6:5},()=>({pos:[],col:[],tri:[]}));
 function mesh(ch,n,m,point,c){
  const A=bins[ch],base=A.pos.length/3,skip=n+1;
  for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
   let p=point(j/n,i/m,j,i);
   A.pos.push(...p);
   const v=typeof c==='function'?c(j/n,i/m,j,i):c;
   if(typeof v==='number')tint.set(v);else tint.setRGB(v[0],v[1],v[2]);
   A.col.push(tint.r,tint.g,tint.b);
   if(i&&j){const k=base+i*skip+j;A.tri.push(k-skip-1,k-skip,k,k-skip-1,k,k-1)}
  }
 }
 function quad(ch,a,b,c,d,col){mesh(ch,1,1,(u,v)=>v?u?c:d:u?b:a,col)}
 function slab(ch,x,y,z,l,h,w,c){
  const a=x-l/2,b=x+l/2,d=y-h/2,e=y+h/2,f=z-w/2,g=z+w/2;
  for(let X of [a,b])quad(ch,[X,d,f],[X,d,g],[X,e,g],[X,e,f],c);
  for(let Y of [d,e])quad(ch,[a,Y,f],[b,Y,f],[b,Y,g],[a,Y,g],c);
  for(let Z of [f,g])quad(ch,[a,d,Z],[b,d,Z],[b,e,Z],[a,e,Z],c)
 }
 const wb=suv?1.352:1.381,rad=suv?.356:.327,axle=rad-.005,arc=rad+.059;
 const tall=suv?1.688:1.459,track=suv?.936:.922;
 const lower=suv?.219:.154,tail=-2.21,nose=2.21;
 const A=suv?-1.926:-1.766,B=suv?1.085:1.116;
 const topA=suv?-1.51:-.994,topB=suv?.402:.296;
 const roofHalf=suv?.705:.662;
 const width=x=>track-.104*Math.pow(Math.max(0,Math.abs(x)-1.79)/.42,2)+.016*Math.cos((Math.abs(x)-wb)*2.46);
 const belt=x=>(suv?1.049:.976)-.021*x-.140*Math.pow(Math.max(0,(x-1.11)/1.1),1.45)-.035*Math.max(0,-x-1.85);
 const hood=(x,u)=>belt(x)+.032*(1-u*u);
 const samples=[tail,-2.066];
 for(let k of each){
  const steps=near?16:mid?6:4;
  if(near)samples.push(k*wb-arc-.024);
  for(let i=0;i<=steps;i++)samples.push(k*wb-arc*Math.cos(Math.PI*i/steps));
  if(near)samples.push(k*wb+arc+.024);
  if(k<0)samples.push(-.76,.05,.79)
 }
 samples.push(2.066,nose);
 if(near){samples.push(A,B);samples.sort((a,b)=>a-b)}
 const wheelCut=x=>{
  let d=Math.abs(Math.abs(x)-wb);
  if(d<arc+.00001)return axle+Math.sqrt(Math.max(0,arc*arc-d*d));
  return lower
 };
 // Shoulder and rocker curvature, with real notches in the sill at each axle.
 const offsets=near?[[0,.047],[.1,.017],[.33,.012],[.64,0],[.83,.009],[.94,.006],[1,.071]]:
        mid?[[0,.041],[.65,0],[.9,.004],[1,.069]]:[[0,.026],[.84,0],[1,.069]];
 const gray=(v)=>[v,v,v];
 for(let s of each){
  mesh(P,samples.length-1,offsets.length-1,(u,v,i,j)=>{
   const x=samples[i],bot=wheelCut(x),bo=offsets[j];
   return [x,lerp(bot,belt(x),bo[0]),s*(width(x)-bo[1])]
  },(u,v)=>gray(.65+.35*v));
  if(mid){
   const f=suv?.223:.164;
   quad(R,[-wb+arc,f,s*(track-.038)],[wb-arc,f,s*(track-.038)],[wb-arc,f+.082,s*(track-.01)],[-wb+arc,f+.082,s*(track-.01)],charcoal);
   quad(M,[-wb+arc,f+.066,s*(track-.004)],[wb-arc,f+.066,s*(track-.004)],[wb-arc-.01,f+.083,s*(track-.004)],[-wb+arc,f+.083,s*(track-.004)],steel);
  }
  for(const k of each){
   const pt=(t,r,z)=>[k*wb-r*Math.cos(t*Math.PI),axle+r*Math.sin(t*Math.PI),s*z];
   // Inset wheel wells.
   if(mid)mesh(R,near?16:6,1,(u,v)=>pt(u,arc,track-v*.229),black);
   if(!near)mesh(R,mid?6:4,1,(u,v)=>pt(u,arc*(1-.98*v),track-.202),black);
   if(near){
    mesh(R,16,1,(u,v)=>pt(u,arc*(1-.98*v),track-.202),black);
    for(let d of each){
     const x=k*wb+d*arc;
     quad(R,[x,axle,s*track],[x+d*.024,lower,s*(track-.009)],[x+d*.024,lower,s*(track-.19)],[x,axle,s*(track-.202)],black)
    }
    mesh(suv?R:P,20,3,(u,v,i,j)=>pt(u,arc+[-.018,-.003,.018,.042][j],track+[.008,.032,.029,.008][j]),suv?0x22262b:white);
    mesh(R,20,1,(u,v)=>pt(u,arc-.013,track+.012-v*.21),black)
   }
  }
 }
 // Roofline of front and rear decks.
 const zEdge=x=>width(x)-offsets.at(-1)[1];
 for(const [a,b] of [[tail,A],[A,B],[B,nose]]){
  mesh(near&&a===A?R:P,near?9:mid?3:1,near?14:mid?4:1,(u,v)=>{
   const x=lerp(a,b,u),z=2*v-1;
   return [x,near||mid?hood(x,z):belt(x),z*zEdge(x)]
  },near&&a===A?black:white)
 }
 quad(R,[tail,lower,-.738],[nose,lower,-.738],[nose,lower,.738],[tail,lower,.738],tyre);
 // Cabin detailing. Curved laminated windows lie behind separate metal pillars.
 function cabin(t,u,s){
  let x=lerp(lerp(A,B,t),lerp(topA,topB,t),u);
  const base=lerp(belt(A),belt(B),t);
  const y=lerp(base,tall-.067,u)+Math.sin(Math.PI*t)*.018*u;
  const z=lerp(lerp(zEdge(A),zEdge(B),t),roofHalf,u)+.025*Math.sin(u*Math.PI);
  return [x,y,s*z]
 }
 for(let s of each){
  const uprights=near?[[0,.092,P],[.092,.178,G],[.178,.191,R],[.191,.482,G],[.482,.515,R],[.515,.946,G],[.946,.967,R],[.967,1,P]]:[[0,.115,P],[.115,.474,G],[.474,.516,R],[.516,.956,G],[.956,1,P]];
  for(let [left,right,ch] of uprights){
   mesh(near&&ch===G?V:ch,mid?2:1,near?4:1,(u,v)=>cabin(lerp(left,right,u),v,s),ch===P?white:ch===R?black:(u,v)=>v<.3?0x182b39:v<.8?0x344c5e:0x203749);
  }
  if(mid)for(let [h,w,color] of [[.023,.031,silver],[.96,.038,steel]]){
   mesh(M,near?10:2,1,(u,v)=>{const a=cabin(.09+.868*u,h+w*v,s);a[2]+=.009*s;return a},color)
  }
  if(near){
   // Door seams and lower character crease.
   for(const at of [.159,.5,.95]){
    const lin=cabin(at,0,s)[0];
    const end=Math.min(wb-arc-.042,Math.max(-wb+arc+.044,lin));
    mesh(R,1,8,(u,v)=>{const x=lerp(end,lin,Math.pow(v,2))+.009*u;return [x,lerp(lower+.079,belt(lin)-.035,v),s*(width(x)+.009)]},0x222528)
   }
   for(let x of [-.88,.036]){
    let z=s*(width(x)+.014),y=belt(x)-.147;
    slab(R,x,y,z,.189,.042,.016,0x282e35);
    slab(M,x,y+.012,z+s*.017,.171,.026,.034,silver)
   }
   mesh(M,8,1,(u,v)=>{let x=lerp(-.89,.883,u);return [x,.298+.048*(1-u)+.012*v,s*(width(x)+.002)]},steel);
   // Cantilevered mirrors, painted cap and reflective rear face.
   const mx=.773,my=belt(mx)+.066,mz=.998;
   slab(R,mx,my-.054,.925*s,.084,.085,.194,black);
   mesh(P,14,7,(u,v)=>{const a=tau*u,b=Math.PI*(.013+.97*v);return [mx+.111*Math.cos(a)*Math.sin(b),my+.062*Math.cos(b),s*(mz+.124*Math.sin(a)*Math.sin(b))]},white);
   mesh(G,14,1,(u,v)=>[mx-.087,my+(.003+.043*v)*Math.cos(u*tau),s*(mz+(.003+.096*v)*Math.sin(u*tau))],0x819caa);
   slab(L,mx+.02,my-.019,s*(mz+.12),.109,.013,.008,0xe3f6f7)
  }
 }
 for(const e of [0,1]){
  const dir=e?1:-1;
  mesh(near?V:G,near?12:mid?4:2,near?4:1,(u,v)=>{
   const [x,y,z]=cabin(e,v,1),c=2*u-1,r=1-c*c;
   return [x+.042*r*dir*Math.sin(Math.PI*v),y+r*(.03+.032*v)*(mid?1:v),c*z]
  },(u,v)=>v<.2?0x253845:v<.8?0x3c5565:0x202e3a);
  if(near){
   for(let s of each)mesh(P,1,6,(u,v)=>{
    let [x,y,z]=cabin(e,v,s);return [x+dir*.012,y+.008+.003*u,z*(1-.034*u)]
   },white);
   if(!e)for(let i=0;i<8;i++){
    mesh(M,10,1,(u,v)=>{
     const h=.14+i*.091+v*.0034,[x,y,z]=cabin(0,h,1),c=(2*u-1)*.92;
     return [x-.002-.042*(1-c*c)*Math.sin(Math.PI*h),y+(1-c*c)*(.03+.032*h),c*z]
    },0x67554a)
   }
  }
 }
 const roof=(u,v)=>{
  const z=2*v-1;
  return [lerp(topA,topB,u),tall-.067+.062*(1-z*z)+.018*Math.sin(Math.PI*u),roofHalf*z]
 };
 mesh(P,near?8:mid?4:1,near?12:mid?4:2,roof,white);
 if(mid&&suv){
  mesh(G,near?8:2,near?8:2,(u,v)=>{const p=roof(.14+u*.739,.101+.798*v);p[1]+=.008;return p},0x263a49);
  for(let s of each){
   slab(M,-.587,tall-.005,.635*s,1.758,.042,.04,steel);
   if(near)for(const x of [-1.374,.211])slab(R,x,tall-.044,.635*s,.138,.047,.046,black)
  }
  slab(P,topA-.048,tall-.041,0,.199,.046,1.397,white);
  quad(L,[topA-.151,tall-.068,-.31],[topA-.151,tall-.068,.31],[topA-.151,tall-.05,.31],[topA-.151,tall-.05,-.31],0xe75e4c);
 }
 // The nearby cabin is visible behind tinted glass. Recessed backs,
 // headrests, dash and steering wheel give the windows proper parallax.
 if(near){
  function cushion(x,y,z,l,h,w,c){
   mesh(R,12,6,(u,v)=>{
    const a=tau*u,b=Math.PI*(.005+.99*v);
    const q=n=>Math.sign(n)*Math.abs(n)**.57;
    return [x+l*q(Math.sin(b)*Math.cos(a))-.18*h*q(Math.cos(b)),y+h*q(Math.cos(b)),z+w*q(Math.sin(b)*Math.sin(a))]
   },c)
  }
  for(const s of each)for(const rear of [false,true]){
   const x=rear?(suv?-1.218:-1.012):-.048,z=s*.396;
   const h=tall-(rear?.247:.201);
   const bottom=belt(x)-.021;
   cushion(x,(h-.044+bottom)/2,z,.094,(h-.044-bottom)/2,.243,upholstery);
   cushion(x-.044,h,z,.064,.089,.129,0x1e2228);
   for(const side of each)slab(M,x-.032,h-.095,z+side*.079,.012,.046,.012,steel)
  }
  const dh=belt(.6);
  slab(R,.724,dh+.013,0,.382,.081,1.429,0x21242a);
  mesh(R,20,6,(u,v)=>{
   const a=tau*u,b=tau*v,r=.153+.016*Math.cos(b);
   return [.49-.34*r*Math.cos(a)+.016*Math.sin(b),dh+.022+r*Math.cos(a),-.395+r*Math.sin(a)]
  },black);
  slab(R,.49,dh+.027,-.395,.05,.106,.157,upholstery);
  slab(R,.326,tall-.158,0,.044,.059,.212,black)
 }
 // Front and rear bumper shells, bevelled grille, daytime running lamps.
 function panel(e,x,y,z,w,h,ch,col,slant=0){
  const a=(u,v)=>[e*(2.21+x+(mid?.005:0)),y+v*h*.5+slant*u,z+u*w*.5];
  mesh(ch,near?Math.ceil(w*9):mid&&w>1?4:1,near?Math.ceil(h*9):1,(u,v)=>a(2*u-1,2*v-1),col)
 }
 for(let e of each){
  const front=e===1,X=e*2.21,W=width(X),H=belt(X);
  mesh(P,near?14:mid?4:1,offsets.length-1,(u,v,i,j)=>{
   const z=2*u-1;
   return [X,lerp(lower,H+(mid?.032*(1-z*z):0),offsets[j][0]),z*(W-offsets[j][1])]
  },white);
  panel(e,.016,lower+.071,0,1.576,.139,R,black);
  if(near){
   mesh(R,14,1,(u,v)=>[e*(2.231-.039*v),lower+.141-v*.004,(u*2-1)*.79],black);
   for(const s of each)mesh(R,8,1,(u,v)=>[e*(2.232-.122*u),lower+.14*v,s*(width(2.21-.122*u)-.014-.01*(1-v))],black);
   mesh(R,14,1,(u,v)=>[e*(2.232-.095*v),lower+.002,(u*2-1)*.79],black);
  }
  const midY=front?.551:.568;
  if(front){
   panel(1,.011,midY,0,.887,.337,M,silver);
   panel(1,.015,midY,0,.845,.302,R,black);
   if(near){
    for(let i=-5;i<=5;i++)panel(1,.022,midY+i*.026,0,.838,.009,M,i%3===0?0x88919b:0x44484e);
    for(let s of each){
     panel(1,.01,.398,.632*s,.256,.122,R,black);
     for(let i=-1;i<=1;i++)panel(1,.017,.399+i*.037,.632*s,.239,.01,M,steel);
     panel(1,.029,suv?.318:.289,.626*s,.25,.016,L,0xe9f9ff);
     mesh(R,8,1,(u,v)=>{
      const x=lerp(B+.038,nose-.025,u),z=s*(.706-.251*u+.009*v);
      return [x,hood(x,z/zEdge(x))+.004,z]
     },0x39464d)
    }
   }
  }else if(mid){
   panel(-1,.011,.813,0,1.516,.113,R,black);
   panel(-1,.021,.819,0,1.51,.031,L,0xbc2822);
   if(near)for(let s of each)panel(-1,.013,.252,s*.579,.184,.061,M,0x56606a)
  }
  for(let s of each){
   const y=front?.705:.837,slant=(front?.021:.008)*s;
   panel(e,.019,y,.588*s,.398,.131,G,front?0x273c49:0x7d171b,slant);
   panel(e,.024,y+.037,.595*s,.373,.027,L,front?0xd4f3ff:0xf74836,slant);
   if(mid){
    panel(e,.024,y-.021,.681*s,.141,.064,L,front?0xc1dbef:0xf54432,slant);
    const pt=(t,h,delta)=>{
     const x=e*(2.21-t*.248);
     return [x+e*.017*(1-t),y+.011*t+h,s*(width(x)+.006+delta)]
    };
    mesh(G,near?8:2,1,(u,v)=>pt(u,lerp(lerp(-.059,.006,u),lerp(.078,.056,u),v),0),front?0x365466:0x9c2025);
    mesh(L,near?8:2,1,(u,v)=>pt(u,lerp(.047,.031,u)+.025*v,.004),front?0xe8f5fe:0xf9462f);
    if(near)quad(G,[e*2.235,y-.05,s*.775],pt(0,-.059,0),pt(0,.078,0),[e*2.235,y+.072,s*.775],front?0x365466:0x9c2025);
   }
   if(near){
    for(let i=0;i<3;i++)panel(e,.026,y-.02,(.448+.048*i)*s,.032,.045,M,front?0xb7c7d5:0x8c1f24,slant);
    panel(e,.021,lower+.119,.648*s,.205,.03,L,front?0xa9d0dc:0xbd3728);
   }
  }
  panel(e,.028,midY,0,.493,.111,M,white);
  if(near){
   panel(e,.032,midY,-e*.22,.042,.104,G,0x305296);
   panel(e,.032,midY-.047,0,.493,.004,R,black);
   for(let s of each)panel(e,.035,midY,s*.165,.011,.009,M,steel);
   if(front){
    panel(e,.043,midY+.109,0,.146,.052,M,silver);
    panel(e,.05,midY+.109,0,.121,.037,R,charcoal)
   }
   for(let s of each){
    panel(e,.022,lower+.109,s*.694,.091,.022,M,silver)
   }
   panel(e,.019,lower+.021,0,1.43,.017,M,steel);
  }
 }
 // Tread, tyre beads and wheels. All levels have physical round wheels.
 for(const k of each)for(const s of each){
  const n=near?32:mid?10:8;
  const wp=(u,r,z)=>[k*wb+rad*r*Math.cos(tau*u),axle+rad*r*Math.sin(tau*u),s*(track+z)];
  const turn=(ch,path,c)=>mesh(ch,n,path.length-1,(u,v,i,j)=>wp(u,...path[j]),c);
  function disk(ch,r,z,color){
   const b=bins[ch],base=b.pos.length/3;
   tint.set(color);
   for(let j=0;j<=n;j++){
    b.pos.push(...wp(j/n,j===n?0:r,z));
    b.col.push(tint.r,tint.g,tint.b);
    if(j<n)b.tri.push(base+j,base+(j+1)%n,base+n)
   }
  }
  if(near){
   turn(R,[[.68,-.215],[.91,-.216],[.987,-.194],[1,-.176],[1,-.023],[.967,.002],[.89,.018],[.801,.021],[.724,.012]],tyre);
   for(let z of [-.141,-.099,-.057])turn(R,[[1.003,z],[1.003,z+.009]],0x0b0d12);
   turn(R,[[.847,.023],[.861,.023]],0x292c2e);
   turn(M,[[.731,.009],[.724,.022],[.678,.022],[.661,.017],[.649,-.056]],silver);
   disk(R,.69,-.051,black);
   disk(M,.585,-.045,steel);
   turn(M,[[.549,-.041],[.57,-.041]],rim);
   turn(M,[[.21,.004],[.183,.024]],silver);
   disk(M,.184,.024,rim);
   disk(R,.087,.025,black);
   for(let i=0;i<5;i++){
    const t=i*.2;
    for(let d of each){
     const key=(a,r,z)=>wp(t+a*d,r,z);
     quad(M,key(.005,.177,.019),key(.039,.177,.019),key(.059,.707,.018),key(.035,.707,.018),rim);
     quad(M,key(.039,.177,.019),key(.039,.177,-.023),key(.059,.707,-.025),key(.059,.707,.018),steel)
    }
    quad(R,wp(t-.023,.134,.025),wp(t+.023,.134,.025),wp(t+.022,.170,.025),wp(t-.022,.170,.025),charcoal)
   }
  }else{
   turn(R,[[1,-.205],[1,.006]],tyre);
   turn(R,[[1,.006],[.68,.006]],tyre);
   disk(M,.684,.007,0x535960);
   for(let t of [0,.2,.4,.6,.8]){
    quad(M,wp(t-.12,.056,.011),wp(t+.12,.056,.011),wp(t+.03,.68,.011),wp(t-.03,.68,.011),rim)
   }
  }
 }
 const result=bins.map(({pos,col,tri})=>{
  // Round the bumper and curve the grille and light lenses with it.
  if(mid)for(let i=0;i<pos.length;i+=3){
   const x=pos[i],y=pos[i+1],z=pos[i+2];
   if(Math.abs(x)<1.9)continue;
   const f=Math.min(1,(Math.abs(x)-1.9)/.31);
   const shoulder=Math.max(0,(y-belt(Math.sign(x)*2.21)+.126)/.158)**2;
   const lip=Math.max(0,(lower+.148-y)/.148);
   pos[i]+=f*Math.sign(x)*(.113-.1*Math.pow(z/.823,4)-.042*shoulder-.038*lip)
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setIndex(tri);g.computeVertexNormals();g.computeBoundingSphere();return g
 });
 geometries.set(id,result);return result
}

export function createCar(kind=0,paint=kind?0x6a8495:0x9f302a){
 const group=new T.Group();
 group.name=kind?'Crossover':'Saloon';
 geometry(kind,2).forEach((g,ch)=>{
  const mesh=new T.Mesh(g,material(ch,true));mesh.name=mesh.material.name;
  if(ch===P)mesh.material.color.set(paint);
  mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 });
 return group
}

function placements(D){
 const rand=random(221);
 return D.cars.map(([x,z,a])=>({x,z,kind:rand()<.48?1:0,c:new T.Color(paintList[Math.floor(rand()*paintList.length)]),
  m:new T.Matrix4().makeRotationY(-a).setPosition(x,0,z)}))
}

const sets=new WeakMap();
export function createCars(D){
 const group=new T.Group();group.name='Cars';
 const all=placements(D);
 const parts=[0,1].map(kind=>{
  const cars=all.filter(car=>car.kind===kind);
  function bank(level,n){
   return geometry(kind,level).map((g,ch)=>{
    const inst=new T.InstancedMesh(g,material(ch),n);
    inst.name=(kind?'Crossover / ':'Saloon / ')+inst.material.name;
    inst.castShadow=inst.receiveShadow=true;
    group.add(inst);return inst
   })
  }
  return {cars,mid:bank(1,cars.length),close:bank(2,7)}
 });
 sets.set(group,{parts});updateCars(group,null,false);return group
}

// Only change the buffers on entering/leaving walking mode or after moving.
export function updateCars(group,camera,walking=true){
 const set=sets.get(group);if(!set)return;
 const x=walking?camera.position.x:0,z=walking?camera.position.z:0;
 if(walking===set.walk&&(!walking||(x-set.x)**2+(z-set.z)**2<3))return;
 set.walk=walking;set.x=x;set.z=z;
 const fill=(bank,cars)=>bank.forEach((inst,ch)=>{
  inst.visible=!!cars.length;inst.count=cars.length;
  if(!cars.length)return;
  cars.forEach(({m,c},j)=>{inst.setMatrixAt(j,m);if(ch===P)inst.setColorAt(j,c)});
  inst.instanceMatrix.needsUpdate=true;
  if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
  inst.computeBoundingSphere()
 });
 for(const {cars,mid,close} of set.parts){
  const dist=p=>(x-p.x)**2+(z-p.z)**2;
  const visible=walking?cars.filter(p=>dist(p)<340**2).sort((a,b)=>dist(a)-dist(b)):cars;
  const nearby=walking?visible.slice(0,7).filter(p=>dist(p)<38**2):[];
  fill(close,nearby);fill(mid,visible.slice(nearby.length))
 }
}

// Bake paint and transforms for generic software without GPU instancing.
export function carsForGLB(D){
 const group=new T.Group();group.name='Cars';
 const cars=placements(D);if(!cars.length)return group;
 for(const ch of [P,G,R,M,L]){
  const shapes=[0,1].map(kind=>geometry(kind,0)[ch]);
  let len=0,n=0;
  for(let {kind} of cars){const g=shapes[kind];len+=g.attributes.position.count;n+=g.index.count}
  const pos=new Float32Array(3*len),norm=new Float32Array(3*len),col=new Float32Array(3*len),idx=len>65535?new Uint32Array(n):new Uint16Array(n);
  const v=new T.Vector3();let start=0,offset=0;
  for(const {m,kind,c} of cars){
   const {attributes:{position,normal,color},index}=shapes[kind];
   for(let j=0;j<position.count;j++){
    const t=(start+j)*3;
    v.fromBufferAttribute(position,j).applyMatrix4(m).toArray(pos,t);
    v.fromBufferAttribute(normal,j).transformDirection(m).toArray(norm,t);
    v.fromBufferAttribute(color,j);if(ch===P){v.x*=c.r;v.y*=c.g;v.z*=c.b}
    v.toArray(col,t)
   }
   for(let j=0;j<index.count;j++)idx[offset++]=start+index.getX(j);
   start+=position.count
  }
  const g=new T.BufferGeometry();
  for(let [key,array] of [['position',pos],['normal',norm],['color',col]])g.setAttribute(key,new T.BufferAttribute(array,3));
  g.setIndex(new T.BufferAttribute(idx,1));
  const mesh=new T.Mesh(g,material(ch));mesh.name=mesh.material.name;
  mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 }
 return group
}
