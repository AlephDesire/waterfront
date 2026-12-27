// Walking inside Galerija. The outline, the shops, their shape and storey come
// from the mall's own floor plan. Galleries, bridges, escalators, piers,
// furniture and light are rebuilt freely after press photographs.
// The whole interior is made on the first visit and thrown away on leaving.
import * as T from 'three';
import {random} from './geo.js';
import {air,wx} from './air.js';
import {toLocal,toWorld} from './rooms.js';
import {Build,uvOf,fitoutAtlas,furnish,bake,guests,staff,goods} from './fitout.js';
import {dressRoom,openLeaves,emptyRoom,roomMaterials} from './stores.js';
import {createCrowd,updateCrowd,dropCrowd,crowd} from './walkers.js';
import {STOREY,FLOOR,LINTEL,angle,origin,world,planOf,turn,pairs,inRing,rooms,fronts,levels,outline,dome,vaults,gates,escalators,stops,LANE,onSlope,pointOn,roomAt,clear} from './hall.js';
const {hypot,min,max,abs,round,floor,ceil,sin,cos,PI,atan2,sqrt,exp}=Math,TAU=PI*2,clamp=T.MathUtils.clamp;
const C=cos(angle),S=sin(angle),CEILING=5.25,TOP=STOREY*2+CEILING,EYE=1.73;
const wells=levels.map(l=>l.voids);
const openTo=(level,s,d,m=0)=>wells[level].some(v=>s>v.box[0]-m&&s<v.box[1]+m&&d>v.box[2]-m&&d<v.box[3]+m&&(m||inRing(s,d,v.ring)));

// ---- Textures -------------------------------------------------------------
function canvas(w,h,draw,{repeat=false,srgb=true}={}){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
// 9.6 m of honed stone: long slabs in three greys.
const paving=()=>canvas(1024,1024,(p,S)=>{
 const rnd=random(88),w=S/8,h=S/16;
 for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
  const x=i*w+(j%2)*w/2,l=71+floor(rnd()*3)*3+rnd()*2;
  for(const o of i<0?[x,x+S]:[x]){p.fillStyle=`hsl(38 5% ${l}%)`;p.fillRect(o,j*h,w,h);p.fillStyle='rgba(70,66,60,.34)';p.fillRect(o,j*h,w,1.5);p.fillRect(o,j*h,1.5,h)}
 }
 for(let i=0;i<5200;i++){p.fillStyle=rnd()<.5?'rgba(60,55,50,.09)':'rgba(255,255,255,.12)';p.fillRect(rnd()*S,rnd()*S,1+rnd()*2,1+rnd()*2)}
},{repeat:true});
const bricks=()=>canvas(512,512,(p,S)=>{
 const rnd=random(31);p.fillStyle='#c9c2b6';p.fillRect(0,0,S,S);
 for(let j=0;j<24;j++)for(let i=-1;i<8;i++){const x=i*64+(j%2)*32,l=68+rnd()*20,q=rnd();for(const o of [x,x+S]){p.fillStyle=`hsl(${28+q*8} ${10+q*10}% ${l}%)`;p.fillRect(o+1.5,j*S/24+1.5,61,S/24-3)}}
},{repeat:true});
// Shop names. A board takes the colour of its front.
const boards=[0x20302f,0x2b2f36,0x3a2a26,0x274548,0xe9e4d8,0x1d1f21,0x5b2e2c,0x3d4f63,0xf4f2ec,0x35402f,0x6d5a44,0x111315];
const fonts=['600 A Arial','500 A Georgia','700 A Verdana','italic A Georgia','700 A "Trebuchet MS"','400 A Arial','700 A Georgia','500 A "Century Gothic",Arial'];
const COLS=8,ROWS=42;
function signage(list){
 return canvas(2048,2016,(p)=>{
  p.textAlign='center';p.textBaseline='middle';
  list.forEach((u,i)=>{
   const x=i%COLS*256,y=floor(i/COLS)*48,c=boards[(u.i*7)%boards.length],light=(c&255)>150;
   const f=fonts[(u.i*5)%fonts.length];let size=31;const text=u.title||'Galerija';
   do{p.font=f.replace('A',size+'px')}while(p.measureText(text).width>236&&--size>9);
   p.fillStyle=light?'#22262a':'#fffaf0';p.fillText(text,x+128,y+25)
  })
 })
}
// ---- Light ----------------------------------------------------------------
// One texel per plan metre. Channels are storeys: how much roof is seen from
// there (day), and how near the lit shop windows are (glow).
const MS=-50,MD=-16,MW=405,MH=222;
function soften(a,r){
 const b=new Float32Array(a.length);
 for(let pass=0;pass<3;pass++){
  for(let j=0;j<MH;j++){let q=0;for(let i=-r;i<=r;i++)q+=a[j*MW+clamp(i,0,MW-1)];for(let i=0;i<MW;i++){b[j*MW+i]=q/(2*r+1);q+=a[j*MW+min(MW-1,i+r+1)]-a[j*MW+max(0,i-r)]}}
  for(let i=0;i<MW;i++){let q=0;for(let j=-r;j<=r;j++)q+=b[clamp(j,0,MH-1)*MW+i];for(let j=0;j<MH;j++){a[j*MW+i]=q/(2*r+1);q+=b[min(MH-1,j+r+1)*MW+i]-b[max(0,j-r)*MW+i]}}
 }
 return a
}
function lightMaps(){
 const day=new Uint8Array(MW*MH*4),glow=new Uint8Array(MW*MH*4);
 const roof=(s,d)=>hypot(s-dome[0],d-dome[1])<19||vaults.some(([a,b,c,e,w])=>{const l=hypot(c-a,e-b),x=((s-a)*(c-a)+(d-b)*(e-b))/l,y=((s-a)*(e-b)-(d-b)*(c-a))/l;return x>0&&x<l&&abs(y)<w});
 for(let k=0;k<3;k++){
  const a=new Float32Array(MW*MH),g=new Float32Array(MW*MH);
  for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const s=MS+i+.5,d=MD+j+.5;if(roof(s,d)&&(k>1||openTo(2,s,d))&&(k>0||openTo(1,s,d)))a[j*MW+i]=1}
  for(const w of levels[k].glass)for(let t=0;t<=1;t+=.02)for(let r=0;r<5;r++){const i=floor(w[0]+(w[2]-w[0])*t+w[4]*r-MS),j=floor(w[1]+(w[3]-w[1])*t+w[5]*r-MD);if(i>=0&&j>=0&&i<MW&&j<MH)a[j*MW+i]=1}
  for(const f of levels[k].fronts)for(let t=.2;t<f.l;t+=.5)for(const r of [.5,1.5]){const i=floor(f.a[0]+f.u[0]*t+f.n[0]*r-MS),j=floor(f.a[1]+f.u[1]*t+f.n[1]*r-MD);g[j*MW+i]=1}
  soften(a,k?2:3);soften(g,1);
  for(let i=0;i<a.length;i++){day[i*4+k]=255*min(1,a[i]*1.25);glow[i*4+k]=255*min(1,g[i]*1.5)}
 }
 const tex=d=>{const t=new T.DataTexture(d,MW,MH,T.RGBAFormat);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t};
 return [tex(day),tex(glow)]
}
const light={dayMap:{value:null},glowMap:{value:null},sky:{value:new T.Color()},lamp:{value:new T.Color()}};
function lit(params){
 const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...params});
 m.customProgramCacheKey=()=>'bw-hall';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,light);
  s.vertexShader='attribute float self;varying float vSelf;varying vec3 vAt,vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSelf=self;vAt=(modelMatrix*vec4(transformed,1.)).xyz;vUp=mat3(modelMatrix)*normal;');
  s.fragmentShader=`varying float vSelf;varying vec3 vAt,vUp;uniform sampler2D dayMap,glowMap;uniform vec3 sky,lamp;
  vec3 hall(){
   vec2 q=vAt.xz-vec2(${origin[0].toFixed(2)},${origin[1].toFixed(2)});
   vec2 p=vec2(${C.toFixed(8)}*q.x+${S.toFixed(8)}*q.y,${S.toFixed(8)}*q.x-(${C.toFixed(8)})*q.y);
   vec3 n=normalize(vUp);
   // Step off the surface so a wall is lit by the space before it.
   p+=vec2(${C.toFixed(8)}*n.x+${S.toFixed(8)}*n.z,${S.toFixed(8)}*n.x-(${C.toFixed(8)})*n.z)*.8;
   vec2 uv=(p-vec2(${MS}.,${MD}.))/vec2(${MW}.,${MH}.);
   float k=clamp((vAt.y+.25)/${STOREY}.,0.,2.99),h=fract(k)*${STOREY}.;
   vec3 a=texture2D(dayMap,uv).rgb,b=texture2D(glowMap,uv).rgb;
   float day=k<1.?a.r:k<2.?a.g:a.b,shop=k<1.?b.r:k<2.?b.g:b.b;
   if(vAt.y>${(TOP-.2).toFixed(2)}){day=1.;shop=0.;}
   float up=.5+.5*n.y,face=mix(.62,1.,up);
   float under=mix(1.,.86,smoothstep(1.2,0.,h)*(1.-abs(n.y)));
   vec3 l=sky*(.13+.95*day)*face*under;
   l+=lamp*((.34+.5*(1.-day))*mix(.8,1.,up)+shop*.62*(1.-.5*smoothstep(1.,5.,h)))*under;
   return mix(l,vec3(1.),vSelf);
  }
  `+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=hall();\n#include <opaque_fragment>')
 };
 return m
}
function mesh(b,mat,name,uv){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(b.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.N,3));
 g.setAttribute('color',new T.Float32BufferAttribute(b.C,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.UV,2));g.setAttribute('self',new T.Float32BufferAttribute(b.G,1));
 g.setIndex(b.I);g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;b.P=b.N=b.C=b.UV=b.I=b.G=null;return m
}

