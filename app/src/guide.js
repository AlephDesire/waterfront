// The purposeful walk: a goal, the way to its door, the walks with hints and
// the small map. Routes are found by paths.js over the geometry of the model.
import * as T from 'three';
import {rooms,byPlace,toWorld} from './rooms.js';
import {byPlace as inMall,world as fromPlan,rooms as units,levels,gates,planOf,STOREY,FLOOR,MALL,outline} from './hall.js';
import {streetWay,streetCosts,mallWay,mallCosts,bestGate,gateIn,gateOut,length} from './paths.js';
import {point} from './points.js';
import {renderPlan} from './plan.js';
import {tours} from './tours.js';
const $=id=>document.getElementById(id);
const {hypot,min,max,abs,sin,cos,atan2,round,PI,ceil}=Math;
const wrap=a=>atan2(sin(a),cos(a));
const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const metres=m=>m>=1000?(m/1000).toFixed(1).replace('.',',')+' км':(m>30?round(m/10)*10:max(1,round(m)))+' м';
const minutes=m=>'≈ '+max(1,round(m/78))+' мин';
const TEAL='#0d7a6f',KULA=[-293.6,52.4],BOULEVARD=[-7,-43];
const quick=[['кафе','Кофе'],['ресторан','Поесть'],['продукты','Продукты'],['здоровье','Аптека и врач'],['банк','Банк и обмен'],['магазин','Магазины']];

