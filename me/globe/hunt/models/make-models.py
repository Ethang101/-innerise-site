"""The Global Treasure Hunt (TEST): the landmark and treasure objects, modelled here in code (no downloaded models, no pictures).
glTF axes: x = east, y = up, z = south (so -z = north). One unit = one metre. Colours are vertex colours only.
Writes <out>/{cabin,wreck,arch,chest,compass,bottle}.glb.  Usage: python models.py OUTDIR"""
import sys, os, json, struct, math
import numpy as np

class Mesh:
    def __init__(s): s.parts = {}   # material -> [pos, nrm, col, idx]
    def _p(s, mat):
        if mat not in s.parts: s.parts[mat] = [[], [], [], []]
        return s.parts[mat]
    def tri_soup(s, P, col, mat='rough', smooth=False):
        """P: (n,3,3) triangles, counter-clockwise seen from outside."""
        P = np.asarray(P, float); n = len(P)
        N = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        part = s._p(mat); base = sum(len(x) for x in part[0])
        part[0].append(P.reshape(-1, 3)); part[1].append(np.repeat(N, 3, axis=0))
        C = np.asarray(col, float)
        if C.ndim == 1: C = np.tile(C, (n * 3, 1))
        elif C.shape[0] == n: C = np.repeat(C, 3, axis=0)
        part[2].append(C); part[3].append(np.arange(base, base + n * 3))

R = np.random.default_rng(7)
def jit(c, a=.06): return np.clip(np.array(c, float) * (1 + R.uniform(-a, a)), 0, 1)
def rot(yaw=0, pitch=0, roll=0):
    cy, sy, cp, sp, cr, sr = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch), math.cos(roll), math.sin(roll)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]]); Rz = np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])
    return Ry @ Rx @ Rz
def quads_to_tris(V, quads):
    T = []
    for q in quads: T += [[V[q[0]], V[q[1]], V[q[2]]], [V[q[0]], V[q[2]], V[q[3]]]]
    return T

def box(m, c, size, col, mat='rough', yaw=0, pitch=0, roll=0, a=.06, shade=None):
    sx, sy, sz = np.array(size) / 2
    V = np.array([[x, y, z] for x in (-sx, sx) for y in (-sy, sy) for z in (-sz, sz)])
    V = V @ rot(yaw, pitch, roll).T + c
    # faces: indices into V (x major, then y, then z); ccw from outside
    F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    T = quads_to_tris(V, F); cc = jit(col, a)
    cols = []
    for k in range(6):
        f = cc * (shade[k] if shade else 1)
        cols += [f, f]
    m.tri_soup(T, np.array(cols), mat)

def prism(m, p0, p1, r, col, mat='rough', n=7, caps=True, a=.06, taper=1.0, wob=0.0):
    p0, p1 = np.array(p0, float), np.array(p1, float); ax = p1 - p0; L = np.linalg.norm(ax); ax /= L
    t = np.array([0, 1, 0]) if abs(ax[1]) < .9 else np.array([1, 0, 0]); u = np.cross(ax, t); u /= np.linalg.norm(u); v = np.cross(ax, u)
    ang = np.linspace(0, 2 * math.pi, n, endpoint=False) + R.uniform(0, 1)
    rr = r * (1 + R.uniform(-wob, wob, n))
    A = [p0 + rr[i] * (math.cos(g) * u + math.sin(g) * v) for i, g in enumerate(ang)]
    B = [p1 + taper * rr[i] * (math.cos(g) * u + math.sin(g) * v) for i, g in enumerate(ang)]
    T = []; C = []; cc = jit(col, a)
    for i in range(n):
        j = (i + 1) % n; T += [[A[i], A[j], B[j]], [A[i], B[j], B[i]]]; f = cc * (0.9 + 0.2 * R.random()); C += [f, f]
    if caps:
        for i in range(1, n - 1): T += [[p0 * 0 + A[0], A[i + 1], A[i]], [B[0], B[i], B[i + 1]]]; C += [cc * .8, cc * .8]
    m.tri_soup(T, np.array(C), mat)

def ico(sub=1):
    t = (1 + 5 ** .5) / 2
    V = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    V = [np.array(v, float) / np.linalg.norm(v) for v in V]
    for _ in range(sub):
        mid = {}; F2 = []
        def mp(a, b):
            k = (min(a, b), max(a, b))
            if k not in mid: x = V[a] + V[b]; V.append(x / np.linalg.norm(x)); mid[k] = len(V) - 1
            return mid[k]
        for a, b, c in F: ab, bc, ca = mp(a, b), mp(b, c), mp(c, a); F2 += [(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)]
        F = F2
    return np.array(V), F

