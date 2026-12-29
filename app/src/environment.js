import * as T from 'three';
import {Batch,localBox,along,solidMat} from './geo.js';
const at=(x,z,a,u,v)=>[x+Math.cos(a)*u-Math.sin(a)*v,z+Math.sin(a)*u+Math.cos(a)*v];
function staticMesh(group,b,n,casts=false,mat=solidMat){
 if(!b.i.length)return;
 const m=b.mesh(mat,n);m.castShadow=casts;group.add(m);return m
}
import {createPaving} from './paving.js';
import {createQuay} from './quay.js';
import {createTrees} from './trees.js';
import {createCars} from './cars.js';
import {paintMaterial} from './wear.js';
import {createWater} from './river.js';
export function surroundings(D){
 const group=new T.Group(),edge=new Batch(),paint=new Batch(),furniture=new Batch(),haze=new Batch();
 group.name='Public realm';
 edge.wall(D.base[0],-15,-2.22,0x778686);edge.top(D.base,-15,0x7d8c88);
 for(let poly of D.layers.dry)for(let ring of poly)edge.wall(ring,-2.24,0,0x9d998e);
 group.add(createPaving(D));
 for(let [i,key] of ['ao2','ao'].entries())for(let p of D.layers[key])haze.top(p,.02+i*.01,0x23221d);
 for(let [path,width,n] of D.lanes){
  for(let j=0;j<path.length-1;j++){
   let a=path[j],b=path[j+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
   for(let sign of [-1,1])paint.strip(a,b,sign*(width*.5-.34),.105,.056,0,0xced0c5);
   for(let i=1;i<n;i++)for(let d=0;d<l;d+=7.5){
    paint.strip(along(a,b,d/l),along(a,b,Math.min(1,(d+2.9)/l)),width*(i/n-.5),.17,.064,0,0xe2e1cf)
   }
  }
 }
 for(let [x,z,a,l] of D.cross)for(let j=-l/2+.9;j<l/2-.5;j+=.91)paint.strip(at(x,z,a,j,-1.62),at(x,z,a,j,1.62),0,.46,.075,0,0xf5f2e7);
 for(let [p,kind] of D.sport){
  const [x,z,w,d,a]=localBox(p);
  for(let i=0;i<4;i++)paint.strip(p[i],p[(i+1)%4],0,.23,.069,0,0xf9eedf);
  paint.strip(at(x,z,a,0,-d/2),at(x,z,a,0,d/2),0,.18,.069,0,0xf2eee3);
  for(let j=0;j<30;j++)paint.strip(at(x,z,j*.20944,2.4,0),at(x,z,(j+1)*.20944,2.4,0),0,.14,.07,0,0xffefe0);
  for(let k of [-1,1]){
   let [px,pz]=at(x,z,a,k*(w/2-.77),0);furniture.box(px,0,pz,.16,3.8,.16,0x536069,a);furniture.box(px,3,pz,.21,1.2,1.7,0xf0f0ee,a)
  }
 }
 const quay=createQuay(D);group.add(quay);
 for(let [x,z,a] of D.lamps){
  furniture.box(x,.04,z,.138,6.42,.138,0x596062,a);furniture.box(x,6.39,z,.36,.19,1.28,0x899496,a)
 }
 // Thin concentric paving inlays at the square and tower forecourt.
 const plaza=(x,z,rr,col)=>{
  for(let r of rr)for(let i=0;i<64;i++){
   let a=i*Math.PI/32;paint.strip(at(x,z,a,r,0),at(x,z,a+Math.PI/32,r,0),0,.33,.083,0,col)
  }
 };
 plaza(...D.monument,[9,15,20,25],0xc7bdae);
 staticMesh(group,edge,'Embankment');
 staticMesh(group,paint,'Markings',false,paintMaterial());
 staticMesh(group,haze,'Contact shadows',false,new T.MeshBasicMaterial({transparent:true,opacity:.105,vertexColors:true,side:T.DoubleSide,depthWrite:false}));
 staticMesh(group,furniture,'Street furniture',true);
 const trees=createTrees(D),traffic=createCars(D),river=createWater(D);
 group.add(trees,traffic,river);
 return {group,trees,traffic,river,quay}
}
