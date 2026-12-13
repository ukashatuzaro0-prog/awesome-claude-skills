"""Bring still pictures to life, timed to words: glows, lamp flicker, sparkles,
light rays, a floating object that moves (cut out and lifted off the picture),
and flaming arrows that fly in and burst into smoke.

All positions are fractions (0..1) of the picture. Effects are drawn on the
picture before the camera move, so they move with it.

Used by assemble.py from a project's "animations" block:
  "animations": { "<image id>": [ {"type": "glow", "pos": [x, y], "r": [rx, ry], "at": "word", "until": "word"}, ... ] }

Types and keys:
  lamp     pos, r, [flare_at, flare]          flickering warm light, optional flare on a word
  glow     pos, r, at, [until, peak]          golden glow that fades in on a word and pulses
  sparkles pos, r, [at, n, size, burst]       twinkling four-point stars in an ellipse
  rays     pos, [at, n, peak, spin]           slowly turning light rays from a point
  float    box [x0,y0,x1,y1], [bob, at, move [dx,dy], scale, dur]
                                              cut an object out, let it bob, then move it on a word
                                              (fade: true makes it vanish as it moves)
  arrows   from_box [x0,y0,x1,y1], to [x,y], hits ["word", ...], [flight]
                                              flaming arrows that hit on each word and puff into smoke
  grade    color [r,g,b], amount, [at, until]  colour the whole picture (sunrise, midday, night)
  rise     pos, to, [n, speed, at]             golden lights drifting from pos towards to
"""
import math
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

GOLD = np.array([255, 200, 110], np.float32)
WARM = np.array([255, 150, 60], np.float32)


def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def flicker(t, seed=0):
    return 0.78 + 0.12 * math.sin(t * 9.1 + seed) + 0.07 * math.sin(t * 23.7 + seed * 2) + 0.05 * math.sin(t * 3.3)


class Glow:
    """Additive elliptical glow, computed only inside its bounding box."""

    def __init__(self, W, H, pos, r, color):
        cx, cy = pos[0] * W, pos[1] * H
        rx, ry = r[0] * W, r[1] * H
        self.x0, self.x1 = int(max(0, cx - 2.5 * rx)), int(min(W, cx + 2.5 * rx))
        self.y0, self.y1 = int(max(0, cy - 2.5 * ry)), int(min(H, cy + 2.5 * ry))
        yy, xx = np.mgrid[self.y0:self.y1, self.x0:self.x1]
        d2 = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
        self.mask = (np.exp(-d2 * 1.2)[..., None] * color).astype(np.float32)

    def add(self, arr, k):
        if k > 0.004:
            arr[self.y0:self.y1, self.x0:self.x1] += self.mask * k


def star(draw, cx, cy, s, a):
    c = (255, 244, 205, int(255 * a))
    draw.polygon([(cx, cy - s * 2), (cx + s * 0.35, cy), (cx, cy + s * 2), (cx - s * 0.35, cy)], fill=c)
    draw.polygon([(cx - s * 2, cy), (cx, cy + s * 0.35), (cx + s * 2, cy), (cx, cy - s * 0.35)], fill=c)


