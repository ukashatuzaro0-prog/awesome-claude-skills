from PIL import Image, ImageFilter, ImageEnhance, ImageChops
import numpy as np
W,H=1080,1920
I="/home/user/awesome-claude-skills/scripture-shorts/projects/saved-by-grace-trailer/images/"
def up(p):
    im=Image.open(p).convert("RGB").resize((W,H),Image.LANCZOS)
    return im.filter(ImageFilter.UnsharpMask(2,60,2))
cut=Image.open("you_cut.png").convert("RGBA"); cut=cut.crop(cut.getchannel("A").point(lambda v:255 if v>20 else 0).getbbox())
def place(bg,h,cx,bottom,tint=None,bright=1.0):
    c=cut.resize((int(cut.width*h*H/cut.height),int(h*H)),Image.LANCZOS)
    rgb=ImageEnhance.Brightness(c.convert("RGB")).enhance(bright)
    if tint: rgb=ImageChops.multiply(rgb,Image.new("RGB",rgb.size,tint))
    c=Image.merge("RGBA",(*rgb.split(),c.getchannel("A")))
    x=int(cx*W-c.width/2); y=int(bottom*H-c.height)
    sh=Image.new("RGBA",bg.size,(0,0,0,0)); e=Image.new("L",(int(c.width*0.8),int(c.width*0.14)),0)
    from PIL import ImageDraw; ImageDraw.Draw(e).ellipse((0,0,e.width-1,e.height-1),fill=140)
    sh.paste((0,0,0,255),(x+int(c.width*0.1),y+c.height-e.height//2),e.filter(ImageFilter.GaussianBlur(12)) if False else e)
    sh=sh.filter(ImageFilter.GaussianBlur(14))
    out=bg.convert("RGBA"); out.alpha_composite(sh); out.alpha_composite(c,(x,y)); return out.convert("RGB")
# reading by lamplight
place(up("fix2/room_2.png"),0.50,0.36,1.0,tint=(255,214,170),bright=0.95).save(I+"lamp.jpg",quality=92)
# at the cross
place(up("fix2/cross_3.png"),0.50,0.30,1.0,bright=0.95).save(I+"cross.jpg",quality=92)
up("fix2/james_2.png").save(I+"04.jpg",quality=92)
up("fix3/coins_9.png").save(I+"02.jpg",quality=92)
