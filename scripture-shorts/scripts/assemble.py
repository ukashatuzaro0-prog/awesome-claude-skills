#!/usr/bin/env python3
"""Assemble a scripture video from your own pictures, timed to the narration.

A project file (shots.json) lists the shots. Each shot starts on a phrase of the
narration ("at"), names its picture by id (01.png, 13a.jpg ...), and can add
motion, a label ("BELT OF TRUTH"), small extra text and effects on a word.
Missing pictures become numbered placeholder cards, so the timing can be
checked before any art exists.

Usage:
    python assemble.py --project shots.json --audio book.mp3 --words book.json \
        --images DIR --out video.mp4
    python assemble.py ... --shotlist shotlist.md   # write the timed shot list and stop

shots.json keys: ref, start, end, fix, end_card [big, small], end_hold, style,
characters, shots[ {id, at, see, prompt, motion, label, text, dissolve, fx[{at, type}],
                    image, zoom, focus} ]
  image: use another shot's picture (e.g. "13a"), so one picture can serve several shots
  zoom/focus: crop in (zoom 1.3) on part of the picture centred at focus [x, y] (0..1)
  text_y: where the small extra text sits (default 0.33 of the height)
  hook (project): {"text": "BE|HOLY", "sub": "1 Peter 1:13", "dur": 3.0, "y": 0.47} a huge title to start big
  captions (project): "karaoke" = the spoken word in gold, the rest white, on a dark band
  label_y / label_x: where the label sits (default 0.70 down, centred); put it under the person it names
  tag (project): a readable pill at the top (y 0.115, below TikTok's top bar) in place of the small ref line;
                 "tag": "" drops the top line
  caption_y: move this shot's captions down (default 0.20 of the height) to keep something in view
  motion: push | zoom_in | zoom_out | pan_left | pan_right | tilt_up | static
  fx type: flash | shake | glow | sparkle | flicker
"""
import argparse
import glob
import json
import math
import os
import random
import re
import subprocess
import sys
import tempfile
import textwrap

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animate import Animator  # noqa: E402
from render import FONT_REF, FONT_WORD, STOPWORDS, display, find_phrase, make_cards, norm  # noqa: E402

GOLD = (255, 200, 110)
LAMP = (255, 140, 60)
OVER = 1.15  # pictures are scaled to this size so they can zoom and pan
LEAD = 0.12  # cut this many seconds before the first word of a shot


# ---------------------------------------------------------------- timing
def resolve(project, words):
    """Turn the project's phrases into times (seconds from the start of the video)."""
    words = [dict(w) for w in words]
    fixes = {norm(k): v for k, v in project.get("fix", {}).items() if " " not in k.strip()}
    for w in words:
        if norm(w["w"]) in fixes:
            w["w"] = fixes[norm(w["w"])] + re.search(r"[.,;:!?]*$", w["w"]).group()
    # phrase fixes ("covet that you" -> "covet but you", "double -minded" -> "double-minded")
    for k, v in project.get("fix", {}).items():
        if " " not in k.strip():
            continue
        key, new = [norm(x) for x in k.split()], v.split()
        i = 0
        while i <= len(words) - len(key):
            if [norm(w["w"]) for w in words[i : i + len(key)]] == key:
                old = words[i : i + len(key)]
                tail = re.search(r"[.,;:!?]*$", old[-1]["w"]).group()
                s0, e0 = old[0]["s"], old[-1]["e"]
                if len(new) == len(old):
                    rep = [dict(o, w=n) for o, n in zip(old, new)]
                else:
                    step = (e0 - s0) / len(new)
                    rep = [{"w": n, "s": s0 + j * step, "e": s0 + (j + 1) * step} for j, n in enumerate(new)]
                if not re.search(r"[.,;:!?]$", rep[-1]["w"]):
                    rep[-1]["w"] += tail
                words[i : i + len(key)] = rep
                i += len(new)
            else:
                i += 1
    i0, _ = find_phrase(words, project["start"])
    _, i1 = find_phrase(words, project["end"], i0)
    passage = words[i0 : i1 + 1]
    t0 = max(0.0, passage[0]["s"] - 0.4)
    for w in passage:
        w["s"] -= t0
        w["e"] -= t0
    speech_end = passage[-1]["e"]
    end_card_at = speech_end + 0.6
    total = end_card_at + project.get("end_hold", 3.0)
    if project.get("outro"):
        o = project["outro"]
        total = end_card_at + o.get("fade", 5.0) + o.get("hold", 9.0)

    shots, k = [], 0
    for sh in project["shots"]:
        sh = dict(sh)
        if sh.get("at"):
            a, _ = find_phrase(passage, sh["at"], k)
            k = a
            sh["t"] = max(0.0, passage[a]["s"] - LEAD)
        else:
            sh["t"] = 0.0
        sh["k"] = k
        sh["fx_t"] = []
        for fx in sh.get("fx", []):
            a, _ = find_phrase(passage, fx["at"], k)
            sh["fx_t"].append((passage[a]["s"], fx["type"]))
        shots.append(sh)
    for n, sh in enumerate(shots):
        sh["end"] = shots[n + 1]["t"] if n + 1 < len(shots) else total
        sh["words"] = " ".join(w["w"] for w in passage if sh["t"] <= w["s"] - LEAD < sh["end"])
    return passage, t0, shots, end_card_at, total


def fmt(t):
    return f"{int(t // 60)}:{t % 60:04.1f}"


