# The Life of Jesus from Luke: video build

Narration voice: Gemini TTS, **Charon**. Pictures: Gemini image model, 9:16.

- `narration.json`: the script for each part, read word for word from the series doc.
- `prompts/<part>.md`: each picture prompt, with the style line and character looks put in front.

Build one part (needs a working `GEMINI_API_KEY`):

```
python3 scripts/tts.py trailer
python3 scripts/images.py trailer
python3 scripts/build.py trailer "Before Bethlehem, there were promises."
python3 scripts/tts.py part01
python3 scripts/images.py part01
python3 scripts/build.py part01 "The first promise of a Saviour came in a garden."
```

Output: `out/<part>/<part>.mp4`, 1080x1920, with the opening text on screen for the first 3 seconds.
