// Pavement loops for the pedestrians of the inner streets. For every block the
// path follows the walls at a walking distance and avoids roads, water, other
// buildings, lamps, trunks and café terraces. Writes app/data/streets.json.
import {readFileSync,writeFileSync} from 'node:fs';
const url=n=>new URL('../data/'+n,import.meta.url),read=n=>JSON.parse(readFileSync(url(n)));
const D=read('district.json'),fronts=read('storefronts.json'),places=read('places.json'),infill=read('infill.json'),shore=read('walk.json').points;
const {hypot,min,max,abs}=Math;
const ring=(x,z,r)=>{let v=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)v=!v}return v};
const boxed=(polys,pad)=>polys.map(p=>({p,x:min(...p[0].map(q=>q[0]))-pad,X:max(...p[0].map(q=>q[0]))+pad,z:min(...p[0].map(q=>q[1]))-pad,Z:max(...p[0].map(q=>q[1]))+pad}));
const inside=(x,z,s)=>s.some(({p,...b})=>x>b.x&&x<b.X&&z>b.z&&z<b.Z&&ring(x,z,p[0])&&!p.slice(1).some(r=>ring(x,z,r)));
const near=(x,z,s,d)=>[[0,0],[d,0],[-d,0],[0,d],[0,-d]].some(([i,j])=>inside(x+i,z+j,s));
const solid=D.buildings.filter(b=>b.kind!=='bridge'),walls=boxed(solid.map(b=>b.foot),1);
const L=D.layers,roads=boxed([...L.road,...L.parking,...L.basin,...L.works,...L.sport,...L.play],1),wet=boxed([...D.water,...L.grass,...L.earth],1);
const grid=new Map(),put=(x,z,r)=>{const k=Math.floor(x/6)+','+Math.floor(z/6);(grid.get(k)||grid.set(k,[]).get(k)).push([x,z,r])};
for(const [x,z] of D.lamps)put(x,z,.55);for(const [x,z] of D.trees)put(x,z,.75);
const post=(x,z)=>{const i=Math.floor(x/6),j=Math.floor(z/6);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const [u,v,r] of grid.get((i+a)+','+(j+b))||[])if(hypot(u-x,v-z)<r)return true;return false};
const list=Array.isArray(places)?places:places.places,open=new Set(list.filter(p=>p.terrace).map(p=>p.id));
const yards=[...fronts,...infill.fronts].filter(f=>open.has(f.placeID));
const yard=(x,z)=>yards.some(f=>{const [a,b]=f.fromXZ,w=hypot(f.toXZ[0]-a,f.toXZ[1]-b),c=(f.toXZ[0]-a)/w,s=(f.toXZ[1]-b)/w,u=(x-a)*c+(z-b)*s,v=(z-b)*c-(x-a)*s;return u>-2.5&&u<w+2.5&&v>-1&&v<8.5});
const quay=(x,z)=>shore.some(p=>hypot(p[0]-x,p[1]-z)<6);
const free=(x,z)=>!near(x,z,walls,.75)&&!near(x,z,roads,.7)&&!inside(x,z,wet)&&!post(x,z)&&!yard(x,z)&&!quay(x,z);
const options=[2.4,2.9,1.9,3.5,1.45,4.2,5];
const area=r=>r.reduce((s,[x,z],i)=>{const [a,b]=r[(i+1)%r.length];return s+x*b-a*z},0)/2;
const routes=[];
for(const b of solid){
 let r=b.foot[0];if(area(r)<0)r=[...r].reverse();
 const per=r.reduce((s,p,i)=>s+hypot(p[0]-r[(i+1)%r.length][0],p[1]-r[(i+1)%r.length][1]),0);
 if(per<70||per>1300||b.xy[0]<-640||b.height<4)continue;
 const base=[];
 r.forEach(([x,z],i)=>{const [u,v]=r[(i+1)%r.length],l=hypot(u-x,v-z);if(l<.3)return;for(let d=.4;d<l;d+=1)base.push([x+(u-x)*d/l,z+(v-z)*d/l,(v-z)/l,-(u-x)/l])});
 // Average the outward direction, so corners become arcs.
 const n=base.length;
 let nor=base.map(p=>[p[2],p[3]]);
 for(let k=0;k<5;k++)nor=nor.map((_,i)=>{const a=nor[(i+n-1)%n],c=nor[(i+1)%n],q=nor[i],x=a[0]+c[0]+2*q[0],z=a[1]+c[1]+2*q[1],l=hypot(x,z)||1;return [x/l,z/l]});
 let last=2.4;
 let pts=base.map(([x,z],i)=>{
  const o=[...options].sort((a,c)=>abs(a-last)*.7+abs(a-2.4)*.5-abs(c-last)*.7-abs(c-2.4)*.5).find(d=>free(x+nor[i][0]*d,z+nor[i][1]*d));
  if(o===undefined)return null;last=o;return [x+nor[i][0]*o,z+nor[i][1]*o]
 });
 for(let k=0;k<7;k++)pts=pts.map((p,i)=>{const a=pts[(i+n-1)%n],c=pts[(i+1)%n];if(!p||!a||!c)return p;const q=[(a[0]+c[0]+2*p[0])/4,(a[1]+c[1]+2*p[1])/4];return near(...q,walls,.55)?p:q});
 pts=pts.map(p=>p&&(near(...p,walls,.5)||near(...p,roads,.45)||post(...p)||yard(...p))?null:p);
 for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];if(p&&q&&hypot(p[0]-q[0],p[1]-q[1])>2.4)pts[i]=null}
 const save=(run,loop)=>{const out=run.filter((_,i)=>i%3===0||i===run.length-1).map(p=>p.map(v=>+v.toFixed(2)));routes.push({loop,points:out})};
 const gap=pts.indexOf(null);
 if(gap<0){save(pts,true);continue}
 let run=[];
 for(let i=1;i<=n;i++){const p=pts[(gap+i)%n];if(p)run.push(p);if(!p||i===n){if(run.length>=26)save(run,false);run=[]}}
}
// Two buildings may share one pavement. Keep the longer path there.
const len=r=>r.points.reduce((s,p,i,a)=>i?s+hypot(p[0]-a[i-1][0],p[1]-a[i-1][1]):0,0);
routes.sort((a,b)=>len(b)-len(a));const kept=[];
for(const r of routes){const clash=r.points.filter(p=>kept.some(k=>k.points.some(q=>hypot(p[0]-q[0],p[1]-q[1])<2.2))).length;if(clash<r.points.length*.25)kept.push(r)}
writeFileSync(url('streets.json'),JSON.stringify(kept));
console.log(kept.length,'paths,',kept.filter(r=>r.loop).length,'closed,',Math.round(kept.reduce((s,r)=>s+len(r),0)),'m');
