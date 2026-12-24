import * as T from 'three';
import { Batch, mul, random } from './geo.js';

// Mapped riverbank and footbridge centre line © OpenStreetMap contributors.
// Furniture and rail profiles interpreted from the SWA Group galleries,
// Technilum's Belgrade Waterfront reference and Schrack Technik's photos.
// Stations are measured upstream from the north edge of this district.
// The floating landing at station 559 is traced separately.
const selfi = [ // way 1201763412, clipped at both abutments
 [-258.514,-21.123],[-260.04,-20.47],[-262.89,-18.91],[-269.57,-16.81],
 [-275.48,-14.38],[-281.21,-11.54],[-286.71,-8.27],[-291.96,-4.61],
 [-296.92,-.59],[-301.57,3.8],[-305.89,8.5],[-309.84,13.51],
 [-313.43,18.8],[-316.61,24.34],[-319.37,30.09],[-321.7,36.03],
 [-323.59,42.13],[-325.03,48.34],[-326,54.64],[-326.51,61.01],
 [-326.56,67.39],[-326.12,73.74],[-325.23,80.07],[-323.75,85.99]
];
const mix=(a,b,t)=>a+(b-a)*t;
const P=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function axis(path){
 const s=[0],normal=[];
 for(let i=1;i<path.length;i++){
  const p=path[i-1],q=path[i],l=length(p,q);
  s.push(s[i-1]+l);normal.push([(q[1]-p[1])/l,(p[0]-q[0])/l]);
 }
 // Miter joins keep both the coping and fine stainless wires continuous.
 const ns=path.map((_,i)=>{
   const a=normal[Math.max(i-1,0)],b=normal[Math.min(i,normal.length-1)];
   const d=Math.max(.56,1+a[0]*b[0]+a[1]*b[1]);
   return [(a[0]+b[0])/d,(a[1]+b[1])/d];
 });
 function point(station,offset=0,y=0){
  const j=Math.max(1,s.findIndex(v=>v>=Math.min(s.at(-1),station))),i=j-1;
  const t=(station-s[i])/(s[j]-s[i]);
  return [mix(path[i][0]+offset*ns[i][0],path[j][0]+offset*ns[j][0],t),y,
          mix(path[i][1]+offset*ns[i][1],path[j][1]+offset*ns[j][1],t)];
 }
 return {s,point,L:s.at(-1)};
}
const iron=0x424649, charcoal=0x282f32, nickel=0x909491, led=0xffecd4;
function join(b,r,q,c){
 for(let j=0;j<4;j++){const k=(j+1)%4;b.quad(r[j],r[k],q[k],q[j],c)}
}
function rectangle(f,d,y,w,h){
 return [f(d-w/2,y),f(d-w/2,y+h),f(d+w/2,y+h),f(d+w/2,y)];
}
function boxSection(b,f,g,d,y,w,h,c){join(b,rectangle(f,d,y,w,h),rectangle(g,d,y,w,h),c)}

