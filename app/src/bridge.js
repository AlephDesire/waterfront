import * as THREE from 'three';

/**
 * Historical layer — Stari savski most before its removal.
 * OSM tram axes 145575861 and 390600954, averaged at either abutment.
 * Seven longitudinal spans per CIP, Environmental Impact Assessment Study
 * for the new bridge, §2.1 / §3. Heights, steel profiles, colour and details
 * are visual estimates. The end aprons close the gap to the OSM centreline.
 * Local map coordinates in metres, Y up. Water surface at -2.2 m.
 */
export function createBridge() {
  const x0 = -363.63, z0 = -575.545, x1 = 38.725, z1 = -525.55;
  const half = Math.hypot(x1-x0,z1-z0)/2;
  const group = new THREE.Group();
  group.name = 'Stari savski most • pre-2025';
  group.userData = { historical:true, span_m:106.2, osm:['way/145575861','way/390600954'] };

  // Batch repeated structural profiles into one indexed buffer per finish.
  const transform = new THREE.Matrix4().makeRotationY(-Math.atan2(z1-z0,x1-x0));
  transform.setPosition((x0+x1)/2,0,(z0+z1)/2);
  const cube = new THREE.BoxGeometry(1,1,1);
  const cubePos = cube.getAttribute('position'), cubeIndex = cube.index.array;
  const basis = new THREE.Matrix4(), local = new THREE.Matrix4();
  const axis = new THREE.Vector3(1,0,0), q = new THREE.Quaternion();
  const s = new THREE.Vector3(), middle = new THREE.Vector3(), tmp = new THREE.Vector3();
  const batches = new Map(), colours = new Map();
  function profile(kind, colour, a, b, depth, width) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const along = end.clone().sub(start), len = along.length();
    if (len < 0.0001) return;
    if (!batches.has(kind)) batches.set(kind,{pos:[],col:[],idx:[]});
    const {pos,col,idx} = batches.get(kind);
    if (!colours.has(colour)) colours.set(colour, new THREE.Color(colour));
    const tint = colours.get(colour), offset=pos.length/3;
    q.setFromUnitVectors(axis,along.normalize());
    middle.addVectors(start,end).multiplyScalar(0.5);
    local.compose(middle,q,s.set(len,depth,width));
    basis.multiplyMatrices(transform,local);
    for(let i=0;i<cubePos.count;i++) {
      tmp.fromBufferAttribute(cubePos,i).applyMatrix4(basis);
      pos.push(tmp.x,tmp.y,tmp.z);
      col.push(tint.r,tint.g,tint.b);
    }
    for (const id of cubeIndex) idx.push(id+offset);
  }
  const pier = (c,x,y,z,w,h,d)=>profile('Masonry',c,[x-w/2,y,z],[x+w/2,y,z],h,d);
  const steel = (c,a,b,w,d=w)=>profile('Steelwork',c,a,b,w,d);
  const details = (c,a,b,w,d=w)=>profile('Fittings',c,a,b,w,d);
  const jade=0x428b70, light=0x68a587, green=0x276653, deep=0x254c47;
  const zinc=0x909a98, nickel=0xb9c5c6, charcoal=0x36433f;
  const halfSpan=53.1, crest=9.6, side=[-1,1];
  const deck=x=>crest-(crest-0.18)*Math.max(0,Math.abs(x)-halfSpan)/(half-halfSpan);
  const arch=x=>crest+0.38+16.45*(1-(x/halfSpan)**2);
  const cuts=[-half,-159.3,-106.2,-halfSpan,halfSpan,106.2,159.3,half];
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1], b=cuts[i];
    const strip=(kind,c,z,y,h,w)=>profile(kind,c,[a,deck(a)+y,z],[b,deck(b)+y,z],h,w);
    strip('Masonry',0x90958b,0,-0.33,0.6,10.96);
    strip('Masonry',0x525b60,0,-0.04,0.08,7.23);
    strip('Fittings',0xe8e5d6,0,0.012,0.018,0.086);
    for (const sideSign of side) {
      strip('Masonry',0xb7b5a9,4.61*sideSign,0.039,0.142,1.76);
      strip('Steelwork',deep,3.54*sideSign,-1.03,1.56,0.36);
      strip('Steelwork',green,3.54*sideSign,-1.79,0.13,0.74);
      strip('Steelwork',jade,5.45*sideSign,-0.27,0.68,0.17);
      strip('Steelwork',light,5.45*sideSign,0.08,0.084,0.22);
      // The tram ran on a metre gauge in both traffic lanes.
      for (const offset of [-0.5,0.5]) {
        const rail=1.66*sideSign+offset;
        strip('Fittings',charcoal,rail,0.012,0.022,0.19);
        strip('Fittings',nickel,rail,0.029,0.02,0.085);
      }
      for(const height of [0.55,1.17]) strip('Fittings',green,5.41*sideSign,height,0.09,0.08);
      strip('Fittings',0x222c30,1.66*sideSign,5.75,0.039,0.039);
      strip('Fittings',0x394846,1.66*sideSign,6.20,0.033,0.033);
    }
    const panels=Math.round((b-a)/3);
    for(let j=0;j<panels;j++){
      const x=a+(b-a)*j/panels, h=deck(x);
      for(const sign of side){
        const z=5.41*sign;
        details(jade,[x,h+0.1,z],[x,h+1.22,z],0.083,0.083);
      }
      if(!(j%2))steel(green,[x,h-0.76,-5.18],[x,h-0.76,5.18],0.36,0.37);
    }
  }

  for (const x of cuts.slice(1,-1)) {
    const main=Math.abs(x)===halfSpan;
    const h=deck(x)-2.09, foot=-2.72;
    const w=main?4.7:3.65;
    pier(0x747a73,x,-1.77,0,w+0.8,1.88,12.25);
    pier(0xa19787,x,(h+foot)/2,0,w,h-foot,11.38);
    pier(0xb5b0a2,x,h-0.36,0,w+0.57,0.72,12.08);
    for(const sign of side){
      const z=3.54*sign;
      steel(deep,[x-0.88,h+0.12,z],[x+0.88,h+0.12,z],0.35,1.12);
      pier(0x817f75,x,-0.77,sign*5.77,w,0.46,0.2);
    }
  }

  // Ribbed twin steel arches with vertical hangers, upper portal frames
  // and diagonal lateral bracing over the contact wires.
  const panels=20, dx=2*halfSpan/panels;
  for(const sign of side) {
    const z=sign*3.955;
    steel(green,[-halfSpan,crest+0.39,z],[halfSpan,crest+0.39,z],1.22,0.49);
    steel(light,[-halfSpan,crest+1.01,z],[halfSpan,crest+1.01,z],0.12,0.62);
    for(let i=0;i<=panels;i++){
      const x=(i-panels/2)*dx, h=arch(x);
      if(i<panels) {
        const b=x+dx, y=arch(b);
        steel(jade,[x-0.055,h,z],[b+0.055,y,z],1.30,0.58);
        steel(light,[x-0.055,h+0.633,z],[b+0.055,y+0.633,z],0.13,0.80);
        steel(green,[x-0.055,h-0.633,z],[b+0.055,y-0.633,z],0.13,0.80);
      }
      steel(green,[x,h-0.64,z],[x,h+0.64,z],0.11,0.70);
      if(i>0 && i<panels){
        steel(jade,[x,crest+0.51,z],[x,h-0.32,z],0.22,0.235);
        steel(light,[x,crest+0.51,z],[x,crest+1.48,z],0.39,0.34);
      }
      if (i>=3 && i<=panels-3) {
        if (sign>0) steel(jade,[x,h,-3.96],[x,h,3.96],0.5,0.36);
        if (i<panels-3) steel(green,[x,h+0.08*sign,z],[x+dx,arch(x+dx)+0.08*sign,-z],0.145,0.155);
      }
    }
  }

  // The posts support both the tram catenary and narrow street lamps.
  for(let i=-6;i<=6;i++) {
    const x=i*31.7, h=deck(x);
    for (const sign of side) {
      const z=sign*4.44;
      details(zinc,[x,h+0.1,z],[x,h+7.86,z],0.148);
      details(zinc,[x,h+7.77,z],[x,h+8.28,z*0.68],0.104);
      details(0xfaf2d4,[x-0.47,h+8.28,z*0.68],[x+0.47,h+8.28,z*0.68],0.15,0.33);
      details(charcoal,[x,h+5.73,1.66*sign],[x,h+6.53,1.66*sign],0.065);
    }
    details(charcoal,[x,h+6.5,-4.43],[x,h+6.5,4.43],0.064);
  }
  cube.dispose();
  for(const [name, {pos,col,idx}] of batches){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    geometry.setIndex(idx);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const stone=name==='Masonry';
    const material=new THREE.MeshStandardMaterial({vertexColors:true,metalness:stone?0.02:0.23,roughness:stone?0.9:0.59});
    material.name='Bridge '+name;
    const mesh=new THREE.Mesh(geometry,material);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name='Stari savski most • '+name;
    group.add(mesh);
  }
  return group;
}
