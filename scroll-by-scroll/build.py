#!/usr/bin/env python3
"""Build one Scroll By Scroll part into a 1080x1920 TikTok/Reels video.

Usage:  python build.py part01            (folder holding part.json)

Inputs inside the part folder:
  part.json          script split into segments, each tied to a scene
  images/NN.png|jpg  AI pictures for "ai" scenes (a placeholder card is used if missing)
  voice/segNN.wav    optional: your own recording of each segment (NN = 01, 02, ...)
                     if missing, a guide voice is made with Piper TTS
Shared:
  music.mp3          optional background music next to this script (mixed quietly)
Output:
  partNN/out/partNN.mp4, plus prompts.txt with the full AI picture prompts
"""
import json, math, os, re, subprocess, sys, wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent
W, H, FPS = 1080, 1920, 30
FONTS = ROOT / "fonts"
ANTON = str(FONTS / "Anton.ttf")
CINZEL = str(FONTS / "Cinzel.ttf")
PIPER_MODEL = os.environ.get("PIPER_MODEL", str(ROOT / "tools" / "en_US-ryan-medium.onnx"))

STYLE_LINE = ("Chibi cartoon, figures about 2.5 heads tall, big expressive faces, soft shading, "
              "bright warm backgrounds, vertical 9:16, close or medium shot.")
PROLOGUE_LOOK = ("Warm parchment tones. Adam and Eve wear simple leaf-green clothes. "
                 "No text, no letters, no border.")

GOLD = (214, 162, 48)
GOLD_LIGHT = (250, 214, 120)
BROWN = (74, 44, 20)


def run(cmd, **kw):
    subprocess.run(cmd, check=True, **kw)


def font(path, size, bold=False):
    f = ImageFont.truetype(path, size)
    if bold:
        try:
            f.set_variation_by_name("Bold")
        except Exception:
            pass
    return f


# ---------- backgrounds and overlays ----------

def parchment(seed=1):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H / 2) / (H * 0.62)) ** 2)
    base = np.array([240, 222, 184], np.float32)
    edge = np.array([176, 128, 70], np.float32)
    t = np.clip(d, 0, 1)[..., None] ** 1.8
    img = base * (1 - t) + edge * t
    noise = rng.normal(0, 1, (H // 8, W // 8)).astype(np.float32)
    noise = np.array(Image.fromarray(noise).resize((W, H), Image.BICUBIC))
    img += noise[..., None] * 6 + rng.normal(0, 3, (H, W, 1))
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))


def frame_overlay():
    """Golden scroll frame + small logo, drawn on every frame of a prologue part."""
    o = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(o)
    m = 22
    d.rounded_rectangle([m, m, W - m, H - m], 34, outline=(120, 78, 20, 255), width=22)
    d.rounded_rectangle([m + 3, m + 3, W - m - 3, H - m - 3], 32, outline=GOLD + (255,), width=14)
    d.rounded_rectangle([m + 6, m + 6, W - m - 6, H - m - 6], 30, outline=GOLD_LIGHT + (255,), width=3)
    d.rounded_rectangle([m + 30, m + 30, W - m - 30, H - m - 30], 18, outline=GOLD + (190,), width=3)
    for cx, cy in [(m + 30, m + 30), (W - m - 30, m + 30), (m + 30, H - m - 30), (W - m - 30, H - m - 30)]:
        d.ellipse([cx - 22, cy - 22, cx + 22, cy + 22], fill=GOLD + (255,), outline=(120, 78, 20, 255), width=4)
        d.ellipse([cx - 9, cy - 9, cx + 9, cy + 9], fill=GOLD_LIGHT + (255,))
    f = font(CINZEL, 40, bold=True)
    text = "SCROLL BY SCROLL"
    tw = d.textlength(text, font=f)
    d.text(((W - tw) / 2, 92), text, font=f, fill=(255, 240, 200, 150), stroke_width=3, stroke_fill=(60, 35, 10, 120))
    return o