def write_shotlist(project, shots, total, path, images_dir):
    have = {os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(images_dir or "", "*"))}
    pics = [sh for sh in shots if "image" not in sh]
    L = [f"# {project.get('title', project['ref'])}: picture list", "",
         f"Total length {fmt(total)}. **{len(pics)} pictures to make** for {len(shots)} shots (some shots reuse a picture with a "
         "different crop). Make each one **1080×1920 (9:16)** and save it as `<picture>.png` or `.jpg` (e.g. `07.png`). "
         "The video zooms and pans slightly, so keep faces and hands a little in from the edges.", "",
         "**Style line (paste before every prompt):**", "", f"> {project['style']}", "", "**Characters (keep the same in every picture):**", ""]
    for k, v in project.get("characters", {}).items():
        L.append(f"- **{k}:** {v}")
    L += ["", "## Pictures to make", ""]
    for sh in pics:
        done = " ✅" if sh["id"] in have else ""
        used = [o["id"] for o in shots if o.get("image") == sh["id"]]
        also = f" *(also used for shot {', '.join(used)})*" if used else ""
        L += [f"**{sh['id']}**{done}{also}: {sh['prompt']}", ""]
    if any(sh.get("clip") for sh in pics):
        L += ["## Moving clips (optional, Gemini app → Video)", "",
              "Upload the picture, paste the clip line before the prompt, and save the result as `<picture>.mp4` "
              "(e.g. `17.mp4`) next to the pictures. A clip replaces its picture; a picture without a clip keeps the "
              "built-in animation. Clips can be any length; a clip that runs short of its shots plays a little slower.", "",
              "**Clip line (paste before every clip prompt):**", "", f"> {project.get('clip_style', CLIP_STYLE)}", ""]
        for sh in pics:
            if sh.get("clip"):
                used = [sh["id"]] + [o["id"] for o in shots if o.get("image") == sh["id"]]
                span = sum(o["end"] - o["t"] for o in shots if o["id"] in used)
                L += [f"**{sh['id']}.mp4** (on screen {span:.0f}s): {sh['clip']}", ""]
    L += ["## Timeline", "", "| Shot | Picture | Time | Words heard | What we see | On screen |", "|---|---|---|---|---|---|"]
    for sh in shots:
        extra = " · ".join(x for x in [sh.get("label", ""), sh.get("text", "")] if x)
        L.append(f"| **{sh['id']}** | {sh.get('image', sh['id'])} | {fmt(sh['t'])}–{fmt(sh['end'])} ({sh['end'] - sh['t']:.1f}s) | {sh['words']} | {sh['see']} | {extra} |")
    open(path, "w").write("\n".join(L) + "\n")


# ---------------------------------------------------------------- drawing
def font(path, size):
    return ImageFont.truetype(path, size)


def glow_sprite(mask, color, radius, strength=2.2, core=(255, 255, 255)):
    w, h = mask.size
    g = mask.filter(ImageFilter.GaussianBlur(radius)).point(lambda v: min(255, int(v * strength)))
    out = Image.new("RGBA", (w, h), color + (0,))
    out.putalpha(g)
    c = Image.new("RGBA", (w, h), core + (0,))
    c.putalpha(mask)
    out.alpha_composite(c)
    return out


def caption_sprite(words, W, max_w, size):
    """Words wrapped onto lines; small linking words a little smaller; baseline aligned."""
    items = []
    for w in words:
        txt = display(w)
        if txt:
            f = font(FONT_WORD, int(size * (0.72 if norm(txt) in STOPWORDS else 1)))
            items.append((txt, f, f.getlength(txt + " "), f.getlength(txt)))
    lines, cur, cw = [], [], 0
    for it in items:
        if cur and cw + it[3] > max_w:
            lines.append(cur)
            cur, cw = [], 0
        cur.append(it)
        cw += it[2]
    if cur:
        lines.append(cur)
    lh = int(size * 1.02)
    pad = int(size * 0.5)
    h = lh * len(lines) + 2 * pad
    mask = Image.new("L", (W, h), 0)
    d = ImageDraw.Draw(mask)
    for n, line in enumerate(lines):
        width = sum(it[2] for it in line) - (line[-1][2] - line[-1][3])
        x = (W - width) / 2
        y = pad + lh * n + int(size * 0.85)
        for txt, f, adv, _ in line:
            d.text((x, y), txt, font=f, fill=255, anchor="ls")
            x += adv
    return glow_sprite(mask, LAMP, size * 0.2)


