import * as T from 'three';
export const random = seed => () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
const cache = new Map();
function rgb(c) {
 if(Array.isArray(c))return c;
 if(!cache.has(c))cache.set(c,new T.Color(c).toArray());
 return cache.get(c);
}
export const mul=(c,s)=>rgb(c).map(n=>n*s);
export const solidMat = new T.MeshStandardMaterial({vertexColors:true,roughness:.82,side:T.DoubleSide});
export class Batch {
 constructor(){this.p=[];this.c=[];this.i=[];this.uv=[]}
 quad(a,b,c,d,col,uv){
  let k=this.p.length/3, clr=rgb(col);
  this.p.push(...a,...b,...c,...d);this.c.push(...clr,...clr,...clr,...clr);this.i.push(k,k+1,k+2,k,k+2,k+3);
  if(uv)this.uv.push(...uv)
 }
 top(rings,h,col){
  const rr=rings.filter(r=>r.length>2).map(r=>r.map(([x,z])=>new T.Vector2(x,z)));
  if(!rr.length)return;
  const tris=T.ShapeUtils.triangulateShape(rr[0],rr.slice(1)),k=this.p.length/3,clr=rgb(col);
  for(const ring of rr)for(const {x,y} of ring){this.p.push(x,h,y);this.c.push(...clr)}
  for(const [a,b,c] of tris)this.i.push(k+c,k+b,k+a);
 }
 wall(r,y,Y,c){
  r.forEach(([x,z],i)=>{const [X,Z]=r[(i+1)%r.length];this.quad([x,y,z],[x,Y,z],[X,Y,Z],[X,y,Z],c)})
 }
 // A horizontal rectangle or a prism, aligned with the segment a–b.
 strip(a,b,d,width,y,height,col,captop=col){
  let dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.001)return;
  let u=dz/l,v=-dx/l,i=d-width/2,j=d+width/2,Y=y+height;
  let p=[a[0]+u*i,Y,a[1]+v*i],q=[b[0]+u*i,Y,b[1]+v*i],r=[b[0]+u*j,Y,b[1]+v*j],s=[a[0]+u*j,Y,a[1]+v*j];
  this.quad(p,q,r,s,captop);
  if(height>0){
   const low=([x,_,z])=>[x,y,z],P=low(p),Q=low(q),R=low(r),S=low(s);
   this.quad(P,p,s,S,col);this.quad(S,s,r,R,col);this.quad(R,r,q,Q,col);this.quad(Q,q,p,P,col);this.quad(S,R,Q,P,mul(col,.69))
  }
 }
 box(x,y,z,w,h,d,c,rot=0){
  const u=Math.cos(rot)*w/2,v=Math.sin(rot)*w/2;
  this.strip([x-u,z-v],[x+u,z+v],0,d,y,h,c)
 }
 mesh(mat=solidMat,name=''){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.c.map(x=>Math.max(0,Math.min(x,1))),3));
  if(this.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
  g.setIndex(this.i);g.computeVertexNormals();g.computeBoundingSphere();
  const normals=g.attributes.normal.array;for(let i=0;i<normals.length;i+=3)if(normals[i]===0&&normals[i+1]===0&&normals[i+2]===0)normals[i+1]=1;
  let o=new T.Mesh(g,mat);o.name=name;o.castShadow=o.receiveShadow=true;return o
 }
}
export function localBox(r){
 let a=0,m=0;
 for(let i=0;i<r.length;i++){
  let [x,z]=r[i],[X,Z]=r[(i+1)%r.length],l=Math.hypot(X-x,Z-z);
  if(l>m){m=l;a=Math.atan2(Z-z,X-x)}
 }
 let c=Math.cos(a),s=Math.sin(a),us=r.map(([x,z])=>x*c+z*s),vs=r.map(([x,z])=>z*c-x*s);
 let w=Math.max(...us)-Math.min(...us),d=Math.max(...vs)-Math.min(...vs);
 let u=Math.min(...us)+w/2,v=Math.min(...vs)+d/2;
 return [u*c-v*s,u*s+v*c,w,d,a]
}
export function along(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
