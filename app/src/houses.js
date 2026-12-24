import * as T from 'three';
import {Batch,localBox,random,along,mul,solidMat} from './geo.js';

// Facade atlas generated once. All panes, frames, curtains and reveals are drawn
// from elementary shapes, no photography or third-party facade textures.
const colors=[
 ['#e7e1d7','#3a505e','#aac3cc'], ['#d3d5cf','#27404c','#6591a1'],
 ['#525966','#233344','#9cabb2'], ['#c59572','#3c4248','#93aab6'],
 ['#e2cbab','#394b52','#8ea8b5'], ['#c6b8a4','#48515b','#afbec6'],
 ['#636468','#263c47','#779baa'],['#825f42','#1f3643','#b2bfc1']
];
let fm;
function facadeMat(){
 if(fm)return fm;
 let el=document.createElement('canvas'),p=el.getContext('2d');el.width=2048;el.height=2048;
 let rnd=random(7261);
 const rect=(c,x,y,w,h)=>{p.fillStyle=c;p.fillRect(x,y,w,h)};
 for(let row=0;row<16;row++)for(let j=0;j<16;j++){
  const [stone,dark,light]=colors[row%8];p.save();p.translate(j*128,row*128);
  const glass=[1,6,7].includes(row%8), ground=row>7, context=row===5;
  let side=ground?3:context?24:glass?1:10, top=ground?9:glass?3:12, w=128-2*side,h=ground?117:context?79:glass?121:103;
  rect(stone,0,0,128,128);rect('#202f39',side-2,top-3,w+4,h+5);
  const col=p.createLinearGradient(0,top,0,top+h);col.addColorStop(0,dark);col.addColorStop(.28,light);col.addColorStop(1,dark);
  rect(col,side,top,w,h);
  rect('rgba(10,25,32,'+rnd()*.45+')',side,top,w,h);
  if(rnd()>.31){let factor=rnd(),ht=h*(.25+.75*rnd());rect('rgba(221,217,197,'+(.18+factor*.53)+')',side,top,w*.46,ht);for(let n=side+3;n<side+w*.45;n+=6)rect('#19273422',n,top,2,ht)}
  if(rnd()>.66)rect('#fce9cc58',side+w*.55,top,w*.45,h);
  if(!ground && !context)rect('#162f3d87',side,top+h*.73,w,h*.27);
  for(let f of glass?[.33,.67]:[.5]){rect('#22303b',side+w*f-2,top,4,h);rect('#c5d3d1',side+w*f,top,1,h)}
  rect('#1f2b37af',side,top,w,6);rect('#1a2e3b45',0,0,128,4);rect('#fffbef80',0,125,128,3);
  if(ground){rect('#252c34',side,top+18,w,4);rect('#ccb692',1,0,126,4)}
  p.restore()
 }
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.anisotropy=4;tex.name='Window bays';
 fm=new T.MeshStandardMaterial({map:tex,vertexColors:true,side:T.DoubleSide,roughness:.58,metalness:.06});return fm
}
function style(b,L){
 const n=b.name;
 if(/Terraces|Riviera|Perla|Bella|Dolce|Bonaca|Azura/.test(n))return ['ribbon',1,0xf5f2e7,0x7094a1];
 if(/Residences [AB]$/.test(n))return ['wrap',6,0xeedfc4,0x52717b];
 if(/Eden|Iris|Nika|Thalia/.test(n))return ['frames',6,0xf3efe4,0x9b816a];
 if(/Aria|Terra$/.test(n))return ['brick',0,0xf4f0e5,0xb36a45];
 if(/Vista/.test(n))return ['pale',2,0x495361,0xcacdd0];
 if(/Parkview|Arcadia|Aurora|Verde/.test(n))return ['pier',0,0xf0f0e8,0x525d64];
 if(/Aqua/.test(n))return ['pier',4,0xf5eee4,0xc99564];
 if(/Simfonija|Victoria|Magnolia|Queen/.test(n))return ['stone',4,0xf4ead8,0x79624f];
 if(/Metropolitan/.test(n))return ['metro',0,0xd4d3cb,0x4c5054];
 if(/Sole|Scala/.test(n)||(/King/.test(n)&&L<13))return ['stone',3,0xba795a,0x9c5e40];
 if(/Apollo/.test(n))return ['gold',7,0xb69256,0xe2c993];
 if(b.role==='bw')return ['stone',0,0xebe6d9,0x907658];
 if(b.kind==='bridge')return ['sky',1,0x55666a,0xc5c8c0];
 return b.role==='civic'||b.kind==='commercial'||b.kind==='retail'?['mall',7,0xcfc4ad,0x696b65]:['city',5,0xd2cabb,0xbd8166];
}
export function house(b){
 const group=new T.Group(),body=new Batch(),win=new Batch(),rnd=random(parseInt(b.id.slice(1))||122);
 let parts=b.parts.length?b.parts:[[b.foot,b.levels,b.height]];
 for(let [foot,L,H] of parts){
  let [family,profile,stone,trim]=style(b,L),city=family==='city',sky=b.kind==='bridge',base=sky?H-4.6:0;
  if(sky)L=1;
  let fh=(H-base)/L,edges=foot[0],x0=0,z0=0;
  if(L<3 && b.role==='bw' && family!=='gold')profile=6;
  for(let ring of foot)ring.forEach(([x,z],i)=>{
    let a=[x,z],c=ring[(i+1)%ring.length],dx=c[0]-x,dz=c[1]-z,len=Math.hypot(dx,dz);if(len<.08)return;
    const nx=dz/len,nz=-dx/len;
    const bands=family==='metro'||family==='brick',frame=family==='frames',ribbon=family==='ribbon'||family==='wrap',long=len>8;
    const count=Math.max(1,Math.round(len/(city?3.2:3.05))),offset=rnd()*.98;
    const strip=(y,h,d,w,color,st=0,en=1)=>body.strip(along(a,c,st),along(a,c,en),d,w,y,h,color);
    if(len<1.6){body.quad([x,base,z],[x,H,z],[c[0],H,c[1]],[c[0],base,c[1]],stone);return}
    const accent=family==='pale'&&len<3.7||family==='pier'&&len<2.8;
    const tint=city?mul([1,.96,.89],.85+rnd()*.2):0xffffff;
    for(let j=0;j<L;j++){
     let y=base+j*fh,Y=y+fh,level=j===0 && !city;
     let row=(level?8:0)+(j>=L-2&&family==='brick'?3:j===L-1&&family==='stone'&&L>4?7:profile);
     let u=offset+Math.floor(rnd()*16)/16,v=1-(row+.986)/16,V=1-(row+.013)/16,U=u+count/16;
     if(accent)body.quad([x,y,z],[x,Y,z],[c[0],Y,c[1]],[c[0],y,c[1]],family==='pale'?trim:stone);
     else win.quad([x,y,z],[x,Y,z],[c[0],Y,c[1]],[c[0],y,c[1]],tint,[u,v,u,V,U,V,U,v]);
     if(city||L===1||len<2.4)continue;
     if(j===0||j===L-1||bands&&j%3===2||ribbon||family==='stone'&&j%2===1){
      let rim=j===L-1?.89:j===0?.55:.31;
      strip(Y-(bands?.43:.22),bands?.43:.22,rim/2-.06,rim+.12,(family==='metro'||family==='brick'&&j>=L-2)?trim:stone)
     }
     if(j===0 || L<4 || !long)continue;
     const balcony=(t0,t1,depth)=>{
      if(t1<=t0)return;
      strip(y-.12,.23,depth*.5,depth+.12,stone,t0,t1);
      strip(y+.11,.86,depth-.08,.09,ribbon?trim:0x68828d,t0,t1);
      strip(y+.95,.082,depth-.08,.13,0xaab5b6,t0,t1)
     };
     if(ribbon){
      let mod=((j/3|0)+i)%4,d=family==='wrap'?1.55:1.75+mod*.41;
      let gap=family==='wrap'?.24:.05;
      balcony(mod===1?gap:0,mod===2?1-gap:1,d);
     }else if(['pier','pale','stone'].includes(family)&&len>9){
      let full=Math.min(.40,(family==='stone'?4.4:5.6)/len);
      balcony(.025,full,1.22);if(len>18)balcony(1-full,.975,1.21)
     }
    }
    if(!city && !sky && L>=3 && len>=4.5 && !ribbon){
     const n=family==='gold'?Math.ceil(len/.9):Math.max(1,Math.round(len/(frame?4.7:family==='stone'?5.8:6.25)));
     for(let q=0;q<n;q++){
      let thick=frame?.72:family==='pier'?.48:family==='gold'?.25:.31;
      const s=(q+.12)/n;
      strip(0,H+(frame?1.38:.32),.18,frame?.78:.46,family==='pier'&&q%3===1?trim:stone,s,s+thick/len);
     }
     if(frame)strip(H+1.14,.42,-.8,3.8,stone);
    }
    if(family==='gold'){
     let segments=Math.max(2,Math.round(len/2));
     for(let j=0;j<segments;j++)strip(1.7,H-1.6,.18,.47,j%2?stone:trim,j/segments,(j+.83)/segments)
    }
    if(len>1)strip(H,.46,-.1,.38,city?0xa9a59c:0xe1e0d9);
  });
  const roof=city&&(L<5)&&rnd()>.47?0xb48168:family==='mall'?0xb4b5a3:0xc9c9c1;
  body.top(foot,H,roof);
  if(sky)body.top(foot,base,0x747c7a);
  let [cx,cz,w,d,an]=localBox(edges);
  if(L>2 && w>7 && d>5 && !sky){
   if(edges.length>6){const [x,z]=edges[0];cx=cx*.5+x*.5;cz=cz*.5+z*.5}
   let pt=new T.Vector2(cx,cz);
   function inside(x,z){let v=false;for(let i=0,j=edges.length-1;i<edges.length;j=i++){let [u,y]=edges[i],[a,b]=edges[j];if((y>z)!=(b>z)&&x<(a-u)*(z-y)/(b-y)+u)v=!v}return v}
   if(!inside(cx,cz)||![[-3,2],[3,2],[-3,-2],[3,-2]].every(([dx,dz])=>inside(cx+dx,cz+dz)))continue;
   let sw=Math.min(9.2,w*.37),sd=Math.min(5.5,d*.37),sh=city?1.3:2.65;
   body.box(cx,H,cz,sw,sh,sd,0x969da0,an);body.box(cx,H+sh,cz,sw+.4,.21,sd+.4,0xdad9d0,an);
   for(let q=-1;q<=1;q++){
    let xx=cx+Math.cos(an)*sw*.28*q,zz=cz+Math.sin(an)*sw*.28*q;
    body.box(xx,H+sh+.21,zz,1.08,.38,1.35,0x8c9495,an)
   }
  }
 }
 if(body.p.length)group.add(body.mesh(solidMat,'Roof and balconies'));
 if(win.p.length)group.add(win.mesh(facadeMat(),'Windows'));
 return group;
}
