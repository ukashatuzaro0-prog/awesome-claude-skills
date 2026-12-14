#!/usr/bin/env python3
"""Draw every shot of a project here, with no pictures or clips from anyone.

Each shot in shots.json gets a "scene" (sky, sun, hills, things) and this script
renders it as a moving clip, <id>.mp4, in the images folder. assemble.py then
uses those clips like any others, so captions, timing and the outro all stay the same.

Looks (project "look", or --look):
  papercut  layered paper hills with soft shadows, silhouettes, drifting light
  glass     the same scene turned into stained glass with lead lines, lit from behind

Usage:
    python scenes.py --project shots.json --audio book.mp3 --words book.json --images DIR
    python scenes.py ... --only 03 07       # redraw some shots
    python scenes.py ... --still            # one picture per shot (fast check), as <id>.jpg

scene keys:
  sky: dawn | day | gold | dusk | night | storm | fire | heaven
  sun: [x, y] (0..1) or null;  moon: [x, y];  rays: true;  stars: true;  clouds: n
  hills: number of hill layers (default 3; 0 = none);  ground: 0.70 (top of the nearest hill)
  particles: dust | sparkle | embers | snow | none
  camera: drift | push | pull | rise | still   (slow, gentle)
  things: [{icon | draw, x, y, h, color, glow, anim, flip, layer}]
    icon: a name from assets/icons/game-icons.json (kneeling, lion, sheep, crown, dove ...)
    draw: cross | crosses | tomb | path | city | flame
    x, y: where the bottom-centre of the thing stands (0..1);  h: height (0..1 of the frame)
    color: "ink" (dark silhouette, default) | "light" (cream paper) | "gold" | [r, g, b]
    glow: true for a soft light around it;  flip: mirror it
    anim: rise | grow | bob | fly | pulse | fade | sway  (fly needs "to": [x, y])
    layer: 0 = behind the far hills ... hills+1 = in front of all (default: in front)
"""
import argparse
import io
import json
import math
import os
import subprocess
import sys
import zlib

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from assemble import resolve  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ICONS = os.path.join(HERE, "..", "assets", "icons", "game-icons.json")

# sky stops top -> horizon, hill colours far -> near, ink, light colour
SKIES = {
    "dawn": ([(34, 28, 70), (150, 80, 120), (250, 150, 100), (255, 214, 150)],
             [(196, 120, 120), (130, 70, 96), (70, 38, 64), (34, 18, 36)], (255, 220, 160)),
    "day": ([(92, 150, 210), (150, 190, 225), (232, 226, 200), (250, 236, 200)],
            [(150, 180, 160), (98, 140, 112), (58, 98, 74), (30, 58, 44)], (255, 246, 220)),
    "gold": ([(120, 70, 40), (220, 140, 70), (255, 200, 120), (255, 236, 190)],
             [(200, 130, 80), (150, 90, 56), (96, 54, 36), (46, 26, 20)], (255, 236, 190)),
    "dusk": ([(26, 22, 60), (90, 50, 110), (220, 100, 90), (255, 170, 110)],
             [(130, 70, 100), (86, 44, 80), (50, 26, 54), (24, 12, 28)], (255, 200, 150)),
    "night": ([(6, 10, 30), (16, 26, 62), (40, 56, 104), (70, 84, 130)],
              [(46, 56, 96), (30, 38, 72), (18, 22, 46), (8, 10, 24)], (210, 220, 255)),
    "storm": ([(20, 22, 30), (46, 48, 60), (84, 84, 96), (120, 116, 120)],
              [(70, 72, 84), (48, 50, 60), (30, 30, 38), (14, 14, 20)], (220, 220, 230)),
    "fire": ([(30, 6, 6), (100, 20, 10), (220, 90, 30), (255, 180, 80)],
             [(150, 50, 30), (100, 30, 20), (56, 16, 12), (24, 6, 6)], (255, 210, 140)),
    "heaven": ([(250, 232, 190), (255, 240, 210), (255, 248, 230), (255, 252, 240)],
               [(240, 220, 180), (226, 200, 160), (206, 176, 136), (180, 146, 108)], (255, 255, 250)),
}
GOLD = (255, 204, 110)
_icons = None


