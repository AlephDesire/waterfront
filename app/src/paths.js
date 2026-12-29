// Where to walk. The street is a grid of costs in the local metres of the map,
// the mall is one grid per storey in plan metres joined by the escalators.
// No WebGL here: app/tools/routes.mjs runs the same code in Node.js.
import D from '../data/district.json';
import {fences} from './plots.js';
import {gates,escalators,pointOn,LANE,outline,levels,planOf,world} from './hall.js';
const {hypot,min,max,abs,floor,ceil,round,sqrt}=Math;
const BLOCK=255,DIAG=Math.SQRT2;

// A binary heap over cell numbers.
class Heap{
 constructor(){this.k=[];this.v=[]}
 push(k,v){const K=this.k,V=this.v;let i=K.length;K.push(k);V.push(v);while(i){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p}K[i]=k;V[i]=v}
 pop(){
  const K=this.k,V=this.v,top=V[0];this.key=K[0];const k=K.pop(),v=V.pop(),n=K.length;
  if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];V[i]=V[c];i=c}K[i]=k;V[i]=v}
  return top
 }
 get size(){return this.k.length}
}
class Grid{
 constructor(x,y,X,Y,cell,floors=1){
  Object.assign(this,{x,y,cell,w:ceil((X-x)/cell),h:ceil((Y-y)/cell),floors});
  this.plane=this.w*this.h;this.cost=new Uint8Array(this.plane*floors).fill(10);this.links=new Map()
 }
 at(x,y,f=0){const i=floor((x-this.x)/this.cell),j=floor((y-this.y)/this.cell);return i<0||j<0||i>=this.w||j>=this.h?-1:f*this.plane+j*this.w+i}
 point(c){const f=floor(c/this.plane),r=c-f*this.plane,j=floor(r/this.w);return [this.x+(r-j*this.w+.5)*this.cell,this.y+(j+.5)*this.cell,f]}
 // Even-odd fill at the cell centres.
 fill(rings,paint){
  const ys=rings.flatMap(r=>r.map(p=>p[1])),s=this.cell;
  for(let j=max(0,floor((min(...ys)-this.y)/s));j<min(this.h,ceil((max(...ys)-this.y)/s)+1);j++){
   const y=this.y+(j+.5)*s,cut=[];
   for(const r of rings)for(let a=0,b=r.length-1;a<r.length;b=a++){const [x,z]=r[a],[u,v]=r[b];if(z>y!==v>y)cut.push(x+(u-x)*(y-z)/(v-z))}
   cut.sort((a,b)=>a-b);
   for(let k=0;k+1<cut.length;k+=2)for(let i=max(0,ceil((cut[k]-this.x)/s-.5));i<this.w&&this.x+(i+.5)*s<cut[k+1];i++)paint(j*this.w+i)
  }
 }
 // Cells within r of a broken line.
 stroke(line,r,paint,closed=true){
  const s=this.cell;
  for(let a=closed?0:1;a<line.length;a++){
   const [x,z]=line[a],[u,v]=line[(a||line.length)-1],dx=u-x,dz=v-z,l=dx*dx+dz*dz||1;
   for(let j=max(0,floor((min(z,v)-r-this.y)/s));j<=min(this.h-1,floor((max(z,v)+r-this.y)/s));j++)for(let i=max(0,floor((min(x,u)-r-this.x)/s));i<=min(this.w-1,floor((max(x,u)+r-this.x)/s));i++){
    const p=this.x+(i+.5)*s-x,q=this.y+(j+.5)*s-z,t=max(0,min(1,(p*dx+q*dz)/l));if(hypot(p-dx*t,q-dz*t)<r)paint(j*this.w+i)
   }
  }
 }
 // The closest open cell, looking outwards in rings.
 open(x,y,f=0,reach=80){
  const s=this.cell;let best=-1,far=1e9;
  for(let r=0;r<=reach/s&&far>(r-1)*s;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i+=abs(j)===r?1:2*r||1){
   const c=this.at(x+i*s,y+j*s,f);if(c<0||this.cost[c]===BLOCK)continue;
   const p=this.point(c),d=hypot(p[0]-x,p[1]-y);if(d<far){far=d;best=c}
  }
  return best
 }
 // Shortest ways from one cell to several others. Stops when all are settled.
 search(from,goals){
  const n=this.cost.length,dist=this.dist??=new Float32Array(n),prev=this.prev??=new Int32Array(n);dist.fill(1e9);prev.fill(-1);
  const heap=new Heap(),{w,cost,plane,cell}=this,left=new Set(goals.filter(g=>g>=0)),one=left.size===1?this.point([...left][0]):null;
  const guess=c=>{if(!one||this.floors>1)return 0;const r=c%plane,j=floor(r/w),dx=abs(this.x+(r-j*w+.5)*cell-one[0]),dy=abs(this.y+(j+.5)*cell-one[1]);return max(dx,dy)+(DIAG-1)*min(dx,dy)};
  if(from<0)return dist;dist[from]=0;heap.push(guess(from),from);
  while(heap.size&&left.size){
   const c=heap.pop(),d=dist[c];if(heap.key>d+guess(c)+.01)continue;
   left.delete(c);
   const r=c%plane,i=r%w,j=(r-i)/w,go=(e,l)=>{const v=d+l;if(v<dist[e]-.001){dist[e]=v;prev[e]=c;heap.push(v+guess(e),e)}};
   for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
    if(!a&&!b||i+a<0||i+a>=w||j+b<0||j+b>=this.h)continue;
    const e=c+a+b*w;if(cost[e]===BLOCK)continue;
    if(a&&b&&(cost[c+a]===BLOCK||cost[c+b*w]===BLOCK))continue;
    go(e,cell*(a&&b?DIAG:1)*(cost[e]+cost[c])/20)
   }
   for(const [e,l] of this.links.get(c)||[])go(e,l)
  }
  return dist
 }
 trace(to){const out=[];for(let c=to;c>=0;c=this.prev[c])out.push(c);return out.reverse()}
 // Price of a straight line, or Infinity when something stands in the way.
 line(a,b){
  const l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,ceil(l/this.cell*2.5));let sum=0;
  for(let k=0;k<=n;k++){const c=this.at(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,a[2]);if(c<0||this.cost[c]===BLOCK)return Infinity;sum+=this.cost[c]}
  return l*sum/(n+1)/10
 }
 // Straighten the staircase of cells without leaving the pavement for it.
 pull(cells){
  const p=cells.map(c=>this.point(c));if(p.length<3)return p;
  const run=[0];for(let i=1;i<p.length;i++)run[i]=run[i-1]+this.line(p[i-1],p[i]);
  const out=[p[0]];let i=0;
  while(i<p.length-1){
   let best=i+1;
   for(let step=1,j=i+1;j<p.length;j+=step){if(this.line(p[i],p[j])<=(run[j]-run[i])*1.01+.15)best=j;else if(j-best>24)break}
   out.push(p[best]);i=best
  }
  return out
 }
}

