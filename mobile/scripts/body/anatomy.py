"""
Builds the app's muscle body from BodyParts3D (© The Database Center for Life
Science, CC BY 4.0): every surface muscle as its own shape, built up to an
athlete's size, with a smooth head, hands and feet, and baked shadow in the
grooves. Adapted: muscles enlarged, simplified, recoloured.

  python3 anatomy.py <human-atlas/public/models> <BodyParts3D stl dir> <out.bin>
"""
import json, sys
import numpy as np, trimesh, fast_simplification
from scipy.sparse import coo_matrix, diags

SRC, STL, OUT = sys.argv[1].rstrip("/") + "/", sys.argv[2].rstrip("/") + "/", sys.argv[3]
atlas = json.load(open(SRC + "atlas.json"))
bufs = [open(f"{SRC}body-{i}.bin", "rb").read() for i in range(len(atlas["chunks"]))]
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
bump = lambda x, c, w: np.exp(-((x - c) / w) ** 2)

AREA = {"chest": ["pectoralis major"], "back": ["trapezius", "latissimus", "infraspinatus", "teres", "rhomboid", "longissimus thoracis", "iliocostalis", "spinalis thoracis", "serratus posterior", "supraspinatus"],
        "shoulders": ["deltoid"], "core": ["rectus abdominis", "external oblique", "serratus anterior"],
        "arms": ["biceps brachii", "triceps brachii", "brachialis", "brachioradialis", "coracobrachialis", "anconeus", "extensor carpi", "extensor digitorum", "extensor digiti minimi", "extensor indicis", "extensor pollicis", "abductor pollicis longus", "flexor carpi", "flexor digitorum superficialis", "flexor digitorum profundus", "flexor pollicis longus", "pronator", "palmaris longus", "supinator"],
        "legs": ["glute", "rectus femoris", "vastus", "biceps femoris", "semitendinosus", "semimembranosus", "adductor longus", "adductor magnus", "adductor brevis", "adductor minimus", "gracilis", "sartorius", "gastrocnemius", "soleus", "tibialis", "fibularis", "extensor digitorum longus", "extensor hallucis longus", "flexor digitorum longus", "flexor hallucis longus", "tensor fasciae", "pectineus", "popliteus", "plantaris"]}
KEYS = ["chest", "back", "shoulders", "arms", "core", "legs"]
PALE = ["iliotibial", "calcaneal tendon", "linea alba", "retinaculum of"]
NECK = ["sternocleidomastoid", "sternohyoid", "omohyoid", "scalenus", "splenius", "levator scapulae", "sternothyroid", "digastric", "mylohyoid", "semispinalis capitis", "thyrohyoid"]
BONE = ["femur", "tibia", "fibula", "patella", "humerus", "ulna", "radius", "scapula", "clavicle", "sternum", "manubrium", "rib", "hip bone", "ilium", "sacrum", "vertebra", "xiphoid", "costal cartilage", "intercostal"]

def kind(name):
    n = name.lower()
    leg = "longus" in n and ("extensor digitorum" in n or "flexor digitorum" in n or "hallucis" in n)
    if "papillary" in n or " foot" in n or " hand" in n or "pollicis brevis" in n and "extensor" not in n or "hallucis brevis" in n or "digitorum brevis" in n: return None
    if any(k in n for k in PALE): return ("legs" if "iliotib" in n or "calc" in n else "core" if "alba" in n else "arms", 1.0)
    if leg: return ("legs", 0.0)
    for a in KEYS:
        if any(k in n for k in AREA[a]) and "nerve" not in n and "artery" not in n and "vein" not in n: return (a, 0.0)
    if any(k in n for k in NECK): return ("none", 0.0)
    if any(k in n for k in BONE): return ("none", 1.0)
    return None

def side(p):  # work on both sides with one set of joints
    return np.where(p[:, 0:1] < 0, -1.0, 1.0)
S, E, W = np.array([0.168, 1.395, -0.02]), np.array([0.226, 1.118, -0.03]), np.array([0.262, 0.885, 0.0])
H, K, A = np.array([0.088, 0.90, -0.02]), np.array([0.083, 0.455, -0.012]), np.array([0.072, 0.075, -0.03])

