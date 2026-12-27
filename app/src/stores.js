// Walk-in rooms. Only the few closest ones exist at any moment: the photo
// panes and the façade behind them are cut open, then restored on leaving.
import * as T from 'three';
import {rooms,toLocal,toWorld} from './rooms.js';
import {furnish,bake,fitoutAtlas,FLOOR} from './fitout.js';
import {Batch} from './geo.js';
import {createCar} from './cars.js';
const {hypot,min,max,abs}=Math,clamp=T.MathUtils.clamp;
const inRing=(x,z,r)=>{let v=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)v=!v}return v};
const inFoot=(x,z,f)=>inRing(x,z,f[0])&&!f.slice(1).some(r=>inRing(x,z,r));

// Polygon minus an axis-aligned box in the room's local frame. Vertices carry
// their attributes along, so the cut edge keeps its texture and shading.
function subtract(polys,room,[u0,u1,y0,y1,v0,v1]){
 const out=[];
 for(const poly of polys){
  let rest=poly.map(p=>{const [u,v]=toLocal(room,p.w[0],p.w[2]);return {p,l:[u,p.w[1],v]}});
  const parts=[];
  for(const [axis,limit,sign] of [[0,u0,-1],[0,u1,1],[1,y0,-1],[1,y1,1],[2,v0,-1],[2,v1,1]]){
   const inside=[],outside=[];
   rest.forEach((a,i)=>{
    const b=rest[(i+1)%rest.length],da=(a.l[axis]-limit)*sign,db=(b.l[axis]-limit)*sign;
    (da>0?outside:inside).push(a);
    if(da>0!==db>0){
     const t=da/(da-db),mix=(m,n)=>m.map((k,j)=>k+(n[j]-k)*t);
     const c={p:{w:mix(a.p.w,b.p.w),a:mix(a.p.a,b.p.a)},l:mix(a.l,b.l)};inside.push(c);outside.push(c)
    }
   });
   if(outside.length>2)parts.push(outside.map(q=>q.p));
   rest=inside;if(rest.length<3)break
  }
  if(rest.length<3)out.push(poly);else out.push(...parts)
 }
 return out
}
class Cutter{
 constructor(mesh){
  this.mesh=mesh;this.source=mesh.geometry;this.jobs=new Map();mesh.updateWorldMatrix(true,false);
  this.names=Object.keys(this.source.attributes)
 }
 position(i,out=[0,0,0]){
  const p=this.source.attributes.position,e=this.mesh.matrixWorld.elements,x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  out[0]=e[0]*x+e[4]*y+e[8]*z+e[12];out[1]=e[1]*x+e[5]*y+e[9]*z+e[13];out[2]=e[2]*x+e[6]*y+e[10]*z+e[14];return out
 }
 add(room,boxes){
  const idx=this.source.index,n=idx?idx.count:this.source.attributes.position.count,tris=[];
  const all=boxes.reduce((a,b)=>a.map((v,i)=>i%2?max(v,b[i]):min(v,b[i])));
  const corners=[[all[0],all[4]],[all[1],all[4]],[all[1],all[5]],[all[0],all[5]]].map(c=>toWorld(room,...c));
  const X=min(...corners.map(c=>c[0])),U=max(...corners.map(c=>c[0])),Z=min(...corners.map(c=>c[1])),V=max(...corners.map(c=>c[1]));
  const P=[[0,0,0],[0,0,0],[0,0,0]];
  for(let i=0;i<n;i+=3){
   for(let k=0;k<3;k++)this.position(idx?idx.getX(i+k):i+k,P[k]);
   const [a,b,c]=P;
   if(max(a[0],b[0],c[0])<X||min(a[0],b[0],c[0])>U||max(a[2],b[2],c[2])<Z||min(a[2],b[2],c[2])>V||max(a[1],b[1],c[1])<all[2]||min(a[1],b[1],c[1])>all[3])continue;
   const l=P.map(p=>toLocal(room,p[0],p[2]));
   if(!boxes.some(b=>!(max(l[0][0],l[1][0],l[2][0])<=b[0]||min(l[0][0],l[1][0],l[2][0])>=b[1]||max(l[0][1],l[1][1],l[2][1])<=b[4]||min(l[0][1],l[1][1],l[2][1])>=b[5])))continue;
   tris.push(i)
  }
  if(!tris.length)return false;
  this.jobs.set(room,{tris,boxes});this.apply();return tris
 }
 remove(room){if(this.jobs.delete(room))this.apply()}
 clean(){
  const g=this.mesh.geometry;
  if(g!==this.source){this.mesh.geometry=this.source;g.attributes={};g.dispose()}
  if(this.patch){this.patch.removeFromParent();this.patch.geometry.dispose();this.patch=null}
 }
 apply(){
  this.clean();if(!this.jobs.size)return;
  const src=this.source,idx=src.index,n=idx?idx.count:src.attributes.position.count,cut=new Set();
  for(const {tris} of this.jobs.values())for(const t of tris)cut.add(t);
  const keep=new Uint32Array(n-cut.size*3);let k=0;
  for(let i=0;i<n;i+=3)if(!cut.has(i))for(let j=0;j<3;j++)keep[k++]=idx?idx.getX(i+j):i+j;
  const g=new T.BufferGeometry();g.attributes={...src.attributes};g.setIndex(new T.BufferAttribute(keep,1));g.boundingSphere=src.boundingSphere;g.boundingBox=src.boundingBox;
  this.mesh.geometry=g;
  const attrs=this.names.map(k=>src.attributes[k]),data=attrs.map(()=>[]);
  for(const t of cut){
   let polys=[[0,1,2].map(j=>{const i=idx?idx.getX(t+j):t+j,a=[];for(const at of attrs)for(let c=0;c<at.itemSize;c++)a.push(at.getComponent(i,c));return {w:this.position(i),a}})];
   for(const [room,job] of this.jobs)for(const box of job.boxes)polys=subtract(polys,room,box);
   for(const poly of polys)for(let i=2;i<poly.length;i++)for(const v of [poly[0],poly[i-1],poly[i]]){let o=0;attrs.forEach((at,m)=>{for(let c=0;c<at.itemSize;c++)data[m].push(v.a[o++])})}
  }
  if(!data[0].length)return;
  const h=new T.BufferGeometry();this.names.forEach((name,m)=>h.setAttribute(name,new T.Float32BufferAttribute(data[m],attrs[m].itemSize)));
  const p=this.patch=new T.Mesh(h,this.mesh.material);p.position.copy(this.mesh.position);p.quaternion.copy(this.mesh.quaternion);p.scale.copy(this.mesh.scale);
  p.castShadow=this.mesh.castShadow;p.receiveShadow=this.mesh.receiveShadow;p.renderOrder=this.mesh.renderOrder;p.name='Cut façade';this.mesh.parent.add(p)
 }
}

