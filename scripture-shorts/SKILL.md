---
name: scripture-shorts
description: Turn narrated Bible audio (MP3/MP4 of a book or chapter) into vertical 9:16 short videos for TikTok, Reels and YouTube Shorts, with the verse reference at the top and big glowing words that appear in sync with the narration over an atmospheric background. Use when the user wants scripture/verse videos, "Bible shorts", kinetic text from a sermon or reading, or to make clips from audio Bible files (including files in a Google Drive folder).
---

# Scripture Shorts

Makes a 1080×1920 video from a passage of narrated scripture:
- the reference (e.g. *Ephesians 6:10-18*) at the top
- the spoken words in large uppercase type with a glow, one short phrase (1–4 words) at a time. Each phrase appears whole the moment it starts being spoken and stays fully bright until the next replaces it. Small linking words ("the", "of") are drawn smaller and never get a screen to themselves
- a background that changes every 5–8 seconds (at sentence breaks) with a visible zoom and pan: built-in scenes (cross on a hill, three crosses, light rays, starfield, close cross) or the user's own images, with drifting embers
- object silhouettes when they are named: armour, belt, breastplate, feet, shield, helmet, sword (`ICON_WORDS` in `render.py`)
- audio cut from the source, faded, normalised to −14 LUFS (the level TikTok, Reels and Shorts expect)

## Requirements

