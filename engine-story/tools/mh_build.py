#!/usr/bin/env python3
"""Build a Story 3D character from MakeHuman's CC0 base human (github.com/makehumancommunity/makehuman, CC0 assets).

  python3 mh_build.py <makehuman/data dir> <out dir> <name> --sex f|m --race caucasian|african|asian [--muscle 0.5 --weight 0.5]

Writes <out>/<name>.json (bones, groups, sizes) + <name>.bin (float32/uint16 arrays):
  body + helpers (teeth, tongue, eyelashes, tights, hair cap) as one skinned mesh, 4 bone weights per vertex,
  sparse morph targets for the face expression units, and the two eyes (MakeHuman high-poly eyes, fitted by mhclo).
Units are metres, +y up, +z forward (MakeHuman's decimetres x 0.1).
"""
import json, sys, os, argparse, numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('data'); ap.add_argument('out'); ap.add_argument('name')
ap.add_argument('--sex', default='m'); ap.add_argument('--race', default='caucasian')
ap.add_argument('--muscle', type=float, default=0.5); ap.add_argument('--weight', type=float, default=0.5)
ap.add_argument('--prop', type=float, default=0.5)
ap.add_argument('--hair', default='short')
A = ap.parse_args()
D = A.data

# ---------- base mesh
V, VT, F, FT, FG = [], [], [], [], []
group = None
for ln in open(f'{D}/3dobjs/base.obj'):
    if ln.startswith('v '): V.append([float(x) for x in ln.split()[1:4]])
    elif ln.startswith('vt '): VT.append([float(x) for x in ln.split()[1:3]])
    elif ln.startswith('g '): group = ln.split()[1]
    elif ln.startswith('f '):
        idx = [p.split('/') for p in ln.split()[1:]]
        F.append([int(p[0]) - 1 for p in idx]); FT.append([int(p[1]) - 1 if len(p) > 1 and p[1] else 0 for p in idx]); FG.append(group)
V = np.array(V, np.float64); VT = np.array(VT, np.float64); NV = len(V)

def target(path, w=1.0):
    if w == 0 or not os.path.exists(path): return 0
    for ln in open(path):
        if ln[0] == '#' or not ln.strip(): continue
        a = ln.split(); V[int(a[0])] += w * np.array([float(a[1]), float(a[2]), float(a[3])])
    return 1

def sparse(path):
    I, Dl = [], []
    for ln in open(path):
        if ln[0] == '#' or not ln.strip(): continue
        a = ln.split(); I.append(int(a[0])); Dl.append([float(a[1]), float(a[2]), float(a[3])])
    return np.array(I, np.int64), np.array(Dl, np.float64)

# ---------- shape: MakeHuman macro blend (gender fixed, young adult, muscle/weight blended between targets)
sex = 'female' if A.sex == 'f' else 'male'
md = f'{D}/targets/macrodetails'
def lvl(v, names):  # 0..1 -> weights over min/average/max
    if v < 0.5: return {names[0]: 1 - v / 0.5, names[1]: v / 0.5}
    return {names[1]: 1 - (v - 0.5) / 0.5, names[2]: (v - 0.5) / 0.5}
mw = lvl(A.muscle, ['minmuscle', 'averagemuscle', 'maxmuscle']); ww = lvl(A.weight, ['minweight', 'averageweight', 'maxweight'])
n = 0
for m, a in mw.items():
    for w_, b in ww.items():
        n += target(f'{md}/universal-{sex}-young-{m}-{w_}.target', a * b)
n += target(f'{md}/{A.race}-{sex}-young.target', 1.0)
print(f'shape targets applied: {n}')

# ---------- skeleton (joint positions = mean of their vertex groups, after shaping)
sk = json.load(open(f'{D}/rigs/default.mhskel'))
J = {k: V[np.array(v)].mean(0) for k, v in sk['joints'].items()}
bones = []
order = []
def visit(name):
    if name in order: return
    p = sk['bones'][name]['parent']
    if p: visit(p)
    order.append(name)
for b in sk['bones']: visit(b)
bidx = {b: i for i, b in enumerate(order)}
for b in order:
    o = sk['bones'][b]
    bones.append({'name': b, 'parent': bidx[o['parent']] if o['parent'] else -1, 'head': (J[o['head']] * 0.1).round(5).tolist(), 'tail': (J[o['tail']] * 0.1).round(5).tolist()})