// Furniture, glazing and sliding doors of one room. Used on the street and in the mall.
export function dressRoom(r,plan,{basic,glass,metal},base=0){
 const group=new T.Group();group.name='Room • '+r.title;group.position.set(r.x,base,r.z);group.rotation.y=-Math.atan2(r.s,r.c);
 // The furniture frame has z = 0 on the glass.
 const geo=bake(plan,r),half=.8,top=2.3;
 const inner=new T.Group();inner.position.z=r.depth;group.add(inner);
 const m=new T.Mesh(geo,basic);inner.add(m);
 for(const [x,z,rot,kind] of plan.cars){const car=createCar(kind,kind?0xb9c4c9:0x7d1f1c);car.position.set(x,FLOOR+.05,z);car.rotation.y=rot+Math.PI/2;car.traverse(o=>{o.castShadow=false});inner.add(car)}
 const pane=new Batch(),frame=new Batch(),y=FLOOR,h=r.lintel-y,dark=0x2c2f2c;
 for(const [a,b] of [[0,r.mid-half],[r.mid+half,r.w]])pane.quad([a,y,0],[b,y,0],[b,y+h,0],[a,y+h,0],0xffffff);
 if(r.lintel>top)pane.quad([r.mid-half,top,0],[r.mid+half,top,0],[r.mid+half,r.lintel,0],[r.mid-half,r.lintel,0],0xffffff);
 for(const s of [-1,1])frame.box(r.mid+s*half,y,.13,.07,top-y,.3,dark);
 frame.box(r.mid,top,.13,half*2+.07,.08,.3,dark);
 frame.box(r.mid,FLOOR-.01,.3,1.5,.014,.62,0x3a3a38);
 const still=new T.Mesh(pane.mesh(glass).geometry,glass);still.renderOrder=4;
 const jamb=frame.mesh(metal);jamb.castShadow=false;inner.add(jamb,still);
 const leaves=[-1,1].map(s=>{
  const g=new T.Group(),f=new Batch(),w=.76;
  for(const e of [-1,1])f.box(e*(w/2-.025),y,0,.05,top-y-.02,.045,dark);
  for(const v of [y,top-.08])f.box(0,v,0,w,.06,.045,dark);
  f.box(-s*(w/2-.09),y+.75,.045,.03,.62,.03,0xc59b63);
  const a=f.mesh(metal);a.castShadow=false;const q=new T.Mesh(new T.PlaneGeometry(w-.06,top-y-.1),glass);q.position.y=(top+y)/2;q.renderOrder=5;
  g.add(a,q);g.position.set(r.mid+s*w/2,0,.17);inner.add(g);return g
 });
 return {group,leaves}
}
export function openLeaves(item,dt,near){
 const goal=near?1:0;if(item.open===goal)return false;
 item.open=clamp(item.open+Math.sign(goal-item.open)*dt*2.3,0,1);const e=item.open*item.open*(3-2*item.open);
 item.leaves.forEach((g,k)=>{g.position.x=item.r.mid+(k?1:-1)*(.38+.76*e)});return true
}
export function emptyRoom(i){i.group.removeFromParent();i.group.children[0].children.forEach(o=>{if(o.isMesh)o.geometry.dispose();else if(i.leaves.includes(o))o.children.forEach(k=>k.geometry.dispose())})}
export function roomMaterials(){
 const basic=new T.MeshBasicMaterial({map:fitoutAtlas(),vertexColors:true,side:T.DoubleSide});basic.name='Room • baked light';
 const glass=new T.MeshStandardMaterial({color:0xc4d6d8,transparent:true,opacity:.13,roughness:.06,metalness:.2,side:T.DoubleSide,depthWrite:false});glass.name='Room • glazing';
 const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.35,side:T.DoubleSide});
 glass.defines.NO_WEATHER=metal.defines.NO_WEATHER='';return {basic,glass,metal}
}

