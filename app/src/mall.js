import plan from '../data/floorplan.json';

// Geometry uses metres along the promenade (south-west) and across the
// building (south-east). Units provide a point in district X/Z as well.
// Geometry and levels indicate approximate placement only.
const slugOf=shop=>String(shop?.source||'').split(/[?#]/)[0].split('/').filter(Boolean).pop();
const unitsBySlug=new Map();
for(const u of plan.units){if(!unitsBySlug.has(u[0]))unitsBySlug.set(u[0],[]);unitsBySlug.get(u[0]).push(u)}
export const mallUnits=shop=>(unitsBySlug.get(slugOf(shop))||[]).map(([slug,floor,s,d,x,z])=>({slug,floor,x,z}));
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const memories=new WeakMap();
const UI=`
.bw-mall{--sea:#0d5752;--sea2:#175854;background:#f4f7f6;color:#183735;border-radius:13px;border:1px solid #d6e4e0;overflow:hidden;font:13px/1.35 system-ui,-apple-system,Arial,sans-serif;isolation:isolate;width:100%;margin:0;box-sizing:border-box}
.bw-mall *{box-sizing:border-box}.bw-mall .bm-top,.bw-mall .bm-bottom{display:flex;align-items:center;gap:4px;padding:8px 9px}
.bw-mall .bm-bottom{min-height:36px;font-size:12px;line-height:1.26;justify-content:space-between;background:#f4f7f6;flex-wrap:wrap}
.bw-mall .bm-top span{font-size:12px;margin:0 3px 0 0;font-weight:650}
.bw-mall button{display:inline-grid;place-items:center;min-width:0;min-height:0;flex:0 0 27px;width:27px;height:29px;font-size:12px;font-weight:610;background:#fff;color:#294c4a;border-radius:7px;cursor:pointer;padding:0;border:1px solid #d9e3e1;line-height:1;font-family:inherit;box-shadow:none}
.bw-mall button:hover{background:#dcebe6}.bw-mall button:disabled{opacity:.42;cursor:auto}.bw-mall button[aria-pressed=true]{color:white;background:var(--sea);border-color:var(--sea)}
.bw-mall button.bm-zoom{font-size:17px;font-weight:530}.bw-mall button.bm-zoom:first-of-type{margin-left:auto}
.bw-mall .bm-view{display:block;width:100%;height:auto;aspect-ratio:444/248;background:#fbfcfb;user-select:none;touch-action:pan-y;overflow:hidden}
.bw-mall .bm-view text{font-family:inherit;pointer-events:none;user-select:none}.bw-mall [data-slug]{cursor:pointer}.bw-mall [data-slug]:hover,.bw-mall [data-slug]:focus-visible{fill:#63aea0;outline:none}
.bw-mall .bm-status{min-width:0;flex:1 1 98px;overflow-wrap:anywhere;white-space:normal}.bw-mall .bm-status:before{display:inline-block;width:8px;height:8px;background:var(--sea);margin-right:5px;border-radius:50%;content:''}
.bw-mall .bm-status[data-active='no']:before{display:none}
.bw-mall .bm-bottom a{color:var(--sea2);font-size:11px;white-space:nowrap;line-height:1.35;text-decoration:underline;text-underline-offset:2px}
.bw-mall .bm-fine{font-size:11px;color:#496363;padding:0 9px 9px;white-space:normal;line-height:1.3}
`;
const ns='http://www.w3.org/2000/svg';
const poly=xy=>xy.join(' ');
function el(tag,parent,attrs={},s){
 const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(s!==undefined)n.textContent=s;parent.append(n);return n
}
export function showMall(parent,shop,all,onPick=()=>{}){
 const prev=memories.get(parent),key=slugOf(shop),current=unitsBySlug.get(key)||[],known=new Map(all.filter(a=>a.source&&(!a.bid||a.bid==='w542341429')).map(a=>[slugOf(a),a]));
 if(current.length)known.set(key,shop);
 const floors=[-1,0,1,2,3],nominal=String(shop?.floor??'0').split(',').map(Number).filter(x=>floors.includes(x));
 let level=current.find(a=>a[1]===prev?.level)?.[1]??current[0]?.[1]??nominal[0]??0;
 let focus=current.find(a=>a[1]===level);
 const mismatch=shop&&current.length>0&&shop.floor!=null&&(!current.every(a=>nominal.includes(a[1]))||!nominal.every(f=>current.some(a=>a[1]===f)));
 const box=document.createElement('section');box.className='bw-mall';box.setAttribute('aria-label','Схема Galerija');
 box.innerHTML='<style>'+UI+'</style><div class="bm-top"><span>Этаж</span></div><svg class="bm-view" viewBox="-51 -29 444 248" aria-label="Схема этажа"></svg><div class="bm-bottom"><span class="bm-status" aria-live="polite"></span><a href="'+plan.source+'" target="_blank" rel="noopener noreferrer">План ТЦ ↗</a></div><div class="bm-fine"></div>';
 const bar=box.querySelector('.bm-top'),svg=box.querySelector('.bm-view'),note=box.querySelector('.bm-fine'),status=box.querySelector('.bm-status');
 const frame={level,zoom:1,s:171,d:95};memories.set(parent,frame);
 function button(label,title,fn,zoom=false){
  const n=document.createElement('button');n.type='button';n.title=title;n.textContent=label;n.setAttribute('aria-label',title);if(zoom)n.className='bm-zoom';
  n.onclick=e=>{e.stopPropagation();fn()};bar.append(n);return n
 }
 const tabs=floors.map(f=>button(f<0?'−1':String(f),'Этаж '+f+(f===0?' · уличный уровень':''),()=>{
  if(level===f)return;
  frame.level=level=f;focus=current.find(a=>a[1]===level);frame.zoom=1;draw()
 }));
 const out=button('−','Отдалить схему',()=>zoomBy(.5),true),inside=button('+','Приблизить схему',()=>zoomBy(2),true);
 out.style.marginLeft='auto';
 function zoomBy(n){
  if(frame.zoom===1&&focus){frame.s=focus[2];frame.d=focus[3]}
  frame.zoom=clamp(frame.zoom*n,1,8);draw();
 }
 function position(){
  const w=444/frame.zoom,h=248/frame.zoom;
  frame.s=clamp(frame.s,-51+w/2,393-w/2);frame.d=clamp(frame.d,-29+h/2,219-h/2);
  svg.setAttribute('viewBox',[frame.s-w/2,frame.d-h/2,w,h].join(' '));
  svg.style.touchAction=frame.zoom>1?'none':'pan-y';svg.style.cursor=frame.zoom>1?'grab':'auto'
 }
 function draw(){
  const scale=frame.zoom;tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(level===floors[i])));
  out.disabled=scale===1;inside.disabled=scale===8;
  svg.replaceChildren();position();
  const title=(x,y,t,size=9,col='#406869',align='middle',bold=550)=>el('text',svg,{x,y,'text-anchor':align,'font-size':size,fill:col,'font-weight':bold},t);
  el('rect',svg,{x:-51,y:-29,width:444,height:20,fill:'#d3e9e9'});
  title(171,-15,'САВА   ·   НАБЕРЕЖНАЯ',10,'#235b64');
  title(-41,-15,'← Kula',10,'#235b64','start');title(383,-15,'Gazela →',10,'#235b64','end');
  el('polygon',svg,{points:poly(plan.walls),fill:'#edf1ee',stroke:'#9cafaa','stroke-width':.85});
  const list=plan.units.filter(([slug,f])=>f===level&&known.has(slug)).sort(([a],[b])=>Number(a===key)-Number(b===key));
  for(const [slug,f,s,d,x,z,outline] of list){
   const store=known.get(slug),active=slug===key,name=store.name||store.title;
   const cell=el('polygon',svg,{points:poly(outline),fill:active?'#095c54':'#c6d6d2',stroke:active?'#054841':'#fff','stroke-width':active?1.1:.7,'stroke-linejoin':'round','data-slug':slug,'aria-label':name});
   el('title',cell,{},name);
  }
  if(level===0&&scale<=2){
   for(const [s,n] of [[45,6],[158,5],[269,4]]){
    el('path',svg,{d:'M'+(s-6)+' -8h12l-6 7z',fill:'#698680'});
    title(s,10,String(n),8,'#385756')
   }
  }
  if(scale>1){
   for(const [slug,f,s,d,x,z,outline] of list){
    if(slug===key)continue;
    const name=known.get(slug).name||slug;
    let xx=outline.filter((_,i)=>!(i%2)),maxn=Math.floor((Math.min(s-Math.min(...xx),Math.max(...xx)-s)*scale*2)/5.5);
    if(maxn>=4){title(s,d+3.1/scale,name.length>maxn?name.slice(0,maxn-1)+'…':name,9/scale,'#2b514d')}
   }
  }
  if(focus){
   const [,f,s,d]=focus;
   el('circle',svg,{cx:s,cy:d,r:8/scale,fill:'none',stroke:'#074b44','stroke-width':1.2/scale,'pointer-events':'none'});
   el('circle',svg,{cx:s,cy:d,r:5/scale,fill:'#ffe08f',stroke:'white','stroke-width':2/scale,'pointer-events':'none'});
  }
  title(171,210,'BULEVAR VUDROA VILSONA',9,'#667575');
  status.dataset.active=focus?'yes':'no';
  status.textContent=focus?shop.name:shop&&!current.length?'Помещение не отмечено на плане':'Помещений на этаже · '+list.length;
  note.textContent=mismatch?'Этаж в карточке и на схеме ТЦ различается. Выделено помещение по схеме.':scale>1?'Перетащите схему, нажмите на помещение для выбора.':level===0?'Номера обозначают входы со стороны Савы. Нажмите на помещение.':'Схема приблизительная. Нажмите на помещение для выбора.';
 }
 let drag=null;
 svg.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  drag={x:e.clientX,y:e.clientY,s:frame.s,d:frame.d,slug:e.target.dataset.slug,id:e.pointerId};
  if(frame.zoom>1)svg.setPointerCapture(e.pointerId)
 });
 svg.addEventListener('pointermove',e=>{
  const label=e.target.dataset.slug;
  if(!drag){if(label){status.textContent=known.get(label).name;status.dataset.active=label===key?'yes':'no'}return}
  if(frame.zoom===1||drag.id!==e.pointerId)return;
  const unit=444/frame.zoom/svg.getBoundingClientRect().width;
  frame.s=drag.s-(e.clientX-drag.x)*unit;frame.d=drag.d-(e.clientY-drag.y)*unit;position()
 });
 svg.onpointerleave=()=>{if(frame.zoom===1)drag=null;if(!drag&&focus){status.textContent=shop.name;status.dataset.active='yes'}};
 svg.onpointercancel=()=>{drag=null};
 svg.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {slug,x,y}=drag;drag=null;
  if(!slug||Math.hypot(e.clientX-x,e.clientY-y)>6)return;
  onPick(known.get(slug))
 };
 draw();parent.replaceChildren(box);
 return frame
}
