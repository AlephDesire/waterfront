import * as T from 'three';
import {Batch,random,mul} from './geo.js';

// Facade-specific railing profiles. Read exact panel positions directly from
// the house meshes, so changes of slab depth, bearing or pitch carry through.
// Values are panel height and clearance from the finished terrace floor.
const profiles={
 w609544187:[/Laminated balcony panels/,.988,0],
 w609544186:[/Laminated balcony panels/,.988,0],
 w777469775:[/Window walls & balustrades/,.99,.07,true],
 w1507560700:[/Riviera • glass/,.87,.055,true],
 w1507560693:[/Glass balustrades/,.995,.015],
 w585508425:[/Smoked glass balconies/,1.013,.02],
 w585508426:[/Parkview · Balcony glass/,1,0],
 w651688611:[/Window glass and balustrades/,.98,0,true],
 w708474050:[/Railings and spandrels/,.09,.975],
 w708474051:[/Railings and spandrels/,.09,.975],
 w945758810:[/Windows and loggia glass/,1.09,0,true],
 w945758809:[/Windows and loggia glass/,1.09,0,true]
};
const light=new T.MeshStandardMaterial({color:0xffe6bd,roughness:.65,emissive:0xffaf54,emissiveIntensity:0,side:T.DoubleSide});
const matte=new T.MeshStandardMaterial({roughness:.81,side:T.DoubleSide,vertexColors:true});
const glass=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.415,depthWrite:false,roughness:.235,metalness:.09,side:T.DoubleSide});
light.name='Balcony decor • frosted lanterns';matte.name='Balcony decor • timber, linen and pots';
glass.name='Balcony glass inserts';glass.forceSinglePass=true;
export function setBalconyLight(dusk){light.emissiveIntensity=Number(dusk)*2.45}
const beside=(a,b)=>Math.abs(a-b)<.00015;

// Do not duplicate the original rail vertices in the opaque draw or GLB.
function retainFaces(g,indices){
 const remap=new Int32Array(g.attributes.position.count).fill(-1);
 let n=0;
 for(let i=0;i<indices.length;i++){
  const k=indices[i];
  if(remap[k]<0)remap[k]=n++;
  indices[i]=remap[k]
 }
 for(const [name,src] of Object.entries(g.attributes)){
  const size=src.itemSize,data=new src.array.constructor(size*n);
  for(let k=0;k<remap.length;k++)if(remap[k]>=0){
   for(let j=0;j<size;j++)data[remap[k]*size+j]=src.array[k*size+j]
  }
  g.setAttribute(name,new T.BufferAttribute(data,size,src.normalized))
 }
 g.setIndex(indices);g.computeBoundingSphere()
}

// The old model used an opaque gradient over the loggia. Separate just the
// guard panels for real transparency while retaining the curtain wall.
function profilesOf(model,b){
 const [test,h,rise,split]=profiles[b.id],rails=[],panels=new Batch();
 for(const mesh of model.children){
  const back=b.id==='w777469775'&&mesh.name.endsWith('Frames & fittings');
  if(!test.test(mesh.name)&&!back)continue;
  const g=mesh.geometry,idx=g.index.array,P=g.attributes.position.array,C=g.attributes.color.array;
  const keep=[];
  for(let i=0;i<idx.length;i+=6){
   const a=idx[i]*3,c=a+6;
   const y=Math.min(P[a+1],P[c+1]),dy=Math.abs(P[a+1]-P[c+1]);
   if(!beside(dy,back?1.025:h)||y<3.1){
    if(split)for(let k=i;k<i+6;k++)keep.push(idx[k]);
    continue
   }
   if(back)continue;
   if(split){
    const n=panels.p.length/3;
    for(let k=a;k<a+12;k++){panels.p.push(P[k]);panels.c.push(C[k])}
    panels.i.push(n,n+1,n+2,n,n+2,n+3);
   }
   const x=P[a],z=P[a+2],X=P[c],Z=P[c+2],dx=X-x,dz=Z-z,l=Math.hypot(dx,dz);
   if(l<.36||b.id==='w651688611'&&y>14)continue;
   const last=rails.at(-1),u=dx/l,v=dz/l;
   if(last&&beside(y-rise,last.y)&&Math.hypot(x-last.X,z-last.Z)<.07&&u*last.u+v*last.v>.99999){
    last.X=X;last.Z=Z;last.L=Math.hypot(X-last.x,Z-last.z)
   }else rails.push({x,z,X,Z,u,v,L:l,y:y-rise});
  }
  if(split&&keep.length!==idx.length)retainFaces(g,keep)
 }
 if(panels.i.length){
  const m=panels.mesh(glass,'Balcony glass inserts');m.castShadow=false;model.add(m)
 }
 return rails
}