# ---------- skin weights (top 4 per vertex)
wj = json.load(open(f'{D}/rigs/default_weights.mhw'))['weights']
per = [[] for _ in range(NV)]
for b, lst in wj.items():
    if b not in bidx: continue
    for vi, w in lst: per[vi].append((w, bidx[b]))
SI = np.zeros((NV, 4), np.uint16); SW = np.zeros((NV, 4), np.float32)
for i, l in enumerate(per):
    l.sort(reverse=True); l = l[:4]; s = sum(w for w, _ in l) or 1
    for k, (w, bi) in enumerate(l): SI[i, k] = bi; SW[i, k] = w / s
    if not l: SI[i, 0] = bidx['root']; SW[i, 0] = 1

# ---------- faces by group (triangulated), kept groups only
KEEP = {'body': 'body', 'helper-upper-teeth': 'teeth', 'helper-lower-teeth': 'teeth', 'helper-tongue': 'tongue',
        'helper-l-eyelashes-1': 'lashes', 'helper-l-eyelashes-2': 'lashes', 'helper-r-eyelashes-1': 'lashes', 'helper-r-eyelashes-2': 'lashes',
        'helper-tights': 'tights', 'helper-hair': 'haircap'}
tris = {}
used = np.zeros(NV, bool); uvOf = np.zeros((NV, 2))
for f, ft, g in zip(F, FT, FG):
    k = KEEP.get(g)
    if not k: continue
    for a in range(1, len(f) - 1):
        tris.setdefault(k, []).append([f[0], f[a], f[a + 1]])
    for vi, ti in zip(f, ft): used[vi] = True; uvOf[vi] = VT[ti]
# compact vertex index
remap = -np.ones(NV, np.int64); remap[used] = np.arange(used.sum()); KV = int(used.sum())
groups = []; IDX = []
for k in ['body', 'teeth', 'tongue', 'lashes', 'tights', 'haircap']:
    t = remap[np.array(tris[k])].reshape(-1); groups.append({'name': k, 'start': len(IDX), 'count': len(t)}); IDX.extend(t.tolist())
# body-group membership per kept vertex (for vertex colours etc.)
gid = np.full(KV, -1, np.int8)
for gi, k in enumerate(['body', 'teeth', 'tongue', 'lashes', 'tights', 'haircap']):
    gid[np.unique(remap[np.array(tris[k])].reshape(-1))] = gi

# ---------- expression units as sparse morph targets (deltas), race specific
UNITS = ['mouth-open', 'mouth-corner-puller', 'mouth-depression', 'mouth-pursing', 'mouth-elevation', 'mouth-retraction', 'mouth-compression', 'mouth-protusion', 'mouth-upward-retraction', 'mouth-parling',
         'eyebrows-left-up', 'eyebrows-right-up', 'eyebrows-left-inner-up', 'eyebrows-right-inner-up', 'eyebrows-left-down', 'eyebrows-right-down', 'eyebrows-left-extern-up', 'eyebrows-right-extern-up',
         'eye-left-closure', 'eye-right-closure', 'eye-left-slit', 'eye-right-slit', 'eye-left-opened-up', 'eye-right-opened-up',
         'nose-left-elevation', 'nose-right-elevation', 'nose-compression', 'neck-platysma']
morphs = []
for u in UNITS:
    p = f'{D}/targets/expression/units/{A.race}/{u}.target'
    if not os.path.exists(p): continue
    I, Dl = sparse(p); keep = used[I]; I, Dl = remap[I[keep]], Dl[keep] * 0.1
    morphs.append((u, I.astype(np.uint32), Dl.astype(np.float32)))

