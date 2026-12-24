import * as T from 'three';
import {Batch,random,mul} from './geo.js';

// Vista. The two arms follow the different street bearings of plot 585508425.
// The edge schedule is specific to the 40 mapped points in this OSM outline.
// Exterior colours, loggia depths and mechanical details are interpretative.
export function createVista(b) {
 const shell=new Batch(),glass=new Batch(),iron=new Batch(),screen=new Batch(),detail=new Batch();
 const out=new T.Group(),rng=random(9141),path=b.foot[0],H=b.height,ground=5.1,roof=H-2.85,levels=b.levels-1,pitch=(roof-ground)/levels;
 const ivory=0xf5f2e9, stone=0xd6d2c8,grey=0x9ca1a1,graphite=0x505664,slate=0x383e47,frame=0x27323a,wood=0xa47353;
 const choose=a=>a[Math.floor(rng()*a.length)];
 const glassHues=[0x65808d,0x597282,0x829bab,0x60788c,0x708e9e,0x859ca4,0x536e7e];
 const curtains=[0xbabbb3,0xcccbc0,0x999d9e,0xd4c3a9];
 const schedule={
 // edge: base, runs [type,start,end,optional colour/length factor], facade width fractions
  0:[stone,['w',.042,.174,wood],['d',.243,.755,graphite],['w',.827,.957,wood]],
  1:[stone,['n',.17,.29],['w',.56,.74,wood],['w',.79,.96]],
  3:[grey,['w',.045,.313,wood],['b',.40,.951,graphite]],
  5:[slate,['n',.19,.79]],
  7:[graphite,['d',.061,.942,ivory]],
  9:[ivory,['w',.07,.42],['w',.583,.934]],
 11:[ivory,['b',.028,.972,ivory]],
 13:[ivory,['b',.017,.804,ivory],['n',.83,.994]],
 14:[ivory,['n',.005,.198],['b',.228,.985,ivory]],
 16:[ivory,['w',.036,.315],['w',.362,.641],['w',.691,.966]],
 18:[ivory,['w',.028,.188],['w',.235,.397],['b',.478,.745,ivory],['w',.825,.973,wood]],
 20:[graphite,['w',.075,.288],['w',.37,.574],['b',.62,.99,graphite]],
 21:[stone,['w',.045,.35],['b',.409,.947,graphite]],
 23:[graphite,['n',.15,.42],['w',.53,.929,wood]],
 24:[stone,['w',.478,.826,wood]],
 26:[graphite,['b',.02,.985,graphite]],
 28:[graphite,['b',.02,.611,graphite],['w',.657,.95]],
 30:[graphite,['w',.10,.81]],
 32:[graphite,['w',.067,.479],['w',.535,.924]],
 33:[stone,['n',.423,.473]],
 35:[slate,['n',.41,.56]],
 37:[stone,['b',.034,.384,graphite],['w',.439,.626,wood],['w',.71,.89]],
 39:[stone,['n',.068,.235],['w',.4,.616,wood]]
 };
 const backing=[2,4,6,8,10,12,15,17,19,22,25,27,29,31,34,36,38];
 const edges=path.map((A,i)=>{
  const B=path[(i+1)%path.length],dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz);
  const xz=(t,d=0)=>[A[0]+t*dx+d*dz/L,A[1]+t*dz-d*dx/L];
  const xyz=(t,y,d=0)=>{const [x,z]=xz(t,d);return [x,y,z]};
  function face(batch,l,r,y,Y,d,c,ctop){
   const k=batch.c.length;
   batch.quad(xyz(l,y,d),xyz(l,Y,d),xyz(r,Y,d),xyz(r,y,d),c);
   if(ctop)batch.c.splice(k+3,6,...mul(ctop,1),...mul(ctop,1));
  }
  function thick(batch,l,r,y,Y,d,w,c,top=c){
   batch.strip(xz(l),xz(r),d+w/2,w,y,Y-y,c,top)
  }
  return {xz,xyz,face,thick,L}
 });
 function elevation(i){
  const {xz,xyz,face,thick,L}=edges[i];
  const [col,...bands]=schedule[i]||[backing.includes(i)?stone:grey];
  const street=[9,11,13,14,16,18].includes(i),seam=[1,3,7,18,21,24,33,37,39].includes(i);
  // Individual broad planes and narrow window runs with bronze spandrels.
  face(shell,0,1,ground,roof,0,col);
  if(i===13||i===14){
   const a=i===13?.82:.001, r=i===13?.999:.22;
   face(iron,a,r,ground,roof,.041,frame)
  }
  if(i===0||i===21){
   // Ventilated technical screens over the vertical stacks on the free ends.
   const l=i===0?.213:.015,r=i===0?.784:.985;
   thick(shell,l,r,roof-.18,H-.17,-3.18,3.54,stone);
   thick(shell,l-.008,r+.008,H-.21,H,-3.28,3.75,ivory);
   face(iron,l+.032,r-.032,roof+.31,H-.49,.374,slate);
   for(let j=0;j<12;j++)face(detail,l+.035,r-.035,roof+.32+j*.145,roof+.39+j*.145,.383,0x596068);
   thick(shell,l,l+.21/L,roof,H-.26,.327,.16,ivory);
   thick(shell,r-.21/L,r,roof,H-.26,.327,.16,ivory);
  }
  if(i===19)face(shell,.059,.088,ground,roof,.031,0xc0bcb2);
  if(seam)for(let f of [1,5,9,13,17,21]){
   let y=ground+f*pitch;
   face(iron,0,1,y,y+.044,.013,mul(col,.59))
  }
  for(const [kind,l,r,accent] of bands){
   if(accent===wood){
    face(detail,l-.005,r+.005,ground,roof,.044,wood);
    for(let f of [0,5,9,13,17,21])face(shell,l-.008,r+.008,ground+f*pitch,ground+f*pitch+.68,.067,col)
   }
   if(['d','b'].includes(kind)){
    face(shell,l-.012,r+.012,ground,roof,.03,slate);
    if(kind==='d')thick(shell,(l+r)*.5-.13/L,(l+r)*.5+.13/L,ground+(i===0?pitch:0),roof,.015,1.59,accent);
    if([3,7,26,37].includes(i)){
     for(const e of [l,r])thick(shell,e-.12/L,e+.12/L,ground,roof,.014,1.46,i===7?stone:col)
    }
   }
  }
  for(let f=0;f<levels;f++){
   const y=ground+pitch*f,top=y+pitch;
   // The ground-level annex abuts the south facade.
   if(i===21&&f===0)face(shell,0,1,y,y+1.23,.019,grey);
   if(i===0&&f===0)face(shell,.235,.761,y,top,.048,stone);
   const band=street&&(f>=levels-3||f===8||f===0);
   if(band){
    face(iron,0,1,y,top,.088,frame);
    const n=Math.max(2,Math.round(L/1.53));
    const base=choose(glassHues);
    for(let j=0;j<n;j++){
     let tone=mul(base,.74+.36*rng());
     face(glass,j/n+.034/L,(j+1)/n-.034/L,y+.34,top-.11,.111,mul(tone,.53),mul(tone,1.19));
     face(glass,j/n+.034/L,(j+1)/n-.034/L,y+.03,y+.29,.111,0x455665)
    }
   }
   if((i===13||i===14)&&!band){
    const l=i===13?.827:.005, r=i===13?.995:.215;
    face(glass,l,r,y+.06,top-.08,.093,0x324958,0x7992a2);
   }
   for(const [kind,l,r,accent] of bands){
    const W=(r-l)*L,isBal=kind==='b'||kind==='d';
    if((band&&!isBal)||(kind==='n'&&(i===13||i===14)))continue;
    if(f===0&&(i===0||i===21))continue;
    const min=y+(isBal?.14:kind==='n'?.77:.86);
    const max=top-(isBal?.29:.65);
    const glassD=band?.154:isBal?.113:.096;
    let n=isBal?(kind==='d'?6:3):kind==='n'?1:2;
    face(iron,l,r,min,max,glassD-.018,frame);
    const base=choose(glassHues),shade=(isBal?.64:1)*(.78+.18*f/levels+rng()*.18);
    for(let pane=0;pane<n;pane++){
     const a=l+(r-l)*pane/n+(pane===0?.077:.036)/L,c=l+(r-l)*(pane+1)/n-(pane===n-1?.077:.036)/L;
     let tone=mul(base,shade*(.77+.39*rng())),isClosed=rng()<.13;
     if(isClosed)tone=mul(choose(curtains),shade*.91);
     face(glass,a,c,min+.071,max-.076,glassD,mul(tone,.61),mul(tone,1.35));
     if(!isClosed&&rng()<.135)face(detail,a,c,max-.15-(max-min)*(.19+.59*rng()),max-.076,glassD+.012,mul(choose(curtains),.67))
    }
    if(!isBal){
     if(kind==='w'){
      const d=glassD+.01;
      thick(detail,l-.038/L,r+.038/L,min-.045,min+.018,.025,d+.099,0x626567,0xa2a8a9);
      face(iron,l,r,max-.1,max-.05,d,0x36393d);
     }
     continue;
    }
    const depth=i===11||i===18?1.77:1.55,outer=depth-.07;
    thick(shell,l,r,y-.139,y+.097,-.02,depth+.02,accent,0xb0a899);
    function rail(a,b){
     const x=a[0],z=a[1],X=b[0],Z=b[1];
     const t=y+.117,Y=t+1.013;
     let k=screen.c.length;
     const c=mul(accent===ivory?0x708391:0x43515b,.73+rng()*.45);
     screen.quad([x,t,z],[x,Y,z],[X,Y,Z],[X,t,Z],mul(c,.77));
     screen.c.splice(k+3,6,...mul(c,1.24),...mul(c,1.24));
     iron.quad([x,Y-.058,z],[x,Y+.009,z],[X,Y+.009,Z],[X,Y-.058,Z],frame)
    }
    const a=xz(l,outer),c=xz(r,outer);
    rail(a,c);rail(xz(l,.104),a);rail(c,xz(r,.104));
    const sp=Math.max(2,Math.round(W/1.27));
    for(let j=0;j<=sp;j++){
     const t=l+(r-l)*j/sp;
     face(iron,t-.022/L,t+.022/L,y+.11,y+1.15,outer+.018,frame)
    }
    face(iron,l,r,y+.098,y+.153,outer+.005,frame);
    if(accent!==ivory)face(detail,l,r,y-.11,y-.055,depth+.005,0x97928c);
    if(f>0&&(f+2*i)%5===0){
     const t=(l+r)/2+(kind==='d'?.19:0);
     thick(detail,t-.15/L,t+.15/L,y+.099,y+.667,.679,.23,0x544e4b);
     thick(detail,t-.39/L,t+.39/L,y+.667,y+.727,.492,.588,0xb79c75);
     for(const side of [-.724,.724]){
      thick(detail,t+(side-.202)/L,t+(side+.202)/L,y+.099,y+.504,.596,.449,0x6a6e6c,0xaea39a);
      const q=t+(side+Math.sign(side)*.164)/L;
      thick(detail,q-.031/L,q+.031/L,y+.49,y+.94,.594,.45,0x827265)
     }
    }
    if(rng()<.18){
     const j=rng()>.5?r-.63/L:l+.63/L;
     thick(detail,j-.223/L,j+.223/L,y+.104,y+.48,.67,.43,0x86664f);
     thick(detail,j-.214/L,j+.214/L,y+.48,y+.87,.683,.4,choose([0x526838,0x68834b,0x426347]))
    }
   }
  }
  // Ground floor doors, shop glass and the covered arcades facing the square.
  face(shell,0,1,.005,ground,0,col);
  const n=Math.max(1,Math.floor(L/1.55));
  if(L>2.65){
   face(iron,.014,.986,.23,ground-.66,.029,frame);
   for(let j=0;j<n;j++){
    const a=.02+.96*(j/n)+.034/L,c=.02+.96*((j+1)/n)-.034/L;
    face(glass,a,c,.27,ground-1.42,.061,0x39464a,choose(glassHues));
    face(glass,a,c,ground-1.32,ground-.73,.061,0x536976);
   }
   if(i!==9&&i!==0){
    const n=Math.ceil(L/6.1);
    for(let j=0;j<n;j++){
     const l=(j+.093)/n;
     thick(shell,l,l+.53/L,.009,ground-.12,.015,.33,stone)
    }
   }
  }
  thick(shell,0,1,.012,.236,-.03,.22,0x827d77);
  thick(shell,0,1,ground-.5,ground,-.08,.38,stone);
  if(i===9||i===32){
   const canopyY=ground-.95;
   thick(detail,.015,.985,canopyY,canopyY+.28,-.04,2.52,slate,0x737878);
   for(let j=0;j<13;j++){
    let t=.03+j*.077;
    thick(detail,t,t+.06/L,canopyY-.04,canopyY,.077,2.24,wood)
   }
   if(i===9){
    // Individually modelled straight strokes on the entry fascia.
    const letters=['0,0 .5,1 1,0','0,0 .2,1 .5,.34 .8,1 1,0','','0,0 .5,1 1,0','.5,0 .5,1','1,0 0,0 0,.5 1,.5 1,1 0,1','0,0 1,0 .5,0 .5,1','0,1 .5,0 1,1'];
    letters[0]='0,0 0,1 .79,1 1,.78 .79,.5 0,.5 .79,.5 .98,.24 .78,0 0,0';
    letters.forEach((v,n)=>{
     if(!v)return;
     const pts=v.split(' ').map(pt=>pt.split(',').map(Number));
     const p=(u,v)=>xyz(.5+(.267*(n-3.5)+(u-.5)*.167)/L,canopyY+.035+(1-v)*.205,2.489);
     for(let j=1;j<pts.length;j++){
      const [x,y]=pts[j-1],[X,Y]=pts[j],len=Math.hypot(X-x,Y-y),dx=(Y-y)*.06/len,dy=(x-X)*.047/len;if(!len)continue;
      detail.quad(p(x-dx,y-dy),p(x+dx,y+dy),p(X+dx,Y+dy),p(X-dx,Y-dy),0xffebce)
     }
     if(n===7)face(detail,.5+(3.5*.267-.043)/L,.5+(3.5*.267+.043)/L,canopyY+.111,canopyY+.13,2.49,0xffebce)
    })
   }
   for(const s of [.10,.90])thick(detail,s-.105/L,s+.105/L,.005,canopyY,1.89,.22,0x6a6d68);
   for(const t of [.5-1.25/L,.5,.5+1.25/L])thick(detail,t-.045/L,t+.045/L,.115,3.55,.069,.096,0x31383c);
   for(const t of [.5-.14/L,.5+.14/L])thick(detail,t-.032/L,t+.032/L,.69,1.88,.17,.066,0xc0ad8e);
   thick(detail,.5-1.3/L,.5+1.3/L,3.42,3.55,.069,.096,0x343b3d);
   for(let j=0;j<2;j++)thick(shell,.05+j*.025,.95-j*.025,j*.075,j*.075+.074,.098,2.03-j*.28,0xbbb2a4);
  }
  // Distinct dark crown above the last three glazed levels.
  thick(shell,0,1,roof-.09,roof+.35,-.1,street?1.69:.29,street?0x3e454d:stone,0x89887f);
  if(street)thick(shell,0,1,roof+.347,roof+.419,-.13,1.867,graphite,0xbab9af);
  if(street&&i<19){
   // A narrow capped parapet ties the glazed upper floors together.
   thick(shell,0,1,roof+.35,roof+.67,-.18,.216,graphite);
   thick(shell,0,1,roof+.67,roof+.739,-.214,.319,0xc0c0b9)
  }
  if(!street&&bands.some(([k])=>k==='b'||k==='d')){
   thick(shell,0,1,roof-.15,roof+.28,-.06,1.72,col,0xa9a89f);
  }
 }
 for(let i=0;i<path.length;i++)elevation(i);
 shell.top([path],roof,0xb0afa8);
 shell.top([path],.005,0xaaa79c);
 const cab=(x,z,w,d,a)=>{
  const u=Math.cos(a),v=Math.sin(a);
  const box=(cx,cz,y,W,D,h,c)=>detail.box(x+u*cx-v*cz,y,z+v*cx+u*cz,W,h,D,c,a);
  box(0,0,roof,w,d,2.58,0x919592);
  box(0,0,H-.27,w+.47,d+.47,.27,0xd7d3c7);
  for(const k of [-1,1]){
   box(0,k*(d/2+.033),roof+.41,w*.73,.076,1.67,0x344048);
   for(let j=0;j<8;j++)box(0,k*(d/2+.088),roof+.51+j*.206,w*.75,.083,.061,0x8c9393)
  }
 };
 cab(30,-196.5,15,6.1,1.72);cab(43.1,-211.8,11.8,7.1,-.218);
 for(const [x,z,rot] of [[26.2,-177.5,.15],[26.8,-181,.15],[56.7,-212.3,-.213],[52,-210.8,-.213],[31.3,-211,.15]]){
  detail.box(x,roof,z,3.57,1.22,2.39,0x9a9e9c,rot);
  detail.box(x,roof+1.22,z,3.74,.11,2.54,0xd4d7d1,rot);
  for(const d of [-.85,.85]){
   let X=x+d*Math.cos(rot),Z=z+d*Math.sin(rot);
   let fan=Array.from({length:16},(_,k)=>[X+.71*Math.cos(k*Math.PI/8),Z+.71*Math.sin(k*Math.PI/8)]);
   detail.top([fan],roof+1.34,0x49515a);
   for(let j=-2;j<=2;j++)detail.box(X+j*.235,roof+1.35,Z,.04,.05,1.27,0xb3b6b3)
  }
 }
 const walk=(A,B)=>{
  let n=Math.max(2,Math.round(Math.hypot(A[0]-B[0],A[1]-B[1])/.8));
  const at=t=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t];
  for(let j=0;j<n;j++)
   detail.strip(at((j+.025)/n),at((j+.975)/n),0,.87,roof+.007,.054,0x93928d,mul(0xc9c6bc,.89+rng()*.16))
 };
 walk([30.75,-174.45],[35.33,-203.56]);walk([35.33,-203.56],[51.57,-207.17]);
 for(let j=0;j<4;j++){
  const h=roof+.11;
  for(const u of [.1,.5,.9])detail.box(27+j*.21-u,roof,-187.8+u*4,.14,.12,.19,0x646e6e);
  detail.strip([27+j*.21,-187.8],[26+j*.21,-183.8],0,.15,h,.12,0x858d90)
 }
 for(const [batch,name,roughness,metalness] of [[shell,'Limestone and graphite elevations',.78,0],[iron,'Mullions and recessed steelwork',.58,.12],[glass,'Apertures and penthouse glazing',.29,.15],[screen,'Smoked glass balconies',.39,.11],[detail,'Lobbies, blinds and roof equipment',.7,.04]]){
  out.add(batch.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness}),name));
 }
 out.name='Vista · Hercegovačka 19';
 return out
}
