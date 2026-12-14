"""Make pictures with Gemini image model from prompts/<part>.json. Usage: python3 images.py trailer"""
import base64, json, os, sys, urllib.request
part = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(f"{root}/out/{part}/img", exist_ok=True)
for item in json.load(open(f"{root}/prompts/{part}.json")):
    path = f"{root}/out/{part}/img/{item['n']:02d}.png"
    if os.path.exists(path): continue
    body = {"contents": [{"parts": [{"text": item["prompt"]}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "9:16"}}}
    req = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent",
        data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": os.environ["GEMINI_API_KEY"]})
    data = json.load(urllib.request.urlopen(req, timeout=300))
    img = next(p["inlineData"]["data"] for p in data["candidates"][0]["content"]["parts"] if "inlineData" in p)
    open(path, "wb").write(base64.b64decode(img)); print("saved", path)
