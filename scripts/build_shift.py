"""How far the satellite photo sits from the building outlines, per z16 tile.

    python scripts/build_shift.py [CACHE]

The photo is a mosaic of passes, each a few metres off. For every tile with
enough buildings, slide the outlines over the photo and keep the best match.
Tiles without buildings copy their neighbours. Writes site/data/shift.json:
{"x/y": [east, south]} in metres, to be added when looking up the photo.
"""
import io
import json
import math
import sys
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

DATA = Path(__file__).resolve().parents[1] / "site" / "data"
CACHE = Path(sys.argv[1]) if len(sys.argv) > 1 else None
URL = "https://wayback.maptiles.arcgis.com/arcgis/rest/services/world_imagery/wmts/1.0.0/default028mm/mapserver/tile/32553/{}/{}/{}"
Z, SIZE = 17, 512
N = 2**16
MPP = 40075016.686 * math.cos(math.radians(15.51)) / N / SIZE
mx = lambda g: (g + 180) / 360 * N
my = lambda a: (1 - math.asinh(math.tan(math.radians(a))) / math.pi) / 2 * N


def tile(k):
    f = CACHE and CACHE / f"{Z}-{k[0]}-{k[1]}.jpg"
    if f and f.exists():
        return Image.open(f).convert("L")
    raw = urllib.request.urlopen(urllib.request.Request(URL.format(Z, k[1], k[0]), headers={"User-Agent": "map-build/1.0"}), timeout=40).read()
    if f:
        f.write_bytes(raw)
    return Image.open(io.BytesIO(raw)).convert("L")


cells = defaultdict(list)
for f in json.load(open(DATA / "buildings.json", encoding="utf-8"))["features"]:
    if 35 < f["properties"]["a"] < 900:
        r = [(mx(x), my(y)) for x, y in f["geometry"]["coordinates"][0]]
        cells[int(r[0][0]), int(r[0][1])].append(r)
rich = {k: v for k, v in cells.items() if len(v) >= 18}
if CACHE:
    CACHE.mkdir(parents=True, exist_ok=True)
corr = lambda u, v: np.fft.ifft2(np.fft.fft2(u - u.mean()) * np.conj(np.fft.fft2(v - v.mean()))).real
norm = lambda s: (s - s.mean()) / (s.std() or 1)


def match(job):
    (cx, cy), rings = job
    photo = Image.new("L", (SIZE, SIZE))
    for i in (0, 1):
        for j in (0, 1):
            photo.paste(tile((cx * 2 + i, cy * 2 + j)), (i * 256, j * 256))
    mask = Image.new("L", (SIZE, SIZE))
    d = ImageDraw.Draw(mask)
    for r in rings:
        d.polygon([((x - cx) * SIZE, (y - cy) * SIZE) for x, y in r], fill=255)
    a, m = np.asarray(photo, float), np.asarray(mask, float) / 255
    edge = lambda q: np.hypot(*np.gradient(q))
    s = norm(corr(np.minimum(edge(a), 45), edge(m))) + 0.6 * norm(corr(a, m))
    R = 9
    best = max((s[j, i], i, j) for i in range(-R, R + 1) for j in range(-R, R + 1))
    v, i, j = best
    sub = lambda a, b, c: 0 if a + c == 2 * b else 0.5 * (a - c) / (a - 2 * b + c)
    i += float(np.clip(sub(s[j, i - 1], v, s[j, i + 1]), -0.5, 0.5))
    j2 = j + float(np.clip(sub(s[j - 1, best[1]], v, s[j + 1, best[1]]), -0.5, 0.5))
    return (cx, cy), (i * MPP, j2 * MPP), v, len(rings)


with ThreadPoolExecutor(24) as pool:
    found = list(pool.map(match, rich.items()))
sure = {k: (np.array(s), w) for k, s, v, w in found if v > 5.5}
out = {}
x0, x1, y0, y1 = int(mx(79.93)), int(mx(80.13)), int(my(15.58)), int(my(15.43))
for cx in range(x0, x1 + 1):
    for cy in range(y0, y1 + 1):
        # The middle one of the measurements nearby: odd ones out are ignored.
        near = sorted(sure, key=lambda k: math.dist(k, (cx, cy)))[:7]
        near = [k for k in near if math.dist(k, (cx, cy)) < max(1.6, math.dist(near[0], (cx, cy)) + 1.1)]
        pts = np.array([sure[k][0] for k in near])
        pick = pts[np.argmin([np.abs(pts - p).sum() for p in pts])] if (cx, cy) not in sure or np.abs(pts - sure[cx, cy][0]).sum(1).min() > 9 else sure[cx, cy][0]
        same = pts[np.abs(pts - pick).sum(1) < 2.5]
        out[f"{cx}/{cy}"] = [round(float(v), 1) for v in (same.mean(0) if len(same) else pick)]
json.dump(out, open(DATA / "shift.json", "w"), separators=(",", ":"))
print("measured", len(found), "sure", len(sure), "tiles", len(out))
for cy in range(y0, y1 + 1, 2):
    print(" ".join(f"{sure[cx, cy][0][0]:5.1f}" if (cx, cy) in sure else "   . " for cx in range(x0, x1 + 1, 2)))
