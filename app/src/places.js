import places from '../data/places.json';
import {nearby,isBar} from './points.js';
import {byPlace} from './rooms.js';
import {byPlace as inMall} from './hall.js';
import {showMall,mallUnits} from './mall.js';
const $=id=>document.getElementById(id);
const mall='w542341429', M=x=>x.bid===mall;
const categories={'кафе':'Кофейни и кафе','ресторан':'Рестораны и бары','магазин':'Магазины','продукты':'Продукты','здоровье':'Здоровье','красота':'Красота','спорт':'Спорт','дети':'Дети','услуги':'Услуги','банк':'Банки и обмен','отель':'Отели','развлечения':'Развлечения'};
const synonyms={'кафе':'coffee кофе кофейня пекарня кофейни bakery kafe кафе','ресторан':'поесть ресторан рестораны еда бистро','продукты':'маркет супермаркет магазин продукты grocery','магазин':'шопинг магазин магазины retail shop','банк':'банк банкомат обмен валюта','дети':'дети детские','услуги':'услуги сервис','красота':'красота салон','отель':'гостиница отель hotel'};
const translit={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'z',з:'z',и:'i',й:'j',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'c',ч:'c',ш:'s',щ:'s',ы:'i',ь:'',ъ:'',э:'e',ю:'ju',я:'ja',ђ:'d',đ:'d',ј:'j',ћ:'c',њ:'nj',љ:'lj',џ:'dz'};
const norm=q=>String(q??'').toLowerCase().replace(/макси|maksi/g,'maxi').replace(/го$/g,'go').replace(/квин/g,'queen').replace(/ред(?= |к|$)/g,'red').replace(/редкуин|редквин/g,'redqueen').replace(/хара[тт]с|харатс|хэратс|харац/g,'harats').replace(/какаду/g,'kakadu').replace(/будабар|буддабар/g,'buddhabar').replace(/терр?асс?[аыуе]?/g,'terrace').replace(/мия|мийя/g,'miya').replace(/кофф?е ?дрим/g,'coffeedream').replace(/галерея|галерия|галерија/g,'galerija').replace(/(?:кафетерия|кафетерија)/g,'kafeterija').replace(/херцеговачка/g,'hercegovacka').replace(/[а-яёђđјћњљџ]/g,m=>translit[m]??m).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const parts=q=>String(q).trim().split(/\s+/).map(norm).filter(Boolean);
const title=p=>[p.building,p.floor!=null?'эт. '+p.floor:null,p.unit?'пом. '+p.unit:null].filter(Boolean).join(' · ');
const compare=(a,b)=>a.name.localeCompare(b.name,'sr-Latn',{sensitivity:'base'});
const byID=new Map(places.map(p=>[p.id,p]));
const byBid=new Map();
const index=new Map(),seen=new Map();
for(const p of places){
 if(!byBid.has(p.bid))byBid.set(p.bid,[]);
 byBid.get(p.bid).push(p);
 index.set(p,norm([p.name,p.building,p.address,p.detail,p.category,p.zone,p.unit,p.id,p.terrace?'терраса летняя летник terrace terasa basta башта':'',isBar(p)?'bar бар бары паб pub':'',synonyms[p.category],p.name==='Фофа'?'Fofa':''].join(' ')));
 if(p.sign)seen.set(p.view,p);if(p.terrace?.view!=null)seen.set(p.terrace.view,p);
}
const catalogue=[...places].sort((a,b)=>Number(!!b.sign)-Number(!!a.sign)||Number(M(a))-Number(M(b))||compare(a,b));
const rank=(p,q)=>norm(p.name)===q?0:norm(p.name).startsWith(q)?1:norm(p.name).includes(q)?2:3;
function search(q,rows=catalogue){
 const words=parts(q),raw=norm(q);
 if(!words.length)return rows.slice();
 if(raw==='maxigo')return rows.filter(p=>norm(p.name)==='maxigo');
 return rows.filter(p=>words.every(w=>['bar','bari','bars'].includes(w)?isBar(p):w==='terrace'?!!p.terrace:index.get(p).includes(w))).sort((a,b)=>rank(a,raw)-rank(b,raw))
}
const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const external=(href,text)=>/^https?:\/\//i.test(href||'')?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(text)+' ↗</a>':'';
const label=p=>p.accuracy==='location'?'Ориентир':p.accuracy==='photo'?'Есть фото вывески':p.sign?'Фасад по плану ТЦ':p.accuracy==='plan'?'На плане ТЦ':'По адресу';
const node=(tag,cls,name)=>{const n=document.createElement(tag);n.className=cls;n.textContent=name;return n};
function save(list){
 const fields={name:'Название',category:'Категория',detail:'Тип',building:'Здание',address:'Адрес',floor:'Этаж',unit:'Помещение',zone:'Улица ТЦ',entrance:'Вход',phone:'Телефон',website:'Сайт',accuracy:'Привязка',source:'Источник',signPhoto:'Фото',extra:'Примечание',terrace:'Терраса · источник',terracePhoto:'Терраса · фото',terraceDetail:'Терраса · описание',terraceView:'Терраса · камера',bid:'Здание ID',id:'ID'};
 const csvCell=x=>{let s=String(x??'').replace(/[\r\n]/g,' ').replace(/"/g,'""');if(/^[=+@-]/.test(s)&&s!=='-1')s="'"+s;return '"'+s+'"'};
 const table=[Object.values(fields),...list.map(row=>Object.keys(fields).map(k=>k==='accuracy'?label(row):k==='terrace'?row.terrace?.source:k==='terracePhoto'?row.terrace?.photo:k==='terraceDetail'?row.terrace?.detail:k==='terraceView'?row.terrace?.view:row[k]))];
 const uri=URL.createObjectURL(new Blob(['\ufeff'+table.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=uri;a.download='BW_Places_'+list.length+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(uri),60000)
}
export function createPlaces({icon,before,onMap,onWalk,canWalk,onEnter,canEnter,onGuide}){
 const layer=$('places'),box=$('placeBox'),list=$('plList'),page=$('plPage'),term=$('plQuery'),kind=$('plKind'),area=$('plArea'),match=$('plMatch');
 const mobile=()=>window.matchMedia('(max-width:760px)').matches;
 let previous=null,current=null,filtered=[],savedScroll=0,mode='browse',origin=null;
 for(const [k,v] of Object.entries(categories))kind.add(new Option(v,k));
 const groups=[...byBid].map(([k,a])=>[k,a[0].building,a.length]).sort((a,b)=>a[1].localeCompare(b[1]));
 for(const [key,name,count] of groups)if(key!==mall)area.add(new Option(name+' · '+count,key));
 $('plCountAll').textContent='Всего '+places.length;
 function filter(){
  const q=term.value,a=area.value,k=kind.value,r=match.value;
  filtered=search(q,origin?.items).filter(p=>(!a||(a==='city'?!M(p):a===p.bid))&&(!k||k===p.category)&&(!r||(r==='outdoor'?!!p.terrace:r==='modeled'?p.terrace?.view!=null:r==='new'?p.added===7:r==='bars'?isBar(p):r==='maxi'?/^maxi/i.test(p.name):r==='inside'?byPlace.has(p.id)||!!inMall.get(p.id)?.room:r==='face'?!!p.sign:r==='photo'?p.accuracy==='photo':r==='scheme'?M(p)&&mallUnits(p).length:true)));
  $('plCount').textContent=origin?'В радиусе '+origin.radius+' м · '+filtered.length:filtered.length+' из '+places.length;
  $('plTitle').textContent=origin?'Рядом':'Каталог';
  $('plCountAll').textContent=origin?'Без магазинов внутри ТЦ':'Всего '+places.length;
  $('plCsv').disabled=!filtered.length;
  $('plClear').hidden=!(q||a||k||r||origin);
  list.replaceChildren();let batch=document.createDocumentFragment();
  for(const p of filtered){
   const b=node('button','plRow','');b.dataset.pid=p.id;
   const body=node('span','plWords','');
   body.append(node('b','',p.name),node('small','',p.detail||categories[p.category]),node('small','plAddress',title(p)));
   const symbol=node('span','plSymbol',categories[p.category]?.slice(0,1)||'•');symbol.dataset.type=p.category;
   if(p.sign){symbol.innerHTML=icon('store');symbol.title=label(p);symbol.classList.add('plSign')}
   if(p.terrace||origin){
    const small=node('small','plOpen',[p.terrace?'☀  Терраса':'',origin?'≈ '+origin.dist.get(p)+' м':''].filter(Boolean).join('   ·   '));body.append(small)
   }
   b.append(symbol,body,node('span','plMark','›'));batch.append(b)
  }
  if(!filtered.length)batch.append(node('div','plNone','Мест с такими условиями нет. Попробуйте другое название или сбросьте фильтры.'));
  list.append(batch);list.scrollTop=0;savedScroll=0;
  if(!mobile())details(filtered[0]);else{current=null;mode='browse';page.replaceChildren();box.classList.remove('showPlace')}
 }
 function details(p){
  current=p;page.replaceChildren();
  if(!p){page.append(node('p','plNone','Выберите место из каталога.'));return}
  for(const n of list.querySelectorAll('.plChosen'))n.classList.remove('plChosen');
  const r=list.querySelector('[data-pid="'+CSS.escape(p.id)+'"]');if(r)r.classList.add('plChosen');
  const call=p.phone&&/^[+\d ()–-]+$/.test(p.phone)?'<a href="tel:'+p.phone.replace(/[^+\d]/g,'')+'">'+esc(p.phone)+'</a>':esc(p.phone);
  const links=[call,p.website!==p.source?external(p.website,'Сайт'):null,external(p.source,p.website===p.source?'Сайт и источник':'Источник'),external(p.signPhoto,'Фото вывески'),external(p.osm,'Точка OSM'),external(p.reference,'Фото места'),external(p.locationSource!==p.source?p.locationSource:null,'Адрес')].filter(Boolean);
  const data=[['Адрес',p.address],['Этаж',p.floor!=null?p.floor+(p.floor==='0'?' · уровень улицы':''):''],['Помещение',p.unit],['Галерея',p.zone],['Вход',p.entrance]];
  const ui=document.createElement('div');ui.className='plContent';
  let note=p.accuracy==='location'?(/^maxi/i.test(p.name)?'Расположение магазина оценено по адресу и картографии. Для вывески использован фирменный образец сети. Фото этого входа не найдено.':'Ракурс указывает на примерное расположение заведения. Положение входа не подтверждено.'):p.accuracy==='photo'?'Вид вывески сверен с фотографией. Размеры и положение на фасаде приблизительные.':p.sign?'Название и помещение взяты с плана Galerija. Наружное оформление на модели условно.':M(p)&&mallUnits(p).length?'На схеме показано примерное положение помещения.':byPlace.get(p.id)?.guess?'Источник указывает только здание. Место витрины на фасаде и её вид условные.':'Указано здание. Точная дверь на карте не отмечена.';
  if(canEnter(p))note+=' Обстановка внутри условная.';
  const info=(p.extra||'').replace(/^Ближайший вход [^·]+( · )?/i,'').trim();
  ui.innerHTML='<div class="plStatus"><span>'+esc(categories[p.category])+'</span><span class="'+p.accuracy+'">'+label(p)+'</span></div>'+
   '<h2>'+esc(p.name)+'</h2><p class="plSub">'+esc(p.detail||'')+'</p>'+
   '<div class="plLead">'+esc(p.building)+'</div><dl>'+data.filter(x=>x[1]).map(([a,b])=>'<dt>'+a+'</dt><dd>'+esc(b)+'</dd>').join('')+'</dl>'+
   (info?'<p class="plExtra">'+esc(info)+'</p>':'')+
   '<div class="plActions"><button class="primary" id="plGo">'+icon('map')+'На карте</button>'+
   (Number.isInteger(p.view)&&canWalk(p)?'<button class="secondary" id="plSign">'+icon('store')+(p.accuracy==='photo'?'К вывеске':p.accuracy==='location'?'Вид с улицы':'Фасад по плану')+'</button>':'')+
   (canWalk(p)?'<button class="secondary" id="plGuide">'+icon('route')+'Провести до двери</button>':'')+
   (canEnter(p)?'<button class="secondary" id="plInside">'+icon('door')+(inMall.has(p.id)&&!inMall.get(p.id).room?'Показать в ТЦ':'Войти внутрь')+'</button>':'')+
   (p.terrace?.view!=null&&canWalk(p)?'<button class="secondary" id="plSummer">☀ На террасу</button>':'')+'</div>'+
   (p.terrace?'<section class="plSummer"><b>Летняя терраса</b><p>'+esc(p.terrace.detail)+'</p><div>'+external(p.terrace.photo||p.terrace.source,p.terrace.photo?'Фотография':'Источник')+(p.terrace.photo&&p.terrace.source!==p.terrace.photo?external(p.terrace.source,'Источник'):'')+'</div><small>'+(p.terrace.view!=null?'Расстановка приблизительная.':'На фасаде пока не показана.')+' Наличие посадки зависит от сезона.</small></section>':'')+
   '<div class="plLinks">'+links.join('')+'</div><div class="plIndoor"></div>'+
   '<p class="plPrecision">'+esc(note)+'</p>';
  page.append(ui);page.scrollTop=0;
  if(M(p))showMall(ui.querySelector('.plIndoor'),p,places,next=>pick(next,true));
  $('plGo').onclick=()=>{hide();onMap(p)};
  if($('plSummer'))$('plSummer').onclick=()=>{hide();onWalk(p,true)};
  if($('plGuide'))$('plGuide').onclick=()=>{hide();onGuide(p)};
  if($('plInside'))$('plInside').onclick=()=>{hide();onEnter(p)};
  if($('plSign'))$('plSign').onclick=()=>{hide();onWalk(p)};
 }
 function pick(p,fromPlan=false){
  if(!p)return;
  if(mode==='browse')savedScroll=list.scrollTop;
  mode='single';box.classList.add('showPlace');details(p);
  if(!mobile()&&fromPlan){
   const item=list.querySelector('.plChosen');if(item)item.scrollIntoView({block:'nearest'});
  }
 }
 function back(){
  mode='browse';box.classList.remove('showPlace');list.scrollTop=savedScroll
 }
 function show({bid='',id='',query='',preserve=false,scope='',near=null}={}){
  previous=document.activeElement;before();
  layer.hidden=false;
  if(!preserve){origin=near?nearby(near):null;term.value=query;area.value=bid;kind.value=scope==='cafes'?'кафе':'';match.value=scope==='cafes'?'':scope}
  back();filter();
  if(id){pick(byID.get(id));if(!mobile())list.querySelector('.plChosen')?.scrollIntoView({block:'nearest'})}
  if(!mobile()&&!id&&!near)term.focus({preventScroll:true});else $('plClose').focus({preventScroll:true});
 }
 function hide(){if(layer.hidden)return;layer.hidden=true;term.blur();if(previous!==$('query'))previous?.focus?.({preventScroll:true})}
 function reset(){origin=null;kind.value=area.value=match.value=term.value='';filter()}
 list.onclick=e=>{const el=e.target.closest('[data-pid]');if(el)pick(byID.get(el.dataset.pid))};
 term.oninput=filter;
 kind.onchange=area.onchange=match.onchange=filter;$('plClear').onclick=reset;
 $('plClose').onclick=hide;$('plBack').onclick=back;$('plCsv').onclick=()=>save(filtered);
 layer.onclick=e=>{if(e.target===layer)hide()};
 $('placeInWalk').onclick=()=>{const r=window.BW.walk.within,p=r?byID.get(r.placeID):seen.get(window.BW.walk.spot);if(p)show({id:p.id})};
 document.addEventListener('keydown',e=>{
  if(layer.hidden)return;
  if(e.key==='Enter'&&e.target===term&&!e.isComposing){e.preventDefault();term.blur();pick(filtered[0])}
  if(e.key==='Escape'){e.preventDefault();if(mobile()&&mode==='single')back();else hide()}
  if(e.key==='Tab'){
   const f=[...layer.querySelectorAll('button:not(:disabled),input,select,a[href]')].filter(x=>x.offsetWidth);
   if(!layer.contains(document.activeElement)||(!e.shiftKey&&document.activeElement===f.at(-1))||(e.shiftKey&&document.activeElement===f[0])){e.preventDefault();(e.shiftKey?f.at(-1):f[0])?.focus()}
  }
  e.stopPropagation()
 },true);
 window.matchMedia('(max-width:760px)').addEventListener('change',()=>{
  if(!layer.hidden&&!mobile()&&!current)details(filtered[0])
 });
 const fromURL=()=>{const id=new URLSearchParams(location.hash.slice(1)).get('place');if(byID.has(id))show({id})};
 window.addEventListener('hashchange',fromURL);
 return {all:places,show,hide,fromURL,get active(){return !layer.hidden},search,byID,byBid,pick,get current(){return current},get filtered(){return filtered},
  streetInfo(i,room){
   const rec=room?byID.get(room.placeID):seen.get(i),n=$('placeInWalk');n.hidden=!rec;n.innerHTML=rec?icon('store')+(room?'Карточка':i===rec.terrace?.view?'Терраса':rec.accuracy==='location'?'Ориентир':rec.accuracy==='photo'?'Карточка':'По плану'):''
  },
  point(i){return seen.get(i)},save:()=>save(filtered)}
}