def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def rng(seed):
    return np.random.default_rng(zlib.crc32(str(seed).encode()))


# ---------------------------------------------------------------- pieces
def gradient(w, h, stops):
    y = np.linspace(0, 1, h)
    pos = np.linspace(0, 1, len(stops))
    out = np.zeros((h, 3))
    for c in range(3):
        out[:, c] = np.interp(y, pos, [s[c] for s in stops])
    return np.repeat(out[:, None, :], w, axis=1)


def paper_noise(w, h, seed, amt=7):
    r = rng(seed)
    n = r.normal(0, 1, (h // 4 + 1, w // 4 + 1)).astype(np.float32)
    n = np.array(Image.fromarray(n).resize((w, h), Image.BICUBIC))
    fine = r.normal(0, 0.5, (h, w)).astype(np.float32)
    return (n + fine) * amt


def icon_mask(name, h_px, flip=False):
    global _icons
    import cairosvg

    if _icons is None:
        _icons = json.load(open(ICONS))
    body = _icons["icons"].get(name)
    if body is None:
        raise SystemExit(f"unknown icon '{name}'. Known: {', '.join(sorted(_icons['icons']))}")
    s = _icons["width"]
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s} {s}" width="{h_px}" height="{h_px}">'
           f'{body}</svg>').replace("currentColor", "#fff")
    im = Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode()))).convert("RGBA")
    m = im.getchannel("A")
    bb = m.getbbox()
    m = m.crop(bb) if bb else m
    if m.height:  # scale so the drawn part (not the icon's padding) is h_px tall
        m = m.resize((max(1, round(m.width * h_px / m.height)), h_px), Image.LANCZOS)
    return m.transpose(Image.FLIP_LEFT_RIGHT) if flip else m


