import * as T from 'three';
import {Batch,random,mul,along} from './geo.js';

// OSM play polygons anchor the three courts. The surface patterns, equipment,
// clipped hedges, seating and planter positions are inferred from garden views.
export function secondGardens(D){
 const group=new T.Group(),B=new Batch(),rnd=random(60317),tau=2*Math.PI;
 group.name='Residential gardens · second line';
 const stone=0xd6cdba,wood=0xb88b57,dark=0x48585a,blue=0x488da8,gold=0xf2bc4c;
 const ring=(x,z,r,n=16,s=0,arc=tau)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*arc/n+s),z+r*Math.sin(i*arc/n+s)]);
 const polygon=(p,y,Y,c,t=c)=>{B.wall(p,y,Y,c);B.top([p],Y,t)};
 const disk=(x,z,r,y,Y,c,t=c,n=16)=>polygon(ring(x,z,r,n),y,Y,c,t);
 const spot=(x,z,r,y,c)=>B.top([ring(x,z,r,22)],y,c);
 function deck(p,c){polygon(p,-.16,.045,0xb4ac9a,c)}
 function join(A,C,y,Y,c){
  A.forEach(([x,z],i)=>{
   const j=(i+1)%A.length,xyz=([a,b],h)=>[a,h,b];
   B.quad([x,y,z],xyz(C[i],Y),xyz(C[j],Y),xyz(A[j],y),c)
  })
 }
 function shrub(x,z,y,r,h,clr){
  const A=ring(x,z,r*.58,6),C=ring(x,z,r,6,.22),E=ring(x,z,r*.65,6,.42);
  if(r<.8){join(A,C,y,y+.53*h,mul(clr,.82));join(C,E,y+.53*h,y+h,clr);B.top([E],y+h,mul(clr,1.14));return}
  // Larger crowns get a loose shell of leaves around a darker core.
  const k=ring(x,z,r*.46,6),l=ring(x,z,r*.8,6,.22),m=ring(x,z,r*.5,6,.42);
  join(k,l,y+.05*h,y+.5*h,mul(clr,.5));join(l,m,y+.5*h,y+.9*h,mul(clr,.62));B.top([m],y+.9*h,mul(clr,.7));
  for(let i=0;i<64;i++){
   const t=(i+.5)/64,a=i*2.39996+x,j=Math.abs(Math.sin(i*12.9898+z)*43758.5453)%1,d=r*(.76+.28*j)*Math.pow(Math.sin(Math.PI*(.1+.84*t)),.62);
   const u=x+d*Math.cos(a),w=z+d*Math.sin(a),v=y+h*(.03+.95*t),q=r*(.2+.12*j),b=a+1.2+j,e=q*Math.cos(b),f=q*Math.sin(b),n=q*(.5+.5*j);
   B.quad([u-e,v-n*.5,w-f],[u+n*Math.cos(a)*.5,v-n,w+n*Math.sin(a)*.5],[u+e,v+n*.5,w+f],[u-n*Math.cos(a)*.3,v+n,w-n*Math.sin(a)*.3],mul(clr,.72+.35*t+.28*j))
  }
 }
 function tree(x,z,y=0,pot=false,tall=false){
  if(pot){
   disk(x,z,.85,-.16,.46,0x928b81,stone,10);disk(x,z,.7,.46,.54,stone,0x4c5f3b,10);y=.54
  }
  const h=tall?2.45:1.55,sz=tall?1.57:1.16,c=[0x4f753f,0x426a43,0x698848,0x60843e][Math.floor(rnd()*4)];
  disk(x,z,.11,y,y+h+.4,0x5e4836,0x5e4836,5);
  shrub(x,z,y+h,sz,(tall?3.9:2.1)+rnd()*.45,c);
  if(tall)shrub(x,z,y+h+2.7,1.05,2+rnd(),mul(c,1.1))
 }
 function edge(a,c,w=.98,base=.07,h=.87){
  const n=Math.max(2,Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])/w));
  B.strip(a,c,0,w,-.16,base+.24,stone,0x584e42);
  B.strip(a,c,0,w*.91,base+.08,h*.64,0x4b6c35);
  for(let i=0;i<n;++i){
   const [x,z]=along(a,c,(i+.5)/n);
   shrub(x,z,base+.23,w*.59,h*(.78+rnd()*.25),mul(0x779443,.8+rnd()*.28))
  }
 }
 function lawn(p,tone=0x87a65e){polygon(p,-.16,.118,0xcac1b2,tone)}
 function lamp(x,z,y=.05){
  B.box(x,y,z,.12,3.8,.12,dark);B.box(x,y+3.76,z,1.88,.085,.29,0xf9eed5);B.box(x,y+3.84,z,1.92,.1,.33,dark)
 }
 function bench(x,z,a,y=.05){
  for(const s of [-1,1])B.box(x+.96*Math.cos(a)*s,y,z+.96*Math.sin(a)*s,.23,.38,.56,dark,a);
  for(let k=-1;k<=1;k++)B.box(x-.21*k*Math.sin(a),y+.38,z+.21*k*Math.cos(a),2.74,.117,.19,wood,a)
 }
 function fence(line,y=.058){
  line.forEach((v,i)=>{
   const a=line[(i+1)%line.length],l=Math.hypot(v[0]-a[0],v[1]-a[1]),n=Math.ceil(l/2.5);
   if(i===2)return;
   for(const z of [.12,.52,1.01])B.strip(v,a,0,.048,y+z,.05,z===1.01?0x738a84:0x9aa9a5);
   for(let j=0;j<n;j++){
    const [x,z]=along(v,a,j/n);B.box(x,y,z,.067,1.1,.067,0x607773)
   }
  })
 }
 function mound(x,z,r,H,c){
  const A=ring(x,z,r,15),C=ring(x,z,r*.81,15),E=ring(x,z,r*.44,15);
  join(A,C,.074,H*.47,mul(c,.91));join(C,E,H*.47,H,c);B.top([E],H,c)
 }
 function chute(x,z,h,y,c){

  for(const d of [-.47,.47]){
   const A=[x+d,y+h,z],C=[x+d,y+.16,z+2.61];
   B.quad(A,[A[0],A[1]+.17,z],[C[0],C[1]+.17,C[2]],C,c)
  }
  B.quad([x-.47,y+h,z],[x+.47,y+h,z],[x+.47,y+.16,z+2.61],[x-.47,y+.16,z+2.61],mul(c,1.1));
  B.box(x,y+.105,z+2.88,.96,.08,.56,c)
 }
 function tower(x,z,c,y=.09){
  for(const dx of [-.67,.67])for(const dz of [-.65,.65])B.box(x+dx,y,z+dz,.126,2.7,.126,wood);
  B.box(x,y+1.23,z,1.55,.14,1.52,0xc78b54);
  B.box(x,y+1.34,z-.64,1.26,.66,.095,c);
  join(ring(x,z,1.52,4,.7854),ring(x,z,.53,4,.7854),y+2.68,y+3.46,0x367666);B.box(x,y+3.43,z,.76,.07,.76,0x366857);
  for(let j=0;j<4;j++)B.box(x-.8-j*.27,y+.99-j*.27,z,.27,.12,1.07,0xd4ac70);
  chute(x,z+.69,1.37,y,c)
 }
 function swing(x,z,y=.09){
  B.box(x,y+2.47,z,4.22,.19,.23,wood);
  for(let s of [-1,1]){
   B.box(x+s*1.93,y,z,.18,2.5,.19,wood);
   for(let j of [-1,1])B.box(x+s*.87+j*.31,y+.51,z,.04,1.99,.04,dark);
   B.box(x+s*.87,y+.44,z,.69,.095,.35,blue)
  }
 }
 // The playground surfaces are also visible in the flat map layer.
 const play=(x,z)=>D.layers.play.find(poly=>Math.hypot(poly[0][0][0]-x,poly[0][0][1]-z)<1)?.[0];
 const vista=play(44.48,-117.5),arc=play(38.17,-7.18),sim=play(89.5,-435.26);
 if(vista){
  // The mapped enclosure includes both a paved court and a play garden.
  deck(vista,0xddd8cc);
  for(let z=-187;z<-121;z+=3.1){
   const w=Math.min(71.12+(z+130)*.094,z<-130?71.12:70.3),a=48.58-(z+187)*.134;
   if(z<-184||z>-124)continue;
   B.strip([a,z],[w,z],0,.145,.05,0,0xaea99d)
  }
  for(let x=50;x<67;x+=3.16)B.strip([x,-188],[x,-125],0,.15,.051,0,0xaaa79a);
  const surface=[[42.4,-126.5],[46,-142],[51,-146.5],[67,-147],[70,-132],[68.5,-124.4],[48,-117.7],[44,-119]];
  polygon(surface,-.075,.064,stone,blue);fence(surface);
  const yard=surface.map(p=>along(p,[57,-133],.127));B.top([yard],.072,gold);
  spot(51,-136,5,.078,0xda6942);spot(58.8,-137,3.6,.077,0xcc6c6d);
  tower(49.5,-136.9,0xcf5734);tower(53,-136.9,0xe89c36);B.box(51.24,1.29,-136.9,2.15,.18,1.13,0x408b8c);
  swing(59.3,-137.4);
  for(const [x,z,r,h,c] of [[48,-125.85,2.09,1.12,blue],[53.5,-126.6,2.6,1.58,0xe98542],[59,-128,2.25,1.11,0xd86178],[65.1,-130.1,2.14,1.2,0xdf7f41],[64,-138.7,2.1,1.01,blue]])mound(x,z,r,h,c);
  chute(53.5,-126.6,1.56,.075,0xf5c84f);
  // Clipped planting and raised zigzag retaining walls.
  const beds=[[[45.8,-149],[50,-159],[54,-158],[54,-161.6],[59,-161],[63,-158],[68,-159],[69,-151],[54,-151],[50,-147]],
   [[65.7,-169.4],[67.6,-168],[66.3,-183.8],[63.2,-188.9],[58.6,-189.2],[58.5,-185],[63.3,-179.7],[62.2,-174]],
   [[47.6,-171],[49.6,-184.8],[54,-182.8],[53,-179.3],[54,-175.81],[52.4,-170.65]]];
  for(const p of beds){
   polygon(p,.058,.69,stone,0x738752);
   p.forEach((a,i)=>B.strip(a,p[(i+1)%p.length],0,.19,.68,.14,0xb1a990,0xe0d4bc))
  }
  for(const a of [[49,-151,54,-155],[53.5,-153,66.8,-153],[50,-182,50.7,-173],[61,-187.4,64.9,-181.6],[65,-181.6,65.6,-171.3]])edge(a.slice(0,2),a.slice(2),1.37,.64,1.06);
  for(const x of [51.6,57.4,63.4])tree(x,-155.1,.69,false,true);
  for(const [x,z] of [[49,-165],[54,-165],[59,-165],[64,-165],[56.5,-171],[56.5,-178],[56.5,-185],[60.4,-172],[60.4,-178],[60.4,-183.7],[72,-171],[72,-165],[72,-160]])tree(x,z,0,true);
  for(const [x,z] of [[46.1,-172],[66.5,-146],[67.2,-165],[60.8,-190.5],[48,-144.5]])lamp(x,z);
  for(const x of [52.7,63.4])bench(x,-149.3,0);
  for(let i=0;i<4;i++)B.box(58,.048,-148.52-i*.44,5.25,.148*(i+1),.47,stone)
 }
 if(arc){
  // The garden is split around the mapped paths and setback of the block.
  const center=[27,-10],pad=arc.map(a=>along(center,a,1.065));
  lawn([[42.95,-22.51],[38.93,-24.4],[33.39,-23.04],[17.13,-17.03],[14.63,-12.16],[16.67,-2.4],[16.11,11.19],[23.01,12.92],[35.99,11.92],[53.9,7.94],[48.17,-9.24]],0x839d55);
  lawn([[12.13,12.45],[13.34,9.29],[13.82,-2.3],[11.91,-11.26],[4.43,-13.68],[2.49,-13.87],[-0.06,-5.02],[0.41,-3.71],[0.33,-2.41],[-2.24,4.14],[-2.91,6.95],[7.76,11.22]],0x7d9950);
  lawn([[38.29,15.79],[37.14,15.58],[34.58,16.33],[33.88,16.99],[15.45,24.2],[13.93,32.75],[20.05,41.93],[36.98,47.91],[43.25,40.85],[54.02,11.34]],0x8caa61);
  lawn([[51.57,-14.04],[47.75,-18.09],[56.37,3.83],[57.7,9.49],[50.93,28.11],[51.07,29.84],[60.92,21.96],[63.81,-0.18],[62.26,-0.69],[56.17,-4.78],[55.63,-5.64],[55.36,-6.89],[55.91,-8.8],[52.31,-11.29],[51.6,-12.73]],0x88aa59);
  lawn([[11.9,15.34],[-4.46,10.66],[-5.23,12.73],[-2.93,21.94],[10.93,28.87]],0x89ab5a);
  lawn([[11.04,48.98],[21.5,52.64],[29.99,53.92],[39.47,51.21],[40.31,48.92],[24.98,44.08],[12.44,41.13]],0x87a355);
  polygon(pad,-.115,.137,stone,0xd9d4c7);
  B.top([arc],.155,0x71a39e);fence(pad,.15);
  spot(23,-7.5,4,.16,gold);spot(23,-7.5,2.08,.165,blue);swing(23,-7.5,.17);
  spot(30.87,-7,3.68,.161,gold);spot(30.87,-7,1.2,.166,0x6799ab);
  spot(26,-14.5,4,.162,gold);
  for(let i=0;i<3;i++){
   const a=tau*i/3,x=26+2.8*Math.cos(a),z=-14.5+2.8*Math.sin(a);
   spot(x,z,.99,.168,0xc35f51);
   const p=[x,.17,z],q=[26,3.9,-14.5];
   B.quad(p,[x+.13,.17,z],q,[26-.11,3.89,-14.5],0x725743);
   for(let j=1;j<5;j++){
    const [X,Z]=along([x,z],[26,-14.5],j/5);
    B.box(X,.16+j*.728,Z,1.04,.068,.07,0xb3644c,a+Math.PI/2)
   }
  }
  B.box(26,.16,-14.5,.163,3.94,.163,dark);
  // Stepped lawn seating, looking across the central trees.
  const cx=35.3,cz=15.1;
  disk(cx,cz,5.3,.077,.154,stone,0xdcd6cb,44);
  for(let j=0;j<2;j++)for(let s of [-.29,Math.PI-.29]){
   const angles=ring(cx,cz,6+j*1.71,23,s+.25,2.63);
   for(let k=1;k<angles.length;k++)B.strip(angles[k-1],angles[k],0,.56,.05,.42+.24*j,0xb8b3a5,0xe8dec9)
  }
  disk(cx,cz,2.86,.143,.59,0x9b7856,wood,35);disk(cx,cz,2.1,.57,.65,0x685c43,0x77934b,30);tree(cx,cz,.64,false,true);
  for(const [x,z] of [[7,-9],[9,-4],[11.3,1.2],[57,-1],[59,6],[1,16],[18,26],[22,28.6],[45,30.5],[46.7,21.8]])tree(x,z,.11,false,true);
  for(const [x,z] of [[12.2,-16.2],[10.5,-9.6],[11.1,-6],[11.8,-2.8],[19,-22.5],[24,-24.3],[29,-26.1]])tree(x,z,0,true);
  edge([40,-2],[44.2,-13.7]);edge([17.7,12.9],[23.6,11.4]);edge([54.2,-5.7],[60.1,-1.3]);edge([45.2,15.2],[48.3,22]);
  for(const [x,z] of [[6,-20],[1,3.1],[12,7],[37.8,4.1],[48.8,13.4],[61,18],[22,36.75],[7.7,28],[49,-18]])lamp(x,z);
  for(const x of [18,22,26])bench(x,9.3-.144*(x-16),-.143);
 }
 if(sim){
  polygon(sim,-.12,.05,stone,0xc18259);
  spot(81,-434.7,2.31,.063,0xdca15a);spot(85,-436,1.88,.058,0x5f989d);
  tower(80.7,-435.5,0xeca83f);swing(85,-436.55);
  edge([75.4,-436.5],[83.3,-443],.77);bench(79,-441.24,-.677,-.12);
  for(const [x,z] of [[81,-445.2],[83.8,-446],[92.6,-447.6],[96,-438]])tree(x,z,0,true);
  for(const [x,z] of [[62,-442.6],[51,-453.3],[27,-455],[34,-421],[39,-412],[42,-405]]){
   disk(x,z,2.65,-.16,.21,stone,0x8fa95c,14);tree(x,z,.207,false,true)
  }
 }
 if(B.i.length)group.add(B.mesh(undefined,'Planted terraces and playgrounds'));
 return group;
}
