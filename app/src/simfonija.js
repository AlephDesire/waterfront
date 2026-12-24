import * as T from 'three';
import {Batch,localBox,mul,random} from './geo.js';

// ERGA / Arhi Pro, BW Simfonija. OSM perimeter, architectural image and
// photograph study. The spandrel pitch, recesses and roof details are estimates.
export function createSimfonija(b){
 const group=new T.Group(),S=new Batch(),W=new Batch(),R=new Batch(),F=new Batch();
 const big=b.id==='w945758810',rng=random(big?5810:5809);
 const [x0,z0,L,D,theta]=localBox(b.foot[0]),angle=Math.atan(Math.tan(theta)),c=Math.cos(angle),s=Math.sin(angle);
 group.name=b.name;group.position.set(x0,0,z0);group.rotation.y=-angle;
 const foot=b.foot[0].map(([x,z])=>[(x-x0)*c+(z-z0)*s,(z-z0)*c-(x-x0)*s]);
 const X=L/2,Z=D/2,H=b.height,G=5.06,N=b.levels-3,step=(H-G-6.57)/N,attic=G+step*N;
 const cream=0xe4d4b8,white=0xf8f5eb,stone=0xb6ab99,steel=0x384049,terrace=0xb6b0a3;
 const glass=[0x65819a,0x6a8291,0x52667c,0x647682,0x8097a9,0x4d6374,0x708796];
 const fine=random(big?833:947);
 const pick=p=>p[Math.floor(rng()*p.length)];
 const rect=(x,z,w,d)=>[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]];
 function cap(r,y,t,side,top,under){
  S.top([r],y,top);S.wall(r,y-t,y,side);
  if(under){let k=S.i.length;S.top([r],y-t,under);for(;k<S.i.length;k+=3)[S.i[k],S.i[k+1]]=[S.i[k+1],S.i[k]]}
 }
 // Wall coordinates run clockwise from the north-west corner along each edge.
 function edge(i,X,Z){
  const u=[1,0,-1,0][i],v=[0,1,0,-1][i],len=2*(i%2?Z:X);
  const x=[-X,X,X,-X][i],z=[-Z,-Z,Z,Z][i];
  const point=(k,y,d=0)=>[x+u*k+v*d,y,z+v*k-u*d];
  function face(batch,l,r,y,h,d,col,high){
   batch.quad(point(l,y,d),point(l,y+h,d),point(r,y+h,d),point(r,y,d),col);
   if(high){let a=mul(high,1);batch.c.splice(batch.c.length-9,6,...a,...a)}
  }
  function reveal(k,y,h,d,e,col){
   S.quad(point(k,y,d),point(k,y+h,d),point(k,y+h,e),point(k,y,e),col)
  }
  function block(batch,l,r,y,h,d,w,col,top=col){
   const a=point(l,0),b=point(r,0);batch.strip([a[0],a[2]],[b[0],b[2]],d,w,y,h,col,top);
  }
  function pane(l,r,y,h,d,cols,base=false){
   face(R,l,r,y,h,d,steel);
   const p=(r-l-.06)/cols;
   const tint=pick(glass),blind=rng()<.24&&!base;
   for(let j=0;j<cols;j++){
    const a=l+.07+p*j,b=a+p-.08;
    let col=mul(tint,.57+.81*rng());
    if(fine()<.068&&!base)col=mul(0xa19781,.8+fine()*.26);
    face(W,a,b,y+.14,h-.27,d+.022,mul(col,.49),mul(col,1.25));
    if(!base&&fine()<.45){
     const f=(b-a)*(.09+fine()*.37),at=fine()>.5?b-f:a;
     face(F,at,at+f,y+.165,h-.32,d+.033,mul(0x9a968b,.78+fine()*.41),0x9d9c96);
     face(R,at,at+.046,y+.165,h-.32,d+.044,0x6a716c)
    }
    if(blind){
     const shade=pick([0x94948c,0xadada1,0x929e9d,0x879293]),f=.14+rng()*.52;
     face(F,a,b,y+h-.14-f*h,f*h,d+.034,mul(shade,.74),shade)
    }
   }
   if(!base){
    face(R,l,r,y+.29*h,.052,d+.047,0x465059);
    face(R,l,r,y+.105,.038,d+.034,0x99a3a6);
    face(R,l+.02,l+.076,y+.13,h-.22,d+.05,0x6f7474);
    if(fine()<.32)face(F,l+.10,l+.154,y+.98,.22,d+.061,0x9e9d8e)
   }
   else face(R,l,r,y+.71*h,.087,d+.046,0x47494b);
  }
  function glassRail(l,r,y,h=1.09){
   const n=Math.max(1,Math.round((r-l)/1.45));
   for(let m=0;m<n;m++){
    const a=l+(r-l)*m/n,b=l+(r-l)*(m+1)/n;
    let color=fine()<.12?0x747c79:0x80939e;
    if(fine()<.18)color=0x9c9b8e;
    face(W,a,b,y,h,-.073,0x3e494d,mul(color,.86+.48*fine()));
    face(W,a,b,y+.14,.018,-.044,0x69787e)
   }
   block(R,l,r,y+h-.064,.065,-.059,.086,0x52565a,0x939b9a);
   face(R,l,r,y+.045,.051,-.037,0x384043);
   for(let j=0;j<=n;j++){
    const k=l+.022+(r-l-.044)*j/n;
    face(R,k-.024,k+.024,y,h,-.039,j===0||j===n?0x3c4041:0x687777);
    face(R,k-.012,k+.012,y,h,-.036,0x505150)
   }
  }
  function panel(l,r,y,h,k){
   if(k==='b'){
    const deep=1.88;
    pane(l,r,y,h,-deep,Math.max(3,Math.floor((r-l)/1.41)));
    if(l>.001)reveal(l,y,h,0,-deep,0xcac1b2);
    if(len-r>.001)reveal(r,y,h,0,-deep,0xc3bbaa);
    glassRail(l,r,y);
    if(rng()<.245){
     const pos=point(l+.87,y,-.61);
     F.box(pos[0],y,pos[2],.54,.52,.52,0x785647);
     F.box(pos[0],y+.5,pos[2],.63,.37,.66,pick([0x658342,0x779453,0x4c6b46]),.31);
     F.box(pos[0],y+.81,pos[2],.44,.48,.44,0x78914a,.12);
     F.box(pos[0]+.14,y+1.23,pos[2]-.04,.24,.21,.23,0x5c7738,.51)
    }else if(rng()<.22){
     block(F,l+.7,l+1.45,y,.63,-.99,.64,0x64584d);
     block(F,l+1.83,l+2.32,y+.47,.19,-.96,.6,0xc3b5a2);
     block(F,l+2.27,l+2.35,y,.99,-.96,.6,0x988476);
     block(F,l+.64,l+1.53,y+.63,.084,-.99,.7,0xe1d7bc)
    }
   } else if(k==='g'||k==='f'){
    reveal(l,y,h,0,-.096,stone);reveal(r,y,h,0,-.096,stone);
    pane(l,r,y,h,-.096,k==='g'?2:1)
   } else {
    face(S,l,r,y,h,0,mul(k==='c'?cream:k==='d'?0x666560:white,.94+.061*fine()));
    face(F,l,l+.016,y,h,.013,0xb4ad9e);
    if(k==='c'&&r-l>1.3){
     for(const j of [1,2,3])face(F,l,r,y+h*j/4,.027,.014,0xb7ac97)
    }
   }
  }
  function rhythm(a,b,y,h,pattern){
   const fields=pattern.split(' ').map(str=>[str[0],+str.slice(1)]);
   const total=fields.reduce((n,[k,w])=>n+w,0);
   let pos=a;
   for(const [k,w] of fields){
    const j=pos+(b-a)*w/total;
    panel(pos,j,y,h,k);pos=j
   }
  }
  return {point,len,face,reveal,block,pane,glassRail,rhythm}
 }
 const sides=[0,1,2,3].map(i=>edge(i,X,Z));
 // Porous ground floor. One short return in the eastern corner of number 15
 // is set back to the mapped notch. The slabs above continue to the corner.
 S.top([foot],.12,0xcfc5b2);
 foot.forEach((v,i)=>S.strip(v,foot[(i+1)%foot.length],0,.16,0,.27,0x766f64));
 const street=big?0:2,court=big?2:0,entrance=big?.465:.566;
 for(const i of [0,1,2,3]){
  const {face,pane,len,block,point}=sides[i];
  const left=big&&i===2?4.99:0,right=big&&i===1?len-1.84:len;
  const n=Math.ceil((right-left)/(i===street?5.15:4.71));
  for(let j=0;j<n;j++){
   const l=left+(right-left)*j/n,r=left+(right-left)*(j+1)/n,k=(l+r)/2;
   let shop=i===street||i%2===1&&j%3!==0;
   if(shop){
    pane(l,r,.19,G-.56,-.11,4,true);
    block(S,l,l+.37,.05,G-.39,-.08,.54,white);
    face(R,l+.37,r,G-.85,.48,.034,0x605950)
   }else{
    face(S,l,r,.16,G-.5,0,cream);
    for(let o=1;o<7;o++)face(F,l,r,.2+o*.67,.03,.016,0xb7ab97);
    if(j%3===0) pane(k-.79,k+.79,.22,G-.68,.035,2,true);
    else if(j%3===1){
     face(F,k-.6,k+.6,.23,2.52,.04,0xa99a83);
     face(F,k+.37,k+.44,1.12,.42,.056,0xe5cc98)
    }
   }
  }
  if(i===court){
   const k=len*entrance;
   pane(k-3.46,k+3.46,.12,3.84,.12,6,true);
   for(let j=-1;j<2;j++)block(R,k+j*1.1-.05,k+j*1.1+.05,.12,2.78,.23,.12,0x3a4143);
   for(const j of [-1,1])block(F,k+j*.12-.025,k+j*.12+.025,.76,1.17,.29,.05,0xb99e70);
   block(F,k-2.37,k+2.37,.03,.1,big?1.23:.86,big?2.16:1.55,0x736d63);
   block(S,k-4.1,k+4.1,3.84,.37,1.61,3.6,white,0xaaa18d);
   for(let j=0;j<10;j++)block(F,k-3.76,k+3.76,4.21,.045,.24+j*.31,.104,0xbba379);
   block(F,k-3.78,k+3.78,4.21,.05,3.21,.31,white);
   for(const j of [-1,1]){
    block(R,k+j*3.48-.08,k+j*3.48+.08,.14,3.71,.19,.3,0x5d5547);
    block(F,k+j*4.68-.24,k+j*4.68+.24,1.24,.66,.07,.07,0xddb777)
   }
   // Address plaque, transom and backlit entrance fins.
   const glyphs={B:['000434433202','0232413000'],W:['0410223044'],S:['4414031232413000'],I:['0444','2420','0040'],M:['0004224440'],F:['000444','0232'],O:['010314344341301001'],N:['00044044'],J:['0444413001'],A:['002440','1232']};
   face(R,k-1.97,k+1.97,3.123,.54,.208,0x394342);
   const name='BW SIMFONIJA';
   for(let i=0;i<name.length;i++)for(const path of glyphs[name[i]]||[]){
    const q=(j,offset)=>point(k+1.78-i*.307-Number(path[j])*.057,3.256+Number(path[j+1])*.068+offset,.237);
    for(let n=0;n<path.length-2;n+=2){
     const a=q(n,0),b=q(n+2,0),p=Number(path[n+2])-Number(path[n]),r=Number(path[n+3])-Number(path[n+1]);
     const m=.012/Math.hypot(p,r);
     const o=(z,t)=>[z[0]+r*m*t*(big?1:-1),z[1]+p*m*t,z[2]];
     if(p||r)F.quad(o(a,1),o(b,1),o(b,-1),o(a,-1),0xf3e9d1)
    }
   }
   // Narrow beds occupy only the edge of the entrance pavement.
   for(const [a,d] of (big?[[14,23],[41,47],[56,65]]:[[.4,8],[12,16],[32,37.5]])){
    block(S,a,d,0,.34,.82,1.26,0xcac0ad,0xe5d9c3);
    block(F,a+.16,d-.16,.34,.03,.82,.97,0x695a41);
    for(let j=a+.52;j<d-.34;j+=.55){
     let p=sides[i].point(j,0,.59+fine()*.46);
     F.box(p[0],.37,p[2],.59,.17+fine()*.49,.53,pick([0x65713c,0x7d993f,0x415c35,0x748e55]),.98*fine());
     F.box(p[0]+.12,.54,p[2],.37,.22+fine()*.3,.36,pick([0x83a44c,0x576a3d,0x78984a]),fine())
    }
   }
  }
 }
 if(big){
  for(const i of [3,4])S.strip(foot[i],foot[i+1],0,.11,.13,G-.22,cream)
 }
 const shortNorth='b4.6 c2.75 f1.67 w2.08 c2.6 f1.6 c4 b3.17 d2 b3.17 w1.6 c5.55 f1.5 w1.8 b4.1';
 const shortSouth='b4.45 w1.73 g1.95 c.51 g1.86 w2.08 b4.13 w1.05 g1.83 w1.07 b4 w.81 g1.76 c2.1 g1.8 c1.89 g1.8 w2.3 f1.19 w1.26 b4.6';
 const longNorth='b4.55 w1.35 g2.03 c.45 g2.03 w1.82 f1.73 c1.8 g1.98 w1.42 b4.48 w1.1 g1.87 w1.36 b4.36 w1.35 g1.85 c1.53 b4.53 w1.14 g1.82 w1.15 b4.12 w1.65 f1.7 c1.95 g1.83 w1.63 g1.9 c.45 g1.9 w1.28 b4.54';
 const longSouth='b4.95 w1.6 f1.7 c3.12 f1.61 w1.55 b4.27 c.87 b4.27 w1.42 g1.82 c2.03 g1.82 w1.51 b3.86 d1.7 b3.86 w1.51 g1.83 c2.1 g1.83 w1.51 b4.34 w1.2 b4.34 w1.65 f1.7 c3.22 f1.62 w1.4 b4.33';
 for(let i=0;i<N;i++){
  const y=G+i*step,heavy=i===0||i===5||i===10;
  const projection=heavy?.58:.205;
  cap(rect(0,0,X+projection,Z+projection),y,heavy?.36:.238,white,terrace,0xdedacc);
  if(heavy){
   for(const j of [0,1,2,3]){
    const {len,face}=edge(j,X+projection+.006,Z+projection+.006);
    face(F,0,len,y-.298,.043,0,0xbbb2a1)
   }
  }
  for(const j of [0,2]){
   const {len,rhythm}=sides[j];
   let pattern=big?(j===0?longNorth:longSouth):(j===0?shortNorth:shortSouth);
   if(big&&j===0&&i>=11)pattern=pattern.replace('b4.48','g1.88 c.72 g1.88').replace('b4.12','g1.79 c.54 g1.79');
   rhythm(0,len,y,step,pattern)
  }
  for(const j of [1,3]){
   const {len,rhythm,glassRail}=sides[j];
   glassRail(0,1.88,y);glassRail(len-1.88,len,y);
   const pattern=big?'c1.23 g1.92 c.91 w3.4 g1.75 c.45 g1.75 c1.71':'c1.15 f1.65 c3.38 w2.02 f1.66 c2.06';
   rhythm(1.88,len-1.88,y,step,pattern)
  }
 }
 // Recessed duplex. The upper roof floats over a copper-coloured soffit.
 cap(rect(0,0,X+.65,Z+.65),attic,.44,white,0xbdb7aa,0xe6e1d3);
 for(let i=0;i<4;i++){
  const {len,glassRail}=sides[i];glassRail(0,len,attic,1.2)
 }
 for(let floor=0;floor<2;floor++){
  const y=attic+floor*3.06,xx=X-1.85-floor*.63,zz=Z-2.06-floor*.69;
  if(floor)cap(rect(0,0,X-1.79,Z-1.98),y,.205,0x545450,0x807d72);
  for(let i=0;i<4;i++){
   const {len,face,pane,block}=edge(i,xx,zz),n=i%2?3:big?16:10;
   face(S,0,len,y,3.1,0,0x7d7972);
   for(let j=0;j<n;j++){
    const k=(j+.5)*len/n,w=j%3===0?1.57:1.04;
    if(j%5!==0)pane(k-w,k+w,y+.06,3.03,.026,w>1.54?3:2)
   }
   if(i===court)for(const k of [.23,.73]){
    block(S,k*len-2.7,k*len+2.7,y,3.09,.73,.11,0x8c877f);
    for(const dir of [1,-1])block(S,k*len+dir*2.7-.077,k*len+dir*2.7+.077,y,3.09,.38,.76,0x777269)
   }
  }
 }
 const sideWall=sides[court],coreAt=big?.367:.391;
 sideWall.block(S,L*coreAt-1.63,L*coreAt+1.63,attic,6.93,-3.22,3.53,0x827a6e,0x65655f);
 sideWall.block(S,L*coreAt-1.73,L*coreAt+1.73,attic+6.93,.155,-3.22,3.7,0x9c978e,0xb1aba3);
 cap(rect(0,0,X-1.13,Z-1.39),H,.475,0xddd8cc,0xc4c3b9,0xbb7245);
 for(let j=0;j<4;j++){
  const {len,block}=edge(j,X-1.23,Z-1.49);
  block(R,0,len,H-.08,.21,0,.146,0x94948e,0xd7d5ce)
 }
 for(let k of big?[-17,7,23]:[-9,9]){
  S.box(k,H,-.72,5.02,1.42,3.75,0x928f86);S.box(k,H+1.42,-.72,5.17,.14,3.92,0xbcb9af);
  for(let j=0;j<6;j++)R.box(k,H+.21+j*.182,1.18,4.2,.096,.071,0x545b5e)
 }
 for(let j=0;j<5;j++){
  const k=-5.4+j*2.53;
  S.box(k,H,2.68,1.9,.72,1.97,0x9ca5a6);
  R.top([Array.from({length:14},(_,i)=>[k+.66*Math.cos(i*.4488),2.68+.66*Math.sin(i*.4488)])],H+.733,0x444c4c);
  for(let a=-2;a<=2;a++)F.box(k+.23*a,H+.746,2.68,.04,.03,1.31,0xbfc6bf)
 }
 for(const [B,name,roughness,metalness] of [[S,'Ashlar, slab edges and roof',.79,.018],[W,'Windows and loggia glass',.315,.105],[R,'Aluminium window frames',.5,.18],[F,'Cladding joints, blinds and fittings',.72,.05]]){
  group.add(B.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness}),name))
 }
 return group
}
