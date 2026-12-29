// Runtime shading, in metres. The portable meshes retain the original vertex
// colours and physical material factors. No texture downloads or cubemap pass.
import * as T from 'three';
import {random,localBox} from './geo.js';
import {localModels} from './lines.js';
import {light} from './wear.js';
import atlasURL from '../assets/interiors-residential.webp';

// Fictional interiors for visualisation only. This one embedded, square
// texture contains 16 independently lit reference rooms. The geometry
// supplies the dimensions, the glass and the orientation of each aperture.
const atlas={value:null},linked=new WeakSet();
let ready;
export function readySurfaces(){
 if(!ready)ready=new T.TextureLoader().loadAsync(atlasURL).then(image=>{
  image.name='16 residential interiors';
  image.colorSpace=T.SRGBColorSpace;
  image.minFilter=T.LinearMipmapLinearFilter;
  atlas.value=image
 });
 return ready
}

// Material studies for the individual frontages. Linear RGB transmission,
// coating reflectivity, then nominal slab size, relief and roughness bias.
const finishes={
 w609544187:[.82,.91,1.,.144, 1.65,.78,.85,-.045], // Residences A
 w609544186:[.82,.92,1.,.139, 1.65,.78,.88,-.040], // Residences B
 w777469775:[.72,.92,.99,.156, 1.28,.72,1.15,.023], // Terraces
 w1507560700:[.83,.91,.94,.133, 1.82,.91,.81,-.078], // Riviera
 w1507560693:[.77,.89,.97,.140, 1.54,.73,1.12,-.028], // Perla
 w670824807:[.56,.84,.99,.286, 1.42,.84,.73,-.112], // Kula
 w585508425:[.71,.89,.95,.152, 1.26,.68,1.24,.037], // Vista
 w585508426:[.74,.90,.96,.172, 1.31,.69,1.18,.032], // Parkview
 w708474050:[.81,.94,.94,.159, 1.44,.68,1.07,-.012], // Arcadia
 w708474051:[.78,.92,.96,.148, 1.43,.68,1.04,-.006], // Aurora
 w651688611:[.91,.96,.98,.109, 1.19,.62,1.23,.019], // Magnolia
 w945758810:[.73,.86,.96,.168, 1.68,.74,.98,-.056], // Simfonija 15
 w945758809:[.75,.87,.96,.168, 1.68,.74,.98,-.054] // Simfonija 15a
};


const dusk={value:0};
const count=typeof matchMedia==='function'&&matchMedia('(max-width:760px), (pointer:coarse)').matches?6:12;
export function setSurfaceLight(value){ dusk.value=Number(value) }

// Seamless procedural aggregate. RG stores the tangent-space gradient of the
// relief; B the mineral variation; A a separate, broad polish/roughness field.
function finishMap(){
 const size=512, rnd=random(573889);
 const px=new Uint8ClampedArray(size*size*4),relief=new Float32Array(size*size),polish=relief.slice();
 for(let n=4;n<=size;n*=2){
  const grid=Float32Array.from({length:n*n},()=>rnd()-.5);
  const a=.27*Math.pow(n/4,-.17), r=n<size/4?.32:.08;
  for(let y=0;y<size;y++){
   const v=y*n/size,j=Math.floor(v),t=(v-j)**2*(3-2*(v-j));
   const row=n*j,next=n*((j+1)%n);
   for(let x=0;x<size;x++){
    const u=x*n/size,i=Math.floor(u),s=(u-i)**2*(3-2*(u-i)),k=(i+1)%n;
    const c=((1-s)*grid[row+i]+s*grid[row+k])*(1-t)+((1-s)*grid[next+i]+s*grid[next+k])*t;
    relief[y*size+x]+=a*c;
    polish[y*size+x]+=r*c;
   }
  }
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x;
  px[4*i]=128+540*(relief[y*size+(x+size-1)%size]-relief[y*size+(x+1)%size]);
  px[4*i+1]=128+540*(relief[((y+size-1)%size)*size+x]-relief[((y+1)%size)*size+x]);
  px[4*i+2]=128+300*relief[i]+46*(rnd()-.5);
  px[4*i+3]=128+185*polish[i];
 }
 const map=new T.DataTexture(new Uint8Array(px.buffer),size,size,T.RGBAFormat);
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
 map.needsUpdate=true;map.name='Facade grain • procedural';
 return map
}

