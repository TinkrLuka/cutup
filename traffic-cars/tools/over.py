# over.py photo... : work/ov_NAME.jpg = photo | half blend | car alone, from the solved camera. For looking only.
import sys,json,os; from PIL import Image
car=os.environ.get('CAR','crown-comfort'); c=json.load(open(f'cars/{car}.solved.json'))['cams']
for n in sys.argv[1:]:
    r=Image.open(f'work/s/at_{n}{os.environ.get("LOOK","")}.png').convert('RGBA'); p=Image.open(f'{os.environ.get("REFS","../traffic-refs")}/{car}/big/'+c[n]['file']).convert('RGB').resize(r.size)
    a=p.copy(); a.paste(r,(0,0),r.split()[3].point(lambda v:v*.5)); b=p.copy(); b.paste(r,(0,0),r)
    S=Image.new('RGB',(r.width,r.height*2)); S.paste(a,(0,0)); S.paste(b,(0,r.height)); S.save(f'work/ov_{n}.jpg',quality=88)
