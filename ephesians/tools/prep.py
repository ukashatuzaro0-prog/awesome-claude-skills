"""prep.py <dir> <config.json> <name>: slow lines to 95%, transcribe words, lay out timeline, mix voice.
config: {"lines":[{"i":0,"text":"display text with *gold*","gap":0.5}, ...]}"""
import sys, json, subprocess, os, numpy as np
d, cfg, name = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3]
from faster_whisper import WhisperModel
m = WhisperModel('small.en', device='cpu', compute_type='int8')
dur = lambda f: float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
t = 0.05; segs = []; ins = []; flt = []
for k, L in enumerate(cfg['lines']):
    i = L['i']; line = f'{d}/line_{i:02d}.wav'
    if not os.path.exists(line):
        subprocess.run(['ffmpeg','-v','error','-y','-i',f'{d}/raw_{i:02d}.wav','-af','silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,rubberband=tempo=0.95:pitchq=quality','-ar','48000',line],check=True)
    a = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',line,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout,np.int16).astype(np.float32)/32768
    ws = [(w.word.strip(), w.start) for s in m.transcribe(a, word_timestamps=True)[0] for w in s.words]
    t += L.get('gap', 0.5); n = dur(line); toks = L['text'].split()
    print(k, ' '.join(w for w, _ in ws), flush=True)
    times = [round(t + s, 3) for _, s in ws] if len(ws) == len(toks) else None
    if times is None: print('  word count mismatch', len(ws), len(toks))
    segs.append(dict(text=L['text'], start=round(t, 3), end=round(t + n, 3), words=times, heard=' '.join(w for w, _ in ws)))
    ins += ['-i', line]; flt.append(f'[{k}]adelay={int(t*1000)}:all=1[a{k}]'); t += n
flt.append(''.join(f'[a{k}]' for k in range(len(segs))) + f'amix=inputs={len(segs)}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[o]')
subprocess.run(['ffmpeg','-v','error','-y',*ins,'-filter_complex',';'.join(flt),'-map','[o]','-ar','48000','-ac','2',f'{d}/{name}_voice.wav'],check=True)
json.dump(dict(segs=segs, total=round(t, 3)), open(f'{d}/{name}_timeline.json','w'), indent=1)
print('total', round(t, 2))
