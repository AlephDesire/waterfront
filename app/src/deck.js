// The Belgrade 360 Deck on the 41st storey of Kula. It is built when a visitor
// arrives and thrown away on leaving. The glazed hall, timber ceiling, cloud
// lamps, columns and brass viewers follow published photographs of the deck.
// Sizes, the core, furniture and the exact places of things are illustrative.
import * as T from 'three';
import {Batch,random} from './geo.js';
import {crown} from './kula.js';
import {createCrowd,updateCrowd,dropCrowd} from './walkers.js';
import {air} from './air.js';
export const FLOOR=153.8,EYE=FLOOR+1.65;
const TOP=FLOOR+6.2,A=19.45,B=15.25,P=3.5,CORE=[8.6,5.2];
const C=Math.cos(30.86*Math.PI/180),S=Math.sin(30.86*Math.PI/180),X=-272.36,Z=80.37;
const {hypot,abs,sin,cos,PI}=Math;
export const toLocal=(x,z)=>[(x-X)*C+(z-Z)*S,(z-Z)*C-(x-X)*S];
export const toWorld=(u,v)=>[X+C*u-S*v,Z+S*u+C*v];
// Outside the glass, in the same form as a room, so that rain stays out.
export const shelter={x:X-C*20+S*0,z:Z-S*20,c:C,s:S,w:40,D:16,depth:16,deck:true};
// How far the glass is in the local direction (u, v), less an inset.
export function reach(u,v,inset=0){const l=hypot(u,v)||1,a=A-inset,b=B-inset;return ((abs(u/l)/a)**P+(abs(v/l)/b)**P)**(-1/P)}
const columns=Array.from({length:16},(_,i)=>{const t=(i+.5)*PI/8,k=reach(cos(t),sin(t),1.35);return [cos(t)*k,sin(t)*k]});
const viewers=[0,1,2,3].map(i=>{const t=i*PI/2+.13,k=reach(cos(t),sin(t),1.5);return [cos(t)*k,sin(t)*k,t]});
const things=[...columns.map(([u,v])=>[u,v,.72]),...viewers.map(([u,v])=>[u,v,.62])];
const free=(u,v)=>hypot(u,v)<reach(u,v,.62)&&!(abs(u)<CORE[0]+1.25&&abs(v)<CORE[1]+1.25)&&!things.some(([a,b,r])=>hypot(u-a,v-b)<r);
export function step(x,z,dx,dz){
 for(const a of [0,.5,-.5,.95,-.95,1.4,-1.4]){
  const c=cos(a),s=sin(a),p=x+(dx*c-dz*s)*c,q=z+(dx*s+dz*c)*c;if(free(...toLocal(p,q)))return [p,q]
 }
 return [x,z]
}
// A place by the glass that faces the given direction (radians, 0 = south).
export function standAt(yaw){
 const dx=sin(yaw),dz=cos(yaw),t0=Math.atan2(dz*C-dx*S,dx*C+dz*S);
 for(let i=0;i<40;i++){
  const t=t0+(i%2?1:-1)*Math.ceil(i/2)*.03,k=reach(cos(t),sin(t),.8),u=cos(t)*k,v=sin(t)*k;
  if(free(u,v))return {angle:t,at:toWorld(u,v)}
 }
 return {angle:t0,at:toWorld(cos(t0)*14,sin(t0)*10)}
}
export function onRing(t){const k=reach(cos(t),sin(t),2.6);return toWorld(cos(t)*k,sin(t)*k)}

