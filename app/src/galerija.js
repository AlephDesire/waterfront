import * as THREE from 'three'

// Galerija, Belgrade. Footprint from OpenStreetMap way 542341429, north atrium
// from 972051365 and Gallery/Sava/Belgrade streets from the indoor mapping.
// © OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright
// Façade bays, roof gardens, ETFE cushions and vertical dimensions are modeled
// approximations. All geometry uses opaque materials and remains GLB-portable.
const perimeter = [[-224.77,357.29],[-226.68,337.68],[-226.59,332.27],[-232.65,287.89],[-234.25,275.23],[-235.86,262.52],[-239.09,237.05],[-240.16,228.58],[-241.3,219.57],[-242.11,219.67],[-242.29,218.21],[-243.34,209.8],[-241.53,209.53],[-243.47,194.33],[-246.9,194.75],[-248.24,184.79],[-248.91,184.81],[-249.81,177.69],[-250.11,171.47],[-251.55,162.05],[-248.5,161.71],[-250.72,142.0],[-250.96,140.5],[-252.87,137.08],[-254.2,135.98],[-256.27,135.02],[-259.35,135.1],[-267.47,135.97],[-270.99,136.44],[-274.62,136.93],[-308.41,141.7],[-318.77,155.83],[-317.18,156.96],[-317.03,156.75],[-321.59,163.4],[-331.81,177.99],[-333.08,179.57],[-334.26,181.07],[-348.93,201.75],[-356.57,212.05],[-366.69,226.31],[-368.82,229.98],[-376.11,240.24],[-379.29,244.71],[-381.43,243.2],[-388.25,252.78],[-394.15,261.08],[-390.74,263.48],[-393.11,266.83],[-396.82,272.32],[-400.84,278.15],[-403.49,281.94],[-407.5,279.15],[-413.34,287.48],[-418.52,294.89],[-416.7,296.16],[-420.56,299.81],[-420.24,300.16],[-423.17,304.01],[-438.17,327.09],[-450.59,344.51],[-460.92,359.0],[-462.42,361.48],[-463.75,363.3],[-467.74,360.54],[-477.85,375.11],[-466.23,383.12],[-465.93,382.69],[-464.95,383.37],[-465.46,384.11],[-461.82,386.63],[-462.64,387.81],[-475.35,405.06],[-484.06,417.91],[-490.96,427.61],[-513.71,459.01],[-507.44,463.31],[-502.58,466.78],[-497.97,470.06],[-493.09,473.55],[-491.87,474.42],[-452.82,501.4],[-449.67,503.78],[-445.04,507.07],[-442.48,508.52],[-420.14,524.34],[-416.78,526.74],[-413.66,528.9],[-408.85,532.13],[-396.71,540.59],[-362.34,492.23],[-360.5,490.06],[-354.92,493.99],[-351.79,489.55],[-348.76,485.26],[-342.24,489.81],[-330.79,474.18],[-326.83,468.18],[-323.01,463.01],[-321.31,464.14],[-307.99,445.26],[-309.56,444.16],[-307.31,440.92],[-305.35,442.3],[-304.88,441.64],[-297.75,446.67],[-271.64,409.85],[-273.06,408.85],[-269.9,404.06],[-254.06,381.7],[-250.18,375.76],[-246.65,370.43],[-240.82,374.45],[-229.52,365.31],[-227.14,362.97],[-225.75,361.58],[-225.02,359.97]]

