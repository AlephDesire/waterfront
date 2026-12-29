import * as T from 'three';
import {air} from './air.js';

// Screen-space lighting. The geometry is rendered once into a linear buffer.
// Depth is sampled directly, so there is no second normal/material pass.
const vertexShader=`
varying vec2 vUV;
void main(){
 vUV=position.xy*.5+.5;
 gl_Position=vec4(position.xy,0.,1.);
}`;
const film=`
varying vec2 vUV;
uniform sampler2D hdr, zBuffer, glow;
uniform vec2 pixel;
uniform vec4 frustum;
uniform vec2 rangeZ;
uniform float mist;uniform float golden,night,parallel,portrait,aoLevel,wet,eyeY;
uniform vec3 upward;
float grain(vec2 uv){
 return fract(52.982*fract(dot(uv,vec2(.06711056,.00583715))));
}
float linearDepth(vec2 uv){
 float z=texture2D(zBuffer,uv).r;
 return parallel>.5?mix(rangeZ.x,rangeZ.y,z):rangeZ.x*rangeZ.y/max(.0001,rangeZ.y-z*(rangeZ.y-rangeZ.x));
}
vec3 world(vec2 uv){
 float z=linearDepth(uv);
 return vec3((frustum.xy*uv+frustum.zw)*mix(z,1.,parallel),-z);
}
// Use gradients from the neighbours on the same side of each silhouette.
vec3 stableGrad(vec3 p,vec2 o){
 vec3 a=p-world(vUV-o),b=world(vUV+o)-p;
 return abs(a.z)<abs(b.z)?a:b;
}
float shelter(float seed){
 vec3 p=world(vUV);
 if(-p.z>.997*rangeZ.y)return 0.;
 vec3 tangent=stableGrad(p,vec2(pixel.x,0.)),bitangent=stableGrad(p,vec2(0.,pixel.y));
 vec3 n=normalize(cross(tangent,bitangent));
 float unit=frustum.y*pixel.y*mix(-p.z,1.,parallel);
 float radius=clamp(unit*10.,.69,parallel>.5?10.:4.);
 float stride=min(radius/unit,48.);
 if(stride<1.6)return 0.;
 vec2 spin=vec2(cos(6.283*seed),sin(6.283*seed));
 mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
 float occ=0.,area=0.;
 for(int i=0;i<12;i++){
  float t=(float(i)+.9)/12.;
  float r=max(1.,stride*t*t);
  vec2 du=floor(spin*r+.5)*pixel;
  vec3 ray=world(vUV+du)-p;
  float d2=max(dot(ray,ray),.0000005);
  float q=dot(n,ray)*inversesqrt(d2)-.078;
  float w=1.0-.4*t;
  occ+=max(0.,q)*w*max(0.,1.-d2/(radius*radius));
  area+=w;
  spin=turn*spin;
 }
 return min(.53,occ/area*2.15)*smoothstep(1.6,4.0,stride);
}
// Wet paving mirrors whatever the frame already holds. Only points close to
// street level and facing up take part, and only for a perspective camera.
#ifndef STEPS
#define STEPS 22
#endif
vec4 puddle(float seed){
 vec3 p=world(vUV);
 if(-p.z>120.)return vec4(0.);
 float ground=dot(p,upward)+eyeY;
 if(ground<-.3||ground>.42)return vec4(0.);
 vec3 n=normalize(cross(stableGrad(p,vec2(pixel.x,0.)),stableGrad(p,vec2(0.,pixel.y))));
 float level=smoothstep(.93,.985,dot(n,upward));
 if(level<=0.)return vec4(0.);
 vec3 eye=normalize(p),ray=reflect(eye,upward);
 float t=.25+.012*-p.z,last=0.;
 t*=.7+.6*seed;
 for(int i=0;i<STEPS;i++){
  vec3 q=p+ray*t;
  if(q.z>-rangeZ.x)break;
  vec2 uv=(vec2(q.xy)/-q.z-frustum.zw)/frustum.xy;
  if(uv.x<=.002||uv.x>=.998||uv.y>=.998||uv.y<=0.)break;
  float d=linearDepth(uv)+q.z;
  if(d<0.&&d>-max(1.2,(t-last)*1.6)){
   vec2 edge=min(uv,1.-uv);
   float fade=smoothstep(0.,.08,min(edge.x,edge.y))*smoothstep(120.,60.,-p.z);
   float fresnel=.16+.84*pow(1.-max(0.,dot(-eye,upward)),4.);
   return vec4(texture2D(hdr,uv).rgb,level*fade*fresnel);
  }
  last=t;t*=1.31;
 }
 return vec4(0.);
}
vec3 response(vec3 c){
 // Preserve mid-tone contrast, compress source highlights smoothly.
 c=max(vec3(.0),c);
 vec3 h=max(c-vec3(.54),0.);
 c=min(vec3(.54),c)+.46*(1.-exp(-h/.46));
 vec3 contrast=pow(max(c,vec3(.0)),vec3(1.058-.025*night));
 return contrast;
}
void main(){
 float noise=grain(gl_FragCoord.xy);
 vec3 sample0=texture2D(hdr,vUV).rgb;
 float ao=shelter(noise)*aoLevel;
 // Contact shade fades in the haze like everything else.
 if(mist>0.){float d=mist*linearDepth(vUV);ao*=exp(-d*d);}
 vec3 local=(texture2D(hdr,vUV+vec2(0.,pixel.y)).rgb+texture2D(hdr,vUV-vec2(0.,pixel.y)).rgb+
  texture2D(hdr,vUV+vec2(pixel.x,0.)).rgb+texture2D(hdr,vUV-vec2(pixel.x,0.)).rgb)*.25;
 vec3 c=sample0+clamp(sample0-local,vec3(-.045),vec3(.045))*.17;
 if(wet>.01){vec4 m=puddle(noise);c=mix(c,min(m.rgb,vec3(2.2)),.62*wet*m.a);}
 c*=1.-ao;
 vec3 veil=texture2D(glow,vUV).rgb;
 c+=veil*(.124+.185*night+.04*golden);
 float lum=dot(c,vec3(.2126,.7152,.0722));
 vec2 q=vUV-.5;
 float vignette=1.-.24*dot(q,q);
 c*=vignette*(1.105+.14*night+.048*golden);
 float l=smoothstep(.03,.52,lum);
 c*=mix(vec3(.985,1.,1.012),vec3(1.022,1.,.968),l);
 c=mix(vec3(dot(c,vec3(.27,.63,.1))),c,1.036+golden*.045-night*.03);
 c=response(c);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(noise-.5)*.0044;
}`;
const blur=`
varying vec2 vUV;uniform sampler2D source;uniform vec2 axis;uniform float night;uniform float extract;
vec3 glowAt(vec2 uv){
 vec3 c=min(texture2D(source,uv).rgb,vec3(3.2));
 float y=max(max(c.r,c.b),c.g);
 return c*mix(1.,smoothstep(.59-.27*night,1.13-.44*night,y),extract);
}
void main(){
 vec3 s=glowAt(vUV)*.227027;
 s+=(glowAt(vUV+axis*1.3846)+glowAt(vUV-axis*1.3846))*.316216;
 s+=(glowAt(vUV+axis*3.23077)+glowAt(vUV-axis*3.23077))*.070270;
 gl_FragColor=vec4(s,1.);
}`;
export function createLens(renderer){
 const screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const u=values=>Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]));
 const full=renderer.extensions.has('EXT_color_buffer_float');
 const type=full?T.HalfFloatType:T.UnsignedByteType;
 const frame=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
 const ping=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false}),pong=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false});
 const finish=new T.ShaderMaterial({vertexShader,fragmentShader:film,depthWrite:false,depthTest:false,
   uniforms:u({hdr:frame.texture,zBuffer:frame.depthTexture,glow:pong.texture,pixel:new T.Vector2(),frustum:new T.Vector4(),rangeZ:new T.Vector2(),night:0,golden:0,parallel:0,portrait:0,aoLevel:1,mist:0,wet:0,eyeY:0,upward:new T.Vector3()})});
 const light=new T.ShaderMaterial({vertexShader,fragmentShader:blur,depthWrite:false,depthTest:false,
   uniforms:u({source:null,axis:new T.Vector2(),extract:0,night:0})});
 const quad=new T.Mesh(geom,finish);quad.frustumCulled=false;
 const size=new T.Vector2();
 let samples=-1;
 // dry: no puddles. A number instead gives the polish of an indoor floor at that height.
 function draw(scene,camera,flags,small,dry=false,ground=0){
  if(!flags.film){renderer.render(scene,camera);return}
  const {x:w,y:h}=renderer.getDrawingBufferSize(size);
  const aa=Math.min(renderer.capabilities.maxSamples,small?2:4);
  if(samples!==aa){frame.dispose();frame.samples=aa;samples=aa}
  frame.setSize(w,h);
  const dx=Math.ceil(w/4),dy=Math.ceil(h/4);
  ping.setSize(dx,dy);pong.setSize(dx,dy);
  const a=finish.uniforms,b=light.uniforms;
  a.pixel.value.set(1/w,1/h);a.night.value=b.night.value=air.night;
  a.golden.value=air.gold;a.parallel.value=Number(!!camera.isOrthographicCamera);
  a.aoLevel.value=flags.shadows?1:0;
  a.mist.value=scene.fog&&!camera.isOrthographicCamera?scene.fog.density:0;
  a.wet.value=typeof dry==='number'?dry:dry||camera.isOrthographicCamera?0:air.wet;a.eyeY.value=camera.matrixWorld.elements[13]-ground;
  a.upward.value.set(0,1,0).transformDirection(camera.matrixWorldInverse);
  a.rangeZ.value.set(camera.near,camera.far);
  const p=camera.projectionMatrix.elements;
  a.frustum.value.set(2/p[0],2/p[5],(p[8]-1-p[12])/p[0],(p[9]-1-p[13])/p[5]);
  renderer.setRenderTarget(frame);
  renderer.render(scene,camera);
  const info={...renderer.info.render};
  quad.material=light;
  b.source.value=frame.texture;b.axis.value.set(1.17/dx,0);b.extract.value=1;
  renderer.setRenderTarget(ping);renderer.render(quad,screen);
  b.source.value=ping.texture;b.axis.value.set(0,1.17/dy);b.extract.value=0;
  renderer.setRenderTarget(pong);renderer.render(quad,screen);
  quad.material=finish;renderer.setRenderTarget(null);renderer.render(quad,screen);
  Object.assign(renderer.info.render,{triangles:info.triangles+3,calls:info.calls+3,points:info.points,lines:info.lines})
 }
 return {draw,full}
}