const glow={value:0},sun={value:new T.Vector3()},sunny={value:1};
// Planks, slats and the patches of sun are worked out per pixel.
function finish(kind){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:kind==='floor'?.5:.78,metalness:0,side:T.DoubleSide});
 m.name='Deck • '+kind;m.defines.NO_WEATHER='';m.customProgramCacheKey=()=>'BW-deck-'+kind;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{dkGlow:glow,dkSun:sun,dkSunny:sunny});
  s.vertexShader='varying vec3 dkAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 dkP=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ndkP=instanceMatrix*dkP;\n#endif\ndkAt=(modelMatrix*dkP).xyz;');
  s.fragmentShader=`varying vec3 dkAt;uniform float dkGlow,dkSunny;uniform vec3 dkSun;
  float dkHash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.85);}
  vec2 dkLocal(vec2 p){return vec2(p.x*${C.toFixed(6)}+p.y*${S.toFixed(6)},p.y*${C.toFixed(6)}-p.x*${S.toFixed(6)});}
  float dkRing(vec2 p,float inset){vec2 q=abs(p)/vec2(${A}-inset,${B}-inset);return pow(q.x,${P})+pow(q.y,${P});}
  float dkLine(float x,float w){float f=fwidth(x)+.0001;return smoothstep(w+f,w,abs(fract(x+.5)-.5))*clamp(w*3./f,0.,1.);}
  // Follow the ray to the sun: is there glass, the ceiling, the core or a mullion?
  float dkBeam(vec3 p){
   vec3 d=vec3(dkLocal(dkSun.xz),dkSun.y);if(d.z<.03)return 0.;
   vec2 o=dkLocal(p.xz-vec2(${X},${Z}));float a=0.,b=60.;
   for(int i=0;i<11;i++){float m=.5*(a+b);if(dkRing(o+d.xy*m,0.)<1.)a=m;else b=m;}
   float h=p.y-${FLOOR}+a*d.z;
   vec2 inv=1./(d.xy+vec2(1e-5)),t0=(-vec2(${CORE})-o)*inv,t1=(vec2(${CORE})-o)*inv,lo=min(t0,t1),hi=max(t0,t1);
   float enter=max(lo.x,lo.y),leave=min(hi.x,hi.y);if(enter<leave&&leave>0.&&enter<a)return 0.;
   vec2 q=o+d.xy*a;float s=abs(q.y)/${B}>abs(q.x)/${A}?q.x:q.y;
   float bars=(1.-dkLine(s/2.58,.04))*(1.-smoothstep(.12,.07,abs(h-2.35)))*(1.-smoothstep(.12,.07,abs(h-4.6)));
   return bars*smoothstep(6.1,5.9,h);
  }
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 dkQ=dkLocal(dkAt.xz-vec2(${X},${Z}));
  `+(kind==='floor'?`
  float dkRow=dkQ.y/.19,dkId=floor(dkRow),dkLen=dkQ.x/1.5+dkHash(vec2(dkId,3.));
  float dkTone=dkHash(vec2(floor(dkLen),dkId)),dkGrain=.5*dkHash(floor(vec2(dkQ.x*9.,dkQ.y*110.)))+.5*dkHash(floor(vec2(dkQ.x*3.,dkQ.y*46.)));
  dkGrain=mix(dkGrain,.5,clamp(fwidth(dkQ.y)*60.,0.,1.));
  vec3 dkWood=vec3(.235,.122,.076)*(.72+.42*dkTone+.26*(dkGrain-.5));
  dkWood*=1.-.6*max(dkLine(dkRow,.017),dkLine(dkLen,.0024));
  float dkEdge=dkRing(dkQ,2.7),dkF=fwidth(dkEdge)+.001;
  diffuseColor.rgb=mix(dkWood,vec3(.2,.235,.255),smoothstep(1.-dkF,1.+dkF,dkEdge));`:kind==='ceiling'?`
  float dkSlat=dkQ.x/.21,dkN=dkHash(vec2(floor(dkSlat),7.));
  diffuseColor.rgb=mix(vec3(.46,.2,.085)*(.75+.5*dkN),vec3(.012),dkLine(dkSlat+.5,.13));`:''))
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  float dkLit=dkBeam(dkAt)*dkSunny;reflectedLight.directDiffuse*=dkLit;reflectedLight.directSpecular*=dkLit*.6;`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  totalEmissiveRadiance+=diffuseColor.rgb*dkGlow*vec3(1.,.86,.68)*${kind==='ceiling'?'.75':'1.'};`)
 };
 return m
}
function tube(b,a,z,r,c,n=14){
 const d=new T.Vector3(z[0]-a[0],z[1]-a[1],z[2]-a[2]).normalize(),u=new T.Vector3().crossVectors(d,abs(d.y)<.9?new T.Vector3(0,1,0):new T.Vector3(0,0,1)).normalize(),v=new T.Vector3().crossVectors(d,u);
 const at=(p,i,q)=>{const t=2*PI*i/n;return [0,1,2].map(k=>p[k]+q*(cos(t)*u.getComponent(k)+sin(t)*v.getComponent(k)))};
 for(let i=0;i<n;i++){b.quad(at(a,i,r),at(z,i,r),at(z,i+1,r),at(a,i+1,r),c);b.quad(at(z,i,r),at(z,i,0),at(z,i+1,0),at(z,i+1,r),c)}
}
function sign(lines,w,h,at,face,paint){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const p=c.getContext('2d');
 paint(p,c.width,c.height,lines);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true}));
 const [x,z]=toWorld(at[0],at[2]),[nx,nz]=[C*face[0]-S*face[1],S*face[0]+C*face[1]];o.position.set(x,FLOOR+at[1],z);o.rotation.y=Math.atan2(nx,nz);return o
}
export function createDeck({scene,district,small}){
 let group=null,crowd=null,saved=[],panes;
 // The upper storeys are the tail of each index, so drawing can stop short of them.
 function lid(open){
  if(open){
   const slot=district.models.get('w670824807').original;
   slot.traverse(o=>{const n=crown.cut?.[o.name];if(o.isMesh&&n!==undefined){saved.push(o);o.geometry.setDrawRange(0,n)}})
  }else{for(const o of saved)o.geometry.setDrawRange(0,Infinity);saved=[]}
 }
 function open(){
  if(group)return;
  group=new T.Group();group.name='Belgrade 360 Deck';
  const ring=crown.ring,n=96,floor=new Batch(),ceil=new Batch(),solid=new Batch(),glass=new Batch(),flat=r=>r.map(p=>[p[0],p[2]]);
  floor.top([flat(ring(FLOOR,-.02))],FLOOR,0xffffff);
  ceil.top([flat(ring(FLOOR,-1.9))],TOP,0xffffff);
  solid.top([flat(ring(TOP+1.2))],TOP+1.1,0x14181a);
  const rim=flat(ring(FLOOR,-1.9));solid.wall(rim,TOP-.12,TOP+1.1,0x6b452b);
  const levels=[FLOOR,FLOOR+2.35,FLOOR+4.6,TOP+1.1],outer=levels.map(y=>ring(y)),inner=levels.map(y=>ring(y,-.13));
  const mix=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t);
  for(let j=0;j<3;j++)for(let i=0;i<n;i++){
   const k=(i+1)%n,a=outer[j][i],b=outer[j+1][i],c=outer[j+1][k],d=outer[j][k],ia=inner[j][i],ib=inner[j+1][i],ic=inner[j+1][k],id=inner[j][k];
   glass.quad(a,b,c,d,0xffffff);
   // Mullion: two returns and the face towards the hall.
   if(i%2===0){
   const f=.055,p=mix(a,d,f),q=mix(b,c,f),r=mix(ia,id,f),s=mix(ib,ic,f),grey=0xb4bdc1;
   solid.quad(a,b,ib,ia,0xa3adb2);solid.quad(p,q,s,r,0x98a3a9);solid.quad(ia,ib,s,r,grey)}
   // Transom.
   const dy=(v,h)=>[v[0],v[1]+h,v[2]],ir=mix(ia,a,.2),iq=mix(id,d,.2),low=j?-.09:0,high=j?.09:.16;
   solid.quad(dy(a,high),dy(ir,high),dy(iq,high),dy(d,high),0x8b979d);solid.quad(dy(ir,low),dy(ir,high),dy(iq,high),dy(iq,low),0x7e8a91);
   if(j)solid.quad(dy(a,low),dy(ir,low),dy(iq,low),dy(d,low),0x5d686f)
  }
  const at=(u,y,v)=>{const [x,z]=toWorld(u,v);return [x,FLOOR+y,z]},angle=Math.atan2(S,C);
  const box=(u,y,v,w,h,d,c)=>{const [x,z]=toWorld(u,v);solid.box(x,FLOOR+y,z,w,h,d,c,angle)};
  for(const [u,v] of columns){tube(solid,at(u,0,v),at(u,7.2,v),.42,0x98a2a7,20);tube(solid,at(u,0,v),at(u,.12,v),.47,0x6d777d,20)}
  // Core with the lifts, a cafe bar at one end, benches along the sides.
  const [w,d]=CORE;box(0,0,0,2*w,6.2,2*d,0xe9e6de);box(0,0,0,2*w+.05,.14,2*d+.05,0x8d9292);
  for(const s of [-1,1]){
   for(const u of [-1.5,1.5]){box(u,0,s*(d+.02),1.72,2.75,.09,0x6b5a45);for(const k of [-1,1])box(u+k*.37,.03,s*(d+.05),.72,2.62,.08,0xb9b1a0)}
   box(0,1.1,s*(d+.05),.22,.36,.06,0x2d3335);
   for(const u of [-5.6,5.6]){box(u,.42,s*(d+.62),3.4,.09,.62,0xf2f1ec);for(const k of [-1.4,1.4])box(u+k,0,s*(d+.62),.05,.42,.5,0x454b4e)}
  }
  box(w+.62,0,0,.62,1.06,5.4,0x8a5a38);box(w+.62,1.06,0,.8,.06,5.6,0x30302e);box(w+.06,1.35,0,.14,.06,4.8,0xb98b55);box(w+.06,1.95,0,.14,.06,4.8,0xb98b55);
  const rnd=random(4117);
  for(let i=0;i<34;i++)box(w+.14,1.41+(i%2)*.6,-2.2+i*.133,.07,.2+.13*rnd(),.07,[0x7d4d2c,0x3f6a58,0xc9b98d,0x9c3f35][i%4]);
  box(-w-.4,0,0,.5,1.5,3.2,0xdedbd2);
  for(const v of [-1.1,-.35,.4,1.1])box(-w-.68,.5,v,.12,.4,.5,[0xb8503f,0x2f6673,0xd6a64c,0x47604a][Math.round(v+1.1)%4]);
  // Four brass viewers, one to each side of the tower.
  for(const [u,v,t] of viewers){
   const f=(r,y)=>at(u+cos(t)*r,y,v+sin(t)*r);
   tube(solid,f(0,0),f(0,.05),.36,0x8c9497,18);tube(solid,f(0,.05),f(0,1.3),.085,0xa9b1b3,12);tube(solid,f(0,.2),f(0,.24),.3,0xa9b1b3,18);
   tube(solid,f(-.3,1.45),f(.34,1.39),.105,0xb88a3c,16);tube(solid,f(.3,1.394),f(.42,1.38),.13,0xd9b064,16);tube(solid,f(-.36,1.455),f(-.3,1.45),.07,0x2a2521,12)
  }
  const plain=finish('plain');
  panes=new T.MeshStandardMaterial({color:0xa8c6cc,transparent:true,opacity:.07,roughness:.05,metalness:.1,side:T.DoubleSide,depthWrite:false});panes.defines.NO_WEATHER='';panes.name='Deck • glass';
  const shell=solid.mesh(plain,'Deck'),pane=glass.mesh(panes,'Deck glass'),boards=floor.mesh(finish('floor'),'Deck floor'),slats=ceil.mesh(finish('ceiling'),'Deck ceiling');
  for(const o of [shell,pane,boards,slats])o.receiveShadow=false;pane.castShadow=boards.castShadow=slats.castShadow=false;pane.renderOrder=6;
  // Cotton clouds under the ceiling.
  const puffs=small()?9:15,sets=17,cloud=new T.InstancedMesh(new T.IcosahedronGeometry(1,small()?1:2),plain,puffs*sets),m=new T.Matrix4(),white=new T.Color();
  for(let i=0,k=0;i<sets;i++){
   const t=i*2*PI/sets+.1*rnd(),r=reach(cos(t),sin(t),5.1+1.5*rnd()),u=cos(t)*r,v=sin(t)*r,h=4.35+.75*rnd(),a=rnd()*PI;
   for(let j=0;j<puffs;j++,k++){
    const q=(j/puffs-.5)*2.1,s=(.27+.2*rnd())*(1-.42*abs(q)),o=(rnd()-.5)*.75;
    const p=at(u+cos(a)*q-sin(a)*o,h+(rnd()-.4)*.42,v+sin(a)*q+cos(a)*o);
    m.makeScale(s,s*.86,s).setPosition(...p);cloud.setMatrixAt(k,m);cloud.setColorAt(k,white.setScalar(.8+.2*rnd()))
   }
  }
  cloud.geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(cloud.geometry.attributes.position.count*3).fill(1),3));
  cloud.name='Deck clouds';cloud.frustumCulled=false;group.add(shell,pane,boards,slats,cloud);
  for(const s of [-1,1])group.add(sign(['BELGRADE 360 DECK','41. sprat · 155 m'],4.6,1.15,[0,3.9,s*(d+.04)],[0,s],(p,W,H,l)=>{p.textAlign='center';p.fillStyle='#24373a';p.font='600 '+H*.42+'px system-ui,Arial';p.fillText(l[0],W/2,H*.48,W*.96);p.font='400 '+H*.24+'px system-ui,Arial';p.fillStyle='#8b6a3b';p.fillText(l[1],W/2,H*.86)}));
  const path=ring(FLOOR,-4.1).filter((_,i)=>i%3===0).map(p=>[p[0],p[2]]);path.push(path[0]);
  crowd=createCrowd([{points:path,loop:true,base:FLOOR}],small()?9:15,7741);
  // The visitors stay dry as well.
  crowd.traverse(o=>{if(o.material?.isMeshStandardMaterial){o.material.defines={...o.material.defines,NO_WEATHER:''};o.material.needsUpdate=true}});
  group.add(crowd);scene.add(group);lid(true)
 }
 function update(camera,time,people){
  if(!group)return;
  sun.value.copy(air.vector);sunny.value=air.sunLike?1-air.cover:.12;glow.value=.13+.34*air.dusk;panes.opacity=.06+.05*air.dusk;
  crowd.visible=people;if(people)updateCrowd(crowd,time,camera,1,FLOOR,45)
 }
 function close(){
  if(!group)return;
  lid(false);dropCrowd(crowd);crowd=null;group.removeFromParent();
  group.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}});group=null
 }
 return {open,close,update,get root(){return group}}
}
