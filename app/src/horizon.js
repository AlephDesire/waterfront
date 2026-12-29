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
// The day panorama leans to violet. Bring its blue back to that of a summer
// noon and leave the white clouds as they are.
const daylight=`vec3 daylight(vec3 c){
 float l=dot(c,vec3(.25,.6,.15)),blue=smoothstep(.04,.5,(c.b-c.r)/max(.05,c.b));
 c=mix(c,mix(vec3(l),c,.74)*vec3(.94,1.13,.99),blue);return c;
}
`;
// The background samples the full panorama. A smaller copy lights the PBR
// surfaces. This avoids creating three full-size PMREMs on a handset.
export async function createSkies(D,renderer){
 const loader=new T.TextureLoader();
 const textures=await Promise.all([dayURL,amberURL,duskURL].map(url=>loader.loadAsync(url)));
 for(const map of textures){map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping}
 // One small panorama lights the reflections. It is mixed from the three
 // photographs for the current hour and cloud, so a single PMREM is enough.
 const probe=new T.WebGLRenderTarget(1024,512,{depthBuffer:false,type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
 probe.texture.mapping=T.EquirectangularReflectionMapping;probe.texture.name='Sky probe';
 const tri=new T.BufferGeometry();tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const mixer=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{maps:{value:textures},share:{value:[1,0,0]},shift:{value:[0,0,0]},cloud:{value:new T.Color()},cover:{value:0}},
  vertexShader:'varying vec2 at;void main(){at=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:daylight+`varying vec2 at;uniform sampler2D maps[3];uniform float share[3],shift[3],cover;uniform vec3 cloud;
  void main(){
   vec3 c=vec3(0.);
   if(share[0]>0.)c+=share[0]*daylight(textureLod(maps[0],at+vec2(shift[0],0.),0.).rgb);
   if(share[1]>0.)c+=share[1]*textureLod(maps[1],at+vec2(shift[1],0.),0.).rgb;
   if(share[2]>0.)c+=share[2]*textureLod(maps[2],at+vec2(shift[2],0.),0.).rgb;
   gl_FragColor=vec4(mix(c,cloud*(.75+.5*at.y)*smoothstep(.42,.52,at.y),cover*.9),1.);
  }`});
 const sheet=new T.Mesh(tri,mixer),flat=new T.OrthographicCamera(-1,1,1,-1,0,1),stage=new T.Scene();sheet.frustumCulled=false;stage.add(sheet);
 function mixProbe(a){
  const u=mixer.uniforms;
  // Leading panorama first. Its own turn stays in environmentRotation.
  const k=a.sky.indexOf(Math.max(...a.sky));
  u.share.value=a.sky.slice();u.shift.value=a.spin.map(v=>(v-a.spin[k])/(2*Math.PI));u.cloud.value.copy(a.cloud);u.cover.value=a.cover;
  const old=renderer.getRenderTarget();renderer.setRenderTarget(probe);renderer.render(stage,flat);renderer.setRenderTarget(old);
  probe.texture.needsPMREMUpdate=true;turn=a.spin[k]
 }
 let turn=0,mixed='';
 const context=horizon();
 const fog=new T.FogExp2(),back=new T.Color();
 const mat=new T.ShaderMaterial({depthWrite:false,side:T.BackSide,
  uniforms:{maps:{value:textures},share:{value:[1,0,0]},spin:{value:[0,0,0]},gain:{value:1},sunVec:{value:new T.Vector3()},radiance:{value:0},warm:{value:0},
   cloud:{value:new T.Color()},cover:{value:0},stars:{value:0},glow:{value:0},time:{value:0},veil:{value:0},mist:{value:fog.color}},
  vertexShader:`varying vec3 aim;
  void main(){aim=position;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*aim,1.);
    gl_Position=clip.xyww;
  }`,
  fragmentShader:daylight+`varying vec3 aim;
  uniform sampler2D maps[3];uniform float share[3],spin[3],gain,warm,radiance,cover,stars,glow,time,veil;uniform vec3 sunVec,cloud,mist;
  float hash(vec2 p){return fract(sin(dot(p,vec2(41.31,289.17)))*4375.85);}
  float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
  }
  void main(){
   vec3 dir=normalize(aim),c=vec3(0.);
   float az=atan(dir.z,dir.x),lat=.5+asin(clamp(dir.y,-1.,1.))*.318309886;
   if(share[0]>0.){vec3 d=daylight(textureLod(maps[0],vec2(.5+(az+spin[0])*.159154943,lat),0.).rgb);c+=share[0]*mix(d,vec3(.62,.72,.80),.5*exp(-max(dir.y,0.)*9.));}
   if(share[1]>0.)c+=share[1]*textureLod(maps[1],vec2(.5+(az+spin[1])*.159154943,lat),0.).rgb;
   if(share[2]>0.)c+=share[2]*textureLod(maps[2],vec2(.5+(az+spin[2])*.159154943,lat),0.).rgb;
   c*=gain;
   // The panorama was taken at dusk. Its afterglow fades to navy with the stars.
   c=mix(c,dot(c,vec3(.3,.5,.2))*vec3(.62,.86,1.75),.86*stars);
   if(glow>0.)c+=glow*vec3(.06,.047,.045)*exp(-max(dir.y,0.)*7.);
   if(stars>0.&&dir.y>.02){
    vec2 p=vec2(az*57.,asin(dir.y)*62.),id=floor(p);p.x*=1.;
    float r=hash(id);
    if(r>.955){vec2 q=fract(p)-.5-.5*(vec2(hash(id+3.),hash(id+9.))-.5);q.x*=max(.25,cos(asin(dir.y)));
     c+=stars*vec3(.85,.91,1.)*smoothstep(.0,.28,dir.y)*(.25+.75*fract(r*91.))*exp(-dot(q,q)*520.);}
   }
   float peak=clamp(dot(dir,sunVec),0.,1.);
   vec3 sun=mix(vec3(1.,.945,.84),vec3(1.,.65,.285),warm);
   c+=sun*radiance*(.18*pow(peak,31.)+.54*pow(peak,480.)+1.6*pow(peak,9000.)+9.*smoothstep(.999976,.999993,peak));
   if(cover>0.){
    vec2 p=dir.xz/(abs(dir.y)+.16)*1.15+vec2(time*.006,time*.003);
    float n=.55*noise(p)+.29*noise(p*2.3+4.)+.16*noise(p*5.1+9.);
    vec3 grey=cloud*mix(1.16,mix(.72,1.2,n),smoothstep(0.,.22,dir.y));
    c=mix(c,grey,smoothstep(0.,1.,cover*1.45-.45*n));
   }
   // From high up the far land melts into the sky.
   if(veil>0.)c=mix(c,mist,veil*.94*exp(-max(dir.y,0.)*13.));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`});
 const sky=new T.Mesh(new T.BoxGeometry(2,2,2),mat);sky.frustumCulled=false;sky.renderOrder=-9999;sky.name='Atmosphere';context.add(sky);
 // coarse skips the reflection probe while the slider is being dragged.
 function set(scene,studio,a,walk,coarse=false){
  const u=mat.uniforms,sun=scene.children.find(o=>o.isDirectionalLight);
  u.share.value=a.sky;u.spin.value=a.spin;u.gain.value=a.gain;u.radiance.value=a.sunny;u.warm.value=a.warm;
  u.cloud.value.copy(a.cloud);u.cover.value=a.cover;u.stars.value=a.stars;u.glow.value=a.glow*(1-.6*a.cover);
  u.sunVec.value.copy(a.vector);
  sun.userData.vector=a.vector.clone().multiplyScalar(1480);
  sun.position.copy(sun.target.position).add(sun.userData.vector);
  const key=[...a.sky,...a.spin].map(v=>v.toFixed(3)).join()+a.cover.toFixed(2)+a.cloud.getHex();
  if(!coarse&&key!==mixed){mixed=key;mixProbe(a)}
  scene.environment=studio.environment=probe.texture;
  scene.environmentRotation.y=studio.environmentRotation.y=turn;
  scene.environmentIntensity=a.probe;
  context.visible=walk;
  scene.background=back.copy(a.back);
  fog.color.copy(a.fog);fog.density=a.haze;scene.fog=walk?fog:null
 }
 return {probe:probe.texture,set,context,refresh(){mixed=''},veil(v){mat.uniforms.veil.value=v},tick(t){mat.uniforms.time.value=t}}
}
