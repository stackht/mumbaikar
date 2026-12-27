import json,math
from shapely import LineString,Point,STRtree
network=json.load(open('src/network.json'))
features=json.load(open('map-source/platforms.json'))
rails=[LineString(a) for a in network['rails']]
platforms=[LineString(a) for _,_,a in features]
rt,pt=STRtree(rails),STRtree(platforms)
out={}
for line in network['lines']:
 path=LineString(line['shape'])
 layouts={}
 for code,d in zip(line['codes'],line['stops']):
  options=[]
  for shift in [0,-30,30,-60,60,-90,90,-125,125,-160,160,-200,200]:
   u=d+shift
   if not 0<=u<=path.length: continue
   p=path.interpolate(u)
   a=path.interpolate(max(u-18,0));b=path.interpolate(u+18)
   size=a.distance(b)
   if size<1:continue
   dx,dy=(b.y-a.y)/size,(a.x-b.x)/size
   cross=LineString([(p.x+dx*l,p.y+dy*l) for l in [-80,80]])
   def cuts(tree,shapes):
    for i in tree.query(cross,predicate='intersects'):
     cut=shapes[i].intersection(cross)
     cuts=[cross.project(g.centroid)-80 for g in getattr(cut,'geoms',[cut])]
     if cuts:yield i,min(cuts),max(cuts)
   tracks=[]
   for _,x,_ in sorted(cuts(rt,rails),key=lambda c:c[1]):
    if not tracks or x-tracks[-1]>2.2:tracks.append(x)
   if not tracks:continue
   # Exclude separate yards across large gaps from the running corridor.
   origin=min(range(len(tracks)),key=lambda j:abs(tracks[j]))
   lo=hi=origin
   while lo and tracks[lo]-tracks[lo-1]<23:lo-=1
   while hi+1<len(tracks) and tracks[hi+1]-tracks[hi]<23:hi+=1
   tracks=tracks[lo:hi+1]
   slots={}
   for i,x,y in cuts(pt,platforms):
    if y-x>22 or platforms[i].length<15:continue
    pos=(x+y)/2
    idx=sum(t<pos for t in tracks)
    gap=min(abs(pos-t) for t in tracks)
    if gap<1.25 or gap>11:continue
    limit=7.65 if x==y else 5.7
    left=idx>0 and abs(x-tracks[idx-1])<limit
    right=idx<len(tracks) and abs(tracks[idx]-y)<limit
    if not left and not right:continue
    entry=slots.setdefault(idx,[0,0,[]])
    entry[0]|=int(left);entry[1]|=int(right);entry[2].append(features[i][0])
   score=sum(a+b for a,b,_ in slots.values())-.004*abs(shift)
   options.append((score,shift,len(tracks),slots))
  if not options:continue
  score,shift,count,slots=max(options,key=lambda x:x[0])
  if slots: layouts[code]=dict(count=count,offset=shift,slots=slots)
 out[line['title']]=layouts
 print(line['title'],len(layouts),[k for k in line['codes'] if k not in layouts])
 if line['title']=='Western':
  print(' '.join(k+':'+str(v['count'])+'/'+','.join(map(str,sorted(v['slots']))) for k,v in layouts.items()))
# Same approach into Panvel. The Trans-Harbour route way ends short.
out['Thane–Panvel'].setdefault('PNVL',out['Harbour']['PNVL'])
# No platform outline in the extract. Infer gaps from track separation.
for name in ['Trans-Harbour','Thane–Panvel']:
 out[name].setdefault('DIGH',dict(count=2,slots={0:[0,1,[]],2:[1,0,[]]},estimated=True))
for name in ['Nerul–Uran','Belapur–Uran']:
 out[name].setdefault('GAVN',dict(count=2,slots={1:[1,1,[]]},estimated=True))
out['Diva–Panvel'].setdefault('NVRD',dict(count=4,slots={2:[1,1,[]]},estimated=True))
json.dump(out,open('src/platforms.json','w'),separators=(',',':'))
print('Missing',set(network['stations'])-set().union(*(set(l) for l in out.values())))
