import sys, json, torch
from diffusers import AutoPipelineForText2Image
torch.set_num_threads(4)
jobs = json.load(open(sys.argv[1])); outdir = sys.argv[2]
p = AutoPipelineForText2Image.from_pretrained("stabilityai/sdxl-turbo", torch_dtype=torch.float32)
p.set_progress_bar_config(disable=True)
for name, prompt, seeds in jobs:
    for s in seeds:
        im = p(prompt=prompt, num_inference_steps=4, guidance_scale=0.0, width=576, height=1024,
               generator=torch.Generator().manual_seed(s)).images[0]
        im.save(f"{outdir}/{name}_{s}.png"); print(name, s, flush=True)
