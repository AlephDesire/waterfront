import * as T from 'three';
import {Batch} from './geo.js';
import {air} from './air.js';
// Five-section low-floor trams on two of the traffic paths. They keep time
// with the cars, which leave a gap for them. Rails and wire are illustrative.
const {cos,sin,hypot,PI}=Math,SECTION=6.3,offsets=[-2,-1,0,1,2].map(k=>k*(SECTION+.42));
const red=0xb3262b,ivory=0xf1ead9,dark=0x23282c,grey=0x9aa1a3;
function body(end){
 const b=new Batch(),g=new Batch(),L=SECTION/2,W=1.2;
 // Side profile: skirt, red waist, windows, ivory cant rail and roof.
 const x1=end?L-1.1:L;
 for(const s of [-1,1]){
  const wall=(y,Y,z,Z,c,to=b,X=x1)=>to.quad([-L,y,z*s],[X,y,z*s],[X,Y,Z*s],[-L,Y,Z*s],c);
  wall(.22,.42,W-.05,W,dark);wall(.42,1.12,W,W,red);wall(1.12,2.5,W,W-.03,0xffffff,g);wall(2.5,2.86,W-.03,W-.1,ivory);wall(2.86,3.12,W-.1,W-.45,ivory);
  for(let x=-L;x<=x1+.01;x+=(x1+L)/4)b.box(x,1.1,s*(W-.005),.13,1.42,.05,ivory);
  // A pair of doors in the middle of each section.
  if(!end){b.box(0,.42,s*W,1.5,.72,.03,ivory);g.box(0,.5,s*W,1.3,.62,.045,0xffffff);b.box(0,.42,s*(W+.012),.05,2.05,.04,dark)}
 }
 b.quad([-L,3.12,-W+.45],[x1,3.12,-W+.45],[x1,3.12,W-.45],[-L,3.12,W-.45],0xd9d4c6);
 b.quad([-L,.22,-W],[L,.22,-W],[L,.22,W],[-L,.22,W],dark);
 b.quad([-L,.3,-W],[-L,.3,W],[-L,3.05,W-.3],[-L,3.05,-W+.3],dark);if(!end)b.quad([L,.3,-W],[L,.3,W],[L,3.05,W-.3],[L,3.05,-W+.3],dark);
 for(const x of [-1.7,1.5])b.box(x-(end?.7:0),.05,0,1.15,.35,1.9,0x15181a);
 if(end){
  // Raked cab with a rounded nose.
  const plan=[[x1,W],[L-.35,W-.18],[L,W-.62],[L,-W+.62],[L-.35,-W+.18],[x1,-W]];
  for(let i=0;i<5;i++){
   const [x,z]=plan[i],[X,Z]=plan[i+1],r=(q,k)=>q-(q-x1)*k;
   b.quad([x,.22,z],[X,.22,Z],[X,.42,Z],[x,.42,z],dark);b.quad([x,.42,z],[X,.42,Z],[X,1.14,Z],[x,1.14,z],red);
   g.quad([x,1.14,z],[X,1.14,Z],[r(X,.5),2.55,Z*.96],[r(x,.5),2.55,z*.96],0xffffff);
   b.quad([r(x,.5),2.55,z*.96],[r(X,.5),2.55,Z*.96],[r(X,.95),3.12,Z*.66],[r(x,.95),3.12,z*.66],ivory)
  }
  b.box(L-.42,2.58,0,.12,.27,1.25,0xffb43a)
 }else b.box(0,3.12,0,3.4,.3,1.7,grey);
 return [b,g]
}
function at(s,d){
 if(d<0||d>s.at(-1).d)return null;
 let i=0,j=s.length-1;while(i+1<j){const m=(i+j)>>1;if(s[m].d<=d)i=m;else j=m}
 const a=s[i],b=s[j],q=(d-a.d)/(b.d-a.d||1);return [a.x+(b.x-a.x)*q,a.z+(b.z-a.z)*q]
}
export function createTrams(slots){
 const group=new T.Group();group.name='Trams';
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.06,side:T.DoubleSide});paint.name='Tram paint';
 const glass=new T.MeshStandardMaterial({color:0x1b272c,roughness:.1,metalness:.25,emissive:0xffdca6,emissiveIntensity:0,side:T.DoubleSide});glass.name='Tram glazing';
 const n=slots.length,kinds=[false,true].map(end=>{const [b,g]=body(end);return [[b,paint],[g,glass]].map(([batch,m])=>{
  const o=new T.InstancedMesh(batch.mesh(m).geometry,m,n*5);o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.receiveShadow=true;o.name=(end?'Cab':'Saloon')+' • '+m.name;group.add(o);return o})});
 // Pantograph on the middle section.
 const pb=new Batch();for(const s of [-1,1]){pb.quad([-.9,3.42,s*.42],[-.82,3.42,s*.42],[.52,4.55,s*.3],[.44,4.55,s*.3],0x4d5457);pb.quad([.5,4.5,s*.3],[.44,4.5,s*.3],[-.1,5.52,s*.36],[-.04,5.52,s*.36],0x4d5457)}
 pb.box(-.07,5.5,0,.22,.05,1.7,0x3a4043);pb.box(0,3.4,0,2.1,.08,1.1,0x4d5457);
 const pan=new T.InstancedMesh(pb.mesh(paint).geometry,paint,n);pan.frustumCulled=false;group.add(pan);
 const pad=new T.PlaneGeometry(SECTION+1,3.5);pad.rotateX(-PI/2);
 const shade=new T.InstancedMesh(pad,new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){vec2 d=max(abs(v-.5)-vec2(.38,.26),0.)*vec2(8.,4.2);gl_FragColor=vec4(.012,.017,.024,.62*pow(1.-smoothstep(0.,1.,length(d)),2.));}'}),n*5);
 shade.frustumCulled=false;shade.renderOrder=3;group.add(shade);
 const spots=[];for(let i=0;i<n;i++)spots.push(1,.96,.86,1,.96,.86,1,.08,.03,1,.08,.03);
 const lg=new T.BufferGeometry(),lp=new Float32Array(n*12);lg.setAttribute('position',new T.BufferAttribute(lp,3));lg.setAttribute('color',new T.Float32BufferAttribute(spots,3));
 const lamps=new T.Points(lg,new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{scale:{value:1}},
  vertexShader:'uniform float scale;varying vec3 tint;void main(){tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(scale*1.5/max(1.,gl_Position.w),3.,48.);}',
  fragmentShader:`varying vec3 tint;void main(){vec2 f=2.*(gl_PointCoord-.5);float q=dot(f,f);gl_FragColor=vec4(tint,min(1.,1.4*exp(-q*50.)+.33*exp(-q*4.8)));
   #include <colorspace_fragment>
  }`}));
 lamps.frustumCulled=false;lamps.renderOrder=8;lamps.onBeforeRender=(r,s,cam)=>{lamps.material.uniforms.scale.value=r.domElement.height*Math.abs(cam.projectionMatrix.elements[5])};group.add(lamps);
 // Track and wire, drawn only at street level or close to the ground.
 const track=new Batch(),wire=new Batch();
 for(const route of new Set(slots.map(s=>s.route))){
  const q=route.samples;
  for(let i=2;i<q.length;i+=2){
   const a=[q[i-2].x,q[i-2].z],b=[q[i].x,q[i].z];
   for(const s of [-.5,.5]){track.strip(a,b,s,.19,.079,0,0x55585a);track.strip(a,b,s,.075,.083,0,0xa9aeb0)}
   wire.strip(a,b,0,.022,5.56,.022,0x22272a)
  }
 }
 const steel=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.55,side:T.DoubleSide});steel.defines.WX_ROAD='';
 const rails=track.mesh(steel,'Rails'),line=wire.mesh(new T.MeshBasicMaterial({vertexColors:true}),'Contact wire');rails.castShadow=line.castShadow=false;group.add(rails,line);
 const m=new T.Matrix4(),turn=new T.Matrix4().makeRotationY(PI),v=new T.Vector3(),cabs=slots.map(()=>[0,0]);
 function update(time,camera,walking){
  if(!group.visible)return;
  rails.visible=walking||camera?.top-camera?.bottom<330;line.visible=walking;
  glass.emissiveIntensity=1.6*air.dusk*air.dusk;lamps.visible=air.headlights;
  let mid=0,cab=0,all=0,pans=0;lp.fill(-1e5);
  slots.forEach((slot,i)=>{
   const {samples:s,duration}=slot.route,t=(time+slot.delay)%duration;
   let a=0,b=s.length-1;while(a+1<b){const k=(a+b)>>1;if(s[k].t<=t)a=k;else b=k}
   const d=s[a].d+(s[b].d-s[a].d)*(t-s[a].t)/(s[b].t-s[a].t);cabs[i]=at(s,d)||cabs[i];
   offsets.forEach((o,k)=>{
    const f=at(s,d+o+SECTION/2),r=at(s,d+o-SECTION/2);if(!f||!r)return;
    m.makeRotationY(-Math.atan2(f[1]-r[1],f[0]-r[0])).setPosition((f[0]+r[0])/2,.02,(f[1]+r[1])/2);
    shade.setMatrixAt(all++,m);v.setFromMatrixPosition(m);shade.instanceMatrix.array[(all-1)*16+13]=.087;
    if(k===2)pan.setMatrixAt(pans++,m);
    if(k===4||k===0){const e=m.elements;for(const z of [0,1]){const w=z?.72:-.72,x=k?3.2:-3.2,j=(i*4+(k?0:2)+z)*3;lp[j]=e[12]+e[0]*x+e[8]*w;lp[j+1]=.82;lp[j+2]=e[14]+e[2]*x+e[10]*w}}
    if(k===0)m.multiply(turn);
    if(k%4===0){for(const q of kinds[1])q.setMatrixAt(cab,m);cab++}else{for(const q of kinds[0])q.setMatrixAt(mid,m);mid++}
   })
  });
  for(const q of kinds[0])q.count=mid;for(const q of kinds[1])q.count=cab;shade.count=all;pan.count=pans;
  for(const q of [...kinds[0],...kinds[1],shade,pan])q.instanceMatrix.needsUpdate=true;lg.attributes.position.needsUpdate=true
 }
 function nearest(eye){let best=[1e9];cabs.forEach(([x,z],i)=>{const d=hypot(x-eye.x,z-eye.z);if(d<best[0])best=[d,x-eye.x,z-eye.z,i]});return best}
 update(0,null,false);
 return {group,update,nearest,positions:cabs}
}
