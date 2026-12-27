import pickle,json,networkx as nx,math
from shapely import LineString,Point,STRtree
n,w,r=pickle.load(open('map-source/network.pkl','rb'))
def xy(x,y):return round((x-72.7)*105200,1),round((y-19)*110700,1)
st={}
for x,y,t in n.values():
 if t.get('railway') not in ('station','halt'):continue
 name=t.get('name:en',t.get('name'))
 code=t.get('ref') if name!='Vadala Road' else 'VDLR'
 st[code]=(*xy(x,y),name,t.get('name:mr',''))
st['GAVN']=(*xy(73.022235,18.935252),'Gavan','गव्हाण')
g=nx.Graph()
rails=[]
for pts,t in w.values():
 a=[xy(x,y) for _,x,y in pts]
 rails.append(LineString(a))
 if a[0][1]>45000:
  for p,q in zip(a,a[1:]):g.add_edge(p,q,weight=math.dist(p,q)*(3 if 'service' in t else 1))
tree=STRtree(rails)
def rel(i):
 parts=[[xy(x,y) for _,x,y in w[j][0]] for j,k,_ in r[i][0] if k=='w' and j in w]
 if parts[0][-1] not in (parts[1][0],parts[1][-1]):parts[0].reverse()
 a=parts[0]
 for b in parts[1:]:
  if a[-1]!=b[0]:b.reverse()
  assert a[-1]==b[0]
  a.extend(b[1:])
 return a
def nearest(code):return min(g,key=lambda p:math.dist(p,st[code][:2]))
west=rel(11511059)
north=nx.shortest_path(g,nearest('DRD'),west[0],weight='weight')
central='CSMT MSD SNRD BY CHG CRD PR DR MTN SIN CLA VVH GC VK KJRD BND NHU MLND TNA KLVA MBQ DIVA KOPR DI THK KYN'
harbour='CSMT MSD SNRD DKRD RRD CTGN SVE VDLR '
trans='TNA DIGH AIRL RABE GNSL KPHN TUH '
panvel='JNJ NEU SWDV BEPR KHAG MANR KNDS PNVL'
uran='TRGHR BMDR KARP GAVN RJNPD NHVSV DRNGR UNCT'
lines=[
('Western',11511059,'DRD VGN BOR UOI PLG KLV SAH VTN VR NSP BSR NIG BYR MIRA DIC BVI KILE MDD GMN RMAR JOS ADH VLP STC KHAR BA MM MRU DDR PBHD PL MX MMCT GTR CYR MEL CCG'),
('Central',11491271,central),
('Kasara',11514142,central+' SHAD ABY TLA KDV VSD ASO ATG THS KE OMB KSRA'),
('Khopoli',11514143,central+' VLDI ULNR ABH BUD VGI SHLU NRL BVS KJT PDI KLY DLV LWJ KHPI'),
('Harbour',8130328,harbour+'GTBN CHF CLA TKNG CMBR GV MNKD VSH SNCR '+panvel),
('Goregaon',9623798,harbour+'KCE MM BA KHAR STC VLP ADH JOS RMAR GMN'),
('Trans-Harbour',8414240,trans+'SNCR VSH'),
('Thane–Panvel',11511942,trans+panvel),
('Nerul–Uran',11512075,'NEU SWDV '+uran),
('Belapur–Uran',11512076,'BEPR '+uran),
('Vasai–Diva',11491143,'BSR JCNR KARD KHBV BIRD KOPR DIVA'),
('Diva–Panvel',19738237,'DIVA DTVL NIIJ TPND NVRD KLMC PNVL')]
out=[];used=set();near=set()
for title,i,codes in lines:
 path=LineString(north+west if not out else rel(i))
 codes=codes.split();used.update(codes)
 stops=[round(path.project(Point(st[c][:2]))) for c in codes]
 print(title,round(path.length),[(c,round(path.distance(Point(st[c][:2])))) for c in codes if path.distance(Point(st[c][:2]))>150])
 assert sorted(set(stops))==stops
 near.update(tree.query(path,predicate='dwithin',distance=110))
 samples=[]
 for d in range(0,int(path.length),80):
  p=path.interpolate(d);q=path.interpolate(d+15)
  a=math.atan2(q.y-p.y,q.x-p.x)
  def count(sign):
   cross=LineString([(p.x+sign*math.sin(a)*l,p.y-sign*math.cos(a)*l) for l in [2.4,46]])
   return len(tree.query(cross,predicate='intersects'))
  samples.append([round(p.x),round(p.y),count(-1),count(1)])
 samples.append([*map(round,path.coords[-1]),*samples[-1][2:]])
 out.append(dict(title=title,relation=i,codes=codes,stops=stops,samples=samples,shape=list(path.coords)))
json.dump(dict(lines=out,stations={k:st[k] for k in sorted(used)},rails=[list(rails[i].coords) for i in sorted(near)]),open('src/network.json','w'),separators=(',',':'))
print(len(used))

# Generate connecting ways after the full network and station paths.
import runpy
runpy.run_path('build_turnouts.py')
