import * as T from 'three'
import {Batch,random,mul} from './geo.js'

// BW Terraces, an interpretive exterior model. Local horizontal coordinates
// run from north to south (u) and west to east (v). The footprint and the
// single-storey annex are anchored to OSM 1418749814 and 1418749813.
// Each row describes one terrace from the bottom up, then the crown.
// River elevation: recesses [start,end,depth], and openings [start,end].
// Profile estimates from the completed building photographed by Ilya Ivanov.
// https://www.gradnja.rs/bw-terraces-beograd-na-vodi-rmjm/
const floors = [
  [[[0,4,.72],[19,21,1.73],[30,32,1.5],[41,49,1.67]],[]],
  [[[0,5,.95],[17.7,20.1,2.4],[44,49,1.25]],[[9,13]]],
  [[[10,16.3,2.8],[30.4,32.2,2],[40.8,49,1.75]],[]],
  [[[22,24.5,2.6],[41,43.2,2.6]],[[8.2,12.4]]],
  [[[7.5,9.3,2.1],[23,28.2,2.75]],[[38.6,40.5]]],
  [[[38.5,40.7,2.62],[40.7,49,.55]],[[7,11.8],[22,25.1]]],
  [[[24.4,26.8,2.6],[40.5,49,2.72]],[]],
  [[],[[8,10.7],[23.3,25.9],[40.4,47.5]]],
  [[[10,12.5,2.3],[40.8,49,2.6]],[[25,27.5]]],
  [[[21.5,24.5,2.68],[37.4,40.7,2.56],[24.5,37.4,.31]],[]],
  [[[23.2,25,2.71],[25,49,.6]],[[8,13.2]]],
  [[[6.7,8.6,2.71],[8.6,41.4,.6],[41.4,49,2.37]],[[26.5,28.6]]],
  [[[43.5,49,2.8]],[[7,12.4],[25.5,28.9],[39.7,42.7]]],
  [[[22.4,24,2.75],[24,49,.46]],[[.55,1.3],[10.4,13.4],[42.2,48.2]]],
  [[[10.1,14.2,2.58],[41.7,49,2.55]],[[26,27.6],[38.8,41.1]]],
  [[[29.6,32.2,2.61],[32.2,49,.36]],[[6.7,9.5],[10.1,15.9],[41.2,47.9]]],
  [[[0,5,1.42],[27,29.3,1.5],[42,49,.65]],[]],
  [[],[[4.3,10.7],[19.1,23.7],[31.7,39],[46.6,48.45]]]
]
export function createTerraces(b){
  const group=new T.Group()
  group.name='BW Terraces · Hercegovačka 16'
  const rnd=random(777469775),shell=new Batch(),glass=new Batch(),metal=new Batch(),green=new Batch()
  const west=b.parts.find(p=>p[1]===18)[0][0]
  const [x0,z0]=west[1], [ex,ez]=west[2], axis=Math.atan2(ez-z0,ex-x0)
  const c=Math.cos(axis),s=Math.sin(axis)
  const p=(u,v)=>[x0-s*u+c*v,z0+c*u+s*v]
  const point=([u,v],h)=>{const [x,z]=p(u,v);return [x,h,z]}
  const ring=r=>r.map(([u,v])=>p(u,v))
  const box=(u,v,y,w,d,h,col,m=shell)=>{
    const [x,z]=p(u,v)
    m.box(x,y,z,d,h,w,col,axis)
  }
  const cream=0xf5f2e9, snow=0xfffdf7, pewter=0x9ca7a9, iron=0x24323b
  const windows=[0x4d667a,0x405e75,0x456479,0x567388,0x5c7585,0x364e62,0x6a7e8b]
  const rails=[0x7094af,0x68849c,0x83a1b5,0x607a94,0x879ba6,0x657a8b,0x557992]
  const face=(m,a,b,h,H,col)=>m.quad(point(a,h),point(b,h),point(b,H),point(a,H),col)
  const sides=(r,fn)=>r.forEach((v,i)=>fn(v,r[(i+1)%r.length],i))
  const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  // A local ruler along a segment. Positive depth faces the exterior.
  function ruler(a,b){
    const L=gap(a,b), A=(b[0]-a[0])/L,B=(b[1]-a[1])/L
    return (t,d=0)=>[a[0]+A*t+B*d,a[1]+B*t-A*d]
  }
  function slab(r,holes,h,t,top=0xd4d3c9){
    const rr=[r,...holes].map(ring)
    shell.top(rr,h,top)
    shell.top(rr,h-t,0xe6e5df)
    for(const rr of [r,...holes]) sides(rr,(a,b)=>{
      face(shell,a,b,h-t,h,cream)
      face(metal,a,b,h,h+.055,pewter)
    })
  }
  // Separate tint at the upper and lower edges suggests reflected sky.
  function reflection(A,B,y,Y,lo,hi,d){
    const idx=glass.c.length
    face(glass,A,B,y,Y,lo)
    const top=mul(hi,d)
    glass.c.splice(idx+6,6,...top,...top)
  }
  function balcony(a,b,y,seed){
    const L=gap(a,b)
    if(L<.2) return
    const at=ruler(a,b), n=Math.max(1,Math.round(L/1.26)), w=L/n
    // Opaque blue glass with small breaks and a polished handrail.
    face(metal,at(0,-.055),at(L,-.055),y+.06,y+1.085,0x455964)
    for(let i=0;i<n;i++){
      const A=at(i*w+.012,-.038), B=at((i+1)*w-.012,-.038)
      const col=rails[(seed+Math.floor(i*.55))%rails.length]
      const recessed=a[1]===b[1] && a[1]>2 && a[1]<3.2
      reflection(A,B,y+.07,y+1.06,mul(col,recessed?.22:.63),col,recessed?.42:1.39)
      if(i%4===2) face(metal,at(i*w,-.025),at(i*w+.033,-.025),y+.08,y+1.06,0x9ca7a9)
      face(glass,A,B,y+1.06,y+1.095,0xc0caca)
    }
    metal.strip(p(...a),p(...b),.054,.078,y+1.095,.045,0x9cabb1)
  }
  // Individually framed curtain wall. The two vertical strips on the street
  // side run in front of the slab noses, as in the constructed building.
  function glazing(a,b,y,H,style='flat'){
    const L=gap(a,b),at=ruler(a,b)
    const n=Math.max(1,Math.round(L/(style==='lobby'?1.31:1.39))),w=L/n
    const spine=style==='spine', shop=style==='lobby'
    const tint=spine?0x66849a:windows[Math.floor(rnd()*7)]
    face(metal,a,b,y,H,iron)
    for(let i=0;i<n;i++){
      const x=w*i+.038,X=w*(i+1)-.038
      const val=rnd()
      let col=spine?mul(tint,.8+.32*val):shop?mul(0x405663,.62+.55*val):mul(tint,.68+.53*val)
      if(!spine && val<.062)col=val<.022?0xe1b783:0x9c988e
      const pane=(lo,hi,h1,h2,paint,d=.033)=>face(glass,at(lo,d),at(hi,d),h1,h2,paint)
      reflection(at(x,.033),at(X,.033),y+.1,H-.08,mul(col,spine?.93:.75),col,spine?1.06:1.34)
      if(!spine){
        pane(x,X,H-.39,H-.08,mul(col,.59),.046)
        if(val>.69 && val<.92){
          const half=x+w*(.23+.46*rnd())
          pane(x,half,y+.14,H-.4,val>.835?0xc1b8a7:0x879294,.059)
          pane(half-.06,half,y+.14,H-.41,0x808386,.071)
        }
        if(i%4===2||shop)face(metal,at(x,.06),at(X,.06),H-1.11,H-1.04,iron)
        if(i%4===1)face(metal,at(x+.11,.06),at(x+.18,.06),y+.16,H-.09,iron)
      }
    }
  }
  function pot(u,v,y,size){
    box(u,v,y,.52,.52,.45,0xafa083)
    box(u,v,y+.4,.56,.56,.09,0x766857)
    box(u,v,y+.49,.09,.09,size*.52,0x645441)
    const n=7
    for(let j=0;j<n;j++){
      const f=j*Math.PI*2/n,g=(j+1)*Math.PI*2/n
      const pt=(a,r,h)=>point([u+Math.cos(a)*r*size,v+Math.sin(a)*r*size],y+.35+size*h)
      const col=j%2?0x738a53:0x537043
      green.quad(pt(f,.16,.29),pt(g,.16,.29),pt(g,.38,.76),pt(f,.38,.76),col)
      green.quad(pt(f,.38,.76),pt(g,.38,.76),pt(g,.07,1.15),pt(f,.07,1.15),mul(col,1.21))
    }
  }
  const base=5, roof=b.height, step=(roof-base)/17
  // Clad one-storey podium and north wing. Window intervals leave solid
  // stone piers and a recessed, glazed lobby at the boulevard entrance.
  const ground=b.foot[0]
  shell.wall(ground,0,base-.25,0xd4cec0)
  shell.top([ground],base-.25,0xdedbd2)
  shell.top([ground],base-.08,0xbebdb2)
  shell.wall(ground,base-.25,base-.08,cream)
  const panel=(a,b,shopRanges)=>{
    const at=ruler(a,b),L=gap(a,b)
    for(let t=1.2;t<L;t+=1.2)face(shell,at(t,.035),at(t+.022,.035),.05,4.72,0xaba99f)
    for(let h=1.2;h<4.7;h+=1.2)face(shell,at(0,.04),at(L,.04),h,h+.025,0xaba99f)
    for(const [x,X] of shopRanges)glazing(at(x,.078),at(X,.078),.02,4.53,'lobby')
  }
  panel([0,0],[53.06,0],[[3,9],[11.3,16],[17.5,24],[26.5,29.1],[30.4,32.7],[35.1,40.4],[43,48.6]])
  panel([53.05,0],[53.05,24.32],[[8,12.4],[13.2,19.1]])
  panel([53.05,24.34],[10,24.34],[[1,8.8],[10,16.7],[17,28.1],[31,39]])
  panel([-21.85,6.17],[.03,6.17],[[1,8.4],[9,17.2],[17.7,21.5]])
  panel([10,27.79],[-21.9,27.79],[[.8,4],[12,17.1],[18.2,26.1]])
  panel([-21.85,27.79],[-21.85,6.17],[[2.1,6.2],[11.3,18.3]])
  box(30.2,25.8,4.28,12.4,3.8,.38,snow)
  box(30.2,25.8,4.19,12,3.63,.09,iron)
  for(const u of [24.9,35.5])box(u,27.12,0,.4,.4,4.21,cream)
  for(const u of [26.2,34.2])pot(u,25.3,0,1.53)
  for(let i=0;i<4;i++)box(30.2,26.1-.27*i,.09*i,7.8,3.7-.58*i,.09,0xb6b6ad)
  box(-10.68,16.78,4.92,20.4,20.1,.12,0xa7a897)
  for(const v of [10.7,13.1,15.5]){
    box(-14.6,v,5.04,7.7,1.66,.25,0x5f7883)
    for(let j=0;j<5;j++)box(-18.39+j*1.89,v,5.27,.1,1.73,.11,0xbfc4c1)
  }
  // The river elevation has an exposed column and a stepped return, with
  // the south balcony extending past the main façade.
  const floorOutline=(j)=>{
    const crown=j===17, high=j>=15
    const [notches,slots]=floors[j]
    const north=crown?2.45:0, edge=crown?49:49.1
    const front=[]
    const add=(x,y)=>{
      if(x<north||x>edge)return
      const prev=front[front.length-1]
      if(!prev||prev[0]!==x||prev[1]!==y)front.push([x,y])
    }
    let prev=0
    for(const [a,b,v] of notches){
      if(a>prev){add(prev,0);add(a,0)}
      add(a,v);add(b,v);prev=b
    }
    if(prev<edge){add(Math.max(north,prev),0);add(edge,0)}
    const outer=high?51.6:53.05
    const south=j%4===1?52:outer
    if(!crown)front.push([edge,4.15],[50.75,4.15],[50.75,6.22],[south,6.22])
    else front.push([edge,6.22])
    const S=crown?edge:south
    front.push([S,10.1],[S-.89,10.1],[S-.89,11.4],[S,11.4],[S,23.93])
    // Broken rear balcony rhythm around the two vertical glazed cores.
    const short=[2,5,8,11,14,16,17].includes(j)
    const stop=[3,6,9,13,17].includes(j)
    front.push([44,23.93],[44,24.35],[36.3,24.35],[36.3,short?23.53:21.45],
      [33.7,short?23.53:21.45],[33.7,24.18],[25,24.18],[25,stop?23.7:21.45],
      [17.6,stop?23.7:21.45],[17.6,24.16],[12.5,24.16],[12.5,23.14],[9.1,23.14],[9.1,24.23],
      [north,24.23],[north,17.6],[north+1.11,17.6],[north+1.11,15.3],[north,15.3])
    const holes=slots.map(([a,b])=>{
      const min=notches.filter(([x,X])=>x<b&&X>a).reduce((max,[x,X,v])=>Math.max(v,max),0)
      const v=Math.max(.56,min+.28)
      return [[a,v],[a,2.9],[b,2.9],[b,v]]
    })
    if([1,4,8,10,12,13,14,15].includes(j))
      holes.push([[S-1.9,15.3],[S-1.9,17.2],[S-.45,17.2],[S-.45,15.3]])
    if(crown)holes.push([[8,20.65],[8,22.56],[16,22.56],[16,20.65]],[[26,21.35],[26,23.18],[32.9,23.18],[32.9,21.35]])
    return [front,holes]
  }
  for(let j=0;j<=17;j++){
    const y=base+j*step, H=y+step-.39, atTop=j===16
    const [outline,holes]=floorOutline(j)
    slab(outline,holes,y,j===17?.32:.39,j===17?0xd4d3c9:0xd9d3c6)
    if(j===17)break
    // Floor-to-ceiling glazing, stepped southern corners, recessed penthouse.
    const inset=atTop?2.45:0
    const line=atTop?4.7:3.34
    const main=[[1.97+inset,line],[43.5-inset,line],[43.5-inset,line+.36],[48.3-inset,line+.36],
      [48.3-inset,5.51],[50-inset,5.51],[50-inset,8.05],[51.3-inset,8.05],[51.3-inset,10.02],
      [50.12-inset,10.02],[50.12-inset,20.78],[51.3-inset,20.78],[51.3-inset,22.94],
      [44,22.94],[44,21.14],[9.1,21.14],[9.1,22.65],[1.97+inset,22.65]]
    sides(main,(a,b)=>glazing(a,b,y,H))
    sides(outline,(a,b,i)=>{
      const isCore=a[1]>21.4 && b[1]>21.4 && ((a[0]<=36.31&&a[0]>=33.7&&b[0]>=33.7&&b[0]<=36.31)||
        (a[0]<=25&&a[0]>=17.6&&b[0]>=17.6&&b[0]<=25))
      if(!isCore && !(a[1]>21.4&&b[1]>21.4&&(a[0]>44||b[0]<9.1)))balcony(a,b,y,j+i)
      if(a[1]===b[1] && a[1]<2 && gap(a,b)>2){
        // Recessed soffit slot and white end panel.
        const u=(a[0]+b[0])*.5
        box(u,a[1]+.27,y-.406,gap(a,b)-.63,.045,.02,0x596568)
        box(a[0]+.22,a[1]+.65,y,.33,1.15,1.09,snow)
      }
    })
    for(const slot of holes){
      const [[x,v],,[X,V]]=slot
      if(v<4){
        face(glass,[x,V+.04],[X,V+.04],y,y+1.06,0x82929a)
        face(metal,[x,V+.04],[X,V+.04],y+1.06,y+1.12,0xafbcc1)
      }
    }
    for(const [x,X] of [[17.59,25.01],[33.69,36.31]]){
      glazing([X,22.52],[x,22.52],y-.39,H,'spine')
      glazing([X,21.14],[X,22.52],y-.39,H,'spine')
      glazing([x,22.52],[x,21.14],y-.39,H,'spine')
    }
    // Clear inter-apartment screens and freestanding planters.
    for(const u of [16.9,32.9]){
      const v=.91
      const occupied=floors[j][1].some(([lo,hi])=>lo<u && hi>u)
      if(occupied || floors[j][0].some(([lo,hi,v])=>lo<u&&hi>u&&v>.9)) continue
      face(glass,[u,v],[u,line],y+.1,y+1.83,0x839499)
      metal.strip(p(u,v),p(u,line),0,.05,y+1.83,.052,iron)
      box(u,v,y,.054,.062,1.87,iron)
    }
    for(const u of [4,18,35.6,45.4]){
      if(rnd()>.42) continue
      if(floors[j][1].some(([a,b])=>a-.5<u&&b+.5>u) ||
        floors[j][0].some(([a,b,v])=>a-.5<u&&b+.5>u&&v>1.3))continue
      pot(u,2.1,y,1.02+.83*rnd())
    }
    // Vertical supports are interrupted at five-storey intervals.
    if(![4,9,14,16].includes(j))box(48.45,3.35,y,.55,.55,step-.39,cream)
    if(j<15)box(50.5,8.8,y,.4,.4,step-.39,cream)
    // Slatted privacy fins, outer edges of stepped eastern rooms.
    for(const u of [4.1,46.6]){
      if(j===16)continue
      const x=u+(j%3)*1.21
      const flank=u<10?22.78:23.05
      for(let f=0;f<7;f++)box(x+f*.132,flank,y+.14,.033,.08,step-.59,0x3f515e,metal)
    }
    // A few sheltered table settings are deliberately irregular.
    if([1,4,5,8,9,11,13,15].includes(j)){
      const u=[1,4,8,11].includes(j)?34.3:19.2
      box(u,1.93,y,.11,.11,.68,iron)
      box(u,1.93,y+.68,1.06,.77,.07,0xd4bea1)
      for(const x of [u-.84,u+.84]){
        box(x,1.93,y,.48,.51,.43,0x907864)
        box(x+Math.sign(x-u)*.2,1.93,y+.43,.08,.51,.52,0xab8b6a)
      }
    }
  }
  // Low roof garden and plant rooms behind a parapet. Fans and louvres
  // are modeled, so they also appear in exported top views.
  for(const [u,v,w,d] of [[12,13,9,5.9],[29,14,11,6.6],[40.6,11.8,5.4,4.7]]){
    box(u,v,roof,w,d,1.32,0x8e989c)
    box(u,v,roof+1.32,w+.38,d+.38,.19,cream)
    for(let i=0;i<5;i++)box(u,v-d/2-.05,roof+.1+i*.23,w-.46,.14,.088,0x464e50)
    for(const q of [-1,1]){
      const x=u+q*w*.23
      box(x,v,roof+1.51,1.85,1.95,.36,0xaab1b1)
      box(x,v,roof+1.87,1.52,1.53,.08,0x536064)
      for(let j=0;j<5;j++)box(x-.56+j*.28,v,roof+1.95,.04,1.47,.05,pewter)
    }
  }
  for(const [u,v,w,d] of [[16.1,6.9,16.3,1.9],[34.6,6.9,15.2,1.9],[19.1,19.65,20,1.25]]){
    box(u,v,roof,w,d,.19,0xc0beb3)
    box(u,v,roof+.19,w-.36,d-.3,.089,0x899364,green)
  }
  for(const [batch,material,name] of [
    [shell,{roughness:.72},'Carved floor plates & podium'],
    [metal,{roughness:.41,metalness:.18},'Frames & fittings'],
    [glass,{roughness:.27,metalness:.13},'Window walls & balustrades'],
    [green,{roughness:.91},'Terrace planting']]){
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...material})
    mat.name='BW Terraces · '+name
    group.add(batch.mesh(mat,mat.name))
  }
  return group
}
