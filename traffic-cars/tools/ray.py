# ray.py cars/NAME.solved.json < list : where a photo pixel lands on the car's side (S), nose (F) or tail (B). Lines: photo view label u v
import sys,json,numpy as np
D=json.load(open(sys.argv[1])); prof=json.loads(sys.argv[2]) # {"S":[[y,x]..],"F":[[y,z]..],"B":[[y,z]..]}
for l in sys.stdin:
    t=l.split()
    if len(t)<5: continue
    c=D['cams'][t[0]]; R=np.array(c['R']); T=np.array(c['t']); C=-R.T@T; w,h=c['size']; side=t[1]
    d=R.T@np.array([(float(t[3])-w/2)/c['f'],(float(t[4])-h/2)/c['f'],1.]); k=0 if side in 'LR' else 2; P=np.array(prof['S' if k==0 else side]); s=-1 if side=='L' else 1; y=1.
    for _ in range(30): v=s*np.interp(y,P[:,0],P[:,1]); q=C+d*(v-C[k])/d[k]; y=q[1]
    print(f'{t[0]:8} {t[2]:10}',('z %.3f y %.3f'%(q[2],q[1])) if k==0 else 'x %.3f y %.3f'%(q[0],q[1]))