// Bin supporting triangles and wall/furniture projections by floor. Queries
// use the buildings' own coordinate frame before any district transforms.
function clearances(model,rails){
 const bins=new Map();
 for(const edge of rails){
  const key=Math.round(edge.y*100);
  if(!bins.has(key))bins.set(key,{y:edge.y,deck:[],solid:[],used:[]});
  edge.bin=bins.get(key)
 }
 const lookup=new Map([...bins.values()].map(q=>[Math.floor(q.y),q]));
 for(const obj of model.children){
  if(!obj.geometry?.index)continue;
  const P=obj.geometry.attributes.position.array,I=obj.geometry.index.array;
  for(let k=0;k<I.length;k+=3){
   const a=3*I[k],b=3*I[k+1],c=3*I[k+2];
   const lo=Math.min(P[a+1],P[b+1],P[c+1]),hi=Math.max(P[a+1],P[b+1],P[c+1]);
   if(hi<3)continue;
   let tri;
   for(let f=Math.floor(lo-2.53);f<=Math.floor(hi+.03);f++){
    const bin=lookup.get(f);if(!bin)continue;
    const floor=beside(lo,hi)&&Math.abs(lo-bin.y)<.022;
    if(!floor&&(lo>bin.y+2.55||hi<=bin.y+.04))continue;
    if(!tri){
     const x=P[a],z=P[a+2],u=P[b],v=P[b+2],m=P[c],n=P[c+2];
     tri={x,z,u,v,m,n,minX:Math.min(x,u,m),maxX:Math.max(x,u,m),minZ:Math.min(z,v,n),maxZ:Math.max(z,v,n),lo,hi};
    }
    (floor?bin.deck:bin.solid).push(tri);
   }
  }
 }
}
function ground(deck,x,z){
 let h=-Infinity;
 for(const t of deck){
  if(x<t.minX||x>t.maxX||z<t.minZ||z>t.maxZ)continue;
  const a=(t.u-t.x)*(z-t.z)-(t.v-t.z)*(x-t.x),
        b=(t.m-t.u)*(z-t.v)-(t.n-t.v)*(x-t.u),
        c=(t.x-t.m)*(z-t.n)-(t.z-t.n)*(x-t.m);
  if((Math.max(a,b,c)<.00001||Math.min(a,b,c)>-.00001)&&t.lo>h)h=t.lo;
 }
 return h
}
// Test a box aligned with the candidate rail against walls, perforated slabs,
// privacy dividers, original furniture and previously populated areas.
function place(edge,s,d,width,depth,height,sign){
 const {bin,u,v}=edge, x=edge.x+s*u-d*v*sign,z=edge.z+s*v+d*u*sign;
 const w=width*.5,h=depth*.5,rx=w*Math.abs(u)+h*Math.abs(v),rz=w*Math.abs(v)+h*Math.abs(u);
 for(const box of bin.used)if(Math.abs(box.x-x)<box.rx+rx+.03&&Math.abs(box.z-z)<box.rz+rz+.03)return;
 let y=-Infinity;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const floor=ground(bin.deck,x+i*w*u-j*h*v,z+i*w*v+j*h*u);
  if(!Number.isFinite(floor))return;
  y=Math.max(y,floor)
 }
 for(const t of bin.solid){
  if(t.lo>y+height||t.maxX<x-rx||t.minX>x+rx||t.maxZ<z-rz||t.minZ>z+rz)continue;
  const ax=t.x-x,az=t.z-z,bx=t.u-x,bz=t.v-z,cx=t.m-x,cz=t.n-z;
  const A=u*ax+v*az,B=u*bx+v*bz,C=u*cx+v*cz;
  if(Math.min(A,B,C)>w||Math.max(A,B,C)<-w)continue;
  const U=-v*ax+u*az,V=-v*bx+u*bz,W=-v*cx+u*cz;
  if(Math.min(U,V,W)>h||Math.max(U,V,W)<-h)continue;
  return
 }
 bin.used.push({x,z,rx,rz});
 return (a,b,c)=>[x+a*u-c*v*sign,y+b,z+a*v+c*u*sign]
}

