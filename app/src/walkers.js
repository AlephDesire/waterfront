import * as T from 'three';
import route from '../data/walk.json';
import {random} from './geo.js';

// Metres, facing local +Z, neutral pose 1.79 m. Every vertex is attached to
// a local joint. Fetch three matrix rows per limb rather than redrawing
// dozens of separate body parts. Close models add fingers, collars, cuffs,
// sunglasses, shoe panels and faces. Distant figures use the same gait.
const {sin,cos,PI,atan2,hypot}=Math,TAU=PI*2,clamp=T.MathUtils.clamp;
const lerp=(a,b,t)=>a+(b-a)*t, smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const members=new WeakMap(),nJoints=13;
const looks=[
// top, trousers, hair, skin, shoes, flags, height ratio, build
 [0xe8e3cf,0x40516a,0x302119,0xd19a73,0xedece2,'gb',1.04,1.05],
 [0x273440,0xead8b9,0x68422b,0xefbc97,0xede8d9,'fgp',.94,.97],
 [0x809291,0x353c3e,0x302c28,0xae7350,0x473329,'sl',1.01,1.03],
 [0xede9df,0x94a9b5,0xab7b48,0xe5ac85,0xf5ebdf,'fp',.965,.95],
 [0x9f4d36,0x2d4556,0x30231d,0xcd8860,0xddcdb3,'sbg',1,1.08],
 [0xd4c0a3,0x453e39,0x33231b,0x956346,0xd1c0ae,'flg',.931,1.09],
 [0xbfcfdb,0xb5a78b,0x918a7f,0xe1b18f,0x573e2f,'lg',.99,1.1],
 [0x548278,0x282728,0x5c3626,0xc1896c,0x353331,'f',.947,.92],
 [0x293d53,0x8e866e,0x5d4938,0xda9f76,0xe1ded6,'s',1.028,.96],
 [0xf1dfd3,0x7d614e,0x382722,0xe9aa85,0xf0f0e2,'fgs',.919,1.01],
 [0xdec99d,0x272c39,0x211c19,0x84533b,0x47474a,'b',1.023,.94],
 [0x9f6b70,0x293848,0x56493a,0xe4b28e,0xebdfcc,'flp',.963,1.08]
];
export function character([shirt,trouser,hair,skin,shoe,flags],detail){
 const f=flags.includes('f'),long=flags.includes('l'),shorts=flags.includes('s'),rx=f?.905:1;
 const P=[],C=[],I=[],J=[],A=[],color=new T.Color(),scale=(c,k)=>color.set(c).multiplyScalar(k).getHex();
 // Swept profile rows [height, half width, depth radius, forward, lateral, occlusion].
 function form(j,c,profile,steps=10,crease=0){
  const n=detail?steps:5,rows=detail?profile:profile.filter((_,k)=>!k||k===profile.length-1||k===profile.length>>1||(j===0&&k===profile.length-3));
  let base=P.length/3;color.set(c);
  rows.forEach(([y,w,d,z=0,x=0,k=1],h)=>{
   for(let i=0;i<n;i++){
    const t=i*TAU/n,a=sin(t),b=cos(t),l=crease*sin(5*t+y*17)*sin(2*t-y*31);
    const v=k*(1-.056*Math.abs(a)+l*.9);
    P.push(x+a*w*(1+l),y,z+b*d*(1+l));C.push(color.r*v,color.g*v,color.b*v);J.push(j);A.push(c===shirt?1:c===trouser?2:c===hair?3:c===skin?4:0);
    const o=base+n*h,s=o+i,r=o+(i+1)%n;
    if(h)I.push(s-n,r-n,s,s,r-n,r);
    if(i>0&&i<n-1){
     if(!h)I.push(o,r,s);
     if(h===rows.length-1)I.push(o,s,r)
    }
   }
  })
 }
 function sphere(j,c,x,y,z,w,h,d,n=8){
  form(j,c,[-.98,-.71,0,.71,.98].map(t=>[y+t*h,w*Math.sqrt(1-t*t),d*Math.sqrt(1-t*t),z,x,.94+t*.08]),n)
 }
 const charcoal=0x232225,collar=scale(shirt,.72);
 form(1,trouser,[[-.093,.138,.093,-.012,0,.7],[-.045,.164,.119,-.012],[.02,.16,.12,-.009],[.061,.145,.096,-.003,0,.6]],12,.034);
 form(0,shirt,[[.011,.185,.146,-.006,0,.72],[.022,.19,.15,-.006],[.046,.18,.146,-.008],[.081,.175,.133,-.006],[.116,.158,.121,-.005],[.163,f?.13:.162,.113],[.215,f?.137:.16,.104],[.285,.163*rx,.118,.008],[.347,.178*rx,.128,f?.021:.005],[.408,.189*rx,.117],[.454,.21*rx,.114,-.01],[.483,.198*rx,.094,-.015],[.51,.123,.082,-.012],[.527,.072,.062,0,0,.74]],16,.042);
 form(0,skin,[[.493,.069,.061,0,0,.53],[.543,.052,.054,.003,0,.7],[.61,.055,.061,.013,0,.65]],10);
 if(detail){
  form(0,collar,[[.506,.092,.079],[.522,.078,.073],[.531,.067,.067]],16);
  if(shirt===0x273440||shirt===0x293d53){
   for(const [h,r,d,z] of [[.28,.165,.122,.01],[.319,.18,.132,.013],[.365,.185,.134,.01]]){
    const white=shirt===0x293d53?0xb7bdba:0x9ca5ae;
    form(0,white,[[h,r*rx,d,z],[h+.008,r*rx+.001,d+.001,z]],16)
   }
  }
  if(long){
   for(let k=0;k<4;k++)sphere(0,0xc5c3b4,0,.16+.093*k,.118,.006,.006,.004,5);
   form(0,shirt,[[.503,.07,.07,0,0,.85],[.517,.085,.081],[.548,.061,.063]],10)
  }
  if(flags.includes('b')){
   form(0,0x374047,[[.12,.112,.045,-.141],[.15,.146,.069,-.161],[.34,.14,.08,-.174],[.448,.12,.064,-.147],[.489,.067,.021,-.131]],10);
   form(0,0x4d5657,[[.163,.095,.028,-.215],[.19,.107,.041,-.217],[.284,.097,.038,-.221],[.293,.086,.016,-.218]],8);
   for(const s of [-1,1])form(0,0x3e474b,[[.178,.025,.02,-.096,s*.141],[.255,.022,.038,.051,s*.151],[.375,.021,.022,.09,s*.141],[.466,.022,.058,.068,s*.135],[.494,.022,.111,.004,s*.127],[.502,.018,.098,-.015,s*.127]],7)
  }
 }
 // Head pivot at the atlanto-occipital joint.
 form(2,skin,[[-.045,.034,.046,.048,0,.62],[-.027,.058,.068,.025,0,.84],[.016,.076,.085,.015],[.055,.084,.093,.009],[.095,.087,.099,.003],[.15,.076,.095,-.004],[.179,.055,.064,-.013],[.189,.028,.043,-.021]],14);
 form(2,hair,[[.007,.043,.025,-.054,0,.63],[.026,.066,.047,-.052,0,.72],[.059,.083,.061,-.044],[.076,.084,.069,-.041],[.115,.092,.09,-.019],[.143,.096,.112,-.007],[.173,.084,.105,-.003],[.192,.067,.076,.004],[.202,.037,.045,.009]],14,.033);
 if(f){
  if(flags.includes('p')){
   sphere(2,hair,0,.109,-.129,.052,.051,.056);
   form(2,hair,[[-.127,.024,.014,-.174],[-.068,.045,.04,-.17],[.05,.043,.037,-.16],[.125,.03,.034,-.138]],8,.059)
  }else{
   form(2,hair,[[-.126,.109,.04,-.107],[-.038,.106,.066,-.078],[.09,.094,.083,-.049],[.154,.09,.062,-.034]],12,.076);
   for(let s of [-1,1])form(2,hair,[[-.081,.018,.016,.018,s*.098],[.013,.028,.055,.005,s*.079],[.109,.019,.052,.016,s*.076],[.163,.018,.059,.009,s*.068]],8,.046)
  }
 }
 if(detail){
  const lips=scale(skin,.60);
  for(const s of [-1,1]){
   sphere(2,hair,s*.076,.091,.032,.011,.036,.027);
   if(!f)sphere(2,hair,s*.078,.066,.028,.007,.024,.016);
   if(f&&flags.includes('p'))sphere(2,0xd4b982,s*.088,.015,.007,.006,.008,.004);
   if(f&&!flags.includes('p'))sphere(2,hair,s*.084,.019,.018,.024,.112,.049);
  }
  if(!f)for(let k=0;k<6;k++)sphere(2,scale(hair,1.04+.04*k),.020*k-.05,.166+.008*sin(k),.073-.004*Math.abs(k-2),.027,.023,.032);
  else if(flags.includes('p'))sphere(2,0x423330,0,.123,-.129,.043,.046,.024);
  form(2,skin,[[.022,.014,.011,.1],[.034,.015,.019,.105],[.069,.007,.01,.095]],7);
  sphere(2,lips,0,.006,.099,.022,.003,.003,8);
  sphere(2,scale(skin,.86),0,.001,.1,.017,.003,.003,8);
  for(const s of [-1,1]){
   sphere(2,skin,s*.083,.042,.001,.012,.026,.014);
   sphere(2,hair,s*.034,.083,.094,.025,.004,.004);
   sphere(2,lips,s*.034,.065,.096,.015,.006,.003);
   sphere(2,0xbca996,s*.034,.064,.098,.013,.004,.002);
   sphere(2,charcoal,s*.034,.066,.099,.005,.005,.004);
   if(flags.includes('g')){
    sphere(2,0x232a2f,s*.036,.061,.104,.032,.022,.007);
    sphere(2,0x413b32,s*.069,.068,.058,.005,.004,.057);
    sphere(2,0x413b32,0,.071,.11,.015,.003,.003)
   }
  }
  if(flags.includes('b'))form(2,scale(hair,1.37),[[-.058,.031,.047,.046],[-.029,.061,.061,.041],[.003,.071,.079,.016],[.025,.064,.041,.002]],12)
 }
 for(const s of [-1,1]){
  const j=s<0?3:8;
  // Sleeve and arm, forearm and palm.
  form(j,long?shirt:skin,[[-.324,.036,.038],[-.279,.043,.048],[-.18,.052,.058],[-.084,.053,.054],[-.035,.043,.041,0,0,.55]],9);
  form(j,shirt,[[-(long?.302:.173),.066*rx,.076,0,0,.77],[-(long?.275:.161),.071*rx,.077],[-.078,.072*rx,.083],[-.006,.068*rx,.079],[.027,.057,.063],[.044,.034,.045],[.051,.019,.031]],11,.045);
  if(detail)sphere(j+1,long?shirt:skin,0,-.006,0,.046,.048,.048);
  form(j+1,long?shirt:skin,[[-.257,.029,.035],[-.225,.032,.037],[-.111,.042,.048],[-.066,.046,.052],[-.018,.042,.045],[.032,.034,.037]],9,long?.038:0);
  form(j+1,skin,[[-.423,.014,.028,.017],[-.398,.021,.039,.006],[-.326,.024,.043,0],[-.289,.022,.033],[-.24,.023,.03,0,0,.75]],8);
  if(detail){
   if(long)form(j+1,collar,[[-.269,.032,.04],[-.26,.035,.041],[-.225,.036,.042]],8);
   if(s>0)form(j+1,0x4a4947,[[-.28,.03,.036],[-.27,.031,.039],[-.257,.031,.038]],9);
   sphere(j+1,skin,-s*.008,-.339,.041,.013,.038,.014);
   for(let i=0;i<4;i++)sphere(j+1,skin,-s*.006,-.397,.03-i*.017,.013,.03-.002*i,.009,6)
  }
  // Trousers or shorts, knees and ankles, separate hard soles and uppers.
  form(j+2,trouser,[[-(shorts?.363:.464),.069,.072],[-.334,.071,.076],[-.23,.081,.088],[-.147,.084,.093],[-.069,.092,.113,-.009],[.014,.079,.102,-.012],[.035,.061,.085,-.009,0,.76]],11,.034);
  if(shorts)form(j+2,skin,[[-.48,.049,.049],[-.442,.052,.058],[-.348,.058,.064],[-.302,.069,.069]],8);
  if(detail)sphere(j+3,shorts?skin:trouser,0,-.017,.003,.064,.065,.065);
  form(j+3,shorts?skin:trouser,[[-.457,shorts?.031:.053,shorts?.033:.058],[-.413,shorts?.031:.052,shorts?.034:.061],[-.365,shorts?.034:.056,shorts?.038:.057],[-.202,.055,.061,-.009],[-.146,.06,.067,-.013],[-.074,.057,.063,-.005],[-.018,.06,.067],[.023,.051,.058]],10,.034);
  const a=f?.92:1;
  form(j+4,shoe,[[-.074,.061*a,.142*a,.058],[-.043,.061*a,.138*a,.057],[-.024,.058*a,.12*a,.042],[.007,.054*a,.082*a,.004],[.022,.049*a,.063*a,-.009]],11);
  form(j+4,0xd2cfc0,[[-.096,.055*a,.139*a,.058,0,.55],[-.085,.062*a,.148*a,.059],[-.065,.062*a,.146*a,.059]],11);
  if(detail){
   if(shorts)form(j+3,0xe4e0d4,[[-.444,.037,.039],[-.407,.035,.038],[-.392,.034,.039]],7);
   for(let i=0;i<3;i++)sphere(j+4,scale(shoe,.58),0,-.021+.008*i,.103-.019*i,.037,.003,.006,5);
   sphere(j+4,scale(shoe,.7),s*.055*a,-.045,.036,.007,.017,.05,7)
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));
 g.setAttribute('color',new T.Float32BufferAttribute(C,3));
 g.setAttribute('weave',new T.Float32BufferAttribute(A,1));
 g.setAttribute('bodyPart',new T.Float32BufferAttribute(J,1));g.setIndex(I);g.computeVertexNormals();
 return g
}

