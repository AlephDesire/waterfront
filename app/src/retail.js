import {summerTerraces} from './summer.js';
import maxiLogo from '../assets/marks/maxi.svg';
import * as T from 'three';
import {Batch,random,mul} from './geo.js';
import atlas from '../assets/retail-interiors.jpg';

import mapped from '../data/storefronts.json';
import infill from '../data/infill.json';
import {signTitle} from './rooms.js';
import logo0 from '../assets/marks/avenia.png';
import logo1 from '../assets/marks/bottega-restaurant.png';
import logo2 from '../assets/marks/cotto.png';
import logo3 from '../assets/marks/cross.png';
import logo4 from '../assets/marks/giulia.png';
import logo5 from '../assets/marks/jelica.png';
import logo6 from '../assets/marks/kolo.png';
import logo7 from '../assets/marks/malo-ribarsko-selo.png';
import logo8 from '../assets/marks/miamaya.png';
import logo9 from '../assets/marks/miya.png';
import logo10 from '../assets/marks/momi-crazy-fish.png';
import logo11 from '../assets/marks/shangri-la-sushi.png';
import logo12 from '../assets/marks/supreme-steak-house.png';
import logo13 from '../assets/marks/tisi.png';
import logo14 from '../assets/marks/w-contemporary-japanese-cuisine.png';
import logo15 from '../assets/marks/xyz.png';
const marks={'avenia':logo0,'bottega-restaurant':logo1,'cotto':logo2,'cross':logo3,'giulia':logo4,'jelica':logo5,'kolo':logo6,'malo-ribarsko-selo':logo7,'miamaya':logo8,'miya':logo9,'momi-crazy-fish':logo10,'shangri-la-sushi':logo11,'supreme-steak-house':logo12,'tisi':logo13,'w-contemporary-japanese-cuisine':logo14,'xyz':logo15};
const τ=Math.PI*2;
// Distant windows use the photo atlas cell nearest to the trade.
const photoOf={cafe:0,tea:0,fashion:1,shoes:1,sport:1,gifts:1,books:1,toys:1,restaurant:2,bar:2,wine:2,jewelry:3,optics:3,pharmacy:3,tech:3,bakery:4,market:4,flowers:4};
const light=c=>.3*(c>>16)+.59*(c>>8&255)+.11*(c&255)>165;
let pending=Promise.resolve();
export function readyRetail(){return pending}
const styles=new WeakMap();

