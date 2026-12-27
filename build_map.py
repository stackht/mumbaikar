from pathlib import Path
import math,json,xml.etree.ElementTree as ET
def tags(e):return {t.get('k'):t.get('v') for t in e.findall('tag')}
data=[]
for i in range(37):
 tree=ET.parse(Path('map-source')/(('fixed' if i in (1,6,9) else '')+str(i)+'.osm'))
 nodes={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in tree.findall('node')}
 stations=[n for n in tree.findall('node') if tags(n).get('railway') in ('station','halt')]
 n=next((n for n in stations if tags(n).get('ref') in ('DDR','GTR','PL')),stations[0])
 lat,lon=nodes[n.get('id')]
 ways=[]
 rail=[]
 for w in tree.findall('way'):
  t=tags(w)
  points=[((b-lon)*105000,(a-lat)*111000) for a,b in [nodes[k.get('ref')] for k in w.findall('nd')]]
  if t.get('railway')=='rail':
   for (x,y),(u,v) in zip(points,points[1:]):
    if abs(y-v)>5:rail.append((math.hypot(x,y),math.atan((u-x)/(v-y))))
  ways.append((t,points))
 a=min(rail)[1] if rail else 0
 out=dict(name=tags(n).get('name'),center=[lat,lon],buildings=[],roads=[],bridges=[])
 for t,points in ways:
  p=[[round((-x*math.cos(a)+y*math.sin(a))*.32,1),round((y*math.cos(a)+x*math.sin(a))*.32,1)] for x,y in points]
  if not p:continue
  if 'building' in t and t['building']!='roof' and len(p)>3 and p[0]==p[-1] and all(9<abs(x)<102 and abs(z)<108 for x,z in p) and min(x for x,z in p)*max(x for x,z in p)>0:
   try:h=float(t.get('height',float(t.get('building:levels',0))*3))
   except:h=0
   out['buildings'].append([h,p[:-1]])
  if t.get('highway') in ('primary','secondary','tertiary','residential','service','unclassified','trunk'):
   out['roads'].append(p)
  if t.get('bridge') and 'highway' in t:
   for (x,z),(u,v) in zip(p,p[1:]):
    if x*u<=0 and x!=u and abs(z)<46:out['bridges'].append(round(z-x*(v-z)/(u-x)))
 data.append(out)
print([(d['name'],len(d['buildings']),d['bridges']) for d in data])
Path('src/route-map.json').write_text(json.dumps(data,separators=(',',':')))
