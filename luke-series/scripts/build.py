"""Put pictures + narration into a 1080x1920 video. Each picture gets an equal share of the
narration with a slow zoom; opening text sits on screen for the first 3 seconds.
Usage: python3 build.py trailer "Before Bethlehem, there were promises." """
import glob, os, subprocess, sys, textwrap
part, opening = sys.argv[1], sys.argv[2]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = f"{root}/out/{part}"
imgs = sorted(glob.glob(f"{d}/img/*.png"))
dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{d}/voice.wav"]))
total = dur + 1.0                       # one second of tail after the last word
each = total / len(imgs)
fps = 30
font = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
open(f"{d}/opening.txt", "w").write(textwrap.fill(opening, 22))
inputs, chains = [], []
for i, im in enumerate(imgs):
    inputs += ["-loop", "1", "-t", f"{each:.3f}", "-i", im]
    frames = int(each * fps) + 1
    zin = i % 2 == 0                    # alternate zoom in / zoom out
    z = "min(1+0.0009*on,1.12)" if zin else "max(1.12-0.0009*on,1)"
    chains.append(f"[{i}:v]scale=2160:3840:force_original_aspect_ratio=increase,crop=2160:3840,"
                  f"zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s=1080x1920:fps={fps},"
                  f"trim=duration={each:.3f},setsar=1[v{i}]")
concat = "".join(f"[v{i}]" for i in range(len(imgs))) + f"concat=n={len(imgs)}:v=1:a=0[vc]"
text = (f"[vc]drawtext=fontfile={font}:textfile='{d}/opening.txt':fontsize=78:fontcolor=white:"
        f"borderw=6:bordercolor=black@0.8:line_spacing=14:text_align=C:x=(w-text_w)/2:y=h*0.12:enable='lt(t,3)'[v]")
fc = ";".join(chains + [concat, text])
out = f"{d}/{part}.mp4"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-i", f"{d}/voice.wav", "-filter_complex", fc,
                "-map", "[v]", "-map", f"{len(imgs)}:a", "-af", "apad", "-t", f"{total:.3f}",
                "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "20",
                "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], check=True)
print("saved", out, f"{total:.1f}s")
