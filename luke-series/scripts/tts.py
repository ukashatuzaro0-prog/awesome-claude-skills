"""Make narration with Gemini TTS (voice from narration.json, Charon). Usage: python3 tts.py trailer"""
import base64, json, os, subprocess, sys, urllib.request
part = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = json.load(open(f"{root}/narration.json"))
os.makedirs(f"{root}/out/{part}", exist_ok=True)
body = {"contents": [{"parts": [{"text": "Read this warmly and clearly, like a storyteller, at a steady pace: " + cfg[part]}]}],
        "generationConfig": {"responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": cfg["voice"]}}}}}
req = urllib.request.Request(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro-preview-tts:generateContent",
    data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": os.environ["GEMINI_API_KEY"]})
data = json.load(urllib.request.urlopen(req, timeout=300))
pcm = base64.b64decode(data["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
raw = f"{root}/out/{part}/voice.pcm"
open(raw, "wb").write(pcm)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", raw, f"{root}/out/{part}/voice.wav"], check=True)
os.remove(raw)
print("saved", f"{root}/out/{part}/voice.wav")
