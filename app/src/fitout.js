// Furniture kits for walk-in rooms. Everything is generic and synthetic:
// the trade is known, the real layout of a given shop is not.
// Local metres: x along the glass, z = 0 on the glass and negative inside.
import * as T from 'three';
import {random} from './geo.js';
import {figure} from './walkers.js';
const {sin,cos,PI,hypot,min,max,round,floor,ceil,abs}=Math,TAU=PI*2;
const cache=new Map();
const rgb=c=>{if(Array.isArray(c))return c;if(!cache.has(c))cache.set(c,new T.Color(c).toArray());return cache.get(c)};
const mul=(c,k)=>rgb(c).map(v=>v*k);
export const FLOOR=.146;

// 4 × 4 atlas of floors, boards, screens and pictures, drawn at start-up.
const cells={white:0,planks:1,terrazzo:2,stone:3,check:4,menu:5,artA:6,artB:7,artC:8,screen:9,brick:10,slats:11,rates:12,mat:13,leaves:14,rug:15};
let atlas;
export function fitoutAtlas(){
 if(atlas)return atlas;
 const S=512,c=document.createElement('canvas');c.width=c.height=S*4;
 const p=c.getContext('2d'),rnd=random(5417);
 const R=(col,x,y,w,h)=>{p.fillStyle=col;p.fillRect(x,y,w,h)};
 const cell=(name,draw)=>{const i=cells[name];p.save();p.beginPath();p.rect(i%4*S,(i>>2)*S,S,S);p.clip();p.translate(i%4*S,(i>>2)*S);draw();p.restore()};
 const tone=(l,s=0,h=30)=>`hsl(${h} ${s}% ${l}%)`;
 cell('white',()=>R('#fff',0,0,S,S));
 cell('planks',()=>{
  for(let i=0;i<8;i++)for(let j=0;j<2;j++){
   const y=i*64,x=j*256+(i%2)*128-(i%2&&j?0:0),l=71+rnd()*15;
   for(const o of [x,x-S]){
    R(tone(l,27,31),o,y,256,64);
    for(let k=0;k<9;k++)R(`rgba(90,60,30,${.05+.08*rnd()})`,o,y+rnd()*62,256,1+rnd()*2);
    R('rgba(40,25,12,.55)',o,y,256,2);R('rgba(40,25,12,.5)',o,y,2,64)
   }
  }
 });
 cell('terrazzo',()=>{R(tone(88,5,40),0,0,S,S);for(let i=0;i<900;i++){p.fillStyle=tone(40+rnd()*50,14,20+rnd()*180);p.beginPath();p.ellipse(rnd()*S,rnd()*S,2+rnd()*6,1+rnd()*4,rnd()*3,0,TAU);p.fill()}});
 cell('stone',()=>{
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){R(tone(84+rnd()*7,7,38),i*256,j*256,256,256);
   for(let k=0;k<16;k++){p.strokeStyle=`rgba(120,110,95,${.05+rnd()*.1})`;p.lineWidth=1+rnd()*3;p.beginPath();const x=i*256+rnd()*256,y=j*256+rnd()*256;p.moveTo(x,y);p.quadraticCurveTo(x+60*rnd(),y+80*rnd(),x+120*rnd()-60,y+120*rnd());p.stroke()}
   R('#8f8a80',i*256,j*256,256,3);R('#8f8a80',i*256,j*256,3,256)}
 });
 cell('check',()=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++)R((i+j)%2?tone(24,4):tone(90,6),i*128,j*128,128,128)});
 cell('menu',()=>{
  R('#22282a',0,0,S,S);p.fillStyle='#f3e8cd';p.font='700 46px Georgia';p.textAlign='center';p.fillText('МЕНИ',S/2,62);R('#c69a5b',196,80,120,4);
  p.font='26px Georgia';
  ['Еспресо','Капућино','Домаћа кафа','Чај','Лимунада','Кроасан','Пита','Торта','Сендвич','Салата'].forEach((t,i)=>{p.textAlign='left';p.fillText(t,46,130+i*38);p.textAlign='right';for(let x=250;x<410;x+=12)R('#7d7a6c',x,126+i*38,3,3);p.fillText('· · ·',466,130+i*38)})
 });
 const art=(name,bg,f)=>cell(name,()=>{R(bg,0,0,S,S);f()});
 art('artA','#e9dfcb',()=>{for(const [x,y,r,q] of [[190,200,130,'#c9643f'],[320,310,110,'#2d5a63'],[250,390,70,'#d9a441']]){p.fillStyle=q;p.beginPath();p.arc(x,y,r,0,TAU);p.fill()}R('#2b2b2b',120,440,270,5)});
 art('artB','#a9c3cb',()=>{for(let i=0;i<7;i++){p.fillStyle=['#7f9ea8','#587f8c','#3d6473','#e2c48f','#c89a62','#3f6169','#29474f'][i];p.beginPath();p.moveTo(0,S);for(let x=0;x<=S;x+=16)p.lineTo(x,170+i*48+34*sin(x*.011*(1+i*.3)+i*2));p.lineTo(S,S);p.fill()}p.fillStyle='#f7ecd0';p.beginPath();p.arc(380,100,44,0,TAU);p.fill()});
 art('artC','#f3efe8',()=>{for(let i=0;i<46;i++){p.strokeStyle=['#1f2d3a','#b4472e','#d8a93d','#5b7f73'][i%4];p.lineWidth=2+rnd()*13;p.beginPath();p.moveTo(rnd()*S,rnd()*S);p.bezierCurveTo(rnd()*S,rnd()*S,rnd()*S,rnd()*S,rnd()*S,rnd()*S);p.stroke()}});
 cell('screen',()=>{const g=p.createLinearGradient(0,0,S,S);g.addColorStop(0,'#1c4a63');g.addColorStop(1,'#4fa3a0');p.fillStyle=g;p.fillRect(0,0,S,S);R('#eef6f5',40,60,250,34);for(let i=0;i<6;i++)R('rgba(255,255,255,.55)',40,130+i*42,120+rnd()*300,14);R('#f0b45c',330,330,130,120)});
 cell('brick',()=>{R('#b9ab9b',0,0,S,S);for(let i=0;i<12;i++)for(let j=-1;j<4;j++){const y=i*S/12;R(tone(44+rnd()*13,38,14+rnd()*8),j*128+(i%2)*64+3,y+3,122,S/12-6);if(i%2&&j===3)R(tone(48,38,15),j*128+67,y+3,61,S/12-6)}});
 cell('slats',()=>{for(let i=0;i<16;i++){R(tone(52+rnd()*9,38,28),i*32,0,24,S);R('#2c2018',i*32+24,0,8,S)}});
 cell('rates',()=>{R('#10181f',0,0,S,S);p.font='700 40px Arial';p.textAlign='left';['EUR','USD','CHF','GBP','HUF','BAM'].forEach((t,i)=>{p.fillStyle='#f0c66b';p.fillText(t,50,90+i*70);p.fillStyle='#7fe0b0';p.fillText('— , —',210,90+i*70);p.fillText('— , —',350,90+i*70)})});
 cell('mat',()=>{R(tone(30,3),0,0,S,S);for(let i=0;i<3000;i++)R(`rgba(255,255,255,${rnd()*.12})`,rnd()*S,rnd()*S,2,2);R('#1d1d1d',0,0,S,3);R('#1d1d1d',0,0,3,S)});
 cell('leaves',()=>{R('#24371f',0,0,S,S);for(let i=0;i<1500;i++){p.fillStyle=tone(20+rnd()*30,40,80+rnd()*40);p.beginPath();p.ellipse(rnd()*S,rnd()*S,14+rnd()*10,5+rnd()*5,rnd()*TAU,0,TAU);p.fill()}});
 cell('rug',()=>{R('#a9543f',0,0,S,S);R('#e6d4b1',24,24,S-48,S-48);R('#33505a',44,44,S-88,S-88);for(let i=0;i<4;i++)for(let j=0;j<4;j++){p.save();p.translate(110+i*98,110+j*98);p.rotate(PI/4);R('#e6d4b1',-28,-28,56,56);R('#a9543f',-17,-17,34,34);p.restore()}});
 atlas=new T.CanvasTexture(c);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;atlas.name='Walk-in rooms • synthetic atlas';return atlas
}
export const uvOf=(name,a=0,b=0,A=1,B=1)=>{const i=cells[name],e=.004,m=v=>e+v*(1-2*e),X=i%4,Y=i>>2;const U=v=>(X+m(v))/4,V=v=>1-(Y+1-m(v))/4;return [U(a),V(b),U(A),V(b),U(A),V(B),U(a),V(B)]};
const plain=uvOf('white',.5,.5,.5,.5);

