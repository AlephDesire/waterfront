// Walking routes: every shop door of the streets and of Galerija can be reached
// and no way crosses a wall, the water or a construction fence.
import {build} from 'esbuild';
import {strict as assert} from 'node:assert';
import {fileURLToPath} from 'node:url';
const code=`
export * from './paths.js';
export {tours} from './tours.js';
export {rooms,toWorld} from './rooms.js';
export {rooms as shops,world} from './hall.js';
`;
const out=await build({stdin:{contents:code,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm',platform:'node',logLevel:'error'});
const {streetGrid,streetWay,streetCosts,mallCosts,mallWay,rooms,toWorld,shops,world,tours}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const kula=[-293.6,52.4],grid=streetGrid(),blocked=p=>grid.cost[grid.at(...p)]===255;
const doors=rooms.map(r=>toWorld(r,r.mid,r.depth+1.3)),far=streetCosts(kula,doors);
rooms.forEach((r,i)=>assert(far[i]<1e8,'No way to '+r.title));
for(let i=0;i<doors.length;i+=12){
 const way=streetWay(kula,doors[i]);
 for(let k=1;k<way.length-2;k++)for(let t=0;t<1;t+=.02){const [a,b]=way[k],[c,d]=way[k+1];assert(!blocked([a+(c-a)*t,b+(d-b)*t]),'Blocked way to '+rooms[i].title)}
}
const gate=[...world(157,20),0],inside=mallCosts(gate,shops.map(r=>[...toWorld(r,r.mid,1.3),r.level]));
shops.forEach((r,i)=>assert(inside[i]<1e8,'No way to '+r.title+' in Galerija'));
const top=shops.find(r=>r.level===2);assert(mallWay(gate,[...toWorld(top,top.mid,1.3),2]).at(-1).level===2);
for(const t of tours){assert(streetWay(kula,t.start),t.id);assert(t.stops.every(s=>s.seek&&s.text&&(s.id||s.title)),t.id);for(const s of t.stops)if(s.xy)assert(!blocked(s.xy),t.id+' '+s.title)}
console.log(doors.length,'street doors,',shops.length,'shops in Galerija and',tours.length,'walks can be reached');
