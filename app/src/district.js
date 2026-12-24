import {parkVenue} from './park.js';
import {dressBalconies} from './balconies.js';
import {createRetail,updateRetail} from './retail.js';
import {createVista} from './vista.js';
import {createParkview} from './parkview.js';
import {createArcadia} from './arcadia.js';
import {createMagnolia} from './magnolia.js';
import {createSimfonija} from './simfonija.js';
import {secondGardens} from './gardens.js';
import {createAnnex} from './annexes.js';
import {firstGroup,secondGroup,annexes} from './lines.js';
import * as T from 'three';
import D from '../data/district.json';
import planned from '../data/planned.json';
import {extraGrounds} from './grounds.js';
import {createLink,courtyard} from './courtyard.js';
import {sites} from './sites.js';
import {createCar} from './cars.js';
import {portable,stripPreviewAttrs} from './export.js';
import {createResidences} from './residences.js';
import {createTerraces} from './terraces.js';
import {createRiviera,createSpa} from './riviera.js';
import {createPerla} from './perla.js';
import {createPodium} from './podium.js';
import {house} from './houses.js';
import {createKula} from './kula.js';
import {createStation} from './station.js';
import {createGalerija} from './galerija.js';
import {createBridge} from './bridge.js';
import {surroundings} from './environment.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
export const toLocal=(lng,lat)=>[(lng-20.45)*79110,(44.806-lat)*111128];
export const toWGS84=(x,z)=>[20.45+x/79110,44.806-z/111128];
export const data=D;
export const future=planned.map(b=>{
 const xy=b.foot[0].reduce(([x,z],[a,c])=>[x+a/b.foot[0].length,z+c/b.foot[0].length],[0,0]);
 return {...b,id:'plan-'+b.name.split(' ')[1].toLowerCase(),role:'proposed',kind:'apartments',xy,ll:toWGS84(...xy),parts:[],height:Math.round(b.levels*3.25+1.75),address:'',source:'plan',url:b.source}
});
export function createDistrict(){
 const root=new T.Group();root.name='Belgrade Waterfront 7.0';root.userData={lon:20.45,lat:44.806,axes:'X east, Y up, Z south, metres',credit:'© OpenStreetMap contributors (ODbL) https://www.openstreetmap.org/copyright'};
 const env=surroundings(D),bridge=createBridge(),projects=new T.Group(),built=new T.Group(),context=new T.Group(),models=new Map();
 context.name='Surrounding buildings';projects.name='Proposed';built.name='Waterfront';bridge.name='Old Sava Bridge (historical)';
 const construction=sites(D);
 const gardens=secondGardens(D);
 const court=courtyard(D),retail=createRetail(D);env.group.add(gardens,extraGrounds(D),construction,court,retail);
 root.add(env.group,context,built,bridge,projects);bridge.visible=projects.visible=false;
 const special={w838740198:parkVenue,n12539468344:parkVenue,...Object.fromEntries(annexes.map(id=>[id,createAnnex])),
  w585508425:createVista,w585508426:createParkview,w708474050:createArcadia,w708474051:createArcadia,
  w651688611:createMagnolia,w945758810:createSimfonija,w945758809:createSimfonija,
  w609544187:createResidences,w609544186:createResidences,w528243518:createPodium,w777469775:createTerraces,
  w1507560700:createRiviera,w1507560693:createPerla,w1507560694:createSpa,w1507560696:createLink,w1507560697:createLink,w670824807:createKula,w542341429:createGalerija,w23653372:createStation};
 for(let b of [...D.buildings,...future]){
  const original=special[b.id]?special[b.id](b):house(b);
  dressBalconies(original,b);
  if(b.id==='w528243518')original.add(extraGrounds(D,true));
  const slot=new T.Group();slot.name=b.id+' '+b.name;slot.userData={id:b.id,name:b.name,center:b.ll,originXZ:b.xy,height_m:b.height,height_source:b.source,kind:b.kind,individual:!!special[b.id]};
  slot.position.set(b.xy[0],0,b.xy[1]);original.position.sub(slot.position);slot.add(original);
  (b.role==='proposed'?projects:b.role==='context'?context:built).add(slot);
  models.set(b.id,{slot,original,b});
 }
 function resetModel(id){
  const r=models.get(id);if(!r)return;
  r.slot.clear();r.slot.add(r.original);delete r.override;delete r.slot.userData.override;updateRetail(retail,{models});
 }
 function setModel(id,object3d,{yaw=0,scale=1,dx=0,dz=0,dy=0}={}){
  const r=models.get(id);if(!r)throw Error('Unknown building ID');
  const override=new T.Group();override.add(object3d);override.scale.setScalar(scale);override.rotation.y=yaw*Math.PI/180;
  override.position.set(dx,dy,dz);override.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});
  r.slot.clear().add(override);r.override=override;r.slot.userData.override={scale,yaw,dx,dy,dz};updateRetail(retail,{models});return r
 }
 async function loadGLB(id,arrayBuffer,options={}){
  const view=new DataView(arrayBuffer);
  if(view.getUint32(0,true)!==0x46546c67 || view.getUint32(4,true)!==2)throw Error('Expected GLB v2');
  const manifest=JSON.parse(new TextDecoder().decode(new Uint8Array(arrayBuffer,20,view.getUint32(12,true))));
  if([...(manifest.buffers||[]),...(manifest.images||[])].some(a=>a.uri&&!a.uri.startsWith('data:')))throw Error('External GLB resources are disabled');
  const model=await new GLTFLoader().parseAsync(arrayBuffer,'');
  const obj=model.scene;
  if(options.center && manifest.nodes?.[manifest.scenes?.[0]?.nodes?.[0]]?.extras?.id!==id){
   const bounds=new T.Box3().setFromObject(obj),mid=bounds.getCenter(new T.Vector3());
   if(bounds.isEmpty())throw Error('Empty model');
   obj.position.sub(new T.Vector3(mid.x,bounds.min.y,mid.z));
  }
  return setModel(id,obj,options)
 }
 async function exportGLB(id=null){
  if(id==='Promenade'){
   const piece=root.clone(false);piece.name='Sava promenade';
   piece.add(env.quay.clone(),retail.clone());piece.children.forEach(c=>c.visible=true);
   return new GLTFExporter().parseAsync(stripPreviewAttrs(piece),{binary:true,onlyVisible:true,trs:true})
  }
  if(id==='Sedan'||id==='Crossover')return new GLTFExporter().parseAsync(createCar(Number(id==='Crossover')),{binary:true,trs:true});
  if(id==='First_Line'||id==='Second_Line'){
   const river=id==='First_Line',line=root.clone(false),extra=river?court:gardens;
   line.name='Belgrade Waterfront · '+(river?'First line':'Second line');
   for(const key of (river?firstGroup:secondGroup))line.add(models.get(key).slot.clone(true));
   if(extra.visible)line.add(extra.clone());
   return new GLTFExporter().parseAsync(stripPreviewAttrs(line),{binary:true,onlyVisible:true,trs:true})
  }
  let target=id?null:portable(root,D);
  if(id){target=models.get(id).slot.clone(true);target.position.set(0,0,0);target.userData={...target.userData,credit:root.userData.credit}}
  return new GLTFExporter().parseAsync(stripPreviewAttrs(target),{binary:true,onlyVisible:true,trs:true});
 }
 return {root,models,court,retail,gardens,built,context,bridge,projects,construction,...env,setModel,resetModel,loadGLB,exportGLB};
}
