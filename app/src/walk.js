import * as T from 'three';
import views from '../data/views.json';
import shore from '../data/walk.json';
import cruise from '../data/cruise.json';
import {toWorld} from './rooms.js';
import {gates,stops as inside,byPlace as inMall,pointOn,world as fromPlan,LANE} from './hall.js';
const $=id=>document.getElementById(id);
const rad=Math.PI/180,clamp=T.MathUtils.clamp;
function track({points,stops}){
 const s=[0];
 for(let i=1;i<points.length;i++)s[i]=s[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
 const length=s.at(-1);
 function at(x){
  const m=clamp(x,0,length);
  let i=1;while(s[i]<m&&i<s.length-1)i++;
  const r=(m-s[i-1])/(s[i]-s[i-1]);
  return points[i].map((b,j)=>b*r+points[i-1][j]*(1-r))
 }
 function dir(x,n=14){
  const a=at(x-n),b=at(x+n);
  return Math.atan2(b[0]-a[0],b[1]-a[1])
 }
 return {stops,length,at,dir}
}
const routes=[track(shore),track(cruise)];
export function createWalk({renderer,scene,relight,sun,flags,icon,drawView,invalidate,enter,leave,stores,mall,changed=()=>{}}){
 const camera=new T.PerspectiveCamera(63,1,.14,3100),look=$('look'),travel=$('travel'),options=$('walkStop');
 const keys=new Set(),target=sun.target.position,shadow=sun.shadow;
 let spot=-1,zoom=1,active=false,boat=false,path=routes[0],meters=0,offset=0,yaw=0,pitch=0,playing=false,rate=1,now=0,down=null,drag=null,anchor=null,timer,hint,manual=false,preset=-1;
 // Free walking starts from any street viewpoint. glide is a list of points to pass on the way through a door.
 // hall: the visitor is in the mall, and mall takes over the ground rules.
 let hall=false,after=null,fading=0,veiled=false;const ground=()=>hall?mall:stores;
 let pilot=null,turned=0;
 let free=null,glide=null,aimAt=null,offer=null,within=null,lens=65;
 const stopped=matchMedia('(prefers-reduced-motion: reduce)');
 const hideHint=()=>$('walkHint').style.opacity='0';
 function play(on){
  if(spot>=0&&on)return;
  if(on&&meters>=path.length-.1)seek(0);
  if(on){manual=false;preset=-1}
  playing=on;const n=$('goPlay');
  n.innerHTML=icon(on?'pause':'play');n.title=on?'Остановиться':'Автопрогулка';
  n.setAttribute('aria-label',n.title);n.setAttribute('aria-pressed',String(on));invalidate()
 }
 function nearest(){
  if(spot>=0)return spot;
  const s=path.stops;let i=0;
  while(i<s.length-1&&meters>(s[i][1]+s[i+1][1])/2)i++;
  return i
 }
 function labels(){
  window.BW?.directory?.streetInfo(free?-1:spot,within);
  const i=hall?Math.max(0,preset):nearest();if(options.selectedIndex!==i)options.selectedIndex=i;
  if(hall){
   $('distance').textContent='GALERIJA · ЭТАЖ '+mall.level;$('stopName').textContent=within?within.title:preset>=0?inside[preset][0].split(', этаж')[0]:'Выбрать место';return
  }
  if(free){
   const r=within;
   $('distance').textContent=r?'ВНУТРИ':'СВОБОДНАЯ ПРОГУЛКА';$('stopName').textContent=r?r.title:'Выбрать ракурс';return
  }
  if(spot>=0){
   $('distance').textContent='РАКУРС   '+(spot+1)+' / '+views.length;
   $('stopName').textContent=views[spot][0];return
  }
  $('distance').textContent=Math.round(meters)+' / '+Math.round(path.length)+' М';
  $('stopName').textContent=path.stops[i][0];travel.value=meters;travel.setAttribute('aria-valuetext',Math.round(meters)+' м')
 }
 function lookAt(angle,tilt){
  if(!hall)preset=-1;yaw=angle*rad;pitch=clamp(tilt*rad,-1.34,1.51);manual=true;invalidate()
 }
 function aim(){if(spot>=0){stop(spot);return}preset=-1;manual=false;yaw=boat?86*rad:path.dir(meters,33)+.205;pitch=(boat?8:11)*rad;invalidate()}
 function seek(m){
  if(spot>=0)return;
  preset=-1;meters=clamp(Number(m)||0,0,path.length);if(!manual)aim();
  labels();invalidate()
 }
 function stop(i){
  if(hall){const n=inside.length,k=(i+n)%n,[,l,s,d,S,D]=inside[k];arrive(l,...fromPlan(s,d),...fromPlan(S,D));preset=k;labels();return}
  free=glide=null;within=null;
  if(spot>=0){
   play(false);spot=(i+views.length)%views.length;
   const e=views[spot];lookAt(e[4],e[5]);labels();invalidate();return
  }
  play(false);const s=path.stops,entry=s[(i+s.length)%s.length];offset=0;
  seek(entry[1]);lookAt(entry[2],entry[3]);preset=s.indexOf(entry);labels()
 }
 function choose(water,i=4,keep=false){
  if(hall)quit();
  spot=water==='street'?0:-1;boat=water===true;path=routes[Number(boat)];travel.max=path.length;
  $('walkUI').classList.toggle('isSpot',spot>=0);zoom=1;
  $('walkHint').textContent=spot>=0?'Потяните за вид для поворота. '+(matchMedia('(pointer:coarse)').matches?'Стрелки вверх и вниз для ходьбы.':'Стрелки или W A S D для ходьбы.')+'':'Потяните за вид, чтобы осмотреться. Удерживайте стрелку для движения.';
  for(let id of ['shore','sail','streets']){
   const on=id===(spot>=0?'streets':boat?'sail':'shore');$(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on))
  }
  options.replaceChildren(...(spot>=0?views:path.stops).map(([name],j)=>new Option(name,String(j))));
  if(keep)return;stop(i)
 }
 function lightBounds(r,x,z){
  const enabled=r>0;
  target.set(x,0,z);sun.position.copy(target).add(sun.userData.vector);
  Object.assign(shadow.camera,{left:enabled?-r:-856,right:enabled?r:856,top:enabled?r:850,bottom:enabled?-r:-850});
  shadow.camera.updateProjectionMatrix();shadow.normalBias=enabled?.038:.22;shadow.bias=enabled?-.000014:-.000065;
  renderer.shadowMap.needsUpdate=true
 }
 function release(){
  keys.clear();down=null;drag=null;now=0;
  for(const id of ['goNext','goBack'])$(id).classList.remove('held');
 }
 function open(i=4,water=false){
  if(!active){
   enter();active=true;anchor=null;release();
   document.body.classList.add('walking');$('walkUI').hidden=false;
   relight();
   $('walkHint').style.opacity=1;clearTimeout(hint);hint=setTimeout(hideHint,7300);
  }
  choose(water,i);invalidate()
 }
 function close(){
  if(!active)return;
  active=false;if(hall)quit();mall.leave();free=glide=null;within=offer=null;stores.clear();play(false);release();clearTimeout(timer);clearTimeout(hint);
  $('walkUI').hidden=true;document.body.classList.remove('walking');
  lightBounds(0,-75,-10);leave()
 }
 // Leave the fixed viewpoint and stand on the pavement below it.
 function roam(){
  if(free)return;
  if(spot<0)choose('street',0,true);
  const p=camera.position,[x,z]=p.y>4||!stores.roomAt(p.x,p.z)?stores.nearestFree(p.x,p.z):[p.x,p.z];
  free={x,z,y:p.y};if(p.y>4){free.y=1.6;pitch=0}
  zoom=1;lens=camera.fov;labels()
 }
 // ---- Inside Galerija ----
 function quit(){hall=false;mall.pause();within=offer=null;glide=after=null;aimAt=null;free=null;anchor=null;preset=-1;$('walkUI').classList.remove('inMall')}
 // Stand at (x, z) on a storey and look towards (X, Z).
 function arrive(level,x,z,X,Z){
  mall.level=level;glide=after=null;aimAt=null;within=null;[x,z]=mall.nearestFree(x,z);
  free={x,z,y:mall.height()+1.6};yaw=Math.atan2(X-x,Z-z);pitch=.02;manual=true;zoom=1;lens=65;preset=-1;labels();invalidate()
 }
 // The interior is built behind a short curtain.
 function curtain(work){
  const c=$('curtain');clearTimeout(fading);c.hidden=false;c.offsetWidth;c.classList.add('drawn');keys.clear();
  fading=setTimeout(()=>{veiled=false;if(active)work();invalidate();requestAnimationFrame(()=>requestAnimationFrame(()=>{c.classList.remove('drawn');fading=setTimeout(()=>{c.hidden=true},420)}))},260)
 }
 function enterMall(place){
  // Straight from the map: the street need not be drawn first.
  if(!active){veiled=true;open(0,'street')}play(false);hideHint();
  curtain(()=>{
   if(!hall){
    if(spot<0)choose('street',0,true);
    stores.clear();hall=true;within=offer=null;$('walkUI').classList.add('inMall');
    options.replaceChildren(...inside.map(([name],j)=>new Option(name,String(j))));mall.enter(0)
   }
   const g=place?.gate?place:null,u=place?.unit;
   if(u){
    // In front of the shop, then through its door.
    const at=(t,v)=>fromPlan(place.a[0]+place.u[0]*t+place.n[0]*v,place.a[1]+place.u[1]*t+place.n[1]*v);
    if(place.kiosk){mall.level=place.level;const [X,Z]=fromPlan(u.s,u.d);arrive(place.level,...mall.nearestFree(X,Z),X,Z)}
    else{const r=place.room,m=r?r.from+r.mid:place.l/2;arrive(place.level,...at(m,4.6),...at(m,0));if(r)visitRoom(r,true,true)}
   }else if(g){const [x,z]=g.at,[a,b]=g.out;arrive(0,x-a*5,z-b*5,x-a*30,z-b*30)}
   else stop(0);
   labels();changed()
  })
 }
 function leaveMall(g){
  curtain(()=>{
   if(!hall)return;const [x,z]=g.at,[a,b]=g.out;quit();if(spot<0)spot=0;
   options.replaceChildren(...views.map(([name],j)=>new Option(name,String(j))));
   const [X,Z]=stores.nearestFree(x+a*9,z+b*9);free={x:X,z:Z,y:1.6};yaw=Math.atan2(a,b);pitch=.04;manual=true;lens=65;labels();changed()
  })
 }
 function portal(dir){
  const p=camera.position;if(p.y>7||mall.closed())return null;
  let best=null,far=21;const L=Math.hypot(dir.x,dir.z)||1;
  for(const g of gates){const dx=g.at[0]-p.x,dz=g.at[1]-p.z,d=Math.hypot(dx,dz);if(d<far&&(dx*dir.x+dz*dir.z)/(d*L)>.72&&dx*g.out[0]+dz*g.out[1]<3){far=d;best=g}}
  return best
 }
 function ride({lift,up}){
  roam();const lane=up?LANE:-LANE,l=lift.l;
  glide=[fromPlan(...pointOn(lift,up?-1.5:l+1.5,lane)),fromPlan(...pointOn(lift,up?0:l,lane))];
  const [a,b]=glide;aimAt=Math.atan2(b[0]-a[0],b[1]-a[1]);after=()=>{mall.start(lift,up)};hideHint();invalidate()
 }
 function visitRoom(r,inside=true,near=r===offer){
  if(r.hall&&!hall){enterMall(r.front);return}
  if(!active)open(0,'street');else if(spot<0)choose('street',0,true);
  play(false);
  // Walk over only from a spot that sees the door. Otherwise start in front of it.
  if(near&&inside)roam();else if(hall){const [X,Z]=toWorld(r,r.mid,0);arrive(r.level,...toWorld(r,r.mid,4.6),X,Z)}else{
   glide=null;aimAt=null;within=null;
   const [x,z]=stores.nearestFree(...toWorld(r,r.mid,r.depth+6.2));free={x,z,y:1.6};lens=65;
   const [X,Z]=toWorld(r,r.mid,r.depth);yaw=Math.atan2(X-x,Z-z);pitch=.03;manual=true
  }
  if(inside){
   glide=[toWorld(r,r.mid,r.depth+2.1),toWorld(r,r.mid,r.depth-1.35)];
   aimAt=Math.atan2(r.s,-r.c)
  }
  hideHint();labels();invalidate()
 }
 function leaveRoom(){
  const r=within;if(!r)return;
  glide=[toWorld(r,r.mid,r.depth-1.1),toWorld(r,r.mid,r.depth+3.1)];aimAt=Math.atan2(-r.s,r.c);invalidate()
 }
 function doorway(){if(within)leaveRoom();else if(offer?.gate)hall?leaveMall(offer):enterMall(offer);else if(offer?.lift)ride(offer);else if(offer)visitRoom(offer)}
 // Stand on the pavement at (x, z) and look towards (X, Z).
 function stand(x,z,X,Z){
  if(!active)open(0,'street');else if(hall)quit();
  if(spot<0||boat)choose('street',0,true);
  play(false);glide=after=null;aimAt=null;within=null;[x,z]=stores.nearestFree(x,z);
  free={x,z,y:1.6};yaw=Math.atan2(X-x,Z-z);pitch=.03;manual=true;zoom=1;lens=65;anchor=null;hideHint();labels();invalidate()
 }
 function face(X,Z){if(free){aimAt=Math.atan2(X-free.x,Z-free.z);invalidate()}}
 const turnTo=(goal,k)=>{yaw+=Math.atan2(Math.sin(goal-yaw),Math.cos(goal-yaw))*k};
 function wander(dt,ahead,side,lead){
  const land=ground();
  if(hall&&mall.riding){
   const before=mall.level;mall.carry(free,dt,ahead);free.y=mall.height()+1.6;if(mall.level!==before)labels();return true
  }
  if(glide){
   if(ahead||side)glide=after=null;
   else{
    let left=dt*4.1;
    const total=glide.reduce(([l,x,z],[X,Z])=>[l+Math.hypot(X-x,Z-z),X,Z],[0,free.x,free.z])[0];
    if(stopped.matches)left=1e9;
    const last=glide.length===1,[tx,tz]=glide[0],d=Math.hypot(tx-free.x,tz-free.z);
    if(!last&&d>.8)turnTo(Math.atan2(tx-free.x,tz-free.z)+0,Math.min(1,dt*3));else turnTo(aimAt,stopped.matches?1:Math.min(1,dt*4.5));
    pitch+=(-.02-pitch)*Math.min(1,dt*3);
    if(!stopped.matches)left=Math.min(left,Math.max(.012,total*dt*3.2));
    while(glide.length&&left>0){const [X,Z]=glide[0],l=Math.hypot(X-free.x,Z-free.z);if(l<=left+.01){free.x=X;free.z=Z;left-=l;glide.shift()}else{free.x+=(X-free.x)*left/l;free.z+=(Z-free.z)*left/l;left=0}}
    if(!glide.length){glide=null;const f=after;after=null;f?.()}
   }
  }else if(lead){
   // Led along a route. The visitor may look around meanwhile.
   aimAt=null;preset=-1;[free.x,free.z]=land.step(free.x,free.z,lead.x*lead.speed*dt,lead.z*lead.speed*dt);
   if(lead.yaw!==null&&!drag&&performance.now()-turned>1800){turnTo(lead.yaw,Math.min(1,dt*2.4));pitch+=(.02-pitch)*Math.min(1,dt*1.2)}
  }else if(!glide&&aimAt!==null&&!drag&&Math.abs(Math.atan2(Math.sin(aimAt-yaw),Math.cos(aimAt-yaw)))>.01&&!ahead&&!side)turnTo(aimAt,stopped.matches?1:Math.min(1,dt*5));
  else aimAt=null;
  if(ahead||side){
   const l=Math.hypot(ahead,side),v=dt*(within?1.9:keys.has('ShiftLeft')?6.5:2.9)/l,a=Math.sin(yaw),b=Math.cos(yaw);
   preset=-1;[free.x,free.z]=land.step(free.x,free.z,(a*ahead-b*side)*v,(b*ahead+a*side)*v)
  }
  const r=land.roomAt(free.x,free.z);if(r!==within){within=r;labels();changed()}
  free.y+=((hall?mall.height()+1.6:within?1.73:1.6)-free.y)*(1-Math.exp(-dt*6));lens+=(65-lens)*(1-Math.exp(-dt*4));
  return !!(lead||glide||aimAt!==null||Math.abs(lens-65)>.1)
 }
 function draw(){
  clearTimeout(timer);if(veiled)return;
  const t=performance.now(),dt=now?Math.min(.125,(t-now)*.001):0;now=t;
  const plus=keys.has('KeyW')||keys.has('ArrowUp'),minus=keys.has('KeyS')||keys.has('ArrowDown');
  const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
  const ahead=spot>=0?down||Number(plus)-Number(minus):0;
  if(spot>=0&&(ahead||side)&&!free)roam();
  if((ahead||side)&&pilot)pilot.cancel();
  const lead=free&&pilot&&!glide&&!ahead&&!side&&!(hall&&mall.riding)?pilot.drive(free,dt):null;
  const gliding=free?wander(dt,ahead,side,lead):false;
  const turn=Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'));
  const stride=spot>=0?0:down||Number(plus)-Number(minus)||Number(playing);
  if(turn)lookAt(yaw/rad+turn*dt*66,pitch/rad);
  if(side&&spot<0)offset=clamp(offset-dt*side,-.73,.73);
  if(stride){
   const delta=dt*stride*(boat?4.8:1.55)*rate*(keys.has('ShiftLeft')?3:1);
   meters=clamp(meters+delta,0,path.length);
   if(playing&&meters>=path.length)play(false);
   if(!manual){
    const a=boat?77*rad:path.dir(meters,26)+.158;
    const ease=1-Math.exp(-dt*1.6);
    yaw+=Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw))*ease;
    pitch+=((boat?10:9)*rad-pitch)*ease
   }
   preset=-1;
   labels()
  }
  const moving=!!(stride||side||turn||drag||ahead||gliding);
  const el=renderer.domElement,[x,z]=path.at(meters),a=path.dir(meters,2);
  camera.aspect=el.clientWidth/el.clientHeight;
  camera.fov=spot>=0?Math.min(89,views[spot][6]+(camera.aspect<.86?18:0)):camera.aspect<.86?(boat?72:87):boat?60:65;
  if(free)camera.fov=lens+(camera.aspect<.86?18:0);
  camera.zoom=zoom;camera.updateProjectionMatrix();
  const [start,len]=shore.bridge,hump=Math.sin(Math.PI*clamp((meters-start)/len,0,1));
  camera.position.set(x+Math.cos(a)*offset,boat?1.65:1.59+1.24*hump,z-Math.sin(a)*offset);
  // Reframe tall towers on portrait screens without changing a manually set view.
  if(free)camera.position.set(free.x,free.y,free.z);
  else if(spot>=0){const e=views[spot];camera.position.set(e[1],e[3],e[2])}
  const blend=1-T.MathUtils.smoothstep(camera.aspect,.48,1.22);
  const a1=yaw+(preset===4?blend*rad*(boat?-14:-7):0),b1=pitch+(preset===4?blend*rad*(boat?4:-3):0);
  const dir=new T.Vector3(Math.sin(a1)*Math.cos(b1),Math.sin(b1),Math.cos(a1)*Math.cos(b1));
  camera.lookAt(dir.add(camera.position));camera.updateMatrixWorld();
  if(!hall&&(!anchor||anchor.spot!==spot||anchor.boat!==boat||Math.abs(meters-anchor.m)>35||spot>=0&&Math.hypot(camera.position.x-anchor.x,camera.position.z-anchor.z)>45)){
   anchor={m:meters,boat,spot,x:camera.position.x,z:camera.position.z};
   if(boat)lightBounds(0,-75,-10);else lightBounds(spot>=0?(!free&&views[spot][3]>7?276:128):167,camera.position.x,camera.position.z)
  }
  const loading=boat?false:ground().update(camera,camera.aspect<.86||el.clientHeight<520);
  if(!boat){
   const dir=camera.getWorldDirection(new T.Vector3()),next=within?null:hall?mall.target(camera,dir):portal(dir)||stores.target(camera,dir),b=$('door');
   const r=within||next,text=!r?'':within?hall?'Выйти из магазина':'Выйти на улицу':r.lift?r.title+' · эскалатор':r.gate?hall?'Выйти на улицу · вход '+r.no:'Войти · '+r.title:'Войти · '+r.title;
   offer=next;b.hidden=!r||!!glide;if(b.dataset.text!==text){b.dataset.text=text;b.lastElementChild.textContent=text;b.classList.toggle('leaving',!!within||hall&&!!r?.gate)}
  }else $('door').hidden=true;
  drawView(camera,true,moving);
  if(stride||side||turn||ahead||gliding||loading)invalidate();
  else if(active&&flags.motion&&!document.hidden)timer=setTimeout(invalidate,boat?53:34)
 }
 function key(e){
  const k=e.code;if(k==='Escape'){close();return}
  if(e.target===options&&(k.startsWith('Arrow')||k==='Space'||k==='Enter'))return;
  if(e.target===travel&&k.startsWith('Arrow'))return;
  if(['KeyE','Enter'].includes(k)&&(k==='KeyE'||e.target.tagName!=='BUTTON')&&!$('door').hidden){e.preventDefault();if(!e.repeat)doorway();return}
  if(spot>=0&&['PageUp','PageDown','Space'].includes(k)){
   e.preventDefault();if(!e.repeat)stop((hall?preset:spot)+(k==='PageDown'?-1:1));return
  }
  if(k==='Space'){e.preventDefault();if(!e.repeat)play(!playing)}
  else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','ShiftLeft'].includes(k)){
   e.preventDefault();if(k!=='ShiftLeft')play(false);keys.add(k);hideHint();invalidate()
  }
 }
 window.addEventListener('keyup',e=>{if(keys.delete(e.code))invalidate()});
 window.addEventListener('blur',()=>{if(active){release();play(false)}});
 document.addEventListener('visibilitychange',()=>{if(active){release();if(document.hidden)play(false);else invalidate()}});
 $('door').onclick=doorway;
 $('walkBack').onclick=close;
 $('streets').onclick=()=>choose('street',0);$('shore').onclick=()=>choose(false);$('sail').onclick=()=>choose(true);
 $('stopPrev').onclick=()=>stop(hall?preset<0?0:preset-1:free?nearest():nearest()-1);$('stopNext').onclick=()=>stop(hall?preset+1:nearest()+1);
 options.onchange=()=>{stop(+options.value);options.blur()};
 $('goPlay').onclick=()=>{hideHint();play(!playing)};
 $('direct').onclick=aim;
 $('speed').onclick=()=>{rate=rate===1?3:rate===3?8:1;$('speed').textContent=rate+'×'};
 travel.oninput=()=>{hideHint();play(false);seek(+travel.value)};
 look.onpointerdown=e=>{hideHint();look.setPointerCapture(e.pointerId);if(preset>=0){
    const facing=camera.getWorldDirection(new T.Vector3());
    yaw=Math.atan2(facing.x,facing.z);pitch=Math.asin(facing.y);preset=-1
   }
   drag=[e.pointerId,e.clientX,e.clientY];document.activeElement?.blur()};
 look.onpointermove=e=>{
  if(!drag||drag[0]!==e.pointerId)return;
  const k=camera.fov/Math.max(300,look.clientHeight)*1.24;
  lookAt(yaw/rad+(e.clientX-drag[1])*k,pitch/rad+(e.clientY-drag[2])*k);
  drag=[e.pointerId,e.clientX,e.clientY];turned=performance.now()
 };
 look.onlostpointercapture=()=>{drag=null;invalidate()};
 look.oncontextmenu=e=>e.preventDefault();
 look.addEventListener('wheel',e=>{e.preventDefault();if(spot>=0&&!free){zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),1,3.8);invalidate();return}if(free){const k=clamp(-e.deltaY*(e.deltaMode?.1:.004),-1,1);[free.x,free.z]=ground().step(free.x,free.z,Math.sin(yaw)*k,Math.cos(yaw)*k);invalidate();return}play(false);seek(meters-clamp(e.deltaY*(e.deltaMode?.95:.033),-15,15))},{passive:false});
 for(const [id,sign] of [['goNext',1],['goBack',-1]]){
  const b=$(id);b.oncontextmenu=e=>e.preventDefault();
  b.onpointerdown=e=>{hideHint();play(false);b.setPointerCapture(e.pointerId);down=sign;b.classList.add('held');invalidate();seek(meters+sign*.38*rate)};
  b.onlostpointercapture=()=>{down=null;b.classList.remove('held');invalidate()};
  b.onclick=e=>{if(e.detail)return;if(spot<0){seek(meters+sign*rate);return}roam();[free.x,free.z]=ground().step(free.x,free.z,Math.sin(yaw)*sign*.7,Math.cos(yaw)*sign*.7);invalidate()}
 }
 return {stand,face,setPilot(p){pilot=p},get yaw(){return yaw},camera,open,enterRoom:visitRoom,enterMall,leaveMall,ride,arrive,get hall(){return hall},enterPlace(id){const q=inMall.get(id);if(q)enterMall(q)},leaveRoom,roam,get free(){return free&&{...free}},get within(){return within},get offer(){return offer},visit:(i=0)=>open(i,"street"),get spot(){return free?-1:spot},get zoom(){return zoom},setZoom(v){zoom=clamp(v,1,4);invalidate()},close,draw,key,stop,seek,aim,look:lookAt,play,get active(){return active},get boat(){return boat},get distance(){return meters},get length(){return path.length},get playing(){return playing}}
}
