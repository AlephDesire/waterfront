import * as T from 'three';
import dayURL from '../assets/sky-day.jpg';
import duskURL from '../assets/sky-dusk.jpg';
import {Batch,random,mul} from './geo.js';

// Scenery behind the project boundary is deliberately kept OUT of the
// geographic scene, selectable buildings, map and all GLB exports.
function horizon(){
 const rnd=random(792),g=new T.Group(),blocks=new Batch(),rim=new Batch();
 g.name='Distant skyline • scenery only';
 const near=[[-158,-1180],[-249,-831],[-310,-575],[-375,-377],[-468,-166],[-598,44],[-692,168],[-840,333],[-1230,630]];
 const base=new Batch();
 base.top([[...near,[-1650,870],[-1800,-1620],[-220,-1900]]],-.36,0x687654);
 base.wall(near,-3.3,-.36,0x988d7f);
 base.top([[[-2300,-2300],[2300,-2300],[2300,2300],[-2300,2300]]],-2.44,0x467984);
 const lin=new T.CatmullRomCurve3(near.map(([x,z])=>new T.Vector3(x,0,z)));
 const sm=new T.MeshStandardMaterial({roughness:1,vertexColors:true,side:T.DoubleSide});
 let grove=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:1}),970);
 const mat=new T.Matrix4(),color=new T.Color();
 for(let i=0;i<grove.count;i++){
  const p=lin.getPointAt(rnd()),d=rnd()*52,h=5+rnd()**2*14;
  mat.makeScale(h*.59,h*.57,h*.65).setPosition(p.x-d*.87,h*.43,p.z-d*.5);grove.setMatrixAt(i,mat);
  grove.setColorAt(i,color.setHSL(.19+rnd()*.118,.18+rnd()*.16,.18+rnd()*.16))
 }
 g.add(grove);
 // Small patterned blocks at least 140 m behind the opposite shoreline.
 for(let i=0;i<190;i++){
  let t=rnd(),p=lin.getPointAt(t),d=245+rnd()*710;
  let x=p.x-d*.84,z=p.z-d*.55;
  if(i>=118){const a=rnd()*4.6-.81;x=1050*Math.sin(a);z=-990*Math.cos(a)}
  const w=17+rnd()*60,height=14+Math.pow(rnd(),2)*62,depth=16+rnd()*22,rot=.485+rnd()*.1;
  let c=mul([0xc3b9ab,0x879497,0xcecaca,0xb7b4ad,0x8d99a0][Math.floor(rnd()*5)],.76+.22*rnd());
  blocks.box(x,0,z,w,height,depth,c,rot);blocks.box(x,height,z,w*.51,2.4,depth*.7,0x677278,rot);
  for(let f=4;f<height-1;f+=3.27)rim.box(x,f,z,w+.14,1.44,depth+.13,0x566976,rot)
 }
 for(const b of [base,blocks,rim]){
  let o=b.mesh(sm);o.castShadow=o.receiveShadow=false;g.add(o)
 }
 return g
}
import amberURL from '../assets/sky-amber.jpg';
// The background samples the full panorama. A smaller copy lights the PBR
// surfaces. This avoids creating three full-size PMREMs on a handset.
export async function createSkies(D){
 const loader=new T.TextureLoader();
 const textures=await Promise.all([dayURL,amberURL,duskURL].map(url=>loader.loadAsync(url)));
 const probes=textures.map(map=>{
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  c.getContext('2d').drawImage(map.image,0,0,1024,512);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;
  return t
 });
 const context=horizon();
 const fog=new T.FogExp2(),back=new T.Color();
 const mat=new T.ShaderMaterial({depthWrite:false,side:T.BackSide,
  uniforms:{sky:{value:textures[0]},spin:{value:0},gain:{value:1},sunVec:{value:new T.Vector3()},radiance:{value:0},warm:{value:0}},
  vertexShader:`varying vec3 aim;
  void main(){aim=position;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*aim,1.);
    gl_Position=clip.xyww;
  }`,
  fragmentShader:`varying vec3 aim;
  uniform sampler2D sky;uniform float spin,gain,warm,radiance;uniform vec3 sunVec;
  void main(){
   vec3 dir=normalize(aim);
   vec2 st=vec2(.5+(atan(dir.z,dir.x)+spin)*.159154943,.5+asin(clamp(dir.y,-1.,1.))*.318309886);
   vec3 c=texture2D(sky,st).rgb*gain;
   float peak=clamp(dot(dir,sunVec),0.,1.);
   vec3 sun=mix(vec3(1.,.945,.84),vec3(1.,.65,.285),warm);
   c+=sun*radiance*(.18*pow(peak,31.)+.54*pow(peak,480.)+1.6*pow(peak,9000.)+9.*smoothstep(.999976,.999993,peak));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`});
 const sky=new T.Mesh(new T.BoxGeometry(2,2,2),mat);sky.frustumCulled=false;sky.renderOrder=-9999;sky.name='Atmosphere';context.add(sky);
 const angle=Math.PI/180;
 function set(scene,studio,night,walk,amber=false){
  const k=night?2:amber?1:0,sun=scene.children.find(o=>o.isDirectionalLight);
  const u=mat.uniforms;
  u.sky.value=textures[k];
  u.gain.value=[1.11,1.31,.84][k];u.radiance.value=[1,1.35,0][k];u.warm.value=Number(amber);
  u.spin.value=[34.19-142.8,34.8-156,4.0][k]*angle;
  const az=(amber?156:142.8)*angle,el=(amber?10.02:47.9)*angle;
  u.sunVec.value.set(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el));
  sun.userData.vector=u.sunVec.value.clone().multiplyScalar(1480);
  sun.position.copy(sun.target.position).add(sun.userData.vector);
  scene.environment=studio.environment=probes[k];
  scene.environmentRotation.y=studio.environmentRotation.y=u.spin.value;
  context.visible=walk;
  scene.background=back.setHex([0xdce6e6,0xe9ddce,0x13263e][k]);
  scene.environmentIntensity=[.41,.295,.131][k];
  fog.color.setHex([0xacc3db,0xffcf9e,0x565886][k]);
  fog.density=[.000935,.00122,.00106][k];scene.fog=walk?fog:null
 }
 return {day:probes[0],dusk:probes[2],amber:probes[1],set,context}
}