def drawn_mask(kind, h_px, seed=0):
    """Simple shapes drawn here: crosses, the empty tomb, a city on a hill, a flame."""
    S = 4  # supersample
    H = h_px * S
    if kind == "cross":
        W = int(H * 0.62)
        im = Image.new("L", (W, H), 0)
        d = ImageDraw.Draw(im)
        bw = H * 0.09
        d.rectangle([W / 2 - bw / 2, 0, W / 2 + bw / 2, H], fill=255)
        d.rectangle([0, H * 0.22, W, H * 0.22 + bw], fill=255)
    elif kind == "crosses":
        W = int(H * 1.9)
        im = Image.new("L", (W, H), 0)
        d = ImageDraw.Draw(im)
        for cx, sc in ((0.5, 1.0), (0.16, 0.72), (0.84, 0.72)):
            hh, bw = H * sc, H * sc * 0.08
            x = W * cx
            d.rectangle([x - bw / 2, H - hh, x + bw / 2, H], fill=255)
            d.rectangle([x - hh * 0.3, H - hh + hh * 0.22, x + hh * 0.3, H - hh + hh * 0.22 + bw], fill=255)
    elif kind == "tomb":  # rock face with an open doorway and the stone rolled aside
        W = int(H * 1.8)
        im = Image.new("L", (W, H), 0)
        d = ImageDraw.Draw(im)
        d.ellipse([-W * 0.1, H * 0.05, W * 0.95, H * 1.9], fill=255)
        d.ellipse([W * 0.26, H * 0.42, W * 0.5, H * 1.3], fill=0)  # dark doorway
        d.rectangle([W * 0.26, H * 0.86, W * 0.5, H], fill=0)
        d.ellipse([W * 0.62, H * 0.40, W * 0.98, H * 1.02], fill=255)  # the rolled stone
        d.ellipse([W * 0.68, H * 0.48, W * 0.92, H * 0.94], outline=0, width=int(H * 0.02))
    elif kind == "city":
        W = int(H * 2.4)
        im = Image.new("L", (W, H), 0)
        d = ImageDraw.Draw(im)
        r = rng(seed)
        x = 0
        while x < W:
            bw = r.uniform(0.08, 0.2) * H
            bh = r.uniform(0.3, 0.75) * H
            d.rectangle([x, H - bh, x + bw, H], fill=255)
            if r.random() < 0.35:
                d.pieslice([x, H - bh - bw / 2, x + bw, H - bh + bw / 2], 180, 360, fill=255)
            x += bw * 0.92
        for _ in range(3):  # towers
            tx = r.uniform(0.15, 0.85) * W
            d.rectangle([tx, H * 0.05, tx + H * 0.08, H], fill=255)
            d.polygon([(tx - H * 0.02, H * 0.08), (tx + H * 0.04, 0), (tx + H * 0.1, H * 0.08)], fill=255)
    elif kind == "flame":
        W = int(H * 0.6)
        im = Image.new("L", (W, H), 0)
        d = ImageDraw.Draw(im)
        pts = []
        for k in range(60):
            a = k / 59 * 2 * math.pi
            rr = 0.5 - 0.5 * math.cos(a)
            x = W / 2 + math.sin(a) * W * 0.45 * (1 - (1 - rr) ** 2) ** 0.5 * (0.6 + 0.4 * rr)
            y = H - rr * H
            pts.append((x, y))
        d.polygon(pts, fill=255)
    else:
        raise SystemExit(f"unknown draw '{kind}' (cross, crosses, tomb, city, flame)")
    return im.resize((max(1, im.width // S), h_px), Image.LANCZOS)


def hill_mask(w, h, top, amp, seed, rough=1.0):
    r = rng(seed)
    x = np.linspace(0, 1, w)
    y = np.full(w, top, dtype=float)
    for k, a in ((1.3, 1.0), (2.7, 0.45), (6.1, 0.16 * rough), (13.0, 0.05 * rough)):
        y += amp * a * np.sin(2 * math.pi * (x * k + r.random()))
    ys = (y * h).astype(int)
    m = (np.arange(h)[:, None] >= ys[None, :]).astype(np.uint8) * 255
    return Image.fromarray(m).filter(ImageFilter.GaussianBlur(0.8))


def soft_glow(mask, color, radius, strength):
    g = mask.filter(ImageFilter.GaussianBlur(radius))
    a = np.clip(np.asarray(g, np.float32) * strength, 0, 255).astype(np.uint8)
    out = Image.new("RGBA", mask.size, color + (0,))
    out.putalpha(Image.fromarray(a))
    return out


# ---------------------------------------------------------------- one scene
class Scene:
    def __init__(self, sc, W, H, seed):
        self.sc, self.W, self.H, self.seed = sc, W, H, seed
        self.M = int(W * 0.10)  # margin for parallax
        self.CW, self.CH = W + 2 * self.M, H + 2 * self.M
        sky_name = sc.get("sky", "dawn")
        stops, hills_c, light = SKIES[sky_name]
        self.light = light
        self.ink = tuple(int(c * 0.42) for c in hills_c[-1])
        CW, CH = self.CW, self.CH
        ground = sc.get("ground", 0.70)

        # sky with sun or moon glow
        sky = gradient(CW, CH, stops)
        yy, xx = np.mgrid[0:CH, 0:CW]
        for key, rad, col in (("sun", 0.20, light), ("moon", 0.10, (230, 236, 255))):
            if sc.get(key):
                sx, sy = sc[key][0] * CW, sc[key][1] * CH
                d = np.hypot(xx - sx, yy - sy) / (rad * CW)
                sky += np.exp(-d**2 * 0.5)[..., None] * (np.array(col) - sky) * 0.85
                sky += np.exp(-d**2 * 0.05)[..., None] * (np.array(col) - sky) * 0.35
        sky += paper_noise(CW, CH, seed, 4)[..., None]
        self.sky = Image.fromarray(np.clip(sky, 0, 255).astype(np.uint8)).convert("RGBA")
        d = ImageDraw.Draw(self.sky)
        if sc.get("sun"):
            sx, sy = sc["sun"][0] * CW, sc["sun"][1] * CH
            r = CW * 0.07
            d.ellipse([sx - r, sy - r, sx + r, sy + r], fill=tuple(min(255, c + 30) for c in light))
        if sc.get("moon"):
            mx, my = sc["moon"][0] * CW, sc["moon"][1] * CH
            r = CW * 0.05
            d.ellipse([mx - r, my - r, mx + r, my + r], fill=(240, 242, 255))
        if sc.get("stars"):
            r = rng(seed + 1)
            for _ in range(260):
                x, y = r.random() * CW, r.random() * CH * ground * 0.9
                s = r.choice([1, 1, 1.5, 2, 3])
                b = int(r.uniform(150, 255))
                d.ellipse([x - s, y - s, x + s, y + s], fill=(b, b, min(255, b + 20)))

        # rays from the sun (drawn as a separate layer so they can breathe)
        self.rays = None
        if sc.get("rays"):
            src = sc.get("sun") or [0.5, 0.0]
            rx, ry = src[0] * CW, src[1] * CH
            rim = Image.new("L", (CW, CH), 0)
            rd = ImageDraw.Draw(rim)
            r = rng(seed + 2)
            n = 14
            for k in range(n):
                a = math.pi * (0.08 + 0.84 * (k + r.uniform(-0.3, 0.3)) / (n - 1))
                wd = r.uniform(0.025, 0.06)
                L = CH * 1.6
                rd.polygon([(rx, ry), (rx + L * math.cos(a - wd), ry + L * math.sin(a - wd)),
                            (rx + L * math.cos(a + wd), ry + L * math.sin(a + wd))], fill=int(r.uniform(40, 90)))
            rim = rim.filter(ImageFilter.GaussianBlur(CW * 0.012))
            self.rays = soft_glow(rim, light, 1, 1.0)

        # clouds: soft paper puffs
        self.clouds = []
        r = rng(seed + 3)
        for k in range(sc.get("clouds", 0)):
            cw = int(CW * r.uniform(0.35, 0.6))
            ch = int(cw * 0.5)
            m = Image.new("L", (cw, ch), 0)
            md = ImageDraw.Draw(m)
            md.ellipse([cw * 0.06, ch * 0.58, cw * 0.94, ch * 0.92], fill=255)
            for _ in range(6):
                bx = r.uniform(0.22, 0.78) * cw
                br = r.uniform(0.12, 0.22) * cw * (1 - abs(bx / cw - 0.5))
                by = ch * 0.72 - br * r.uniform(0.2, 0.8)
                md.ellipse([bx - br, by - br, bx + br, by + br], fill=255)
            m = m.filter(ImageFilter.GaussianBlur(1.5))
            mix = 0.3 if sky_name in ("storm", "night") else 0.12
            col = tuple(int(light[i] * (1 - mix) + stops[1][i] * mix) for i in range(3))
            if sky_name == "storm":
                col = tuple(int(c * 0.62) for c in col)
            layer = Image.new("RGBA", (cw, ch), col + (0,))
            layer.putalpha(m.point(lambda v: int(v * 0.9)))
            # paper shading: a darker underside
            shade = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
            under = Image.new("L", (cw, ch), 0)
            ImageDraw.Draw(under).rectangle([0, ch * 0.74, cw, ch], fill=34)
            shade.putalpha(Image.fromarray(np.minimum(np.asarray(under), np.asarray(m))).filter(ImageFilter.GaussianBlur(8)))
            layer.alpha_composite(shade)
            y = r.uniform(0.06, ground * 0.5) * CH
            self.clouds.append((None, layer, r.uniform(-0.2, 1.0) * CW - cw / 2, y, r.uniform(8, 22) * (1 if k % 2 else -1)))

        # hills: far to near, each a paper layer with a soft shadow on what is behind it
        nh = sc.get("hills", 3)
        self.hills = []
        for k in range(nh):
            depth = (k + 1) / nh  # 0 far .. 1 near
            top = ground - 0.16 * (1 - depth) - (0.04 if k == 0 else 0)
            mask = hill_mask(CW, CH, top, 0.022 + 0.02 * depth, seed * 10 + k, rough=0.6 + depth)
            ci = len(hills_c) - nh + k
            col = np.array(hills_c[max(0, ci)], np.float32)
            arr = np.empty((CH, CW, 3), np.float32)
            arr[:] = col
            arr += paper_noise(CW, CH, seed * 10 + k + 50, 5)[..., None]
            yy = np.linspace(0, 1, CH)[:, None, None]  # a little lighter at the top edge
            arr += (1 - np.clip((yy - top) * 6, 0, 1)) * 10
            layer = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).convert("RGBA")
            layer.putalpha(mask)
            shadow = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
            sm = mask.transform(mask.size, Image.AFFINE, (1, 0, 0, 0, 1, 6), resample=Image.BILINEAR)
            shadow.putalpha(sm.filter(ImageFilter.GaussianBlur(5)).point(lambda v: int(v * 0.38)))
            self.hills.append((shadow, layer, depth))

        # things
        self.things = []
        for n, th in enumerate(sc.get("things", [])):
            hp = int(th.get("h", 0.2) * H)
            m = icon_mask(th["icon"], hp, th.get("flip")) if "icon" in th else drawn_mask(th["draw"], hp, seed + n)
            c = th.get("color", "ink")
            if isinstance(c, list):
                col, c = tuple(c), "colour"
            else:
                col = {"light": tuple(min(255, int(v * 0.97)) for v in light), "gold": GOLD}.get(c, self.ink)
            pad = int(hp * 0.35)
            big = Image.new("L", (m.width + 2 * pad, m.height + 2 * pad), 0)
            big.paste(m, (pad, pad))
            body = Image.new("RGBA", big.size, col + (0,))
            body.putalpha(big)
            if th.get("glow"):
                glow = soft_glow(big, GOLD if c in ("gold", "light") else (light if c == "ink" else col), hp * 0.08, 2.2)
            elif c == "ink":  # a thin rim of sky light so dark figures read against dark hills
                glow = soft_glow(big, light, max(2, hp * 0.012), 1.6)
            else:
                glow = None
            shadow = None
            if c != "ink":
                shadow = Image.new("RGBA", big.size, (0, 0, 0, 0))
                shadow.putalpha(big.filter(ImageFilter.GaussianBlur(6)).point(lambda v: int(v * 0.35)))
            self.things.append(dict(th, body=body, glow=glow, shadow=shadow, pad=pad, layer=th.get("layer", nh + 1)))

        # particles
        r = rng(seed + 4)
        kind = sc.get("particles", "dust")
        self.pkind = kind
        self.parts = [(r.random(), r.random(), r.uniform(0.4, 1.0), r.random()) for _ in range(90 if kind != "none" else 0)]

    # -------------------------------------------------------------- frame
    def frame(self, t, dur):
        sc, CW, CH, M, W, H = self.sc, self.CW, self.CH, self.M, self.W, self.H
        p = t / max(dur, 0.01)
        cam = sc.get("camera", "drift")
        e = ease(p)
        zoom, px, py = 1.0, 0.0, 0.0
        if cam == "drift":
            px = -0.5 + e
        elif cam == "push":
            zoom = 1.0 + 0.08 * e
        elif cam == "pull":
            zoom = 1.08 - 0.08 * e
        elif cam == "rise":
            py = 0.5 - e
        img = self.sky.copy()
        if self.rays is not None:
            a = 0.75 + 0.25 * math.sin(t * 1.3)
            r = self.rays.copy()
            r.putalpha(r.getchannel("A").point(lambda v: int(v * a)))
            img.alpha_composite(r)
        for sh, layer, x0, y, v in self.clouds:
            x = int(x0 + v * t - px * M * 0.3)
            self._paste(img, layer, x, int(y))

        def place_things(layer_no):
            for th in self.things:
                if th["layer"] != layer_no:
                    continue
                self._thing(img, th, t, dur, px, py)

        place_things(0)
        for k, (shadow, layer, depth) in enumerate(self.hills):
            dx = int(-px * M * depth)
            dy = int(-py * M * depth)
            self._paste(img, shadow, dx, dy - 4)
            self._paste(img, layer, dx, dy)
            place_things(k + 1)
        place_things(len(self.hills) + 1)

        if self.parts:
            ov = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
            d = ImageDraw.Draw(ov)
            for x0, y0, sz, ph in self.parts:
                if self.pkind == "embers":
                    x = (x0 + 0.03 * math.sin(t * 1.5 + ph * 9)) * CW
                    y = ((y0 - t * 0.05 * sz) % 1.0) * CH
                    col, rr = (255, 150 + int(80 * ph), 60), 2 + 3 * sz
                elif self.pkind == "snow":
                    x = (x0 + 0.02 * math.sin(t + ph * 9)) * CW
                    y = ((y0 + t * 0.04 * sz) % 1.0) * CH
                    col, rr = (255, 255, 255), 2 + 3 * sz
                else:  # dust / sparkle: slow drift up
                    x = (x0 + 0.02 * math.sin(t * 0.7 + ph * 9)) * CW
                    y = ((y0 - t * 0.012 * sz) % 1.0) * CH
                    col, rr = (self.light if self.pkind == "dust" else GOLD), 1.5 + 3 * sz
                tw = 0.5 + 0.5 * math.sin(t * (2 + 3 * ph) + ph * 20)
                a = int((90 if self.pkind == "dust" else 200) * tw)
                d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=col + (a,))
                if self.pkind == "sparkle" and tw > 0.8:
                    L = rr * 4
                    d.line([x - L, y, x + L, y], fill=col + (a,), width=1)
                    d.line([x, y - L, x, y + L], fill=col + (a,), width=1)
            ov = ov.filter(ImageFilter.GaussianBlur(0.8))
            img.alpha_composite(ov)

        cw, ch = W / zoom, H / zoom
        l = M + (W - cw) / 2 + px * M * 0.15
        tp = M + (H - ch) / 2 + py * M * 0.15
        return img.convert("RGB").resize((W, H), Image.BILINEAR, box=(l, tp, l + cw, tp + ch))

    @staticmethod
    def _paste(img, layer, dx, dy):
        sx, sy = max(0, -dx), max(0, -dy)
        if sx >= layer.width or sy >= layer.height or dx >= img.width or dy >= img.height:
            return
        img.alpha_composite(layer, (max(0, dx), max(0, dy)), (sx, sy))

    def _thing(self, img, th, t, dur, px, py):
        CW, CH, M = self.CW, self.CH, self.M
        x, y = th.get("x", 0.5), th.get("y", 0.7)
        anim = th.get("anim", "")
        alpha, scale, dy = 1.0, 1.0, 0.0
        if anim == "rise":
            k = ease(t / 1.2)
            alpha, dy = k, (1 - k) * 0.04
        elif anim == "grow":
            k = ease(t / 1.6)
            alpha, scale = min(1, k * 2), 0.55 + 0.45 * k
        elif anim == "fade":
            alpha = ease(t / 1.5)
        elif anim == "bob":
            dy = 0.006 * math.sin(t * 2.2)
        elif anim == "fly" and "to" in th:
            k = ease(t / dur)
            x = x + (th["to"][0] - x) * k
            y = y + (th["to"][1] - y) * k
            dy = 0.008 * math.sin(t * 6)
        pulse = 1.0
        if anim == "pulse":
            pulse = 0.65 + 0.35 * math.sin(t * 2.5)
        depth = th["layer"] / max(1, len(self.hills))
        bx = M + x * self.W - px * M * min(1.0, depth)
        by = M + (y + dy) * self.H - py * M * min(1.0, depth)
        for key in ("glow", "shadow", "body"):
            im = th.get(key)
            if im is None:
                continue
            if scale != 1.0:
                im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.BILINEAR)
            a = alpha * (pulse if key == "glow" else 1.0)
            if anim == "sway" and key == "body":
                im = im.rotate(3 * math.sin(t * 1.5), resample=Image.BICUBIC, center=(im.width / 2, im.height - th["pad"] * scale))
            if a < 1.0:
                im = im.copy()
                im.putalpha(im.getchannel("A").point(lambda v: int(v * a)))
            off = (8, 8) if key == "shadow" else (0, 0)
            pad = th["pad"] * scale
            X = int(bx - im.width / 2 + off[0])
            Y = int(by - im.height + pad + off[1])
            self._paste(img, im, X, Y)


