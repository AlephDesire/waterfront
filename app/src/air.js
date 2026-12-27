// Time of day and weather. One table of light settings, one shared state.
// The three hours used by the picture gallery (14:30, 18:00 and 19:30) keep
// the light they had before the slider existed.
import * as T from 'three';
const clamp=T.MathUtils.clamp,lerp=(a,b,t)=>a+(b-a)*t,step=T.MathUtils.smoothstep;
export const presets={dawn:7,day:14.5,amber:18,dusk:19.5,night:22.5};
export const first=5,last=24;
const day={h:14.5,sky:[1,0,0],gain:1.11,sunny:1,warm:0,back:0xdce6e6,fog:0xacc3db,haze:.000935,probe:.41,sun:0xfff0d7,power:2.97,moon:0,
 dome:0xd9eaff,soil:0xd4c7af,hemi:1.06,fill:.079,river:0x478991,mirror:[.41,.59,.78],dusk:0,lamps:0,quay:0,lit:.6,night:0,gold:0,stars:0,glow:0,cloud:0xaeb9c1};
const amber={...day,h:18,sky:[0,1,0],gain:1.31,sunny:1.35,warm:1,back:0xe9ddce,fog:0xffcf9e,haze:.00122,probe:.295,sun:0xffba70,power:3.45,
 dome:0xb7d3ff,hemi:.92,fill:.057,dusk:.17,quay:.28,gold:1,cloud:0x9b98a0};
const dusk={h:19.5,sky:[0,0,1],gain:.84,sunny:0,warm:1,back:0x13263e,fog:0x565886,haze:.00106,probe:.131,sun:0xff9a5a,power:0,moon:.43,
 dome:0x96b7f5,soil:0x5d657e,hemi:.33,fill:.019,river:0x244d75,mirror:[.024,.046,.103],dusk:1,lamps:1,quay:1,lit:1,night:1,gold:0,stars:.12,glow:.25,cloud:0x343c54};
const deep={...dusk,h:22,gain:.13,back:0x0b1626,fog:0x161e33,haze:.00098,probe:.062,moon:.27,dome:0x7f9fe0,soil:0x474c60,hemi:.24,fill:.016,
 river:0x204166,mirror:[.012,.023,.055],lit:.86,stars:1,glow:1,cloud:0x151b28};
const table=[
 {...deep,h:5,gain:.2,lit:.2,stars:.75,moon:.22},
 {...dusk,h:5.9,gain:.66,lit:.34,moon:.12,stars:.1,glow:.1,probe:.15,hemi:.4},
 {...amber,h:6.6,sky:[0,.72,.28],gain:1.06,sunny:.9,power:2.7,sun:0xff9d62,back:0xd9c6c2,fog:0xe0b1a5,haze:.0019,hemi:1,probe:.33,mirror:[.34,.38,.5],dusk:.34,lamps:.25,quay:.4,lit:.42,night:.12,gold:.75,river:0x3d7583},
 {...amber,h:7.6,sky:[.35,.65,0],gain:1.2,sun:0xffcf98,power:3.1,back:0xe4e1d8,fog:0xe6d4c4,haze:.0015,hemi:1.12,probe:.37,dusk:.08,quay:.05,warm:.7,gold:.6,mirror:[.4,.52,.68]},
 {...day,h:9.6,sun:0xffe6c0,power:2.9},day,{...day,h:15.9},
 {...amber,h:17.1,sky:[.45,.55,0],gain:1.22,sun:0xffd9a5,power:3.2,dusk:.04,quay:.05,warm:.6,gold:.55,back:0xe3e2da,fog:0xd9cdbd,haze:.00105,probe:.35,hemi:1},
 amber,
 {...amber,h:18.75,sky:[0,.6,.4],gain:1.06,sunny:.8,sun:0xff8f4e,power:2.6,back:0xa39ba0,fog:0xc99a90,hemi:.62,probe:.21,mirror:[.2,.25,.37],dusk:.55,lamps:.55,quay:.7,lit:.8,night:.5,gold:.6,river:0x376b84},
 dusk,{...dusk,h:20.3,gain:.42,stars:.5,glow:.6,back:0x10203a,fog:0x35395f,probe:.095,hemi:.28,moon:.34,lit:.98},
 deep,{...deep,h:24,lit:.4}
];
const colours=['back','fog','sun','dome','soil','river','cloud'];
for(const k of table)for(const c of colours)if(!k[c].isColor)k[c]=new T.Color(k[c]);
// The sun rises over the hills behind the station and sets across the Sava.
// Angles: 0 east, 90 south, 180 west.
const orbit=[[5,-14,-14],[6.2,2,0],[7.2,14,9],[9.6,44,33],[12.2,92,53],[14.5,142.8,47.9],[16.5,151,27],[18,156,10.02],[18.95,160,0],[20,166,-12],[24,180,-40]];
const moonAt=[142.8,47.9];
export const kinds={clear:{cover:0,rain:0,snow:0},cloud:{cover:.78,rain:0,snow:0},rain:{cover:1,rain:1,snow:0},snow:{cover:.93,rain:0,snow:1}};

