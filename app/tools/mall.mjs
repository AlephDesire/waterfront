// Turns the leasable units on the Galerija floor plan into walkable streets.
// Sourced: the outline, the unit polygons and their floors. Derived here: the
// public space between them, which side of a unit is its shopfront, blank walls
// and how deep a rectangular room fits behind each front.
// Plan metres: s along the river front, d across the building.
import {readFileSync as file,writeFileSync as write} from 'node:fs';
import {strict as assert} from 'node:assert';
const url=k=>new URL('../data/'+k+'.json',import.meta.url),read=k=>JSON.parse(file(url(k),'utf8'));
const plan=read('floorplan'),{hypot,min,max,round,floor,abs,ceil}=Math;
const q=.25,S0=-50,D0=-16,W=round(405/q),H=round(222/q),N=W*H;
const pairs=a=>Array.from({length:a.length/2},(_,i)=>[a[2*i],a[2*i+1]]);
const outline=pairs(plan.walls);
// Blanks on the plan are not always streets, so those are outlined by hand.
const layout=read('mall-streets');
const inRing=(x,z,r)=>{let v=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)v=!v}return v};
function fill(mask,ring,v){
 const s=ring.map(p=>p[0]),d=ring.map(p=>p[1]);
 for(let j=max(0,floor((min(...d)-D0)/q));j<=min(H-1,ceil((max(...d)-D0)/q));j++)for(let i=max(0,floor((min(...s)-S0)/q));i<=min(W-1,ceil((max(...s)-S0)/q));i++)
  if(inRing(S0+(i+.5)*q,D0+(j+.5)*q,ring))mask[j*W+i]=v
}
// Exact-enough distance (in metres) to the nearest cell where mask is 0.
function distance(mask){
 const f=new Float32Array(N),a=1,b=Math.SQRT2;
 for(let i=0;i<N;i++)f[i]=mask[i]?1e6:0;
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(f[k])f[k]=min(f[k],f[k-1]+a,f[k-W]+a,f[k-W-1]+b,f[k-W+1]+b)}
 for(let j=H-2;j>0;j--)for(let i=W-2;i>0;i--){const k=j*W+i;if(f[k])f[k]=min(f[k],f[k+1]+a,f[k+W]+a,f[k+W+1]+b,f[k+W-1]+b)}
 for(let i=0;i<N;i++)f[i]*=q;return f
}
const not=m=>m.map(v=>v?0:1);
function connected(m,s,d){
 const out=new Uint8Array(N),st=[round((d-D0)/q)*W+round((s-S0)/q)];
 while(st.length){const k=st.pop();if(!m[k]||out[k])continue;out[k]=1;st.push(k+1,k-1,k+W,k-W)}
 return out
}
function simplify(p,e){
 if(p.length<3)return p;
 const [a,b]=[p[0],p.at(-1)],l=hypot(b[0]-a[0],b[1]-a[1]);let m=0,at=0;
 for(let i=1;i<p.length-1;i++){const d=l?abs((b[0]-a[0])*(p[i][1]-a[1])-(b[1]-a[1])*(p[i][0]-a[0]))/l:hypot(p[i][0]-a[0],p[i][1]-a[1]);if(d>m){m=d;at=i}}
 return m>e?[...simplify(p.slice(0,at+1),e).slice(0,-1),...simplify(p.slice(at),e)]:[a,b]
}
// Closed rings around a mask, as cell-corner paths, then straightened.
function rings(m,e=.3){
 const next=new Map(),key=(i,j)=>j*(W+1)+i,push=(a,b)=>{if(!next.has(a))next.set(a,[]);next.get(a).push(b)};
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(m[j*W+i]){
  if(!j||!m[(j-1)*W+i])push(key(i,j),key(i+1,j));if(i===W-1||!m[j*W+i+1])push(key(i+1,j),key(i+1,j+1));
  if(j===H-1||!m[(j+1)*W+i])push(key(i+1,j+1),key(i,j+1));if(!i||!m[j*W+i-1])push(key(i,j+1),key(i,j))
 }
 const out=[];
 while(next.size){
  const start=next.keys().next().value;let k=start;const p=[];
  do{p.push([S0+k%(W+1)*q,D0+floor(k/(W+1))*q]);const l=next.get(k),n=l.pop();if(!l.length)next.delete(k);k=n}while(k!==start&&next.has(k));
  if(p.length<8)continue;
  let far=0,at=0;p.forEach((v,i)=>{const d=hypot(v[0]-p[0][0],v[1]-p[0][1]);if(d>far){far=d;at=i}});
  const r=[...simplify(p.slice(0,at+1),e).slice(0,-1),...simplify([...p.slice(at),p[0]],e).slice(0,-1)];
  if(r.length>2)out.push(r.flat().map(v=>+v.toFixed(2)))
 }
 return out
}
const result={floors:[]};
export const debug=[];
for(const level of [0,1,2]){
 const units=plan.units.map((u,i)=>({i,slug:u[0],level:u[1],ring:pairs(u[6]),s:u[2],d:u[3]})).filter(u=>u.level===level);
 const inside=new Uint8Array(N);fill(inside,outline,1);
 const free=inside.slice();for(const u of units)fill(free,u.ring,0);
 const allowed=new Uint8Array(N);for(const r of layout.streets[level])fill(allowed,pairs(r),1);
 for(let i=0;i<N;i++)free[i]&=allowed[i];
 // Opening: passages narrower than 2.4 m are walls.
 const near=distance(free),core=near.map(v=>v>=1.2?1:0),back=distance(not(core));
 let P=free.map((v,i)=>v&&back[i]<=1.25?1:0);P=connected(P,157,100);
 const has=(s,d)=>{const i=floor((s-S0)/q),j=floor((d-D0)/q);return i>=0&&j>=0&&i<W&&j<H&&P[j*W+i]===1};
 const body=new Uint8Array(N);for(const u of units)fill(body,u.ring,1);
 const S=new Uint8Array(N);for(let i=0;i<N;i++)S[i]=inside[i]&&!P[i]&&!body[i]?1:0;
 const ds=distance(not(S));for(let i=0;i<N;i++)if(inside[i]&&body[i]&&ds[i]<=.5)S[i]=1;
 const fronts=[],kiosks=[],walls=[],glass=[];
 const runs=(a,b,test,gap=.8)=>{ // stretches of a–b that pass
  const l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(l/.2)),r=[];let from=-1,last=-1;
  for(let i=0;i<=n;i++){const t=i/n,ok=i<n&&test(a[0]+(b[0]-a[0])*(i+.5)/n,a[1]+(b[1]-a[1])*(i+.5)/n);if(ok){if(from<0)from=i;last=i}
   if(from>=0&&(!ok&&(i-last)*l/n>gap||i===n)){r.push([from*l/n,(last+1)*l/n]);from=-1}}
  return r
 };
 for(const u of units){
  let area=0;u.ring.forEach(([a,b],i)=>{const [c,d]=u.ring[(i+1)%u.ring.length];area+=a*d-c*b});area/=2;
  const sides=[];let round_=0,all=0;
  u.ring.forEach((a,i)=>{
   const b=u.ring[(i+1)%u.ring.length],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<.3)return;
   const sg=area>0?1:-1,n=[(b[1]-a[1])/l*sg,-(b[0]-a[0])/l*sg];all+=l;
   for(const [x,y] of runs(a,b,(s,d)=>has(s+n[0]*.55,d+n[1]*.55))){
    const at=t=>[a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l];round_+=y-x;sides.push({a:at(x),b:at(y),n,l:y-x})
   }
  });
  if(!sides.length)continue;
  if(abs(area)<34&&round_>all*.74){kiosks.push([u.i]);continue}
  // Deepest rectangle behind each side.
  const inUnit=(s,d)=>inRing(s,d,u.ring);
  for(const f of sides){
   const t=[(f.b[0]-f.a[0])/f.l,(f.b[1]-f.a[1])/f.l];f.best=null;
   if(f.l<2.4)continue;
   for(const w of [min(f.l,12),min(f.l,9),min(f.l,6.5),min(f.l,4.6)])for(let o=0;o<=f.l-w+.01;o+=max(.5,(f.l-w)/8||1)){
    let D=0;out:for(let v=.5;v<=11;v+=.5){for(let x=.15;x<=w-.14;x+=min(.8,(w-.3)/4)){const p=[f.a[0]+t[0]*(o+x)-f.n[0]*v,f.a[1]+t[1]*(o+x)-f.n[1]*v];if(!inUnit(...p))break out}D=v}
    const score=min(D,11)*min(w,13)-abs(o+w/2-f.l/2)*.6;if(D>=2.5&&(!f.best||score>f.best.score))f.best={o,w,D,score}
   }
  }
  const main=sides.filter(f=>f.best).sort((a,b)=>b.best.score-a.best.score)[0];
  for(const f of sides){
   const z=v=>+v.toFixed(2),base=[u.i,z(f.a[0]),z(f.a[1]),z(f.b[0]),z(f.b[1]),z(f.n[0]*100)/100,z(f.n[1]*100)/100];
   if(f===main)fronts.push([...base,z(f.best.o),z(f.best.w),f.best.D]);
   else if(f.l>=2.4)fronts.push(base);else walls.push(base.slice(1))
  }
 }
 outline.forEach((a,i)=>{const b=outline[(i+1)%outline.length],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<1)return;let n=[(b[1]-a[1])/l,-(b[0]-a[0])/l];if(inRing((a[0]+b[0])/2+n[0]*.3,(a[1]+b[1])/2+n[1]*.3,outline))n=n.map(v=>-v);
  for(const [x,y] of runs(a,b,(s,d)=>has(s-n[0]*.6,d-n[1]*.6),.5))if(y-x>1.5)glass.push([a[0]+(b[0]-a[0])*x/l,a[1]+(b[1]-a[1])*x/l,a[0]+(b[0]-a[0])*y/l,a[1]+(b[1]-a[1])*y/l,-n[0],-n[1]].map(v=>+v.toFixed(3)))});
 result.floors.push({fronts,kiosks:kiosks.flat(),walls,glass,solid:rings(S)});
 // Every light well keeps a gallery around it.
 const clear=distance(P),room=(s,d)=>clear[floor((d-D0)/q)*W+floor((s-S0)/q)];
 for(const v of layout.voids[level]){const r=pairs(v);let least=99;r.forEach((a,i)=>{const b=r[(i+1)%r.length];for(let t=0;t<1;t+=.05)least=min(least,room(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))});if(least<2.2)console.log('  narrow gallery',level,least.toFixed(1),v.slice(0,6).join())}
 const wells=layout.voids[level].map(pairs);
 for(const w of layout.walks[level]){const r=pairs(w);for(let i=1;i<r.length;i++)for(let t=0;t<=1;t+=.02){const s=r[i-1][0]+(r[i][0]-r[i-1][0])*t,d=r[i-1][1]+(r[i][1]-r[i-1][1])*t;if(room(s,d)<.5||wells.some(v=>inRing(s,d,v))){console.log('  blocked walk',level,s.toFixed(1),d.toFixed(1),w.slice(0,4).join());break}}}
 for(const [n,l,s,d] of layout.stops)if(l===level&&room(s,d)<.6)console.log('  blocked viewpoint',n);
 if(process.argv.includes('--debug')){const dist=distance(P);write(process.argv.at(-1)+'/mall'+level+'.bin',Buffer.from(Uint8Array.from(dist,v=>min(255,round(v*10)))))}
 console.log('Galerija level',level,units.length,'units,',fronts.filter(f=>f.length>7).length,'rooms,',fronts.length,'fronts,',kiosks.length,'kiosks,',glass.length,'glazed,',result.floors.at(-1).solid.length,'walls')
}
const text=JSON.stringify(result)+'\n';
if(process.argv.includes('--check'))assert.equal(text,file(url('mall'),'utf8'),'Run app/tools/mall.mjs');else write(url('mall'),text);
