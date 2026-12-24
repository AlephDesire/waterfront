/*
 * Offline plan and no-WebGL fallback. Geometry is in the same east/south
 * metre grid as the 3D scene. The caller owns canvas DPR, HUD and picking.
 */
const cache = new WeakMap(), footprints = new WeakMap();
const TAU = Math.PI * 2;

function line(path, ring, closed = false) {
  if (!ring?.length) return;
  path.moveTo(...ring[0]);
  for (let i=1;i<ring.length;i++) path.lineTo(...ring[i]);
  if (closed) path.closePath();
}
function polygon(rings) {
  const p = new Path2D();
  for (const ring of rings) line(p, ring, true);
  return p;
}
function circle(path,x,z,r) {
  path.moveTo(x+r,z);
  path.arc(x,z,r,0,TAU);
}
function schoolCourt(path,p) {
  line(path,p,true);
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const i=d(p[0],p[1])>=d(p[1],p[2])?0:1;
  const a=mid(p[i],p[i+1]), b=mid(p[i+2],p[(i+3)%4]);
  line(path,[a,b]);
  circle(path,...mid(a,b),2.25);
}

// Match the surveyed road starts rather than depending on lane array order.
// Values are the Latin-script street names of the source OSM ways.
const names=[
  [-14.90,225.45,'Bulevar Vudroa Vilsona'],
  [111.13,-88.60,'Bulevar Vudroa Vilsona'],
  [125.67,-87.19,'Bulevar Vudroa Vilsona'],
  [157.41,-356.75,'Bulevar Vudroa Vilsona'],
  [161.09,340.73,'Bulevar kralja Aleksandra I Karađorđevića'],
  [430.22,-154.17,'Bulevar kralja Aleksandra I Karađorđevića'],
  [-12.02,608.2,'Bulevar kralja Aleksandra I Karađorđevića'],
  [-4.7,214.21,'Nikolaja Kravcova'],
  [106.71,299.48,'Nikolaja Kravcova'],
  [-20.48,-45.38,'Hercegovačka'],
  [12.42,-249.93,'Hercegovačka'],
  [11.07,-396.48,'Hercegovačka'],
  [-109.46,135.54,'Hercegovačka'],
  [547.3,-206.25,'Savski trg'],
  [-18.31,-51.94,'Vožda Đorđa Stratimirovića'],
  [125.67,-100.04,'Vožda Đorđa Stratimirovića'],
  [-595.36,-232.81,'Brodarska'],
  [-76.98,732.98,'Bulevar vojvode Mišića']
];

function makeMap(D) {
  const out={
    base:polygon(D.base), water:D.water.map(polygon),
    layers:{},bank:new Path2D(),sports:new Path2D(),lanes:new Path2D(),
    trees:Array.from({length:5},()=>new Path2D()),
    cars:Array.from({length:4},()=>new Path2D()),
    zebra:new Path2D(), names:[], plaza:new Path2D()
  };
  for (const [k,v] of Object.entries(D.layers)) {
    if(k!=='ao' && k!=='ao2') out.layers[k]=v.map(polygon);
  }
  for(const p of D.bank) line(out.bank,p);
  for(const [p] of D.sport) if (p.length>=4) schoolCourt(out.sports,p);
  for(const r of [8,15,20,25]) circle(out.plaza,...D.monument,r);

  for (const [p,w,n] of D.lanes) {
    for(let i=1;i<n;i++) {
      const off=w*(i/n-0.5);
      for(let j=1;j<p.length;j++) {
        const [x,z]=p[j-1],[u,v]=p[j], length=Math.hypot(u-x,v-z);
        if (!length) continue;
        const dx=(v-z)*off/length, dz=-(u-x)*off/length;
        if(j===1) out.lanes.moveTo(x+dx,z+dz);
        out.lanes.lineTo(u+dx,v+dz);
      }
    }
    const match=names.find(([x,z])=>Math.hypot(p[0][0]-x,p[0][1]-z)<0.035);
    // Two roads may meet at the same coordinate.
    if(match && !(match[2]==='Hercegovačka' && p.at(-1)[0]>60)) {
      let length=0;
      const dist=[0];
      for(let i=1;i<p.length;i++){
        length+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
        dist.push(length);
      }
      out.names.push({p,length,dist,text:match[2],width:w});
    }
  }
  out.names.sort((a,b)=>b.length-a.length);
  for(const [x,z,a,l] of D.cross){
    const c=Math.cos(a),s=Math.sin(a);
    for(let j=-l/2+0.9;j<l/2-0.5;j+=0.91){
      out.zebra.moveTo(x+c*j+s*1.6,z+s*j-c*1.6);
      out.zebra.lineTo(x+c*j-s*1.6,z+s*j+c*1.6);
    }
  }
  D.cars.forEach(([x,z,a],i)=>{
    const u=1.38*Math.cos(a),v=1.38*Math.sin(a),p=out.cars[i%4];
    p.moveTo(x-u,z-v);p.lineTo(x+u,z+v);
  });
  D.trees.forEach(([x,z,h],i)=>{
    const r=h*(0.275+0.075*((i*73)%17)/17);
    circle(out.trees[(i*53)%5],x,z,r);
  });
  cache.set(D,out);
  return out;
}

