import * as T from 'three';
import {Batch,random,mul} from './geo.js';

// Local x is from the river to the street, z from the stepped north end
// toward Kula. Level and site references in RMJM's Perla project and
// the BW unit 101 plan. All dimensions below are modelling estimates.
export function createPerla(b){
 const group=new T.Group(), shell=new Batch(), panes=new Batch(), metal=new Batch(), guards=new Batch(),rng=random(10693);
 const limestone=0xfffaeb, white=0xf5f2ea, reveal=0x29394b, deck=0xc9c4b8;
 const podium=5, pitch=(b.height-podium)/25;
 const local=([x,z])=>[x+63.06-.013*(z+114.2),z+114.2+.013*(x+63.06)];
 const loop=(p,f)=>p.forEach((v,i)=>f(v,p[(i+1)%p.length],i));
 function cap(p,y,d,c=limestone,top=deck,holes=[]){
  shell.top([p,...holes],y,top);shell.wall(p,y-d,y,c);
  for(const h of holes)shell.wall(h,y-d,y,c);
  let start=shell.i.length;shell.top([p,...holes],y-d,mul(c,.84));
  for(let i=start;i<shell.i.length;i+=3)[shell.i[i],shell.i[i+2]]=[shell.i[i+2],shell.i[i]];
 }
 // A pane with a baked horizon gradient. Kept opaque so rear faces and
 // successive glass railings are stable in viewers without transmission.
 function wall(a,b){
  const [x,z]=a,dx=b[0]-x,dz=b[1]-z,len=Math.hypot(dx,dz),u=dx/len,v=dz/len;
  const point=(k,y,d)=>[x+k*u+d*v,y,z+k*v-d*u];
  const face=(m,l,r,y,Y,d,lo,hi=lo)=>{
   m.quad(point(l,y,d),point(l,Y,d),point(r,Y,d),point(r,y,d),lo);
   if(hi!==lo)m.c.splice(m.c.length-9,6,...mul(hi,1),...mul(hi,1));
  };
  return {len,face}
 }
 function windowBand(a,b,y,Y,kind='flat'){
  const {len,face}=wall(a,b),core=kind==='lift',gf=kind==='shop';
  const n=Math.max(1,Math.round(len/(core?1.52:gf?1.68:1.39))),w=len/n;
  face(metal,0,len,y,Y,0,core?0x9eaeb7:reveal);
  const h=Y-y,sky=[0x92b5cb,0x7598b5,0x86b9e8,0xb3cce4,0x60889e],dark=[0x254577,0x243b59,0x46647a,0x3e576d,0x26415d];
  let tint=1;
  for(let j=0;j<n;j++){
   if(j%3===0)tint=.72+.33*rng();
   let l=j*w+.035,r=(j+1)*w-.035,q=rng(),k=Math.floor(rng()*5);
   const upper=core?0x7d9fc6:gf?0x80999e:sky[k], lower=core?0x486788:gf?0x233541:dark[k];
   if(core)tint=.94+.085*Math.cos(y*.25+j);
   face(panes,l,r,y+.045,Y-.065,.019,mul(lower,tint),mul(upper,tint));
   if(!core){
    if(q>.72&&!gf){
     const f=q>.968?.97:.17+rng()*.46;
     face(panes,l,l+(r-l)*f,y+.08,Y-.16,.031,q>.968?0xbda891:0x798795,q>.968?0xffebc3:0xc2c5bd);
     if(f>.36)face(panes,l+.1,l+.15,y+.08,Y-.16,.041,0xcac9be);
    }
    if(j%3===1||gf)face(metal,l,r,y+h*.68,y+h*.68+.075,.05,reveal);
    if(j%3===1&&!gf){
     face(metal,l,l+.05,y+.04,Y-.15,.058,0x85969c);
     face(metal,l,r,y+.63,y+.715,.055,0x3c4b50);
    }
    if(!gf&&q<.20)face(panes,l,r,Y-.74,Y-.25,.033,0x455b70,0x23364a);
    if(!gf)face(metal,l,r,Y-.24,Y,.05,0x3e5366,0x192b35);
    else face(metal,l-.035,l+.06,y,Y,.05,0x536064);
   }else if(j%3===0)face(metal,l-.03,l+.035,y,Y,.04,0xc0caca);
  }
 }
 function guard(a,b,y){
  const {len,face}=wall(a,b);if(len<.15)return;
  const n=Math.ceil(len/1.56);
  for(let j=0;j<n;j++){
   const k=(j*31+Math.floor(y)*17+Math.floor(a[0])+118)%9;
   const shade=.79+.045*k;
   face(guards,j*len/n,(j+1)*len/n,y+.015,y+1.01,-.074,mul(0x466579,shade),mul(0x9abdcf,shade));
  }
  face(metal,0,len,y+.985,y+1.045,-.052,0x465863,0xc5d4d9);
  for(let j=0;j<n;j++)face(metal,j*len/n,j*len/n+.023,y,y+1,-.05,0x556b7c);
 }
 // The two service cores run uninterrupted through the city-facing elevation.
 // The three apartments across the western side have different loggia widths.
 const room=[[2.8,8.35],[8.6,8.35],[8.6,4.35],[14.5,4.35],[14.5,.88],[28.42,.88],
  [28.42,8.15],[25.68,8.15],[25.68,15.55],[29.02,15.55],[29.02,24.3],
  [25.64,24.3],[25.64,36.4],[29.02,36.4],[29.02,40.55],[25.64,40.55],
  [25.64,48.05],[28.35,48.05],[28.35,56.8],[14.65,56.8],[14.65,58.4],
  [2.8,58.4],[2.8,41.25],[2.18,41.25],[2.18,24.75],[2.8,24.75]];
 const west=[
  [0,2.01,.12,1.58,-.38,1.9,.05,1.98,.1],
  [.15,.15,1.98,-.28,1.55,-.24,2.02,.08,.08],
  [1.95,-.14,-.14,1.67,.02,.02,1.95,.09,1.97],
  [.1,2.05,.05,-.18,1.52,.04,.04,1.95,.1],
  [1.92,.1,1.92,1.55,-.31,-.31,1.83,.08,-.08],
  [-.1,-.1,2.03,-.12,.04,1.68,.04,.04,1.96]
 ];
 function outline(level){
  const k=level%6,w=west[k],short=(k%3===0),alt=(k%2===0);
  const edge=[[w[0],8],[6.12,8],[6.12,short?2.45:3.85],[12.26,short?2.45:3.85],
   [12.26,alt?-.93:0],[22.08,alt?-.93:0],[22.08,short?-1.94:.02],[29.03,short?-1.94:.02],
   [29.03,8.15],[alt?28.48:26.53,8.15],[alt?28.48:26.53,15.55],[28.8,15.55],
   [28.8,24.3],[short?26.4:28.6,24.3],[short?26.4:28.6,29.24],
   [alt?27.42:28.52,29.24],[alt?27.42:28.52,32.15],[k===2?26.35:28.68,32.15],
   [k===2?26.35:28.68,36.4],[28.8,36.4],[28.8,40.55],
   [short?26.4:28.4,40.55],[short?26.4:28.4,48.05],[29.14,48.05],
   [29.14,alt?57.5:59.32],[19.9,alt?57.5:59.32],[19.9,short?59.51:57.52],
   [14.65,short?59.51:57.52],[14.65,alt?59.13:60.06],[w[8],alt?59.13:60.06]];
  for(let i=8;i>0;i--){
   let z=[8,14.4,20.05,24.75,29.25,36.55,41.25,46.6,52.4][i];
   if(w[i]!==w[i-1])edge.push([w[i],z],[w[i-1],z])
  }
  return edge
 }
 const ground=b.foot[0].map(local);
 loop(ground,(a,c,i)=>{
  windowBand(a,c,.14,4.71,'shop');
  shell.strip(a,c,0,.33,0,.28,0x7d817f);
  if(i===1){
   for(const [l,r] of [[.02,.17],[.515,.615],[.89,.994]]){
    const t=k=>[a[0]+(c[0]-a[0])*k,a[1]+(c[1]-a[1])*k];
    shell.strip(t(l),t(r),.17,.43,.13,4.56,0xd1c6b5);
    for(let n=l+.003;n<r;n+=.006)metal.strip(t(n),t(n+.001),.39,.06,.18,4.4,0xa59c8d);
   }
  }
 });
 cap(ground,5,.44);loop(ground,(a,c)=>shell.strip(a,c,0,.19,4.92,.45,white));
 // Entry canopy, door surround and brass door pulls on the eastern side.
 shell.box(31.1,3.54,30.9,4.35,.2,11.9,limestone);
 for(let j=0;j<7;j++)metal.box(31.14,3.49,26+j*1.63,4.12,.07,.07,0xac9881);
 for(let z of [29.36,30.92,32.48])metal.box(29.48,.18,z,.3,3.36,.1,0x2d3f48);
 for(let z of [30.74,31.1])metal.box(29.68,1.07,z,.085,1.14,.074,0xc1ac87);
 metal.box(29.48,3.12,30.92,.3,.11,3.23,0x33404a);
 // Geometric lettering on the fluted limestone entry portal.
 const letters=[
  [[[0,0],[0,1],[.48,1],[.64,.86],[.64,.68],[.48,.53],[0,.53]],[[.48,.53],[.68,.37],[.68,.16],[.52,0],[0,0]]],
  [[[0,1],[.19,0],[.44,.68],[.69,0],[.9,1]]],
  [[[0,0],[0,1],[.5,1],[.67,.85],[.67,.64],[.5,.48],[0,.48]]],
  [[[.67,1],[0,1],[0,0],[.67,0]],[[0,.5],[.55,.5]]],
  [[[0,0],[0,1],[.5,1],[.67,.86],[.67,.64],[.5,.48],[0,.48]],[[.33,.48],[.69,0]]],
  [[[0,1],[0,0],[.65,0]]],
  [[[0,0],[.36,1],[.72,0]],[[.16,.38],[.56,.38]]]
 ];
 for(let index=0;index<letters.length;index++){
  let z=23.14-index*.525-(index>1?.34:0);
  for(const path of letters[index])for(let n=1;n<path.length;n++){
   const [u,v]=path[n-1],[U,V]=path[n],l=Math.hypot(U-u,V-v);
   const dot=(a,h,w)=>[29.823,2.25+h*.57+(U-u)*w/l,z-a*.55+(V-v)*w/l];
   shell.quad(dot(u,v,-.033),dot(u,v,.033),dot(U,V,.033),dot(U,V,-.033),0xfffef6);
  }
 }
 const level25=[[5.25,10.8],[10.5,10.8],[10.5,6.52],[16.32,6.52],[16.32,3.2],[26.78,3.2],
  [26.78,15.55],[29.02,15.55],[29.02,24.3],[24.75,24.3],[24.75,36.4],[29.02,36.4],
  [29.02,40.55],[26.86,40.55],[26.86,55.25],[5.25,55.25]];
 for(let level=1;level<=25;level++){
  const y=podium+(level-1)*pitch,Y=y+pitch;
  let plan=level===25?level25:room;
  loop(plan,(a,c)=>windowBand(a,c,y,Y,a[0]===29.02&&c[0]===29.02?'lift':'flat'));
  const r=outline(level);
  if(level>1)cap(r,y,.365);
  loop(r,(a,c,i)=>{
   if(i===11||i===19)return;
   const river=i>=29||i<=6;
   const outside=i===7||i===23;
   if(!outside||level===25)guard(a,c,y);
   if(outside&&level<25){
    if(i===7&&a[1]<-.1)guard(a,[c[0],.9],y);
    if(i===23&&c[1]>57)guard([a[0],56.75],c,y);
   }
   const len=Math.hypot(a[0]-c[0],a[1]-c[1]);
   if(len>5.5 && level>1 && (river||i>=8&&i<23)){
    const {face}=wall(a,c);
    face(shell,0,len,y-.078,y-.026,.023,0xffffff);
    if(i>29&&Math.min(a[0],c[0])<.3)shell.strip(a,c,-.49,.07,y-.381,0,0xfffcde);
   }
  });
  // Round piers at the stepped end are exposed below the corner terraces.
  for(const [x,z] of [[6.6,5.25],[12.75,1.52],[2.43,8.74]]){
   const ring=Array.from({length:8},(_,i)=>[x+.185*Math.cos(i*.785398),z+.185*Math.sin(i*.785398)]);
   shell.wall(ring,y,Y,white);
  }
 }
 // Occasional louvred privacy screens and small outdoor dining sets.
 const furniture=random(1022334);
 for(let f=1;f<=24;f++){
  const y=podium+pitch*(f-1);
  for(const [j,z] of [[0,11.3],[2,22.2],[4,32.4],[5,38.8],[7,49.5],[8,55.7]]){
   if(west[f%6][j]>.25||furniture()>.33)continue;
   const x=j===4||j===5?1.19:1.55;
   const shade=furniture()>.55?0x8e7962:0xc2b7a5;
   metal.box(x,y,z,.11,.64,.11,0x484846);
   shell.box(x,y+.64,z,.72,.066,.83,shade);
   for(const side of [-1,1]){
    shell.box(x,y,z+.82*side,.5,.4,.48,0x79736e);
    shell.box(x,y+.4,z+.99*side,.55,.42,.12,shade);
   }
  }
  for(const [z,x] of [[41.18,2.1],[24.8,2.05]]){
   if(f%3===0)continue;
   metal.box(x,y,z,1.03,1.18,.12,0x634f46);
   for(let j=0;j<7;j++)metal.box(x,y+.09+j*.15,z,1.12,.071,.17,0x856d59);
  }
 }
 const H=b.height;
 const crown=outline(4);
 // Slots in the projecting eaves above the recessed penthouse.
 const slots=[[3.7,9.3,5.08,10.33],[.82,30.09,2.52,33.67],[3.86,56.2,8.05,57.85],
              [16.12,.62,20.43,2.12],[22.08,.61,24.34,2.13],
              [25.67,25.89,27.23,28.59],[25.71,32.07,27.34,35.18],
              [8.82,56.16,12.65,57.82],[15.1,56.11,18.96,57.04]]
   .map(([x,z,X,Z])=>[[x,z],[x,Z],[X,Z],[X,z]]);
 cap(crown,H,.44,limestone,0xe6e4db,slots);
 loop(crown,(a,c)=>shell.strip(a,c,-.07,.15,H,.165,0xe4e3db,0xfffcf4));
 shell.top([[[7,11.1],[23.6,11.1],[23.6,54.1],[7,54.1]]],H+.015,0xcdcecb);
 for(let f=0;f<22;f++)shell.box(13.13,H+.02,12.1+f*1.83,1.11,.04,1.77,0xe1dfd7);
 for(let f=0;f<4;f++){
  const z=42.9+f*2.7;
  metal.box(9.9,H+.07,z,3.8,.12,2.2,0xa3a9a9);
  panes.box(9.9,H+.195,z,3.55,.018,1.9,0x6d818c);
  for(let n=0;n<3;n++)metal.box(9.0+n*.9,H+.211,z,.067,.04,2,0xcdc6bd);
 }
 // Rooftop access, mechanical screens and a bank of six fan units.
 for(const z of [19.9,38.52]){
  shell.box(18.9,H,z,8.7,1.39,4.7,0xb0b6b3);
  shell.box(18.9,H+1.39,z,8.94,.18,4.86,0xe8e8de);
  for(let j=0;j<7;j++)metal.box(14.5,H+.16+j*.166,z,.15,.082,4.1,0x707d7d);
 }
 for(let i=0;i<6;i++){
  const x=10.4,z=17.8+i*3.1;
  shell.box(x,H,z,2.2,.7,2.38,0xc1c5c6);
  const fan=Array.from({length:12},(_,k)=>[x+.78*Math.cos(k*Math.PI/6),z+.78*Math.sin(k*Math.PI/6)]);
  metal.top([fan],H+.72,0x4c5a60);
  for(let j=-2;j<=2;j++)metal.box(x+j*.24,H+.74,z,.042,.034,1.29,0xa3a9aa);
 }
 for(const [batch,name,roughness,metalness] of [[shell,'Limestone terraces and roof',.73,.01],[panes,'Glazing and lift spandrels',.34,.075],[metal,'Frames and entrance trim',.59,.08],[guards,'Glass balustrades',.36,.06]]){
  const obj=batch.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness}),name);
  obj.geometry.rotateY(.013).translate(-63.06,0,-114.2);
  group.add(obj);
 }
 return group;
}