export function createGalerija() {
  const group = new THREE.Group()
  group.name = 'Galerija Belgrade'
  // Plan axes: u follows the promenade upstream (southwest),
  // v crosses the site towards the boulevard; (u,v,height) is right-handed.
  const a = Math.atan2(.816, -.578), C = Math.cos(a), S = Math.sin(a)
  const uv = ([x,z]) => [C*(x+308.41)+S*(z-141.70),S*(x+308.41)-C*(z-141.70)]
  const ring = perimeter.map(uv)
  const H = 18.4, tau = Math.PI*2
  const bins = ['Stone & steel','Glazing','ETFE','Roof gardens'].map(name =>
    ({ name, p:[], c:[], i:[] }))
  const colors = new Map()
  // Emit flat-shaded indexed faces directly, keeping the draw count constant.
  function face(id, tone, ...p) {
    // Cap edges meet at the ends of the vaults and the crown of the dome.
    if (p.length === 4) {
      const same = (l,r) => l[0]===r[0] && l[1]===r[1] && Math.abs(l[2]-r[2])<1e-8
      if (same(p[0],p[3])) p.pop()
      else if (same(p[1],p[2])) p.splice(2,1)
    }
    const b = bins[id], n = b.p.length/3
    if (!colors.has(tone)) colors.set(tone,new THREE.Color(tone))
    const col = colors.get(tone)
    for (const [u,v,h] of p) {
      b.p.push(-308.41+C*u+S*v,h,141.7+S*u-C*v)
      b.c.push(col.r,col.g,col.b)
    }
    b.i.push(n,n+1,n+2)
    if (p.length === 4) b.i.push(n,n+2,n+3)
  }
  function block(u,v,h,du,dv,dh,tone,angle=0,id=0) {
    const x = .5*du*Math.cos(angle), y = .5*du*Math.sin(angle)
    const r = .5*dv*Math.sin(angle), s = .5*dv*Math.cos(angle)
    const A = [u-x+r,v-y-s,h], B = [u+x+r,v+y-s,h]
    const D = [u-x-r,v-y+s,h], E = [u+x-r,v+y+s,h]
    const top = ([x,y])=>[x,y,h+dh], T = top(A), U = top(B), W = top(D), V = top(E)
    face(id,tone,T,U,V,W)
    face(id,tone,A,D,E,B)
    face(id,tone,A,B,U,T)
    face(id,tone,B,E,V,U)
    face(id,tone,E,D,W,V)
    face(id,tone,D,A,T,W)
  }
  const ivory = 0xe9e5d9, sand = 0xcbbda7, steel = 0x535f64, ash = 0xb9bdbb
  const blue = [0x47616d,0x597482,0x344c56,0x60808c,0x405e6b]
  // Upper and lower slabs follow the actual, non-convex outline.
  const tris = THREE.ShapeUtils.triangulateShape(ring.map(([x,y])=>new THREE.Vector2(x,y)),[])
  for (const [i,j,k] of tris) {
    face(0,0xaaa99f,[...ring[i],H],[...ring[j],H],[...ring[k],H])
    face(0,0x787777,[...ring[k],0],[...ring[j],0],[...ring[i],0])
  }
  // Body, storefront bays, spandrels, balcony slabs and projecting sun shades.
  for (let i=0;i<ring.length;i++) {
    const [u,v] = ring[i], [u2,v2] = ring[(i+1)%ring.length]
    const L = Math.hypot(u2-u,v2-v), A = Math.atan2(v2-v,u2-u)
    const c = Math.cos(A), s = Math.sin(A), x = (u+u2)/2, z = (v+v2)/2
    const front = z<5 && x>0 && x<290
    const garage = x>314 || (x>293 && z<19)
    const portal = front && x>146 && x<170
    const panel = (along,depth,y,w,d,h,col,id=0) =>
      block(x+c*along+s*depth,z+s*along-c*depth,y,w,d,h,col,A,id)
    face(0,garage?0x686966:sand,[u,v,0],[u2,v2,0],[u2,v2,H],[u,v,H])
    panel(0,0,H-.1,L+.04,.40,.73,garage?steel:ivory)
    if (L<.9 || portal) continue
    if (garage) {
      panel(0,.15,0,L,.32,4.7,0x3c4748)
      panel(0,.11,4.7,L,.28,H-4.7,0x777875)
      const count = Math.max(1,Math.round(L/5))
      for (let j=0;j<count;j++) {
        const d = L*((j+.5)/count-.5)
        panel(d,.32,4.5,.22,.33,H-4.5,ash)
        if (x>370 && j%3===0 && L/count>3) {
          panel(d-1.6,.38,9,2.9,.18,6,[0x48585c,0x945344,0xb0834d,0x324752][j%4])
        }
      }
      continue
    }
    const bays = Math.max(1,Math.round(L/(front?7:8)))
    for (let f=0;f<3;f++) {
      const base = f*6
      const w = L/bays
      const shade = front && f>0 ? 1.9 : .48
      panel(0,shade/2,base+5.12,L+.03,shade+.12,.88,f===1&&!front?sand:ivory)
      if (front && f>0) {
        panel(0,1.31,base-.17,L,2.5,.27,0xd7d4ca)
        panel(0,2.41,base+.1,L,.10,.95,0x709195,1)
        panel(0,2.41,base+1.05,L,.18,.10,steel)
      }
      for (let j=0;j<bays;j++) {
        const t = (j+.5)*w-L/2
        panel(t,.08,base+.1,w-.08,.20,5.02,blue[(j+i+f*2)%5],1)
        panel(t-w/2+.11,.23,base,.38,.48,5.15,front?ash:ivory)
        const count = Math.max(1,Math.round(w/2))
        for(let l=1;l<count;l++) {
          const d = t+w*(l/count-.5)
          // Thin mullions have no hidden sides.
          const q = (dx,h)=>[x+c*(d+dx)+s*.2,z+s*(d+dx)-c*.2,base+h]
          face(0,ash,q(-.06,.1),q(.06,.1),q(.06,5.1),q(-.06,5.1))
        }
      }
    }
    if (front && L>5) {
      panel(0,.9,H-.7,L,2,.8,ivory)
      if (x%35>10) {
        const width = Math.min(12,L-.7)
        for(let d=-width/2;d<=width/2;d+=.83)
          panel(d,2.6,11.73,.19,.56,6.53,0x895833)
      }
    }
  }
  // Promenade portals and sandstone colonnades over the terraces.
  for(const [u,end,v] of [[4,38,-.88],[65,100,-.91],[192,226,-1.45],[245,269,-1.06]]) {
    for(const x of [u,end]) block(x,v,0,1.03,1.48,12.58,sand)
    block((u+end)/2,v,11.7,end-u,1.48,1.04,sand)
    block((u+end)/2,v-.6,12.6,end-u,.43,.29,ivory)
  }
  // Muted green sedum terraces and plant enclosures around the light wells.
  function garden(u,v,w,d,h,angle=0,color=0x82925a) {
    block(u,v,H,w,d,h,0xb5b7ad,angle)
    block(u,v,H+h,w-1.1,d-1.1,.14,color,angle,3)
  }
  garden(101,68,59,18,3.8,0,0x90975e)
  garden(118,93,24,29,3.85)
  garden(206,84,66,79,4.6,0,0x7d8956)
  garden(251,86,22,78,2.7,0,0x8c935f)
  garden(206,61,51,24,6.7,0,0x7e8d5c)
  garden(223,160,79,20,3.1)
  garden(71,128,81,12,2.65,.742)
  garden(128,165,27,17,3.7,.74,0x7d885d)
  garden(299,90,16,130,3.05,0,0x886f4e)
  garden(344,31,64,23,2.75,0,0x926f59)
  garden(356,68,33,45,2.1,0,0x8e876c)
  for(const u of [81,222]) garden(u,7.6,64,5.55,.32,0,0x72804c)
  // Roof parking with painted stalls and parapets.
  block(345,124,H,61,64,.28,0xcac5b9)
  for (let x=317;x<375;x+=3.1) {
    for(const z of [95.5,111.5,117,133,138.5,153])
      block(x,z,H+.29,.11,5.1,.035,0xf1eddd)
  }
  for(const [u,v] of [[34,14],[54,18.5],[70,18.5],[86,18.5],[102,18.5],[118,18.5],[134,18.5],
      [181,18.5],[197,18.5],[213,18.5],[229,18.5],[245,18.5],[261,18.5],[280,12],
      [198,91],[210,91],[221,91],[233,91],[113,146],[236,159]]) {
    const y = H+(v===91?4.68:v===159?3.16:0)
    block(u,v,y,5.1,4.9,3.4,ash)
    block(u,v,y+2.6,5.28,5,.9,steel)
    block(u,v,y+3.46,5.57,5.23,.25,0xe3e1d8)
  }
  // ETFE barrel vaults. Joints and cushion bulges are geometry, not bitmaps.
  function vault(u,v,u2,v2,w,r,b) {
    const len = Math.hypot(u2-u,v2-v), dx = (u2-u)/len, dz = (v2-v)/len
    const n = Math.round(len/4.15), m = 10
    const point = (t,s,extra=0)=>[u+dx*t-dz*s*w/2,v+dz*t+dx*s*w/2,H+b+r*(1-s*s)+extra]
    const shade = [0xc6d1d1,0xdbe2de,0xe6e9e3,0xe4e9e7,0xd3dbda]
    block((u+u2)/2,(v+v2)/2,H,w,len,b,steel,Math.atan2(dz,dx)+Math.PI/2)
    for(let i=0;i<n;i++) {
      const start = i*len/n, end = (i+1)*len/n
      for(let j=0;j<m;j++) {
        const s = 2*j/m-1, e = s+2/m, t = (start+end)/2
        const a = point(start+.07,s), f = point(start+.07,e)
        const c = point(end-.07,s), d = point(end-.07,e)
        const g = point(t,s,.42*(1-s*s)), h = point(t,e,.42*(1-e*e))
        face(2,shade[Math.floor(j/2)],a,g,h,f)
        face(2,shade[Math.floor(j/2)],g,c,d,h)
        face(0,0x818e90,point(start-.07,s),a,f,point(start-.07,e))
        if(i===n-1) face(0,0x818e90,c,point(end+.07,s),point(end+.07,e),d)
      }
    }
    for (const t of [0,len]) {
      for(let j=0;j<m;j++) {
        const s = 2*j/m-1, e = s+2/m
        const P = point(t,s), Q = point(t,e)
        const a = [P[0],P[1],H+b], c = [Q[0],Q[1],H+b]
        const ps = [a,c,Q,P]
        face(1,0x68828e,...(t===0?ps.reverse():ps))
      }
    }
  }
  vault(158,2.6,158,179.6,26,4.2,2.4)
  vault(277,23,277,157,21.5,3.35,1.9)
  vault(55,32,114,32,18,2.8,1.23)
  vault(196,32,256,32,18,2.8,1.23)
  vault(178,135,264,135,16.9,2.5,1.15)
  vault(43.2,65.6,118,134.3,18.7,3.1,1.55)
  // 47 m northern atrium. Two concentric courses of radial cushions.
  function dome(t,r,h=0) {
    return [20.29+Math.cos(t)*r,43.39+Math.sin(t)*r,H+1.32+5.94*(1-(r/23.5)**2)+h]
  }
  for(let i=0;i<32;i++) {
    const a = tau*i/32, b = tau*(i+1)/32, m = (a+b)/2
    const A = dome(a,23.5), B = dome(b,23.5)
    face(0,steel,[A[0],A[1],H],[B[0],B[1],H],B,A)
    for(let j=0;j<6;j++) {
      const r = j*23.5/6, q = (j+1)*23.5/6
      const lift = j===0||j===3?0:.33
      const high = j===2||j===5?0:.33
      face(2,0xe2e5e3,dome(a,r),dome(a,q),dome(m,q,high),dome(m,r,lift))
      face(2,0xcdd9db,dome(m,r,lift),dome(m,q,high),dome(b,q),dome(b,r))
      face(0,0x859191,dome(a-.006,r,.1),dome(a-.006,q,.1),dome(a+.006,q,.1),dome(a+.006,r,.1))
    }
    for(const r of [11.75,23.32])
      face(0,ash,dome(a,r-.13,.09),dome(a,r+.13,.09),dome(b,r+.13,.09),dome(b,r-.13,.09))
  }
  // Main river entrance with a glazed screen and a covered drop-off.
  block(158,3.11,0,23.28,1.22,H+2.36,0x557683,0,1)
  for(let x=147.04;x<169.9;x+=1.36) block(x,2.44,0,.12,.19,H+2.4,steel)
  for(let h=3;h<20;h+=3) block(158,2.42,h,23,.18,.12,ash)
  block(158,.83,4.42,19.5,5.8,.55,steel)
  for(const u of [150,166]) block(u,-1.43,0,.5,.5,4.6,sand)
  // Lettering is drawn with vector strokes to work without any external font.
  const paths = {
    G:[[[.94,.83],[.74,1],[.25,1],[0,.78],[0,.23],[.25,0],[.74,0],[.95,.22],[.95,.5],[.55,.5]]],
    A:[[[0,0],[.47,1],[.94,0]],[[.2,.36],[.74,.36]]],
    L:[[[0,1],[0,0],[.8,0]]], E:[[[.84,1],[0,1],[0,0],[.84,0]],[[0,.5],[.67,.5]]],
    R:[[[0,0],[0,1],[.63,1],[.85,.85],[.85,.64],[.62,.49],[0,.49]],[[.46,.49],[.95,0]]],
    I:[[[.4,1],[.4,0]]], J:[[[.8,1],[.8,.16],[.58,0],[.19,0],[0,.18]]]
  }
  function wordmark(x,z,y,angle,size,col) {
    const project = (u,h)=>[x+Math.cos(angle)*u*size,z+Math.sin(angle)*u*size,y+h*size]
    Array.from('GALERIJA').forEach((ch,i)=>{
      for (const line of paths[ch]) for (let j=1;j<line.length;j++) {
        const [u,v] = line[j-1], [r,s] = line[j]
        const l = Math.hypot(r-u,s-v), a = .052*(s-v)/l, b = .052*(u-r)/l
        const off = (i-3.5)*1.3-.45
        face(0,col,project(off+u+a,v+b),project(off+r+a,s+b),project(off+r-a,s-b),project(off+u-a,v-b))
      }
    })
  }
  wordmark(158,2.1,15.68,0,1.63,0xfffaec)
  for(const [x,z,r] of [[157,184.06,Math.PI],[277,176.1,Math.PI],[0,75.31,Math.PI+.738]]) {
    const move = (offset,depth,h,w,d,dh,tone,id=0)=>block(
      x+Math.cos(r)*offset+Math.sin(r)*depth,z+Math.sin(r)*offset-Math.cos(r)*depth,h,w,d,dh,tone,r,id)
    move(0,0,0,13,1.9,7.9,0x4d626c,1)
    move(0,0,7.9,13,1.9,10.96,ash)
    move(0,2,4.6,14.4,5.5,.77,ivory)
    for(const d of [-5.4,5.4]) move(d,3.8,0,.62,.62,4.65,sand)
    wordmark(x+Math.sin(r)*1.11,z-Math.cos(r)*1.11,14.5,r,.99,0x41494b)
    wordmark(x+Math.sin(r)*4.8,z-Math.cos(r)*4.8,4.68,r,.61,0x353c3e)
  }
  for (const [i,b] of bins.entries()) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3))
    g.setIndex(b.i)
    g.computeVertexNormals()
    const mat = new THREE.MeshStandardMaterial({ vertexColors:true,
      roughness:[.78,.23,.45,.98][i], metalness:[.04,.23,.05,0][i] })
    mat.name = 'Galerija · '+b.name
    const mesh = new THREE.Mesh(g,mat)
    mesh.name = mat.name
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}