def gold_text(img, text, size, cy, glow=1.0, alpha=1.0, fnt=None):
    fnt = fnt or font(CINZEL, size, bold=True)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    tw = d.textlength(text, font=fnt)
    x, y = (img.width - tw) / 2, cy - size * 0.62
    if glow > 0:
        g = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ImageDraw.Draw(g).text((x, y), text, font=fnt, fill=(255, 210, 90, int(200 * glow * alpha)))
        layer = Image.alpha_composite(layer, g.filter(ImageFilter.GaussianBlur(18)))
        d = ImageDraw.Draw(layer)
    d.text((x, y), text, font=fnt, fill=GOLD + (int(255 * alpha),), stroke_width=4, stroke_fill=BROWN + (int(255 * alpha),))
    d.text((x, y - 3), text, font=fnt, fill=GOLD_LIGHT + (int(120 * alpha),))
    return Image.alpha_composite(img.convert("RGBA"), layer)


def draw_scroll(img, width, top=640, bottom=1240):
    d = ImageDraw.Draw(img)
    cx = W // 2
    x0, x1 = cx - width / 2, cx + width / 2
    if width > 4:
        d.rectangle([x0, top, x1, bottom], fill=(246, 232, 196))
        for i in range(0, int(width), 3):
            shade = int(12 * math.sin(i / 40.0))
            d.line([x0 + i, top, x0 + i, bottom], fill=(240 + shade // 2, 224 + shade // 2, 186 + shade // 2))
        d.rectangle([x0, top, x1, bottom], outline=(160, 112, 50), width=4)
    for rx in (x0, x1):
        d.rounded_rectangle([rx - 34, top - 50, rx + 34, bottom + 50], 30, fill=(122, 72, 30), outline=(70, 38, 12), width=5)
        d.rounded_rectangle([rx - 18, top - 46, rx - 4, bottom + 46], 8, fill=(170, 110, 52))
        for ky in (top - 70, bottom + 70):
            d.ellipse([rx - 20, ky - 20, rx + 20, ky + 20], fill=GOLD, outline=(110, 70, 20), width=4)
    return img


# ---------- code-made scenes (yield PIL frames) ----------

def scene_title(n, sc, bg):
    for i in range(n):
        t = i / FPS
        u = min(1.0, t / 0.9)
        u = 1 - (1 - u) ** 3
        img = bg.copy()
        draw_scroll(img, 40 + 860 * u)
        a = max(0.0, min(1.0, (t - 0.7) / 0.6))
        img = gold_text(img, sc["text"], 70, 940, glow=a, alpha=a) if a > 0 else img
        yield img


def scene_verse(n, sc, bg):
    dark = Image.blend(bg, Image.new("RGB", (W, H), (40, 22, 8)), 0.78)
    sub = font(CINZEL, 64)
    for i in range(n):
        t = i / FPS
        a = min(1.0, t / 0.5)
        z = 1.0 + 0.04 * i / max(1, n)
        img = dark.copy()
        rays = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        rd = ImageDraw.Draw(rays)
        for k in range(14):
            ang = k / 14 * 2 * math.pi + t * 0.15
            rd.polygon([(W / 2, 880), (W / 2 + 1400 * math.cos(ang - 0.05), 880 + 1400 * math.sin(ang - 0.05)),
                        (W / 2 + 1400 * math.cos(ang + 0.05), 880 + 1400 * math.sin(ang + 0.05))], fill=(255, 210, 110, 22))
        img = Image.alpha_composite(img.convert("RGBA"), rays.filter(ImageFilter.GaussianBlur(10)))
        img = gold_text(img, sc["text"], int(118 * z), 860, glow=a, alpha=a)
        b = max(0.0, min(1.0, (t - 0.6) / 0.5))
        if b > 0:
            img = gold_text(img, sc["sub"], 64, 1010, glow=0.4 * b, alpha=b, fnt=sub)
        yield img


GENEALOGY = ("Jesus Joseph Heli Matthat Levi Melki Jannai Joseph Mattathias Amos Nahum Esli Naggai Maath "
             "Mattathias Semein Josek Joda Joanan Rhesa Zerubbabel Shealtiel Neri Melki Addi Cosam Elmadam Er "
             "Joshua Eliezer Jorim Matthat Levi Simeon Judah Joseph Jonam Eliakim Melea Menna Mattatha Nathan "
             "David Jesse Obed Boaz Salmon Nahshon Amminadab Ram Hezron Perez Judah Jacob Isaac Abraham Terah "
             "Nahor Serug Reu Peleg Eber Shelah Cainan Arphaxad Shem Noah Lamech Methuselah Enoch Jared "
             "Mahalalel Kenan Enosh Seth Adam").split()


def scene_genealogy(n, sc, bg):
    top, bottom = 430, 1330
    names = GENEALOGY
    row = 92
    f = font(CINZEL, 62, bold=True)
    big = font(CINZEL, 96, bold=True)
    small = font(CINZEL, 46, bold=True)
    total = (len(names) - 1) * row
    for i in range(n):
        t = i / max(1, n - 1)
        u = min(1.0, t / 0.82)
        u = 1 - (1 - u) ** 2.2          # fast, then slowing onto Adam
        off = u * total
        img = bg.copy()
        draw_scroll(img, 800, top, bottom)
        sheet = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(sheet)
        mid = (top + bottom) / 2
        for k, nm in enumerate(names):
            y = mid + k * row - off
            if y < top - 60 or y > bottom + 60:
                continue
            last = k == len(names) - 1
            ff = big if (last and t > 0.8) else f
            col = GOLD if nm in ("Jesus", "Adam") else (92, 56, 24)
            tw = d.textlength(nm, font=ff)
            d.text(((W - tw) / 2, y - ff.size * 0.6), nm, font=ff, fill=col + (255,),
                   stroke_width=3 if col == GOLD else 0, stroke_fill=BROWN + (255,))
        mask = Image.new("L", (W, H), 0)
        ImageDraw.Draw(mask).rectangle([0, top + 6, W, bottom - 6], fill=255)
        img = img.convert("RGBA")
        img.paste(sheet, (0, 0), Image.composite(sheet.getchannel("A"), Image.new("L", (W, H), 0), mask))
        dd = ImageDraw.Draw(img)
        lab = "Luke 3:23-38"
        dd.text(((W - dd.textlength(lab, font=small)) / 2, 300), lab, font=small, fill=BROWN)
        yield img


def scene_end(n, sc, bg, end):
    f1 = font(CINZEL, 70, bold=True)
    f2 = font(ANTON, 96)
    for i in range(n):
        t = i / FPS
        a = min(1.0, t / 0.4)
        img = bg.copy().convert("RGBA")
        img = gold_text(img, "SCROLL", 150, 600, glow=a, alpha=a)
        img = gold_text(img, "BY SCROLL", 110, 740, glow=a * 0.7, alpha=a)
        b = max(0.0, min(1.0, (t - 0.4) / 0.4))
        d = ImageDraw.Draw(img)
        for txt, ff, y, col in [(end["line1"], f1, 960, BROWN), (end["line2"], f2, 1060, (120, 40, 20))]:
            lines = wrap(d, txt, ff, 860)
            for j, ln in enumerate(lines):
                d.text(((W - d.textlength(ln, font=ff)) / 2, y + j * ff.size * 1.15), ln, font=ff,
                       fill=col + (int(255 * b),))
        yield img


def wrap(d, txt, ff, maxw):
    out, cur = [], ""
    for w in txt.split():
        tryline = (cur + " " + w).strip()
        if d.textlength(tryline, font=ff) > maxw and cur:
            out.append(cur)
            cur = w
        else:
            cur = tryline
    return out + [cur]


def placeholder(num, note):
    img = parchment(int(num))
    d = ImageDraw.Draw(img)
    f1, f2, f3 = font(ANTON, 150), font(CINZEL, 64, bold=True), font(CINZEL, 40)
    d.rounded_rectangle([120, 560, W - 120, 1360], 40, outline=(150, 100, 40), width=6)
    for txt, ff, y, col in [(f"PICTURE {num}", f1, 640, (150, 100, 40))]:
        d.text(((W - d.textlength(txt, font=ff)) / 2, y), txt, font=ff, fill=col)
    for j, ln in enumerate(wrap(d, note, f2, 760)):
        d.text(((W - d.textlength(ln, font=f2)) / 2, 880 + j * 84), ln, font=f2, fill=BROWN)
    t = "AI picture goes here"
    d.text(((W - d.textlength(t, font=f3)) / 2, 1250), t, font=f3, fill=(150, 100, 40))
    return img


# ---------- encoding helpers ----------

def encode_frames(frames, path, n):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-frames:v", str(n), "-c:v", "libx264", "-preset", "veryfast",
                          "-crf", "16", "-pix_fmt", "yuv420p", str(path)], stdin=subprocess.PIPE)
    for fr in frames:
        p.stdin.write(fr.convert("RGB").tobytes())
    p.stdin.close()
    if p.wait():
        raise SystemExit(f"ffmpeg failed for {path}")