// Lightweight parallax-corrected reflection proxies. Orient each box by the
// longest mapped edge. Where distinct tower and podium footprints are known,
// use the high part instead of projecting the podium all the way to the roof.
function proxies(district){
 const all=[];
 for(const {b} of district.models.values()){
  if(b.role==='proposed'||b.height<10)continue;
  const tall=b.parts.filter(p=>p[2]>=b.height*.8).sort((a,b)=>b[2]-a[2])[0];
  const [x,z,w,d,a]=localBox((tall?tall[0]:b.foot)[0]);
  all.push({id:b.id,x,z,h:b.height,box:new T.Vector4(x,z,w*.5,d*.5),
    axis:new T.Vector4(Math.cos(a),Math.sin(a),b.height,b.height/Math.max(1,b.levels||Math.round(b.height/3.2)))});
 }
 return b=>{
  const score=o=>Math.hypot(o.x-b.xy[0],o.z-b.xy[1])/(25+o.h);
  const near=all.filter(o=>o.id!==b.id).sort((i,j)=>score(i)-score(j)).slice(0,count);
  while(near.length<count)near.push({box:new T.Vector4(1e4,1e4,0,0),axis:new T.Vector4(1,0,0,3)});
  return {bwBlock:{value:near.map(o=>o.box)},bwAxis:{value:near.map(o=>o.axis)}}
 }
}

