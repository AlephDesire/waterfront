import * as T from 'three';
import {random} from './geo.js';

// Viewer-only, close-range grass. The cover mask is rasterized in the same
// order as paving.js, so even narrow paths, roads and bike lanes stay clear.
// All tufts are planted in a fixed metric lattice, independent of the camera.
const rows=['shore','park','earth','plaza','grass','parking','verge','walk','play','sport','cycle','basin','works','curb','road','rim'];
const green=new Set(['shore','park','grass']);

function pasture(D){
 const paint=[];
 for(const [i,name] of rows.entries()){
  const style=green.has(name)?'rgb('+(i+1)*32+',255,0)':'#000';
  for(const polygon of D.layers[name]||[]){
   const shape=new Path2D();
   let x0=1e5,z0=1e5,x1=-1e5,z1=-1e5;
   for(const ring of polygon){
    if(!ring.length)continue;
    shape.moveTo(...ring[0]);
    for(const [x,z] of ring){
     x0=Math.min(x,x0);x1=Math.max(x,x1);
     z0=Math.min(z,z0);z1=Math.max(z,z1);shape.lineTo(x,z)
    }
    shape.closePath()
   }
   paint.push({layer:i+2,style,shape,x0,x1,z0,z1})
  }
 }
 return paint
}

function unitTuft(count){
 const p=[],n=[],c=[],r=random(3819);
 // A blade is a real tapered triangle. Several three-blade tillers share a
 // root. A slight cant and a brighter tip give a readable grazing profile.
 const colors=[0x88af57,0xb7bd67,0x829e4a,0x92ad4d,0x80a462,0x909a43,0x839c41];
 let x,z;
 for(let j=0;j<count;j++){
  if(j%3===0){x=r()-.5;z=r()-.5}
  const angle=6.283*r(),dx=Math.cos(angle),dz=Math.sin(angle);
  const a=.016+.017*r(),b=.05+.17*r(),tip=.43+.53*r();
  const color=new T.Color(colors[Math.floor(r()*colors.length)]);
  p.push(x+dz*a,.02,z-dx*a,x-dz*a,0,z+dx*a,x+dx*b,tip,z+dz*b);
  for(const light of [.41,.54,1.48]){
   n.push(.16*dx,.99,.16*dz);
   c.push(color.r*light,color.g*light,color.b*light)
  }
 }
 const geo=new T.BufferGeometry();
 for(const [name,arr] of [['position',p],['normal',n],['color',c]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,3));
 return geo
}
// Graphic relief for cast iron tree pits. The dark soil is concentric with
// the trunk, and the slotted outer ring meets the paving without a square
// transparent decal around it. Use only under paving-grown tree rows.
function treePits(D,paint,heights){
 const canvas=document.createElement('canvas'),r=random(847),tau=Math.PI*2;
 canvas.width=canvas.height=256;
 const c=canvas.getContext('2d');
 c.translate(128,128);
 const arc=(radius,w,color,a=0,b=tau)=>{
  c.beginPath();c.arc(0,0,radius,a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke()
 };
 arc(63,126,'#3a3125');arc(90,65,'#605e53');
 for(let i=0;i<4200;i++){
  const a=r()*tau,l=122*Math.sqrt(r());
  c.fillStyle=r()<.5?'rgba(26,22,18,.27)':'rgba(187,167,133,.25)';
  c.fillRect(Math.cos(a)*l,Math.sin(a)*l,1+r()*3,1+2*r())
 }
 for(let s=0;s<8;s++){
  const step=Math.PI/4;
  for(let i=0;i<6;i++){
   const a=s*step+step*.055,b=a+step*.89;
   arc(59+i*11,7.8,'#2b2821',a,b);
   arc(61+i*11,5.2,'#242320',a,b);
   arc(65+i*11,1.8,'#948d78',a,b)
  }
  c.save();c.rotate(step*s);c.fillStyle='#22211e';c.fillRect(54,-.84,66,1.68);
  c.beginPath();c.arc(106,0,3.8,0,tau);c.fillStyle='#7e7869';c.fill();c.restore()
 }
 arc(52,5,'#4c493e');arc(50,2,'#8e8879');arc(123,5,'#605d52');arc(120,1,'#beb59f');arc(126,4,'#423932');
 const map=new T.CanvasTexture(canvas);map.anisotropy=6;map.colorSpace=T.SRGBColorSpace;
 map.name='Cast iron grates';
 const material=new T.MeshStandardMaterial({map,roughness:.72,metalness:.18,alphaTest:.5,side:T.DoubleSide});
 const rows=D.trees;
 const grates=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),material,rows.length);
 grates.name='Street tree pits';grates.receiveShadow=true;grates.count=0;
 const m=new T.Matrix4();c.resetTransform();
 for(const [x,z,h,mode] of rows){
  let index=0;
  for(let i=paint.length-1;i>=0;i--){
   const item=paint[i];
   if(x<item.x0||x>item.x1||z<item.z0||z>item.z1)continue;
   if(c.isPointInPath(item.shape,x,z,'evenodd')){index=item.layer;break}
  }
  const iron=mode===2&&[0,5,8,9].includes(index);
  heights.push(-.172+.011*index+(iron?.011:.005));
  if(!iron)continue;
  const w=Math.min(1.34,.73+.067*h);
  grates.setMatrixAt(grates.count++,m.makeScale(w,1,w).setPosition(x,-.166+.011*index,z))
 }
 return grates
}