# ---------- eyes from the high-poly proxy (mhclo fitting)
def mhclo(path):
    L = open(path).read().split('\n'); ref = []; sc = {}; inv = False; obj = None
    for ln in L:
        a = ln.split()
        if not a or a[0][0] == '#': continue
        if a[0] in ('x_scale', 'y_scale', 'z_scale'): sc[a[0][0]] = (int(a[1]), int(a[2]), float(a[3]))
        elif a[0] == 'obj_file': obj = a[1]
        elif a[0] == 'verts': inv = True
        elif inv and len(a) == 9: ref.append([int(a[0]), int(a[1]), int(a[2]), float(a[3]), float(a[4]), float(a[5]), float(a[6]), float(a[7]), float(a[8])])
        elif inv and len(a) == 1 and a[0].isdigit(): ref.append([int(a[0]), int(a[0]), int(a[0]), 1, 0, 0, 0, 0, 0])
    s = {k: abs(V[i][ 'xyz'.index(k)] - V[j]['xyz'.index(k)]) / r for k, (i, j, r) in sc.items()}
    P = []
    for r in ref:
        v = r[3] * V[r[0]] + r[4] * V[r[1]] + r[5] * V[r[2]]
        P.append(v + np.array([r[6] * s['x'], r[7] * s['y'], r[8] * s['z']]))
    pv, pt, pf, pft = [], [], [], []
    for ln in open(os.path.join(os.path.dirname(path), obj)):
        if ln.startswith('vt '): pt.append([float(x) for x in ln.split()[1:3]])
        elif ln.startswith('f '):
            idx = [q.split('/') for q in ln.split()[1:]]
            for a2 in range(1, len(idx) - 1): pf.append([int(idx[0][0]) - 1, int(idx[a2][0]) - 1, int(idx[a2 + 1][0]) - 1]); pft.append([int(idx[0][1]) - 1, int(idx[a2][1]) - 1, int(idx[a2 + 1][1]) - 1])
    return np.array(P), np.array(pt), np.array(pf), np.array(pft), ref
EP, ET, EF, EFT, EREF = mhclo(f'{D}/eyes/high-poly/high-poly.mhclo')
# un-index (uv seams) and split left/right by x
ev = EP[EF.reshape(-1)] * 0.1; euv = ET[EFT.reshape(-1)]
left = ev[:, 0].reshape(-1, 3).mean(1) > 0  # MakeHuman +x = character's left
eyeL = np.where(np.repeat(left, 3))[0]; eyeR = np.where(np.repeat(~left, 3))[0]


# ---------- hair and brows: sculpted on the real head (signed distance to scalp points, marching cubes), appended
# to the skinned mesh. Brows copy skin weights + expression deltas from the nearest skin vertex so they move with it.
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
Vm = V * 0.1
headB = bidx['head']
def desc(b):
    out = {b}; ch = True
    while ch:
        ch = False
        for i, bb in enumerate(bones):
            if bb['parent'] in out and i not in out: out.add(i); ch = True
    return out
headSet = desc(headB)
bodyV = np.unique(np.array(tris['body']).reshape(-1))
eL = ev[eyeL].mean(0); eyeY, eyeZ = eL[1], eL[2]
isHead = np.array([SI[i, 0] in headSet or (SI[i, 1] in headSet and SW[i, 1] > 0.3) for i in bodyV])
hv = bodyV[isHead]; P = Vm[hv]
x, y, z = P[:, 0], P[:, 1], P[:, 2]
back = np.clip((eyeZ - 0.035 - z) / 0.1, 0, 1)                                 # 0 at the face, 1 at the back of the head
front_hl = 0.045 if A.sex == 'f' else 0.05
thr = eyeY + front_hl - back * 0.105 + 0.018 * (np.abs(x) / 0.07) ** 2 * (1 - back)
ear = (np.abs(x) > 0.058) & (y < eyeY + 0.03) & (z > eyeZ - 0.125) & (z < eyeZ - 0.03)
isScalp = np.zeros(NV, bool); isScalp[hv[(y > thr) & ~ear]] = True
def tri_samples(tri_list, verts, n=3):
    t = np.array(tri_list); A_, B_, C_ = verts[t[:, 0]], verts[t[:, 1]], verts[t[:, 2]]; out = []
    for u in np.linspace(0, 1, n + 1):
        for v in np.linspace(0, 1, n + 1):
            if u + v <= 1.0001: out.append(A_ + u * (B_ - A_) + v * (C_ - A_))
    return np.vstack(out)
isH = np.zeros(NV, bool); isH[hv] = True
scalpTris = [t for t in tris['body'] if (isScalp[t[0]] or isScalp[t[1]] or isScalp[t[2]]) and isH[t[0]] and isH[t[1]] and isH[t[2]]]
smp = tri_samples(scalpTris, Vm, 5)
def thr_f(Q):
    bk = np.clip((eyeZ - 0.035 - Q[:, 2]) / 0.1, 0, 1)
    return eyeY + front_hl - bk * 0.105 + 0.018 * (np.abs(Q[:, 0]) / 0.07) ** 2 * (1 - bk)
