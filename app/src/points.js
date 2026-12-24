import {mallUnits} from './mall.js';
import places from '../data/places.json';
import fronts from '../data/storefronts.json';
import D from '../data/district.json';
export const isBar=p=>['кафе','ресторан'].includes(p.category)&&/(бар|паб|\bbar\b|\bpub\b)/i.test(p.name+' '+(p.detail||''));
const center=new Map(D.buildings.map(b=>[b.id,b.xy]));
const mark=new Map();
for(const f of fronts)if(!mark.has(f.placeID))mark.set(f.placeID,f.fromXZ.map((v,i)=>(v+f.toXZ[i])*.5));
export const point=p=>mark.get(p.id)??center.get(p.id)??(p.lng&&p.lat?[(p.lng-20.45)*79110,(44.806-p.lat)*111128]:center.get(p.bid));
for(const p of places)if(p.bid==='w542341429'&&!mark.has(p.id)){const u=mallUnits(p)[0];if(u)center.set(p.id,[u.x,u.z])}
const shop=p=>/^maxi/i.test(p.name);
const inside=p=>p.bid==='w542341429'&&!mark.has(p.id);
const tests={maxi:shop,bars:isBar,cafes:p=>p.category==='кафе',outdoor:p=>!!p.terrace};
export function nearby(pos){
 const dist=new Map(),items=[];
 for(const p of places){
  if(inside(p))continue;
  const [x,z]=point(p);
  dist.set(p,Math.round(Math.hypot(x-pos.x,z-pos.z)));items.push(p)
 }
 items.sort((a,b)=>dist.get(a)-dist.get(b));
 const radius=Math.max(100,50*Math.ceil((dist.get(items[0])||0)/50));
 return {radius,dist,items:items.filter(p=>dist.get(p)<=radius)}
}
export function pointsUI({directory,project,records,visible,flags,changed}){
 const layer=document.getElementById('pins'),buttons=[...document.querySelectorAll('#popular [data-scope]')],list=document.getElementById('pinList');
 const registry=new Map();
 let scope='',subset=[];
 function pick(next){
  scope=next;subset=next?places.filter(tests[next]).sort((a,b)=>{const rank=p=>p.sign==='red-queen'?0:['harats','kakadu','coffeedream','jamies','buddha-bar','cotto'].includes(p.sign)?1:p.accuracy==='photo'?2:p.sign?3:4;return rank(a)-rank(b)}):[];
  for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.scope===next));
  list.hidden=!next;list.textContent='Показать списком · '+subset.length+'  ›'
 }
 pick('');
 for(const b of buttons)b.onclick=()=>{pick(scope===b.dataset.scope?'':b.dataset.scope);changed(subset,scope)};
 list.onclick=()=>directory.show({scope});
 function draw({width,height,cam,blocked,place,selected,inPlan}){
  const shown=new Set(), candidates=place?[place]:scope?subset:[];
  for(const p of candidates){
   if(!visible(records.get(p.bid)))continue;
   const [x,y]=project(...point(p),inPlan?0:4);
   if(x<0||y<0||x>width||y>height)continue;
   let node=registry.get(p);
   if(!node){
    node=document.createElement('button');node.className='mapPin'+(shop(p)?' maxiPin':p.terrace?' sunPin':'');
    const text=document.createElement('span');
    text.textContent=(p.terrace?'☀  ':'')+p.name+(inside(p)?' · Galerija':'');node.append(text);
    node.title=p.name+' — '+p.address;
    node.onclick=()=>directory.show({id:p.id,scope:tests[scope]?.(p)?scope:''});
    layer.append(node);registry.set(p,node);node.baseWidth=node.offsetWidth
   }
   const w=Math.min(node.baseWidth||node.offsetWidth,width<620?128:172);
   const X0=Math.round(Math.max(5,Math.min(width-w-5,x-w/2))),Y=Math.round(y-(width<356||height<=610?28:40));
   if(Y<5||y>height-26)continue;
   const X=[X0,Math.round(x-8),Math.round(x-w+8)].find(X=>X>=5&&X+w<=width-5&&!blocked.some(([a,b,c,d])=>c+3>X&&a<X+w+3&&d+1>Y&&b<y+1));
   if(X==null)continue;
   blocked.push([X,Y,X+w,y]);node.style.transform='translate('+X+'px,'+Y+'px)';
   node.style.setProperty('--pin',Math.max(7,Math.min(w-7,x-X))+'px');node.hidden=false;shown.add(p)
  }
  for(const [p,node] of registry)if(!shown.has(p))node.hidden=true
 }
 return {draw,clear:()=>pick(''),get scope(){return scope},show:next=>{if(Object.hasOwn(tests,next)){pick(next);changed(subset,scope)}}}
}
