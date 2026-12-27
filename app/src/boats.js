import * as T from 'three';
import cruise from '../data/cruise.json';
import {Batch,random} from './geo.js';
import {air} from './air.js';
// Boats on the Sava. Every lane is a closed loop beside the visitors' own
// cruise line. All loop times divide ten minutes, so the start times below
// keep the boats apart for good.
const LEVEL=-2.2,{sin,cos,PI,hypot,floor}=Math;
const line=cruise.points,acc=[0];
for(let i=1;i<line.length;i++)acc[i]=acc[i-1]+hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);
function centre(s){
 let i=1;while(i<line.length-1&&acc[i]<s)i++;
 const t=(s-acc[i-1])/(acc[i]-acc[i-1]),[a,b]=line[i-1],[c,d]=line[i];
 return [a+(c-a)*t,b+(d-b)*t]
}
// Offsets are metres towards the Belgrade Waterfront bank.
function lane(from,to,out,back,seconds){
 let pts=[];
 const put=(s,off)=>{
  const [a,b]=centre(s-25),[c,d]=centre(s+25),l=hypot(c-a,d-b),[x,z]=centre(s);
  pts.push([x+(d-b)/l*off,z-(c-a)/l*off])
 };
 const mid=(out+back)/2,r=Math.abs(out-back)/2,dir=Math.sign(out-back);
 for(let s=from;s<=to;s+=6)put(s,out);
 for(let k=1;k<12;k++)put(to+r*sin(k*PI/12),mid+dir*r*cos(k*PI/12));
 for(let s=to;s>=from;s-=6)put(s,back);
 for(let k=1;k<12;k++)put(from-r*sin(k*PI/12),mid-dir*r*cos(k*PI/12));
 const n=pts.length;
 for(let pass=0;pass<30;pass++)pts=pts.map((p,i)=>{const a=pts[(i+n-1)%n],b=pts[(i+1)%n];return [(a[0]+b[0]+2*p[0])/4,(a[1]+b[1]+2*p[1])/4]});
 const s=[0];for(let i=1;i<=n;i++)s[i]=s[i-1]+hypot(pts[i%n][0]-pts[i-1][0],pts[i%n][1]-pts[i-1][1]);
 return {pts,s,n,length:s[n],seconds}
}
function on(path,m){
 m=(m%path.length+path.length)%path.length;
 let i=0,j=path.n;while(i+1<j){const k=(i+j)>>1;if(path.s[k]<=m)i=k;else j=k}
 const t=(m-path.s[i])/(path.s[i+1]-path.s[i]),a=path.pts[i],b=path.pts[(i+1)%path.n];
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
}
// Lofted hull. x forward, zero at midships, y above the water.
function hull(b,L,W,H,bow,side,band,deck){
 const N=14,half=u=>u<.08?.78+2.75*u:u<bow?1:Math.pow(Math.max(0,1-((u-bow)/(1-bow))**2),.62),rise=u=>H*(1+.42*Math.max(0,(u-bow)/(1-bow))**2);
 for(const sgn of [-1,1])for(let i=0;i<N;i++){
  const u=i/N,v=(i+1)/N,x=(u-.5)*L,X=(v-.5)*L,w=half(u)*W/2*sgn,q=half(v)*W/2*sgn,h=rise(u),k=rise(v);
  b.quad([x-.0*L,-.5,w*.8],[X-(v===1?.05*L:0),-.5,q*.8],[X,k*.62,q*.97],[x,h*.62,w*.97],side);
  b.quad([x,h*.62,w*.97],[X,k*.62,q*.97],[X,k*.8,q],[x,h*.8,w],band);
  b.quad([x,h*.8,w],[X,k*.8,q],[X,k,q],[x,h,w],side);
  b.quad([x,h*.9,0],[X,k*.9,0],[X,k*.9,q],[x,h*.9,w],deck)
 }
 const w=half(0)*W/2;b.quad([-L/2,-.5,-w*.8],[-L/2,-.5,w*.8],[-L/2,H,w],[-L/2,H,-w],side)
}
const coats=[0xb3483a,0x32506b,0xe5ddca,0x5d7a62,0xd0a04c,0x3b3b42,0x8a9fb0,0xe9eef0];
function passenger(b,x,y,z,k){
 b.box(x,y,z,.3,.56,.42,coats[k%coats.length]);b.box(x+.02,y+.6,z,.2,.25,.19,[0xe2ab87,0xb67a56,0xd39a74][k%3]);b.box(x-.03,y+.79,z,.23,.09,.21,[0x33241c,0x8a6a48,0x1f1c1b][k%3]);b.box(x+.24,y-.02,z,.42,.16,.38,0x3f4a5a)
}
function sightseer(){
 const b=new Batch(),g=new Batch(),rnd=random(515);
 hull(b,28,6.2,1.5,.68,0xf4f4ef,0x1d5b86,0xc8b08a);
 // Glazed lower saloon, open deck with an awning and a wheelhouse.
 b.box(-2.4,1.35,0,17.4,.45,4.9,0xf4f4ef);g.box(-2.4,1.8,0,17.2,1.25,4.8,0xffffff);
 for(let i=0;i<=8;i++)for(const s of [-1,1])b.box(-11+i*2.15,1.8,s*2.42,.16,1.25,.09,0xf4f4ef);
 b.box(-2.4,3.05,0,18.2,.18,5.3,0xf4f4ef,);
 for(const s of [-1,1]){b.strip([-11.4,s*2.6],[6.5,s*2.6],0,.05,4.05,.05,0xd9dfe0);b.strip([-11.4,s*2.6],[6.5,s*2.6],0,.03,3.65,.03,0xd9dfe0);for(let i=0;i<=9;i++)b.box(-11.4+i*1.98,3.2,s*2.6,.05,.88,.05,0xd9dfe0)}
 b.box(4.2,3.2,0,2.7,.8,3,0xf4f4ef);g.box(4.2,4,0,2.6,.85,2.9,0xffffff);b.box(4.2,4.85,0,3.2,.14,3.4,0x1d5b86);b.box(3.4,4.95,0,.09,2.1,.09,0xe8ecec);
 for(const x of [-11,-5.4,.8])for(const s of [-1,1])b.box(x,3.2,s*2.3,.08,2.3,.08,0xe8ecec);
 b.box(-5.1,5.5,0,12.8,.1,5,0xf6ead0);
 let k=0;for(let i=0;i<7;i++)for(const z of [-1.7,-1,1,1.7]){b.box(-10.2+i*1.6,3.2,z,.5,.45,.62,0x2a6b8f);if(rnd()<.62)passenger(b,-10.2+i*1.6,3.65,z,k++)}
 passenger(b,9.4,1.4,.5,3);passenger(b,8.8,1.4,-.9,6);
 // Serbian flag at the stern.
 b.box(-13.6,1.4,0,.06,2.3,.06,0xe8ecec);[[0xc6363c],[0x0c4076],[0xffffff]].forEach(([c],i)=>b.box(-14.15,3.42-.24*i,0,1.05,.24,.03,c));
 return {b,g,length:28,width:6.2,wake:46,lamps:[[13.4,2.3,0,1,.93,.8,2.2],[1,4.6,2.6,.2,1,.35,1.5],[1,4.6,-2.6,1,.12,.08,1.5],...Array.from({length:13},(_,i)=>[-11+i*1.02,5.35-.22*sin(PI*((i%4)/4)),2.45,1,.7,.32,1.05]),...Array.from({length:13},(_,i)=>[-11+i*1.02,5.35-.22*sin(PI*((i%4)/4)),-2.45,1,.7,.32,1.05])]}
}
function barge(){
 const b=new Batch(),g=new Batch(),L=68,W=10.4;
 hull(b,L,W,1.9,.84,0x34383d,0x8c3a2d,0x7b4b3c);
 for(const s of [-1,1])b.strip([-20,s*4.3],[25,s*4.3],0,.2,1.7,1.15,0x6f7a7c);
 for(const x of [-20,-5,10,25])b.box(x,1.7,0,.25,1.15,8.6,0x6f7a7c);
 // Three heaps of river sand.
 for(const [x,h] of [[-12.5,1.9],[2.5,2.3],[17.5,1.7]]){
  const n=16,ring=(r,y)=>Array.from({length:n},(_,i)=>{const a=i*2*PI/n;return [x+r*7.2*cos(a),y,r*4.15*sin(a)]});
  const rows=[ring(1,2.2),ring(.62,2.2+h*.55),ring(.2,2.2+h)];
  for(let k=0;k<2;k++)for(let i=0;i<n;i++)b.quad(rows[k][i],rows[k][(i+1)%n],rows[k+1][(i+1)%n],rows[k+1][i],[0xcdb382,0xd6bf91][k]);
  for(let i=0;i<n;i++)b.quad(rows[2][i],rows[2][(i+1)%n],[x,2.3+h,0],[x,2.3+h,0],0xd8c296)
 }
 b.box(-27.4,1.7,0,8.4,2.5,8,0xf0eee6);b.box(-27.4,4.2,0,9,.2,8.6,0x2f5a4c);g.box(-27.4,2.7,0,7,.95,8.1,0xffffff);
 b.box(-26.4,4.4,0,4.6,.9,5.6,0xf0eee6);g.box(-26.4,5.3,0,4.5,1.15,5.5,0xffffff);b.box(-26.4,6.45,0,5.3,.2,6.3,0x2f5a4c);
 b.box(-27.4,6.6,0,.14,3.2,.14,0xdfe2df);b.box(-31.6,4.4,2.4,1,1.9,1,0x2f5a4c);b.box(-29.9,4.4,-2.6,2.6,.55,1.3,0xd9753a);
 b.box(29,1.9,0,1.4,.9,2.2,0x545b5e);
 return {b,g,length:L,width:W,wake:58,lamps:[[31,3,0,1,.93,.8,2.4],[-27.4,9.7,0,1,.93,.8,2.6],[-24,5.7,4.3,.2,1,.35,1.7],[-24,5.7,-4.3,1,.12,.08,1.7]]}
}
function runabout(){
 const b=new Batch(),g=new Batch();
 hull(b,7.4,2.5,.92,.5,0xffffff,0xffffff,0xb98b5c);
 g.quad([1.1,.85,-1],[1.1,.85,1],[.55,1.5,.82],[.55,1.5,-.82],0xffffff);
 for(const s of [-1,1])g.quad([1.1,.85,s],[-.5,.85,s*1.08],[-.3,1.36,s*.98],[.55,1.5,s*.82],0xffffff);
 b.box(-.5,.55,.45,.5,.5,.5,0xece5d8);b.box(-.5,.55,-.45,.5,.5,.5,0xece5d8);b.box(-2.3,.55,0,.6,.5,1.7,0xece5d8);
 b.box(-3.85,.1,0,.42,1.2,.4,0x23282c);
 passenger(b,-.45,1.02,.45,1);passenger(b,-.45,1.02,-.45,2);passenger(b,-2.25,1.02,-.4,4);
 return {b,g,length:7.4,width:2.5,wake:34,fast:true,lamps:[[3.2,1.15,.18,.2,1,.35,.85],[3.2,1.15,-.18,1,.12,.08,.85],[-3.6,1.7,0,1,.93,.8,1]]}
}
export function createBoats(){
 const group=new T.Group();group.name='Boats on the Sava';
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.03,side:T.DoubleSide});paint.name='Boat paint';
 const glass=new T.MeshStandardMaterial({color:0x24343c,roughness:.12,metalness:.2,emissive:0xffc67e,emissiveIntensity:0,side:T.DoubleSide});glass.name='Boat glazing';
 const foam=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},tone:{value:new T.Color()},fast:{value:0}},
  vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 at;uniform float time;uniform vec3 tone;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.31,289.17)))*4375.85);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
  void main(){
   // at.x runs from the bow back, at.y across.
   float t=at.x,y=abs(at.y-.5)*2.,arm=.1+.84*t;
   float noise=n(vec2(t*42.+time*2.6,at.y*26.))*.6+n(vec2(t*96.+time*4.,at.y*60.))*.4;
   float ridge=exp(-pow((y-arm)/(.028+.05*t),2.))*(.55+.6*noise);
   float churn=smoothstep(.17,.03,y-.05*t)*smoothstep(.1,.24,t)*smoothstep(.2,.85,noise)*(1.-.4*t);
   float a=(ridge*.55+churn*.75)*pow(1.-t,1.35)*smoothstep(0.,.05,t);
   gl_FragColor=vec4(tone,min(.85,a));
   #include <colorspace_fragment>
  }`});
 const fleet=[
  {kind:sightseer(),path:lane(70,930,80,46,600),start:0},
  {kind:barge(),path:lane(70,470,-6,-30,600),start:0},
  {kind:runabout(),path:lane(120,880,98,62,200),start:0,tone:0xffffff},
  {kind:null,like:2,path:lane(330,900,64,28,150),start:0,tone:0xd9e7ee},
  {kind:null,like:2,path:lane(640,960,96,30,120),start:0,tone:0xf0d8c8}
 ];
 const starts=[0,.92,.98,.54,.52];
 const dots=[];
 fleet.forEach((f,i)=>{
  if(f.like!==undefined)f.kind=fleet[f.like].kind;
  const {b,g,length,width,wake}=f.kind,k=f.kind;
  k.geo??=[b.mesh(paint).geometry,g.mesh(glass).geometry];
  f.start=starts[i];
  const o=f.o=new T.Group();
  for(const [geo,m] of [[k.geo[0],paint],[k.geo[1],glass]]){const mesh=new T.Mesh(geo,m);mesh.receiveShadow=false;o.add(mesh)}
  const w=Math.max(9,width*3.2),span=length+wake,plane=new T.PlaneGeometry(span,w,1,1);plane.rotateX(-PI/2);
  // uv.x = 0 at the bow.
  const uv=plane.attributes.uv;for(let j=0;j<uv.count;j++)uv.setX(j,1-uv.getX(j));
  plane.translate(length/2-span/2+.4,0,0);
  f.trail=new T.Mesh(plane,foam);f.trail.renderOrder=2;group.add(o,f.trail);
  f.lamps=k.lamps;f.first=dots.length;dots.push(...k.lamps)
 });
 const geo=new T.BufferGeometry(),pos=new Float32Array(dots.length*3);
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('color',new T.Float32BufferAttribute(dots.flatMap(d=>d.slice(3,6)),3));geo.setAttribute('radius',new T.Float32BufferAttribute(dots.map(d=>d[6]),1));
 const lamps=new T.Points(geo,new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{scale:{value:1},power:{value:0}},
  vertexShader:`attribute float radius;uniform float scale,power;varying vec3 tint;void main(){
   tint=color*power;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(scale*radius/max(1.,gl_Position.w),2.,40.);}`,
  fragmentShader:`varying vec3 tint;void main(){vec2 f=2.*(gl_PointCoord-.5);float q=dot(f,f);gl_FragColor=vec4(tint,min(1.,1.4*exp(-q*40.)+.35*exp(-q*5.)));
   #include <colorspace_fragment>
  }`}));
 lamps.frustumCulled=false;lamps.renderOrder=8;lamps.name='Navigation lights';
 lamps.onBeforeRender=(r,s,cam)=>{lamps.material.uniforms.scale.value=r.domElement.height*Math.abs(cam.projectionMatrix.elements[5])*.5};
 group.add(lamps);
 const p=new T.Vector3(),day=new T.Color(0xf3f8f8),dark=new T.Color(0x35506b);
 const place=(f,t)=>{const v=f.path.length/f.path.seconds,m=f.start*f.path.length+v*t;return [on(f.path,m),on(f.path,m+3),on(f.path,m-3)]};
 function update(time){
  if(!group.visible)return;
  // Beyond ten hours the sines would lose precision.
  foam.uniforms.time.value=time%600;foam.uniforms.tone.value.copy(day).lerp(dark,air.dusk).multiplyScalar(1-.3*air.cover);
  glass.emissiveIntensity=1.5*air.dusk*air.dusk;lamps.visible=air.dusk>.3;lamps.material.uniforms.power.value=air.dusk;
  for(const [i,f] of fleet.entries()){
   const [[x,z],a,b]=place(f,time),yaw=-Math.atan2(a[1]-b[1],a[0]-b[0]),fast=f.kind.fast,o=f.o;
   o.rotation.order='YZX';o.position.set(x,LEVEL+(fast?.12:.05)*sin(time*(fast?2.3:.8)+i*2),z);
   o.rotation.set((fast?.045:.012)*sin(time*(fast?1.7:.55)+i),yaw,fast?.075+.025*sin(time*2.9+i):.004*sin(time*.6));
   f.trail.position.set(x,LEVEL+.035,z);f.trail.rotation.y=yaw;o.updateMatrixWorld();
   f.lamps.forEach(([u,h,w],j)=>{p.set(u,h,w).applyMatrix4(o.matrixWorld).toArray(pos,(f.first+j)*3)})
  }
  geo.attributes.position.needsUpdate=true
 }
 // Closest boat to a listener: [distance, bearing vector, kind].
 function nearest(eye){let best=[1e9];for(const [i,f] of fleet.entries()){const q=f.o.position,d=hypot(q.x-eye.x,q.z-eye.z);if(d<best[0])best=[d,q.x-eye.x,q.z-eye.z,i]}return best}
 update(0);
 return {group,update,nearest,fleet,place}
}
