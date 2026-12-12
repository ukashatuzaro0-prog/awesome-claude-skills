#!/usr/bin/env python3
"""Render a vertical scripture short: narration audio + kinetic word-by-word text
over an atmospheric background.

Usage (minimal):
    python render.py --audio book.mp3 --words book.json \
        --start "Finally, be strong" --end "all the Lord's people" \
        --ref "Ephesians 6:10-18" --out ephesians-6-10.mp4

Optional:
    --bg img1.jpg img2.jpg   your own background images (cycled, slow zoom, darkened)
    --theme ember|dawn|night colour of the glow and procedural background
    --handle "@yourname"     small watermark at the bottom
    --fix redness=readiness  correct words the transcriber misheard
    --size 1080x1920 --fps 30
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
    #        glow (text + horizon)   sky top         sky bottom
    "ember": ((255, 110, 60), (48, 8, 10), (8, 4, 6)),
    "dawn": ((255, 196, 110), (40, 26, 12), (6, 5, 4)),
    "night": ((120, 170, 255), (10, 18, 44), (3, 4, 10)),
}

# Small connecting words: drawn smaller, and never left alone at the end of a card.
STOPWORDS = set("""a an and as at be but by for from his her in into is it its my of on or our so
that the their them then this to up was we were which who with you your all are has have he i me
not us will""".split())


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
    """Group words into short on-screen 'cards'. Break at punctuation, or when the
    card is full - but never right after a small connecting word ("the", "of")."""
    cards, cur = [], []
    for w in words:
        if cur and (len(cur) >= max_words or sum(len(x["w"]) for x in cur) + len(w["w"]) > max_chars):
            carry = []
            while len(cur) > 1 and norm(cur[-1]["w"]) in STOPWORDS:
                carry.insert(0, cur.pop())
            cards.append(cur)
            cur = carry
        cur.append(w)
        if re.search(r"[.,;:!?]$", w["w"]) or (len(cur) >= 2 and norm(w["w"]) not in STOPWORDS):
            cards.append(cur)
            cur = []
    if cur:
        cards.append(cur)
    return cards


def display(w):
    return re.sub(r"[^A-Za-z0-9'’-]", "", w).upper()


# ---------------------------------------------------------------- drawing helpers
def text_sprite(text, size, glow_rgb):
    """White text with a coloured glow, returned as an RGBA image."""
    font = ImageFont.truetype(FONT_WORD, size)
    l, t, r, b = font.getbbox(text)
    pad = int(size * 0.6)
    w, h = r - l + 2 * pad, b - t + 2 * pad
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).text((pad - l, pad - t), text, font=font, fill=255)
    glow = mask.filter(ImageFilter.GaussianBlur(size * 0.22))
    glow = glow.point(lambda v: min(255, int(v * 2.2)))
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


def vignette(w, h, strength=0.85):
    y, x = np.ogrid[-1 : 1 : h * 1j, -1 : 1 : w * 1j]
    d = np.sqrt(x * x * 1.1 + y * y * 0.8)
    v = 1 - strength * np.clip(d - 0.35, 0, 1) ** 1.4
    return v[..., None]


def procedural_bg(w, h, theme, seed=7):
    glow, top, bottom = THEMES[theme]
    rng = np.random.default_rng(seed)
    yy = np.linspace(0, 1, h)[:, None, None]
    sky = np.array(top) * (1 - yy) + np.array(bottom) * yy
    img = np.broadcast_to(sky, (h, w, 3)).astype(np.float32).copy()
    # horizon light
    y, x = np.ogrid[0:h, 0:w]
    cx, cy = w * 0.5, h * 0.7
    d = np.sqrt(((x - cx) / (w * 0.55)) ** 2 + ((y - cy) / (h * 0.22)) ** 2)
    img += np.array(glow, np.float32) * (np.exp(-d * d * 2.2) * 0.45)[..., None]
    # fog
    noise = Image.fromarray((rng.random((h // 16, w // 16)) * 255).astype(np.uint8))
    noise = noise.resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(40))
    img += (np.asarray(noise, np.float32)[..., None] / 255 - 0.5) * 30
    img += rng.normal(0, 1.6, img.shape)  # dither to avoid banding in dark gradients
    base = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    # hill + cross silhouette
    sil = Image.new("L", (w, h), 0)
    d2 = ImageDraw.Draw(sil)
    pts = [(0, h)] + [(xx, h * 0.74 + math.sin(xx / w * math.pi * 1.3 + 0.4) * h * 0.035 - math.exp(-((xx - w * 0.5) / (w * 0.2)) ** 2) * h * 0.05) for xx in range(0, w + 1, 8)] + [(w, h)]
    d2.polygon(pts, fill=255)
    cw, ch = w * 0.028, h * 0.2
    cx0, cbase = w * 0.5, h * 0.695
    d2.rectangle([cx0 - cw / 2, cbase - ch, cx0 + cw / 2, cbase + 20], fill=255)
    d2.rectangle([cx0 - ch * 0.33, cbase - ch * 0.78, cx0 + ch * 0.33, cbase - ch * 0.78 + cw], fill=255)
    sil = sil.filter(ImageFilter.GaussianBlur(2))
    dark = Image.new("RGB", (w, h), tuple(int(c * 0.25) for c in bottom))
    base = Image.composite(dark, base, sil)
    arr = np.asarray(base, np.float32) * vignette(w, h)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def image_bg(path, w, h):
    im = Image.open(path).convert("RGB")
    s = max(w / im.width, h / im.height)
    im = im.resize((math.ceil(im.width * s), math.ceil(im.height * s)), Image.LANCZOS)
    l, t = (im.width - w) // 2, (im.height - h) // 2
    im = im.crop((l, t, l + w, t + h))
    arr = np.asarray(im, np.float32) * 0.5 * vignette(w, h)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def ken_burns(img, W, H, p, direction=1):
    """Slow zoom: crop a shrinking (or growing) window and resize to output."""
    z = 1.0 + 0.10 * (p if direction > 0 else 1 - p)
    cw, ch = img.width / z, img.height / z
    l = (img.width - cw) / 2
    t = (img.height - ch) / 2 - (img.height - ch) * 0.15 * (p - 0.5)
    return img.resize((W, H), Image.BILINEAR, box=(l, t, l + cw, t + ch))


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--audio", required=True)
    ap.add_argument("--words", required=True)
    ap.add_argument("--start", required=True, help="first words of the passage")
    ap.add_argument("--end", required=True, help="last words of the passage")
    ap.add_argument("--ref", required=True, help='e.g. "Ephesians 6:10-18"')
    ap.add_argument("--out", required=True)
    ap.add_argument("--bg", nargs="*", default=[])
    ap.add_argument("--theme", default="ember", choices=THEMES)
    ap.add_argument("--handle", default="")
    ap.add_argument("--size", default="1080x1920")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--fix", nargs="*", default=[], help='transcript corrections, e.g. redness=readiness')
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
            tail = re.search(r"[.,;:!?]*$", w["w"]).group()
            w["w"] = fixes[norm(w["w"])] + tail
    t0 = max(0.0, passage[0]["s"] - 0.5)
    t1 = passage[-1]["e"] + 1.5
    dur = t1 - t0
    if a.preview:
        dur = min(dur, a.preview)
    nframes = int(dur * fps)
    print(f"Passage: {len(passage)} words, {t0:.2f}s-{t1:.2f}s ({dur:.1f}s)")

    # ---- cards with per-word sprites and layout
    max_w = int(W * 0.84)
    base = int(W * 0.15)
    cards = []
    for c in make_cards(passage):
        items = []
        for w in c:
            txt = display(w["w"])
            if not txt:
                continue
            size = fit_size(txt, max_w, int(base * (0.6 if norm(txt) in STOPWORDS else 1)))
            spr, pad = text_sprite(txt, size, glow_rgb)
            items.append({"spr": spr, "pad": pad, "s": w["s"] - t0, "h": spr.height - 2 * pad})
        if items:
            cards.append(items)
    for k, c in enumerate(cards):
        c_start = c[0]["s"]
        c_end = cards[k + 1][0]["s"] if k + 1 < len(cards) else dur
        gap = int(base * 0.12)
        total = sum(it["h"] for it in c) + gap * (len(c) - 1)
        y = int(H * 0.33 - total / 2)
        for it in c:
            it["x"] = (W - it["spr"].width) // 2
            it["y"] = y - it["pad"]
            y += it["h"] + gap
        cards[k] = {"items": c, "start": c_start, "end": c_end}

    # ---- backgrounds
    BW, BH = int(W * 1.12), int(H * 1.12)
    bgs = [image_bg(p, BW, BH) for p in a.bg] or [procedural_bg(BW, BH, a.theme)]
    seg = dur / len(bgs)

    ref_font = ImageFont.truetype(FONT_REF, int(W * 0.04))
    small_font = ImageFont.truetype(FONT_REF, int(W * 0.03))
    overlay_static = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay_static)
    od.text((W / 2, H * 0.085), a.ref, font=ref_font, fill=(225, 220, 210, 210), anchor="mm")
    if a.handle:
        od.text((W / 2, H * 0.80), a.handle, font=small_font, fill=(225, 220, 210, 120), anchor="mm")

    rng = random.Random(3)
    motes = [[rng.uniform(0, W), rng.uniform(0, H), rng.uniform(1.5, 4.5), rng.uniform(8, 30), rng.uniform(0, 6.28)] for _ in range(70)]

    tmp = tempfile.mkdtemp()
    clip = os.path.join(tmp, "a.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0:.3f}", "-t", f"{dur:.3f}", "-i", a.audio,
                    "-af", f"afade=t=in:d=0.3,afade=t=out:st={max(0, dur - 1.0):.3f}:d=1.0,loudnorm=I=-14:TP=-1.5:LRA=11",
                    "-ar", "48000", clip], check=True)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                            "-r", str(fps), "-i", "-", "-i", clip, "-c:v", "libx264", "-preset", "medium", "-crf", "19",
                            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", a.out],
                           stdin=subprocess.PIPE)

    for f in range(nframes):
        t = f / fps
        k = min(int(t / seg), len(bgs) - 1)
        p = (t - k * seg) / seg
        frame = ken_burns(bgs[k], W, H, p, 1 if k % 2 == 0 else -1).convert("RGBA")
        if k + 1 < len(bgs) and t > (k + 1) * seg - 1.0:  # crossfade into next image
            nxt = ken_burns(bgs[k + 1], W, H, 0, -1 if k % 2 == 0 else 1).convert("RGBA")
            frame = Image.blend(frame, nxt, (t - ((k + 1) * seg - 1.0)) / 1.0)

        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ld = ImageDraw.Draw(layer)
        for m in motes:
            x = (m[0] + math.sin(t * 0.5 + m[4]) * 20) % W
            y = (m[1] - t * m[3]) % H
            al = int(60 + 60 * math.sin(t * 1.3 + m[4]))
            ld.ellipse([x - m[2], y - m[2], x + m[2], y + m[2]], fill=glow_rgb + (al,))
        frame.alpha_composite(layer)
        frame.alpha_composite(overlay_static)

        for c in cards:
            if not (c["start"] - 0.05 <= t < c["end"]):
                continue
            out_fade = 1.0
            for it in c["items"]:
                dt = t - it["s"]
                if dt < -0.05:
                    continue
                pin = min(1.0, (dt + 0.05) / 0.18)
                alpha = pin * out_fade
                if alpha <= 0:
                    continue
                spr = it["spr"]
                if alpha < 1:
                    spr = spr.copy()
                    spr.putalpha(spr.getchannel("A").point(lambda v, a_=alpha: int(v * a_)))
                frame.alpha_composite(spr, (it["x"], int(it["y"] + (1 - pin) ** 2 * 30)))

        # thin progress line
        ImageDraw.Draw(frame).rectangle([0, H - 6, int(W * t / dur), H], fill=glow_rgb + (200,))
        if t > dur - 0.6:
            frame = Image.blend(frame, Image.new("RGBA", (W, H), (0, 0, 0, 255)), (t - (dur - 0.6)) / 0.6)
        enc.stdin.write(frame.convert("RGB").tobytes())
        if f % fps == 0:
            print(f"\r{f / nframes * 100:5.1f}%", end="", file=sys.stderr, flush=True)
    enc.stdin.close()
    enc.wait()
    print(f"\nWrote {a.out}")


if __name__ == "__main__":
    main()
