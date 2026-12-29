"""Puts the finished renders together for looking at: photo beside model, random cars, street."""
from PIL import Image
r='../traffic-refs/crown-comfort/big/'; s='work/s/'
def cov(i,W,H,box=None):
    i=i.convert('RGB'); i=i.crop(box) if box else i; k=max(W/i.width,H/i.height); i=i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS); x=(i.width-W)//2; y=(i.height-H)//2; return i.crop((x,y,x+W,y+H))
def over(n):
    b=Image.open(n).convert('RGBA'); c=Image.new('RGBA',b.size,'#8d9396'); c.alpha_composite(b); return c
S=Image.new('RGB',(2008,1300),'white'); a=Image.open(r+'CROWN_COMFORT_FUJI_KOTSU_Checker_Cab_with_Tokyo_Musen.jpg'); m=over(s+'at_checker_checker@.35.png'); f=lambda i:(0,int(i.height*.26),i.width,int(i.height*.99)); g=lambda i:(0,0,i.width,i.height)
a2=Image.open(r+'Seibu_Hire_906_Toyota_Crown_Comfort_rear.jpg'); m2=over(s+'at_seibu_white@.35.png')
for k,(i,b) in enumerate([(a,f),(m,f),(a2,g),(m2,g)]): S.paste(cov(i,1000,646,b(i)),(k%2*1008,k//2*654))
S.save('show/1-photo-beside-model.jpg',quality=90)
q=Image.open(s+'row0.png').convert('RGB').crop((0,240,2000,860)); w=Image.open(s+'rowback10.png').convert('RGB').crop((0,190,2000,800)); T=Image.new('RGB',(2000,q.height+w.height+8),'white'); T.paste(q,(0,0)); T.paste(w,(0,q.height+8)); T.save('show/2-random-taxis.jpg',quality=90)
U=Image.new('RGB',(1928,1088),'white')
for k,n in enumerate(['day_drive','night_drive','day_near','night_back']): U.paste(cov(Image.open(s+f'street_{n}.png'),960,540),(k%2*968,k//2*548))
U.save('show/3-street.jpg',quality=91)
