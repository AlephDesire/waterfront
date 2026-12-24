import * as T from 'three';
import {Batch,random,along} from './geo.js';
import {shrubbery} from './trees.js';

// Mapped gardens, play area and fountain © OpenStreetMap contributors.
// Interior planting, seats, paving joints and equipment are illustrative.
export function extraGrounds(D,roof=false){
 const group=new T.Group(), b=new Batch(),rnd=random(9271),plantings=[];
 group.name='Kula forecourt';
 const h=D.buildings.find(o=>o.id==='w528243518')?.height ?? 8.6;
 const poly=(r,y,H,c,top=c)=>{b.wall(r,y,H,c);b.top([r],H,top)};
 const disk=(x,z,r,y,H,c,n=18)=>poly(Array.from({length:n},(_,i)=>[x+r*Math.cos(i*6.283185/n),z+r*Math.sin(i*6.283185/n)]),y,H,c);
 function shrubs(x,z,y,s){
  plantings.push({x,y,z,s})
 }
 function seat(x,z,a,y){
  for(const s of [-1,1]) b.box(x+s*.87*Math.cos(a),y,z+s*.87*Math.sin(a),.22,.39,.56,0x635c51,a);
  b.box(x,y+.39,z,2.38,.13,.69,0xb2845c,a);
 }
 function bed(a,c,y,width=1.5){
  const length=Math.hypot(a[0]-c[0],a[1]-c[1]);
  b.strip(a,c,0,width,y,.39,0xbcb4a2,0xdfd5c1);
  b.strip(along(a,c,.025),along(a,c,.975),0,width-.28,y+.39,.08,0x635840,0x544d35);
  b.strip(along(a,c,.045),along(a,c,.955),0,width*.56,y+.475,0,0x403b2b);
  const n=Math.max(2,Math.floor(length/(width*.72)));
  for(let i=0;i<n;i++){
   const [x,z]=along(a,c,(i+.5)/n);
   shrubs(x,z,y+.45,width*(.45+rnd()*.19));
  }
 }
 if(roof){
 // Roof ways 609544184, 609544185 and 609544183.
 const north=[[-63.25,-365.8],[-44.17,-325.63],[-27.45,-325.74],[-27.45,-361.2],[-61.41,-371.53]];
 const south=[[-83.35,-285.97],[-36.79,-286.48],[-45.5,-308.15],[-79.05,-299.16]];
 const play=[[-44.99,-389.93],[-50.42,-372.35],[-27.55,-364.99],[-27.35,-383.9]];
 for(const r of [north,south,play])poly(r,h,h+.18,0xb4ad99,r===play?0xd39b75:0x8db16a);
 for(const [a,c] of [[[-61,-365],[-43,-328]],[[-60,-369],[-30,-360]],[[-29,-358],[-29,-329]],[[-78,-298],[-47,-306]],[[-79,-287.7],[-40,-288.1]],[[-43.8,-388],[-29,-383]]])bed(a,c,h+.18,1.95);
 for(const [a,c] of [[[-53,-373],[-39,-350]],[[-39,-350],[-39,-323]],[[-39,-350],[-25,-351]],[[-85,-292],[-60,-292]],[[-60,-292],[-35,-300]],[[-60,-292],[-58,-284]]])b.strip(a,c,0,1.68,h+.19,0,0xe4d6be);
 for(const [x,z,a] of [[-36,-341,1.57],[-42,-335,1.57],[-34,-354,0],[-65,-295,0],[-52,-297,-.3],[-32,-369,.28]])seat(x,z,a,h+.2);
 for(const [x,z,s] of [[-51,-359,2.3],[-48,-354,2],[-44,-362,2.6],[-34,-331,1.7],[-46,-292,1.9],[-72,-295,1.7],[-54,-300,1.5]])shrubs(x,z,h+.17,s);
 disk(-40,-378,5.25,h+.18,h+.218,0xe4b98c);
 disk(-32,-375,2.45,h+.18,h+.219,0x709a95);
 for(const [x,z,r,col] of [[-42,-378,1.12,0x68a1a0],[-39.5,-380,.98,0xc97954],[-37.6,-377,.89,0xe1ad42],[-32,-375,.86,0xd89562]])disk(x,z,r,h+.22,h+.49+rnd()*.6,col,12);
 group.name='Residence roof gardens';group.add(b.mesh(undefined,'Roof gardens'),shrubbery(plantings));return group;
 }
 // Planting along the existing tree line, leaving the promenade clear.
 const line=D.trees.filter(([x,z])=>z<102&&z>-31&&Math.abs(x+234+.6*(z+27))<1.6).sort((a,c)=>a[1]-c[1]);
 for(let i=1;i<line.length;i++){
  const a=line[i-1],c=line[i];
  if(Math.abs(c[1]-a[1])>9||Math.abs(c[1]-a[1])<6)continue;
  const [x,z]=along(a,c,.5);
  if(i%3===0)seat(x,z,2.11,-.09);
  else bed(along(a,c,.19),along(a,c,.81),-.145,1.28);
 }
 // Pale diagonal inlays on the waterfront terrace and the entrance plaza.
 const bands=(a,c,d,w,n)=>{
  for(let i=0;i<n;i++){
   const start=along(a,c,i/n),end=along(a,c,(i+1)/n),p=[start[0]+d[0],start[1]+d[1]],q=[end[0]+d[0],end[1]+d[1]];
   b.strip(start,q,0,w,.045,0,0xf2ebdd);
   b.strip(p,end,0,w,.045,0,0xf2ebdd);
  }
 };
 bands([-235,-33],[-315,100],[8,4.76],.42,19);
 bands([-237,-24],[-261,16],[22,13.2],.54,6);
 bands([-234,-26],[-219,-5],[16,-11],.48,3);
 for(const [a,c] of [[[-231,-34],[-219,-44]],[[-225,-29],[-216,-36]],[[-209,-21],[-206,-9]],[[-205,3],[-207,17]],[[-212,31],[-210,39]],[[-227,11],[-223,20]],[[-242,17],[-233,19]],[[-221,43],[-216,49]],[[-210,85],[-219,95]],[[-241,97],[-232,101]]])bed(a,c,-.15,2.2);
 for(const [x,z,a] of [[-211,-14,1.3],[-209,9,1.7],[-228,15,1.19],[-218,-31,-.67],[-206,36,1.29],[-219,48,.85]])seat(x,z,a,-.12);
 // Rim of the mapped drop-off fountain, way 1372728199.
 const rim=[[-233.87,77.65],[-233.52,82.5],[-231.74,83.68],[-228.05,82.56],[-224.78,79.95],[-222.53,77.47],[-219.5,71.72],[-218.66,68.88],[-218.3,64.44],[-219.5,62.01],[-222.17,61.6],[-225.97,63.91],[-231.5,70.78]];
 poly(rim,-.085,.14,0xbeb8aa,0x6daaa8);
 rim.forEach((v,i)=>b.strip(v,rim[(i+1)%rim.length],0,.43,-.07,.42,0xc6beab,0xe6ddcb));
 const mesh=b.mesh(undefined,'Plaza details');
 group.add(mesh,shrubbery(plantings));
 return group;
}
