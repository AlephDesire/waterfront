from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parents[1])
from common import *
from shapely import affinity,ops
from shapely.geometry.polygon import orient
from shapely.geometry import mapping
from shapely.prepared import prep
import random,itertools
random.seed(59)
def pl(g):
 if g.is_empty:return
 if g.geom_type=='Polygon':
  if g.area>.12:yield orient(g,1)
 elif hasattr(g,'geoms'):
  for part in g.geoms:yield from pl(part)
def line(g):
 if g.is_empty:return
 if g.geom_type=='LineString':yield g
 elif hasattr(g,'geoms'):
  for part in g.geoms:yield from line(part)
def pts(r):
 return [[round(x,2),round(y,2)] for x,y in r.coords]
def rings(g):
 return [pts(u)[:-1] for u in [g.exterior,*g.interiors] if len(u.coords)>3]
def polys(g,eps=.12):
 return [rings(p) for p in pl(g.simplify(eps))]
def write(f,d):json.dump(d,open(f,'w'),separators=(',',':'),ensure_ascii=False)
def point(p):return [round(p.x,2),round(p.y,2)]
def num(x,d=0):
 try:return int(x)
 except:return d
def feature(id,g,props,typ='way'):
 return {'type':'Feature','id':id,'properties':{'osm_type':typ,**props},'geometry':mapping(ops.transform(lambda x,y:ll(x,y),g))}
out=affinity.rotate(box(-632,-609,376,707).buffer(-24).buffer(24,quad_segs=8),30,origin=(0,0))
R=box(-1800,-950,650,990)
bank,west=[geom[k].intersection(R) for k in (746984915,1102412544)]
river=Polygon([*bank.coords,*west.coords]).buffer(0)&out
lands=sorted(pl(out-river),key=lambda p:p.centroid.x)
print('lands',[int(p.area)for p in lands])
def layer(n,g,tol=.14):
 D['layers'][n]=polys(g&out,tol)
D={'base':rings(out),'water':polys(river),'layers':{},'bank':[pts(z) for z in line(bank&out)],'buildings':[],'trees':[],'lanes':[],'cars':[],'lamps':[],'cross':[],'sport':[],'sites':[]}
features=[];bgeoms=[];allgeo=[];details=[];polysB={};pathgeo=[]
def model(k,a):
 name=a.get('name:en',a.get('name',''))
 if name.startswith('BW '):return 'bw'
 if k in [670824807,23653372,542341429]:return 'special'
 if k in [585508423,1236345072,1236345070,1030679142,954723109,112567562,1320110603,1320110593,389515225,41310856,1263886804,528243518,1507560694,1507560696,1507560697]:return 'civic'
 return 'context'
roles={670824807:'Kula Beograd',23653372:'Старый вокзал',542341429:'Galerija',112567562:'Старая почта',1320110603:'Школа',1320110593:'Детский сад',389515225:'Palata pravde',41310856:'Ložionica',1263886804:'Переход Kula — Galerija',528243518:'BW Residences · подиум',945758809:'BW Simfonija • 15a',945758810:'BW Simfonija • 15',609544187:'BW Residences A',609544186:'BW Residences B'}
roles.update({1507560694: 'Спа-павильон Riviera и Perla', 1507560696: 'Переход к Perla', 1507560697: 'Переход к Riviera'})
roles.update({585508423: 'Павильон у бульвара · 8', 1236345072: 'Павильон у Vista', 1236345070: 'Павильон у Parkview', 1030679142: 'Галерея у Arcadia', 954723109: 'Павильон у Aurora'})
defaults={23653372:2,670824807:42,112567562:5,389515225:10,41310856:1,1064826230:9,528243518:2}
Ht={670824807:168,23653372:20.3,542341429:26.8,41310856:11,1419196512:11,1263886804:13,1274626413:11,112567562:26,528243518:8.6,389515225:41}
parts={k:b for k,b in t.items() if 'building:part' in b and geom[k].area>20 and b.get('building:levels') and not b.get('indoor')}
t[528243518]=rel[8473298][0]
def getheight(l,typ):
 return round(l*(3.25 if typ=='bw' else 3.38)+(1.75 if typ=='bw' else .8),1)
