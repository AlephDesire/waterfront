import * as T from 'three';
import views from '../data/views.json';
import shore from '../data/walk.json';
import cruise from '../data/cruise.json';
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
export function createWalk({renderer,scene,skies,sun,flags,icon,drawView,invalidate,enter,leave}){
 const camera=new T.PerspectiveCamera(63,1,.14,3100),look=$('look'),travel=$('travel'),options=$('walkStop');
 const keys=new Set(),target=sun.target.position,shadow=sun.shadow;
 let spot=-1,zoom=1,active=false,boat=false,path=routes[0],meters=0,offset=0,yaw=0,pitch=0,playing=false,rate=1,now=0,down=null,drag=null,anchor=null,timer,hint,manual=false,preset=-1;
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
  window.BW?.directory?.streetInfo(spot);
  const i=nearest();if(options.selectedIndex!==i)options.selectedIndex=i;
  if(spot>=0){
   $('distance').textContent='РАКУРС   '+(spot+1)+' / '+views.length;
   $('stopName').textContent=views[spot][0];return
  }
  $('distance').textContent=Math.round(meters)+' / '+Math.round(path.length)+' М';
  $('stopName').textContent=path.stops[i][0];travel.value=meters;travel.setAttribute('aria-valuetext',Math.round(meters)+' м')
 }
 function lookAt(angle,tilt){
  preset=-1;yaw=angle*rad;pitch=clamp(tilt*rad,-1.34,1.51);manual=true;invalidate()
 }
 function aim(){if(spot>=0){stop(spot);return}preset=-1;manual=false;yaw=boat?86*rad:path.dir(meters,33)+.205;pitch=(boat?8:11)*rad;invalidate()}
 function seek(m){
  if(spot>=0)return;
  preset=-1;meters=clamp(Number(m)||0,0,path.length);if(!manual)aim();
  labels();invalidate()
 }
 function stop(i){
  if(spot>=0){
   play(false);spot=(i+views.length)%views.length;
   const e=views[spot];lookAt(e[4],e[5]);labels();invalidate();return
  }
  play(false);const s=path.stops,entry=s[(i+s.length)%s.length];offset=0;
  seek(entry[1]);lookAt(entry[2],entry[3]);preset=s.indexOf(entry);labels()
 }
 function choose(water,i=4){
  spot=water==='street'?0:-1;boat=water===true;path=routes[Number(boat)];travel.max=path.length;
  $('walkUI').classList.toggle('isSpot',spot>=0);zoom=1;
  $('walkHint').textContent=spot>=0?'Потяните за вид для поворота. Стрелки переключают ракурсы.':'Потяните за вид, чтобы осмотреться. Удерживайте стрелку для движения.';
  for(let id of ['shore','sail','streets']){
   const on=id===(spot>=0?'streets':boat?'sail':'shore');$(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on))
  }
  options.replaceChildren(...(spot>=0?views:path.stops).map(([name],j)=>new Option(name,String(j))));
  stop(i)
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
   skies.set(scene,window.BW.studio.scene,flags.dusk,true,flags.amber);
   $('walkHint').style.opacity=1;clearTimeout(hint);hint=setTimeout(hideHint,7300);
  }
  choose(water,i);invalidate()
 }
 function close(){
  if(!active)return;
  active=false;play(false);release();clearTimeout(timer);clearTimeout(hint);
  $('walkUI').hidden=true;document.body.classList.remove('walking');
  lightBounds(0,-75,-10);leave()
 }
 function draw(){
  clearTimeout(timer);
  const t=performance.now(),dt=now?Math.min(.125,(t-now)*.001):0;now=t;
  const plus=keys.has('KeyW')||keys.has('ArrowUp'),minus=keys.has('KeyS')||keys.has('ArrowDown');
  const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
  const turn=Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'));
  const stride=spot>=0?0:down||Number(plus)-Number(minus)||Number(playing);
  if(turn)lookAt(yaw/rad+turn*dt*66,pitch/rad);
  if(side)offset=clamp(offset-dt*side,-.73,.73);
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
  const moving=!!(stride||side||turn||drag);
  const el=renderer.domElement,[x,z]=path.at(meters),a=path.dir(meters,2);
  camera.aspect=el.clientWidth/el.clientHeight;
  camera.fov=spot>=0?Math.min(89,views[spot][6]+(camera.aspect<.86?18:0)):camera.aspect<.86?(boat?72:87):boat?60:65;
  camera.zoom=zoom;camera.updateProjectionMatrix();
  const [start,len]=shore.bridge,hump=Math.sin(Math.PI*clamp((meters-start)/len,0,1));
  camera.position.set(x+Math.cos(a)*offset,boat?1.65:1.59+1.24*hump,z-Math.sin(a)*offset);
  // Reframe tall towers on portrait screens without changing a manually set view.
  if(spot>=0){const e=views[spot];camera.position.set(e[1],e[3],e[2])}
  const blend=1-T.MathUtils.smoothstep(camera.aspect,.48,1.22);
  const a1=yaw+(preset===4?blend*rad*(boat?-14:-7):0),b1=pitch+(preset===4?blend*rad*(boat?4:-3):0);
  const dir=new T.Vector3(Math.sin(a1)*Math.cos(b1),Math.sin(b1),Math.cos(a1)*Math.cos(b1));
  camera.lookAt(dir.add(camera.position));camera.updateMatrixWorld();
  if(!anchor||anchor.spot!==spot||anchor.boat!==boat||Math.abs(meters-anchor.m)>35){
   anchor={m:meters,boat,spot};
   if(boat)lightBounds(0,-75,-10);else lightBounds(spot>=0?(views[spot][3]>7?276:128):167,camera.position.x,camera.position.z)
  }
  drawView(camera,true,moving);
  if(stride||side||turn)invalidate();
  else if(active&&flags.motion&&!document.hidden)timer=setTimeout(invalidate,boat?53:34)
 }
 function key(e){
  const k=e.code;if(k==='Escape'){close();return}
  if(e.target===options&&(k.startsWith('Arrow')||k==='Space'||k==='Enter'))return;
  if(e.target===travel&&k.startsWith('Arrow'))return;
  if(spot>=0&&['ArrowUp','ArrowDown','KeyW','KeyS','Space'].includes(k)){
   e.preventDefault();if(!e.repeat)stop(spot+(['ArrowDown','KeyS'].includes(k)?-1:1));return
  }
  if(k==='Space'){e.preventDefault();if(!e.repeat)play(!playing)}
  else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','ShiftLeft'].includes(k)){
   e.preventDefault();if(k!=='ShiftLeft')play(false);keys.add(k);hideHint();invalidate()
  }
 }
 window.addEventListener('keyup',e=>{if(keys.delete(e.code))invalidate()});
 window.addEventListener('blur',()=>{if(active){release();play(false)}});
 document.addEventListener('visibilitychange',()=>{if(active){release();if(document.hidden)play(false);else invalidate()}});
 $('walkBack').onclick=close;$('walkTime').onclick=()=>window.BW.lighting();
 $('streets').onclick=()=>choose('street',0);$('shore').onclick=()=>choose(false);$('sail').onclick=()=>choose(true);
 $('stopPrev').onclick=()=>stop(nearest()-1);$('stopNext').onclick=()=>stop(nearest()+1);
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
  drag=[e.pointerId,e.clientX,e.clientY]
 };
 look.onlostpointercapture=()=>{drag=null;invalidate()};
 look.oncontextmenu=e=>e.preventDefault();
 look.addEventListener('wheel',e=>{e.preventDefault();if(spot>=0){zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),1,3.8);invalidate();return}play(false);seek(meters-clamp(e.deltaY*(e.deltaMode?.95:.033),-15,15))},{passive:false});
 for(const [id,sign] of [['goNext',1],['goBack',-1]]){
  const b=$(id);b.oncontextmenu=e=>e.preventDefault();
  b.onpointerdown=e=>{hideHint();play(false);b.setPointerCapture(e.pointerId);down=sign;b.classList.add('held');seek(meters+sign*.38*rate)};
  b.onlostpointercapture=()=>{down=null;b.classList.remove('held');invalidate()};
  b.onclick=e=>{if(!e.detail)seek(meters+sign*rate)}
 }
 return {camera,open,visit:(i=0)=>open(i,"street"),get spot(){return spot},get zoom(){return zoom},setZoom(v){zoom=clamp(v,1,4);invalidate()},close,draw,key,stop,seek,aim,look:lookAt,play,get active(){return active},get boat(){return boat},get distance(){return meters},get length(){return path.length},get playing(){return playing}}
}
