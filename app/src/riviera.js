/*
 * RMJM, Block 17b. Plan-derived interpretation, not survey geometry.
 * Level plans 105, 1004 and 106: belgradewaterfront.com/static/uploads/2026/04/BW_RIVIERA.pdf
 * Slab cadence, roof silhouette and amenity pavilion: rmjm.com/portfolio/bw-riviera/
 * Positions use OSM 1284485025, 1507560699 and 1507560694. X points inland.
 */
import * as T from 'three';
import {Batch,random,along,mul,localBox} from './geo.js';
const ivory=0xf5eddf, champagne=0xd1ae7d, graphite=0x354347;
const glassMat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,metalness:.14,roughness:.28});
const trimMat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,metalness:.11,roughness:.49});
const loop=(p,f)=>p.forEach((v,i)=>f(v,p[(i+1)%p.length],i));
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
function curtain(B,a,b,y,h,c,light=1){
 const n=B.c.length;
 B.quad([a[0],y,a[1]],[a[0],y+h,a[1]],[b[0],y+h,b[1]],[b[0],y,b[1]],c);
 for(let i=0;i<12;i++)B.c[n+i]*=(i<3||i>8) ? .72 : light;
}
function offset(a,b,d){
 let u=b[0]-a[0],v=b[1]-a[1],s=d/Math.hypot(u,v);
 return [[a[0]+s*v,a[1]-s*u],[b[0]+s*v,b[1]-s*u]];
}
function prism(B,p,y,h,col,top,under){
 B.wall(p,y,y+h,col);B.top([p],y+h,top);
 if(under)B.top([p],y,under);
}
export function createRiviera(b){
 const group=new T.Group(),S=new Batch(),W=new Batch(),R=new Batch(),F=new Batch(),rand=random(17021);
 const [x,z,,,angle]=localBox(b.parts[0][0][0]);
 group.position.set(x,0,z);group.rotation.y=-Math.atan(Math.tan(angle));
 group.name='BW Riviera · 17b';
 const H=b.height,G=5.1,typ=(H-G-5.8)/24;
 const glazing=[0x476377,0x6a899a,0x5b798b,0x88a5b1,0x768c98,0x597781,0x475f70,0x819299];
 // Two double-storey rhythms slip past each other at the central notch.
 const slab=(i)=>{
   const p=i===25?1:(i-1)%4<2?0:1, q=i>22?0:1-p;
   const L=p?-14.2:-17.1,M=p?2.1:-4.3,N=q?14.1:12.5;
   const A=q?6.7:8.7,B=p?14.7:13.21;
   const C=i===25?-31.15:i>=23?-30.18:p?-31.78:-30.92;
   const D=i===25?-31.95:i>=22?-29.62:q?-31.95:-31.24;
   const E=i===25?29.35:q?29.75:30.81;
   const K=i===25?31.9:p?30.68:31.9;
   return [[C,-9.6],[-28.8,-9.6],[-28.8,-14.5],[L,-14.5],[L,-10.65],[-5.65,-10.65],[-5.65,-14.45],[N,-14.45],[N,-10.6],[24.4,-10.6],[24.4,-12.7],[K,-12.7],[K,0],[E,0],[E,10.35],[16.4,10.35],[16.4,7.63],[10.55,7.63],[10.55,B],[M,B],[M,12.86],[-10,12.86],[-10,7.1],[-17,7.1],[-17,A+2.18],[D,A+2.18],[D,-.3],[C,-.3]];
 };
 const skin=[[-28.53,-9.28],[-16.9,-9.28],[-16.9,-10.47],[-5.45,-10.47],[-5.45,-12.19],[3.62,-12.19],[3.62,-9.68],[24.26,-9.68],[24.26,-10.42],[29.1,-10.42],[29.1,-.28],[27.83,-.28],[27.83,6.53],[16.1,6.53],[16.1,7.39],[10.3,7.39],[10.3,11.06],[2,11.06],[2,10.73],[-9.82,10.73],[-9.82,6.83],[-17.18,6.83],[-17.18,6.97],[-29.03,6.97],[-29.03,-.35],[-28.53,-.35]];
 function facade(ring,y,h,i,ground=false){
  loop(ring,(a,d,k)=>{
   const len=Math.hypot(a[0]-d[0],a[1]-d[1]);
   if(len<.52){curtain(S,a,d,y,h,graphite);return}
   const n=Math.max(1,Math.round(len/(ground?1.83:1.55)));
   const [u,v]=offset(a,d,.049);
   const accent=(k===18||k===1||k===8)&&!ground;
   const seed=glazing[Math.floor(rand()*glazing.length)];
   for(let j=0;j<n;j++){
    const left=along(a,d,j/n),right=along(a,d,(j+1)/n);
    const l=along(u,v,j/n),r=along(u,v,(j+1)/n);
    const curtainShade=rand(),open=rand();
    let col=ground?0x455b61:(j%3===0?seed:glazing[Math.floor(rand()*glazing.length)]);
    if(curtainShade<.11)col=curtainShade<.032?0xc2a381:0xb0aaa0;
    curtain(W,left,right,y,h,mul(col,(.71+.28*i/25)*(.81+.36*rand())),1.44);
    if(open<.27&&!ground){
     const u0=along(l,r,.09),u1=along(l,r,.27+.44*rand());
     const drop=rand()<.52?h:1+rand();
     curtain(W,u0,u1,y+h-drop,drop,open<.08?0xada494:0xa3a5a0,1.08);
    }
    const bar=accent&&j===0 ? .34 : .068;
    curtain(R,l,along(l,r,bar),y,h,accent&&j===0?champagne:graphite);
    if((j+2)%4===0||j===0){
     const m=ground ? .24 : .128;
     S.box(l[0],y,l[1],m,h,m,ground?0xad9373:0x69716e);
    }
   }
   curtain(R,u,v,y+h-(ground ? .95 : .16),ground ? .12 : .16,graphite);
   if(ground)curtain(R,u,v,y,.26,0x61584d);
  });
 }
 function rail(a,d,y,deep=false){
   const [u,v]=offset(a,d,-.115);
   const length=Math.hypot(a[0]-d[0],a[1]-d[1]);
   if(length<.21)return;
   const n=Math.max(1,Math.round(length/1.76));
   const tint=[0xa7bdc3,0x91aab3,0x7d99a6,0x97b1bc][Math.floor(rand()*4)];
   for(let j=0;j<n;j++){
    const l=along(u,v,j/n),r=along(u,v,(j+.987)/n);
    curtain(W,l,r,y+.055,deep?1.02:.87,mul(tint,.88+.14*rand()),1.19);
    curtain(R,l,along(l,r,.026),y+.04,1.07,0xadb8ba);
   }
   curtain(R,u,v,y+1.062,.056,0x5a676a);
   curtain(R,u,v,y,.066,0xc0bbb0);
 }
 function plate(outer,y,thickness=.47,roof=false){
   prism(S,outer,y-thickness,thickness,ivory,roof?0xb7b2aa:0xcebc9f,0xcda674);
   loop(outer,(a,d)=>{
    const [u,v]=offset(a,d,.012);
    curtain(R,u,v,y-thickness,.066,champagne);
   });
 }
 function seat(x,y,z,rot=0){
  const c=rand()<.5?0xd4c9b9:0xc2bdb2;
  F.box(x,y,z,1.86,.37,.67,0x806954,rot);
  F.box(x,y+.37,z,1.88,.17,.72,c,rot);
  F.box(x-.28*Math.sin(rot),y+.51,z+.28*Math.cos(rot),1.88,.44,.17,c,rot);
 }
 function planters(x,y,z){
   F.box(x,y,z,.73,.68,.67,0x9e8d77);
   for(let j=0;j<3;j++)F.box(x+rand()*.45-.23,y+.65,z+rand()*.31-.15,.42,.3+rand()*.51,.46,j===0?0x617852:0x778858,rand()*2);
 }
 // Recessed entrance lobby and a one-storey north wing matching the second part.
 const podium=[[-28.5,-8.7],[-10,-8.7],[-10,-10.5],[24.73,-10.5],[24.73,6.25],[9.2,6.25],[9.2,9.28],[-8,9.28],[-8,5.6],[-28.5,5.6]];
 facade(podium,.12,G-.58,0,true);
 prism(S,podium,.02,.18,0xbfb8ab,0xcfcabd);
 for(let x of [-27.8,-18.3,-9.6,1.8,9.2,18.3,26.8]){
   for(let side of [-1,1]){
    let z=side<0?-10.62:8.14;
    S.box(x,.12,z,.54,G-.58,.54,0xcbbba1);
    F.box(x,.14,z,.68,.19,.68,0x80684c);
   }
 }
 S.box(.3,3.98,10.82,10.75,.39,3.62,0x574b3e);
 for(let x of [-4.6,5.2])S.box(x,.13,11.97,.41,3.88,.41,champagne);
 for(let j=0;j<14;j++)R.box(.3,3.93,9.32+j*.232,10.4,.05,.058,0xf0cd91);
 for(let j=0;j<3;j++)S.box(.3,.08+j*.08,11.56-j*.23,10-j*.37,.08,4.7-j*.47,0xd4ccbf);
 const north=rect(14.24,-29.85,19.65,30.50);
 facade(rect(14.24,-29.85,18.54,29.24),.1,4.43,0,true);
 plate(north,4.95,.49,true);
 // This connector sits inside the footprint of the tower's overhang.
 facade(rect(14.24,-12.78,18.54,4.76),.10,4.42,0,true);
 S.box(14.24,4.38,-12.78,19.65,.23,4.64,ivory);
 // Lobby doors, brass handles and a backlit metal fascia.
 for(let j=0;j<4;j++){
   let x=-2.46+j*1.38;
   F.box(x,.13,9.42,1.35,3.77,.12,0x54666a);
   F.box(x+.635,.13,9.49,.078,3.76,.08,0xb99864);
   F.box(x+.46,.78,9.56,.086,1.82,.08,0xe6bf77);
 }
 F.box(-.38,3.62,9.51,5.79,.31,.16,0x917456);
 for(let x of [-4.33,4.93]){
   for(let j=-3;j<=3;j++)F.box(x+j*.18,.12,9.44,.095,3.86,.19,0x8e684d);
 }
 loop(north,(a,d)=>S.strip(a,d,-.12,.24,4.95,.31,ivory));
 for(let j=0;j<7;j++){
   S.box(14.24,.14,-43.1+j*4.38,19.26,4.33,.24,0xc7b598);
   S.box(14.24,4.97,-43.1+j*4.38,17.74,.06,.05,0x8c8e87);
 }
 for(let i=0;i<2;i++){
   let x=9.9+i*8.6;
   S.box(x,4.95,-30.2,5.88,.14,18.17,0x6c787b);
   S.box(x,5.09,-30.2,5.45,.055,17.75,0x96a6a7);
   for(let j=0;j<9;j++)R.box(x,5.14,-38.82+j*2.15,5.63,.068,.07,0xc9cdca);
 }
 for(let i=1;i<=24;i++){
   const y=G+(i-1)*typ,ring=slab(i);
   plate(ring,y);
   facade(skin,y,typ-.435,i);
   loop(ring,(a,d,j)=>{
    if(![4,8,16,22].includes(j))rail(a,d,y);
   });
   // Vertical privacy screens coincide with the ends of the projecting bays.
   for(let x of [-23.8,-4.95,6.3,21.7]){
     let z=x===-23.8?-11.61:x===-4.95?-13.23:x===6.3?-11.75:8.20;
     F.box(x,y,z,.095,typ-.47,x===-4.95?1.94:2.99,0x8a9b9f);
   }
   if(i%3!==0)seat(-24.4,y,-12.7);
   if(i%4!==2)seat(7.7,y,12.18);
   if(i%4===0&&i<22)seat(-30.06,y,3.63,Math.PI/2);
   if(i%3===2)planters(-26.6,y,-13.21);
   if(i%4===1)planters(9.1,y,12.04);
   if(i%5===1)planters(19.3,y,8.9);
   if(i%4===2||i%4===1)seat(23.4,y,9.23);
   if(i%5===3)seat(28.91,y,3.46,Math.PI/2);
   if(i%4!==1)seat(1.3,y,-13.21);
   if(i%4===0)planters(29.72,y,-10.51);
   if(i%3===0)planters(17.31,y,9.52);
   if(i%4===1||i%4===0){
    F.box(4.5,y,12.07,.23,.55,.23,0x775944);
    F.box(4.5,y+.55,12.07,1.3,.1,.76,0xbb976b);
   }
 }
 // Recessed 25th floor with a Sava-facing deck and private plunge pool.
 const y=G+24*typ;
 const terrace=slab(25);
 plate(terrace,y,.58);
 loop(terrace,(a,d)=>rail(a,d,y,true));
 const pent=[[-22,-8.25],[-7,-8.25],[-7,-9.31],[8,-9.31],[8,-8.04],[24.2,-8.04],[24.2,6.57],[8.95,6.57],[8.95,9.38],[-8.75,9.38],[-8.75,6.05],[-22,6.05]];
 facade(pent,y,3.84,25);
 const rim=pent.map(([x,z])=>[x+Math.sign(x)*.49,z+Math.sign(z)*.47]);
 plate(rim,y+4.49,.71,true);
 loop(rim,(a,d)=>S.strip(a,d,-.12,.24,y+4.46,.24,ivory));
 F.box(-28.14,y,-.15,4.56,.28,12.42,ivory);
 F.box(-28.14,y+.28,-.15,4.14,.06,11.86,0x55adbb);
 for(let i=0;i<32;i++){
   const x=-29.93+(i*1.153)%3.28,z=-5.66+(i*2.863)%10.88;
   F.box(x,y+.34,z,.15+(i%6)*.11,.011,.036,0x95d1d1,i*.63);
 }
 for(let i=0;i<3;i++)F.box(-23.66,y+.02,-4.3+i*2.16,2.1,.38,.84,0xe8dec9);
 for(let x of [-25.62,-22.94])for(let z of [7.6,4.76])F.box(x,y,z,.16,3.13,.16,0x8c6746);
 for(let j=0;j<9;j++)F.box(-24.28,y+3.1,4.62+j*.39,3.54,.19,.19,0x996c49);
 for(let x of [-25.62,-22.94])F.box(x,y+3.0,6.17,.18,.16,3.45,0x735033);
 seat(-24.3,y,6.8);
 for(let j=0;j<3;j++)seat(2+j*2.48,y,11.38);
 for(const [x,z] of [[-25,-12.1],[-20,-12.7],[-12,-9.45],[-2,-12.4],[6,-12.4],[19.1,-9.4],[26.8,-10.51]])planters(x,y,z);
 const roof=y+4.49;
 S.box(.5,roof,0,15.77,1.29,5.36,0xcfc7b8);
 for(let j=0;j<5;j++) S.box(-5+j*2.81,roof+1.25,0,.146,.06,5.18,0xaaa79c);
 for(const x of [-14.45,15.58]){
  S.box(x,roof,-.36,7.3,.39,5.54,0x858889);
  for(let i=0;i<3;i++)for(let j of [-1,1]){
    F.box(x-2.37+i*2.37,roof+.39,-.36+j*1.29,1.88,.59,1.95,0xcdcbc4);
    F.box(x-2.37+i*2.37,roof+.98,-.36+j*1.29,1.22,.065,1.22,0x72797b);
  }
  for(const s of [-1,1])for(let i=0;i<5;i++)F.box(x,roof+.15+i*.206,-.36+s*2.84,7.5,.117,.096,0xa2a39b);
 }
 group.add(S.mesh(undefined,'Riviera • plates and plinth'),W.mesh(glassMat,'Riviera • glass'),R.mesh(trimMat,'Riviera • frames'),F.mesh(undefined,'Riviera • details'));
 return group;
}