// Everything the renderer needs right now.
export const air={hour:14.5,weather:'clear',cover:0,rain:0,snow:0,wet:0,white:0,vector:new T.Vector3(),time:0,
 ...Object.fromEntries(colours.map(c=>[c,new T.Color()])),sky:[1,0,0],spin:[0,0,0],mirror:[0,0,0]};
// A plain object, so every material shares it by reference.
export const wx={x:0,y:0,z:0,w:0};
const rad=Math.PI/180,pale=new T.Color();
export function setHour(h){
 h=air.hour=clamp(+h||0,first,last);
 let i=1;while(i<table.length-1&&table[i].h<h)i++;
 const a=table[i-1],b=table[i],t=clamp((h-a.h)/(b.h-a.h),0,1);
 for(const k in b)if(typeof b[k]==='number'&&k!=='h')air[k]=lerp(a[k],b[k],t);
 for(const k of colours)air[k].copy(a[k]).lerp(b[k],t);
 for(let k=0;k<3;k++){air.sky[k]=lerp(a.sky[k],b.sky[k],t);air.mirror[k]=lerp(a.mirror[k],b.mirror[k],t)}
 let j=1;while(j<orbit.length-1&&orbit[j][0]<h)j++;
 const [h0,a0,e0]=orbit[j-1],[h1,a1,e1]=orbit[j],u=clamp((h-h0)/(h1-h0),0,1);
 let az=lerp(a0,a1,u),el=lerp(e0,e1,u);
 // The clouds in each panorama turn with the sun they were photographed with.
 air.spin=[34.19-az,34.8-az,h<12?161:4].map(v=>v*rad);
 air.power*=step(el,.4,5);air.elevation=el;
 air.sunLike=air.power>0;
 if(!air.sunLike){[az,el]=moonAt;air.power=air.moon*(h<12?1-step(h,5.6,6.2):step(h,18.98,19.5));air.sun.setHex(0x9ac4ff)}
 el=Math.max(el,3.2);
 air.vector.set(Math.cos(az*rad)*Math.cos(el*rad),Math.sin(el*rad),Math.sin(az*rad)*Math.cos(el*rad));
 overcast();return air
}
function overcast(){
 const c=air.cover,gloom=c*(1-air.dusk);
 air.power*=1-.93*c;air.sunny*=Math.max(0,1-1.35*c);air.stars*=Math.max(0,1-1.5*c);air.gold*=1-.8*c;
 air.hemi*=1+.32*gloom;air.dome.lerp(pale.setHex(0xdfe6ec),.7*gloom);air.fill*=1+gloom;
 air.fog.lerp(air.cloud,.92*c);air.back.lerp(air.cloud,.55*c);air.river.lerp(pale.copy(air.cloud).multiplyScalar(.55),.5*c);
 air.haze*=1+.6*c+1.5*air.rain+2.6*air.snow;
 for(let i=0;i<3;i++)air.mirror[i]=lerp(air.mirror[i],air.cloud.toArray()[i]*.85,.85*c);
 // Dark clouds bring the lights on earlier.
 air.dusk=Math.max(air.dusk,.17*c);air.lit=Math.max(air.lit,.8*c);
 air.headlights=air.lamps>.2||air.rain>.3||air.snow>.3;
 wx.x=air.wet;wx.y=air.white;wx.w=air.rain
}
// Clouds, rain and ground cover drift towards the chosen weather.
export function drift(dt,snap=false){
 const goal=kinds[air.weather]||kinds.clear;let busy=false;
 const go=(k,to,seconds)=>{
  const d=to-air[k];if(!d)return;
  busy=true;air[k]=snap?to:Math.abs(d)<=dt/seconds?to:air[k]+Math.sign(d)*dt/seconds
 };
 go('cover',goal.cover,1.6);go('rain',goal.rain,1.8);go('snow',goal.snow,1.8);
 go('wet',goal.rain?1:0,goal.rain?3:5);go('white',goal.snow?1:0,goal.snow?6:3.5);
 return busy
}
export const clock=h=>{const m=Math.round(h*60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
export const part=h=>h<5.8?'Ночь':h<8?'Рассвет':h<11?'Утро':h<16.8?'День':h<18.95?'Закат':h<21?'Вечер':'Ночь';

// Rain and snow act on every lit material in the scene. The rooms use baked
// light and stay dry. NO_WEATHER keeps people and showroom cars out of it.
const physical=T.ShaderLib.physical;
physical.uniforms.cityWeather={value:wx};
physical.fragmentShader=physical.fragmentShader
.replace('#include <clipping_planes_pars_fragment>',`#include <clipping_planes_pars_fragment>
#ifndef NO_WEATHER
uniform vec4 cityWeather;
float wxHash(vec2 p){return fract(sin(dot(p,vec2(41.31,289.17)))*4375.85);}
float wxNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(wxHash(i),wxHash(i+vec2(1.,0.)),f.x),mix(wxHash(i+vec2(0.,1.)),wxHash(i+vec2(1.,1.)),f.x),f.y);
}
#endif`)
.replace('#include <clearcoat_normal_fragment_begin>',`
#ifndef NO_WEATHER
if(cityWeather.x+cityWeather.y>.002){
 vec3 wxP=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz;
 if(wxP.y>-1.9){
  float wxUp=inverseTransformDirection(normal,viewMatrix).y;
  vec3 wxSky=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  if(cityWeather.x>.002){
   float level=smoothstep(.55,.95,wxUp),w=cityWeather.x*(.3+.7*level);
   float pool=wxP.y<.7?smoothstep(.5,.71,.68*wxNoise(wxP.xz*.21)+.32*wxNoise(wxP.xz*.83))*level:0.;
   diffuseColor.rgb*=1.-(.36+.16*pool)*w;
   roughnessFactor=mix(roughnessFactor,mix(.36,.045,pool),w*level);
   vec3 wxN=normalize(mix(normal,wxSky,.92*pool*w));
   float reach=1.-smoothstep(9.,26.,length(vViewPosition));
   if(cityWeather.w>.02&&reach>0.&&level>.5&&wxP.y<.7){
    vec2 g=wxP.xz*2.6,ring=vec2(0.);
    for(int k=0;k<2;k++){
     vec2 q=g*(1.+.37*float(k))+7.3*float(k),c=floor(q);
     float r=wxHash(c),age=fract(cityWeather.z*1.35+r*9.);
     vec2 d=fract(q)-.3-.4*vec2(r,fract(r*17.));
     float l=length(d);
     ring+=d/max(l,.01)*sin(clamp((l-age*.42)*46.,-3.14,3.14))*(1.-age)*step(l,.5);
    }
    wxN=normalize(wxN+(viewMatrix*vec4(ring.x,0.,ring.y,0.)).xyz*.13*reach*cityWeather.w*(.3+.7*pool));
   }
   normal=wxN;
  }
  if(cityWeather.y>.002){
   float drifts=.65*wxNoise(wxP.xz*.6)+.35*wxNoise(wxP.xz*3.1);
   float cover=smoothstep(.36,.74,wxUp+.24*(drifts-.5))*smoothstep(0.,.55,cityWeather.y*1.55-drifts);
   #ifdef WX_ROAD
   cover*=.42+.4*drifts;
   #endif
   #ifdef WX_LEAF
   // Twigs hold snow on every side, and the summer green fades.
   cover=mix(cover*.62,.5*smoothstep(0.,1.,cityWeather.y)*(.5+drifts),.6);
   diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.6,.1))*vec3(1.15,1.02,.86),.72*cityWeather.y);
   #endif
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9)*(.93+.1*drifts),cover);
   roughnessFactor=mix(roughnessFactor,.82,cover);metalnessFactor*=1.-cover;
   normal=normalize(mix(normal,wxSky,.55*cover));
  }
 }
}
#endif
#include <clearcoat_normal_fragment_begin>`);

// Drops and flakes. In a walk they fill a box that travels with the camera.
// Over the map they are drawn flat on the screen, where metres mean little.
export function createPrecipitation(small){
 const N=small?2600:6500,flakes=small?1700:4200,rnd=()=>Math.random();
 const seed=[],end=[];
 for(let i=0;i<N;i++){const s=[rnd(),rnd(),rnd(),rnd()];seed.push(...s,...s);end.push(0,1)}
 const shared={wxTime:{value:0},wxEye:{value:new T.Vector3()},wxAmount:{value:0},wxFlat:{value:0},wxLight:{value:new T.Color()},wxAspect:{value:1},wxRoom:{value:new T.Vector4()},wxSize:{value:new T.Vector4()},wxPixels:{value:800}};
 const common=`uniform float wxTime,wxAmount,wxFlat,wxAspect,wxPixels;uniform vec3 wxEye;uniform vec4 wxRoom,wxSize;varying float wxFade;
  // Is this point under the roof of the room the visitor stands in?
  bool indoors(vec3 p){
   if(wxSize.x<=0.)return false;
   vec2 d=p.xz-wxRoom.xy;float u=dot(d,wxRoom.zw),v=dot(d,vec2(-wxRoom.w,wxRoom.z));
   return u>-.3&&u<wxSize.x&&v>-wxSize.y&&v<wxSize.z;
  }`;
 const rg=new T.BufferGeometry();
 rg.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(N*6),3));
 rg.setAttribute('seed',new T.Float32BufferAttribute(seed,4));rg.setAttribute('tip',new T.Float32BufferAttribute(end,1));
 const rain=new T.LineSegments(rg,new T.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,
  vertexShader:common+`attribute vec4 seed;attribute float tip;
  void main(){
   if(seed.w>wxAmount){gl_Position=vec4(2.,2.,2.,1.);return;}
   if(wxFlat>.5){
    float y=1.1-fract(seed.y+wxTime*(1.5+seed.z))*2.2,l=.045+.05*seed.z;
    gl_Position=vec4((seed.x*2.4-1.2)-(y+tip*l)*.09,y+tip*l,-.99,1.);wxFade=(.1+.2*seed.z)*tip;return;
   }
   vec3 box=vec3(27.,15.,27.),fall=vec3(-1.1,-10.5-3.*seed.w,.5);
   vec3 p=mod(seed.xyz*box+fall*wxTime-wxEye,box)-box*.5+wxEye;
   if(indoors(p)||p.y<-2.2){gl_Position=vec4(2.,2.,2.,1.);return;}
   p-=normalize(fall)*tip*(.34+.3*seed.w);
   float d=distance(p,wxEye);
   wxFade=smoothstep(.5,2.4,d)*(1.-smoothstep(8.,14.,d))*(.16+.36*tip);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`uniform vec3 wxLight;varying float wxFade;void main(){gl_FragColor=vec4(wxLight,wxFade);
   #include <colorspace_fragment>
  }`}));
 const sg=new T.BufferGeometry(),ss=[];for(let i=0;i<flakes;i++)ss.push(rnd(),rnd(),rnd(),rnd());
 sg.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(flakes*3),3));sg.setAttribute('seed',new T.Float32BufferAttribute(ss,4));
 const snow=new T.Points(sg,new T.ShaderMaterial({uniforms:{...shared,wxAmount:{value:0}},transparent:true,depthWrite:false,
  vertexShader:common+`attribute vec4 seed;
  void main(){
   if(seed.w>wxAmount){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
   float t=wxTime,r=fract(seed.w*37.);
   if(wxFlat>.5){
    float y=1.1-fract(seed.y+t*(.07+.08*seed.z))*2.2;
    gl_Position=vec4(fract(seed.x+t*.012+.012*sin(t*(.6+r)+40.*r))*2.2-1.1,y,-.99,1.);
    gl_PointSize=wxPixels*(.0022+.0035*seed.z*r);wxFade=.35+.45*seed.z;return;
   }
   vec3 box=vec3(25.,13.,25.);
   vec3 at=seed.xyz*box+vec3(-.55,-1.15-.5*r,.3)*t+vec3(sin(t*(.7+r)+50.*r),0.,cos(t*(.9-.4*r)+31.*r))*.3;
   vec3 p=mod(at-wxEye,box)-box*.5+wxEye;
   if(indoors(p)||p.y<-2.2){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   float d=gl_Position.w;wxFade=smoothstep(.35,1.4,d)*(1.-smoothstep(9.,12.5,d))*.9;
   gl_PointSize=clamp(wxPixels*projectionMatrix[1][1]*(.011+.014*r)/max(d,.1),1.2,26.);
  }`,
  fragmentShader:`uniform vec3 wxLight;varying float wxFade;void main(){
   vec2 q=gl_PointCoord-.5;float a=1.-smoothstep(.12,.5,length(q));gl_FragColor=vec4(wxLight*1.25,wxFade*a);
   #include <colorspace_fragment>
  }`}));
 const group=new T.Group();group.name='Rain and snow';
 for(const o of [rain,snow]){o.frustumCulled=false;o.renderOrder=20;group.add(o)}
 const light=new T.Color();
 function update(camera,walking,time,room,pixels){
  rain.visible=air.rain>.01;snow.visible=air.snow>.01;group.visible=rain.visible||snow.visible;
  if(!group.visible)return;
  shared.wxTime.value=time%3600;shared.wxEye.value.copy(camera.position);shared.wxFlat.value=walking?0:1;shared.wxPixels.value=pixels;
  shared.wxAmount.value=air.rain;snow.material.uniforms.wxAmount.value=air.snow;
  shared.wxLight.value.copy(light.setHex(0xe9f0f6)).lerp(light.setHex(0x8d99b4),air.dusk);
  if(room){shared.wxRoom.value.set(room.x,room.z,room.c,room.s);shared.wxSize.value.set(room.w+.3,room.D+.3,room.depth+.3,0)}else shared.wxSize.value.x=0
 }
 return {group,update}
}
setHour(14.5);
