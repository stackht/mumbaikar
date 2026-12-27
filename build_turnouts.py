import json,networkx as nx,math
from shapely import LineString,Point,STRtree
d=json.load(open('src/network.json'))
g=nx.Graph()
for r in d['rails']:
 for a,b in zip(r,r[1:]):g.add_edge(tuple(a),tuple(b))
links=[]
for v,degree in g.degree:
 if degree<3:continue
 for start in g[v]:
  path=[v,start]
  while g.degree[path[-1]]==2:
   new=next(k for k in g[path[-1]] if k!=path[-2])
   path.append(new)
  if path[-1]<v or g.degree[path[-1]]<3:continue
  l=LineString(path)
  if 26<l.length<280:links.append(l)
print(len(links))
tree=STRtree(links)
for i,line in enumerate(d['lines']):
 path=LineString(line['shape'])
 candidates=tree.query(path,predicate='dwithin',distance=32)
 selected=[]
 for j in candidates:
  l=links[j]
  def offset(q):
   d=path.project(q)
   p=path.interpolate(d)
   a=path.interpolate(max(0,d-8));b=path.interpolate(d+8)
   return round(d,1),round(((q.x-p.x)*(b.y-a.y)-(q.y-p.y)*(b.x-a.x))/max(a.distance(b),.1),2)
  data=[offset(Point(c)) for c in l.coords]
  if data[0][0]>data[-1][0]:data.reverse()
  a,x=data[0];b,y=data[-1]
  if b-a>24 and 3.3<abs(x-y)<7 and min(abs(x),abs(y))<17 and abs(l.length-(b-a))<6:selected.append(data)
 print(i,len(selected))
 line['turnouts']=sorted(selected)
json.dump(d,open('src/network.json','w'),separators=(',',':'))
