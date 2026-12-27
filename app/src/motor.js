import * as T from 'three';
import {createCars} from './cars.js';
import {random} from './geo.js';

// Four non-intersecting paths from the clipped street centre lines.
// One closed circuit, three through routes entering at the edge of the
// district. These are illustrative traffic patterns, not routing advice.
const live=new WeakMap();
function roads(D){
 const g=D.lanes.map(l=>l[0]),pick=(...parts)=>parts.flatMap(i=>typeof i==='number'?g[i]:i);
 // Hand-tuned turning arcs keep the cars in the paved parts of junctions.
 return [
  path(pick(70,[[-20.48,-45.38],[104,-86.34],[108,-87],[110,-85],[111,-81]],g[1].slice(1),[[11.9,194.83],[3.2,209.2],[2,212.4],[2.5,215.4],[3.6,217.2],[5,217.9],[7.6,217.8],[10,216.6]],g[48].slice(1),26,[[125.6,-95],[125,-98],[123,-99],[120,-98]],g[32].slice(1)),true,9.0),
  path(pick(73,[[.5,228.7],[1.6,226],[.7,223.4],[-7.7,216.6]],52,69,68,96,78,65,71),false,10.6),
  path(pick(44,42,55,43,82,30,g[5].slice(0,-2),[[530.4,-188.11],[536.83,-192.64]],g[17].slice(1),18,19,38,20,9),false,11.5),
  path(pick(12,21,11,29,16,15,0,79,80,75,64,57,62,54,45,53,84,83,85),false,11.0)
 ];
}
function path(line,loop,cruise){
 let points=[];
 for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[u,v]=line[i],n=Math.ceil(Math.hypot(u-x,v-z));
  for(let j=0;j<n;j++)points.push([x+(u-x)*j/n,z+(v-z)*j/n]);
 }
 if(!loop)points.push(line.at(-1));
 const n=points.length;
 const index=i=>loop?(i+n)%n:Math.min(n-1,Math.max(0,i));
 for(let pass=0;pass<6;pass++){
  points=points.map(([x,z],i)=>{
   if(!loop&&(i===0||i===n-1))return [x,z];
   const [u,v]=points[index(i-1)],[a,b]=points[index(i+1)];
   return [x*.5+.25*(u+a),z*.5+.25*(v+b)]
  })
 }
 const samples=points.map(([x,z],i)=>{
  const [a,b]=points[index(i-2)],[u,v]=points[index(i+2)],dn=Math.hypot(u-a,v-b);
  return {x,z,c:(u-a)/dn,s:(v-b)/dn,t:0,d:0}
 });
 // Speed limits from local curvature. Constrain acceleration both forward
 // and backward, so drivers brake into a bend before reaching its apex.
 for(let i=0;i<n;i++){
  const a=samples[index(i-2)],b=samples[index(i+2)],curvature=Math.hypot(b.c-a.c,b.s-a.s)/Math.max(.5,Math.hypot(b.x-a.x,b.z-a.z));
  samples[i].speed=Math.min(cruise,Math.max(3,Math.sqrt(2.1/(curvature+.00001))))
 }
 for(const sign of [1,-1])for(let i=0;i<n*2;i++){
  const j=(i*sign+2*n)%n,a=samples[j],b=samples[index(j-sign)];
  a.speed=Math.min(a.speed,Math.sqrt(b.speed*b.speed+3.1*Math.hypot(a.x-b.x,a.z-b.z)))
 }
 if(loop)samples.push({...samples[0]});
 for(let i=1;i<samples.length;i++){
  const a=samples[i-1],b=samples[i],ds=Math.hypot(a.x-b.x,a.z-b.z);
  b.t=a.t+2*ds/(a.speed+b.speed);b.d=a.d+ds
 }
 const duration=samples.at(-1).t;
 if(!loop)for(const p of samples)p.t-=.46;
 return {samples,duration:duration-(loop?0:.92),loop}
}
function move(obj,t){
 const {samples:s,duration}=obj.route;
 t=(t+obj.delay)%duration;
 let i=0,j=s.length-1;
 while(i+1<j){const m=(i+j)>>1;if(s[m].t<=t)i=m;else j=m}
 const a=s[i],b=s[j],q=(t-a.t)/(b.t-a.t),c=a.c+(b.c-a.c)*q,z=a.s+(b.s-a.s)*q;
 obj.m.makeRotationY(-Math.atan2(z,c)).setPosition(a.x+(b.x-a.x)*q,0,a.z+(b.z-a.z)*q);
 obj.d=a.d+(b.d-a.d)*q
}
function layout(routes,D,trams){
 const rnd=random(66394),all=[];
 for(const [k,route] of routes.entries()){
  const count=Math.floor(route.duration/3.95),gap=route.duration/count;
  // Two trams share each main street. The cars around them make room.
  const slots=k>1?[Math.floor(count*(k===2?.18:.34)),Math.floor(count*(k===2?.68:.84))]:[];
  for(let i=0;i<count;i++){
   const near=slots.find(j=>Math.abs(j-i)<2);
   if(near!==undefined){rnd();if(near===i)trams.push({route,delay:gap*(i+.2)});continue}
   const car={route,delay:gap*(i+.1+.26*rnd()),m:new T.Matrix4()};
   move(car,0);all.push(car)
  }
 }
 const count=all.length;
 // Keep the remaining v4 vehicles on side streets only. Clear a corridor
 // wider than two half diagonals, including extra space between samples.
 for(const [x,z,a] of D.cars){
  if(routes.some(({samples})=>samples.some(p=>(p.x-x)**2+(p.z-z)**2<32)))continue;
  if(all.slice(count).some(o=>(o.m.elements[12]-x)**2+(o.m.elements[14]-z)**2<25))continue;
  all.push({m:new T.Matrix4().makeRotationY(-a).setPosition(x,0,z),d:0})
 }
 return all
}

