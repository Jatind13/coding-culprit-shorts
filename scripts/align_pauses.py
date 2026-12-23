# Better fallback word timing (sandbox only, Whisper blocked): split each line's audio at silent gaps, match the gaps to
# punctuation (clauses), then spread each clause's words by letter count. Writes data/words.json.
import json, sys, wave, numpy as np, re
d = sys.argv[1]
L = json.load(open(f'{d}/data/lines.json'))
w = wave.open(f'{d}/data/narration.wav'); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32); 
if w.getnchannels() == 2: a = a[::2]
hop = int(sr * 0.01); env = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2)) for i in range(0, len(a) - hop, hop)])
thr = max(env.max() * 0.03, 60)
out = []
for ln in L['lines']:
    s0, s1 = int(ln['start'] * 100), int(ln['end'] * 100); e = env[s0:s1] > thr
    runs = []; i = 0
    while i < len(e):
        if e[i]:
            j = i
            while j < len(e) and e[j]: j += 1
            runs.append([i, j]); i = j
        else: i += 1
    merged = []                                                     # merge gaps shorter than 90 ms (inside words)
    for r in runs:
        if merged and r[0] - merged[-1][1] < 9: merged[-1][1] = r[1]
        else: merged.append(r)
    clauses = [c.strip() for c in re.split(r'(?<=[.,?!:;])\s+', ln['text']) if c.strip()]
    gaps = sorted(range(len(merged) - 1), key=lambda k: -(merged[k + 1][0] - merged[k][1]))[:len(clauses) - 1]
    cuts = sorted(gaps); segs = []; st = 0
    for k in cuts: segs.append((merged[st][0], merged[k][1])); st = k + 1
    segs.append((merged[st][0], merged[-1][1]))
    if len(segs) != len(clauses): segs = [(merged[0][0], merged[-1][1])]; clauses = [ln['text']]
    for (a0, a1), cl in zip(segs, clauses):
        ws = cl.split(); wts = [max(2, len(re.sub(r'[^A-Za-z0-9]', '', x))) + 1.5 for x in ws]; tot = sum(wts); t = a0
        for x, wt in zip(ws, wts):
            dur = (a1 - a0) * wt / tot
            out.append({'w': x, 'line': ln['i'], 's': round(ln['start'] + t / 100, 3), 'e': round(ln['start'] + (t + dur) / 100, 3)}); t += dur
json.dump(out, open(f'{d}/data/words.json', 'w'))
print(f'{len(out)} words aligned to pauses')