const preamble=`
varying vec3 bwPoint;
uniform sampler2D bwGrain;
uniform float bwNight;
uniform vec4 bwGlassTint;
uniform vec4 bwSlab;
float bwRand(vec2 a){
 vec3 p=fract(a.xyx*vec3(.1031,.11369,.13787));
 p+=dot(p,p.yzx+19.19);
 return fract((p.x+p.y)*p.z);
}
`;
const optics=`
uniform vec4 bwBlock[${count}],bwAxis[${count}];
// Intersect the actual reflected ray with the nearby oriented blocks. A
// simplified secondary facade avoids recursion and is filtered at distance.
vec3 bwStreet(vec3 p,vec3 ray,vec3 sky,float pixel){
 if(pixel>.53)return sky;
 float t=1000.,height=0.,pitch=3.35,xc=0.,shade=0.;
 for(int i=0;i<${count};i++){
  vec4 a=bwAxis[i],b=bwBlock[i];
  mat2 r=mat2(a.x,-a.y,a.y,a.x);
  vec2 q=r*(p.xz-b.xy),d=r*ray.xz;
  vec3 dir=vec3(d,ray.y);
  vec3 inv=mix(vec3(-1.),vec3(1.),step(vec3(0.),dir))/max(abs(dir),vec3(.00001));
  vec3 mid=-vec3(q,p.y-.5*a.z)*inv,span=vec3(b.zw,.5*a.z)*abs(inv);
  vec3 lo=mid-span,hi=mid+span;
  float hit=max(lo.x,max(lo.y,lo.z));
  if(hit>1.8 && hit<t && hit<min(hi.x,min(hi.y,hi.z))){
   t=hit; height=a.z;pitch=clamp(a.w,2.95,4.2);
   xc=lo.x>lo.y?q.y+t*d.y:q.x+t*d.x;
   shade=lo.x>lo.y?.70:1.;
  }
 }
 if(t>=1000.)return sky;
 float h=p.y+ray.y*t;
 vec2 panel=vec2(xc/2.1,h/pitch),u=fract(panel);
 float rand=bwRand(floor(panel));
 float windows=smoothstep(.04,.11,min(u.x,1.-u.x))*smoothstep(.085,.18,min(u.y,1.-u.y));
 float fade=smoothstep(.06,.68,pixel+t*.0015);
 windows=mix(windows,.62,fade);
 vec3 stone=vec3(.53,.48,.41)*shade;
 vec3 glass=vec3(.062,.103,.155)*(.65+.6*rand);
 vec3 color=mix(stone,glass,windows);
 color*=.54+.46*smoothstep(0.,14.,h);
 if(h>height-.12)color=vec3(.29,.275,.26);
 return mix(color,sky,max(min(.59,t*.0015),smoothstep(.20,.53,pixel)));
}

#ifdef BW_RESIDENTIAL
uniform sampler2D bwApartments;
// Explicit mip selection keeps samples out of neighbouring atlas cells at
// the boundaries. The room wall and drapes are at distinct depths. Project
// the ray onto each, then shade the reveal from its nearest distance.
vec3 bwInterior(vec2 pane,vec2 slope,float seed,float aspect,float mip){
 float tile=floor(seed*16.);
 vec2 cell=vec2(mod(tile,4.),floor(tile*.25));
 float variant=bwRand(vec2(seed,19.)),curtain=bwRand(vec2(seed,62.));
 float scale=clamp(aspect,.30,1.);
 vec2 back=pane+clamp(slope,-3.,3.)*vec2(.204,.143);
 float depth=1.-smoothstep(.0,.27,max(abs(back.x-.5),abs(back.y-.5))-.5);
 back.x=back.x*scale+(1.-scale)*(.14+.72*variant);
 if(variant<.49)back.x=1.-back.x;
 // Blend into a recessed side wall and floor outside the sight-line.
 vec2 xy=clamp(back,0.,1.);
 float margin=.015+.003*exp2(mip);
 vec2 texel=cell+mix(vec2(margin),vec2(1.-margin),xy);
 vec3 room=textureLod(bwApartments,texel*.25,mip).rgb;
 float luma=dot(room,vec3(.21,.72,.07));
 room=mix(vec3(luma),room,.72);
 vec3 wall=mix(vec3(.029,.026,.023),vec3(.18,.16,.13),smoothstep(.05,.88,back.y));
 room=mix(wall,room,depth)*(.71+.66*variant);
 // Sheer and opaque linen, uneven draping and occasional roller blinds.
 vec2 fabric=pane+clamp(slope,-3.,3.)*vec2(.056,.035);
 float clothEdge=abs(fabric.x-.5);
 float folds=.79+(.148*sin(fabric.x*95.+variant)+.065*sin(fabric.x*139.+curtain))*(1.-smoothstep(1.7,3.8,mip));
 float coverage=smoothstep(.55,.99,curtain);
 float screen=smoothstep(.483-.55*coverage,.501-.55*coverage,clothEdge);
 float roller=step(.73,variant)*smoothstep(.87-.64*curtain,.885-.64*curtain,fabric.y);
 vec3 linen=mix(vec3(.34,.315,.285),vec3(.68,.638,.59),variant)*folds;
 room=mix(room,linen,screen*(.64+.27*curtain));
 room=mix(room,linen*(.62+.04*cos(fabric.y*180.)*(1.-smoothstep(.6,2.,mip))),roller);
 float rim=smoothstep(.0,.052,min(min(pane.x,pane.y),1.-max(pane.x,pane.y)));
 return room*(.32+.68*rim)*(.80+.2*smoothstep(.0,.2,pane.y));
}
#endif

// Procedural fallback for spacious entrances and non-residential panes.
vec3 bwRoom(vec2 uv,vec2 slope,float seed,float footprint,float type){
 if(footprint>.21)return vec3(.039,.042,.044);
 vec2 d=(step(vec2(0.),slope)-uv)/(slope+vec2(.00001));
 float depth=max(.0,min(.96,min(d.x,d.y)));
 vec2 back=uv+depth*slope;
 float ceiling=step(d.y,min(.96,d.x))*step(.5,back.y);
 vec3 inside=mix(vec3(.016,.022,.028),vec3(.084,.079,.070),ceiling);
 inside*=.52+.48*max(.0,1.-depth);
 if(type>.75){
  vec2 downlight=fract(vec2(back.x,depth*2.7))-.5;
  float light=(1.-smoothstep(.019,.053+footprint,length(downlight)))*ceiling;
  inside+=vec3(1.,.75,.48)*(.97*light+.038*step(.81,fract(back.x*2.)));
 }else{
  float a=bwRand(vec2(seed,4.2)),b=bwRand(vec2(seed,8.7));
  float x=uv.x+.095*slope.x;
  float curtains=1.-smoothstep(.1,.135,min(x,1.-x)-max(.0,a-.52)*.94);
  float folds=.64+.17*sin(x*91.+a)+.15*sin(x*151.+b);
  inside=mix(inside,vec3(.19,.178,.163)*folds,curtains);
 }
 return mix(inside,vec3(.039,.042,.044),smoothstep(.04,.21,footprint));
}
`;
const surface=`
 vec3 bwN=inverseTransformDirection(normal,viewMatrix);
 vec3 bwT=abs(bwN.y)>.9?vec3(1.,0.,0.):normalize(vec3(bwN.z,0.,-bwN.x));
 vec3 bwB=normalize(cross(bwN,bwT));
 vec2 bwUV=vec2(dot(bwPoint,bwT),dot(bwPoint,bwB));
 float bwPx=max(length(dFdx(bwPoint)),length(dFdy(bwPoint)));
 vec4 bwFine=texture2D(bwGrain,bwUV*.69)-.5;
 vec4 bwRock=texture2D(bwGrain,bwUV*.157)-.5;
 vec4 bwStain=texture2D(bwGrain,bwUV*vec2(.36,.034))-.5;
 float bwFade=1.-smoothstep(.15,.83,bwPx);
`;
const masonry=`
 vec2 bwSize=bwSlab.xy;
 vec2 bwCell=bwUV/bwSize;
 vec2 bwEdge=(fract(bwCell+.5)-.5)*bwSize;
 float bwEdgeDist=min(abs(bwEdge.x),abs(bwEdge.y));
 float bwAA=max(.002,bwPx*.51);
 float bwJoint=(1.-smoothstep(.001,.006+bwAA,bwEdgeDist))*min(1.,.006/bwAA);
 float bwSalt=bwRand(floor(bwCell))-.5;
 float bwRunoff=max(.0,bwStain.b+.12)*(.6+max(.0,bwRock.a));
 float bwBase=1.-smoothstep(.04,.68,bwPoint.y+bwStain.a*.19);
 float bwRelief=bwFine.b*.22+bwRock.b*.13+bwSalt*.084-.55*bwJoint-bwRunoff*.18;
 diffuseColor.rgb*=1.+bwFade*bwRelief*bwSlab.z-.24*bwBase;
 diffuseColor.rgb*=vec3(1.,.993,.982)+bwRock.a*vec3(.05,.022,-.011);
 roughnessFactor=clamp(roughnessFactor+bwSlab.w+bwFine.a*.23+bwRock.b*.15-.07,.42,.98);
 vec2 bwGradient=(.19*bwFine.rg+.065*bwRock.rg)*bwSlab.z;
 bwGradient-=.13*sign(bwEdge)*bwJoint*step(abs(bwEdge),vec2(bwEdgeDist+.0001));
 normal=normalize(normal+mat3(viewMatrix)*(bwT*bwGradient.x+bwB*bwGradient.y));
`;
const metal=`
 vec4 bwBrush=texture2D(bwGrain,bwUV*vec2(.21,5.1))-.5;
 diffuseColor.rgb*=1.+bwFine.b*.13+bwBrush.b*.11+bwStain.a*.09;
 roughnessFactor=clamp(roughnessFactor-.13+bwSlab.w+bwBrush.a*.3+bwRock.b*.11,.21,.76);
 metalnessFactor=max(.28,metalnessFactor);
 normal=normalize(normal+mat3(viewMatrix)*(bwT*bwBrush.r+bwB*bwBrush.g)*.068);
`;
const glass=`
 #ifdef BW_PANES
  vec4 bwBay=vBay;
 #else
  vec4 bwBay=vec4(.5,.5,0.,0.);
 #endif
 float bwPane=step(.001,bwBay.z);
 #ifdef BW_RESIDENTIAL
  // Estimate the true pane proportions from local surface derivatives.
  // Compute these outside the material branches to retain gradients.
  vec2 span=max(fwidth(bwBay.xy),vec2(.00001));
  vec2 size=vec2(abs(dot(dFdx(bwPoint),bwT))+abs(dot(dFdy(bwPoint),bwT)),fwidth(bwPoint.y))/span;
  float bwAspect=clamp(size.x/max(.001,size.y),.24,2.4);
  float bwMip=clamp(log2(302.*max(span.x,span.y))-.6,0.,4.7);
 #endif
 float bwTint=smoothstep(-.012,.055,diffuseColor.b-diffuseColor.r);
 float bwWeight=max(bwPane,bwTint);
 #ifdef BW_TOWER
  bwWeight=1.;
 #endif
 vec2 bwWarp=(bwBay.xy-.5)*(.016+.017*bwBay.z)*bwPane;
 bwWarp+=bwRock.rg*.013+bwFine.rg*.002;
 normal=normalize(normal+mat3(viewMatrix)*(bwT*bwWarp.x+bwB*bwWarp.y)*bwWeight);
 roughnessFactor=mix(roughnessFactor,clamp(.14+bwRock.a*.085+bwStain.b*.081,.096,.24),bwWeight);
 metalnessFactor=mix(metalnessFactor,.04,bwWeight);
`;
const reflection=`
 vec3 bwSuite=vec3(0.);
 float bwVisibility=0.;
 if(bwWeight>.02){
  vec3 eye=inverseTransformDirection(geometryViewDir,viewMatrix);
  vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
  float facing=clamp(dot(bwN,eye),.0,1.);
  float fresnel=bwGlassTint.w+.62*pow(1.-facing,4.);
  vec3 sky=vec3(.48,.62,.78);
  #ifdef ENVMAP_TYPE_CUBE_UV
   vec3 probe=textureCubeUV(envMap,envMapRotation*ray,.075).rgb;
   sky=mix(sky,min(probe,vec3(2.5)),.86);
  #endif
  float horizon=smoothstep(-.23,.025,ray.y);
  sky=mix(vec3(.135,.169,.177),sky,horizon);
  vec3 reflected=bwNight>.5?sky*.145:bwStreet(bwPoint,ray,sky,bwPx);
  vec2 tangent=vec2(dot(eye,bwT),dot(eye,bwB));
  vec2 slope=-tangent*vec2(1.12,.87)/max(.14,facing);
  vec2 loc=bwBay.xy;
  if((abs(bwN.z)>abs(bwN.x)?bwT.x:bwT.z)<.0)slope.x=-slope.x;
  vec3 room=vec3(0.);
  if(bwPane>.5){
   room=bwRoom(loc,slope,bwBay.z,bwPx,bwBay.w);
   #ifdef BW_RESIDENTIAL
    float visible=1.-smoothstep(.064,.36,bwPx);
    if(bwBay.w<.70 && visible>.001 && bwPoint.y>4.2){
     bwSuite=bwInterior(loc,slope,bwBay.z,bwAspect,bwMip);
     bwVisibility=visible*smoothstep(.12,.48,facing);
     vec3 cool=bwSuite*vec3(.67,.84,1.);
     // Glazing reflectance varies from bay to bay, including the upper tower.
     float exposure=.15+.41*fract(bwBay.z*27.3);
     room=mix(room,cool*exposure,bwVisibility);
     fresnel*=.89+.21*fract(bwBay.z*41.7);
    }
   #endif
  }
  #ifdef BW_RESIDENTIAL
   vec3 transmission=totalDiffuse*.15+room*.92;
  #else
   vec3 transmission=totalDiffuse*.28+room*.84;
  #endif
  vec3 tint=bwGlassTint.rgb+.24*(diffuseColor.rgb-vec3(.13));
  #ifdef BW_TOWER
   transmission=totalDiffuse*.27+room*.64;
  #endif
  float seam=min(min(loc.x,1.-loc.x),min(loc.y,1.-loc.y));
  float seal=(1.-smoothstep(.0,.026,seam))*bwPane*(1.-smoothstep(.012,.085,bwPx));
  vec3 result=mix(transmission,reflected*tint,fresnel);
  #ifdef BW_RESIDENTIAL
   if(bwNight>.5)result=totalDiffuse*.65+reflected*tint*fresnel;
  #else
   if(bwNight>.5)result=totalDiffuse;
  #endif
  totalDiffuse=mix(totalDiffuse,result*(1.-.75*seal),bwWeight);
  totalSpecular=mix(totalSpecular,min(totalSpecular,vec3(1.24)),bwWeight);
 }
`;