# ---------------------------------------------------------------- stained glass
class Glass:
    """Turns a frame into stained glass: cells of flat colour, lead lines, light from behind."""

    def __init__(self, W, H, seed, cell=64):
        from scipy.spatial import cKDTree

        r = rng(seed)
        n = int(W * H / cell**2)
        pts = np.c_[r.random(n) * W, r.random(n) * H]
        # finer cells in the middle third, where the subject usually is
        extra = np.c_[r.random(n // 2) * W, (0.4 + 0.45 * r.random(n // 2)) * H]
        pts = np.r_[pts, extra]
        yy, xx = np.mgrid[0:H, 0:W]
        _, lab = cKDTree(pts).query(np.c_[xx.ravel(), yy.ravel()])
        self.vor = lab.reshape(H, W).astype(np.int64)
        self.n = len(pts)
        self.jit = r.uniform(0.86, 1.14, self.n * 8).astype(np.float32)
        self.W, self.H = W, H

    def __call__(self, frame, t):
        a = np.asarray(frame, np.float32)
        # split panes where the picture changes a lot (on a smoothed copy, so paper grain makes no specks)
        small = frame.resize((self.W // 6, self.H // 6), Image.BILINEAR).filter(ImageFilter.GaussianBlur(2))
        lum = np.asarray(small.convert("L").resize((self.W, self.H), Image.BILINEAR), np.float32)
        band = np.clip(lum // 56, 0, 5).astype(np.int64)
        lab = self.vor * 6 + band
        nb = self.n * 6
        cnt = np.bincount(lab.ravel(), minlength=nb) + 1e-6
        out = np.empty_like(a)
        for c in range(3):
            s = np.bincount(lab.ravel(), weights=a[..., c].ravel(), minlength=nb) / cnt
            out[..., c] = s[lab]
        # richer glass: more saturation, a little brightness jitter per pane
        g = out.mean(axis=2, keepdims=True)
        out = g + (out - g) * 1.35
        out *= self.jit[lab % len(self.jit)][..., None]
        # light from behind: a soft moving sheen
        yy = np.linspace(0, 1, self.H)[:, None]
        xx = np.linspace(0, 1, self.W)[None, :]
        sheen = np.exp(-((xx + yy * 0.6 - (t * 0.12 % 1.8) + 0.4) ** 2) / 0.02)
        out *= (1 + 0.18 * sheen)[..., None]
        # lead lines between panes
        edge = np.zeros((self.H, self.W), bool)
        edge[:, 1:] |= lab[:, 1:] != lab[:, :-1]
        edge[1:, :] |= lab[1:, :] != lab[:-1, :]
        lead = Image.fromarray((edge * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.2))
        la = np.asarray(lead, np.float32)[..., None] / 255
        out = out * (1 - la) + np.array([22, 18, 16]) * la
        return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--words", required=True)
    ap.add_argument("--images", required=True)
    ap.add_argument("--look", default="")
    ap.add_argument("--only", nargs="*", default=[])
    ap.add_argument("--still", action="store_true", help="one picture per shot (to check the layout)")
    ap.add_argument("--size", default="1080x1920")
    ap.add_argument("--fps", type=int, default=30)
    a = ap.parse_args()

    project = json.load(open(a.project))
    words = json.load(open(a.words))["words"]
    _, _, shots, end_card_at, total = resolve(project, words)
    look = a.look or project.get("look", "papercut")
    W, H = map(int, a.size.split("x"))
    os.makedirs(a.images, exist_ok=True)
    glass = Glass(W, H, 7) if look == "glass" else None

    for n, sh in enumerate(shots):
        if a.only and sh["id"] not in a.only:
            continue
        if "scene" not in sh:
            continue
        # the clip covers the shot; the last shot also runs under the closing fade
        dur = sh["end"] - sh["t"] + 0.5
        if n == len(shots) - 1 and project.get("outro"):
            dur = min(dur, end_card_at - sh["t"] + project["outro"].get("fade", 5.0) + 0.5)
        sc = Scene(sh["scene"], W, H, seed=zlib.crc32(sh["id"].encode()) % 100000)
        if a.still:
            f = sc.frame(dur * 0.6, dur)
            (glass(f, dur * 0.6) if glass else f).save(os.path.join(a.images, f"{sh['id']}.jpg"), quality=90)
            print(f"{sh['id']}: still")
            continue
        out = os.path.join(a.images, f"{sh['id']}.mp4")
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                              "-r", str(a.fps), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16",
                              "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
        nf = int(dur * a.fps) + 1
        for i in range(nf):
            f = sc.frame(i / a.fps, dur)
            if glass:
                f = glass(f, i / a.fps)
            p.stdin.write(f.tobytes())
        p.stdin.close()
        p.wait()
        print(f"{sh['id']}: {dur:.1f}s -> {out}")


if __name__ == "__main__":
    main()