// ---- Streets ----
let street=null;
export function streetGrid(){
 if(street)return street;
 const g=street=new Grid(-520,-760,600,760,1.5),c=g.cost,L=D.layers;
 const over=v=>i=>{if(c[i]<v)c[i]=v},set=v=>i=>{c[i]=v},each=(list,v)=>{for(const r of list||[])g.fill(r,over(v))};
 each(L.earth,20);each(L.grass,19);each(L.verge,19);each(L.parking,17);each(L.road,38);each(L.sport,34);each(L.play,24);
 // The model draws footpaths across lawns: they are pavement again.
 for(const r of L.walk||[])g.fill(r,set(10));
 for(const [x,z,a,l] of D.cross){const s=Math.sin(a),k=Math.cos(a),h=l/2+.6;g.stroke([[x-k*h,z-s*h],[x+k*h,z+s*h]],2.1,i=>{if(c[i]===38)c[i]=12},false)}
 each(L.basin,120);each(L.works,90);for(const [,,r] of D.sites)each([r[0]&&typeof r[0][0][0]==='number'?r:r.flat()],90);
 for(const [x,z] of D.trees)g.stroke([[x,z],[x,z]],.9,i=>{if(c[i]<30)c[i]+=14},false);
 for(const w of D.water){g.fill(w,set(BLOCK));for(const r of w)g.stroke(r,1.1,set(BLOCK))}
 for(const r of fences(D)){g.fill([r],set(BLOCK));g.stroke(r,.9,set(BLOCK))}
 for(const b of D.buildings)if(b.kind!=='bridge')for(const f of b.parts.length?b.parts.map(p=>p[0]):[b.foot]){g.fill(f,set(BLOCK));for(const r of f){g.stroke(r,1.9,i=>{if(c[i]<BLOCK)c[i]=min(200,c[i]+5)});g.stroke(r,.95,set(BLOCK))}}
 return g
}
const reach=(g,p)=>{const c=g.at(p[0],p[1],p[2]||0);return c>=0&&g.cost[c]!==BLOCK?c:g.open(p[0],p[1],p[2]||0)};
// A way between two points of the street, [[x, z], …], or null.
export function streetWay(from,to){
 const g=streetGrid(),a=reach(g,from),b=reach(g,to);if(a<0||b<0)return null;
 const d=g.search(a,[b])[b];if(d>1e8)return null;
 return finish(g.pull(g.trace(b)).map(p=>[p[0],p[1]]),from,to)
}
export function streetCosts(from,list){
 const g=streetGrid(),cells=list.map(p=>reach(g,p)),d=g.search(reach(g,from),cells);return cells.map(c=>c<0?1e9:d[c])
}
// Swap the cell centres at both ends for the real points when they are close.
function finish(p,from,to){
 if(hypot(p[0][0]-from[0],p[0][1]-from[1])<4)p[0]=[from[0],from[1],...p[0].slice(2)];else p.unshift([from[0],from[1],...p[0].slice(2)]);
 if(hypot(p.at(-1)[0]-to[0],p.at(-1)[1]-to[1])<6){if(p.length>1&&hypot(p.at(-1)[0]-to[0],p.at(-1)[1]-to[1])<1.6)p.pop();p.push([to[0],to[1],...p.at(-1).slice(2)])}
 return p
}

