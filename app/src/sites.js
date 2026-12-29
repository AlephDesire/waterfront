// Illustrative construction equipment on OSM construction parcels.
import * as T from 'three';
import {Batch,random} from './geo.js';
import {drawn} from './plots.js';
export function sites(D){
 const group=new T.Group();group.name='Construction sites';
 const known=new Set(D.sites.map(s=>s[0]));
 for(const [id,X,Z,angle,ring] of drawn(known)){
  const B=new Batch(),rnd=random(id);
  const slab=0xb9b5aa,steel=0x5d6668,rust=0x8c5a40,ochre=0xe59a25;
  const box=(...p)=>B.box(...p);
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/12);
   for(let j=0;j<n;j++){
    if(i===2&&j===0)continue;
    let at=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n];
    B.strip(at(j),at(j+1),0,.15,.13,1.96,j%4?0xbbc5c6:0x668392,steel);
    box(at(j)[0],.13,at(j)[1],.21,2.1,.21,steel);
   }
  }
  function base(x,z,w,d){
   box(x,.13,z,w+4,.04,d+4,0xa18b72);
   box(x,.18,z,w,.36,d,slab);
   for(let i=-1;i<=1;i+=2){
    box(x,.54,z+i*(d/2-.28),w,.81,.56,0xa7a497);
    box(x+i*(w/2-.28),.54,z,.56,.81,d,0xa7a497);
   }
   for(let i=x-w/2+3;i<x+w/2-2;i+=6){
    box(i,.55,z,.19,.04,d-1,rust);
    for(let j=z-d/2+3;j<z+d/2-1;j+=6){
     box(i,.56,j,.87,.91,.87,0x93918a);
     box(i-.25,1.47,j,.13,1.72,.13,rust);
     box(i+.25,1.47,j,.13,1.72,.13,rust);
    }
   }
   for(let j=z-d/2+3;j<z+d/2-2;j+=6)box(x,.56,j,w-1,.04,.2,rust);
   box(x,.56,z,6,2.68,5,0xa5a39a);box(x,3.24,z,5.25,.04,4.28,steel);
  }
  function offices(x,z,n){
   for(let i=0;i<n;i++)for(let j=0;j<(i===0?1:2);j++){
    let a=x+i*6.6,y=.14+j*2.83;
    box(a,y,z,6.41,2.72,3.21,0xe3e1d4);
    box(a,y+2.72,z,6.49,.12,3.33,0x46688b);
    box(a-1,y+1.12,z+1.61,2.6,.97,.08,0x4d6371);
    box(a+2,y,z+1.61,1.09,2.34,.08,0x5c7d8c);
   }
  }
  function stacks(x,z,n){
   for(let i=0;i<n;i++)for(let j=0;j<3;j++){
    const a=x+i*8.5,b=z+j*2.94,h=.62+rnd()*1.7;
    box(a,.13,b,7,h,2,[0xa07359,0x9ca5a5,0xddd4c4,0xad875b][Math.floor(rnd()*4)]);
    for(const s of [-2,2])box(a+s,.14,b,.13,h+.04,2.07,steel);
   }
  }
  function crane(x,z,h){
   const beam=(a,b,t,col=ochre)=>{
    let axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    let u=new T.Vector3(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize().multiplyScalar(t/2);
    let v=axis.clone().cross(u);
    function edge(p,i){return new T.Vector3(...p).addScaledVector(u,i<2?1:-1).addScaledVector(v,i===1||i===2?1:-1).toArray()}
    for(let i=0;i<4;i++){let j=(i+1)%4;B.quad(edge(a,i),edge(a,j),edge(b,j),edge(b,i),col)}
   };
   box(x,.13,z,6,1.2,6,slab);
   let foot=[[-1,-1],[1,-1],[1,1],[-1,1]];
   for(let i=0;i<4;i++){
    let [a,b]=foot[i],[c,d]=foot[(i+1)%4];
    box(x+a,1,z+b,.28,h-1,.28,ochre);
    for(let j=0;j<16;j++){
     let y=1+j*(h-1)/16;
     beam([x+a,y,z+b],[x+c,y,z+d],.14);
     beam([x+a,y,z+b],[x+c,y+(h-1)/16,z+d],.15);
    }
   }
   box(x,h,z,3.8,1.32,3.8,0xc7801d);
   box(x+1.5,h+1.32,z+1.28,2.32,2.54,1.5,0xf5ebca);
   box(x+1.5,h+2.27,z+1.28,2.36,1.32,1.55,0x45596b);
   let y=h+4;
   for(let s of [-1,1]){
    box(x+14,y,z+s,60,.28,.22,ochre);
    beam([x-1,y,z+s],[x,y+8,z],.22);
    beam([x+1,y,z+s],[x,y+8,z],.22);
    for(let j=-16;j<44;j+=3){
     beam([x+j,y,z+s],[x+j+1.5,y+1.85,z],.14);
     beam([x+j+1.5,y+1.85,z],[x+j+3,y,z+s],.14);
    }
   }
   box(x+14,y+1.85,z,60,.20,.2,ochre);
   for(let j of [-15,21,39])beam([x,y+8,z],[x+j,y+1.85,z],.113,steel);
   for(let j=-15;j<=-11;j+=1.09)box(x+j,y-1.6,z,1.02,3.1,2.6,steel);
   box(x+23,y-.72,z,2.3,.8,2.15,ochre);
   for(let j of [-.26,.26])box(x+23+j,y-23,z,.077,22.4,.077,steel);
   box(x+23,y-24,z,1.05,1,.75,ochre);
  }
  if(id===1370835634){
   base(-56,-36,62,32);base(31,-35,57,38);base(26,41,38,53);
   offices(-78,-62,5);stacks(-47,8,4);stacks(15,80,4);stacks(53,-62,3);
   crane(-10,-19,57);
  }else if(id===1523740813){
   base(12,-44,67,37);base(-31,36,49,59);base(21,27,24,46);
   offices(0,-77,6);stacks(-45,-17,4);stacks(52,-67,4);stacks(-43,76,6);
   crane(-19,-8,44);
  }else if(id===1370835633){
   base(6,-26,29,30);base(-7,28,47,18);offices(-5,-52,4);stacks(-39,21,1);
  }else if(id===1317535153){
   base(-43,-3,57,34);base(23,-5,50,33);offices(-56,24,6);stacks(60,-20,3);stacks(9,24,4);
  }else{
   base(-56,-32,39,26);base(29,36,61,31);offices(6,61,5);stacks(28,-14,4);
  }
  const plot=new T.Group();plot.name=id===1370835634?'plot19':'plot-'+id;
  plot.add(B.mesh(undefined,'Illustrative works '+id));plot.position.set(X,0,Z);
  plot.rotation.y=-angle*Math.PI/180;group.add(plot);
 }
 return group;
}
