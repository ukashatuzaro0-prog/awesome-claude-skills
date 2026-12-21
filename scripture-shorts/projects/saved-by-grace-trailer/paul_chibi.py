from PIL import Image, ImageDraw, ImageFilter
import numpy as np, math, colorsys
W,H=1080,1920
cut=Image.open("paul_cut.png").convert("RGBA")
a=np.asarray(cut).astype(np.float32)
# remove the staff top and the stray book (they'd poke out above the desk)
yy,xx=np.mgrid[0:1024,0:576]
a[...,3][(xx<148)&(yy>495)]=0
# deepen the blue cloak
rgb=a[...,:3]/255; mx=rgb.max(-1); mn=rgb.min(-1); s=(mx-mn)/(mx+1e-6)
blue=(rgb[...,2]>rgb[...,0]+0.08)&(rgb[...,2]>=rgb[...,1])&(s>0.15)
v=mx[blue]
navy=np.array([0.13,0.22,0.55])
rgb[blue]=navy[None,:]*(0.55+0.75*v)[:,None]
a[...,:3]=np.clip(rgb*255,0,255)
cut=Image.fromarray(a.astype(np.uint8),"RGBA")
cut.putalpha(cut.getchannel("A").filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1)))
bg=Image.open("fix3/cell_5.png").convert("RGB").resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,60,2)).convert("RGBA")
# Paul: figure is y 30..1000 in its own picture; scale so he's big
sc=1.45*W/576*0.62   # pixels per source px
P=cut.resize((int(576*sc),int(1024*sc)),Image.LANCZOS)
ox=int(W*0.52-288*sc); oy=int(H*0.175)
bg.alpha_composite(P,(ox,oy))
to=lambda x,y:(ox+x*sc, oy+y*sc)
desk_top=to(0,600)[1]
d=ImageDraw.Draw(bg)
# desk: top surface + front
OUT=(60,38,22,255)
d.polygon([(-20,desk_top),(W+20,desk_top),(W+20,desk_top+110),(-20,desk_top+110)],fill=(150,98,58,255),outline=OUT)
d.line((0,desk_top,W,desk_top),fill=(196,140,88,255),width=8)
d.rectangle((-5,desk_top+110,W+5,H+5),fill=(112,70,40,255),outline=OUT,width=6)
for k in range(1,4): d.line((0,desk_top+110+k*((H-desk_top-110)//4),W,desk_top+110+k*((H-desk_top-110)//4)),fill=(92,56,32,255),width=5)
d.line((0,desk_top+110,W,desk_top+110),fill=OUT,width=6)
# scroll on the desk
sx0,sx1,sy=int(W*0.40),int(W*0.66),int(desk_top+55)
d.rounded_rectangle((sx0,sy-30,sx1,sy+34),10,fill=(240,226,190,255),outline=OUT,width=4)
for xr in (sx0,sx1): d.rounded_rectangle((xr-18,sy-40,xr+18,sy+44),16,fill=(214,190,140,255),outline=OUT,width=4)
for k in range(4): d.line((sx0+40,sy-14+k*12,sx1-60-(k%2)*60,sy-14+k*12),fill=(120,96,70,255),width=3)
# clay oil lamp, front left
lx,ly=int(W*0.86),int(desk_top+62)
Z=1.6
d.ellipse((lx-70*Z,ly-30*Z,lx+70*Z,ly+40*Z),fill=(176,96,52,255),outline=OUT,width=5)
d.polygon([(lx-55*Z,ly-5*Z),(lx-110*Z,ly-22*Z),(lx-112*Z,ly+2*Z),(lx-60*Z,ly+20*Z)],fill=(176,96,52,255),outline=OUT)
d.ellipse((lx-20*Z,ly-22*Z,lx+20*Z,ly-6*Z),fill=(90,50,28,255))
d.ellipse((lx-122*Z,ly-80*Z,lx-92*Z,ly-18*Z),fill=(255,196,80,255)); d.ellipse((lx-114*Z,ly-62*Z,lx-100*Z,ly-26*Z),fill=(255,244,200,255))
# chain: right wrist -> ring on the desk top
IRON=(96,90,84,255); HI=(210,196,170,255); DK=(25,23,22,255)
w0=to(166,410); ring=(w0[0]+40, desk_top+40)
def bez(t,p):
    (x0,y0),(x1,y1),(x2,y2),(x3,y3)=p; u=1-t
    return (u**3*x0+3*u*u*t*x1+3*u*t*t*x2+t**3*x3, u**3*y0+3*u*u*t*y1+3*u*t*t*y2+t**3*y3)
pts=[w0,(w0[0]-60,w0[1]+200),(ring[0]-90,ring[1]-160),ring]
samp=[bez(i/400,pts) for i in range(401)]
acc=[0]
for i in range(1,401): acc.append(acc[-1]+math.dist(samp[i],samp[i-1]))
L=Image.new("RGBA",(W,H),(0,0,0,0)); link=42; j=0
for m in range(int(acc[-1]//link)):
    s_=m*link
    while acc[j]<s_: j+=1
    x,y=samp[j]; x2,y2=samp[min(j+8,400)]; ang=math.atan2(y2-y,x2-x)
    lw,lh=(link*0.62,link*0.36) if m%2==0 else (link*0.62,link*0.16)
    E=Image.new("RGBA",(int(lw*2+30),int(lw*2+30)),(0,0,0,0)); e=ImageDraw.Draw(E); c=E.width/2
    if m%2==0:
        e.ellipse((c-lw,c-lh,c+lw,c+lh),outline=DK,width=15); e.ellipse((c-lw,c-lh,c+lw,c+lh),outline=IRON,width=9); e.arc((c-lw,c-lh,c+lw,c+lh),190,260,fill=HI,width=4)
    else:
        e.rounded_rectangle((c-lw,c-lh,c+lw,c+lh),int(lh),fill=IRON,outline=DK,width=4)
    E=E.rotate(-math.degrees(ang),resample=Image.BICUBIC); L.alpha_composite(E,(int(x-E.width/2),int(y-E.height/2)))
ld=ImageDraw.Draw(L); rx,ry=ring
ld.ellipse((rx-26,ry-26,rx+26,ry+26),outline=DK,width=14); ld.ellipse((rx-26,ry-26,rx+26,ry+26),outline=IRON,width=9)
ld.rounded_rectangle((rx-22,ry+16,rx+22,ry+34),6,fill=DK)
# cuff around the wrist
C=Image.new("RGBA",(140,140),(0,0,0,0)); cd=ImageDraw.Draw(C)
cd.rounded_rectangle((70-48,70-20,70+48,70+20),12,fill=IRON,outline=DK,width=5); cd.line((70-38,70-9,70+38,70-9),fill=HI,width=4)
C=C.rotate(-15,resample=Image.BICUBIC); L.alpha_composite(C,(int(w0[0]-70),int(w0[1]-70)))
sh=L.getchannel("A").filter(ImageFilter.GaussianBlur(6)).point(lambda v:v*0.55)
bg.paste((0,0,0,255),(10,14),sh); bg.alpha_composite(L)
# dim amber light from the lamp and a little on his face
arr=np.asarray(bg.convert("RGB")).astype(np.float32)/255
Y,X=np.mgrid[0:H,0:W]
g=lambda x,y,r: np.exp(-(((X-x)**2+(Y-y)**2)/(2*r*r)))
fx,fy=to(300,230)
light=np.clip(0.38+0.75*g(lx-107*Z,ly-50*Z,360)+0.45*g(fx,fy,300),0,1.15)
out=arr*light[...,None]*np.array([1.0,0.82,0.58])
Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save("/home/user/awesome-claude-skills/scripture-shorts/projects/saved-by-grace-trailer/images/paul.jpg",quality=92)
print("ok", desk_top, w0)