earS = (np.abs(smp[:, 0]) > 0.058) & (smp[:, 1] < eyeY + 0.03) & (smp[:, 2] > eyeZ - 0.125) & (smp[:, 2] < eyeZ - 0.03)
scalp = smp[(smp[:, 1] > thr_f(smp)) & ~earS]
hairStyle = A.hair
thick = {'short': 0.006, 'cap': 0.005, 'pony': 0.007, 'long': 0.0062, 'bob': 0.0062}.get(hairStyle, 0.006)
pts = [scalp]; R = [np.full(len(scalp), thick)]
if hairStyle in ('long', 'bob'):
    hs = tri_samples(tris['haircap'], Vm, 14)
    front = (hs[:, 2] > eyeZ - 0.035) & (hs[:, 1] < eyeY + 0.045) & (np.abs(hs[:, 0]) < 0.07)
    hs = hs[~front]
    hs = hs[~((hs[:, 1] < eyeY - 0.085) & (hs[:, 2] > eyeZ - 0.085))]   # below the jaw: hair falls behind the shoulders
    if hairStyle == 'bob': hs = hs[hs[:, 1] > eyeY - 0.11]
    pts.append(hs); R.append(np.full(len(hs), 0.0105))
if hairStyle == 'pony':
    c0 = np.array([0, eyeY + 0.04, eyeZ - 0.19]); tail = [c0 + np.array([0, -t * 0.2, -0.015 - 0.04 * np.sin(t * 2.5)]) for t in np.linspace(0, 1, 120)]
    pts.append(np.array(tail)); R.append(np.linspace(0.026, 0.01, 120))
PTS = np.vstack(pts); RR = np.concatenate(R)
def sculpt_mc(PTS, RR, step, pad, noise=0.0, k=0.006):
    lo = PTS.min(0) - pad; hi = PTS.max(0) + pad
    gx = np.arange(lo[0], hi[0], step); gy = np.arange(lo[1], hi[1], step); gz = np.arange(lo[2], hi[2], step)
    G = np.stack(np.meshgrid(gx, gy, gz, indexing='ij'), -1).reshape(-1, 3)
    d, j = cKDTree(PTS).query(G, k=8, distance_upper_bound=pad * 2)
    big = np.isinf(d); d = np.where(big, pad * 3, d); j = np.where(big, 0, j)
    f = np.where(big, pad * 3, d - RR[j])
    sm = -k * np.log(np.sum(np.exp(-f / k), 1))
    if noise: sm = sm + noise * np.sin(np.arctan2(G[:, 0], G[:, 2] - PTS[:, 2].mean()) * 140 + G[:, 1] * 30) * np.sin(G[:, 1] * 400 + G[:, 0] * 50)
    vol = sm.reshape(len(gx), len(gy), len(gz))
    vv, ff, nn, _ = marching_cubes(vol, 0.0, spacing=(step, step, step))
    return vv + lo, ff
hv_, hf_ = sculpt_mc(PTS, RR, 0.0035, 0.03, noise=0.0005, k=0.0025)
# brows: points on the brow skin, tapered
I_, Dl_ = sparse(f'{D}/targets/expression/units/{A.race}/eyebrows-left-up.target'); I2_, D2_ = sparse(f'{D}/targets/expression/units/{A.race}/eyebrows-right-up.target')
mag = np.zeros(NV); mag[I_] = np.linalg.norm(Dl_, axis=1); mag[I2_] = np.maximum(mag[I2_], np.linalg.norm(D2_, axis=1)); mag /= mag.max()
bp = []; br = []
front = hv[(Vm[hv][:, 2] > eyeZ - 0.03)]; FT = cKDTree(Vm[front][:, :2])
for sgn in (1, -1):
    for t in np.linspace(0, 1, 70):
        ax = 0.009 + t * 0.043; yy = eyeY + 0.0155 + 0.0055 * np.sin(np.pi * min(1, t * 1.25)) - 0.004 * t
        _, jj = FT.query([sgn * ax, yy], k=6); cand = Vm[front][jj]; zz = cand[:, 2].max()
        thick_b = (0.0032 if A.sex == 'm' else 0.0022) * (1 - 0.65 * t) + 0.0007
        for dy in np.linspace(-0.6, 0.6, 3): bp.append([sgn * ax, yy + dy * thick_b * 0.6, zz + 0.0006]); br.append(thick_b * 0.75)
