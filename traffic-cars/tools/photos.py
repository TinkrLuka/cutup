# cat.py "Category name" outdir maxwidth [regex] : thumbnails + sources.tsv, slowly
import sys,json,urllib.request,urllib.parse,time,re,os
UA={'User-Agent':'car-photo-reference/1.0'}
cat,out,w=sys.argv[1],sys.argv[2],int(sys.argv[3]); rx=re.compile(sys.argv[4] if len(sys.argv)>4 else '.')
os.makedirs(out,exist_ok=True)
def get(u):
    for k in range(5):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
        except urllib.error.HTTPError as e:
            if e.code!=429: raise
            time.sleep(10*(k+1))
    raise SystemExit('asked to slow down, stopping')
q=dict(action='query',format='json',generator='categorymembers',gcmtitle='Category:'+cat,gcmtype='file',gcmlimit=200,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=w,iiextmetadatafilter='LicenseShortName|Artist')
P={}
c={}
while 1:
    d=json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({**q,**c})))
    for k,v in d.get('query',{}).get('pages',{}).items():
        if 'imageinfo' in v: P[k]=v
    if 'continue' not in d: break
    c=d['continue']; time.sleep(1)
log=open(out+'/sources.tsv','a')
for i,p in enumerate(sorted(P.values(),key=lambda p:p['title'])):
    t=p['title'][5:]
    if not rx.search(t): continue
    ii=p['imageinfo'][0]; m=ii.get('extmetadata',{})
    f=f"{out}/{re.sub(r'[^A-Za-z0-9]+','_',t.rsplit('.',1)[0])[:60]}.jpg"
    if os.path.exists(f): continue
    try: b=get(ii['thumburl'])
    except Exception as e: print('fail',t,e); continue
    open(f,'wb').write(b)
    log.write('\t'.join([os.path.basename(f),t,str(ii['width'])+'x'+str(ii['height']),m.get('LicenseShortName',{}).get('value',''),re.sub('<[^>]+>','',m.get('Artist',{}).get('value','')).strip(),ii['descriptionurl']])+'\n'); log.flush()
    print(f); time.sleep(1)
