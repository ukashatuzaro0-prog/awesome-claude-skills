# Saved by Grace: series look (used for every part)

- Style: cute chibi cartoon, big round head, small body, soft warm storybook colours, warm lamplight, Bible-times Middle East.
- **You (viewer)**: young Middle Eastern man, olive-tan skin, round face, big brown eyes, short black curly hair,
  clean-shaven, **mustard-yellow tunic**, brown sandals. (Changed from the plan's Nigerian man so he fits the story.)
- Paul: the chibi Paul from the Ephesians series (chain on right wrist); reuse those pictures where they fit.
- James: light-brown skin, long narrow face, black hair tied back, short square black beard, forest-green tunic, scroll.
- Captions: "karaoke" (spoken word gold, rest white, dark band). Big opening question at the top (hook y 0.15).
- Narration: voice A (scripts/narrate.py). Corner tag in "ref": "Part N of 8 · Saved by Grace".

## Same face every time
"You" is one master picture (images/01.jpg). For other scenes, make the background with no people
(add "no people" to gen_prompt), cut "You" out of 01 with rembg (isnet-anime) and paste him in with a soft
shadow, big enough to read (about 0.4-0.55 of the height). Never ask the model to draw him again.

## Top of the frame
- tag: a readable pill at y 0.115, below TikTok's top bar ("TRAILER · SAVED BY GRACE", "PART 1 OF 8 · SAVED BY GRACE").
- hook at y 0.27, only while its words are spoken (captions are hidden while it shows).
- Name tags sit under the person they name (label_x, label_y).

## Paul
images/paul.jpg: Paul in a dim stone cell by amber lamplight (no glasses: use the negative prompt
"glasses, spectacles" with guidance 2, 4 steps). The chain is drawn by paul_fix.py on his RIGHT wrist and runs
to an iron ring on the desk, all inside the frame. Close-ups crop this same picture (zoom/focus).

## Variety
Use each background at most twice, never back to back. The street is only the opening and the loop ending.
comp2.py puts the "You" cut-out into the room and cross scenes.