def karaoke_sprites(words, W, max_w, size):
    """One card, drawn once per word: the spoken word in gold, the rest white, on a dark rounded band."""
    items = []
    for w in words:
        txt = display(w)
        if txt:
            f = font(FONT_WORD, int(size * (0.72 if norm(txt) in STOPWORDS else 1)))
            items.append((txt, f, f.getlength(txt + " "), f.getlength(txt)))
    lines, cur, cw = [], [], 0
    for it in items:
        if cur and cw + it[3] > max_w:
            lines.append(cur)
            cur, cw = [], 0
        cur.append(it)
        cw += it[2]
    if cur:
        lines.append(cur)
    lh = int(size * 1.08)
    pad = int(size * 0.32)
    h = lh * len(lines) + 2 * pad
    widest = max(sum(it[2] for it in l) - (l[-1][2] - l[-1][3]) for l in lines)
    pos = []
    for n, line in enumerate(lines):
        width = sum(it[2] for it in line) - (line[-1][2] - line[-1][3])
        x = (W - width) / 2
        for it in line:
            pos.append((x, pad + lh * n + int(size * 0.86), it))
            x += it[2]
    out = []
    for k in range(len(pos)):
        img = Image.new("RGBA", (W, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        bx = (W - widest) / 2 - size * 0.45
        d.rounded_rectangle([bx, 0, W - bx, h], radius=size * 0.35, fill=(12, 10, 8, 175))
        for j, (x, y, (txt, f, _, _)) in enumerate(pos):
            d.text((x + 2, y + 3), txt, font=f, fill=(0, 0, 0, 160), anchor="ls")
            d.text((x, y), txt, font=f, fill=(GOLD + (255,)) if j == k else (255, 255, 255, 255), anchor="ls")
        out.append(img)
    return out


def label_sprite(text, W):
    f = font(FONT_WORD, int(W * 0.042))
    tw = f.getlength(text)
    w, h = int(tw + W * 0.12), int(W * 0.1)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([W * 0.02, h * 0.18, w - W * 0.02, h * 0.82], radius=h * 0.32, fill=(20, 12, 6, 170),
                        outline=GOLD + (220,), width=3)
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).text((w / 2, h / 2), text, font=f, fill=255, anchor="mm")
    img.alpha_composite(glow_sprite(mask, GOLD, W * 0.01, 1.6, core=(255, 236, 190)))
    return img


def hook_sprite(hook, W):
    """The big opening title: a few huge glowing words, and an optional small line under them."""
    lines = hook["text"].split("|")
    size = int(W * 0.2)
    f = font(FONT_WORD, size)
    while size > 40 and max(f.getlength(l) for l in lines) > W * 0.86:
        size = int(size * 0.94)
        f = font(FONT_WORD, size)
    lh = int(size * 1.02)
    pad = int(W * 0.06)
    h = lh * len(lines) + 2 * pad
    mask = Image.new("L", (W, h), 0)
    d = ImageDraw.Draw(mask)
    for i, l in enumerate(lines):
        d.text((W / 2, pad + lh * i + lh / 2), l, font=f, fill=255, anchor="mm")
    img = glow_sprite(mask, GOLD, W * 0.03, 2.0, core=(255, 246, 225))
    if hook.get("sub"):
        sub = small_text_sprite(hook["sub"], W)
        out = Image.new("RGBA", (W, img.height + sub.height), (0, 0, 0, 0))
        out.alpha_composite(img)
        out.alpha_composite(sub, ((W - sub.width) // 2, img.height - pad // 2))
        img = out
    return img


def small_text_sprite(text, W):
    f = font(FONT_REF, int(W * 0.04))
    w, h = int(f.getlength(text) + W * 0.1), int(W * 0.08)
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).text((w / 2, h / 2), text, font=f, fill=255, anchor="mm")
    return glow_sprite(mask, (0, 0, 0), W * 0.008, 3.0, core=(240, 230, 210))


FONT_VERSE = "/usr/share/fonts/truetype/crosextra/Caladea-Italic.ttf"
FONT_UI = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"
OUTRO_BG = (24, 22, 20)


def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def spaced_text(draw, xy, text, f, fill, gap):
    """Draw letter-spaced text centred on xy."""
    widths = [draw.textlength(c, font=f) for c in text]
    total = sum(widths) + gap * (len(text) - 1)
    x = xy[0] - total / 2
    for c, w in zip(text, widths):
        draw.text((x, xy[1]), c, font=f, fill=fill, anchor="lm")
        x += w + gap


def logo_sprite(path, width):
    """The logo with its dark background keyed out, scaled to width."""
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    m = a.max(2) > 60
    e = 24  # ignore any thin border line at the picture's edges
    m[:e], m[-e:], m[:, :e], m[:, -e:] = False, False, False, False
    ys, xs = np.where(m)
    pad = 10
    im = im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), xs.max() + pad, ys.max() + pad))
    a = np.asarray(im).astype(np.float32)
    alpha = np.clip((a.max(2) - 40) / 70, 0, 1)
    rgba = np.dstack([np.clip(a, 0, 255), alpha * 255]).astype(np.uint8)
    out = Image.fromarray(rgba, "RGBA")
    h = int(out.height * width / out.width)
    return out.resize((int(width), h), Image.LANCZOS)


def cta_icon(draw, kind, cx, cy, r, col, lw):
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col, width=lw)
    s = r * 0.42
    if kind == "follow":
        draw.ellipse([cx - s * 0.75, cy - s * 1.05, cx + s * 0.35, cy - s * 0.0], outline=col, width=lw)
        draw.arc([cx - s * 1.3, cy + s * 0.15, cx + s * 0.9, cy + s * 2.2], 200, 340, fill=col, width=lw)
        draw.line([cx + s * 0.95, cy - s * 0.2, cx + s * 1.75, cy - s * 0.2], fill=col, width=lw)
        draw.line([cx + s * 1.35, cy - s * 0.6, cx + s * 1.35, cy + s * 0.2], fill=col, width=lw)
    elif kind == "share":
        pts = [(cx - s * 1.2, cy + s * 0.1), (cx + s * 1.3, cy - s * 1.0), (cx + s * 0.2, cy + s * 1.2), (cx - s * 0.1, cy + s * 0.35)]
        draw.line(pts + [pts[0]], fill=col, width=lw, joint="curve")
        draw.line([pts[3], pts[1]], fill=col, width=lw)
    else:  # save
        pts = [(cx - s * 0.8, cy - s * 1.1), (cx + s * 0.8, cy - s * 1.1), (cx + s * 0.8, cy + s * 1.2), (cx, cy + s * 0.55), (cx - s * 0.8, cy + s * 1.2)]
        draw.line(pts + [pts[0]], fill=col, width=lw, joint="curve")