bp = np.array(bp); br = np.array(br)
# brow strands: thin tapered hair cards lying on the skin along the arch
rng = np.random.default_rng(7); bvl, bfl = [], []
for sgn in (1, -1):
    for t in np.linspace(0, 1, 320 if A.sex == 'm' else 240):
        t2 = np.clip(t + rng.normal(0, 0.01), 0, 1)
        ax = 0.009 + t2 * 0.044; yy = eyeY + 0.0145 + 0.006 * np.sin(np.pi * min(1, t2 * 1.2)) - 0.004 * t2
        band = (0.0045 if A.sex == 'm' else 0.0032) * (1 - 0.6 * t2)
        yy += rng.uniform(-0.5, 0.5) * band
        _, jj = FT.query([sgn * ax, yy], k=6); zz = Vm[front][jj][:, 2].max() + 0.0005
        ang = np.radians(15 + 45 * (1 - t2) * (t2 < 0.25) + rng.normal(0, 8)) * (1 if t2 > 0.25 else 1.8)
        ln = rng.uniform(0.004, 0.007); w = rng.uniform(0.0006, 0.0009) * (0.7 if A.sex == 'f' else 1.0)
        dx, dy = np.cos(ang) * ln * sgn, np.sin(ang) * ln * (1 if t2 > 0.2 else 1.0)
        base = np.array([sgn * ax, yy, zz]); tip = base + np.array([dx, dy, -0.0008])
        k0 = len(bvl); bvl += [base + np.array([0, -w, 0]), base + np.array([0, w, 0]), tip]; bfl.append([k0, k0 + 1, k0 + 2])
bv_ = np.array(bvl); bf_ = np.array(bfl)

# bind: skin weights from nearest body vertex (hair: nearest scalp/hair-helper vertex), brows also copy expression deltas
bodyTree = cKDTree(Vm[bodyV])
def bind(vs, use_helper=False):
    if use_helper and hairStyle in ('long', 'bob'):
        hcv = np.unique(np.array(tris['haircap']).reshape(-1)); cand = np.concatenate([hv, hcv]); tr = cKDTree(Vm[cand]); _, j = tr.query(vs); return cand[j]
    _, j = cKDTree(Vm[hv]).query(vs); return hv[j]
hb = bind(hv_, True); bb = bind(bv_)
# ---------- write
Vk = (V[used] * 0.1).astype(np.float32); UV = uvOf[used].astype(np.float32)
nH, nB = len(hv_), len(bv_)
HO = KV + nB
Vk = np.vstack([Vk, bv_.astype(np.float32), hv_.astype(np.float32)]); UV = np.vstack([UV, np.zeros((nH + nB, 2), np.float32)])
SIk = np.vstack([SI[used], SI[bb], SI[hb]]); SWk = np.vstack([SW[used], SW[bb], SW[hb]])
earY = eyeY - 0.02
for k2 in range(nH):
    yv = hv_[k2, 1]
    a = 1.0 if hairStyle not in ('long', 'bob') else float(np.clip((yv - (earY - 0.06)) / 0.06, 0, 1))   # above the ears: all head
    if a >= 1: SIk[HO + k2] = [headB, 0, 0, 0]; SWk[HO + k2] = [1, 0, 0, 0]
    elif a > 0:
        w = SWk[HO + k2] * (1 - a); i4 = list(SIk[HO + k2]); w4 = list(w)
        j = int(np.argmin(w4)); i4[j] = headB; w4[j] = a; SIk[HO + k2] = i4; SWk[HO + k2] = np.array(w4) / sum(w4)
