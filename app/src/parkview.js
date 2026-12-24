import * as T from 'three';
import {Batch,random,mul,along} from './geo.js';

// Plot 18. The two faces of the corner are framed by separate balcony stacks.
// Envelope from OSM 585508426. Cladding and window groupings interpreted from
// Masinoprojekt, Plot 18, Ulica 0005 and 0018, Basta 0003 and 0037.
// H includes the roof plant screen. Floor spacing and roof equipment inferred.
export function createParkview(b){
 const group=new T.Group(),S=new Batch(),W=new Batch(),B=new Batch(),R=new Batch(),D=new Batch();
 const rnd=random(585508426),r=b.foot[0],H=b.height,G=5.28,roof=H-4.1,P=(roof-G)/(b.levels-1);
 group.name='BW Parkview · plot 18';
 const chalk=0xf5f2e9,ivory=0xe6e1d6,stone=0xbeb9b0,slate=0x5b5e63,ash=0x797b7e,smoke=0x343d46,bronze=0xad7e61;
 const color=(p)=>p[Math.floor(rnd()*p.length)];
 const glass=[0x3f515f,0x697882,0x7d919e,0x4c6676,0x72889a,0x425969,0x62798a];
 const cycle=(ring,fn)=>ring.forEach((a,i)=>fn(a,ring[(i+1)%ring.length],i));
 function cap(ring,y,t,c,top=c){
  S.wall(ring,y-t,y,c);S.top([ring],y,top);S.top([ring],y-t,mul(c,.71))
 }
 // A facade is expressed in metres along its mapped edge. Positive offsets
 // point into the street. Projected slabs are intentionally separate meshes.
 function face(a,d){
  const L=Math.hypot(d[0]-a[0],d[1]-a[1]),u=(d[0]-a[0])/L,v=(d[1]-a[1])/L;
  const pt=(s,y,o)=>[a[0]+s*u+o*v,y,a[1]+s*v-o*u];
  function q(batch,l,h,y,Y,o,c,top){
   batch.quad(pt(l,y,o),pt(l,Y,o),pt(h,Y,o),pt(h,y,o),c);
   if(top){const j=batch.c.length-9,t=mul(top,1);for(let i=0;i<6;i++)batch.c[j+i]=t[i%3]}
  }
  function strip(batch,l,h,y,Y,o,O,c,top){
   batch.strip(along(a,d,l/L),along(a,d,h/L),(o+O)*.5,O-o,y,Y-y,c,top)
  }
  function side(batch,s,y,Y,o,O,c){
   batch.quad(pt(s,y,o),pt(s,Y,o),pt(s,Y,O),pt(s,y,O),c)
  }
  function window(l,h,y,Y,offset,panes,decor=true){
   q(R,l,h,y,Y,offset,smoke);
   for(let j=0;j<panes;j++){
    const x=l+(h-l)*j/panes+.054,X=l+(h-l)*(j+1)/panes-.042,tone=color(glass);
    const shade=rnd()<.155,fall=shade?.22+rnd()*.51:0;
    q(W,x,X,y+.065,Y-.065-(Y-y)*fall,offset+.014,mul(tone,.63),mul(tone,1.29));
    if(shade)q(D,x,X,Y-.065-(Y-y)*fall,Y-.065,offset+.014,color([0xb4aea4,0xcac0a8,0x8c9393]));
    if(decor&&rnd()<.17)q(D,x,x+(X-x)*.19,y+.08,Y-.08,offset+.022,0xb7b5af);
   }
   if(decor)q(R,l-.045,h+.045,y-.045,y+.02,offset+.04,0x8a8881)
  }
  function balcony(l,h,y,Y,depth,c,i,boxed=false,shared=false){
   const edge=depth-.078,shade=c===slate||c===ash,leap=boxed?.15:.04;
   const slab=shade?0x7e8183:chalk;
   q(S,l,h,y,Y,.003,mul(c,.63));
   window(l+.22,h-.22,y+.18,Y-.23,.036,3,false);
   strip(S,l+.012,h-.012,y-.065,y+.18,0,depth,slab,shade?0x928e87:0xc2bdb2);
   if(boxed){
    side(S,l+.02,y,Y,0,depth,slab);side(S,h-.02,y,Y,0,depth,slab);
    q(S,l+.012,l+.145,y,Y,depth,slab);q(S,h-.145,h-.012,y,Y,depth,slab);
   }
   if(shared)return;
   const lo=l+leap,hi=h-leap;
   const rail=shade?0x3f505c:color([0x6a7981,0x606f74,0x76848b,0x7b827f]);
   q(B,lo,hi,y+.18,y+1.18,edge,mul(rail,.52),mul(rail,1.12));
   q(R,lo,hi,y+1.16,y+1.22,edge+.018,0x313a3c);
   for(let j=0;j<4;j++){
    const x=lo+(hi-lo-.042)*j/3;
    q(R,x,x+.042,y+.18,y+1.19,edge+.012,0x364043)
   }
   if(!boxed)for(const x of [lo,hi]){
    side(B,x,y+.18,y+1.17,.008,edge,mul(rail,.82));side(R,x,y+1.17,y+1.22,.008,edge,0x39464d)
   }
   if(rnd()<.175){
    strip(D,lo+.37,lo+1.06,y+.18,y+1.38,.22,.52,0x685846);
    strip(D,lo+.34,lo+1.09,y+1.38,y+1.57,.16,.61,0x798155)
   }else if(rnd()<.31){
    const c=color([0xe5e3d9,0xc79976,0x858889,0xb4b3ad]);
    strip(D,hi-1.11,hi-.38,y+.58,y+.72,.24,.93,c);
    strip(D,hi-1.11,hi-.38,y+.7,y+1.34,.24,.33,c);
    side(D,hi-.55,y+.18,y+.58,.32,.91,0x635b57);
    side(D,hi-.97,y+.18,y+.58,.32,.91,0x635b57)
   }
  }
  return {L,q,window,balcony,side,strip}
 }
 // Lettering here describes repeated architectural modules. They are scaled
 // to each measured wall so all mitres close with the adjacent elevation.
 // w punched windows, c bronze spandrels, b open, r recessed, g glazed,
 // j stairwell, p pale wall, d grey wall. Two linked blades face the park.
 const patterns=[
  'p','2w 4b 2c','d','w','d','3w 4r','d','d','j','d','j','d','d','p','d',
  '2p 2c 4b 2w 3d 3p',
  '1p 2c 1p 4b 4b 1p 2c 1p',
  '2p 2c 2p 3w 3w 3w 3w 4r 4r 5r',
  'p','3w 3w 3w','p','b','g','g','b','p','2w 3w','p','3w 4r','d','w','d','2c 3w','p','p',
  '2p 2c 4b 4b 2c 2p'
 ];
 const facadeColors=[chalk,slate,slate,slate,slate,slate,chalk,ivory,chalk,ivory,chalk,chalk,ivory,chalk,slate,slate,ivory,chalk,chalk,chalk,chalk,chalk,ivory,ivory,chalk,chalk,chalk,chalk,chalk,slate,slate,slate,ivory,chalk,ivory,ivory];
 // Ground floor. Dark-framed shop windows and a shallow limestone plinth.
 cycle(r,(a,d,k)=>{
  const {L,q,window,balcony,side,strip}=face(a,d);
  const c=facadeColors[k],park=k>=17&&k<=28;
  q(S,0,L,0,G,0,park?stone:ash);
  const n=Math.max(1,Math.floor(L/3.27));
  for(let j=0;j<n;j++){
   const l=j*L/n,h=(j+1)*L/n;
   if(h-l>1.75&&!(k>=6&&k<=14)){
    window(l+.18,h-.18,.23,G-.82,.028,2,false);
    q(R,l+.18,h-.18,3.54,3.645,.062,smoke);
    q(R,l+.18,h-.18,3.65,G-.84,.068,0x45535b);
    strip(S,l,l+.29,.11,G-.41,0,.33,park?ivory:0x9e9d96);
   }
  }
  strip(S,0,L,0,.22,-.03,.22,0x807d75);
  const mods=patterns[k].split(' ').map(m=>[+m.slice(0,-1)||1,m.slice(-1)]);
  const unit=L/mods.reduce((s,[x])=>s+x,0);
  let u=0;
  for(let j=0;j<mods.length;j++){
   const [w,t]=mods[j],l=u,h=u+w*unit,mid=(l+h)*.5;u=h;
   const revealed=t==='c',blank=t==='p'||t==='d',outer=t==='b'||t==='r';
   const tone=t==='j'||t==='d'||(k===15&&j===4)?slate:t==='c'?bronze:k===15&&j===5?chalk:c;
   const inset=c===slate||t==='d';
   // Projecting outer frame and two continuous vertical reveals at both ends.
   if(blank){
    const proj=t==='p'?.13:.018;
    strip(S,l,h,G,roof+.62,-.09,proj,tone);
    for(const level of [1,8,15,21])q(R,l,h,G+P*level,G+P*level+.037,proj+.015,mul(tone,.46));
    continue
   }
   if(revealed){
    q(S,l,h,G,roof,0,ivory);
    for(const x of [l,h])q(S,x-.079,x+.079,G,roof,.07,0xdedbd2)
   }
   if(outer)q(S,l,h,G,roof,0,mul(tone,.79));
   for(let i=0;i<b.levels-1;i++){
    const y=G+i*P,Y=y+P;
    const ribbon=park&&(i===0||i===7||i>=20);
    const reflection=mul(0x46596b,.68+.28*rnd());
    if(outer){
     const isDouble=k===16||k===35,boxed=t==='r'&&i<7;
     const depth=k===21||k===24?1.77:k===16||k===35?1.31:1.55;
     balcony(l,h,y,Y,depth,isDouble&&k===35?slate:t==='r'&&inset?ash:tone,i,boxed,park&&i===0);
     if(isDouble&&j===2)q(S,h-.1,h+.1,y,Y,depth+.003,k===35?ash:chalk);
     continue
    }
    const base=park&&ribbon||t==='g'&&i>=20?reflection:t==='g'?0x777e81:revealed&&[0,7,15].includes(i)?ivory:tone;
    q(S,l,h,y,Y,.004,base);
    if(t==='g'||ribbon&&!revealed){
     const pad=(h-l)*(t==='g'?.19:.084);
     const nh=t==='g'?Math.max(1,Math.floor((h-l)/1.4)):2;
     window(l+pad,h-pad,y+.13,i===0||i>=20?Y-.16:Y-.68,.036,nh,false);
     q(R,mid-.027,mid+.027,y,Y,.073,0x929694);
    }else{
     let p=Math.min(2.38,(h-l)*.77);
     if(t==='j')p=.38;
     const large=i===0||i===b.levels-2;
     window(mid-p/2,mid+p/2,y+(large?.42:.91),Y-.59,.029,t==='j'?1:2,!inset);
     if(revealed)q(R,l+.086,h-.086,y+.017,y+.051,.034,0x6e645e)
    }
   }
   if(outer){
    const depth=(k===21||k===24?1.77:k===16||k===35?1.31:1.55);
    strip(S,l,h,roof-.18,roof+.22,0,depth,park?smoke:stone)
   }
  }
  if(park){
   q(B,0,L,G-.085,G+1.01,1.84,0x536571,0x86979d);
   q(R,0,L,G+.97,G+1.04,1.858,0x39464d);
   let count=Math.ceil(L/1.26);
   for(let j=0;j<count;j++){
    const x=(L-.052)*j/count;
    q(R,x,x+.052,G-.1,G+1.04,1.867,0x292e31)
   }
  }
  // Limestone belt around the commercial floor, glass shadow line and roof.
  strip(S,0,L,G-.56,G-.085,-.14,park?1.96:.48,park?ivory:stone,0xb5ab9b);
  strip(S,0,L,roof-.14,roof+.32,-.13,park?2.12:.45,park?0x353c44:ivory,0x9d9c95);
  if(!park)strip(S,0,L,roof+.31,roof+.65,-.08,.12,stone,ivory);
 });
 // Miter the two projecting horizontal belts at the convex park corners.
 for(let k=18;k<=28;k++){
  const a=r[k-1],m=r[k],d=r[k+1];
  const unit=(p,q)=>{const u=q[0]-p[0],v=q[1]-p[1],l=Math.hypot(u,v);return [v/l,-u/l]};
  const u=unit(a,m),v=unit(m,d);
  if(u[0]*v[1]-u[1]*v[0]<.0001)continue;
  const L=1+u[0]*v[0]+u[1]*v[1];
  function join(offset){
   const f=t=>[m[0]+offset*t[0],m[1]+offset*t[1]];
   return [m,f(u),f([(u[0]+v[0])/L,(u[1]+v[1])/L]),f(v)]
  }
  for(const [offset,Y,h,c,top] of [[1.96,G-.085,.475,ivory,0xb5ab9b],[2.12,roof+.32,.46,smoke,0x9d9c95]]){
   const points=join(offset);
   S.top([points],Y,top);S.top([points],Y-h,mul(c,.7));
   for(let j=1;j<=2;j++){
    const [x,z]=points[j],[X,Z]=points[j+1];
    S.quad([x,Y-h,z],[x,Y,z],[X,Y,Z],[X,Y-h,Z],c)
   }
  }
  const q=join(1.84);
  for(let j=1;j<=2;j++){
   const [x,z]=q[j],[X,Z]=q[j+1];
   B.quad([x,G-.085,z],[x,G+1.01,z],[X,G+1.01,Z],[X,G-.085,Z],0x6a7882);
   R.strip(q[j],q[j+1],0,.067,G+.99,.049,smoke)
  }
  R.box(q[2][0],G-.085,q[2][1],.064,1.1,.064,smoke)
 }
 cap(r,roof+.19,.27,0xb3b4ad,0xb8b5a9);
 S.top([r],G-.03,0x99978c);S.top([r],0,0x56595b);
 // The roof contains a slightly taller pair of framed end bays.
 for(let k of [16,35]){
  const {L,strip,window}=face(r[k],r[(k+1)%r.length]);
  const m=L/2,C=k===16?slate:chalk;
  strip(S,m-4.25,m+4.25,roof+.05,roof+2.18,-2.36,.41,C);
  strip(S,m-4.31,m+4.31,roof+2.18,roof+2.44,-2.48,1.31,C,0xbab9ad);
  window(m-3.61,m+3.61,roof+.54,roof+1.86,.42,5,false)
 }
 // Lift tower and returns, louvred service enclosure and condensers.
 S.box(89.25,roof+.18,-120.88,10.22,H-roof-.41,12.72,ivory,-.044);
 S.box(89.25,H-.23,-120.88,10.52,.19,13.07,0x9a9990,-.044);
 S.box(91.14,roof+.18,-134.6,8.38,1.69,10.28,0x8c8c86,-.044);
 for(let i=0;i<8;i++)R.box(95.29,roof+.33+i*.174,-134.59,.18,.084,10.23,smoke,-.044);
 for(let i=0;i<10;i++){
  const x=70+i*1.72,z=-99.43-i*.49;
  S.box(x,roof+.18,z,1.41,.84,2.38,0xc4c2b9,-.275);
  for(const off of [-.51,.51]){
   const ring=Array.from({length:10},(_,k)=>[x+.27*off+.46*Math.cos(k*Math.PI/5),z+off+.46*Math.sin(k*Math.PI/5)]);
   D.top([ring],roof+1.034,0x4e5e60);
   for(let j=-1;j<2;j++)D.box(x+.27*off+j*.19,roof+1.042,z+off,.042,.044,.85,0xaab3b0,-.275)
  }
 }
 // Service hatches, paved access strips and screen-panel reveals.
 for(const k of [1,5,15,16,17,19,21,24,26,28,32,35]){
  const {L,strip}=face(r[k],r[(k+1)%r.length]);
  strip(S,.04,L-.04,roof+.18,roof+.25,-1.7,-.48,0xcac7bd);
  for(let i=1.38;i<L-.2;i+=1.36)strip(D,i,i+.024,roof+.25,roof+.26,-1.69,-.49,0x89887f)
 }
 for(let i=0;i<4;i++){
  const z=-112.85+i*2.35;
  S.box(89.63,roof+.17,z,1.25,1.03,1.41,0x777a76,-.044);
  D.box(89.63,roof+1.2,z,1.48,.06,1.56,0xd7d5ca,-.044);
 }
 for(const sign of [-1,1]){
  const a=[89.25+sign*5.13-.27,-120.88-6.32-sign*.22],d=[89.25+sign*5.13+.27,-120.88+6.32-sign*.22];
  for(let i=0;i<9;i++)R.strip(a,d,sign*.028,.1,roof+.72+i*.27,.079,0x777b79);
 }
 for(let i=0;i<3;i++){
  const z=-124.4+i*3;
  D.box(89.25,H-.052,z,4.1,.052,1.9,0x787c77);
 }
 // Beacons, lamp covers and antenna poles on the two tower ends.
 for(const [x,z] of [[89.96,-149.45],[61.84,-102.72],[98.43,-105.55]]){
  D.box(x,roof+.12,z,.48,.54,.48,0xa5aaa7);
  D.box(x,roof+.66,z,.085,2.52,.085,0x737e85);
  D.box(x,roof+3.18,z,.14,.21,.14,0xd6462d)
 }
 // Glazed lobby, door handles, timber canopy soffit and shallow steps.
 const {strip:bar,window:door}=face(r[17],r[18]);
 bar(S,13.75,23.85,3.72,4.04,0,3.52,0x686563,0xb9b8b2);
 for(let i=0;i<15;i++)bar(D,13.96,23.64,3.62,3.72,.24+.208*i,.37+.208*i,0x9f7753);
 for(let x of [14.03,23.37])bar(S,x,x+.33,0,3.73,2.66,3.02,0xc7c5b8);
 for(let i=0;i<3;i++)bar(S,14.61+i*.25,23.1-i*.25,.095*i,.095*(i+1),.01,2.93-i*.43,0xc1baad);
 door(16.34,21.64,.286,3.54,.21,4,false);
 for(let x of [18.8,19.1])bar(D,x,x+.043,.86,2.14,.238,.348,0xddc297);
 // Raised limestone jambs and lights under the entrance soffit.
 for(const x of [16.17,21.64])bar(D,x,x+.17,.285,3.54,.034,.42,0xc0ad8e);
 for(const x of [15.55,17.35,19.1,20.86,22.58])bar(D,x,x+.22,3.583,3.632,1.66,1.88,0xffefcf);
 for(const [batch,title,rough,metal] of [[S,'Limestone, spandrels and roof',.82,.02],[W,'Windows and curtains',.29,.14],[B,'Balcony glass',.33,.16],[R,'Frames and railing caps',.55,.09],[D,'Lobby and fittings',.66,.08]]){
  group.add(batch.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:rough,metalness:metal}),'Parkview · '+title))
 }
 return group
}