def outro_layers(o, base_dir, W, H):
    """Sprites of the closing card: (sprite, x, y, delay)."""
    layers = []
    cream = (240, 230, 210, 255)
    logo_path = os.path.join(base_dir, o["logo"]) if o.get("logo") else ""
    y = H * 0.11
    if logo_path and os.path.exists(logo_path):
        lg = logo_sprite(logo_path, W * 0.5)
        layers.append((lg, (W - lg.width) // 2, int(y), 0.0))
        y += lg.height + H * 0.04
    # verse
    fv = font(FONT_VERSE, int(W * 0.062))
    lines = textwrap.wrap("\u201c" + o["verse"] + "\u201d", 26)
    lh = int(W * 0.08)
    spr = Image.new("RGBA", (W, lh * len(lines) + 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(spr)
    for i, ln in enumerate(lines):
        d.text((W / 2, lh * i + lh / 2), ln, font=fv, fill=cream, anchor="mm")
    layers.append((spr, 0, int(y), 0.7))
    y += spr.height + H * 0.012
    if o.get("verse_ref"):
        m = Image.new("L", (W, int(W * 0.08)), 0)
        spaced_text(ImageDraw.Draw(m), (W / 2, m.height / 2), o["verse_ref"].upper(), font(FONT_UI, int(W * 0.034)), 255, W * 0.008)
        layers.append((glow_sprite(m, GOLD, W * 0.006, 1.2, core=(255, 225, 160)), 0, int(y), 1.1))
        y += m.height + H * 0.03
    # divider
    dv = Image.new("RGBA", (W, 6), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dv)
    for i in range(int(W * 0.24)):
        k = 1 - abs(i / (W * 0.12) - 1)
        dd.point((W / 2 - W * 0.12 + i, 3), fill=GOLD + (int(220 * k),))
    layers.append((dv, 0, int(y), 1.4))
    y += H * 0.035
    # message pointing to Jesus
    if o.get("message"):
        fm = font(FONT_UI, int(W * 0.04))
        lines = textwrap.wrap(o["message"], 34)
        lh = int(W * 0.058)
        spr = Image.new("RGBA", (W, lh * len(lines) + 10), (0, 0, 0, 0))
        d = ImageDraw.Draw(spr)
        for i, ln in enumerate(lines):
            d.text((W / 2, lh * i + lh / 2), ln, font=fm, fill=(225, 215, 195, 235), anchor="mm")
        layers.append((spr, 0, int(y), 2.0))
        y += spr.height + H * 0.05
    # follow / share / save
    if o.get("cta"):
        items = o["cta"]
        r = int(W * 0.055)
        gapx = W * 0.25
        spr = Image.new("RGBA", (W, int(r * 2 + W * 0.09)), (0, 0, 0, 0))
        d = ImageDraw.Draw(spr)
        fl = font(FONT_UI, int(W * 0.03))
        for i, label in enumerate(items):
            cx = W / 2 + (i - (len(items) - 1) / 2) * gapx
            cta_icon(d, label.lower(), cx, r + 4, r, GOLD + (255,), max(3, int(W * 0.0045)))
            spaced_text(d, (cx, r * 2 + W * 0.05), label.upper(), fl, (240, 230, 210, 255), W * 0.006)
        layers.append((spr, 0, int(y), 2.8))
        y += spr.height + H * 0.012
    if o.get("cta_small"):
        fs = font(FONT_VERSE, int(W * 0.04))
        spr = Image.new("RGBA", (W, int(W * 0.07)), (0, 0, 0, 0))
        ImageDraw.Draw(spr).text((W / 2, spr.height / 2), o["cta_small"], font=fs, fill=(220, 205, 180, 220), anchor="mm")
        layers.append((spr, 0, int(y), 3.3))
    return layers


def outro_background(W, H):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H * 0.25) / H) ** 2)
    g = np.clip(1 - d / 0.55, 0, 1) ** 2
    base = np.array(OUTRO_BG, np.float32)
    warm = np.array([70, 50, 25], np.float32)
    arr = base + g[..., None] * warm
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).convert("RGBA")


def pad_music(path, dur, start, sr=48000):
    """A soft, warm chord bed (D - G - Bm - A) that swells in at start and fades out at the end."""
    import wave
    n = int(dur * sr)
    t = np.arange(n) / sr
    chords = [[146.83, 220.0, 293.66, 369.99], [196.0, 246.94, 293.66, 392.0], [123.47, 246.94, 293.66, 369.99], [110.0, 220.0, 277.18, 329.63]]
    seg = 3.2
    out = np.zeros((n, 2), np.float32)
    for ci in range(int(dur / seg) + 2):
        c = chords[ci % len(chords)]
        a0 = ci * seg
        env = np.clip((t - a0) / 1.4, 0, 1) * np.clip((a0 + seg + 1.4 - t) / 1.4, 0, 1)
        env = np.sin(env * np.pi / 2) ** 2
        for k, f in enumerate(c):
            for det, ch in ((-0.6, 0), (0.6, 1)):
                ph = random.Random(ci * 10 + k).random() * 6.28
                out[:, ch] += env * (np.sin(2 * np.pi * (f + det) * t + ph) + 0.18 * np.sin(4 * np.pi * (f + det) * t)) / (k + 1.5)
    out *= np.clip((t - start) / 2.5, 0, 1)[:, None] * np.clip((dur - t) / 2.0, 0, 1)[:, None]
    peak = np.abs(out).max() or 1
    out = out / peak * 0.16
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((out * 32767).astype(np.int16).tobytes())


CLIP_STYLE = ("Animate this picture exactly as it is: same cartoon style, same characters and colours. Vertical 9:16. "
              "Gentle, simple motion, camera almost still. No speech, no text, no new characters.")
