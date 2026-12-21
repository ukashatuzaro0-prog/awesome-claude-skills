#!/usr/bin/env python3
"""Render a vertical scripture short: narration audio + phrase-by-phrase glowing
text over a changing, slowly zooming background.

Usage (minimal):
    python render.py --audio book.mp3 --words book.json \
        --start "Finally be strong" --end "done everything to stand" \
        --ref "Ephesians 6:10-13" --out ephesians-6-10-13.mp4

Optional:
    --part "PART 1"            small label under the reference
    --outro "FOLLOW FOR|PART 2" end text shown after the last phrase ("|" = new line)
    --bg a.jpg b.jpg ...       your own background images (used as the scenes, in order)
    --theme ember|dawn|night   colour of the glow and procedural backgrounds
    --handle "@yourname"       small watermark near the bottom
    --fix redness=readiness    correct words the transcriber misheard
    --no-icons                 don't show armour/object silhouettes for keywords
    --size 1080x1920 --fps 30 --preview 10
"""
import argparse
import json
import math
import os
import random
import re
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT_WORD = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
FONT_REF = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"

THEMES = {
    #        glow (text + light)     sky top         sky bottom
    "ember": ((255, 110, 60), (48, 8, 10), (8, 4, 6)),
    "dawn": ((255, 196, 110), (40, 26, 12), (6, 5, 4)),
    "night": ((120, 170, 255), (10, 18, 44), (3, 4, 10)),
}

# Small linking words: drawn smaller, and never shown on a card by themselves.
STOPWORDS = set("""a an and as at be but by for from his her in into is it its my of on or our so
that the their them then this to up was we were which who with you your all are has have he i me
not us will""".split())

# A spoken keyword switches the background to a silhouette of that object.
ICON_WORDS = {
    "armor": "armour", "armour": "armour", "belt": "belt", "breastplate": "breastplate",
    "feet": "feet", "shield": "shield", "helmet": "helmet", "sword": "sword",
}
BASE_SCENES = ["cross", "rays", "crosses", "stars", "close"]
SCENE_MAX = 7.0  # seconds before the background changes even without a sentence break
ZOOM_RATE = 0.03  # zoom per second within a scene
FADE = 0.4  # background crossfade, seconds


# ---------------------------------------------------------------- text selection
def norm(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


def find_phrase(words, phrase, start=0):
    toks = [norm(t) for t in phrase.split() if norm(t)]
    nw = [norm(w["w"]) for w in words]
    for i in range(start, len(nw) - len(toks) + 1):
        if nw[i : i + len(toks)] == toks:
            return i, i + len(toks) - 1
    sys.exit(f"Phrase not found in transcript: {phrase!r}")


def make_cards(words, max_words=4, max_chars=18):
    """Group words into short on-screen phrases. Break at punctuation or when a
    card is full, never right after a small linking word ("the", "of")."""
    cards, cur = [], []
    for w in words:
        if cur and (len(cur) >= max_words or sum(len(x["w"]) for x in cur) + len(w["w"]) > max_chars):
            carry = []
            while len(cur) > 1 and len(carry) < 2 and norm(cur[-1]["w"]) in STOPWORDS:
                carry.insert(0, cur.pop())
            cards.append(cur)
            cur = carry
        cur.append(w)
        if re.search(r"[.,;:!?]$", w["w"]) or (len(cur) >= 2 and norm(w["w"]) not in STOPWORDS):
            cards.append(cur)
            cur = []
    if cur:
        cards.append(cur)
    # a card made only of small words joins the next card (or the previous one at the end)
    out = []
    pending = []
    for c in cards:
        c = pending + c
        pending = []
        if all(norm(w["w"]) in STOPWORDS for w in c):
            pending = c
        elif len(c) == 1 and len(norm(c[0]["w"])) <= 3 and out and not re.search(r"[.!?]$", out[-1][-1]["w"]):
            out[-1] += c  # no lone "8," or "26," on a card of its own
        else:
            out.append(c)
    if pending:
        if out:
            out[-1] += pending
        else:
            out.append(pending)
    return out


def display(w):
    return re.sub(r"[^A-Za-z0-9'’ -]", "", w).strip().upper()


# ---------------------------------------------------------------- text drawing
def text_sprite(text, size, glow_rgb):
    """White text with a coloured glow, returned as an RGBA image."""
    font = ImageFont.truetype(FONT_WORD, size)
    l, t, r, b = font.getbbox(text)
    pad = int(size * 0.6)
    w, h = r - l + 2 * pad, b - t + 2 * pad
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).text((pad - l, pad - t), text, font=font, fill=255)
    glow = mask.filter(ImageFilter.GaussianBlur(size * 0.22)).point(lambda v: min(255, int(v * 2.2)))
    out = Image.new("RGBA", (w, h), glow_rgb + (0,))
    out.putalpha(glow)
    core = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    core.putalpha(mask)
    out.alpha_composite(core)
    return out, pad