def rock(m, c, size, col, sub=1, rough=.22, yaw=0, flat_bottom=True, mat='rough', a=.08, sink=0.0):
    V, F = ico(sub); V = V * (1 + R.uniform(-rough, rough, (len(V), 1)))
    V = V * np.array(size) / 2
    if flat_bottom: V[:, 1] = np.maximum(V[:, 1], -size[1] * .18)
    V = V @ rot(yaw).T + np.array(c) - np.array([0, sink, 0])
    cc = jit(col, a)
    C = [cc * (0.85 + 0.3 * R.random()) for _ in F]
    m.tri_soup([[V[a_], V[b_], V[c_]] for a_, b_, c_ in F], np.array(C), mat)

def mound(m, c, rx, rz, h, col, n=18, rings=4, mat='rough'):
    """a low drift of snow or sand: a squashed dome sitting on the ground"""
    T = []; C = []
    pts = []
    for k in range(rings + 1):
        f = k / rings; rad_ = math.sin(f * math.pi / 2); y = h * math.cos(f * math.pi / 2)
        ring = []
        for i in range(n):
            g = 2 * math.pi * i / n; w = 1 + (R.uniform(-.12, .12) if 0 < k < rings else 0)
            ring.append(np.array(c) + np.array([rx * rad_ * math.cos(g) * w, y * (1 + R.uniform(-.1, .1) if k < rings else 0) if k else h, rz * rad_ * math.sin(g) * w]))
        pts.append(ring)
    for k in range(rings):
        for i in range(n):
            j = (i + 1) % n; a_, b_, c_, d_ = pts[k][i], pts[k][j], pts[k + 1][j], pts[k + 1][i]
            if k == 0: T.append([a_, c_, d_])
            else: T += [[a_, c_, b_], [a_, d_, c_]]
    for t_ in T: C.append(jit(col, .03))
    m.tri_soup(T, np.array(C), mat)

# ---------------------------------------------------------------- palettes (weathered, natural)
WOOD = (.30, .22, .16); WOOD_D = (.20, .15, .11); WOOD_G = (.36, .33, .30); STONE = (.42, .41, .40); STONE_D = (.30, .30, .31)
SNOW = (.90, .93, .97); IRON = (.16, .16, .17); BRASS = (.72, .56, .26); GLASS = (.22, .32, .30); SAND_D = (.13, .13, .14)