// Independently replaceable amenity pavilion between Riviera and Perla.
export function createSpa(b){
 const group=new T.Group(),S=new Batch(),W=new Batch(),R=new Batch(),rnd=random(694);
 group.name='Riviera & Perla • amenity pavilion';
 group.position.set(b.xy[0],0,b.xy[1]);
 const H=b.height,tau=Math.PI*2;
 const ring=(r,n=72)=>Array.from({length:n},(_,i)=>[r*Math.cos(tau*i/n),r*Math.sin(tau*i/n)]);
 const cap=(r,y,h,c,top)=>prism(S,ring(r),y,h,c,top);
 cap(13.45,.025,.34,0xb6a58e,0xd7d0bc);
 for(let i=0;i<2;i++){
  const h=(H-.36)*.5,y=.36+i*h;
  loop(ring(i?11.2:12.7),(a,d,k)=>{
    const tone=i?0x7596a6:0x827d6e;
    curtain(W,a,d,y,h-.13,mul(tone,.76+rnd()*.49),1.37);
    curtain(R,a,along(a,d,.095),y,h,0x3b5055);
    if(k%4===0)S.box(a[0],y,a[1],.21,h,.21,champagne);
  });
  cap(i?11.95:13.12,y+h-.24,.24,0xb5b6b0,0x899490);
 }
 // Continuous louvres taper upwards and turn from brass to cool aluminium.
 for(let i=0;i<24;i++){
   const t=i/23,r=13.28+.94*Math.sin(Math.min(1,t*1.88)*Math.PI)-1.81*t*t+.36*Math.sin(3*t*Math.PI);
   const y=.7+t*(H-.68),col=new T.Color(0xc49356).lerp(new T.Color(0xa6b8bf),Math.min(1,t*1.6));
   const a=ring(Math.max(r, t<.49?13.25:11.85)),inner=ring(Math.max(r-.59,t<.49?12.68:11.35));
   loop(a,(p,q,j)=>{
    if(i<10&&(j===0||j===71||j===41||j===42||j===43))return;
    curtain(R,p,q,y,.109,col);
    const n=(j+1)%a.length,P=(v)=>[v[0],y+.109,v[1]];
    R.quad(P(p),P(inner[j]),P(inner[n]),P(q),col);
   });
 }
 cap(11.62,H,.12,0xa9a18b,0x6a8255);
 cap(9.92,H+.12,.07,0x697956,0x7d915d);
 cap(4.21,H+.2,.22,0xc0ad8e,0x77969b);
 for(let i=0;i<4;i++){
  let a=i*tau/4;
  R.box(0,H+.43,0,8.35,.065,.09,0xccd0c4,a/2);
 }
 // Curving roof beds and irregular low shrubs around the skylight.
 for(let i=0;i<13;i++){
  const a=i*tau/13;
  for(let j=0;j<4;j++){
   const v=a+.021*j,r=9.6+.5*j;
   const x=r*Math.cos(v),z=r*Math.sin(v);
   const patch=(k)=>Array.from({length:7},(_,q)=>[x+Math.cos(q*tau/7)*k,z+Math.sin(q*tau/7)*k]);
   const h=.33+rnd()*.40,c=[0x718658,0x688453,0x8c9358][j%3];
   const p=patch(.78),q=patch(.36);
   loop(p,(a,d,l)=>S.quad([a[0],H+.12,a[1]],[q[l][0],H+h,q[l][1]],[q[(l+1)%7][0],H+h,q[(l+1)%7][1]],[d[0],H+.12,d[1]],c));
   S.top([q],H+h,c);
  }
 }
 group.add(S.mesh(undefined,'Pavilion • roof garden'),W.mesh(glassMat,'Pavilion • glazing'),R.mesh(trimMat,'Pavilion • metallic fins'));
 return group;
}