// The same buffers in pieces of about 50 m, so what is behind the back is not drawn.
function pieces(whole,size=50){
 const g=whole.geometry,p=g.attributes.position,I=g.index.array,cells=new Map(),out=new T.Group();out.name=whole.name;
 for(let i=0;i<I.length;i+=3){
  const [s,d]=planOf(p.getX(I[i]),p.getZ(I[i])),k=floor(s/size)*40+floor(d/size);
  if(!cells.has(k))cells.set(k,[]);cells.get(k).push(I[i],I[i+1],I[i+2])
 }
 const v=new T.Vector3();
 for(const list of cells.values()){
  const q=new T.BufferGeometry();q.attributes={...g.attributes};q.setIndex(new T.Uint32BufferAttribute(list,1));
  const box=new T.Box3();for(const i of list)box.expandByPoint(v.fromBufferAttribute(p,i));q.boundingBox=box;q.boundingSphere=box.getBoundingSphere(new T.Sphere());
  const m=new T.Mesh(q,whole.material);m.name=whole.name;out.add(m)
 }
 return out
}

export function createHall({renderer,flags,atmosphere,small,blocked=()=>false}){
 const scene=new T.Scene();scene.name='Galerija • inside';
 const soft=new T.HemisphereLight(0xffffff,0xb7ada0,1);scene.add(soft,new T.Mesh(atmosphere.geometry,atmosphere.material));
 scene.children[1].frustumCulled=false;scene.children[1].renderOrder=-9999;
 const awake=new Map();let root=null,visitors,treads=[],mats,panes,own=[],time=0,level=0,ride=null;
 const quality=()=>small();

 // ---- Building -----------------------------------------------------------
 function build(){
  const few=quality(),rnd=random(1207);root=new T.Group();root.name='Galerija • streets and galleries';scene.add(root);
  const [a,b]=lightMaps();light.dayMap.value=a;light.glowMap.value=b;
  const stone=paving(),brick=bricks(),shops=[...new Set([...fronts.map(f=>f.unit),...levels.flatMap(l=>l.kiosks)])],index=new Map(shops.map((u,i)=>[u,i])),names=signage(shops);
  own=[a,b,stone,brick,names];mats=roomMaterials();
  const base=new Build(),ground=new Build(),wall=new Build(),board=new Build(),picture=new Build(),glass=new Build(),film=new Build();
  // Everything below is written in plan metres: X = s, Z = −d.
  const all=[base,ground,wall,board,picture,glass,film];for(const b of all)b.o=[origin[0],origin[1],C,S];
  const white=0xe6e2d9,plaster=0xd9d3c7,steel=0x2f3436,dark=0x24282a,wood=0xa8794f;
  const up=(b,s,d,S1,D1,y,Y,n,col,uv,glow)=>b.face([s,y,-d],[S1,y,-D1],[S1,Y,-D1],[s,Y,-d],[n[0],0,-n[1]],col,uv,glow);
  const flat=(b,ring,holes,y,n,col,scale=0)=>{
   const r=[ring,...holes].map((r,i)=>{r=r.map(p=>new T.Vector2(...p));if(T.ShapeUtils.isClockWise(r)!==(i>0))r.reverse();return r}),q=r.flat();
   for(const t of T.ShapeUtils.triangulateShape(r[0],r.slice(1))){
    const [i,j,k]=t.map(i=>[q[i].x,y,-q[i].y]),w=[i,j,k,k].flatMap(v=>[v[0]*scale,-v[2]*scale]);
    b.face(i,j,k,k,[0,n,0],col,scale?w:undefined)
   }
  };
  const at=(s,d,rot,fn,b=base)=>b.at(s,-d,rot,fn);
  // Storeys and ceilings.
  const holes=vaults.map(([a,b,c,e,w])=>{const l=hypot(c-a,e-b),x=(e-b)/l*w,y=(a-c)/l*w;return [[a+x,b+y],[c+x,e+y],[c-x,e-y],[a-x,b-y]]});
  const ringAt=(r,n=48)=>Array.from({length:n},(_,i)=>[dome[0]+r*cos(i*TAU/n),dome[1]+r*sin(i*TAU/n)]);
  const drum=ringAt(18.8);
  flat(ground,outline,[],FLOOR,1,0xffffff,1/9.6);
  for(const k of [1,2]){const v=wells[k].map(v=>v.ring);flat(ground,outline,v,FLOOR+k*STOREY,1,0xffffff,1/9.6);flat(base,outline,v,(k-1)*STOREY+CEILING,-1,0xf0ede6)}
  flat(base,outline,[...holes,drum],TOP,-1,0xf0ede6);
  flat(base,[[-140,-110],[460,-110],[460,300],[-140,300]],[],-.02,1,0xb5b1a8);
  // Edges of the light wells, bridges, railings and piers.
  const rail=(a,b,y)=>{
   const l=hypot(b[0]-a[0],b[1]-a[1]);if(l<.3)return;const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],rot=atan2(-(b[1]-a[1]),b[0]-a[0]);
   const n=max(1,round(l/1.6)),nn=[(b[1]-a[1])/l,-(b[0]-a[0])/l];
   up(glass,...a,...b,y+.08,y+1.02,nn,0xffffff);
   at(...m,rot,()=>{base.box(0,0,y+1.04,l,.07,.05,dark);base.box(0,0,y,l,.05,.07,dark);for(let i=0;i<=n;i++)base.box(-l/2+i*l/n,0,y,.035,.05,1.05,dark)})
  };
  for(const k of [1,2])for(const v of wells[k]){
   const y=k*STOREY,r=v.ring,quad=r.length===4,cs=r.reduce((q,p)=>[q[0]+p[0]/r.length,q[1]+p[1]/r.length],[0,0]);
   r.forEach((a,i)=>{
    const b=r[(i+1)%r.length],l=hypot(b[0]-a[0],b[1]-a[1]);let n=[(b[1]-a[1])/l,-(b[0]-a[0])/l];if((cs[0]-a[0])*n[0]+(cs[1]-a[1])*n[1]<0)n=n.map(v=>-v);
    const next=r[(i+2)%r.length],bridge=quad&&l<hypot(next[0]-b[0],next[1]-b[1])+.01,col=bridge?steel:white,Y=y+FLOOR;
    up(base,...a,...b,y-.85-(bridge?.25:0),Y+.02,n,col);
    // Thin lip over the ceiling below, so the slab has a real edge.
    const o=p=>[p[0]-n[0]*.35,p[1]-n[1]*.35],A=o(a),B=o(b);
    base.face([a[0],y-.85-(bridge?.25:0),-a[1]],[b[0],y-.85-(bridge?.25:0),-b[1]],[B[0],y-.85-(bridge?.25:0),-B[1]],[A[0],y-.85-(bridge?.25:0),-A[1]],[0,-1,0],col);
    up(base,...A,...B,y-.85-(bridge?.25:0),y-STOREY+CEILING+.02,n.map(v=>-v),col);
    // Leave the ends of the escalators open.
    const gaps=[];for(const e of escalators){const p=e.level===k?[e.s,e.d]:e.level===k-1?[e.s+e.t[0]*e.l,e.d+e.t[1]*e.l]:null;if(!p)continue;const x=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l,z=abs((p[0]-a[0])*n[0]+(p[1]-a[1])*n[1]);if(z<.6&&x>0&&x<l)gaps.push([x-1.82,x+1.82])}
    const w=t=>[a[0]+(b[0]-a[0])*t/l-n[0]*.1,a[1]+(b[1]-a[1])*t/l-n[1]*.1];let from=0;
    for(const [x,z] of gaps.sort((a,b)=>a[0]-b[0])){rail(w(from),w(x),Y);from=z}
    rail(w(from),w(l),Y);
    if(k===1&&quad&&!bridge&&l>9){
     const main=abs(b[0]-a[0])<1,red=a[0]>200,count=round((l-2)/9.4)||1;
     if(main)for(let j=0;j<=count;j++){
      const t=1+(l-2)*j/count,p=[a[0]+(b[0]-a[0])*t/l-n[0]*.45,a[1]+(b[1]-a[1])*t/l-n[1]*.45];
      if(escalators.some(e=>{const [x,z]=onSlope(e,...p);return x>-1.5&&x<e.l+1.5&&abs(z)<2.3}))continue;
      if(rooms.some(r=>{const f=r.front,m=r.from+r.mid;return hypot(f.a[0]+f.u[0]*m+f.n[0]*.9-p[0],f.a[1]+f.u[1]*m+f.n[1]*.9-p[1])<1.7}))continue;
      pier(p[0],p[1],.86,red?0xb0705a:0xd9c3a0)
     }
    }
   })
  }
  function pier(s,d,w,tint){
   levels.forEach((l,k)=>{l.things.push([s,d,w*.72]);const y=k*STOREY;
    for(const [n,a,b] of [[[1,0],[1,-1],[1,1]],[[-1,0],[-1,1],[-1,-1]],[[0,1],[1,1],[-1,1]],[[0,-1],[-1,-1],[1,-1]]])up(wall,s+a[0]*w/2,d+a[1]*w/2,s+b[0]*w/2,d+b[1]*w/2,y+FLOOR,y+STOREY+FLOOR,n,tint,[0,0,w/1.9,0,w/1.9,3.1,0,3.1]);
    at(s,d,0,()=>{base.box(0,0,y+FLOOR,w+.08,w+.08,.32,steel);base.box(0,0,y+4.55,w+.12,w+.12,.14,steel);for(const q of [-1,1])base.box(0,q*(w/2+.06),y+2.9,.1,.1,.42,0xffd9a0,{glow:1.25})})
   })
  }
  // Limestone columns round the dome.
  for(let i=0;i<16;i++){
   const a=(i+.5)*TAU/16,s=dome[0]+18.2*cos(a),d=dome[1]+18.2*sin(a);
   if(vaults.some(([x,y,z,w,q])=>false))continue;
   at(s,d,-a,()=>{for(let k=0;k<3;k++){const y=k*STOREY;base.box(0,0,y+FLOOR,.8,1.15,STOREY-.02,0xe6dcc6);base.box(0,0,y+FLOOR,.92,1.27,.4,0xcbbfa6);base.box(0,0,y+3.9,.9,1.25,.18,0xcbbfa6);base.box(-.47,0,y+2.6,.09,.16,.46,0xffd9a0,{glow:1.25})}});
   for(const l of levels)l.things.push([s,d,.78])
  }
  // Shop fronts.
  const cell=u=>{const i=index.get(u),x=i%COLS/COLS,y=1-floor(i/COLS)*48/2016,e=.0004;return [x+e,y-48/2016+e,x+1/COLS-e,y-48/2016+e,x+1/COLS-e,y-e,x+e,y-e]};
  const kinds=[...new Set(shops.map(u=>u.kind))];
  const shot=pictures(kinds,few);own.push(shot.target);
  panes=[];
  fronts.forEach((f,fi)=>{
   const y=f.level*STOREY,F=y+FLOOR,H=y+LINTEL,p=(t,v=0)=>[f.a[0]+f.u[0]*t+f.n[0]*v,f.a[1]+f.u[1]*t+f.n[1]*v],n=f.n,rot=atan2(-f.u[1],f.u[0]);
   const quad=(b,x,X,v,lo,hi,col,uv,g)=>up(b,...p(x,v),...p(X,v),lo,hi,n,col,uv,g);
   const tone=boards[(f.unit.i*7)%boards.length],r=f.room;
   const show=(x,X,room)=>{
    const w=X-x;if(w<.25)return;
    if(w<1.1){quad(base,x,X,.02,F,H,tone);return}
    const count=max(1,round(w/7.4));
    for(let i=0;i<count;i++){
     const a=x+w*i/count,b=x+w*(i+1)/count,[u,v,U,V]=shot.uv(f.unit.kind),part=min(1,w/count/7.4),m=(u+U)/2,h=(U-u)*part/2;
     const start=picture.P.length;quad(picture,a,b,0,F,H,0xffffff,[m-h,v,m+h,v,m+h,V,m-h,V],1);if(room)panes.push([room,start,picture.P.length])
    }
    if(!room){quad(glass,x,X,.03,F,H,0xffffff);const k=max(1,round(w/2.4));for(let i=0;i<=k;i++)at(...p(x+w*i/k,.04),rot,()=>base.box(0,0,F,.05,.07,LINTEL-FLOOR,dark))}
   };
   if(r){show(0,r.from);show(r.from,r.from+r.w,r);show(r.from+r.w,f.l)}else show(0,f.l);
   // Fascia, name and the wall up to the gallery.
   quad(base,0,f.l,.16,H,H+.98,tone);
   base.face(...[[0,.16],[f.l,.16],[f.l,0],[0,0]].map(([t,v])=>{const q=p(t,v);return [q[0],H,-q[1]]}),[0,-1,0],0xf5efe0,undefined,.55);
   quad(base,0,f.l,.0,H+.98,y+CEILING,plaster);
   base.face(...[[0,.16],[f.l,.16],[f.l,0],[0,0]].map(([t,v])=>{const q=p(t,v);return [q[0],H+.98,-q[1]]}),[0,1,0],tone);
   for(const t of [.06,f.l-.06])at(...p(t,.08),rot,()=>base.box(0,0,F,.14,.2,CEILING-FLOOR,fi%3?steel:wood));
   if(r||f.l>3.4){const w=min(4.6,f.l-.5,r?r.w:99),m=r?r.from+r.mid:f.l/2,h=w*48/256;quad(board,max(.1,m-w/2),min(f.l-.1,m+w/2),.19,H+.49-h/2,H+.49+h/2,0xffffff,cell(f.unit),1)}
  });
  // Blank walls, short returns and the glazed ends of the streets.
  levels.forEach((l,k)=>{
   const y=k*STOREY;
   for(const q of l.solid)q.ring.forEach((a,i)=>{
    const b=q.ring[(i+1)%q.ring.length],w=hypot(b[0]-a[0],b[1]-a[1]);if(w<.05)return;const n=[(b[1]-a[1])/w,-(b[0]-a[0])/w];
    up(base,...a,...b,y+FLOOR,y+CEILING,n,plaster);
    if(w>1){up(base,a[0]+n[0]*.03,a[1]+n[1]*.03,b[0]+n[0]*.03,b[1]+n[1]*.03,y+FLOOR,y+FLOOR+.22,n,0x7d776d)}
    if(w>4.5)for(let t=2.4,j=0;t<w-2;t+=5.2,j++)for(const side of [1,-1]){
     const N=n.map(v=>v*side),dir=side>0?1:-1;let e=[-N[1],N[0]];const m=[a[0]+(b[0]-a[0])*t/w+N[0]*.06,a[1]+(b[1]-a[1])*t/w+N[1]*.06];
     if(!clear(k,...world(m[0]+N[0]*.9,m[1]+N[1]*.9)))continue;
     const art=['artA','artB','artC'][(j+i)%3],x=[m[0]-e[0]*.95,m[1]-e[1]*.95],X=[m[0]+e[0]*.95,m[1]+e[1]*.95];
     up(base,x[0]-e[0]*.07,x[1]-e[1]*.07,X[0]+e[0]*.07,X[1]+e[1]*.07,y+.8,y+3.35,N,dark);
     up(base,x[0]+N[0]*.03,x[1]+N[1]*.03,X[0]+N[0]*.03,X[1]+N[1]*.03,y+.87,y+3.28,N,0xffffff,uvOf(art),.85)
    }
   });
   for(const [as,ad,bs,bd,ns,nd] of l.walls)up(base,as,ad,bs,bd,y+FLOOR,y+CEILING,[ns,nd],plaster);
   for(const [as,ad,bs,bd,ns,nd] of l.glass){
    const w=hypot(bs-as,bd-ad),m=round(w/1.7),rot=atan2(-(bd-ad),bs-as),q=t=>[as+(bs-as)*t/w+ns*.12,ad+(bd-ad)*t/w+nd*.12];
    up(glass,...q(0),...q(w),y+FLOOR,y+CEILING,[ns,nd],0xffffff);
    for(let i=0;i<=m;i++)at(...q(w*i/m),rot,()=>base.box(0,0,y+FLOOR,.07,.16,CEILING-FLOOR,steel));
    for(const h of [2.6,4.1])at(...q(w/2),rot,()=>base.box(0,0,y+h,w,.12,.07,steel))
   }
  });
  // Entrance lobbies: portal, mat and the number on a board above.
  for(const g of gates){
   // The portal stands on the street side of the glazing.
   let D=.2,side=0,W=5.3;const e=[-g.n[1],g.n[0]];for(const w of levels[0].glass){const v=(w[0]-g.s)*g.n[0]+(w[1]-g.d)*g.n[1];if(abs(w[4]*g.n[0]+w[5]*g.n[1])>.8&&abs(v)<9&&hypot((w[0]+w[2])/2-g.s,(w[1]+w[3])/2-g.d)<16){D=-v+.3;const l=hypot(w[2]-w[0],w[3]-w[1]);if(l<9){side=((w[0]+w[2])/2-g.s)*e[0]+((w[1]+w[3])/2-g.d)*e[1];W=min(W,l)}}}
   // Here Z points into the mall.
   at(g.s-g.n[0]*D+e[0]*side,g.d-g.n[1]*D+e[1]*side,atan2(g.n[0],g.n[1]),()=>{
    base.box(0,1.5,FLOOR,W-.9,2.2,.012,0x47463f);for(const x of [.15-W/2,W/2-.15])base.box(x,.2,FLOOR,.26,.5,2.75,wood);base.box(0,.2,2.75+FLOOR,W-.04,.5,.34,wood);
    base.box(0,.1,FLOOR,.05,.05,2.75,dark);for(const x of [-.14,.14])base.box(x,.15,FLOOR+.8,.03,.05,.9,0xc59b63);base.box(0,.47,2.8+FLOOR,1.9,.03,.2,0xffe9bd,{glow:1})
   })
  }
  roofs(base,film,glass,ringAt,white);
  // Escalators.
  treads=[];
  for(const e of escalators){
   const y=e.level*STOREY+FLOOR,rot=atan2(-e.t[1],e.t[0]);
   // Frame: X along the slope, Z towards the right-hand side.
   at(e.s,e.d,rot,()=>{
    const slope=(z,w,lo,hi,col)=>{const a=z-w/2,b=z+w/2,L=e.l,R=STOREY;
     const P=(x,h,q)=>[x,y+h+(x/L)*R,q];
     base.face(P(0,hi,a),P(L,hi,a),P(L,hi,b),P(0,hi,b),[-.48,.88,0],col);base.face(P(0,lo,a),P(L,lo,a),P(L,lo,b),P(0,lo,b),[.48,-.88,0],col);
     base.face(P(0,lo,b),P(L,lo,b),P(L,hi,b),P(0,hi,b),[0,0,1],col);base.face(P(0,lo,a),P(L,lo,a),P(L,hi,a),P(0,hi,a),[0,0,-1],col)};
    slope(0,3.5,-1.05,-.2,steel);
    for(const z of [-1.62,-.28,.28,1.62])slope(z,.16,-.25,.2,0x8b9194);
    slope(0,.42,-.25,.18,0x8b9194);
    for(const z of [-1.62,-.2,.2,1.62]){slope(z,.09,1,1.07,0x121415);
     const q=[[0,y+.2,z],[e.l,y+STOREY+.2,z],[e.l,y+STOREY+1,z],[0,y+1,z]];glass.o=base.o;glass.face(...q,[0,0,1],0xffffff)}
    for(const [x,h] of [[-.75,0],[e.l+.75,STOREY]]){base.box(x,0,y+h-.02,1.6,3.5,.035,0x9ba0a1);for(const z of [-1.62,-.2,.2,1.62]){base.box(x+(h?-.2:.2),z,y+h,1,.09,1.03,0x33383a);base.box(x+(h?-.2:.2),z,y+h+1.02,1.05,.1,.06,0x121415)}}
   });
   glass.o=[origin[0],origin[1],C,S];
   for(const lane of [1,-1]){
    const b=new Build(),n=ceil(e.l/.4)+1;
    for(let i=-1;i<n;i++){const x=i*.4,h=(i+.5)/(e.l/.4)*STOREY;b.box(x+.2,0,h-.2,.4,1.02,.2,0x5b6063);b.box(x+.03,0,h+.001,.03,1.02,.004,0xe2b93b)}
    const m=mesh(b,null,'Steps');m.userData={e,lane};const q=pointOn(e,0,lane*LANE),[x,z]=world(...q);m.position.set(x,y-.02,z);
    const [tx,tz]=turn(...e.t);m.rotation.y=-atan2(tz,tx);treads.push(m);root.add(m)
   }
  }
  furniture(base,rnd,board,cell,few);
  // Lamps under the galleries.
  levels.forEach((l,k)=>{const y=k*STOREY+CEILING;for(let s=-4;s<320;s+=3.4)for(let d=2;d<182;d+=3.4){if(!clearSpot(k,s,d))continue;if(k<2?openTo(k+1,s,d,.6):holes.concat([drum]).some(r=>inRing(s,d,r)))continue;at(s,d,0,()=>{base.box(0,0,y-.05,.22,.22,.05,0x2b2e30);base.box(0,0,y-.056,.16,.16,.006,0xfff1d2,{glow:1.5,low:false})})}});

  const matte=lit({map:fitoutAtlas()}),pane=new T.MeshBasicMaterial({color:0xdfeaec,transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false});
  const skin=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false});
  const pics=new T.MeshBasicMaterial({map:shot.target.texture,side:T.DoubleSide});
  for(const t of treads)t.material=matte;
  root.add(mesh(ground,lit({map:stone}),'Paving'),pieces(mesh(base,matte,'Structure and furniture')),mesh(wall,lit({map:brick}),'Brick piers'),mesh(board,lit({map:names,transparent:true,depthWrite:false}),'Shop names'));
  root.pics=mesh(picture,pics,'Shop windows');root.add(root.pics);
  const a1=mesh(film,skin,'Film roof'),b1=mesh(glass,pane,'Glass');a1.renderOrder=2;b1.renderOrder=4;root.add(a1,b1);root.skin=skin;
  const paths=levels.flatMap((l,k)=>l.walks.map(w=>{const p=pairs(w),loop=hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<6;if(loop&&hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])>.1)p.push(p[0]);return {points:p.map(q=>world(...q)),loop,base:k*STOREY+FLOOR}}));
  visitors=createCrowd(paths,few?120:260);scene.add(visitors)
 }
 const clearSpot=(k,s,d)=>clear(k,...world(s,d));

 // ---- Film roofs ----------------------------------------------------------
 function roofs(base,film,glass,ringAt,white){
  const pipe=(a,b,r,col=0xf2f1ec)=>{ // plan points [s,y,d]
   const v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...v);const t=v.map(q=>q/l),h=abs(t[1])>.9?[1,0,0]:[0,1,0];
   const x=[t[1]*h[2]-t[2]*h[1],t[2]*h[0]-t[0]*h[2],t[0]*h[1]-t[1]*h[0]],m=hypot(...x),X=x.map(q=>q/m),Y=[t[1]*X[2]-t[2]*X[1],t[2]*X[0]-t[0]*X[2],t[0]*X[1]-t[1]*X[0]];
   for(let i=0;i<4;i++){const c=i*PI/2+PI/4,e=c+PI/2,o=(q,k)=>[0,1,2].map(j=>q[j]+r*(X[j]*cos(k)+Y[j]*sin(k))),f=q=>[q[0],q[1],-q[2]],n=[0,1,2].map(j=>X[j]*cos(c+PI/4)+Y[j]*sin(c+PI/4));
    base.face(f(o(a,c)),f(o(b,c)),f(o(b,e)),f(o(a,e)),[n[0],n[1],-n[2]],col)}
  };
  const curb=1.9,skin=(a,b,c,d)=>film.face(...[a,b,c,d].map(p=>[p[0],p[1],-p[2]]),[0,1,0],0xf4f8fa);
  for(const [as,ad,bs,bd,w] of vaults){
   const l=hypot(bs-as,bd-ad),t=[(bs-as)/l,(bd-ad)/l],n=[t[1],-t[0]],rise=w*.33,N=12,bay=round(l/4.2);
   const P=(x,q,lift=0)=>[as+t[0]*x+n[0]*q*w,TOP+curb+rise*(1-q*q)+lift,ad+t[1]*x+n[1]*q*w];
   // Upstand round the opening.
   for(const q of [-1,1]){const a=P(0,q),b=P(l,q);base.face([a[0],TOP-.02,-a[2]],[b[0],TOP-.02,-b[2]],[b[0],TOP+curb,-b[2]],[a[0],TOP+curb,-a[2]],[-n[0]*q,0,n[1]*q],white)}
   for(const x of [0,l]){const a=P(x,-1),b=P(x,1),k=x?-1:1;base.face([a[0],TOP-.02,-a[2]],[b[0],TOP-.02,-b[2]],[b[0],TOP+curb,-b[2]],[a[0],TOP+curb,-a[2]],[t[0]*k,0,-t[1]*k],white);
    for(let j=0;j<N;j++){const c=P(x,2*j/N-1),e=P(x,2*(j+1)/N-1);glass.face([c[0],TOP+curb,-c[2]],[e[0],TOP+curb,-e[2]],[e[0],e[1],-e[2]],[c[0],c[1],-c[2]],[t[0],0,-t[1]],0xffffff)}}
   for(let i=0;i<=bay;i++){
    const x=l*i/bay;
    for(let j=0;j<N;j++){pipe(P(x,2*j/N-1),P(x,2*(j+1)/N-1),.13);if(i<bay)skin(P(x,2*j/N-1),P(x+l/bay,2*j/N-1),P(x+l/bay,2*(j+1)/N-1),P(x,2*(j+1)/N-1))}
    pipe(P(x,-1),P(x,1),.06);
    for(const q of [-.4,.4]){const c=P(x,q);pipe([c[0],TOP+curb,c[2]],c,.045);if(i<bay){const e=P(x+l/bay,q);pipe([c[0],TOP+curb,c[2]],[e[0],TOP+curb,e[2]],.07);pipe([c[0],TOP+curb,c[2]],e,.03)}}
   }
  }
  const D=(a,r)=>[dome[0]+r*cos(a),TOP+curb+6*(1-(r/18.8)**2),dome[1]+r*sin(a)],M=32;
  const edge=ringAt(18.8,48);edge.forEach((a,i)=>{const b=edge[(i+1)%48],n=[dome[0]-a[0],dome[1]-a[1]].map(v=>v/18.8);base.face([a[0],TOP-.6,-a[1]],[b[0],TOP-.6,-b[1]],[b[0],TOP+curb,-b[1]],[a[0],TOP+curb,-a[1]],[n[0],0,-n[1]],0xe6dcc6)});
  for(let i=0;i<M;i++){
   const a=i*TAU/M,b=(i+1)*TAU/M,R=[2.6,6,10,14.4,18.8];
   for(let j=1;j<R.length;j++){pipe(D(a,R[j-1]),D(a,R[j]),i%2?.07:.13);skin(D(a,R[j-1]),D(a,R[j]),D(b,R[j]),D(b,R[j-1]))}
   for(const [r,q] of [[2.6,.2],[10,.08],[18.7,.14]])pipe(D(a,r),D(b,r),q);
   skin(D(a,0),D(a,2.6),D(b,2.6),D(b,0))
  }
 }

 // ---- Furniture, kiosks and seated guests ---------------------------------
 function furniture(b,rnd,board,cell,few){
  const at=(s,d,rot,fn)=>b.at(s,-d,rot,fn),pick=a=>a[floor(rnd()*a.length)];
  const blocked=(k,s,d,r)=>{for(let i=0;i<8;i++)if(!clearSpot(k,s+r*cos(i*PI/4),d+r*sin(i*PI/4)))return true;return !clearSpot(k,s,d)};
  // The board plane must follow the frame of the kiosk it belongs to.
  b.coarse=few;
  const plant=(k,s,d,h=2.3)=>{
   if(blocked(k,s,d,.6))return;const y=k*STOREY+FLOOR;levels[k].things.push([s,d,.42]);
   at(s,d,0,()=>{b.lathe(0,0,[[.26,y],[.4,y+.78],[.36,y+.8],[0,y+.74,0x3a2c20]],0x202326,12);b.cyl(0,0,y+.7,.035,h*.5,0x5a4433,6);
    for(let i=0,n=few?90:170;i<n;i++){const a=rnd()*TAU,q=rnd()*PI,r=.25+.5*rnd(),X=r*sin(q)*cos(a),Z=r*sin(q)*sin(a),Y=y+h*.68+r*cos(q)*.95,g=pick([0x3f6135,0x56793f,0x33522e,0x6f8f4d]),t=.055+.04*rnd(),c=cos(a+1),e=sin(a+1);
     b.face([X-c*t,Y,Z-e*t],[X,Y+t*.9,Z],[X+c*t,Y+.02,Z+e*t],[X,Y-t*.9,Z],[cos(a)*.6,.7,sin(a)*.6],g)}
   })
  };
  const bench=(k,s,d,rot,busy)=>{
   const c=[cos(rot),-sin(rot)];if(blocked(k,s,d,.5)||blocked(k,s+c[0],d+c[1],.4)||blocked(k,s-c[0],d-c[1],.4))return;const y=k*STOREY+FLOOR;
   levels[k].things.push([s,d,1.3,c[0],c[1],1.05,.3]);
   at(s,d,rot,()=>{for(let i=-1;i<2;i++)b.box(0,i*.17,y+.4,2,.15,.06,0xb98a5c);for(const x of [-.8,.8])b.box(x,0,y,.08,.46,.4,0x24282a);
    if(rnd()<busy)b.person(-.45,.02,rnd()<.5?0:PI,pick(guests),true,k*STOREY);if(rnd()<busy*.6)b.person(.45,.02,0,pick(guests),true,k*STOREY)})
  };
  for(const [s,lo,hi,rot] of [[157.5,7,178,PI/2],[277.5,24,168,PI/2]])for(let d=lo,i=0;d<hi;d+=4.6,i++)i%2?bench(0,s+(i%4===1?-1:1),d,rot,.55):(plant(0,s-2.1,d,2.7),plant(0,s+2.1,d,2.7));
  for(const d of [30.5,130.5])for(let s=104,i=0;s<262;s+=9.2,i++)i%2?bench(0,s,d+(i%4===1?.3:-.3),0,.5):plant(0,s,d,2.5);
  for(let i=0;i<8;i++){const a=i*PI/4+.2;i%2?bench(0,dome[0]+7*cos(a),dome[1]+7*sin(a),-a+PI/2,.6):plant(0,dome[0]+7*cos(a),dome[1]+7*sin(a),2.6)}
  plant(0,dome[0],dome[1],4.2);
  for(let d=44;d<128;d+=12){plant(0,310.6,d,2.1);bench(0,314.6,d+6,PI/2,.4)}
  for(const k of [1,2])for(const v of wells[k])if(v.ring.length===4)for(const p of v.ring)plant(k,p[0]+sign(p[0]-(v.box[0]+v.box[1])/2)*.9,p[1]+sign(p[1]-(v.box[2]+v.box[3])/2)*.9,1.9);
  function sign(v){return v<0?-1:1}
  // Food court.
  for(let s=207;s<229;s+=3.1)for(let d=149;d<181;d+=2.9){
   if(blocked(2,s,d,1.05))continue;const y=2*STOREY+FLOOR;levels[2].things.push([s,d,.62]);
   at(s,d,rnd()<.5?0:PI/2,()=>{b.cyl(0,0,y+.71,.42,.035,0xc79d6d,14);b.cyl(0,0,y,.045,.71,0x2c2a28,8);b.cyl(0,0,y,.24,.025,0x2c2a28,10);
    for(const q of [-1,1]){b.at(q*.68,0,-q*PI/2,()=>{b.box(0,0,y+.42,.42,.42,.045,pick([0x4d6358,0xb5663e,0x33505a]));for(const i of [-1,1])for(const j of [-1,1])b.box(i*.17,j*.17,y,.03,.03,.42,0x2c2a28);b.box(0,-.2,y+.47,.42,.035,.38,0x8a5e3b)});
     if(rnd()<.45)b.person(q*.62,0,q>0?-PI/2:PI/2,pick(guests),true,2*STOREY+.02);if(rnd()<.6){b.box(q*.17,0,y+.745,.2,.28,.015,0xd9d2c3);b.cyl(q*.17,.05,y+.76,.035,.1,pick([0xb9382c,0xf5f0e6,0x3f6d8f]),7)}}})
  }
  // Islands: a counter round a small stock, a sign on every long side.
  levels.forEach((l,k)=>{for(const u of l.kiosks){
   const y=k*STOREY+FLOOR,r=u.ring,tone=boards[(u.i*7)%boards.length],m=[u.s,u.d];
   r.forEach((a,i)=>{
    const e=r[(i+1)%r.length],w=hypot(e[0]-a[0],e[1]-a[1]);if(w<.5)return;let n=[(e[1]-a[1])/w,-(e[0]-a[0])/w];if((m[0]-a[0])*n[0]+(m[1]-a[1])*n[1]>0)n=n.map(v=>-v);
    const c=[(a[0]+e[0])/2,(a[1]+e[1])/2],rot=atan2(n[0],-n[1])-PI/2;
    // In this frame Z looks out of the kiosk.
    at(c[0],c[1],atan2(-n[0],-n[1]),()=>{
     b.box(0,-.32,y,w,.62,1,tone);b.box(0,-.32,y+1,w+.04,.68,.05,0xe6ded0);b.box(0,-.28,y+2.55,w+.1,.5,.55,tone);b.box(0,-.05,y+2.5,w,.06,.03,0xffeccb,{glow:1.3});
     const [g,h,q,cols]=goods[{tech:'device',wine:'tin',jewelry:'gift',pharmacy:'care',cafe:'jar',bakery:'bread',gifts:'gift'}[u.kind]||'box'];
     for(let x=-w/2+.3;x<w/2-.2;x+=g*1.7)if(rnd()<.7)b.box(x,-.36,y+1.05,g,q,h*.9,pick(cols));
     if(w>1.7){board.at(c[0],-c[1],atan2(-n[0],-n[1]),()=>{const W=min(w-.1,2.8),H=W*48/256;board.face([-W/2,y+2.82-H/2,0],[W/2,y+2.82-H/2,0],[W/2,y+2.82+H/2,0],[-W/2,y+2.82+H/2,0],[0,0,1],0xffffff,cell(u),1)})}
    });
    at(a[0]+(m[0]-a[0])*.06,a[1]+(m[1]-a[1])*.06,0,()=>b.box(0,0,y,.1,.1,2.6,0x24282a))
   });
   at(m[0],m[1],0,()=>{b.person(0,0,rnd()*TAU,staff(tone,rnd()<.5),false,k*STOREY)})
  }})
 }

 // ---- Pictures of the rooms, seen through far windows -----------------------
 function pictures(kinds,few){
  const cw=few?320:512,ch=few?136:216,cols=4,rows=ceil(kinds.length/cols);
  const target=new T.WebGLRenderTarget(cw*cols,ch*rows,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});target.texture.anisotropy=4;
  const stage=new T.Scene(),cam=new T.PerspectiveCamera(2*atan2((LINTEL-FLOOR)/2,6.2)*180/PI,7.4/(LINTEL-FLOOR),.5,30),old=renderer.getRenderTarget(),auto=renderer.autoClear,paint=new T.Color(),alpha=renderer.getClearAlpha();renderer.getClearColor(paint);
  cam.position.set(3.7,(LINTEL+FLOOR)/2,6.2);cam.updateMatrixWorld();
  const shade=new T.MeshBasicMaterial({map:fitoutAtlas(),vertexColors:true,side:T.DoubleSide});
  renderer.setRenderTarget(target);renderer.setClearColor(0x1b1a18,1);renderer.clear();renderer.autoClear=false;
  kinds.forEach((kind,i)=>{
   const r={index:3000+i,w:7.4,depth:0,D:kind==='cars'?9:7.5,lintel:LINTEL,kind},m=new T.Mesh(bake(furnish(r),r),shade);stage.add(m);
   target.viewport.set(i%cols*cw,floor(i/cols)*ch,cw,ch);target.scissor.copy(target.viewport);target.scissorTest=true;renderer.setRenderTarget(target);renderer.render(stage,cam);
   stage.remove(m);m.geometry.dispose()
  });
  target.viewport.set(0,0,cw*cols,ch*rows);target.scissorTest=false;renderer.autoClear=auto;renderer.setClearColor(paint,alpha);
  // Mip levels are made when the target is released, so touch it once more.
  renderer.setRenderTarget(old);shade.dispose();
  const e=.6;return {target,uv:kind=>{const i=kinds.indexOf(kind),x=i%cols*cw,y=floor(i/cols)*ch;return [(x+e)/(cw*cols),(y+e)/(ch*rows),(x+cw-e)/(cw*cols),(y+ch-e)/(ch*rows)]}}
 }

 // ---- Rooms nearby ---------------------------------------------------------
 const hidden=new Map();
 function hide(r,on){
  const p=root.pics.geometry.attributes.position;
  for(const [room,a,b] of panes)if(room===r){
   if(on){hidden.set(a,p.array.slice(a,b));p.array.fill(-999,a,b)}else{p.array.set(hidden.get(a),a);hidden.delete(a)}
   p.addUpdateRange(a,b-a);p.needsUpdate=true
  }
 }
 function wake(r){
  const plan=furnish(r),{group,leaves}=dressRoom(r,plan,mats,r.level*STOREY+.012);
  scene.add(group);awake.set(r,{r,plan,group,leaves,open:0});hide(r,true)
 }
 function sleep(r){const i=awake.get(r);if(!i)return;emptyRoom(i);awake.delete(r);hide(r,false)}
 function facing(r,p){const [u,v]=toLocal(r,p.x,p.z),du=max(0,-u,u-r.w);return {v,d:hypot(du,v>0?v:v<-r.D?-r.D-v:0),inside:u>0&&u<r.w&&v<0&&v>-r.D}}
 let last=0;
 function update(camera){
  const now=performance.now(),dt=min(.1,(now-last)*.001);last=now;
  const few=quality(),p=camera.position,range=few?17:27,limit=few?4:7,list=[];let busy=false;
  if(!ride)for(const r of rooms){if(r.level!==level||abs(r.x-p.x)>45||abs(r.z-p.z)>45)continue;const f=facing(r,p);if(f.d<range&&(f.v>.2||f.inside))list.push([f.inside?-1:f.d,r])}
  list.sort((a,b)=>a[0]-b[0]);const near=list.slice(0,limit),want=new Set(near.map(e=>e[1]));
  for(const r of [...awake.keys()])if(!want.has(r)&&(r.level!==level||facing(r,p).d>range+5||awake.size>limit))sleep(r);
  const next=near.find(([,r])=>!awake.has(r));if(next&&awake.size<=limit){wake(next[1]);busy=true}
  for(const i of awake.values()){const [u,v]=toLocal(i.r,p.x,p.z);if(openLeaves(i,dt,hypot(u-i.r.mid,v)<4.2))busy=true}
  return busy
 }
 // Day comes through the roof, the evening belongs to the lamps.
 const warm=new T.Color(1,.86,.68),cool=new T.Color();
 function relight(){
  const day=1-air.dusk,k=air.cover;
  cool.copy(air.dome).lerp(air.sun,.25+.35*air.gold);light.sky.value.copy(cool).multiplyScalar((.1+1.02*day)*(1-.22*k));
  light.lamp.value.copy(warm).multiplyScalar(.36+.5*(1-day));
  soft.intensity=1.5*(1-.35*air.dusk);soft.color.copy(cool).lerp(warm,.3+.5*air.dusk);
  root.skin.color.setScalar(.12+.95*day);root.skin.opacity=.1+.16*day;
  mats.basic.color.setScalar(1.02);root.pics.material.color.setScalar(.96)
 }
 function draw(lens,camera,t){
  relight();time=t;
  for(const m of treads){const {e,lane}=m.userData,s=.4*(((t*.55*lane)/.4%1+1)%1),[x,z]=world(...pointOn(e,s,lane*LANE));m.position.set(x,e.level*STOREY+FLOOR-.02+s/e.l*STOREY,z)}
  visitors.visible=flags.people;
  if(flags.people)updateCrowd(visitors,t,camera,.12+.88*crowd(),height(),quality()?60:110);
  // The weather patch is for things under the open sky.
  const {x,y}=wx;wx.x=wx.y=0;
  try{lens.draw(scene,camera,flags,quality(),quality()?0:.42,(ride?ride.y-FLOOR:level*STOREY))}finally{wx.x=x;wx.y=y}
 }
 // ---- Moving about ----------------------------------------------------------
 const height=()=>ride?ride.y:level*STOREY+FLOOR;
 function board(s,d,ds,dd){
  for(const e of escalators){
   if(e.level!==level&&e.level!==level-1)continue;
   const up=e.level===level,[t,v]=onSlope(e,s+ds,d+dd),go=ds*e.t[0]+dd*e.t[1];
   if(up?(go>0&&t>-.3&&t<.8&&abs(v-LANE)<.55):(go<0&&t<e.l+.35&&t>e.l-.8&&abs(v+LANE)<.55)){start(e,up);return true}
  }
  return false
 }
 function start(e,up){ride={e,up,t:up?0:e.l,y:(e.level+(up?0:1))*STOREY+FLOOR}}
 // Moves a person by (dx, dz) and returns the new place.
 function step(x,z,dx,dz){
  if(ride)return [x,z];
  const [s,d]=planOf(x,z),[a,b]=planOf(x+dx,z+dz);if(board(s,d,a-s,b-d))return [x,z];
  if(clear(level,x+dx,z+dz,awake))return [x+dx,z+dz];
  for(const a of [.5,-.5,.95,-.95,1.35,-1.35]){const c=cos(a),s=sin(a),X=(dx*c-dz*s)*c,Z=(dx*s+dz*c)*c;if(clear(level,x+X,z+Z,awake))return [x+X,z+Z]}
  return clear(level,x,z,awake)?[x,z]:nearestFree(x+dx,z+dz)
 }
 // Carries the person along. Returns true while the ride lasts.
 function carry(free,dt,ahead=0){
  if(!ride)return false;
  const {e,up}=ride,v=(1.15+(ahead>0?1.3:0))*dt*(up?1:-1);ride.t=clamp(ride.t+v,-1.2,e.l+1.2);
  ride.y=(e.level+clamp(ride.t/e.l,0,1))*STOREY+FLOOR;
  const [x,z]=world(...pointOn(e,ride.t,up?LANE:-LANE)),k=1-exp(-dt*9);free.x+=(x-free.x)*k;free.z+=(z-free.z)*k;
  if(up?ride.t>=e.l+1.2:ride.t<=-1.2){level=up?e.level+1:e.level;ride=null;[free.x,free.z]=nearestFree(x,z);return false}
  return true
 }
 function nearestFree(x,z){
  if(clear(level,x,z,awake))return [x,z];
  for(let r=.3;r<30;r+=.4)for(let i=0;i<20;i++){const a=i*PI/10,X=x+r*cos(a),Z=z+r*sin(a);if(clear(level,X,Z,awake)&&!roomAt(level,X,Z))return [X,Z]}
  return [x,z]
 }
 // What the visitor is looking at: a shop, an escalator or the way out.
 function target(camera,dir){
  if(ride)return null;
  const p=camera.position,L=hypot(dir.x,dir.z)||1;let best=null,score=1e9;
  const test=(x,z,far,item,bias=1)=>{const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz);if(d>far)return;const c=(dx*dir.x+dz*dir.z)/(d*L||1);if(c<.78&&d>2.2||c<.2)return;const s=d*(1+5*(1-c))*bias;if(s<score){score=s;best=item}};
  for(const r of rooms){if(r.level!==level||abs(r.x-p.x)>25||abs(r.z-p.z)>25)continue;const [,v]=toLocal(r,p.x,p.z),[x,z]=toWorld(r,r.mid,0);if(v<.2||v<hypot(x-p.x,z-p.z)*.17)continue;test(x,z,15,r)}
  for(const e of escalators){
   if(e.level===level)test(...world(...pointOn(e,0,LANE)),11,{lift:e,up:true,title:'На этаж '+(level+1)},.8);
   if(e.level===level-1)test(...world(...pointOn(e,e.l,-LANE)),11,{lift:e,up:false,title:'На этаж '+(level-1)},.8)
  }
  if(!level)for(const g of gates)test(...g.at,15,g,.9);
  return best
 }
 // Shop or island under the finger.
 function hit(o,d){
  let best=60,found=null;
  const plane=(at,n,u,l,lo,hi,unit)=>{const N=turn(...n),A=world(...at),U=turn(...u),det=N[0]*d.x+N[1]*d.z;if(det>=-.04)return;const t=((A[0]-o.x)*N[0]+(A[1]-o.z)*N[1])/det;if(t<0||t>=best)return;const y=o.y+d.y*t,x=(o.x+d.x*t-A[0])*U[0]+(o.z+d.z*t-A[1])*U[1];if(x>0&&x<l&&y>lo&&y<hi){best=t;found=unit}};
  for(const f of fronts)plane(f.a,f.n,f.u,f.l,f.level*STOREY,f.level*STOREY+4.4,f.unit);
  levels.forEach((l,k)=>{for(const u of l.kiosks){const w=max(u.box[1]-u.box[0],u.box[3]-u.box[2]),n=planOf(o.x,o.z),v=[n[0]-u.s,n[1]-u.d],q=hypot(...v)||1,N=[v[0]/q,v[1]/q],U=[-N[1],N[0]];plane([u.s-U[0]*w/2,u.d-U[1]*w/2],N,U,w,k*STOREY,k*STOREY+3.2,u)}});
  return found
 }
 function enter(k=0){if(!root)build();level=k;ride=null;relight()}
 // Out in the street again. A desktop keeps the building until the walk ends.
 function pause(){if(!root)return;clearAll();if(quality())leave()}
 function clearAll(){for(const r of [...awake.keys()])sleep(r)}
 function leave(){
  if(!root)return;clearAll();ride=null;dropCrowd(visitors);visitors=null;
  root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});root.removeFromParent();root=null;treads=[];panes=[];hidden.clear();
  for(const l of levels)l.things.length=0;for(const t of own)t.dispose();own=[];for(const m of Object.values(mats))m.dispose();mats=null
 }
 return {scene,pause,closed:()=>!!blocked(),awake,rooms,stops,gates,eye:EYE,enter,leave,update,draw,step,carry,start,nearestFree,target,hit,height,roomAt:(x,z)=>ride?null:roomAt(level,x,z),spot:(s,d)=>world(s,d),
  get level(){return level},set level(v){level=v;ride=null},get riding(){return !!ride},get built(){return !!root},get time(){return time}}
}
