// Shopfronts for catalogue tenants without a mapped door, plus a few unnamed
// units, and the depth of the walk-in room behind every front.
// Positions along a façade are a guess: only the building itself is sourced.
import {readFileSync as file,writeFileSync as write} from 'node:fs';
import {strict as assert} from 'node:assert';
const url=k=>new URL('../data/'+k+'.json',import.meta.url),read=k=>JSON.parse(file(url(k),'utf8'));
const D=read('district'),places=read('places'),signs=read('storefronts'),walk=read('walk');
const buildings=new Map(D.buildings.map(b=>[b.id,b])),tenant=new Map(places.map(p=>[p.id,p]));
const {hypot,min,max,round,abs,floor,exp}=Math,mall='w542341429';
const rnd=(s=>()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296))(77117);
const inRing=(x,z,r)=>{let v=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)v=!v}return v};
const inFoot=(x,z,f)=>inRing(x,z,f[0])&&!f.slice(1).some(r=>inRing(x,z,r));
const feet=b=>b.parts.length?b.parts.map(p=>p[0]):[b.foot];
const solid=D.buildings.filter(b=>b.kind!=='bridge').map(b=>{const r=feet(b).flatMap(f=>f[0]);return {b,f:feet(b),x:min(...r.map(p=>p[0])),X:max(...r.map(p=>p[0])),z:min(...r.map(p=>p[1])),Z:max(...r.map(p=>p[1]))}});
const at=(x,z)=>solid.find(s=>x>s.x&&x<s.X&&z>s.z&&z<s.Z&&s.f.some(f=>inFoot(x,z,f)));
const within=(x,z,b)=>feet(b).some(f=>inFoot(x,z,f))||inFoot(x,z,b.foot);
const segDist=(x,z,[a,b],[c,d])=>{const u=c-a,v=d-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return hypot(a+u*t-x,b+v*t-z)};
const lineDist=(x,z,p)=>{let d=1e9;for(let i=1;i<p.length;i++)d=min(d,segDist(x,z,p[i-1],p[i]));return d};
const street=(x,z)=>min(...D.lanes.map(l=>lineDist(x,z,l[0])),lineDist(x,z,walk.points)+4);

// What the visitor finds inside.
const text=p=>(p.name+' '+(p.detail||'')).toLowerCase();
const rules=[[/автосалон/,'cars'],[/maxi|маркет|супермаркет|продуктов/,'market'],[/груминг|зоомагазин/,'pets'],[/цвет/,'flowers'],
 [/винотек|гастроном|органическ|tabac|сигар/,'wine'],[/паб|коктейл|лаунж|\bbar\b|buddha/,'bar'],[/пекарн|кондитер|десерт|блинн/,'bakery'],
 [/аптек|косметик|drogerie/,'pharmacy'],[/банк|обмен/,'bank'],[/фитнес|пилатес|йог|танц|тренаж/,'gym'],
 [/детск|игров|развива|дет/,'kids'],[/парикмах|барбер|маникюр|ресниц|волос|салон красоты|красот|массаж|спа|космет/,'beauty'],
 [/клиник|стомат|медиц|рентген|дермат/,'clinic'],[/мебел|матрас|светильн|керамик|плитк|отделоч|обои|декор/,'home'],
 [/техник|ремонт телеф/,'tech'],[/галерея/,'gallery'],[/настольн/,'books'],[/химчист|чистка/,'laundry'],[/страхов|недвиж|продаж|технологич|агент/,'office']];
const byCategory={'кафе':'cafe','ресторан':'restaurant','продукты':'market','здоровье':'clinic','красота':'beauty','спорт':'gym','банк':'bank','дети':'kids','услуги':'office','магазин':'fashion','отель':'office','развлечения':'kids'};
const kindOf=p=>{
 if(p.category==='здоровье'&&!/аптек|drogerie/.test(text(p)))return 'clinic';
 if(/matcha/.test(text(p)))return 'cafe';
 if(/outdoor/.test(text(p)))return 'sport';
 if(['кафе','ресторан'].includes(p.category)){const r=rules.find(([t,k])=>['bar','bakery'].includes(k)&&t.test(text(p)));return r?r[1]:byCategory[p.category]}
 return rules.find(([t])=>t.test(text(p)))?.[1]||byCategory[p.category]
};