MOVES = [
    ("1.0+0.10*on/{N}", "iw/2-iw/zoom/2", "ih/2-ih/zoom/2"),
    ("1.12-0.10*on/{N}", "iw/2-iw/zoom/2", "ih/2-ih/zoom/2"),
    ("1.12", "(iw-iw/zoom)*on/{N}", "ih/2-ih/zoom/2"),
    ("1.04+0.08*on/{N}", "iw/2-iw/zoom/2", "(ih-ih/zoom)*0.35"),
    ("1.12", "(iw-iw/zoom)*(1-on/{N})", "ih/2-ih/zoom/2"),
    ("1.12", "iw/2-iw/zoom/2", "(ih-ih/zoom)*(1-on/{N})"),
]


def ken_burns(img_path, out, n, move):
    z, x, y = (s.format(N=n) for s in MOVES[move % len(MOVES)])
    vf = (f"scale=2160:3840:force_original_aspect_ratio=increase,crop=2160:3840,"
          f"zoompan=z='{z}':x='{x}':y='{y}':d={n}:s={W}x{H}:fps={FPS},format=yuv420p")
    run(["ffmpeg", "-v", "error", "-y", "-i", str(img_path), "-vf", vf, "-frames:v", str(n),
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", str(out)])


def wav_dur(p):
    with wave.open(str(p)) as w:
        return w.getnframes() / w.getframerate()


def ass_time(t):
    cs = int(round(t * 100))
    return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"


# ---------- main ----------

def main(part_dir):
    pdir = (ROOT / part_dir).resolve()
    spec = json.loads((pdir / "part.json").read_text())
    out = pdir / "out"
    work = out / "work"
    work.mkdir(parents=True, exist_ok=True)
    segs = spec["segments"]

    # prompts file for the AI pictures
    with open(out / "prompts.txt", "w") as fh:
        for k, sc in spec["scenes"].items():
            if sc["kind"] == "ai":
                fh.write(f"Picture {k} ({sc['note']}):\n{STYLE_LINE} {PROLOGUE_LOOK} {sc['prompt']}\n\n")

    # 1. voice per segment
    pad_start, tail = 0.35, 1.6
    clips, t = [], pad_start
    for i, sg in enumerate(segs, 1):
        mine = pdir / "voice" / f"seg{i:02d}.wav"
        wav = work / f"seg{i:02d}.wav"
        if mine.exists():
            run(["ffmpeg", "-v", "error", "-y", "-i", str(mine), "-ac", "1", "-ar", "22050", str(wav)])
        elif not wav.exists():
            run([sys.executable, "-m", "piper", "-m", PIPER_MODEL, "--length-scale", "1.08",
                 "--sentence-silence", "0", "-f", str(wav)], input=sg["text"].encode(), capture_output=True)
        d = wav_dur(wav)
        gap = 0.32 if sg["text"].rstrip()[-1] in ".:!?" else 0.10
        clips.append({"wav": wav, "start": t, "dur": d, "scene": sg["scene"], "text": sg["text"]})
        t += d + gap
    total = t + tail

    # 2. voice track
    voice = work / "voice.wav"
    inputs, filt = [], []
    for k, c in enumerate(clips):
        inputs += ["-i", str(c["wav"])]
        ms = int(c["start"] * 1000)
        filt.append(f"[{k}:a]adelay={ms}|{ms}[a{k}]")
    filt.append("".join(f"[a{k}]" for k in range(len(clips))) + f"amix=inputs={len(clips)}:normalize=0,apad=whole_dur={total}[v]")
    run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filt), "-map", "[v]", "-ar", "44100", str(voice)])

    # 3. scene shots: merge consecutive segments with the same scene
    shots = []
    for c in clips:
        if shots and shots[-1]["scene"] == c["scene"]:
            continue
        shots.append({"scene": c["scene"], "start": c["start"]})
    for k, s in enumerate(shots):
        s_start = 0.0 if k == 0 else s["start"]
        s_end = shots[k + 1]["start"] if k + 1 < len(shots) else total
        s["frames"] = round(s_end * FPS) - round(s_start * FPS)

    bg = parchment()
    parts, move = [], 0
    for k, s in enumerate(shots):
        sc = spec["scenes"][s["scene"]]
        dst = work / f"shot{k:02d}.mp4"
        n = s["frames"]
        if sc["kind"] == "ai":
            img = next((pdir / "images" / f"{s['scene']}{ext}" for ext in (".png", ".jpg", ".jpeg", ".webp")
                        if (pdir / "images" / f"{s['scene']}{ext}").exists()), None)
            if img is None:
                img = work / f"ph{s['scene']}.png"
                placeholder(s["scene"], sc["note"]).save(img)
            ken_burns(img, dst, n, move)
            move += 1
        else:
            gen = {"title": scene_title, "verse": scene_verse, "genealogy": scene_genealogy}.get(sc["kind"])
            frames = gen(n, sc, bg) if gen else scene_end(n, sc, bg, spec["end_card"])
            encode_frames(frames, dst, n)
        parts.append(dst)
    (work / "list.txt").write_text("".join(f"file '{p}'\n" for p in parts))
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(work / "list.txt"), "-c", "copy",
         str(work / "pictures.mp4")])

    # 4. word-by-word captions + opening text
    ass = ["[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "WrapStyle: 0", "",
           "[V4+ Styles]",
           "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, "
           "Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, "
           "MarginR, MarginV, Encoding",
           "Style: Word,Anton,124,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,1,0,1,8,4,2,60,60,520,1",
           "Style: Hook,DejaVu Sans,54,&H00FFFFFF,&H00FFFFFF,&HB4000000,&HB4000000,1,0,0,0,100,100,0,0,3,18,0,8,110,110,230,1",
           "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    hook = spec.get("opening_text")
    if hook:
        d = ImageDraw.Draw(Image.new("RGB", (10, 10)))
        lines = wrap(d, hook, font("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 54), 800)
        ass.append(f"Dialogue: 1,{ass_time(0.2)},{ass_time(3.6)},Hook,,0,0,0,,{{\\fad(200,300)}}" + "\\N".join(lines))
    for c in clips:
        words = c["text"].split()
        weights = [len(re.sub(r"\W", "", w)) + 2 + (3 if re.search(r"[,.:;!?]$", w) else 0) for w in words]
        tot, acc = sum(weights), c["start"]
        for w, wt in zip(words, weights):
            dur = c["dur"] * wt / tot
            word = re.sub(r"[^\w':-]", "", w).rstrip(":").upper()
            ass.append(f"Dialogue: 0,{ass_time(acc)},{ass_time(acc + dur)},Word,,0,0,0,,"
                       f"{{\\fscx78\\fscy78\\t(0,90,\\fscx100\\fscy100)}}{word}")
            acc += dur
    (work / "captions.ass").write_text("\n".join(ass) + "\n", encoding="utf-8")

    # 5. final mix
    frame_overlay().save(work / "frame.png")
    music = ROOT / "music.mp3"
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", str(work / "pictures.mp4"), "-i", str(work / "frame.png"), "-i", str(voice)]
    afilt = "[2:a]volume=1.0[aout]"
    if music.exists():
        cmd += ["-stream_loop", "-1", "-i", str(music)]
        afilt = (f"[3:a]volume=0.12,afade=t=out:st={total - 1.2}:d=1.2[m];"
                 f"[2:a][m]amix=inputs=2:normalize=0:duration=first[aout]")
    fc = (f"[0:v][1:v]overlay=0:0,ass='{work / 'captions.ass'}':fontsdir='{FONTS}'[vout];{afilt}")
    final = out / f"part{spec['part']:02d}.mp4"
    cmd += ["-filter_complex", fc, "-map", "[vout]", "-map", "[aout]", "-t", f"{total:.2f}", "-c:v", "libx264",
            "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
            "-movflags", "+faststart", str(final)]
    run(cmd)
    print(f"done: {final}  ({total:.1f}s, {len(shots)} shots)")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "part01")
