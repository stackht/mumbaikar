"""Read rail platform outlines from the same OSM extract as build_tracks.py."""
import json,osmium as o
features=[]
src='map-source/western-zone.osm.pbf'
for w in o.FileProcessor(src).with_locations('flex_mem').with_filter(o.filter.EntityFilter(o.osm.WAY)).with_filter(o.filter.TagFilter(('railway','platform'),('public_transport','platform'),('railway','platform_edge'))):
 if len(w.nodes)<2:continue
 a=w.nodes[0]
 if not (72.55<a.lon<73.7 and 18.6<a.lat<20.15):continue
 if w.tags.get('bus')=='yes' or w.tags.get('highway')=='platform':continue
 features.append([w.id,dict(w.tags),[[round((n.lon-72.7)*105200,2),round((n.lat-19)*110700,2)] for n in w.nodes]])
print(len(features))
json.dump(features,open('map-source/platforms.json','w'))