const tau=Math.PI*2;
const potColours=[0x9c5b40,0xb87a54,0x645648,0x393e3d,0x9f9b8c,0x485858,0xcac0a6,0xd1c4ad];
const linen=[0xe9dfcb,0xdfd5c1,0xbfb8ab,0xc8c3b4,0x81796a,0xe3d3b1];
const cushions=[0x607567,0x93492b,0x566e7f,0x504843,0xc49645,0x899277];
const foliage=[0x547037,0x4a6531,0x708d4a,0x486447,0x688041,0x416743];
const charcoal=0x323834;
function kit(seed){
 const body=new Batch(),lit=new Batch(),rnd=random(seed);
 const one=a=>a[Math.floor(rnd()*a.length)];
 let p;
 function box(x,y,z,w,h,d,c,target=body){
  const l=x-w/2,r=x+w/2,n=z-d/2,f=z+d/2,H=y+h;
  const A=p(l,y,n),B=p(l,y,f),C=p(r,y,f),D=p(r,y,n);
  const a=p(l,H,n),b=p(l,H,f),e=p(r,H,f),g=p(r,H,n);
  target.quad(a,b,e,g,c);target.quad(A,a,g,D,mul(c,.88));target.quad(B,b,a,A,mul(c,.79));
  target.quad(C,e,b,B,mul(c,.72));target.quad(D,g,e,C,mul(c,.81));
  if(y>.01)target.quad(A,D,C,B,mul(c,.55))
 }
 function pot(t,scale,high){
  p=t;
  const c=one(potColours),green=one(foliage),h=.49*scale,r=scale*(.202+rnd()*.067);
  const ring=(a,R,Y)=>p(Math.cos(a)*R,Y,Math.sin(a)*R);
  for(let j=0;j<8;j++){
   const a=tau*j/8,b=tau*(j+1)/8;
   body.quad(ring(a,.76*r,0),ring(a,r,h),ring(b,r,h),ring(b,.76*r,0),mul(c,.92+.09*Math.sin(a)));
   body.quad(ring(a,r,h),ring(a,.82*r,h+.022),ring(b,.82*r,h+.022),ring(b,r,h),mul(c,1.1))
  }
  for(let j=0;j<4;j++){
   const a=tau*j/4;
   body.quad(ring(a,.95*r,h-.01),ring(a+tau/8,.95*r,h-.01),ring(a+tau/4,.95*r,h-.01),p(0,h-.01,0),0x473425)
  }
  const trunk=scale*(high?.72:.32);
  box(0,h-.04,0,.051,trunk+.07,.05,0x685239);
  const n=high?28:20;
  // Three-dimensional, oppositely shaded leaves spiral up each stem.
  for(let j=0;j<n;j++){
   const a=j*2.39996+rnd()*.21,sa=Math.sin(a),ca=Math.cos(a),q=(j+.5)/n;
   const y=h+trunk*(high?.25+.73*q:.93*q);
   const length=scale*(.24+.16*rnd())*(1-.59*q*q),w=scale*(.056+.048*rnd());
   const up=(.26+.18*rnd()+.26*q)*scale;
   const pt=(d,height,w)=>p(ca*d-sa*w,height,sa*d+ca*w);
   const start=pt(0,y,0),tip=pt(length,y+up*(.44+q*.5),0);
   const side=pt(length*.58,y+up*.72,w),far=pt(length*.56,y+up*.58,-w);
   body.quad(start,side,tip,far,mul(green,(.45+.73*q)*(.88+.43*rnd())))
  }
 }
 function lantern(x,y,z){
  box(x,y,z,.135,.033,.135,charcoal);
  box(x,y+.033,z,.104,.198,.104,0xffdb9c,lit);
  box(x,y+.227,z,.136,.033,.136,charcoal)
 }
 function lounge(t,kind,parasol){
  p=t;
  const c=one(linen),timber=rnd()<.42?charcoal:0x98633f,accent=one(cushions);
  if(kind===0){
   // A narrow two-person sofa and cushions on a teak plinth.
   for(const x of [-.77,.77])box(x,0,0,.095,.23,.62,timber);
   box(0,.205,0,1.78,.086,.74,timber);
   for(const x of [-.4,.4]){
    box(x,.291,-.055,.79,.19,.63,c);
    box(x,.357,.288,.79,.556,.181,mul(c,.95))
   }
   for(const x of [-.846,.846])box(x,.283,0,.098,.37,.756,timber);
   box(rnd()<.5?-.515:.515,.477,.086,.4,.368,.189,accent)
  }else if(kind===1){
   // Sun bed, tilted headrest and folded bath towel.
   for(const x of [-.852,.852])box(x,0,0,.071,.294,.614,timber);
   box(0,.282,0,1.95,.067,.71,timber);
   box(-.33,.344,0,1.28,.116,.69,c);
   body.quad(p(.28,.457,-.345),p(.28,.457,.345),p(.919,.863,.345),p(.919,.863,-.345),mul(c,.92));
   body.quad(p(.28,.35,-.345),p(.28,.35,.345),p(.974,.765,.345),p(.974,.765,-.345),timber);
   for(const z of [-.345,.345])body.quad(p(.28,.35,z),p(.28,.457,z),p(.919,.863,z),p(.974,.765,z),c);
   body.quad(p(.919,.863,-.345),p(.919,.863,.345),p(.974,.765,.345),p(.974,.765,-.345),c);
   box(-.58,.46,0,.347,.052,.695,accent)
  }else{
   // Opposing chairs, bistro table and a small portable lamp.
   for(const j of [-1,1]){
    const x=j*.734;
    for(const z of [-.19,.19])box(x,0,z,.406,.41,.054,timber);
    box(x,.407,0,.51,.102,.492,c);
    box(x+.219*j,.504,0,.082,.424,.49,accent)
   }
   box(0,0,0,.387,.058,.387,charcoal);box(0,.05,0,.075,.661,.075,charcoal);
   box(0,.71,0,.694,.063,.723,timber);
   if(!parasol&&rnd()<.7)lantern(.138,.773,.07)
  }
  if(parasol){
   // Continuous canopy over the table attached to a central mast.
   box(0,.769,0,.044,1.586,.044,0x886649);
   const col=one([0xefddb0,0xdec8a3,0xe0d5be,0x9a6d52,0xc0bda6]);
   const point=(a,d,y)=>p(Math.sin(a)*d,y,Math.cos(a)*d);
   for(let j=0;j<8;j++){
    const a=tau*j/8,b=tau*(j+1)/8,A=point(a,1.05,2.045),B=point(b,1.05,2.045);
    body.quad(A,B,point(b,.022,2.351),point(a,.022,2.351),mul(col,.925+.095*Math.cos(a)));
    body.quad(A,point(a,1.05,1.952),point(b,1.05,1.952),B,mul(col,.79))
   }
  }
 }
 return {body,lit,pot,lounge,rnd}
}