// Reuse the car library's mid-distance geometry, paint palette and glass.
// Bake a separate rotation attribute for tyre and alloy vertices, so fixed
// trim shares their material but does not rotate with the wheels.
function spin(mesh,suv,roll){
 const radius=suv?.356:.327, axle=suv?1.352:1.381;
 const geom=mesh.geometry=mesh.geometry.clone(),p=geom.attributes.position;
 const pivot=new Float32Array(p.count);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),r=Math.hypot(Math.abs(x)-axle,p.getY(i)-radius+.005);
  if(r<=radius+.002&&Math.abs(p.getZ(i))>.69)pivot[i]=Math.sign(x)*axle
 }
 geom.setAttribute('hub',new T.BufferAttribute(pivot,1));
 geom.setAttribute('wheelAngle',roll);
 mesh.material.customProgramCacheKey=()=>suv?'wheels-C':'wheels-S';
 mesh.material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float hub; attribute float wheelAngle;\n'+shader.vertexShader
    .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      float a=hub==0.?0.:wheelAngle;
      mat2 turn=mat2(cos(a),-sin(a),sin(a),cos(a));
      objectNormal.xy=turn*objectNormal.xy;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      vec2 h=vec2(hub,${(radius-.005).toFixed(3)});
      transformed.xy=h+turn*(position.xy-h);`)
 }
}

// Soft contact and headlight footprints follow each vehicle. They do not
// enter the cached sunlight pass, which would leave stationary silhouettes.
function footprint(n,beam){
 const geometry=new T.PlaneGeometry(beam?10:6.1,beam?5.8:3.26);
 geometry.rotateX(-Math.PI/2);geometry.translate(beam?7.05:0,beam?.081:.078,0);
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:beam?T.AdditiveBlending:T.NormalBlending,
  vertexShader:`varying vec2 v;
   void main(){
    v=uv;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:'varying vec2 v;void main(){'+(beam?`
    float t=v.x,w=.15+.85*t;
    vec2 d=(v.y-.5+vec2(-.106,.106))/.373;
    vec2 spot=exp(-(d*d)/(w*w)*1.6);
    float falloff=smoothstep(.0,.11,t)*pow(max(1.-t,.0),1.85);
    float alpha=.46*(spot.x+spot.y)*falloff;
    gl_FragColor=vec4(.77,.85,1.,alpha);`:`
    vec2 d=max(abs(v-.5)-vec2(.269,.153),0.)*vec2(4.36,2.88);
    float a=1.-smoothstep(.15,.98,length(d));
    gl_FragColor=vec4(.012,.017,.024,.66*a*a);`)+
    '\n#include <colorspace_fragment>\n}'
 });
 const o=new T.InstancedMesh(geometry,m,n);o.name=beam?'Headlight footprints':'Underbody contact';
 o.frustumCulled=false;o.renderOrder=beam?4:3;
 return o
}

function flares(count){
 const geom=new T.BufferGeometry(),pos=new Float32Array(count*4*3),rgb=new Float32Array(pos.length);
 for(let i=0;i<count*4;i++)rgb.set(i%4<2?[.82,.9,1]:[1,.06,.02],i*3);
 geom.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geom.setAttribute('color',new T.BufferAttribute(rgb,3));
 const material=new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{pixelScale:{value:1}},
  vertexShader:`uniform float pixelScale;varying vec3 tint;void main(){
   tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   float size=pixelScale/max(1.,gl_Position.w);
   gl_PointSize=clamp(size,3.8,46.);
   tint*=clamp(size*.44,.2,1.);
  }`,
  fragmentShader:`varying vec3 tint;void main(){
   vec2 f=2.*(gl_PointCoord-.5);float q=dot(f,f);
   gl_FragColor=vec4(tint,min(1.,1.4*exp(-q*58.)+.31*exp(-q*4.8)));
   #include <colorspace_fragment>
  }`
 });
 const o=new T.Points(geom,material);o.name='Running lamps';o.frustumCulled=false;o.renderOrder=8;
 o.onBeforeRender=(renderer,scene,cam)=>material.uniforms.pixelScale.value=renderer.domElement.height*Math.abs(cam.projectionMatrix.elements[5])*1.34;
 return o
}