def radial(p, a, b, scale):
    ax = b - a; L2 = ax @ ax
    t = ((p - a) @ ax) / L2
    c = a + np.outer(np.clip(t, -0.3, 1.3), ax)
    return c + (p - c) * scale(t)[:, None]

def grow(p, area, name):
    """Slim reference man → athlete. Each step bends the space, so muscles never cut into each other."""
    s = side(p); q = p * np.hstack([s, np.ones((len(p), 2))])
    n = name.lower()
    wide = lambda y: 1 + 0.17 * bump(y, 1.335, 0.13) - 0.05 * bump(y, 1.05, 0.10)
    if area == "arms" or name == "hand":
        up = q[:, 1] > E[1]
        q = np.where(up[:, None], radial(q, S, E, lambda t: 1 + 0.36 * np.sin(np.pi * np.clip(t, 0, 1)) ** 0.8), radial(q, E, W, lambda t: 1 + 0.30 * np.sin(np.pi * np.clip(t * 0.9 + 0.1, 0, 1)) ** 0.9 * (t < 1)))
        q[:, 0] += 0.034
    elif name == "foot" or area == "legs" and q[:, 1].mean() < 0.95:
        hi = q[:, 1] > K[1]
        q = np.where(hi[:, None], radial(q, H, K, lambda t: 1 + 0.17 * np.sin(np.pi * np.clip(t * 0.85 + 0.15, 0, 1))), radial(q, K, A, lambda t: 1 + 0.24 * np.sin(np.pi * np.clip(t, 0, 1)) ** 1.2 * (1 - 0.35 * np.clip(t, 0, 1))))
        q[:, 0] += 0.014 * ss(0.95, 0.75, q[:, 1]) + 0.006
    else:
        if area == "shoulders":
            q = radial(q, S + [0, 0.02, 0], E, lambda t: 1 + 0.30 * ss(-0.25, 0.25, t) * ss(1.0, 0.45, t))
        if area == "chest":
            q[:, 2] += 0.020 * bump(q[:, 1], 1.315, 0.075) * ss(0.0, 0.03, q[:, 0])
        if "latissimus" in n:
            q[:, 0] += 0.020 * bump(q[:, 1], 1.22, 0.10) * ss(0.05, 0.13, q[:, 0])
        if "trapezius" in n:
            q[:, 1] += 0.012 * bump(q[:, 0], 0.075, 0.05) * ss(1.38, 1.44, q[:, 1]); q[:, 2] -= 0.006
        if "rectus abdominis" in n:
            q[:, 2] += 0.006
        neck = ss(1.43, 1.47, q[:, 1]) * ss(0.12, 0.07, q[:, 0])
        q[:, 0] *= wide(q[:, 1]) * (1 + 0.16 * neck)
        q[:, 2] = (q[:, 2] + 0.02) * (1 + 0.07 * bump(q[:, 1], 1.30, 0.14) + 0.10 * neck) - 0.02
    return q * np.hstack([s, np.ones((len(q), 2))])

def smoother(n, f):
    r = np.concatenate([f[:, [0, 1, 2]].ravel(), f[:, [1, 2, 0]].ravel()]); c = np.concatenate([f[:, [1, 2, 0]].ravel(), f[:, [0, 1, 2]].ravel()])
    m = coo_matrix((np.ones(len(r)), (r, c)), shape=(n, n)).tocsr(); m.data[:] = 1
    return diags(1 / np.maximum(np.asarray(m.sum(1)).ravel(), 1)) @ m

parts = []  # name, verts, faces, area, pale
for p in atlas["parts"]:
    b = bufs[p["chunk"]]
    k = kind(p["name"]) if p["system"] in ("muscular", "connective", "skeletal", "sensory") else None
    if not k and p["name"] != "Skin": continue
    v = np.frombuffer(b, "<f4", p["vertexCount"] * 3, p["positions"]).reshape(-1, 3).astype(float)
    f = np.frombuffer(b, "<u4", p["indexCount"], p["indices"]).reshape(-1, 3).astype(int)
    if p["name"] != "Skin":
        if k[0] == "none" and (k[1] or v[:, 1].mean() > 1.53): continue  # bones stay under the skin
        parts.append((p["name"], v, f, *k)); continue
    m = trimesh.Trimesh(v, f, process=True); v, f = np.array(m.vertices), np.array(m.faces)
    SKIN = (v, f)
