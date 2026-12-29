// Age and dirt for the ground, and lamplight that falls on it. Everything is
// painted in the browser, so the page carries no extra pictures.
import * as T from 'three';
import {random} from './geo.js';

// One seamless tile. R broad stains, G gravel, B distance to a crack, A blotches.
function tile(){
 const N=256,r=random(77123),fields=[];
 const layer=(from,to,fall)=>{
  const out=new Float32Array(N*N);let amp=1,sum=0;
  for(let n=from;n<=to;n*=2){
   const grid=Float32Array.from({length:n*n},()=>r());
   for(let y=0;y<N;y++){
    const v=y*n/N,j=Math.floor(v),b=v-j,t=b*b*(3-2*b),row=n*j,next=n*((j+1)%n);
    for(let x=0;x<N;x++){
     const u=x*n/N,i=Math.floor(u),a=u-i,s=a*a*(3-2*a),k=(i+1)%n;
     out[y*N+x]+=amp*((1-t)*((1-s)*grid[row+i]+s*grid[row+k])+t*((1-s)*grid[next+i]+s*grid[next+k]))
    }
   }
   sum+=amp;amp*=fall
  }
  for(let i=0;i<out.length;i++)out[i]/=sum;
  return out
 };
 fields.push(layer(4,64,.55),layer(64,256,.9),layer(4,128,.56),layer(8,64,.6));
 const px=new Uint8Array(N*N*4);
 for(let i=0;i<N*N;i++){
  px[4*i]=255*Math.min(1,Math.max(0,.5+1.7*(fields[0][i]-.5)));
  px[4*i+1]=255*Math.min(1,Math.max(0,.5+1.5*(fields[1][i]-.5)));
  px[4*i+2]=255*Math.min(1,Math.abs(fields[2][i]-.5)*7);
  px[4*i+3]=255*Math.min(1,Math.max(0,.5+1.8*(fields[3][i]-.5)))
 }
 const map=new T.DataTexture(px,N,N);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;map.name='Wear • procedural';return map
}
export const wear={value:tile()};
// Phones get the broad stains only: no cracks, covers or gum.
export const lite=matchMedia('(pointer:coarse)').matches;
export const wearHeader=(lite?'#define SITE_LITE\n':'')+`uniform sampler2D siteWear;
float siteHash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
`;

