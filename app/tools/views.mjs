import {readFileSync as read, writeFileSync as write} from 'node:fs';
const path=new URL('../data/',import.meta.url);
const views=JSON.parse(read(new URL('views.json',path),'utf8'));
const features=views.map(([name,x,z,y,yaw,tilt,fov],index)=>({
 type:'Feature', geometry:{type:'Point',coordinates:[+(20.45+x/79110).toFixed(8),+(44.806-z/111128).toFixed(8)]},
 properties:{index,name,east_m:x,south_m:z,eye_m:y,bearing_deg:+(((180-yaw)%360+360)%360).toFixed(3),tilt_deg:tilt,landscape_fov_deg:fov}
}));
write(new URL('views.geojson',path),JSON.stringify({type:'FeatureCollection',features},null,2)+'\n');
