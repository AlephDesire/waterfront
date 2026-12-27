// The panel with the hour, the weather, sound and motion.
import {air,clock,part,presets} from './air.js';
const $=id=>document.getElementById(id);
export function createSkyPanel({icon,flags,setTime,setWeather,setMotion,sound,closeMenus,toast}){
 const panel=$('sky'),slider=$('skyHour');let running=false;
 function refresh(){
  const h=air.hour,name=part(h);
  if(document.activeElement!==slider||Math.abs(slider.value-h)>.06)slider.value=h;
  $('skyClock').textContent=clock(h);$('skyPart').textContent=name;slider.setAttribute('aria-valuetext',clock(h)+', '+name);
  for(const n of panel.querySelectorAll('[data-hour],[data-weather]')){
   const on=n.dataset.weather?n.dataset.weather===air.weather:Math.abs(presets[n.dataset.hour]-h)<.04;
   n.classList.toggle('active',on);n.setAttribute('aria-pressed',String(on))
  }
  $('skyMotion').checked=flags.motion;$('skySound').checked=sound.on;
  const key=air.weather==='rain'||air.weather==='snow'?air.weather:air.dusk>.5?'moon':'sun';
  for(const b of document.querySelectorAll('.lightMode'))if(b.dataset.now!==key){b.dataset.now=key;b.innerHTML=icon(key)}
  const s=$('walkSound');if(s.dataset.now!==String(sound.on)){s.dataset.now=String(sound.on);s.innerHTML=icon(sound.on?'sound':'mute');s.title=sound.on?'Выключить звук':'Включить звук';s.setAttribute('aria-label',s.title);s.setAttribute('aria-pressed',String(sound.on))}
 }
 function run(v=!running){
  if(v&&!flags.motion)setMotion(true);
  running=v;const b=$('skyPlay');b.innerHTML=icon(v?'pause':'play');b.title=v?'Остановить время':'Прокрутить день';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(v));if(v)setTime(air.hour)
 }
 function hide(){panel.hidden=true}
 function toggle(){const open=panel.hidden;closeMenus();refresh();panel.hidden=!open}
 function noise(v=!sound.on){if(sound.toggle(v)===false&&v)toast('Браузер не поддерживает звук');refresh()}
 slider.oninput=()=>{run(false);setTime(+slider.value,true)};slider.onchange=()=>{setTime(+slider.value);slider.blur()};
 for(const n of panel.querySelectorAll('[data-hour]'))n.onclick=()=>{run(false);setTime(presets[n.dataset.hour])};
 for(const n of panel.querySelectorAll('[data-weather]'))n.onclick=()=>setWeather(n.dataset.weather);
 for(const b of document.querySelectorAll('.lightMode'))b.onclick=toggle;
 $('skyPlay').onclick=()=>run();$('hideSky').onclick=hide;$('walkSound').onclick=()=>noise();
 $('skySound').onchange=e=>noise(e.target.checked);$('skyMotion').onchange=e=>setMotion(e.target.checked);
 document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!e.target.closest('.lightMode,#look,#flyLook,#flyFoot,#view,#walkFoot,#walkTools'))hide()},true);
 return {refresh,toggle,hide,run,noise,get running(){return running},get active(){return !panel.hidden}}
}
