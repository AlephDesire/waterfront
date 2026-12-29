// Original, seeded vegetation. Both LODs grow from the same scaffold.
// Dimensions in the templates are fractions of a tree's mapped height.
import * as T from 'three';
import {lawn} from './turf.js';
import {light} from './wear.js';
import {random} from './geo.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),up=V(0,1,0),tau=Math.PI*2;
const state=new WeakMap();
let materials;

function texture(name,size,paint){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 paint(canvas.getContext('2d'),random(39637));
 const map=new T.CanvasTexture(canvas);
 map.name=name;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map
}
function bark(c,r){
 const S=512;
 c.fillStyle='#726351';c.fillRect(0,0,S,S);
 // Scales of old bark flake along long ridges left by trunk expansion.
 for(let i=0;i<6200;i++){
  const x=r()*S,y=r()*S,w=i<480?4+r()*29:.9+r()*8,l=w*(.6+r()*6.2);
  c.fillStyle=r()<.5?'rgba(48,36,26,.21)':'rgba(205,196,154,.27)';
  const slope=.31*r(),m=.38+r()*.32;
  for(const dx of x+w>S?[0,-S]:[0])for(const dy of y+l>S?[0,-S]:[0]){
   const u=x+dx,v=y+dy;c.beginPath();c.moveTo(u+w*.37,v);c.lineTo(u+w,v+l*slope);
   c.lineTo(u+w*.79,v+l*m);c.lineTo(u+w*.3,v+l);c.lineTo(u,v+l*(m+.06));
   c.closePath();c.fill()
  }
 }
 c.lineJoin='round';
 for(let i=0;i<1670;i++){
  const x=r()*S,y=r()*S,k=i<270?1.27:.54,s=r()<.5?1:-1;
  const path=[];
  let u=0,v=0;
  for(let j=0;j<7;j++){
   path.push([u,v]);u+=k*(r()*6-3+s*.42);v+=k*(4+9*r())
  }
  for(const dx of x>482?[0,-S]:x<30?[0,S]:[0])for(const dy of y+v>S?[0,-S]:[0]){
   for(let j=0;j<2;j++){
    c.strokeStyle=j?'rgba(37,34,25,.45)':'rgba(229,212,185,.24)';c.lineWidth=(j?1.23:2.48)*k;
    c.beginPath();for(const [a,b] of path)c.lineTo(x+a+dx+(1-j)*k,y+b+dy);
    c.stroke()
   }
  }
 }
}
function sprays(c,r){
 c.fillStyle='rgba(82,108,38,.012)';c.fillRect(0,0,1024,1024);
 for(let tile=0;tile<4;tile++){
  c.save();c.translate((tile%2)*512,(tile>>1)*512);
  c.beginPath();c.rect(4,4,504,504);c.clip();c.lineCap='round';
  function twig(a,b,w){
   c.beginPath();c.moveTo(...a);c.lineTo(...b);
   c.strokeStyle=w>3?'#6d603f':'#697133';c.lineWidth=w;c.stroke()
  }
  function leaf(x,y,angle,length,hue){
   c.save();c.translate(x,y);c.rotate(angle);
   c.scale(length,length*(.22+r()*.52));
   const brightness=(.59+r()*.66)*hue;
   for(const side of [-1,1]){
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(.12,side*.54,.64,side*.42,1,-.04);
    c.lineTo(0,0);
    const v=brightness*(side>0?1:.86);
    c.fillStyle='rgb('+[v*(111+27*r()),v*(149+19*r()),v*(59+r()*34)].join(',')+')';
    c.fill()
   }
   c.beginPath();c.moveTo(0,0);c.lineTo(.87,-.034);
   c.strokeStyle='rgba(225,227,137,.6)';c.lineWidth=.022;c.stroke();
   c.beginPath();
   for(let j=0;j<4;j++)for(const d of [-1,1]){
    c.moveTo(.13+.16*j,-.006*j);
    c.lineTo(.28+.16*j,d*(.25-.03*j)-.02)
   }
   c.strokeStyle='rgba(200,218,122,.35)';c.lineWidth=.012;c.stroke();c.restore()
  }
  let x=256,y=504;
  for(let j=0;j<10;j++){
   const h=x+20*(r()-.5),k=y-41;
   twig([x,y],[h,k],6-.47*j);
   x=h;y=k;
   for(const s of [-1,1]){
    let a=x,b=y;
    const spread=(.46+.47*Math.sin(j*.38))*(.6+.41*r()),L=spread*226;
    const count=Math.floor(3+spread*8),hue=.84+r()*.31;
    const dy=(j>6?-13:4)-r()*112;
    for(let i=1;i<=count;i++){
     let u=a+s*L/count,v=b+dy/count-10*r()+5;
     v=Math.max(59,v);twig([a,b],[u,v],3-i/count*2);
     if(i>1||j>2){
      for(const d of [-1,1]){
       let alpha=Math.atan2(v-b,u-a)+d*(.34+1.23*r());
       leaf(u,v,alpha,(tile<2?26:37)*(1+r()*.84),hue);
       if(i%2===0)leaf(u,v,alpha+.66,29+r()*18,hue)
      }
     }
     a=u;b=v
    }
    leaf(a,b,s<0?3.7:-.75,47,hue)
   }
  }
  c.restore()
 }
}
function surfaces(){
 if(materials)return materials;
 const wood=texture('Plane tree bark',512,bark);wood.wrapS=wood.wrapT=T.RepeatWrapping;
 const twigs=texture('Summer foliage',1024,sprays);
 materials=[
  new T.MeshStandardMaterial({name:'Bark',map:wood,roughness:.98,vertexColors:true}),
  new T.MeshStandardMaterial({name:'Foliage',map:twigs,roughness:.88,vertexColors:true,side:T.DoubleSide,alphaTest:.325})
 ];
 // A spray of leaves catches light like a rounded volume, even where one
 // sees its underside. The export keeps ordinary two-sided glTF normals.
 materials[1].defines.WX_LEAF='';
 materials[1].onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\nnormal *= faceDirection;')
  // Sun shines through thin leaves, more so when it stands behind the crown.
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
  {
   float through=pow(clamp(dot(-geometryViewDir,directLight.direction),0.,1.),3.);
   reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.2,.42)*directLight.color*(.055+.30*through);
  }
  #endif`)
  .replace('#include <opaque_fragment>','outgoingLight+=siteGlow(leafAt.xz,leafAt.y)*diffuseColor.rgb*.75;\n#include <opaque_fragment>');
  light(s);s.fragmentShader='varying vec3 leafAt;\n'+s.fragmentShader;
  // A light breeze. The shared clock stops together with all other motion.
  s.vertexShader='varying vec3 leafAt;uniform vec4 cityWeather;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
   vec3 stem=instanceMatrix[3].xyz;float gust=cityWeather.z*(1.+.8*cityWeather.w);
   float push=.0045+.004*cityWeather.w;
   transformed.x+=push*transformed.y*sin(gust*.9+stem.x*.11+transformed.y*2.);
   transformed.xz+=push*.55*vec2(sin(gust*2.7+position.z*17.+stem.z),cos(gust*2.3+position.x*19.+stem.x));
   leafAt=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
  #else
   leafAt=(modelMatrix*vec4(transformed,1.)).xyz;
  #endif`)
 };
 return materials
}

