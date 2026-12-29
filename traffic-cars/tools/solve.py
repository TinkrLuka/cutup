# solve.py cars/<car>.marks.json : cameras and real-size points from hand-marked photos (left/right symmetric car).
# Axes: x right, y up, z back from the nose, metres. A mark "-name" is the same point on the far side.
import sys,json,numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as R
F=sys.argv[1]; D=json.load(open(F)); S=json.load(open(F.replace('.marks','.size'))) 
MID=S.get('mid',2.35); P=D['photos']; pn=list(P); names=sorted({k.lstrip('-') for p in P.values() for k in p['m']}-set(S.get('skip',[])))
G=S['guess']; X0=np.array([G[n] for n in names],float); nc=len(pn)
def proj(c,X):
    f,r,t=c[0]*1000,c[1:4],c[4:7]; Y=R.from_rotvec(r).apply(X)+t; return np.c_[f*Y[:,0]/Y[:,2],f*Y[:,1]/Y[:,2]]
obs=[]
for i,k in enumerate(pn):
    p=P[k]; w,h=p['size']
    for n,(u,v) in p['m'].items():
        if n.lstrip('-') in S.get('skip',[]): continue
        s=p['side']*(-1 if n[0]=='-' else 1); obs.append((i,names.index(n.lstrip('-')),s,u-w/2,v-h/2,1600/w))
ci=np.array([o[0] for o in obs]); pi=np.array([o[1] for o in obs]); sg=np.array([o[2] for o in obs]); uv=np.array([o[3:5] for o in obs]); wt=np.array([o[5] for o in obs])
def look(az,d,f,cy=.8):
    # camera at angle az (0 = in front, 90 = car's right side)
    a=np.radians(az); C=np.array([np.sin(a)*d,1.5,MID-np.cos(a)*d]); z=np.array([0,cy,MID])-C; z/=np.linalg.norm(z); x=np.cross(z,[0,1,0]); x/=np.linalg.norm(x); y=np.cross(z,x); M=np.array([x,y,z]); return np.r_[f/1000,R.from_matrix(M).as_rotvec(),-M@C]
F0=np.array([S['cams'][k][2] for k in pn],float)
c0=np.array([look(*S['cams'][k]) for k in pn])
def res(q,full=True):
    c=q[:7*nc].reshape(-1,7); X=q[7*nc:].reshape(-1,3); e=[]
    for i in range(nc):
        m=ci==i; Y=X[pi[m]].copy(); Y[:,0]*=sg[m]; e.append((proj(c[i],Y)-uv[m])*wt[m][:,None])
    e=np.concatenate(e).ravel()
    fix=[(X[names.index(n)][a]-v)*w for n,a,v,w in S['fix']]; dif=[(X[names.index(a)][k]-X[names.index(b)][k]-v)*w for a,b,k,v,w in S['diff']]
    return np.r_[e,fix,dif,((X-X0)*S.get('pull',.5)).ravel(),(np.log(c[:,0]*1000/F0)*4)]
a=c0.copy()
for i in range(nc):
    m=ci==i; Y=X0[pi[m]].copy(); Y[:,0]*=sg[m]
    best=None
    for f in (.6,1,1.8,3):
        c=c0[i].copy(); d=f; c[0]*=f; c[6]*=f
        r=least_squares(lambda q:((proj(q,Y)-uv[m])*wt[m][:,None]).ravel(),c,loss='soft_l1',f_scale=15,x_scale=[.3,.1,.1,.1,1,1,2],max_nfev=300)
        if best is None or r.cost<best.cost: best=r
    a[i]=best.x
q=np.r_[a.ravel(),X0.ravel()]
for fs in (60,15,4): r=least_squares(res,q,loss='soft_l1',f_scale=fs,x_scale='jac',max_nfev=300); q=r.x
c=r.x[:7*nc].reshape(-1,7); X=r.x[7*nc:].reshape(-1,3); e=res(r.x)[:2*len(uv)].reshape(-1,2); en=np.linalg.norm(e,axis=1); o=sorted(range(nc),key=lambda i:i)
order=np.concatenate([np.where(ci==i)[0] for i in range(nc)])
print('median error %.1f px at 1600 wide'%np.median(en))
for i in range(nc): print(pn[i],'f=%d'%(c[i][0]*1000),'median %.1f'%np.median(en[ci[order]==i]),' worst',[(names[pi[order[j]]],round(float(en[j]))) for j in np.argsort(-en*(ci[order]==i))[:4]])
for n,x in zip(names,X): print('%-5s x %.3f y %.3f z %.3f'%(n,*x))
json.dump({'points':{n:[round(float(v),4) for v in x] for n,x in zip(names,X)},'cams':{pn[i]:{'f':float(c[i][0]*1000),'R':R.from_rotvec(c[i][1:4]).as_matrix().tolist(),'t':c[i][4:7].tolist(),'size':P[pn[i]]['size'],'file':P[pn[i]]['file']} for i in range(nc)}},open(F.replace('.marks','.solved'),'w'),indent=1)
