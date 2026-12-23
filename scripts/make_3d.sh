#!/bin/bash
# 3D path of make_short.sh: topics/3d/<ID>/ (Blueprint 3D, engine3d) or topics/story/<ID>/ (Story 3D, engine-story; ENGINE/TOPICS set by make_short.sh) → out/<ID>/ (MP4 + cover + review sheet + post text)
# GPU=1 renders with the machine's graphics card (a self-hosted runner / your own computer); without it the 3D runs on
# the CPU (SwiftShader), about 1.5-2 s a frame on a free GitHub runner: ~40-50 min for a 50 s Short.
# FPS=6 makes a fast low-frame-rate test render (pipeline check only, not for posting).
set -e
ID="$1"; HERE="$(cd "$(dirname "$0")/.." && pwd)"; T="$HERE/topics/${TOPICS:-3d}/$ID"; B="$HERE/build/$ID"; OUT="$HERE/out/$ID"
PY="${PYTHON:-python3}"
[ -z "$GPU" ] && export SOFTWARE_GL=1
export QS="${QS:-&res=0.75}"
mkdir -p "$OUT"; rm -rf "$B"; cp -r "$HERE/${ENGINE:-engine3d}" "$B"; cp "$T/script.json" "$B/script.json"; cp "$T/shots.js" "$B/src/shots.js"; mkdir -p "$B/data" "$B/review"
cd "$B"
$PY "$HERE/scripts/voice.py" . | tail -1
$PY "$HERE/scripts/words.py" . | tail -1
DUR=$($PY -c "import json;print(json.load(open('data/lines.json'))['duration'])")
$PY -c "d=$DUR; print(f'narration {d:.1f} s'); assert d<=57.6, f'GATE FAILED: narration {d:.1f} s is too long for a Short (max 57.6)'"
# scene check at low resolution (it draws every 0.25 s): catches script errors, missing words, crashes
QS="&res=0.3" node tools/capture.mjs check > review/check.txt 2>&1 || true
grep "^renderer" review/check.txt || true
grep -q "CHECK OK" review/check.txt || { echo "GATE FAILED: scene check"; grep -E "ERROR|EXCEPTION|boot" review/check.txt | sort -u | head -20; exit 4; }
node tools/capture.mjs cues | tail -1
$PY tools/mix.py . | tail -1
node tools/capture.mjs sheet review/all.jpg 1 10 | tail -1
START=$(date +%s)
node tools/capture.mjs video "$OUT/$ID.mp4" 2>&1 | tr "\r" "\n" | tail -40
echo "render took $(( ($(date +%s) - START) / 60 )) min"
CT=$($PY -c "import json;L=json.load(open('data/lines.json'))['lines'];print(round(L[0]['start']+1.0,2))")
node tools/capture.mjs frames review/cover "$CT" | tail -1; cp review/cover/*.jpg "$OUT/$ID-cover.jpg"; cp review/all.jpg "$OUT/$ID-review-sheet.jpg"; cp script.json "$OUT/$ID-script.json"; $PY "$HERE/scripts/post.py" "$ID" "$OUT/$ID-post.txt"
$PY - <<PY2
import subprocess,re
o="$OUT/$ID.mp4"
d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',o]).decode())
v=subprocess.run(['ffmpeg','-hide_banner','-i',o,'-af','volumedetect','-vn','-f','null','-'],capture_output=True,text=True).stderr
m=float(re.search(r'mean_volume: (-?[\d.]+)',v).group(1))
print(f"video {d:.1f} s, mean volume {m} dB")
assert d<=59.0, f"GATE FAILED: {d:.1f} s too long"
assert -30<=m<=-10, f"GATE FAILED: mean volume {m} dB"
PY2
echo "DONE $OUT"