// Furniture and planting are illustrative. No apartment occupancy is inferred.
export function dressBalconies(model,b){
 if(!profiles[b.id])return;
 const rails=profilesOf(model,b);
 clearances(model,rails);
 const {body,lit,pot,lounge,rnd}=kit(+b.id.slice(1)+338);
 const res=b.id==='w609544186'||b.id==='w609544187',terraces=b.id==='w777469775';
 const first=res||terraces||b.id==='w1507560700'||b.id==='w1507560693';
 const signs=terraces?[-1]:res?[1,-1]:[1];
 let plants=0,seats=0,shades=0;
 for(const edge of rails){
  if(edge.L<2.24)continue;
  const n=Math.max(1,Math.round(edge.L/4.86)),pitch=edge.L/n;
  for(let j=0;j<n;j++){
   const density=(first?.318:.084)*(edge.y<25?1.26:edge.y>48?.52:.85);
   if(rnd()>density)continue;
   const mid=pitch*(j+.5);
   let seated=false;
   for(const sign of signs){
    if(pitch<2.34||rnd()>(first?.392:.243))continue;
    const parasol=first&&rnd()<.31;
    const kind=parasol?2:Math.floor(3*rnd()),width=parasol?2.16:kind===0?1.88:2.08;
    const depth=parasol?2.16:.824,offset=parasol?1.34:.695+rnd()*.23;
    const support=place(edge,mid,offset,width,depth,parasol?2.39:1.074,sign);
    if(!support)continue;
    lounge(support,kind,parasol);seats++;shades+=Number(parasol);
    seated=true;break
   }
   if(seated&&rnd()<.42)continue;
   const scale=.794+rnd()*.366,high=rnd()<.692;
   const side=rnd()<.5?1:-1;
   let planted=false;
   for(const sign of signs){
    const choices=[mid+(pitch/2-.698)*side,mid-(pitch/2-.698)*side,mid];
    for(const s of choices){
     const d=.58+rnd()*.14,extent=.832*scale;
     const support=place(edge,s,d,extent,extent,high?2.26:1.87,sign);
     if(!support)continue;
     pot(support,scale,high);plants++;planted=true;break
    }
    if(planted)break
   }
  }
 }
 if(!body.i.length)return;
 const garden=body.mesh(matte,'Balcony decor • furnishings and planting');
 const g=garden.geometry,C=g.attributes.color.array,rgba=new Uint8Array(C.length/3*4);
 for(let i=0,j=0;i<C.length;i+=3,j+=4){
  rgba[j]=Math.round(255*C[i]);rgba[j+1]=Math.round(255*C[i+1]);rgba[j+2]=Math.round(255*C[i+2]);rgba[j+3]=255
 }
 g.setAttribute('color',new T.BufferAttribute(rgba,4,true));
 garden.userData={planters:plants,settings:seats,parasols:shades};
 model.add(garden);
 if(lit.i.length)model.add(lit.mesh(light,'Balcony decor • lanterns'));
}