export class Build{
 constructor(){this.P=[];this.N=[];this.C=[];this.UV=[];this.I=[];this.G=[];this.o=[0,0,1,0]}
 // Run fn in a frame turned by rot about the vertical.
 at(x,z,rot,fn){
  const old=this.o,[ox,oz,c,s]=old,C=cos(rot),S=sin(rot);
  this.o=[ox+c*x-s*z,oz+s*x+c*z,c*C-s*S,s*C+c*S];fn();this.o=old
 }
 pt(x,y,z){const [ox,oz,c,s]=this.o;return [ox+c*x-s*z,y,oz+s*x+c*z]}
 // glow 0 is lit by the room, 1 shows its own colour.
 face(a,b,c,d,n,col,uv=plain,glow=0){
  const k=this.P.length/3,q=rgb(col),[,,C,S]=this.o,N=[C*n[0]-S*n[2],n[1],S*n[0]+C*n[2]];
  for(const v of [a,b,c,d]){this.P.push(...this.pt(...v));this.N.push(...N);this.C.push(...q);this.G.push(glow)}
  this.UV.push(...uv);this.I.push(k,k+1,k+2,k,k+2,k+3)
 }
 box(x,z,y,w,d,h,col,{glow=0,front=null,top=null,low=y<.2}={}){
  const X=x-w/2,U=x+w/2,Z=z-d/2,V=z+d/2,Y=y+h;
  this.face([X,y,V],[U,y,V],[U,Y,V],[X,Y,V],[0,0,1],front?0xffffff:col,front?uvOf(front):plain,glow);
  this.face([U,y,Z],[X,y,Z],[X,Y,Z],[U,Y,Z],[0,0,-1],col,plain,glow);
  this.face([U,y,V],[U,y,Z],[U,Y,Z],[U,Y,V],[1,0,0],col,plain,glow);
  this.face([X,y,Z],[X,y,V],[X,Y,V],[X,Y,Z],[-1,0,0],col,plain,glow);
  this.face([X,Y,V],[U,Y,V],[U,Y,Z],[X,Y,Z],[0,1,0],top?0xffffff:col,top?uvOf(top):plain,glow);
  if(!low)this.face([X,y,Z],[U,y,Z],[U,y,V],[X,y,V],[0,-1,0],col,plain,glow)
 }
 lathe(x,z,rows,col,n=10,glow=0){
  for(let i=1;i<rows.length;i++){
   const [r,y,tone]=rows[i],[q,h]=rows[i-1],c=tone??col;
   for(let k=0;k<n;k++){
    const a=k*TAU/n,b=(k+1)*TAU/n,m=(a+b)/2,l=hypot(y-h,r-q)||1;
    this.face([x+q*cos(a),h,z+q*sin(a)],[x+q*cos(b),h,z+q*sin(b)],[x+r*cos(b),y,z+r*sin(b)],[x+r*cos(a),y,z+r*sin(a)],[cos(m)*(y-h)/l,(q-r)/l,sin(m)*(y-h)/l],c,plain,glow)
   }
  }
 }
 cyl(x,z,y,r,h,col,n=10,glow=0){this.lathe(x,z,[[0,y],[r,y],[r,y+h],[0,y+h]],col,n,glow)}
 ball(x,z,y,r,col,h=r,n=8,glow=0){this.lathe(x,z,[-1,-.7,0,.7,1].map(t=>[r*Math.sqrt(1-t*t),y+h*t]),col,n,glow)}
 poster(x,z,y,w,h,name,glow=0,a=0,b=0,A=1,B=1){this.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],[0,0,1],0xffffff,uvOf(name,a,b,A,B),glow)}
 frame(x,z,y,w,h,name,col=0x2b2622,glow=0){this.box(x,z-.02,y-.04,w+.08,.03,h+.08,col);this.poster(x,z+.006,y,w,h,name,glow)}
 person(x,z,turn,look,seat=false,y=0){
  const f=figure(look,{seat,turn:x*3+z,fine:!this.coarse}),k=this.P.length/3,c=cos(turn),s=sin(turn),[,,C,S]=this.o;
  for(let i=0;i<f.P.length;i+=3){
   const a=[f.P[i]*c+f.P[i+2]*s,f.P[i+1],f.P[i+2]*c-f.P[i]*s],n=[f.N[i]*c+f.N[i+2]*s,f.N[i+1],f.N[i+2]*c-f.N[i]*s];
   this.P.push(...this.pt(x+a[0],FLOOR+y+a[1],z+a[2]));this.N.push(C*n[0]-S*n[2],n[1],S*n[0]+C*n[2]);
   this.C.push(f.C[i],f.C[i+1],f.C[i+2]);this.UV.push(plain[0],plain[1]);this.G.push(0)
  }
  for(const i of f.I)this.I.push(k+i)
 }
}

const themes={
 cafe:['planks',0xffffff,0xeae0cf,0x4d6358,'slats'],bakery:['check',0xf3ede2,0xf1e4cc,0xa86c3c,'brick'],restaurant:['planks',0xb58a66,0xd9cdb8,0x553c34,'slats'],
 bar:['planks',0xa87a58,0x6b5f5a,0x2c3a3a,'brick'],wine:['planks',0xb0815a,0xd8cab3,0x5b2932,'brick'],tea:['planks',0xe8d8bd,0xdfe0cc,0x5c6b48,'slats'],
 market:['terrazzo',0xffffff,0xf4f3ee,0xc2362c,null],fashion:['stone',0xffffff,0xf2eee7,0x8c7a69,null],shoes:['planks',0xffffff,0xefe9df,0x6f5846,null],
 sport:['mat',0xffffff,0xe9ecec,0x1f5d7a,null],bikes:['mat',0xffffff,0xe5e5e0,0xa14b2a,'brick'],pharmacy:['stone',0xffffff,0xf5f8f6,0x2d8a6b,null],
 optics:['planks',0xffffff,0xf1f1ec,0x3b5a6b,null],jewelry:['stone',0xf0e6d6,0xe6dccb,0x33302e,null],bank:['stone',0xffffff,0xeef0ef,0x24506e,'slats'],
 office:['mat',0xcfd4d4,0xeff0ec,0x35586a,'slats'],flowers:['stone',0xe6e6dc,0xe5ead9,0x516b45,'leaves'],beauty:['planks',0xfff3e8,0xf3e7e1,0xa9766c,null],
 clinic:['terrazzo',0xffffff,0xf4f8f8,0x3e8792,null],gym:['mat',0xffffff,0xd9dbd9,0xc7862c,'brick'],kids:['planks',0xffffff,0xf7f0dc,0x5b9aa8,null],
 home:['planks',0xffffff,0xece6db,0x7a6b58,'brick'],tech:['terrazzo',0xffffff,0xf0f2f3,0x2c3e4c,null],gallery:['planks',0xe9e2d6,0xfafaf7,0x333333,null],
 books:['planks',0xd7b48c,0xe9dfcb,0x3f5146,null],toys:['planks',0xffffff,0xf8efd8,0xc75b3c,null],gifts:['planks',0xffffff,0xf2e7df,0x8b4a55,null],
 laundry:['check',0xffffff,0xeef3f5,0x2f7396,null],pets:['stone',0xffffff,0xf2efdf,0x6f8f4e,null],cars:['stone',0xffffff,0xeceeee,0x2a3036,null]
};
export const guests=[
 [0xe8e3cf,0x40516a,0x302119,0xd19a73,0xedece2,'b',1,1],[0x9f4d36,0x2d4556,0x30231d,0xcd8860,0xddcdb3,'',1,1],
 [0x548278,0x282728,0x5c3626,0xc1896c,0x353331,'fl',1,1],[0xf1dfd3,0x7d614e,0x382722,0xe9aa85,0xf0f0e2,'fp',1,1],
 [0x556b88,0x353c3e,0x302c28,0xae7350,0x473329,'l',1,1],[0xdec99d,0x272c39,0x211c19,0xb07a55,0x47474a,'fl',1,1]
];
export const staff=(col,f)=>[col,0x26282b,f?0x4a2c20:0x2a211c,f?0xe3b08e:0xd09a76,0x222222,f?'flp':'l',1,1];
export const goods={
 box:[.12,.2,.22,[0xc8452f,0x2f6e9e,0xe5b53c,0x3f8a57,0xe9e4d6,0x7a4a86,0xd9763a]],bottle:[.085,.27,.085,[0x26402b,0x3a1c1d,0x6d7d4a,0x7b4b1d,0xb9c6b4]],
 jar:[.115,.16,.115,[0xb5803f,0x7c8b45,0xa4482e,0xd8c08a,0x5f4630]],book:[.038,.22,.16,[0x8f3b2c,0x2b4d66,0xd9c08b,0x35604b,0x643b5a,0xe7e0cf,0x1f2a33]],
 shoe:[.13,.095,.27,[0xf0eee9,0x2b2b2d,0x8a5a37,0xb44434,0x3f5f7c,0xcbb99a]],cloth:[.29,.13,.3,[0xe7e1d5,0x354658,0x99a590,0xb96b52,0xc9a86c,0x2b2b2e]],
 bread:[.19,.1,.27,[0xb87836,0xcf9a53,0x9a5f29,0xdcae69]],toy:[.2,.21,.17,[0xd9483b,0xf0b93a,0x3b86b5,0x5da65a,0xe78aa0,0xf0e2c4]],
 gift:[.2,.18,.18,[0xd9c4a4,0x8b4a55,0x4a6d70,0xe9e0d0,0xc68a4b]],care:[.075,.17,.07,[0xf4f2ee,0xe7c4c0,0xbcd8d2,0xe6d8a8,0xa9bfd6]],
 device:[.24,.17,.1,[0x25282b,0xdfe2e4,0x3a4a5a]],tin:[.1,.13,.1,[0x46644c,0x7b3a34,0xc6a45a,0x2f4858,0xe5ddc8]],fruit:[.11,.09,.11,[0x7d913b,0xefaf29,0xb24925,0xec6f21,0xc5ac5c]]
};