// A front runs left to right as seen from the street, v points outwards.
const frame=(a,b)=>{const w=hypot(b[0]-a[0],b[1]-a[1]),c=(b[0]-a[0])/w,s=(b[1]-a[1])/w;return {w,p:(u,v)=>[a[0]+c*u-s*v,a[1]+s*u+c*v]}};
const rooms=[];
const quad=(f,l,r,d,D)=>[f.p(l,d),f.p(r,d),f.p(r,-D),f.p(l,-D)];
function overlap(A,B){
 for(const q of [A,B])for(let i=0;i<4;i++){
  const [x,z]=q[i],[X,Z]=q[(i+1)%4],n=[Z-z,x-X],pr=r=>r.map(p=>p[0]*n[0]+p[1]*n[1]);
  const a=pr(A),b=pr(B),e=.12*hypot(...n);if(max(...a)<min(...b)+e||max(...b)<min(...a)+e)return false
 }
 return true
}
function depthOf(f,front,b,limit=11,least=4){
 const d=front.depth;let good=0;
 for(let D=1;D<=limit;D+=.5){
  let ok=true;
  for(let u=.2;ok&&u<=f.w-.19;u+=min(.8,(f.w-.4)/3))ok=within(...f.p(u,-D-.12),b);
  if(!ok&&D>1.4)break;
  if(rooms.some(r=>overlap(r,quad(f,0,f.w,d,D))))break;
  good=D
 }
 return good>=least?good:0
}
const taken=new Map(),note=(bid,s)=>{if(!taken.has(bid))taken.set(bid,[]);taken.get(bid).push(s)};
const out=[];
function register(s,p){
 const f=frame(s.fromXZ,s.toXZ),b=buildings.get(s.bid),kind=s.kind||kindOf(p);
 const D=s.bottom||/^(vagon|park-kafe|st-regis)$/.test(s.key)?0:depthOf(f,s,b);
 const r={kind,D};
 if(D)rooms.push(quad(f,0,f.w,s.depth,D));
 note(s.bid,[s.fromXZ,s.toXZ]);
 return r
}
// Fronts that exist in the façade data keep their place.
const known=signs.map(s=>register(s,tenant.get(s.placeID)));

