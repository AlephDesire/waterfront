import * as T from 'three';
import {Batch,random} from './geo.js';
import {melt,backdrop,meltHeader,meltAway} from './city.js';

const LEVEL=-2.2;

// Keep the portable asset a perfectly ordinary, opaque glTF sheet. The
// WebGL pass below belongs to the viewer and is never needed for export.
export function createWater(D){
 const b=new Batch();
 for(const polygon of D.water)b.top(polygon,LEVEL,0xffffff);
 const m=new T.MeshStandardMaterial({color:0x436e71,roughness:.27,metalness:.035,side:T.DoubleSide});
 m.name='Sava';
 const water=b.mesh(m,'Sava');
 water.castShadow=false;
 return water
}

// Periodic Fourier synthesis. Integer wave numbers guarantee seamless slope
// and height across tile boundaries, even as the layers pass one another.
// Tabulate the harmonics once, so the cost per frame is just mipmapped reads.
function windWaves(){
 const N=256,noise=random(935012),field=new Float32Array(N*N*3);
 const sin=Float32Array.from({length:N},(_,i)=>Math.sin(i*2*Math.PI/N));
 for(let k=0;k<88;k++){
  const angle=(noise()-.5)*2.12+.32,f=3*Math.pow(13,noise());
  const a=Math.round(f*Math.cos(angle)),b=Math.round(f*Math.sin(angle));
  const phase=Math.floor(N*noise()),amp=.136*(.53+.68*noise());
  for(let y=0,i=0;y<N;y++){
   let step=phase+y*b;
   for(let x=0;x<N;x++,step+=a){
    const c=amp*sin[step&255];
    field[i++]+=c*a/f;
    field[i++]+=c*b/f;
    field[i++]+=sin[(step+64)&255]*amp*6/f;
   }
  }
 }
 const pixels=new Uint8ClampedArray(N*N*4);
 for(let i=0,k=0;i<field.length;){
  pixels[k++]=127.5+field[i++]*54;
  pixels[k++]=127.5+field[i++]*54;
  pixels[k++]=127.5+field[i++]*49;
  pixels[k++]=255
 }
 const tex=new T.DataTexture(new Uint8Array(pixels.buffer),N,N);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.magFilter=T.LinearFilter;
 tex.minFilter=T.LinearMipmapLinearFilter;
 tex.generateMipmaps=true;
 tex.anisotropy=2;
 tex.needsUpdate=true;
 return tex
}

const fragmentHeader=meltHeader+`
 varying vec3 savaPosition;
 uniform sampler2D savaMirror, savaWaves;
 uniform mat4 savaVP;
 uniform float savaTime, savaDusk, savaStrength, savaRain, savaWarm;
 uniform vec3 savaSun, savaSky;
 vec3 waveBand(vec2 p){
   return (texture2D(savaWaves,p).rgb-.5)*2.;
 }
`;

const surface=`
 {
  vec3 eye=isOrthographic ? vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z) : normalize(cameraPosition-savaPosition);
  vec2 rightward=vec2(viewMatrix[0].x,viewMatrix[2].x);
  vec2 ahead=vec2(rightward.y,-rightward.x);
  float grazing=1.-clamp(eye.y,0.,1.);
  // Dominant wind across the Sava, drift parallel to the embankment.
  mat2 axis=mat2(.866025,-.5,.5,.866025);
  mat2 skew=mat2(.726,.688,-.688,.726);
  vec2 p=axis*savaPosition.xz;
  float t=savaTime;
  vec3 tide=waveBand(p/vec2(273.,420.)+t*vec2(-.00038,.001));
  vec3 swell=waveBand(skew*p/54.+t*vec2(-.0041,.0046));
  vec3 chop=waveBand(p/vec2(13.2,17.1)+swell.rg*.009+t*vec2(-.015,.026));
  vec3 ripple=waveBand(skew*p/4.27+t*vec2(.014,.089));
  vec3 capillary=waveBand(p/vec2(1.55,1.77)+t*vec2(-.063,.17));
  float wind=.99+.29*tide.b+.14*swell.b;
  vec2 slope=(.024*tide.xy+.061*(swell.xy*skew)+.079*chop.xy+.062*(ripple.xy*skew)+.059*capillary.xy)*axis*wind;
  // Rain roughens the skin of the river and scatters the reflections.
  if(savaRain>.01){vec3 drops=waveBand(p/.83+t*vec2(.31,-.27))+waveBand(skew*p/1.21-t*vec2(.23,.35));slope+=.075*savaRain*drops.xy;}
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  float nv=clamp(dot(n,eye),.014,1.);
  // Grazing-angle Fresnel is softened by the unresolved part of the waves.
  float fresnel=.026+.92*pow(1.-nv,5.);
  float sheen=mix(.11,.055,savaDusk)+.73*fresnel+.13*pow(grazing,2.);
  float variation=1.+.215*tide.b+.128*swell.b+.054*chop.b;
  vec3 body=totalDiffuse*mix(vec3(.74,.58,.49),vec3(.55,.65,.78),savaDusk)*variation;
  vec3 sky=savaSky;
  vec4 q=savaVP*vec4(savaPosition,1.);
  vec2 uv=q.xy/max(.001,q.w)*.5+.5;
  float scale=isOrthographic ? .22 : .54;
  vec2 offset=vec2(dot(slope,rightward)*(.38-.21*grazing),dot(slope,ahead))*scale;
  vec2 sampleAt=uv+clamp(offset,vec2(-.052),vec2(.052));
  vec3 reflected=textureLod(savaMirror,sampleAt,.67+1.5*savaRain).rgb;
  vec2 edge=min(sampleAt,1.-sampleAt);
  float valid=savaStrength*smoothstep(0.,.016,min(edge.x,edge.y));
  vec3 mirror=mix(sky,reflected,valid)*vec3(.82,.93,.97);
  // A direct solar glint and the broader, unresolved sun path.
  float spec=max(0.,dot(reflect(-eye,n),savaSun));
  float sun=1.38*pow(spec,1540.)+.21*pow(spec,145.);
  sun*=mix(1.,.04,savaDusk)*smoothstep(.0,.064,reflectedLight.directDiffuse.g);
  // Small bright facets, strongest under open sky.
  float facet=dot(slope,vec2(.83,.56));
  float glitter=.104*smoothstep(.03,.145,dot(slope,ahead))*wind;
  float contrast=clamp(1.+.48*facet+1.91*dot(slope,ahead),.53,1.56);
  outgoingLight=mix(body,mirror,sheen)*contrast+mix(vec3(1.,.89,.71),vec3(1.35,.79,.42),savaWarm)*sun+sky*glitter;
  ${meltAway('savaPosition.xz',false)}
 }
 #include <opaque_fragment>
`;

