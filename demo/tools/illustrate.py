# Original, procedurally rendered landscape prints. No external assets.
import numpy as np, random as r, math
from PIL import Image, ImageDraw,ImageColor
colors=['240e26 c6411b ffb961 fff1ad','020719 285879 bbe8ee fff4d6','102233 54817c e8d7ae fffff0','240a46 d52e66 ff9747 ffd57c','061933 106d91 bfece9 c2fff9','461721 ba4522 fcc185 ffe4c0','051b35 427594 efa969 f7fffa','041212 095441 66ffaa b3ffce','301315 a93520 ff7531 fffdca','271340 824462 fbb170 fdd784','250d39 713582 ffa2bf ffeeee','040920 075baf 79d2ff ddecff','031518 1f4744 a7b59b fbe060','0a1436 413e89 fc917d ffc789','072338 1f8c9c e6fffc f3fff0','080e21 363078 ee7d70 ffe4ac']
for i,cs in enumerate(colors):
 r.seed(i);rng=np.random.default_rng(i)
 w,h=(2400,520) if i==15 else (760,1040)
 a,b,c,l=[np.array(ImageColor.getrgb('#'+j),float) for j in cs.split()]
 y,x=np.mgrid[:h,:w];X=int(w*.79) if i==15 else w//2;Y=int(h*.41)
 R=126 if i==15 else 186
 dx=x-X;dy=y-Y;d=np.hypot(dx,dy)
 def mix(a,b,t):return a+(b-a)*np.clip(t,0,1)[...,None]
 z=mix(a,b,y/(h*.43));z=mix(z,c,((y/h-.32)*2.6)+.37*np.exp(-d/R))
 z+=rng.uniform(.3,1,(h,w,1))*np.maximum(0,rng.random((h,w,1))-.996)*45000
 if i in [1,9,13,15]:
  ang=[.32,-.5,.48,-.22][[1,9,13,15].index(i)]
  u=dx*math.cos(ang)-dy*math.sin(ang);v=dy*math.cos(ang)+dx*math.sin(ang)
  t=np.hypot(u,v*6)/R
  z+=l*np.exp(-abs(d/R-1)*12)[...,None]
  z[d<R]=mix(a,b,(dy/R*.35+.19))[d<R]
  z+=l*(np.exp(-abs(t-1.7)*3)*(.68+.28*np.cos(t*32)+.09*np.sin(t*131))*((v>0)|(d>R)))[...,None]
 elif i==2:
  e=np.hypot(dx+dy*.16,dy*.38)
  z[e<101]=mix(a,b,(dx/130+.16)**4)[e<101]
  z=mix(z,c,(y/h-.47)*2.8)
 elif i in [0,3,5,8,11]:
  if i==8:R=308
  if i==11:Y=760;d=np.hypot(dx,y-Y);R=470
  z+=l*(np.exp(-abs(d/R-1)*5)*.28)[...,None]
  z[d<R]=mix(l,c,(dy/R+1)*.46)[d<R]
  if i in [5,11]:z[d<R]=mix(a,b,(d/R)**6)[d<R]
 elif i==7:
  for j in range(0,w,12):
   for k in range(r.randint(60,790),0,-13):z[k:k+9,j:j+6]=c*r.random()
 im=Image.fromarray(np.clip(z,0,255).astype('uint8'));p=ImageDraw.Draw(im)
 def col(t):return tuple(mix(a,c,np.array(t)).astype(int))
 if i in [4,6,10,14]:
  for j in reversed(range(17)):
   t=42+j*21
   pts=[(X+t*math.cos(k*math.pi/2+j*.042+.78),Y+t*math.sin(k*math.pi/2+j*.042+.78)) for k in range(4)]
   p.polygon(pts,fill=col(1-j/17),outline=col(.9),width=3)
 for j in range(5):
  H=int(h*(.53+.066*j)); ink=col((4-j)*.125)
  if i in [3,4,7,14]:
   for xx in range(0,w,35):
    yy=H-r.randint(0,round(abs(xx-X)*.63))
    p.rectangle((xx,yy,xx+36,h),ink)
    if r.random()<.4:p.line((xx+20,yy,xx+20,yy-65),ink,2)
    for k in range(19):p.rectangle((xx+4,yy+k*11,xx+r.randint(6,29),yy+k*11+2),col(r.random()*.8))
  else:
   amp=0 if i in [0,8,9] else 1
   yy=H+np.sin(np.arange(w)/(.27*h)+j*3)*h*.075
   for f in range(1,9):yy+=amp*np.sin(np.arange(w)*2**f/h*4+r.random()*6)*h*.052/2**(.68*f)
   p.polygon([(0,h),*enumerate(yy.tolist()),(w,h)],ink)
   if i==12:
    for xx in range(0,w,9):
     ht=r.uniform(.32,.93)*abs(xx-X);v=yy[xx]
     p.polygon([(xx-18,v+10),(xx,v-ht),(xx+18,v+10)],ink)
 # tiny human scale silhouette
 B=int(h*.76);S=h/740
 if i in [0,3,8,12,15,2,5,4,10,14]:
  color=tuple(l.astype(int)) if i==12 else (10,10,20)
  p.ellipse((X-5*S,B-60*S,X+5*S,B-48*S),color)
  p.polygon([(X+j*S,B+k*S) for j,k in [(-8,-48),(8,-48),(13,-13),(8,-13),(10,5),(4,5),(0,-16),(-4,4),(-11,4),(-7,-13),(-19,-11)]],color)
 z=np.asarray(im,dtype=float)+rng.normal(0,5,(h,w,1))
 Image.fromarray(np.clip(z,0,255).astype('uint8')).save(f'public/art/{i}.webp',quality=85)
