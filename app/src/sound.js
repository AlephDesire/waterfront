// The sound of the district, synthesised in the browser. No recordings are
// loaded. Everything runs through one audio context, created on the first tap.
import places from '../data/places.json';
import {rooms,toWorld} from './rooms.js';
import {random} from './geo.js';
import {air} from './air.js';
import {nearestCar} from './motor.js';
import {crowd} from './walkers.js';
const {hypot,min,max,sin,cos,exp,PI,floor}=Math,clamp=(v,a,b)=>max(a,min(b,v));
const list=Array.isArray(places)?places:places.places,kindOf=new Map(list.map(p=>[p.id,p.category]));
const cafes=rooms.filter(r=>['кафе','ресторан'].includes(kindOf.get(r.placeID))).map((r,i)=>({room:r,at:toWorld(r,r.mid,r.depth+1.5),style:i%4}));
export function createSound({motor,trams,boats,shore}){
 let ctx,out,on=false,beds,music,timer,last=0,seen=null,walked=0,tramNear=false,horn=0,birdAt=0,noise,brown;
 const gainTo=(g,v,t=.35)=>g.gain.setTargetAtTime(v,ctx.currentTime,t);
 function buffers(){
  const n=ctx.sampleRate*4;noise=ctx.createBuffer(1,n,ctx.sampleRate);brown=ctx.createBuffer(1,n,ctx.sampleRate);
  const a=noise.getChannelData(0),b=brown.getChannelData(0);let q=0;
  for(let i=0;i<n;i++){a[i]=Math.random()*2-1;q=.985*q+.17*a[i];b[i]=q*.55}
  // Hide the seam of the loop.
  for(const d of [a,b])for(let i=0;i<2000;i++){const t=i/2000;d[n-2000+i]=d[n-2000+i]*(1-t)+d[i]*t}
 }
 // Eight speakers without words: a voice pitch, two moving formants, syllables.
 function murmur(){
  const rate=16000,n=rate*7,b=ctx.createBuffer(1,n,rate),d=b.getChannelData(0),rnd=random(4021);
  for(let v=0;v<8;v++){
   const base=v%2?178+40*rnd():104+30*rnd();let i=floor(rnd()*rate);
   while(i<n){
    if(rnd()<.17){i+=floor(rate*(.3+.9*rnd()));continue}
    const len=floor(rate*(.1+.15*rnd())),f=base*(.9+.28*rnd()),F1=300+480*rnd(),F2=900+1100*rnd(),amp=[];
    for(let h=1;h<10;h++)amp.push((exp(-(((h*f-F1)/160)**2))+.5*exp(-(((h*f-F2)/240)**2))+.05/h)*.05);
    for(let j=0;j<len&&i+j<n;j++){
     const e=sin(PI*j/len),ph=2*PI*f*(1+.04*j/len)*j/rate;let s=0;for(let h=0;h<amp.length;h++)s+=amp[h]*sin(ph*(h+1));d[i+j]+=s*e
    }
    i+=floor(len*(.85+.3*rnd()))
   }
  }
  return b
 }
 function bed(buffer,filters,pan=false){
  const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;let node=src;const f=[];
  for(const [type,freq,Q=.7] of filters){const q=ctx.createBiquadFilter();q.type=type;q.frequency.value=freq;q.Q.value=Q;node.connect(q);node=q;f.push(q)}
  const g=ctx.createGain();g.gain.value=0;node.connect(g);
  let p=null;if(pan&&ctx.createStereoPanner){p=ctx.createStereoPanner();g.connect(p);p.connect(out)}else g.connect(out);
  src.start(0,Math.random()*3);return {gain:g.gain,filter:f,pan:p?.pan}
 }
 function start(){
  if(ctx)return;
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
  ctx=new Audio();out=ctx.createGain();out.gain.value=0;const squash=ctx.createDynamicsCompressor();squash.threshold.value=-16;out.connect(squash);squash.connect(ctx.destination);
  buffers();
  beds={
   city:bed(brown,[['lowpass',260]]),car:bed(noise,[['bandpass',420,.6]],true),engine:bed(brown,[['lowpass',150]],true),
   tram:bed(brown,[['bandpass',230,.9]],true),rail:bed(noise,[['bandpass',1450,5]],true),
   water:bed(noise,[['bandpass',640,.5]],true),boat:bed(brown,[['bandpass',95,1.3]],true),
   wind:bed(noise,[['bandpass',330,.9]]),rain:bed(noise,[['highpass',1500],['lowpass',7800]]),roof:bed(noise,[['lowpass',620]]),
   talk:bed(murmur(),[['lowpass',2300]],true),cricket:bed(noise,[['bandpass',4300,38]]),rotor:bed(noise,[['bandpass',310,7]]),whirr:bed(noise,[['bandpass',1240,16]])
  };
  const lfo=(p,f,depth)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;g.gain.value=depth;o.connect(g);g.connect(p);o.start()};
  lfo(beds.water.filter[0].frequency,.23,190);lfo(beds.wind.filter[0].frequency,.11,150);
  // Music of the nearest café, heard through its wall or in the room.
  const bus=ctx.createGain(),wall=ctx.createBiquadFilter(),g=ctx.createGain(),pan=ctx.createStereoPanner?.();
  wall.type='lowpass';wall.frequency.value=900;g.gain.value=0;bus.connect(wall);wall.connect(g);if(pan){g.connect(pan);pan.connect(out)}else g.connect(out);
  music={bus,wall:wall.frequency,gain:g.gain,pan:pan?.pan,next:0,step:0,venue:null,level:0}
 }
 function tone(bus,f,t,len,vol,type='sine',bend=0){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(bend)o.frequency.exponentialRampToValueAtTime(f*bend,t+len);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+min(.012,len*.2));g.gain.exponentialRampToValueAtTime(vol*.001,t+len);o.connect(g);g.connect(bus);o.start(t);o.stop(t+len+.02);return o
 }
 function hiss(bus,t,len,vol,freq,Q=.8,type='bandpass'){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;f.type=type;f.frequency.value=freq;f.Q.value=Q;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(vol*.001,t+len);s.connect(f);f.connect(g);g.connect(bus);s.start(t,Math.random()*3,len+.05)
 }
 const placed=(pan)=>{const p=ctx.createStereoPanner?.();if(!p)return out;p.pan.value=clamp(pan,-1,1);p.connect(out);setTimeout(()=>p.disconnect(),6000);return p};
 // Four small bands: chord roots and qualities, tempo and swing.
 const maj=[0,4,7,11,14],min7=[0,3,7,10,14],dom=[0,4,10,14,21];
 const bands=[
  {bpm:92,swing:.64,chords:[[50,min7],[55,dom],[48,maj],[57,min7]]},
  {bpm:122,swing:.5,chords:[[53,maj],[55,dom],[52,min7],[50,min7]],bossa:true},
  {bpm:76,swing:.6,chords:[[51,maj],[48,min7],[53,min7],[46,dom]]},
  {bpm:108,swing:.5,chords:[[45,min7],[50,min7],[43,maj],[52,min7]],bossa:true}
 ];
 const scale=[0,2,3,5,7,9,10],hz=n=>440*2**((n-69)/12);
 function band(){
  if(!on||!music.venue||music.level<.004){music.next=0;return}
  const b=bands[music.venue.style],beat=60/b.bpm,until=ctx.currentTime+.75;
  if(music.next<ctx.currentTime)music.next=ctx.currentTime+.06;
  while(music.next<until){
   const s=music.step++,half=s%2,bar=floor(s/8),[root,q]=b.chords[bar%4],t=music.next,k=s%8,bus=music.bus;
   if(k===0||(b.bossa?k===3||k===6:k===5)&&Math.random()<.8)q.slice(1,4).forEach((n,i)=>{const f=hz(root+12+n);tone(bus,f,t+i*.008,beat*2.1,.085);tone(bus,f*2,t+i*.008,beat*.8,.02);tone(bus,f*4,t,.12,.008)});
   if(b.bossa?k===0||k===3||k===4||k===7:!half)tone(bus,hz(root-12+(k===4?7:k===0?0:[0,3,5,7][floor(Math.random()*4)])),t,beat*.9,.24,'triangle');
   hiss(bus,t,half?.05:.09,half?.028:.045,7200,.7,'highpass');if(k===2||k===6)hiss(bus,t,.16,.055,2300,.5);
   if(bar%8>1&&Math.random()<(half?.3:.46)){const n=root+24+(q===maj?[0,2,4,7,9,11,14]:scale)[floor(Math.random()*7)];tone(bus,hz(n),t,beat*(.7+Math.random()),.075);tone(bus,hz(n)*3,t,.16,.012)}
   music.next+=beat*(half?1-b.swing:b.swing)
  }
 }
 function bird(){
  const t=ctx.currentTime+.05,p=placed(Math.random()*2-1),v=.012+.02*Math.random(),f=2300+2100*Math.random(),n=2+floor(Math.random()*5);
  for(let i=0;i<n;i++)tone(p,f*(1+.12*Math.random()),t+i*(.09+.05*Math.random()),.07,v,'sine',.72+.6*Math.random())
 }
 function bell(pan){const p=placed(pan),t=ctx.currentTime+.03;for(const d of [0,.24])for(const [k,v] of [[1,.09],[2.76,.045],[5.4,.02]])tone(p,1180*k,t+d,.75/k**.4,v)}
 function hoot(pan){const p=placed(pan),t=ctx.currentTime+.05;for(const f of [174,220,261]){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sawtooth';o.frequency.value=f;const q=ctx.createBiquadFilter();q.type='lowpass';q.frequency.value=720;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.045,t+.12);g.gain.setValueAtTime(.045,t+1.3);g.gain.linearRampToValueAtTime(0,t+1.7);o.connect(q);q.connect(g);g.connect(p);o.start(t);o.stop(t+1.8)}}
 function footstep(inside){
  const t=ctx.currentTime+.01,v=.05;
  if(!inside&&air.white>.5){hiss(out,t,.13,v*1.7,2700,.8);hiss(out,t+.05,.1,v,1700,.9)}
  else{hiss(out,t,.055,v*(inside?.7:1),inside?520:760,1.1);tone(out,inside?92:78,t,.06,.05);if(!inside&&air.wet>.5)hiss(out,t+.015,.13,v*.75,3300,.8)}
 }
 // eye: listener; dir: view direction. On the map the listener hovers above.
 function update({eye,dir,walking,inside,mall=null,free,span,active,rotor=0}){
  if(!ctx)return;const now=performance.now();if(now-last<110)return;const dt=min(.5,(now-last)/1000);last=now;
  if(!on)return;
  if(!active){gainTo(out,0,.3);music.level=0;return}
  gainTo(out,.95,.3);
  if(mall)inside=inside||mall;
  const right=[-dir.z,dir.x],norm=hypot(...right)||1,side=(x,z)=>clamp((x*right[0]+z*right[1])/norm/(hypot(x,z)+6),-1,1)*.85;
  const near=(d,r)=>1/(1+(d/r)**2),room=inside?.16:1,night=air.night,people=crowd(),b=beds;
  const set=(k,v,p)=>{gainTo(b[k],v);if(p!==undefined&&b[k].pan)b[k].pan.setTargetAtTime(p,ctx.currentTime,.15)};
  set('rotor',.17*rotor);set('whirr',.045*rotor);if(rotor)for(const [k,f] of [['rotor',235],['whirr',940]])b[k].filter[0].frequency.setTargetAtTime(f*(.8+.3*rotor),ctx.currentTime,.4);
  if(!walking){
   // Over the roofs: a hum of the city, wind and a distant river.
   const low=clamp(1-(span-120)/1300,.25,1);
   set('city',.16*low*(1-.5*night));set('wind',.028+.03*air.snow+.02*air.cover);set('water',.012*low,0);set('rain',.05*air.rain);set('roof',0);set('talk',.05*people*max(0,1-span/260),0);
   for(const k of ['car','engine','tram','rail','boat'])set(k,0);set('cricket',0);music.level=0;gainTo(music,0);music.venue=null;seen=null;
   if(!night&&!air.rain&&!air.snow&&span<420&&now>birdAt){birdAt=now+1800+Math.random()*6000;bird()}
   return
  }
  let [cd,cx,cz]=motor.visible?nearestCar(motor,eye):[1e9,0,0],[td,tx,tz]=trams.group.visible?trams.nearest(eye):[1e9,0,0],[bd,bx,bz,bi]=boats.group.visible?boats.nearest(eye):[1e9,0,0,0];
  // From a roof or a drone everything in the street is further away.
  const up=max(0,eye.y-4)*(mall?0:1);cd=hypot(cd,up);td=hypot(td,up);bd=hypot(bd,up);
  let sd=1e9,sx=0,sz=0;for(const [x,z] of shore){const d=hypot(x-eye.x,z-eye.z);if(d<sd){sd=d;sx=x-eye.x;sz=z-eye.z}}
  if(eye.boat)sd=0;sd=hypot(sd,up);
  const damp=1-.35*air.white;
  set('city',.1*room*damp*(1-.45*night));set('wind',(.016+.03*air.snow+.014*air.cover+min(.04,up*.0004))*room);
  set('car',.17*near(cd,7)*room*damp*(1+.6*air.wet),side(cx,cz));b.car.filter[0].frequency.setTargetAtTime(420+700*air.wet,ctx.currentTime,.5);set('engine',.5*near(cd,8)*room,side(cx,cz));
  set('tram',.75*near(td,13)*room,side(tx,tz));set('rail',.07*near(td,9)*room,side(tx,tz));
  set('water',.085*near(sd,24)*room,sd<2?0:side(sx,sz));set('boat',(bi===1?.8:.6)*near(bd,bi<2?48:30)*room,side(bx,bz));
  set('rain',.12*air.rain*(inside?.12:1));set('roof',.14*air.rain*(inside?1:.25));
  set('cricket',.05*night*(1-air.rain)*(1-air.snow)*(air.hour>20.5||air.hour<5.6?1:0)*near(sd,120)*room);
  if(td<46&&!tramNear){tramNear=true;bell(side(tx,tz))}else if(td>80)tramNear=false;
  if(bi===0&&bd<170&&now>horn){horn=now+75000;hoot(side(bx,bz))}
  // Café: its own music and guests.
  let best=1e9,venue=null;for(const c of cafes){const d=inside===c.room?0:hypot(c.at[0]-eye.x,c.at[1]-eye.z,up);if(d<best){best=d;venue=c}}
  const here=venue&&inside===venue.room,open=air.hour>7&&air.hour<23.7?1:0;
  if(best<60&&(!music.venue||venue===music.venue||best<hypot(music.venue.at[0]-eye.x,music.venue.at[1]-eye.z)*.75||here)){if(music.venue!==venue){music.venue=venue;music.step=0}}
  const m=music.venue,mx=m?m.at[0]-eye.x:0,mz=m?m.at[1]-eye.z:0,md=m?hypot(mx,mz,up):1e9,mine=m&&inside===m.room;
  music.level=md<60&&open?(mine?.5:inside?0:.42*near(md,7.5)):0;gainTo(music,music.level,.3);music.wall.setTargetAtTime(mine?8500:clamp(3000-md*95,650,3000),ctx.currentTime,.3);music.pan?.setTargetAtTime(mine?0:side(mx,mz),ctx.currentTime,.15);
  if(mall)set('talk',.2*people,0);else set('talk',mine?.2*open:(.075*people*near(best,14)+.035*people)*(inside?.25:1)*near(up,25),mine?0:side(mx,mz)*near(md,30));
  if(!inside&&!night&&air.rain<.2&&air.snow<.2&&now>birdAt){birdAt=now+1400+Math.random()*5200;bird()}
  // Footsteps follow the distance covered on foot.
  if(seen&&!eye.boat){const d=hypot(eye.x-seen[0],eye.z-seen[1]);if(d<3){walked+=d;const stride=d/dt>4?1.25:.78;if(walked>stride&&(eye.y<4||inside)&&mall!=='ride'){walked=0;footstep(inside)}}}
  seen=[eye.x,eye.z]
 }
 function toggle(v=!on){
  if(v&&start()===false)return false;
  on=v;
  if(on){ctx.resume();last=0;clearInterval(timer);timer=setInterval(band,260)}
  else if(ctx){gainTo(out,0,.12);clearInterval(timer);setTimeout(()=>{if(!on)ctx.suspend()},700)}
  return on
 }
 document.addEventListener('visibilitychange',()=>{if(ctx&&on)document.hidden?ctx.suspend():ctx.resume()});
 return {update,toggle,get on(){return on},get context(){return ctx},get out(){return out},get music(){return music},get beds(){return beds},cafes}
}
