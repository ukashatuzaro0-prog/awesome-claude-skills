#!/usr/bin/env bash
# Cut a vertical 1080x1920 short (max 60 s) from a landscape or vertical video.
# Usage: make_short.sh INPUT OUTPUT [--start SECONDS] [--duration SECONDS] [--mode blur|crop]
set -euo pipefail

usage() { echo "Usage: $0 INPUT OUTPUT [--start S] [--duration S] [--mode blur|crop]" >&2; exit 1; }
[ $# -ge 2 ] || usage
in=$1 out=$2; shift 2
start=0 duration=45 mode=blur
while [ $# -gt 0 ]; do
  case $1 in
    --start) start=$2; shift 2 ;;
    --duration) duration=$2; shift 2 ;;
    --mode) mode=$2; shift 2 ;;
    *) usage ;;
  esac
done

command -v ffmpeg >/dev/null || { echo "ffmpeg not found" >&2; exit 1; }
[ -f "$in" ] || { echo "Input not found: $in" >&2; exit 1; }
awk -v d="$duration" 'BEGIN{exit !(d>0 && d<=60)}' || { echo "Duration must be 1-60 seconds" >&2; exit 1; }

case $mode in
  crop)
    vf="scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1" ;;
  blur)
    vf="split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20:2[bg];[b]scale=1080:1920:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1" ;;
  *) echo "Mode must be blur or crop" >&2; exit 1 ;;
esac

ffmpeg -hide_banner -loglevel error -y -ss "$start" -i "$in" -t "$duration" \
  -filter_complex "[0:v]${vf}[v]" -map "[v]" -map 0:a? \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 128k -ar 44100 -movflags +faststart "$out"

echo "Wrote $out"