// Some designers split each room into two or three panes. Connect them
// across narrow mullions before uploading the temporary bayFrame attribute.
// The lamps, curtains and carried view then agree across meeting edges.
// This attribute is preview-only and removed from the portable geometry.
function linkRooms(g){
 const index=g.index?.array,frame=g.attributes.bayFrame;
 if(!index||!frame||linked.has(frame))return;
 const a=frame.array,pos=g.attributes.position.array;
 const rows=new Map(),key=(x,z)=>Math.round(x*2)+'/'+Math.round(z*2);
 const panels=[];
 for(let k=0;k+5<index.length;k+=3){
  let i=index[k],j=index[k+1],l=index[k+2],h=index[k+5];
  if(i!==index[k+3])continue;
  if(l!==index[k+4]){if(j!==index[k+5])continue;h=index[k+4]}
  k+=3;
  const seed=a[4*i+2];if(!seed||a[4*i+3]>170)continue;
  const ids=[i,j,l,h].sort((b,c)=>a[4*b+1]-a[4*c+1]||a[4*b]-a[4*c]);
  if(!ids.every(v=>a[4*v+2]===seed))continue;
  const [v,w,t]=ids,x=pos[3*v],z=pos[3*v+2],y=pos[3*v+1],u=pos[3*w],r=pos[3*w+2];
  const height=pos[3*t+1]-y,len=Math.hypot(u-x,r-z);
  if(y<4.2||height<1.42||len<.39||len>2.25)continue;
  const panel={ids,x,z,y,u,r,height,len,tx:(u-x)/len,tz:(r-z)/len,seed};
  panels.push(panel);
  const cell=key(x,z);if(!rows.has(cell))rows.set(cell,[]);rows.get(cell).push(panel)
 }
 for(const p of panels){
  if(p.used)continue;
  const group=[p];
  let prev=p,width=p.len;
  // Permit a short gap for the glazing bead or an opening casement.
  for(let n=0;n<2;n++){
   if(width>=2.59)break;
   let next,dist=.194;
   for(const i of [-.205,.205])for(const j of [-.205,.205]){
    const cell=rows.get(key(prev.u+i,prev.r+j));if(!cell)continue;
    for(const v of cell){
     if(v===prev||v.used||width+v.len>3.64)continue;
     if(Math.abs(v.y-prev.y)>.019||Math.abs(v.height-prev.height)>.034)continue;
     if(v.tx*prev.tx+v.tz*prev.tz<.982)continue;
     const d=Math.hypot(v.x-prev.u,v.z-prev.r);
     if(d<dist){dist=d;next=v}
    }
   }
   if(!next)break;
   next.used=true;group.push(next);prev=next;width+=next.len;
  }
  p.used=true;
  if(group.length<2)continue;
  let u=0;
  for(const panel of group){
   const left=Math.round(u*255/width);u+=panel.len;
   const right=Math.round(u*255/width);
   for(const v of panel.ids){
    a[4*v]=a[4*v]?right:left;
    a[4*v+2]=p.seed;
    a[4*v+3]=1
   }
  }
 }
 frame.needsUpdate=true;
 linked.add(frame)
}

