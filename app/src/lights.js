import * as T from 'three';
import {random} from './geo.js';

// Derive a pane coordinate frame from the geometry of each window. Narrow
// rails, ledges, mechanical floors and most opaque panels stay unlit.
function panes(mesh,seed){
 const g=mesh.geometry,idx=g.index?.array,P=g.attributes.position?.array,
       N=g.attributes.normal?.array,C=g.attributes.color?.array;
 if(!P||!N||!C||mesh.material.map||!mesh.material.isMeshStandardMaterial)return false;
 if(!idx&&mesh.name.includes('Stara železnička')){
  const w=new Uint8Array(g.attributes.position.count*4);
  for(let i=0;i<P.length;i+=9){
   const code=C[i]*1000;
   if((Math.abs(code-63)<2||Math.abs(code-34.4)<2)&&C[i+2]>C[i]*1.3){
    for(let j=0;j<3;j++){const v=4*(i/3+j);w[v]=139;w[v+1]=170;w[v+2]=240;w[v+3]=28}
   }
  }
  g.setAttribute('bayFrame',new T.Uint8BufferAttribute(w,4,true));return true
 }
 if(!idx)return false;
 const n=mesh.name.toLowerCase(),isKula=n==='kula · glazing';
 if(/balustrades$|hardware|equipment|doors and fins|roofs and services|curtain wall and trim|stainless steel|handrail|balcony rail|roof and balconies/.test(n)&&!n.includes('window'))return false;
 const knownGlass=/glazing|glass|window|fenestr|ostak|vitr|curtain wall|pane[s ]|curtains/.test(n);
 let data=null;
 for(let k=0;k+5<idx.length;k+=3){
  let a=idx[k],b=idx[k+1],c=idx[k+2],d=idx[k+5];
  if(a!==idx[k+3])continue;
  if(c!==idx[k+4]){
   if(b!==idx[k+5])continue;
   d=idx[k+4];[b,c]=[c,b];
  }
  k+=3;
  const A=a*3,B=b*3,F=c*3,E=d*3;
  if(Math.abs(N[A+1])>.35)continue;
  const bottom=Math.min(P[A+1],P[B+1],P[F+1],P[E+1]),top=Math.max(P[A+1],P[B+1],P[F+1],P[E+1]),h=top-bottom;
  if(h<(knownGlass?1.14:1.55)||h>7.5)continue;
  const vk=Math.abs(P[F]-P[A])>Math.abs(P[F+2]-P[A+2])?0:2;
  const midX=P[F]-P[A],midZ=P[F+2]-P[A+2],w=Math.sqrt(midX*midX+midZ*midZ);
  if(w<.37||w>(knownGlass?13:6.8))continue;
  const r=(C[A]+C[F])*.5,t=(C[A+1]+C[F+1])*.5,v=(C[A+2]+C[F+2])*.5;
  if(!(v>r*1.14+.005&&v>=t*.93&&v>.043&&r<.37)&&!(knownGlass&&r<.38&&t>.056&&v>r*.82))continue;
  if(!data)data=new Uint8Array(g.attributes.position.count*4);
  const occ=1+Math.floor(seed()*253);
  const kind=isKula&&bottom>147?251:bottom<3?203:1+Math.min(10,Math.floor(w/2.5))*16;
  const ar=P[A+vk]<P[F+vk]?0:255;
  for(const i of [a,b,c,d]){
   const j=i*4;
   data[j]=Math.abs(P[i*3+vk]-P[A+vk])<Math.abs(P[i*3+vk]-P[F+vk])?ar:255-ar;
   data[j+1]=P[i*3+1]>(bottom+top)*.5?255:0;data[j+2]=occ;data[j+3]=kind;
  }
 }
 if(!data)return false;
 g.setAttribute('bayFrame',new T.Uint8BufferAttribute(data,4,true));
 return true
}
function paneMaterial(m,dusk,isAtlas){
 const next=m.clone();
 next.customProgramCacheKey=()=>isAtlas?'BW-window-tile':'BW-window-quad';
 next.onBeforeCompile=shader=>{
  shader.uniforms.uDusk=dusk;
  if(!isAtlas)shader.vertexShader='attribute vec4 bayFrame; varying vec4 vBay;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBay=bayFrame;');
  shader.fragmentShader=(isAtlas?'':'varying vec4 vBay;\n')+'uniform float uDusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  {
   ${isAtlas?`
   vec2 atlas=vMapUv*16.;
   vec2 loc=fract(atlas);
   float coin=fract(sin(dot(floor(atlas),vec2(17.304,7.143)))*602.31+.092);
   float kind=atlas.y<8.?0.79:0.03;
   float mask=smoothstep(.002,.058,diffuseColor.b-diffuseColor.r+.016)*step(.108,loc.x)*step(loc.x,.892)*step(.113,loc.y)*step(loc.y,.89);
   `:`
   vec2 loc=vBay.xy;
   float kind=vBay.w;
   float coin=vBay.z;
   float mask=step(.001,vBay.z);
   `}
   if(mask>.001) {
    float splits=kind<.7?1.+floor(kind*15.9375):1.;
    float col=floor(min(loc.x,.9999)*splits);
    coin=fract(coin+col*.361);
    loc.x=fract(loc.x*splits);
    float randomA=fract(coin*31.71),randomB=fract(coin*13.72);
    float curtain=mix(.28,.65,randomA);
    float folds=sin(62.*loc.x+2.6*randomA)*.5+.5;
    float blind=1.-step(.32,randomB)*step(loc.x,.68);
    float reveal=smoothstep(.02,.12,loc.y)*(1.-smoothstep(.85,1.,loc.y));
    float edge=smoothstep(0.,.04,min(loc.x,1.-loc.x));
    float room=(.56+.42*loc.y)*(.63+.37*reveal)*(.46+.54*edge);
    room*=1.-(.34+.23*folds)*blind*step(loc.x,curtain);
    room*=.63+.37*smoothstep(.12,.2,abs(loc.x-.66)+abs(loc.y-.34));
    float on=step(kind>.75?.24:.633,coin);
    vec3 temp=mix(vec3(1.,.42,.095),vec3(1.,.78,.44),randomB);
    if(randomA<.087)temp=vec3(.58,.8,1.);
    float cd=.44+randomA*.84;
    if(kind>.91){on=1.;temp=vec3(.32,.68,.94);cd=.55+.3*randomA;}
    vec3 dim=vec3(.009,.021,.041)*(.55+loc.y);
    vec3 night=dim+on*cd*temp*room;
    float spec=pow(max(0.,1.-abs(loc.y-.71)*6.),3.);
    vec3 day=vec3(.022,.035,.047)*reveal*(.4+randomB*.6)-vec3(.014)*blind*step(loc.x,curtain)*folds;
    day+=spec*randomA*.012;
    outgoingLight+=mask*mix(day,night,uDusk);
   }
  }
  #include <opaque_fragment>`);
 };
 return next
}
function bloomSpots(samples,plane=false){
 const geo=new T.BufferGeometry(),pos=[],clr=[],size=[];
 for(let [x,y,z,s,r,g,b] of samples){pos.push(x,y,z);clr.push(r,g,b);size.push(s)}
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(clr,3));
 geo.setAttribute('radius',new T.Float32BufferAttribute(size,1));
 const scale={value:1};
 const m=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{scale},vertexColors:true,
  vertexShader:`attribute float radius;varying vec3 tint;uniform float scale;
   void main(){
    tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    float view=step(.5,projectionMatrix[3][3]);
    float k=mix(${plane?'0.':'.58'}/max(1.,gl_Position.w),1.,view);
    tint*=mix(${plane?'0.':'.71'},1.,view);
    gl_PointSize=clamp(k*scale*radius,${plane?'1.':'3.6'},mix(88.,480.,view));
   }`,
  fragmentShader:`varying vec3 tint;void main(){
   vec2 f=2.*(gl_PointCoord-.5);float n=length(f);
   float a=${plane?'pow(max(1.-n,0.),2.3)':'min(1.0,1.52*exp(-n*n*91.)+.53*exp(-n*4.6))'};
   gl_FragColor=vec4(tint,a);
   #include <colorspace_fragment>
  }`});
 const obj=new T.Points(geo,m);
 obj.onBeforeRender=(renderer,scene,cam)=>{scale.value=renderer.domElement.height*Math.abs(cam.projectionMatrix.elements[5])*.5};
 obj.renderOrder=plane?6:9;
 return obj
}
function streetlights(D,quay){
 const cores=[],pools=[],cars=[];
 for(let [x,z] of D.lamps){
  cores.push([x,6.65,z,6.6,1,.62,.22]);pools.push([x,.07,z,17,.47,.25,.068])
 }
 for(const [x,z,short] of quay.sockets){
  if(!short)cores.push([x,4.27,z,3.8,1,.62,.22])
 }
 for(const [x,z,a] of D.cars){
  const co=Math.cos(a),si=Math.sin(a);
  for(let side of [-1,1])for(let f of [-1,1])cars.push([x+f*2.18*co-.69*side*si,.79,z+f*2.18*si+.69*side*co,2.38,...(f===1?[.92,.88,.71]:[.97,.044,.008])])
 }
 const group=new T.Group(),headlights=bloomSpots(cars);
 group.name='Evening lamps';group.add(bloomSpots(pools,true),bloomSpots(cores),headlights);
 return {group,headlights};
}
export function createLightCycle({scene,renderer,hemi,sun,studio,district,D}){
 const dusk={value:0},rnd=random(8309),cache=new Map();
 for(const {original} of district.models.values())original.traverse(o=>{
  if(!o.isMesh)return;
  const tile=o.material?.map?.name==='Window bays';
  if(!tile&&!panes(o,rnd))return;
  if(!cache.has(o.material))cache.set(o.material,paneMaterial(o.material,dusk,tile));
  o.material=cache.get(o.material);
 });
 const {group,headlights}=streetlights(D,district.quay);
 scene.add(group);
 const ambient=scene.children.find(o=>o.isAmbientLight);
 const apron=document.createElement('canvas');apron.width=1024;apron.height=2048;
 const brush=apron.getContext('2d');brush.fillStyle='#000';brush.fillRect(0,0,1024,2048);
 brush.globalCompositeOperation='lighter';
 for(const [x,z,short] of district.quay.sockets){
  const u=(x+640)*1.5,v=(z+732)*1.5,r=short?4.7:15;
  const g=brush.createRadialGradient(u,v,0,u,v,r);
  g.addColorStop(0,'#ffffff');g.addColorStop(.32,'#898989');g.addColorStop(.71,'#202020');g.addColorStop(1,'#000000');
  brush.fillStyle=g;brush.fillRect(u-r,v-r,2*r,2*r)
 }
 const field=new T.CanvasTexture(apron);
 district.group.getObjectByName('Land use and streets').traverse(mesh=>{
  const mat=mesh.material;if(!mat?.isMeshStandardMaterial||!mat.normalMap)return;
  const wrap=mat.onBeforeCompile,key=mat.name;
  mat.customProgramCacheKey=()=>key+'-lamps';
  mat.onBeforeCompile=shader=>{
   wrap(shader);
   shader.uniforms.streetDusk=dusk;shader.uniforms.streetHeat={value:field};
   shader.fragmentShader='uniform sampler2D streetHeat; uniform float streetDusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`if(streetDusk>.05){
    vec2 sampleUV=(siteXZ+vec2(640.,732.))*1.5/vec2(1024.,2048.);
    float flux=texture2D(streetHeat,vec2(sampleUV.x,1.-sampleUV.y)).r;
    outgoingLight+=flux*vec3(.72,.42,.16)*diffuseColor.rgb;
   }
   #include <opaque_fragment>`)
  }
 });
 let old=null;
 function set(night,traffic,amber=false){
  headlights.visible=traffic;
  const state=night?2:amber?1:0;if(old===state)return;old=state;
  group.visible=night;dusk.value=night?1:amber?.17:0;studio.lighting(night,amber);
  sun.color.setHex(night?0x9ac4ff:amber?0xffba70:0xfff0d7);sun.intensity=night?.43:amber?3.45:2.97;
  hemi.color.setHex(night?0x96b7f5:amber?0xb7d3ff:0xd9eaff);hemi.groundColor.setHex(night?0x5d657e:0xd4c7af);hemi.intensity=night?.33:amber?.92:1.06;
  if(scene.background?.isColor)scene.background.setHex(night?0x13263e:0xdce6e6);
  ambient.intensity=night?.019:amber?.057:.079;scene.environmentIntensity=night?.066:.22;
  district.river.material.color.setHex(night?0x244d75:0x478991);
  renderer.shadowMap.needsUpdate=true
 }
 return {set}
}