class Geometry{
 p=[];n=[];c=[];uv=[];i=[];
 vertex(p,n,c,u,v){
  this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);
  this.c.push(c,c,c);this.uv.push(u,v)
 }
 tube(a,b,base,end,N){
  const axis=b.clone().sub(a),len=axis.length();axis.normalize();
  const e=V().crossVectors(axis,Math.abs(axis.y)>.92?V(0,0,1):up).normalize();
  const f=V().crossVectors(axis,e);
  let k=this.p.length/3;
  if(!end){
   this.vertex(b,axis,1,.5,len/(base*6));
   for(let j=0;j<=N;j++){
    const t=tau*j/N,n=e.clone().multiplyScalar(Math.cos(t)).addScaledVector(f,Math.sin(t));
    this.vertex(a.clone().addScaledVector(n,base),n,.71,j/N,0);
    if(j<N)this.i.push(k+j+1,k+j+2,k)
   }
   return
  }
  for(let j=0;j<=N;j++){
   const t=tau*j/N,n=e.clone().multiplyScalar(Math.cos(t)).addScaledVector(f,Math.sin(t));
   this.vertex(a.clone().addScaledVector(n,base),n,a.y<0?.29:.71,j/N,0);
   this.vertex(b.clone().addScaledVector(n,end),n,1,j/N,len/(base*6));
   if(j<N)this.i.push(k,k+2,k+1,k+2,k+3,k+1)
   k+=2
  }
 }
 spray(a,dir,width,twist,r){
  const axis=dir.clone().normalize(),e=V().crossVectors(axis,up).normalize().applyAxisAngle(axis,twist);
  const mid=a.clone().addScaledVector(dir,.55),normal=mid.clone().sub(V(0,.51,0)).normalize();
  if(V().crossVectors(e,axis).dot(normal)<0)e.negate();
  let k=this.p.length/3;
  const tile=Math.floor(r()*4),light=.68+.32*r(),u=tile%2,v=tile>>1;
  for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){
   const p=a.clone().addScaledVector(e,width*(x-.5)).addScaledVector(dir,y);
   const n=p.clone().sub(V(0,.49,0)).addScaledVector(normal,.18).normalize();
   this.vertex(p,n,light*Math.max(.19,Math.min(1,(p.y-.18)*1.3+.13+y*.22)),(x+u)/2,(y+v)/2)
  }
  this.i.push(k,k+1,k+2,k,k+2,k+3)
 }
 build(){
  let g=new T.BufferGeometry();
  for(let [key,data] of Object.entries({position:this.p,normal:this.n,color:this.c,uv:this.uv}))
   g.setAttribute(key,new T.Float32BufferAttribute(data,key==='uv'?2:3));
  g.setIndex(this.i);return g
 }
}
const polar=(a,h,l)=>V(Math.cos(a)*l,h,Math.sin(a)*l);
// Fixed topology lets the GLB bake every individual without instancing
// extensions. Branch growth and crown shapes vary independently for each
// family. Parameters are proportions rather than surveyed species data.
const forms=[
 // split, spread, habit (top taper), droop, blade size, vigour, lean
 [.298,1.08,.32,.6,.91,.94,.037],
 [.352,1.23,.56,.11,.86,.92,.032],
 [.312,.84,.64,.04,.74,1.16,.034],
 [.292,.97,.27,.87,1.03,.96,.073],
 [.337,1.18,.18,.48,.86,.85,.047],
 [.362,.92,.44,.17,.94,1.05,.08]
];
function seedling(species,close){
 const wood=new Geometry(),foliage=new Geometry(),r=random(1273+species*2931),detail=random(447+species),twigs=random(1235+species);
 const [split,radius,taper,droop,size,energy,leanMax]=forms[species];
 const axis=r()*tau,lean=polar(axis,.785,leanMax*(.73+r()*.35));
 const bend=polar(axis+1.54,0,.017+.009*r());
 const trunk=y=>lean.clone().multiplyScalar(y/.785).addScaledVector(bend,Math.sin(y/.785*Math.PI));
 if(close){
  // The park, kerb and quay slabs occupy elevations -0.172 … +0.015 m.
  // Continuous UVs and cross sections prevent a visible ring where
  // elementary tubes meet the root flare at eye level.
  const rings=[[-.045,.032],[.002,.024],[.054,.019],[.153,.0162],[split,.015],[.57,.010],[.785,.003]],N=14;
  for(let level=0;level<rings.length;level++){
   const [y,rad]=rings[level],a=trunk(y),k=wood.p.length/3;
   for(let j=0;j<=N;j++){
    const t=-tau*j/N,n=polar(t,y<.045?.16:.021,1).normalize();
    const l=rad*(1+.085*Math.cos(4*t+species)+.05*Math.cos(6*t+y*13));
    const col=.87+.085*Math.sin(5*t+y*11);
    wood.vertex(a.clone().addScaledVector(n,l),n,col*Math.min(1,.51+(y+.035)*4),j/N,y*6.37);
    if(level<rings.length-1&&j<N){
     const u=k+j;wood.i.push(u,u+1,u+N+1,u+1,u+N+2,u+N+1)
    }
   }
  }
  for(let j=0;j<6;j++)wood.tube(trunk(.033+detail()*.011),polar(j*1.05,-.042,.042+detail()*.019),.008,.003,5)
 }else wood.tube(V(0,-.043,0),lean,.019,.004,5);
 for(let i=0;i<9;i++){
  const angle=i*2.399+r()*.85,top=i===8,t=i/8;
  const node=split+t*(.705-split)+r()*.021,origin=trunk(node);
  const a=close?origin:lean.clone().multiplyScalar(node/.785);
  const reach=radius*(.109+r()*.093)*(1-taper*t*t)*(top?.38:1);
  const b=polar(angle,.059+r()*.118,reach).add(origin);
  const joint=a.clone().lerp(b,.48).add(polar(angle+.34,.019*r(),-.013));
  if(close){
   wood.tube(a,joint.clone().lerp(b,.08),.011,.007,6);
   wood.tube(joint.clone().lerp(a,.08),b,.0072,.0045,6)
  }else wood.tube(a,b,.010,0,3);
  const shift=.76+r()*.42;
  for(let j=0;j<4;j++){
   const az=angle+(j-1.5)*(top?1.57:.84)+r()*.68;
   const y=((top?.118:-.006)+r()*.174+(j===2?.097:0)+t*t*.075
           -droop*(.031+(j===0||j===3?.086:0)))*energy;
   const l=(.13+r()*.12)*(1-t*t*taper)*radius;
   const dir=polar(az,y,l).setLength((.178+r()*.117)*shift);
   const width=(.272+r()*.149)*size*shift,twist=(r()-.5)*2.98;
   if(!close)foliage.spray(b,dir,width,twist,detail);
   else{
    const fork=b.clone().addScaledVector(dir,.41);
    const bend=b.clone().lerp(fork,.48).add(polar(az+1.57,.018*twigs(),.026*(twigs()-.5)));
    wood.tube(b.clone().lerp(joint,.042),bend,.0048,.0032,4);
    wood.tube(bend.clone().lerp(b,.08),fork,.0034,.0016,4);
    const extra=polar(az+1.4*twigs()-.7,.004+.074*twigs(),.052+.05*twigs());
    wood.tube(bend,bend.clone().addScaledVector(extra,.57),.0025,0,3);
    foliage.spray(bend,extra,width*(.24+.12*twigs()),(twigs()-.5)*3,twigs);
    const orient=new T.Quaternion().setFromUnitVectors(up,dir.clone().normalize());
    for(let k=0;k<6;k++){
     const target=dir.clone().multiplyScalar(.69+.32*detail());
     const off=polar(k*2.4,.15+detail()*.16,.41+.32*detail()).applyQuaternion(orient);
     target.addScaledVector(off,.167*shift);
     target.y-=droop*(.061*detail()+.007);
     const shoot=target.sub(dir.clone().multiplyScalar(.41));
     foliage.spray(fork,shoot,width*(.31+detail()*.22),(detail()-.5)*3,detail)
    }
   }
  }
 }
 return [wood.build(),foliage.build()]
}
const palette=[0xe3deac,0xe5edbb,0xfef1c9,0xc0dfc2,0xd7e9d8,0xc3e6ee,0xc3d2c2,0xffedb2];
function forest(D){
 const r=random(5158),families=Array.from({length:forms.length},()=>[]);
 for(const [x,z,h,mode] of D.trees){
  const turn=r()*tau,q=new T.Quaternion().setFromAxisAngle(up,turn);
  const idx=Math.floor(forms.length*r());
  const w=h*((mode===2?.77:.85)+r()*.39);
  const matrix=new T.Matrix4().compose(V(x,0,z),q,V(w,h*(.956+.055*r()),w*(.83+.28*r())));
  const color=new T.Color(palette[Math.floor(r()*palette.length)]).multiplyScalar(.69+.28*r());
  families[idx].push({x,z,matrix,color})
 }
 return families
}
const groupOfTrees=()=>{const group=new T.Group();group.name='Vegetation';return group};