const palette=['20302f','2b2f36','3a2a26','7a3b2a','274548','5b2e2c','3d4f63','1f3a5c','6d5a44','35402f','54616b','4b3f58','b0573a','2f5d50','7d6238'];
const fonts=['600 Arial','500 Georgia','700 Verdana','italic Georgia','700 Trebuchet MS','400 Arial','700 Georgia','500 Verdana'];
let n=0;
function make(bid,a,b,o){
 const i=n++;
 return {key:'in-'+(o.placeID||bid+'-'+i),bid,title:o.title,fromXZ:a.map(v=>+v.toFixed(3)),toXZ:b.map(v=>+v.toFixed(3)),
  color:palette[floor(rnd()*palette.length)],...(['cafe','bakery','flowers','restaurant','tea','wine'].includes(o.kind)&&rnd()<.6?{shade:rnd()<.5?2:true}:{}),font:fonts[floor(rnd()*fonts.length)],...o}
}
const dims=b=>{
 const L=b.parts.length?max(...b.parts.map(p=>p[1])):b.levels,H=b.height/L;
 if(b.id==='w528243518')return {height:3.63,depth:.163};
 return {height:b.role==='context'?min(3.63,H+.05):H<3.6&&b.role==='bw'?3.22:3.63,depth:.52}
};
// Tables already stand in front of these addresses. Give them the front.
for(const s of signs)if(s.key.startsWith('loc-')){
 const p=tenant.get(s.placeID),b=buildings.get(s.bid);
 const rec=make(s.bid,s.fromXZ,s.toXZ,{title:s.title,placeID:s.placeID,kind:kindOf(p),...dims(b),depth:s.depth,located:true});
 const i=signs.indexOf(s);rec.D=known[i].D;known[i].D=0;out.push(rec)
}
function spans(b){
 const list=[];
 for(const f of feet(b))f[0].forEach((q,i)=>{
  const p=f[0][(i+1)%f[0].length],g=frame(p,q);if(g.w<5)return;
  // Ring direction differs between sources, so test which side is outside.
  const side=within(...g.p(g.w/2,.4),b)?null:g,h=side||frame(q,p);
  if(within(...h.p(h.w/2,.4),b))return;
  let from=null;
  const ok=u=>{
   for(const v of [.7,2.4,4.6])if(at(...h.p(u,v)))return false;
   const [x,z]=h.p(u,.3);
   if((taken.get(b.id)||[]).some(([a,c])=>segDist(x,z,a,c)<1.1))return false;
   return true
  };
  for(let u=.5;u<=h.w-.45;u+=.25){
   const free=ok(u);
   if(free&&from===null)from=u;
   if((!free||u+.25>h.w-.45)&&from!==null){const end=free?u:u-.25;if(end-from>=4.8)list.push({h,from,end});from=null}
  }
 });
 return list
}
function slots(b,want){
 const res=[];
 for(const {h,from,end} of spans(b)){
  const w=min(want,end-from),room=end-from-w;
  for(let u=from;u<=from+room+.01;u+=max(.5,min(1.5,room||1))){
   const a=h.p(u,0),c=h.p(u+w,0),mid=h.p(u+w/2,3.5),d=street(...mid);
   let open=0;for(const v of [7,10,14,19])if(!at(...h.p(u+w/2,v)))open++;
   const tree=D.trees.some(([x,z])=>hypot(x-h.p(u+w/2,2)[0],z-h.p(u+w/2,2)[1])<1.5)?.35:0;
   res.push({a,c,mid:h.p(u+w/2,0),score:1.4*exp(-d/22)+.12*open-tree+.012*w})
  }
 }
 return res
}
const width={cars:12,market:9,restaurant:8.4,bar:8.4,gym:8.5,kids:8,home:8,bank:7.5,cafe:7.4,bakery:7,fashion:7.4,clinic:7};
function put(b,o,ll){
 const kind=o.kind,list=slots(b,width[kind]||6.6);
 for(const s of list)s.rank=ll?hypot(s.mid[0]-ll[0],s.mid[1]-ll[1])-3*s.score:-s.score;
 list.sort((p,q)=>p.rank-q.rank);
 for(const s of list.slice(0,60)){
  const d=dims(b),f=frame(s.a,s.c),D=depthOf(f,d,b);if(!D)continue;
  const rec={...make(b.id,s.a,s.c,{...o,...d}),D};
  rooms.push(quad(f,0,f.w,d.depth,D));note(b.id,[rec.fromXZ,rec.toXZ]);out.push(rec);return rec
 }
}
const missed=[],skip=new Set(['w670824807',mall]);
const homeless=places.filter(p=>p.accuracy==='building'&&!skip.has(p.bid)&&p.floor!=='1'&&p.floor!==1&&p.category!=='отель');
for(const p of [...homeless.filter(p=>p.lat),...homeless.filter(p=>!p.lat)]){
 const ll=p.lat?[(p.lng-20.45)*79110,(44.806-p.lat)*111128]:null;
 if(!put(buildings.get(p.bid),{title:p.name.split(' • ')[0],placeID:p.id,kind:kindOf(p)},ll))missed.push(p.name)
}
// Unnamed units: plain Serbian trade words, no invented companies.
const generic=[['Цвећара','flowers'],['Књижара','books'],['Оптика','optics'],['Кафе','cafe'],['Обућа','shoes'],['Пекара','bakery'],['Златара','jewelry'],['Вина и сиреви','wine'],['Дечја радња','toys'],['Фризер','beauty'],['Салата бар','cafe'],['Поклони','gifts'],['Спортска опрема','sport'],['Посластичарница','bakery'],['Папирница','books'],['Одећа','fashion'],['Техника','tech'],['Галерија слика','gallery'],['Кућа чаја','tea'],['Бицикли','bikes']];
let g=0;
for(const b of D.buildings){
 if(b.role!=='bw'&&b.role!=='civic'||b.kind==='bridge'||['construction','kindergarten','school','spa','roundhouse','restaurant','cafe','yes'].includes(b.kind))continue;
 const aim=b.role==='civic'?1:max(2,min(4,round(feet(b).flatMap(f=>f[0]).length/5)));
 for(let i=0;i<aim;i++){
  const [title,kind]=generic[g%generic.length];
  if(put(b,{title:title.toUpperCase(),kind,unnamed:true}))g++;else break
 }
}
const json='{"rooms":'+JSON.stringify(known)+',\n"fronts":[\n'+out.map(r=>JSON.stringify(r)).join(',\n')+'\n]}\n';
if(process.argv.includes('--check')){
 assert.equal(file(url('infill'),'utf8'),json,'Regenerate infill.json with node app/tools/infill.mjs');
 assert.equal(new Set(out.map(r=>r.key)).size,out.length);
 for(const r of out)assert(r.unnamed?!r.placeID:tenant.has(r.placeID),r.key)
}else write(url('infill'),json);
console.log(out.filter(r=>!r.unnamed).length,'catalogue fronts,',out.filter(r=>r.unnamed).length,'unnamed units,',rooms.length,'walk-in rooms');
if(missed.length)console.log('no free frontage:',missed.join(', '));
