import os,glob,xml.etree.ElementTree as ET,collections,shapely,math,json,re
from shapely.geometry import Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import unary_union
lon,lat=20.4500,44.8060
sx,sz=79110,111128
def loc(x,y):return (round((float(x)-lon)*sx,2),round((lat-float(y))*sz,2))
def ll(x,z):return (round(x/sx+lon,7),round(lat-z/sz,7))
def tags(e):return {v.get("k"):v.get("v") for v in e.findall("tag")}
nodes={};ntags={};w={};rel={};t={};geom={}
for f in glob.glob('tmp/*.osm'):
 root=ET.parse(f).getroot()
 for n in root.findall('node'):
  k=int(n.get('id'));nodes[k]=loc(n.get('lon'),n.get('lat'))
  if len(n):ntags[k]=tags(n)
 for a in root.findall('way'):
  k=int(a.get('id'));w[k]=[int(n.get('ref')) for n in a.findall('nd')];t[k]=tags(a)
 for a in root.findall('relation'):
  k=int(a.get('id'));rel[k]=(tags(a),[(v.get('type'),int(v.get('ref')),v.get('role'))for v in a.findall('member')])
for k in w:
 p=[nodes[r] for r in w[k]]
 geom[k]=Polygon(p).buffer(0) if len(p)>3 and p[0]==p[-1] else LineString(p)
if __name__=='__main__':
 for k,a in sorted(t.items(),key=lambda i:geom[i[0]].centroid.y):
  g=geom[k];x,z=g.centroid.coords[0]
  if ('building' in a or 'building:part' in a) and ((x<520 and x>-600 and z>-500 and z<440 and g.area>125)or 'BW' in a.get('name','')):
   print(k, '%4d %4d'%(x,z),'area %5d'%g.area, a.get('building','PART'),a.get('building:levels','-'),a.get('height','-'),a.get('name:en',a.get('name','-')), a.get('addr:housenumber',''))
 print('river')
 for k,a in t.items():
  if a.get('water')=='river' or a.get('waterway') in ['riverbank','river'] or 'Савски мост' in a.get('name','') or a.get('name:en')=='Old Sava Bridge':
   print(k,a.get('name'),geom[k].bounds)
 for k,(a,p) in rel.items():
  if a.get('water')=='river' or a.get('waterway')=='riverbank' or 'BW ' in a.get('name',''):print(k,a.get('name'),len(p),p[:5])