for k,a in sorted(t.items()):
 if 'building' not in a:continue
 g=geom[k]; x,z=g.centroid.coords[0]
 if g.area<14 or not out.covers(g.centroid) or g.difference(out).area>1 or a.get('location')=='underground' or a.get('building') in ['underground','roof'] or a.get('level','').startswith('-'):continue
 if k==1562282540 or g.geom_type!='Polygon':continue
 typ=model(k,a); addr=' '.join(s for s in [a.get('addr:street'),a.get('addr:housenumber')] if s)
 tag=a['building']; l=num(a.get('building:levels'),defaults.get(k,1 if g.area<190 or tag in ['garages','garage','kiosk'] else 4 if x>150 else 2))
 if k in [1507560694,1507560696,1507560697]:tag='spa' if k==1507560694 else 'bridge'
 name=roles.get(k,a.get('name:en',a.get('name',addr or 'Здание '+str(k))))
 partsL=[];inparts=[]; rec=[]
 for kk,b in parts.items():
  m=geom[kk]
  if k not in [542341429,23653372] and m.intersects(g) and m.intersection(g).area>=.92*m.area:
   lev=num(b.get('building:levels'),1);inparts.append(m)
   for poly in pl(m&g):
    h=num(b.get('height')) or getheight(lev,typ)
    partsL.append([rings(poly.simplify(.12)),lev,h,kk])
   rec.append(feature('w'+str(kk),m,{'id':str(kk),'parent':'w'+str(k),'levels':lev}))
 if len(partsL)>0:
  gaps=g-unary_union(inparts)
  for sl in pl(gaps.buffer(-.15).buffer(.15,quad_segs=1)):
   if sl.area>28:partsL.append([rings(sl.simplify(.3)),1,4.35,0])
  l=max(v[1] for v in partsL)
 ht=Ht.get(k,num(a.get('height')) or max([v[2] for v in partsL] or [getheight(l,typ)]))
 known=bool(a.get('building:levels')or len(partsL)>0 or k==670824807)
 if k==670824807:l=42
 src='SOM' if k==670824807 else 'OSM' if a.get('height') else 'model' if k in Ht else 'levels' if known else 'estimate'
 if k in [585508425,585508426,708474050,708474051]:ht=82;src='BW'
 center=point(g.centroid) if k!=670824807 else point(geom[933848544].centroid)
 coords=list(ll(*center)); 
 o={'id':'w'+str(k),'name':name,'role':typ,'kind':tag,'xy':center,'ll':coords,'levels':l,'height':ht,'source':src,'mapped':known,'address':addr,'area':round(g.area),'foot':rings(orient(g.simplify(.13),1)),'parts':partsL,'status':tag=='construction'}
 if k in [585508425,585508426]:o.update(osm_levels=l,levels=24)
 D['buildings'].append(o); bgeoms.append(g);polysB[k]=g
 features.append(feature(o['id'],g,{kk:q for kk,q in o.items()if kk not in ['foot','parts','xy','ll']}|{'lon':coords[0],'lat':coords[1],'east_m':center[0],'south_m':center[1]}))
 details.extend(rec)
print('buildings',collections.Counter(b['role'] for b in D['buildings']),len(details))
for k in [972051365]:
 details.append(feature('w'+str(k),geom[k],{'id':str(k),'parent':'w'+str(542341429 if k==972051365 else 670824807),'levels':num(t[k]['building:levels'])}))
features.sort(key=lambda f:f['properties']['name'])
def geo(f,fs):
 write('data/'+f+'.geojson',{'type':'FeatureCollection','attribution':'© OpenStreetMap contributors | https://openstreetmap.org/copyright','license':'ODbL-1.0','features':fs})