// Move the near plane to the surface of the river. Replacing the third
// projection row works with both perspective and parallel projections.
// This clips the underwater base even from a camera behind a quay wall.
function reflectCamera(source,mirror){
 mirror.copy(source,false);
 const m=source.matrixWorld;
 mirror.position.setFromMatrixPosition(m);
 mirror.position.y=2*LEVEL-mirror.position.y;
 mirror.up.setFromMatrixColumn(m,1).multiply(new T.Vector3(-1,1,-1));
 const look=new T.Vector3().setFromMatrixColumn(m,2);
 look.set(-look.x,look.y,-look.z);
 mirror.lookAt(look.add(mirror.position));
 mirror.updateMatrixWorld();
 const P=mirror.projectionMatrix,e=P.elements;
 // Overscan keeps the changing normals from dragging the edge pixel inwards.
 for(const i of [0,1,4,5,8,9,12,13])e[i]*=.866;
 const plane=new T.Plane(new T.Vector3(0,1,0),-LEVEL-.005).applyMatrix4(mirror.matrixWorldInverse);
 const c=new T.Vector4(...plane.normal.toArray(),plane.constant);
 const q=new T.Vector4(Math.sign(c.x),Math.sign(c.y),1,1).applyMatrix4(mirror.projectionMatrixInverse.copy(P).invert());
 const distance=c.dot(q);
 if(distance<=0)return false;
 c.multiplyScalar(2/distance);
 e[2]=c.x-e[3];e[6]=c.y-e[7];e[10]=c.z-e[11];e[14]=c.w-e[15];
 mirror.projectionMatrixInverse.copy(P).invert();
 return true
}

// The bounding sphere of a kilometre-long river includes most streets.
// Reject triangles beyond any common clip plane before starting a second
// render. This matters when turning away from the river at street level.
function makeRiverTest(water){
 const vertices=water.geometry.attributes.position, indices=water.geometry.index.array;
 const masks=new Uint8Array(vertices.count),point=new T.Vector4(),transform=new T.Matrix4();
 return vp=>{
  water.updateWorldMatrix(true,false);
  transform.multiplyMatrices(vp,water.matrixWorld);
  for(let i=0;i<vertices.count;i++){
   const {x,y,z,w}=point.set(vertices.getX(i),vertices.getY(i),vertices.getZ(i),1).applyMatrix4(transform);
   const mask=(x < -w) | ((x>w)<<1) | ((y < -w)<<2) | ((y>w)<<3) | ((z < -w)<<4) | ((z>w)<<5);
   if(mask===0)return true;
   masks[i]=mask
  }
  for(let i=0;i<indices.length;i+=3){
   if(!(masks[indices[i]]&masks[indices[i+1]]&masks[indices[i+2]]))return true
  }
  return false
 }
}