gidk = np.concatenate([gid, np.full(nB, 7, np.int8), np.full(nH, 6, np.int8)])
groups.append({'name': 'hair', 'start': len(IDX), 'count': hf_.size}); IDX.extend((hf_ + HO).reshape(-1).tolist())
groups.append({'name': 'brows', 'start': len(IDX), 'count': bf_.size}); IDX.extend((bf_ + KV).reshape(-1).tolist())
# ---------- hair strands: thin tapered ribbons combed over the hair volume (from the crown, then down with gravity)
VN = np.zeros_like(hv_); fn = np.cross(hv_[hf_[:, 1]] - hv_[hf_[:, 0]], hv_[hf_[:, 2]] - hv_[hf_[:, 0]])
for k3 in range(3): np.add.at(VN, hf_[:, k3], fn)
VN /= np.linalg.norm(VN, axis=1, keepdims=True) + 1e-9
headC = Vm[hv].mean(0)
outward = np.einsum('ij,ij->i', VN, hv_ - headC) > 0
dskin, _ = cKDTree(Vm[hv]).query(hv_)
outer = np.where(outward & (dskin > thick * 0.6))[0]
if hairStyle in ('long', 'bob'): outer = np.where(outward & ((dskin > thick * 0.6) | (hv_[:, 1] < eyeY - 0.02)))[0]
shellT = cKDTree(hv_)
rng2 = np.random.default_rng(11)
NS = {'long': 5200, 'bob': 4200, 'pony': 3000, 'short': 3600, 'cap': 2400}.get(hairStyle, 3000)
SEG, STEP = ({'long': (12, 0.011), 'bob': (9, 0.009)}.get(hairStyle, (5, 0.0055)))
crown = np.array([headC[0] + 0.01, Vm[hv][:, 1].max(), headC[2] - 0.02])
roots = outer[rng2.integers(0, len(outer), NS)]
sv, sf, suv, sbind = [], [], [], []
for r0 in roots:
    p = hv_[r0].copy(); n = VN[r0]
    flow = p - crown; flow[1] = min(flow[1], -0.002); flow /= np.linalg.norm(flow) + 1e-9
    if hairStyle in ('short', 'cap'): flow = flow + np.array([0, 0, -0.6]) * (p[2] > headC[2]); flow /= np.linalg.norm(flow)
    d = flow - n * flow.dot(n); d /= np.linalg.norm(d) + 1e-9
    tint = rng2.uniform(0.78, 1.25); w0 = rng2.uniform(0.0011, 0.0017) * (1.25 if hairStyle in ('long', 'bob') else 1)
    pts = [p]; nrm = [n]; bind_i = [r0]
    for k4 in range(SEG):
        g = np.array([0, -1.0, 0]) if (hairStyle in ('long', 'bob') and p[1] < crown[1] - 0.05) else flow
        d = d * 0.7 + g * 0.3 + rng2.normal(0, 0.06, 3)
        q = p + d / (np.linalg.norm(d) + 1e-9) * STEP
        _, j = shellT.query(q); n = VN[j]; q = hv_[j] + n * 0.0012 + (q - hv_[j]) - n * (q - hv_[j]).dot(n)
        d = q - p; d -= n * d.dot(n); d /= np.linalg.norm(d) + 1e-9
        pts.append(q); nrm.append(n); bind_i.append(j); p = q
    base = len(sv)
    for k4, (pp, nn_) in enumerate(zip(pts, nrm)):
        dd = (pts[min(k4 + 1, SEG)] - pts[max(k4 - 1, 0)]); dd /= np.linalg.norm(dd) + 1e-9
        side = np.cross(dd, nn_); side /= np.linalg.norm(side) + 1e-9
        w = w0 * (1 - 0.85 * k4 / SEG)
        sv += [pp + side * w, pp - side * w]; suv += [[tint, k4 / SEG], [tint, k4 / SEG]]; sbind += [bind_i[k4], bind_i[k4]]
    for k4 in range(SEG):
        a0 = base + k4 * 2; sf += [[a0, a0 + 1, a0 + 2], [a0 + 1, a0 + 3, a0 + 2]]
