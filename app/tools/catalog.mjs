import {localModels} from '../src/lines.js';
import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {strict as assert} from 'node:assert';
import {notes} from '../src/notes.js';
const get=name=>JSON.parse(read(new URL('../data/'+name,import.meta.url),'utf8'));
const dst=name=>new URL('../data/'+name,import.meta.url);
function output(name,body){
 if(process.argv.includes('--check'))assert(read(dst(name),'utf8')===body,'Regenerate '+name+' with node tools/catalog.mjs');
 else write(dst(name),body)
}
function osmURL(id){
 if(id.startsWith('plan-'))return '';
 const type={n:'node',w:'way',r:'relation'}[id[0]];
 assert(type&&/^\d+$/.test(id.slice(1)),id);
 return 'https://www.openstreetmap.org/'+type+'/'+id.slice(1)
}
const D=get('district.json');
const planned=get('planned.json');
const toll=([x,z])=>[+(20.45+x/79110).toFixed(7),+(44.806-z/111128).toFixed(7)];
const features=[];
for(let b of planned){
 const ring=b.foot[0];
 const xy=ring.reduce(([x,z],[a,c])=>[x+a/ring.length,z+c/ring.length],[0,0]);
 const id='plan-'+b.name.split(' ')[1].toLowerCase();
 features.push({type:'Feature',id,properties:{id,name:b.name,source:b.source,schematic:true,levels:b.levels},geometry:{type:'Polygon',coordinates:[[...ring,ring[0]].map(toll)]}});
 D.buildings.push({id,name:b.name,xy,ll:toll(xy),levels:b.levels,role:'proposed',source:'plan',height:Math.round(b.levels*3.25+1.75),url:b.source});
}
output('planned.geojson',JSON.stringify({type:'FeatureCollection',note:'Schematic only. Developer plan interpretation on OpenStreetMap parcel 1370835634. © OpenStreetMap contributors (ODbL 1.0).',features}));
const order={special:0,bw:1,proposed:2,civic:3,context:4};
const ids=new Set();
let rows=[['id','name','role','address','lon','lat','east_m','south_m','height_m','height_source','levels_max','osm_construction_tag','osm_url','reference_url','description_ru','local_glb']];
for(let b of D.buildings.sort((a,b)=>order[a.role]-order[b.role]||a.name.localeCompare(b.name,'en'))){
 if(ids.has(b.id))throw Error('Repeated ID '+b.id);ids.add(b.id);
 const [desc,url]=notes[b.id]||['',b.url||''];
 rows.push([b.id,b.name,b.role,b.address||'',...b.ll,...b.xy.map(n=>n.toFixed(2)),b.height,b.source,b.levels,b.status?'yes':'',osmURL(b.id),url,desc,localModels.includes(b.id)?'models/'+b.id+'.glb':'']);
}
output('catalog.csv','\ufeff'+rows.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n');
console.log(rows.length-1,'building records including',planned.length,'proposals');