CLIP_EXT = (".mp4", ".mov", ".webm", ".m4v")


class Clip:
    """A moving clip (e.g. made in the Gemini app from one of the pictures) used in place of a still.

    Frames are extracted once at the video's frame rate and size. A clip shared by several shots plays
    on continuously from the first of them; if the shots last longer than the clip, it plays slower
    (down to half speed) and then holds its last frame."""

    def __init__(self, path, BW, BH, fps, tmp, t_in=None, t_out=None):
        self.dir = tempfile.mkdtemp(dir=tmp)
        cut = (["-ss", str(t_in)] if t_in is not None else []) + (["-to", str(t_out)] if t_out is not None else [])
        subprocess.run(["ffmpeg", "-v", "error", "-y"] + cut + ["-i", path, "-an", "-vf",
                        f"fps={fps},scale={BW}:{BH}:force_original_aspect_ratio=increase,crop={BW}:{BH}",
                        "-q:v", "3", os.path.join(self.dir, "%05d.jpg")], check=True)
        self.n = len(glob.glob(os.path.join(self.dir, "*.jpg")))
        if not self.n:
            raise SystemExit(f"could not read any frames from {path}")
        self.fps = fps
        self.start, self.speed = 0.0, 1.0
        self._k, self._im = -1, None

    def span(self, t0, t1):
        self.start = t0
        self.speed = max(0.5, min(1.0, (self.n / self.fps) / max(0.1, t1 - t0)))

    def frame(self, t):
        k = min(self.n - 1, max(0, int((t - self.start) * self.speed * self.fps)))
        if k != self._k:
            self._im = Image.open(os.path.join(self.dir, f"{k + 1:05d}.jpg")).convert("RGB")
            self._k = k
        return self._im

    def first(self):
        return Image.open(os.path.join(self.dir, "00001.jpg")).convert("RGB")


def cover(im, w, h):
    s = max(w / im.width, h / im.height)
    im = im.resize((math.ceil(im.width * s), math.ceil(im.height * s)), Image.LANCZOS)
    l, t = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((l, t, l + w, t + h))


def placeholder(sh, w, h):
    y = np.linspace(0, 1, h)[:, None, None]
    img = Image.fromarray((np.broadcast_to(np.array([46, 30, 22]) * (1 - y) + np.array([14, 9, 8]) * y, (h, w, 3))).astype(np.uint8))
    d = ImageDraw.Draw(img)
    d.rectangle([w * 0.08, h * 0.38, w * 0.92, h * 0.67], outline=(120, 90, 60), width=4)
    d.text((w / 2, h * 0.41), f"SHOT {sh['id']}", font=font(FONT_WORD, int(w * 0.09)), fill=GOLD, anchor="ma")
    fb = font(FONT_REF, int(w * 0.038))
    for n, line in enumerate(textwrap.wrap(sh.get("see", ""), 34)[:7]):
        d.text((w / 2, h * 0.475 + n * w * 0.05), line, font=fb, fill=(235, 225, 210), anchor="ma")
    d.text((w / 2, h * 0.64), f"missing picture: {sh['id']}.png", font=font(FONT_REF, int(w * 0.03)), fill=(150, 130, 110), anchor="ma")
    return img


