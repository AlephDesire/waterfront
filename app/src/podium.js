import * as T from 'three';
import { Batch, mul, random } from './geo.js';

/**
 * BW Residences commercial podium, OSM way 528243518. Absolute metres, Y up.
 * Geometry references: Geberit View 2019, pp. 6–8 (built promenade elevations)
 * and the developer's 2018 opening photographs. The shop divisions, interior
 * shades, planting and pergola are interpretive. The three surveyed rooftop
 * amenity areas are built separately in grounds.js, on the 8.60 m deck.
 */
export function createPodium(b) {
  const group = new T.Group();
  group.name = 'BW Residences · riverfront galleries';
  const stone = new Batch(), trim = new Batch(), windows = new Batch();
  const balustrade = new Batch(), garden = new Batch(), lamps = new Batch();
  const rnd = random(528243518);
  const ring = b.foot[0], H = 8.6;
  const ivory=0xf5f2eb, frame=0x344146, metal=0x6e7c7c, zinc=0xb3bab5, oak=0xaa805b;

  // Direction-independent paver joints clipped to the concave surveyed roof.
  stone.top(b.foot,H,0xd1c9bc);
  for (let axis=0;axis<2;axis++) {
    for(let p=-404; p<0; p+=2.25) {
      const hits=[];
      ring.forEach((v,i)=>{
        const w=ring[(i+1)%ring.length];
        if ((v[axis]<=p)===(w[axis]<=p)) return;
        hits.push(v[1-axis]+(p-v[axis])*(w[1-axis]-v[1-axis])/(w[axis]-v[axis]));
      });
      hits.sort((a,b)=>a-b);
      for(let i=0;i<hits.length;i+=2){
        if(hits[i+1]-hits[i]<1.02)continue;
        const x=hits[i]+.49,z=hits[i+1]-.49;
        stone.strip(axis?[x,p]:[p,x],axis?[z,p]:[p,z],0,.029,H+.009,0,0xaaa79c);
      }
    }
  }
  // Chessboard paving in the neck of the shared terrace and a slatted shade.
  for(let col=0; col<11; col++)for(let row=0;row<8;row++){
    const x=-45.2+col*1.12,z=-319+row*1.12;
    stone.strip([x-.54,z],[x+.54,z],0,1.08,H+.017,0,(col+row)%2?0xa9aaa2:0xe9e5db);
  }
  function pergola(x,z,w,d,a) {
    const c=Math.cos(a),s=Math.sin(a);
    function beam(u,v,y,W,D,h,color){
      trim.box(x+u*c-v*s,y+H,z+v*c+u*s,W,h,D,color,a);
    }
    for(const k of [-1,1]){
      for(const j of [-1,1]){
        beam(k*(w/2-.17),j*(d/2-.17),0,.168,.168,2.52,oak);
        beam(k*(w/2-.17),j*(d/2-.17),0,.21,.21,.22,frame);
      }
      beam(0,k*(d/2-.17),2.52,w,.15,.23,oak);
      beam(k*(w/2-.17),0,2.52,.16,d,.23,oak);
      beam(0,k*(d/2-.18),.42,w-.68,.54,.145,0xb58d67);
      for(const j of [-1,1])beam(j*(w/2-.68),k*(d/2-.18),0,.16,.49,.42,frame);
    }
    for(let u=-w*.5;u<=w*.5;u+=.28)beam(u,0,2.75,.095,d+.34,.13,0xc39763);
  }
  pergola(-39.8,-315.55,7.88,4.23,0);

  // Small faceted olive crowns. No billboards or externally loaded materials.
  function crown(x,y,z,r,h) {
    const color=[0x658654,0x456944,0x6b8751,0x839c61,0x597c4f][Math.floor(rnd()*5)];
    const phase=rnd()*Math.PI, band=(scale,dy,angle)=>Array.from({length:7},(_,i)=>{
      const a=i*2*Math.PI/7+angle+phase,rr=scale*r*(.88+.20*rnd());
      return [x+rr*Math.cos(a),y+dy*h,z+rr*Math.sin(a)];
    });
    // A dark core carries a loose shell of leaves, so the outline is not a polyhedron.
    const layers=[band(.44,.06,0),band(.8,.42,.18),band(.46,.83,.29)];
    for(let i=0;i<7;i++){
      const j=(i+1)%7;
      for(let m=0;m<2;m++){
        const a=layers[m],c=layers[m+1];
        garden.quad(a[i],c[i],c[j],a[j],mul(color,(m?.62:.46)+rnd()*.1));
      }
    }
    garden.top([layers[2].map(([u,,v])=>[u,v])],y+.83*h,mul(color,.72));
    for(let i=0;i<44;i++){
      const t=(i+.5)/44,a=i*2.39996+phase,e=Math.sin(Math.PI*(.1+.84*t)),l=r*(.72+.3*rnd())*Math.pow(e,.62),k=.15+.1*rnd();
      const u=x+l*Math.cos(a),w=z+l*Math.sin(a),v=y+h*(.04+.92*t),b=a+1.2+rnd(),c=k*Math.cos(b),d=k*Math.sin(b),n=k*(.5+rnd()*.5);
      garden.quad([u-c,v-n*.5,w-d],[u+n*Math.cos(a)*.5,v-n,w+n*Math.sin(a)*.5],[u+c,v+n*.5,w+d],[u-n*Math.cos(a)*.3,v+n,w-n*Math.sin(a)*.3],mul(color,.72+.35*t+rnd()*.3));
    }
  }

  // The unexposed segments meet towers A (1–3) and B (6–7). They receive
  // only closure walls, without a second facade or an overlapping roof.
  const shared=new Set([1,2,3,6,7]);
  const entries={0:[.29],4:[.49],5:[.46],8:[.47],9:[.27,.72],10:[.46],11:[.26,.79],12:[.58]};
  const beds={0:[[.09,.22],[.30,.42]],5:[[.14,.36],[.57,.82]],
              9:[[.16,.27],[.51,.64],[.71,.86]],10:[[.13,.37],[.61,.8]],
              11:[[.08,.22],[.43,.54]],12:[[.13,.30],[.46,.60],[.74,.90]]};
  ring.forEach(([x,z],i)=>{
    const [X,Z]=ring[(i+1)%ring.length], L=Math.hypot(X-x,Z-z);
    const ux=(X-x)/L,uz=(Z-z)/L;
    const at=(u,d)=>[x+ux*u+uz*d,z+uz*u-ux*d];
    const v=(u,d,y)=>[x+ux*u+uz*d,y,z+uz*u-ux*d];
    const slab=(batch,a,c,d,w,y,h,color,top=color)=>{
      // Miter the facade returns where the northern corner tapers into A.
      if(i===4||i===8) a=Math.max(i===4?.155:.018,a);
      const first=batch.p.length;
      if(c>a)batch.strip(at(a,0),at(c,0),d,w,y,h,color,top);
      if(i===0&&c>L-1.1&&d<w/2){
        for(let j=first;j<batch.p.length;j+=3){
          const rx=batch.p[j]-x,rz=batch.p[j+2]-z;
          const excess=rx*ux+rz*uz-L-3.66*(rx*uz-rz*ux);
          if(excess>0){batch.p[j]-=ux*excess;batch.p[j+2]-=uz*excess}
        }
      }
    };
    const face=(batch,a,c,d,y,Y,color,upper=null)=>{
      batch.quad(v(a,d,y),v(a,d,Y),v(c,d,Y),v(c,d,y),color);
      if(upper)batch.c.splice(batch.c.length-9,6,...upper,...upper);
    };
    if(shared.has(i)){
      face(stone,.18,L-.18,-.04,-.15,H,0xb8b3a5);
      return;
    }
    const north=i===0, east=i===4||i===5;
    const bays=Math.max(3,Math.round(L/(north?2.16:2.4))), width=L/bays;
    const doors=entries[i].map(u=>Math.floor(bays*u));
    const ramp=north?Math.floor(bays*.60):-4;
    const glassTop=7.28, lintel=3.51;
    slab(stone,0,L,.01,.35,-.18,.34,0x6b6d68);
    slab(trim,0,L,.04,.32,glassTop,.14,frame);
    slab(stone,0,L,.045,.58,glassTop+.14,H-glassTop-.14,0xedece7,ivory);
    slab(trim,0,L,.11,.39,H-.082,.069,0xd6d9d4);
    slab(trim,0,L,.028,.088,lintel,.09,frame);
    slab(trim,0,L,.025,.11,.146,.069,frame);
    // Glass guard set just inboard of the white fascia.
    const end=north?L-.92:L-.19;
    slab(trim,.19,end,-.17,.145,H,.105,zinc);
    slab(trim,.19,end,-.17,.046,H+1.079,.036,metal);
    const n=Math.ceil(L/1.82);
    for(let k=0;k<n;k++){
      const a=.19+k*(end-.19)/n,c=.19+(k+1)*(end-.19)/n;
      face(balustrade,a+.013,c-.013,-.17,H+.092,H+1.08,0x84a8b2,mul(0xc9e1e2,1));
      slab(trim,a-.012,a+.012,-.17,.043,H+.065,1.03,0x90a5a9);
      face(trim,a,k===n-1?L:c,.342,glassTop+.16,H-.12,0xe6e5df);
      face(trim,a,a+.024,.348,glassTop+.16,H-.12,0xb4b8b2);
    }
    for(let k=0;k<bays;k++){
      const a=k*width,c=a+width,mid=(a+c)*.5;
      const isDoor=doors.includes(k), bronze=north||east;
      const shade=.88+rnd()*.23,shade2=.78+rnd()*.31;
      // Horizon and sky tones are baked into the glass. Reflections remain
      // visible when exporting without an environment map or WebGL shaders.
      const tone=bronze?0x78949a:0x9bbdca;
      const warm=(k+3*i)%9===0&&!north;
      const tint=warm?0x997d63:bronze?0x42555c:0x456672;
      const horizon=2.18+.22*Math.sin(k*.95);
      face(windows,a,c,0,.15,horizon,mul(0x243b45,shade2),mul(tint,shade2));
      face(windows,a,c,0,horizon,lintel+.05,mul(tint,shade2),mul(tone,shade*.73));
      face(windows,a,c,0,lintel+.05,6.9,mul(tone,shade*.67),mul(tone,shade));
      face(windows,a,c,0,6.9,glassTop,mul(tone,shade),mul(tone,shade*.77));
      slab(trim,a-.03,a+.03,.045,.105,.15,glassTop-.15,frame);
      slab(trim,a-.009,a+.009,.103,.015,.15,glassTop-.15,zinc);
      if(k===bays-1)slab(trim,c-.05,c,.046,.09,.15,glassTop-.15,frame);
      if(bronze){
        // Ventilated north wall and upper storey sun screens.
        slab(trim,a,c,.078,.20,3.55,.59,0x847667);
        for(let l=0;l<4;l++)face(trim,i===4&&k===0?.025:a,c,.182,3.61+.125*l,3.631+.125*l,0xab9b89);
        if(k%4<2||k===ramp+2){
          face(trim,a,c,.064,4.15,7.28,0x554f4b);
          for(let l=0;l<11;l++){
            const t=a+(l+.5)*width/11;
            slab(trim,t-.037,t+.037,.16,.184,4.14,3.14,(l%2?0x9b8c7c:0xa59789));
          }
        }
        if(k%4===0)slab(stone,k===0?.025:a-.13,k===0?.29:a+.13,.082,.28,.05,7.31,0xc9c3ba);
      }
      if(north && k>=ramp && k<ramp+3){
        face(trim,a,c,.123,.02,3.54,0x262b2c);
        if(k===ramp){
          slab(trim,a,a+3*width,.27,.25,3.07,.35,0x645b52);
          for(const j of [a+.24,a+3*width-.24]){
            slab(stone,j-.16,j+.16,.32,.36,0,3.2,0xdfdcd1);
            slab(trim,j-.07,j+.07,.66,.15,0,.87,0x545e5d);
          }
          slab(lamps,a+.66,a+3*width-.66,.347,.07,2.98,.061,0xffe6bc);
        }
      } else if(isDoor){
        // Paired shop doors with bronze pulls and a thin suspended canopy.
        const s=Math.min(1.05,width*.46);
        slab(trim,mid-s,mid+s,.13,.28,2.73,.14,frame);
        for(const j of [mid-s,mid,mid+s])slab(trim,j-.043,j+.043,.095,.15,.08,2.71,frame);
        for(const sign of [-1,1]){
          const j=mid+sign*.146;
          slab(trim,j-.023,j+.023,.245,.052,.77,1.14,0xd5b282);
          for(const y of [.83,1.83])slab(trim,j-.024,j+.024,.19,.12,y,.04,0xc6aa84);
        }
        slab(stone,mid-s-.29,mid+s+.29,.45,.89,.018,.099,0xc8beac);
        slab(trim,mid-s-.61,mid+s+.61,.73,1.49,3.28,.116,frame,0x627578);
        slab(lamps,mid-s-.4,mid+s+.4,1.43,.07,3.24,.037,0xffdeb0);
        // Paired clipped olive trees leave the middle free for circulation.
        if(!east&&i!==8)for(const sign of [-1,1]){
          const j=mid+sign*2.15,[u,vv]=at(j,1.04);
          slab(stone,j-.49,j+.49,1.04,.98,.009,.84,0x39464a,0x615342);
          slab(garden,j-.052,j+.052,1.04,.104,.83,1.15,0x745a42);
          crown(u,1.42,vv,.67,1.42);
          crown(u+.19,1.83,vv+.06,.57,1.29);
        }
      } else if(!bronze) {
        // Polished metal trim and occasional interior pendant silhouettes.
        if(k%3===1){
          face(trim,mid-.014,mid+.014,.013,2.93,3.53,0x42413c);
          face(lamps,mid-.19,mid+.19,.019,2.91,2.99,0xf5c985);
        }
        if(k%5===3)slab(trim,a,c,.076,.084,.79,.045,0x849b98);
      }
    }
    for(const [f,g] of beds[i]||[]) {
      const a=f*L,c=g*L;
      slab(stone,a,c,-1.02,1.08,H,.45,0xc8c0af,0xe7ded1);
      slab(garden,a+.11,c-.11,-1.02,.86,H+.451,.015,0x5d7145);
      const n=Math.floor((c-a)/.86);
      for(let j=0;j<n;j++){
        const [u,vv]=at(a+(c-a)*(j+.5)/n,-1.03);
        crown(u,H+.455,vv,.47+rnd()*.17,.57+rnd()*.55);
      }
    }
  });
  const add=(batch,name,roughness,metalness=0,extra={})=>{
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness,...extra});
    mat.name='BW podium · '+name;
    const mesh=batch.mesh(mat,name);
    if(extra.transparent)mesh.castShadow=false;
    group.add(mesh);
  };
  add(stone,'Limestone fascia and paved deck',.84);
  add(trim,'Anodized frames, screens and timber',.53,.14);
  add(windows,'Promenade curtain wall',.28,.16);
  add(balustrade,'Laminated roof glass',.17,.08,{transparent:true,opacity:.46,depthWrite:false});
  add(garden,'Perimeter planting',.92);
  add(lamps,'Doorway lighting',.47,0,{emissive:0xa36c36,emissiveIntensity:.23});
  return group;
}