function sample(road,d) {
  const {p,dist}=road;
  for(let i=1;i<p.length;i++){
    if(dist[i]<d) continue;
    const t=(d-dist[i-1])/(dist[i]-dist[i-1]||1);
    return p[i].map((v,j)=>p[i-1][j]+(v-p[i-1][j])*t);
  }
  return p.at(-1);
}

function streetNames(ctx, roads, view, scale) {
  if (scale<0.92) return;
  const {width,height,x,z,angle}=view;
  const c=Math.cos(angle),s=Math.sin(angle),placed=[];
  const point=([a,b])=>[width/2+((a-x)*c-(b-z)*s)*scale,
                       height/2+((a-x)*s+(b-z)*c)*scale];
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineJoin='round';ctx.lineWidth=3.1;ctx.strokeStyle='rgba(255,253,246,.95)';
  ctx.fillStyle='#465754';
  ctx.font='500 '+Math.min(13,10.4+scale*0.57)+'px Arial, sans-serif';
  for(const r of roads){
    const w=ctx.measureText(r.text).width, half=(w/2+8)/scale;
    if(r.length<2.32*half || r.width*scale<7.6) continue;
    for(const fraction of [.5,.36,.64,.24,.76]){
      const mid=r.length*fraction;
      if(mid-half<4 || mid+half>r.length-4) continue;
      const [x0,y0]=point(sample(r,mid-half)),[x1,y1]=point(sample(r,mid+half));
      const [cx,cy]=point(sample(r,mid));
      if(Math.min(x0,x1)<12 || Math.max(x0,x1)>width-12 ||
         Math.min(y0,y1)<12 || Math.max(y0,y1)>height-12) continue;
      if(Math.hypot(cx-(x0+x1)/2,cy-(y0+y1)/2)>Math.min(7,r.width*scale*.38))continue;
      const rx=Math.abs(x1-x0)/2+4,ry=Math.abs(y1-y0)/2+6;
      if(placed.some(p=>(Math.abs(cx-p.cx)<p.rx+rx+9 && Math.abs(cy-p.cy)<p.ry+ry+9) ||
         (p.text===r.text && Math.hypot(cx-p.cx,cy-p.cy)<Math.max(370,w*2.7)))) continue;
      placed.push({cx,cy,rx,ry,text:r.text});
      let tilt=Math.atan2(y1-y0,x1-x0);
      if(Math.cos(tilt)<0)tilt+=Math.PI;
      ctx.save();
      ctx.translate(cx,cy);ctx.rotate(tilt);
      ctx.strokeText(r.text,0,0);ctx.fillText(r.text,0,0);
      ctx.restore();
      break;
    }
  }
}

function drawHistoricBridge(ctx, scale) {
  ctx.save();
  ctx.translate(-162.4525,-550.5475);
  ctx.rotate(Math.atan2(49.995,402.355));
  const len=Math.hypot(49.995,402.355);
  ctx.fillStyle='#406657';
  ctx.fillRect(-len/2,-5.5,len,11);
  ctx.fillStyle='#d5dfcf';ctx.fillRect(-len/2,-4.75,len,9.5);
  ctx.fillStyle='#54796a';
  for(const z of [-2.16,-1.16,1.16,2.16])ctx.fillRect(-len/2,z-.12,len,.24);
  ctx.strokeStyle='#285b4a';ctx.lineWidth=Math.max(.45,.75/scale);
  ctx.beginPath();
  for (const z of [-3.95,3.95]) {
    ctx.moveTo(-53.1,z);ctx.lineTo(53.1,z);
  }
  for (let i=-7;i<7;i++) {
    const x=i*5.31;
    ctx.moveTo(x,3.95);ctx.lineTo(x+5.31,-3.95);
    ctx.moveTo(x,-3.95);ctx.lineTo(x+5.31,3.95);
  }
  ctx.stroke();ctx.restore();
}

function buildingPath(b) {
  let a=footprints.get(b);
  if(!a) {
    a={foot:polygon(b.foot),parts:b.parts.map(([shape,,h])=>[polygon(shape),h])};
    footprints.set(b,a);
  }
  return a;
}
const palette = {
  dry:'#edeae0',west:'#d4dfca',shore:'#d9e3ce',park:'#c4d9b8',earth:'#e5d9c6',
  plaza:'#f6f2e9',grass:'#c2d5af',parking:'#dadbd4',verge:'#dfddd2',walk:'#fffcf4',
  play:'#d9a98c',sport:'#7ea697',cycle:'#d69a79',basin:'#85b5b4',
  works:'#d8cfbe',curb:'#bac2b9',road:'#fffef9',rim:'#c4b8a4'
};