export function createReflections(scene,district,renderer){
 const water=district.river,material=water.material;
 const sun=scene.children.find(o=>o.isDirectionalLight);
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 target.texture.name='Sava reflection';
 const uniforms={
  savaMirror:{value:target.texture},savaVP:{value:new T.Matrix4()},savaWaves:{value:windWaves()},
  savaTime:{value:0},savaDusk:{value:0},savaRain:{value:0},savaWarm:{value:0},savaSky:{value:new T.Vector3(.41,.59,.78)},savaStrength:{value:0},
  cityMelt:melt,cityBack:backdrop,
  savaSun:{value:new T.Vector3(-.5,.7,.5).normalize()}
 };
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader='varying vec3 savaPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nsavaPosition=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader=fragmentHeader+shader.fragmentShader.replace('#include <opaque_fragment>',surface);
 };
 material.needsUpdate=true;
 const eye=new T.PerspectiveCamera(),map=new T.OrthographicCamera();
 const vp=new T.Matrix4(),lastVP=new T.Matrix4(),inView=makeRiverTest(water);
 const size=new T.Vector2(),lastPos=new T.Vector3(),lastDir=new T.Vector3(),direction=new T.Vector3();
 const layers=[district.trees,district.traffic,district.projects,district.bridge,district.context,district.construction].filter(Boolean);
 let savedKey='',savedTime=-1;
 const invalidate=()=>{savedKey=''};
 renderer.domElement.addEventListener('webglcontextrestored',invalidate);
 function draw(camera,{air,moving=false,walking=false,time=0,small=false,boats=false}={}){
  uniforms.savaTime.value=time;
  uniforms.savaDusk.value=air.dusk;uniforms.savaRain.value=air.rain;uniforms.savaWarm.value=air.sunLike?air.warm*(1-air.cover):0;uniforms.savaSky.value.fromArray(air.mirror);
  uniforms.savaStrength.value=0;
  if(!water.visible)return;
  camera.updateMatrixWorld();
  camera.getWorldDirection(direction);
  const perspective=camera.isPerspectiveCamera;
  const amount=perspective?1:1-T.MathUtils.smoothstep(-direction.y,.76,.93);
  if(sun)uniforms.savaSun.value.subVectors(sun.position,sun.target.position).normalize();
  if(!amount||camera.matrixWorld.elements[13]<=LEVEL)return;
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(!inView(vp))return;

  renderer.getDrawingBufferSize(size);
  const resolution=Math.min(.76,(small?630:1140)/Math.max(size.x,size.y));
  const w=Math.max(2,Math.round(size.x*resolution)),h=Math.max(2,Math.round(size.y*resolution));
  const shadow=renderer.shadowMap,refresh=shadow.needsUpdate,dirty=shadow.enabled&&refresh;
  const key=[shadow.enabled,w,h,scene.background?.uuid,scene.background?.version,...layers.map(o=>o.visible)].join('|');
  uniforms.savaStrength.value=amount;
  const high=perspective&&camera.position.y>30;
  // Reproject the last image for small steps between updates. Rebuild as
  // soon as the camera stops, then animate only the surface until it moves.
  if(savedKey===key&&!dirty){
   // Boats, trams and people go on moving in the mirror of a still camera.
   if(lastVP.equals(vp)&&(!boats||time>=savedTime&&time-savedTime<(small?.42:walking?.16:.3)))return;
   if(perspective&&walking&&moving&&time>=savedTime&&time-savedTime<(high?small?.2:.1:small?.098:.058)
      &&lastPos.distanceToSquared(camera.position)<(high?9:.6)&&lastDir.dot(direction)>.998)return
  }
  const mirrored=perspective?eye:map;
  if(!reflectCamera(camera,mirrored)){uniforms.savaStrength.value=0;return}
  uniforms.savaVP.value.multiplyMatrices(mirrored.projectionMatrix,mirrored.matrixWorldInverse);
  target.setSize(w,h);
  const prior=renderer.getRenderTarget(),automatic=shadow.autoUpdate;
  // The rivers further out share this material and cannot be in the mirror.
  const city=water.city;const far=city?.visible;water.visible=false;if(city)city.visible=false;
  shadow.autoUpdate=shadow.needsUpdate=false;
  try{
   renderer.setRenderTarget(target);
   renderer.clear();
   renderer.render(scene,mirrored);
  }finally{
   renderer.setRenderTarget(prior);
   water.visible=true;if(city)city.visible=far;
   shadow.autoUpdate=automatic;
   shadow.needsUpdate=refresh;
  }
  lastVP.copy(vp);lastPos.copy(camera.position);lastDir.copy(direction);
  savedTime=time;savedKey=dirty?'':key;
 }
 draw.invalidate=invalidate;
 draw.dispose=()=>{
  renderer.domElement.removeEventListener('webglcontextrestored',invalidate);
  uniforms.savaWaves.value.dispose();target.dispose()
 };
 return draw
}
