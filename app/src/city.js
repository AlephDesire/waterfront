// Belgrade around the district, for the views from above only. Footprints,
// streets, parks, rivers and bridges come from OpenStreetMap; storeys that are
// not mapped, roofs, windows and colours are illustrative. The land is flat.
// The group is built on the way up and thrown away on the way down.
import * as T from 'three';
import data from '../data/city.json';
import groundURL from '../assets/city.webp';
import {Batch,random} from './geo.js';
import {air} from './air.js';
const glow={value:0},lit={value:0};
// Over the map the city pales and melts into the backdrop with distance.
export const melt={value:new T.Vector4(0,1100,2250,0)},backdrop={value:new T.Vector4()};
export const meltHeader='uniform vec4 cityMelt,cityBack;\n';
// The surroundings cast no shadows, so a low sun dims them as a whole (w).
export const meltAway=(at,land=true)=>`if(cityMelt.x>0.)outgoingLight=mix(outgoingLight${land?'*cityBack.w':''},cityBack.rgb,cityMelt.x*max(smoothstep(cityMelt.y,cityMelt.z,length(${at}-vec2(-60.,-20.))),${land?'cityMelt.w':'0.'}));\n`;
const noise='float vsHash(vec2 p){return fract(sin(dot(p,vec2(41.31,289.17)))*4375.85);}\nfloat vsNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vsHash(i),vsHash(i+vec2(1.,0.)),f.x),mix(vsHash(i+vec2(0.,1.)),vsHash(i+vec2(1.,1.)),f.x),f.y);}\n';
function unpack(){
 const s=atob(data.boxes),n=data.count,u=new Uint8Array(s.length);for(let i=0;i<u.length;i++)u[i]=s.charCodeAt(i);
 const a=new Int16Array(u.buffer),h=new Uint16Array(u.buffer,n*10,n);
 return Array.from({length:n},(_,i)=>[a[i]/8,a[n+i]/8,a[2*n+i]/16,a[3*n+i]/16,a[4*n+i]/1e4,(h[i]>>1)/32,h[i]&1])
}
// Blocks within reach of the drone, as footprints with a height.
export const nearby=(x,z)=>unpack().filter(r=>Math.abs(r[0])<x&&Math.abs(r[1])<z).map(([x,z,w,d,a,h,p])=>{
 const c=Math.cos(a),s=Math.sin(a);return [[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+c*i*w/2-s*j*d/2,z+s*i*w/2+c*j*d/2]),h+(p?Math.min(.36*d,5.5):0)]
});
// A unit block, open below. The pitched one ends in a hipped roof.
function block(pitched){
 const b=new Batch(),H=.5,w=0xffffff,c=[[-H,-H],[H,-H],[H,H],[-H,H]];
 for(let i=0;i<4;i++){const [x,z]=c[i],[X,Z]=c[(i+1)%4];b.quad([X,0,Z],[x,0,z],[x,1,z],[X,1,Z],w)}
 if(!pitched)b.quad([-H,1,H],[H,1,H],[H,1,-H],[-H,1,-H],w);
 else{
  const l=[-.32,2,0],r=[.32,2,0],[p,q,s,t]=c.map(([x,z])=>[x*1.04,1,z*1.04]);
  b.quad(q,p,l,r,w);b.quad(t,s,r,l,w);b.quad(p,t,l,l,w);b.quad(s,q,r,r,w)
 }
 const g=b.mesh().geometry;g.deleteAttribute('color');return g
}
function skin(pitched){
 const m=new T.MeshStandardMaterial({roughness:.86});m.name='City';m.customProgramCacheKey=()=>'BW-city-'+pitched;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{vsLit:lit,cityMelt:melt,cityBack:backdrop});
  s.vertexShader='varying vec2 vsMap;varying vec4 vsAt;varying vec3 vsUp;varying float vsSeed;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  vec3 transformed=position;float tall=length(instanceMatrix[1].xyz),wide=length(instanceMatrix[2].xyz);
  // The roof rises by the same angle on every house.
  if(position.y>1.5)transformed.y=1.+min(.36*wide,5.5)/tall;
  vsUp=vec3(position.y>1.5?1.:0.,normal.y,tall);
  vsAt=vec4(position.x*length(instanceMatrix[0].xyz),transformed.y*tall,position.z*wide,abs(normal.x)>.7?1.:0.);
  vsMap=(instanceMatrix*vec4(position,1.)).xz;
  vsSeed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.5);`);
  s.fragmentShader='varying vec2 vsMap;'+meltHeader+'varying vec4 vsAt;varying vec3 vsUp;varying float vsSeed;uniform float vsLit;\n'+noise+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float vsNight=0.;
  if(vsUp.y>.25){
   ${pitched?'float n=vsNoise(vsAt.xz*.4+vsSeed*90.);diffuseColor.rgb=mix(vec3(.36,.15,.09),vec3(.5,.24,.15),vsSeed)*(.78+.34*n);':
   'float n=vsNoise(vsAt.xz*.22+vsSeed*90.);diffuseColor.rgb=mix(vec3(.3,.3,.29),vec3(.5,.47,.42),vsSeed)*(.8+.3*n);'}
  }else{
   float along=vsAt.w>.5?vsAt.z:vsAt.x,storey=vsAt.y/3.15,bay=along/2.9+vsSeed*7.;
   vec2 cell=vec2(floor(bay),floor(storey)),in2=vec2(fract(bay),fract(storey));
   float far=clamp(max(fwidth(bay),fwidth(storey))*1.6-.35,0.,1.);
   float pane=step(.24,in2.x)*step(in2.x,.76)*step(.27,in2.y)*step(in2.y,.8)*step(.02,vsAt.y)*step(vsAt.y,vsUp.z-.5);
   pane=mix(pane,.27,far);
   diffuseColor.rgb*=1.-.62*pane;
   diffuseColor.rgb*=.84+.16*smoothstep(0.,6.,vsAt.y);
   float on=step(.58,vsHash(cell+floor(vsSeed*997.)));
   vsNight=pane*mix(on,.42,far)*vsLit;
  }`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  totalEmissiveRadiance+=vsNight*mix(vec3(.95,.55,.24),vec3(.8,.76,.62),step(.7,fract(vsSeed*17.)));`).replace('#include <opaque_fragment>',meltAway('vsMap')+'#include <opaque_fragment>')
 };
 return m
}
function earth(map){
 const m=new T.MeshStandardMaterial({roughness:.95});m.name='City ground';m.customProgramCacheKey=()=>'BW-city-ground';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{vsMap:{value:map},vsGlow:glow,cityMelt:melt,cityBack:backdrop});
  s.vertexShader='varying vec3 vsAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvsAt=position;');
  s.fragmentShader=meltHeader+'varying vec3 vsAt;uniform sampler2D vsMap;uniform float vsGlow;\n'+noise+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 p=vsAt.xz,uv=p/${2*data.extent}.+.5;vec3 k=texture2D(vsMap,uv).rgb;
  float a=vsNoise(p*.013),b=vsNoise(p*.09),c=vsNoise(p*.0021+7.);
  // Beyond the mapped square the city dissolves into fields and suburbs.
  vec2 rim=abs(uv-.5);float out1=smoothstep(.47,.5,max(rim.x,rim.y));k*=1.-out1;
  vec3 yard=mix(vec3(.3,.285,.25),vec3(.2,.235,.13),smoothstep(.35,.75,.6*a+.4*b));
  vec3 field=mix(mix(vec3(.17,.215,.1),vec3(.3,.28,.17),smoothstep(.4,.6,vsNoise(p*.006+3.))),vec3(.34,.3,.27),smoothstep(.5,.75,c)*.6);
  vec3 tone=mix(yard,field,out1);
  float leaf=vsNoise(p*.16)*.6+vsNoise(p*.41)*.4;
  tone=mix(tone,mix(vec3(.17,.25,.085),vec3(.045,.095,.035),smoothstep(.62,.95,k.g)*.55+smoothstep(.4,.62,leaf)*.45),smoothstep(.2,.55,k.g));
  tone=mix(tone,vec3(.2,.17,.15),smoothstep(.25,.7,k.b));
  float road=smoothstep(.22,.62,k.r);tone=mix(tone,vec3(.135,.145,.155),road);
  // Next to the district the ground takes on the tone of its bare plots.
  vec2 off=max(abs(p-vec2(-135.,-21.))-vec2(757.,813.),0.);
  if(cityMelt.x>0.)tone=mix(tone,vec3(.36,.31,.24)*(.8+.4*b),(1.-road)*(1.-smoothstep(.2,.55,k.g))*(1.-smoothstep(0.,170.,length(off)+60.*(a-.5)))*.75);
  diffuseColor.rgb=tone;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  totalEmissiveRadiance+=vsGlow*(road*(.35+.65*smoothstep(.45,.8,vsNoise(p*.05)))+.05*(1.-k.g))*vec3(.62,.34,.13);`).replace('#include <opaque_fragment>',meltAway('vsAt.xz')+'#include <opaque_fragment>')
 };
 return m
}
export function createCity({scene,district,skies,invalidate}){
 let group=null,map=null;
 const old=skies.context.children.filter(o=>o.isMesh&&o.name!=='Atmosphere');
 function open(small){
  if(group)return;
  group=new T.Group();group.name='Belgrade • scenery only';
  map=new T.Texture();map.colorSpace=T.NoColorSpace;map.flipY=false;map.anisotropy=8;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  const mine=map,img=new Image();img.onload=()=>{if(mine!==map)return;mine.image=img;mine.needsUpdate=true;invalidate()};img.src=groundURL;
  const land=new Batch(),wet=new Batch(),extra=new Batch();
  for(const p of data.land)land.top(p,-.12,0xffffff);
  for(const p of data.water)wet.top(p,-2.2,0xffffff);
  for(const p of data.land)for(const r of p)if(r.length>4)extra.wall(r,-2.4,-.12,0x8b857b);
  for(const [w,line] of data.bridges){
   for(let i=0;i<line.length-1;i++){const a=line[i],c=line[i+1];extra.strip(a,c,0,w,11,1.5,0x9a9c9b,0x43484c);for(const s of [-1,1])extra.strip(a,c,s*w*.5,.3,12.5,1,0xb9bcbb);
    const l=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.floor(l/62);for(let k=1;k<=n;k++){const t=k/(n+1);extra.box(a[0]+(c[0]-a[0])*t,-3,a[1]+(c[1]-a[1])*t,3,14,w*.6,0x8f908c,Math.atan2(c[1]-a[1],c[0]-a[0]))}}
  }
  // Two landmarks whose height the footprints do not give.
  extra.box(1082,0,-135,40,101,24,0x5b4a40,.62);
  const dome=(x,z,r,y,h,c)=>{const n=24,m=8;for(let j=0;j<m;j++)for(let i=0;i<n;i++){const p=(i,j)=>{const a=i*2*Math.PI/n,e=j*Math.PI/2/m;return [x+r*Math.cos(a)*Math.cos(e),y+h*Math.sin(e),z+r*Math.sin(a)*Math.cos(e)]};extra.quad(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),c)}};
  extra.box(1519,0,884,76,34,42,0xe9e6df,.1);extra.box(1519,0,884,42,34,76,0xe9e6df,.1);
  extra.wall(Array.from({length:24},(_,i)=>[1519+19*Math.cos(i*Math.PI/12),884+19*Math.sin(i*Math.PI/12)]),34,47,0xe9e6df);dome(1519,884,20,47,20,0x6f8f83);extra.box(1519,67,884,1,11,1,0xd2a849);
  for(const [u,v] of [[27,27],[-27,27],[27,-27],[-27,-27]]){extra.box(1519+u,0,884+v,9,40,9,0xe9e6df);dome(1519+u,884+v,5,40,6,0x6f8f83)}
  const add=(m)=>{m.castShadow=m.receiveShadow=false;group.add(m);return m};
  add(land.mesh(earth(map),'City ground'));add(wet.mesh(district.river.material,'Rivers'));add(extra.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide}),'City landmarks'));
  // Buildings in sectors, so that most of them can be skipped by the view.
  const cells=new Map(),m4=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),c=new T.Color(),rnd=random(92);
  for(const r of unpack()){
   const d=Math.hypot(r[0]+272,r[1]-80);if(small&&d>1300&&r[2]*r[3]*r[5]<1500)continue;
   const k=(d<950?'n':'f')+Math.floor((Math.atan2(r[1]-80,r[0]+272)/Math.PI+1)*(d<950?2:4))+'|'+r[6];
   if(!cells.has(k))cells.set(k,[]);cells.get(k).push(r)
  }
  const shape=[block(false),block(true)],mats=[skin(false),skin(true)];
  const walls=[0xcfc4ae,0xbdb6a8,0xd8cfbf,0xaaa89f,0xc7b08d,0xb79f86,0xdad6cc];
  for(const [k,list] of cells){
   const t=+k.split('|')[1],o=new T.InstancedMesh(shape[t],mats[t],list.length);o.name='City blocks';
   list.forEach(([x,z,w,d,a,h],i)=>{m4.compose(new T.Vector3(x,-.12,z),q.setFromAxisAngle(up,-a),new T.Vector3(w,h,d));o.setMatrixAt(i,m4);o.setColorAt(i,c.setHex(walls[Math.floor(rnd()*7)]).multiplyScalar(.72+.2*rnd()))});
   o.computeBoundingSphere();add(o)
  }
  // The painted skyline of the street views gives way to the city.
  district.river.city=group;scene.add(group)
 }
 // where: 'air' for the deck and the drone, 'map' behind the map, null for the street.
 function show(where,small){
  if(where&&!group)open(small);
  if(group)group.visible=!!where;
  for(const o of old)o.visible=!(where&&group);
  melt.value.set(where==='map'?1:0,small?1000:1150,small?1750:2300,.16);
  if(where)update()
 }
 function update(){if(!group)return;const map=melt.value.x>0;
  backdrop.value.set(air.back.r,air.back.g,air.back.b,air.sunLike?1-.36*T.MathUtils.clamp((36-air.elevation)/26,0,1):1);
  lit.value=air.dusk*(map?.6:.8);glow.value=air.dusk*(map?.3:.85)}
 function close(){
  if(!group)return;
  for(const o of old)o.visible=true;
  district.river.city=null;group.removeFromParent();group.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();if(o.material&&o.material!==district.river.material)o.material.dispose()});
  map.dispose();map=null;group=null
 }
 return {open,show,close,update,get root(){return group}}
}
