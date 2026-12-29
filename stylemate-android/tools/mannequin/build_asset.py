#!/usr/bin/env python3
"""Genera mannequin_v1.bin a partir de datos CC0 de MakeHuman. Ver README.md."""
import sys, os, json, struct, collections
import numpy as np

SRC = sys.argv[1]; OUT = sys.argv[2]
def P(*a): return os.path.join(SRC, *a)

# ---------- malla base ----------
V = []; F = []; cur = False
for l in open(P('base.obj')):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): cur = l.strip() == 'g body'
    elif l.startswith('f ') and cur: F.append([int(t.split('/')[0]) - 1 for t in l.split()[1:]])
V = np.array(V); NALL = len(V)
T = []
for f in F:
    for i in range(1, len(f) - 1): T.append([f[0], f[i], f[i + 1]])
T = np.array(T)
body = np.unique(T)

nb = collections.defaultdict(set)
for f in F:
    for i in range(len(f)):
        a, b = f[i], f[(i + 1) % len(f)]; nb[a].add(b); nb[b].add(a)
md = max(len(s) for s in nb.values()); NB = np.full((NALL, md), -1)
for i, s in nb.items(): NB[i, :len(s)] = list(s)
valid = NB >= 0; cnt = np.maximum(valid.sum(1), 1)

