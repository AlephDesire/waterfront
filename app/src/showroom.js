import * as T from 'three';
import {first,second,facades as frontIDs} from './lines.js';
const frontAngles=[-106,-153,-112,-56,-113,-103, -131,53,-77,107,-165,145,-78];
const $=id=>document.getElementById(id);
const rad=Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
export function showroom({renderer,district,environment,renderFrame,requestDraw,back,download}){
 const el=$('studio'),drag=$('studioDrag'),scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.2,4400);
 let active=false,model=null,current=0,radius=1,facade=0,zoom=1,theta=-2,phi=.24,yMove=0,xMove=0,units=.1;
 const modelGroup=new T.Group();
 scene.environment=environment;scene.environmentIntensity=.37;
 const canvas=document.createElement('canvas');canvas.width=4;canvas.height=512;
 const p=canvas.getContext('2d'),g=p.createLinearGradient(0,0,0,512);
 g.addColorStop(0,'#c7dce5');g.addColorStop(.58,'#eaf0f0');g.addColorStop(.76,'#ebefec');g.addColorStop(1,'#d7e2e0');
 p.fillStyle=g;p.fillRect(0,0,4,512);const bg=new T.CanvasTexture(canvas);bg.colorSpace=T.SRGBColorSpace;scene.background=bg;
 const hemi=new T.HemisphereLight(0xebf6ff,0xd1bb9c,1.53),sun=new T.DirectionalLight(0xffefd7,2.1);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.026;sun.shadow.bias=-.00013;sun.shadow.radius=3;
 const floor=new T.Mesh(new T.PlaneGeometry(3400,3400),new T.ShadowMaterial({opacity:.16,color:0x214052,transparent:true,depthWrite:false}));
 floor.rotation.x=-Math.PI*.5;floor.receiveShadow=true;floor.position.y=-.09;
 const ambient=new T.AmbientLight(0xc5ddf3,.17);scene.add(hemi,sun,sun.target,modelGroup,floor,ambient);
 // Contact falloff at ground level.
 const flat=document.createElement('canvas');flat.width=flat.height=128;
 let r=flat.getContext('2d'),grad=r.createRadialGradient(64,64,1,64,64,64);grad.addColorStop(0,'rgba(24,49,60,.55)');grad.addColorStop(.58,'rgba(31,60,67,.29)');grad.addColorStop(1,'rgba(45,64,67,0)');r.fillStyle=grad;r.fillRect(0,0,128,128);
 const shade=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(flat),transparent:true,depthWrite:false}));
 shade.rotation.x=-Math.PI/2;shade.position.y=-.05;scene.add(shade);
 let center=new T.Vector3(),extent=new T.Vector3(),points=[];
 // Use a compact set of occupied cell bounds, so that a stepped roof or
 // a long low podium does not reserve the volume of a rectangular tower.
 function framePoints(model){
  const cells=new Map(),pt=new T.Vector3();
  model.updateMatrixWorld(true);
  model.traverse(o=>{
   if(!o.isMesh)return;
   const attr=o.geometry.getAttribute('position');
   for(let j=0;j<attr.count;j++){
    pt.fromBufferAttribute(attr,j).applyMatrix4(o.matrixWorld).sub(center);
    const key=[pt.x/extent.x,pt.y/extent.y,pt.z/extent.z].reduce((k,x)=>16*k+Math.floor((x+.5)*7.999),0);
    if(!cells.has(key))cells.set(key,new T.Box3());
    cells.get(key).expandByPoint(pt)
   }
  });
  const result=[];
  for(const {min,max} of cells.values())for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z])result.push(new T.Vector3(x,y,z));
  return result
 }
 const flights=[['С реки',0,.19],['Со двора',180,.24],['Сверху',24,1.17]];
 function buttons(){for(let [n,e] of [...$('facadeTabs').children].entries()){e.classList.toggle('active',n===facade);e.setAttribute('aria-pressed',String(n===facade))}}
 function view(n){
  facade=n;let [,rot,t]=flights[n];theta=(frontAngles[current]+rot)*rad;phi=t;
  yMove=xMove=0;zoom=1;buttons();requestDraw()
 }
 for(let [i,[name]] of flights.entries()){
  let b=document.createElement('button');b.textContent=name;b.onclick=()=>view(i);$('facadeTabs').append(b)
 }
 function choose(i){
  current=(i+frontIDs.length)%frontIDs.length;const rec=district.models.get(frontIDs[current]),b=rec.b;
  modelGroup.clear();model=rec.slot.clone(true);model.position.set(0,0,0);
  modelGroup.add(model);const bounds=new T.Box3().setFromObject(model,true);
  bounds.getCenter(center);bounds.getSize(extent);
  model.position.set(-center.x,-bounds.min.y,-center.z);center.set(0,extent.y/2,0);
  points=framePoints(model);radius=Math.max(20,extent.length()*.75);
  shade.scale.set(extent.x*1.7,extent.z*1.75,1);
  sun.position.set(-radius*1.65,radius*2.7,-radius*.72);sun.target.position.copy(center);
  const c=sun.shadow.camera;Object.assign(c,{left:-radius,right:radius,top:radius,bottom:-radius,near:.5,far:radius*8});c.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;
  $('studioName').textContent=b.name.replace(/ ([AB])$/,'\u00a0$1');
  $('studioStats').textContent=(['OSM','SOM','BW'].includes(b.source)?'':'≈ ')+String(b.height).replace('.',',')+' м   ·   '+b.levels+(b.id==='w651688611'?' жил. эт.':b.source==='BW'?' уровня':' эт.');
  const near=current<first.length;
  const group=near?first:second;
  $('studioIndex').textContent='0'+(1+group.indexOf(rec.b.id))+'  /  0'+group.length;
  $('whichLine').textContent=near?'ПЕРВАЯ ЛИНИЯ':'ВТОРАЯ ЛИНИЯ';
  $('facadeTabs').children[0].textContent=near?'С реки':'С улицы';
  $('facadeTabs').children[1].textContent='Со двора';
  for(let [k,node] of [...$('lines').children].entries()){
   const yes=(k===0)===near;node.classList.toggle('active',yes);node.setAttribute('aria-pressed',String(yes))
  }
  $('studioDesc').textContent=[
   'Ступенчатый торец и светлые кромки балконов. Общий подиум виден на карте.',
   'Каскад террас обращён к башне A. Обе башни стоят под прямым углом друг к другу.',
   'Вылет балконных плит меняется по этажам. Со двора видны вертикальные полосы остекления.',
   'Глубокие террасы у Савы. Переход к круглому спа-павильону виден на карте.',
   'Уступы на торце и отступающий верхний этаж. На карте виден общий двор с Riviera.',
   'Форма поперечного сечения меняется на переходных этажах. Верхняя часть развёрнута на 90°.',
   'Два крыла сходятся под углом. Тёмные полосы остекления чередуются со светлой облицовкой и лоджиями.',
   'Длинное крыло вдоль бульвара. Из окон с противоположной стороны виден двор между Parkview и Vista.',
   'Дом у Херцеговачки. Торцы крыльев и балконы повторяют изгиб участка.',
   'Со стороны бульвара виден вытянутый фасад. За другим крылом открывается двор Arcadia.',
   'Пять жилых этажей над невысоким основанием. Крылья дома огибают внутренний сад.',
   'Северный корпус на Херцеговачке, 15. Верхние этажи отступают за широкие кромки террас.',
   'Южный корпус на Херцеговачке, 15а. Башня на этаж ниже соседней и развёрнута к ней по диагонали.'
  ][current];
  if(rec.override)$('studioDesc').textContent='Загруженная модель. В карточке на карте можно изменить её положение и масштаб.';
  for(let [k,node] of [...$('facadeList').children].entries()){node.hidden=(k<first.length)!==near;node.classList.toggle('current',k===current);node.setAttribute('aria-pressed',String(k===current))}
  const btn=$('facadeList').children[current];btn.parentElement.scrollLeft=btn.offsetLeft-btn.parentNode.offsetWidth/2+btn.offsetWidth/2;
  view(facade<0?0:facade)
 }
 const titles=['Res. A','Res. B','Terraces','Riviera','Perla','Kula','Vista','Parkview','Arcadia','Aurora','Magnolia','Simfonija 15','Simfonija 15a'];
 $('line1').onclick=()=>choose(0);$('line2').onclick=()=>choose(first.length);
 for(let [i,name] of titles.entries()){
  const b=document.createElement('button');b.textContent=name;b.onclick=()=>choose(i);$('facadeList').append(b)
 }
 const eveningCanvas=document.createElement('canvas');eveningCanvas.width=4;eveningCanvas.height=512;
 const eg=eveningCanvas.getContext('2d'),shades=eg.createLinearGradient(0,0,0,512);
 shades.addColorStop(0,'#192c46');shades.addColorStop(.72,'#435a70');shades.addColorStop(1,'#243444');
 eg.fillStyle=shades;eg.fillRect(0,0,4,512);const blue=new T.CanvasTexture(eveningCanvas);blue.colorSpace=T.SRGBColorSpace;
 const shadeTone=new T.Color();
 function lighting({dusk,gold:amber}){
  // The façade study keeps a steady studio light. Only its tone follows the hour.
  const n=T.MathUtils.smoothstep(dusk,.15,1),g=amber*(1-n),mix=(a,b,c)=>(a+(b-a)*g)*(1-n)+c*n;
  const tint=(c,a,b,d)=>c.setHex(a).lerp(shadeTone.setHex(b),g).lerp(shadeTone.setHex(d),n);
  scene.background=dusk>.5?blue:bg;scene.environmentIntensity=mix(.37,.37,.115);
  hemi.intensity=mix(1.39,1.12,.49);sun.intensity=mix(2.4,2.75,.68);ambient.intensity=mix(.17,.17,.055);
  tint(sun.color,0xffefd7,0xffb572,0x9dc6ff);tint(hemi.color,0xebf6ff,0xb4cdf9,0xa2c8fa);tint(hemi.groundColor,0xd1bb9c,0xd1bb9c,0x6a718b)
 }
 function open(id,side=0){
  active=true;el.hidden=false;document.body.classList.add('studio-active');facade=side;choose(Math.max(0,frontIDs.indexOf(id)))
 }
 function close(show=false){
  if(!active)return;hold.clear();active=false;el.hidden=true;document.body.classList.remove('studio-active');
  modelGroup.clear();renderer.shadowMap.needsUpdate=true;back(show?frontIDs[current]:null);requestDraw()
 }
 function draw(){
  const w=innerWidth,h=innerHeight;
  const box=drag.getBoundingClientRect();
  const focusX=(box.left+box.right)/2,focusY=(box.top+box.bottom)/2;
  camera.aspect=w/h;
  const dir=new T.Vector3(Math.sin(theta)*Math.cos(phi),Math.sin(phi),Math.cos(theta)*Math.cos(phi));
  const right=new T.Vector3(Math.cos(theta),0,-Math.sin(theta)),up=new T.Vector3().crossVectors(dir,right);
  let dy=Math.tan(camera.fov*rad*.5)*.95*box.height/h,dx=dy*box.width/box.height;
  let dist=0;
  for(let pt of points){dist=Math.max(dist,Math.max(Math.abs(pt.dot(right))/dx,Math.abs(pt.dot(up))/dy)+pt.dot(dir))}
  // Zoom optically. The near side of a podium stays in front of the camera.
  camera.zoom=zoom;units=dist*2*Math.tan(camera.fov*rad*.5)/(h*zoom);
  const target=center.clone().addScaledVector(up,yMove).addScaledVector(right,xMove);
  camera.position.copy(target).addScaledVector(dir,dist);camera.lookAt(target);

  camera.updateProjectionMatrix();camera.projectionMatrix.elements[8]=1-2*focusX/w;camera.projectionMatrix.elements[9]=2*focusY/h-1;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  renderFrame(scene,camera)
 }
 const hold=new Map();
 function magnify(x){zoom=clamp(zoom*x,.68,7);requestDraw()}
 function pan(u,v){
  xMove=clamp(xMove-u*units,-radius*.82,radius*.82);
  yMove=clamp(yMove+v*units,-radius*.82,radius*.82)
 }
 const gap=()=>{let [a,b]=hold.values();return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))};
 el.oncontextmenu=e=>e.preventDefault();
 const move=$('surface');
 move.onpointerdown=e=>{move.setPointerCapture(e.pointerId);hold.set(e.pointerId,[e.clientX,e.clientY])};
 move.onpointermove=e=>{
  let prev=hold.get(e.pointerId);if(!prev)return;
  let a=e.clientX,b=e.clientY;
  if(hold.size===2){let old=gap();pan(.5*(a-prev[0]),.5*(b-prev[1]));hold.set(e.pointerId,[a,b]);magnify(gap()/old);return}
  if(e.buttons===2||e.shiftKey)pan(a-prev[0],b-prev[1]);
  else{theta-=(a-prev[0])*.009;phi=clamp(phi+(b-prev[1])*.006,.008,1.55);facade=-1;buttons()}
  hold.set(e.pointerId,[a,b]);requestDraw()
 };
 move.onpointercancel=move.onpointerup=e=>hold.delete(e.pointerId);
 move.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(clamp(-e.deltaY*.0018,-.4,.4)))},{passive:false});
 $('backMap').onclick=()=>close(false);$('locate').onclick=()=>close(true);
 $('nextHouse').onclick=()=>choose(current+1);$('prevHouse').onclick=()=>choose(current-1);
 $('studioGLB').onclick=()=>download(frontIDs[current]);
 $('zoomIn').onclick=()=>magnify(1.27);$('zoomOut').onclick=()=>magnify(.8);
 $('restoreAngle').onclick=()=>view(0);
 function key(e){
  if(e.key==='Escape')close();if(e.key==='ArrowRight')choose(current+1);if(e.key==='ArrowLeft')choose(current-1);if(['+','='].includes(e.key))magnify(1.22);if(e.key==='-')magnify(.82)
 }
 return {get active(){return active},get id(){return frontIDs[current]},open,close,draw,view,choose,key,scene,camera,lighting}
}