export function renderPlan(ctx,D,buildings,view,toggles,selected) {
  const {width,height,x,z,span,angle}=view;
  if(!width || !height || span<=0) return;
  const scale=height/span,px=1/scale;
  const m=cache.get(D)||makeMap(D);
  ctx.save();
  ctx.fillStyle='#e6ece9';ctx.fillRect(0,0,width,height);
  ctx.save();
  ctx.translate(width/2,height/2);ctx.rotate(angle);
  ctx.scale(scale,scale);ctx.translate(-x,-z);
  ctx.lineJoin='round';
  function fill(p,col){ctx.fillStyle=col;ctx.fill(p,'evenodd')}
  function stroke(p,col,w){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke(p)}
  if(toggles.shadows) {
    ctx.save();ctx.translate(0,4*px);fill(m.base,'#c7d3ce');ctx.restore();
  }
  ctx.clip(m.base);
  const river=ctx.createLinearGradient(-480,-400,-305,490);
  river.addColorStop(0,'#83b8be');river.addColorStop(.52,'#88bdc2');river.addColorStop(1,'#73aab4');
  fill(m.base,river);
  for(const p of m.water){
    stroke(p,'rgba(233,250,245,.14)',40);
    stroke(p,'rgba(233,250,245,.25)',13);
    stroke(p,'#c1d9d3',2.45);
  }
  for(const [k,col] of Object.entries(palette)) {
    ctx.fillStyle=col;
    for(const p of m.layers[k]||[])ctx.fill(p,'evenodd');
  }
  stroke(m.bank,'#778f85',Math.max(.7,.5*px));
  stroke(m.sports,'#fffdf1',Math.max(.2,.52*px));
  stroke(m.plaza,'#c7bba4',Math.max(.36,.6*px));
  ctx.beginPath();ctx.arc(...D.monument,3,0,TAU);ctx.fillStyle='#8c7655';ctx.fill();
  if(scale>.7) {
    ctx.setLineDash([2.9,4.6]);stroke(m.lanes,'#b3bcb8',Math.max(.16,.54*px));ctx.setLineDash([]);
    stroke(m.zebra,'#b6beba',.46);
  }
  if(toggles.bridge)drawHistoricBridge(ctx,scale);
  if(toggles.traffic && scale>.65){
    ctx.lineCap='round';
    const cars=['#738e8d','#b2bdbb','#ad9582','#7c8b91'];
    m.cars.forEach((p,i)=>stroke(p,cars[i],1.65));
    ctx.lineCap='butt';
  }
  if(toggles.trees){
    const foliage=['#7b9b75','#9fb78b','#8cae81','#71967d','#93ad7c'];
    m.trees.forEach((p,i)=>{
      ctx.fillStyle=foliage[i];ctx.fill(p);
      if(scale>1.3)stroke(p,'rgba(76,110,73,.34)',.28);
    });
  }

  if(toggles.shadows)for(const b of buildings) {
    if(b.role==='proposed')continue;
    const d=Math.min(11,Math.max(1.3,b.height*.117));
    ctx.save();ctx.translate(d*.73,d*.88);
    fill(buildingPath(b).foot,'rgba(52,70,62,.17)');ctx.restore();
  }
  for(const b of buildings) {
    const {foot,parts}=buildingPath(b);
    const chosen=b.id===selected,context=b.role==='context',plan=b.role==='proposed';
    const color=chosen?'#146e69':plan?'#f8e6d3':context?'#d4d2c9':
      b.role==='special'?'#bad0c9':b.role==='civic'?'#ded2ba':
      b.height>=60?'#a1bdb5':'#b8c9bf';
    const edge=chosen?'#034844':plan?'#ae623b':context?'#a39f94':b.role==='civic'?'#9b8b73':'#456d65';
    fill(foot,color);
    if(plan) {
      ctx.save();ctx.clip(foot);
      const [u,v]=b.xy,delta=Math.max(4,6*px);
      ctx.beginPath();
      for(let i=-200;i<=200;i+=delta){
        ctx.moveTo(u+i-100,v+100);ctx.lineTo(u+i+100,v-100);
      }
      ctx.strokeStyle=chosen?'#8cc6b9':'#d69d76';ctx.lineWidth=px;ctx.stroke();ctx.restore();
      ctx.setLineDash([5*px,3*px]);
    }
    if(!context && !plan)for(const [p,h] of parts) {
      fill(p,h<.65*b.height?'rgba(255,255,242,.39)':'rgba(34,84,78,.10)');
      stroke(p,'rgba(56,94,83,.51)',Math.max(.24,.55*px));
    }
    if(scale>1 && !context && !plan){
      // Inner parapet line follows the exact footprint and courtyard rings.
      ctx.save();ctx.clip(foot,'evenodd');stroke(foot,'rgba(254,253,239,.70)',1.55);ctx.restore();
    }
    if(chosen)stroke(foot,'#fffbea',5*px);
    stroke(foot,edge,Math.max(chosen?2.45*px:(plan?1.55:context?.65:1)*px,.26));
    if(plan)ctx.setLineDash([]);
  }
  ctx.restore();
  if(toggles.labels)streetNames(ctx,m.names,view,scale);
  ctx.restore();
}