// Diffuse occlusion at the foot of the trunks. It is intentionally softer
// than the directional shadow and stays in the interactive scene only.
function rootShade(rows,heights){
 const mask=texture('Root shade',128,c=>{
  const gradient=c.createRadialGradient(64,64,0,64,64,64);
  for(const [t,a] of [[0,.78],[.12,.53],[.26,.24],[.61,.086],[1,0]])
   gradient.addColorStop(t,'rgba(22,16,8,'+a+')');
  c.fillStyle=gradient;c.fillRect(0,0,128,128)
 });
 const material=new T.MeshBasicMaterial({map:mask,transparent:true,depthWrite:false});
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),material,rows.length);
 const m=new T.Matrix4();
 rows.forEach(([x,z,h],i)=>mesh.setMatrixAt(i,m.makeScale(.42*h,1,.42*h).setPosition(x,heights[i],z)));
 mesh.name='Root contact shadows';return mesh
}
export function createTrees(D){
 const group=groupOfTrees(),mats=surfaces();
 const turf=lawn(D);group.add(rootShade(D.trees,turf.heights));
 const sets=forest(D).map((rows,index)=>{
  const layers=[false,true].map(close=>seedling(index,close).map((g,j)=>{
   const m=new T.InstancedMesh(g,mats[j],close?Math.min(rows.length,128):rows.length);
   m.name=(close?'Street ':'District ')+(j?'crowns':'branches')+' '+index;
   m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;group.add(m);return m
  }));
  return {layers,rows}
 });
 group.add(turf.mesh,turf.grates);
 const info={sets,turf,x:Infinity,z:Infinity,active:false};
 state.set(group,info);populate(info,Infinity,Infinity,false);return group
}
function populate(info,x,z,active){
 info.x=x;info.z=z;info.active=active;
 for(const {layers,rows} of info.sets){
  for(const pair of layers)for(const m of pair)m.count=0;
  for(const tree of rows){
   const close=active&&(tree.x-x)**2+(tree.z-z)**2<51**2&&layers[1][0].count<128;
   const [wood,crown]=layers[+close];
   wood.setMatrixAt(wood.count++,tree.matrix);
   crown.setColorAt(crown.count,tree.color);crown.setMatrixAt(crown.count++,tree.matrix)
  }
  for(const pair of layers)for(const m of pair){
   m.visible=!!m.count;m.instanceMatrix.needsUpdate=true;
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
}
export function updateTrees(group,camera,walking){
 const info=state.get(group);if(!info||!group.visible)return;
 const ortho=camera.isOrthographicCamera,high=!ortho&&camera.position.y>45,active=!high&&(walking||!ortho||(camera.top-camera.bottom)/camera.zoom<178);
 info.turf.place(camera.position.x,camera.position.z,walking&&!ortho&&camera.position.y<14);
 if(!active&&!info.active)return;
 const p=camera.position.clone();
 if(ortho){const d=camera.getWorldDirection(V());if(d.y<-.01)p.addScaledVector(d,-p.y/d.y)}
 if(active!==info.active||Math.hypot(p.x-info.x,p.z-info.z)>(!ortho&&p.y>8?7:1.25))populate(info,p.x,p.z,active)
}

// Two ordinary meshes, 109 triangles per tree. No instancing extension or
// custom shader needed for Blender or other standard glTF importers.
export function treesForGLB(D){
 const group=groupOfTrees(),sets=forest(D).map((rows,i)=>({rows,model:seedling(i,false)}));
 const v=V(),normal=new T.Matrix3(),mats=surfaces();
 for(let j=0;j<2;j++){
  const g=new T.BufferGeometry(),sample=sets[0].model[j],N=D.trees.length;
  for(const [name,a] of Object.entries(sample.attributes)){
   const type=name==='color'?Uint8Array:name==='uv'&&j?Uint16Array:Float32Array;
   g.setAttribute(name,new T.BufferAttribute(new type(a.array.length*N),a.itemSize,type!==Float32Array))
  }
  const out=g.attributes,indices=new Uint32Array(sample.index.count*N);
  let vertex=0,index=0;
  for(const {rows,model} of sets){
   const src=model[j].attributes;
   const uv=j?Uint16Array.from(src.uv.array,x=>Math.round(x*65535)):src.uv.array;
   for(const {matrix,color} of rows){
    normal.getNormalMatrix(matrix);
    for(const k of model[j].index.array)indices[index++]=vertex+k;
    out.uv.array.set(uv,vertex*2);
    for(let k=0;k<src.position.count;k++,vertex++){
     v.fromBufferAttribute(src.position,k).applyMatrix4(matrix).toArray(out.position.array,vertex*3);
     v.fromBufferAttribute(src.normal,k).applyNormalMatrix(normal).toArray(out.normal.array,vertex*3);
     const shade=src.color.getX(k);
     if(j)out.color.setXYZ(vertex,shade*color.r,shade*color.g,shade*color.b);
     else out.color.setXYZ(vertex,shade,shade,shade)
    }
   }
  }
  g.setIndex(new T.BufferAttribute(indices,1));
  const mesh=new T.Mesh(g,mats[j].clone());mesh.name=j?'Tree crowns':'Trunks';group.add(mesh)
 }
 return group
}

// A continuous hedge of overlapping, clipped evergreen shrubs. The ordinary
// indexed mesh shares the trees' alpha atlas in WebGL and the exported GLB.
export function shrubbery(plantings){
 const foliage=new Geometry(),r=random(9137);
 const colors=[0xc3e6ba,0xb6dfc3,0xeaf0b2,0xa7cec0,0xdee6bf];
 for(const {x,y,z,s} of plantings){
  const first=foliage.p.length;
  const color=new T.Color(colors[Math.floor(r()*colors.length)]);
  const turn=r()*tau,stretch=.9+.18*r(),height=.9+.18*r();
  // Outward growth around the skirt, a crown of upright shoots and
  // a deeper, shaded layer. Spiral phyllotaxis breaks up visible rows.
  for(let i=0;i<33;i++){
   const angle=turn+i*2.39996+r()*.37;
   const t=i<25?(i+.5)/25:r(),inner=i>=25;
   const a=polar(angle,.024+.065*r(),.046+.136*r());
   const radius=Math.sqrt(1-t*t)*(.69+.16*r());
   const tip=polar(angle,.385+t*.74+.102*r(),radius).multiplyScalar(inner?.73:1);
   const axis=tip.sub(a),width=.54+.28*r();
   foliage.spray(a,axis,width,(r()-.5)*2.12,r)
  }
  for(let i=0;i<9;i++){
   const angle=turn+i*tau/9+r()*.21;
   const foot=polar(angle,-.055,.15+.17*r());
   foliage.spray(foot,polar(angle,.24+.17*r(),.15+.18*r()),.38+.16*r(),r()-.5,r)
  }
  for(let i=first;i<foliage.p.length;i+=3){
   foliage.p[i]=x+foliage.p[i]*s*stretch;
   foliage.p[i+1]=y+Math.max(-.013,foliage.p[i+1])*s*height;
   foliage.p[i+2]=z+foliage.p[i+2]*s;
   foliage.c[i]*=color.r;foliage.c[i+1]*=color.g;foliage.c[i+2]*=color.b
  }
 }
 const mesh=new T.Mesh(foliage.build(),surfaces()[1]);
 mesh.name='Clipped shrub borders';mesh.castShadow=mesh.receiveShadow=true;return mesh
}