// Each recipe edits diffuseColor. sitePx is the size of a pixel in metres, so
// detail finer than the screen fades out and never shimmers.
const common=`
 float sitePx=max(length(dFdx(siteXZ)),length(dFdy(siteXZ))),siteGloss=0.;
 vec2 bank=vec2(dot(siteXZ,vec2(.5,-.8660254)),dot(siteXZ,vec2(.8660254,.5)));
 vec4 wideWear=texture2D(siteWear,bank/71.),midWear=texture2D(siteWear,bank.yx/19.7+.31),nearWear=vec4(.5);
 #ifndef SITE_LITE
 nearWear=texture2D(siteWear,bank/3.3+.7);
 #endif
 float nearBy=1.-smoothstep(.03,.16,sitePx);
`;
export const recipes={
 road:common+`
 float shade=.70+.46*wideWear.r+.30*(midWear.a-.5);
 // Repairs: darker rectangles with a sealed edge.
 vec2 lot=bank/vec2(7.3,4.1),cell=floor(lot);float pick=siteHash(cell);
 if(pick>.78){
  vec2 half2=vec2(.9+2.*siteHash(cell+3.),.5+1.*siteHash(cell+7.)),at=abs((fract(lot)-.5)*vec2(7.3,4.1))-half2;
  float d=max(at.x,at.y),soft=max(.012,sitePx);
  float inside=1.-smoothstep(-soft,soft,d);
  shade*=1.-inside*(.16+.22*siteHash(cell+11.));
  shade*=1.-.34*(1.-smoothstep(.02,.03+soft,abs(d)))*(1.-smoothstep(.05,.3,sitePx));
 }
 #ifndef SITE_LITE
 // Cracks gather where the surface is oldest.
 float old=smoothstep(.5,.72,wideWear.a),line=1.-smoothstep(.02,.055+sitePx*.9,texture2D(siteWear,bank/11.+.13).b);
 shade*=1.-.55*line*old*(1.-smoothstep(.02,.12,sitePx));
 // Oil and tyre dust.
 float oil=smoothstep(.70,.88,midWear.a*.6+nearWear.a*.4);
 shade*=1.-.2*oil*nearBy;siteGloss=-.16*oil;
 shade*=1.+.34*(nearWear.g-.5)*nearBy;
 // Cast iron covers.
 vec2 hole=bank/vec2(23.,17.),hc=floor(hole);
 if(siteHash(hc+31.)>.45&&sitePx<.14){
  vec2 q=(fract(hole)-.5)*vec2(23.,17.)+vec2(siteHash(hc+2.)-.5,siteHash(hc+5.)-.5)*9.;
  float d=length(q),soft=max(.006,sitePx);
  float lid=1.-smoothstep(.31-soft,.31+soft,d),ring=1.-smoothstep(.018,.024+soft,abs(d-.33));
  vec2 stud=abs(fract(q*9.)-.5);float relief=smoothstep(.2,.3,max(stud.x,stud.y));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.073,.07)*(.8+.7*relief),lid);
  shade*=1.-.55*ring;siteGloss-=.3*lid;
 }
 #endif
 diffuseColor.rgb*=shade*vec3(1.02,1.,.975);
`,
 plate:common+`
 // Large granite slabs in running bond, 1.2 by 0.6 metres.
 vec2 slab=bank/vec2(1.2,.6);slab.x+=.5*mod(floor(slab.y),2.);
 vec2 id=floor(slab),edge=(.5-abs(fract(slab)-.5))*vec2(1.2,.6);
 float tone=siteHash(id),show=1.-smoothstep(.09,.42,sitePx);
 float seam=1.-smoothstep(.003,.009+sitePx*.8,min(edge.x,edge.y));
 float stain=smoothstep(.52,.86,midWear.a*.55+wideWear.r*.45);
 diffuseColor.rgb*=1.+show*(.15*(tone-.5)+.05*(step(.93,tone)-.07));
 diffuseColor.rgb*=1.-.42*seam*show*min(1.,.02/max(.008,sitePx));
 diffuseColor.rgb*=(.89+.2*wideWear.r)*(1.-.13*stain)*(1.+.12*(nearWear.g-.5)*nearBy);
 #ifndef SITE_LITE
 // Chewing gum and drips, close up only.
 vec2 gum=bank*2.3,gc=floor(gum);
 if(sitePx<.012&&siteHash(gc+17.)>.93){float d=length(fract(gum)-.5-.3*(siteHash(gc)-.5));diffuseColor.rgb*=1.-.3*(1.-smoothstep(.03,.05,d));}
 #endif
 siteGloss=.08*(tone-.5)-.1*stain;
`,
 stone:common+`
 float stain=smoothstep(.55,.9,midWear.a*.6+wideWear.r*.4);
 diffuseColor.rgb*=(.87+.24*wideWear.r)*(1.-.15*stain)*(1.+.1*(nearWear.a-.5)*nearBy);
 siteGloss=-.1*stain;
`,
 lawn:common+`
 // Worn and dry patches, clover and shade.
 float dry=smoothstep(.56,.86,midWear.a*.55+wideWear.a*.45),lush=smoothstep(.5,.8,wideWear.r);
 float level=dot(diffuseColor.rgb,vec3(.3,.6,.1));
 diffuseColor.rgb=mix(vec3(level),diffuseColor.rgb,.84);
 diffuseColor.rgb*=mix(vec3(1.),vec3(1.24,1.04,.86),dry*.75);
 diffuseColor.rgb*=mix(vec3(.98),vec3(.70,.84,.74),lush*.7);
 diffuseColor.rgb*=.84+.3*midWear.r+.22*(nearWear.a-.5)*nearBy;
`,
 grit:common+`
 // Bare soil, gravel and wheel tracks on the building plots.
 float damp=smoothstep(.45,.8,midWear.a*.6+wideWear.r*.4);
 float pale=dot(diffuseColor.rgb,vec3(.33));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(pale)*vec3(1.05,1.,.93),.3);
 diffuseColor.rgb*=(.82+.3*wideWear.a)*(1.-.2*damp)*(1.+.42*(nearWear.g-.5)*nearBy);
`
};
export const finish=`
 roughnessFactor=clamp(roughnessFactor+siteGloss,.2,1.);
`;