def ken_burns(img, W, H, motion, p, base=1.0, focus=None):
    """p = 0..1 through the shot. Picture is OVER times the frame size.
    base > 1 crops in on part of the picture; focus = [x, y] (0..1) is the centre of that crop."""
    e = p * p * (3 - 2 * p)  # ease in-out
    z, px, py = 1.0, 0.0, 0.0  # z=1 shows the whole oversized picture
    if motion == "push":
        z = 1.0 + 0.22 * e
    elif motion == "zoom_in":
        z = 1.0 + 0.10 * e
    elif motion == "zoom_out":
        z = 1.10 - 0.10 * e
    elif motion == "pan_left":
        z, px = 1.04, 0.8 - 1.6 * e
    elif motion == "pan_right":
        z, px = 1.04, -0.8 + 1.6 * e
    elif motion == "tilt_up":
        z, py = 1.04, 0.8 - 1.6 * e
    else:
        z = 1.02
    z *= base
    cw, ch = img.width / z, img.height / z
    fx, fy = focus or (0.5, 0.5)
    l = fx * img.width - cw / 2 + (img.width - cw) / 2 * px / max(1.0, base)
    t = fy * img.height - ch / 2 + (img.height - ch) / 2 * py / max(1.0, base)
    l = min(max(0.0, l), img.width - cw)
    t = min(max(0.0, t), img.height - ch)
    return img.resize((W, H), Image.BILINEAR, box=(l, t, l + cw, t + ch))


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--words", required=True)
    ap.add_argument("--images", default="")
    ap.add_argument("--out", default="")
    ap.add_argument("--shotlist", default="", help="write the timed picture list (markdown) and stop")
    ap.add_argument("--handle", default="")
    ap.add_argument("--size", default="1080x1920")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--crf", type=int, default=21)
    ap.add_argument("--preview", type=float, default=0)
    ap.add_argument("--range", nargs=2, type=float, default=None, help="render only from..to seconds")
    a = ap.parse_args()

    project = json.load(open(a.project))
    words = json.load(open(a.words))["words"]
    passage, t0, shots, end_card_at, total = resolve(project, words)

    if a.shotlist:
        write_shotlist(project, shots, total, a.shotlist, a.images)
        print(f"Wrote {a.shotlist}: {len(shots)} shots, {fmt(total)}")
        return

    W, H = map(int, a.size.split("x"))
    fps = a.fps
    dur = min(total, a.preview) if a.preview else total
    BW, BH = int(W * OVER), int(H * OVER)

    # stand-ins: a shot whose own picture is not made yet borrows another picture
    for sh in shots:
        si = sh.get("standin")
        own = glob.glob(os.path.join(a.images, sh.get("image", sh["id"]) + ".*")) if a.images else []
        if si and not own:
            sh["image"] = si["image"]
            for k in ("zoom", "focus", "motion"):
                if k in si:
                    sh[k] = si[k]
            print(f"shot {sh['id']}: stand-in picture {si['image']}")

    # moving clips take the place of a picture with the same name (07.mp4 beside 07.png)
    tmp = tempfile.mkdtemp()
    clips = {}
    for sh in shots:
        iid = sh.get("image", sh["id"])
        if iid in clips or not a.images:
            continue
        cl = [p for p in glob.glob(os.path.join(a.images, iid + ".*")) if p.lower().endswith(CLIP_EXT)]
        if cl:
            clips[iid] = Clip(cl[0], BW, BH, fps, tmp)
            users = [o for o in shots if o.get("image", o["id"]) == iid]
            clips[iid].span(users[0]["t"], users[-1]["end"])
    if clips:
        print("moving clips:", " ".join(sorted(clips)))
    for sh in shots:
        sh["clip"] = clips.get(sh.get("image", sh["id"]))
        src = sh.get("clip_src")  # part of a longer clip: {"file": "story.mp4", "in": 4.2, "out": 7.0}
        if src and a.images and os.path.exists(os.path.join(a.images, src["file"])):
            sh["clip"] = Clip(os.path.join(a.images, src["file"]), BW, BH, fps, tmp, src.get("in"), src.get("out"))
            sh["clip"].span(sh["t"], sh["end"])
            print(f"shot {sh['id']}: clip {src['file']} {src.get('in', 0)}-{src.get('out', 'end')}s")
        if sh["clip"]:
            sh["motion"] = sh.get("clip_motion", "static")  # the clip has its own camera move

    # pictures
    missing = []
    for sh in shots:
        found = [p for p in glob.glob(os.path.join(a.images, sh.get("image", sh["id"]) + ".*")) if p.lower().endswith((".png", ".jpg", ".jpeg", ".webp"))] if a.images else []
        if sh["clip"]:
            sh["img"] = cover(sh["clip"].first(), BW, BH)
        elif found:
            sh["img"] = cover(Image.open(found[0]).convert("RGB"), BW, BH)
        else:
            sh["img"] = cover(placeholder(sh, W, H), BW, BH)
            missing.append(sh["id"])

    # animations, one animator per picture (shared by every shot that uses it)
    animators = {}
    for iid, specs in project.get("animations", {}).items():
        users = [sh for sh in shots if sh.get("image", sh["id"]) == iid and sh["id"] not in missing]
        users = [u for u in users if not u["clip"]]  # a moving clip needs no added animation
        if not users:
            continue
        k0 = users[0]["k"]
        when = lambda ph, k0=k0: passage[find_phrase(passage, ph, k0)[0]]["s"]
        animators[iid] = Animator(users[0]["img"], specs, BW, BH, when)
    for sh in shots:
        sh["anim"] = animators.get(sh.get("image", sh["id"]))
    if animators:
        print("animated pictures:", " ".join(animators))
    print(f"{len(shots)} shots, {len(shots) - len(missing)} pictures found" + (f", placeholders for: {' '.join(missing)}" if missing else ""))

    # captions: phrase cards in the top third
    groups = make_cards([{"w": w["w"], "s": w["s"], "e": w["e"]} for w in passage])
    caps = []
    karaoke = project.get("captions") == "karaoke"
    for k, g in enumerate(groups):
        st = g[0]["s"] - 0.08
        en = groups[k + 1][0]["s"] - 0.08 if k + 1 < len(groups) else end_card_at
        if karaoke:  # gold follows the spoken word
            sprs = karaoke_sprites([w["w"] for w in g], W, W * 0.84, int(W * 0.082))
            ws = [w for w in g if display(w["w"])]
            for j, spr in enumerate(sprs):
                c0 = st if j == 0 else ws[j]["s"] - 0.05
                c1 = ws[j + 1]["s"] - 0.05 if j + 1 < len(ws) else en
                caps.append((c0, c1, spr))
            continue
        spr = caption_sprite([w["w"] for w in g], W, W * 0.86, int(W * 0.095))
        caps.append((st, en, spr))

    # static layers
    fade = np.zeros((H, W, 4), np.uint8)
    yy = np.linspace(0, 1, H)
    alpha = np.clip(1 - yy / 0.40, 0, 1) ** 1.3 * 200
    fade[..., 3] = alpha[:, None].astype(np.uint8)
    fade = Image.fromarray(fade, "RGBA")
    top = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    tag = project.get("tag")
    if tag is None:
        ImageDraw.Draw(top).text((W / 2, H * 0.045), project["ref"], font=font(FONT_REF, int(W * 0.034)), fill=(235, 225, 205, 200), anchor="mm")
    elif tag:
        # a readable pill below TikTok's top bar
        tf = font(FONT_WORD, int(W * 0.036))
        d = ImageDraw.Draw(top)
        x0, y0, x1, y1 = d.textbbox((W / 2, H * 0.115), tag, font=tf, anchor="mm")
        px, py = int(W * 0.035), int(W * 0.016)
        d.rounded_rectangle((x0 - px, y0 - py, x1 + px, y1 + py), radius=(y1 - y0 + 2 * py) // 2, fill=(12, 10, 8, 150), outline=GOLD + (200,), width=max(2, W // 400))
        d.text((W / 2, H * 0.115), tag, font=tf, fill=(250, 240, 215, 255), anchor="mm")
    if a.handle:
        ImageDraw.Draw(top).text((W / 2, H * 0.78), a.handle, font=font(FONT_REF, int(W * 0.03)), fill=(235, 225, 205, 120), anchor="mm")
    labels = {sh["label"]: label_sprite(sh["label"], W) for sh in shots if sh.get("label")}
    texts = {sh["text"]: small_text_sprite(sh["text"], W) for sh in shots if sh.get("text")}
    hook = project.get("hook")
    hook_spr = hook_sprite(hook, W) if hook else None
    big, small = project.get("end_card", [project["ref"].upper(), ""])
    end_mask = Image.new("L", (W, H), 0)
    ed = ImageDraw.Draw(end_mask)
    ed.text((W / 2, H * 0.42), big, font=font(FONT_REF, int(W * 0.085)), fill=255, anchor="mm")
    if small:
        f = font(FONT_WORD, int(W * 0.04))
        spaced = " ".join(small)
        ed.text((W / 2, H * 0.50), spaced, font=f, fill=255, anchor="mm")
    end_card = glow_sprite(end_mask, GOLD, W * 0.012, 1.8, core=(255, 236, 190))
    outro = project.get("outro")
    if outro:
        speech_end = end_card_at - 0.6
        fade_len = outro.get("fade", 5.0)
        outro_at = end_card_at + fade_len
        o_layers = outro_layers(outro, os.path.dirname(os.path.abspath(a.project)), W, H)
        o_bg = outro_background(W, H)
        dust = [(random.Random(i).random(), random.Random(i + 7).random(), random.Random(i + 13).uniform(0.5, 1.4)) for i in range(40)]
    sparkle_pts = [(random.Random(i).uniform(0.3, 0.7), random.Random(i + 99).uniform(0.38, 0.6)) for i in range(14)]

    tmp = tempfile.mkdtemp()
    clip = os.path.join(tmp, "a.wav")
    r0, r1 = (a.range if a.range else (0.0, dur))
    r1 = min(r1, total)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0 + r0:.3f}", "-t", f"{max(0.1, min(r1, end_card_at + 0.2) - r0):.3f}", "-i", a.audio,
                    "-af", "afade=t=in:d=0.15,loudnorm=I=-14:TP=-2:LRA=11,apad", "-t", f"{r1 - r0:.3f}", "-ar", "48000", "-ac", "2", clip], check=True)
    if outro and outro.get("music", True):
        pad = os.path.join(tmp, "pad.wav")
        pad_music(pad, total, end_card_at - 1.2)
        mixed = os.path.join(tmp, "m.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", clip, "-ss", f"{r0:.3f}", "-t", f"{r1 - r0:.3f}", "-i", pad,
                        "-filter_complex", "[0][1]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.79:level=disabled", "-ar", "48000", mixed], check=True)
        clip = mixed
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(fps), "-i", "-",
                            "-i", clip, "-c:v", "libx264", "-preset", "medium", "-crf", str(a.crf), "-pix_fmt", "yuv420p",
                            "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", a.out], stdin=subprocess.PIPE)

    rng = random.Random(5)
    for fno in range(int(r0 * fps), int(r1 * fps)):
        t = fno / fps
        n = max(i for i, sh in enumerate(shots) if sh["t"] <= t)
        sh = shots[n]
        p = (t - sh["t"]) / max(0.01, sh["end"] - sh["t"])
        src = sh["clip"].frame(t) if sh["clip"] else (sh["anim"].frame(t) if sh["anim"] else sh["img"])
        frame = ken_burns(src, W, H, sh.get("motion", "zoom_in"), p, sh.get("zoom", 1.0), sh.get("focus"))
        if sh.get("dissolve") and n > 0 and t - sh["t"] < 0.4:
            prev = shots[n - 1]
            pimg = prev["clip"].frame(sh["t"]) if prev["clip"] else prev["img"]
            frame = Image.blend(ken_burns(pimg, W, H, prev.get("motion", "zoom_in"), 1.0, prev.get("zoom", 1.0), prev.get("focus")), frame, (t - sh["t"]) / 0.4)
        frame = frame.convert("RGBA")

        # effects on words
        dx = dy = 0
        for ft, kind in sh["fx_t"]:
            d = t - ft
            if kind == "shake" and 0 <= d < 0.45:
                amp = 16 * (1 - d / 0.45)
                dx, dy = rng.uniform(-amp, amp), rng.uniform(-amp, amp)
            elif kind == "flash" and 0 <= d < 0.5:
                frame = Image.blend(frame, Image.new("RGBA", (W, H), GOLD + (255,)), 0.45 * (1 - d / 0.5))
            elif kind == "glow" and -0.1 <= d < 1.2:
                k = math.sin(min(1.0, max(0.0, (d + 0.1) / 1.3)) * math.pi)
                arr = np.asarray(frame, np.float32)
                arr[..., :3] = arr[..., :3] * (1 + 0.25 * k) + np.array(GOLD, np.float32) * 0.12 * k
                frame = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")
            elif kind == "flicker" and 0 <= d < 1.0:
                frame = Image.blend(frame, Image.new("RGBA", (W, H), (0, 0, 0, 255)), 0.35 * abs(math.sin(d * 25)) * (1 - d))
            elif kind == "sparkle" and 0 <= d < 0.9:
                sp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
                sd = ImageDraw.Draw(sp)
                for i, (sx, sy) in enumerate(sparkle_pts):
                    s = max(0.0, math.sin((d * 3 + i * 0.37) * math.pi)) * W * 0.018
                    cx, cy = sx * W, sy * H
                    sd.polygon([(cx, cy - s * 2), (cx + s * 0.4, cy), (cx, cy + s * 2), (cx - s * 0.4, cy)], fill=(255, 240, 200, 230))
                    sd.polygon([(cx - s * 2, cy), (cx, cy + s * 0.4), (cx + s * 2, cy), (cx, cy - s * 0.4)], fill=(255, 240, 200, 230))
                frame.alpha_composite(sp)
        if dx or dy:
            frame = frame.transform((W, H), Image.AFFINE, (1, 0, dx, 0, 1, dy), Image.BILINEAR)

        frame.alpha_composite(fade)
        frame.alpha_composite(top)
        if hook_spr is not None and t < hook.get("dur", 3.0):
            # starting big: the title punches in, holds, then fades as the passage takes over
            hd = hook.get("dur", 3.0)
            k = ease(min(1.0, t / 0.45))
            q = min(1.0, t / 0.15) * min(1.0, (hd - t) / 0.6)
            sc = 1.35 - 0.35 * k
            spr = hook_spr.resize((int(hook_spr.width * sc), int(hook_spr.height * sc)), Image.BILINEAR) if sc != 1 else hook_spr.copy()
            if q < 1:
                spr.putalpha(spr.getchannel("A").point(lambda v, q_=q: int(v * q_)))
            if t < 0.35:
                frame = Image.blend(frame, Image.new("RGBA", (W, H), GOLD + (255,)), 0.35 * (1 - t / 0.35))
            frame.alpha_composite(spr, ((W - spr.width) // 2, int(H * hook.get("y", 0.47) - spr.height / 2)))
        if t < end_card_at:
            for st, en, spr in caps:
                if hook_spr is not None and t < hook.get("dur", 3.0):
                    break  # the hook already shows these words
                if st <= t < en:
                    q = 1.0 if karaoke else min(1.0, (t - st) / 0.08)
                    s = spr if q >= 1 else spr.copy()
                    if q < 1:
                        s.putalpha(s.getchannel("A").point(lambda v, q_=q: int(v * q_)))
                    frame.alpha_composite(s, (0, int(H * sh.get("caption_y", 0.20) - spr.height / 2 + (1 - q) * 16)))
            if sh.get("text"):
                spr = texts[sh["text"]]
                frame.alpha_composite(spr, ((W - spr.width) // 2, int(H * sh.get("text_y", 0.33))))
            if sh.get("label"):
                spr = labels[sh["label"]]
                q = min(1.0, (t - sh["t"]) / 0.25) if n == 0 or shots[n - 1].get("label") != sh["label"] else 1.0
                s = spr.copy()
                s.putalpha(s.getchannel("A").point(lambda v, q_=q: int(v * q_)))
                frame.alpha_composite(s, (int(W * sh.get("label_x", 0.5) - spr.width / 2), int(H * sh.get("label_y", 0.70))))
        elif outro:
            # the last picture slowly fades away, the title card glows over it, then the closing card
            if t < outro_at:
                dk = ease((t - speech_end - 0.3) / fade_len)
                frame = Image.blend(frame, Image.new("RGBA", (W, H), OUTRO_BG + (255,)), dk)
                q = ease((t - end_card_at) / 1.0) * (1 - ease((t - (outro_at - 1.2)) / 1.0))
                if q > 0:
                    e = end_card.copy()
                    e.putalpha(e.getchannel("A").point(lambda v, q_=q: int(v * q_)))
                    frame.alpha_composite(e)
            else:
                to = t - outro_at
                frame = o_bg.copy()
                dl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
                dd = ImageDraw.Draw(dl)
                for i, (dx0, dy0, sz) in enumerate(dust):
                    yv = (dy0 - to * 0.018 * sz) % 1.0
                    xv = dx0 + 0.01 * math.sin(to * 0.7 + i)
                    al = (0.5 + 0.5 * math.sin(to * 1.3 + i * 1.7)) * ease(to / 1.5)
                    rr = W * 0.0025 * sz
                    dd.ellipse([xv * W - rr, yv * H - rr, xv * W + rr, yv * H + rr], fill=GOLD + (int(150 * al),))
                frame.alpha_composite(dl)
                for spr, x, y, delay in o_layers:
                    q = ease((to - delay) / 0.9)
                    if q <= 0:
                        continue
                    s = spr.copy()
                    s.putalpha(s.getchannel("A").point(lambda v, q_=q: int(v * q_)))
                    frame.alpha_composite(s, (x, int(y + (1 - q) * H * 0.012)))
        else:
            q = min(1.0, (t - end_card_at) / 0.6)
            frame = Image.blend(frame, Image.new("RGBA", (W, H), (0, 0, 0, 255)), 0.8 * q)
            e = end_card.copy()
            e.putalpha(e.getchannel("A").point(lambda v, q_=q: int(v * q_)))
            frame.alpha_composite(e)
        if t > total - (0.9 if outro else 0.5):
            fo = 0.9 if outro else 0.5
            frame = Image.blend(frame, Image.new("RGBA", (W, H), (0, 0, 0, 255)), (t - (total - fo)) / fo)
        enc.stdin.write(frame.convert("RGB").tobytes())
        if fno % fps == 0:
            print(f"\r{(t - r0) / (r1 - r0) * 100:5.1f}%", end="", file=sys.stderr, flush=True)
    enc.stdin.close()
    enc.wait()
    print(f"\nWrote {a.out} ({fmt(dur)})")


if __name__ == "__main__":
    main()