export function createQuay(D){
 const group=new T.Group();group.name='Sava Promenada';group.sockets=[];
 const stone=new Batch(),metal=new Batch(),leds=new Batch(),glass=new Batch();
 const rnd=random(1700),raw=D.bank[0];
 const main=axis(raw.slice(0,19).concat(raw.slice(29))),dock=axis(raw.slice(18,30));
 const base=-.073;
 // Two-slope stanchions with the knee turned out towards the water.
 const throwAt=y=>y<.32?-.33*y:(y-.32)*.292-.106;
 function railing(f,g,span,reverse=false,last=false){
  const cap=reverse?0x383e41:0x68402b;
  boxSection(metal,f,g,.12,1.083,.154,.068,cap);
  boxSection(metal,f,g,.12,1.05,.133,.036,charcoal);
  boxSection(leds,f,g,.17,1.034,.029,.017,led);
  for(let j=0;j<7;j++){
   const y=.18+.129*j,d=throwAt(y),r=.0075;
   // Crossed ribbons preserve the silhouette at eye level and from above.
   metal.quad(f(d-r,y),g(d-r,y),g(d+r,y),f(d+r,y),nickel);
   metal.quad(f(d,y-r),g(d,y-r),g(d,y+r),f(d,y+r),0x6d7273);
  }
  const n=Math.max(1,Math.round(span/1.76));
  for(let i=0;i<n+Number(last);i++){
   const local=(u,y,v)=>{
    const a=f(throwAt(y)+v,y),b=g(throwAt(y)+v,y);
    return P(a,b,i/n+u/span);
   };
   const end=y=>[local(-.025,y,-.041),local(.025,y,-.041),local(.025,y,.041),local(-.025,y,.041)];
   join(metal,end(.055),end(.32),iron);join(metal,end(.32),end(1.055),iron);
   const p=(u,v)=>local(u,.063,v);
   metal.quad(p(-.092,-.088),p(.092,-.088),p(.092,.088),p(-.092,.088),charcoal);
  }
 }
 function riverwall(line,gaps,pier=false){
  const cut=[...line.s,...gaps.flat()].sort((a,b)=>a-b);
  for(let i=1;i<cut.length;i++){
   const a=cut[i-1],b=cut[i],span=b-a;if(span<.001)continue;
   const f=(d,y)=>line.point(a,d,y+base),g=(d,y)=>line.point(b,d,y+base);
   const opening=gaps.some(([l,r])=>a>=l&&b<=r);
   // Concrete bank, tidal staining and capstone with a recessed drip edge.
   boxSection(stone,f,g,.012,-2.36,.37,2.30,0xaaa18f);
   stone.quad(f(-.18,-2.36),g(-.18,-2.36),g(-.18,-1.69),f(-.18,-1.69),0x656960);
   stone.quad(f(-.18,-1.69),g(-.18,-1.69),g(-.18,-1.46),f(-.18,-1.46),0x858073);
   boxSection(stone,f,g,0,-.17,.47,.10,0x827d72);
   boxSection(stone,f,g,0,-.07,.54,opening?.07:.13,0xcac0ad);
   if(pier)fDeck(f,g,span);
   if(!opening)railing(f,g,span,false,i===cut.length-1||gaps.some(([l])=>l===b));
  }
 }
 // Small landing by the residences. The mapped outline includes the neck.
 function fDeck(f,g,span){
  if(span<3)return;
  stone.quad(f(.21,.02),g(.21,.02),g(.6,.02),f(.6,.02),0xa78665);
 }
 riverwall(main,[[main.s[18],main.s[19]],[744.06,756.06],[869.5,881.5]]);
 riverwall(dock,[],true);
 stone.top([raw.slice(18,30)],base+.012,0x997d64);

 // Kula footbridge. Skew the end sections along the quay so the full
 // flared landings meet their cut-outs with no encroachment on the walk.
 const bridge=axis(selfi);
 const sections=bridge.s.map(s=>{
   const t=s/bridge.L,near=Math.min(s,bridge.L-s);
   const half=2+4*Math.max(0,1-near/15)**2;
   const lift=base+.032+1.24*Math.sin(t*Math.PI);
   const station=t<.5?750.06:875.5,side=t<.5?1:-1;
   const project=(d,y)=>{
    const p=bridge.point(s,d,lift+y);
    if(near>=9)return p;
    return P(main.point(station+side*d,.27,lift+y),p,Math.min(1,near/5.5));
   };
   return {project,half};
 });
 for(let i=1;i<sections.length;i++){
  const {project:f,half:r}=sections[i-1],{project:g,half:q}=sections[i];
  const span=bridge.s[i]-bridge.s[i-1];
  const approach=i<5||i>sections.length-4;
  const color=approach?0xb5b0a7:0x848f96;
  const field=(batch,d,D,y,Y,c)=>batch.quad(f(d*r,y),g(d*q,y),g(D*q,Y),f(D*r,Y),c);
  for(const [d,D] of [[-1,-.38],[.025,1]]){
    field(stone,d,D,-.64,-.64,color);
    field(stone,d,d,-.64,0,color);field(stone,D,D,-.64,0,color);
    field(stone,d,D,0,0,i%2?0xbab9b2:0xbdbcb6);
  }
  field(approach?stone:glass,-.38,.025,0,0,approach?0xbab9b2:0x749caa);
  for(let j=0;j<4;j++){
   const x=j/4,y=(j+1)/4;
   const deck=(u,v)=>P(f(v*r,.006),g(v*q,.006),u);
   stone.quad(deck(x,-1),deck(x+.005,-1),deck(x+.005,1),deck(x,1),0x818280);
   stone.quad(deck(x,.025),deck(x+.046,.025),deck(y,.96),deck(y-.046,.96),0xd6d2c9);
  }
  for(const sign of [-1,1]){
   const edge=(fn,w)=>(d,y)=>fn(sign*(w-.12-d),y);
   const l=edge(f,r),m=edge(g,q);
   boxSection(metal,l,m,0,-.07,.24,.13,0xa9aba8);
   railing(l,m,span,true,i===sections.length-1);
  }
 }
 // A rigid tangent frame keeps the castings square even at bends.
 function station(s,d){
  const [x,,z]=main.point(s,d),a=main.point(s-.05),b=main.point(s+.05);
  const theta=Math.atan2(b[2]-a[2],b[0]-a[0]),u=Math.cos(theta),v=Math.sin(theta);
  const xyz=(l,m,y)=>[x+l*u+m*v,base+y,z+l*v-m*u];
  const box=(batch,l,m,y,w,t,h,c)=>{
    const [X,Y,Z]=xyz(l,m,y);batch.box(X,Y,Z,w,h,t,c,theta);
  };
  return {xyz,box};
 }
 // A shallow ambient-contact skirt around the castings and timber seats.
 // Vertex alpha keeps the falloff soft without image textures or shaders.
 const shadow=new Batch(),rgba=[];
 function contact(p,w,d,fade=.29){
  const ring=(r)=>[p(-w*.5-r,-d*.5-r,.015),p(w*.5+r,-d*.5-r,.015),p(w*.5+r,d*.5+r,.015),p(-w*.5-r,d*.5+r,.015)];
  const inner=ring(0),outer=ring(fade);
  shadow.quad(...inner,0xffffff);
  for(let i=0;i<4;i++)rgba.push(.032,.025,.014,.3);
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   shadow.quad(inner[i],inner[j],outer[j],outer[i],0xffffff);
   for(const a of [.3,.3,0,0])rgba.push(.032,.025,.014,a);
  }
 }
 // Small double-sided wayfinding totems. Vector lettering is individual
 // geometry and is retained when the district is exported to glTF.
 function totem(s){
  const {box,xyz:p}=station(s,1.66);
  contact(p,.22,.52,.22);
  box(metal,0,0,-.145,.216,.56,.272,charcoal);
  box(metal,0,0,.112,.128,.448,2.38,0x263637);
  box(metal,0,0,2.493,.126,.447,.026,0xcc9554);
  box(metal,0,0,2.519,.13,.448,.065,iron);
  const alphabet={
   S:'60 11 04 56 68 5A 0A', A:'0A 30 6A|15 55', V:'00 3A 60', P:'0A 00 50 61 64 55 05',
   R:'0A 00 50 61 64 55 05|35 6A', O:'01 10 50 61 69 5A 1A 09 01',
   M:'0A 00 35 60 6A', E:'60 00 0A 6A|05 55', N:'0A 00 6A 60',
   D:'00 40 62 68 4A 0A 00'
  };
  for(const sign of [-1,1]){
   const label='SAVA PROMENADA';
   for(let j=0;j<label.length;j++){
    const glyph=alphabet[label[j]];if(!glyph)continue;
    for(const stroke of glyph.split('|')){
     const pts=stroke.split(' ').map(v=>[parseInt(v[0],16),parseInt(v[1],16)]);
     for(let i=1;i<pts.length;i++){
      const [x,y]=pts[i-1],[u,v]=pts[i],l=Math.hypot(u-x,v-y);
      const at=(a,b,k)=>p(sign*.067,sign*(b-5+k*(u-x)/l)*.014,.41+.134*j+.014*(a-k*(v-y)/l));
      stone.quad(at(x,y,.58),at(u,v,.58),at(u,v,-.58),at(x,y,-.58),j<4?0xf9cb90:0xf5ebd6);
     }
    }
   }
  }
 }
 for(const s of [333,413,455,543,602,686,733,887,965,1020,1103,1161,1244])totem(s);
 function column(s,d,short=false){
  const {xyz:p,box}=station(s,d);
  contact(p,.275,.275,.19);const [sx,,sz]=p(0,0,0);group.sockets.push([sx,sz,short]);
  box(metal,0,0,-.165,.28,.28,.26,charcoal);
  if(short){
   // Hollow square bollard with a downlight.
   for(const i of [-1,1])for(const j of [-1,1])
    box(metal,.104*i,.104*j,.07,.022,.022,.693,iron);
   box(metal,0,0,.76,.237,.237,.18,iron);
   box(leds,0,0,.746,.18,.18,.015,led);
   return;
  }
  box(metal,0,0,.08,.223,.223,1.02,iron);
  box(metal,0,0,1.1,.158,.158,2.81,charcoal);
  for(const i of [-1,1])for(const j of [-1,1])
    box(metal,.093*i,.093*j,1.084,.038,.038,2.86,iron);
  // Openwork screen. Three-dimensional battens at the corners,
  // punched-metal ribbon alternating from side to side between them.
  for(const sign of [-1,1])for(const flip of [true,false]){
   const panel=(u,h,v)=>flip?p(u,sign*v,h):p(sign*v,u,h);
   leds.quad(panel(-.078,1.1,.081),panel(.078,1.1,.081),panel(.078,3.91,.081),panel(-.078,3.91,.081),0xbca383);
   for(let j=0;j<20;j++){
    const u=j%2?.084:-.084,h=1.1+.14*j;
    metal.quad(panel(u,h-.014,.106),panel(u,h+.024,.106),panel(-u,h+.164,.106),panel(-u,h+.126,.106),iron);
   }
  }
  box(metal,0,0,3.91,.224,.224,.6,iron);
  box(metal,0,-.16,4.27,.161,.158,.142,charcoal);
  box(leds,0,-.179,4.259,.134,.109,.015,led);
  box(leds,0,-.242,4.285,.12,.011,.078,led);
 }
 function seat(s,d,lounger=false,orange=false){
  const {xyz:p,box}=station(s,d),w=lounger?1.38:2.31;
  const color=orange?0xbc411f:0x4f4e49,slat=()=>mul(0xab754e,.79+rnd()*.46);
  const depth=lounger?1.35:.54;
  contact(p,w-.18,depth-.08,.395);
  for(const sign of [-1,1]){
   const l=sign*(w/2-.068);
   if(lounger||orange){
    box(metal,l,0,-.141,.088,depth,.495,color);
    const panel=(m,y)=>p(l+sign*.044,m,y);
    metal.quad(panel(-.04,.351),panel(depth*.5,.351),panel(depth*.5+.15,.984),panel(depth*.5-.007,.984),color);
   }else{
    box(metal,l,0,-.15,.079,.375,.514,color);
    box(metal,l,0,.33,.091,depth,.066,charcoal);
   }
   box(metal,l,depth*.5-.028,.325,.075,.075,.54,color);
  }
  const n=lounger?11:5;
  box(metal,0,0,.327,w-.041,depth-.08,.051,charcoal);
  for(let i=0;i<n;i++)box(stone,0,depth*((i+.5)/n-.5),.373,w,depth/n-.012,.067,slat());
  for(let i=0;i<4;i++)box(stone,0,depth/2-.089+.025*i,.465+.128*i,w-.044,.067,.117,slat());
 }
 function bin(s,d){
  const {box,xyz:p}=station(s,d);
  contact(p,.39,.39,.195);
  box(metal,0,0,-.128,.391,.38,.847,iron);
  for(const k of [-1,1]){
   box(metal,k*.194,0,.695,.039,.398,.167,iron);
   box(metal,0,k*.19,.662,.318,.021,.051,nickel);
  }
  box(metal,0,0,.833,.452,.44,.063,iron);
  box(metal,0,0,.715,.349,.34,.015,0x151819);
  for(const k of [-1,1])for(let i=-2;i<=2;i++)
    box(stone,i*.071,k*.2,.118,.059,.022,.482,mul(0x926747,.74+.41*rnd()));
 }
 function planter(s,d){
  const {box,xyz:p}=station(s,d);
  contact(p,3.46,.88,.25);
  box(stone,0,0,-.13,3.48,.88,.519,0xb4ada0);
  box(stone,0,0,.386,3.55,.97,.086,0xd4cdc1);
  box(stone,0,0,.469,3.36,.79,.02,0x544e38);
  // Tussocks of ornamental grasses with a shadowed core and pale tips.
  for(let j=-3;j<=3;j++){
   const h=.264+rnd()*.084;
   for(let i=0;i<12;i++){
    const a=6.283*i/12,u=Math.cos(a),v=Math.sin(a);
    const blade=(r,t,y)=>p(j*.466+r*u+t*v,r*v-t*u,y+.488);
    const k=.242+.172*rnd(),H=h*(.68+.54*rnd());
    stone.quad(blade(.065,-.061,0),blade(.065,.061,0),blade(.19,.084,H*.73),blade(.19,-.084,H*.73),mul(0x71783c,.75+.42*rnd()));
    stone.quad(blade(.19,-.084,H*.73),blade(.19,.084,H*.73),blade(k,.013,H),blade(k,-.013,H),mul(0xb7af6a,.74+.58*rnd()));
    if(i%3===0)stone.quad(blade(0,-.064,0),blade(0,.064,0),blade(.068,.01,H+.16),blade(.068,-.01,H+.16),0x969851);
   }
  }
 }
 // The route at offsets 3–7 m stays clear of all fixtures. Check the
 // mapped paths and tree trunks before populating the landward side.
 function occupied(s,d){
  const [x,,z]=main.point(s,d);
  if(D.trees.some(([u,v])=>(x-u)**2+(z-v)**2<2.1))return true;
  if(D.lamps.some(([u,v])=>(x-u)**2+(z-v)**2<9))return true;
  for(const key of ['road','cycle'])for(const [ring] of D.layers[key]){
   let inside=false;
   for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [X,Z]=ring[i],[U,V]=ring[j];
    if((Z>z)!==(V>z)&&x<X+(U-X)*(z-Z)/(V-Z))inside=!inside;
   }
   if(inside)return true;
  }
  return false;
 }
 for(let s=288;s<1320;s+=22.5){
  const choices=(s>1040&&s<1210)?[12,13,14]:[8,9,10.3,11.3];
  const d=choices.find(v=>!occupied(s,v));
  if(d)column(s,d);
 }
 for(const s of [310,349,386,420,467,501,532,593,621,665,696,737,765,795,825,855,890,921,963,994,1027,1065,1110,1144,1172,1216,1263,1294]){
  column(s,1.07,true);
 }
 for(const s of [321,360,394,435,477,515,575,608,638,677,714,907,949,975,1005,1036,1060,1078,1118,1155,1169,1209,1230,1259,1285]){
  const south=s>920,orange=south&&s>1090&&s<1210;
  seat(s,1.84,south&&!orange,orange);
  if(south&&!orange)seat(s+2.35,1.84,true);
  if((s+1)%3)planter(s-3.63,1.85);
  if(s%2===0||orange)bin(s+(south&&!orange?4.08:1.88),1.85);
 }
 const mesh=(b,name,opts={})=>{
  const m=b.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.79,...opts}),name);
  m.material.name=name;group.add(m);return m;
 };
 mesh(stone,'Sava • masonry, timber and planting');
 mesh(metal,'Sava • railings and steelwork',{metalness:.39,roughness:.4});
 mesh(glass,'Selfi most • inset glass',{transparent:true,opacity:.57,roughness:.16,metalness:.16,depthWrite:false}).castShadow=false;
 const light=mesh(leds,'Sava • warm light strips',{emissive:0xffbd71,emissiveIntensity:0});
 light.castShadow=false;
 const ao=shadow.mesh(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false}),'Sava • contact shadows');
 ao.geometry.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
 ao.castShadow=ao.receiveShadow=false;group.add(ao);
 return group;
}
export function setQuayLight(group,dusk){
 const light=group.getObjectByName('Sava • warm light strips');
 if(light)light.material.emissiveIntensity=Math.max(0,Math.min(1,dusk))*2.45;
}