// Road paint that traffic has worn down to the asphalt.
export function paintMaterial(){
 const m=new T.MeshStandardMaterial({name:'Road paint',vertexColors:true,roughness:.62,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 m.defines.WX_ROAD='';m.customProgramCacheKey=()=>'BW-road-paint';
 m.onBeforeCompile=s=>{
  s.uniforms.siteWear=wear;light(s);
  s.vertexShader='varying vec2 siteXZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n siteXZ=position.xz;');
  s.fragmentShader='varying vec2 siteXZ;\n'+wearHeader+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {
   float px=max(length(dFdx(siteXZ)),length(dFdy(siteXZ)));
   vec4 a=texture2D(siteWear,siteXZ/2.1),b=texture2D(siteWear,siteXZ.yx/17.);
   float worn=smoothstep(.52,.80,.42*a.g+.30*a.a+.28*b.r+.10);
   // Only white and yellow road paint wears; coloured inlays are stone.
   worn*=step(.42,diffuseColor.r);
   diffuseColor.rgb*=.80+.14*b.a;
   diffuseColor.a*=mix(1.-.62*worn,1.-.2*step(.42,diffuseColor.r),smoothstep(.03,.2,px));
  }`).replace('#include <opaque_fragment>','outgoingLight+=siteGlow(siteXZ,-.1)*diffuseColor.rgb;\n#include <opaque_fragment>');
 };
 return m
}

// ---- Lamplight ----
// Red: street lamps. Green: shop windows. Both are painted once on a map of
// the district and read by the paving, the façades and the trees.
export const glow={map:{value:null},power:{value:0},shops:{value:0},wet:{value:0}};
const lampHeader=`uniform sampler2D streetHeat;uniform float streetDusk,streetShops,streetWet;
vec3 siteGlow(vec2 p,float height){
 if(streetDusk+streetShops<.02)return vec3(0.);
 vec2 uv=(p+vec2(600.,840.))*1.24/vec2(1536.,2048.);
 if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return vec3(0.);
 vec2 f=texture2D(streetHeat,vec2(uv.x,1.-uv.y)).rg;f*=f;
 return (f.r*streetDusk*vec3(2.9,1.8,.86)*exp(-max(0.,height-2.)*.24)+f.g*streetShops*vec3(2.5,1.9,1.25)*exp(-max(0.,height)*.42))*(1.+.8*streetWet);
}
`;
export function light(shader){
 Object.assign(shader.uniforms,{streetHeat:glow.map,streetDusk:glow.power,streetShops:glow.shops,streetWet:glow.wet});
 shader.fragmentShader=lampHeader+shader.fragmentShader
}
export function paintGlow(lamps,fronts){
 const c=document.createElement('canvas');c.width=1536;c.height=2048;
 const b=c.getContext('2d');b.fillStyle='#000';b.fillRect(0,0,1536,2048);b.globalCompositeOperation='lighter';
 const at=(x,z)=>[(x+600)*1.24,(z+840)*1.24];
 for(const [x,z,reach,strength] of lamps){
  const [u,v]=at(x,z),r=reach*1.24,g=b.createRadialGradient(u,v,0,u,v,r);
  for(const [t,a] of [[0,1],[.2,.86],[.45,.5],[.72,.2],[1,0]])g.addColorStop(t,'rgb('+Math.round(255*strength*a)+',0,0)');
  b.fillStyle=g;b.fillRect(u-r,v-r,2*r,2*r)
 }
 // A window throws a soft trapezoid on the pavement in front of it.
 b.globalCompositeOperation='lighten';
 for(const {x,z,c:co,s,w,depth} of fronts){
  const steps=9;
  for(let i=steps;i>=0;i--){
   const out=.4+i*.72,side=.12*out,k=Math.round(215*Math.pow(1-i/(steps+1),1.25));
   const p=(a,o)=>at(x+co*a-s*(depth+o),z+s*a+co*(depth+o));
   b.fillStyle='rgb(0,'+k+',0)';b.beginPath();b.moveTo(...p(-.3,-.6));b.lineTo(...p(w+.3,-.6));b.lineTo(...p(w+side,out));b.lineTo(...p(-side,out));b.closePath();b.fill()
  }
 }
 const map=new T.CanvasTexture(c);map.anisotropy=2;map.name='Lamplight';glow.map.value=map;return map
}
