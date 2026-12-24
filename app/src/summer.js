import * as T from 'three';
import fronts from '../data/storefronts.json';
import {Batch,mul,random} from './geo.js';

// x is measured along a shop front, z towards the promenade, y upwards.
// Each seasonal installation has its own glTF node and selectable place ID.
export function summerTerraces(){
 const group=new T.Group();group.name='Summer terraces';
 const mat=new T.MeshStandardMaterial({name:'Terraces • linen, teak, graphite',vertexColors:true,side:T.DoubleSide,roughness:.72});
 const pi=Math.PI,tau=2*pi;
 for(const f of fronts.filter(a=>a.summer)){
  const [X,Z]=f.fromXZ,D=f.toXZ[0]-X,E=f.toXZ[1]-Z,w=Math.hypot(D,E),a=Math.atan2(E,D);
  const b=new Batch(),rnd=random(841+f.view),s=f.summer;
  const metal=0x343737,teak=0xad7649,linen=s.cloth||0xf3ebd7,seat=s.seat||0xb89c76;
  const box=(x,z,y,W,d,h,c,r=0)=>b.box(x,y,z,W,h,d,c,r);
  const Q=(...x)=>b.quad(...x);
  function circle(x,z,y,r,n=10){
   return Array.from({length:n},(_,i)=>[x+r*Math.cos(i*tau/n),y,z+r*Math.sin(i*tau/n)])
  }
  function lathe(x,z,rows,color,n=9){
   let past;
   for(const [r,h,tone] of rows){
    const R=circle(x,z,h,r,n);
    if(past)for(let i=0;i<n;i++){const j=(i+1)%n;Q(past[i],R[i],R[j],past[j],tone||color)}
    past=R
   }
   b.top([past.map(([u,_,v])=>[u,v])],rows.at(-1)[1],rows.at(-1)[2]||color)
  }
  function rib(A,B,r,col){
   const [x,y,z]=A,[X,Y,Z]=B,ux=X-x,v=Z-z,l=Math.hypot(ux,v)||1;
   const ex=r*v/l,ez=-r*ux/l;
   Q([x-ex,y,z-ez],[x+ex,y,z+ez],[X+ex,Y,Z+ez],[X-ex,Y,Z-ez],col);
   Q([x,y-r,z],[x,y+r,z],[X,Y+r,Z],[X,Y-r,Z],mul(col,.7))
  }
  function parasol(x,z,r,clr=linen,oct=false){
   const base=s.low?2.36:2.55,peak=base+.51;
   const sectors=oct?8:4,m=oct?3:6;
   lathe(x,z,[[.20,.025],[.2,.085],[.038,.106],[.036,peak+.013],[.071,peak+.024],[.058,peak+.082]],0x947452,8);
   const v=i=>{const t=(i+.5)*tau/sectors,k=r/Math.cos(pi/sectors);return [Math.cos(t)*k,Math.sin(t)*k]};
   for(let i=0;i<sectors;i++){
    const [xa,za]=v(i),[xb,zb]=v(i+1);
    const pt=(t,k,h=0)=>[x+(xa+(xb-xa)*t)*k,peak-.51*k-.084*Math.sin(k*pi)-.069*Math.sin(t*pi)*k+h,z+(za+(zb-za)*t)*k];
    const clr1=mul(clr,.94+.06*rnd());
    for(let j=0;j<m;j++){
     const l=j/m,h=(j+1)/m;
     Q(pt(l,.013),pt(l,.52),pt(h,.52),pt(h,.013),clr1);
     Q(pt(l,.52),pt(l,1),pt(h,1),pt(h,.52),mul(clr1,.971));
     Q(pt(l,1),pt(l,1,-.114),pt(h,1,-.114),pt(h,1),mul(clr1,.872))
    }
    rib(pt(0,0,-.045),pt(0,1,-.02),.023,teak);
    rib([x,base-.29,z],pt(0,.63,-.047),.021,teak);
    rib(pt(0,0,.005),pt(0,1,.005),.007,mul(clr,.71))
   }
   lathe(x,z,[[.086,base-.34],[.074,base-.23]],teak,7)
  }
  function planter(x,z,width,depth,ht,color,flowers=false){
   box(x,z,.025,width-.12,depth-.08,ht-.03,mul(color,.71));
   box(x,z,.091,width,depth,ht-.05,color);
   box(x,z,ht+.04,width-.07,depth-.07,.014,0x423626);
   const N=Math.round(width*36);
   for(let i=0;i<N;i++){
    const px=x+(rnd()-.5)*(width-.087),pz=z+(rnd()-.5)*(depth-.06),ang=rnd()*tau;
    const co=Math.cos(ang),si=Math.sin(ang),h=.14+.25*rnd();
    const v=(r,s,H)=>[px+co*r-si*s,ht+H,pz+si*r+co*s];
    const col=[0x47612b,0x658033,0x374922,0x8caa42,0x5c7331][i%5];
    Q(v(0,0,.04),v(.065,.067,h*.77),v(.18,0,h),v(.055,-.062,h*.71),col);
    if(flowers&&i%3===0){
     const t=i%2?0xf9bd29:0xffe26b;
     Q(v(.095,0,h),v(.16,.042,h+.056),v(.21,0,h+.033),v(.153,-.046,h+.043),t)
    }
   }
  }
  function olive(x,z){
   lathe(x,z,[[.29,.018],[.46,.57],[.496,.66],[.475,.69],[.417,.695,0x473628]],s.olive||0x525758,12);
   lathe(x,z,[[.05,.69],[.031,2.025]],0x695037,7);
   for(let i=0;i<112;i++){
    const d=rnd()*tau,l=Math.sqrt(rnd())*.63,h=2+rnd()*1.14-l*.29;
    const u=x+Math.sin(d)*l,v=z+Math.cos(d)*l;
    const c=[0x405336,0x77873e,0x61754a,0x94a558][i%4];
    Q([u,h-.25,v],[u+.18,h,v+.04],[u,h+.23,v+.075],[u-.12,h,v-.16],c)
   }
  }
  function chair(x,z,t,high=false){
   const C=Math.cos(t),S=Math.sin(t),H=high?.735:.44;
   const p=(u,v,h)=>[x+C*u-v*S,h,z+S*u+v*C];
   for(let i of [-1,1])for(let j of [-1,1]){
    const [X,_,Z]=p(i*.183,j*.183,0);box(X,Z,.026,.031,.034,H,metal,t)
   }
   box(x,z,H-.048,.456,.448,.058,metal,t);
   box(x,z,H,.456,.448,.06,s.pad||seat,t);
   if(high){box(x,z,.29,.41,.38,.032,teak,t);return}
   const r=(j,h,width)=>p(Math.cos(j*pi/8)*width,Math.sin(j*pi/8)*width,h);
   for(let j=0;j<8;j++){
    const A=r(j,H+.05,.217),B=r(j+1,H+.05,.217),L=r(j,H+.398,.274),R=r(j+1,H+.398,.274);
    Q(A,B,R,L,mul(seat,j%2?.92:.79));rib(L,R,.017,seat);
    if(s.woven)for(let k=0;k<3;k++){
     const u=j+k/3;
     Q(r(u,H+.05,.221),r(u+.11,H+.05,.221),r(u+.11,H+.396,.28),r(u,H+.396,.28),seat)
    }
   }
  }
  function table(x,z,high=false){
   const top=high?1.046:.729;
   lathe(x,z,[[.193,.022],[.208,.055],[.048,.081],[.041,top]],metal,7);
   if(s.round)lathe(x,z,[[.377,top-.036],[.391,top,.0],[.399,top+.033,s.top||teak]],teak,12);
   else box(x,z,top-.024,.749,.718,.058,s.top||teak);
   for(const j of [-1,1]){
    chair(x+j*.689,z+(rnd()-.5)*.212,pi*(-j*.5)+(rnd()-.5)*.32,high);
    if(s.woven||j===1){
     const X=x+j*.22,Z=z+(rnd()-.5)*.27;
     lathe(X,Z,[[.073,top+.035],[.082,top+.048],[.042,top+.05],[.053,top+.129],[.045,top+.13,0x39211b]],0xfff8ea,6);
    }
   }
   box(x,z,top+.035,.087,.094,.133,0xd1ae75)
  }
  function awning(x,W,reach,lo,hi,tone){
   const U=x-W/2,V=x+W/2;
   Q([U,hi,.57],[U,lo,reach],[V,lo,reach],[V,hi,.57],tone);
   box(x,reach,lo-.11,W,.066,.136,tone);
   box(x,reach+.04,lo,W,.02,.031,0xd4c9ac);
   for(const u of [U,U+W*.5,V])rib([u,hi+.012,.57],[u,lo+.01,reach],.024,mul(tone,1.43))
  }
  const key=f.key,N=s.n,span=s.span||w-.62,step=span/N,depth=s.depth||4.4;
  if(key==='red-queen'){
   for(const j of [-1,1])awning(j*3.96,7.76,3.54,4.52,6.85,0x403f42);
   for(const j of [-1,1]){
    const x=j*5.15;
    for(const z of [2.28,4.07,5.95])for(const u of [x-1.54,x+1.54])table(u,z);
    for(const u of [x-1.97,x+1.97])parasol(u,4.9,1.84,0xefe7ce,true);
    for(const u of [x-2.95,x-.84,x+1.62,x+3.1])planter(u,7.29,1.11,.75,.70,0x495155,true);
    olive(j*9.22,5.52);
    for(const z of [3.2,5.78])box(j*8.46,z,.024,.062,.062,1.04,metal);
    box(j*8.46,4.48,1.05,.16,2.78,.084,teak);
    box(x,6.93,1.05,6.82,.213,.082,teak);
    for(const u of [x-3.1,x,x+3.1])box(u,6.93,.035,.057,.058,1.023,metal)
   }
   // The photographed menu stand is next to the central opening.
   box(1.09,7.015,.026,.435,.409,.084,metal);
   box(1.09,7.015,.106,.045,.044,.936,metal);
   box(1.09,7.015,1.02,.52,.057,.61,metal);
   box(1.09,7.05,1.065,.441,.017,.527,0xf5eddb)
  }else{
   if(s.awning)awning(0,span,2.81,2.83,3.07,s.awning);
   if(s.pergola){
    for(const u of [-1,1])box(u*span*.485,depth+.53,0,.099,.098,2.76,metal);
    box(0,depth+.53,2.76,span,.14,.12,metal);
    for(let t=-span*.5;t<span*.5;t+=.25)box(t,(depth+1.03)*.5,2.88,.085,depth+.14,.105,s.pergola);
   }
   for(let i=0;i<N;i++){
    const x=(i-(N-1)*.5)*step+(s.shift||0);
    if(s.cover)parasol(x,depth,Math.min(step*.467,s.radius||1.72),linen,s.cover==='round');
    if(s.cover){table(x,depth-.86);table(x,depth+.83)}
    else table(x,depth,s.high);
   }
   if(s.boxes){
    for(let j of [-1,1]){
     const edge=span*.5,d=depth+(s.cover?1.73:.88);
     for(let k=0;k<(span>9?2:1);k++){
      const W=(edge-.94)/(span>9?2:1);
      planter(j*(.92+W*(k+.5)),d,W-.145,.455,.54,s.boxes,s.flowers);
     }
     if(s.olive)olive(j*(edge-.41),d+.6);
    }
   }
  }
  const mesh=b.mesh(mat,'Terrace · '+f.title);
  mesh.position.set(X+D/2,.016,Z+E/2);mesh.rotation.y=-a;
  mesh.userData={placeID:f.placeID,bid:f.bid,seasonal:true,approximate:true};
  group.add(mesh)
 }
 return group
}