```bash
pip install faster-whisper pillow numpy   # ffmpeg must be on PATH
```
Fonts: Inter Display Black and Liberation Serif (paths at the top of `scripts/render.py`; change them if they're missing).
Set `HF_HUB_DISABLE_XET=1` if the Whisper model download fails behind a proxy.

## Workflow

1. **Get the audio.** For a link-shared Google Drive file:
   `curl -L -o book.mp3 "https://drive.usercontent.google.com/download?id=FILE_ID&export=download&confirm=t"`
   (List the folder's file IDs with the Google Drive connector.)

2. **Transcribe once per book** to word timestamps (re-use the JSON for every clip from that book):
   ```bash
   python scripts/transcribe.py book.mp3 book.json --model small.en
   ```
   `base.en` is about 4× faster; `small.en` mishears fewer words. A 20-minute book takes ~3 minutes on 4 CPU cores with `base.en`.

3. **Pick a passage** of about 30–40 seconds (most TikTok viewers decide within 6–10 seconds; longer passages go in parts): one thought, ideally a well-known passage. Find the exact first and last words in the JSON (the transcript can differ slightly from the printed Bible: missing commas, "armor" vs "armour").

4. **Proof-read the passage text** printed from the JSON against the Bible translation being read. Every misheard word must be corrected with `--fix`, because it will be on screen in huge letters.

5. **Render:**
   ```bash
   python scripts/render.py --audio book.mp3 --words book.json \
     --start "Finally be strong" --end "done everything to stand" \
     --ref "Ephesians 6:10-13" --part "PART 1" --outro "FOLLOW FOR|PART 2" \
     --theme ember --handle "@yourname" --out ephesians-6-10-13.mp4
   ```
   - `--theme ember|dawn|night`: crimson, gold or blue glow
   - `--bg a.jpg b.jpg`: the user's own background images (cover-cropped, darkened, slow zoom, crossfaded)
   - `--part "PART 1"`: small label under the reference; `--outro "FOLLOW FOR|PART 2"`: end text (`|` = new line)
   - `--fix redness=readiness`: correct misheard words
   - `--no-icons`: no object silhouettes
   - `--crf 23`: file size (higher = smaller). For a ~2 MB copy to send: `ffmpeg -i in.mp4 -vf scale=720:1280 -crf 27 -c:a copy small.mp4`
   - `--preview 10`: render just the first 10 seconds while adjusting the look
   Rendering takes about 1 second per second of video.

6. **Check it:** pull a contact sheet (`ffmpeg -i out.mp4 -vf "fps=1/6,scale=270:-1,tile=6x2" -frames:v 1 sheet.png`), then look at it for misspelled words and for text overlapping anything.

## Story videos with your own pictures (assemble.py)

For an illustrated story (e.g. chibi Paul chained to a Roman guard), write a project file like
`projects/ephesians-6-10-20/shots.json`. Each shot starts on a phrase of the narration (`at`), so cuts stay
in sync with the voice. A shot can also set `motion` (push, zoom_in, zoom_out, pan_left, pan_right, tilt_up, static),
a gold `label` ("BELT OF TRUTH"), small extra `text`, `dissolve`, and `fx` on a word (flash, shake, glow, sparkle, flicker).

```bash
# 1. timed picture list (times, words heard, prompts) for whoever makes the pictures
python scripts/assemble.py --project shots.json --audio book.mp3 --words book.json --shotlist SHOTLIST.md
# 2. timing preview now (missing pictures become numbered placeholder cards), final video later
python scripts/assemble.py --project shots.json --audio book.mp3 --words book.json --images pictures/ --out video.mp4
```
Pictures are 1080×1920, named by shot id (`13a.png`). Captions sit in the top third over a dark fade; labels sit at 70% height,
clear of TikTok's buttons. Keep shots to 0.9 seconds or longer: move an `at` phrase to a natural pause if one is shorter.
Passages follow the Bible's own section breaks, whatever the length; no "follow for part 2" prompts in this series.

**Moving clips.** A clip such as `07.mp4` beside `07.png` (made from the picture in the Gemini app, or with Veo) takes the
picture's place. A clip shared by several shots plays on through all of them. A clip that runs short plays slower, down to
half speed, and then holds its last frame. Its sound is dropped. Give a picture shot a `clip` prompt and the picture list
gets a "Moving clips" section. A shot can also name a `standin` (`{"image": "19", "zoom": 1.6, "focus": [x, y]}`) to borrow
another picture until its own exists.

**Closing card (`outro`).** Add an `outro` block to the project and the ending changes:
1. The last picture slowly fades away over `fade` seconds (at least 5), with the title card glowing over it.
2. The closing card follows, on a dark warm background with drifting gold dust. In order, it shows:
   - the channel logo (`assets/logo.jpg`, its dark background is keyed out)
   - one verse from the passage and its reference
   - a short line pointing to Jesus
   - Follow · Share · Save icons, with a small line under them
3. A soft chord bed fades in under the ending so it is never silent. Turn it off with `"music": false`.

```json
"outro": {"fade": 5.5, "hold": 9.0, "logo": "../../assets/logo.jpg",
  "verse": "Be strong in the Lord and in his mighty power.", "verse_ref": "Ephesians 6:10",
  "message": "Our strength is not our own. Jesus has already won the victory. Put your trust in Him today.",
  "cta": ["Follow", "Share", "Save"], "cta_small": "for more of God's Word, scroll by scroll"}
```
Pick a verse heard in the video, and keep the message to about three short lines.

## Made here, with nothing from the user

- **Narration (series voice "A")**: `scripts/narrate.py --text "..." --out passage.mp3` reads any text with the
  free Piper voice en_US-ryan-high (clear, steady American man), slowed slightly with a light room echo, and writes
  passage.json word timings for assemble.py. Use it for passages or messages that are not in the audio Bible.
  Never imitate a real narrator's voice; a user's own voice only from their own recording and with their OK.
- **Realistic pictures**: `scripts/local_images.py shots.json OUTDIR 11,22` makes each shot's picture with
  SDXL-Turbo on the CPU (about 10 s each, no key). Make 2-3 seeds per shot, look at a contact sheet, remake
  misses with a short `gen_prompt`, then enlarge the picks to 1080x1920. Faces vary a little between shots.
- **Drawn styles**: `scripts/scenes.py` (paper-cut or stained glass) draws every shot from a `scene` block.
- **Big opening**: project `hook` {"text": "LIVE BY|THE SPIRIT", "sub": "Galatians 5:16", "dur": 3, "y": 0.66}.

## Rights and originality (tell the user)
- Modern translations are copyrighted (NIV: Biblica; ESV: Crossway; NLT: Tyndale). Their permission terms usually allow short quotations but not complete books, and a narrator's recording has its own copyright. The KJV, WEB and BSB translations are free to use.
- Use your own images, AI images you generated, or public-domain paintings. Don't use thumbnails or footage from other channels, and don't copy another creator's watermark or exact look.

## Passage ideas
Romans 8:28-39 · Romans 12:1-2 · Galatians 5:22-26 · Ephesians 2:8-10 · Ephesians 6:10-18 · Philippians 4:4-9 · 1 Thessalonians 5:16-24 · 2 Peter 1:3-8