export function applySurfaces(district,scene){
 readySurfaces();
 const grain=finishMap(),nearby=proxies(district);
 district.root.updateMatrixWorld(true);
 for(const id of localModels){
  const item=district.models.get(id);if(!item)continue;
  const {original,b}=item,blocks=nearby(b);
  const study=finishes[id],colors=study||[.69,.9,1.,.19,1.47,.76,1.,0.];
  const palette={bwGlassTint:{value:new T.Vector4().fromArray(colors)},bwSlab:{value:new T.Vector4().fromArray(colors,4)}};
  original.traverse(mesh=>{
   const src=mesh.material;
   if(!mesh.isMesh||!src?.isMeshStandardMaterial||src.map||mesh.isInstancedMesh)return;
   const name=mesh.name.toLowerCase(),bay=!!mesh.geometry.attributes.bayFrame;
   if(/^balcony glass inserts|^balcony decor|planting|roof garden|play arch|lighting|letters|equipment|garden|steelwork fittings/.test(name))return;
   const tower=name==='kula · glazing';
   const pane=bay&&src.customProgramCacheKey()==='BW-window-quad';
   const glaze=tower||/glazing|glass|laminated|balcony end screens|window walls|window bays|windows|window wall|promenade curtain wall/.test(name);
   const frame=!glaze&&/metal|anodized|frames|stainless|trim|mullions|rails|railings|fittings|caps/.test(name)&&!name.includes('limestone');
   if(!glaze&&!frame&&!/stone|shell|ashlar|plates|ribbon|cladding|roof and balconies/.test(name))return;
   const key=src.customProgramCacheKey(),material=src.clone(),matrix=mesh.matrixWorld.clone();
   // Only single-sheet balustrades, never an opaque window / rail batch.
   if(/^(glass balustrades|laminated balcony panels|smoked glass balconies|parkview · balcony glass)$|· balcony end screens$/.test(name)){
    material.transparent=true;material.opacity=.49;material.depthWrite=false;material.forceSinglePass=true;
    mesh.castShadow=false;
   }
   const residential=Boolean(study&&glaze&&pane);
   if(residential)linkRooms(mesh.geometry);
   const kind=glaze?(tower?'tower':residential?'home':pane?'glass':'screen'):frame?'metal':'wall';
   material.customProgramCacheKey=()=>key+'-surface-'+kind;
   material.onBeforeCompile=(shader,renderer)=>{
    src.onBeforeCompile.call(material,shader,renderer);
    // Keep the existing occupancy pattern, light temperatures and crown.
    // Replace the coarse silhouette only where a detailed room is visible.
    if(residential)shader.fragmentShader=shader.fragmentShader.replace(
     'vec3 night=dim+on*cd*temp*room;',
     `vec3 night=dim+on*cd*temp*room;
      if(bwVisibility>.001){
       vec3 interiorLight=dim*.81+on*cd*temp*(.082+2.08*bwSuite);
       night=mix(night,interiorLight,bwVisibility);
      }`
    );
    Object.assign(shader.uniforms,palette,{bwMatrix:{value:matrix},bwGrain:{value:grain},bwNight:dusk},glaze?blocks:{},residential?{bwApartments:atlas}:{});
    shader.vertexShader='varying vec3 bwPoint; uniform mat4 bwMatrix;\n'+shader.vertexShader.replace(
     '#include <begin_vertex>','#include <begin_vertex>\n bwPoint=(bwMatrix*vec4(transformed,1.)).xyz;');
    const flags=(residential?'#define BW_RESIDENTIAL\n':'')+(pane?'#define BW_PANES\n':'')+(tower?'#define BW_TOWER\n':'');
    shader.fragmentShader=flags+preamble+(glaze?optics:'')+shader.fragmentShader
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+surface+(glaze?glass:frame?metal:masonry))
     .replace('#include <opaque_fragment>',(glaze?'':'outgoingLight+=siteGlow(bwPoint.xz+.9*bwN.xz,bwPoint.y)*diffuseColor.rgb*.8;\n')+'#include <opaque_fragment>')
     .replace('#include <transmission_fragment>','#include <transmission_fragment>\n'+(glaze?reflection:''));
    if(!glaze)light(shader);
   };
   mesh.material=material;
  })
 }
}
