import * as T from 'three';
import {treesForGLB} from './trees.js';
import {carsForGLB} from './cars.js';
export function portable(root,D){
 const obj=root.clone(true);
 const water=obj.getObjectByName('Sava');
 if(water?.material){water.material=water.material.clone();water.material.color.setHex(0x436e71)}
 for(const [name,create] of [['Vegetation',treesForGLB],['Cars',carsForGLB]]){
  const group=obj.getObjectByName(name);
  if(!group)continue;
  if(group.visible&&group.parent.visible)group.parent.add(create(D));
  group.removeFromParent()
 }
 return obj;
}

// Viewer-only window coordinates are removed from the exported scene copy.
export function stripPreviewAttrs(model){
 model.traverse(o=>{
  const g=o.geometry;if(!g?.attributes.bayFrame)return;
  const copy=new T.BufferGeometry();
  copy.setIndex(g.index);
  for(const [k,v] of Object.entries(g.attributes))if(k!=='bayFrame')copy.setAttribute(k,v);
  copy.groups=g.groups;copy.drawRange=g.drawRange;copy.name=g.name;o.geometry=copy;
 });
 return model
}
