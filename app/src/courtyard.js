import * as T from 'three';
import {Batch,along,random,mul} from './geo.js';

// Block 17b. Outer alignments from mapped ways. Lengths inside tower
// setbacks, frame spacing, finishes and clearance are inferred.
export function createLink(b){
 const group=new T.Group(),B=new Batch(),G=new Batch(),r=b.foot[0],perla=b.id==='w1507560696';
 const start=along(r[0],r[3],.5),end=along(r[1],r[2],.5);
 const scale=Math.hypot(end[0]-start[0],end[1]-start[1]);
 const a=along(start,end,-3.65/scale),d=along(start,end,1+(perla?15.48:10.7)/scale);
 const at=t=>along(a,d,t),n=Math.ceil(Math.hypot(d[0]-a[0],d[1]-a[1])/1.47);
 const y=4.18,W=perla?3.96:4.15;
 B.strip(a,d,0,W+.18,y,.43,0xc0ad8e,0x948a7b);
 B.strip(a,d,0,W+.28,7.26,.32,0xeae3d8,0xb7b7ae);
 for(const side of [1,-1]){
  const o=side*W*.5;
  for(let i=0;i<n;i++){
   const u=at(i/n),v=at((i+1)/n);
   G.strip(u,v,o,.043,y+.42,2.67,mul(0x7094a6,.74+.32*Math.abs(Math.sin(i*.94))));
   B.strip(u,at((i+.055)/n),o,.15,4.59,2.68,0x354752);
  }
  for(const [h,c] of [[4.56,0x4b5457],[5.49,0x85745b],[7.22,0x434847],[7.57,0xe4d8c0]])B.strip(a,d,o,.14,h,.062,c);
 }
 group.name=b.name;
 group.add(B.mesh(undefined,'Deck and bronze frames'),G.mesh(new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,metalness:.18,roughness:.27}),'Gallery glazing'));
 return group;
}

