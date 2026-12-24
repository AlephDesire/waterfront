/**
 * Savski trg, 1884 station. Local X runs north along the long facade,
 * front looks down +Z. Survey basis OSM way 23653372 and node 8287534001.
 * Facade, ceiling heights and sculpture interpreted at district scale.
 */
import * as THREE from 'three';

export function createStation() {
  const result = new THREE.Group();
  result.name = 'Savski trg';
  const theta = Math.atan2(105.45, 60.71);
  const c = new THREE.Color();
  let positions = [], colors = [], yaw = 0, ox = 0, oz = 0;
  const frame = (x=0,z=0,a=0) => {yaw=a; ox=x; oz=z};
  function vertex(x,y,z) {
    positions.push(ox+x*Math.cos(yaw)+z*Math.sin(yaw), y, oz+z*Math.cos(yaw)-x*Math.sin(yaw));
    colors.push(c.r,c.g,c.b);
  }
  function triangle(col,a,b,d){
    c.set(col); vertex(...a);vertex(...b);vertex(...d);
  }
  function quad(col,a,b,d,e) {
    triangle(col,a,b,d);triangle(col,a,d,e);
  }
  function finish(name,x,z,roughness,metalness) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g,new THREE.MeshStandardMaterial({
      vertexColors:true,side:THREE.DoubleSide,roughness,metalness
    }));
    m.castShadow=m.receiveShadow=true;
    m.position.set(x,0,z);m.rotation.y=theta;
    m.name=name;
    result.add(m);
    positions=[];colors=[];
  }
  function box(col,x,y,z,w,h,d){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,n=z-d/2,f=z+d/2;
    quad(col,[l,b,f],[r,b,f],[r,t,f],[l,t,f]);
    quad(col,[r,b,n],[l,b,n],[l,t,n],[r,t,n]);
    quad(col,[r,b,f],[r,b,n],[r,t,n],[r,t,f]);
    quad(col,[l,b,n],[l,b,f],[l,t,f],[l,t,n]);
    quad(col,[l,t,f],[r,t,f],[r,t,n],[l,t,n]);
    quad(col,[l,b,n],[r,b,n],[r,b,f],[l,b,f]);
  }
  // Flat details are recessed glazing and stone courses.
  function panel(col,x,y,z,w,h){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
    quad(col,[l,b,z],[r,b,z],[r,t,z],[l,t,z]);
  }
  const sandstone=0xe0c49d, stucco=0xeed6aa, limestone=0xffecd0, ivory=0xfff0d7,
    base=0xb3a081, joints=0xb99f79, reveal=0x897761, glass=0x34414b, window=0x47535a,
    timber=0x58463a, zinc=0x637474, zinc2=0x758585, seams=0x516364;
  const pi = Math.PI;
  function arc(x,y,r,z,t) {return [x+r*Math.cos(t),y+r*Math.sin(t),z]}
  function arch(x,y,r,z,col,outer,width=.23,n=12){
    for(let i=0;i<n;i++){
      const a=i*pi/n,b=(i+1)*pi/n;
      triangle(col,[x,y,z],arc(x,y,r,z,a),arc(x,y,r,z,b));
      quad(outer,arc(x,y,r,z,a),arc(x,y,r+width,z,a),arc(x,y,r+width,z,b),arc(x,y,r,z,b));
    }
  }
  function opening(x, y, w, h, rounded, large=false, door=false){
    const r=w/2, body=h-(rounded?r:0), center=y+body/2;
    const edge=large ? .32 : .19;
    panel(reveal,x,center,.026,w+edge*2,body);
    panel(door?timber:glass,x,center,.04,w,body);
    panel(door?0x423930:window,x,center-.08,.05,w-.18,body-.30);
    if(rounded){
      arch(x,y+body,r,.069,glass,limestone,edge,large?18:8);
      box(ivory,x,y+body+r+edge/2,.15,large ? .44 : .26,edge*2,.24);
      if(large){
        for(let i=1;i<8;i++){
          const a=i*pi/8,aa=a+.045;
          triangle(base,[x,y+body,.10],arc(x,y+body,r,.10,a),arc(x,y+body,r,.10,aa));
        }
      }
    } else {
      box(ivory,x,y+body+.08,.14,w+edge*2.7,.19,.30);
      if(large)triangle(ivory,[x-r-edge,y+body+.16,.14],[x+r+edge,y+body+.16,.14],[x,y+body+.65,.14]);
    }
    for(const s of [-1,1]) {
      box(limestone,x+s*(r+edge/2),center,.105,edge,body,.20);
    }
    box(limestone,x,y-.02,.13,w+edge*3,.16,.34);
    panel(door?base:joints,x,center,.09,.072,body);
    panel(door?base:joints,x,y+body*(rounded ? .98 : .75),.092,w,.085);
    if(large || door){
      for(const s of [-1,1]) panel(base,x+s*w*.25,center,.09,.065,body);
      panel(base,x,center-.1,.092,w,.085);
    }
  }
  function pier(x,h,w=.73){
    box(limestone,x,h/2,.14,w,h,.32);
    for(const y of [.68,h-.40,5.63]){
      box(ivory,x,y,.21,w+.26,.33,.50);
      box(base,x,y-.23,.16,w+.14,.12,.43);
    }
  }
  function elevation(x1,x2,z,a,h,count,kind='wing',xOffset=0){
    const w=x2-x1;
    frame(xOffset+(x2+x1)/2,z,a);
    for(let i=0;i<8;i++) panel(joints,0,.91+i*.565,.012,w,.043);
    for(let i=0;i<count;i++){
      const x=w*((i+.5)/count-.5);
      const pav=kind==='pavilion', ctr=kind==='center', rear=kind==='back', bay=kind==='bay';
      const width=ctr?3.07:pav||bay?1.64:1.39;
      opening(x,ctr ? .27 : .84,width,ctr?5.0:4.08,ctr||bay||pav,ctr,ctr||rear&&i%4===0);
      opening(x,6.83,width,ctr?6.22:bay?4.77:3.72,ctr||bay,ctr||pav);
      if(!ctr && !bay) {
        panel(reveal,x,h-1.10,.09,.79,.53);
        panel(wingColor(i),x,h-1.10,.105,.63,.36);
      }
    }
    function wingColor(i){return i%3===0?glass:window}
    if(kind==='center'){
      for(let i=0;i<=count;i++) pier(w*(i/count-.5)*.945,h-.9,1.08);
      for(let i=0;i<=14;i++){
        box(limestone,(i-7)*.945,h+.31,.12,.30,.72,.24);
      }
      box(ivory,0,h+.76,.10,w,.24,.42);
      box(sandstone,0,h+.84,.32,4.90,1.40,.64);
      box(ivory,0,h+1.53,.32,5.10,.21,.76);
      triangle(ivory,[-2.55,h+1.64,.58],[2.55,h+1.64,.58],[0,h+2.55,.58]);
      arch(0,h+1.16,.85,.67,stucco,ivory,.23);
      box(limestone,0,h+1.35,.76,1.22,1.33,.18);
      for(let i=0;i<6;i++) box(joints,(i-2.5)*.159,h+1.33,.865,.057,.96,.08);
    } else {
      for(const s of [-1,1]) pier(s*(w/2-.31),h-.42,kind==='wing' ? .45 : .74);
    }
    for(let i=0;i<Math.floor(w/.69);i++)box(ivory,-w/2+.24+i*.69,h-.51,.12,.20,.27,.39);
    frame();
  }
  function hip(x1,x2,z1,z2,h,rise){
    const across=x2-x1>z2-z1;
    const cx=(x1+x2)/2,cz=(z1+z2)/2;
    const u=(across?x2-x1:z2-z1)/2+.36,v=(across?z2-z1:x2-x1)/2+.36;
    const p=Math.max(.65,u-v*.78);
    frame(cx,cz,across?0:pi/2);
    for(const s of [-1,1]){
      quad(s===1?zinc:zinc2,[-u,h,s*v],[u,h,s*v],[p,h+rise,0],[-p,h+rise,0]);
      triangle(zinc2,[s*u,h,v],[s*u,h,-v],[s*p,h+rise,0]);
      for(let i=-Math.floor(p/1.09);i<=Math.floor(p/1.09);i++){
        const a=i*1.09;
        quad(seams,[a,h+.027,s*v],[a+.044,h+.027,s*v],[a+.044,h+rise+.027,0],[a,h+rise+.027,0]);
      }
    }
    box(seams,0,h+rise,0,p*2+.16,.19,.24);
    frame();
  }
  function volume(x1,x2,z1,z2,h,rise,col=stucco){
    const w=x2-x1,d=z2-z1,x=(x1+x2)/2,z=(z1+z2)/2;
    box(col,x,h/2,z,w,h,d);
    for(const [color,y,dy,add] of [[base,.32,.64,.34],[limestone,.70,.14,.42],[limestone,5.58,.36,.38],[base,5.85,.14,.49],[ivory,6.12,.33,.72],[limestone,6.65,.18,.52],[sandstone,h-.54,.32,.30],[ivory,h-.25,.26,.88],[seams,h-.05,.14,1.11]]){
      box(color,x,y,z,w+add,dy,d+add);
    }
    hip(x1,x2,z1,z2,h,rise);
  }
  // Recessed connecting galleries and terminal pavilions.
  volume(-45.88,-15.15,-25.77,-11,12.58,2.38);
  volume(16.60,50.80,-25.77,-10.49,12.58,2.38);
  elevation(-45.88,-15.15,-11,0,12.58,11);
  elevation(16.60,50.80,-10.49,0,12.58,12);
  elevation(-45.88,-15.15,-25.77,pi,12.58,11,'back');
  elevation(16.60,50.80,-25.77,pi,12.58,12,'back');
  const side=(x,z1,z2,sign,h,count,kind)=>{
    // A perpendicular elevation uses a facade-relative offset.
    elevation(-(z2-z1)/2,(z2-z1)/2,(z2+z1)/2,sign*pi/2,h,count,kind,x);
  };
  volume(-66.75,-45.88,-18.66,-5.42,13.50,3.55,sandstone);
  volume(-64,-45.88,-25.77,-18.66,12.55,2.6);
  elevation(-66.75,-45.88,-5.42,0,13.50,5,'pavilion');
  side(-66.75,-18.66,-5.42,-1,13.50,3,'pavilion');
  side(-64,-25.77,-18.66,-1,12.55,2,'back');
  elevation(-64,-45.88,-25.77,pi,12.55,6,'back');
  volume(50.80,69.58,-17.64,-5.72,13.50,3.55,sandstone);
  volume(50.80,66.49,-25.77,-17.64,12.55,2.6);
  elevation(50.80,69.58,-5.72,0,13.50,5,'pavilion');
  side(69.58,-17.64,-5.72,1,13.50,3,'pavilion');
  side(66.49,-25.45,-17.64,1,12.55,2,'back');
  elevation(50.8,57.66,-25.77,pi,12.55,2,'back');
  // Return wing toward the old tracks.
  volume(57.66,71.72,-61.76,-25.45,12.82,2.90);
  side(71.72,-61.76,-25.45,1,12.82,11,'back');
  side(57.66,-61.76,-25.77,-1,12.82,11,'back');
  elevation(57.66,71.72,-61.76,pi,12.82,4,'back');
  // Gate hall, central screen and side bays.
  volume(-15.15,16.60,-25.77,-2.90,14.18,3.65,sandstone);
  volume(-7.3,8.13,-25.51,0,16.18,4.02,stucco);
  elevation(-15.15,-7.3,-2.90,0,14.18,2,'bay');
  elevation(8.13,16.60,-2.90,0,14.18,2,'bay');
  elevation(-7.30,8.13,0,0,16.18,3,'center');
  side(-15.15,-11,-2.90,-1,14.18,2,'bay');
  side(16.60,-10.49,-2.90,1,14.18,2,'bay');
  elevation(-15.15,16.60,-25.77,pi,14.18,8,'back');
  for(const x of [-14.45,-7,7.85,15.95]){
    const z=Math.abs(x)>8?-3.31:-.39, y=Math.abs(x)>8?14.18:16.18;
    box(limestone,x,y+.50,z,1.30,1,1.23);
    box(ivory,x,y+1,z,1.54,.20,1.45);
    box(sandstone,x,y+1.28,z,.83,.47,.86);
  }
  for(const [x,z,h] of [[-58,-13,17.1],[-38,-16.5,15.4],[-20,-20,15.65],[25,-16,15.2],[42,-20,15.2],[58,-12,17.1],[62,-39,16.5],[66,-53,16.5]]) {
    box(sandstone,x,h-1.5,z,1.04,3,1.33);
    box(limestone,x,h,z,1.30,.26,1.57);
    box(seams,x,h+.19,z,.87,.13,1.11);
  }
  finish('Stara železnička stanica • 1884',459.69,-271.09,.84,.025);

  // Bronze monument, 23.5 m from grade to the tip of the sword.
  const dark=0x35433b,bronze=0x526455,patina=0x6a7962,edge=0x99805b;
  function cast(col,geometry,x,y,z,sx=1,sy=1,sz=1,rot=0) {
    geometry.scale(sx,sy,sz);geometry.rotateZ(rot);
    const g=geometry.index?geometry.toNonIndexed():geometry;
    const p=g.attributes.position;
    c.set(col);
    for(let i=0;i<p.count;i++) vertex(x+p.getX(i),y+p.getY(i),z+p.getZ(i));
    geometry.dispose();g.dispose();
  }
  const orb=(col,x,y,z,a,b,d,rot=0)=>cast(col,new THREE.SphereGeometry(1,12,8),x,y,z,a,b,d,rot);
  const drum=(col,x,y,z,a,b,h,rot=0)=>cast(col,new THREE.CylinderGeometry(a,b,h,18),x,y,z,1,1,1,rot);
  drum(dark,0,.15,0,7.65,7.85,.30);
  drum(edge,0,.36,0,6.95,7.58,.14);
  drum(bronze,0,.45,0,6.89,6.95,.14);
  drum(dark,0,3.40,0,1.55,1.98,5.84);
  for(let i=0;i<4;i++){
    const a=pi*.25+i*pi*.5;
    frame(0,0,a);
    drum(bronze,0,1.74,4.59,1.09,1.33,2.55);
    cast(bronze,new THREE.SphereGeometry(1,12,7,.20,pi*.5-.27,.24,pi/2-.24),0,2.78,0,5.98,4.03,5.98);
    cast(edge,new THREE.TorusGeometry(5.96,.14,5,13,pi*.5-.27).rotateZ(.20).rotateX(pi/2),0,2.78,0);
  }
  frame();
  drum(patina,0,6.75,0,2.24,2.78,.53);
  drum(edge,0,7.10,0,2.24,2.34,.19);
  drum(dark,0,7.54,0,1.90,2.20,.76);
  // Layered drapery, shoulders, beard and cloak.
  orb(dark,-.77,8.05,.51,.64,.39,1.06);
  orb(dark,.75,8.06,.50,.65,.38,1.05);
  cast(bronze,new THREE.CylinderGeometry(1.46,2.05,5.51,20),0,10.95,0,1,1,.75);
  cast(dark,new THREE.CylinderGeometry(1.41,2.36,8.35,22),.05,12.07,-.67,1,1,.61);
  for(let i=0;i<14;i++){
    const a=i*pi/7;
    orb(i%2?bronze:patina,Math.cos(a)*1.69,10.87,Math.sin(a)*1.26,.24,2.61,.25,Math.cos(a)*.095);
  }
  cast(bronze,new THREE.CylinderGeometry(1.92,1.53,3.17,14),0,15.03,0,1,1,.68);
  drum(edge,0,13.54,0,1.59,1.59,.18);
  orb(bronze,0,16.43,0,2.15,.85,1.31);
  orb(edge,0,16.17,1.31,.27,.30,.11);
  drum(dark,0,17.27,0,.73,.77,1.40);
  orb(bronze,0,18.16,.04,.96,1.28,.94);
  orb(dark,0,18.53,-.23,1,1.04,.99);
  orb(patina,0,18.06,.92,.17,.37,.22);
  orb(dark,0,17.19,.86,.77,.94,.46);
  for(let i=-2;i<=2;i++)orb(bronze,i*.24,17.13+Math.abs(i)*.08,1.20-.08*Math.abs(i),.13,.77,.12);
  drum(bronze,-2.18,15.52,.05,.79,.68,2.73,-.51);
  orb(bronze,-2.83,14.43,.26,.80,.83,.79);
  orb(patina,-3.04,15.04,.96,.61,1.08,.56,.30);
  orb(bronze,-3.26,15.89,1.28,.52,.65,.56);
  drum(edge,-3.26,15.96,1.29,.135,.19,2.36);
  box(edge,-3.26,16.74,1.29,1.63,.18,.26);
  cast(patina,new THREE.CylinderGeometry(.035,.31,6.7,4),-3.26,20.15,1.29,1,1,.58);
  drum(bronze,2.01,15.39,.1,.79,.68,2.89,.37);
  orb(bronze,2.46,14.08,.39,.79,.85,.73);
  orb(patina,1.92,14.37,1.06,.61,1.07,.6,.81);
  orb(bronze,1.17,14.79,1.39,.56,.54,.56);
  drum(edge,1.16,14.87,1.61,.22,.21,2.21,.17);
  finish('Stefan Nemanja • 23.5 m',496.56,-257.81,.70,.26);
  return result;
}
