import * as THREE from 'three';

/**
 * Kula Beograd, original parametric approximation in district metres.
 * Footprint and alignment © OpenStreetMap contributors (ODbL), ways
 * 670824807, 933848543, 933848544. The hotel / residential plan change
 * follows Miljković et al., Building Materials and Structures 64 (2021),
 * doi:10.5937/GRMK2104269M, figs. 7, 15. Height and floor count per SOM.
 * Exterior references https://www.swagroup.com/projects/kula-belgrade/
 * https://www.marriott.com/en-us/hotels/begxr-the-st-regis-belgrade/photos/
 * Individual floor heights, colours, curtain wall and plant are illustrative.
 */
// The deck (deck.js) replaces everything above its floor while a visitor is up
// there. cut holds how much of each index belongs to the storeys below.
export const crown={ring:null,cut:null};
export function createKula() {
  const group = new THREE.Group();
  group.name = 'Kula Beograd';
  const C = Math.cos(30.86 * Math.PI / 180), S = Math.sin(30.86 * Math.PI / 180);
  const position = (u, h, v) => [-272.36 + C*u - S*v, h, 80.37 + S*u + C*v];
  const colors = new Map();
  function color(x) {
    if (typeof x !== 'number') return x;
    if (!colors.has(x)) colors.set(x, new THREE.Color(x).toArray());
    return colors.get(x);
  }
  function shade(x, scale) { return color(x).map(c => c * scale); }
  const batch = () => ({ xyz:[], rgb:[], indices:[] });
  const glass = batch(), metal = batch(), roofs = batch();
  function panel(batch, points, tint) {
    const p0 = batch.xyz.length / 3, rgb = color(tint);
    for (const point of points) {
      batch.xyz.push(...point); batch.rgb.push(...rgb);
    }
    batch.indices.push(p0, p0+1, p0+2);
    if (points.length === 4) batch.indices.push(p0, p0+2, p0+3);
  }
  // Ring coordinates run from the landward edge towards the south.
  const next = (ring, i) => ring[(i+1) % ring.length];
  const between = (a,b,f) => a.map((v,i) => v + (b[i]-v)*f);
  function wall(batch, bottom, top, tint) {
    for(let i=0; i<bottom.length; i++) {
      panel(batch, [bottom[i],top[i],next(top,i),next(bottom,i)],
        typeof tint === 'function' ? tint(i) : tint);
    }
  }
  function cap(ring, tint, up=true) {
    const path = ring.map(p => new THREE.Vector2(Math.fround(p[0]),Math.fround(p[2])));
    const triangles = THREE.ShapeUtils.triangulateShape(path, []);
    for (const [a,b,c] of triangles) {
      // Ignore zero-area ears along the sampled straight edges.
      const p=path[a], q=path[b], r=path[c];
      if(Math.abs((q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x))<1e-6)continue;
      panel(roofs, [ring[a], ring[up?c:b], ring[up?b:c]], tint);
    }
  }
  function box(u, v, w, d, y, h, side, topColor=side) {
    const corners = t => [[-1,-1],[1,-1],[1,1],[-1,1]]
      .map(([a,b]) => position(u+a*w/2,t,v+b*d/2));
    const a = corners(y), b = corners(y+h);
    wall(metal,a,b,side);
    panel(roofs, [b[0],b[3],b[2],b[1]],topColor);
    panel(roofs, a, shade(side,.64));
  }
  // Equal arc-length stations prevent curtain-wall panels bunching at the corners.
  function sample(outline, count) {
    const marks = [0];
    for(let i=0; i<outline.length; i++) {
      const [x,z]=outline[i], [u,v]=next(outline,i);
      marks.push(marks[i]+Math.hypot(u-x,v-z));
    }
    let i=0;
    return Array.from({length:count}, (_,j) => {
      const distance = marks[outline.length]*j/count;
      while(marks[i+1]<distance) i++;
      return between(outline[i],next(outline,i),(distance-marks[i])/(marks[i+1]-marks[i]));
    });
  }
  const n=96;
  function profile(a,b,p) {
    const power = x => Math.sign(x)*Math.abs(x)**(2/p);
    return sample(Array.from({length:512},(_,i) => {
      const angle=Math.PI*i/256;
      return [a*power(Math.cos(angle)),b*power(Math.sin(angle))];
    }),n);
  }
  const hotel = profile(14.20,20.80,3.55);
  const apartments = profile(19.45,15.25,3.50);
  // Long dimension follows the river at the hotel and crosses it at the top.
  // The actual transfer structure varies the axes rather than twisting a slab.
  function ring(y, offset=0) {
    const tt = Math.max(0, Math.min(1,(y-49.5)/28.0));
    const f = tt*tt*(3-2*tt);
    const bevel = y<=157.6 ? 0 : 5.35*(1-Math.sqrt(Math.max(0,1-((y-157.6)/6.7)**2)));
    return hotel.map((pt,i) => {
      const [x,z]=between(pt,apartments[i],f);
      return position(x*(1+(offset-bevel)/(14.20+5.25*f)),y,
                      z*(1+(offset-bevel)/(20.80-5.55*f)));
    });
  }
  // Stable variation of sky, neighboring structures and blinds by bay.
  function hash(i,j) {
    const s = Math.sin(i*42.61 + j*7.419)*13567.678;
    return s-Math.floor(s);
  }
  // Bake directional sky and water colours into each pane for portable GLB.
  // Canted glass in the transfer storeys faces either the river or sky.
  const blend=(a,b,t)=>between(color(a),color(b),t);
  const clip=x=>Math.min(1,Math.max(0,x));
  function tone(i,j,base) {
    const arc=i*Math.PI*2/n;
    const wave=arc+.028*Math.sin((j+3)*.51)+.015*Math.sin(i*1.41);
    const glint=(a,w)=>Math.exp(-(1-Math.cos(wave-a))*w);
    const sky=clip(.2+.021*j+.15*Math.sin(arc*4.1));
    const bend=Math.exp(-((j-13.6)**2)/10);
    const facing=1-.49*bend*Math.cos(arc*2);
    const silver=blend(base,0xacc5cf,.16*sky+.34*glint(3.75,38)+.26*glint(1,35));
    const room=hash(Math.floor((i+1)/2),j);
    const c=room<.095&&j<35?blend(silver,0xe3d6c1,.28):silver;
    const city=hash(Math.floor((i+5)/3),3)*16+3>j && i%33>7;
    const strength=.65+.23*Math.cos(4*wave+.75)+.32*sky+.58*glint(5.89,92)
      +.51*glint(2.61,55)+.35*glint(4.12,270)+.1*Math.sin(i*1.561);
    return shade(c,strength*facing*(city?.78:1)*(.87+hash(i,j)*.25));
  }
  function panes(a,b,base,level,light=.94) {
    for(let i=0;i<a.length;i++){
      const c=tone(i,level,base);
      const points=[a[i],b[i],next(b,i),next(a,i)];
      const start=glass.rgb.length;
      panel(glass,points,c);
      const f=hash(i+44,level);
      const crown=level>=40;
      const values=crown?[.94,1.05,1.07,.97]:[.72,light+.16*f,light+.20*f,.79];
      for(let k=0;k<12;k++)glass.rgb[start+k]*=values[Math.floor(k/3)];
    }
  }
  // Tubular rails and small metal profiles, in the local tower axes.
  function rail(start,end,r,c,b=metal,sides=5) {
    const a=new THREE.Vector3(...position(...start)),z=new THREE.Vector3(...position(...end));
    const d=z.clone().sub(a).normalize();
    const u=d.clone().cross(Math.abs(d.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1)).normalize();
    const v=d.clone().cross(u);
    const section=p=>Array.from({length:sides},(_,i)=>{
      const t=2*Math.PI*i/sides;
      return p.clone().addScaledVector(u,r*Math.cos(t)).addScaledVector(v,r*Math.sin(t)).toArray();
    });
    wall(b,section(a),section(z),c);
  }
  const warm=batch(),alloy=batch();
  function fins(a,b,frac,finish) {
    for(let i=0; i<a.length; i++) {
      const left = between(a[i],next(a,i),frac);
      const right = between(b[i],next(b,i),frac);
      panel(metal,[a[i],b[i],right,left],typeof finish==='function'?finish(i):finish);
    }
  }

  // Two-storey podium with the ballroom to the north. North and south ends
  // follow the two surveyed outlines, joined by the hotel's continuous eave.
  const outline=sample([
    [19.25,0],[18.8,13.8],[17.65,17.1],[16,18.55],[13.2,19.5],[7,20.45],
    [0,20.9],[-8.5,20.25],[-15,18.8],[-17.3,17.45],[-18.6,14.1],
    [-19.45,4],[-19.25,-8],[-18.4,-19],[-17.5,-21.5],[-14,-23],[-13.8,-28],
    [-17.2,-29.65],[-17.85,-31.8],[-17.45,-45.2],[-16.1,-54.5],
    [-14.5,-61.5],[-13.3,-63.5],[-11.3,-64.7],[-5,-65.7],
    [1,-66],[12,-65.1],[15.8,-63.7],[17.5,-60.6],[18.6,-55.9],[20.1,-42.4],
    [20.1,-33],[19.65,-30.3],[18.45,-28.6],[15,-26.4],[14.5,-23],
    [14.9,-19.45],[17.4,-17.6],[18.6,-13.6]
  ],168);
  const podium=(height,offset=0)=>outline.map(([u,v],i)=>{
    const p=outline[(i+outline.length-1)%outline.length],q=next(outline,i);
    const dx=q[0]-p[0],dz=q[1]-p[1],r=Math.hypot(dx,dz);
    return position(u+offset*dz/r,height,v-offset*dx/r);
  });
  // Ballroom, recessed lobby, bronze-tinted inner glazing and limestone fins.
  const skin=[0,.41,3.54,5.91,8.48,11.74];
  for(let l=0;l<skin.length-1;l++){
    wall(glass,podium(skin[l]),podium(skin[l+1]),i=>{
      const [x,z]=outline[i],lobby=x>0&&z<-12&&z>-39;
      const tint=lobby?[0x4c4940,0x8e816b,0x9a8b73,0xbbaa89,0x5d7979]:
        [0x424e4d,0x395657,0x4a696d,0x32565e,0x38545a];
      return shade(tint[l],(.56+.58*hash(i,6)+.17*Math.sin(i*.62))*(i%13===1?1.57:1));
    });
    wall(metal,podium(skin[l],.04),podium(skin[l]+(l===0?.37:.115),.04),l?0xa9aea3:0x958873);
  }
  const base=podium(0,.07),head=podium(11.79,.07);
  const finA=podium(0,.78),finB=podium(11.79,.78);
  const finC=podium(0,.28),finD=podium(11.79,.28);
  for(let i=0;i<outline.length;i++) {
    const [x,z]=outline[i],entry=x>0&&z<-14&&z>-40;
    const wide=!entry&&Math.abs(z+25.5)>4.4&&(i%2===0||z<-47||z>9);
    const a=base[i],b=head[i],c=wide?finB[i]:finD[i],d=wide?finA[i]:finC[i];
    const frac=wide?.175:.073;
    const e=between(c,next(wide?finB:finD,i),frac),f=between(d,next(wide?finA:finC,i),frac);
    const p=between(a,next(base,i),frac),q=between(b,next(head,i),frac);
    panel(metal,[a,b,c,d],wide?0xb7b9b1:0x887f71);
    panel(metal,[d,c,e,f],wide?0xeee8da:0xd9d3bd);
    panel(metal,[f,e,q,p],wide?0xc0c0b9:0x8e8878);
  }
  cap(podium(0),0x726857,false);
  // Shadow boxes under the spandrels, service doors towards the Sava,
  // and a second glazed layer framing the lobby at the recessed setback.
  for(const height of [3.18,7.99]){
    wall(glass,podium(height,.014),podium(height+.29,.014),
      i=>outline[i][0]>0?0x5f7374:0x263e43);
  }
  for(const z of [-27.1,-25.5,-23.9]){
    box(-13.89,z,.17,1.52,0,3.6,0x344c51);
    box(-14.01,z-.72,.13,.09,0,3.61,0xbcc9c4);
    box(-14.06,z+.51,.09,.07,1.02,1.18,0xdfd2ab);
  }
  box(-14.21,-25.5,1.3,5.2,3.57,.23,0xd3cfc5);
  for(const z of [-25.73,-24.39,-23.05,-21.71,-20.37]){
    box(15.09,z,.31,1.22,.13,4.87,0x67594b);
    box(15.28,z+.61,.19,.09,0,5.3,0xe2d2b2);
    box(15.27,z-.42,.14,.08,1.1,1.37,0xf5dfb8);
  }
  // Vents at the base of the tower, above the ballroom roof.
  wall(metal,ring(12.74,-.08),ring(13.13,-.08),0x50616a);
  for(let i=0;i<4;i++)wall(metal,ring(12.9+i*.091,.02),ring(12.946+i*.091,.02),0x95a4a8);
  // One uninterrupted elliptical eave over both volumes. The curved soffit
  // projects over the hotel entrance, with a tighter return to the riverside.
  const eave=sample([[24.4,0],[22.6,12.9],[20.7,17.6],[18.3,20.35],[13.6,22.26],
    [5.1,23.14],[-7,22.43],[-15.46,20.91],[-19.1,18.53],[-20.8,15.2],
    [-21.2,7],[-21.08,-11],[-20.81,-28],[-20.13,-46],[-18.88,-55.6],
    [-16.1,-62.33],[-12.28,-67],[-7.58,-69.84],[-1.42,-71.24],[5.41,-70.97],
    [11.77,-69.16],[17.56,-65.43],[21.5,-60.52],[23.97,-53.3],[25.4,-44.12],
    [26.28,-33.5],[26.53,-24.8],[26.05,-14.5],[24.4,0]].slice(0,-1),176);
  const trim=(height,k=1)=>eave.map(([u,v])=>position((u-2)*k+2,height,(v+24)*k-24));
  wall(metal,trim(11.45,.52),trim(11.45,.85),0xbaada0);
  cap(trim(11.45,.52),0xaca599,false);
  wall(metal,trim(11.45,.85),trim(11.83,.976),i=>i%3===0?0xcac1b1:0xe4ddce);
  wall(metal,trim(11.83,.976),trim(12.13),0xede8df);
  wall(metal,trim(12.13),trim(12.9),i=>i%6===0?0xdfdfda:0xe6e5df);
  wall(metal,trim(12.9),trim(13),0xfcf9f2);
  wall(metal,trim(13),trim(13,.88),i=>i%2===0?0xe0e2e1:0xdddfde);
  wall(metal,trim(13,.88),trim(12.84,.875),0x616d71);
  cap(trim(12.84,.875),0xadb8ba);
  wall(metal,trim(12.85,.871),trim(12.85,.86),0x53636a);
  for(let i=-16;i<=17;i++){
    // The seams stop short of the curved cap.
    const u=i*.95, reach=Math.sqrt(Math.max(0,1-(u/17.8)**2));
    const a=-52.2-13.4*reach,b=-18.7;
    panel(roofs,[position(u,12.875,a),position(u,12.875,b),position(u+.074,12.875,b),
      position(u+.074,12.875,a)],0x87989c);
  }
  for(let i=-2;i<=2;i++){
    const u=i*3.35,v=-68.6+.044*u*u;
    rail([u,13,v],[u,16.75,v-.27],.058,0xbac7c8);
  }
  // Ribbed parapet and vents on the ballroom's upper plant screen.
  box(1,-43.1,20.0,22.0,12.84,1.43,0xcacabe,0x909a9c);
  for(let i=-16;i<=16;i++) box(1,-43.1+i*.65,19.6,.24,14.27,.14,0xd1d7d4);
  box(1,-43.1,.4,21.5,14.4,.15,0xc0c6c6);
  for(let i=-7;i<=7;i++){
    box(i*1.16,-54.16,.11,.08,12.9,1.16,0x747c79);
    box(i*1.16,-32.04,.11,.08,12.9,1.16,0x747c79);
  }
  for(const z of [-38,-41,-44]){
    box(12.6,z,1.91,2.1,12.9,1,0x737e83,0xb0bec3);
    for(let j=-1;j<2;j++)box(12.6,z+j*.54,1.46,.29,13.9,.05,0x49575e);
  }
  // Curved porte-cochère and the smaller side door, as seen from Savska.
  function canopy(vc,inside,depth,width,h) {
    const curve=(q,t,y)=>position(inside+depth*t*(.24+.76*Math.sqrt(Math.max(0,1-q*q))),
                                  h+y+.24*t*t,vc+q*width);
    const n=38;
    for(let j=0;j<n;j++){
      const a=Math.sin((j/n-.5)*Math.PI),b=Math.sin(((j+1)/n-.5)*Math.PI);
      for(const [t0,t1] of [[0,.5],[.5,1]]) {
        panel(metal,[curve(a,t0,0),curve(a,t1,0),curve(b,t1,0),curve(b,t0,0)],j%2?0xc7c5b9:0xd6d2c8);
        panel(metal,[curve(a,t0,.25),curve(b,t0,.25),curve(b,t1,.25),curve(a,t1,.25)],j%2?0xcad1d2:0xcdd4d6);
      }
      if(j%2===1){
        const off=a+.012;
        panel(metal,[curve(a,0,.269),curve(off,0,.269),curve(off,.5,.269),curve(a,.5,.269)],0x78898c);
        panel(metal,[curve(a,.5,.269),curve(off,.5,.269),curve(off,1,.269),curve(a,1,.269)],0x78898c);
      }
      panel(metal,[curve(a,1,0),curve(a,1,.25),curve(b,1,.25),curve(b,1,0)],0xf2f1e8);
    }
    for(const sign of [-1,1]) {
      panel(metal,[curve(sign,0,0),curve(sign,0,.25),curve(sign,1,.25),curve(sign,1,0)],0xd6d3c7);
      rail([13.0,h+3.59,vc+sign*width*.43],[inside+depth*.74,h+.28,vc+sign*width*.49],.094,0xd7d9d4);
      rail([inside+depth*.74,h+.28,vc+sign*width*.49],[inside+depth*.74,h+.58,vc+sign*width*.49],.14,0x9dacab);
    }
  }
  canopy(-29.5,13.8,15.1,13.1,5.62);
  canopy(-7.3,18.1,5,4.2,4.38);
  for(let i=-5;i<=5;i++){
    const u=22.11+.42*(1-Math.abs(i)/5);
    rail([u,5.661,-29.5+i*1.72],[u+.27,5.661,-29.5+i*1.72],.096,0xffe6b9,warm,6);
  }
  // Brass-framed vestibule with revolving doors and tapered jambs.
  function door(u,v,r,y){
    const row=(t,d)=>Array.from({length:24},(_,i)=>position(u+d*Math.cos(i*Math.PI/12),t,v+d*Math.sin(i*Math.PI/12)));
    wall(glass,row(0,r),row(y-.44,r),i=>i%4?0x354849:0x768a89);
    wall(metal,row(y-.44,r+.1),row(y,r+.1),0xb6ab91);
    cap(row(y,r+.1),0xb8b09f);
    fins(row(.05,r+.045),row(y-.44,r+.045),.092,0xd9cbaa);
    wall(metal,row(0,r+.12),row(.11,r+.12),0x897d6a);
    for(let i=0;i<2;i++)wall(metal,row(y-.49+i*.48,r+.11),row(y-.44+i*.48,r+.11),0xf5ddaf);
    for(const sign of [-1,1]){
      box(u+r*.93,v+sign*r*.39,.11,.08,.2,y-.68,0xccc6a9);
      box(u+r*.99,v+sign*r*.31,.11,.065,.98,1.32,0xc0ad8e);
    }
  }
  door(19.2,-29.3,2.1,4.32);door(19.1,-7.3,1.46,3.75);
  for(const z of [-26.2,-32.4]){
    box(19.4,z,1.05,.37,0,5.65,0xaaa282);
    box(19.84,z,.3,.43,0,5.6,0xe2ceb2);
  }
  // The hotel name is built from metal strokes so it survives mesh export.
  rail([28.1,6.1,-33.5],[28.1,6.1,-25.53],.069,0x807d72);
  rail([28.15,6.25,-27.52],[28.15,6.25,-27.66],.086,0xfffcf0,warm);
  const glyphs={
    S:[[.95,1,.13,1],[.13,1,.04,.55],[.04,.55,.92,.44],[.92,.44,.88,0],[.88,0,0,0]],
    T:[[0,1,1,1],[.5,1,.5,0],[.3,0,.7,0]],
    R:[[.08,0,.08,1],[.08,1,.8,1],[.8,1,.92,.55],[.92,.55,.08,.51],[.44,.52,.97,0]],
    E:[[.04,0,.04,1],[.04,1,.92,1],[.04,.52,.79,.52],[.04,0,.96,0]],
    G:[[1,.97,.18,.97],[.18,.97,.02,.69],[.02,.69,.02,.26],[.02,.26,.18,.02],[.18,.02,.94,.02],[.94,.02,.94,.48],[.94,.48,.57,.48]],
    I:[[.5,0,.5,1],[.22,0,.78,0],[.22,1,.78,1]]
  };
  [...'ST REGIS'].forEach((letter,j)=>{
    if(!glyphs[letter])return;
    const coord=(x,y)=>[28.15,6.1+y*1.02,-29.5+3.52-j*.92-x*.71];
    for(const [a,b,c,d] of glyphs[letter]) rail(coord(a,b),coord(c,d),.076,0xfffcf0,warm);
  });
  // The actual water feature and kerb are part of the ground layer. Model
  // its stainless inner lip and two opposing fans in the hotel assembly.
  const bowl=(height,q=1)=>Array.from({length:64},(_,i)=>{
    const a=2*Math.PI*i/64;
    return position(35.84+q*4.91*Math.cos(a),height,-30.36+q*11.37*Math.sin(a));
  });
  wall(alloy,bowl(.15),bowl(.92),i=>i%5===0?0xcad3cf:0x9ca8a9);
  wall(alloy,bowl(.92),bowl(.92,.958),0xd9dfd9);
  wall(alloy,bowl(.92,.958),bowl(.8,.958),0x6a807f);
  cap(bowl(.8,.958),0x24595b);
  for(const s of [-1,1]) {
    const strand=(t,r)=>{
      const a=t*Math.PI;
      const sweep=Math.sin(a);
      return [35.8+3.24*Math.cos(a)+sweep*r*2.15*Math.sin(2*a),
              .82+sweep*(2.76+1.53*Math.sin(2*a)+r*1.12*Math.cos(2*a)),
              -30.36+s*(4.15+1.05*Math.cos(a)+3.5*Math.sin(2*a)+sweep*r*1.8)];
    };
    for(let i=0;i<14;i++){
      const radius=i/6.5-1, col=i%3?0xe0e7e8:0xb4c6cc;
      for(let j=0;j<28;j++)rail(strand(j/28,radius),strand((j+1)/28,radius),.046,col,alloy,4);
    }
    for(const z of [-38.4,-34.2,-30.36,-26.52,-22.3]){
      const x=35.84+s*3.1*Math.sqrt(1-((z+30.36)/11.37)**2);
      rail([x,.81,z],[x+.21,.81,z],.081,0xace2e0,warm);
    }
  }
  // Slim contrasting stone inlays in the private circular drop-off court.
  const driveway=(r,y)=>Array.from({length:72},(_,i)=>{
    const a=2*Math.PI*i/72;
    return position(35.6+10.9*r*Math.cos(a),y,-30.36+17.7*r*Math.sin(a));
  });
  wall(roofs,driveway(1,.039),driveway(.979,.039),0xe2dfd1);
  wall(roofs,driveway(.979,.039),driveway(.663,.039),0x898c88);
  cap(driveway(.663,.039),0x8b8d89);
  const paving=(a,b,c)=>{
    const x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z),dx=.18*z/l,dz=-.18*x/l;
    const project=(p,s)=>position(p[0]+s*dx,.068,p[1]+s*dz);
    panel(roofs,[project(a,1),project(b,1),project(b,-1),project(a,-1)],c);
  };
  for(let i=0;i<8;i++){
    const v=-42+3.1*i;
    paving([24.93+.022*(v+30)**2,v],[30,v+3.1],0xd0cbbd);
    paving([24.93+.022*(v+33.1)**2,v+3.1],[30,v],0xe9e3d5);
  }
  for(let i=0;i<6;i++) {
    const v=-39+3*i;
    paving([41.5,v],[45.16,v+1.5],0xd3cfc2);
    paving([45.16,v+1.5],[41.5,v+3],0xd3cfc2);
  }

  // Hotel, transfer storeys, apartments, restaurant and observation level.
  const slabs = [13,...Array.from({length:10},(_,i)=>16.5+3.5*i),53,
    ...Array.from({length:24},(_,i)=>56.5+3.5*i),142.3,148.2];
  for(let j=0;j<slabs.length-1;j++) {
    const y=slabs[j], top=slabs[j+1];
    const service=j===10, deck=j>=35, lower=j<10, transfer=j>=10&&j<=17;
    const seam = service ? .45 : deck ? .46 : .68;
    const base=service?0x385158:deck?0x35657a:lower?0x527777:transfer?0x668389:0x527886;
    const r0=ring(y),r1=ring(y+seam),r2=ring(top),r3=ring(y+.103);
    const brass=(i)=>shade(0xd0d8d8,.95+.16*Math.cos(i*.22)+.04*Math.sin(i*.72));
    wall(metal,r0,r3,0x657980);
    wall(metal,r3,r1,i=>deck||(!lower&&i%3===0)?0x8ca1a7:brass(i));
    panes(r1,r2,base,j,deck?1.09:1);
    // Aluminium face with a physical return and a dark gasket. Continuous ribs
    // are especially visible at the seven transfer floors and at the club.
    const rib=service?.089:deck?.096:lower?.091:.075;
    const a=ring(y,.142),b=ring(top,.142);
    fins(a,b,rib,i=>i%3?0xb7c7ce:0xe6e5de);
    for(let i=0;i<n;i++) {
      panel(metal,[r0[i],r2[i],b[i],a[i]],i%3?0x465964:0x758790);
      if(i%3===0){
        const edge=(row,f)=>between(row[i],next(row,i),f);
        panel(metal,[edge(a,rib),edge(b,rib),edge(r2,rib),edge(r0,rib)],0x80969b);
      }
    }
    wall(metal,ring(y+seam,.038),ring(y+seam+.088,.038),0x30444f);
    if(service||deck||j===0||j===9){
      wall(metal,ring(top-1.42,.09),ring(top-1.31,.09),0xa2b4be);
      wall(metal,ring(top-.28,.12),ring(top-.19,.12),0xabbec3);
    }
    // Operable side-lights and occasional partly drawn shades.
    if(!service&&!deck)for(let i=0;i<n;i++){
      const frame=hash(i+1,Math.floor(j/3))<.21,curtain=hash(i+3,j+7)<.09;
      if(!frame&&!curtain)continue;
      const p=(u,v)=>{
        const pa=between(r1[i],next(r1,i),u),pb=between(r2[i],next(r2,i),u);
        const q=between(pa,pb,v);
        return [q[0]+.003*(q[0]+272.36),q[1],q[2]+.003*(q[2]-80.37)];
      };
      if(frame){
        panel(metal,[p(.63,.03),p(.63,.974),p(.707,.974),p(.707,.03)],0x9aafb1);
        panel(metal,[p(.63,.94),p(.63,.98),p(.998,.98),p(.998,.94)],0xe1e1dc);
      }else{
        const v=.39+.46*hash(j,i);
        panel(glass,[p(.1,v),p(.1,.98),p(.984,.98),p(.984,v)],shade(0xc8c6b7,.61+.23*hash(j,i+2)));
      }
    }
  }
  // Rounded glass parapet, with finer horizontal and vertical joints.
  const parapet=[148.2,150.05,151.9,153.8,155.7,157.6,158.95,160.25,161.38,
                 162.33,163.17,163.78,164.12,164.3];
  for(let j=0; j<parapet.length-1; j++) {
    const y=parapet[j],h=parapet[j+1];
    if(y===153.8)crown.cut={'Kula · glazing':glass.indices.length,'Kula · curtain wall and trim':metal.indices.length,'Kula · roofs and services':roofs.indices.length};
    panes(ring(y),ring(h),0x6a91a4,j+40,1.26);
    wall(metal,ring(y,.05),ring(y+Math.min(.079,.4*(h-y)),.05),0x92a9b3);
    fins(ring(y,.082),ring(h,.082),.064,0xc1cfd4);
  }
  cap(ring(164.28),0x829196);
  wall(metal,ring(164.3),ring(164.3,-.38),0xe1e5e3);
  // Recessed services and roof access equipment.
  box(0,0,13.2,7.2,164.28,1.75,0x929e9f,0xbfc6c4);
  for(const s of [-1,1]) {
    box(s*8.15,0,2.7,6,164.28,1.4,0x748688,0x99a6a8);
    for(let j=-2;j<=2;j++) box(s*8.15,j*1.14,2.28,.6,165.68,.09,0x5f7274);
    for(const t of [-1,1]) {
      box(s*7,t*4.5,1.4,1.5,164.28,3.14,0xb0bec3,0xdbded8);
      box(s*9.5,t*4.5,5.7,.74,166.78,.65,0xacb9bc,0xd2d8d6);
      box(s*12.1,t*4.5,1.06,1.17,165.48,2.52,0xcbd6d6,0xe4ebe8);
    }
  }
  // Crown maintenance rails, louvred penthouse and screened mechanical units.
  for(let level=0;level<2;level++){
    const y=164.57+level*.53;
    wall(metal,ring(164.3,-1.7).map(p=>[p[0],y,p[2]]),ring(164.3,-1.7).map(p=>[p[0],y+.061,p[2]]),0xc7d2d3);
  }
  const railLine=ring(164.3,-1.7);
  for(let i=0;i<n;i+=4){
    const p=railLine[i],q=next(railLine,i);
    panel(metal,[p,[p[0],165.16,p[2]],between([p[0],165.16,p[2]],[q[0],165.16,q[2]],.13),between(p,q,.13)],0xd6dddd);
  }
  for(let k=0;k<6;k++)for(const s of [-1,1]){
    box(0,s*3.69,13.21,.16,164.4+.271*k,.11,0x516676,0x839295);
  }
  for(let k=-2;k<3;k++){
    box(k*2.36,0,2.14,5.51,166.04,.18,0x74848b,0x82949a);
    for(let j=-3;j<4;j++)box(k*2.36,j*.71,2.02,.224,166.22,.11,0xbed0d2);
  }
  for(const s of [-1,1])for(const t of [-1,1]){
    rail([s*7,165.32,t*4.5],[s*11.36,166.78,t*4.5],.135,0xa0b1b8);
    box(s*12.67,t*4.5,.1,.76,165.78,1.53,0x5b6d74);
  }
  function mesh(batch,name,roughness,metalness) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(batch.xyz,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(batch.rgb,3));
    geo.setIndex(batch.indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const material = new THREE.MeshStandardMaterial({
      vertexColors:true, roughness,metalness,side:THREE.DoubleSide
    });
    material.name=name;
    const object=new THREE.Mesh(geo,material);
    object.name=name;
    object.castShadow=object.receiveShadow=true;
    group.add(object);
  }
  crown.ring=ring;
  mesh(glass,'Kula · glazing',.19,.09);
  mesh(alloy,'Kula · stainless steel',.24,.26);
  mesh(warm,'Kula · opal letters and lights',.42,.06);
  group.children.at(-1).material.emissive.setHex(0x9c927a);
  mesh(metal,'Kula · curtain wall and trim',.40,.17);
  mesh(roofs,'Kula · roofs and services',.71,.05);
  return group;
}