geo('buildings',features);geo('parts',details)
blocks=unary_union(bgeoms)
groups=collections.defaultdict(list); cars=[];row=[];lamps=[];trees=[];plaza=[];cross=[]; unique={}
def place(g,group):groups[group].append(g)
def sample(g,d,i):
 m=g.interpolate(d);a=g.interpolate(max(0,d-1));b=g.interpolate(d+1)
 ang=math.atan2(b.y-a.y,b.x-a.x)
 return [round(m.x-math.sin(ang)*i,2),round(m.y+math.cos(ang)*i,2),round(ang,4)]
for k,a in t.items():
 g=geom[k]
 if not g.intersects(out):continue
 if g.area>0 and 'building' not in a and 'building:part' not in a:
  what=None
  if a.get('leisure') in ['park','garden','dog_park']:what='park'
  if a.get('landuse')=='grass':what='grass'
  if a.get('amenity')=='parking' and a.get('parking')not in ['underground','multi-storey']:what='parking'
  if a.get('landuse')=='construction':
   what='earth'
   if g.area>5500 and g.within(lands[-1]) and k in [428249380,1370835633,1370835634,1523740813]:D['sites'].append([k,point(g.centroid),rings(orient(g,1))])
  if a.get('area:highway'):what='plaza'
  if a.get('leisure')=='playground':what='play'
  if a.get('leisure')=='pitch':
   what='sport'
   if out.contains(g):D['sport'].append([pts(g.minimum_rotated_rectangle.exterior)[:4],a.get('sport')])
  if a.get('amenity')=='fountain' or a.get('natural')=='water':what='basin'
  if what:
   place(g,what)
   pathgeo.append(feature('w'+str(k),g&out,{'kind':what,'name':a.get('name:en',a.get('name',''))}))
 if a.get('natural')=='tree_row':
  for j in range(0,int(g.length),9):trees.append(point(g.interpolate(j)))
 h=a.get('highway')
 if not h or g.geom_type!='LineString' or a.get('indoor') or a.get('tunnel')in['yes','building_passage'] or a.get('location')=='underground' or a.get('level','0') not in ['0','0.0','ground'] or a.get('layer','0') in ['-1','-2','-3'] or h in ['proposed','corridor','platform','elevator','trunk','trunk_link'] or a.get('bridge')=='yes':continue
 if h=='construction' and (not a.get('construction') or a.get('construction')=='tram'):continue
 hw=a.get('construction',h)
 if hw=='construction':continue
 szr=1 if a.get('oneway')=='yes' else 2
 nl=min(6,num(a.get('lanes'),szr if hw not in ['secondary','primary'] else szr+1))
 width={ 'steps':2.8,'footway':2.15,'path':1.7,'pedestrian':6,'cycleway':2.35,'service':3.7,'track':3}.get(hw,max(4.5,nl*3.1+.4))
 if 'променада' in a.get('name','').lower()and hw!='cycleway':width=7.6
 if 'width'in a:
  try:width=float(a['width'])
  except:pass
 what='street'if hw not in ['steps','footway','path','pedestrian','cycleway','service','track']else 'alley'if hw in ['service','track']else 'cycle' if hw=='cycleway' else 'walk'
 if h=='construction':what='works'
 for q in line(g&out):
  if q.length<.2:continue
  pathgeo.append(feature('w'+str(k)+'-'+str(len(pathgeo)),q,{'kind':what,'name':a.get('name:sr-Latn',a.get('name','')),'width_m':width,'osm_id':k,'highway':h}))
  place(q.buffer(width/2,quad_segs=3),what)
  if what=='street' and q.length>9:
   if nl>1:
    D['lanes'].append([pts(q.simplify(.12)),round(width,2),nl])
    for j in range(random.randint(4,22),int(q.length-3),random.randint(22,39)):
     cars.append(sample(q,j,(random.randint(0,nl-1)+.5-nl/2)*width/nl))
   for j in range(7,int(q.length),12):
    for sign in [-1,1]:
     if random.random()>.34:row.append(sample(q,j,(width/2+2.55)*sign)[:2])
   for j in range(12,int(q.length),32):lamps.append(sample(q,j,width/2+.63))
  if what=='walk' and a.get('footway')=='crossing' and q.length>3:
   cross.append([*sample(q,q.length/2,0),round(min(q.length,28),2)])
  if 'променада' in a.get('name','').lower() and what=='walk':
   for j in range(5,int(q.length),9):
    u=sample(q,j,width/2+1.85)[:2];v=sample(q,j,-width/2-1.85)[:2]
    row.append(u if bank.distance(Point(u))>bank.distance(Point(v))else v)
   for j in range(7,int(q.length),23):lamps.append(sample(q,j,width/2-.5))
