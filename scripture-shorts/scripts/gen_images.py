#!/usr/bin/env python3
"""Generate a project's pictures with Gemini's image model, keeping characters consistent.

1. Character sheets are made first (one per entry in shots.json "characters" that
   names a person or place) and saved in OUT/_refs/.
2. Every shot is then generated from: style line + its prompt + the relevant
   character sheets as reference images, at 9:16.

Usage:
    python gen_images.py --project shots.json --out pictures/ [--only 01 13a] [--redo]
            [--model gemini-2.5-flash-image]

The API key comes from GEMINI_API_KEY, or is added by a network proxy.
Existing pictures are skipped unless --redo is given, so the script can be re-run
after a failure or to replace single shots (--only 19c --redo).
"""
import argparse
import base64
import json
import os
import sys
import time
import urllib.error
import urllib.request

API = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

REF_SHEETS = {
    "Paul": "Character reference sheet of ONE character, full body, front view, standing, plain light background: {desc}",
    "The guard": "Character reference sheet of ONE character, full body, front view, standing, plain light background: {desc}",
    "The room": "Empty establishing view of the location, no people: {desc}",
}


def call(model, parts, aspect, retries=4):
    body = {"contents": [{"role": "user", "parts": parts}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": aspect}}}
    req = urllib.request.Request(API.format(model=model), data=json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json",
                                          "x-goog-api-key": os.environ.get("GEMINI_API_KEY", "proxy-injected")})
    for n in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                data = json.load(r)
            for p in data.get("candidates", [{}])[0].get("content", {}).get("parts", []):
                inline = p.get("inlineData") or p.get("inline_data")
                if inline:
                    return base64.b64decode(inline["data"])
            reason = data.get("candidates", [{}])[0].get("finishReason") or data.get("promptFeedback")
            raise RuntimeError(f"no image returned ({reason})")
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:300]
            if e.code in (429, 500, 503) and n + 1 < retries:
                time.sleep(10 * (n + 1))
                continue
            raise RuntimeError(f"HTTP {e.code}: {msg}")


def img_part(path):
    mime = "image/png" if path.endswith(".png") else "image/jpeg"
    return {"inline_data": {"mime_type": mime, "data": base64.b64encode(open(path, "rb").read()).decode()}}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--model", default="gemini-2.5-flash-image")
    ap.add_argument("--only", nargs="*", default=[])
    ap.add_argument("--redo", action="store_true")
    a = ap.parse_args()

    pr = json.load(open(a.project))
    style = pr["style"]
    chars = pr.get("characters", {})
    os.makedirs(os.path.join(a.out, "_refs"), exist_ok=True)

    refs = {}
    for name, tmpl in REF_SHEETS.items():
        if name not in chars:
            continue
        path = os.path.join(a.out, "_refs", name.lower().replace(" ", "_") + ".png")
        if not os.path.exists(path):
            print(f"reference: {name}", flush=True)
            open(path, "wb").write(call(a.model, [{"text": f"{style} {tmpl.format(desc=chars[name])}"}], "3:4"))
        refs[name] = path

    golden = chars.get("Golden armour", "")
    failed = []
    for sh in pr["shots"]:
        if a.only and sh["id"] not in a.only:
            continue
        path = os.path.join(a.out, sh["id"] + ".png")
        if os.path.exists(path) and not a.redo:
            continue
        text = sh["prompt"]
        use = [n for n in ("Paul", "The guard") if n in refs and (n.split()[-1].lower() in text.lower()
               or (n == "The guard" and ("soldier" in text.lower() or "guard" in text.lower())))]
        indoor = not any(k in text.lower() for k in ("sky over", "rooftops and out", "across a dark sea", "through a small window over"))
        if indoor and "The room" in refs:
            use.append("The room")
        parts = [img_part(refs[n]) for n in use]
        guide = "; ".join(f"reference image {i + 1} shows {n.lower()}" for i, n in enumerate(use))
        prompt = (f"{style} {text} "
                  + (f"Keep the characters and setting exactly as in the reference images ({guide}). " if use else "")
                  + ("Golden armour pieces are " + golden + " " if "golden" in text.lower() else "")
                  + "Vertical 9:16 picture. No text, letters or captions anywhere in the image.")
        parts.append({"text": prompt})
        print(f"shot {sh['id']} (refs: {', '.join(use) or 'none'})", flush=True)
        try:
            open(path, "wb").write(call(a.model, parts, "9:16"))
        except Exception as e:  # keep going; report at the end
            print(f"  failed: {e}", flush=True)
            failed.append(sh["id"])
    if failed:
        print("FAILED:", " ".join(failed))
        sys.exit(1)
    print("done")


if __name__ == "__main__":
    main()
