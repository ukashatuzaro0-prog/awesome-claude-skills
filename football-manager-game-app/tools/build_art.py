"""Draw the app icon and opening screen for both phones. Needs Pillow. Run it again only to change the picture."""
from pathlib import Path
from PIL import Image, ImageDraw

APP = Path(__file__).resolve().parent.parent
RES = APP / "android/app/src/main/res"
IOS = APP / "ios/App/App/Assets.xcassets"
GREEN, DEEP, WHITE = ["#2f8a4a", "#287e42"], "#0e3a28", "#f6f6ee"


def flag(size, zoom, plain=False):
    """the corner flag, centred. zoom 1 fills the picture as the web icon does; plain leaves out the pitch behind it"""
    k = 4 if size < 1100 else 2
    s, z = size * k, size * k / 512 * zoom
    X, Y = (lambda x: s / 2 + (x - 256) * z), (lambda y: s / 2 + (y - 256) * z)
    im = Image.new("RGB", (s, s), DEEP)
    d = ImageDraw.Draw(im)
    if not plain:
        for i in range(-6, 10):
            d.rectangle([X(i * 128), 0, X(i * 128 + 128), Y(392)], fill=GREEN[i % 2])
        d.rectangle([0, Y(381), s, Y(403)], fill=WHITE)
    else:
        d.rounded_rectangle([X(100), Y(381), X(412), Y(403)], 11 * z, fill=WHITE)
    r = 128
    d.arc([X(166 - r), Y(391 - r), X(166 + r), Y(391 + r)], 270, 360, fill=WHITE, width=round(18 * z))
    d.polygon([(X(178), Y(104)), (X(396), Y(172)), (X(178), Y(172))], fill="#ffd530")
    d.polygon([(X(178), Y(172)), (X(396), Y(172)), (X(178), Y(240))], fill="#e8ba10")
    d.rounded_rectangle([X(154), Y(96), X(178), Y(404)], 12 * z, fill=WHITE)
    return im.resize((size, size), Image.LANCZOS)


def rounded(im, share):
    k, n = 4, im.width
    m = Image.new("L", (n * k, n * k), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, n * k - 1, n * k - 1], n * k * share, fill=255)
    out = im.convert("RGBA")
    out.putalpha(m.resize((n, n), Image.LANCZOS))
    return out


for name, x in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    d = RES / f"mipmap-{name}"
    rounded(flag(round(48 * x), .9), .2).save(d / "ic_launcher.png")
    rounded(flag(round(48 * x), .72), .5).save(d / "ic_launcher_round.png")
    flag(round(108 * x), .58).save(d / "ic_launcher_foreground.png")
flag(480, .5, True).save(RES / "drawable/splash.png")
flag(1024, 1).save(IOS / "AppIcon.appiconset/AppIcon-512@2x.png")
big = Image.new("RGB", (2732, 2732), DEEP)
big.paste(flag(560, .9, True), ((2732 - 560) // 2,) * 2)
for n in ("", "-1", "-2"):
    big.save(IOS / f"Splash.imageset/splash-2732x2732{n}.png", optimize=True)
flag(512, 1).save(APP / "store/icon-512.png")
print("icons drawn")
