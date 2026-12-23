"""Turn the open canopy-height raster into tree positions: site/data/trees.bin

Usage: python scripts/build_trees.py RAW_DIR   (after fetch_sources.py and build_data.py)
Each tree is 5 bytes: x and y as uint16 across the map box, height in metres as uint8.
"""
import json, math, sys
from pathlib import Path

import numpy as np
from rasterio.features import rasterize
from rasterio.transform import from_origin

RAW, DATA = Path(sys.argv[1]), Path(__file__).resolve().parents[1] / "site" / "data"
W, S, E, N = 79.94, 15.44, 80.12, 15.57
R = 6378137
mx = lambda lng: math.radians(lng) * R
my = lambda lat: R * math.asinh(math.tan(math.radians(lat)))
z = np.load(RAW / "canopy.npz")
c, res = z["c"], float(z["res"])
tf = from_origin(mx(W), my(N), res, res)
true = res * math.cos(math.radians(15.5))  # metres on the ground per pixel


def project(coords):
    return [[mx(x), my(y)] for x, y in coords]


built = json.loads((DATA / "buildings.json").read_text(encoding="utf-8"))["features"]
roads = json.loads((DATA / "roads.json").read_text(encoding="utf-8"))["features"]
taken = rasterize([{"type": "Polygon", "coordinates": [project(f["geometry"]["coordinates"][0])]} for f in built],
                  out_shape=c.shape, transform=tf, dtype="uint8").astype(bool)
from shapely.geometry import LineString  # noqa: E402
taken |= rasterize([LineString(project(f["geometry"]["coordinates"])).buffer(f["properties"].get("w", 4) * 0.5 / 0.964 + 0.3) for f in roads],
                   out_shape=c.shape, transform=tf, dtype="uint8").astype(bool)

# Tree tops: local maxima, tallest first, each claiming a crown-sized patch.
rng = np.random.default_rng(424)
v = c.astype("f4") + rng.random(c.shape, dtype="f4") * 0.9
top = c >= 4
for dy in (-1, 0, 1):
    for dx in (-1, 0, 1):
        if dx or dy:
            top &= v >= np.roll(v, (dy, dx), (0, 1))
top[[0, -1]] = False
top[:, [0, -1]] = False
ys, xs = np.nonzero(top & ~taken)
order = np.argsort(-v[ys, xs])
pad = 8
used = np.zeros((c.shape[0] + 2 * pad, c.shape[1] + 2 * pad), bool)
discs = {}
for h in range(256):
    r = min(pad - 1, (2.0 + 0.30 * h) / true)
    k = int(r)
    g = np.mgrid[-k:k + 1, -k:k + 1]
    discs[h] = (k, (g ** 2).sum(0) <= r * r)
keep = []
for i in order:
    y, x = ys[i] + pad, xs[i] + pad
    if used[y, x]:
        continue
    h = int(c[ys[i], xs[i]])
    k, d = discs[h]
    used[y - k:y + k + 1, x - k:x + k + 1] |= d
    keep.append((xs[i], ys[i], h))
t = np.array(keep)
lng = np.degrees((mx(W) + (t[:, 0] + 0.5) * res) / R)
lat = np.degrees(np.arctan(np.sinh((my(N) - (t[:, 1] + 0.5) * res) / R)))
out = np.zeros(len(t), dtype=[("x", "<u2"), ("y", "<u2"), ("h", "u1")])
out["x"] = np.clip((lng - W) / (E - W) * 65535, 0, 65535).round()
out["y"] = np.clip((lat - S) / (N - S) * 65535, 0, 65535).round()
out["h"] = t[:, 2]
out = out[np.lexsort((out["x"], out["y"] >> 9))]
(DATA / "trees.bin").write_bytes(out.tobytes())
print(len(out), "trees", round(out.nbytes / 1e6, 2), "MB; height pct", np.percentile(t[:, 2], [10, 50, 90, 99]))
