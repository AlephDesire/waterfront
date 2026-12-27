// Views from above: the lift to the 41st storey of Kula and a drone.
// One perspective camera, one set of controls, three phases: lift, deck, drone.
import * as T from 'three';
import {Batch} from './geo.js';
import {air} from './air.js';
import {createCity,nearby} from './city.js';
import {createDeck,step as walkDeck,standAt,onRing,shelter,toWorld,EYE} from './deck.js';
const $=id=>document.getElementById(id),{hypot,sin,cos,atan2,PI,exp,min,max,abs}=Math;
const clamp=T.MathUtils.clamp,rad=PI/180,smooth=T.MathUtils.smoothstep,turn=a=>atan2(sin(a),cos(a));
const KULA=[-272.36,80.37];
// Deck: name and the point outside that the visitor is turned to.
const sides=[
 ['Жилые кварталы',[20,30,-120]],['Савский парк',[150,0,82]],['Храм Святого Саввы',[1519,40,884]],['Южные кварталы',[-95,20,420]],
 ['Galerija',[-349.7,15,346]],['Вверх по Саве',[-1300,20,760]],['Сава и Новый Белград',[-1200,20,-160]],['Старый город',[-120,20,-1000]]
].map(([name,p])=>{const yaw=atan2(p[0]-KULA[0],p[2]-KULA[1]);const s=standAt(yaw),d=hypot(p[0]-s.at[0],p[2]-s.at[1]);return {name,yaw:atan2(p[0]-s.at[0],p[2]-s.at[1]),pitch:-.62*Math.atan((EYE-p[1])/d),...s}});
// Drone: name, position, aim.
const places=[
 ['Панорама с Савы',[-560,96,-130],[-70,22,-70]],
 ['У вершины Kula',[-352,176,-22],[-258,146,96]],
 ['Galerija',[-500,92,160],[-345,12,335]],
 ['Савский парк',[290,74,190],[95,8,45]],
 ['Старый вокзал',[318,56,-190],[447,8,-291]],
 ['Север района',[-120,92,-620],[45,22,-400]],
 ['Riviera и Perla',[-235,122,-205],[-85,14,-105]],
 ['Над набережной',[-262,13,-190],[-262,42,60]]
];
// The tour is a closed curve. Each knot has a position and a point to look at.
const tour=[
 [[-560,96,-130],[-70,22,-70]],[[-440,84,-330],[-60,24,-250]],[[-250,88,-540],[-20,24,-360]],[[0,104,-640],[60,24,-400]],
 [[240,112,-480],[110,20,-330]],[[330,96,-260],[447,8,-291]],[[350,84,-40],[120,18,-90]],[[250,92,190],[100,8,50]],
 [[70,112,270],[-60,20,60]],[[-110,118,300],[-272,90,80]],[[-230,112,520],[-340,12,360]],[[-500,96,470],[-345,12,335]],
 [[-520,120,210],[-300,60,130]],[[-400,176,40],[-268,140,85]],[[-330,186,-60],[-80,20,-100]],[[-470,128,-60],[-90,20,-80]]
];
export function createAloft({renderer,skies,scene,district,D,flags,icon,drawView,invalidate,enter,leave,relight,toast,small,ratio}){
 const camera=new T.PerspectiveCamera(60,1,.3,9000),look=$('flyLook'),pad=$('flyPad'),options=$('flyStop');
 const deck=createDeck({scene,district,small}),city=createCity({scene,district,skies,invalidate}),keys=new Set(),stopped=matchMedia('(prefers-reduced-motion: reduce)');
 let active=false,phase='drone',yaw=0,pitch=0,zoom=1,now=0,timer,hint,fading=0,index=0;
 const at=new T.Vector3(),speed=new T.Vector3(),stick={x:0,y:0,id:null};let lift=0,rise=0,rate=1,roll=0;
 let glide=null,cruise=false,along=0,free=false,cabin=null,quality=1,slow=0,frames=0;
 const curve=k=>new T.CatmullRomCurve3(tour.map(e=>new T.Vector3(...e[k])),true,'centripetal'),route=curve(0),aims=curve(1);route.arcLengthDivisions=600;
 const length=route.getLength();

 // ---- What the drone can bump into ----
 const box=(rings,h)=>{const r=rings[0];return {rings,h,x:min(...r.map(p=>p[0])),X:max(...r.map(p=>p[0])),z:min(...r.map(p=>p[1])),Z:max(...r.map(p=>p[1]))}};
 const solids=D.buildings.filter(b=>b.kind!=='bridge').flatMap(b=>b.parts.length?b.parts.map(([r,,h])=>({b,...box(r,h)})):[{b,...box(b.foot,b.height)}]);
 for(const [r,h] of nearby(880,840))solids.push({b:{role:'city'},...box([r],h)});
 const inRing=(x,z,r)=>{let v=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)v=!v}return v};
 const inside=(s,x,z)=>inRing(x,z,s.rings[0])&&!s.rings.slice(1).some(r=>inRing(x,z,r));
 const shown=b=>(b.role!=='context'||flags.context);
 function blocked(x,y,z,m=3){
  if(y<170&&hypot(x-KULA[0],z-KULA[1])<26+m)return true;
  for(const s of solids){
   if(y>s.h+m||x<s.x-m||x>s.X+m||z<s.z-m||z>s.Z+m||!shown(s.b))continue;
   for(const [i,j] of [[0,0],[m,0],[-m,0],[0,m],[0,-m]])if(inside(s,x+i,z+j))return true
  }
  return false
 }
 const LOW=2.4,HIGH=340;
 const fence=p=>{p.x=clamp(p.x,-820,640);p.z=clamp(p.z,-780,780);p.y=clamp(p.y,LOW,HIGH);return p};
 // Highest thing under a point, to start above it.
 function roof(x,z){let h=0;for(const s of solids)if(shown(s.b)&&x>s.x-4&&x<s.X+4&&z>s.z-4&&z<s.Z+4&&inside(s,x,z))h=max(h,s.h);return hypot(x-KULA[0],z-KULA[1])<30?168:h}

 // ---- Interface ----
 const hideHint=()=>{$('flyHint').style.opacity='0'};
 function tell(text){const n=$('flyHint');n.textContent=text;n.style.opacity=1;clearTimeout(hint);hint=setTimeout(hideHint,8000)}
 const touch=()=>$('flyUI').classList.contains('touch');
 function help(){
  tell(phase==='drone'?touch()?'Джойстик ведёт дрон, стрелки справа меняют высоту. Потяните за вид, чтобы повернуться.':'W A S D: полёт, E и Q: высота, Shift: быстрее. Мышь поворачивает камеру.'
   :phase==='deck'?touch()?'Потяните за вид, чтобы осмотреться. Джойстик: ходьба, два пальца: приближение.':'Мышь: осмотреться, W A S D: ходьба, колесо: приближение.':'Панорамный лифт условный: настоящий идёт внутри башни.')
 }
 function labels(){
  const air=phase==='drone',y=Math.round(at.y);
  $('flyMeter').textContent=air?'ВЫСОТА '+y+' М · '+Math.round((cruise?16*rate:speed.length())*3.6)+' КМ/Ч':phase==='lift'?'ЭТАЖ '+clamp(Math.floor((at.y-9)/3.53),1,41)+' · '+y+' М':'41 ЭТАЖ · 155 М';
  $('flyName').textContent=phase==='lift'?'Подъём':index>=0?(air?places:sides)[index][air?0:'name']:air?cruise?'Облёт района':'Свободный полёт':'Смотровая'
 }
 function setCruise(on){
  if(on===cruise)return;cruise=on;free=false;
  const b=$('flyPlay');b.innerHTML=icon(on?'pause':'play');b.title=on?'Остановить облёт':'Облёт района';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(on));
  if(on){
   index=-1;hideHint();
   // Join the tour at the nearest point.
   let best=1e9;for(let i=0;i<240;i++){const d=route.getPointAt(i/240).distanceTo(at);if(d<best){best=d;along=i/240*length}}
   if(best>4){const a=along;go(route.getPointAt(a/length),aims.getPoint(route.getUtoTmapping(a/length)),()=>{})}
  }
  labels();invalidate()
 }
 function setPhase(next){
  phase=next;const ui=$('flyUI');ui.dataset.phase=next;
  for(const [id,on] of [['flyKula',next!=='drone'],['flyDrone',next==='drone']]){$(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on))}
  options.replaceChildren(...(next==='drone'?places.map(p=>p[0]):sides.map(s=>s.name)).map((name,i)=>new Option(name,String(i))));
  zoom=1;scope();release();help();labels()
 }
 function scope(){const b=$('flyZoom');b.setAttribute('aria-pressed',String(zoom>1.05));b.textContent=zoom>1.05?zoom.toFixed(1).replace('.',',')+'×':'Бинокль'}
 function release(){keys.clear();stick.x=stick.y=0;stick.id=null;lift=0;pad.firstElementChild.style.transform='';for(const id of ['flyUp','flyDown'])$(id).classList.remove('held')}
 function curtain(text,work){
  const c=$('flyCurtain');clearTimeout(fading);c.firstElementChild.textContent=text;c.hidden=false;c.offsetWidth;c.classList.add('drawn');keys.clear();
  fading=setTimeout(()=>{if(active)work();invalidate();requestAnimationFrame(()=>requestAnimationFrame(()=>{c.classList.remove('drawn');fading=setTimeout(()=>{c.hidden=true},420)}))},260)
 }
 function start(){
  if(active)return;
  enter();active=true;now=0;quality=1;slow=frames=0;
  document.body.classList.add('walking','flying');$('flyUI').hidden=false;city.open(small());relight()
 }
 function close(){
  if(!active)return;
  active=false;clearTimeout(timer);clearTimeout(hint);clearTimeout(fading);$('flyCurtain').hidden=true;$('flyCurtain').classList.remove('drawn');
  setCruise(false);glide=null;release();deck.close();dropCabin();city.close();skies.veil(0);$('flyUI').hidden=true;document.body.classList.remove('walking','flying');leave()
 }

 // ---- The lift ----
 // The real lifts run in the core. Here a glass cabin climbs the landward side.
 function makeCabin(){
  const b=new Batch(),n=28,ring=(r,y)=>Array.from({length:n},(_,i)=>[r*cos(i*2*PI/n),y,r*sin(i*2*PI/n)]);
  const hoop=(r,R,y,h,c)=>{const a=ring(r,y),d=ring(R,y),A=ring(r,y+h),E=ring(R,y+h);for(let i=0;i<n;i++){const k=(i+1)%n;b.quad(A[i],E[i],E[k],A[k],c);b.quad(a[i],d[i],d[k],a[k],c);b.quad(a[i],A[i],A[k],a[k],c);b.quad(d[i],E[i],E[k],d[k],c)}};
  hoop(0,1.75,-1.72,.06,0x6f604e);hoop(1.62,1.78,-1.72,.2,0xb1a88f);hoop(1.55,1.6,-.68,.055,0xd8c79b);hoop(1.6,1.8,1.05,.16,0xb1a88f);
  for(let i=0;i<6;i++){const t=(i+.5)*PI/3;b.box(1.71*cos(t),-1.6,1.71*sin(t),.045,2.7,.045,0xc9c1ab,t)}
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.3,side:T.DoubleSide});m.defines.NO_WEATHER='';
  cabin=b.mesh(m,'Lift cabin');cabin.castShadow=cabin.receiveShadow=false;scene.add(cabin)
 }
 function dropCabin(){if(!cabin)return;cabin.removeFromParent();cabin.geometry.dispose();cabin.material.dispose();cabin=null}
 function toDeck(i=0){
  dropCabin();deck.open();setPhase('deck');glide=null;index=i;
  const s=sides[i];at.set(s.at[0],EYE,s.at[1]);yaw=s.yaw;pitch=s.pitch;labels()
 }
 function openDeck(ride=true){
  if(district.models.get('w670824807').override){toast('Смотровая доступна только в исходной модели Kula');return}
  start();setCruise(false);glide=null;
  if(!ride||stopped.matches){curtain('Kula Belgrade',()=>toDeck());return}
  curtain('Kula Belgrade',()=>{
   deck.close();rise=0;makeCabin();const [x,z]=toWorld(31.5,7);at.set(x,1.9,z);yaw=88*rad;pitch=.02;setPhase('lift')
  })
 }
 function climb(dt){
  rise=min(1,rise+dt/15);const e=rise*rise*rise*(rise*(6*rise-15)+10),y=1.9+e*(EYE-1.9);at.y=y;
  if(!drag&&!free){yaw+=turn((88+40*smooth(e,.05,.8))*rad-yaw)*min(1,dt*2);pitch+=((.05-.33*smooth(e,.12,.95))-pitch)*min(1,dt*2)}
  cabin.position.copy(at);labels();
  if(rise>=1&&!fading2){fading2=true;curtain('41 этаж',()=>{fading2=false;toDeck()})}
  return true
 }
 let fading2=false;

 // ---- The drone ----
 function openDrone(from){
  start();setCruise(false);
  const place=()=>{
   deck.close();dropCabin();setPhase('drone');speed.set(0,0,0);glide=null;index=-1;
   if(from){at.set(...from.at);yaw=from.yaw;pitch=from.pitch??-.2;fence(at);at.y=max(at.y,roof(at.x,at.z)+8)}
   else{index=0;const [,p,q]=places[0];at.set(...p);face(q)}
   labels()
  };
  if(phase!=='drone'&&!from&&deck.root){const p=camera.position.clone(),[dx,dz]=[p.x-KULA[0],p.z-KULA[1]],l=hypot(dx,dz)||1,f={at:[KULA[0]+dx/l*52,166,KULA[1]+dz/l*52],yaw,pitch:min(pitch,-.12)};from=f}
  curtain('Дрон',place)
 }
 function face(q){const d=hypot(q[0]-at.x,q[2]-at.z);yaw=atan2(q[0]-at.x,q[2]-at.z);pitch=Math.atan((q[1]-at.y)/d)}
 // Fly over to a point along an arc that clears the roofs.
 function go(p,q,done){
  const a=at.clone(),b=p.clone(),d=a.distanceTo(b);let up=0;
  const clear=h=>{for(let i=1;i<30;i++){const t=i/30;if(blocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t+h*sin(PI*t),a.z+(b.z-a.z)*t,2))return false}return true};
  while(up<200&&!clear(up))up+=12;
  const end=[atan2(q.x-b.x,q.z-b.z),Math.atan2(q.y-b.y,hypot(q.x-b.x,q.z-b.z))];
  glide={a,b,up,t:0,time:clamp(d/70,1.2,6),yaw,pitch,end,done};speed.set(0,0,0);if(stopped.matches)glide.t=.999;invalidate()
 }
 function stop(i){
  const list=phase==='drone'?places:sides;if(phase==='lift')return;
  setCruise(false);index=(i+list.length)%list.length;hideHint();zoom=1;scope();
  if(phase==='drone'){const [,p,q]=places[index];go(new T.Vector3(...p),new T.Vector3(...q))}
  else{
   // Round the core, never through it.
   const s=sides[index],[u,v]=[at.x-KULA[0],at.z-KULA[1]],C=cos(30.86*rad),S=sin(30.86*rad),from=atan2(v*C-u*S,u*C+v*S);
   glide={ring:true,from,by:turn(s.angle-from),a:at.clone(),b:new T.Vector3(s.at[0],EYE,s.at[1]),t:stopped.matches?.999:0,time:clamp(abs(turn(s.angle-from))*2.1,.9,5),yaw,pitch,end:[s.yaw,s.pitch]}
  }
  labels();invalidate()
 }
 const step=i=>stop(index<0?(i>0?0:-1):index+i);
 function follow(dt){
  const g=glide;g.t=min(1,g.t+dt/g.time);const e=g.t*g.t*(3-2*g.t);
  if(g.ring){
   const [x,z]=onRing(g.from+g.by*e),k=smooth(min(e,1-e),0,.12),h=e<.5?g.a:g.b;at.x=h.x+(x-h.x)*k;at.z=h.z+(z-h.z)*k
  }else{at.lerpVectors(g.a,g.b,e);at.y+=g.up*sin(PI*e)}
  if(!free){yaw=g.yaw+turn(g.end[0]-g.yaw)*e;pitch=g.pitch+(g.end[1]-g.pitch)*e}
  if(g.t>=1){glide=null;free=false;g.done?.()}
 }
 function pilot(dt,ahead,side,up){
  const busy=ahead||side||up;
  if(busy){if(cruise)setCruise(false);if(glide){glide=null;free=false}index=-1}
  if(glide){follow(dt);return true}
  if(cruise){
   along=(along+dt*16*rate)%length;const u=along/length;route.getPointAt(u,at);
   if(!free){const q=aims.getPoint(route.getUtoTmapping(u)),d=hypot(q.x-at.x,q.z-at.z),k=1-exp(-dt*1.5);yaw+=turn(atan2(q.x-at.x,q.z-at.z)-yaw)*k;pitch+=(Math.atan((q.y-at.y)/d)-pitch)*k}
   return true
  }
  const v=(9+min(at.y,160)*.1)*rate*(keys.has('ShiftLeft')||keys.has('ShiftRight')?2.6:1),l=max(1,hypot(ahead,side)),a=sin(yaw),b=cos(yaw),k=1-exp(-dt*(busy?2.6:3.4));
  speed.x+=((a*ahead-b*side)/l*v-speed.x)*k;speed.z+=((b*ahead+a*side)/l*v-speed.z)*k;speed.y+=(up*v*.55-speed.y)*k;
  if(!busy&&speed.length()<.05){speed.set(0,0,0);return false}
  // Small steps, so that a fast drone cannot jump over a wall. Slide or climb when blocked.
  const n=Math.ceil(speed.length()*dt/1.5)||1,q=new T.Vector3();
  for(let i=0;i<n;i++){
   const dx=speed.x*dt/n,dy=speed.y*dt/n,dz=speed.z*dt/n;
   const y=clamp(at.y+dy,LOW,HIGH);if(!blocked(at.x,y,at.z)||blocked(at.x,at.y,at.z))at.y=y;else speed.y=0;
   if(!dx&&!dz)continue;let passed=false;
   for(const t of [0,.6,-.6,1.1,-1.1,1.45,-1.45]){
    const c=cos(t),s=sin(t);q.set(at.x+(dx*c-dz*s)*c,at.y,at.z+(dx*s+dz*c)*c);
    if(!blocked(q.x,q.y,q.z)||blocked(at.x,at.y,at.z)){at.x=q.x;at.z=q.z;passed=true;break}
   }
   if(!passed)at.y=min(HIGH,at.y+min(.5,hypot(dx,dz)))
  }
  fence(at);return true
 }
 function stroll(dt,ahead,side){
  if(ahead||side){
   if(glide){glide=null;free=false}
   const l=max(1,hypot(ahead,side)),v=dt*(keys.has('ShiftLeft')?5:2.6)/l,a=sin(yaw),b=cos(yaw);index=-1;
   [at.x,at.z]=walkDeck(at.x,at.z,(a*ahead-b*side)*v,(b*ahead+a*side)*v);labels();return true
  }
  if(glide){follow(dt);return true}
  return false
 }

 // Phones that cannot keep up get a coarser picture rather than a slow one.
 function pace(dt){
  if(dt>.045)slow++;if(++frames<50)return;
  if(slow>30&&quality>.6){quality*=.82;renderer.setPixelRatio(ratio()*quality)}
  slow=frames=0
 }
 function draw(){
  clearTimeout(timer);
  const t=performance.now(),gap=now?(t-now)*.001:0,dt=min(.1,gap);now=t;
  const down=(...k)=>Number(k.some(c=>keys.has(c)));
  const ahead=clamp(down('KeyW','ArrowUp')-down('KeyS','ArrowDown')-stick.y,-1,1),side=clamp(down('KeyD')-down('KeyA')+stick.x,-1,1);
  const up=clamp(down('KeyE','Space')-down('KeyQ','KeyC')+lift,-1,1),spin=down('ArrowLeft')-down('ArrowRight');
  if(spin){yaw+=spin*dt*1.15;free=true}
  let moving=phase==='lift'?climb(dt):phase==='deck'?stroll(dt,ahead,side):pilot(dt,ahead,side,up);
  if(phase==='drone'){labels();const goal=stopped.matches?0:clamp(-side,-1,1)*.045;roll+=(goal-roll)*(1-exp(-dt*3))}else roll=0;
  moving=moving||!!spin||abs(roll)>.002;if(moving&&gap<.4)pace(gap);
  const el=renderer.domElement;camera.aspect=el.clientWidth/el.clientHeight;
  camera.fov=camera.aspect<.86?74:58;camera.zoom=zoom;camera.near=phase==='drone'?.7:.22;camera.updateProjectionMatrix();
  camera.position.copy(at);camera.up.set(0,1,0);
  camera.lookAt(at.x+sin(yaw)*cos(pitch),at.y+sin(pitch),at.z+cos(yaw)*cos(pitch));if(roll)camera.rotateZ(roll);camera.updateMatrixWorld();
  // The haze is tuned for the street. From high up the city reaches further.
  if(scene.fog)scene.fog.density=air.haze*(1-.42*smooth(at.y,15,150)*(1-.6*max(air.rain,air.snow)));
  skies.veil(smooth(at.y,8,70));city.update();
  drawView(camera,true,moving||!!drag);
  if(moving)invalidate();else{now=0;if(active&&flags.motion&&!document.hidden)timer=setTimeout(invalidate,40)}
 }

 // ---- Input ----
 let drag=null;const fingers=new Map();
 const spread=()=>{const [a,b]=[...fingers.values()];return max(20,hypot(a[0]-b[0],a[1]-b[1]))};
 look.onpointerdown=e=>{
  if(e.pointerType==='touch')$('flyUI').classList.add('touch');hideHint();look.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId,[e.clientX,e.clientY]);drag=true;document.activeElement?.blur()
 };
 look.onpointermove=e=>{
  const p=fingers.get(e.pointerId);if(!p)return;
  if(fingers.size===2){const d=spread();fingers.set(e.pointerId,[e.clientX,e.clientY]);setZoom(zoom*spread()/d);return}
  const k=camera.fov/zoom/max(300,look.clientHeight)*1.24*rad;
  yaw+=(e.clientX-p[0])*k;pitch=clamp(pitch+(e.clientY-p[1])*k,-1.5,1.4);free=true;fingers.set(e.pointerId,[e.clientX,e.clientY]);invalidate()
 };
 look.onlostpointercapture=e=>{fingers.delete(e.pointerId);drag=fingers.size?true:null;invalidate()};
 look.oncontextmenu=pad.oncontextmenu=e=>e.preventDefault();
 look.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*exp(-clamp(e.deltaY*(e.deltaMode?.04:.0014),-.4,.4)))},{passive:false});
 function setZoom(v){zoom=clamp(v,1,5);scope();invalidate()}
 function steer(e){
  const r=pad.getBoundingClientRect(),R=r.width/2,x=(e.clientX-r.left-R)/(R*.72),y=(e.clientY-r.top-R)/(R*.72),l=hypot(x,y),k=l<.12?0:min(1,(l-.12)/.88)/l;
  stick.x=x*k;stick.y=y*k;const m=min(1,l)/(l||1)*R*.62;pad.firstElementChild.style.transform='translate('+x*m+'px,'+y*m+'px)';invalidate()
 }
 pad.onpointerdown=e=>{if(stick.id!==null)return;hideHint();stick.id=e.pointerId;pad.setPointerCapture(e.pointerId);steer(e)};
 pad.onpointermove=e=>{if(e.pointerId===stick.id)steer(e)};
 pad.onlostpointercapture=e=>{if(e.pointerId!==stick.id)return;stick.x=stick.y=0;stick.id=null;pad.firstElementChild.style.transform='';invalidate()};
 for(const [id,s] of [['flyUp',1],['flyDown',-1]]){
  const b=$(id);b.oncontextmenu=e=>e.preventDefault();
  b.onpointerdown=e=>{hideHint();b.setPointerCapture(e.pointerId);lift=s;b.classList.add('held');invalidate()};
  b.onlostpointercapture=()=>{if(lift===s)lift=0;b.classList.remove('held');invalidate()}
 }
 const used=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','KeyE','KeyQ','KeyC','Space','ShiftLeft','ShiftRight']);
 function key(e){
  const k=e.code;if(k==='Escape'){close();return}
  if(e.target===options)return;
  if(k==='Space'&&e.target.tagName==='BUTTON')return;
  if(k==='PageUp'||k==='PageDown'){e.preventDefault();if(!e.repeat)step(k==='PageUp'?1:-1);return}
  if(k==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(phase==='lift')rise=max(rise,.985);else if(phase==='drone'&&!e.repeat)setCruise(!cruise);return}
  if(used.has(k)){e.preventDefault();keys.add(k);if(!k.startsWith('Shift'))hideHint();invalidate()}
 }
 window.addEventListener('keyup',e=>{if(keys.delete(e.code)&&active)invalidate()});
 window.addEventListener('blur',()=>{if(active)release()});
 document.addEventListener('visibilitychange',()=>{if(!active)return;release();now=0;if(document.hidden)setCruise(false);else invalidate()});
 if(matchMedia('(pointer:coarse)').matches)$('flyUI').classList.add('touch');
 $('flyBack').onclick=close;$('flySkip').onclick=()=>{rise=1;invalidate()};
 $('flyKula').onclick=()=>{if(phase==='drone')openDeck()};$('flyDrone').onclick=()=>{if(phase!=='drone')openDrone()};
 $('flyPrev').onclick=()=>step(-1);$('flyNext').onclick=()=>step(1);
 options.onchange=()=>{stop(+options.value);options.blur()};
 $('flyPlay').onclick=()=>setCruise(!cruise);$('flyZoom').onclick=()=>setZoom(zoom>1.05?1:3);
 $('flySpeed').onclick=()=>{rate=rate===1?2:rate===2?4:1;$('flySpeed').textContent=rate+'×';invalidate()};
 return {camera,openDeck,openDrone,close,draw,key,stop,setCruise,blocked,roof,places,sides,city,tour:{route,aims,length},deck,setZoom,
  look(a,b){yaw=a*rad;pitch=b*rad;free=true;invalidate()},moveTo(x,y,z){at.set(x,y,z);glide=null;invalidate()},resized(){renderer.setPixelRatio(ratio()*quality)},
  get active(){return active},get phase(){return phase},get zoom(){return zoom},get cruise(){return cruise},get quality(){return quality},
  get position(){return at.toArray()},get within(){return phase==='deck'?shelter:null},get rotor(){return phase==='drone'?1+min(1.5,speed.length()/22+(cruise?.6:0)):0}}
}
