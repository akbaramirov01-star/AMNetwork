# RAW=<folder with poi_<id>.json> OV=<folder with places.parquet (Overture)> python more-places.py dushanbe
# Cafes, shops, schools and other named places that OpenStreetMap does not have yet. Overture Maps, theme places
# (CDLA-Permissive-2.0, Apache-2.0, CC0). Alcohol, night life, banks, politics and other temples stay out, as in poi-kind.mjs.
import os,sys,json,re,math,collections,duckdb
T={'dushanbe':(38.5755,68.7868,-7250,5250,-6750,9250)}; ID=sys.argv[1]; la0,lo0,x0,x1,z0,z1=T[ID]; RAW=os.environ['RAW']; OV=os.environ['OV']; K=111320; C=math.cos(math.radians(la0))
BAD=re.compile(r'\bbars?\b|\bpub\b|beer|wine|vodka|whisk|пив|вино|водк|\bбар\b|шароб|казино|casino|lounge|лаунж|кальян|hookah|shisha|шиша|president|президент|раисҷумҳур|karaoke|караоке|night|club|клуб|dance|bank\b|банк|бонк|credit|кредит|qr|tattoo|тату|massage|массаж|embassy|посольств|сафорат|министер|вазорат|ministry|церк|church|bet\b|ставк|lombard|ломбард|душанбе сити|^dushanbe$|^душанбе$|\+?\d{6,}',re.I)
R=[('r',r'restaurant|steakhouse|eatery|kebab|barbecue|canteen'),('c',r'cafe|coffee|tea_room|ice_cream|dessert|juice'),('f',r'fast_food|pizza_delivery|food_delivery|food_stand|burger|sandwich'),('p',r'pharmacy'),('h',r'hospital|clinic|dentist|dental|doctor|health_care|medical|outpatient|laborator'),('u',r'school|college|university|preschool|day_care|education|tutoring|campus'),('l',r'library'),('t',r'theat|cinema|cultural_center'),('b',r'bakery|pastry|confection|candy'),('s',r'grocery|supermarket|convenience|department_store|shopping_mall|food_and_beverage|butcher|market'),('d',r'clothing|shoe|fashion|jewelry|fabric|watch|textile|bag_'),('e',r'electronics|computer|mobile_phone|appliance'),('k',r'bookstore|stationery|office_suppl'),('w',r'flower|gift'),('y',r'beauty|barber|hair|cosmetic|perfume|nail'),('n',r'^hotel$|hostel|lodging|guest_house|motel|resort'),('q',r'museum|art_gallery'),('o',r'post_office|shipping'),('g',r'gas_station'),('z',r'furniture|hardware|home_goods|auto_parts|eyewear|optic|toy|sport.*store|building_supply|_store$|shopping$|gym|fitness')]
kind=lambda t: next((k for k,r in R if re.search(r,t or '')),'')
norm=lambda s: re.sub(r'[^\w]+','',re.sub(r'\b(restaurant|ресторан|тарабхона|cafe|кафе|кофейня|чайхана|чойхона|hotel|гостиница|отель|магазин|душанбе|dushanbe|tajikistan)\b','',s.lower()))
O=json.load(open(f'{RAW}/poi_{ID}.json')); have=[]
for k,q in O.items():
    i,j=map(int,k.split('_'))
    for p in q['p']: have.append((p[0]+i*500,p[1]+j*500,[norm(v) for v in p[3:] if v],p[2]))
c=duckdb.connect(); n=collections.Counter()
for name,names,tax,conf,lon,lat in c.execute(f"SELECT name,names,coalesce(tax,cat),confidence,lon,lat FROM '{OV}/places.parquet' WHERE confidence>=.6 ORDER BY confidence DESC").fetchall():
    k=kind(tax); nm=re.sub(r'\s+',' ',re.sub(r'["«»“”]','',re.sub(r'\s*[\(/|].*$','',name or ''))).strip(' -–,.')
    nm=re.sub(r'\s+[-–]\s+.*$','',nm)
    if not k or len(nm)<3 or BAD.search(name) or BAD.search(tax or '') or len(nm)>34: n['out']+=1; continue
    if re.search('[^\u0000-\u024f\u0400-\u04ff\u2010-\u2030 ]',nm): n['script']+=1; continue
    X=(lon-lo0)*K*C; Z=-(lat-la0)*K
    if not(x0<X<x1 and z0<Z<z1): n['far']+=1; continue
    m=norm(nm) or nm.lower()
    if any(math.hypot(h[0]-X,h[1]-Z)<(260 if m in h[2] else 9) for h in have): n['known']+=1; continue
    i=math.floor((X+250)/500); j=math.floor((Z+250)/500); O.setdefault(f'{i}_{j}',{'s':[],'c':[],'b':[],'p':[]})['p'].append([round((X-i*500)*2)/2,round((Z-j*500)*2)/2,k,nm]); have.append((X,Z,[m],k)); n['new']+=1; n['new '+k]+=1
json.dump(O,open(f'{RAW}/poi_{ID}.json','w'),ensure_ascii=False,separators=(',',':')); print(dict(n)); print([h[2][0] for h in have[-40:]])
