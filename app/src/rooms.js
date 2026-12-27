// One record per shopfront that has a room behind it. Named façades come from
// storefronts.json, conditional ones and all room depths from infill.json.
import mapped from '../data/storefronts.json';
import infill from '../data/infill.json';
const short={
 'Zavod za zdravstvenu zaštitu radnika ŽTP-a Beograd':'Zavod za zdravstvenu zaštitu ŽTP',
 'Hello Smile Dental Clinic & Shop':'Hello Smile Dental','Futurino International Preschool':'Futurino Preschool',
 'GUSTO — Exclusive Food & Wine':'GUSTO Food & Wine','Mom’s Traditional Soulfood':'Mom’s Soulfood','BENU apoteka Beograd BW':'BENU apoteka'
};
export const signTitle=s=>short[s.title]||s.title;
const frame=s=>{
 const [x,z]=s.fromXZ,w=Math.hypot(s.toXZ[0]-x,s.toXZ[1]-z),c=(s.toXZ[0]-x)/w,q=(s.toXZ[1]-z)/w;
 const panel=s.markURL?1.19:Math.min(.96,s.height*.226);
 return {...s,w,c,s:q,x,z,lintel:s.height-panel,mid:w/2,guess:s.key.startsWith('in-')}
};
export const rooms=[...mapped.map((s,i)=>({...s,...infill.rooms[i]})),...infill.fronts].filter(s=>s.D>0).map(frame);
rooms.forEach((r,i)=>{r.index=i});
export const conditional=infill.fronts;
export const byPlace=new Map();
for(const r of rooms)if(r.placeID&&!byPlace.has(r.placeID))byPlace.set(r.placeID,r);
// Local metres: u along the glass, v outwards.
export const toWorld=(r,u,v)=>[r.x+r.c*u-r.s*v,r.z+r.s*u+r.c*v];
export const toLocal=(r,x,z)=>[(x-r.x)*r.c+(z-r.z)*r.s,(z-r.z)*r.c-(x-r.x)*r.s];
