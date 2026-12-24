// Download an actual camera render. Keep geodata attribution with the image.
// Only the drawing buffer changes, so interactive layout and framing stay put.
const $=id=>document.getElementById(id);
export function createPhoto({flags,renderer,walk,studio,render,lighting,updateLayers,toast,invalidate,closeMenus}){
 const panel=$('photo');
 function hide(){panel.hidden=true}
 function refresh(){
  $('glass').hidden=!walk.active;
  $('photoMotion').parentElement.hidden=studio.active;
  $('photoFilm').checked=flags.film;$('photoMotion').checked=flags.motion;
  const hour=flags.dusk?'dusk':flags.amber?'amber':'day';
  for(let n of panel.querySelectorAll('button[data-hour],button[data-zoom]')){
   const active=n.dataset.hour===hour||Math.abs(Number(n.dataset.zoom)-walk.zoom)<.01;
   n.classList.toggle('active',active);n.setAttribute('aria-pressed',String(active))
  }
 }
 function toggle(){
  closeMenus();refresh();panel.hidden=!panel.hidden;
 }
 const button=$('capture');
 function still(){
  const ratio=renderer.getPixelRatio(),canvas=renderer.domElement;
  const goal=Math.min(2.8,Math.max(ratio,1960/Math.max(canvas.clientHeight,canvas.clientWidth)),Math.sqrt(4.4e6/(canvas.clientHeight*canvas.clientWidth)));
  try{
   renderer.setPixelRatio(goal);render();
   const c=document.createElement('canvas'),p=c.getContext('2d',{alpha:false});
   c.width=canvas.width;c.height=canvas.height;p.drawImage(canvas,0,0);
   const font=Math.max(11,Math.round(Math.min(c.width,c.height)*.0145));
   p.font=font+'px Arial';const text='© OpenStreetMap contributors  ·  openstreetmap.org/copyright';
   const inset=font*.7,width=Math.ceil(p.measureText(text).width+2*inset);
   p.fillStyle='rgba(15,27,34,.64)';p.fillRect(c.width-width,c.height-2.16*font,width,2.16*font);
   p.fillStyle='white';p.fillText(text,c.width-width+inset,c.height-.71*font);
   return c
  }finally{renderer.setPixelRatio(ratio);invalidate()}
 }
 function capture(){
  button.disabled=true;
  const mode=walk.active?(walk.spot>=0?'Street':walk.boat?'Sava':'Promenade'):studio.active?studio.id:'District';
  const file='BW_'+mode+'_'+(flags.dusk?'BlueHour':flags.amber?'Sunset':'Day')+'_'+new Date().toISOString().replaceAll(':','-').slice(0,19)+'.jpg';
  try{
   const c=still();
   c.toBlob(blob=>{
    button.disabled=false;
    if(!blob){toast('Не удалось записать JPEG');return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);toast('Кадр JPEG  ·  '+c.width+' × '+c.height,2300);hide()
   },'image/jpeg',.965)
  }catch(e){button.disabled=false;toast('Не удалось сохранить кадр');console.error(e)}
 }
 button.onclick=capture;
 $('hidePhoto').onclick=hide;
 for(const n of document.querySelectorAll('.photoButton'))n.onclick=toggle;
 for(const n of panel.querySelectorAll('[data-hour]'))n.onclick=()=>{lighting(n.dataset.hour);refresh()};
 for(const n of panel.querySelectorAll('[data-zoom]'))n.onclick=()=>{walk.setZoom(+n.dataset.zoom);refresh()};
 $('photoMotion').onchange=e=>{flags.motion=e.target.checked;updateLayers()};
 $('photoFilm').onchange=e=>{flags.film=e.target.checked;updateLayers()};
 document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!e.target.closest('.photoButton'))hide()},true);
 return {refresh,toggle,hide,still,capture,get active(){return !panel.hidden}}
}