def smooth01(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def taubin(Vv, mask, iters, lam=0.5, mu=-0.5025):
    Vv = Vv.copy()
    for _ in range(iters):
        for k in (lam, mu):
            g = Vv[np.where(valid, NB, 0)] * valid[:, :, None]
            Vv = Vv + (k * mask)[:, None] * (g.sum(1) / cnt[:, None] - Vv)
    return Vv
def monos(u, deg):
    cols = []
    for a in range(deg + 1):
        for b in range(deg + 1 - a):
            for c in range(deg + 1 - a - b): cols.append(u[:, 0] ** a * u[:, 1] ** b * u[:, 2] ** c)
    return np.stack(cols, 1)

# ---------- cabeza neutra: superficie lisa ajustada al cráneo (grado 3) ----------
def neutral_head(Vv, deg=3, ylo=6.3, ramp=(6.2, 6.7)):
    ear = (np.abs(Vv[:, 0]) > 0.85) & (np.abs(Vv[:, 2]) < 0.7) & (Vv[:, 1] > 6.7) & (Vv[:, 1] < 7.9)
    hv = np.where((Vv[:, 1] > ylo) & ~ear & np.isin(np.arange(NALL), body))[0]
    c = np.array([0.0, (6.55 + 8.5) / 2, Vv[Vv[:, 1] > 7.2, 2].mean() * 0.7])
    d = Vv[hv] - c; r = np.linalg.norm(d, axis=1); u = d / r[:, None]
    th = np.arccos(np.clip(u[:, 1], -1, 1)); ph = np.arctan2(u[:, 2], u[:, 0])
    bi = (th / np.pi * 24).astype(int).clip(0, 23) * 48 + ((ph + np.pi) / (2 * np.pi) * 48).astype(int).clip(0, 47)
    env = {}
    for k, (i, rr) in enumerate(zip(bi, r)):
        if i not in env or rr > env[i][0]: env[i] = (rr, u[k])
    U = np.array([v[1] for v in env.values()]); R = np.array([v[0] for v in env.values()])
    w = np.sqrt(np.maximum(np.sin(np.arccos(np.clip(U[:, 1], -1, 1))), 0.15))
    A = monos(U, deg) * w[:, None]
    coef = np.linalg.solve(A.T @ A + 1e-3 * np.eye(A.shape[1]), A.T @ (R * w))
    dall = Vv - c; rall = np.linalg.norm(dall, axis=1); uall = dall / np.maximum(rall[:, None], 1e-6)
    Pp = c + uall * (monos(uall, deg) @ coef)[:, None]
    global SH_C, SH_COEF, SH_DEG
    SH_C, SH_COEF, SH_DEG = c, coef, deg
    m = smooth01((Vv[:, 1] - ramp[0]) / (ramp[1] - ramp[0]))
    W = Vv * (1 - m[:, None]) + Pp * m[:, None]
    mk = smooth01((Vv[:, 1] - 6.2) / 0.5) * (1 - smooth01((Vv[:, 1] - 7.0) / 0.5))
    W = taubin(W, mk, 30)
    hm = smooth01((Vv[:, 1] - 6.3) / 0.4)
    W = taubin(W, hm, 100)
    # la rendija de la boca: relajación local suave (pequeña, no encoge la cabeza)
    mm = smooth01((W[:, 1] - 6.45) / 0.15) * smooth01((7.0 - W[:, 1]) / 0.15) * smooth01((0.95 - np.abs(W[:, 0])) / 0.25) * smooth01((W[:, 2] - 0.3) / 0.3)
    W = taubin(W, mm, 40, lam=0.5, mu=0.0)
    # unión mandíbula-cuello: la rampa entre la malla y la superficie lisa dejaba dientes de sierra bajo la barbilla; se alisa solo esa franja
    nk = smooth01((W[:, 1] - 5.8) / 0.25) * smooth01((6.75 - W[:, 1]) / 0.25) * smooth01((W[:, 2] + 0.2) / 0.5) * smooth01((1.6 - np.abs(W[:, 0])) / 0.3)
    W = taubin(W, nk, 90)
    return W, hm
BASE, headmask = neutral_head(V)

# Acabado de maniquí: se alisan pezones y ombligo (relieves pequeños) en el frente del torso; la forma general se conserva
_tm = smooth01((BASE[:, 1] - 2.7) / 0.5) * smooth01((5.3 - BASE[:, 1]) / 0.4) * smooth01((1.5 - np.abs(BASE[:, 0])) / 0.3) * smooth01((BASE[:, 2] - 0.0) / 0.3)
BASE = taubin(BASE, _tm, 160)
_lp = taubin(BASE, np.ones(NALL), 25, lam=0.5, mu=-0.5025)          # paso-bajo moderado: borra relieves de ~1 cm sin encoger el cuerpo
_dev = np.linalg.norm(BASE - _lp, axis=1)
_tz = smooth01((BASE[:, 1] - 2.4) / 0.3) * smooth01((5.6 - BASE[:, 1]) / 0.3) * smooth01((1.9 - np.abs(BASE[:, 0])) / 0.3) * smooth01((BASE[:, 2] - 0.0) / 0.3)
_w = _tz * smooth01((_dev - 0.004) / 0.012)
BASE = BASE * (1 - _w[:, None]) + _lp * _w[:, None]
print('relieve de torso alisado en', int((_w > 0.5).sum()), 'vertices')

# ---------- cabeza nueva ----------
# La cabeza de MakeHuman (ojos, boca, orejas) se descarta completa. Se genera una malla lisa por meridianos y paralelos sobre la
# superficie suave ajustada al cráneo, soldada al anillo del cuello. Así no hay cavidades, rendijas ni triángulos plegados.
def sh_surface(u): return SH_C + u * (monos(u, SH_DEG) @ SH_COEF)[:, None]
Y0 = 5.9
_cc = BASE[T].mean(1)
T = T[_cc[:, 1] <= (6.25 - 0.35 * smooth01((_cc[:, 2] - 0.1) / 0.5))]     # el corte baja hacia el frente para quitar la barbilla
_ec = collections.Counter()
for _t in T:
    for _i in range(3): _ec[(int(_t[_i]), int(_t[(_i + 1) % 3]))] += 1
_nxt = {}
for (_a, _b) in _ec:
    if (_b, _a) not in _ec: _nxt.setdefault(_a, []).append(_b)
_loops = []; _seen = set()
for _a in list(_nxt):
    if _a in _seen: continue
    _lp_ = [_a]; _seen.add(_a); _cur = _a
    while True:
        _c = [n for n in _nxt.get(_cur, []) if n not in _seen]
        if not _c: break
        _cur = _c[0]; _seen.add(_cur); _lp_.append(_cur)
    _loops.append(_lp_)
print('bucles de frontera del cuello:', [len(x) for x in _loops])
_ring = np.array(max(_loops, key=len)); N_R = len(_ring)
K_R = 36
_nc = BASE[_ring].mean(0)                                 # centro del anillo del cuello
_phi = np.arctan2(BASE[_ring][:, 0] - _nc[0], BASE[_ring][:, 2] - _nc[2])   # acimut de cada vértice del anillo (0 = frente)
_uw = np.unwrap(_phi)
if _uw[-1] < _uw[0]: _uw = _uw[::-1]; _rev = True
else: _rev = False
# el anillo del cuello no es exactamente estrellado: se reparte el acimut de forma uniforme y monótona para que los meridianos no se crucen
_phi_u = _uw[0] + np.arange(N_R) * (2 * np.pi / N_R)
_phi_u = 0.5 * _phi_u + 0.5 * (np.maximum.accumulate(_uw) if False else _phi_u)
_phi = (_phi_u[::-1] if _rev else _phi_u)
_phi0 = (_uw[::-1] if _rev else _uw)           # acimut real de cada vértice del anillo (sin reordenar)
_phi0 = _phi0 - 2 * np.pi * np.round((_phi0 - _phi) / (2 * np.pi))
_top = sh_surface(np.array([[0.0, 1.0, 0.0]]))[0, 1]
def _sh_at_height(h, phi):
    # punto de la superficie lisa a la altura h y acimut phi (bisección sobre el ángulo polar); si h queda bajo el cráneo se acota al fondo
    lo = np.full(len(phi), 0.02); hi = np.full(len(phi), np.pi - 0.02)
    for _ in range(40):
        mid = (lo + hi) / 2
        d = np.stack([np.sin(mid) * np.sin(phi), np.cos(mid), np.sin(mid) * np.cos(phi)], 1)
        y = sh_surface(d)[:, 1]
        up_ = y > h; lo = np.where(up_, mid, lo); hi = np.where(up_, hi, mid)
    mid = (lo + hi) / 2
    return sh_surface(np.stack([np.sin(mid) * np.sin(phi), np.cos(mid), np.sin(mid) * np.cos(phi)], 1))
_hmin = float(sh_surface(np.array([[0.0, -1.0, 0.0]]))[0, 1]); print('fondo del craneo y', round(_hmin, 2))
_h0 = float(BASE[_ring][:, 1].max()) + 0.05; _rings = []
for k in range(1, K_R):
    s_ = k / K_R; h = _h0 + (_top - 0.90 - _h0) * s_   # anillos más juntos hacia la coronilla; el casquete lo cierra el polo
    a_ = smooth01((h - _hmin) / 0.9)                        # el cuello sube como columna y se abre hacia el cráneo
    col = BASE[_ring] + np.array([0.0, max(h - BASE[_ring][:, 1].max(), 0.0), 0.0])
    col[:, 1] = h
    w_ = smooth01(s_ / 0.25); _pk = (1 - w_) * _phi0 + w_ * _phi    # los primeros anillos conservan el acimut real del cuello
    shp = _sh_at_height(h, _pk)
    tp = 0.50 + 0.50 * smooth01((h - _hmin) / 1.3)           # la mandíbula se afina: cabeza en forma de huevo, no de caja
    shp = np.stack([shp[:, 0] * tp, shp[:, 1], SH_C[2] + (shp[:, 2] - SH_C[2]) * (0.80 + 0.20 * tp)], 1)
    _rings.append((1 - a_) * col + a_ * shp)
# casquete de la coronilla: se continúa sobre la misma superficie lisa en coordenadas polares hasta cerrar exactamente en la coronilla
_last = _rings[-1]; _dl = _last - SH_C; _th_end = np.arccos(np.clip(_dl[:, 1] / np.linalg.norm(_dl, axis=1), -1, 1))   # ángulo polar de cada meridiano
_M = 12
for _j in range(1, _M):
    _t = _th_end * (1 - _j / _M)
    _rings.append(sh_surface(np.stack([np.sin(_t) * np.sin(_phi), np.cos(_t), np.sin(_t) * np.cos(_phi)], 1)))
_pole = sh_surface(np.array([[0.0, 1.0, 0.0]]))
K_R = len(_rings) + 1
for _k in (4, 10, 14, 18, 24):
    _r = np.linalg.norm(_rings[_k][:, [0, 2]] - np.array([0.0, SH_C[2]]), axis=1)
    print('anillo', _k + 1, 'y', round(float(_rings[_k][:, 1].mean()), 2), 'radio min/med/max', _r.min().round(2), np.median(_r).round(2), _r.max().round(2))
print('y medios de anillos', [round(float(r[:,1].mean()),2) for r in _rings][-14:]); print('radio', [round(float(np.linalg.norm(r[:, [0, 2]] - np.array([0.0, SH_C[2]]), axis=1).mean()),2) for r in _rings][-14:])
for _i in (0, N_R // 4, N_R // 2, 3 * N_R // 4):
    print('meridiano', _i, [(round(float(r[_i, 1]), 2), round(float(np.hypot(r[_i, 0], r[_i, 2] - _nc[2])), 2)) for r in _rings[:14]])
_G = np.array(_rings)                                     # (K-1, N, 3)
# suavizado local de la malla de la cabeza (anillo del cuello fijo); sin encogimiento (Taubin)
def _nbrs(G, P0):
    up = np.concatenate([P0[None], G[:-1]], 0); dn = np.concatenate([G[1:], np.repeat(_pole, N_R, 0)[None]], 0)
    return (np.roll(G, 1, 1) + np.roll(G, -1, 1) + up + dn) / 4
_wk = np.where(np.arange(1, K_R) < 18, 1.0, 0.6)[:, None, None]   # más alisado cerca del cuello
P0 = BASE[_ring]
for _ in range(400):
    for kk in (0.5, -0.5025):
        _G = _G + kk * _wk * (_nbrs(_G, P0) - _G)
_nv = (K_R - 1) * N_R + 1
_hid = NALL + np.arange(_nv); _pole_id = NALL + (K_R - 1) * N_R
def rid(k, i): return _ring[i % N_R] if k == 0 else NALL + (k - 1) * N_R + (i % N_R)
_ht = []
for k in range(K_R - 1):
    for i in range(N_R):
        a0, a1 = rid(k, i), rid(k, i + 1)
        if k < K_R - 2:
            c0, c1 = rid(k + 1, i), rid(k + 1, i + 1)
            _ht += [[a1, a0, c0], [a1, c0, c1]]
        else: _ht += [[a1, a0, _pole_id]]
_ht = np.array(_ht)
_xv = np.vstack([_G.reshape(-1, 3), _pole])
BASE = np.vstack([BASE, _xv]); V = np.vstack([V, _xv]); headmask = np.concatenate([headmask, np.ones(_nv)])
T = np.vstack([T, _ht])
# alisado de la unión cuello-cabeza sobre la malla completa (el borde del corte queda en dientes de sierra): solo esa franja, sin encogimiento
def taubin_T(Vp, mask, iters, lam=0.5, mu=-0.5025):
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    deg = np.bincount(e[:, 0], minlength=len(Vp)).astype(float); deg[deg == 0] = 1
    Vp = Vp.copy()
    for _ in range(iters):
        for k in (lam, mu):
            acc = np.zeros_like(Vp); np.add.at(acc, e[:, 0], Vp[e[:, 1]])
            Vp = Vp + (k * mask)[:, None] * (acc / deg[:, None] - Vp)
    return Vp
_bm = smooth01((BASE[:, 1] - 5.3) / 0.4) * smooth01((6.6 - BASE[:, 1]) / 0.4)
_bm[NALL:] = 0                                    # solo la malla del cuerpo; la cabeza nueva ya es regular
BASE = taubin_T(BASE, _bm, 120)
# orientación: los triángulos de la cabeza deben mirar hacia afuera
_tc = BASE[_ht].mean(1); _tn = np.cross(BASE[_ht[:, 1]] - BASE[_ht[:, 0]], BASE[_ht[:, 2]] - BASE[_ht[:, 0]])
_out = ((_tn * (_tc - SH_C)).sum(1) > 0).mean()
print('fraccion de triangulos de cabeza hacia afuera', round(float(_out), 3))
_o = ((_tn * (_tc - SH_C)).sum(1) > 0).reshape(K_R - 1, N_R, -1) if False else None
_per = ((_tn * (_tc - SH_C)).sum(1) > 0)
_n0 = 2 * N_R * (K_R - 2) + N_R
print('hacia afuera por anillo:', [round(float(_per[k * 2 * N_R:(k + 1) * 2 * N_R].mean()), 2) for k in range(K_R - 2)])
print('cabeza bbox', BASE[_hid].min(0).round(2), BASE[_hid].max(0).round(2), 'centro', SH_C.round(2)); print('anillo0 y', BASE[_ring][:,1].round(2)[:12], 'z', BASE[_ring][:,2].round(2)[:12])
_fr = _tc[:, 2] > 0.8
print('frente:', round(float(_per[_fr].mean()), 3), 'atras:', round(float(_per[~_fr].mean()), 3))
if _out < 0.5: T[len(T) - len(_ht):] = T[len(T) - len(_ht):][:, ::-1]
body = np.unique(np.concatenate([T.ravel(), _hid]))
def normals(Vv, Tt):
    a, b, c = Vv[Tt[:, 0]], Vv[Tt[:, 1]], Vv[Tt[:, 2]]; n = np.cross(b - a, c - a)
    N = np.zeros_like(Vv)
    for k in range(3): np.add.at(N, Tt[:, k], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
HN = normals(BASE, T)
head_idx = np.array([], dtype=int)   # sin normales propias: la malla de la cabeza es regular y las normales se calculan igual que en el resto del cuerpo

# ---------- morph targets (la cabeza no cambia: sus deltas se atenúan) ----------
def read_target(name):
    d = {}
    for l in open(P('t', name)):
        if l.startswith('#') or not l.strip(): continue
        p = l.split(); d[int(p[0])] = [float(x) for x in p[1:4]]
    return d
NTOT = len(V)                                   # incluye los vértices extra (abanicos y parche)
_hm_full = smooth01((V[:, 1] - 5.0) / 1.0)      # 0 en el cuello hacia abajo, 1 en la cabeza
_torso = smooth01((V[:, 1] - 2.3) / 0.3) * smooth01((5.7 - V[:, 1]) / 0.3) * smooth01((1.8 - np.abs(V[:, 0])) / 0.3)   # torso (sin brazos)
_lpmask = np.maximum(_hm_full, _torso)
_chest = smooth01((V[:, 1] - 2.9) / 0.3) * smooth01((5.0 - V[:, 1]) / 0.3) * smooth01((1.7 - np.abs(V[:, 0])) / 0.3) * smooth01((V[:, 2] + 0.2) / 0.5)

def prep_target(d):
    # La cabeza recibe solo la parte de baja frecuencia de la deformación (el campo de deltas se suaviza): se mueve con el cuello,
    # pero los rasgos faciales que traen los targets no vuelven a aparecer.
    dense = np.zeros((NTOT, 3))
    for k, v in d.items(): dense[k] = v
    sm = dense.copy()
    for _ in range(80):
        g = sm[np.where(valid, NB, 0)] * valid[:, :, None]
        lap = g.sum(1) / cnt[:, None] - sm[:NALL]
        sm[:NALL] = sm[:NALL] + (0.5 * _lpmask[:NALL])[:, None] * lap
    # pecho: el montículo del pecho se reparte en una curva ancha (sin ápice ni pezón), la forma general se conserva
    sc = dense.copy()
    for _ in range(300):
        g = sc[np.where(valid, NB, 0)] * valid[:, :, None]
        lap = g.sum(1) / cnt[:, None] - sc[:NALL]
        sc[:NALL] = sc[:NALL] + (0.5 * _chest[:NALL])[:, None] * lap
    sm = sm * (1 - _chest)[:, None] + sc * _chest[:, None]
    out = dense * (1 - _lpmask)[:, None] + sm * _lpmask[:, None]
    out[_hid] = out[_ring].mean(0)            # la cabeza se traslada como un bloque con la parte alta del cuello
    idx = np.where(np.abs(out).max(1) > 1e-6)[0]
    return idx, out[idx]
def avg_race(g):
    acc = collections.defaultdict(lambda: np.zeros(3))
    for r in ('african', 'asian', 'caucasian'):
        for k, v in read_target(f'{r}-{g}-young.target').items(): acc[k] += np.array(v) / 3
    return {k: v for k, v in acc.items()}
targets = []   # (idx, delta) en orden: raceM, raceF, male(m*3+w), female(m*3+w)
targets.append(prep_target(avg_race('male'))); targets.append(prep_target(avg_race('female')))
for g in ('male', 'female'):
    for m in ('minmuscle', 'averagemuscle', 'maxmuscle'):
        for w in ('minweight', 'averageweight', 'maxweight'):
            targets.append(prep_target(read_target(f'universal-{g}-young-{m}-{w}.target')))

# ---------- esqueleto, joints y pesos (solo brazos y manos se poseen) ----------
sk = json.load(open(P('default.mhskel')))
bones = sk['bones']; joints = sk['joints']
posed = [b for b in bones if b.split('.')[0].startswith(('clavicle', 'shoulder', 'upperarm', 'lowerarm', 'wrist', 'metacarpal', 'finger'))]
order = []
def add(b):
    if b in order: return
    p = bones[b]['parent']
    if p and p in posed: add(p)
    order.append(b)
for b in posed: add(b)
extra = []   # vértices auxiliares de joints (se agregan al final de la malla compacta)
remap = {int(v): i for i, v in enumerate(body)}
def jidx(name):
    out = []
    for v in joints[name]:
        if v not in remap: remap[v] = len(remap); extra.append(v)
        out.append(remap[v])
    return out
bone_rec = []
for b in order:
    p = bones[b]['parent']; pi = order.index(p) if p in order else -1
    bone_rec.append((b, pi, jidx(bones[b]['head']), jidx(bones[b]['tail'])))
wts = json.load(open(P('default_weights.mhw')))['weights']
wrec = []
for bi, b in enumerate(order):
    for v, w in wts.get(b, []):
        if v in remap and v < NALL and v in set(body.tolist()): wrec.append((remap[v], bi, w))

allv = np.vstack([BASE[body], V[extra]]) if extra else BASE[body]
NBODY = len(body)
# deltas de los targets reindexados (los vértices auxiliares también se mueven)
def reindex(idx, dl):
    ii = []; dd = []
    for i, d in zip(idx, dl):
        j = remap.get(int(i))
        if j is not None: ii.append(j); dd.append(d)
    return np.array(ii, dtype=np.uint16), np.array(dd, dtype=np.float32)
targets = [reindex(i, d) for i, d in targets]
tris = np.array([[remap[int(a)] for a in t] for t in T], dtype=np.uint16)
head_c = np.array([remap[int(i)] for i in head_idx], dtype=np.uint16); head_n = HN[head_idx].astype(np.float32)

with open(OUT, 'wb') as f:
    f.write(b'SMMQ'); f.write(struct.pack('<IIIII', 1, len(allv), NBODY, len(tris), len(targets)))
    f.write(allv.astype('<f4').tobytes()); f.write(tris.astype('<u2').tobytes())
    f.write(struct.pack('<I', len(head_c))); f.write(head_c.astype('<u2').tobytes()); f.write(head_n.astype('<f4').tobytes())
    for idx, dl in targets:
        f.write(struct.pack('<I', len(idx))); f.write(idx.astype('<u2').tobytes()); f.write(dl.astype('<f4').tobytes())
    f.write(struct.pack('<I', len(bone_rec)))
    for name, pi, h, t in bone_rec:
        nb_ = name.encode(); f.write(struct.pack('<B', len(nb_)) + nb_ + struct.pack('<h', pi))
        f.write(struct.pack('<B', len(h)) + np.array(h, '<u2').tobytes()); f.write(struct.pack('<B', len(t)) + np.array(t, '<u2').tobytes())
    f.write(struct.pack('<I', len(wrec)))
    for v, b, w in wrec: f.write(struct.pack('<HBf', v, b, w))
print('vertices', len(allv), 'cuerpo', NBODY, 'triangulos', len(tris), 'targets', len(targets), 'huesos', len(bone_rec), 'pesos', len(wrec), 'bytes', os.path.getsize(OUT))
