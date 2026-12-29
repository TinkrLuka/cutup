import sys; from PIL import Image,ImageDraw
out,*f=sys.argv[1:]; C=8; w,h=240,180
S=Image.new('RGB',(C*w,-(-len(f)//C)*(h+14)),'white'); D=ImageDraw.Draw(S)
for i,a in enumerate(f):
    m=Image.open(a).convert('RGB'); m.thumbnail((w,h)); x,y=i%C*w,i//C*(h+14); S.paste(m,(x,y)); D.text((x+2,y+h),f"{i} "+a.split('/')[-1][:36],fill='black')
S.save(out,quality=85)
