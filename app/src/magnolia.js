import * as T from 'three';
import {Batch,random,along,mul} from './geo.js';

// Plot 8b. RMJM, Magnolia 1–6, and BW completion photo DJI_0588.
// Five residential levels sit above a partly exposed commercial/service base.
// The two OSM parts determine the walls and the triangular parking entrance.
export function createMagnolia(b){
 const group=new T.Group(),M=new Batch(),G=new Batch(),F=new Batch(),Y=new Batch(),rnd=random(8611);
 const part=id=>b.parts.find(v=>v[3]===id)[0][0];
 const [ox,oz]=part(1320184280)[1],rot=Math.atan2(part(1320184280)[2][1]-oz,part(1320184280)[2][0]-ox);
 const co=Math.cos(rot),si=Math.sin(rot),local=([x,z])=>[(x-ox)*co+(z-oz)*si,(z-oz)*co-(x-ox)*si];
 const r=part(1320184280).map(local),garage=part(1320184281).map(local);
 group.position.set(ox,0,oz);group.rotation.y=-rot;group.name='BW Magnolia · Plot 8b';
 const shell=0xf5f0e5,rock=0xc6beb1,shadow=0x9d958b,dark=0x36383a,frame=0x292f33,bronze=0xad886c;
 const H=b.height,base=3.12,end=H-2.79,step=(end-base)/4;
 const edges=(p,fn)=>p.forEach((a,i)=>fn(a,p[(i+1)%p.length],i));
 function vec(a,d){
  const u=d[0]-a[0],v=d[1]-a[1],l=Math.hypot(u,v);
  return [l,(s,t=0)=>[a[0]+(s*u+t*v)/l,a[1]+(s*v-t*u)/l]]
 }
 // Outward offset along mitered corners.
 function offset(p,w){
  return p.map((a,i)=>{
   let prev=p[(i+p.length-1)%p.length],next=p[(i+1)%p.length];
   const uv=(a,d)=>{let [l,f]=vec(a,d),v=f(0,1);return [v[0]-a[0],v[1]-a[1]]};
   let [u,v]=uv(prev,a),[x,z]=uv(a,next),s=w/(1+u*x+v*z);
   return [a[0]+s*(u+x),a[1]+s*(v+z)]
  })
 }
 function slab(p,y,h,c,top=c,soffit=c,holes=[]){
  M.wall(p,y,y+h,c);for(let hole of holes)M.wall(hole,y,y+h,c);
  M.top([p,...holes],y+h,top);
  const k=M.i.length;M.top([p,...holes],y,soffit);
  for(let i=k;i<M.i.length;i+=3)[M.i[i],M.i[i+1]]=[M.i[i+1],M.i[i]]
 }
 function face(B,a,d,off,y,h,c,light=1){
  const [l,f]=vec(a,d),[x,z]=f(0,off),[X,Z]=f(l,off),start=B.c.length;
  B.quad([x,y,z],[x,y+h,z],[X,y+h,Z],[X,y,Z],c);
  if(light!==1)for(let i=3;i<9;i++)B.c[start+i]*=light
 }
 function panes(a,d,y,h,n,balcony=false){
  const [w,p]=vec(a,d);
  face(F,a,d,0,y,h,frame);
  const tint=[0x4c6069,0x40525c,0x677980,0x52626d,0x718593,0x3e4c56,0x586776][Math.floor(rnd()*7)];
  for(let j=0;j<n;j++){
   const x=j*w/n,v=(j+1)*w/n,l=p(x+.042),q=p(v-.042),s=rnd()*.4+.65;
   face(G,l,q,.024,y+.062,h-.13,mul(tint,s),balcony?1.39:1.75);
   if(rnd()<.33)face(G,l,p(x+.19+(v-x)*rnd()*.42),.038,y+.07,h-.14,mul(0x909897,.64+.48*rnd()),1.2);
   if(rnd()<.17)face(G,l,q,.05,y+h*.63,h*.34,0x918d82,1.08)
  }
  face(F,a,d,.054,y,.074,frame);
 }
 function rail(a,d,y,box=false){
  const [l,p]=vec(a,d),n=Math.max(1,Math.round(l/1.26));
  face(G,a,d,0,y,.98,mul(0x75848b,.78+.36*rnd()),1.51);
  F.strip(a,d,0,.052,y+.984,.042,frame);
  for(let j=0;j<=n;j++)face(F,p(j*l/n-.017),p(j*l/n+.017),.029,y,1,frame);
  if(box){
   const t=l>.95?.86:l*.48;
   face(F,p(.035),p(t),.042,y,.9,0xc0a480);face(F,p(.092),p(t-.06),.06,y+.057,.786,0x262b2c);
   for(let j=0;j<7;j++)face(F,p(.1),p(t-.07),.077,y+.12+j*.096,.017,0x4e5053)
  }
 }
 // The park elevation is read from right to left in RMJM's orthogonal photo.
 // Positive values are recessed loggias. Negative values are vertical window strips.
 const e=-2.02,L=4.05,A=7.65;
 const bays=[
  [L,e,e,L,A,e,e,A,e,e,L],
  [L,e,e,-1.84,3.54,e,e,A,e,e,A,e,e,L,-1.83,e,e,e,L],
  [2.83,-1.98],[-2.15,-2.14,-1.98,-1.65],[-1.85,e,L,e],
  [L,e,e,A,e,e,L],[-1.88,e,e],[-1.45,L,e,e,-1.51],
  [e,e,L,e,e,L],[L,e,e,L,e,e,-1.67],[2.94,e,e,-1.3,e]
 ];
 const inside=offset(r,-2.04);
 M.wall(inside,base,end,0x635f59);
 slab(r,base-.42,.42,shell,rock,0xb7b2aa);
 for(let level=1;level<=4;level++)slab(r,base+level*step-.34,.34,shell,level===4?0xdbcebd:0xcac1b2,0xcfc8bd);
 // Non-contiguous shell apertures allow true balcony depth and side returns.
 edges(r,(a,d,i)=>{
  const [w,p]=vec(a,d),row=bays[i],scale=w/(row.reduce((s,n)=>s+Math.abs(n),0)+row.length*1.50);
  let u=0;
  row.forEach((code,j)=>{
   const last=j===row.length-1,W=Math.abs(code)*scale;
   let left=u+(j===0?.75:1.50)*scale,right=left+W;
   const openL=code>0&&j===0&&[0,1,4,5,10].includes(i),openR=code>0&&last&&[0,1,4,5].includes(i);
   if(openL)left=0;if(openR)right=w;
   const pierCol=j===0&&i===8?rock:shell;
   if(left-u>.01)M.strip(p(u),p(left),-.118,.236,base,end-base,pierCol);
   if(last&&right<w-.01)M.strip(p(right),d,-.115,.23,base,end-base,shell);
   const deep=code>0?1.59:.175;
   const x=p(left,-deep),z=p(right,-deep);
   if(!openL)face(M,p(left),x,0,base,end-base,code>0?0xc1b8aa:shadow);
   if(!openR)face(M,z,p(right),0,base,end-base,code>0?0xd4cdc0:shadow);
   const side=(s,inv)=>p(s+(inv?-1.60:1.6),-deep);
   let paneStart=openL&&!openR&&i!==2&&i!==10?side(left,false):x,paneEnd=openR?side(right,true):z;
   // A narrow terminal reveal may wrap around a corner.
   if(Math.hypot(paneEnd[0]-paneStart[0],paneEnd[1]-paneStart[1])<.56){paneStart=x;paneEnd=z}
   for(let k=0;k<4;k++){
    const y=base+k*step;
    if(code>0){
     face(M,paneStart,paneEnd,-.018,y,step-.34,rock);
     panes(along(paneStart,paneEnd,.08),along(paneStart,paneEnd,.92),y,step-.41,Math.max(2,Math.round(W/1.24)),true);
     rail(p(left,-.046),p(right,-.046),y,true);
     if(openL)rail(p(left,-1.59),p(left,-.055),y);
     if(openR)rail(p(right,-.055),p(right,-1.59),y);
     const [X,Z]=p((left+right)*.5,-.87);F.box(X,y+step-.39,Z,.235,.05,.22,0x514f48)
    }else{
     face(F,x,z,.002,y,step-.33,dark);
     face(F,p(left),p(right),.016,y-.332,.44,0x494848);
     face(G,p(left+.04),p(right-.04),-.064,y+.12,.51,0x343b40,1.19);
     panes(x,z,y+.63,step-.99,W>1.3?2:1)
    }
   }
   u=right
  })
 });
 // Recessed ground floor. Street corner and courtyard access include double doors.
 const plinth=offset(r,-.66);
 edges(plinth,(a,d,i)=>{
  const [l,p]=vec(a,d),n=Math.max(1,Math.round(l/5.05));
  for(let k=0;k<n;k++){
   let A=p(l*k/n),B=p(l*(k+1)/n);
   const entry=i===0&&k===n-2||i===8&&k===1||i===7&&k===2;
   if(i===1&&k===1||i===10||i===4&&k===1)face(M,A,B,0,0,base-.35,rock);
   else{
    panes(A,B,.07,base-.53,4,true);
    if(entry){
     F.strip(A,B,.13,.36,base-.87,.36,frame);
     for(const t of [.487,.513]){const [x,z]=along(A,B,t);F.box(x,.83,z,.07,.87,.19,bronze)}
     M.strip(A,B,.61,1.34,.01,.095,rock);
     F.strip(A,B,.74,1.69,base-.54,.115,0x464646,0x998e81)
    }
   }
   M.strip(A,along(A,B,.094),.16,.52,0,base-.41,rock)
  }
 });
 // Service wing. A narrow taper in OSM sits under the four storeys above.
 slab(garage,base-.48,.41,shell,0xc7b392);
 M.wall(garage,0,base-.49,rock);
 M.strip(garage[0],garage[1],0,.09,.04,base-.5,0x363b3e);
 const [gw,door]=vec(garage[0],garage[1]);
 panes(door(.15,.061),door(gw-.12,.061),.064,base-.81,5,true);
 // Parking fascia and inclined shade fins crossing the last part of the slab.
 const [gl,gp]=vec(garage[2],garage[3]);
 F.strip(garage[2],garage[3],.024,.11,base-.68,.36,frame);
 F.strip(garage[3],garage[0],.024,.11,base-.68,.36,frame);
 for(let j=0;j<20;j++){
  const t=(j+.45)/20,point=gp(1+t*10,-.18),inner=along(garage[2],garage[1],(1+t*10)/33.56);
  M.strip(point,inner,0,.114,base-.064,.134,0xb19b83)
 }
 const endWall=[garage[3],garage[0]];
 for(const [a,d] of [[garage[2],garage[3]],endWall]){
  const [l,p]=vec(a,d);
  face(F,a,d,.035,.02,base-.51,frame);
  const n=Math.round(l/4.15);
  for(let j=0;j<n;j++){
   const A=p(j*l/n),B=p((j+1)*l/n);
   M.strip(A,along(A,B,.135),.079,.17,0,base-.51,shell);
   if(j===0&&a===garage[2])continue;
   if(a===garage[2])for(let q=1;q<=9;q++)face(F,along(A,B,.167),B,.061,.16+q*.219,.023,0x677074);
   else{
    panes(p((j+.16)*l/n,.049),p((j+1)*l/n,.049),.06,base-.84,3,true);
    if(j===0)for(let k=0;k<2;k++)F.strip(p((j+.55+k*.045)*l/n),p((j+.56+k*.045)*l/n),.155,.095,.78,.825,bronze)
   }
  }
 }
 // Steel door surrounding the parking ramp, and the backlit letterwork.
 for(const j of [.21,gl/5-.13])F.strip(gp(j),gp(j+.106),.19,.15,0,base-.52,dark);
 for(let j=0;j<4;j++)F.strip(gp(.4),gp(gl/5-.28),.18,.023,.163+j*.031,.018,0xa69878);
 const label=(chars,panel,w,y,height,t)=>{
  const font={P:'60253',A:'6012853',R:'602538',K:'603238',I:'17',N:'6082',G:'206854'};
  for(let k=0;k<chars.length;k++){
   const L=font[chars[k]];if(!L)continue;
   const point=(n,d=0,h=0)=>{const [x,z]=panel(w*(k+Number(n)%3*.348)+t,.091+d);return [x,y+height*(1-Math.floor(Number(n)/3)/2)+h,z]};
   for(let j=1;j<L.length;j++){
    const a=point(L[j-1]),b=point(L[j]),dx=(L[j-1]%3-L[j]%3)*w*.348,dy=b[1]-a[1],len=Math.hypot(dx,dy);
    if(len<.001)continue;
    const shifted=n=>{let [x,z]=panel(w*(k+Number(n)%3*.348)+t+.021*dy/len,.091);return [x,point(n)[1]-.021*dx/len,z]};
    F.quad(a,b,shifted(L[j]),shifted(L[j-1]),0xf7ebce)
   }
  }
 };
 label('PARKING',gp,.255,base-.603,.207,.89);
 // Fluted parking screen along the west return.
 const ga=r[10],gb=r[0];
 M.strip(ga,gb,0,.43,0,base-.44,0x897566);
 for(let i=0;i<54;i++)F.strip(along(ga,gb,i/54),along(ga,gb,(i+.38)/54),.325,.28,0,base-.43,0xd4bbae);
 // Recessed penthouses and the thin, bronze-coloured roof canopy.
 const pent=offset(r,-1.92);
 edges(pent,(a,d,i)=>{
  const [l,p]=vec(a,d),n=Math.max(1,Math.round(l/4.75));
  for(let j=0;j<n;j++){
   const A=p(j*l/n),B=p((j+1)*l/n);
   face(M,A,B,0,end,H-end-.19,shell);
   panes(along(A,B,.06),along(A,B,j%3===0?.73:.97),end+.045,H-end-.43,3,true)
  }
 });
 edges(offset(r,-.075),(a,d)=>rail(a,d,end));
 const roof=offset(r,.69),point=along(roof[2],roof[4],.38);
 const hole=[[roof[2][0]-.2,1.31],[roof[2][0]-.2,4.53],[roof[2][0]+5.91,2.52],[point[0]+.42,1.32]];
 // Bridge the triangular recess with a small open light well.
 const soffit=roof.filter((_,i)=>i!==3);
 slab(soffit,H-.272,.272,bronze,0xb5b0a7,0x9d795e,[hole]);
 edges(soffit,(a,d)=>{
  const [l,p]=vec(a,d),n=Math.ceil(l/1.35);
  for(let i=0;i<n;i++)face(F,p(i*l/n),p(i*l/n+.024),.014,H-.269,.257,0x715946);
  M.strip(a,d,-.088,.14,H,.074,0xb19a84)
 });
 // Pair of steel Vs supporting the overhanging eave near Bristol Park.
 function pipe(B,a,d,size,clr){
  const A=new T.Vector3(...a),D=new T.Vector3(...d),v=D.clone().sub(A).normalize();
  const u=new T.Vector3(1,0,0);if(Math.abs(v.x)>.85)u.set(0,0,1);
  u.cross(v).normalize().multiplyScalar(size);const w=new T.Vector3().crossVectors(v,u);
  const corner=(point,j)=>point.clone().addScaledVector(u,Math.cos(j*Math.PI/5)).addScaledVector(w,Math.sin(j*Math.PI/5)).toArray();
  for(let j=0;j<10;j++)B.quad(corner(A,j),corner(D,j),corner(D,j+1),corner(A,j+1),clr);
 }
 for(let i=0;i<2;i++)for(let j of [-1,1]){
  const x=79+3.17*i;
  pipe(F,[x,.024,.89],[x+j*1.35,H-.26,.22],.235,0x40464b)
 }
 // Low rooftop equipment within the parapet. Locations are indicative.
 for(const [x,z,rot] of [[9,11,0],[34,10,0],[58,10,0],[84,13,-.39],[10,36,1.57]]){
  M.box(x,H,z,6.3,.36,3.3,0x858782,rot);
  F.box(x,H+.36,z,6.4,.125,3.46,0xd4cfc5,rot);
  for(let j=-4;j<=4;j++)F.box(x+j*.57*Math.cos(rot),H+.486,z+j*.57*Math.sin(rot),.33,.047,2.7,0x89918d,rot);
 }
 // Slim standing seams on roof and staggered maintenance hatches.
 for(let j=2;j<76;j+=2.54)F.strip([j,.18],[j,18.43],0,.022,H+.006,0,0x948e83);
 for(let j=20;j<47;j+=2.38)F.strip([.65,j],[19.1,j],0,.023,H+.006,0,0xa29a90);
 for(let [x,z] of [[22,9],[45,10],[69,10],[9,27],[8,43]]){
  M.box(x,H,z,3.8,.56,2,0xa29d90);F.box(x,H+.56,z,3.96,.122,2.14,0xd3caba);
  for(const s of [-1,1]){
   const u=x+s*.93;
   F.box(u,H+.682,z,1.42,.041,1.57,0x535f60);
   for(let i=0;i<6;i++)F.box(u,H+.723,z+.627-i*.25,1.38,.059,.096,0xaabab9)
  }
 }
 // A stair tower projecting into the court articulates the interior elevation.
 const [,lp]=vec(r[8],r[9]);
 M.strip(lp(-2),lp(2.16),.81,1.66,0,end+1.12,0xafaba3,0xdaD3c3);
 for(let k=0;k<4;k++){
  const y=base+k*step;
  panes(lp(-1.33,1.66),lp(.78,1.66),y-.09,step-.41,2);
  panes(lp(1.11,1.66),lp(1.73,1.66),y+.21,step-.56,1)
 }
 F.strip(lp(-2),lp(2.16),1.81,1.4,base-.613,.178,0x817360);
 panes(lp(-1.15,1.66),lp(.94,1.66),.032,base-.64,2,true);
 for(const i of [0,1,2])M.strip(lp(-1.72),lp(1.72),2.08+(2-i)*.37,.39,.015,.074*(i+1),0xcac1b2);
 // Short hedges, paving, benches and play arch in the sheltered court.
 const rect=(x,z,a,c)=>[[x-a,z-c],[x+a,z-c],[x+a,z+c],[x-a,z+c]];
 // Low planting fits between park frontage and the mapped pedestrian path.
 Y.top([rect(41.8,-1.34,32.8,1.29)],.04,0x95ab6c);
 for(let j=0;j<11;j++){
  const x=12+j*5.87;
  Y.box(x,.042,-2.16,4.35,.56,.64,mul(0x536d3c,.7+rnd()*.38));
  Y.box(x+2.88,.044,-1.31,1.27,.01,2.56,0xcac1af);
  const a=x-1.11;
  Y.box(a,.06,-1.2,.095,1.245,.1,0x615241);
  const rings=[
   [.34,.78],[.84,1.22],[.72,1.66],[.34,1.9]
  ].map(([rad,h])=>Array.from({length:8},(_,k)=>[a+Math.cos(k*Math.PI/4)*rad,h,-1.2+Math.sin(k*Math.PI/4)*rad]));
  for(let k=0;k<8;k++){
   let n=(k+1)%8;
   for(let v=0;v<3;v++)Y.quad(rings[v][k],rings[v+1][k],rings[v+1][n],rings[v][n],mul(0x506f3e,.66+.25*v+rnd()*.3))
  }
  Y.top([rings[3].map(([u,,v])=>[u,v])],1.90,0x739553)
 }
 const yard=[[20,19.5],[66.5,19.95],[68.2,25.22],[64,29],[25,36],[20,36]];
 Y.top([yard],.046,0x8a9e60);
 for(let x=22;x<64;x+=2)Y.box(x+.96,.052,23,1.99,.034,2.22,0xd6cdb9);
 for(let [x,z,w] of [[30,25.5,15],[54,25.5,13],[25,31,5],[59,27,6]]){
  Y.box(x,.058,z,w,.38,.97,0xbdae97);
  const n=Math.round(w/.6);
  for(let j=0;j<n;j++)Y.box(x-w*.5+(j+.5)*w/n,.425,z,w/n+.038,.44+rnd()*.23,.87,mul(0x51683b,.63+.54*rnd()),rnd()*.19);
  Y.box(x,.08,z+.72,3.55,.29,.49,0x938a76);
  for(let i=0;i<4;i++)Y.box(x,.37,z+.49+i*.14,3.83,.086,.128,0xab7b55)
 }
 const play=Array.from({length:28},(_,j)=>[43+4.17*Math.cos(j*Math.PI/14),29+2.42*Math.sin(j*Math.PI/14)]);
 Y.top([play],.083,0x4b889c);
 const arch=(j,side)=>[43+2.52*Math.cos(j*Math.PI/16),.087+2.3*Math.sin(j*Math.PI/16),29+side*(1.12-.93*Math.sin(j*Math.PI/16))];
 for(let side of [-1,1])for(let j=0;j<16;j++){
  const a=arch(j,side),d=arch(j+1,side);
  pipe(Y,a,d,.079,0xb9c4c6);
  if(j%2===1)pipe(Y,a,[43+.55*(a[0]-43),.61,29+side*.36],.021,0x15576d)
 }
 Y.box(43,.56,29,2.72,.083,.86,0x206b84);
 for(const [geo,name,roughness,metalness] of [[M,'Limestone shell, service base and roof',.74,.01],[F,'Metal frames, V columns and bronze soffits',.51,.19],[G,'Window glass and balustrades',.27,.09],[Y,'Garden and play arch',.83,.02]]){
  group.add(geo.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness}),name))
 }
 return group
}