area={s:unary_union(groups[s])&out for s in ['street','alley','walk','cycle','park','grass','sport','play','earth','parking','plaza','basin','works']}
land=out-river;street=area['street'];roads=street|area['alley']
layer('dry',land)
layer('west',lands[0])
layer('shore',bank.buffer(19)&land)
layer('park',area['park'])
layer('earth',area['earth']-blocks)
layer('plaza',area['plaza'])
layer('grass',area['grass'])
layer('parking',area['parking'])
layer('verge',street.buffer(3.55,quad_segs=3))
layer('walk',(area['walk']|bank.buffer(6))&land)
for s in ['play','sport','cycle','basin','works']:layer(s,area[s]&land)
layer('curb',roads.buffer(.43,quad_segs=2))
layer('road',roads)
layer('rim',bank.buffer(.56)&land)
layer('ao2',blocks.buffer(4.3,quad_segs=2),.36)
layer('ao',blocks.buffer(1.7,quad_segs=2),.3)
geo('surroundings',pathgeo+[feature('r535556',river,{'kind':'river','name':'Sava'},'relation'),feature('w145575861',geom[145575861],{'kind':'historic_bridge_axis','name':'Stari savski most'})])
for k,a in ntags.items():
 if a.get('natural')=='tree':trees.append(list(nodes[k]))
safe=prep(land.buffer(-3)-blocks.buffer(2.5)-roads.buffer(.75)-area['sport']-area['basin']-area['cycle']-area['works'])
safegreen=prep(lands[0].union(area['park']).union(area['grass']).buffer(-1.5)-area['walk'].buffer(.5)-area['earth'])
def canplant(p,r=5):
 x,y=p;ix=int(x//6);iy=int(y//6)
 for i in range(ix-1,ix+2):
  for j in range(iy-1,iy+2):
   if any((x-qx)**2+(y-qy)**2<r*r for qx,qy in unique.get((i,j),[])):return False
 unique.setdefault((ix,iy),[]).append(p);return True
for p,mode in itertools.chain(((v,1) for v in trees),((v,2) for v in row),(([round(random.uniform(-940,610),1),round(random.uniform(-835,815),1)],3) for _ in range(20200))):
 pt=Point(p)
 if mode==3 and not safegreen.contains(pt):continue
 if safe.contains(pt) and canplant(p,5.9 if mode==3 else 5.2):
  D['trees'].append([*p,round(random.uniform(6,11.9) if mode!=2 else random.uniform(5.3,8.3),2),mode])
safel=prep(land.buffer(-1)-blocks.buffer(1))
D['cars']=[p for p in cars if safel.contains(Point(p[:2]))];D['lamps']=[p for p in lamps if safel.contains(Point(p[:2]))]
D['cross']=[p for p in cross if roads.contains(Point(p[:2]))]
D['park']=rings(geom[719666703]);D['monument']=nodes[8287534001]
print('totals',[(s,len(D[s]))for s in D])
print('Outside',[(b['name'],b['id']) for b in D['buildings'] if b['role']=='context' and b['area']>1000])
write('data/district.json',D)
