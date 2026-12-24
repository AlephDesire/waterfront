import * as T from 'three';
import {Batch,mul} from './geo.js';

// Savski park. Carriage axis from OSM way 838740198, annex and kiosk
// dimensions estimated from the venue photographs and the surrounding paths.
// The coffee counter is an interpretation around POI node 12539468344.
export function parkVenue(b){
 const group=new T.Group();group.name=b.name;
 const wagon=b.id==='w838740198',a=wagon?-.0265:.054,co=Math.cos(a),si=Math.sin(a);
 const [x0,z0]=wagon?[188.975,4.4]:b.xy;
 const at=(x,y,z)=>[x0+co*x-si*z,y,z0+si*x+co*z];
 const B=new Batch(),W=new Batch(),L=new Batch(),M=new Batch();
 const box=(x,y,z,w,h,d,c,batch=B)=>batch.box(...at(x,y,z),w,h,d,c,a);
 const iron=0x323838, brass=0xcb9b61, oak=0xa57048, cream=0xe6dbbc, sage=0x789181;
 function lathe(x,y,z,levels,c,m=B,n=12){
  const pt=([r,h],i)=>at(x+r*Math.cos(i*2*Math.PI/n),y+h,z+r*Math.sin(i*2*Math.PI/n));
  for(let j=1;j<levels.length;j++)for(let i=0;i<n;i++)
   m.quad(pt(levels[j-1],i),pt(levels[j],i),pt(levels[j],i+1),pt(levels[j-1],i+1),c);
  if(levels.at(-1)[0]>.005)m.top([Array.from({length:n},(_,i)=>{const [X,Y,Z]=pt(levels.at(-1),i);return [X,Z]})],y+levels.at(-1)[1],c)
 }
 if(wagon){
  // The preserved carriage, rounded roof, bogies and visible rails.
  for(const s of [-1,1]){
   box(.765*s,.06,0,.09,.13,27.7,iron,M);
   for(const z of [-10.65,-8.7,8.7,10.65]){
    let pt=(j,q)=>at(s*q,.59+.448*Math.cos(j*Math.PI/7),z+.448*Math.sin(j*Math.PI/7));
    for(let i=0;i<14;i++){
     M.quad(pt(i,.72),pt(i,.91),pt(i+1,.91),pt(i+1,.72),0x505150);
     M.quad(at(s*.918,.59,z),pt(i,.919),pt(i+1,.919),at(s*.917,.59,z),0x272927)
    }
    box(.96*s,.53,z,.126,.15,.18,0x95928c,M)
   }
  }
  for(let j=0;j<39;j++)box(0,.01,-13.75+j*.72,2.4,.066,.185,0x6a5246);
  box(0,.85,0,2.33,.27,26.75,0x343632,M);
  box(0,1.12,0,2.32,2.62,26.71,0x384437);
  for(const s of [-1,1]){
   box(1.164*s,1.68,0,.03,.046,26.6,brass,M);
   box(1.164*s,3.39,0,.03,.055,26.6,brass,M);
   for(let i=0;i<16;i++){
    const z=(i-7.5)*1.59;
    box(1.18*s,1.845,z,.045,1.373,1.22,0xbbaf8d,M);
    box(1.213*s,1.922,z,.026,1.216,1.089,i%2?0x4a6263:0x435c5d,M);
    box(1.231*s,2.82,z,.015,.045,1.1,iron,M);
   }
   box(0,1.13,s*13.367,1.13,2.41,.03,iron,M);
   box(0,1.99,s*13.395,.86,1.15,.025,0x6b7978,M)
  }
  const pt=(i,z)=>at(1.26*Math.sin(i*Math.PI/14),3.72+.52*Math.cos(i*Math.PI/14),z);
  for(let i=-7;i<7;i++){
   M.quad(pt(i,-13.48),pt(i,13.48),pt(i+1,13.48),pt(i+1,-13.48),0x586160);
   for(const z of [-13.48,13.48]){
    const x=j=>at(1.26*Math.sin(j*Math.PI/14),3.69,z);
    B.quad(x(i),pt(i,z),pt(i+1,z),x(i+1),0x39463d)
   }
  }
  // Glazed annexe. The pendant lamps, wood tables, upholstered seats and
  // black steel beams are visible through the side and upper panes.
  box(-3.2,0,0,4.17,.23,21.14,0x706758);
  for(let j=0;j<73;j++)box(-3.21,.23,(j-36)*.287,4.07,.035,.28,mul(oak,.83+(j%4)*.08));
  for(const s of [-1,1]){
   box(-3.18,3.47,10.5*s,4.16,.19,.15,iron,M);
   box(-3.18,.32,10.5*s,3.98,3.14,.033,0x98b2b6,W);
   box(-3.18,3.31,10.5*s,4.03,.026,.172,0xffd485,L)
  }
  for(let j=0;j<=12;j++){
   const z=(j-6)*1.75;
   box(-5.195,.25,z,.122,3.43,.107,iron,M);
   box(-3.18,3.55,z,4.13,.14,.088,iron,M);
   if(j===12)continue;
   box(-3.18,3.60,z+.875,3.98,.034,1.65,0xafbdc4,W);
   if(j!==5&&j!==6)box(-5.18,.38,z+.875,.031,3.10,1.647,0xaac6c7,W);
   box(-5.197,3.47,z+.875,.119,.21,1.75,iron,M);
   box(-5.26,3.356,z+.875,.14,.034,1.75,0xffb665,L)
  }
  for(const s of [-1,1]){
   box(-5.18,.265,6.11*s,.14,.16,8.7,iron,M);
   box(-5.19,1.1,6.11*s,.075,.067,8.7,iron,M);
   box(-5.6,.01,6.15*s,.6,.35,8.5,0x514839);
   for(let i=0;i<18;i++)box(-5.6,.35,(2.13+i*.477)*s,.593,.46+(i%3)*.035,.488,[0x395b2e,0x446639,0x46683a][i%3])
  }
  for(let j=0;j<10;j++){
   const z=(j-4.5)*2.01;
   box(-1.72,.27,z,1.02,.37,1.98,0x584737);
   box(-1.72,.64,z,1.01,.115,1.97,sage);
   box(-1.34,.73,z,.26,.671,1.959,0x7b9487);
   box(-2.528,.27,z,.115,.685,.115,iron,M);
   box(-2.53,.955,z,.834,.059,1.333,0xc0986d);
   for(const s of [-1,1]){
    box(-3.36,.655,z+.392*s,.527,.095,.493,0xd3c6ae);
    box(-3.6,.69,z+.392*s,.075,.511,.5,cream);
    for(const xx of [-3.53,-3.18])for(const dz of [-.17,.17])box(xx,.267,z+.392*s+dz,.036,.399,.036,oak);
    lathe(-2.51,1.016,z+.36*s,[[.114,0],[.145,.019]],cream);
    lathe(-2.73,1.018,z+.415*s,[[.038,0],[.042,.125]],0xaab8ad,M);
   }
   box(-2.55,3.047,z,.017,.527,.017,iron,M);
   lathe(-2.55,2.49,z,[[.17,0],[.31,.074],[.339,.321],[.244,.46],[.14,.58]],0xffbf57,L,16);
   for(let k=0;k<6;k++){
    const y=k*.084,r=[.2,.317,.333,.339,.339,.27][k];
    lathe(-2.55,2.49+y,z,[[r,0],[r,.024]],0xa36e34,B,16)
   }
  }
 }else{
  // Approximate freestanding takeaway counter. No invented outdoor seating.
  box(0,0,0,5.63,.127,3.11,iron);
  box(0,.12,0,5.53,2.794,3.0,0x344542,M);
  for(const s of [-1,1])for(let i=0;i<26;i++)
   box(s*2.788,.175,-1.45+i*.115,.08,2.64,.073,i%2?0xa5744e:0xbd8a61);
  box(0,1.024,-1.519,4.62,1.362,.093,0x1e2d2f,M);
  for(let i=0;i<11;i++){
   box(-2.14+i*.427,1.046,-1.571,.394,1.266,.019,i%2?0x43433a:0x4c4840,M);
   box(-2.14+i*.427,1.89,-1.604,.39,.028,.074,oak)
  }
  box(0,.989,-1.686,4.76,.086,.626,0xd3bc8a);
  for(let i=0;i<6;i++)lathe(-1.68+i*.126,1.08,-1.721,[[.037,0],[.053,.117],[.057,.128]],cream);
  box(.839,1.076,-1.652,.816,.39,.244,0xbcc4bd,M);
  box(.839,1.414,-1.663,.843,.045,.276,0x353933,M);
  for(let i=0;i<4;i++)lathe(.542+i*.18,1.462,-1.695,[[.051,0],[.056,.067]],cream);
  box(0,2.35,-1.799,4.8,.118,.98,0x344d46);
  box(0,2.325,-2.16,4.64,.024,.044,0xffdd9d,L);
  for(const s of [-1,1])box(s*2.576,.125,-1.545,.083,2.69,.13,0x151f20,M);
  box(0,2.884,0,5.911,.24,3.366,0x283733,M);
  box(0,3.124,0,5.89,.036,3.35,0x9ca49a)
 }
 for(const [name,batch,opt] of [['Interior',B,{}],['Steel',M,{metalness:.34,roughness:.43}],['Glass',W,{transparent:true,opacity:.29,depthWrite:false,roughness:.19}],['Lighting',L,{emissive:0xffae5c,emissiveIntensity:.62}]]){
  if(!batch.i.length)continue;
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.73,vertexColors:true,...opt});
  mat.name=b.name+' · '+name;
  const mesh=batch.mesh(mat,mat.name);if(batch===W||batch===L)mesh.castShadow=false;group.add(mesh)
 }
 return group
}
