import * as T from 'three';
import {Batch} from './geo.js';
import {wear,wearHeader,recipes,finish} from './wear.js';
// CC0 PBR scans. Source names retained in the asset filenames.
// https://polyhaven.com/license   https://docs.ambientcg.com/license/
import slabs from '../assets/ground_concrete_pavement_diff.jpg';
import slabsN from '../assets/ground_concrete_pavement_nor_gl.jpg';
import slabsR from '../assets/ground_concrete_pavement_rough.jpg';
import squares from '../assets/ground_concrete_pavement_02_diff.jpg';
import squaresN from '../assets/ground_concrete_pavement_02_nor_gl.jpg';
import squaresR from '../assets/ground_concrete_pavement_02_rough.jpg';
import lawn from '../assets/ground_Grass005_diff.jpg';
import lawnN from '../assets/ground_Grass005_nor_gl.jpg';
import lawnR from '../assets/ground_Grass005_rough.jpg';
import asphalt from '../assets/ground_clean_asphalt_diff.jpg';
import asphaltN from '../assets/ground_clean_asphalt_nor_gl.jpg';
import asphaltR from '../assets/ground_clean_asphalt_rough.jpg';
import aggregate from '../assets/ground_asphalt_06_diff.jpg';
import aggregateN from '../assets/ground_asphalt_06_nor_gl.jpg';
import aggregateR from '../assets/ground_asphalt_06_rough.jpg';

// Calibrate the sRGB albedo for the pale promenade slabs, grass, and wearing
// course. The result is a conventional texture, including in exported GLBs.
function albedo(image,gain){
 const c=document.createElement('canvas');
 c.width=image.width;c.height=image.height;
 const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
 const pixels=ctx.getImageData(0,0,c.width,c.height),p=pixels.data;
 for(let i=0;i<p.length;i+=4){
  p[i]*=gain[0];p[i+1]*=gain[1];p[i+2]*=gain[2];
 }
 ctx.putImageData(pixels,0,0);
 return c
}

const pending=[],loader=new T.TextureLoader();
function map(name,src,gain){
 let texture;
 pending.push(new Promise((resolve,reject)=>{
  texture=loader.load(src,t=>{
   if(gain){t.image=albedo(t.image,gain);t.needsUpdate=true}
   resolve()
  },undefined,()=>reject(Error('Missing texture '+name)))
 }));
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.name=name;texture.anisotropy=8;
 texture.userData.mimeType='image/jpeg';
 if(gain)texture.colorSpace=T.SRGBColorSpace;
 return texture
}