sv = np.array(sv, np.float32); sf = np.array(sf); sbind = np.array(sbind)
nS = len(sv)
Vk = np.vstack([Vk, sv]); UV = np.vstack([UV, np.array(suv, np.float32)])
SIk = np.vstack([SIk, SIk[HO + sbind]]); SWk = np.vstack([SWk, SWk[HO + sbind]])
gidk = np.concatenate([gidk, np.full(nS, 8, np.int8)])
groups.append({'name': 'strands', 'start': len(IDX), 'count': sf.size}); IDX.extend((sf + KV + nH + nB).reshape(-1).tolist())
# lower teeth + tongue follow the jaw-opening shape of the nearest chin/lip skin vertex
lowT = np.unique(np.array(tris['teeth'] + tris['tongue']).reshape(-1)); lowT = lowT[Vm[lowT][:, 1] < Vm[np.unique(np.array(tris['teeth']).reshape(-1))][:, 1].mean() + 0.001]
mo = [m for m in morphs if m[0] == 'mouth-open'][0]; moSet = {int(a): k for k, a in enumerate(mo[1])}
lipCand = np.array([v for v in bodyV if remap[v] in moSet]); ltree = cKDTree(Vm[lipCand])
extra_mo = []
for v in lowT:
    _, j = ltree.query(Vm[v], k=3); dd = np.mean([mo[2][moSet[int(remap[lipCand[jj]])]] for jj in j], 0)
    extra_mo.append((int(remap[v]), dd))
morphs = [(u, np.concatenate([I, np.array([e[0] for e in extra_mo], I.dtype)]), np.vstack([Dl, np.array([e[1] for e in extra_mo], np.float32)])) if u == 'mouth-open' else (u, I, Dl) for u, I, Dl in morphs]
# brow verts copy the morph deltas of their skin vertex
newm = []
for u, I, Dl in morphs:
    lut = {int(a): k for k, a in enumerate(I)}; extra_i, extra_d = [], []
    for k2, src in enumerate(remap[bb]):
        if int(src) in lut: extra_i.append(KV + k2); extra_d.append(Dl[lut[int(src)]])
    if extra_i: I = np.concatenate([I.astype(np.uint32), np.array(extra_i, np.uint32)]); Dl = np.vstack([Dl, np.array(extra_d, np.float32)])
    newm.append((u, I.astype(np.uint32), Dl.astype(np.float32)))
morphs = newm
KV2 = len(Vk)
blobs = []; meta = {'hairStart': int(HO), 'name': A.name, 'sex': A.sex, 'race': A.race, 'hair': A.hair, 'license': 'CC0 (MakeHuman base mesh, skeleton, weights, targets, eyes)', 'bones': bones, 'groups': groups, 'nv': KV2}
def put(key, arr):
    b = arr.tobytes(); meta.setdefault('arrays', {})[key] = {'offset': sum(len(x) for x in blobs), 'bytes': len(b), 'dtype': str(arr.dtype), 'shape': list(arr.shape)}; blobs.append(b + b'\0' * ((-len(b)) % 4))
put('position', Vk); put('uv', UV); put('index', np.array(IDX, np.uint32)); put('skinIndex', SIk.astype(np.uint16)); put('skinWeight', SWk.astype(np.float32)); put('group', gidk)
meta['morphs'] = []
for u, I, Dl in morphs: meta['morphs'].append(u); put('m:' + u + ':i', I); put('m:' + u + ':d', Dl)
put('eyePos', ev.astype(np.float32)); put('eyeUV', euv.astype(np.float32)); put('eyeL', eyeL.astype(np.uint32)); put('eyeR', eyeR.astype(np.uint32))
# extra anchors (metres): eye centres, mouth, scalp extents for hair/brows
hairV = remap[np.unique(np.array(tris['haircap']).reshape(-1))]  # (helper)
meta['anchors'] = {'eyeL': (ev[eyeL].mean(0)).round(5).tolist(), 'eyeR': (ev[eyeR].mean(0)).round(5).tolist(),
                   'hairMin': Vk[hairV].min(0).round(5).tolist(), 'hairMax': Vk[hairV].max(0).round(5).tolist()}
os.makedirs(A.out, exist_ok=True)
open(f'{A.out}/{A.name}.bin', 'wb').write(b''.join(blobs))
json.dump(meta, open(f'{A.out}/{A.name}.json', 'w'))
print(f'{A.name}: {KV2} verts (hair {nH}, brows {nB}, strands {nS}), {len(IDX)//3} tris, {len(bones)} bones, {len(morphs)} morphs, eyes {len(ev)//3} tris, height {Vk[:,1].max()-Vk[:,1].min():.2f} m, bin {sum(len(b) for b in blobs)/1e6:.1f} MB')