export function furnish(rec){
 const b=new Build(),rnd=random(9001+rec.index*37),W=rec.w,F=rec.depth,D=rec.D+F,H=rec.lintel-FLOOR-.02,mid=W/2;
 const kind=themes[rec.kind]?rec.kind:'fashion',[floorCell,floorTint,wall,accent,featured]=themes[kind];
 const solids=[],lamps=[],cars=[],pick=a=>a[floor(rnd()*a.length)];
 const y0=FLOOR;
 // The way from the door stays open.
 const lane=[mid-.85,mid+.85,-2.3,0];
 function room(x,z,w,d,gap=0,door=true){
  const a=[x-w/2-gap,x+w/2+gap,z-d/2-gap,z+d/2+gap];
  if(a[0]<.0||a[1]>W||a[2]<-D||a[3]>-.25)return false;
  const hit=q=>a[0]<q[1]-.001&&a[1]>q[0]+.001&&a[2]<q[3]-.001&&a[3]>q[2]+.001;
  return !(door&&hit(lane))&&!solids.some(hit)
 }
 function put(x,z,w,d,draw,{gap=0,rot=0,solid=true}={}){
  if(!room(x,z,w,d,gap))return false;
  if(solid)solids.push([x-w/2,x+w/2,z-d/2,z+d/2]);
  b.at(x,z,rot,draw);return true
 }
 // Walls: u runs along the wall, v into the room.
 const sides={left:[0,0,-PI/2,D],right:[W,-D,PI/2,D],back:[0,-D,0,W]};
 function run(side,a,e,d,draw){
  const [ox,oz,rot,len]=sides[side];a=max(a,.02);e=min(e,len-.02);if(e-a<.5)return false;
  const m=(a+e)/2,x=side==='back'?m:side==='left'?d/2:W-d/2,z=side==='back'?-D+d/2:side==='left'?-m:-D+m;
  const w=side==='back'?e-a:d,l=side==='back'?d:e-a;
  if(!room(x,z,w-.02,l-.02))return false;
  solids.push([x-w/2,x+w/2,z-l/2,z+l/2]);
  b.at(ox,oz,rot,()=>b.at(a,0,0,()=>draw(e-a)));return true
 }
 function stock(x0,x1,z,y,type,high=1){
  const [w,h,d,cols]=goods[type];let c=pick(cols),left=0;
  for(let x=x0+w/2;x<=x1-w/2+.001;x+=w*1.13){
   if(left--<=0){c=pick(cols);left=type==='book'?0:floor(rnd()*4);if(rnd()<.05)continue}
   const k=(.86+.2*rnd())*high,s=.9+.14*rnd();
   if(type==='bottle'){b.lathe(x,z,[[w*.42,y],[w*.42,y+h*.6],[w*.15,y+h*.78],[w*.15,y+h]],mul(c,s),5);continue}
   if(type==='bread'||type==='fruit'){b.ball(x,z,y+h*.5,w*.5,mul(c,s),h*.55,6);continue}
   if(type==='shoe'){b.box(x,z,y,w*.8,d,h*.4,mul(c,s));b.box(x,z-d*.27,y+h*.4,w*.75,d*.45,h*.6,mul(c,s*.9));continue}
   b.box(x,z,y,w,d,h*k,mul(c,s),{low:true});
   if(type==='gift'){b.box(x,z,y,w*.16,d+.01,h*k+.01,0xf3eadb,{low:true})}
  }
 }
 function shelves(len,type,{levels=5,d=.42,h=min(2.15,H-.25),wood=0xb48a60,back=accent,step=null}={}){
  b.box(len/2,.02,y0,len,.04,h,back);
  const n=ceil(len/1.25);for(let i=0;i<=n;i++)b.box(min(len-.02,max(.02,i*len/n)),d/2,y0,.035,d,h,wood);
  for(let i=0;i<levels;i++){
   const y=y0+.12+i*(h-.2)/levels;b.box(len/2,d/2,y,len,d,.028,wood,{low:false});
   for(let j=0;j<n;j++){
    const t=Array.isArray(type)?type[(i+j)%type.length]:type;
    stock(j*len/n+.04,(j+1)*len/n-.04,d*.56,y+.028,t);
    if(goods[t][2]<.14)stock(j*len/n+.06,(j+1)*len/n-.05,d*.26,y+.028,t)
   }
  }
  b.box(len/2,d/2,y0+h,len,d,.05,wood);b.box(len/2,d-.02,y0+h-.03,len-.05,.02,.02,0xfff0cf,{glow:1.25})
 }
 function till(x,z,y){b.box(x,z,y,.32,.26,.04,0x2b2d30);b.box(x,z-.02,y+.06,.36,.03,.27,0x202326);b.at(x,z,PI,()=>b.poster(0,.04,y+.075,.32,.24,'screen',.8))}
 function counter(len,{d=.68,h=1.05,col=accent,top=0xe6ded0,glass=false,face=null}={}){
  b.box(len/2,d/2,y0,len,d-.06,h-.05,col);
  if(face)b.poster(len/2,d-.028,y0+.1,len,h-.16,face,0,0,0,min(1,len/3),.4);
  b.box(len/2,d/2,y0+h-.05,len+.05,d+.05,.05,top);b.box(len/2,d-.06,y0,len-.05,.04,.09,0x2a2a2a)
 }
 function backbar(type='bottle',d=.7,{person=true,machine=false,display=null,menu=false,len=null}={}){
  // Counter parallel to the back wall, with staff between it and the shelves.
  const L=min(len??W-1.7,6.4),x0=(W-L)/2,z=-D+1.72;
  run('back',x0-.35,x0+L+.35,.4,l=>shelves(l,type,{d:.36,levels:4,h:min(2.1,H-.3)}));
  if(!room(mid,z,L,d))return false;
  put(mid,z,L,d,()=>b.at(-L/2,-d/2,0,()=>{
   counter(L,{d,face:featured==='slats'?'slats':null});
   if(display){
    const l=min(L*.55,2.9),h=y0+1.05;
    b.box(l/2+.1,d/2,h,l,d-.1,.03,0xefe9de);for(const u of [.1,l+.1])b.box(u,d/2,h,.02,d-.1,.4,0xb9c3c4);
    b.box(l/2+.1,d/2,h+.21,l,d-.18,.012,0xcfdcdc);b.box(l/2+.1,d/2-.02,h+.4,l,d-.12,.02,0xcfdcdc);
    for(const y of [h+.03,h+.222]){stock(.16,l+.05,d*.66,y,display,.8);stock(.16,l+.05,d*.32,y,display,.8)}
    b.box(l/2+.1,d-.09,h+.385,l,.02,.02,0xffefd0,{glow:1.3})
   }
   till(L-.45,d*.45,y0+1.05);
   if(machine){const u=L-1.35,y=y0+1.05;b.box(u,d*.42,y,.72,.46,.12,0x9aa0a1);b.box(u,d*.36,y+.12,.72,.32,.3,0xb9472f);b.box(u,d*.42,y+.42,.76,.48,.05,0xcfd3d3);for(let i=0;i<4;i++)b.cyl(u-.24+i*.16,d*.42,y+.47,.04,.07,0xf7f3ea,7);for(const s of [-.18,.18])b.box(u+s,d*.72,y+.19,.05,.16,.04,0x222222)}
  }));
  if(person&&D>4)b.person(mid-L*.17,-D+.98,0,staff(accent,rnd()<.5));
  if(person&&L>4&&D>6)b.person(mid+L*.27,-D+.98,.3,staff(accent,rnd()<.5));
  if(menu&&H>2.45)for(const u of [-1.05,0,1.05])if(abs(u)*2+.9<L)b.at(mid+u,-D+.5,0,()=>b.frame(0,0,y0+min(H-.75,2.2),.9,.62,'menu',0x181818,.35));
  const n=max(2,round(L/1.5));for(let i=0;i<n;i++)pendant(mid-L/2+(i+.5)*L/n,z,min(H-.35,2.05));
  return true
 }
 function pendant(x,z,y,col=0x2d2b29){
  if(y+.3>H+.05)return;y+=y0;
  b.box(x,z,y+.2,.012,.012,H+y0-y-.2,0x222222);b.lathe(x,z,[[.15,y],[.12,y+.12],[.03,y+.22]],col,10);b.ball(x,z,y+.035,.065,0xffe2b0,.05,7,1.9);lamps.push([x,y-.05,z,.42])
 }
 function chair(x,z,rot,col=0x9a6b42,pad=0x54645c){
  b.at(x,z,rot,()=>{ // faces +z
   for(const i of [-1,1])for(const j of [-1,1])b.box(i*.18,j*.18,y0,.03,.03,.43,col);
   b.box(0,0,y0+.42,.42,.42,.05,pad);b.box(0,-.2,y0+.55,.42,.03,.32,col);for(const i of [-.18,.18])b.box(i,-.2,y0+.45,.03,.03,.3,col)
  })
 }
 function stool(x,z,h=.74,col=accent){b.cyl(x,z,y0,.17,.03,0x33312f,9);b.cyl(x,z,y0+.03,.022,h-.08,0x33312f,6);b.cyl(x,z,y0+h-.05,.18,.06,col,11)}
 const cup=(x,z,y)=>{b.cyl(x,z,y,.07,.012,0xf5f0e6,8);b.lathe(x,z,[[.025,y+.012],[.042,y+.075],[.034,y+.07,0x3a2116],[0,y+.07,0x3a2116]],0xf5f0e6,8)};
 function dining(x,z,seats=2,{rot=0,busy=.35,cloth=false}={}){
  const w=seats>2?1.25:.7,turned=abs(rot)>.1,wx=turned?1.95:w,wz=turned?w:1.95;
  return put(x,z,wx,wz,()=>{
   b.box(0,0,y0+.71,w,.72,.04,cloth?0xf2ece0:0xa9774c);b.box(0,0,y0,.42,.42,.03,0x2c2a28);b.box(0,0,y0+.03,.07,.07,.68,0x2c2a28);
   const n=seats>2?[-.3,.3]:[0];
   for(const s of [-1,1])for(const u of n){
    chair(u,s*.62,s>0?PI:0,0x8a5e3b,accent);
    if(rnd()<busy)b.person(u,s*.57,s>0?PI:0,pick(guests),true,.02);
    if(cloth){b.cyl(u,s*.2,y0+.75,.125,.014,0xffffff,12);b.lathe(u+.17,s*.13,[[.03,y0+.75],[.006,y0+.757],[.006,y0+.83],[.036,y0+.87],[.03,y0+.93]],0xdfe9ea,7)}
    else if(rnd()<.75)cup(u+.05,s*.18,y0+.75)
   }
   b.cyl(0,0,y0+.75,.035,.1,0xd9d2c3,7);b.ball(0,0,y0+.9,.06,0x6c8450,.07,6)
  },{rot,gap:.12})
 }
 function plant(x,z,h=1.5){
  put(x,z,.5,.5,()=>{
   b.lathe(0,0,[[.14,y0],[.2,y0+.38],[.17,y0+.39],[0,y0+.37,0x3a2c20]],0xd8d0c2,10);
   for(let i=0;i<22;i++){const a=i*2.4,l=h*(.5+.5*rnd()),r=.12+.26*rnd(),t=.09;const X=cos(a),Z=sin(a),g=pick([0x3f6135,0x56793f,0x6f8f4d]);
    b.face([0,y0+.37,0],[X*r*.6-Z*t,y0+.37+l*.6,Z*r*.6+X*t],[X*r,y0+.37+l,Z*r],[X*r*.6+Z*t,y0+.37+l*.6,Z*r*.6-X*t],[X*.4,.9,Z*.4],g)}
  })
 }
 function sofa(x,z,rot,len=1.9,col=accent,busy=true){
  const turned=abs(sin(rot))>.5;
  return put(x,z,turned?.86:len,turned?len:.86,()=>{
   b.box(0,0,y0+.1,len,.8,.3,col);b.box(0,-.33,y0+.38,len,.2,.42,mul(col,.92));for(const s of [-1,1])b.box(s*(len/2-.09),0,y0+.1,.18,.82,.5,mul(col,.95));
   const n=round((len-.4)/.7);for(let i=0;i<n;i++)b.box(-len/2+.2+(i+.5)*(len-.4)/n,.05,y0+.4,(len-.4)/n-.03,.62,.12,mul(col,1.12));
   if(busy&&rnd()<.4)b.person(-len*.2,.02,0,pick(guests),true,.04)
  },{rot})
 }
 function lowTable(x,z){put(x,z,.8,.5,()=>{b.box(0,0,y0+.34,.8,.5,.04,0xa9774c);for(const i of [-.34,.34])b.box(i,0,y0,.03,.44,.34,0x2c2a28);b.box(.12,0,y0+.38,.28,.2,.02,0xd8d1c0);cup(-.2,.05,y0+.38)})}
 function isle(x,z,w,d,draw,h=.82,col=0xb48a60){
  return put(x,z,w,d,()=>{b.box(0,0,y0+h-.05,w,d,.05,col);for(const i of [-1,1])for(const j of [-1,1])b.box(i*(w/2-.05),j*(d/2-.05),y0,.05,.05,h-.05,0x35332f);b.box(0,0,y0+.22,w-.12,d-.12,.03,col);draw(y0+h)},{gap:.3})
 }
 function gondola(x,z,len,types){
  return put(x,z,.86,len,()=>{for(const s of [-1,1])b.at(0,0,s*PI/2,()=>b.at(-len/2,0,0,()=>shelves(len,types,{d:.42,h:1.55,levels:4,wood:0xdadad4,back:0xe8e8e2})));b.at(0,len/2,0,()=>b.at(-.43,0,0,()=>shelves(.86,types,{d:.3,h:1.45,levels:4,wood:0xdadad4,back:accent})));b.box(0,len/2+.16,y0+1.5,.86,.3,.16,accent)},{gap:.32})
 }
 function rail(len,d=.55){ // hanging clothes, v into the room
  const h=1.62;for(const u of [.05,len-.05])b.box(u,d*.55,y0,.035,.035,h,0x3a3835);b.box(len/2,d*.55,y0+h,len,.03,.03,0x3a3835);
  let c=pick(goods.cloth[3]);for(let u=.15;u<len-.1;u+=.075){if(rnd()<.22)c=pick(goods.cloth[3]);if(rnd()<.09)continue;const l=.75+.3*rnd();b.box(u,d*.55,y0+h-.05-l,.035,.42,l,mul(c,.85+.2*rnd()));b.box(u,d*.55,y0+h-.05,.01,.02,.06,0x888888)}
 }
 function mannequin(x,z,rot,col){put(x,z,.6,.6,()=>{b.cyl(0,0,y0,.24,.02,0x77736c,12);b.person(0,0,rot,[col,mul(col,.45),0xe9e4da,0xe9e4da,0xe9e4da,rnd()<.6?'fl':'l',1,1].map((v,i)=>i<5&&Array.isArray(v)?new T.Color(...v).getHex():v),false,.02)})}
 function mirror(u,y,w,h){b.box(u,.03,y-.04,w+.08,.05,h+.08,0x9b7a52);b.poster(u,.062,y,w,h,'white',.0);b.face([u-w/2,y,.064],[u+w/2,y,.064],[u+w/2,y+h,.064],[u-w/2,y+h,.064],[0,0,1],0xb9c9cd,plain,.55)}
 function desk(x,z,rot=0,busy=true){
  const turned=abs(sin(rot))>.5;
  return put(x,z,turned?1.5:1.5,1.5,()=>{
   b.box(0,.2,y0+.7,1.45,.7,.04,0xd9c8ab);for(const s of [-.68,.68])b.box(s,.2,y0,.04,.62,.7,0x3a3b3c);
   b.box(.05,.33,y0+.85,.58,.03,.36,0x1f2123);b.box(.05,.33,y0+.74,.05,.05,.13,0x1f2123);b.at(.05,.31,PI,()=>b.poster(0,.006,y0+.87,.54,.32,'screen',.85));
   b.box(0,.1,y0+.74,.42,.14,.02,0x2f3133);chair(0,-.42,0,0x333333,0x3c4a50);if(busy&&rnd()<.75)b.person(0,-.36,0,staff(accent,rnd()<.5),true,.02);
   if(rnd()<.6)chair(0,.92,PI,0x333333,accent)
  },{rot,gap:.1})
 }
 // Shell: floor and ceiling in one-metre cells so the baked light has detail.
 const nx=ceil(W/.8),nz=ceil(D/.8);
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  const x=i*W/nx,X=(i+1)*W/nx,z=-j*D/nz,Z=-(j+1)*D/nz,f=i%2/2,g=j%2/2;
  b.face([x,y0,z],[X,y0,z],[X,y0,Z],[x,y0,Z],[0,1,0],floorTint,uvOf(floorCell,f,g,f+.5,g+.5));
  b.face([x,y0+H,z],[X,y0+H,z],[X,y0+H,Z],[x,y0+H,Z],[0,-1,0],kind==='bar'||kind==='gym'?0x57534f:0xf5f3ee)
 }
 const ny=3;
 for(const [side,[ox,oz,rot,len]] of Object.entries(sides))b.at(ox,oz,rot,()=>{
  const n=ceil(len/.8),art=side==='back'?featured:null;
  for(let i=0;i<n;i++)for(let j=0;j<ny;j++){
   const u=i*len/n,U=(i+1)*len/n,y=y0+j*H/ny,Y=y0+(j+1)*H/ny;
   b.face([u,y,.0],[U,y,.0],[U,Y,.0],[u,Y,.0],[0,0,1],art?0xffffff:side==='back'?mul(accent,1):wall,art?uvOf(art,i%2/2,j/3,i%2/2+.5,(j+1)/3):plain)
  }
  b.box(len/2,.012,y0,len,.024,.1,0xf0ece4);
 });
 // Ceiling lights
 const dark=['bar','restaurant','wine'].includes(kind),lx=max(1,round(W/2.6)),lz=max(1,round(D/2.6));
 for(let i=0;i<lx;i++)for(let j=0;j<lz;j++){
  const x=(i+.5)*W/lx,z=-(j+.5)*D/lz;
  if(['cafe','bakery','restaurant','bar','wine','tea','beauty','gallery','jewelry','fashion','shoes','home'].includes(kind)){b.cyl(x,z,y0+H-.09,.055,.09,0x2e2e2e,8);b.cyl(x,z,y0+H-.1,.045,.012,0xfff0d0,8,2)}
  else b.box(x,z,y0+H-.03,min(1.3,W/lx-.3),.16,.03,0xfffbf0,{glow:1.6,low:false});
  lamps.push([x,y0+H-.1,z,dark?.85:1])
 }
 const L=D-.7; // usable wall length away from the glass
 const wallBoth=(draw,d=.45,{start=.9,right=true}={})=>{run('left',start,D-(run.back||0),d,draw);if(right)run('right',run.back||0,D-start,d,draw)};
 run.back=0;
 const seats=(n,opt={})=>{
  const sx=opt.four?2.1:1.35,sz=2.3,zEnd=-D+(opt.back??2.5);
  const cols=max(1,floor((W-.4)/sx));
  for(let j=0;j*sz<D;j++)for(let i=0;i<cols;i++){const x=(i+.5)*W/cols,z=-1.4-j*sz;if(z-1<zEnd)continue;dining(x,z,opt.four?4:2,{busy:opt.busy??.35,cloth:opt.cloth})}
 };
 const pictures=(side,list,from=1.2,gap=2.1,h=.85)=>{const [ox,oz,rot,len]=sides[side];b.at(ox,oz,rot,()=>list.forEach((a,i)=>{const u=from+i*gap;if(u<len-.7&&H>2)b.frame(u,.03,y0+1.25,h*.95,h,a)}))};
 const kits={
  cafe(){backbar(['jar','bottle','tin'],.7,{machine:true,display:'bread',menu:true});sofa(.5,-min(D*.45,3.3),-PI/2,2.1);lowTable(1.6,-min(D*.45,3.3));pictures('right',['artB','artA','artC'],D-6<0?.8:D-6);seats(9);plant(.4,-.65);plant(W-.4,-.65)},
  tea(){backbar(['tin','jar'],.7,{menu:true});run('left',1,D-2.6,.4,l=>shelves(l,['tin','jar','tin'],{d:.36}));isle(mid,-D*.5,1.5,.8,y=>{stock(-.65,.65,-.15,y,'tin');stock(-.65,.65,.17,y,'jar')});seats(3);plant(W-.4,-.65)},
  bakery(){backbar('bread',.8,{display:'bread',menu:true,len:W-1});seats(3,{back:3});run('left',1.1,min(D-3,3.4),.45,l=>shelves(l,['bread','jar'],{levels:4}));plant(W-.4,-.65);pictures('right',['artA','artC'],D-3.4)},
  restaurant(){backbar(['bottle','bottle','jar'],.7,{len:min(W-1.7,4.6)});pictures('left',['artB','artC','artA','artB'],1.4);pictures('right',['artA','artB','artC'],max(.8,D-7.5));seats(12,{four:true,cloth:true,busy:.33});plant(.4,-.6);plant(W-.4,-.6);
   for(let x=1.2;x<W-1;x+=2.1)for(let z=-1.6;z>-D+2.6;z-=2.3)pendant(x,z,min(H-.35,1.95),0x8a6a42)},
  bar(){run('back',.5,W-.5,.42,l=>shelves(l,'bottle',{levels:4,d:.38,wood:0x5a3a26,back:0x6a4a30}));put(mid,-D+1.75,W-1.6,.66,()=>b.at(-(W-1.6)/2,-.33,0,()=>{counter(W-1.6,{d:.66,h:1.1,col:0x4a3022,top:0x7a4e30});for(let u=.7;u<W-2.2;u+=1.5){b.cyl(u,.2,y0+1.1,.025,.34,0xc9a24e,6);b.box(u,.27,y0+1.38,.03,.14,.05,0x222222)}}));
   for(let x=1.4;x<W-1.2;x+=.85)if(room(x,-D+2.42,.4,.4)){stool(x,-D+2.42,.76,0x7b3b2c);if(rnd()<.4)b.person(x,-D+2.44,PI,pick(guests),true,.33)}
   b.person(mid-.6,-D+.95,0,staff(0x1f2426,false));for(let i=0;i<4;i++)pendant(mid-W*.3+i*W*.2,-D+1.75,min(H-.35,2),0xa9742f);seats(6,{busy:.5,back:3.3});pictures('left',['artC','artA'],1.5)},
  wine(){run.back=2.6;backbar('bottle',.68,{});wallBoth(l=>shelves(l,'bottle',{wood:0x8a5d3a}),.42);for(const z of [-2.9,-5,-7])if(z>-D+3)put(mid,z,.9,.9,()=>{b.lathe(0,0,[[.27,y0],[.36,y0+.45],[.27,y0+.9],[0,y0+.9]],0x8a5d3a,12);for(const h of [.12,.75])b.lathe(0,0,[[.315+(h>.5?.0:.0),y0+h],[.325,y0+h+.06]],0x3a3a3a,12);b.cyl(0,0,y0+.9,.42,.04,0xb07f52,14);stock(-.2,.25,0,y0+.94,'bottle')},{gap:.2})},
  market(){run.back=.9;run('back',.05,W-.05,.72,l=>{ // chilled cabinets
    b.box(l/2,.05,y0,l,.1,2.05,0xf2f4f4);b.box(l/2,.36,y0,l,.72,.35,0x3d4346);b.box(l/2,.33,y0+1.98,l,.66,.12,0xf2f4f4);b.box(l/2,.6,y0+1.955,l,.04,.025,0xf4fbff,{glow:1.6});
    for(let i=0;i<4;i++){const y=y0+.36+i*.4;b.box(l/2,.3,y,l,.5,.025,0xdfe4e6);stock(.05,l-.05,.42,y+.025,i%2?'care':'box',.9);stock(.05,l-.05,.2,y+.025,i%2?'box':'bottle',.9)}});
   wallBoth(l=>shelves(l,['box','jar','tin','bottle','care'],{wood:0xdadad4,back:0xe8e8e2}),.44,{start:2.9});
   const n=floor((W-1.7)/1.95);for(let i=0;i<n;i++)gondola(1.35+(i+.5)*(W-2.7)/n,-(3.4+D-1.9)/2,max(1,D-5.3),['box','tin','jar','care','bottle']);
   put(W-1.25,-1.55,1.9,.7,()=>b.at(-.95,-.35,0,()=>{counter(1.9,{d:.7,h:.86,col:0xc2362c,top:0x33363a});till(1.4,.3,y0+.86);stock(.2,1,.4,y0+.86,'box')}));b.person(W-1.2,-2.25,0,staff(0xb23228,true));
   put(1.15,-1.7,1.8,1.1,()=>{b.box(0,0,y0,1.8,1.1,.5,0x8a6443);for(let j=0;j<4;j++)b.at(0,-.38+j*.25,0,()=>{for(let k=0;k<3;k++){const c=goods.fruit[3][(j+k*2)%5];for(let u=0;u<5;u++)for(let v=0;v<1;v++)b.ball(-.82+k*.6+u*.11,0,y0+.56+.02*rnd(),.055,mul(c,.9+.2*rnd()),.055,6)}})})},
  fashion(){run.back=.2;run('back',mid-1.1,mid+1.1,.66,l=>counter(l,{}));b.person(mid,-D+.95>-1?-.95:-D+.95,0,staff(accent,true));wallBoth(l=>rail(l),.55,{start:1.1});
   for(let z=-3.1;z>-D+2;z-=2.2)isle(mid,z,1.5,.8,y=>{for(const v of [-.19,.19])for(let k=0;k<2;k++)stock(-.7,.7,v,y+k*.1,'cloth',.72)});mannequin(mid-1.6,-.75,0,0xb5674a);mannequin(mid+1.6,-.75,0,0x4c6a7a);if(W>7)mannequin(mid-2.4,-.8,.3,0xd9c08b);
   b.at(0,-D,0,()=>{if(W>5)mirror(W-1,y0+.25,.7,1.7)})},
  shoes(){run.back=.2;wallBoth(l=>shelves(l,'shoe',{levels:6,d:.36}),.36,{start:1});run('back',.5,mid-.8,.36,l=>shelves(l,'shoe',{levels:6,d:.36}));run('back',mid-.5,W-.5,.62,l=>counter(l,{}));for(const z of [-3.1,-5.6])if(z>-D+1.6)put(mid,z,1.5,.5,()=>{b.box(0,0,y0+.32,1.5,.5,.12,accent);for(const i of [-.6,.6])b.box(i,0,y0,.06,.4,.32,0x333333)},{gap:.3});b.person(mid+1.1,-D+1.3,0,staff(accent,false))},
  sport(){run.back=.2;run('left',1,D-.2,.44,l=>shelves(l,['shoe','cloth','box'],{levels:5}));run('right',.2,D-1,.55,l=>rail(l));run('back',mid-1,mid+1,.62,l=>counter(l,{}));put(1.2,-.9,.8,.8,()=>{b.box(0,0,y0,.8,.8,.5,0x3b4a50);for(let i=0;i<9;i++)b.ball(-.25+i%3*.25,-.25+floor(i/3)*.25,y0+.56,.12,pick([0xf07a2a,0xf2f2ee,0x3b86b5,0xd2dd3a]),.12,8)});isle(mid,-D*.55,1.5,.8,y=>{stock(-.7,.7,0,y,'shoe')});b.person(mid,-D+1.15,0,staff(accent,false));mannequin(W-1.3,-.8,0,0x3b86b5)},
  bikes(){run('back',mid-1.1,mid+1.1,.62,l=>counter(l,{}));run('left',1,D-.3,.4,l=>shelves(l,['box','tin'],{d:.36}));for(let i=0;i<5;i++)put(W-1.05,-1.2-i*1.05,1.8,.55,()=>bike(pick([0xb83a2b,0x2f6e9e,0x2e2e30,0x5da65a,0xe0b03a])));for(let i=0;i<2;i++)put(mid-1.7,-2-i*1.6,1.8,.55,()=>bike(0x3c7a86));b.person(mid,-D+1.1,0,staff(accent,false))},
  pharmacy(){run.back=2.2;backbar(['care','box','tin'],.64,{});wallBoth(l=>shelves(l,['care','care','box'],{wood:0xf0f0ec,back:0xdfeee8}),.38);for(const z of [-3.6,-5.8])if(z>-D+3.2)isle(mid,z,1.3,.6,y=>{stock(-.6,.6,-.1,y,'care');stock(-.6,.6,.12,y,'care')},.86,0xf0f0ec);cross(W-.9)},
  optics(){run.back=1.9;wallBoth(l=>{b.box(l/2,.05,y0+.5,l,.1,1.5,0xf7f5f0);for(let r=0;r<5;r++){b.box(l/2,.13,y0+.65+r*.27,l-.1,.14,.012,0xdfe7e8);for(let u=.2;u<l-.15;u+=.2){const c=pick([0x1f1f21,0x6b4326,0x8a2f2f,0x35506b]);for(const s of [-.036,.036])b.box(u+s,.16,y0+.665+r*.27,.055,.012,.04,c);b.box(u,.16,y0+.69+r*.27,.14,.01,.008,c)}}b.box(l/2,.24,y0,l,.42,.46,accent)},.45);backbar('care',.62,{});isle(mid,-D*.48,1.2,.7,y=>{mirrorTop(y)})},
  jewelry(){run.back=2;backbar('gift',.62,{len:min(W-1.7,3.6)});const show=(x,z,w,d)=>put(x,z,w,d,()=>{b.box(0,0,y0,w,d,.8,0x3b332d);b.box(0,0,y0+.8,w-.04,d-.04,.02,0x20262c);for(let u=-w/2+.15;u<w/2-.1;u+=.17)for(const v of [-.12,.12]){b.cyl(u,v*(d>.5?1:.7),y0+.82,.045,.03,0xf0e9dc,8);b.ball(u,v*(d>.5?1:.7),y0+.87,.022,pick([0xf0c35a,0xe9f3f7,0xd9483b,0x4f9bd0]),.022,5,.5)}for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1]])b.box(i*(w/2-.01),j*(d/2-.01),y0+.8,.016,.016,.26,0xc9a24e);b.box(0,0,y0+1.06,w,d,.012,0xcfe0e2)},{gap:.25});for(let z=-1.6;z>-D+3;z-=1.7){show(.75,z,.6,1.2);show(W-.75,z,.6,1.2)}show(mid,-D*.5,1.4,.6)},
  bank(){run('back',.4,W-.4,.3,l=>{b.box(l/2,.05,y0,l,.1,min(H-.1,2.3),accent);if(H>2.2)b.at(l*.72,.11,0,()=>b.frame(0,0,y0+1.35,1.1,.75,'rates',0x111111,.75))});const n=max(1,floor((W-1.4)/1.7));put(mid,-D+1.8,n*1.6,.7,()=>{for(let i=0;i<n;i++)b.at(-n*.8+i*1.6,-.35,0,()=>{counter(1.6,{d:.7,h:1,col:0xe7e7e2,top:accent});b.box(.02,.35,y0+1,.03,.6,.75,0xb9c8cc);till(.5,.28,y0+1)})});for(let i=0;i<n;i++)if(i<3)b.person(mid-n*.8+i*1.6+.9,-D+.95,0,staff(0xe9edf0,i%2===0));
   sofa(.5,-2.6,-PI/2,1.9,accent);lowTable(1.6,-2.6);if(D>7)desk(W-1.2,-D+4.1,0);put(W-.55,-1.2,.7,.65,()=>{b.box(0,0,y0,.7,.6,1.6,accent);b.poster(0,.305,y0+.95,.42,.32,'screen',.8);b.box(0,.33,y0+.82,.5,.1,.04,0xbfc5c7)});plant(.4,-.65);plant(W-.4,-D+3)},
  office(){for(let z=-2.6;z>-D+1.3;z-=2.1)for(const x of [1.15,W-1.15])desk(x,z,0);if(W>5.5)put(mid,-D*.62,1.5,2.2,()=>{b.box(0,0,y0+.7,1.2,2,.05,0xcaa877);b.box(0,0,y0,.5,1.2,.7,0x3a3b3c);for(const s of [-1,1])for(const v of [-.6,.1,.75])chair(s*.62,v,s>0?PI/2:-PI/2,0x333333,accent);for(let i=0;i<9;i++)b.box(-.3+i%3*.3,-.5+floor(i/3)*.45,y0+.75,.12,.14,.12+.3*rnd(),0xf4f2ea)});b.at(0,-D,0,()=>{if(H>2.2){b.frame(mid,.03,y0+1.2,1.5,.9,'screen',0x222222,.6);b.frame(1,.03,y0+1.25,.8,.8,'artA')}});pictures('left',['artB','artC'],1.6);plant(.4,-.65);plant(W-.4,-.65)},
  flowers(){backbar('jar',.7,{len:min(W-2,3.4)});const tier=l=>{for(let r=0;r<3;r++){b.box(l/2,.8-r*.27,y0,l,.27,.2+r*.28,0x8a6443);for(let u=.18;u<l-.1;u+=.33)bunch(u,.8-r*.27,y0+.2+r*.28)}};run('left',.8,D-2.2,.95,tier);run('right',2.2,D-.8,.95,tier);isle(mid,-D*.52,1.2,.7,y=>{for(const u of [-.4,0,.4])bunch(u,0,y)});plant(mid-1.4,-.6,1.7)},
  beauty(){run('back',.4,W-.4,.36,l=>shelves(l,'care',{levels:4,d:.32,wood:0xf0e6de}));for(const side of ['left','right']){const [ox,oz,rot,len]=sides[side];for(let m=1.9;m<D-1.2;m+=1.55){const u=side==='left'?m:D-m,x=side==='left'?.75:W-.75;if(!room(x,-m,1.45,1.2))continue;solids.push([x-.72,x+.72,-m-.4,-m+.4]);b.at(ox,oz,rot,()=>{mirror(u,y0+.75,.75,1.15);b.box(u,.16,y0+.7,.95,.3,.04,0xf0e6de);stock(u-.4,u+.1,.14,y0+.74,'care');b.box(u,.05,y0+1.95,.5,.03,.03,0xfff4dd,{glow:1.5});b.cyl(u,.95,y0,.24,.04,0x9aa0a1,12);b.cyl(u,.95,y0+.04,.04,.38,0x9aa0a1,7);b.box(u,.95,y0+.42,.52,.5,.12,0x33302f);b.box(u,1.18,y0+.54,.5,.09,.5,0x33302f);for(const s of [-.28,.28])b.box(u+s,.92,y0+.6,.05,.42,.05,0x9aa0a1);if(rnd()<.45){b.person(u,.98,PI,pick(guests),true,.1);b.person(u+.3,1.72,PI+.2,staff(accent,rnd()<.7))}})}}
   put(mid,-D+1.2,1.5,.6,()=>b.at(-.75,-.3,0,()=>{counter(1.5,{d:.6});till(1.1,.28,y0+1.05)}));plant(W-.4,-.65);plant(.4,-.65)},
  clinic(){backbar('box',.68,{len:min(W-1.7,3.4)});cross(1);for(let i=0;i<4;i++){const z=-1.7-i*.62;if(z>-D+2.8)put(.45,z,.55,.56,()=>{chair(0,0,-PI/2,0xb9c3c4,accent);if(rnd()<.35)b.person(0,0,-PI/2+PI,pick(guests),true,.02)})}if(D>5.5){put(W-1.3,-min(D-3.4,3.4),1.1,2,()=>{b.box(0,0,y0+.45,.62,1.7,.14,0xe8f1f1);b.box(0,-.75,y0+.55,.6,.5,.2,accent);b.box(0,0,y0,.35,.9,.45,0xc9d2d3);b.cyl(.45,-.6,y0,.03,1.9,0xc9d2d3,6);b.cyl(.2,-.5,y0+1.9,.22,.06,0xfcfcf4,12,.9)});put(W-1.3,-min(D-3.4,3.4)+1.3,1.9,.06,()=>b.box(0,0,y0,1.9,.05,1.9,0xcfe0e2))}pictures('left',['artB'],D-3);plant(W-.4,-.65)},
  gym(){for(const x of [mid-2.6,mid-1.6,mid+1.6,mid+2.6])if(x>.5&&x<W-.5)put(x,-1.35,.82,1.8,()=>{b.box(0,0,y0,.74,1.75,.16,0x2a2c2e);b.box(0,-.05,y0+.16,.5,1.5,.012,0x47494b);for(const s of [-.36,.36])b.box(s,.68,y0+.16,.05,.05,1.1,0x9aa0a1);b.box(0,.7,y0+1.2,.8,.08,.26,0x222426);b.at(0,.65,PI,()=>b.poster(0,.0,y0+1.23,.4,.2,'screen',.8));if(rnd()<.6)b.person(0,.05,0,pick(guests),false,.17)});
   run('back',.4,W-.4,.5,l=>{b.box(l/2,.25,y0+.4,l,.4,.04,0x333333);b.box(l/2,.25,y0+.8,l,.4,.04,0x333333);for(let u=.25;u<l-.2;u+=.36)for(const y of [.44,.84]){const r=.07+.03*rnd();b.box(u,.25,y0+y+r*.7,.05,.22,.05,0xaab0b1);for(const s of [-.11,.11])b.box(u,.25+s,y0+y,.16,.07,.15,0x222222)}});
   for(const x of [1.3,W-1.3])for(const z of [-3.9,-5.6])put(x,z,1.2,1.5,()=>{b.box(0,0,y0+.4,.3,1.2,.09,0xa33527);for(const v of [-.45,.45])b.box(0,v,y0,.4,.05,.4,0x333333);b.box(0,-.6,y0+1.02,1.5,.035,.035,0xb9bec0);for(const s of [-1,1]){b.box(s*.62,-.6,y0+.82,.05,.42,.42,0x222222);b.box(s*.38,-.6,y0,.06,.06,1.05,0x3c3f41)}});
   put(mid,-min(D-1.8,4.6),1.5,2,()=>{for(const s of [-.4,.4])b.box(s,0,y0,.65,1.8,.015,s>0?0x5b7f73:accent)},{solid:false});const [ox,oz,r]=sides.left;b.at(ox,oz,r,()=>{for(let u=1.2;u<D-1.4;u+=1.3)mirror(u+.5,y0+.3,1.15,1.7)})},
  kids(){put(mid,-min(D*.5,4),2.4,2,()=>b.face([-1.2,y0+.012,1],[1.2,y0+.012,1],[1.2,y0+.012,-1],[-1.2,y0+.012,-1],[0,1,0],0xffffff,uvOf('rug')),{solid:false});run('left',1.1,D-.3,.4,l=>shelves(l,['toy','book','toy','box'],{levels:3,h:1.25,wood:0xe9d3a5}));
   put(W-1.2,-2.2,1.9,1.3,()=>{b.box(0,0,y0,1.9,1.3,.42,0x4f9bb0);for(let i=0;i<40;i++)b.ball(-.8+1.6*rnd(),-.5+rnd(),y0+.43,.07,pick(goods.toy[3]),.07,6)});
   put(W-1.1,-4.4,1.5,1.4,()=>{b.box(-.5,0,y0,.5,.6,1.1,0xf0b93a);for(let i=0;i<8;i++)b.box(-.2+i*.12,0,y0+1.02-i*.13,.13,.5,.05,0xd9483b)});
   for(const z of [-3,-5.2])put(mid-.6,z,1.3,1.1,()=>{b.cyl(0,0,y0+.44,.42,.04,0xf5e6c0,16);b.cyl(0,0,y0,.05,.44,0xe0a53a,8);for(let i=0;i<4;i++){const a=i*PI/2;b.cyl(.55*cos(a),.45*sin(a),y0,.14,.27,pick(goods.toy[3]),10)}});
   run('back',mid-1,mid+1,.6,l=>counter(l,{h:.95}));b.person(mid,-D+1.2,0,staff(accent,true));teddy(.7,-.85);for(let i=0;i<7;i++)b.ball(.6+i*(W-1.2)/6,-1.2-rnd()*2,y0+H-.35-.2*rnd(),.13,pick(goods.toy[3]),.16,16);pictures('right',['artA','artC'],.9)},
  toys(){run.back=.2;wallBoth(l=>shelves(l,['toy','box','toy']),.42,{start:1});run('back',mid-1,mid+1,.6,l=>counter(l,{}));for(let z=-3;z>-D+2;z-=2)isle(mid,z,1.4,.8,y=>{stock(-.65,.65,-.17,y,'toy');stock(-.65,.65,.17,y,'toy')},.62);teddy(mid-1.5,-.85);b.person(mid,-D+1.15,0,staff(accent,true))},
  gifts(){run.back=.2;wallBoth(l=>shelves(l,['gift','jar','gift','tin']),.42,{start:1});run('back',mid-1,mid+1,.6,l=>counter(l,{}));for(let z=-3;z>-D+2;z-=2)isle(mid,z,1.4,.8,y=>{stock(-.65,.65,-.17,y,'gift');stock(-.65,.65,.17,y,'jar')});b.person(mid,-D+1.15,0,staff(accent,true));plant(.45,-.6)},
  home(){run('back',.3,W-.3,.12,l=>{const cs=[0xd9cdb8,0x8aa0a0,0xb97a5c,0x4d6358,0xe9e4da,0x707a85];for(let i=0;i<floor(l/.8);i++)for(let j=0;j<3;j++)b.box(.4+i*.8,.06,y0+.35+j*.62,.7,.04,.55,cs[(i*2+j)%6])});
   put(mid,-min(D*.55,4.4),3,2.2,()=>b.face([-1.5,y0+.01,1.1],[1.5,y0+.01,1.1],[1.5,y0+.01,-1.1],[-1.5,y0+.01,-1.1],[0,1,0],0xffffff,uvOf('rug')),{solid:false});sofa(mid,-min(D*.55,4.4)-.9,0,2.1,0x6b7f78);lowTable(mid,-min(D*.55,4.4)+.1);sofa(.6,-2.9,-PI/2,1.8,0xb5795a);
   put(W-1.25,-2.5,1.9,2,()=>{b.box(0,0,y0,1.8,1.95,.32,0x9a7a58);b.box(0,0,y0+.32,1.7,1.9,.22,0xf4efe6);b.box(0,.3,y0+.52,1.76,1.25,.06,0x7f98a5);for(const s of [-.42,.42])b.box(s,-.7,y0+.54,.62,.38,.12,0xffffff);b.box(0,-.98,y0,1.9,.08,1.1,0x9a7a58)});
   for(const [x,z] of [[W-.5,-4.2],[.5,-1.3],[.5,-4.6]])put(x,z,.45,.45,()=>{b.cyl(0,0,y0,.15,.03,0x33312f,10);b.cyl(0,0,y0+.03,.014,1.35,0x33312f,6);b.lathe(0,0,[[.2,y0+1.38],[.13,y0+1.65]],0xffe6bd,12,1.1);lamps.push([x,1.5,z,.3])});if(D>6)desk(W-1.2,-D+1.4,0);plant(mid-1.5,-.7)},
  tech(){run.back=.2;wallBoth(l=>shelves(l,['device','box'],{levels:4,wood:0xe9ecec,back:0xd3dadd}),.42,{start:1.2});for(let z=-2.9;z>-D+1.9;z-=1.9)for(const x of W>7?[mid-1.3,mid+1.3]:[mid])isle(x,z,1.7,.75,y=>{for(let u=-.6;u<=.6;u+=.4){b.box(u,.05,y,.26,.18,.012,0x202326);b.at(u,-.05,0,()=>b.poster(0,.0,y+.012,.27,.18,'screen',.9));}},.86,0xd8c3a0);run('back',mid-1.2,mid+1.2,.62,l=>{counter(l,{});if(H>2.2)b.at(l/2,.05,0,()=>b.frame(0,0,y0+1.35,1.6,.8,'screen',0x111111,.8))});b.person(mid-.4,-D+1.3,0,staff(accent,false))},
  gallery(){pictures('left',['artA','artB','artC','artB','artA'],1.4,1.9,1);pictures('right',['artC','artA','artB','artC','artB'],1.1,1.9,1);b.at(0,-D,0,()=>{b.frame(mid,.03,y0+.95,1.9,1.35,'artB')});put(mid,-min(D*.6,4.5),1.7,.5,()=>{b.box(0,0,y0+.36,1.7,.45,.08,0x6b4a30);for(const i of [-.7,.7])b.box(i,0,y0,.07,.4,.36,0x333333)},{gap:.2});for(const x of [1.2,W-1.2])put(x,-1.5,.6,.6,()=>{b.box(0,0,y0,.42,.42,1,0xf8f7f3);b.lathe(0,0,[[.05,y0+1],[.16,y0+1.18],[.05,y0+1.36],[.12,y0+1.55],[0,y0+1.6]],pick([0xb97a5c,0x33505a,0xd9a441]),12)});b.person(mid+1.3,-D+1.7,PI,pick(guests))},
  books(){run.back=.2;wallBoth(l=>shelves(l,'book',{levels:6,wood:0x8a5d3a}),.34,{start:1});run('back',.4,mid-1,.34,l=>shelves(l,'book',{levels:6,wood:0x8a5d3a}));run('back',mid-.8,mid+1.2,.62,l=>counter(l,{}));for(let z=-3;z>-D+2;z-=1.9)isle(mid,z,1.5,.8,y=>{for(let i=0;i<12;i++)for(let k=0;k<1+floor(rnd()*4);k++)b.box(-.62+i%6*.25,-.2+floor(i/6)*.36,y+k*.03,.17,.24,.03,pick(goods.book[3]))},.74,0x9b6d45);b.person(mid+.2,-D+1.2,0,staff(accent,true));sofa(W-1.4,-1.1,PI,1.2,0xa05a3c,false)},
  laundry(){run('left',1,D-.3,.68,l=>{const n=floor(l/.68);for(let i=0;i<n;i++)for(const k of [0,.9]){const u=(i+.5)*l/n;b.box(u,.34,y0+k,.62,.64,.86,0xeef0f0);ring(u,.665,y0+k+.42,.21,0x9aa5a8);ring(u,.672,y0+k+.42,.15,0x31434c);b.box(u,.662,y0+k+.74,.5,.01,.07,0x4b5a60)}});run('right',2.2,D-1.2,.55,l=>rail(l));backbar('care',.66,{len:min(W-2.2,3)});plant(W-.4,-.65)},
  pets(){run.back=2.2;backbar('tin',.66,{});wallBoth(l=>shelves(l,['box','tin','toy']),.42);put(mid,-min(D-3.2,4),1.2,.7,()=>{b.box(0,0,y0+.72,1.2,.65,.05,0xc9d2d3);for(const i of [-.5,.5])b.box(i,0,y0,.05,.5,.72,0x8b9496);dog(y0+.77)},{gap:.2});b.person(mid,-min(D-3.2,4)-.75,0,staff(accent,true))},
  cars(){const z=-min(D*.5,3.9);if(W>10){cars.push([mid-3,z,.25,0],[mid+3,z,-.25,1])}else cars.push([W*.27,z,.2,1]);for(const [x] of cars)solids.push([x-1.6,x+1.6,z-2.3,z+2.3]);for(const [x] of cars)b.cyl(x,z,y0,2.35,.05,0xdedfdc,36);run('back',mid-1.2,mid+1.2,.66,l=>counter(l,{}));b.person(mid,-D+1.3,0,staff(0x2a3036,false));b.at(0,-D,0,()=>{if(H>2.3)for(const x of [mid-2.6,mid+2.6])if(x>1&&x<W-1)b.frame(x,.03,y0+1.1,1.5,1,'artB')});plant(.4,-.65);plant(W-.4,-.65)}
 };
 function ring(u,v,y,r,col){const n=16;for(let i=0;i<n;i++){const a=i*TAU/n,c=(i+1)*TAU/n;b.face([u,y,v],[u+r*cos(a),y+r*sin(a),v],[u+r*cos(c),y+r*sin(c),v],[u,y,v],[0,0,1],col)}}
 function wheel(u,y,r,col){const n=16;for(let i=0;i<n;i++){const a=i*TAU/n,c=(i+1)*TAU/n,q=r*.92;for(const s of [-.015,.015])b.face([u+r*cos(a),y+r*sin(a),s],[u+r*cos(c),y+r*sin(c),s],[u+q*cos(c),y+q*sin(c),s],[u+q*cos(a),y+q*sin(a),s],[0,0,s>0?1:-1],col);if(i%2)b.face([u,y-.003,0],[u+q*cos(a),y+q*sin(a)-.003,0],[u+q*cos(a),y+q*sin(a)+.003,0],[u,y+.003,0],[0,0,1],0xb9bec0)}}
 function tube(x,y,X,Y,r,col,z=0){const l=hypot(X-x,Y-y),nx=-(Y-y)/l*r,ny=(X-x)/l*r;for(const s of [-r,r])b.face([x-nx,y-ny,z+s],[X-nx,Y-ny,z+s],[X+nx,Y+ny,z+s],[x+nx,y+ny,z+s],[0,0,s>0?1:-1],col);for(const s of [-1,1])b.face([x+nx*s,y+ny*s,z-r],[X+nx*s,Y+ny*s,z-r],[X+nx*s,Y+ny*s,z+r],[x+nx*s,y+ny*s,z+r],[nx/r*s,ny/r*s,0],col)}
 function bike(col){const y=y0+.34;wheel(-.52,y,.34,0x222222);wheel(.52,y,.34,0x222222);const seat=[-.2,y0+.86],head=[.34,y0+.88],crank=[-.06,y0+.3];tube(-.52,y,...crank,.012,col);tube(-.52,y,...seat,.01,col);tube(...crank,...seat,.016,col);tube(...crank,head[0],head[1]-.08,.018,col);tube(...seat,...head,.016,col);tube(.52,y,head[0]-.02,head[1]+.1,.014,col);b.box(-.22,0,y0+.89,.24,.13,.05,0x222222);b.box(.33,0,y0+.98,.04,.5,.03,0x222222)}
 function bunch(u,v,y){b.lathe(u,v,[[.085,y],[.11,y+.22],[.09,y+.2,0x2f3b2a]],pick([0x8f9797,0x5f6b6b,0xd8d0c2]),9);const c=pick([0xd9483b,0xf0b93a,0xf2f0ea,0xe78aa0,0x9a6bb0,0xf07a4a]);for(let i=0;i<9;i++){const a=i*2.4,r=.03+.1*rnd(),h=y+.34+.14*rnd(),X=u+r*cos(a),Z=v+r*sin(a);b.face([u,y+.2,v],[u+.012,y+.2,v],[X+.012,h,Z],[X,h,Z],[0,.5,.8],0x4c7038);b.ball(X,Z,h,.04,mul(c,.85+.3*rnd()),.032,6)}for(let i=0;i<5;i++){const a=i*1.3;b.face([u,y+.2,v],[u+.12*cos(a),y+.3,v+.12*sin(a)],[u+.17*cos(a),y+.4,v+.17*sin(a)],[u+.07*cos(a+.5),y+.34,v+.07*sin(a+.5)],[0,1,0],0x5d8044)}}
 function teddy(x,z){put(x,z,.8,.7,()=>{const c=0xa9774c;b.ball(0,0,y0+.32,.3,c,.32,12);b.ball(0,.02,y0+.78,.22,c,.21,12);b.ball(0,.21,y0+.73,.09,0xd8b588,.07,8);b.ball(0,.29,y0+.76,.025,0x222222,.02,6);for(const s of [-1,1]){b.ball(s*.16,0,y0+.96,.08,c,.08,8);b.ball(s*.28,.1,y0+.42,.1,c,.17,8);b.ball(s*.18,.3,y0+.12,.12,c,.12,8);b.ball(s*.08,.205,y0+.83,.02,0x222222,.02,6)}})}
 function dog(y){const c=0xe9dcc4;b.ball(0,0,y+.3,.24,c,.13,9);b.ball(.28,0,y+.45,.11,c,.1,8);b.ball(.38,0,y+.42,.06,c,.045,7);b.ball(.44,0,y+.43,.018,0x222222,.015,5);for(const i of [-.14,.14])for(const j of [-.07,.07])b.cyl(i,j,y,.035,.2,c,6);for(const s of [-.08,.08])b.ball(.26,s,y+.45,.035,0xb99a70,.08,6);b.ball(-.27,0,y+.42,.03,c,.09,6)}
 function cross(x){b.at(x,-D+.45,0,()=>{if(H<2.3)return;const y=y0+min(H-.5,2.35);b.box(0,0,y-.05,.46,.05,.15,0x35b57c,{glow:1.2});b.box(0,0,y-.2,.15,.05,.46,0x35b57c,{glow:1.2})})}
 function mirrorTop(y){for(const u of [-.35,.35]){b.cyl(u,0,y,.09,.015,0x9aa0a1,10);b.box(u,0,y+.02,.012,.012,.1,0x9aa0a1);b.box(u,0,y+.12,.24,.015,.3,0xb9c9cd,{glow:.4})}stock(-.12,.12,0,y,'care')}
 kits[kind]();
 return {b,solids,lamps,cars,H,D,W,F,kind,bright:dark?.92:1}
}