export function courtyard(D){
 const b=new Batch(),rnd=random(2160),tau=Math.PI*2;
 const ring=(x,z,a,c,rot=0,n=28,f=1)=>Array.from({length:n},(_,i)=>{
  let t=tau*i/n,p=a*Math.cos(t)*f,q=c*Math.sin(t)*f;
  return [x+p*Math.cos(rot)-q*Math.sin(rot),z+p*Math.sin(rot)+q*Math.cos(rot)]
 });
 const circle=(x,z,r,y,Y,c,top=c,n=16)=>{let l=ring(x,z,r,r,0,n);b.wall(l,y,Y,c);b.top([l],Y,top)};
 const border=(l,w,y,h,c,top=c)=>l.forEach((v,i)=>b.strip(v,l[(i+1)%l.length],0,w,y,h,c,top));
 const overlay=(l,h,c)=>b.top([l],h,c);
 function leaves(x,z,y,size,tone){
  const layers=[[.41,0],[.94,.39],[.76,1.05],[.3,1.42]].map(([r,H],k)=>ring(x,z,r*size,r*.93*size,k*.32,7).map(([X,Z])=>[X,y+(H+(k===3?0:rnd()*.14))*size,Z]));
  for(let k=0;k<3;k++)for(let i=0;i<7;i++){
   let j=(i+1)%7,A=layers[k],C=layers[k+1];
   b.quad(A[i],C[i],C[j],A[j],mul(tone,.69+k*.17+rnd()*.19))
  }
  const cap=layers[3];overlay(cap.map(([x,_,z])=>[x,z]),Math.max(...cap.map(a=>a[1])),tone);
 }
 function tree(x,z,h,size,tone){
  circle(x,z,.13*size,h,h+2.49*size,0x594e43,0x5b4633,7);
  for(let i=0;i<4;i++){let a=tau*i/4;leaves(x+Math.cos(a)*size*.62,z+Math.sin(a)*size*.62,h+(1.54+rnd()*.41)*size,size*1.03,tone)}
  leaves(x,z,h+2.39*size,size*1.03,tone)
 }
 function benches(l,i0,i1,H=.48){
  for(let i=i0;i<i1;i++){
   let p=l[i%l.length],q=l[(i+1)%l.length];
   b.strip(p,q,0,.62,-.09,H,0xc9beab);
   for(let k=-2;k<=2;k++)b.strip(p,q,k*.123,.117,H-.09,.105,0xad7951,0xc59367)
  }
 }
 function garden(x,z,a,c,angle,tone){
  let l=ring(x,z,a,c,angle);
  b.wall(l,-.09,.34,0xb9ac94);overlay(l,.34,0x95ac66);
  border(l,.21,.34,.12,0xe3d6c1);
  benches(l,1,7);
  for(let i=0;i<18;i++){
   let t=rnd()*tau,r=rnd()*.67+.11,s=rnd()*.54+.53;
   const X=Math.cos(t)*a*r,Z=Math.sin(t)*c*r;
   leaves(x+X*Math.cos(angle)-Z*Math.sin(angle),z+X*Math.sin(angle)+Z*Math.cos(angle),.34,s,[0x658842,0x809544,0xb1b364,0x577543,0x77865a][i%5])
  }
  tree(x,z,.34,1.56+rnd()*.74,tone)
 }
 const pond=D.layers.basin.find(p=>p[0][0][0]<-100&&p[0][0][0]>-160)[0];
 // Follow the mapped edge. A thin raised coping avoids z-fighting on the paving.
 b.wall(pond,-.1,.07,0x887f71);overlay(pond,.07,0x5b9da7);
 border(pond,.34,-.1,.27,0xd8cbbb,0xe2dacc);
 for(let [x,z,r] of [[-132,-114,1.06],[-119,-107,.86]]){
  circle(x,z,r,.07,.35,0xafa796,0x708741);
  tree(x,z,.35,1.28,0xeeead6)
 }
 for(let i=0;i<4;i++){
  const arc=ring(-132.4,-100.8,14.2-i*.73,7.54-i*.57,.1,56);
  for(let j=40;j<56;j++)b.strip(arc[j],arc[(j+1)%56],0,.87,-.084,.3+i*.145,0xbab4a5,0xd5ccba);
 }
 for(const [x,z,a,c,t,C] of [[-151,-119,7.6,4.7,.2,0x63833b],[-145,-104,5.63,4.4,1.38,0xc38485],[-130,-100,6,3,.6,0x788949],[-109,-113.5,2.75,4.8,-.25,0xedc1c4],[-101,-91,5,3.5,-.4,0x788d50],[-80,-89,7,3.2,.37,0xf6e8c9],[-91,-78,10.9,5.1,-.54,0x778e44],[-69,-100.1,3.3,4,.3,0x83a244],[-149,-94.5,8.5,2.97,.1,0x9ba558],[-162,-105,9.3,3.56,-1.2,0x6a8e55],[-70.5,-77,9,3.75,1.4,0xe2bec0],[-132,-125.2,9,2.67,.08,0xebd2d7],[-110,-99,4,2.5,-1.16,0x7f9c50],[-80,-67,7.45,3.75,.65,0x799843],[-102,-70,5.63,2.7,.64,0xd3989a]])garden(x,z,a,c,t,C);
 for(const [r,w] of [[14.8,.74],[16.4,.15],[16.86,.18],[17.31,.15]])border(ring(-89.39,-111.49,r,r,0,76),w,.046,0,0xb99377);
 for(let j=0;j<8;j++){
  const t=.28+j*.251,x=-89.39+Math.cos(t)*15.71,z=-111.49+Math.sin(t)*15.71;
  circle(x,z,.53,-.075,.62,0x544e41,0x526132);leaves(x,z,.6,.51,0x748f51)
 }
 // Inlaid arcs, drain channels and low lamps along the garden walk.
 const sweep=(cx,cz,a,c,rot,lo,hi,base)=>{
  for(let k=0;k<3;k++){
   let l=ring(cx,cz,a+k*.77,c+k*.77,rot,104);
   for(let j=lo;j<hi;j++)b.strip(l[j%104],l[(j+1)%104],0,k===0?.66:.125,base+k*.003,0,k===0?0xc0ad95:0xb28f77)
  }
 };
 sweep(-129,-108,20.44,12.5,.4,59,107,.009);
 sweep(-134,-108,22.64,14,.18,12,53,.006);
 sweep(-88,-68,22.74,16.3,-.6,51,80,.003);
 for(const [x,z] of [[-144,-121],[-135,-121],[-123,-118.5],[-118,-116],[-112,-107],[-117,-94],[-131,-93.8],[-142,-98],[-104,-89],[-85,-93],[-74,-89],[-82,-78]]){
  circle(x,z,.185,-.09,.77,0x675a4b,0x534b47,9);
  circle(x,z,.15,.77,.94,0xffe6ae,0xffe3bd,9);circle(x,z,.18,.94,.98,0x706656,0x706656,9);
 }
 // Café tables in the pocket plaza between the cycleway and the podium.
 const cafes=[[-69,-345],[-59.9,-325],[-74.5,-321.8]];
 for(let [x,z] of cafes){
  const legs=ring(x,z,2.29,2.29,0,8),cap=ring(x,z,.52,.52,0,8);
  circle(x,z,.052,-.13,3.1,0x786952);
  for(let i=0;i<8;i++){
   const j=(i+1)%8,p=(l,i,h)=>[l[i][0],h,l[i][1]];
   b.quad(p(legs,i,2.43),p(cap,i,3.02),p(cap,j,3.02),p(legs,j,2.43),i%2?0xede1ca:0xf9edd9)
  }
  overlay(cap,3.02,0xfaf4e5);b.wall(legs,2.21,2.43,0xd3c5a6);
  circle(x,z,.69,.66,.76,0xb89469);
  for(let j=0;j<4;j++){
   let a=tau*j/4+.4;
   b.box(x+1.12*Math.cos(a),-.09,z+1.12*Math.sin(a),.48,.5,.5,0x8c694d,a);
   b.box(x+1.36*Math.cos(a),.35,z+1.36*Math.sin(a),.09,.49,.5,0xa78360,a)
  }
 }
 for(const [x,z] of [[-72.8,-349],[-74.7,-333],[-61.8,-318],[-76,-315.3]]){
  circle(x,z,.7,-.09,.66,0xb9b09b,0x66734c,12);leaves(x,z,.64,.81,0x7d994d)
 }
 return b.mesh(undefined,'Perla and Riviera garden · Sava terraces')
}