// Each façade panel has a link to a named tenant in data/storefronts.json.
// Rows tagged "plan" use a confirmed unit and its mark from Galerija's
// directory. The physical arrangement is an approximation, not a survey.
const signs=[...mapped,...infill.fronts];
const distinct=[...new Map(mapped.filter(s=>!s.embedded).map(s=>[s.key,s])).values()];
// UV and drawing share one virtual grid. Above 80 tenants the work canvas
// stays within 4096 px and rows are downsampled during drawing.
const atlasH=2**Math.ceil(Math.log2(Math.max(2048,Math.ceil(distinct.length/4)*196)));
function getUV(rec){
 if(rec.key.startsWith('in-'))return infillUV(rec);
 const k=distinct.findIndex(a=>a.key===rec.key);
 const slot=k>>2,y=1-slot*196/atlasH,uv=[(k%4+.005)/4,y-194/atlasH,(k%4+.995)/4,y-194/atlasH,(k%4+.995)/4,y-2/atlasH,(k%4+.005)/4,y-2/atlasH];
 return uv
}
function labels(){
 const c=document.createElement('canvas'),p=c.getContext('2d');
 c.width=4096;c.height=Math.min(4096,atlasH);p.scale(1,c.height/atlasH);
 const t=new T.CanvasTexture(c);t.name='Belgrade • shopfront atlas';t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 const ready=Promise.all(distinct.map(async(rec,i)=>{
  const k=rec.key;
  let pic;
  if(marks[k]&&!['cross','avenia','cotto','jelica'].includes(k)){pic=new Image();pic.src=marks[k];await pic.decode()}
  if(k.startsWith('mx-')&&rec.title==='MAXI'){pic=new Image();pic.src=maxiLogo;await pic.decode()}
  const x=i%4*1024+512,y=Math.floor(i/4)*196+98;
  p.save();p.translate(x,y);p.fillStyle='#fffcf2';p.strokeStyle='#fffcf2';
  p.textBaseline='middle';p.textAlign='center';
  function text(s,size,font='600 Arial',X=0,Y=0,w=960,clr='#fffcf2',gap=0){
   const [weight,...family]=font.split(' ');
   p.font=weight+' '+size+'px '+family.join(' ');p.fillStyle=clr;p.letterSpacing=gap+'px';
   p.fillText(s,X,Y,w);p.letterSpacing='0px'
  }
  if(k.startsWith('mx-')){
   if(rec.title==='MAXI Go'){
    text('MAXI',126,'900 Arial',-94,5,436,'white',-3);
    p.fillStyle='#ed3024';p.beginPath();p.roundRect(132,-87,185,172,26);p.fill();
    text('Go',116,'800 Arial',224,10,164,'white',-6)
   }else{
    const im=pic;
    p.fillStyle='white';p.beginPath();p.roundRect(-280,-91,560,182,32);p.fill();
    p.drawImage(im,-270,-85,540,170)
   }
  }else if(k==='harats'){
   text('HARAT’S',119,'900 Georgia',0,-24,751,'#43bb65',2);text('IRISH PUB',48,'700 Georgia',0,65,620,'#ebc069',9)
  }else if(k==='kakadu')text('KAKADU',122,'500 Arial',0,4,794,'#ffb264',15);
  else if(k==='ckaf'){text('C',169,'800 Arial',-352,10,140,'#e46d30');text('КАФЕТЕРИЈА',96,'700 Arial',75,4,737,'#fff',3)}
  else if(k==='force')text('FORCE HOUSE',107,'600 Arial',0,5,883,'#fff',5);
  else if(k==='savanova')text('SAVANOVA',103,'500 Georgia',0,6,884,'#f9ebce',8);
  else if(k==='monument')text('MONUMENT',126,'800 Arial',0,10,940,'#ff842f',3);
  else if(k==='miya'){
   text('MIYA',131,'500 Georgia',49,6,472,'#b88337',22);
   p.strokeStyle='#b88337';p.lineWidth=7;p.beginPath();p.roundRect(-326,-80,111,160,50);p.stroke();text('M',84,'400 Georgia',-270,7,92,'#b88337')
  }else if(k==='kafq')text('КАФЕТЕРИЈА',119,'700 Arial',0,4,794,'#ffffff',3);
  else if(pic){
   // Crop the transparent padding in the mall's square brand artwork.
   const copy=document.createElement('canvas');copy.width=pic.width;copy.height=pic.height;
   const q=copy.getContext('2d');q.drawImage(pic,0,0);
   const img=q.getImageData(0,0,pic.width,pic.height);
   let X=pic.width,Y=pic.height,A=0,B=0;
   for(let j=3;j<img.data.length;j+=4)if(img.data[j]>35){
    const u=(j>>2)%pic.width,v=Math.floor((j>>2)/pic.width);
    X=Math.min(X,u);A=Math.max(A,u);Y=Math.min(Y,v);B=Math.max(B,v)
   }
   q.globalCompositeOperation='source-in';q.fillStyle=['avenia','bottega-restaurant','w-contemporary-japanese-cuisine','jelica'].includes(k)?'#ffcd80':k==='shangri-la-sushi'?'#ff8b38':'#fff9e9';q.fillRect(0,0,pic.width,pic.height);
   const w=A-X+1,h=B-Y+1;if(w<1||h<1)throw Error('Missing artwork: '+k);
   const ratio=Math.min(956/w,173/h);
   p.drawImage(copy,X,Y,w,h,-w*ratio/2,-h*ratio/2,w*ratio,h*ratio)
  }else if(k==='kfc'){
   p.save();p.transform(1,0,-.18,1,0,0);text('KFC',182,'900 Georgia',0,8,709,'white',4);p.restore()
  }else if(k==='mcdonalds'){
   text('McDonald’s',133,'800 Arial',-99,7,767,'white',-3);
   p.lineWidth=16;p.strokeStyle='#ffbf00';p.beginPath();p.moveTo(310,69);
   p.bezierCurveTo(312,-115,378,-115,382,60);p.bezierCurveTo(386,-115,453,-115,455,69);p.stroke()
  }else if(k==='walter')text('WALTER',171,'700 Georgia',0,8,773,'white',5);
  else if(k==='jelica'){
   text('ЈЕЛИЦА',144,'700 Georgia',0,6,716,'#fff2dc',7);p.lineWidth=8;p.strokeRect(-388,-85,776,170)
  }else if(k==='avenia'){
   text('AVENIA',124,'500 Georgia',0,8,660,'#171c1b',14);p.fillRect(-470,-3,175,4);p.fillRect(295,-3,175,4)
  }else if(k==='cross'){
   text('✕',164,'900 Arial',-295,1,152,'#1e2022');text('CROSS',157,'900 Arial',67,8,516,'#1e2022',9)
  }else if(k==='sales')text('Belgrade Waterfront   Sales Centre',94,'500 Georgia',0,0,940);
  else if(k==='maelia'){
   text('MAELIA   ✚   APOTEKA',96,'800 Arial',0,1,968,'#008875',4)
  }else if(k==='intesa'){
   text('BANCA INTESA',94,'600 Georgia',61,5,761,'#03634e',5);
   p.strokeStyle='#ed8b2e';p.lineWidth=7;p.strokeRect(-452,-56,99,107)
  }else if(k==='sloj'){
   text('SLOJ',128,'italic Georgia',-212,-9,287);text('SLOJ',128,'italic Georgia',212,-9,287);
   text('BAKERY',29,'500 Arial',-212,63,230,'white',5);text('BISTRO',29,'500 Arial',212,63,230,'white',5)
  }else if(k==='tabac'){
   text('TABACALERA',105,'600 Arial',0,-14,885,'#fff',6);text('BEOGRAD',40,'500 Arial',0,63,335,'white',9)
  }else if(k==='kafeterija'){
   text('КАФЕТЕРИЈА',119,'700 Arial',75,4,794,'#ffffff',3);
   p.fillStyle='#30b6b1';p.beginPath();p.arc(-411,0,75,0,τ);p.fill();p.lineWidth=7;
   p.beginPath();p.arc(-371,-3,15,0,τ);p.stroke();p.fillStyle='white';p.fillRect(-451,-21,77,43);p.fillRect(-456,29,87,6)
  }else if(k==='red-queen'){
   text('RED',112,'500 Arial',-285,8,269,'#fff',8);text('UEEN',112,'500 Arial',207,8,341,'#fff',8);p.translate(337,-3);
   p.strokeStyle='#f72b35';p.beginPath();p.lineWidth=13;
   for(let j=0;j<=6;j++)p.lineTo(-401+64*Math.sin(j*τ/6),15+61*Math.cos(j*τ/6));
   p.moveTo(-386,36);p.lineTo(-335,78);p.moveTo(-435,-52);p.lineTo(-444,-78);p.lineTo(-419,-65);p.lineTo(-400,-83);p.lineTo(-380,-65);p.lineTo(-355,-79);p.lineTo(-366,-52);p.stroke()
  }else if(k==='jamies'){
   text('JAMIE’S',151,'900 Arial',-269,5,390);
   text('ITALIAN',96,'600 Georgia',198,8,521,'#fff4d8',7);
   p.fillRect(-47,-66,520,4);p.fillRect(-47,60,520,4)
  }else if(k==='buddha-bar')text('buddha-bar',151,'500 Georgia',0,1,940,'#ffecb7',6);
  else if(k==='coffeedream'||k==='cq')text('coffeedream',151,'500 Georgia',0,0,940);
  else if(k==='cotto')text('COTTO',151,'500 Georgia',0,4,900,'#fff',36);
  else if(k==='kadena'){
   text('KADENA',92,'500 Arial',-282,1,366,'#fff',3);p.fillRect(-80,-70,3,140);
   text('Sotheby’s',115,'500 Georgia',205,-17,470,'#fff');
   text('INTERNATIONAL REALTY',29,'500 Arial',209,58,460,'#fff',4)
  }else if(k==='fofa'){
   text('ФОФА',138,'700 Georgia',0,19);p.lineWidth=5;p.beginPath();p.moveTo(0,-40);p.lineTo(0,-88);
   for(let i=0;i<3;i++){p.moveTo(-21,-83+i*13);p.lineTo(0,-70+i*13);p.lineTo(21,-83+i*13)}p.stroke()
  }else if(k==='baget3')text('BAGET & CO.',108,'500 Georgia',0,2,918,'#191817',9);
  else if(k==='casa'){text('LA CASA',129,'500 Georgia',0,-13,860,'#fff',9);text('DE CAFFÈ',43,'500 Arial',0,64,350,'#fff',7)}
  else if(k==='mon'){text('MON BISTRO',79,'500 Georgia',0,-6,585);text('CAFETERIA',31,'500 Arial',0,53,300,'#fff',7)}
  else if(k==='lulu'){
   text('LU',93,'900 Arial',0,-34,85);text('LU',93,'900 Arial',0,38,85);p.lineWidth=6;p.strokeRect(-59,-86,118,172)
  }else if(k==='bank'){
   text('UniCredit Bank',104,'600 Arial',76,4,795,'#1a1b1b');p.fillStyle='#dc071a';p.beginPath();p.arc(-404,0,69,0,τ);p.fill();text('1',105,'italic Georgia',-405,3,88,'white')
  }else if(k==='flower')text('FLOWERROOM',93,'500 Arial',0,1,951,'white',9);
  else if(k==='eurodom')text('EURODOM',108,'400 Arial',0,3,930,'white',12);
  else if(k==='vip'){
   p.fillStyle='#953046';p.beginPath();p.arc(-356,0,83,0,τ);p.fill();text('VIP',59,'700 Georgia',-356,4,138);
   text('MENJAČNICE',94,'700 Arial',116,-26,670,'#81122a');text('EXCHANGE OFFICE',44,'600 Arial',111,56,607,'#363435',4)
  }else text(rec.title,108,'600 Arial',0,2,928);
  p.restore()
 })).then(()=>{t.needsUpdate=true});
 return {t,ready}
}
// Fronts whose place on the façade is a guess get plain lettering in the
// building's own palette. They never borrow a company's logo.
const words=[...new Map(infill.fronts.map(s=>[signTitle(s)+s.font,s])).values()];
const wordRows=Math.ceil(words.length/4);
function infillUV(rec){
 const k=words.findIndex(s=>signTitle(s)===signTitle(rec)&&s.font===rec.font),x=k%4,y=k>>2;
 const u=(x+.005)/4,U=(x+.995)/4,v=1-(y+.98)/wordRows,V=1-(y+.02)/wordRows;
 return [u,v,U,v,U,V,u,V]
}
function wordmarks(){
 const c=document.createElement('canvas'),p=c.getContext('2d');c.width=2560;c.height=wordRows*122;
 words.forEach((s,i)=>{
  const x=(i%4+.5)*640,y=(Math.floor(i/4)+.5)*122,name=signTitle(s);
  const [weight,...family]=s.font.split(' ');
  p.textAlign='center';p.textBaseline='middle';p.fillStyle='#fff';
  const put=(t,size,Y,w=604)=>{p.font=weight+' '+size+'px '+family.join(' ');p.letterSpacing=t.length<14?'4px':'0px';p.fillText(t,x,y+Y,w)};
  if(name.length<=20)put(name,74,3);
  else{
   const parts=name.split(' '),half=name.length/2;let a='';
   while(parts.length>1&&a.length+parts[0].length/2<half)a+=parts.shift()+' ';
   put(a.trim(),52,-28);put(parts.join(' '),46,29)
  }
 });
 const t=new T.CanvasTexture(c);t.name='Conditional fronts • lettering';t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return t
}
function panels(n,m,id,pad=.006,flip=false){
 const u=(id%n+pad)/n,U=(id%n+1-pad)/n,v=1-(Math.floor(id/n)+1-pad)/m,V=1-(Math.floor(id/n)+pad)/m;
 return flip?[U,v,u,v,u,V,U,V]:[u,v,U,v,U,V,u,V]
}
export function createRetail(D){
 const root=new T.Group();root.name='Ground-floor galleries';
 const rnd=random(60003),loader=new T.TextureLoader();
 let atlasMap;
 pending=new Promise((resolve,reject)=>{
  atlasMap=loader.load(atlas,resolve,undefined,reject);
  atlasMap.name='Commercial interiors • original synthetic atlas';
  atlasMap.colorSpace=T.SRGBColorSpace;atlasMap.anisotropy=4;atlasMap.userData.mimeType='image/jpeg';
 });
 const {t:type,ready}=labels();pending=Promise.all([pending,ready]);
 const mat=(name,a)=>Object.assign(new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,...a}),{name});
 const mats=[
  mat('Café • metal, fabric and teak',{roughness:.58,metalness:.1}),
  mat('Inside the arcade',{map:atlasMap,emissiveMap:atlasMap,emissive:0xffe6c6,emissiveIntensity:.3,roughness:.17,metalness:.21,color:0xbbc5c6}),
  mat('Arcade • raised gilded lettering',{map:type,emissiveMap:type,alphaTest:.23,emissive:0xffecc8,emissiveIntensity:.44,roughness:.31,metalness:.4}),
  mat('Brass lights',{emissive:0xffb565,emissiveIntensity:.33,roughness:.26}),
  mat('Tenant marks • position from floor plan',{map:type,emissiveMap:type,alphaTest:.23,emissive:0xfff2d6,emissiveIntensity:.44,roughness:.27,metalness:.1})
 ];
 mats[1].onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <map_fragment>',`
     vec2 grid=vec2(2.,3.);
     vec2 at=vMapUv*grid,t=fract(at);
     vec3 N=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),E=normalize(vViewPosition);
     vec3 face=normalize(inverseTransformDirection(N,viewMatrix));
     vec3 eye=inverseTransformDirection(E,viewMatrix);
     vec3 X=vec3(face.z,0.,-face.x);
     float viewCos=clamp(dot(E,N),0.,1.);
     vec2 a=vec2(dot(X,eye),eye.y)*.105/max(.24,viewCos);
     vec2 r=.5+.82*(t-.5)-.118*clamp(a*3.4,-1.,1.);
     vec2 uvShop=(floor(at)+clamp(r,.007,.993))/grid;
     vec4 pane=texture2D(map,uvShop);
     diffuseColor*=pane;
     diffuseColor.rgb+=vec3(.11,.15,.17)*(.28+.61*pow(1.-viewCos,2.));
    `)
    .replace('#include <emissivemap_fragment>',`
     totalEmissiveRadiance*=pane.rgb;
    `)
 };
 mats[1].customProgramCacheKey=()=> 'BW arcade glass';
 mats.push(mat('Location • chain branding without facade photo',{map:type,emissiveMap:type,alphaTest:.21,emissive:0xfffdfb,emissiveIntensity:.39,roughness:.36}));
 const type2=wordmarks();
 mats.push(mat('Conditional fronts • lettering',{map:type2,emissiveMap:type2,alphaTest:.23,emissive:0xfffaf0,emissiveIntensity:.44,roughness:.4}));
 const children=[];
 styles.set(root,{mats,children});

 let id,extra=false,B,W,F,L,M,Addr,I;
 function section(key,guess=false){
  if(id){
   const group=new T.Group();group.name=(extra?'Conditional fronts • ':'Galleries • ')+id;group.userData={bid:id,guess:extra};
   for(const [i,b] of [B,W,F,L,M,Addr,I].entries()){
    if(!b.i.length)continue;
    const o=b.mesh(mats[i],mats[i].name);o.castShadow=i===0;group.add(o)
   }
   if(group.children.length){root.add(group);children.push([group,id])}
  }
  id=key;extra=guess;[B,W,F,L,M,Addr,I]=mats.map(()=>new Batch())
 }
 // u runs to the right as a visitor looks at the window, v points out.
 function line(a,b){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const c=(b[0]-a[0])/len,s=(b[1]-a[1])/len,rot=Math.atan2(s,c);
  const p=(u,v,h)=>[a[0]+c*u-s*v,h,a[1]+s*u+c*v];
  function box(u,v,y,w,d,h,col,m=B,angle=0){const [x,,z]=p(u,v,y);m.box(x,y,z,w,h,d,col,rot+angle)}
  const plate=(m,u,v,y,w,h,col,uv)=>m.quad(p(u-w/2,v,y),p(u+w/2,v,y),p(u+w/2,v,y+h),p(u-w/2,v,y+h),col,uv);
  const iron=0x30332e,brass=0xc59b63;
  function shop(start,end,k,depth=.34,height=4.7,shade=false,low=0){
   const rec=signs[k],market=rec.key.startsWith('mx-'),guess=rec.key.startsWith('in-'),tile=market?4:rec.tile>=0?rec.tile:photoOf[rec.kind]??5,base=parseInt(rec.color,16);
   const w=end-start,u=(start+end)*.5,h=height-low;
   const panel=rec.markURL?1.19:Math.min(.96,h*.226),lintel=height-panel;
   const n=market?2:Math.max(1,Math.round(w/((lintel-low)*1.61))),bay=w/n;
   const sill=low+.135;
   const edge=depth+.27;
   for(let j=0;j<n;j++){
    const left=start+bay*j,mid=left+bay*.5;
    const tileId=market?4:j%3===0?tile:(tile===0?4:tile===2?5:tile===4?0:tile);
    if(tile>=0)plate(W,mid,depth,sill,bay,lintel-sill,market?0x9dabbd:mul(0xffffff,.79+rnd()*.21),panels(2,3,tileId,.012,j%2));
    else box(mid,depth,sill,bay,.05,lintel-sill,rec.key==='kadena'?0x1e2b51:0x365466);
    const cols=guess?2:market?3:Math.max(3,Math.round(bay/1.76));
    for(let i=0;i<cols;i++){
     const x=left+bay*i/cols;
     box(x,depth+.135,low,i===0?.139:.055,.29,lintel-low,iron);
     if(!guess)box(x,edge+.021,sill,.023,.022,lintel-sill,brass)
    }
   }
   box(end,depth+.135,low,.14,.29,lintel-low,iron);
   box(u,depth+.04,low-.19,w,.56,.331,iron);
   box(u,edge-.035,low+.118,w,.14,.038,brass);
   box(u,edge-.019,lintel-.66,w,.071,.06,iron);
   box(u,depth+.115,lintel,w+.12,.52,panel,base);
   box(u,depth+.376,lintel+.019,w,.046,.023,brass);
   if(market){
    // Slatted bronze transom, red safety band, sliding entrance and recessed goods.
    for(let i=0;i<11;i++)box(u,depth+.381,lintel+.055+i*.071,w,.05,.021,0x84684b);
    box(u,depth+.34,2.01,w,.031,.083,0xc92e26);
    for(const dir of [-1,1]){
     box(u+dir*w/6,depth+.35,.14,.086,.055,lintel-.14,0x806848);
     box(u+dir*w*.235,depth+.268,2.55,w*.32,.043,.036,0xe2eef1,L);
    }
    const fruit=[0x7d913b,0xefaf29,0xb24925,0x839246,0xec6f21,0xc5ac5c];
    for(let j=0;j<3;j++){
     const x=u-Math.max(2.1,w*.26)+(j-1)*.596,z=depth+.127;
     box(x,z,.158,.58,.21,.581,0x624b37);
     for(let k=0;k<5;k++)box(x,z+.11,.205+.101*k,.576,.035,.077,0xa27d56);
     for(let k=0;k<8;k++)box(x-.24+.067*k,z+.028,.73,.067,.135,.077+.05*Math.sin(1.71*k)**2,fruit[j*2+k%2]);
     box(x,z+.137,.646,.144,.012,.073,0xf5ebca)
    }
    if(rec.accuracy==='photo'){
     const x=u-w*.33,z=depth+1.23;
     for(const dx of [-.339,.339])for(const dz of [0,-.555])box(x+dx,z+dz,.032,.034,.034,1.19,0xc0c5ba);
     box(x,z,.18,.699,.045,1.042,0xfffcf6);
     box(x,z+.029,.22,.635,.019,.96,0xab2822);
     box(x,z+.043,.28,.59,.017,.472,0xf4dfa3);
     plate(F,x,z+.061,.855,.61,.22,0xffffff,getUV(rec));
     box(u+w*.406,depth+.89,.039,.452,.44,.79,0x303638);
     box(u+w*.406,depth+.89,.828,.498,.462,.093,0x434847)
    }
   }
   const nameWidth=Math.min(w-.2,panel*(rec.key==='red-queen'?7.84:market?5.7:5.22));

   const uv=getUV(rec);
   if(rec.key==='harats'){
    for(let d of [-1,1])plate(F,u+w*d*.246,depth+.425,lintel+panel*.027,nameWidth*1.12,panel*.946,0xffffff,uv);
    box(u,depth+.414,.05,.43,.075,height-.03,0x985e41);
    for(let i=1;i<30;i++)box(u,depth+.457,.118*i,.43,.019,.012,0xc3a898);
   }else if(rec.key==='kakadu'){
    plate(F,u,depth+.425,lintel+panel*.027,nameWidth,panel*.946,0xffffff,uv);
    box(u,4,2.715,w-.55,.228,.516,0x282728);plate(F,u,4.124,2.749,3.12,.451,0xffffff,uv)
   }else plate(guess?I:rec.accuracy==='photo'?F:rec.accuracy==='location'?Addr:M,u,depth+.425,lintel+panel*.027,nameWidth,panel*.946,guess&&light(base)?0x2a2723:0xffffff,uv);
   box(u,depth+.187,height-.032,w+.21,.6,.052,iron);
   for(let j=0;j<2;j++){
    const x=u+(j-.5)*.24;
    box(x,edge+.125,.86,.036,.042,1.04,brass);
    box(x,edge+.04,1.79,.035,.15,.035,brass);
    box(x,edge+.04,.93,.035,.15,.035,brass);
   }
   box(u,edge+.016,low+.139,.07,.07,lintel-low-.14,iron);
   if(shade){
    const v=edge+.08,k=shade===2?.86:1.55,H=lintel+.016;
    const n=Math.max(1,Math.round(w/.4));
    for(let i=0;i<n;i++){
     let A=start+w*i/n,C=start+w*(i+1)/n;
     const tone=shade===2?base:i%2?mul(base,1.4):0xe9dfc9;
     B.quad(p(A,v,H),p(C,v,H),p(C,v+k,H-.36),p(A,v+k,H-.36),tone);
     plate(B,(A+C)/2,v+k,H-.55,C-A,.19,mul(tone,.87))
    }
    for(const x of [start+.125,end-.125])box(x,v+k*.5,H-.46,.08,k,.068,iron);
    box(u,v+k*.87,H-.416,w-.14,.052,.04,0xffe4ae,L)
   }else{
    box(u,edge+.05,lintel-.044,w-.16,.06,.044,0xffe4ae,L)
   }
  }
  // Polygonal lathe around local vertical; rings give table and lamp silhouettes.
  function lathe(x,z,rows,color,n=8,m=B){
   const ring=(r,h)=>Array.from({length:n},(_,i)=>p(x+r*Math.cos(i*τ/n),z+r*Math.sin(i*τ/n),h));
   let prev;
   for(let j=0;j<rows.length;j++){
    const [r,h,clr]=rows[j],R=ring(r,h);
    if(prev)for(let i=0;i<n;i++){
     const k=(i+1)%n;m.quad(prev[i],R[i],R[k],prev[k],clr||color)
    }
    prev=R
   }
   const [r,y,tone]=rows.at(-1);
   m.top([prev.map(([x,_,z])=>[x,z])],y,tone||color)
  }
  function plant(x,z,tall=false){
   const w=tall?.48:.29;
   lathe(x,z,[[w*.76,.022],[w,.67],[w,.74,0x958475]],0x62544b,8);
   lathe(x,z,[[w*.96,.742],[w*.93,.76]],0x403631);
   for(let i=0;i<26;i++){
    const a=τ*rnd(),l=(.33+rnd()*.78)*(tall?1.5:.85),r=w*rnd()+.19;
    const pt=(d,j,h)=>p(x+Math.sin(a)*d+Math.cos(a)*j,z+Math.cos(a)*d-Math.sin(a)*j,.76+h*l);
    const tone=[0x516437,0x657041,0x4d704c,0x768955][i%4];
    B.quad(pt(.1,-.03,0),pt(.1,.03,0),pt(r*.65,.111,.68),pt(r*.65,-.111,.68),mul(tone,.66));
    B.quad(pt(r*.65,-.111,.68),pt(r*.65,.111,.68),pt(r,.01,1),pt(r,-.01,1),tone)
   }
  }
  return {shop,len,box,p,plant,plate}
 }
 let g;
 // Build only the storefronts for which we have a façade or unit record.
 // Legible marks from floor plans are on a separate, optional mesh.
 for(const bid of new Set(signs.map(s=>s.bid))){
  for(const guess of [false,true]){
  section(bid,guess);
  for(const [i,s] of signs.entries()){
   if(s.bid!==bid||s.embedded||guess!==s.key.startsWith('in-'))continue;
   g=line(s.fromXZ,s.toXZ);
   if(s.bottom){
    const mid=g.len/2, span=s.height-s.bottom;
    g.box(mid,s.depth+.1,s.bottom,g.len,.47,span,parseInt(s.color,16));
    g.plate(F,mid,s.depth+.39,s.bottom+.07,g.len-.12,span-.14,0xffffff,getUV(s))
   }else{
    g.shop(0,g.len,i,s.depth,s.height,s.shade);
    if(guess&&i%3===0&&!s.located)for(const x of [.42,g.len-.42])g.plant(x,s.depth+.72)
   }
  }
  }
 }
 // Bell-shaped northern ballroom and river lounge. The limestone fins
 // continue to project through the glazing. Keep the doors clear.
 section('w670824807');
 const a=.538608608,c=Math.cos(a),s=Math.sin(a);
 const kula=(x,z)=>[-272.36+c*x-s*z,80.37+s*x+c*z];
 for(const [x,z,u,v,tile] of [[-14.5,-61.5,-16.1,-54.5,5],[-16.1,-54.5,-17.45,-45.2,2],
  [-17.45,-45.2,-17.85,-31.8,5],[-18.4,-19,-19.25,-8,2],[-19.25,-8,-19.45,4,5],[-19.45,4,-18.6,14.1,0]]){
  g=line(kula(x,z),kula(u,v));
  const n=Math.max(1,Math.round(g.len/5.6));
  for(let j=0;j<n;j++){
   const k=g.len/n;
   g.plate(W,k*(j+.5),.09,.53,k-.06,2.61,0xc0c0c0,panels(2,3,tile,.023,j%2));
   g.plate(W,k*(j+.5),.09,3.75,k-.06,3.98,0xb1b1b1,panels(2,3,tile===5?2:5,.038,!(j%2)))
  }
 }
 g=line(kula(-17.45,-45.2),kula(-17.85,-31.8));

 g=line(kula(-19.25,-8),kula(-19.45,4));

 g.box(6,1.03,3.416,8.1,2.36,.137,0x353330);
 g.box(6,2.14,3.53,8.08,.12,.87,0x32403f);

 g.box(6,2.09,3.4,7.99,.049,.043,0xfde5c6,L);
 // Galerija. The outer wall is multi-segmented, with a glazed centre
 // portal and four sandstone colonnades. Work in each bay's own axes.
 section('w542341429');
 // Additional revolving-door vestibules below the existing mall wordmark.
 const A=Math.atan2(.816,-.578),C=Math.cos(A),S=Math.sin(A);
 const portal=u=>[-308.41+C*u+S*2.28,141.7+S*u-C*2.28];
 g=line(portal(147),portal(169));
 for(let j=0;j<4;j++){
  const k=2.75+j*5.5;
  g.plate(W,k,.07,.07,5.5,4.33,0xeeeeee,panels(2,3,j%3===0?3:5,.017,j%2));
  g.box(k,.26,3.38,5.5,.4,.32,0x364144);g.box(k,.46,3.36,5.48,.1,.041,0xffdb98,L);
  for(let r=-2;r<=2;r++)g.box(k+r*1.35,.24,.0,.08,.28,4.35,0x41494b)
 }
 g.plant(1.48,4.58,true);g.plant(20.52,4.58,true);
 section(null);
 root.add(summerTerraces());
 return root
}
export function setRetailLight(group,dusk){
 const state=styles.get(group);if(!state)return;
 const m=state.mats;
 const k=Number(dusk),mix=(a,b)=>a+(b-a)*k;
 m[1].emissiveIntensity=mix(.30,1.13);
 m[6].emissiveIntensity=m[4].emissiveIntensity=m[2].emissiveIntensity=mix(.44,1.36);
 m[3].emissiveIntensity=mix(.33,2.45);
}
export function updateRetail(group,district,allowPlans=group.userData.planMarks??false,summer=group.userData.summer??true,brands=group.userData.brands??true,infill=group.userData.infill??true){
 Object.assign(group.userData,{planMarks:allowPlans,summer,brands,infill});
 const collection=group.getObjectByName('Summer terraces');
 if(collection){
  collection.visible=summer;
  for(const terrace of collection.children)terrace.visible=!district.models.get(terrace.userData.bid)?.override
 }
 const state=styles.get(group);if(!state)return;
 for(const [child,id] of state.children){
  child.visible=!district.models.get(id)?.override&&(infill||!child.userData.guess);
  for(const obj of child.children)if(obj.material===state.mats[4])obj.visible=allowPlans;else if(obj.material===state.mats[5])obj.visible=brands
 }
}