export function createMotor(D){
 const trams=[],all=layout(roads(D),D,trams);
 // The temporary X coordinate is a stable vehicle id before the template
 // is split into saloon and crossover batches by createCars.
 const group=createCars({cars:all.map((o,i)=>[i,0,0])}),banks=new Map();
 group.name='Moving traffic';
 for(const mesh of [...group.children]){
  if(!mesh.count){mesh.removeFromParent();continue}
  mesh.castShadow=false;mesh.frustumCulled=false;
  const suv=mesh.name.startsWith('Crossover');
  if(!banks.has(suv)){
   const roll=new T.InstancedBufferAttribute(new Float32Array(mesh.count),1).setUsage(T.DynamicDrawUsage);
   const ids=Array.from({length:mesh.count},(_,i)=>mesh.instanceMatrix.array[i*16+12]);
   banks.set(suv,{ids,roll,meshes:[],matrix:mesh.instanceMatrix.setUsage(T.DynamicDrawUsage),r:suv?.356:.327});
  }
  const bank=banks.get(suv);mesh.instanceMatrix=bank.matrix;
  bank.meshes.push(mesh);
  if(mesh.instanceColor){
   bank.paint=mesh.instanceColor.setUsage(T.DynamicDrawUsage);
   bank.base=mesh.instanceColor.array.slice()
  }
  if(['Rubber and trim','Satin alloy'].includes(mesh.material.name))spin(mesh,suv,bank.roll);
  if(mesh.material.name==='Lamp lenses')bank.lenses=mesh.material;
 }
 const floor=footprint(all.length,false),beams=footprint(all.length,true),glints=flares(all.length);
 beams.instanceMatrix=floor.instanceMatrix.setUsage(T.DynamicDrawUsage);
 group.add(floor,beams,glints);
 group.userData.moving=all.filter(o=>o.route).length;
 group.userData.still=all.length-group.userData.moving;
 live.set(group,{all,trams,banks,floor,beams,glints,
  frustum:new T.Frustum(),vp:new T.Matrix4(),bounds:new T.Sphere(new T.Vector3(),13)
 });
 updateMotor(group,0,false);return group
}

export function updateMotor(group,timeInSeconds,dusk=false,camera=null){
 const state=live.get(group);if(!state||!group.visible)return;
 const t=Math.max(0,Number(timeInSeconds)||0),night=!!dusk;
 if(!camera&&!state.camera&&t===state.t&&night===state.night)return;
 const {all,banks,floor,beams,glints,frustum,vp,bounds}=state;
 // Leave room for near-edge headlights and for mirrored views of cars
 // below the water plane. Filtering in world space avoids GPU work in walks.
 if(camera){
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 }
 state.camera=camera;
 beams.visible=glints.visible=night;
 const pos=glints.geometry.attributes.position;
 let n=0;
 for(const car of all){
  if(car.route)move(car,t);
  bounds.center.setFromMatrixPosition(car.m);
  car.visible=!camera||frustum.intersectsSphere(bounds);
  if(!car.visible)continue;
  const i=n++;
  floor.setMatrixAt(i,car.m);
  if(night){
   const el=car.m.elements;
   for(let j=0;j<4;j++){
    const u=j<2?2.36:-2.36,v=j%2?.62:-.62;
    pos.setXYZ(4*i+j,el[12]+el[0]*u+el[8]*v,j<2?.74:.87,el[14]+el[2]*u+el[10]*v)
   }
  }
 }
 floor.count=beams.count=n;
 glints.geometry.setDrawRange(0,4*n);
 if(night)pos.needsUpdate=true;
 floor.instanceMatrix.needsUpdate=true;
 for(const {ids,roll,matrix,r,lenses,meshes,paint,base} of banks.values()){
  if(lenses)lenses.emissiveIntensity=night?1.85:.31;
  let k=0;
  for(let i=0;i<ids.length;i++){
   const car=all[ids[i]];
   if(!car.visible)continue;
   matrix.array.set(car.m.elements,16*k);
   if(paint)for(let j=0;j<3;j++)paint.array[3*k+j]=base[3*i+j];
   roll.array[k++]=(car.d/r)%(Math.PI*2)
  }
  for(const mesh of meshes)mesh.count=k;
  if(paint)paint.needsUpdate=true;
  roll.needsUpdate=true;matrix.needsUpdate=true
 }
 state.t=t;state.night=night
}
export const tramSlots=group=>live.get(group).trams;
// Closest moving car to a listener: [distance, dx, dz].
export function nearestCar(group,eye){
 let best=[1e9];
 for(const car of live.get(group)?.all||[]){
  if(!car.route)continue;const e=car.m.elements,d=Math.hypot(e[12]-eye.x,e[14]-eye.z);if(d<best[0])best=[d,e[12]-eye.x,e[14]-eye.z]
 }
 return best
}