export function createStores({scene,district,D,flags,renderer}){
 const root=new T.Group();root.name='Walk-in rooms';scene.add(root);
 const awake=new Map(),cutters=new Map();
 let mats,ghostMat;
 const solid=D.buildings.filter(b=>b.kind!=='bridge').map(b=>{
  const f=b.parts.length?b.parts.map(p=>p[0]):[b.foot],r=f.flatMap(q=>q[0]);
  return {b,f,x:min(...r.map(p=>p[0])),X:max(...r.map(p=>p[0])),z:min(...r.map(p=>p[1])),Z:max(...r.map(p=>p[1]))}
 });
 const available=r=>{
  const m=district.models.get(r.bid);
  return flags.shops&&!m?.override&&(!r.guess||flags.infill)&&(m?.b.role!=='context'||flags.context)
 };
 function materials(){
  if(!mats)mats=roomMaterials()
 }
 function meshesOf(r){
  const list=[];
  district.models.get(r.bid).original.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.geometry.groups.length&&o.name!=='Cut façade')list.push([o,'building'])});
  for(const g of district.retail.children)if(g.userData.bid===r.bid&&!!g.userData.guess===r.guess)for(const o of g.children){
   if(o.name==='Inside the arcade')list.push([o,'pane']);else if(o.name==='Café • metal, fabric and teak'||o.name==='Brass lights')list.push([o,'trim'])
  }
  return list
 }
 const reach=new WeakMap(),sphere=new T.Sphere(),middle=new T.Vector3();
 function wake(r,fade){
  materials();
  const plan=furnish(r),{group,leaves}=dressRoom(r,plan,mats),half=.8,top=2.3;
  root.add(group);group.updateMatrixWorld(true);
  const item={r,plan,group,leaves,open:0,ghost:null,age:0,cuts:[]};
  const [cx,cz]=toWorld(r,r.mid,(r.depth-r.D)/2);middle.set(cx,1.5,cz);const R=hypot(r.w,r.D+r.depth+2.5)/2+2;
  for(const [o,type] of meshesOf(r)){
   let c=cutters.get(o);
   if(!c){
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    c=new Cutter(o);cutters.set(o,c);reach.set(c,o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))
   }
   if(!reach.get(c).intersectsSphere(sphere.set(middle,R)))continue;
   const d=r.depth,door=[r.mid-.85,r.mid+.85];
   const boxes=type==='pane'?[[-.03,r.w+.03,.05,r.lintel+.03,d-.05,d+.05]]:type==='trim'?[[r.mid-half,r.mid+half,FLOOR,top,d-.12,d+.95]]:
    [[.015,r.w-.015,.04,r.lintel-.005,-r.D-.04,d+.04],[...door,FLOOR,2.45,d,d+2.6]];
   const tris=c.add(r,boxes);if(!tris)continue;item.cuts.push(c);
   if(type==='pane'&&fade){
    if(!ghostMat){ghostMat=o.material.clone();ghostMat.onBeforeCompile=o.material.onBeforeCompile;ghostMat.customProgramCacheKey=o.material.customProgramCacheKey;ghostMat.transparent=true;ghostMat.depthWrite=false}
    const src=c.source,g=new T.BufferGeometry();g.attributes={...src.attributes};
    g.setIndex(tris.flatMap(t=>[0,1,2].map(j=>src.index.getX(t+j))));g.boundingSphere=src.boundingSphere;
    const mat=ghostMat.clone();mat.onBeforeCompile=ghostMat.onBeforeCompile;mat.customProgramCacheKey=ghostMat.customProgramCacheKey;mat.emissiveIntensity=o.material.emissiveIntensity;
    item.ghost=new T.Mesh(g,mat);item.ghost.renderOrder=6;item.ghost.matrixAutoUpdate=false;item.ghost.matrix.copy(o.matrixWorld);root.add(item.ghost)
   }
  }
  awake.set(r,item);return item
 }
 function dropGhost(i){if(!i.ghost)return;i.ghost.removeFromParent();i.ghost.geometry.attributes={};i.ghost.geometry.dispose();i.ghost.material.dispose();i.ghost=null}
 function sleep(r){
  const i=awake.get(r);if(!i)return;
  for(const c of i.cuts)c.remove(r);dropGhost(i);
  emptyRoom(i);
  awake.delete(r)
 }
 function clear(){for(const r of [...awake.keys()])sleep(r)}
 // Distance from the camera to the front, and whether it faces the camera.
 function facing(r,p){
  const [u,v]=toLocal(r,p.x,p.z),du=max(0,-u,u-r.w);
  return {u,v,d:hypot(du,v>r.depth?v-r.depth:v<-r.D?-r.D-v:0),inside:u>0&&u<r.w&&v<r.depth&&v>-r.D}
 }
 let last=0;
 function update(camera,small){
  const now=performance.now(),dt=min(.1,(now-last)*.001);last=now;
  const p=camera.position,range=small?26:42,limit=small?5:9;let busy=false;
  const list=[];
  if(p.y<7)for(const r of rooms){
   if(abs(r.x-p.x)>90||abs(r.z-p.z)>90)continue;
   const f=facing(r,p);
   if(f.d<range&&(f.v>0||f.inside)&&available(r))list.push([f.inside?-1:f.d,r])
  }
  list.sort((a,b)=>a[0]-b[0]);
  const want=new Set(list.slice(0,limit).map(e=>e[1]));
  for(const r of awake.keys())if(!want.has(r)&&(!available(r)||facing(r,p).d>range+7||awake.size>limit||p.y>=7))sleep(r);
  const next=list.slice(0,limit).find(([,r])=>!awake.has(r));
  if(next){wake(next[1],next[0]>1.5);busy=true}
  for(const i of awake.values()){
   const [u,v]=toLocal(i.r,p.x,p.z),near=hypot(u-i.r.mid,v-i.r.depth)<4.2;
   if(openLeaves(i,dt,near))busy=true;
   if(i.ghost){i.age+=max(dt,.012);i.ghost.material.opacity=max(0,1-i.age/.45);if(i.age>=.45)dropGhost(i);busy=true}
  }
  if(mats)mats.basic.color.setScalar(flags.dusk?.92:flags.amber?1:1.08);
  return busy
 }
 function roomAt(x,z){
  for(const r of rooms){if(abs(r.x-x)>60||abs(r.z-z)>60||!available(r))continue;const [u,v]=toLocal(r,x,z);if(u>0&&u<r.w&&v<r.depth&&v>-r.D)return r}
  return null
 }
 // Can a person stand here?
 function clear2(x,z){
  let inside=false;
  for(const r of rooms){
   if(abs(r.x-x)>60||abs(r.z-z)>60||!available(r))continue;
   const [u,v]=toLocal(r,x,z);
   if(u<-.1||u>r.w+.1||v<-r.D-.05||v>r.depth+.55)continue;
   if(abs(u-r.mid)<.56&&v>r.depth-.5)return true;
   if(v>r.depth-.42)return false;
   if(u<.28||u>r.w-.28||v<-r.D+.28)return false;
   const plan=awake.get(r)?.plan,zz=v-r.depth;
   if(plan)for(const q of plan.solids)if(u>q[0]-.2&&u<q[1]+.2&&zz>q[2]-.2&&zz<q[3]+.2)return false;
   inside=true
  }
  if(inside)return true;
  for(const s of solid)if(x>s.x-.4&&x<s.X+.4&&z>s.z-.4&&z<s.Z+.4)
   for(const [i,j] of [[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35]])if(s.f.some(f=>inFoot(x+i,z+j,f)))return false;
  return x>-520&&x<600&&z>-760&&z<760&&!D.water.some(w=>inFoot(x,z,w))
 }
 // Slide along whatever stands in the way.
 function step(x,z,dx,dz){
  if(clear2(x+dx,z+dz))return [x+dx,z+dz];
  const l=hypot(dx,dz);if(!l)return [x,z];
  for(const a of [.5,-.5,.95,-.95,1.35,-1.35]){const c=Math.cos(a),s=Math.sin(a),k=c,X=(dx*c-dz*s)*k,Z=(dx*s+dz*c)*k;if(clear2(x+X,z+Z))return [x+X,z+Z]}
  return clear2(x,z)?[x,z]:[x+dx,z+dz]
 }
 function nearestFree(x,z){
  if(clear2(x,z))return [x,z];
  for(let r=1;r<70;r+=1.5)for(let i=0;i<24;i++){const a=i*Math.PI/12,X=x+r*Math.cos(a),Z=z+r*Math.sin(a);if(clear2(X,Z)&&!roomAt(X,Z))return [X,Z]}
  return [x,z]
 }
 // The door the visitor is looking at.
 function target(camera,dir){
  const p=camera.position;if(p.y>7)return null;
  let best=null,score=1e9;
  for(const r of rooms){
   if(abs(r.x-p.x)>50||abs(r.z-p.z)>50||!available(r))continue;
   const [x,z]=toWorld(r,r.mid,r.depth),dx=x-p.x,dz=z-p.z,d=hypot(dx,dz),[,v]=toLocal(r,p.x,p.z);
   if(d>26||v<r.depth)continue;
   const c=(dx*dir.x+dz*dir.z)/(d*hypot(dir.x,dir.z)||1);if(c<.8&&d>2.5||c<.2)continue;
   if(v<d*.17)continue;
   const s=d*(1+5*(1-c));if(s<score){score=s;best=r}
  }
  return best
 }
 return {root,rooms,awake,update,clear,roomAt,step,nearestFree,target,toWorld,available,facing}
}
