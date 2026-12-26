# RAW=<folder of fetch-town.mjs> OV=<folder with buildings.parquet (Overture) and glo/dush.pkl (3D-GloBFP)> python more-houses.py dushanbe
# Houses that OpenStreetMap does not know yet, and a hint how high every house is.
# Overture Maps, theme buildings (ODbL; outlines of OpenStreetMap and Microsoft ML Buildings), 3D-GloBFP by Che et al. 2024 (CC BY 4.0).
# What lies on a street or on a known house is left out; nearly right-angled outlines become clean rectangles.
import os,sys,json,glob,pickle,time,math,numpy as np,shapely,duckdb
from shapely import STRtree,from_wkb
T={'dushanbe':(38.5755,68.7868,-7250,5250,-6750,9250)}; ID=sys.argv[1]; la0,lo0,x0,x1,z0,z1=T[ID]; RAW=os.environ['RAW']; OV=os.environ['OV']; K=111320; C=math.cos(math.radians(la0)); t=time.time()
loc=lambda g: shapely.transform(g,lambda p: np.column_stack([(p[:,0]-lo0)*K*C,-(p[:,1]-la0)*K]))
def back(p): return [{'lat':round(la0-z/K,7),'lon':round(lo0+x/K/C,7)} for x,z in p]
W={'motorway':20,'trunk':18,'primary':15,'secondary':12,'tertiary':9,'unclassified':6.5,'residential':6,'living_street':5,'service':3.6,'pedestrian':5}
R=[]; seen=set()
for f in glob.glob(f'{RAW}/{ID}_*_*_*.json'):
    for e in json.load(open(f))['elements']:
        h=(e.get('tags') or {}).get('highway','').replace('_link','')
        if e['type']!='way' or h not in W or e['id'] in seen or e['tags'].get('tunnel')=='yes': continue
        seen.add(e['id']); g=[(q['lon'],q['lat']) for q in e.get('geometry') or [] if q]
        if len(g)>1: R.append(loc(shapely.LineString(g)).buffer(W[h]/2+.7,cap_style='flat',join_style='mitre'))
RT=STRtree(R); print('streets',len(R),round(time.time()-t,1))
c=duckdb.connect(); c.execute('INSTALL spatial; LOAD spatial;'); B=c.execute(f"SELECT ST_AsWKB(geometry), sources[1].dataset, sources[1].record_id, height, num_floors FROM '{OV}/buildings.parquet'").fetchall()
g=loc(np.array([from_wkb(bytes(r[0])) for r in B])); g=shapely.make_valid(g); ms=np.array([r[1]!='OpenStreetMap' for r in B]); cen=shapely.centroid(g); X=shapely.get_x(cen); Z=shapely.get_y(cen); inn=(X>x0)&(X<x1)&(Z>z0)&(Z<z1)
G=pickle.load(open(OV+'/glo/dush.pkl','rb')); P=[];H=[]
for b,r,p in G:
    if len(p)>3: P.append(shapely.Polygon(p)); H.append(r['Height'])
P=loc(np.array(P)); H=np.array(H); GT=STRtree(P); i,j=GT.query(cen,predicate='within'); hh=np.zeros(len(B)); hh[i]=H[j]
# without a partner of its own a house takes the middle height of its neighbours
no=np.where((hh==0)&inn)[0]; pc=shapely.centroid(P); CT=STRtree(pc); a,b=CT.query(cen[no],predicate='dwithin',distance=35)
import collections; near=collections.defaultdict(list)
for q,w in zip(a,b): near[q].append(H[w])
for q,L in near.items(): hh[no[q]]=float(np.median(L))
print('heights',round((hh[inn]>0).mean(),3),round(time.time()-t,1))
hint={}; 
for n in np.where(inn&~ms)[0]:
    if hh[n]>0 and B[n][2] and B[n][2][0]=='w': hint[B[n][2][1:].split('@')[0]]=round(float(hh[n]),1)
known=g[~ms]; KT=STRtree(known); ar=shapely.area(g); out=[]; drop=collections.Counter(); taken=[]
cand=[n for n in np.where(inn&ms)[0] if ar[n]>=22]; sh=g[cand]; rr=shapely.oriented_envelope(sh); q=shapely.area(sh)/np.maximum(1,shapely.area(rr)); shape=[r if k>.8 else s.simplify(.8) for r,k,s in zip(rr,q,sh)]
qi,ri=RT.query(np.array(shape),predicate='intersects'); onroad=np.zeros(len(shape))
for a,b in zip(qi,ri): onroad[a]+=shape[a].intersection(R[b]).area
ki,kj=KT.query(np.array(shape),predicate='intersects'); onhouse=np.zeros(len(shape))
for a,b in zip(ki,kj): onhouse[a]+=shape[a].intersection(known[b]).area
nid=9_000_000_000
for m,(n,s) in enumerate(zip(cand,shape)):
    A=s.area; cut=0
    if onhouse[m]>.12*A: drop['house']+=1; continue
    if onroad[m]>.02*A:
        s=s.difference(shapely.union_all([R[b] for b in ri[qi==m]]).buffer(.3)); s=max(s.geoms,key=lambda k:k.area) if s.geom_type!='Polygon' and len(getattr(s,'geoms',[])) else s
        if s.geom_type!='Polygon' or s.area<max(22,.55*A): drop['road']+=1; continue
        e=shapely.oriented_envelope(s); s=e if s.area/max(1,e.area)>.88 else s.simplify(.8); cut=1
    if s.geom_type!='Polygon': L=[k for k in getattr(s,'geoms',[]) if k.geom_type=='Polygon']; s=max(L,key=lambda k:k.area) if L else None
    if s is None or s.is_empty: drop['odd']+=1; continue
    p=list(s.exterior.coords)[:-1]
    if len(p)<3 or len(p)>24: drop['odd']+=1; continue
    nid+=1; out.append({'type':'way','id':nid,'tags':{'building':'yes','x:h':str(round(float(hh[n]),1)) if hh[n]>0 else '8'},'geometry':back(p+[p[0]]),'nodes':[]}); drop['cut']+=cut
json.dump({'elements':out},open(f'{RAW}/extra_{ID}.json','w')); json.dump(hint,open(f'{RAW}/hint_{ID}.json','w')); print('new houses',len(out),dict(drop),'hints',len(hint),round(time.time()-t,1),'s')
