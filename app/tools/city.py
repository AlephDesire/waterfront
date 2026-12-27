"""Build data/city.json and assets/city.webp: the surroundings of the district seen from above.

Usage: python app/tools/city.py DIR
DIR holds b.json (buildings), l.json (streets, parks, woods, rails) and w.json
(water of a wider area), all "out geom" answers of the Overpass API.
Every building becomes one or more turned boxes, so the browser can draw the city as instances.
"""
import json,sys,math,base64,random
import numpy as np
from shapely.geometry import Polygon,LineString,MultiPolygon,box
from shapely.ops import unary_union,polygonize
from shapely.prepared import prep
from shapely import affinity
from PIL import Image,ImageDraw,ImageFilter
D=sys.argv[1];lon,lat,sx,sz=20.45,44.806,79110,111128
loc=lambda g:((g['lon']-lon)*sx,(lat-g['lat'])*sz)
load=lambda n:json.load(open(f'{D}/{n}.json',encoding='utf8'))['elements']
def shape(e):
    if e['type']=='way':
        p=[loc(g) for g in e['geometry']];return Polygon(p).buffer(0) if len(p)>3 else None
    out={'outer':[],'inner':[]}
    for m in e.get('members',[]):
        if m.get('geometry') and m['type']=='way':out['inner' if m.get('role')=='inner' else 'outer'].append(LineString([loc(g) for g in m['geometry'] if g]))
    o=unary_union(list(polygonize(unary_union(out['outer'])))) if out['outer'] else None
    if o is None or o.is_empty:return None
    i=unary_union(list(polygonize(unary_union(out['inner'])))) if out['inner'] else Polygon()
    return o.difference(i).buffer(0)
def num(v):
    try:return float(str(v).split()[0].replace(',','.').replace('m',''))
    except Exception:return 0
polys=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>0]
district=json.load(open('app/data/district.json',encoding='utf8'))
base=Polygon(district['base'][0],district['base'][1:]).buffer(0)
R=2560;WIDE=7000;area=box(-R,-R,R,R);far=box(-WIDE,-WIDE,WIDE,WIDE)
# ---- Water and land ----
water=[]
for e in load('w'):
    clipped=None
    if e['type']=='relation':
        # Rivers leave the downloaded box. Lines that are whole ways still close at their far ends.
        clipped=shape(e)
    else:clipped=shape(e)
    if clipped is not None and clipped.area>2500:water.append(clipped)
water=unary_union(water).intersection(far).buffer(3).buffer(-3).simplify(2.2)
own=unary_union([Polygon(p[0],p[1:]) for p in district['water']]).buffer(0)
outer=water.difference(base.buffer(-.02));land=far.difference(water).difference(base)
rings=lambda g:[[[[round(x,1),round(z,1)] for x,z in r.coords[:-1]] for r in [p.exterior,*p.interiors]] for p in polys(g) if p.area>400]
# ---- Bridges over the rivers ----
bridges=[];pylon=None;wet=prep(outer)
for e in load('l'):
    t=e.get('tags',{})
    if t.get('bridge') in(None,'no') or not('highway' in t or 'railway' in t):continue
    l=LineString([loc(g) for g in e['geometry']])
    if l.length<120 or not wet.intersects(l) or l.intersection(outer).length<60 or l.intersection(base).length>.4*l.length:continue
    w=round(num(t.get('width')) or max(6 if 'railway' in t else 8,3.6*num(t.get('lanes'))+2),1)
    bridges.append([w,[[round(x,1),round(z,1)] for x,z in l.simplify(1).coords]])
    print('bridge',t.get('name') or t.get('bridge:name'),t.get('highway') or t.get('railway'),w,round(l.length),[round(v) for v in l.centroid.coords[0]])
# ---- Buildings ----
random.seed(5)
def pieces(p,depth=0):
    r=p.minimum_rotated_rectangle
    if r.geom_type!='Polygon' or r.area<12:return []
    c=list(r.exterior.coords);a=math.dist(c[0],c[1]);b=math.dist(c[1],c[2])
    if p.area/r.area>.8 or depth>3 or p.area<130:
        k=math.sqrt(min(1,p.area/r.area*1.06));t=math.atan2(c[1][1]-c[0][1],c[1][0]-c[0][0]);o=r.centroid
        if b>a:a,b,t=b,a,t+math.pi/2
        return [(o.x,o.y,a*k,b*k,t%math.pi)]
    # Cut across the longer side and fit each half again.
    i=0 if a>b else 1;m0=[(c[i][k]+c[i+1][k])/2 for k in (0,1)];j=(i+2)%4;n=c[j+1] if j+1<len(c) else c[1];m1=[(c[j][k]+n[k])/2 for k in (0,1)]
    d=(m1[0]-m0[0],m1[1]-m0[1]);l=math.hypot(*d);d=(d[0]/l,d[1]/l);W=max(a,b)+5
    half=Polygon([m0,m1,(m1[0]+d[1]*W,m1[1]-d[0]*W),(m0[0]+d[1]*W,m0[1]-d[0]*W)])
    out=[]
    for g in (p.intersection(half),p.difference(half)):
        for q in polys(g):
            if q.area>25:out+=pieces(q,depth+1)
    return out
