// The inside of Galerija as data: plan metres (s along the river front, d into
// the block), storeys, walk-in rooms and the question «can a person stand here».
import plan from '../data/floorplan.json';
import shape from '../data/mall.json';
import layout from '../data/mall-streets.json';
import places from '../data/places.json';
import {toLocal} from './rooms.js';
const {hypot,min,max,abs,cos,sin,atan2}=Math;
export const MALL='w542341429',STOREY=6,FLOOR=.146,LINTEL=3.35;
export const angle=atan2(.816,-.578),origin=[-308.41,141.7];
const C=cos(angle),S=sin(angle);
export const world=(s,d)=>[origin[0]+C*s+S*d,origin[1]+S*s-C*d];
export const planOf=(x,z)=>{x-=origin[0];z-=origin[1];return [C*x+S*z,S*x-C*z]};
export const turn=(s,d)=>[C*s+S*d,S*s-C*d];
export const pairs=a=>Array.from({length:a.length>>1},(_,i)=>[a[2*i],a[2*i+1]]);
export const inRing=(x,z,r)=>{let v=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)v=!v}return v};
const box=r=>[min(...r.map(p=>p[0])),max(...r.map(p=>p[0])),min(...r.map(p=>p[1])),max(...r.map(p=>p[1]))];
const near=(b,s,d,m=0)=>s>b[0]-m&&s<b[1]+m&&d>b[2]-m&&d<b[3]+m;
const slug=p=>String(p.source||'').split(/[?#]/)[0].split('/').filter(Boolean).pop();
const tenants=new Map(places.filter(p=>p.bid===MALL).map(p=>[slug(p),p]));

// What a visitor finds behind the glass. The trade is sourced, the fit-out is not.
const rules=[[/супермаркет|продукты питания/,'market'],[/зоомагазин/,'pets'],[/цветы/,'flowers'],[/напитки|табач|сигар/,'wine'],[/сладост|десерт|мороженое/,'bakery'],[/кинотеатр/,'bakery'],[/бар$|клуб/,'bar'],
 [/аптек|косметик|парфюм/,'pharmacy'],[/оптика/,'optics'],[/украшен|часы/,'jewelry'],[/обувь/,'shoes'],[/самокат/,'bikes'],[/спортивные/,'sport'],[/питание/,'market'],[/игрушк/,'toys'],[/детей|детская/,'kids'],[/игров|квест/,'toys'],
 [/книги/,'books'],[/дома|мебель|кофемаш/,'home'],[/техник|телефон|связь|видеоигр/,'tech'],[/парикмах|красот/,'beauty'],[/клиник/,'clinic'],[/валют/,'bank'],[/шары|киоск|хобби/,'gifts'],[/автомоб/,'cars'],[/одежда|бель|сумк/,'fashion']];
const usual={'кафе':'cafe','ресторан':'restaurant','продукты':'market','здоровье':'pharmacy','красота':'beauty','спорт':'sport','банк':'bank','дети':'kids','услуги':'office','магазин':'fashion','развлечения':'toys'};
const trade=p=>{const t=(p?.detail||'').toLowerCase();return rules.find(([r])=>r.test(t))?.[1]||usual[p?.category]||'fashion'};
export const units=plan.units.map((u,i)=>{const p=tenants.get(u[0]),ring=pairs(u[6]);return {i,slug:u[0],level:u[1],s:u[2],d:u[3],ring,box:box(ring),place:p,title:p?.name||'',kind:trade(p)}});

// Fronts run left to right for somebody looking at the shop.
export const rooms=[],fronts=[];
export const levels=shape.floors.map((f,level)=>{
 const list=f.fronts.map(([i,as,ad,bs,bd,ns,nd,o,w,D])=>{
  const l=hypot(bs-as,bd-ad),u=[-nd,ns],flip=(bs-as)*u[0]+(bd-ad)*u[1]<0,a=flip?[bs,bd]:[as,ad];
  const q={unit:units[i],level,a,u,n:[ns,nd],l,room:null};
  if(w){
   const from=flip?l-o-w:o,at=[a[0]+u[0]*from,a[1]+u[1]*from],n=turn(ns,nd),[x,z]=world(...at);
   const r={hall:true,level,x,z,c:n[1],s:-n[0],w,D,depth:0,height:4.35,lintel:LINTEL,mid:w/2,from,index:1000+rooms.length,kind:units[i].kind,title:units[i].title,placeID:units[i].place?.id,bid:MALL,front:q};
   q.room=r;rooms.push(r)
  }
  fronts.push(q);return q
 });
 const solid=f.solid.map(r=>{const ring=pairs(r);return {ring,box:box(ring)}});
 const voids=layout.voids[level].map(r=>{const ring=pairs(r);return {ring,box:box(ring)}});
 return {fronts:list,solid,voids,walls:f.walls,glass:f.glass,kiosks:f.kiosks.map(i=>units[i]),units:units.filter(u=>u.level===level),things:[],walks:layout.walks[level]}
});
export const byPlace=new Map();
for(const q of [...fronts.filter(q=>q.room),...fronts,...levels.flatMap(l=>l.kiosks.map(unit=>({unit,level:unit.level,kiosk:true})))]){const id=q.unit.place?.id;if(id&&!byPlace.has(id))byPlace.set(id,q)}
export const outline=pairs(plan.walls),{dome,vaults}=layout,walks=layout.walks;
const words=['ТЦ Galerija · вход 1','ТЦ Galerija · вход 2','ТЦ Galerija · вход 3','ТЦ Galerija · вход 4','ТЦ Galerija · вход 5','ТЦ Galerija · вход 6'];
export const gates=layout.entrances.map(([no,s,d,ns,nd],i)=>({gate:true,no,s,d,n:[ns,nd],at:world(s,d),out:turn(ns,nd),title:words[i]}));
export const stops=layout.stops;
// Right-hand traffic: one lane up, one down, seen along the slope from below.
export const escalators=layout.escalators.map(([level,s,d,S1,D1])=>{const l=hypot(S1-s,D1-d),t=[(S1-s)/l,(D1-d)/l];return {level,s,d,l,t,right:[t[1],-t[0]]}});
export const LANE=.95;
export const onSlope=(e,s,d)=>{const x=s-e.s,y=d-e.d;return [x*e.t[0]+y*e.t[1],x*e.right[0]+y*e.right[1]]};
export const pointOn=(e,t,lane)=>[e.s+e.t[0]*t+e.right[0]*lane,e.d+e.t[1]*t+e.right[1]*lane];

const inOutline=(s,d)=>inRing(s,d,outline);
export function vacant(level,s,d){
 const f=levels[level];if(!inOutline(s,d))return false;
 let solid=false;for(const r of f.solid)if(near(r.box,s,d)&&inRing(s,d,r.ring))solid=!solid;
 if(solid)return false;
 for(const u of f.units)if(near(u.box,s,d)&&inRing(s,d,u.ring))return false;
 for(const v of f.voids)if(near(v.box,s,d)&&inRing(s,d,v.ring))return false;
 return true
}
export function roomAt(level,x,z){
 for(const r of rooms){if(r.level!==level||abs(r.x-x)>30||abs(r.z-z)>30)continue;const [u,v]=toLocal(r,x,z);if(u>0&&u<r.w&&v<0&&v>-r.D)return r}
 return null
}
// awake gives the furniture of rooms that exist at the moment.
export function clear(level,x,z,awake){
 for(const r of rooms){
  if(r.level!==level||abs(r.x-x)>30||abs(r.z-z)>30)continue;
  const [u,v]=toLocal(r,x,z);if(u<-.1||u>r.w+.1||v<-r.D-.05||v>.42)continue;
  if(abs(u-r.mid)<.56&&v>-.5)return true;
  if(v>-.42)return false;
  if(u<.28||u>r.w-.28||v<-r.D+.28)return false;
  const p=awake?.get(r)?.plan;if(p)for(const q of p.solids)if(u>q[0]-.2&&u<q[1]+.2&&v>q[2]-.2&&v<q[3]+.2)return false;
  return true
 }
 const [s,d]=planOf(x,z);
 for(const [a,b] of [[0,0],[.34,0],[-.34,0],[0,.34],[0,-.34]])if(!vacant(level,s+a,d+b))return false;
 for(const t of levels[level].things)if(hypot(s-t[0],d-t[1])<t[2]+.26&&(t.length<4||abs((s-t[0])*t[3]+(d-t[1])*t[4])<t[5]+.26&&abs((s-t[0])*t[4]-(d-t[1])*t[3])<t[6]+.26))return false;
 for(const e of escalators)if(e.level===level){const [t,v]=onSlope(e,s,d);if(t>-.25&&t<e.l+.3&&abs(v)<1.95)return false}
 return true
}
