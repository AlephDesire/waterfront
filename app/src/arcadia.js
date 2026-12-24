import * as T from 'three';
import {Batch,random,mul} from './geo.js';

// Block 21a. Opposite diagonal corners face the river and the park.
// Balconies and projecting sill details inferred from BW Arcadia pp. 5, 28,
// 41 and 49 and the published rendering of BW Aurora (BW overview p. 35).
// Mapped outlines are deliberately kept separate from the neighbouring shops.
export function createArcadia(b){
 const east=b.id==='w708474051', rnd=random(east?4171:4989);
 const group=new T.Group(),stone=new Batch(),windows=new Batch(),metal=new Batch(),glass=new Batch(),equipment=new Batch();
 const map=b.foot[0],H=b.height, base=4.94, roof=H-2.45, floors=b.levels-1, h=(roof-base)/floors;
 const ivory=east?0xf0ebdf:0xeee9e1, putty=east?0xb3ada2:0xbdb6ad, grey=east?0x79797b:0x858385;
 const dark=0x344047, slate=0x454947, gold=0xaf9070, stoneTop=0xcac9be;
 group.name=b.name+' · Block 21a';
 // Number the corners of the homologous wings in the same order.
 const r=map.map((_,i)=>map[(i+Number(east))%map.length]);
 const bayIndices=[2,7,12,19,27];
 const inset={2:east?1.12:1.55,7:1.87,12:1.36,19:1.36,27:1.45};
 const angles=r.map(([x,z],i)=>{
  const [X,Z]=r[(i+1)%r.length];return Math.atan2(Z-z,X-x)
 });
 const footprint=r.map(([x,z],i)=>{
  // Recess floor glazing behind the mapped outer fascia of each loggia.
  let j=inset[i]?i:(i+r.length-1)%r.length;
  return inset[j]?[x-Math.sin(angles[j])*inset[j],z+Math.cos(angles[j])*inset[j]]:[x,z];
 });
 const cap=(batch,p,y,t,side,top=side)=>{batch.wall(p,y-t,y,side);batch.top([p],y,top)};
 const pane=(batch,a,b,c,d,base,shade)=>{
  const k=batch.c.length;batch.quad(a,b,c,d,base);
  if(shade)for(let i=0;i<12;i++)batch.c[k+i]*=(i<3||i>=9)?.69:shade;
 };
 const tones=[0x65818e,0x697f8c,0x6a808d,0x566976,0x778696,0x5d7688,0x758890,0x9ca6a2,0x698598,0x82919c];
 const tint=()=>tones[Math.floor(rnd()*tones.length)];
 cap(stone,footprint,.16,.16,0x847d73,0xaca598);
 cap(stone,footprint,base,.38,putty,0xbfb9b1);
 cap(stone,footprint,roof,.33,ivory,0xa5a39b);
 for(let i=0;i<footprint.length;i++){
  const [x,z]=footprint[i],[X,Z]=footprint[(i+1)%r.length];
  const L=Math.hypot(X-x,Z-z),dx=(X-x)/L,dz=(Z-z)/L;
  if(L<.01)continue;
  const point=(s,d=0)=>[x+dx*s+dz*d,z+dz*s-dx*d];
  const v=(s,y,d)=>{let [a,b]=point(s,d);return [a,y,b]};
  const box=(B,u,V,d,D,y,Y,col,top=col)=>{if(V>u&&Y>y)B.strip(point(u),point(V),.5*(d+D),D-d,y,Y-y,col,top)};
  const face=(B,u,V,d,y,Y,col,light)=>pane(B,v(u,y,d),v(u,Y,d),v(V,Y,d),v(V,y,d),col,light);
  const side=(B,u,d,D,y,Y,col)=>B.quad(v(u,y,d),v(u,Y,d),v(u,Y,D),v(u,y,D),col);
  const major=i===0||i===29,atBay=bayIndices.includes(i);
  const finish=major||[4,5,7,9,10,12,24,25,26].includes(i)?ivory:[2,15,16,17,19,27].includes(i)?grey:putty;
  const top=(i>=5&&i<=9)?H:major?H-.74:i===2||i===27?H-1.11:H-1.52;
  face(stone,0,L,0,base,roof-.327,finish);
  // Shallow score lines in the pre-cast cladding.
  if(L>2.7&&!atBay){
   for(let j=1;j<floors;j++)face(stone,0,L,.003,base+j*h-.024,base+j*h+.004,mul(finish,.72));
  }
  box(stone,-.018,L+.018,-.32,.018,roof-.29,top,finish,0xd3cfc6);
  box(metal,-.033,L+.033,-.36,.063,top-.074,top,0xa6a59f,0xc0c1bb);
  if(L>5&&!atBay&&major)box(stone,.04,L-.04,.022,.107,roof+.06,roof+.14,0xb5b0a5);
  // Street bays and continuous recessed shop windows.
  const g=Math.max(1,Math.round(L/1.49));
  if(L<1.6){
   box(stone,0,L,-.1,.034,.14,base-.29,finish);
  }else{
   face(metal,0,L,0,.14,base-.3,0x444e51);
   for(let m=0;m<g;m++){
    const u=L*m/g,V=L*(m+1)/g,c=mul(tint(),.8+rnd()*.29);
    face(windows,u+.035,V-.035,.013,.26,3.54,c,1.48);
    face(windows,u+.035,V-.035,.014,3.61,base-.42,c,.92);
    if(m%3===0)box(stone,u,u+.34,-.16,.19,.16,base-.36,finish);
   }
   box(metal,0,L,.016,.093,3.52,3.625,dark);
   box(metal,0,L,.013,.071,.18,.27,slate);
  }
  // Principal lobby canopy and doors on the long street face.
  if(i===0){
   const M=L*.463;
   box(stone,M-4.28,M+4.28,.0,2.52,3.63,3.88,0xe0d5c4,0xb4aea2);
   box(metal,M-4.25,M+4.25,2.47,2.55,3.54,3.68,gold);
   for(let a=0;a<8;a++)box(metal,M-4.13,M+4.13,.3+.29*a,.36+.29*a,3.52,3.62,0x987853);
   for(const k of [-1,1]){
    let t=M+k*3.92;box(stone,t-.12,t+.12,2.09,2.34,.11,3.64,putty);
    box(metal,t-.16,t+.16,2.05,2.38,.13,.43,0xa58a6a);
    box(metal,M+k*2-.11,M+k*2+.11,.13,.26,.18,3.53,gold);
    box(metal,M+k*.12-.025,M+k*.12+.025,.25,.32,1.05,2.08,0xe3cead);
    let s=M+k*3.09;
    box(stone,s-.43,s+.43,.68,1.49,.14,.84,0x72685d);
    box(equipment,s-.36,s+.36,.74,1.4,.84,1.38,0x6c874b);
    box(equipment,s-.22,s+.22,.83,1.3,1.38,1.66,0x738a55);
   }
   face(windows,M-1.94,M+1.94,.205,.17,3.5,0x445769,1.62);
   for(let m=-1;m<=1;m++)face(metal,M+m*1.01-.047,M+m*1.01+.047,.219,.17,3.51,0x9e845e);
   box(stone,M-2.21,M+2.21,-.01,2.39,0,.135,0xcfc4b4);
  }
  // A column of glazing. Dark spandrels are interrupted every fourth
  // floor by light cross-beams. The corner window wraps both elevations.
  function window(u,V,n,kind='normal'){
   const balcony=kind==='balcony',corner=kind==='corner',slit=kind==='slit';
   const col=corner?0x486076:balcony?0x434a50:0x4c5a65;
   box(metal,u,V,-.05,.049,base,roof,col);
   if(!slit){
    for(let k=1;k<n;k++){
     let t=u+(V-u)*k/n;
     box(metal,t-.028,t+.028,.075,.126,base,roof-.02,dark);
    }
   }
   for(let k=0;k<floors;k++){
    const y=base+k*h,Y=y+h,bot=y+(balcony?.081:corner?.27:slit?.96:.44);
    const high=Y-(balcony?.32:corner?.35:slit?.59:.42);
    const pick=tint(),shade=(.84+rnd()*.45)*(.78+.27*k/floors);
    if(slit)face(stone,u,V,.056,y,Y,finish);
    else if(!corner&&!balcony&&k%4===0)face(stone,u,V,.058,y-.25,y+.36,finish);
    const t=mul(pick,shade);
    for(let j=0;j<n;j++){
     let s=u+(V-u)*j/n+.052,e=u+(V-u)*(j+1)/n-.052;
     let curtains=rnd()<.18;
     face(windows,s,e,.071,bot,high,mul(t,.86+rnd()*.27),1.31);
     if(curtains)face(windows,s,e,.078,high-(.23+rnd()*.74)*(high-bot),high,mul(rnd()<.5?0xaaa79c:0xb3b4aa,.65+rnd()*.28),1.06);
    }
    if(!slit)face(metal,u,V,.086,y+1.04,y+1.096,0x303d48);
    if(corner)face(metal,u,V,.088,y+.165,y+.245,dark);
   }
  }
  function terraces(u,V,D,open){
   // Cast slab, inset bronze screen, dark handrail and individual pickets.
   window(u+.018,V-.018,3,'balcony');
   for(let j=0;j<floors;j++){
    const y=base+j*h,d=D-.064,t=y+1.065;
    box(stone,u,V,-.035,D,y-.197,y,0xe5dfcf,0xb8ab99);
    face(metal,u+.048,V-.048,d,y+.975,t,0x2d3539);
    face(metal,u+.048,V-.048,d,y+.093,y+.146,0x3c474c);
    const sideCol=mul(0x53626b,.72+rnd()*.28);
    for(const s of [u+.047,V-.047]){
     side(metal,s,.045,d+.017,t-.058,t+.011,0x293534);
     if(!open)side(metal,s,.085,.136,y,t,dark);
    }
    if(open||rnd()>.7){
     side(glass,u+.047,.065,d,y,t-.013,sideCol);
     side(glass,V-.047,.065,d,y,t-.013,sideCol);
    }
    const n=12,seg=(V-u-.11)/n;
    for(let f=0;f<=n;f++){
     const a=u+.055+f*seg;
     face(metal,a-.021,a+.021,d+.014,y+.026,t,0x323d42);
    }
    if(rnd()<.21){
     let a=rnd()>.5?u+.12:V-.91;
     face(glass,a,a+.79,d-.038,y+.12,t-.11,sideCol);
    }
    if((i*3+j*17+Math.floor(u))%13===1){
     let a=V-.67;
     box(equipment,a-.21,a+.21,.47,.89,y+.14,y+.41,0x6a6157);
     box(equipment,a-.21,a+.21,.47,.89,y+.41,y+.47,0xd4c0a1);
     box(equipment,a+.16,a+.21,.47,.89,y+.47,y+.88,0x937557);
     box(equipment,a-.91,a-.82,.63,.72,y,y+.53,0x504943);
     box(equipment,a-1.10,a-.63,.44,.91,y+.53,y+.59,0xb29c78);
    }
    if(rnd()<.13){
     let a=u+.15+rnd()*(V-u-.66);
     box(equipment,a,a+.42,.36,.78,y,y+.39,0x876b55);
     box(equipment,a+.02,a+.39,.38,.76,y+.39,y+.8,0x65834d);
    }
   }
  }
  function portal(u,V,D,beams){
   for(const a of beams)box(stone,a-.085,a+.085,-.019,D+.045,base-.18,roof+.025,ivory);
   box(stone,u,V,-.028,D+.067,roof-.24,roof-.024,ivory,stoneTop);
  }
  if(major){
   // Mirror along the common glazed corner of the two public elevations.
   const run=(a,c)=>i===0?[a*L,c*L]:[(1-c)*L,(1-a)*L];
   const bay=(a,c,D)=>terraces(...run(a,c),D,true);
   const band=(a,c,n,k)=>window(...run(a,c),n,k);
   const P=t=>i===0?t*L:(1-t)*L;
   band(.0,.139,3,'corner');
   bay(.147,.301,1.55);
   if(L>24){band(.306,.379,2);band(.414,.495,2)}
   else {band(.309,.389,1);band(.414,.491,1)}
   bay(.509,.656,1.66);bay(.661,.796,1.66);
   portal(...run(.51,.797),1.67,[P(.658)]);
   band(.85,.937,2);
   box(stone,...run(.805,.816),.015,.412,base-.23,top,ivory);
   box(stone,...run(.14,.81),.02,.68,roof-.047,roof+.19,ivory,stoneTop);
   box(metal,...run(0,.0023),.01,.102,base,roof,0x293d4d);
  }else if(atBay){
   const D=inset[i],both=i===7||i===2;
   let beams=[.10,L-.10];
   if(both){
    terraces(.184,L*.5-.078,D,false);terraces(L*.5+.078,L-.184,D,false);beams.push(L*.5)
   }else{
    const width=Math.min(4.32,L-.46);
    terraces((L-width)*.5,(L+width)*.5,D,false);
   }
   portal(.01,L-.01,D,beams);
   for(let p of beams)box(stone,p-.132,p+.132,-.068,.217,.16,base-.095,putty);
   box(stone,.013,L-.013,-.012,D,base-.34,base-.207,putty);
   box(stone,.002,L-.002,-.04,D,roof-.021,top-.02,i===7?putty:finish,stoneTop);
  }else if([16,17].includes(i)){
   // Courtyard side, asymmetric stair core with punched lights.
   const num=L>9?3:2;
   for(let k=0;k<num;k++){
    const a=L*(k+.5)/num,w=k%2?.61:.79;
    window(a-w,a+w,1,k===0?'normal':'slit')
   }
   box(stone,.064,.238,-.04,.184,base,roof+.27,putty)
  }else if(L>3.1){
   const num=L>6.05?2:1;
   for(let k=0;k<num;k++){
    const a=L*(k+.5)/num,w=Math.min(1.09,L/num*.34);
    window(a-w,a+w,w<.81?1:2)
   }
  }else if(L>2.51&&[10,20,22].includes(i))window(.48,L-.48,1,'slit');
 }
 // Rooftop in two wings: plant enclosure, ladder vents and fall protection.
 const centers=east?[[80,3,angles[1]-Math.PI/2],[69,-16,angles[0]]]:[[-17,11,angles[0]+Math.PI/2],[-13,29,angles[17]]];
 for(let j=0;j<2;j++){
  const [x,z,a]=centers[j],cs=Math.cos(a),sn=Math.sin(a);
  const plant=(u,v,w,d,y,Y,col)=>equipment.box(x+u*cs-v*sn,y,z+u*sn+v*cs,w,Y-y,d,col,a);
  const dim=j?6:9;
  plant(0,0,dim,4.53,roof,H-.37,0x998e80);
  plant(0,0,dim+.3,4.89,H-.37,H-.23,0xcbc8c0);
  for(let k=0;k<8;k++)plant(0,2.29,dim-.37,.15,roof+.22+.19*k,roof+.31+.19*k,0x666a6a);
  for(let k=-1;k<=1;k++){
   let c=dim*k/3;
   plant(c,-.11,1.37,1.71,H-.23,H-.087,0xa8a9a4);
   plant(c,-.11,1.14,1.38,H-.087,H-.056,0x485058);
   for(let m=-2;m<=2;m++)plant(c+m*.21,-.11,.039,1.33,H-.056,H-.023,0xb8b8b2)
  }
  if(j===0){
   // Ventilation ducts, access walk and guard at the service landing.
   plant(-.39,3.98,9.85,1.08,roof+.01,roof+.08,0xbfb9ad);
   for(let k=0;k<6;k++){
    plant(-5.28+k*1.95,4.52,.066,.066,roof,roof+1.07,0x787973);
    plant(-5.28+k*1.95,3.98,.039,1.04,roof+.08,roof+.101,0x5d5c58);
   }
   for(let y of [.5,1.06])plant(-.41,4.52,9.84,.086,roof+y-.04,roof+y+.02,0x878b84);
   plant(.45,-3.04,6.42,.63,roof+.13,roof+.52,0xcacbc6);
  }
  if(j===0)for(let k=-1;k<=1;k++){
   plant(k*2.35,-4.41,2.04,1.7,roof,roof+.94,0x979e9d);
   plant(k*2.35,-4.41,1.73,1.47,roof+.94,roof+.976,0x454d50);
   for(let m=-3;m<=3;m++)plant(k*2.35+m*.234,-4.41,.039,1.39,roof+.976,roof+1.016,0xbfc4c1)
  }
 }
 for(const [B,name,roughness,metalness] of [[stone,'Limestone frames and slabs',.79,.02],[windows,'Window wall and shutters',.28,.15],[glass,'Balcony end screens',.39,.14],[metal,'Railings and spandrels',.46,.21],[equipment,'Roof plant and terrace details',.69,.06]]){
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness});
  mat.name=b.name+' · '+name;group.add(B.mesh(mat,mat.name))
 }
 return group
}