// Vertex light: ambient, ceiling lamps with a cosine lobe, daylight from the glass.
export function bake({b,lamps,H,D,W,bright},rec){
 const n=b.P.length/3,C=new Float32Array(n*3),warm=bright<1?[1,.8,.57]:[1,.92,.8];
 const amb=.33*(bright<1?1.05:1);
 for(let i=0;i<n;i++){
  const k=i*3,g=b.G[i];
  if(g>=1){for(let a=0;a<3;a++)C[k+a]=b.C[k+a]*g;continue}
  const x=b.P[k],y=b.P[k+1],z=b.P[k+2],nx=b.N[k],ny=b.N[k+1],nz=b.N[k+2];
  let l=0;
  for(const [X,Y,Z,I] of lamps){
   const dx=X-x,dy=Y-y,dz=Z-z,d2=dx*dx+dy*dy+dz*dz;if(d2>30)continue;
   const d=Math.sqrt(d2)+.001,facing=(dx*nx+dy*ny+dz*nz)/d,down=max(.12,dy/d);
   l+=I*max(0,facing*.86+.14)*down*1.55/(1.1+d2*.62)
  }
  const day=.42*Math.exp(z/3.1)*(.55+.45*max(0,nz)+.12*max(0,ny));
  const corner=1-.24*Math.exp(-(y-FLOOR)*5)*(1-max(0,ny));
  l=l*bright;
  const lit=a=>((amb*(.86+.14*ny)+l)*warm[a]+day*[.9,.98,1.08][a])*corner;
  for(let a=0;a<3;a++)C[k+a]=b.C[k+a]*(lit(a)*(1-g)+g)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(b.P,3));geo.setAttribute('uv',new T.Float32BufferAttribute(b.UV,2));
 geo.setAttribute('color',new T.BufferAttribute(C,3));geo.setIndex(b.I);geo.computeBoundingSphere();return geo
}
