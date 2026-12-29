// Run with Node.js. Does not require a WebGL context or network access.
import { readFileSync as file } from 'node:fs';
import { strict as assert } from 'node:assert';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url),read=path=>file(new URL(path,root));
const data=path=>JSON.parse(read(path));
const pkg=data('../package.json'),lock=data('../package-lock.json');
assert.equal(pkg.version,lock.version);
assert.equal(pkg.version,lock.packages[''].version);
console.log(pkg.name,pkg.version);
const {buildings}=data('data/district.json');
const byID=new Map(buildings.map(b=>[b.id,b]));
const geo=data('data/buildings.geojson').features;
assert.equal(buildings.length,byID.size);assert.equal(geo.length,byID.size);
for(const {properties:p} of geo){
 const b=byID.get(p.id);
 assert(b,p.id);
 for(const key of ['role','name','kind','height','source','levels'])assert.equal(p[key],b[key],p.id+' '+key);
 assert.deepEqual([p.east_m,p.south_m],b.xy);
}
// Verify both sets of portable exports without overwriting users' edits.
for(const name of ['catalog','places','infill','mall']){
 execFileSync(process.execPath,[fileURLToPath(new URL('./'+name+'.mjs',import.meta.url)),'--check'],{stdio:'inherit'})
}
// Geographic data and the two independent camera-track formats.
for(const [file,route] of [['walk','promenade'],['cruise','cruise']]){
 const {points,stops}=data('data/'+file+'.json');
 const [path,...views]=data('data/'+route+'.geojson').features;
 const distance=points.slice(1).reduce((d,[x,z],i)=>d+Math.hypot(x-points[i][0],z-points[i][1]),0);
 assert(Math.abs(path.properties.length_m-distance)<.01);
 assert.equal(views.length,8);
 assert.equal(stops.length,views.length);
 assert.equal(points.length,path.geometry.coordinates.length);
 for(const [i,[lng,lat]] of path.geometry.coordinates.entries()){
  const [x,z]=points[i];
  assert(Math.abs((lng-20.45)*79110-x)<.002&&Math.abs((44.806-lat)*111128-z)<.002)
 }
 for(const [i,[name,d,angle,tilt]] of stops.entries()){
  const meta=views[i].properties;
  assert.equal(name,meta.name);assert.equal(d,meta.distance_m);
  assert.equal((180-angle+360)%360,meta.bearing_deg);assert.equal(tilt,meta.tilt_deg);
  assert((!i||d>stops[i-1][1])&&d<=distance+.01);
 }
 console.log(file,Math.round(distance),'m, 8 stops')
}
const spots=data('data/views.json'),pins=data('data/views.geojson').features,scenes=data('data/scenes.json');
assert.equal(spots.length,pins.length);
for(const [i,[name,x,z,y,yaw,tilt,fov]] of spots.entries()){
 const {properties:p,geometry:{coordinates:[lng,lat]}}=pins[i];
 assert(p.index===i&&p.name===name&&p.eye_m===y&&p.tilt_deg===tilt&&p.landscape_fov_deg===fov);
 assert(Math.abs((lng-20.45)*79110-x)<.002&&Math.abs((44.806-lat)*111128-z)<.002);
 assert(Math.abs((180-yaw+360)%360-p.bearing_deg)<.001)
}
assert.equal(scenes.length,new Set(scenes.map(x=>x[0])).size);
for(const [id,title,kind,index,light] of scenes){
 assert(title&&['street','walk','cruise'].includes(kind)&&index>=0&&index<(kind==='street'?spots.length:8));
 assert(['amber','dusk','day'].includes(light));
 assert.equal(read('assets/previews/'+id+'.jpg').readUInt16BE(0),0xffd8)
}
console.log(spots.length,'additional cameras,',scenes.length,'gallery views');
await import('./routes.mjs');
