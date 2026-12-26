# starter, idling, horn and door of the real cars -> city/snd/car/<pack>_<what>.mp3 ; credits -> credits.json
import json,sys,os; sys.argv=['x','none']; exec(open('/tmp/claude-0/-home-user-AMNetwork/586f9393-f50f-50ea-8325-4e911e23049c/scratchpad/snd/make.py').read().split("if want('eng'):")[0])
C=D+'cars/'; O='/home/user/AMNetwork/city/snd/'; os.makedirs(O+'car',exist_ok=True)
def rd(f,a,b): c=['ffmpeg','-v','error','-ss',str(max(0,a)),'-to',str(b),'-i',C+f,'-ac','1','-ar',str(SR),'-f','f32le','-']; return np.frombuffer(subprocess.run(c,capture_output=True).stdout,np.float32).astype(np.float64)
src=open(D+'make.py').read(); i=src.index('def trim('); j=src.index('def one('); exec(src[i:j])
PACK={'mercedes_e':'e','mercedes_c':'c','opel_astra':'astra','toyota_camry':'camry','lexus_rx':'rx','hyundai_avante':'avante','opel_vectra':'vectra','bmw_5':'bmw','toyota_corolla':'corolla','hyundai_sonata':'sonata','hyundai_santafe':'santafe','gac_aion_y':'aion','byd_e2':'byd'}
L=json.load(open(C+'cars.json')); used={}; out={}
for c in L:
    p=PACK.get(c['id']); 
    if not p: continue
    for s in c['sounds']:
        w=s['what']
        if w not in('start','idle','horn','chime') or (p,w) in out or 'fail' in s['file'] or 'diesel_start' in s['file']: continue
        a,b=s['from_s'],s['to_s']; name=f'car/{p}_{w}'
        try:
            if w=='idle':
                x=rd(s['file'],a,b); x=filt(x,32,6500); sec=min(8,len(x)/SR-1.05)
                if sec<1.6: print('short idle',p,round(len(x)/SR,2)); continue
                sec=round(sec-.05,2); f=min(1.0,max(.3,len(x)/SR-sec-.02)); y=loop(even(x),sec,f); save(name,lev(y,.11),56); out[p,w]=sec
            else:
                x=rd(s['file'],a-.05,min(b+.25,a+3.4)); x=trim(filt(x,45 if w=='start' else 120,0),-38); k=int(.12*SR); x[-k:]*=np.linspace(1,0,k); save(name,x*.8/np.abs(x).max(),56); out[p,w]=round(len(x)/SR,2)
            used[s['url']]={'title':s['title'],'author':s['author'],'licence':s['licence'],'url':s['url']}
        except Exception as e: print('fail',p,w,e)
E_=[c for c in L if c['id']=='mercedes_e'][0]; d=[s for s in E_['sounds'] if s['what']=='door'][0]; print('door',d['from_s'],d['to_s'],d.get('note'))
for n,(a,b) in {'car/e_shut':(d['from_s'],d['to_s']),'car/e_open':(31.1,32.3)}.items(): x=trim(filt(rd(d['file'],a,b),45),-36); k=int(.06*SR); x[-k:]*=np.linspace(1,0,k); save(n,x*.8/np.abs(x).max(),56); out[n]=round(len(x)/SR,2)
used[d['url']]={'title':d['title'],'author':d['author'],'licence':d['licence'],'url':d['url']}
json.dump(list(used.values()),open(D+'carcredits.json','w'),ensure_ascii=False,indent=1); print({' '.join(k) if isinstance(k,tuple) else k:v for k,v in out.items()}); print(len(used),'recordings;',sum(1 for u in used.values() if 'BY' in u['licence']),'need a credit')