const shared=new Map();
export function readyPaving(){return Promise.all(pending)}
const materials=new Map();
function material(key){
 if(materials.has(key))return materials.get(key);
 const [name,base,normal,rough,gain,strength]={
  slabs:['Promenade / running bond',slabs,slabsN,slabsR,[1.43,1.58,1.84],.61],
  squares:['Plaza / granite setts',squares,squaresN,squaresR,[1.31,1.45,1.65],.58],
  lawn:['Park / lawn',lawn,lawnN,lawnR,[1.21,1.19,2.14],.58],
  road:['Road / asphalt',asphalt,asphaltN,asphaltR,[1.66,1.66,1.66],.86],
  plate:['Aggregate / granite slabs',aggregate,aggregateN,aggregateR,[1.4,1.5,1.64],.4],
  grit:['Aggregate / colour finish',aggregate,aggregateN,aggregateR,[1.4,1.5,1.64],.67]
 }[key];
 const once=(...a)=>{const k=a[1]+(a[2]||'');if(!shared.has(k))shared.set(k,map(...a));return shared.get(k)};
 const roughness=once(name+' roughness',rough);
 // glTF uses the green channel for roughness. Reuse the same image for the
 // blue channel with a zero metallic factor, avoiding channel repacking.
 const m=new T.MeshStandardMaterial({
  name,vertexColors:true,side:T.DoubleSide,
  map:once(name+' base color',base,gain),
  normalMap:once(name+' normal',normal),normalScale:new T.Vector2(strength,strength),
  roughness:1,roughnessMap:roughness,metalness:0,metalnessMap:roughness
 });
 // Low-frequency variation stays legible when individual stones or blades
 // become smaller than a screen pixel in the overhead view.
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 siteXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n siteXZ=position.xz;');
  shader.uniforms.siteWear=wear;
  shader.fragmentShader='varying vec2 siteXZ;\n'+wearHeader+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=mat2(.8660254,.5,-.5,.8660254)*siteXZ;
    float m=sin(p.x*.174+2.9*cos(p.y*.138)+1.2*sin(p.x*.241))*cos(p.y*.25+2.3*sin(p.x*.27+p.y*.09));
    float n=sin(p.x*.518+p.y*.34+1.6*m)*sin(p.y*.861+.22*p.x);
    diffuseColor.rgb*=1.+(${key==='lawn' ? '0.12' : key==='road' ? '0.05' : '0.05'})*(m+.49*n);
  `+recipes[key==='slabs'||key==='squares'?'stone':key]).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+finish)
 };
 if(key==='road')m.defines.WX_ROAD='';
 m.customProgramCacheKey=()=>key;
 materials.set(key,m);return m
}

// The vertical spacing is shared with the waterfront, road paint and AO.
// The last column is the repeat period in metres, not a UV multiplier.
const surfaces=[
 ['dry',   'plate',0xdedad0,4.7],
 ['west',  'lawn',0xd6e0d9,3.8],
 ['shore', 'lawn',0xf5ebd4,3.1],
 ['park',  'lawn',0xf0f6ec,2.7],
 ['earth', 'grit',0xc6b397,3.6],
 ['plaza', 'squares',0xfffdfa,3.6],
 ['grass', 'lawn',0xffffff,2.25],
 ['parking','road',0xffffff,2.8],
 ['verge', 'squares',0xe8e6e1,2.4],
 ['walk',  'slabs',0xffffff,2.4],
 ['play',  'grit',0xeea67c,1.5],
 ['sport', 'grit',0x69b7a5,1.65],
 ['cycle', 'grit',0xadadaf,1.8],
 ['basin', 'grit',0x78cad6,2.6],
 ['works', 'grit',0xcbbca6,4.1],
 ['curb',  'slabs',0xf0efea,1.8],
 ['road',  'road',0xf0f0ee,2.3],
 ['rim',   'squares',0xe5e1db,2.4]
];
export function createPaving(D){
 const group=new T.Group();group.name='Land use and streets';
 const batches=new Map(),ux=.5,uz=-Math.sqrt(.75);
 surfaces.forEach(([layer,key,color,size],i)=>{
  let b=batches.get(key);
  if(!b){b=new Batch();batches.set(key,b)}
  const start=b.p.length;
  for(const p of D.layers[layer])b.top(p,-.172+i*.011,color);
  // Long paving edges follow the principal direction of the Sava bank.
  for(let j=start;j<b.p.length;j+=3){
   const x=b.p[j],z=b.p[j+2];
   b.uv.push((ux*x+uz*z)/size,(uz*x-ux*z)/size)
  }
 });
 for(const [key,b] of batches){
  if(!b.i.length)continue;
  const m=material(key),mesh=b.mesh(m,m.name);
  const tangent=new Float32Array(4*b.p.length/3);
  for(let i=0;i<tangent.length;i+=4){tangent[i]=ux;tangent[i+2]=uz;tangent[i+3]=1}
  mesh.geometry.setAttribute('tangent',new T.BufferAttribute(tangent,4));
  mesh.castShadow=false;group.add(mesh)
 }
 const paint=cycleMarkings(D.layers.cycle[1]?.[0]);if(paint)group.add(paint);
 return group
}

// Sava Promenada has white sawtooth edge lines and a dashed centreline.
// Use paired edges of the surveyed path for continuous UVs around bends.
// A small repeating paint mask avoids thousands of subpixel triangles.
function cycleMarkings(r){
 if(r?.length!==85||Math.abs(r[0][0]+51.38)>.1)return null;
 const paint=document.createElement('canvas');
 paint.width=256;paint.height=512;
 const ctx=paint.getContext('2d');
 ctx.fillStyle=ctx.strokeStyle='#faf9f2';
 ctx.fillRect(124,0,8,232);
 ctx.lineWidth=5;ctx.lineJoin='round';
 for(const side of [0,1]){
  const x=side?248:8;
  ctx.beginPath();ctx.moveTo(x,-32);
  for(let i=0;i<=16;i++)ctx.lineTo(i%2?x:(side?232:24),i*32);
  ctx.stroke()
 }
 const mask=new T.CanvasTexture(paint);
 mask.colorSpace=T.SRGBColorSpace;mask.wrapT=T.RepeatWrapping;
 mask.name='Sava / cycle path edge paint';mask.anisotropy=8;
 const mat=new T.MeshStandardMaterial({name:mask.name,map:mask,roughness:.85,transparent:true,opacity:.91,depthWrite:false,side:T.DoubleSide});
 const b=new Batch(),y=-.172+12*.011+.004;
 const sections=[
  [[6,7],[5,8],[4,9],[3,10],[2,11],[1,12],[0,13],[84,23],[83,24],[82,25],[81,26],[80,27],[79,28],[78,29],[77,31],[76,32],[75,33],[74,34],[73,35],[72,36],[71,37],[70,38]],
  [[69,51],[68,52],[67,53],[66,54],[65,55],[64,56],[63,57]]
 ];
 for(const section of sections){
  let t=0;
  for(let i=1;i<section.length;i++){
   const [a,b0]=section[i-1].map(j=>r[j]),[d,c]=section[i].map(j=>r[j]);
   const next=t+Math.hypot((d[0]+c[0]-a[0]-b0[0])/2,(d[1]+c[1]-a[1]-b0[1])/2)/4.7;
   b.quad([a[0],y,a[1]],[d[0],y,d[1]],[c[0],y,c[1]],[b0[0],y,b0[1]],0xffffff,[0,t,0,next,1,next,1,t]);
   t=next
  }
 }
 const mesh=b.mesh(mat,mask.name);
 mesh.castShadow=false;return mesh
}