def cabin():
    m = Mesh(); W, D, H = 6.0, 4.4, 2.4      # x length east-west, z depth, wall height
    lr = .15; n = int(H / (2 * lr * .92))
    for k in range(n):                       # walls of logs, crossing at the corners
        y = lr + k * 2 * lr * .92; c = jit(WOOD_G if k % 3 else WOOD, .1)
        off = lr if k % 2 else 0
        for z in (-D / 2, D / 2): prism(m, (-W / 2 - .3, y + off * .0, z), (W / 2 + .3, y, z), lr, c, n=6, wob=.08)
        for x in (-W / 2, W / 2): prism(m, (x, y + lr * .92, -D / 2 - .3), (x, y + lr * .92, D / 2 + .3), lr, c, n=6, wob=.08)
    # gables (east and west ends), logs getting shorter
    ridge = 1.9
    for k in range(7):
        y = H + lr + k * 2 * lr * .92; f = 1 - (k + .5) * 2 * lr * .92 / ridge
        if f <= .05: break
        for x in (-W / 2, W / 2): prism(m, (x, y, -D / 2 * f), (x, y, D / 2 * f), lr, jit(WOOD_G, .1), n=6, wob=.06)
    # roof: two planes of boards, sagging a little, with a snow layer
    pitch = math.atan2(ridge, D / 2 + .4); slope = (D / 2 + .5) / math.cos(pitch)
    for side in (-1, 1):
        for i in range(14):
            x = -W / 2 - .45 + (i + .5) * (W + .9) / 14
            sag = .05 * math.sin(i / 13 * math.pi)
            box(m, (x, H + .2 + ridge / 2 - sag, side * (D / 2 + .5) / 2), ((W + .9) / 14 * .96, .07, slope), WOOD_D if i % 4 else WOOD, pitch=side * pitch, a=.12)
        # snow on the roof, thicker in the middle, gone near the ridge on the sunny side
        box(m, (0, H + .32 + ridge / 2, side * (D / 2 + .5) / 2 + side * .04), (W + .7, .14, slope * (.86 if side > 0 else .95)), SNOW, pitch=side * pitch, a=.02)
    box(m, (0, H + ridge + .3, 0), (W + .95, .16, .3), WOOD_D)            # ridge board
    # door on the south side, ajar; window on the south side with a broken shutter
    box(m, (-1.2, 1.0, D / 2 + .2), (.95, 1.9, .06), (.06, .05, .05))     # dark doorway
    box(m, (-1.75, 1.0, D / 2 + .55), (.08, 1.85, .9), WOOD_D, yaw=.5)      # the door, open
    box(m, (1.2, 1.4, D / 2 + .19), (1.0, .8, .05), (.04, .05, .06))       # window hole
    box(m, (1.2, 1.4, D / 2 + .2), (1.0, .06, .07), WOOD); box(m, (1.2, 1.4, D / 2 + .2), (.06, .8, .07), WOOD)
    box(m, (1.95, 1.25, D / 2 + .25), (.5, .8, .05), WOOD_G, roll=.35)    # hanging shutter
    # stone chimney on the west end, outside the wall, taller than the ridge
    cx = -W / 2 - .55
    for k in range(int(5.6 / .32)):
        y = .16 + k * .32; s_ = 1.0 if k < 8 else .78
        for dx in (-.3, .3):
            for dz in (-.3, .3):
                box(m, (cx + dx * s_ + R.uniform(-.04, .04), y, dz * s_ + R.uniform(-.04, .04)), (.62 * s_, .3, .62 * s_), STONE if (k + int(dx * 10)) % 3 else STONE_D, yaw=R.uniform(-.2, .2), a=.12)
    box(m, (cx, 5.65, 0), (.6, .14, .6), (.08, .07, .07))                  # sooty top
    # snow drifts against the walls, firewood, an old barrel
    mound(m, (W / 2 + .4, 0, 0), 1.2, 2.6, .55, SNOW); mound(m, (0, 0, -D / 2 - .4), 3.4, 1.0, .5, SNOW); mound(m, (2.2, 0, D / 2 + .5), 1.0, .6, .3, SNOW)
    for i in range(9): prism(m, (2.9 + (i % 3) * .24, .12 + (i // 3) * .22, -D / 2 - 1.0), (2.9 + (i % 3) * .24, .12 + (i // 3) * .22, -D / 2 - .35), .11, WOOD, n=6)
    prism(m, (-3.6, 0, 1.9), (-3.6, .85, 1.9), .3, (.26, .20, .15), n=10); prism(m, (-3.6, .2, 1.9), (-3.6, .26, 1.9), .31, IRON, n=10, caps=False); prism(m, (-3.6, .62, 1.9), (-3.6, .68, 1.9), .31, IRON, n=10, caps=False)
    return m

def wreck():
    """an old wooden boat, half buried, bow to the north (-z)"""
    m = Mesh(); L = 12.0
    def half_width(t): return 1.9 * math.sin(math.pi * min(1, max(0, t)) ** .8) ** .7   # t 0 = stern, 1 = bow
    for i in range(15):                                   # ribs: bent frames rising from the keel, broken off at different heights
        t = .06 + i / 14 * .86; z = L / 2 - t * L; w = half_width(t); top = R.uniform(.55, 1.0) * (1.6 + .4 * t)
        for side in (-1, 1):
            pts = [(side * w * math.sin(a), -.6 + (1 - math.cos(a)) * 0 + a / (math.pi / 2) * top, z) for a in np.linspace(.15, math.pi / 2, 5)]
            pts = [(side * w * (1 - (1 - k / 4) ** 2), -.5 + top * k / 4, z) for k in range(5)]
            for a_, b_ in zip(pts[:-1], pts[1:]): prism(m, a_, b_, .1, jit(WOOD_D, .12), n=5, caps=False)
    prism(m, (0, -.4, L / 2 - .2), (0, -.4, -L / 2 + .4), .17, WOOD_D, n=6)        # keel
    prism(m, (0, -.4, -L / 2 + .4), (0, 3.2, -L / 2 - .6), .16, WOOD, n=6)        # stem post at the bow, standing tall
    prism(m, (0, -.4, L / 2 - .2), (0, 1.9, L / 2 + .3), .15, WOOD_D, n=6)        # stern post
    for k in range(4):                                    # a few planks still on, near the keel, and one gunwale
        for side in (-1, 1):
            y = -.1 + k * .32
            for j in range(10):
                t0, t1 = .12 + j * .075, .12 + (j + 1) * .075
                if R.random() < (.25 + .18 * k): continue
                w0, w1 = half_width(t0) * (.35 + .16 * k), half_width(t1) * (.35 + .16 * k)
                prism(m, (side * w0, y, L / 2 - t0 * L), (side * w1, y, L / 2 - t1 * L), .07, jit(WOOD_G, .1), n=4)
    mound(m, (0, -.1, 0), 3.4, 7.2, .7, SAND_D)                                   # sand drifted in over it
    for k in range(5): rock(m, (R.uniform(-4, 4), 0, R.uniform(-6, 6)), (R.uniform(.4, .9), R.uniform(.3, .5), R.uniform(.4, .9)), STONE_D)
    rock(m, (2.6, .1, -2.5), (1.1, .7, .9), (.78, .88, .95), sub=1, mat='ice')      # a stranded lump of ice beside it
    prism(m, (-2.2, 0, 1.5), (-2.4, .4, 3.6), .28, IRON, n=8, mat='metal')         # an anchor shank lying in the sand
    return m

def arch():
    """a natural-looking arch of stacked stones; its opening faces north and south"""
    m = Mesh()
    for side in (-1, 1):                                  # two piers of rough blocks
        y = 0
        while y < 3.2:
            h = R.uniform(.45, .7); rock(m, (side * 1.65 + R.uniform(-.1, .1), y + h / 2, R.uniform(-.08, .08)), (1.3, h * 1.15, 1.25), STONE if R.random() < .6 else STONE_D, sub=1, rough=.12, yaw=R.uniform(0, 3), flat_bottom=False)
            y += h * .9
    for k in range(9):                                    # the curve over the top
        a = math.pi * (k + .5) / 9; x = -1.75 * math.cos(a); y = 3.0 + 1.25 * math.sin(a)
        rock(m, (x, y, 0), (.95, .8, 1.2), STONE if k % 2 else STONE_D, sub=1, rough=.12, yaw=R.uniform(0, 3), flat_bottom=False)
    rock(m, (0, 4.6, 0), (1.6, .6, 1.3), STONE_D, sub=1, rough=.15, flat_bottom=False)
    for side in (-1, 1): mound(m, (side * 1.7, 0, 0), 1.5, 1.4, .35, SNOW)
    box(m, (0, 4.95, 0), (1.5, .14, 1.0), SNOW, a=.02)
    for k in range(6): rock(m, (R.uniform(-3.5, 3.5), 0, R.uniform(-2.5, 2.5)), (R.uniform(.3, .7), R.uniform(.2, .4), R.uniform(.3, .7)), STONE_D)
    return m

def chest():
    m = Mesh(); W, D, H = 1.2, .7, .55
    box(m, (0, H / 2, 0), (W, H, D), (.33, .22, .13), a=.05)
    for x in (-W / 2 + .14, W / 2 - .14): box(m, (x, H / 2, 0), (.07, H + .02, D + .02), IRON, mat='metal')
    for y in (.08, H - .06): box(m, (0, y, 0), (W + .02, .05, D + .02), IRON, mat='metal')
    # the lid, open a crack, with its curve
    for k in range(6):
        a = math.pi * (k + .5) / 6; box(m, (0, H + .08 + .12 * math.sin(a) + .03, -.05 - .3 * math.cos(a)), (W, .05, .13), (.30, .20, .12), roll=0, pitch=a - math.pi / 2 + .1, a=.06)
    box(m, (0, H * .6, D / 2 + .02), (.16, .2, .04), BRASS, mat='metal')          # lock plate
    mound(m, (.0, 0, .15), 1.0, .7, .22, SNOW)                                   # snow round its foot
    return m

def compass():
    m = Mesh()
    rock(m, (0, .18, 0), (1.5, .45, 1.2), STONE, sub=2, rough=.08)               # a flat stone
    prism(m, (0, .38, 0), (0, .46, 0), .22, BRASS, n=24, mat='metal')            # the brass case
    prism(m, (0, .46, 0), (0, .47, 0), .19, (.86, .86, .80), n=24)               # the dial
    box(m, (0, .48, 0), (.03, .012, .3), (.6, .08, .06), yaw=.6)                 # the needle, stuck
    box(m, (.08, .475, .05), (.18, .01, .02), (.9, .95, .95), yaw=-.4, mat='glass')   # a crack of broken glass
    prism(m, (.18, .42, 0), (.3, .42, .02), .03, BRASS, n=8, mat='metal')        # the hinge ring
    box(m, (.26, .40, -.18), (.34, .03, .28), BRASS, yaw=.4, roll=.2, mat='metal')   # the broken-off lid beside it
    return m

def bottle():
    m = Mesh()
    y = 0
    for k in range(7):                                   # a small cairn of stones
        s_ = 1 - k / 8; rock(m, (R.uniform(-.06, .06), y + .14 * s_, R.uniform(-.06, .06)), (.9 * s_, .32 * s_, .8 * s_), STONE if k % 2 else STONE_D, sub=1, rough=.15, yaw=R.uniform(0, 3))
        y += .2 * s_
    prism(m, (.0, y - .1, 0), (.0, y + .28, 0), .07, GLASS, n=12, mat='glass')   # the bottle, standing in the top
    prism(m, (.0, y + .28, 0), (.0, y + .42, 0), .03, GLASS, n=10, mat='glass', taper=.8)
    prism(m, (.0, y + .42, 0), (.0, y + .46, 0), .032, (.45, .33, .2), n=8)       # cork
    box(m, (0, y + .1, .075), (.07, .14, .005), (.86, .82, .70))                  # the rolled note inside, seen through the glass
    mound(m, (0, 0, 0), .8, .7, .18, SNOW)
    return m

MATS = { 'rough': {'roughnessFactor': .92, 'metallicFactor': 0}, 'metal': {'roughnessFactor': .38, 'metallicFactor': .85}, 'glass': {'roughnessFactor': .08, 'metallicFactor': .1}, 'ice': {'roughnessFactor': .25, 'metallicFactor': 0} }

def write_glb(m, path):
    bins = bytearray(); views = []; accs = []; prims = []; mats = []
    def add(arr, target, comp, typ, norm=False, minmax=False):
        nonlocal bins
        while len(bins) % 4: bins += b'\0'
        b = arr.tobytes(); views.append({'buffer': 0, 'byteOffset': len(bins), 'byteLength': len(b), **({'target': target} if target else {})}); bins += b
        a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(arr), 'type': typ}
        if norm: a['normalized'] = True
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    for mat, (P, N, C, I) in m.parts.items():
        P = np.concatenate(P).astype(np.float32); N = np.concatenate(N).astype(np.float32); C = np.concatenate(C)
        C = (np.clip(np.concatenate([C, np.ones((len(C), 1))], 1), 0, 1) * 255 + .5).astype(np.uint8) if C.shape[1] == 3 else (C * 255).astype(np.uint8)
        I = np.concatenate(I).astype(np.uint32 if len(P) > 65535 else np.uint16)
        a = {'POSITION': add(P, 34962, 5126, 'VEC3', minmax=True), 'NORMAL': add(N, 34962, 5126, 'VEC3'), 'COLOR_0': add(C, 34962, 5121, 'VEC4', norm=True)}
        ii = add(I, 34963, 5125 if I.dtype == np.uint32 else 5123, 'SCALAR')
        mats.append({'name': mat, 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], **MATS[mat]}, **({'doubleSided': True})})
        prims.append({'attributes': a, 'indices': ii, 'material': len(mats) - 1})
    g = {'asset': {'version': '2.0', 'generator': 'InneRISE treasure hunt models.py (made in code, CC0)'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}], 'meshes': [{'primitives': prims}],
         'materials': mats, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(bins)}]}
    j = json.dumps(g, separators=(',', ':')).encode()
    while len(j) % 4: j += b' '
    while len(bins) % 4: bins += b'\0'
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(bins)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bins), 0x004E4942) + bins
    open(path, 'wb').write(out)
    tris = sum(len(np.concatenate(p[3])) for p in m.parts.values()) // 3
    return len(out), tris

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name, f in [('cabin', cabin), ('wreck', wreck), ('arch', arch), ('chest', chest), ('compass', compass), ('bottle', bottle)]:
        R = np.random.default_rng(abs(hash(name)) % 1000 if False else {'cabin': 11, 'wreck': 12, 'arch': 13, 'chest': 14, 'compass': 15, 'bottle': 16}[name])
        globals()['R'] = R
        n, t = write_glb(f(), f'{out}/{name}.glb'); print(name, n, 'bytes', t, 'triangles')