def fit_size(text, max_w, base):
    font = ImageFont.truetype(FONT_WORD, base)
    l, _, r, _ = font.getbbox(text)
    return base if r - l <= max_w else max(40, int(base * max_w / (r - l)))


def card_sprite(card, W, glow_rgb):
    """Render a whole phrase as one image: one word per line, small words smaller."""
    max_w, base = int(W * 0.84), int(W * 0.15)
    lines = []
    for w in card:
        txt = display(w["w"])
        if txt:
            size = fit_size(txt, max_w, int(base * (0.6 if norm(txt) in STOPWORDS else 1)))
            lines.append(text_sprite(txt, size, glow_rgb))
    gap = int(base * 0.12)
    heights = [s.height - 2 * p for s, p in lines]
    pad = max(p for _, p in lines)
    cw = max(s.width for s, _ in lines)
    ch = sum(heights) + gap * (len(lines) - 1) + 2 * pad
    img = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    y = pad
    for (s, p), h in zip(lines, heights):
        img.alpha_composite(s, ((cw - s.width) // 2, y - p))
        y += h + gap
    return img


# ---------------------------------------------------------------- backgrounds
def vignette(w, h, strength=0.85):
    y, x = np.ogrid[-1 : 1 : h * 1j, -1 : 1 : w * 1j]
    d = np.sqrt(x * x * 1.1 + y * y * 0.8)
    return (1 - strength * np.clip(d - 0.35, 0, 1) ** 1.4)[..., None]


def sky(w, h, theme, light_xy, light_rx, light_ry, light_amt, seed):
    glow, top, bottom = THEMES[theme]
    rng = np.random.default_rng(seed)
    yy = np.linspace(0, 1, h)[:, None, None]
    img = np.broadcast_to(np.array(top) * (1 - yy) + np.array(bottom) * yy, (h, w, 3)).astype(np.float32).copy()
    y, x = np.ogrid[0:h, 0:w]
    d = np.sqrt(((x - light_xy[0] * w) / (w * light_rx)) ** 2 + ((y - light_xy[1] * h) / (h * light_ry)) ** 2)
    img += np.array(glow, np.float32) * (np.exp(-d * d * 2.2) * light_amt)[..., None]
    noise = Image.fromarray((rng.random((h // 16, w // 16)) * 255).astype(np.uint8))
    noise = noise.resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(40))
    img += (np.asarray(noise, np.float32)[..., None] / 255 - 0.5) * 30
    img += rng.normal(0, 1.6, img.shape)  # dither against banding
    return img


def finish(img, w, h, sil=None, theme="ember"):
    base = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    if sil is not None:
        dark = Image.new("RGB", (w, h), tuple(int(c * 0.25) for c in THEMES[theme][2]))
        base = Image.composite(dark, base, sil.filter(ImageFilter.GaussianBlur(2)))
    arr = np.asarray(base, np.float32) * vignette(w, h)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def hill(d, w, h, y0, amp, phase=0.4, bump=0.05):
    pts = [(0, h)] + [(xx, h * y0 + math.sin(xx / w * math.pi * 1.3 + phase) * h * amp
                       - math.exp(-((xx - w * 0.5) / (w * 0.2)) ** 2) * h * bump) for xx in range(0, w + 1, 8)] + [(w, h)]
    d.polygon(pts, fill=255)


def cross(d, cx, base_y, height, w_ratio=0.14):
    cw = height * w_ratio
    d.rectangle([cx - cw / 2, base_y - height, cx + cw / 2, base_y + 20], fill=255)
    d.rectangle([cx - height * 0.33, base_y - height * 0.78, cx + height * 0.33, base_y - height * 0.78 + cw], fill=255)


def scene(kind, w, h, theme, seed):
    glow = THEMES[theme][0]
    sil = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(sil)
    if kind == "cross":
        img = sky(w, h, theme, (0.5, 0.7), 0.55, 0.22, 0.45, seed)
        hill(d, w, h, 0.74, 0.035)
        cross(d, w * 0.5, h * 0.695, h * 0.2)
    elif kind == "crosses":
        img = sky(w, h, theme, (0.5, 0.75), 0.8, 0.2, 0.5, seed)
        hill(d, w, h, 0.78, 0.02, phase=1.2, bump=0.07)
        cross(d, w * 0.5, h * 0.715, h * 0.17)
        cross(d, w * 0.24, h * 0.76, h * 0.12)
        cross(d, w * 0.76, h * 0.76, h * 0.12)
    elif kind == "close":
        img = sky(w, h, theme, (0.72, 0.45), 0.5, 0.35, 0.5, seed)
        cross(d, w * 0.22, h * 1.05, h * 0.75, w_ratio=0.1)
    elif kind == "rays":
        img = sky(w, h, theme, (0.5, 0.0), 0.7, 0.3, 0.55, seed)
        rays = Image.new("L", (w, h), 0)
        rd = ImageDraw.Draw(rays)
        rng = random.Random(seed)
        ox, oy = w * 0.5, -h * 0.08
        for _ in range(9):
            a = math.radians(rng.uniform(55, 125))
            spread = math.radians(rng.uniform(1.5, 4))
            L = h * 1.4
            rd.polygon([(ox, oy), (ox + L * math.cos(a - spread), oy + L * math.sin(a - spread)),
                        (ox + L * math.cos(a + spread), oy + L * math.sin(a + spread))], fill=rng.randint(60, 140))
        rays = np.asarray(rays.filter(ImageFilter.GaussianBlur(25)), np.float32) / 255
        fall = np.linspace(1, 0.1, h)[:, None]
        img += np.array(glow, np.float32) * (rays * fall * 0.45)[..., None]
        hill(d, w, h, 0.86, 0.02, phase=2.0, bump=0.0)
    else:  # "stars" and the base for icon scenes
        img = sky(w, h, theme, (0.5, 0.9), 0.9, 0.18, 0.55, seed)
        rng = np.random.default_rng(seed + 1)
        n = 260
        ys, xs = rng.integers(0, int(h * 0.75), n), rng.integers(0, w, n)
        b = rng.uniform(60, 200, n) * (1 - ys / (h * 0.75))
        img[ys, xs] += b[:, None]
        hill(d, w, h, 0.9, 0.015, phase=0.0, bump=0.0)
    return finish(img, w, h, sil, theme)


# ---- object silhouettes (unit coordinates, -1..1, y down)
def _quad(p0, p1, p2, n=12):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]


def icon_shapes(kind):
    """Return (filled polygons/ellipses, detail lines) for an object."""
    P, E, R, Lines = [], [], [], []
    if kind == "shield":
        P.append([(-0.7, -0.9), (0.7, -0.9), (0.7, 0.05)] + _quad((0.7, 0.05), (0.65, 0.7), (0, 1.0))
                 + _quad((0, 1.0), (-0.65, 0.7), (-0.7, 0.05)))
        Lines += [[(0, -0.75), (0, 0.8)], [(-0.55, -0.3), (0.55, -0.3)]]
    elif kind == "sword":
        P.append([(0, -1.0), (0.09, -0.85), (0.09, 0.45), (-0.09, 0.45), (-0.09, -0.85)])
        R += [(-0.42, 0.45, 0.42, 0.56), (-0.06, 0.56, 0.06, 0.86)]
        E.append((-0.12, 0.84, 0.12, 1.0))
        Lines.append([(0, -0.8), (0, 0.4)])
    elif kind == "helmet":
        E.append((-0.62, -0.75, 0.62, 0.55))
        R += [(-0.62, -0.1, -0.4, 0.75), (0.4, -0.1, 0.62, 0.75), (-0.75, 0.1, 0.75, 0.2)]
        P.append([(-0.08, -0.75)] + _quad((-0.5, -0.8), (0, -1.25), (0.55, -0.85)) + [(0.08, -0.75)])
        Lines += [[(-0.4, 0.25), (-0.4, 0.7)], [(0.4, 0.25), (0.4, 0.7)]]
    elif kind == "breastplate":
        P.append([(-0.3, -0.85)] + _quad((-0.3, -0.85), (0, -0.6), (0.3, -0.85))
                 + [(0.75, -0.75), (0.68, -0.2), (0.55, 0.55), (0.32, 0.9), (-0.32, 0.9), (-0.55, 0.55), (-0.68, -0.2), (-0.75, -0.75)])
        Lines += [[(0, -0.6), (0, 0.85)], _quad((-0.55, -0.1), (-0.3, 0.15), (0, -0.05)), _quad((0, -0.05), (0.3, 0.15), (0.55, -0.1)),
                  [(-0.45, 0.35), (0.45, 0.35)], [(-0.4, 0.6), (0.4, 0.6)]]
    elif kind == "belt":
        P.append(_quad((-1.0, -0.22), (0, -0.05), (1.0, -0.22)) + _quad((1.0, 0.08), (0, 0.25), (-1.0, 0.08)))
        R.append((-0.2, -0.32, 0.2, 0.3))
        for x in (-0.45, 0.45):
            R.append((x - 0.05, 0.12, x + 0.05, 0.55))
        Lines.append([(0, -0.25), (0, 0.22)])
    elif kind == "feet":
        P.append([(-0.45, -0.95), (0.05, -0.95), (0.1, 0.25), (0.75, 0.45), (0.9, 0.8), (-0.5, 0.8)])
        R.append((-0.55, 0.8, 0.95, 0.92))
        Lines += [[(-0.45, y), (0.07, y)] for y in (-0.6, -0.3, 0.0)] + [[(0.15, 0.4), (0.15, 0.78)], [(0.45, 0.48), (0.45, 0.78)]]
    return P, E, R, Lines


def draw_icon(img, kind, cx, cy, size, glow_rgb):
    """Composite a dark object silhouette with a glowing rim onto img (RGB)."""
    if kind == "armour":  # sword behind shield
        img = draw_icon(img, "sword", cx + size * 0.45, cy - size * 0.1, size * 1.1, glow_rgb)
        return draw_icon(img, "shield", cx - size * 0.15, cy + size * 0.1, size * 0.8, glow_rgb)
    P, E, R, Lines = icon_shapes(kind)
    pad = int(size * 0.4)
    S = int(size * 2 + 2 * pad)
    tf = lambda p: (pad + (p[0] + 1) * size, pad + (p[1] + 1) * size)
    mask = Image.new("L", (S, S), 0)
    md = ImageDraw.Draw(mask)
    for poly in P:
        md.polygon([tf(p) for p in poly], fill=255)
    for e in E:
        (x0, y0), (x1, y1) = tf(e[:2]), tf(e[2:])
        md.ellipse([x0, y0, x1, y1], fill=255)
    for r in R:
        (x0, y0), (x1, y1) = tf(r[:2]), tf(r[2:])
        md.rectangle([x0, y0, x1, y1], fill=255)
    rim = mask.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(5))
    rd = ImageDraw.Draw(rim)
    for ln in Lines:
        rd.line([tf(p) for p in ln], fill=200, width=max(2, int(size * 0.012)))
    halo = mask.filter(ImageFilter.GaussianBlur(size * 0.12))
    glow_l = Image.eval(rim.filter(ImageFilter.GaussianBlur(6)), lambda v: min(255, v * 3))
    layer = Image.new("RGBA", (S, S), glow_rgb + (0,))
    layer.putalpha(halo.point(lambda v: int(v * 0.55)))
    body = Image.new("RGBA", (S, S), (12, 8, 8, 0))
    body.putalpha(mask.point(lambda v: int(v * 0.92)))
    layer.alpha_composite(body)
    edge = Image.new("RGBA", (S, S), glow_rgb + (0,))
    edge.putalpha(glow_l)
    layer.alpha_composite(edge)
    top = Image.new("RGBA", (S, S), (255, 235, 220, 0))
    top.putalpha(rim.point(lambda v: int(v * 0.6)))
    layer.alpha_composite(top)
    base = img.convert("RGBA")
    base.alpha_composite(layer, (int(cx - S / 2), int(cy - S / 2)))
    return base.convert("RGB")


def image_bg(path, w, h):
    im = Image.open(path).convert("RGB")
    s = max(w / im.width, h / im.height)
    im = im.resize((math.ceil(im.width * s), math.ceil(im.height * s)), Image.LANCZOS)
    l, t = (im.width - w) // 2, (im.height - h) // 2
    arr = np.asarray(im.crop((l, t, l + w, t + h)), np.float32) * 0.5 * vignette(w, h)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def ken_burns(img, W, H, z, pan):
    cw, ch = img.width / z, img.height / z
    l = (img.width - cw) / 2 + (img.width - cw) * 0.3 * pan
    t = (img.height - ch) / 2
    return img.resize((W, H), Image.BILINEAR, box=(l, t, l + cw, t + ch))


def plan_scenes(cards, dur, use_icons, n_custom):
    """Decide when the background changes: at sentence breaks, after SCENE_MAX
    seconds, and whenever a keyword object (shield, sword...) is named."""
    plan = [(0.0, "base")]
    for k, c in enumerate(cards):
        t = c["start"]
        icon = next((ICON_WORDS[norm(w)] for w in c["words"] if norm(w) in ICON_WORDS), None) if use_icons else None
        last_t, last_kind = plan[-1]
        if icon and last_kind != "icon:" + icon:
            plan.append((t, "icon:" + icon))
        elif t - last_t >= 2.5 and (k > 0 and re.search(r"[.!?]$", cards[k - 1]["words"][-1]) or t - last_t >= SCENE_MAX):
            plan.append((t, "base"))
    # give base scenes concrete identities, cycling through the list
    out, i = [], 0
    pool = list(range(n_custom)) if n_custom else BASE_SCENES
    for t, kind in plan:
        if kind == "base":
            out.append((t, pool[i % len(pool)]))
            i += 1
        else:
            out.append((t, kind))
    return out


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--audio", required=True)
    ap.add_argument("--words", required=True)
    ap.add_argument("--start", required=True, help="first words of the passage")
    ap.add_argument("--end", required=True, help="last words of the passage")
    ap.add_argument("--ref", required=True, help='e.g. "Ephesians 6:10-13"')
    ap.add_argument("--out", required=True)
    ap.add_argument("--part", default="")
    ap.add_argument("--outro", default="")
    ap.add_argument("--bg", nargs="*", default=[])
    ap.add_argument("--theme", default="ember", choices=THEMES)
    ap.add_argument("--handle", default="")
    ap.add_argument("--fix", nargs="*", default=[], help="transcript corrections, e.g. redness=readiness")
    ap.add_argument("--no-icons", action="store_true")
    ap.add_argument("--size", default="1080x1920")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--crf", type=int, default=21, help="video quality: lower = bigger file")
    ap.add_argument("--preview", type=float, default=0, help="render only the first N seconds")
    a = ap.parse_args()

    W, H = map(int, a.size.split("x"))
    fps = a.fps
    glow_rgb = THEMES[a.theme][0]
    words = json.load(open(a.words))["words"]
    i0, _ = find_phrase(words, a.start)
    _, i1 = find_phrase(words, a.end, i0)
    passage = [dict(w) for w in words[i0 : i1 + 1]]
    fixes = {norm(k): v for k, v in (f.split("=", 1) for f in a.fix)}
    for w in passage:
        if norm(w["w"]) in fixes:
            w["w"] = fixes[norm(w["w"])] + re.search(r"[.,;:!?]*$", w["w"]).group()
    t0 = max(0.0, passage[0]["s"] - 0.4)
    last_word_end = passage[-1]["e"] - t0
    dur = last_word_end + (2.2 if a.outro else 1.5)
    full_dur = dur
    if a.preview:
        dur = min(dur, a.preview)
    nframes = int(dur * fps)
    print(f"Passage: {len(passage)} words, {t0:.2f}s +{full_dur:.1f}s")

    # ---- phrase cards: whole phrase appears at once and stays until the next
    groups = make_cards(passage)
    cards = []
    for k, g in enumerate(groups):
        start = g[0]["s"] - t0 - 0.08
        end = groups[k + 1][0]["s"] - t0 - 0.08 if k + 1 < len(groups) else full_dur
        spr = card_sprite(g, W, glow_rgb)
        cards.append({"start": start, "end": end, "spr": spr, "words": [w["w"] for w in g],
                      "x": (W - spr.width) // 2, "y": int(H * 0.33 - spr.height / 2)})
    print(" | ".join(" ".join(c["words"]) for c in cards))
    if a.outro:
        cards[-1]["end"] = last_word_end + 0.5
        spr = card_sprite([{"w": t} for t in a.outro.split("|")], W, glow_rgb)
        spr = spr.resize((int(spr.width * 0.6), int(spr.height * 0.6)), Image.LANCZOS)
        cards.append({"start": last_word_end + 0.5, "end": full_dur, "spr": spr, "words": [a.outro],
                      "x": (W - spr.width) // 2, "y": int(H * 0.33 - spr.height / 2)})

    # ---- background scenes
    BW, BH = int(W * 1.12), int(H * 1.12)
    custom = [image_bg(p, BW, BH) for p in a.bg]
    plan = plan_scenes(cards, full_dur, not a.no_icons, len(custom))
    cache = {}

    def scene_img(kind):
        if kind not in cache:
            if isinstance(kind, int):
                cache[kind] = custom[kind]
            elif kind.startswith("icon:"):
                base = custom[0] if custom else scene("stars", BW, BH, a.theme, 11)
                cache[kind] = draw_icon(base.copy(), kind[5:], BW / 2, BH * 0.66, BW * 0.27, glow_rgb)
            else:
                cache[kind] = scene(kind, BW, BH, a.theme, 7 + BASE_SCENES.index(kind))
        return cache[kind]

    print("Scenes:", ", ".join(f"{t:.1f}s {k}" for t, k in plan))

    def bg_frame(idx, t):
        st = plan[idx][0]
        dt = t - st
        z = 1.0 + ZOOM_RATE * dt if idx % 2 == 0 else 1.0 + ZOOM_RATE * max(0.0, SCENE_MAX - dt)
        pan = 0.5 * math.sin(idx * 2.1) * min(1.0, dt / SCENE_MAX)
        return ken_burns(scene_img(plan[idx][1]), W, H, min(z, 1.3), pan)

    # ---- static overlay: reference, part label, handle
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.text((W / 2, H * 0.085), a.ref, font=ImageFont.truetype(FONT_REF, int(W * 0.04)), fill=(230, 225, 215, 220), anchor="mm")
    if a.part:
        od.text((W / 2, H * 0.115), a.part, font=ImageFont.truetype(FONT_WORD, int(W * 0.026)), fill=glow_rgb + (230,), anchor="mm")
    if a.handle:
        od.text((W / 2, H * 0.80), a.handle, font=ImageFont.truetype(FONT_REF, int(W * 0.03)), fill=(225, 220, 210, 120), anchor="mm")

    rng = random.Random(3)
    motes = [[rng.uniform(0, W), rng.uniform(0, H), rng.uniform(1.5, 4.5), rng.uniform(8, 30), rng.uniform(0, 6.28)] for _ in range(70)]

    tmp = tempfile.mkdtemp()
    clip = os.path.join(tmp, "a.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0:.3f}", "-t", f"{dur:.3f}", "-i", a.audio,
                    "-af", f"afade=t=in:d=0.25,afade=t=out:st={max(0, dur - 1.0):.3f}:d=1.0,loudnorm=I=-14:TP=-2:LRA=11",
                    "-ar", "48000", clip], check=True)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                            "-r", str(fps), "-i", "-", "-i", clip, "-c:v", "libx264", "-preset", "medium", "-crf", str(a.crf),
                            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", a.out],
                           stdin=subprocess.PIPE)

    for f in range(nframes):
        t = f / fps
        idx = max(i for i, (st, _) in enumerate(plan) if st <= t)
        frame = bg_frame(idx, t)
        if idx > 0 and t - plan[idx][0] < FADE:
            frame = Image.blend(bg_frame(idx - 1, t), frame, (t - plan[idx][0]) / FADE)
        frame = frame.convert("RGBA")

        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ld = ImageDraw.Draw(layer)
        for m in motes:
            x = (m[0] + math.sin(t * 0.5 + m[4]) * 20) % W
            y = (m[1] - t * m[3]) % H
            ld.ellipse([x - m[2], y - m[2], x + m[2], y + m[2]], fill=glow_rgb + (int(60 + 60 * math.sin(t * 1.3 + m[4])),))
        frame.alpha_composite(layer)
        frame.alpha_composite(overlay)

        for c in cards:
            if c["start"] <= t < c["end"]:
                p = min(1.0, (t - c["start"]) / 0.08)  # quick rise-in, then fully bright
                spr = c["spr"]
                if p < 1:
                    spr = spr.copy()
                    spr.putalpha(spr.getchannel("A").point(lambda v, p_=p: int(v * p_)))
                frame.alpha_composite(spr, (c["x"], int(c["y"] + (1 - p) * 24)))

        ImageDraw.Draw(frame).rectangle([0, H - 6, int(W * t / full_dur), H], fill=glow_rgb + (200,))
        if t > full_dur - 0.5:
            frame = Image.blend(frame, Image.new("RGBA", (W, H), (0, 0, 0, 255)), (t - (full_dur - 0.5)) / 0.5)
        enc.stdin.write(frame.convert("RGB").tobytes())
        if f % fps == 0:
            print(f"\r{f / nframes * 100:5.1f}%", end="", file=sys.stderr, flush=True)
    enc.stdin.close()
    enc.wait()
    print(f"\nWrote {a.out}")


if __name__ == "__main__":
    main()