for i, name, area in ((13358, "Right latissimus dorsi", "back"), (13359, "Left latissimus dorsi", "back"), (13377, "Right rectus abdominis", "core"), (13378, "Left rectus abdominis", "core")):
    m = trimesh.load(f"{STL}FMA{i}.stl"); v, f = np.array(m.vertices), np.array(m.faces)
    v, f = fast_simplification.simplify(v.astype("f4"), f, 0.88)
    parts.append((name, np.stack([v[:, 0] / 1000, v[:, 2] / 1000 + 0.0615, -v[:, 1] / 1000 - 0.0998], 1), f, area, 0.0))


# ---- skin: the smooth body under the muscles, so no bone shows, and the head, hands and feet ----
v, f = SKIN
wall = trimesh.Trimesh(v, f, process=False); fc, fn = wall.triangles_center, wall.face_normals
_, ray, _ = wall.ray.intersects_location(fc + fn * 2e-4, fn, multiple_hits=True)  # the skin has two walls: a ray from the outer one crosses whole limbs (4 walls each), from the inner one it is 2 short
votes = np.zeros(len(f)); cnt = np.bincount(ray, minlength=len(f)); votes += cnt % 4 == 0
for tilt in ([.13, .31, .07], [-.21, .11, .17], [.05, -.27, -.13], [-.11, -.09, .23]):
    d = fn + tilt; d /= np.linalg.norm(d, axis=1, keepdims=True); _, ray, _ = wall.ray.intersects_location(fc + fn * 2e-4, d, multiple_hits=True); votes += np.bincount(ray, minlength=len(f)) % 4 == 0
f = f[(votes >= 3) | (fc[:, 1] < 0.05)]; used, inv = np.unique(f, return_inverse=True); v, f = v[used], inv.reshape(-1, 3); print("outer skin", len(f))
mus = trimesh.Trimesh(np.concatenate([p[1] for p in parts]), np.concatenate([p[2] + o for p, o in zip(parts, np.cumsum([0] + [len(p[1]) for p in parts[:-1]]))]), process=False)
nrm = np.array(trimesh.Trimesh(v, f, process=False).vertex_normals)
t = (v * np.hstack([side(v), np.ones((len(v), 2))]) - E) @ (W - E) / ((W - E) @ (W - E))
hand = ss(0.90, 1.0, t) * (np.abs(v[:, 0]) > 0.2) * (v[:, 1] < 1.0); foot = ss(0.115, 0.085, v[:, 1])
hit, ray, _ = mus.ray.intersects_location(v + nrm * 0.02, -nrm, multiple_hits=False)
deep = np.full(len(v), 0.008); dd = np.linalg.norm(hit - v[ray], axis=1); dd = np.where(np.einsum("ij,ij->i", hit - v[ray], nrm[ray]) > 0, -dd, dd)
deep[ray] = np.where(dd < 0.045, dd + 0.0035, 0.008)
M = smoother(len(v), f)
for _ in range(6): deep = np.maximum(0.5 * deep + 0.5 * (M @ deep), deep * 0.9)
under = v - nrm * (deep * (1 - np.maximum(hand, foot)))[:, None]
keep = (v[:, 1] < 1.50) & ~((v[:, 1] > 0.74) & (v[:, 1] < 0.95) & (np.abs(v[:, 0]) < 0.06) & (v[:, 2] > 0.0)) & ~((v[:, 1] > 0.74) & (v[:, 1] < 0.90) & (np.abs(v[:, 0]) < 0.05))
where = np.where((np.abs(v[:, 0]) > 0.19) | (np.abs(v[:, 0]) > 0.155) & (v[:, 1] < 1.30), 2, np.where(v[:, 1] < 0.86, 1, 0))
for w, name, area in ((2, "hand", "none"), (1, "foot", "none"), (0, "trunk", "none")):
    on = keep[f].all(1) & ((where[f] == w).sum(1) >= 2); ff = f[on]; used, inv = np.unique(ff, return_inverse=True)
    parts.append((name, under[used], inv.reshape(-1, 3), area, -(1 - np.maximum(hand, foot))[used]))  # below 0: drawn behind the muscles
