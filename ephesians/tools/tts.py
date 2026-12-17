import sys, torch, torchaudio
from chatterbox.tts import ChatterboxTTS, Conditionals
voice, lines_file, outp = sys.argv[1:4]
m = ChatterboxTTS.from_pretrained(device="cpu")
m.conds = Conditionals.load(voice, map_location="cpu")
lines = [l.strip() for l in open(lines_file) if l.strip()]
for i, text in enumerate(lines):
    torch.manual_seed(int(__import__("os").environ.get("SEED", 7)))
    wav = m.generate(text, exaggeration=0.5, cfg_weight=0.5)
    torchaudio.save(f"{outp}_{i:02d}.wav", wav, m.sr); print(i, text, flush=True)
