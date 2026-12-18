"""prep.py <dir> <config.json> <name>
Slows each raw line (tempo, pitch kept), adds pauses inside lines before chosen words, transcribes word times,
lays the lines out with gaps, mixes the voice.
config: {"tempo":0.88, "lines":[{"i":0,"text":"display *gold*","gap":0.5,"pauses":[[token_index, seconds]]}, ...]}"""
import sys, json, subprocess, numpy as np
d, cfg, name = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3]
from faster_whisper import WhisperModel
m = WhisperModel('small.en', device='cpu', compute_type='int8')
SR = 48000
def load(f):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout,np.int16).astype(np.float32)/32768
def words(a):
    a16 = a[::3]  # 48k -> 16k
    return [(w.word.strip(), w.start, w.end) for s in m.transcribe(a16, word_timestamps=True)[0] for w in s.words]
tempo = cfg.get('tempo', 0.95); t = 0.05; segs = []; track = np.zeros(SR * 120, np.float32)
for L in cfg['lines']:
    i = L['i']; tmp = f'{d}/slow_{i:02d}.wav'
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{d}/raw_{i:02d}.wav','-af',
        f'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,rubberband=tempo={tempo}:pitchq=quality',
        '-ar',str(SR),'-ac','1',tmp],check=True)
    a = load(tmp); ws = words(a); toks = L['text'].split()
    if len(ws) == len(toks) - 1 and ws and ws[0][1] > 0.25:   # first word missed by the transcriber: it starts the clip
        ws = [(toks[0], 0.0, ws[0][1] - 0.02)] + ws
    if len(ws) != len(toks): print('  word count mismatch', i, len(ws), len(toks), [w for w, _, _ in ws])
    times = [s for _, s, _ in ws]
    for k, dur in sorted(L.get('pauses', []), reverse=True):   # insert silence before token k
        cut = int(SR * (ws[k-1][2] + ws[k][1]) / 2)
        a = np.concatenate([a[:cut], np.zeros(int(SR * dur), np.float32), a[cut:]])
        times = [x + (dur if j >= k else 0) for j, x in enumerate(times)]
    t += L.get('gap', 0.5); n = len(a) / SR
    print(i, ' '.join(w for w, _, _ in ws), f'({n:.2f}s)', flush=True)
    s0 = int(t * SR); track[s0:s0 + len(a)] += a
    segs.append(dict(text=L['text'], start=round(t, 3), end=round(t + n, 3),
                     words=[round(t + x, 3) for x in times] if len(ws) == len(toks) else None))
    t += n
track = track[:int((t + 0.2) * SR)]
raw = f'{d}/{name}_raw.wav'
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ac','2',raw],input=track.tobytes(),check=True)
# two-pass loudness to -14 LUFS
st = subprocess.run(['ffmpeg','-i',raw,'-af','loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr
j = json.loads(st[st.rindex('{'):st.rindex('}')+1])
subprocess.run(['ffmpeg','-v','error','-y','-i',raw,'-af',
    f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true",
    '-ar',str(SR),f'{d}/{name}_voice.wav'],check=True)
json.dump(dict(segs=segs, total=round(t, 3)), open(f'{d}/{name}_timeline.json','w'), indent=1)
print('total', round(t, 2))