class Animator:
    def __init__(self, img, specs, W, H, when):
        """img: PIL RGB picture at canvas size; specs: list of effect dicts;
        when(word_phrase) -> time in seconds (None if not given)."""
        self.W, self.H = W, H
        self.base = np.asarray(img, np.float32)
        self.fx = []
        for sp in specs:
            sp = dict(sp)
            for key in ("at", "until", "flare_at"):
                if sp.get(key):
                    sp[key + "_t"] = when(sp[key])
            if sp["type"] in ("lamp", "glow"):
                color = WARM if sp["type"] == "lamp" else GOLD
                sp["g"] = Glow(W, H, sp["pos"], sp.get("r", [0.06, 0.04]), color)
                if sp["type"] == "lamp":
                    sp["gf"] = Glow(W, H, sp["pos"], [x * 2.6 for x in sp.get("r", [0.06, 0.04])], GOLD)
            elif sp["type"] == "sparkles":
                rng = random.Random(hash(tuple(sp["pos"])) & 0xFFFF)
                sp["pts"] = []
                for _ in range(sp.get("n", 10)):
                    a, d = rng.uniform(0, 6.283), math.sqrt(rng.random())
                    sp["pts"].append((sp["pos"][0] + math.cos(a) * d * sp["r"][0], sp["pos"][1] + math.sin(a) * d * sp["r"][1],
                                      rng.uniform(0, 1), rng.uniform(0.6, 1.2)))
            elif sp["type"] == "rise":
                rng = random.Random(11)
                sp["pts"] = [(rng.random(), rng.uniform(-1, 1), rng.uniform(0.6, 1.3)) for _ in range(sp.get("n", 24))]
            elif sp["type"] == "float":
                sp.update(self._cut(sp["box"]))
            elif sp["type"] == "arrows":
                rng = random.Random(7)
                fl = sp.get("flight", 0.45)
                sp["list"] = []
                for w in sp["hits"]:
                    th = when(w)
                    fb = sp["from_box"]
                    start = (rng.uniform(fb[0], fb[2]), rng.uniform(fb[1], fb[3]))
                    end = (sp["to"][0] + rng.uniform(-0.04, 0.04), sp["to"][1] + rng.uniform(-0.05, 0.05))
                    sp["list"].append((th - fl, th, start, end))
            self.fx.append(sp)

    def _cut(self, box):
        """Lift an object off the picture: returns its sprite and a filled-in background."""
        import cv2

        W, H = self.W, self.H
        x0, y0, x1, y1 = int(box[0] * W), int(box[1] * H), int(box[2] * W), int(box[3] * H)
        src = self.base.astype(np.uint8)
        bgr = np.ascontiguousarray(src[:, :, ::-1])
        gc = np.zeros((H, W), np.uint8)
        bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
        cv2.grabCut(bgr, gc, (x0, y0, x1 - x0, y1 - y0), bgd, fgd, 6, cv2.GC_INIT_WITH_RECT)
        fg = np.where((gc == 1) | (gc == 3), 255, 0).astype(np.uint8)
        # keep the largest piece only, fill holes
        n, lab, stats, _ = cv2.connectedComponentsWithStats(fg)
        if n > 1:
            big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
            fg = np.where(lab == big, 255, 0).astype(np.uint8)
        fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
        hard = cv2.dilate(fg, np.ones((13, 13), np.uint8))
        bg = cv2.inpaint(bgr, hard, 15, cv2.INPAINT_TELEA)[:, :, ::-1]
        bg = Image.fromarray(np.ascontiguousarray(bg))
        holemask = Image.fromarray(hard).filter(ImageFilter.GaussianBlur(10))
        bg = Image.composite(bg.filter(ImageFilter.GaussianBlur(18)), bg, holemask)
        self.base = np.asarray(bg, np.float32)
        alpha = Image.fromarray(fg).filter(ImageFilter.GaussianBlur(2))
        sprite = Image.fromarray(src).crop((x0, y0, x1, y1)).convert("RGBA")
        sprite.putalpha(alpha.crop((x0, y0, x1, y1)))
        return {"sprite": sprite, "x0": x0, "y0": y0}

    def frame(self, t):
        arr = self.base.copy()
        W, H = self.W, self.H
        # additive light first
        for sp in self.fx:
            ty = sp["type"]
            if ty == "lamp":
                k = sp.get("strength", 0.55) * flicker(t, sp["pos"][0] * 10)
                sp["g"].add(arr, k)
                if sp.get("flare_at_t") is not None:
                    d = t - sp["flare_at_t"]
                    if -0.1 < d < 1.1:
                        sp["gf"].add(arr, sp.get("flare", 1.0) * math.sin(math.pi * ease((d + 0.1) / 1.2)))
            elif ty == "glow":
                a = sp.get("at_t")
                if a is None or t >= a - 0.15:
                    k = ease((t - (a or -9) + 0.15) / 0.45)
                    u = sp.get("until_t")
                    if u is not None:
                        k *= 1 - ease((t - u) / 0.5)
                    k *= sp.get("peak", 0.6) * (0.85 + 0.15 * math.sin(t * 6.0))
                    sp["g"].add(arr, k)
            elif ty == "rays":
                a = sp.get("at_t")
                k = sp.get("peak", 0.35) * (ease((t - a + 0.2) / 0.6) if a is not None else 1.0)
                if k > 0.01:
                    s = 4
                    L = Image.new("L", (W // s, H // s), 0)
                    d = ImageDraw.Draw(L)
                    ox, oy = sp["pos"][0] * W / s, sp["pos"][1] * H / s
                    n = sp.get("n", 12)
                    for i in range(n):
                        ang = i * 2 * math.pi / n + t * sp.get("spin", 0.25)
                        sw = 0.07 + 0.03 * math.sin(i * 1.7)
                        R = max(W, H) / s
                        d.polygon([(ox, oy), (ox + R * math.cos(ang - sw), oy + R * math.sin(ang - sw)),
                                   (ox + R * math.cos(ang + sw), oy + R * math.sin(ang + sw))], fill=110 if i % 2 else 70)
                    L = L.filter(ImageFilter.GaussianBlur(6)).resize((W, H), Image.BILINEAR)
                    yy, xx = np.ogrid[0:H, 0:W]
                    fall = np.exp(-(((xx - sp["pos"][0] * W) / (W * 0.6)) ** 2 + ((yy - sp["pos"][1] * H) / (H * 0.4)) ** 2))
                    arr += (np.asarray(L, np.float32) / 255 * fall * k)[..., None] * GOLD
        for sp in self.fx:
            if sp["type"] == "grade":
                a, u = sp.get("at_t"), sp.get("until_t")
                k = ease((t - a + 0.1) / 0.3) if a is not None else 1.0
                if u is not None:
                    k *= 1 - ease((t - u + 0.1) / 0.3)
                k *= sp.get("amount", 0.4)
                if k > 0.005:
                    mul = 1 + k * (np.array(sp["color"], np.float32) / 128 - 1)
                    arr *= mul
        img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).convert("RGBA")
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        dr = ImageDraw.Draw(layer)
        for sp in self.fx:
            ty = sp["type"]
            if ty == "float":
                bob = sp.get("bob", 0.008) * H * math.sin(t * 2.4)
                dx = dy = 0.0
                sc = 1.0
                a = sp.get("at_t")
                if a is not None:
                    p = ease((t - a) / sp.get("dur", 0.9))
                    dx, dy = sp.get("move", [0, 0])[0] * W * p, sp.get("move", [0, 0])[1] * H * p
                    sc = 1 + (sp.get("scale", 1.0) - 1) * p
                    bob *= 1 - p
                spr = sp["sprite"]
                if sc != 1.0:
                    spr = spr.resize((max(1, int(spr.width * sc)), max(1, int(spr.height * sc))), Image.LANCZOS)
                if sp.get("fade") and a is not None and t > a:
                    k = 1 - ease((t - a) / sp.get("dur", 0.9))
                    if k <= 0.01:
                        continue
                    spr = spr.copy()
                    spr.putalpha(spr.getchannel("A").point(lambda v, k_=k: int(v * k_)))
                cx = sp["x0"] + sp["sprite"].width / 2 + dx
                cy = sp["y0"] + sp["sprite"].height / 2 + dy + bob
                img.alpha_composite(spr, (int(cx - spr.width / 2), int(cy - spr.height / 2)))
            elif ty == "rise":
                a = sp.get("at_t")
                env = ease((t - a + 0.2) / 0.6) if a is not None else 1.0
                if env <= 0:
                    continue
                (x0, y0), (x1, y1) = sp["pos"], sp["to"]
                for ph, wob, sz in sp["pts"]:
                    u = (t * sp.get("speed", 0.18) * sz + ph) % 1.0
                    x = x0 + (x1 - x0) * u + math.sin(u * 9 + wob * 3) * 0.03 * wob
                    y = y0 + (y1 - y0) * u + math.cos(u * 7 + wob) * 0.015
                    al = math.sin(math.pi * u) * env
                    r = W * 0.006 * sz * (1.2 - 0.5 * u)
                    dr.ellipse([x * W - r * 2.2, y * H - r * 2.2, x * W + r * 2.2, y * H + r * 2.2], fill=(255, 200, 90, int(70 * al)))
                    dr.ellipse([x * W - r, y * H - r, x * W + r, y * H + r], fill=(255, 240, 190, int(240 * al)))
            elif ty == "sparkles":
                a = sp.get("at_t")
                if a is not None and t < a - 0.05:
                    continue
                age = t - (a if a is not None else -10)
                burst = sp.get("burst", 0)
                env = (1 - ease((age - burst) / 0.6)) if burst else 1.0
                if env <= 0:
                    continue
                s0 = sp.get("size", 0.012) * W
                for x, y, ph, sz in sp["pts"]:
                    v = math.sin((t * 1.6 + ph) * math.pi)
                    if v > 0:
                        star(dr, x * W, y * H, s0 * sz * v * (1.4 if burst and age < 0.3 else 1), min(1.0, v * 1.3) * env)
            elif ty == "arrows":
                for ta, th, (sx, sy), (ex, ey) in sp["list"]:
                    if ta <= t < th:
                        p = (t - ta) / (th - ta)
                        hx, hy = sx + (ex - sx) * p, sy + (ey - sy) * p
                        ang = math.atan2(ey - sy, ex - sx)
                        self._arrow(dr, hx * W, hy * H, ang, t)
                    elif th <= t < th + 0.9:
                        self._puff(dr, ex * W, ey * H, t - th)
        img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(0.6)))
        return img.convert("RGB")

    def _arrow(self, dr, hx, hy, ang, t):
        W = self.W
        L = W * 0.16
        ca, sa = math.cos(ang), math.sin(ang)
        tx, ty = hx - ca * L, hy - sa * L
        for k in range(6):  # flame trail
            f = k / 6
            r = W * (0.028 - 0.003 * k) * (1 + 0.15 * math.sin(t * 40 + k))
            px, py = hx - ca * L * 0.25 * f, hy - sa * L * 0.25 * f
            col = (255, int(220 - 25 * k), 60, int(220 - 25 * k))
            dr.ellipse([px - r, py - r * 0.7, px + r, py + r * 0.7], fill=col)
        dr.line([(tx, ty), (hx, hy)], fill=(110, 70, 35, 255), width=max(3, int(W * 0.008)))
        nx, ny = -sa, ca
        h = W * 0.025
        dr.polygon([(hx + ca * h, hy + sa * h), (hx + nx * h * 0.5, hy + ny * h * 0.5), (hx - nx * h * 0.5, hy - ny * h * 0.5)], fill=(120, 120, 130, 255))
        for side in (1, -1):
            dr.polygon([(tx, ty), (tx - ca * h * 1.5 + nx * h * 0.6 * side, ty - sa * h * 1.5 + ny * h * 0.6 * side),
                        (tx + ca * h * 0.5, ty + sa * h * 0.5)], fill=(230, 225, 215, 255))

    def _puff(self, dr, x, y, age):
        W = self.W
        a = 1 - age / 0.9
        rng = random.Random(int(x * 7 + y))
        if age < 0.2:  # spark burst
            for _ in range(10):
                ang = rng.uniform(0, 6.283)
                r1, r2 = W * 0.02, W * (0.05 + 0.25 * age)
                dr.line([(x + math.cos(ang) * r1, y + math.sin(ang) * r1), (x + math.cos(ang) * r2, y + math.sin(ang) * r2)],
                        fill=(255, 230, 140, int(255 * (1 - age / 0.2))), width=4)
        for _ in range(5):
            ox, oy = rng.uniform(-1, 1) * W * 0.03, rng.uniform(-1, 0.3) * W * 0.03 - age * W * 0.05
            r = W * (0.02 + 0.05 * age) * rng.uniform(0.7, 1.2)
            g = rng.randint(150, 195)
            dr.ellipse([x + ox - r, y + oy - r, x + ox + r, y + oy + r], fill=(g, g, g, int(200 * a)))
