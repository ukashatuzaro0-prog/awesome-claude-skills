from PIL import Image, ImageDraw, ImageFilter
import numpy as np, math
W,H=1080,1920; k=W/576
im=Image.open("fix3/pn_22.png").convert("RGB").resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,60,2))
L=Image.new("RGBA",(W,H),(0,0,0,0)); d=ImageDraw.Draw(L)
P=lambda x,y:(x*k,y*k)
IRON=(96,90,84,255); HI=(210,196,170,255); DK=(25,23,22,255)
# chain path: right wrist -> sag -> ring on the desk front
def bez(t,p):
    (x0,y0),(x1,y1),(x2,y2),(x3,y3)=p
    u=1-t; return (u**3*x0+3*u*u*t*x1+3*u*t*t*x2+t**3*x3, u**3*y0+3*u*u*t*y1+3*u*t*t*y2+t**3*y3)
pts=[P(205,418),P(200,560),P(150,700),P(168,858)]
# sample evenly
samp=[bez(i/400,pts) for i in range(401)]
acc=[0]; 
for i in range(1,len(samp)): acc.append(acc[-1]+math.dist(samp[i],samp[i-1]))
link=48
n=int(acc[-1]//link)
# ring on desk front
rx,ry=P(168,872)
d.ellipse((rx-26,ry-26,rx+26,ry+26),outline=DK,width=14); d.ellipse((rx-26,ry-26,rx+26,ry+26),outline=IRON,width=9)
d.arc((rx-24,ry-24,rx+24,ry+24),200,300,fill=HI,width=4)
d.rounded_rectangle((rx-20,ry+18,rx+20,ry+40),6,fill=DK)  # plate bolted to desk
j=0
for m in range(n):
    s=m*link
    while acc[j]<s: j+=1
    x,y=samp[j]; x2,y2=samp[min(j+8,400)]; ang=math.atan2(y2-y,x2-x)
    lw,lh=(link*0.62,link*0.36) if m%2==0 else (link*0.62,link*0.16)
    # link as rotated ellipse
    E=Image.new("RGBA",(int(lw*2+30),int(lw*2+30)),(0,0,0,0)); e=ImageDraw.Draw(E); cx=cy=E.width/2
    if m%2==0:
        e.ellipse((cx-lw,cy-lh,cx+lw,cy+lh),outline=DK,width=16); e.ellipse((cx-lw,cy-lh,cx+lw,cy+lh),outline=IRON,width=10)
        e.arc((cx-lw,cy-lh,cx+lw,cy+lh),190,260,fill=HI,width=4)
    else:
        e.rounded_rectangle((cx-lw,cy-lh,cx+lw,cy+lh),int(lh),fill=IRON,outline=DK,width=4)
    E=E.rotate(-math.degrees(ang),resample=Image.BICUBIC)
    L.alpha_composite(E,(int(x-E.width/2),int(y-E.height/2)))
# cuff on the right wrist (forearm runs from hand ~(200,400) to elbow ~(245,470))
cx,cy=P(203,410); ang=math.atan2(470-400,245-200)
C=Image.new("RGBA",(140,140),(0,0,0,0)); c=ImageDraw.Draw(C)
c.rounded_rectangle((70-24,70-50,70+24,70+50),10,fill=IRON,outline=DK,width=5)
c.line((70-12,70-38,70-12,70+38),fill=HI,width=4)
C=C.rotate(-math.degrees(ang),resample=Image.BICUBIC)
L.alpha_composite(C,(int(cx-70),int(cy-70)))
sh=L.getchannel("A").filter(ImageFilter.GaussianBlur(6)).point(lambda v:v*0.55)
im=im.convert("RGBA"); im.paste((0,0,0,255),(10,14),sh); im.alpha_composite(L)
# dim prison room, amber lamp light
a=np.asarray(im.convert("RGB")).astype(np.float32)/255
yy,xx=np.mgrid[0:H,0:W]
def g(x,y,r): return np.exp(-(((xx-x*k)**2+(yy-y*k)**2)/(2*(r*k)**2)))
light=np.clip(0.30+0.75*g(80,420,170)+0.55*g(320,250,150)+0.35*g(300,800,160),0,1.15)
amber=np.array([1.0,0.80,0.55])
out=a*light[...,None]*amber
out=out*(0.75+0.25*(1-np.clip(np.hypot((xx-W/2)/W,(yy-H/2)/H)*1.4,0,1)))[...,None]
Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save("/home/user/awesome-claude-skills/scripture-shorts/projects/saved-by-grace-trailer/images/paul.jpg",quality=92)
