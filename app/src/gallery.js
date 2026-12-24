import scenes from '../data/scenes.json';
import sava from '../assets/previews/sava.jpg';
import terrace from '../assets/previews/terrace.jpg';
import air from '../assets/previews/air.jpg';
import shore from '../assets/previews/shore.jpg';
import glow from '../assets/previews/glow.jpg';
import promenade from '../assets/previews/promenade.jpg';
import kula from '../assets/previews/kula.jpg';
import evening from '../assets/previews/evening.jpg';
import detail from '../assets/previews/detail.jpg';
import mall from '../assets/previews/mall.jpg';
import boulevard from '../assets/previews/boulevard.jpg';
import station from '../assets/previews/station.jpg';
import redqueen from '../assets/previews/redqueen.jpg';
import maxi from '../assets/previews/maxi.jpg';
import pub from '../assets/previews/pub.jpg';
import garden from '../assets/previews/garden.jpg';
const pictures={redqueen,maxi,pub,garden,sava,terrace,air,shore,glow,promenade,kula,evening,detail,mall,boulevard,station};
const names={day:'День',amber:'Закат',dusk:'Вечер'};
export function gallery(actions){
 const $=id=>document.getElementById(id),layer=$('scenes'),grid=$('scenesGrid');
 let previous=null;
 $('loading').style.backgroundImage='linear-gradient(180deg,#07182710 25%,#07182794 65%,#071827ed), url('+sava+')';
 const hide=()=>{
  if(layer.hidden)return;
  layer.hidden=true;
  previous?.focus?.({preventScroll:true})
 };
 const open=()=>{
  previous=document.activeElement;
  actions.before();layer.hidden=false;
  layer.firstElementChild.scrollTop=0;$('hideScenes').focus({preventScroll:true})
 };
 const go=id=>{
  const item=scenes.find(v=>v[0]===id);
  if(!item||!window.BW?.walk)return false;
  hide();actions.before();
  const [,,route,index,light]=item;
  if(route==='street'){window.BW.flags.summer=true;window.BW.flags.shops=true}
  window.BW.lighting(light);
  if(route==='street')window.BW.walk.visit(index);
  else window.BW.walk.open(index,route==='cruise');
  return true
 };
 for(const [id,title,route,index,light] of scenes){
  const button=document.createElement('button'),img=document.createElement('img'),label=document.createElement('strong'),when=document.createElement('small');
  img.src=pictures[id];img.alt='';img.loading='lazy';img.decoding='async';
  label.textContent=title;when.textContent=names[light];
  button.dataset.scene=id;button.append(img,label,when);button.onclick=()=>go(id);grid.append(button)
 }
 $('hideScenes').onclick=hide;
 layer.onclick=e=>{if(e.target===layer)hide()};
 $('openScenes').onclick=open;
 document.addEventListener('keydown',e=>{
  if(layer.hidden)return;
  if(e.key==='Escape'){hide();e.preventDefault()}
  if(e.key==='Tab'){
   const first=$('hideScenes'),last=grid.lastElementChild;
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
  e.stopPropagation()
 },true);
 const fromURL=()=>go(new URLSearchParams(location.hash.slice(1)).get('scene'));
 window.addEventListener('hashchange',fromURL);
 return {open,hide,go,fromURL,scenes,get active(){return !layer.hidden}}
}