export function createGuide({walk,stores,hall,scene,directory,D,flags,icon,toast,invalidate,live,available,openDeck,lighting,setLayer,before}){
 let goal=null,leg=null,rest=0,auto=false,rate=1,arrived=false,tour=null,step=0,progress=0,seen=null,checked=0,off=0,lost=0,stuck=0,mark=null,looked=0,busy=0,text='',big=false,base=null,baseKey='',floors=[],closed=0;
 const box=$('guide'),dialog=$('goal'),query=$('goalQuery'),list=$('goalList'),mini=$('mini'),chart=$('miniChart'),bigBox=$('bigMap'),bigChart=$('bigChart');
 let done={};try{done=JSON.parse(localStorage.getItem('bw-tours')||'{}')}catch{}

 // ---- What a goal is: { title, at: [x, z], level or null, room, place, look } ----
 function fromPlace(p,street=false){
  const g={title:p.name,place:p,level:null,sub:[p.building,p.floor!=null&&p.bid===MALL?'этаж '+p.floor:''].filter(Boolean).join(' · ')};
  const r=byPlace.get(p.id),q=!street&&!r&&inMall.get(p.id);
  if(r&&stores.available(r)){g.room=r;g.at=toWorld(r,r.mid,r.depth+1.3);g.look=toWorld(r,r.mid,r.depth);return g}
  if(q){
   g.level=q.level;
   if(q.room){g.room=q.room;g.at=toWorld(q.room,q.room.mid,1.3);g.look=toWorld(q.room,q.room.mid,0)}
   else if(q.kiosk){g.at=g.look=fromPlan(q.unit.s,q.unit.d);g.near=5}
   else{g.look=fromPlan(q.a[0]+q.u[0]*q.l/2,q.a[1]+q.u[1]*q.l/2);g.at=fromPlan(q.a[0]+q.u[0]*q.l/2+q.n[0]*1.6,q.a[1]+q.u[1]*q.l/2+q.n[1]*1.6)}
   return g
  }
  if(/360 deck/i.test(p.name)){g.at=KULA;g.look=[-272,80];g.action='deck';return g}
  const at=point(p);g.at=at;g.look=at;g.loose=true;return g
 }
 function fromStop(s){
  const g=s.id?fromPlace(directory.byID.get(s.id),s.street):s.xy?{title:s.title,at:s.xy,look:s.look,level:null}:{title:s.title,at:fromPlan(s.s,s.d),look:fromPlan(...s.look),level:s.level};
  return {...g,near:s.id?g.near:3,seek:s.seek,text:s.text,action:s.action||g.action}
 }

 // ---- The way ----
 // The camera follows only on the next frame, so ask the walker first.
 const eye=()=>{const c=walk.free||walk.camera.position;return [c.x,c.z]};
 // From a shop the way starts at its door.
 function here(){
  const r=walk.within;if(r)return {at:toWorld(r,r.mid,r.depth+(r.hall?1:1.2)),inside:eye()};
  return {at:eye()}
 }
 function plan(){
  const {at,inside}=here(),lift=walk.hall;leg=null;rest=0;progress=0;off=0;mark=null;
  if(lift&&hall.riding)return;
  if(goal.level!=null){
   const to=[...goal.at,goal.level];
   if(lift){const w=mallWay([...at,hall.level],to);if(w){leg={...w[0],end:w[0].lift||null};rest=w.slice(1).reduce((s,l)=>s+length(l.points)+11,0)}}
   else{const b=bestGate(at,to),points=streetWay(at,gateOut(b.gate));if(points){leg={points,end:b.gate};rest=b.inside+9}}
  }else if(lift){
   const from=[...at,hall.level],a=streetCosts(goal.at,gates.map(gateOut)),b=mallCosts(from,gates.map(gateIn));let k=0;gates.forEach((_,i)=>{if(a[i]+b[i]<a[k]+b[k])k=i});
   const w=mallWay(from,gateIn(gates[k]));if(w){leg={...w[0],end:w[0].lift||gates[k]};rest=w.slice(1).reduce((s,l)=>s+length(l.points)+11,0)+a[k]+9}
  }else{const points=streetWay(at,goal.at);if(points)leg={points,end:null}}
  if(!leg)return;
  if(inside)leg.points.unshift(inside);
  leg.run=[0];leg.points.forEach((p,i,a)=>{if(i)leg.run[i]=leg.run[i-1]+hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])});leg.total=leg.run.at(-1);leg.hall=lift;leg.level=lift?hall.level:null;leg.from=!!inside
 }
 function on(s){
  const r=leg.run,p=leg.points;s=max(0,min(leg.total,s));let i=1;while(i<r.length-1&&r[i]<s)i++;
  if(p.length<2)return p[0];const t=(s-r[i-1])/((r[i]-r[i-1])||1);return [p[i-1][0]+(p[i][0]-p[i-1][0])*t,p[i-1][1]+(p[i][1]-p[i-1][1])*t]
 }
 const course=(a,b)=>{const p=on(a),q=on(b);return atan2(q[0]-p[0],q[1]-p[1])};
 // How far along the way the visitor is, looking only near the last place.
 function locate([x,z]){
  let best=1e9,where=progress;const r=leg.run,p=leg.points;
  for(let i=1;i<p.length;i++){
   if(r[i]<progress-12||r[i-1]>progress+30)continue;
   const [a,b]=p[i-1],u=p[i][0]-a,v=p[i][1]-b,l=u*u+v*v||1,t=max(0,min(1,((x-a)*u+(z-b)*v)/l)),d=hypot(x-a-u*t,z-b-v*t);
   if(d<best-.01){best=d;where=r[i-1]+t*(r[i]-r[i-1])}
  }
  progress=where;return best
 }
 const known=rooms.filter(r=>r.placeID),shops=units.filter(r=>r.title);
 // The next corner and a sign that can be seen there.
 function corner(){
  const end=min(leg.total-3,progress+260);
  for(let s=progress+1;s<end;s+=1.5){
   const a=wrap(course(s,s+6)-course(s-5,s));if(abs(a)<.62)continue;
   let at=s,top=abs(a),sum=a;for(let k=s;k<min(end,s+7);k+=1){const b=wrap(course(k,k+6)-course(k-5,k));if(abs(b)>top){top=abs(b);at=k;sum=b}}
   const [x,z]=on(at);let sign=null,far=17;
   for(const r of leg.hall?shops:known){if(leg.hall?r.level!==leg.level:!stores.available(r))continue;const [u,v]=toWorld(r,r.mid,r.depth),d=hypot(u-x,v-z);if(d<far&&r.placeID!==goal.place?.id){far=d;sign=r.title}}
   return {far:at-progress,left:sum>0,sharp:abs(sum)>2.1,sign}
  }
  return null
 }

 // ---- Start, stop, arrive ----
 function set(g,{go=false}={}){
  goal=g;arrived=false;auto=false;closed=0;text='';stuck=0;
  if(!walk.active||walk.boat){
   const near=g.level==null&&hypot(g.at[0]-KULA[0],g.at[1]-KULA[1])<70,s=near?BOULEVARD:KULA;
   walk.stand(...s,...g.at);toast(near?'Начинаем с бульвара':'Начинаем у Kula Beograd',3000)
  }
  plan();if(!leg&&!(walk.hall&&hall.riding))toast('Дорогу к этому месту найти не удалось',4000);
  else if(leg&&!leg.from){const s=min(8,leg.total),a=on(s);if(walk.free||walk.spot>=0)walk.roam();walk.face(...a)}
  if(go)drive(true);hud(true);invalidate()
 }
 function clear(){goal=leg=null;tour=null;auto=false;arrived=false;text='';markers.root.visible=false;box.hidden=true;document.body.classList.remove('guided');drawBig();invalidate()}
 function drive(v=!auto){
  if(v&&(!goal||arrived))return;auto=v;stuck=0;mark=null;if(v){if(walk.playing)walk.play(false);walk.roam();if(!leg&&!hall.riding)plan()}text='';hud();invalidate()
 }
 function reach(){
  arrived=true;auto=false;leg=null;markers.root.visible=false;text='';
  if(goal.look&&walk.free&&!walk.within)walk.face(...goal.look);
  if(tour&&step===tour.stops.length-1){done[tour.id]=1;try{localStorage.setItem('bw-tours',JSON.stringify(done))}catch{}}
  hud();invalidate()
 }
 function begin(id){
  const t=tours.find(t=>t.id===id);if(!t)return;
  hide();before();flags.shops=true;if(t.light)lighting(t.light);if(id==='evening'||id==='coffee')setLayer('summer',true);
  const first=fromStop(t.stops[0]);walk.stand(...t.start,...(first.level!=null?gates[4].at:first.at));
  tour=t;step=0;set(first)
 }
 function next(){if(!tour)return;if(step>=tour.stops.length-1){clear();return}step++;const go=box.dataset.auto==='1';set(fromStop(tour.stops[step]),{go})}
 function act(){
  if(goal?.action==='deck'){openDeck();return}
  if(goal?.action==='bridge'){setLayer('bridge',!flags.bridge);text='';hud();return}
  if(goal?.room){const r=goal.room;walk.enterRoom(r,true,true);if(!tour)clear()}
 }

 // The pilot walks in the place of the keys. Returns a direction and a speed.
 function pilot(free,dt){
  if(!auto||!goal||arrived||!leg||busy>performance.now())return null;
  // Behind the curtain the way may still belong to the other side of the door.
  if(leg.hall!==walk.hall||leg.hall&&leg.level!==hall.level)return null;
  const left=leg.total-progress,e=leg.end;
  if(e&&left<2.4){
   if(e.lift){busy=performance.now()+700;walk.ride(e)}
   else{busy=performance.now()+900;walk.hall?walk.leaveMall(e):walk.enterMall(e)}
   return null
  }
  if(!mark||hypot(free.x-mark[0],free.z-mark[1])>.5)mark=[free.x,free.z,0];else mark[2]+=dt;
  if(mark[2]>1){
   // Held by a planter or a chair: look for another way, then step past it.
   mark=null;if(++stuck>1){const [x,z]=on(progress+2.4);free.x=x;free.z=z}else plan();
   if(!leg)return null
  }
  const speed=(leg.hall?2.6:3)*rate,p=on(progress+max(1.1,speed*.22)),dx=p[0]-free.x,dz=p[1]-free.z,l=hypot(dx,dz)||1,q=on(progress+7);
  return {x:dx/l,z:dz/l,speed:min(speed,max(1.2,left*2)),yaw:left>2?atan2(q[0]-free.x,q[1]-free.z):null}
 }
 walk.setPilot({drive:pilot,cancel(){if(auto){auto=false;text='';hud()}}});

 // ---- Every frame of the walk ----
 function frame(camera,time,dt){
  if(goal&&walk.boat)clear();
  if(!goal){markers.root.visible=false;maps(camera);return}
  if(!arrived){
   const p=eye(),now=performance.now();
   if(walk.hall&&hall.riding)leg=null;
   else{
    if(!leg&&now>lost||leg&&(leg.hall!==walk.hall||leg.hall&&leg.level!==hall.level)){lost=now+1200;plan()}
    if(leg){
     const d=locate(p);off=d>(leg.hall?4.5:7)?off+dt:0;if(off>.5&&now>lost&&!walk.within){lost=now+1500;plan()}
     const far=leg?leg.total-progress:1e9;
     if(leg&&!leg.end&&d<4&&(far<(goal.near||1.8)||goal.room&&(walk.within===goal.room||far<3&&!auto))||goal.room&&walk.within===goal.room)reach()
    }
   }
   if(!arrived)hud()
  }
  markers.update(camera,time);maps(camera)
 }

 // ---- The card above the buttons ----
 function hud(){
  if(!goal){box.hidden=true;return}
  box.hidden=false;document.body.classList.add('guided');
  let main='',sub='',turn=0,kind='go';
  if(arrived){kind='done';main=tour?goal.title:'Вы на месте';sub=goal.text||(goal.loose?goal.title+'. Источник указывает только здание, точная дверь неизвестна.':goal.title+(goal.sub?' · '+goal.sub:''))}
  else if(!leg){main=walk.hall&&hall.riding?'Едем на эскалаторе':'Ищу дорогу…';sub=goal.title}
  else{
   const yaw=walk.yaw,far=leg.total-progress,c=corner(),ahead=on(progress+6),p=eye();turn=far<1?0:wrap(yaw-atan2(ahead[0]-p[0],ahead[1]-p[1]));
   const last=leg.end?leg.end.lift?'к эскалатору '+(leg.end.up?'вверх':'вниз'):walk.hall?'к выходу '+leg.end.no:'ко входу '+leg.end.no+' в Galerija':'';
   if(!auto&&abs(turn)>2)main='Развернитесь';
   else if(c){const way=(c.sharp?'резко ':'')+(c.left?'налево':'направо');main=c.far<9?way[0].toUpperCase()+way.slice(1):'Через '+metres(c.far)+' '+way;if(c.sign)main+=', у '+c.sign}
   else main='Прямо '+metres(far)+(last?' '+last:'');
   if(far<9&&leg.end&&!auto)main=leg.end.lift?'Встаньте на эскалатор':walk.hall?'Выходите на улицу':'Войдите в Galerija';
   const all=far+rest;sub=goal.title+' · '+metres(all)+' · '+minutes(all);if(goal.seek&&(tour&&all<90||progress<14&&tour))sub=goal.seek
  }
  const label=tour?(step+1)+' из '+tour.stops.length+' · '+tour.title:'';
  const key=[kind,label,main,sub,auto,rate,goal.action&&flags.bridge].join('|');
  $('guideArrow').style.transform='rotate('+turn+'rad)';
  if(key===text)return;text=key;
  box.classList.toggle('done',arrived);$('guideTour').hidden=!label;$('guideTour').textContent=label;$('guideMain').textContent=main;$('guideSub').textContent=sub;
  $('guideArrow').innerHTML=icon(arrived?'flag':'north');
  const g=$('guidePlay');g.hidden=$('guideRate').hidden=arrived;g.innerHTML=icon(auto?'pause':'play');g.title=auto?'Идти самому':'Вести меня';g.setAttribute('aria-label',g.title);g.setAttribute('aria-pressed',String(auto));if(!arrived)box.dataset.auto=auto?'1':'0';
  $('guideRate').textContent=rate+'×';
  const a=$('guideAct'),n=$('guideNext'),what=goal.action==='deck'?'На смотровую':goal.action==='bridge'?flags.bridge?'Убрать мост':'Показать мост':goal.room?'Войти':'';
  $('guideButtons').hidden=!arrived;a.hidden=!what;a.textContent=what;n.textContent=tour?step<tour.stops.length-1?'Дальше: '+(tour.stops[step+1].title||directory.byID.get(tour.stops[step+1].id).name):'Завершить':'Готово';
  $('guideCard').hidden=!goal.place
 }
 $('guidePlay').onclick=()=>drive();$('guideRate').onclick=()=>{rate=rate===1?2:rate===2?4:1;hud()};
 $('guideClose').onclick=clear;$('guideAct').onclick=act;$('guideNext').onclick=()=>tour?next():clear();
 $('guideCard').onclick=()=>directory.show({id:goal.place.id});

 // ---- Chevrons on the ground and a pin over the door ----
 const markers=(()=>{
  const N=30,GAP=2.3,root=new T.Group();root.name='Guide';root.visible=false;
  const s=new T.Shape([[-.42,-.3],[0,.12],[.42,-.3],[.42,.04],[0,.46],[-.42,.04]].map(p=>new T.Vector2(...p)));
  const geo=new T.ShapeGeometry(s);geo.rotateX(PI/2);
  const mat=new T.MeshBasicMaterial({color:0x12b39f,side:T.DoubleSide,transparent:true,opacity:.92,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),pinMat=new T.MeshBasicMaterial({color:0xf09a2c}),white=new T.MeshBasicMaterial({color:0xffffff}),beamMat=new T.MeshBasicMaterial({color:0xffb74d,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide});
  const flow=new T.InstancedMesh(geo,mat,N);flow.frustumCulled=false;flow.renderOrder=3;
  const pin=new T.Group(),drop=new T.Mesh(new T.SphereGeometry(.34,20,14),pinMat),tip=new T.Mesh(new T.ConeGeometry(.27,.62,20),pinMat),dot=new T.Mesh(new T.SphereGeometry(.15,14,10),white);
  tip.rotation.x=PI;tip.position.y=-.47;dot.position.set(0,.02,.24);pin.add(drop,tip,dot);
  const beam=new T.Mesh(new T.CylinderGeometry(.5,.5,1,24,1,true),beamMat),ring=new T.Mesh(new T.RingGeometry(.55,.75,32).rotateX(-PI/2),pinMat);beam.renderOrder=7;
  root.add(flow,pin,beam,ring);const m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),v=new T.Vector3(),k=new T.Vector3();
  function update(camera,time){
   root.visible=!!leg&&!arrived&&!walk.boat;if(!root.visible)return;
   const home=walk.hall?hall.scene:scene;if(root.parent!==home)home.add(root);
   const y=walk.hall?hall.level*STOREY+FLOOR+.03:.17,run=flags.motion?time*1.5%GAP:0,first=ceil((progress+1.6)/GAP)*GAP;
   for(let i=0;i<N;i++){
    const at=first+i*GAP+run,left=leg.total-at;let size=left<.4?0:min(1,(at-progress-.8)/2.5,(N*GAP-(at-progress))/14,left/1.5);
    const [x,z]=on(at);q.setFromAxisAngle(up,course(at-.8,at+.8));flow.setMatrixAt(i,m.compose(v.set(x,y,z),q,k.setScalar(max(0,size))))
   }
   flow.instanceMatrix.needsUpdate=true;
   const [x,z]=on(leg.total),c=camera.position,d=hypot(c.x-x,c.z-z),grow=max(1,min(7,d/16)),tall=2.75+grow*.9+(flags.motion?sin(time*2.2)*.09:0);
   beam.visible=d>7;pin.visible=d>3.5;pin.position.set(x,y+tall,z);pin.scale.setScalar(grow);pin.rotation.y=atan2(c.x-x,c.z-z);
   beam.position.set(x,y+(tall-grow*.8)/2,z);beam.scale.set(min(2,grow*.6),max(.1,tall-grow*.8),min(2,grow*.6));ring.position.set(x,y+.01,z)
  }
  return {root,update}
 })();

 // ---- Maps ----
 const X0=-560,Z0=-770,W=1200,H=1570,S=1.4;
 function district(){
  const key=[flags.context,flags.projects,flags.trees,flags.sites].join();if(base&&key===baseKey)return base;
  baseKey=key;base??=document.createElement('canvas');base.width=W*S;base.height=H*S;
  const c=base.getContext('2d');c.setTransform(1,0,0,1,0,0);renderPlan(c,D,live(),{width:W*S,height:H*S,x:X0+W/2,z:Z0+H/2,angle:0,pitch:PI/2,lift:0,span:H},{...flags,labels:false},null);return base
 }
 const corners=outline.map(p=>fromPlan(...p)),FX=min(...corners.map(p=>p[0]))-6,FZ=min(...corners.map(p=>p[1]))-6,FW=max(...corners.map(p=>p[0]))+6-FX,FH=max(...corners.map(p=>p[1]))+6-FZ,FS=3;
 const tint={cafe:'#e9c79a',bakery:'#e9c79a',restaurant:'#e7b190',bar:'#e7b190',market:'#b9d3a4'};
 function floor(k){
  if(floors[k])return floors[k];
  const el=floors[k]=document.createElement('canvas');el.width=FW*FS;el.height=FH*FS;const c=el.getContext('2d');c.scale(FS,FS);c.translate(-FX,-FZ);
  const ring=r=>{r.forEach((p,i)=>{const q=fromPlan(...p);i?c.lineTo(...q):c.moveTo(...q)});c.closePath()};
  c.beginPath();ring(outline);c.fillStyle='#fbf8f0';c.fill();c.strokeStyle='#49625f';c.lineWidth=1.2;c.stroke();
  c.beginPath();for(const r of levels[k].solid)ring(r.ring);c.fillStyle='#d5dad4';c.fill('evenodd');
  for(const u of levels[k].units){c.beginPath();ring(u.ring);c.fillStyle=tint[u.kind]||'#c4d8d4';c.fill();c.strokeStyle='#fff';c.lineWidth=.5;c.stroke()}
  c.beginPath();for(const v of levels[k].voids)ring(v.ring);c.fillStyle='#e5e9e5';c.fill();c.strokeStyle='#a9b5b0';c.lineWidth=.35;c.stroke();
  return el
 }
 function dot(c,x,y,r,fill,line=2){c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=fill;c.fill();c.lineWidth=line;c.strokeStyle='#fff';c.stroke()}
 // Draws the plan so that the point (x, z) lands on (cx, cy), turned by a.
 function sheet(c,w,h,x,z,k,a,cx,cy){
  const inside=walk.hall;c.save();c.fillStyle=inside?'#dfe5e0':'#e8e8e0';c.fillRect(0,0,w,h);c.translate(cx,cy);c.rotate(a);c.scale(k,k);c.translate(-x,-z);
  if(inside)c.drawImage(floor(hall.level),FX,FZ,FW,FH);else c.drawImage(district(),X0,Z0,W,H);
  if(leg&&goal&&!arrived){c.beginPath();c.moveTo(...on(progress));leg.points.forEach((p,i)=>{if(leg.run[i]>progress)c.lineTo(...p)});c.lineJoin=c.lineCap='round';c.strokeStyle='#fff';c.lineWidth=7/k;c.stroke();c.strokeStyle='#11a190';c.lineWidth=4/k;c.stroke()}
  c.restore();
  return (u,v)=>{const p=(u-x)*k,q=(v-z)*k;return [cx+p*cos(a)-q*sin(a),cy+p*sin(a)+q*cos(a)]}
 }
 const target=()=>!goal?null:leg&&!arrived?on(leg.total):goal.at;
 function me(c,x,y,a,r){c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,-r*1.35);c.lineTo(r,r);c.lineTo(0,r*.5);c.lineTo(-r,r);c.closePath();c.fillStyle='#c5532f';c.strokeStyle='#fff';c.lineWidth=2.5;c.lineJoin='round';c.stroke();c.fill();c.restore()}
 function fit(el){const r=min(2,window.devicePixelRatio||1),w=el.clientWidth,h=el.clientHeight;if(!w)return null;if(el.width!==round(w*r)||el.height!==round(h*r)){el.width=round(w*r);el.height=round(h*r)}const c=el.getContext('2d');c.setTransform(r,0,0,r,0,0);return [c,w,h]}
 function maps(){
  mini.hidden=!flags.minimap;if(big){drawBig();return}if(mini.hidden)return;
  const f=fit(chart);if(!f)return;const [c,w,h]=f,[x,z]=eye(),yaw=walk.yaw,a=yaw+PI,k=w/(walk.hall?92:170),cy=h*.6;
  const put=sheet(c,w,h,x,z,k,a,w/2,cy);
  if(!walk.hall)for(const r of known){if(abs(r.x-x)>150||abs(r.z-z)>150||!stores.available(r))continue;const [u,v]=put(...toWorld(r,r.mid,r.depth));if(u<0||v<0||u>w||v>h)continue;c.beginPath();c.arc(u,v,2.1,0,7);c.fillStyle='#b06a22';c.fill()}
  const t=target();
  if(t){let [u,v]=put(...t);const dx=u-w/2,dy=v-cy,m=9,q=min(1,...[dx>0?(w-m-w/2)/dx:dx<0?(w/2-m)/-dx:1,dy>0?(h-m-cy)/dy:dy<0?(cy-m)/-dy:1]);dot(c,w/2+dx*q,cy+dy*q,6,'#f09a2c',2.5)}
  me(c,w/2,cy,0,7.5);
  const n=w/2-11,nx=w/2+sin(a)*n,ny=h/2-cos(a)*n;dot(c,nx,ny,7.5,'#fffffff0',0);c.fillStyle='#c26749';c.font='700 10px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('С',nx,ny+.5)
 }
 let view=null;
 function drawBig(){
  if(!big)return;const f=fit(bigChart);if(!f)return;const [c,w,h]=f,[x,z]=eye();
  let q=walk.hall?[FX,FZ,FX+FW,FZ+FH]:[-450,-690,610,560];
  if(!walk.hall&&goal){const p=[...(leg?.points||[]),[x,z],goal.at],a=p.map(v=>v[0]),b=p.map(v=>v[1]),m=60;q=[min(...a)-m,min(...b)-m,max(...a)+m,max(...b)+m]}
  const k=min(5,w/(q[2]-q[0]),h/(q[3]-q[1])),cx=(q[0]+q[2])/2,cz=(q[1]+q[3])/2;view={k,cx,cz,w,h};
  const put=sheet(c,w,h,cx,cz,k,0,w/2,h/2),name=(t,p,d=0)=>{let [u,v]=put(...p);c.font='650 12px system-ui,sans-serif';const m=c.measureText(t).width/2+6;if(u>-20&&u<w+20)u=max(m,min(w-m,u));c.textAlign='center';c.textBaseline='middle';c.lineWidth=4;c.strokeStyle='#ffffffe8';c.lineJoin='round';c.strokeText(t,u,v+d);c.fillStyle='#173532';c.fillText(t,u,v+d)};
  if(walk.hall)for(const g of hall.level?[]:gates){const [u,v]=put(...g.at);dot(c,u,v,8,TEAL,2);c.fillStyle='#fff';c.font='700 10px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(g.no,u,v+.5)}
  else{name('Kula',[-272,80]);name('Galerija',[-330,300]);name('Савский парк',[120,60]);name('Старый вокзал',[447,-291])}
  $('bigTitle').textContent=walk.hall?'Galerija · этаж '+hall.level:'Карта района';
  if(tour)tour.stops.forEach((s,i)=>{const g=fromStop(s);if(walk.hall?g.level!==hall.level:g.level!=null)return;const [u,v]=put(...g.at);dot(c,u,v,10,i<step||i===step&&arrived?'#7d9a95':'#f09a2c');c.fillStyle='#fff';c.font='700 11px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(i+1,u,v+.5)});
  else if(goal){const t=target();dot(c,...put(...t),7,'#f09a2c',2.5);name(leg?.end?.no?'Вход '+leg.end.no:leg?.end?.lift?'Эскалатор':goal.title,t,-17)}
  me(c,...put(x,z),PI-walk.yaw,8)
 }
 function enlarge(v=!big){big=v;bigBox.hidden=!v;if(v){drawBig();$('bigClose').focus({preventScroll:true})}invalidate()}
 mini.onclick=()=>enlarge(true);$('bigClose').onclick=()=>enlarge(false);bigBox.onclick=e=>{if(e.target===bigBox)enlarge(false)};
 $('bigFind').onclick=()=>{enlarge(false);show()};
 // A tap on the large map sets the goal: a shop under the finger, or the point itself.
 bigChart.onclick=e=>{
  if(!view)return;const r=bigChart.getBoundingClientRect(),x=view.cx+(e.clientX-r.left-view.w/2)/view.k,z=view.cz+(e.clientY-r.top-view.h/2)/view.k,tol=max(5,14/view.k);let g=null,far=tol;
  if(walk.hall){
   const [s,d]=planOf(x,z);const u=levels[hall.level].units.find(u=>u.place&&s>u.box[0]&&s<u.box[1]&&d>u.box[2]&&d<u.box[3]&&within(s,d,u.ring));
   if(u)g=fromPlace(u.place);else g={title:'Точка на плане',at:[x,z],level:hall.level,near:2.5}
  }else{
   for(const q of known){if(!stores.available(q))continue;const [a,b]=toWorld(q,q.mid,q.depth),d=hypot(a-x,b-z);if(d<far){far=d;g=fromPlace(directory.byID.get(q.placeID))}}
   g??={title:'Точка на карте',at:[x,z],level:null,near:3}
  }
  tour=null;enlarge(false);set(g)
 };
 const within=(x,z,r)=>{let v=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)v=!v}return v};

 // ---- «Куда?» ----
 let kind='',previous=null;
 const range=p=>{const q=inMall.get(p.id),[x,z]=walk.active?eye():KULA,k=!byPlace.has(p.id)&&q?.unit?fromPlan(q.unit.s,q.unit.d):point(p);return hypot(k[0]-x,k[1]-z)+(q&&walk.active&&walk.hall?abs(q.level-hall.level)*40:0)};
 function fill(){
  const q=query.value.trim();for(const b of $('goalQuick').children)b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
  $('goalTours').hidden=!!(q||kind);
  if(!q&&!kind){list.replaceChildren();return}
  let found=directory.search(q).filter(p=>(!kind||p.category===kind)&&available(p));if(kind||!q)found.sort((a,b)=>range(a)-range(b));
  const n=found.length;found=found.slice(0,40);
  list.innerHTML=n?found.map(p=>'<button class="goalRow" data-id="'+esc(p.id)+'"><span>'+icon('store')+'</span><div><b>'+esc(p.name)+'</b><small>'+esc([p.building,p.bid===MALL&&p.floor!=null?'этаж '+p.floor:p.detail].filter(Boolean).join(' · '))+'</small></div><i>'+metres(range(p))+'</i></button>').join('')+(n>40?'<p class="fine">Показаны первые 40 из '+n+'. Уточните название.</p>':''):'<p class="fine">Ничего не нашлось. Попробуйте другое название или категорию.</p>'
 }
 function show(q=''){
  previous=document.activeElement;before();enlarge(false);dialog.hidden=false;query.value=q;kind='';
  $('goalTours').innerHTML='<h3>Маршруты с подсказками</h3>'+tours.map(t=>'<button class="goalTour" data-tour="'+t.id+'"><span>'+icon(done[t.id]?'check':'route')+'</span><div><b>'+esc(t.title)+'</b><small>'+esc(t.about)+'</small></div><i>'+t.stops.length+' точек'.replace('точек',t.stops.length<5?'точки':'точек')+'<br>≈ '+t.km+' км</i></button>').join('');
  fill();dialog.querySelector('.goalScroll').scrollTop=0;if(matchMedia('(pointer:fine)').matches)query.focus({preventScroll:true});else $('goalClose').focus({preventScroll:true})
 }
 function hide(){if(dialog.hidden)return;dialog.hidden=true;query.blur();previous?.focus?.({preventScroll:true})}
 function toPlace(p){if(!p)return;hide();before();flags.shops=true;tour=null;set(fromPlace(p))}
 for(const [k,name] of quick){const b=document.createElement('button');b.textContent=name;b.dataset.kind=k;b.onclick=()=>{kind=kind===k?'':k;fill()};$('goalQuick').append(b)}
 query.oninput=fill;$('goalClose').onclick=hide;dialog.onclick=e=>{if(e.target===dialog)hide()};
 dialog.addEventListener('click',e=>{const b=e.target.closest('[data-tour],[data-id]');if(!b)return;if(b.dataset.tour)begin(b.dataset.tour);else toPlace(directory.byID.get(b.dataset.id))});
 $('whereTo').onclick=()=>show();
 document.addEventListener('keydown',e=>{
  if(!dialog.hidden){
   if(e.key==='Escape'){e.preventDefault();hide()}
   else if(e.key==='Enter'&&e.target===query&&!e.isComposing){e.preventDefault();list.querySelector('button')?.click()}
   else if(e.key==='Tab'){const f=[...dialog.querySelectorAll('button,input')].filter(x=>x.offsetWidth),a=document.activeElement;if(!dialog.contains(a)||(e.shiftKey?a===f[0]:a===f.at(-1))){e.preventDefault();(e.shiftKey?f.at(-1):f[0]).focus()}}
   e.stopPropagation();return
  }
  if(big){if(e.key==='Escape'||e.code==='KeyM'){e.preventDefault();enlarge(false)}e.stopPropagation();return}
  if(!walk.active||directory.active||e.repeat||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT/.test(e.target.tagName))return;
  if(e.code==='KeyM'){e.preventDefault();e.stopPropagation();enlarge(true)}
  else if(e.code==='KeyG'){e.preventDefault();e.stopPropagation();show()}
 },true);
 window.addEventListener('resize',()=>{if(big)drawBig()});
 // #go=<place id> and #tour=<id>
 function fromURL(){const h=new URLSearchParams(location.hash.slice(1)),p=directory.byID.get(h.get('go'));if(p&&available(p))toPlace(p);else if(h.get('tour'))begin(h.get('tour'))}
 window.addEventListener('hashchange',fromURL);
 return {show,hide,toPlace,begin,next,clear,drive,frame,enlarge,fromURL,tours,fromPlace,fromStop,get active(){return !dialog.hidden},get goal(){return goal},get leg(){return leg},get arrived(){return arrived},get auto(){return auto},get progress(){return progress},set rate(v){rate=v},reset(){big=false;bigBox.hidden=true;clear()}}
}