inner=prep(base.buffer(-3));rows=[]
OLD=(200,-900)
for e in load('b'):
    p=shape(e);t=e['tags']
    if p is None or p.is_empty:continue
    c=p.centroid;d=math.hypot(c.x,c.y)
    if p.area<(45 if d<900 else 75 if d<1700 else 110) or not area.contains(c) or inner.contains(c) or t.get('location')=='underground':continue
    kind=t.get('building');low=kind in('house','detached','garage','garages','shed','hut','kiosk','roof','service','bungalow','semidetached_house')
    west=c.x<-300 and c.y<900 and c.x+.35*c.y< -200
    h=num(t.get('height')) or num(t.get('building:levels'))*3.15+1.2*bool(num(t.get('building:levels')))
    if not h:h=(3.2 if kind in('garage','garages','shed','roof','kiosk') else 6.5) if low or p.area<130 else random.choice([10,13,16,19]) if not west else random.choice([8,14,20,26])
    # Pitched red roofs for the low old streets, flat ones for blocks and offices.
    pitched=h<24 and p.area<900 and not west and kind not in('garage','garages','kiosk','roof','industrial','commercial','retail','office','warehouse')
    for x,z,a,b,r in pieces(p):
        if b<3:continue
        rows.append((x,z,a,b,r,min(h,250),pitched and b<24))
rows.sort(key=lambda r:-(r[2]*r[3]*r[5]))
q=np.array([[round(x*8),round(z*8),round(a*16),round(b*16),round(r*10000),round(h*32)*2+int(f)] for x,z,a,b,r,h,f in rows],dtype=np.int64)
assert abs(q[:,:5]).max()<32768 and q[:,5].max()<65536
packed=base64.b64encode(q.astype(np.uint16).astype('<u2').T.tobytes()).decode()
json.dump({'source':'© OpenStreetMap contributors, ODbL 1.0','extent':R,'wide':WIDE,'count':len(rows),'boxes':packed,'bridges':bridges,'water':rings(outer),'land':rings(land)},open('app/data/city.json','w',encoding='utf8'),separators=(',',':'),ensure_ascii=False)
# ---- Ground: red = streets, green = parks and woods, blue = rails and yards ----
N=2048;K=2;im=[Image.new('L',(N*K//2*2,N*K//2*2)) for _ in range(3)];dr=[ImageDraw.Draw(i) for i in im];s=N*K/(2*R)
px=lambda pts:[((x+R)*s,(z+R)*s) for x,z in pts]
width={'motorway':22,'trunk':20,'primary':17,'secondary':14,'tertiary':11,'residential':7.5,'unclassified':7.5}
for e in load('l'):
    t=e.get('tags',{})
    if 'highway' in t:
        if t.get('tunnel')=='yes':continue
        dr[0].line(px([loc(g) for g in e['geometry']]),fill=255,width=max(2,round(width[t['highway']]*s)),joint='curve')
    elif 'railway' in t:
        if t.get('tunnel')!='yes':dr[2].line(px([loc(g) for g in e['geometry']]),fill=255,width=max(2,round(4*s)))
    elif t.get('natural')!='water':
        g=shape(e)
        for p in polys(g) if g is not None else []:
            v=255 if t.get('natural')=='wood' or t.get('landuse')=='forest' else 205 if 'leisure' in t else 150
            dr[1].polygon(px(p.exterior.coords),fill=v)
            for r in p.interiors:dr[1].polygon(px(r.coords),fill=0)
Image.merge('RGB',im).resize((N,N),Image.LANCZOS).save('app/assets/city.webp',quality=58,method=6)
print(len(rows),'boxes',sum(r[6] for r in rows),'pitched; json',len(open('app/data/city.json').read())//1024,'KB; water',round(outer.area/1e6,2),'km2',outer.bounds,'pts',sum(len(r) for p in rings(land) for r in p))
Image.open('app/assets/city.webp').resize((900,900)).save(D+'/city.png')
t=Image.new('RGB',(900,900),'#8a8');w=ImageDraw.Draw(t);f=900/(2*WIDE)
for p in polys(water):
    w.polygon([((x+WIDE)*f,(z+WIDE)*f) for x,z in p.exterior.coords],fill='#48a')
    for r in p.interiors:w.polygon([((x+WIDE)*f,(z+WIDE)*f) for x,z in r.coords],fill='#8a8')
w.rectangle([(WIDE-R)*f,(WIDE-R)*f,(WIDE+R)*f,(WIDE+R)*f],outline='red');t.save(D+'/water.png')