// ---- Galerija ----
let mall=null,stamp=-1;
export function mallGrid(){
 const now=levels.reduce((s,l)=>s+l.things.length,0);if(mall&&stamp===now)return mall;stamp=now;
 const g=mall=new Grid(-16,-8,328,192,1,3),c=g.cost;
 c.fill(BLOCK);
 levels.forEach((l,f)=>{
  const o=f*g.plane,shut=i=>{c[o+i]=BLOCK},odd=new Set();
  g.fill([outline],i=>{c[o+i]=10});g.stroke(outline,.45,shut);
  for(const r of l.solid){g.fill([r.ring],i=>{odd.has(i)?odd.delete(i):odd.add(i)});g.stroke(r.ring,.45,shut)}
  odd.forEach(shut);
  for(const r of [...l.units,...l.voids]){g.fill([r.ring],shut);g.stroke(r.ring,.45,shut)}
  for(const t of l.things)g.stroke([[t[0],t[1]]],t[2]+.45,shut);
  for(const e of escalators)if(e.level===f)g.stroke([pointOn(e,.4,0),pointOn(e,e.l-.4,0)],2.1,shut,false)
 });
 // Keep a step away from glass, planters and balustrades where there is room.
 const tight=[];for(let i=0;i<c.length;i++)if(c[i]!==BLOCK&&[1,-1,g.w,-g.w].some(k=>c[i+k]===BLOCK))tight.push(i);for(const i of tight)c[i]=15;
 for(const e of escalators)for(const up of [true,false]){
  const v=up?LANE:-LANE,ends=[[...pointOn(e,-1.5,v),e.level],[...pointOn(e,e.l+1.5,v),e.level+1]].map(p=>g.open(p[0],p[1],p[2],8)),[a,b]=up?ends:[ends[1],ends[0]];
  if(a<0||b<0)continue;(g.links.get(a)||g.links.set(a,[]).get(a)).push([b,e.l+7,e,up])
 }
 return g
}
// Points are [x, z, level]. Returns legs, one per storey, with the escalator that ends each of them.
export function mallWay(from,to){
 const g=mallGrid(),A=[...planOf(from[0],from[1]),from[2]],B=[...planOf(to[0],to[1]),to[2]],a=reach(g,A),b=reach(g,B);if(a<0||b<0)return null;
 if(g.search(a,[b])[b]>1e8)return null;
 const legs=[];let run=[];const cells=g.trace(b);
 cells.forEach((c,i)=>{run.push(c);const n=cells[i+1];if(n===undefined||floor(n/g.plane)!==floor(c/g.plane)){const l=n===undefined?null:g.links.get(c).find(l=>l[0]===n);legs.push({level:floor(c/g.plane),points:g.pull(run).map(([s,d])=>world(s,d)),lift:l&&{lift:l[2],up:l[3]}});run=[]}});
 legs[0].points=finish(legs[0].points,from,legs.length>1?legs[0].points.at(-1):to);if(legs.length>1)legs.at(-1).points=finish(legs.at(-1).points,legs.at(-1).points[0],to);
 for(const l of legs)if(l.lift){const {lift:e,up}=l.lift;l.points.push(world(...pointOn(e,up?-.2:e.l+.2,up?LANE:-LANE)))}
 return legs
}
export function mallCosts(from,list){const g=mallGrid(),q=p=>reach(g,[...planOf(p[0],p[1]),p[2]]),cells=list.map(q),d=g.search(q(from),cells);return cells.map(c=>c<0?1e9:d[c])}
export const gateIn=g=>[g.at[0]-g.out[0]*4,g.at[1]-g.out[1]*4,0],gateOut=g=>[g.at[0]+g.out[0]*5,g.at[1]+g.out[1]*5];
// Which of the six doors makes the whole way shortest.
export function bestGate(outside,inner,streetFirst=true){
 const a=streetCosts(outside,gates.map(gateOut)),b=mallCosts(inner,gates.map(gateIn));let k=0;gates.forEach((_,i)=>{if(a[i]+b[i]<a[k]+b[k])k=i});
 return {gate:gates[k],outside:a[k],inside:b[k],total:a[k]+b[k]}
}
export const length=p=>p.reduce((s,q,i)=>i?s+hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0,0);
