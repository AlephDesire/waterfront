import {pointsUI,point as storeXY} from './points.js';
import {createPlaces} from './places.js';
import fronts from '../data/storefronts.json';
import {gallery} from './gallery.js';
import * as T from 'three';
import {createPhoto} from './photo.js';
import {createLens} from './lens.js';
import {data as D,future,createDistrict} from './district.js';
import {notes} from './notes.js';
import {renderPlan} from './plan.js';
import {createReflections} from './river.js';
import {readyPaving} from './paving.js';
import {updateTrees} from './trees.js';
import {updateCars} from './cars.js';
import {setQuayLight} from './quay.js';
import {createMotor,updateMotor,tramSlots} from './motor.js';
import {createWalkers,updateWalkers} from './walkers.js';
import {readyRetail,setRetailLight,updateRetail} from './retail.js';
import {setBalconyLight} from './balconies.js';
import {applySurfaces,setSurfaceLight,readySurfaces} from './envelope.js';
import {createWalk} from './walk.js';
import {createAloft} from './aloft.js';
import {createCity} from './city.js';
import {createStores} from './stores.js';
import {rooms,byPlace,toWorld} from './rooms.js';
import {createHall} from './inside.js';
import {byPlace as inMall,MALL} from './hall.js';
import {createSkies} from './horizon.js';
import {showroom} from './showroom.js';
import {first,second,localModels,facades as frontIDs} from './lines.js';
import {createLightCycle} from './lights.js';
import {air,wx,setHour,drift,presets,kinds,clock,createPrecipitation} from './air.js';
import {createSkyPanel} from './sky.js';
import {createTrams} from './tram.js';
import {createBoats} from './boats.js';
import {createSound} from './sound.js';
import {createGuide} from './guide.js';
import shoreline from '../data/walk.json';
import {Batch} from './geo.js';
const $=id=>document.getElementById(id);
const customState=JSON.parse($('custom-state').textContent);
$('custom-state').textContent='{}';
const pristine='<!DOCTYPE html>\n'+document.documentElement.outerHTML;
const modelFiles=new Map();
const icons={
 door:'M4 21V4l10-2v20L4 21ZM14 5h6v16h-6M10.6 12h.06',
 store:'M3 9l2-6h14l2 6c0 3-4 4-6 1-1 3-5 3-6 0-2 3-6 2-6-1ZM5 12v9h14v-9M10 21v-6h4v6',
 camera:'M9 5l1-2h4l1 2h4a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3H9ZM16.3 13a4.3 4.3 0 1 1-8.6 0 4.3 4.3 0 1 1 8.6 0M18 9h.06',
 drone:'M9 10h6v4H9ZM9 10L5.5 6.5M15 10l3.5-3.5M9 14l-3.5 3.5M15 14l3.5 3.5M8 5.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 18.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 18.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 tower:'M8 21V6l4-4 4 4v15M5 21h14M10.5 9h3M10.5 13h3M10.5 17h3',
 walk:'M14 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0 M5 13l1-4 5-2 4 5 4 1 M12 8l-2 7 5 2 2 5 M10 15l-1 4-4 3',
 play:'M7 4L20 12 7 20Z',pause:'M8 5v14M16 5v14',up:'M5 15l7-7 7 7',
 rain:'M7 15a4.5 4.5 0 1 1 1-8.9A6 6 0 0 1 19.5 8 3.6 3.6 0 0 1 18 15M8.5 17l-1 4M12.7 17l-1 4M17 17l-1 4',
 snow:'M12 2v20M3.4 7l17.2 10M20.6 7L3.4 17M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5',
 sound:'M4 9v6h4l5 4.5v-15L8 9ZM16.5 8.5a5 5 0 0 1 0 7M19 5.7a9 9 0 0 1 0 12.6',mute:'M4 9v6h4l5 4.5v-15L8 9ZM17 9.5l5 5M22 9.5l-5 5',
 moon:'M20.7 14.1A9 9 0 0 1 9.9 3.3a9 9 0 1 0 10.8 10.8Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6l1.5 1.5m0-15.6l-1.5 1.5M5.7 18.3l-1.5 1.5',
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 close:'M6 6l12 12M18 6L6 18',down:'M6 9l6 6 6-6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 info:'M12 11v6M12 7h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
 layers:'M12 3l10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 fit:'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6',left:'M4 4v6h6M4 10a8.5 8.5 0 1 1 1.8 8',right:'M20 4v6h-6M20 10a8.5 8.5 0 1 0-1.8 8',
 house:'M3 21h18M5 21V5l9-2v18M14 9h5v12M8 8h3M8 12h3M8 16h3',download:'M12 3v12M7 10l5 5 5-5M4 16v4h16v-4',
 upload:'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',target:'M4 12a8 8 0 1 1 16 0 8 8 0 0 1-16 0M12 2v5M12 17v5M2 12h5M17 12h5',
 north:'M12 3l7 17-7-4-7 4Z',flag:'M5 21V4h13l-3 4.5L18 13H5',check:'M4 12.5l5.5 5.5L20 6.5',route:'M8.5 18.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M20.500 5.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 1 1 5 0M8.500 18.500H16a3.250 3.250 0 0 0 0-6.500H8a3.250 3.250 0 0 1 0-6.500h7.500',
 map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15'};
const icon=i=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[i]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(n=>n.insertAdjacentHTML('afterbegin',icon(n.dataset.icon)));
const panel=$('detail'),view=$('view'),canvas=document.createElement('canvas'),plan=document.createElement('canvas');
view.append(canvas,plan);
const all=[...D.buildings,...future],records=new Map(all.map(b=>[b.id,b])),ctx=plan.getContext('2d');
const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),rad=Math.PI/180;
const tower='w670824807',mall='w542341429',station='w23653372';
let place=null;let city,cityReady=false,photo,motor,walkers,lifeT=0,previousT=0,tickTimer,lens,walk,aloft,skies,cycle,hall,trams,boats,sound,skyPanel,fallout,guide,shadowAt=0,probeAt=0,settle,stores,studio,reflection,renderer,district,scene,camera,sun,selected=null,highlight=null,inPlan=false,ratio,small,width,height,dpr,toastTimer,view3D=null,tourKey='home';
const scenes=gallery({before:()=>{closeMenus();photo?.hide();skyPanel?.hide();$('help').hidden=true}});
const flags={summer:true,brands:true,planMarks:true,infill:true,people:true,tram:true,boats:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,shops:true,dusk:false,amber:false,film:true,labels:true,trees:true,city:true,traffic:true,minimap:true,sites:true,context:true,shadows:true,projects:false,bridge:false};
for(const k of Object.keys(flags))if(typeof customState.layers?.[k]==='boolean')flags[k]=customState.layers[k];
air.hour=customState.sky?.hour??(flags.dusk?presets.dusk:flags.amber?presets.amber:presets.day);
if(kinds[customState.sky?.weather])air.weather=customState.sky.weather;
const visible=b=>(b.role!=='context'||flags.context)&&(b.role!=='proposed'||flags.projects);
const live=()=>all.filter(visible);
const mobile=()=>matchMedia('(max-width:760px),(max-height:560px)').matches;
const cam={x:0,z:0,lift:0,span:800,angle:-120*rad,pitch:.7},ray=new T.Raycaster();
let frame=null,anim=null,dirty=true;
const v=new T.Vector3(),tmp=new T.Vector3();
function toast(text,ms=3800){$('toast').hidden=false;$('toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,ms)}
// Either of the two modes with a perspective camera.
const eyes={get active(){return !!(walk?.active||aloft?.active)},get kind(){return aloft?.active?aloft.phase==='drone'?'Drone':'Kula':walk.spot>=0?'Street':walk.boat?'Sava':'Promenade'},get zoom(){return aloft?.active?aloft.zoom:walk.zoom},setZoom(v){aloft?.active?aloft.setZoom(v):walk.setZoom(v)}};
function ground(){if(walk?.active)walk.close();if(aloft?.active)aloft.close()}
async function build(){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});
 if(!gl){inPlan=true;return}
 renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 scene=new T.Scene();scene.background=new T.Color(0xdce6e6);
 skies=await createSkies(D,renderer);const sky=skies.probe;scene.environment=sky;scene.environmentIntensity=.22;
 camera=new T.OrthographicCamera(-1,1,1,-1,50,5100);
 const hemi=new T.HemisphereLight(0xebf4ff,0xd4c7af,1.62);
 sun=new T.DirectionalLight(0xffedcd,2.31);sun.position.set(-780,1120,525);sun.target.position.set(-75,0,-10);
 sun.castShadow=true;sun.shadow.mapSize.set(small?2048:4096,small?2048:4096);
 Object.assign(sun.shadow.camera,{left:-856,right:856,top:850,bottom:-850,near:100,far:3000});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.22;sun.shadow.bias=-.000065;
 scene.add(hemi,sun,sun.target,new T.AmbientLight(0xfafcff,.19));
 district=createDistrict();motor=createMotor(D);walkers=createWalkers(D,small);trams=createTrams(tramSlots(motor));boats=createBoats();fallout=createPrecipitation(small);
 scene.add(district.root,motor,walkers,trams.group,boats.group,fallout.group);reflection=createReflections(scene,district,renderer);
 scene.add(skies.context);
 lens=createLens(renderer);
 studio=showroom({renderer,district,environment:sky,renderFrame:(s,c)=>{
  // The model on the studio floor stays dry.
  const {x,y}=wx;wx.x=wx.y=0;try{lens.draw(s,c,flags,small,true)}finally{wx.x=x;wx.y=y}
 },requestDraw:invalidate,download,back:id=>{if(id)select(id,true)}});
 cycle=createLightCycle({scene,renderer,hemi,sun,studio,district,D});
 applySurfaces(district,scene);
 stores=createStores({scene,district,D,flags,renderer});
 hall=createHall({renderer,flags,small:()=>small,atmosphere:skies.context.getObjectByName('Atmosphere'),blocked:()=>district.models.get(MALL)?.override});
 walk=createWalk({stores,mall:hall,scene,renderer,relight:()=>relight(),sun,flags,icon,invalidate,drawView,
   enter:()=>{aloft?.close();if(studio.active)studio.close();anim=null;mode(false);closeMenus();deselect();$('help').hidden=true;},
   leave:()=>{guide?.reset();updateLayers();resize()}
 });
 city=createCity({scene,district,skies,invalidate});
 aloft=createAloft({city,renderer,skies,scene,district,D,flags,icon,drawView,invalidate,relight:()=>relight(),toast,small:()=>small,ratio:()=>dpr,
   enter:()=>{if(walk.active)walk.close();if(studio.active)studio.close();anim=null;mode(false);closeMenus();deselect();stores.clear();$('help').hidden=true},
   leave:()=>{updateLayers();resize()}
 });
 guide=createGuide({walk,stores,hall,scene,directory,D,flags,icon,toast,invalidate,live,
  available:p=>!district.models.get(p.bid)?.override,openDeck:()=>jump('deck'),lighting,
  setLayer:(k,v)=>{flags[k]=v;if(k==='summer'&&v&&air.weather==='snow')air.weather='clear';updateLayers()},
  before:()=>{closeMenus();photo?.hide();skyPanel?.hide();scenes.hide();directory.hide();$('help').hidden=true;if(studio?.active)studio.close()}});
 sound=createSound({motor,trams,boats,shore:shoreline.points});
 skyPanel=createSkyPanel({icon,flags,setTime,setWeather,sound,closeMenus,toast,setMotion:v=>{flags.motion=v;updateLayers()}});
 photo=createPhoto({flags,renderer,walk:eyes,studio,render,stamp:()=>clock(air.hour).replace(':','-')+(air.weather==='clear'?'':'_'+air.weather),updateLayers,toast,invalidate,closeMenus});
 await Promise.all([readyPaving(),readyRetail(),readySurfaces()]);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ground();if(studio.active)studio.close();mode(true);toast('Временно включён план района')});
 canvas.addEventListener('webglcontextrestored',()=>{updateLayers();mode(false)});
}
function home(){
 if(inPlan)return ratio<1?{x:-42,z:0,angle:-30*rad,span:Math.max(1640,820/ratio),pitch:Math.PI/2,lift:0}:{x:-45,z:-18,angle:-120*rad,span:Math.max(1010,1510/ratio),pitch:Math.PI/2,lift:0};
 return ratio<1?{x:10,z:8,angle:-30*rad,span:Math.max(1280,694/ratio),pitch:1.04,lift:12}:{x:-88,z:-23,angle:-119*rad,span:Math.max(725,1460/ratio),pitch:.678,lift:16}
}
function resize(first=false){
 let before=small;small=mobile();width=view.clientWidth;height=view.clientHeight;ratio=width/height;dpr=Math.min(window.devicePixelRatio||1,small?1.68:2,Math.max(1,Math.sqrt(2950000/(width*height))));
 if(renderer){if(aloft?.active)aloft.resized();else renderer.setPixelRatio(dpr);renderer.setSize(width,height,false)}
 plan.width=Math.ceil(width*dpr);plan.height=Math.ceil(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 if(first||before!==small||tourKey==='home'){anim=null;Object.assign(cam,home());activeTour('home');if(selected&&!first){activeTour(selected);focus(records.get(selected),0)}}
 invalidate()
}
function project(x,z,h=0){
 const s=Math.sin(cam.angle),c=Math.cos(cam.angle),k=height/cam.span,dx=x-cam.x,dz=z-cam.z;
 return [width*.5+k*(c*dx-s*dz),height*.5+k*(Math.sin(cam.pitch)*(s*dx+c*dz)-Math.cos(cam.pitch)*(h-cam.lift))]
}
function unproject(x,y){
 let sx=(x-width*.5)*cam.span/height,sy=((y-height*.5)*cam.span/height-Math.cos(cam.pitch)*cam.lift)/Math.sin(cam.pitch),s=Math.sin(cam.angle),c=Math.cos(cam.angle);
 return [cam.x+c*sx+s*sy,cam.z-s*sx+c*sy]
}
function updateCamera(){
 let {span,angle,pitch,x,z,lift}=cam;
 Object.assign(camera,{top:span/2,bottom:-span/2,left:-span*ratio/2,right:span*ratio/2});camera.updateProjectionMatrix();
 camera.position.set(x+2400*Math.sin(angle)*Math.cos(pitch),lift+2400*Math.sin(pitch),z+2400*Math.cos(angle)*Math.cos(pitch));
 camera.lookAt(x,lift,z);camera.updateMatrixWorld()
}
function noise(cam,walking){
 if(sound.on){const p=cam.position,e=cam.matrixWorld.elements,fly=aloft.active;sound.update({rotor:fly?aloft.rotor:0,eye:{x:p.x,y:p.y,z:p.z,boat:walking&&!fly&&walk.boat},dir:walking?{x:-e[8],z:-e[10]}:{x:-e[8]-e[4],z:-e[10]-e[6]},walking,inside:walking?(fly?aloft.within:walk.within):null,mall:walking&&walk.hall?hall.riding?'ride':'walk':null,span:cam.top-cam.bottom,active:true})}
}
function drawView(cam,walking,moving){
 city.show(aloft.active?'air':!walking&&flags.city&&cityReady?'map':null,small);
 const now=performance.now()*.001,fly=aloft.active,within=fly?aloft.within:walk.within;
 const dt=previousT&&!document.hidden?clamp(now-previousT,0,.18):0;
 if(flags.motion)lifeT+=dt;
 previousT=now;
 if(drift(dt,!flags.motion))relight(true,true);
 if(skyPanel.running&&dt){air.hour+=dt*.34;if(air.hour>=24)air.hour=5;relight(true)}
 wx.z=lifeT%600;skies.tick(lifeT);
 if(walking&&!fly)guide.frame(cam,lifeT,dt);
 if(walking&&walk.hall){noise(cam,true);hall.draw(lens,cam,lifeT);return}
 if(fly)aloft.deck.update(cam,lifeT,flags.people);
 updateTrees(district.trees,cam,walking);
 updateMotor(motor,lifeT,air.headlights,cam);
 updateWalkers(walkers,lifeT,cam,walking);trams.update(lifeT,cam,walking);boats.update(lifeT);
 fallout.update(cam,walking,lifeT,within,renderer.domElement.height);
 noise(cam,walking);
 // Still assets stay available to the glTF exporter in their standard poses.
 const cars=district.traffic.visible,falling=fallout.group.visible;
 try{
  district.traffic.visible=false;
  fallout.group.visible=false;
  reflection(cam,{air,small,moving,walking,time:lifeT,boats:flags.motion&&flags.boats});
  fallout.group.visible=falling;
  lens.draw(scene,cam,flags,small,!!(walking&&(within||cam.position.y>60)));
 }finally{district.traffic.visible=cars;fallout.group.visible=falling}
 if(!walking&&flags.motion&&!moving&&!document.hidden&&(flags.traffic||flags.people||flags.boats||falling))
  tickTimer=setTimeout(invalidate,falling?(small?70:42):cam.top-cam.bottom<370?47:115)
}
function render(){
 clearTimeout(tickTimer);
 if(aloft?.active){canvas.hidden=false;plan.hidden=true;aloft.draw();return}
 if(walk?.active){canvas.hidden=false;plan.hidden=true;walk.draw();return}
 if(sound?.on&&(inPlan||studio?.active))sound.update({eye:cam,dir:{x:1,z:0},active:false});
 if(studio?.active){canvas.hidden=false;plan.hidden=true;studio.draw();return}
 plan.hidden=!inPlan;canvas.hidden=inPlan;
 if(inPlan)renderPlan(ctx,D,live(),{width,height,...cam},flags,selected);
 else{updateCamera();drawView(camera,false,!!anim||!!pointers.size)}
 $('needle').style.transform='rotate('+cam.angle+'rad)';
 let unit=cam.span/height,m=[1,2,5,10,20,25,50,100,200,250,500,1000].filter(x=>x/unit<=(small?61:97)).pop()||1;
 $('scale').firstElementChild.textContent=m+' м';$('scale').lastElementChild.style.width=(m/unit)+'px';
 updateLabels();
}
function invalidate(){
 dirty=true;
 if(frame===null)frame=requestAnimationFrame(loop)
}
function loop(t){
 frame=null;
 if(anim){
  let r=clamp((t-anim.start)/anim.duration,0,1),v=r*r*(3-2*r);
  for(let k in cam)cam[k]=anim.from[k]+(anim.to[k]-anim.from[k])*v;
  if(r>=1)anim=null;
  dirty=true
 }
 if(dirty){dirty=false;render()}
 if(anim)invalidate()
}
function fly(dest,ms=600){
 let to={...cam,...dest};to.angle=cam.angle+Math.atan2(Math.sin(to.angle-cam.angle),Math.cos(to.angle-cam.angle));
 if(inPlan){to.pitch=Math.PI/2;to.lift=0}
 if(ms===0||matchMedia('(prefers-reduced-motion: reduce)').matches){Object.assign(cam,to);anim=null}
 else anim={from:{...cam},to,start:performance.now(),duration:ms};
 invalidate()
}
function viewModeControls(){
 $('plan').classList.toggle('active',inPlan);$('three').classList.toggle('active',!inPlan);$('three').disabled=!district;
 $('photoMap').hidden=$('lightMap').hidden=inPlan||!district;document.body.classList.toggle('dusk',!!district&&!inPlan&&flags.dusk);
 $('exportQuay').disabled=$('exportAll').disabled=$('exportFirst').disabled=$('exportSecond').disabled=!district;$('f-sites').disabled=inPlan;
}
function mode(p){
 if(p===inPlan)return;
 closeMenus();const unchanged=tourKey==='home';anim=null;
 if(p){view3D={...cam};inPlan=true;cam.pitch=Math.PI/2;cam.lift=0}
 else if(district){inPlan=false;cam.pitch=view3D?.pitch||.76;cam.lift=selected?records.get(selected).height*.37:0}
 if(unchanged)Object.assign(cam,home());else if(selected)focus(records.get(selected),0);
 viewModeControls();invalidate()
}
const titles={summer:'Летние террасы',brands:'Оформление Maxi по образцу',labels:'Названия',planMarks:'Бренды по плану ТЦ',infill:'Условные витрины',minimap:'Мини-карта в прогулке',people:'Прохожие',tram:'Трамвай',boats:'Лодки на Саве',motion:'Движение',shops:'Витрины и кафе',film:'Фоторежим',trees:'Озеленение',traffic:'Машины',sites:'Условные стройплощадки',context:'Окружающая застройка',city:'Белград вокруг района',shadows:'Тени',projects:'Dolce, Bella и Bonaca',bridge:'Старый мост до демонтажа'};
// Gallery views and links keep the light they were composed for.
function lighting(v=!flags.dusk){
 if(!cycle)return;
 const snowed=air.weather==='snow';
 air.weather='clear';drift(0,true);skyPanel.run(false);air.hour=v===true?presets.dusk:presets[v]??presets.day;
 snowed?updateLayers():relight()
}
function setTime(h,coarse=false){air.hour=clamp(+h||0,5,24);relight(coarse)}
function setWeather(kind){
 if(!cycle||!kinds[kind])return;
 air.weather=kind;if(!flags.motion)drift(0,true);updateLayers()
}
// Everything that depends on the hour or the weather, and nothing heavier.
// coarse: a slider or a time lapse is moving. steady: the sun stays put.
function relight(coarse=false,steady=false){
 if(!cycle)return;
 setHour(air.hour);flags.dusk=air.dusk>.5;flags.amber=!flags.dusk&&air.gold>.7;
 const now=performance.now(),fine=!coarse||now-probeAt>(small?900:380);if(fine)probeAt=now;
 cycle.set(air,false);setRetailLight(district.retail,air.dusk);setBalconyLight(air.dusk);setQuayLight(district.quay,air.quay);setSurfaceLight(air.dusk);
 skies.set(scene,studio.scene,air,eyes.active,!fine);
 if(!steady&&(!coarse||now-shadowAt>(small?320:130))){shadowAt=now;renderer.shadowMap.needsUpdate=true}
 reflection.invalidate();clearTimeout(settle);if(coarse)settle=setTimeout(relight,240);
 document.body.classList.toggle('dusk',flags.dusk&&!inPlan);skyPanel?.refresh();invalidate()
}
function updateLayers(){
 for(let [key,on] of Object.entries(flags))if($('f-'+key))$('f-'+key).checked=on;
 if(district){
  for(let key of ['trees','traffic','context','projects','bridge'])district[key].visible=flags[key];
  district.construction.visible=flags.sites;district.court.visible=district.gardens.visible=flags.trees;
  motor.visible=flags.traffic;trams.group.visible=flags.tram;boats.group.visible=flags.boats;walkers.visible=flags.people;district.retail.visible=flags.shops;
  // Terraces are packed away for the snow.
  const summer=flags.summer&&air.weather!=='snow';
  updateRetail(district.retail,district,flags.planMarks,summer,flags.brands,flags.infill);$('sunSeason').setAttribute('aria-pressed',String(summer&&flags.shops));
  district.construction.getObjectByName('plot19').visible=!flags.projects;
  sun.castShadow=flags.shadows;relight()
 }
 if(selected&&!visible(records.get(selected)))deselect();
 invalidate()
}
function makeLayers(){
 for(let [k,s] of Object.entries(titles)){
  const label=document.createElement('label');label.textContent=s;
  const input=document.createElement('input');input.type='checkbox';input.id='f-'+k;input.checked=flags[k];
  input.onchange=()=>{flags[k]=input.checked;updateLayers()};
  label.append(input);$('toggles').append(label)
 }
 updateLayers();viewModeControls()
}
let tags=[];
const prio=[tower,mall,station,'w609544187','w609544186','w777469775','w1507560700','w1507560693',...second,'w1284485026','w971199268','w769134711','w1089718596'];
function makeLabels(){
 let extra=[
 {id:'park',name:'Савский парк',xy:[132,79],height:3},
 {id:'sava',name:'С а в а',xy:[-434,10],height:-2},
 {id:'bridge',name:'Старый мост · до 2025',xy:[-161,-550],height:28},
 {id:'axis',name:'Место старого моста',xy:[-65,-539],height:1},
 {id:'prom',name:'Sava Promenada',xy:[-214,-83],height:2}];
 let nodes=[...prio.slice(0,3).map(k=>records.get(k)),...extra,...prio.slice(3).map(k=>records.get(k)),...all.filter(b=>!prio.includes(b.id)&&b.role!=='context')];
 for(let b of nodes){
  let el=document.createElement('button');el.className='tag';el.textContent=b.name;
  if(b.id===tower)el.classList.add('star');
  if(b.role==='proposed')el.classList.add('planned');
  if(b.id==='sava'){el.classList.add('geo');el.tabIndex=-1}
  el.onclick=()=>b.role?select(b.id,true):jump(b.id);
  $('labels').append(el);
  tags.push({el,b,w:el.offsetWidth,h:el.offsetHeight});el.hidden=true
 }
}
function updateLabels(){
 const blocked=[];
 for(let id of ['header','rail','opts','tour','detail','layers','gardensMenu']){
  let r=$(id).getBoundingClientRect();if(r.width)blocked.push([r.left-3,r.top-3,r.right+3,r.bottom+3])
 }
 pins.draw({width,height,cam,blocked,place,selected,inPlan});
 let k=height/cam.span;
 for(let {el,b,w,h} of (selected?[...tags].sort((a,b)=>(b.b.id===selected)-(a.b.id===selected)):tags)){
  let id=b.id,hero=[tower,mall,station,'park','sava','bridge','axis'].includes(id);
  if(tourKey.startsWith('garden') || (tourKey==='court'&&!['w1507560694','w1507560693','w1507560700'].includes(id)) || (tourKey==='river'&&!first.includes(id)) || (tourKey==='second'&&!second.slice(0,4).includes(id)) || (tourKey==='northline'&&!second.slice(4).includes(id)) || !flags.labels || !visible(b) || (selected && id!==selected && !hero && k<5) || (selected && id!==selected && k>=5) ||id==='axis'&&flags.bridge||id==='bridge'&&!flags.bridge||!hero&&selected!==id&&b.role!=='proposed'&&k<(prio.includes(id)?(small?.93:1.04):id==='prom'?1.5:2.08)){el.hidden=true;continue}
  let [x,y]=project(...b.xy,inPlan?0:b.height),X=x-w/2,Y=y-h-14;
  let gap=selected===id?2:hero?9:13;
  let hide=X<5||Y<6||X+w>width-5||Y+h>height-28||blocked.some(([a,c,d,e])=>d+gap>X&&a-gap<X+w&&e+gap>Y&&c-gap<y+3);
  el.hidden=hide;if(hide)continue;
  el.style.transform='translate('+Math.round(X)+'px,'+Math.round(Y)+'px)';el.classList.toggle('chosen',selected===id);
  blocked.push([X,Y,X+w,y+3])
 }
}
function activeTour(k){
 tourKey=k;const t=$('tour');
 for(const n of t.children){
  const active=n.dataset.key===k||n.dataset.key==='court'&&k.startsWith('garden');n.classList.toggle('active',active);
  if(active&&t.scrollWidth>t.clientWidth){
   const l=n.offsetLeft,r=l+n.offsetWidth;
   if(l<t.scrollLeft+9||r>t.scrollLeft+t.clientWidth-9)t.scrollLeft=l+n.offsetWidth/2-t.clientWidth/2;
  }
 }
}
function inspect(id=second[0]){
 ground();
 if(!studio){toast('Для просмотра фасадов нужен WebGL 2');return}
 if(inPlan)mode(false);
 anim=null;closeMenus();studio.open(id);invalidate()
}
function jump(key){
 if(key==='shops'){directory.show({scope:'inside'});return}
 if(key==='catalog'){directory.show();return}
 if(key==='home')pins.clear();
 if(key==='routes'){if(guide)guide.show();else toast('Для прогулки нужен WebGL 2');return}
 if(key==='gallery'){if(walk)scenes.open();return}
 if(key==='walk'||key==='sail'||key==='street'){if(walk)key==='street'?walk.visit(0):walk.open(4,key==='sail');else toast('Для прогулки нужен WebGL 2');return}
 ground();
 if(key==='deck'||key==='drone'){if(!aloft)toast('Для вида сверху нужен WebGL 2');else key==='deck'?aloft.openDeck():aloft.openDrone();return}
 if(key==='facades'){inspect(frontIDs.includes(selected)?selected:tourKey==='river'||tourKey==='court'?first[0]:tourKey==='northline'?second[5]:second[0]);return}
 closeMenus();deselect();activeTour(key);
 if(key==='home'){fly(home());return}
 const locations={
  gardenV:[54,-151,1,1.27,Math.max(89,86/ratio)/(ratio<1?1.53:1),4],
  gardenA:[30,4,0,.98,Math.max(82,94/ratio)/(ratio<1?1.53:1),3],
  gardenS:[78,-442,83,1.06,Math.max(66,72/ratio)/(ratio<1?1.53:1),3],
  second:[39,-92,59,.55,Math.max(252,392/ratio)/(ratio<1?1.53:1),37],
  northline:[74,-482,122,.68,Math.max(231,280/ratio)/(ratio<1?1.53:1),25],
  court:[-111,-109,-39,.72,88,10],river:[-143,-133,-118,.325,Math.max(334,635/ratio)/(ratio<1?1.53:1),54],park:[122,75,27,.85,359,9],prom:[-192,-91,-123,.48,342,17],
  axis:[-139,-540,-10,.68,356,6],bridge:[-159,-550,-8,.5,362,7],sava:[-315,-60,-122,.57,478,12]
 };
 if(records.has(key)){select(key,true);return}
 if(ratio<.94&&!inPlan){
  if(key==='second'){fly({x:38,z:-87,angle:.08,pitch:.94,span:Math.max(357,216/ratio),lift:30});return}
  if(key==='northline'){fly({x:79,z:-485,angle:-.27,pitch:.96,span:Math.max(311,177/ratio),lift:27});return}
  if(key==='river'){fly({x:-161,z:-128,angle:-.63,pitch:.92,span:Math.max(731,318/ratio),lift:42});return}
 }
 const [x,z,a,p,span,lift]=locations[key]||locations.river;
 fly({x,z,angle:inPlan?cam.angle:a*rad,pitch:p,span:key==='court'&&ratio<1?Math.max(145,103/ratio):span*(ratio<1?1.53:1),lift})
}
function mark(){
 if(!district)return;
 if(highlight){scene.remove(highlight);highlight.geometry.dispose();highlight.material.dispose();highlight=null}
 if(!selected)return;
 const b=records.get(selected),highlightBatch=new Batch();
 for(let r of b.foot)r.forEach((a,i)=>highlightBatch.strip(a,r[(i+1)%r.length],0,3.8,.22,0,0x06796f));
 highlight=highlightBatch.mesh(new T.MeshBasicMaterial({transparent:true,opacity:.92,vertexColors:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-4,polygonOffsetFactor:-1}));
 highlight.castShadow=highlight.receiveShadow=false;scene.add(highlight)
}
function deselect(){
 selected=null;place=null;panel.hidden=true;document.body.classList.remove('picked');mark();invalidate()
}
function focus(b,ms=680){
 let [x,z]=b.xy,key=b.id;
 let a=(key===station?39:key===mall?-137:key===tower?-113:key==='w609544187'?-105:key==='w609544186'?-146:key==='w1507560700'?-59:key==='w1507560693'?-58:second.includes(key)?[-131,53,-77,107,-165,145,-78][second.indexOf(key)]:-121)*rad,p=key===mall?.65:key===station?.42:key===tower?.36:.51;
 if(inPlan){a=cam.angle;p=Math.PI/2}
 let xs=b.foot[0].map(([x,z])=>x*Math.cos(a)-z*Math.sin(a)),ys=b.foot[0].map(([x,z])=>x*Math.sin(a)+z*Math.cos(a)),w=Math.max(...xs)-Math.min(...xs),d=Math.max(...ys)-Math.min(...ys);
 const span=Math.max(111,(inPlan?0:b.height*Math.cos(p))+d*Math.sin(p)+35,(w+35)/ratio)*(small?1.96:1.44);
 let lift=inPlan?0:b.height*.44;
 if(small&&height>610){
  let shift=span*.112/Math.sin(p);x+=Math.sin(a)*shift;z+=Math.cos(a)*shift
 }else{
  let shift=Math.min(.18*ratio,123/height)*span;x-=Math.cos(a)*shift;z+=Math.sin(a)*shift
 }
 fly({x,z,angle:a,pitch:p,span:clamp(span,73,2300),lift},ms)
}
function select(id,flyIn=false,rec=null){
 place=rec;
 const b=records.get(id);if(!b)return;
 closeMenus();
 if(b.role==='context'&&!flags.context){flags.context=true;updateLayers()}
 if(b.role==='proposed'&&!flags.projects){flags.projects=true;updateLayers()}
 selected=id;activeTour(id);document.body.classList.add('picked');drawCard(b);mark();
 if(flyIn)focus(b);
 invalidate()
}
function number(v){return v.toLocaleString('ru-RU',{maximumFractionDigits:1})}
function drawCard(b){
 const id=b.id,rec=district?.models.get(id),override=rec?.override,meta=rec?.slot.userData.override;
 const special=localModels.includes(id),planned=b.role==='proposed';
 const desc=notes[id]?.[0]||(planned?'Примерное положение по схеме застройщика. Габариты и высоту ещё нужно сверить.':b.kind==='bridge'?'Надземный переход между зданиями. На карте показана внешняя оболочка.':'Контур из OpenStreetMap. Архитектурные детали показаны условно.');
 const src=notes[id]?.[1]||b.url;
 const label=override?'Своя модель':planned?'Проектный корпус':special?'Индивидуальная модель':b.role==='bw'?'Belgrade Waterfront':b.role==='context'?'Окружение':'Городской объект';
 const estimate=!['SOM','OSM','BW'].includes(b.source),levelText=b.source==='BW'?'Уровней':id==='w651688611'?'Жилых этажей':b.kind==='bridge'?'Уровень':planned?'По проекту':b.parts.length?b.id===tower?'Этажей':'Этажей, макс.':'Этажей';
 let info=b.source==='BW'?'Проектная высота. В модели входной уровень и 23 жилых этажа.':b.source==='SOM'?'Высота и этажность по данным SOM.':b.source==='OSM'?'Высота и этажность из OpenStreetMap.':b.source==='levels'?'Высота рассчитана по этажности OSM.':b.source==='estimate'?'Высота и этажность оценочные.':planned?'Контур и высота приблизительные.':'Высота по модели, приблизительно.';
 if(id==='w651688611')info='Пять жилых этажей над низким основанием. Высота оценочная.';
 if(['w1507560693','w1507560700'].includes(id))info='26 уровней с учётом входного этажа и пентхауса. Высота расчётная. Фасады показаны по материалам проекта.';
 panel.innerHTML='<div class="row kicker">'+label+'<button class="icon" aria-label="Закрыть" id="closeCard">'+icon('close')+'</button></div><h2>'+esc(b.name)+'</h2>'+
 (b.address&&b.address!==b.name?'<div class="sub">'+esc(b.address)+'</div>':'')+
 (place?'<button id="placeCard"><span>'+esc(place.name)+'<small>'+esc(place.detail||place.category)+(place.floor!=null?' · Этаж '+esc(place.floor):'')+'</small></span>'+icon('next')+'</button>':'')+
 (id===tower&&aloft&&!override?'<button id="goUp" class="secondary">'+icon('tower')+'Подняться на смотровую</button>':'')+
 (id===MALL&&walk&&!override?'<button id="goInside" class="secondary">'+icon('door')+'Войти внутрь</button>':'')+
 (directory.byBid.has(id)?'<button id="inHouse" class="secondary">'+icon('store')+'Места в здании · '+directory.byBid.get(id).length+'</button>':'')+
 '<div class="stats"><div><strong>'+(estimate?'≈ ':'')+number(b.height)+' м</strong><span>Высота</span></div><div><strong>'+(!b.mapped&&!planned?'≈ ':'')+b.levels+'</strong><span>'+levelText+'</span></div></div>'+
 '<p>'+esc(desc)+'</p><div class="fine">'+info+(b.status?' В OSM отмечены строительные работы.':'')+'</div>'+
 '<div class="links">'+(src?'<a href="'+esc(src)+'" target="_blank" rel="noopener">Источник</a>':'')+(!planned?'<a href="https://www.openstreetmap.org/'+(id[0]==='n'?'node':'way')+'/'+id.slice(1)+'" target="_blank" rel="noopener">OSM ↗</a>':'')+'</div>'+
 '<div class="actions"><button id="focus" class="primary">'+icon('target')+'К зданию</button><button id="oneGLB" class="icon" title="Скачать модель GLB" aria-label="Скачать модель GLB">'+icon('download')+'</button></div>'+
 (district&&frontIDs.includes(id)?'<button id="inspect" class="secondary">'+icon('house')+'Смотреть фасады</button>':'')+
 (district?'<div class="replace"><button id="replace">'+icon('upload')+'Заменить моделью GLB</button>'+(override?'<div class="adjust">'+[['yaw','Угол, °'],['scale','Масштаб'],['dx','Восток, м'],['dz','Юг, м'],['dy','Вверх, м']].map(([k,l])=>'<label>'+l+'<input type="number" step="'+(k==='scale'?.01:1)+'" value="'+meta[k]+'" id="param-'+k+'"></label>').join('')+'<button id="keep" class="secondary">Сохранить карту HTML</button><button id="restore">Вернуть исходную модель</button></div>':'')+'</div>':'');
 if($('goUp'))$('goUp').onclick=()=>aloft.openDeck();
 if($('goInside'))$('goInside').onclick=()=>walk.enterMall();
 if($('inHouse'))$('inHouse').onclick=()=>directory.show({bid:id});
 if($('placeCard'))$('placeCard').onclick=()=>directory.show({id:place.id});
 panel.hidden=false;panel.scrollTop=0;$('closeCard').onclick=deselect;$('focus').onclick=()=>focus(b);
 $('oneGLB').disabled=!district;$('oneGLB').onclick=()=>download(id);
 if(!district)return;
 if($('inspect'))$('inspect').onclick=()=>inspect(id);
 $('replace').onclick=()=>{$('file').value='';$('file').click()};
 if(override){
  $('keep').onclick=saveMap;
  $('restore').onclick=()=>{modelFiles.delete(id);district.resetModel(id);drawCard(b);updateLayers()};
  for(let k of Object.keys(meta))$('param-'+k).oninput=e=>{
   let n=e.target.valueAsNumber;if(!Number.isFinite(n)||k==='scale'&&n<=0)return;meta[k]=n;
   override.position.set(meta.dx,meta.dy,meta.dz);override.scale.setScalar(meta.scale);override.rotation.y=meta.yaw*rad;renderer.shadowMap.needsUpdate=true;invalidate()
  }
 }
}
async function download(id=null){
 if(!district)return;
 const el=id==='Promenade'?$('exportQuay'):id==='First_Line'?$('exportFirst'):id==='Second_Line'?$('exportSecond'):id?(studio?.active?$('studioGLB'):$('oneGLB')):$('exportAll');el.disabled=true;toast('Собираю модель GLB…',60000);
 try{
  const ab=await district.exportGLB(id),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ab],{type:'model/gltf-binary'}));a.download=(id||'Belgrade_Waterfront')+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);toast('Модель готова')
 }catch(e){console.error(e);toast('Не удалось собрать GLB. Попробуйте экспорт одного дома.')}finally{el.disabled=false}
}
function saveMap(){
 try{
  const models={};
  if(district)for(let [id,bytes] of modelFiles){
   let d=new Uint8Array(bytes),bits=[];
   for(let i=0;i<d.length;i+=24576)bits.push(btoa(String.fromCharCode(...d.subarray(i,i+24576))));
   models[id]={data:bits.join(''),adjust:district.models.get(id).slot.userData.override}
  }
  const state=JSON.stringify({layers:flags,sky:{hour:air.hour,weather:air.weather},models:district?models:customState.models}).replaceAll('<','\\u003c');
  const html=pristine.replace('id="custom-state">{}',()=>'id="custom-state">'+state);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));a.download='BW_Custom.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);toast('Карта сохранена с настройками слоёв и моделями')
 }catch(e){console.error(e);toast('Не удалось сохранить карту. Попробуйте уменьшить размер моделей.')}
}
$('saveMap').onclick=saveMap;
async function restoreModels(){
 if(!district)return;
 for(let [id,model] of Object.entries(customState.models||{})){
  try{
   const bytes=Uint8Array.from(atob(model.data),c=>c.charCodeAt(0)).buffer;
   await district.loadGLB(id,bytes,{center:true,...model.adjust});
   modelFiles.set(id,bytes)
  }catch(e){console.error(e);toast('Не удалось открыть встроенную модель '+id)}
 }
}
$('file').onchange=async e=>{
 const file=e.target.files[0],id=selected;if(!file||!id)return;
 try{
  const bytes=await file.arrayBuffer();
  await district.loadGLB(id,bytes,{center:true});modelFiles.set(id,bytes);
  if(selected===id){drawCard(records.get(id));panel.scrollTop=panel.scrollHeight}
  toast('Модель заменена. Сохраните карту в новый HTML, чтобы оставить изменения.');updateLayers()
 }catch(err){console.error(err);toast('Нужен самодостаточный GLB 2.0 без сжатия и внешних файлов.')}
};
function match(s){
 return String(s).toLowerCase().replace(/симфони(?:йа|я|ја|а)/g,'simfonija').replace(/15а/g,'15a').replace(/магноли(?:я|ја|а)/g,'magnolia').replace(/парк[ -]?в(?:ь?ю|и[уе])/g,'parkview').replace(/виста/g,'vista').replace(/арк[аэ]ди(?:я|ја|а)/g,'arcadia').replace(/аврора/g,'aurora').replace(/бв|bw|белград|beograd/g,'').replace(/кула|kula/g,'kula').replace(/ривьера/g,'riviera').replace(/перла/g,'perla').replace(/террасес|террасы/g,'terraces').replace(/резиденс(?:ес|из)?/g,'residences').replace(/аурора/g,'aurora').replace(/аква/g,'aqua').replace(/акардия|аркадия/g,'arcadia').replace(/виста/g,'vista').replace(/симфония/g,'simfonija').replace(/галерия|галерея|галерија/g,'galerija').replace(/вокзал|stanica|station/g,'вокзал').replace(/[\s.•'’()-]/g,'')
}
function results(){
 const q=match($('query').value);const found=q?directory.search($('query').value):[];
 const list=all.filter(b=>!q?b.role!=='context':match([b.name,b.address,b.id].join(' ')).includes(q)).sort((a,b)=>(prio.includes(b.id)-prio.includes(a.id))||a.name.localeCompare(b.name));
 $('results').innerHTML=list.length?list.map(b=>'<button class="result" data-id="'+b.id+'">'+icon('house')+'<div><strong>'+esc(b.name)+'</strong><small>'+esc(b.role==='proposed'?'Проект':b.address||b.id)+'</small></div></button>').join(''):'<div class="empty fine">Совпадений нет</div>';
 if(found.length){
  const show=found.slice(0,list.length?4:9).map(p=>'<button class="result" data-pid="'+esc(p.id)+'">'+icon('store')+'<div><strong>'+esc(p.name)+'</strong><small>'+esc(p.building)+' · '+esc(p.category)+'</small></div></button>').join('');
  const more='<button class="result" data-catalog="yes">'+icon('next')+'Открыть в каталоге · '+found.length+'</button>';
  $('results').innerHTML=show+more+(list.length?$('results').innerHTML:'')
 }
 $('results').hidden=false;$('results').scrollTop=0;$('gardensMenu').hidden=$('layers').hidden=true;invalidate()
}
function closeMenus(){$('gardensMenu').hidden=$('layers').hidden=$('results').hidden=true;$('query').blur();$('query').value='';invalidate()}
$('query').oninput=results;$('query').onfocus=results;$('openList').onclick=()=>$('results').hidden?results():closeMenus();
$('results').onclick=e=>{let b=e.target.closest('button');if(b?.dataset.pid)directory.show({id:b.dataset.pid});else if(b?.dataset.catalog)directory.show({query:$('query').value});else if(b)select(b.dataset.id,true)};
$('query').onkeydown=e=>{if(e.key==='Enter')$('results').querySelector('button')?.click()};
$('showLayers').onclick=()=>{let open=$('layers').hidden;closeMenus();$('layers').hidden=!open;invalidate()};
$('closeLayers').onclick=closeMenus;
$('info').onclick=()=>{closeMenus();$('help').hidden=false};$('closeInfo').onclick=()=>$('help').hidden=true;
$('help').onclick=e=>{if(e.target===$('help'))$('help').hidden=true};
$('exportQuay').onclick=()=>download('Promenade');
$('exportAll').onclick=()=>download();
$('exportFirst').onclick=()=>download('First_Line');
$('exportSecond').onclick=()=>download('Second_Line');
$('three').onclick=()=>mode(false);$('plan').onclick=()=>mode(true);
$('north').onclick=()=>{activeTour('');fly({angle:0},410)};
$('fit').onclick=()=>jump('home');
for(let [id,m] of [['plus',.67],['minus',1.48]])$(id).onclick=()=>{activeTour('');fly({span:clamp(cam.span*m,48,2600)},270)};
for(let [id,m] of [['left',-1],['right',1]])$(id).onclick=()=>{activeTour('');fly({angle:cam.angle+m*rad*30},340)};
const yardsMenu=$('gardensMenu');
$('hideYards').onclick=closeMenus;
for(const btn of yardsMenu.querySelectorAll('[data-yard]'))btn.onclick=()=>{
 if(!flags.trees){flags.trees=true;updateLayers()}
 if(inPlan&&district)mode(false);
 jump(btn.dataset.yard)
};
function yards(){
 const open=yardsMenu.hidden;closeMenus();yardsMenu.hidden=!open;
 for(const btn of yardsMenu.querySelectorAll('[data-yard]'))btn.classList.toggle('active',tourKey===btn.dataset.yard);
 invalidate()
}
for(let [key,name] of [['home','Весь район'],['catalog','Каталог'],['routes','Куда?'],['shops','Внутрь'],['gallery','Ракурсы'],['walk','Прогулка'],['sail','С реки'],['street','Улицы'],['deck','Смотровая'],['drone','Дрон'],['facades','Фасады'],['second','Вторая линия'],['northline','Север'],['river','Набережная'],['court','Дворы'],[tower,'Kula'],['park','Парк'],[mall,'Galerija'],[station,'Вокзал']]){
 const b=document.createElement('button');b.innerHTML=(key==='routes'?icon('route'):key==='shops'?icon('door'):key==='catalog'?icon('store'):key==='home'?icon('map'):key==='walk'?icon('walk'):key==='deck'?icon('tower'):key==='drone'?icon('drone'):key==='facades'?icon('house'):'')+name;b.dataset.key=key;b.onclick=key==='court'?yards:()=>jump(key);$('tour').append(b)
}
function hit(x,y){
 if(inPlan){
  const [X,Z]=unproject(x,y);
  const test=r=>{let inside=false;r.forEach(([a,b],i)=>{let [c,d]=r[(i+1)%r.length];if((b>Z)!=(d>Z)&&X<(c-a)*(Z-b)/(d-b)+a)inside=!inside});return inside};
  return live().find(b=>test(b.foot[0])&&!b.foot.slice(1).some(test))?.id
 }
 ray.setFromCamera({x:x/width*2-1,y:1-y/height*2},camera);
 const hits=ray.intersectObjects([district.built,...(flags.context?[district.context]:[]),...(flags.projects?[district.projects]:[])],true);
 if(!hits.length)return;
 let obj=hits[0].object;while(obj&&!obj.userData.id)obj=obj.parent;return obj?.userData.id
}
function constrain(){cam.x=clamp(cam.x,-825,590);cam.z=clamp(cam.z,-723,750);cam.span=clamp(cam.span,47,2600)}
function zoomAt(x,y,f,a=0,X=x,Y=y){
 let pre=unproject(x,y);cam.span=clamp(cam.span*f,47,2600);cam.angle+=a;let post=unproject(X,Y);
 cam.x+=pre[0]-post[0];cam.z+=pre[1]-post[1];constrain();invalidate()
}
const pointers=new Map();let moved=false,origin,rotate;
view.oncontextmenu=e=>e.preventDefault();view.onpointerdown=e=>{
 closeMenus();anim=null;view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);origin=[e.clientX,e.clientY];moved=pointers.size>1;rotate=e.button!==0||e.shiftKey
};
const metrics=()=>{const [[x,y],[a,b]]=pointers.values();return [(x+a)*.5,(y+b)*.5,Math.hypot(x-a,y-b),Math.atan2(y-b,x-a)]};
view.onpointermove=e=>{
 const last=pointers.get(e.pointerId);if(!last)return;
 const x=e.clientX,y=e.clientY;if(Math.hypot(x-origin[0],y-origin[1])>4)moved=true;
 if(!moved)return;activeTour('');
 if(pointers.size===2){
  let [X,Y,d,a]=metrics();pointers.set(e.pointerId,[x,y]);let [u,v,D,A]=metrics();
  zoomAt(X,Y,Math.max(d,2)/Math.max(D,2),A-a,u,v)
 }else{
  if(rotate){
   cam.angle-=(x-last[0])*.008;if(!inPlan)cam.pitch=clamp(cam.pitch+(y-last[1])*.006,.15,1.53);invalidate()
  }else zoomAt(...last,1,0,x,y);
  pointers.set(e.pointerId,[x,y])
 }
};
view.onpointerup=e=>{
 if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);
 invalidate();if(!moved&&!rotate){const id=hit(e.clientX,e.clientY);id?select(id):deselect()}
};
view.onpointercancel=e=>pointers.delete(e.pointerId);
view.addEventListener('wheel',e=>{e.preventDefault();anim=null;activeTour('');zoomAt(e.clientX,e.clientY,Math.exp(clamp(e.deltaY*(e.deltaMode===1?.036:.0014),-.49,.49)))},{passive:false});
window.addEventListener('keydown',e=>{
 if(directory.active||guide?.active)return;
 if(skyPanel?.active&&e.key==='Escape'){skyPanel.hide();e.preventDefault();return}
 if(e.target.id==='skyHour')return;
 if(photo?.active&&e.key==='Escape'){photo.hide();e.preventDefault();return}
 if(aloft?.active){aloft.key(e);return}if(walk?.active){walk.key(e);return}if(studio?.active){studio.key(e);return}if(e.key==='Escape'){if(!$('help').hidden)$('help').hidden=true;else if(!yardsMenu.hidden)closeMenus();else if(!$('layers').hidden||!$('results').hidden)closeMenus();else deselect();return}
 if(e.target.tagName==='INPUT'||!$('help').hidden)return;
 const id={'+':'plus','=':'plus','-':'minus',ArrowLeft:'left',ArrowRight:'right',Home:'fit'}[e.key];if(id){e.preventDefault();$(id).click()}
});
window.addEventListener('resize',()=>{
 resize();
 if(!selected&&!eyes.active&&!studio?.active&&pins.scope)pins.show(pins.scope)
});
const directory=createPlaces({icon,before:()=>{closeMenus();photo?.hide();skyPanel?.hide();scenes.hide();$('help').hidden=true;if(walk?.playing)walk.play(false);aloft?.setCruise(false)},
 onMap:p=>{ground();if(studio?.active)studio.close();select(p.bid,true,p)},
 onGuide:p=>guide.toPlace(p),
 canWalk:p=>!!walk&&!district?.models.get(p.bid)?.override,
 canEnter:p=>!!walk&&(byPlace.has(p.id)||inMall.has(p.id))&&!district?.models.get(p.bid)?.override,
 onEnter:(p,inside=true)=>{
  if(walk&&inMall.has(p.id)){
   if(studio?.active)studio.close();walk.enterPlace(p.id);toast('Помещение и этаж по плану Galerija. Обстановка условная.',4200);return
  }
  const r=byPlace.get(p.id);if(!walk||!r)return;
  flags.shops=true;if(r.guess)flags.infill=true;if(records.get(p.bid)?.role==='context')flags.context=true;
  if(studio?.active)studio.close();updateLayers();walk.enterRoom(r,inside);
  toast(r.guess?'Витрина и обстановка условные. В источниках указано только здание.':'Обстановка внутри условная.',4200)
 },
 onWalk:(p,summer=false)=>{if(!walk)return;flags.shops=true;
 if(summer){flags.summer=true;if(air.weather==='snow')air.weather='clear'}
 if(!summer&&p.accuracy==='plan')flags.planMarks=true;
 if(p.accuracy==='location'&&/^maxi/i.test(p.name))flags.brands=true;
 if(records.get(p.bid)?.role==='context')flags.context=true;
 updateLayers();walk.visit(summer?p.terrace.view:p.view);
 if(p.accuracy==='location'&&!summer)toast(/^maxi/i.test(p.name)?'Примерный фасад · оформление по образцу сети':'Примерное расположение',3200);
 if(!summer&&p.accuracy==='plan')toast('Положение по плану Galerija. Наружное оформление условно.',3800)}
});
const pins=pointsUI({directory,project,records,visible,flags,changed:(subset,scope)=>{
 if(width!==view.clientWidth||height!==view.clientHeight)resize();
 closeMenus();deselect();activeTour('home');
 if(!scope){fly(home(),320);return}
 // Frame the entire selection between the toolbars, including outlying addresses.
 if(subset.some(p=>records.get(p.bid)?.role==='context')&&!flags.context){flags.context=true;updateLayers()}
 const portrait=ratio<1,angle=(portrait?-43:-119)*rad,pitch=inPlan?Math.PI/2:(portrait?1.18:.87);
 const c=Math.cos(angle),s=Math.sin(angle),sn=Math.sin(pitch);
 const pts=subset.map(p=>{const [x,z]=storeXY(p);return [x*c-z*s,(x*s+z*c)*sn]});
 const a=Math.min(...pts.map(p=>p[0])),b=Math.max(...pts.map(p=>p[0]));
 const d=Math.min(...pts.map(p=>p[1])),e=Math.max(...pts.map(p=>p[1]));
 const wide=width>760&&height>560,L=wide?Math.min(374,width*.45):Math.min(71,width*.18),R=wide?145:Math.min(99,width*.25);
 const T=height<=610?184:wide?80:width<356?230:240,B=height>610?98:94;
 const unit=Math.max((b-a)/Math.max(108,width-L-R),(e-d)/Math.max(168,height-T-B));
 const X=(a+b)/2-(L-R)*unit/2,Z=((d+e)/2-(T-B)*unit/2)/sn;
 fly({angle,pitch,span:height*unit,lift:0,x:X*c+Z*s,z:Z*c-X*s},350)
}});
$('near').onclick=()=>{if(walk?.active)directory.show({near:walk.camera.position})};
$('sunSeason').onclick=()=>{
 if(air.weather==='snow'){air.weather='clear';flags.summer=true}else flags.summer=!(flags.shops&&flags.summer);
 flags.shops=true;updateLayers()
};
// Ray / façade hit testing in local metres for taps in street mode.
let tap=null;
$('look').addEventListener('pointerdown',e=>{tap=[e.clientX,e.clientY]});
$('look').addEventListener('pointerup',e=>{
 if(!tap||!walk?.active||!flags.shops||Math.hypot(tap[0]-e.clientX,tap[1]-e.clientY)>6)return;
 tap=null;ray.setFromCamera(new T.Vector2(e.clientX/width*2-1,1-e.clientY/height*2),walk.camera);
 const {origin:o,direction:d}=ray.ray;
 let nearest=null,best=44,unit=null;
 if(walk.within)return;
 if(walk.hall){const u=hall.hit(o,d);if(u?.place)directory.show({id:u.place.id});return}
 for(const r of rooms){
  if(!r.guess||!stores.available(r))continue;
  const nx=-r.s,nz=r.c,det=nx*d.x+nz*d.z;if(det>=-.05)continue;
  const t=((r.x-o.x)*nx+(r.z-o.z)*nz+r.depth+.1)/det;if(t<0||t>=best)continue;
  const a=(o.x+d.x*t-r.x)*r.c+(o.z+d.z*t-r.z)*r.s,y=o.y+t*d.y;
  if(a<0||a>r.w||y<0||y>r.height)continue;
  best=t;nearest=r.placeID||null;unit=r
 }
 for(const f of fronts){
  if(f.embedded&&f.accuracy==='location')continue;
  if(f.accuracy==='location'&&!flags.brands)continue;
  if((f.accuracy==='plan'&&!flags.planMarks)||district.models.get(f.bid)?.override)continue;
  const [x,z]=f.fromXZ,dx=f.toXZ[0]-x,dz=f.toXZ[1]-z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
  const det=nx*d.x+nz*d.z;if(det>=-.05)continue;
  const t=((x-o.x)*nx+(z-o.z)*nz+f.depth+.43)/det;if(t<0||t>=best)continue;
  const a=((o.x+d.x*t-x)*dx+(o.z+d.z*t-z)*dz)/len,y=o.y+t*d.y;
  if(a<0||a>len||y<(f.bottom??0)||y>f.height)continue;
  nearest=f.placeID;best=t;unit=null
 }
 if(flags.summer&&air.weather!=='snow'){
  const grp=district.retail.getObjectByName('Summer terraces');
  for(const item of grp.children){
   if(!item.visible)continue;
   const hit=ray.intersectObject(item,false)[0];
   if(hit&&hit.distance<best){nearest=item.userData.placeID;best=hit.distance;unit=null}
  }
 }
 if(nearest)directory.show({id:nearest});
 else if(unit)toast('Условный магазин. Настоящий арендатор этого помещения в источниках не найден.',4200)
});
// #air=deck and #air=drone open the views from above directly.
function aloftFromURL(){const to=new URLSearchParams(location.hash.slice(1)).get('air');if(aloft&&(to==='deck'||to==='drone'))jump(to)}
window.addEventListener('hashchange',aloftFromURL);
async function init(){
 small=mobile();await build();await restoreModels();makeLayers();resize(true);makeLabels();activeTour('home');render();$('loading').hidden=true;
 if(!renderer){for(const k of ['deck','drone','routes'])document.querySelector('[data-key='+k+']').hidden=true;document.querySelector('[data-key=gallery]').hidden=true;document.querySelector('[data-key=street]').hidden=true;document.querySelector('[data-key=walk]').hidden=true;document.querySelector('[data-key=sail]').hidden=true;document.querySelector('[data-key=facades]').hidden=true;document.querySelector('[data-key=court]').hidden=true}
 if(!renderer)toast('WebGL 2 недоступен. Открыт интерактивный план.',6000);
 window.BW={guide,aloft,stores,hall,directory,pins,scenes,photo,lens,walk,motor,walkers,get time(){return lifeT},setTime(t){lifeT=Math.max(0,+t||0);previousT=0;reflection.invalidate();invalidate()},studio,inspect,lighting,setHour:setTime,setWeather,relight,air,sky:skyPanel,sound,trams,boats,district,data:D,flags,fly,cam,jump,select,deselect,mode,updateLayers,project,render,renderer,scene,camera,ready:true};
 // The surroundings follow once the map itself is on screen.
 setTimeout(()=>{cityReady=true;invalidate()},700);
 scenes.fromURL();directory.fromURL();aloftFromURL();guide?.fromURL()
}
init().catch(e=>{console.error(e);$('loading').lastElementChild.textContent='Ошибка запуска. '+e.message})
