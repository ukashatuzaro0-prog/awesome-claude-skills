#!/usr/bin/env python3
"""Transcribe an audio file into word-level timestamps (JSON) with faster-whisper.

Usage:
    python transcribe.py INPUT_AUDIO OUTPUT.json [--model base.en]

Output: {"source": ..., "words": [{"w": "Paul,", "s": 0.52, "e": 0.91}, ...]}
"""
import argparse
import json
import os
import subprocess
import sys

import numpy as np


def load_audio(path, sr=16000):
    """Decode any audio/video file to mono float32 PCM via ffmpeg."""
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"]
    raw = subprocess.run(cmd, check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("out")
    ap.add_argument("--model", default="base.en", help="tiny.en | base.en | small.en | medium.en")
    args = ap.parse_args()

    os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
    from faster_whisper import WhisperModel

    model = WhisperModel(args.model, compute_type="int8")
    audio = load_audio(args.audio)
    segments, info = model.transcribe(audio, word_timestamps=True, vad_filter=True)
    words = []
    for seg in segments:
        for w in seg.words or []:
            words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})
        print(f"\r{seg.end / info.duration * 100:5.1f}%", end="", file=sys.stderr, flush=True)
    print(file=sys.stderr)
    with open(args.out, "w") as f:
        json.dump({"source": os.path.basename(args.audio), "duration": info.duration, "words": words}, f)
    print(f"{len(words)} words -> {args.out}")


if __name__ == "__main__":
    main()