const s=[0],pts=route.points,bridge=route.bridge;
for(let i=1;i<pts.length;i++)s[i]=s[i-1]+hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
const length=s.at(-1),start=bridge[0],end=start+bridge[1];
function along(m){
 m=clamp(m,0,length);
 let i=1;while(s[i]<m)i++;
 const u=(m-s[i-1])/(s[i]-s[i-1]);
 return [lerp(pts[i-1][0],pts[i][0],u),lerp(pts[i-1][1],pts[i][1],u)]
}
function interval(m,lo,hi,r=7){return smooth(m,lo-r,lo)*(1-smooth(m,hi,hi+r))}
function place(m,dir,pair,jitter){
 // Walkers file into single lines on the footbridge. Distances measured
 // relative to the visitor path. This leaves its centre free to pass.
 const tight=interval(m,start-11,end+11,15)+interval(m,757,1019,12);
 const rack=interval(m,864,912,10)+interval(m,999,1017,7);
 const side=dir>0?lerp(1.26+.78*pair+jitter,1.16-.16*rack,tight):lerp(-1.41+jitter,-1.10+.23*interval(m,776,995),tight);
 const [x,z]=along(m),a=along(m-1.6),b=along(m+1.6);
 const yaw=atan2(b[0]-a[0],b[1]-a[1]);
 const deck=clamp((m-start)/bridge[1],0,1);
 const height=-.073+.037*interval(m,start,end,1.8)+1.24*sin(PI*deck);
 return [x+cos(yaw)*side,height,z-sin(yaw)*side,yaw+(dir<0?PI:0)]
}
// Use the same axis and timber-slat bench stations as the quay.
function atBench(D,m,slide){
 const p=D.bank[0].filter((_,i)=>i<19||i>=29);
 for(let i=1;i<p.length;i++){
  const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,d=hypot(dx,dz);
  if(m>d){m-=d;continue}
  return [x+((m+slide)*dx+1.78*dz)/d,-.073,z+((m+slide)*dz-1.78*dx)/d,atan2(-dz,dx)]
 }
}
function population(D){
 const rnd=random(391),people=[];
 function add(m,dir,pair,variant,seat=null){
  people.push({m,dir,pair,seat,variant,jitter:.12*rnd()-.06,stride:1.28+.17*rnd(),phase:rnd(),height:.979+.044*rnd(),width:.935+.124*rnd(),head:rnd()*TAU})
 }
 let prev=-1;
 const pick=()=>{let k=Math.floor(looks.length*rnd());if(k===prev)k=(k+3)%looks.length;return prev=k};
 // Keep longitudinal spacing constant within each stream. Groups have
 // equal speeds but individual stride lengths and footfall phases.
 for(const dir of [-1,1]){
  const count=dir>0?39:33;
  for(let i=0;i<count;i++){
   const m=(i+.18+.56*rnd())*length/count,idx=pick();
   add(m,dir,0,idx);
   if(dir>0&&rnd()<.41)add(m,dir,1,(idx+1+Math.floor(10*rnd()))%looks.length)
  }
 }
 for(const m of [321,394,515,608,714,949,1005,1118,1209,1285]){
  const pair=rnd()<.48;
  add(0,0,0,pick(),atBench(D,m,pair?-.43:.12));
  if(pair)add(0,0,0,pick(),atBench(D,m,.43))
 }
 return people
}
const world=new T.Matrix4(),local=new T.Matrix4(),chest=new T.Matrix4(),euler=new T.Euler();
const joint=new T.Vector3(),v=new T.Vector3();
function pose(data,row,p,time,vel){
 const scale=p.size,sit=!!p.seat,still=!!p.still,phase=(p.phase+time*vel/(p.stride*scale))%1;
 const t=TAU*phase,wave=still?0:cos(t),sway=still?0:sin(t),breath=time*2.35+p.head;
 const lift=sit?.536/scale:still?.98:.917-.021*cos(2*t-.13);
 const cx=sit?0:.025*sway,twist=sit?.061*sin(breath*.33):-.112*wave;
 function matrix(n,m){
  const a=m.elements;
  let k=(n+row*nJoints)*12;
  for(let i=0;i<3;i++){data[k++]=a[i];data[k++]=a[i+4];data[k++]=a[i+8];data[k++]=a[i+12]}
 }
 function part(n,x,y,z,rx=0,ry=0,rz=0){
  local.makeRotationFromEuler(euler.set(rx,ry,rz,'YXZ')).setPosition(x,y,z);matrix(n,local)
 }
 part(1,cx,lift,0,0,-twist*.73,sit?0:.038*sway);
 chest.makeRotationFromEuler(euler.set((sit?.128:.049)+.009*sin(breath),twist,sit?0:.015*sway,'YXZ')).setPosition(cx,lift+.0025*sin(breath),0);
 matrix(0,chest);joint.set(0,.614,.012).applyMatrix4(chest);
 const glance=.11*sin(.63*time+p.head)+(sit?.31:p.pair?-.48:.11)*smooth(sin(p.head*.4+time*.91),-.3,.5);
 part(2,joint.x,joint.y,joint.z,(sit?.12:.009)+.026*sin(breath),glance+twist*.32,-.023*cos(breath));
 for(const side of [-1,1]){
  const k=side<0?3:8,mode=looks[p.variant][5];
  const armx=mode.includes('f')?.171:.193;
  joint.set(side*armx,.436,-.012).applyMatrix4(chest);
  const ax=sit?-.55+.092*sin(p.head):.126+.048*sin(p.head)+(.336+.046*cos(p.head))*wave*side;
  const az=side*(sit?.025:.169+.022*sin(breath));
  part(k,joint.x,joint.y,joint.z,ax,twist*.55,az);
  joint.set(0,-.309,0).applyMatrix4(local);
  part(k+1,joint.x,joint.y,joint.z,sit?-1.108-.072*sin(p.head):ax-.36+.054*sin(t*side)+.098*cos(p.head),-side*(sit?.33:.12),-side*(sit?.09:.046));
  const hipX=cx+side*(sit?.113:.091),hipZ=sit?0:.012*wave*side;
  if(sit){
   const ankle=.096;
   const by=ankle+.445;
   const a=atan2(-.431,lift-by);
   part(k+2,hipX,lift,0,a);
   part(k+3,hipX,by,.431,-.137);
   part(k+4,hipX,ankle,.492,0,.108*side);
   continue
  }
  if(still){
   part(k+2,hipX,lift,0,-.03);part(k+3,hipX,lift-.445,.013,.03);part(k+4,hipX,.096,0,0,.13*side);
   continue
  }
  // Two-link inverse kinematics. During the support phase the ankle travels
  // back at the ground speed. The rear heel peels off before the knee lifts.
  const u=(phase+(side<0?.5:0))%1;
  const swing=clamp((u-.54)/.46,0,1);
  const z=u<.54?(.251-u)*p.stride:lerp(-.289,.251,smooth(swing,.07,.87))*p.stride;
  const heel=smooth(u,.405,.62)*(1-smooth(u,.63,.88));
  const toe=1-smooth(Math.min(u,1-u),.005,.09);
  const tilt=.75*heel-.201*toe;
  const y=.096+.124*heel+.014*toe+.046*sin(PI*swing);
  const dz=z-hipZ,dy=lift-y;
  const a=atan2(-dz,dy)-Math.acos(clamp(hypot(dz,dy)/.89,0,1));
  const by=lift-.445*cos(a),bz=hipZ-.445*sin(a);
  part(k+2,hipX,lift,hipZ,a);
  part(k+3,hipX,by,bz,atan2(bz-z,by-y));
  part(k+4,hipX,y,z,tilt,.077*side)
 }
}
// A motionless figure baked into plain arrays, for staff and guests indoors.
export function figure(look,{seat=false,turn=0}={}){
 const g=character(look,true),data=new Float32Array(nJoints*12);
 const variant=look[5].includes('f')?1:0;
 pose(data,0,{size:1,seat,still:!seat,variant,phase:0,stride:1,head:turn},turn,0);
 const p=g.attributes.position.array,n=g.attributes.normal.array,j=g.attributes.bodyPart.array;
 const P=new Float32Array(p.length),N=new Float32Array(p.length);
 for(let i=0;i<j.length;i++){
  const o=j[i]*12,k=i*3;
  for(let a=0;a<3;a++){
   const m=o+a*4;
   P[k+a]=data[m]*p[k]+data[m+1]*p[k+1]+data[m+2]*p[k+2]+data[m+3];
   N[k+a]=data[m]*n[k]+data[m+1]*n[k+1]+data[m+2]*n[k+2]
  }
 }
 return {P,N,C:g.attributes.color.array,I:g.index.array}
}
function fabric(texture){
 const m=new T.MeshStandardMaterial({roughness:.8,vertexColors:true});
 m.customProgramCacheKey=()=>'bw-prom-pedestrian';
 m.onBeforeCompile=shader=>{
  shader.uniforms.walkCycle={value:texture};
  shader.vertexShader=`
   uniform highp sampler2D walkCycle;
   attribute float bodyPart;
   attribute float weave;
   varying vec4 clothInfo;
   attribute float personIndex;
   mat4 readPose(){
    ivec2 uv=ivec2(3.*bodyPart,personIndex);
    vec4 x=texelFetch(walkCycle,uv,0);
    vec4 y=texelFetch(walkCycle,uv+ivec2(1,0),0);
    vec4 z=texelFetch(walkCycle,uv+ivec2(2,0),0);
    return transpose(mat4(x,y,z,vec4(0.,0.,0.,1.)));
   }
   `+shader.vertexShader
    .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      mat4 posed=readPose();
      clothInfo=vec4(position,weave);
      objectNormal=mat3(posed)*objectNormal;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed=(posed*vec4(transformed,1.)).xyz;`);
  shader.fragmentShader='varying vec4 clothInfo;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    // Woven shading, irregular pressure folds and fabric grain. The
    // pattern follows the bones so it stays still on moving clothes.
    vec3 localP=clothInfo.xyz;
    vec2 gUV=vec2(localP.x+.39*localP.z,localP.y);
    float broad=sin(31.*gUV.x+11.*gUV.y);
    float crease=sin(74.*gUV.y+5.*broad+2.7*sin(13.*gUV.y));
    float pixel=max(length(dFdx(localP)),length(dFdy(localP)));
    float grain=fract(52.982*fract(dot(floor(gUV*900.),vec2(.06711,.00583715))))-.5;
    float fibers=sin(606.*gUV.x+1.6*crease+1.3*sin(38.*gUV.y));
    float falloff=1.-smoothstep(.006,.036,pixel);
    float micro=1.-smoothstep(.002,.011,pixel);
    float fabric=float(clothInfo.w>.5&&clothInfo.w<2.5);
    float hair=float(abs(clothInfo.w-3.)<.1);
    float ridge=smoothstep(.15,.83,crease);
    float crumple=.046*broad+.043*crease-.155*pow(ridge,5.);
    float fold=crumple*(.42+.58*smoothstep(.00,.2,abs(localP.y-.31)));
    diffuseColor.rgb*=1.+fabric*(falloff*fold+micro*(.26*grain+.028*fibers))+hair*micro*(.155*fibers+.34*grain);
  `);

 };
 return m
}
function shade(count){
 // Static district shadow maps need not be refreshed at every moving step.
 // A soft contact patch and sun-aligned penumbra travel with each figure.
 const g=new T.PlaneGeometry(1,1);g.rotateX(-PI*.5);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`varying vec2 coord;void main(){coord=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 coord;void main(){float a=dot(coord,coord);gl_FragColor=vec4(.046,.036,.03,.34*max(0.,exp(-16.*a)-.02));}`
 });
 const mesh=new T.InstancedMesh(g,m,count*2);mesh.frustumCulled=false;mesh.renderOrder=3;mesh.name='Walkers • contact shadows';return mesh
}
export function createWalkers(D){
 const group=new T.Group();group.name='Sava • pedestrians';
 const people=population(D);
 const data=new Float32Array(nJoints*12*people.length);
 const tx=new T.DataTexture(data,3*nJoints,people.length,T.RGBAFormat,T.FloatType);
 tx.needsUpdate=true;
 const cloth=fabric(tx),batches=[];
 for(let i=0;i<looks.length;i++){
  const size=people.filter(p=>p.variant===i).length;
  const pair=[];
  for(const fine of [false,true]){
   const g=character(looks[i],fine);
   g.setAttribute('personIndex',new T.InstancedBufferAttribute(new Float32Array(size),1).setUsage(T.DynamicDrawUsage));
   const b=new T.InstancedMesh(g,cloth,size);b.name='Pedestrian '+i+(fine?' • portrait':' • distant');
   b.frustumCulled=false;b.receiveShadow=true;b.instanceMatrix.setUsage(T.DynamicDrawUsage);
   group.add(b);pair.push(b)
  }
  batches.push(pair)
 }
 const shadow=shade(people.length);group.add(shadow);
 members.set(group,{people,data,tx,batches,shadow});
 updateWalkers(group,0,null,false);return group
}
export function updateWalkers(group,timeSeconds,camera,walking){
 const state=members.get(group);
 if(!group.visible||!state)return;
 const time=Number.isFinite(timeSeconds)?timeSeconds:0;
 const {data,tx,batches,shadow,people}=state;
 for(const b of group.children)b.count=0;
 const eye=camera?.position;
 for(let i=0;i<people.length;i++){
  const p=people[i],dir=p.dir;
  const vel=dir>0?1.232:1.347;
  let m=((p.m+vel*dir*time)%length+length)%length;
  if(p.pair)m-=.23+1.06*(interval(m,start-12,end+10,19)+interval(m,759,1018,12));
  if(m<0)m+=length;
  const [x,y,z,angle]=p.seat||place(m,dir,p.pair,p.jitter);
  const d=walking&&eye?hypot(x-eye.x,z-eye.z):Infinity;
  if(walking&&d>355)continue;
  // Do not fill the entire viewport with a shoulder while the user
  // steps to a side at the narrowest stretch by the survey benches.
  if(walking&&d<.35)continue;
  const kind=looks[p.variant],size=p.size=p.height*kind[6],w=p.width*kind[7];
  const mesh=batches[p.variant][+(d<35)];
  pose(data,i,p,time,vel);
  world.makeRotationY(angle).scale(v.set(w,size,size)).setPosition(x,y,z);
  mesh.geometry.attributes.personIndex.array[mesh.count]=i;
  mesh.setMatrixAt(mesh.count++,world);
  if(d<93||!walking){
   const ramp=interval(m,start,end,1),h=p.seat?0:ramp*(1.24*PI/bridge[1])*cos((m-start)*PI/bridge[1]);
   world.makeRotationY(angle).multiply(local.makeRotationX(-h*dir)).scale(v.set(1.03,1,1.27)).setPosition(x,y+.022,z);
   shadow.setMatrixAt(shadow.count++,world);
   if(!p.seat&&h===0){
    world.makeRotationY(2.22).scale(v.set(.87,1,2.38)).setPosition(x+.50,y+.019,z-.38);
    shadow.setMatrixAt(shadow.count++,world)
   }
  }
 }
 tx.needsUpdate=true;
 for(const b of group.children){
  b.visible=!!b.count;
  if(!b.visible)continue;
  b.instanceMatrix.needsUpdate=true;
  const a=b.geometry.attributes.personIndex;if(a)a.needsUpdate=true
 }
}
