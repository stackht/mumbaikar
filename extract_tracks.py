import osmium as o,pickle,pathlib
src='map-source/western-zone.osm.pbf'
nodes={};ways={};rels={}
def inside(l):return 72.55<l.lon<73.7 and 18.6<l.lat<20.15
for item in o.FileProcessor(src).with_locations('flex_mem').with_filter(o.filter.TagFilter(('railway','rail'),('railway','station'),('railway','halt'),('route','train'),('public_transport','stop_position'),('railway','stop'))):
 if item.is_node() and inside(item.location):
  nodes[item.id]=(item.location.lon,item.location.lat,dict(item.tags))
 elif item.is_way() and item.tags.get('railway')=='rail' and len(item.nodes)>1 and inside(item.nodes[0].location):
  ways[item.id]=([(n.ref,n.lon,n.lat) for n in item.nodes],dict(item.tags))
 elif item.is_way() and item.tags.get('railway')=='station' and len(item.nodes)>1 and inside(item.nodes[0].location):
  nodes[-item.id]=(sum(k.lon for k in item.nodes)/len(item.nodes),sum(k.lat for k in item.nodes)/len(item.nodes),dict(item.tags))
 elif item.is_relation() and item.tags.get('route')=='train':
  if any(m.ref in ways for m in item.members if m.type=='w'):
   rels[item.id]=([(m.ref,m.type,m.role) for m in item.members],dict(item.tags))
print(len(nodes),len(ways),len(rels))
pickle.dump((nodes,ways,rels),open('map-source/network.pkl','wb'))
