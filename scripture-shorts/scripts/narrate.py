#!/usr/bin/env python3
"""Turn text into narration with the series voice ("A": Piper en_US-ryan-high), free and offline,
then time every word so assemble.py can caption it.

Usage:
    python narrate.py --text "Rejoice in the Lord always..." --out passage.mp3
    python narrate.py --file passage.txt --out passage.mp3 [--speed 1.12] [--pause 0.45]

Writes passage.mp3 (warm, slightly slowed, light room echo, -16 LUFS) and passage.json (word timings,
the same format transcribe.py makes). Put a blank line between paragraphs for a longer pause.
The voice model (about 120 MB) is downloaded once into ~/.piper/models.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.request

VOICE = "en_US-ryan-high"
URL = "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/ryan/high/" + VOICE
MODELS = os.path.expanduser("~/.piper/models")
HERE = os.path.dirname(os.path.abspath(__file__))


def piper_bin():
    for p in (shutil.which("piper"), "/home/user/calesthio/openmontage/.venv/bin/piper"):
        if p and os.path.exists(p):
            return p
    raise SystemExit("piper not found: pip install piper-tts")


def model():
    os.makedirs(MODELS, exist_ok=True)
    m = os.path.join(MODELS, VOICE + ".onnx")
    for ext in (".onnx", ".onnx.json"):
        f = os.path.join(MODELS, VOICE + ext)
        if not os.path.exists(f) or os.path.getsize(f) == 0:
            print("downloading voice", ext)
            urllib.request.urlretrieve(URL + ext + "?download=true", f)
    return m


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--text", default="")
    ap.add_argument("--file", default="")
    ap.add_argument("--out", required=True)
    ap.add_argument("--speed", type=float, default=1.12, help="higher = slower")
    ap.add_argument("--pause", type=float, default=0.45, help="seconds between sentences")
    ap.add_argument("--no-words", action="store_true", help="skip word timing")
    a = ap.parse_args()
    text = a.text or open(a.file).read()
    paras = [p.strip().replace("\n", " ") for p in text.split("\n\n") if p.strip()]
    tmp = tempfile.mkdtemp()
    parts = []
    for n, p in enumerate(paras):
        w = os.path.join(tmp, f"{n}.wav")
        subprocess.run([piper_bin(), "-m", model(), "--length_scale", str(a.speed), "--sentence_silence", str(a.pause),
                        "-f", w], input=p.encode(), check=True, stderr=subprocess.DEVNULL)
        parts.append(w)
    lst = os.path.join(tmp, "list.txt")
    with open(lst, "w") as f:
        for n, w in enumerate(parts):
            f.write(f"file '{w}'\n")
            if n < len(parts) - 1:  # a longer breath between paragraphs
                sil = os.path.join(tmp, f"s{n}.wav")
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=22050:cl=mono", "-t", "0.6", sil], check=True)
                f.write(f"file '{sil}'\n")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst,
                    "-af", "adelay=400,highpass=f=70,acompressor=threshold=-20dB:ratio=2.5,aecho=0.8:0.5:40:0.08,loudnorm=I=-16:TP=-2,apad=pad_dur=0.6",
                    "-ar", "44100", "-b:a", "192k", a.out], check=True)
    print("wrote", a.out)
    if not a.no_words:
        js = os.path.splitext(a.out)[0] + ".json"
        subprocess.run([sys.executable, os.path.join(HERE, "transcribe.py"), a.out, js], check=True)
        # use the exact typed words (spelling, capitals, punctuation) where the counts line up
        d = json.load(open(js))
        typed = " ".join(paras).split()
        if len(typed) == len(d["words"]):
            for w, t in zip(d["words"], typed):
                w["w"] = t
            json.dump(d, open(js, "w"))
        else:
            print(f"note: transcript has {len(d['words'])} words, text has {len(typed)}; use 'fix' in shots.json if a word is wrong")
        print("wrote", js)


if __name__ == "__main__":
    main()
