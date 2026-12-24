// Rebuild portable catalogues from local, versioned data. No network access.
import {readFileSync as file,writeFileSync as write} from 'node:fs';
import {strict as assert} from 'node:assert';
const data=k=>new URL('../data/'+k,import.meta.url), read=k=>JSON.parse(file(data(k+'.json'),'utf8'));
const out=(k,t)=>{
 if(process.argv.includes('--check'))assert.equal(file(data(k),'utf8')===t,true,'Regenerate '+k+' with node tools/places.mjs');
 else write(data(k),t)
};
const places=read('places'),fronts=read('storefronts'),units=read('floorplan').units,views=read('views');
const buildings=new Map(read('district').buildings.map(b=>[b.id,b])),tenants=new Map(places.map(p=>[p.id,p]));
const at=([x,z])=>[+(20.45+x/79110).toFixed(7),+(44.806-z/111128).toFixed(7)];
const center=s=>s.fromXZ.map((v,i)=>(v+s.toXZ[i])/2);
const url=u=>typeof u==='string'&&/^https?:\/\//i.test(u)&&URL.canParse(u);
const summerByID=new Map(),frontByID=new Map(),cameraOwners=new Map();
const terraceSuffix=' · терраса';
function claimCamera(index,title,id){
 assert(Number.isInteger(index)&&views[index],id+' missing camera '+index);
 assert.equal(views[index][0],title,id+' camera '+index);
 assert(!cameraOwners.has(index),id+' duplicates camera '+index+' of '+cameraOwners.get(index));
 cameraOwners.set(index,id)
}
const M='w542341429',rooms=new Map(places.filter(p=>p.bid===M).map(p=>[new URL(p.source).pathname.split('/').filter(Boolean).pop(),p]));
assert.equal(tenants.size,places.length);
assert.equal(rooms.size,places.filter(p=>p.bid===M).length);
for(const s of fronts){
 const p=tenants.get(s.placeID);
 assert(p&&s.key===p.sign&&s.bid===p.bid&&s.source===p.source,s.key);
 assert.equal(p.accuracy,s.accuracy);
 assert.equal(s.photo,p.signPhoto);
 if(s.brandSource!=null)assert(url(s.brandSource),s.key);
 if(s.accuracy==='photo')assert(url(s.photo),s.key);
 else if(s.accuracy==='location'){
  // A location without sign evidence can provide a camera only, or an optional brand sample.
  assert(s.photo==null&&s.markURL==null,s.key);
  assert(s.embedded===true?s.brandSource==null:url(s.brandSource),s.key)
 }else assert(s.bid===M&&s.accuracy==='plan'&&url(s.markURL),s.key);
 assert.equal(s.view,p.view);
 assert(views[p.view]&&views[p.view][0]===s.title,p.name);
 assert(s.height>(s.bottom||0));
 assert(Math.hypot(...s.toXZ.map((v,i)=>v-s.fromXZ[i]))>.15);
 if(!frontByID.has(p.id))frontByID.set(p.id,s);
 if(s.summer){
  assert(!summerByID.has(p.id),p.id+' duplicate terrace geometry');
  assert(Number.isInteger(s.summer.n)&&s.summer.n>0,s.key);
  summerByID.set(p.id,s)
 }
}
const unitByID=new Map();
for(const [slug,level,s,d,x,z,polygon] of units){
 const p=rooms.get(slug);assert(p,slug);
 assert([level,s,d,x,z].every(Number.isFinite));
 assert(polygon.length>=6&&polygon.length%2===0&&polygon.every(Number.isFinite));
 if(!unitByID.has(p.id))unitByID.set(p.id,[x,z])
}
const features=places.map(p=>{
 const b=buildings.get(p.bid);
 assert(b&&p.id&&p.name&&p.category&&url(p.source),p.id);
 assert(['building','photo','plan','location'].includes(p.accuracy),p.id);
 for(const field of ['locationSource','reference','signPhoto','mapSource','osm']){
  if(p[field]!=null)assert(url(p[field]),p.id+' '+field)
 }
 if(p.added!=null)assert(Number.isInteger(p.added)&&p.added>0,p.id);
 assert(p.accuracy!=='plan'||unitByID.has(p.id),p.id);
 assert(p.accuracy!=='photo'||url(p.signPhoto),p.id);
 const s=frontByID.get(p.id);
 assert.equal(!!s,!!p.sign,p.id);
 assert.equal(!!s,p.view!=null,p.id+' facade camera');
 if(s)claimCamera(p.view,s.title,p.id);
 if(p.accuracy==='location'||p.accuracy==='photo')assert(s,p.id);
 const t=p.terrace,summer=summerByID.get(p.id);
 assert.equal(!!summer,t?.view!=null,p.id+' terrace geometry and camera must match');
 if(t){
  assert(url(t.source)&&typeof t.detail==='string'&&t.detail.trim(),p.id+' terrace source and description');
  if(t.photo!=null)assert(url(t.photo),p.id+' terrace photo')
 }
 if(summer){
  claimCamera(t.view,p.name+terraceSuffix,p.id);
  // Two branches can share a name. Verify that the camera faces this branch in model coordinates.
  const [,cx,cz,,yaw,,fov]=views[t.view], [tx,tz]=center(summer);
  const bearing=Math.atan2(tx-cx,tz-cz)*180/Math.PI;
  assert(Math.hypot(tx-cx,tz-cz)<100&&Math.abs((bearing-yaw+540)%360-180)<fov/2,p.id+' terrace camera target')
 }
 const unit=unitByID.get(p.id);
 const gps=Number.isFinite(p.lng)&&Number.isFinite(p.lat);
 const locationKind=s?'model_frontage':unit?'model_unit':gps?'location':'building';
 const coordinates=s?at(center(s)):unit?at(unit):gps?[p.lng,p.lat]:at(b.xy);
 const [x,y]=coordinates;
 assert(x>20.43&&x<20.465&&y>44.795&&y<44.815,p.id);
 return {type:'Feature',id:p.id,geometry:{type:'Point',coordinates},properties:{...p,locationKind,brandSource:s?.brandSource,embedded:s?.embedded}}
});
for(const [i,[title]] of views.entries()){
 if(title.endsWith(terraceSuffix))assert(summerByID.has(cameraOwners.get(i)),title+' orphan terrace camera '+i)
}
const note='Approximate model positions for a district catalogue. See locationKind, source and README.md. © OpenStreetMap contributors (ODbL 1.0), Galerija Belgrade and Belgrade Waterfront.';
out('places.geojson',JSON.stringify({type:'FeatureCollection',note,features},null,1)+'\n');
const fields='id name category detail bid building address floor unit zone entrance website phone accuracy sign view source signPhoto osm mapSource extra locationKind longitude latitude added locationSource reference brandSource embedded lng lat terraceSource terracePhoto terraceDetail terraceView'.split(' ');
const cell=v=>{
 let t=String(v??'').replace(/[\r\n]/g,' ').replace(/"/g,'""');
 if(/^[=+@-]/.test(t)&&t!=='-1')t="'"+t;
 return '"'+t+'"'
};
const rows=features.map(({properties:p,geometry:{coordinates:[longitude,latitude]}})=>{
 const t=p.terrace;
 const row={...p,longitude,latitude,terraceSource:t?.source,terracePhoto:t?.photo,terraceDetail:t?.detail,terraceView:t?.view};
 return fields.map(f=>cell(row[f])).join(',')
});
out('places.csv','\ufeff'+[fields.join(','),...rows].join('\r\n')+'\r\n');
console.log(features.length,'places in',new Set(places.map(p=>p.bid)).size,'buildings,',unitByID.size,'on floor plans,',fronts.length,'facade links,',frontByID.size,'associated places,',places.filter(p=>p.terrace).length,'terraces,',summerByID.size,'terrace cameras');