# a calm head without a face: the outline of the real one, smoothed
mid = np.array([0, 1.605, 0.0]); nu, nv = 200, 150
th, ph = np.meshgrid(np.linspace(0, 2 * np.pi, nu, endpoint=False), np.linspace(0.0, np.pi * 0.86, nv)); th, ph = th.ravel(), ph.ravel()
dr = np.stack([np.sin(ph) * np.sin(th), np.cos(ph), np.sin(ph) * np.cos(th)], 1)
hit, ray, _ = wall.ray.intersects_location(np.tile(mid, (len(dr), 1)) + dr * 0.4, -dr, multiple_hits=False)
R = np.full(len(dr), np.nan); R[ray] = np.linalg.norm(hit - mid, axis=1); R = R.reshape(nv, nu); R = np.where(R > 0.17, np.nan, R)
for i in range(1, nv): R[i] = np.where(np.isnan(R[i]), R[i - 1], R[i])
for _ in range(260): R = (R + np.roll(R, 1, 1) + np.roll(R, -1, 1) + np.vstack([R[:1].mean() * np.ones((1, nu)), R[:-1]]) + np.vstack([R[1:], R[-1:]])) / 5
hv = mid + dr * R.ravel()[:, None] * np.array([0.94, 0.96, 1.0]); i, j = np.meshgrid(np.arange(nv - 1), np.arange(nu), indexing="ij"); i, j = i.ravel(), j.ravel(); a_, b_, c_, d_ = i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + j, (i + 1) * nu + (j + 1) % nu
hf = np.concatenate([np.stack([a_, c_, b_], 1), np.stack([b_, c_, d_], 1)]); hf = hf[(hv[:, 1] > 1.500 - 0.20 * hv[:, 2])[hf].all(1)]
parts.append(("head", hv, hf, "none", 0.0))

V, F, AT, D, o = [], [], [], [], 0
for name, v, f, area, pale in parts:
    v = grow(v, area, name)
    c = v - v.mean(0); d = np.linalg.eigh(c.T @ c)[1][:, -1]
    V.append(v); F.append(f + o); o += len(v)
    AT.append(np.column_stack([np.full(len(v), KEYS.index(area) if area in KEYS else -1.0), np.broadcast_to(pale, len(v))])); D.append(np.tile(d if area != "none" else [0, 0, 0], (len(v), 1)))
V, F, AT, D = np.concatenate(V), np.concatenate(F), np.concatenate(AT), np.concatenate(D)
m = trimesh.Trimesh(V, F, process=False); N = np.array(m.vertex_normals)
print(len(parts), "parts", len(V), "points", len(F), "faces", V.min(0).round(3), V.max(0).round(3))
under_skin = AT[:, 1] < -0.5; solid = trimesh.Trimesh(V, F[~under_skin[F].any(1)], process=False)
rng = np.random.default_rng(1); ao = np.zeros(len(V)); RAYS = 40
for k in range(RAYS):
    r = rng.normal(size=V.shape); r /= np.linalg.norm(r, axis=1, keepdims=True); d = N + r; d /= np.linalg.norm(d, axis=1, keepdims=True)
    hit, ray, _ = solid.ray.intersects_location(V + N * 0.0012, d, multiple_hits=False)
    dist = np.linalg.norm(hit - V[ray], axis=1); ao[ray] += np.clip(1 - dist / 0.07, 0, 1) ** 0.6
ao = 1 - ao / RAYS
M = smoother(len(V), F); ao = 0.5 * ao + 0.5 * (M @ ao)
ao = np.where(AT[:, 1] < 0, 0.9 + 0.24 * AT[:, 1], ao)
with open(OUT, "wb") as fh:
    fh.write(np.array([len(V), len(F)], "<u4").tobytes())
    for a in (V, N, D, np.column_stack([AT, ao])): fh.write(a.astype("<f4").tobytes())
    fh.write(F.astype("<u4").tobytes())
