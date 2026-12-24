import * as T from 'three';
import {Batch,random,mul} from './geo.js';

// Mapped low-rise wings. Shared walls close the individual export while
// corners, shop windows and screens on the other sides face the public realm.
// The Vista courtyard composition follows the architect's B_24 / B_10 views.
const config={
 w585508423:{plain:[4],service:[2,3],doors:[0,5,6,8,9],plant:[[86,-179,1.52],[88,-216,1.52],[76,-219,-.04]],trim:0x9e7858},
 w954723109:{plain:[5,6,7,8,9],service:[3],doors:[0,1,4],plant:[[65,52,1.89]],trim:0x826348},
 w1030679142:{plain:[9,10,11,12,13],service:[1,6],doors:[2,3,4,5,7],plant:[[3,-32,-.32],[27,-40,-.32],[50,-36,.68]],trim:0xab7858},
 w1236345070:{plain:[],service:[2,6],doors:[1,3,4,5],plant:[[34,-90,-.31],[48,-93,-.31]],trim:0x85624b},
 w1236345072:{plain:[7],service:[0,1,5],doors:[2,4,6],plant:[[18,-131,.15],[22,-155,.15],[22,-146,.15]],trim:0x8e5840}
};
export function createAnnex(b){
 const group=new T.Group(),solid=new Batch(),glass=new Batch(),metal=new Batch();
 const {plain,service,doors,plant,trim}=config[b.id],r=b.foot[0],H=b.height,g=b.levels===2?3.75:H;
 const rng=random(Number(b.id.slice(1))),sill=0x938f86,stone=0xe7e1d4,dark=0x353c3e,two=b.levels===2;
 const school=b.id==='w1236345072';
 const inside=(x,z)=>{
  let state=false;
  for(let i=0,j=r.length-1;i<r.length;j=i++){
   const [u,v]=r[i],[U,V]=r[j];
   if((v>z)!==(V>z)&&x<(U-u)*(z-v)/(V-v)+u)state=!state
  }
  return state
 };
 const walk=(ring,f)=>ring.forEach((v,i)=>f(v,ring[(i+1)%ring.length],i));
 solid.wall(r,0,H-.34,stone);
 solid.top([r],0,sill);
 solid.top([r],H-.34,0xb5b3aa);
 walk(r,(a,c,i)=>{
  const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz),u=dx/L,v=dz/L;
  const xz=(x,d=0)=>[a[0]+x*u+d*v,a[1]+x*v-d*u];
  const point=(x,y,d)=>[a[0]+x*u+d*v,y,a[1]+x*v-d*u];
  function face(batch,l,h,W,Y,d,col,hi){
   const k=batch.c.length;
   batch.quad(point(l,h,d),point(l,Y,d),point(W,Y,d),point(W,h,d),col);
   if(hi)batch.c.splice(k+3,6,...mul(hi,1),...mul(hi,1))
  }
  function volume(batch,l,h,w,Y,d,deep,col,top=col){
   batch.strip(xz(l),xz(l+w),d+deep/2,deep,h,Y-h,col,top)
  }
  volume(solid,0,H-.36,L,H-.082,-.21,.214,stone);
  volume(metal,-.012,H-.087,L+.024,H,-.237,.261,0x646565,0x979994);
  if(L>6){
   for(let j=2.3;j<L-1;j+=4.65){
    const [X,Z]=xz(j,-1.03);
    if(!inside(X,Z))continue;
    volume(metal,j-.187,H-.335,.374,H-.26,-1.2,.35,0x676863);
    for(let n=-2;n<=2;n++)metal.strip(xz(j-.145),xz(j+.145),-1.05+n*.05,.017,H-.244,0,0x969586)
   }
  }
  if(plain.includes(i))return;
  face(solid,0,0,L,.19,.015,0x706d67);
  for(let y=.82;y<H-.44;y+=.85)face(solid,0,y,L,y+.011,.007,0xbfb9af);
  if(L<2.8)return;
  const count=Math.max(1,Math.round(L/1.82));
  for(let k=1;k<count;k++)face(solid,k*L/count-.009,.19,k*L/count+.008,H-.36,.009,0xc3bfb7);
  const window=(x,w,low,top,n,d=.053)=>{
   const tone=mul(0x64818b,.66+.44*rng());
   face(metal,x,low,x+w,top,d,dark);
   for(let j=0;j<n;j++){
    const l=x+j*w/n+.047,right=x+(j+1)*w/n-.047,clr=mul(tone,.76+rng()*.49);
    face(glass,l,low+.086,right,top-.081,d+.013,mul(clr,.48),mul(clr,1.29));
    if(rng()<.21)face(solid,l,top-.23-rng()*.67,right,top-.079,d+.024,0xbab5a8)
   }
  };
  function vents(x,t,w,h){
   face(metal,x,t,x+w,t+h,.072,0x263035);
   for(let j=.08;j<h;j+=.102)face(metal,x,t+j,x+w,t+j+.046,.097,0x626963)
  }
  if(service.includes(i)){
   vents(.34,2.52,Math.min(L-.68,3.7),.76);
   face(metal,.4,.06,2.33,2.37,.043,0x454947);
   face(metal,1.315,.06,1.365,2.37,.06,sill);
   if(L>9)window(L*.38,L*.49,.36,2.87,Math.ceil(L/4.5));
   return
  }
  const courtyard=school&&i===2;
  const n=Math.max(1,Math.round(L/7.6)),step=L/n;
  for(let j=0;j<n;j++){
   const x=j*step,w=step-.67;
   const door=doors.includes(i)&&j===Math.floor(n/2);
   if(courtyard&&j===0){vents(x+1.12,2.55,3.11,.63);continue}
   window(x+.335,w,.14,g-.87,Math.max(2,Math.round(w/1.36)));
   face(metal,x+.335,g-1.42,x+step-.335,g-1.35,.087,0x333e40);
   if(!courtyard)face(metal,x+.335,g-.85,x+step-.335,g-.57,.063,j%3===0?trim:dark);
   if(j===0||j%2===0)volume(solid,x+.01,.03,.325,g-.45,.005,.146,stone,0xede8dc);
   if(door){
    const mid=x+step*.5;
    window(mid-1.24,2.48,.018,2.67,2,.122);
    for(const k of [-1,1])volume(metal,mid+.133*k-.02,.71,.04,1.56,.14,.08,0xcbac7b);
    if(!courtyard){
     volume(solid,mid-2.37,2.92,4.74,3.125,-.027,1.31,dark,0x757675);
     for(let q=0;q<11;q++)volume(metal,mid-2.24+.44*q,2.832,.092,2.921,.022,1.14,trim)
    }
   }
   if(!two)continue;
   if(courtyard){
    if(j===Math.floor(n/2)){
     face(solid,x+.555,g-.85,x+step-.555,H-.12,.103,trim);
     window(x+.57,step-1.14,g+1,H-1.17,5,.131)
    }else if(j===n-1||j===1){
     window(x+.4,step*.43,g+1,H-1.17,3);window(x+step*.59,step*.23,g+1,H-1.17,2)
    }
   }else if(school&&i===3){
    if(j===0)vents(x+.68,H-2.6,w-.72,1.11);
    else window(x+.7,w-1.26,g+.91,H-1.3,3)
   }else{
    window(x+.42,w-.17,g+.21,H-1.05,Math.max(2,Math.round(w/1.38)));
    face(metal,x+.42,H-1.038,x+step-.42,H-.76,.062,j%2?dark:trim);
    if(j%2===0)face(solid,x+.42,g-.56,x+step-.42,g+.18,.051,trim)
   }
  }
 });
 for(const [x,z,a] of plant){
  const pt=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)];
  const box=(u,v,y,w,h,d,c)=>{const [X,Z]=pt(u,v);metal.box(X,y,Z,w,h,d,c,a)};
  box(0,0,H-.341,4.5,.18,2.34,0x767c78);
  box(0,0,H-.16,4.18,1.03,1.97,0xcdcbc4);
  for(const s of [-1,1]){
   const [X,Z]=pt(s*1.01,0);
   const fan=Array.from({length:12},(_,i)=>[X+.8*Math.cos(Math.PI*i/6),Z+.8*Math.sin(Math.PI*i/6)]);
   metal.top([fan],H+.885,0x445257);
   for(let j=-2;j<3;j++)box(s*1.01+j*.274,0,H+.903,.059,.04,1.53,0xa3a5a3);
   for(let j=0;j<6;j++)box(0,s*.996,H+.025+j*.13,3.8,.079,.049,0x646b6b)
  }
  for(let j=-1;j<=1;j++){
   box(j*1.52,-1.41,H-.34,.29,.26,.83,0x737675);
   box(j*1.52,-1.41,H-.08,.24,.055,.73,0xa6a6a4)
  }
  box(0,1.74,H-.34,4.34,.57,.44,0x929996);
  box(2.42,.84,H-.34,.56,.57,2.23,0xa7aba7)
 }
 for(const [q,n,roughness,metalness] of [[solid,'Pale limestone',.82,0],[glass,'Retail glazing',.29,.19],[metal,'Frames, vents and fittings',.56,.14]]){
  group.add(q.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness}),n))
 }
 group.name=b.name;
 return group
}