function hash(i,j){
 let h=Math.imul(i,0x1f1f1f1f)^Math.imul(j,0x5f356495);
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return (h^(h>>>16))>>>0
}

export function lawn(D){
 const mobile=matchMedia('(max-width:760px),(pointer:coarse)').matches;
 const radius=mobile?8:11,dim=radius*2,pixels=dim*12,step=mobile?.214:.192;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=pixels;
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),paint=pasture(D);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.97,side:T.DoubleSide});
 mat.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float turfRange=length((modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz);
   transformed.y*=1.-smoothstep(${(radius-6).toFixed(1)},${(radius-2).toFixed(1)},turfRange);`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\nnormal *= faceDirection;')
 };
 const mesh=new T.InstancedMesh(unitTuft(mobile?6:9),mat,Math.ceil(dim/step+2)**2);
 mesh.name='Promenade • close grass';mesh.visible=false;
 mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.count=0;
 const matrix=new T.Matrix4(),color=new T.Color();
 let fromX=1e5,fromZ=1e5;
 function place(x,z,show){
  if(!show){mesh.visible=false;return}
  // Replant only after a few metres. Entire mesh is one instanced draw.
  const X=Math.round(x/2)*2-radius,Z=Math.round(z/2)*2-radius;
  if(X===fromX&&Z===fromZ){mesh.visible=!!mesh.count;return}
  fromX=X;fromZ=Z;
  ctx.setTransform(12,0,0,12,-X*12,-Z*12);ctx.fillStyle='#000';ctx.fillRect(X,Z,dim,dim);
  for(const item of paint){
   if(item.x1<X||item.x0>X+dim||item.z1<Z||item.z0>Z+dim)continue;
   ctx.fillStyle=item.style;ctx.fill(item.shape,'evenodd')
  }
  const mask=ctx.getImageData(0,0,pixels,pixels).data;
  mesh.count=0;
  for(let i=Math.floor(X/step);i*step<X+dim;i++)for(let j=Math.floor(Z/step);j*step<Z+dim;j++){
   const seed=hash(i,j),dx=(seed&255)/256,dz=((seed>>>8)&255)/256;
   const u=(i+dx)*step,v=(j+dz)*step;
   const a=Math.floor((u-X)*12),b=Math.floor((v-Z)*12);
   if(a<0||b<0||a>=pixels||b>=pixels||(u-X-radius)**2+(v-Z-radius)**2>radius*radius)continue;
   const k=4*(b*pixels+a);if(mask[k+1]<206)continue;
   const surface=mask[k]<48?2:mask[k]<125?3:6;
   const y=-.172+.011*surface;
   const s=((seed>>>16)&255)/255,t=(seed>>>24)/255;
   const broad=.5+.24*Math.cos(2.6*u-.55*v)+.26*Math.sin(.84*u+2.7*v);
   const margin=mask[k-11]===0||mask[k+13]===0||mask[k+1+8*pixels]===0||mask[k+1-8*pixels]===0;
   const h=(.069+.037*s+.045*broad)*(t<.09?1.49:1)*(margin?1.33:1);
   const w=.19+.091*t;
   matrix.makeRotationY(6.283*dx);
   const m=matrix.elements;m[0]*=w;m[2]*=w;m[5]=h;m[8]*=w;m[10]*=w;
   matrix.setPosition(u,y-.006,v);
   const tint=.61+.34*broad+.15*t;
   color.setRGB(tint*(.9+.11*dx),tint,tint*(.97+.1*s));
   mesh.setMatrixAt(mesh.count,matrix);mesh.setColorAt(mesh.count++,color)
  }
  mesh.visible=!!mesh.count;mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
 const heights=[];return {mesh,place,grates:treePits(D,paint,heights),heights}
}
