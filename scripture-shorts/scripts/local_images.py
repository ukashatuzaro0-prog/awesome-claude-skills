#!/usr/bin/env python3
"""Make realistic pictures here, free and offline, with SDXL-Turbo on the CPU (about 10 s each).

Usage: python local_images.py shots.json OUTDIR [seeds e.g. 11,22] [only e.g. 05,09]
Writes OUTDIR/<id>_<seed>.png at 576x1024 for each shot (uses "gen_prompt" if set, else "prompt").
Pick the best of each, then enlarge to 1080x1920 into the project images folder.
Needs: pip install torch diffusers transformers accelerate
"""
import torch, json, sys, re, os
from diffusers import AutoPipelineForText2Image
proj=json.load(open(sys.argv[1])); out=sys.argv[2]; os.makedirs(out,exist_ok=True)
seeds=[int(s) for s in sys.argv[3].split(',')] if len(sys.argv)>3 else [11,22]
only=sys.argv[4].split(',') if len(sys.argv)>4 else None
torch.set_num_threads(4)
pipe = AutoPipelineForText2Image.from_pretrained("stabilityai/sdxl-turbo", torch_dtype=torch.bfloat16, variant="fp16")
CH={"Daniel's older father, a grey-bearded Black man in a cardigan":"an older Black man with a grey beard in a brown cardigan",
    "his father":"the older grey-bearded man","his mother":"his mother, a Black woman in her fifties",
    "Daniel":"a young Black man with a short fade haircut and short beard in an olive-green t-shirt"}
STYLE=os.environ.get("GEN_STYLE", ", photorealistic cinematic film still, 35mm lens, natural skin texture, soft film grain, shallow depth of field, vertical composition")
for sh in proj["shots"]:
    if only and sh["id"] not in only: continue
    p=sh.get("gen_prompt") or sh["prompt"]
    for k,v in CH.items(): p=p.replace(k,v,1); p=p.replace(k,"he") if k=="Daniel" else p
    p=p+STYLE
    for s in seeds:
        im=pipe(prompt=p, negative_prompt=None, num_inference_steps=3, guidance_scale=0.0, width=576, height=1024,
                generator=torch.Generator().manual_seed(s)).images[0]
        im.save(f"{out}/{sh['id']}_{s}.png"); print(sh["id"], s, flush=True)
