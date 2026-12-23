"""Ground heights and bridge heights.

    python scripts/build_relief.py RAW      (after build_data.py)

RAW/dem holds Copernicus GLO-30 tiles (fetch_sources.py puts them there). They
measure the top surface, so buildings and trees are filtered out first. What is
kept is how far the ground rises above the plain around it: Ongole's plain
itself falls only a few metres across the whole map, and is drawn level.
Writes site/data/relief.png (height in centimetres in red*256+green).
"""
import json
import sys
from pathlib import Path

import numpy as np
import rasterio
from rasterio.merge import merge
from PIL import Image

RAW = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[1] / "site" / "data"
B = (79.93, 15.43, 80.13, 15.58)
STEP = (1 / 9000, 1 / 9000)  # about 12 m


def slide(a, r, f):
    """Square min/max filter of radius r, one axis at a time."""
    for ax in (0, 1):
        p = np.pad(a, [(r, r) if i == ax else (0, 0) for i in (0, 1)], mode="edge")
        a = f(np.lib.stride_tricks.sliding_window_view(p, 2 * r + 1, axis=ax), axis=-1)
    return a


def blur(a, s):
    r = int(3 * s + 0.5)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
    k /= k.sum()
    for ax in (0, 1):
        p = np.pad(a, [(r, r) if i == ax else (0, 0) for i in (0, 1)], mode="edge")
        a = np.lib.stride_tricks.sliding_window_view(p, 2 * r + 1, axis=ax) @ k
    return a


src = [rasterio.open(p) for p in sorted((RAW / "dem").glob("*.tif"))]
dem, tr = merge(src, bounds=B)
z = dem[0].astype(float)  # one second of arc, about 30 m
print("surface", z.shape, "min/median/max", z.min().round(1), np.median(z).round(1), z.max().round(1))
ground = blur(slide(slide(z, 2, np.min), 2, np.max), 0.8)  # drops houses and tree groups
plain = blur(slide(slide(ground, 28, np.min), 28, np.max), 14)  # the level around each hill
rise = np.clip(ground - plain, 0, None)
# Little bumps are noise in the source: fade in between 5 and 12 m.
t = np.clip((blur(rise, 2) - 5) / 7, 0, 1)
rise = rise * t * t * (3 - 2 * t)
# On a true hill bring back the detail the house filter flattened.
detail = np.minimum(z, slide(z, 1, np.min) + 6) - ground
rise = np.clip(rise + blur(detail, 0.7) * np.clip((rise - 10) / 15, 0, 1), 0, None)
# Villages also stand a little proud in this data. Keep only true hills: whatever
# connects to a point more than 20 m above the plain.
keep = rise > 20
while True:
    grown = slide(keep.astype(float), 1, np.max).astype(bool) & (rise > 0.3)
    if (grown == keep).all():
        break
    keep = grown
rise = rise * blur(slide(keep.astype(float), 1, np.max), 0.7)
w, h = round((B[2] - B[0]) / STEP[0]), round((B[3] - B[1]) / STEP[1])
yy = (np.arange(h) + 0.5) / h * z.shape[0] - 0.5
xx = (np.arange(w) + 0.5) / w * z.shape[1] - 0.5
y0, x0 = np.clip(yy.astype(int), 0, z.shape[0] - 2), np.clip(xx.astype(int), 0, z.shape[1] - 2)
fy, fx = np.clip(yy - y0, 0, 1)[:, None], np.clip(xx - x0, 0, 1)[None]
R = lambda a, b: rise[np.ix_(y0 + a, x0 + b)]
fine = blur((R(0, 0) * (1 - fx) + R(0, 1) * fx) * (1 - fy) + (R(1, 0) * (1 - fx) + R(1, 1) * fx) * fy, 1.2)
fine[fine < 0.25] = 0
cm = np.clip(fine * 100, 0, 65535).astype(np.uint16)
img = np.dstack([cm >> 8, cm & 255, np.zeros_like(cm)]).astype(np.uint8)
Image.fromarray(img).save(OUT / "relief.png", optimize=True)
json.dump({"bounds": B, "size": [w, h]}, open(OUT / "relief.json", "w"))
print("relief", (w, h), "max", fine.max().round(1), "share raised", (fine > 0).mean().round(3), (OUT / "relief.png").stat().st_size // 1024, "KB")
if len(sys.argv) > 2:  # preview
    Image.fromarray(np.clip(fine * 2.2, 0, 255).astype(np.uint8)).save(sys.argv[2])
    Image.fromarray(np.clip((ground - ground.min()) * 3, 0, 255).astype(np.uint8)).resize((w, h)).save(sys.argv[2].replace(".png", "-g.png"))


# ------------------------------------------------------------ bridges
# Nobody has surveyed these heights. Each bridge gets the usual clearance for
# what it crosses, and the roads that meet it slope down at a normal grade.
import heapq  # noqa: E402
import math  # noqa: E402
from collections import defaultdict  # noqa: E402

from shapely.geometry import LineString  # noqa: E402
from shapely.strtree import STRtree  # noqa: E402

MX, MY = 111320 * math.cos(math.radians(15.51)), 110650
xy = lambda p: (p[0] * MX, p[1] * MY)
doc = json.load(open(OUT / "roads.json", encoding="utf-8"))
roads = doc["features"]
land = json.load(open(OUT / "land.json", encoding="utf-8"))["features"]
rails = [LineString([xy(p) for p in f["geometry"]["coordinates"]]) for f in land if f["properties"].get("k") == "rail"]
for f in roads:
    f["properties"].pop("z", None)
flat = [f for f in roads if not f["properties"].get("b") and f["properties"]["k"] not in ("path", "steps", "footway", "track")]
under = STRtree([LineString([xy(p) for p in f["geometry"]["coordinates"]]) for f in flat])
railtree = STRtree(rails)
key = lambda p: (round(p[0], 6), round(p[1], 6))
BIG = ("trunk", "primary", "secondary", "motorway")


def crosses(line, tree):
    """Does the bridge pass over one of these, away from its own ends?"""
    core = line.interpolate(0.12, normalized=True).buffer(0.1).union(line)
    for i in tree.query(line):
        hit = tree.geometries[i].intersection(line)
        if hit.is_empty:
            continue
        for g in getattr(hit, "geoms", [hit]):
            s = line.project(g.centroid) / max(line.length, 1)
            if 0.06 < s < 0.94:
                return True
    return False


deck = {}  # bridge feature -> height
groups = defaultdict(list)
for i, f in enumerate(roads):
    if not f["properties"].get("b"):
        continue
    line = LineString([xy(p) for p in f["geometry"]["coordinates"]])
    big = f["properties"]["k"] in BIG
    if crosses(line, railtree):
        h = 8.0
    elif line.length > 350:
        h = 6.8
    elif big and crosses(line, under):
        h = 6.2
    elif not big and crosses(line, under) and line.length > 45:
        h = 5.5
    else:
        h = 1.4 if line.length > 60 else 0.9 if line.length > 20 else 0.5
    deck[i] = h
# Bridges that meet end to end, and the two halves of one flyover, share a height.
for _ in range(4):
    ends = defaultdict(float)
    for i, h in deck.items():
        c = roads[i]["geometry"]["coordinates"]
        for p in (c[0], c[-1]):
            ends[key(p)] = max(ends[key(p)], h)
    for i in deck:
        c = roads[i]["geometry"]["coordinates"]
        near = max(ends[key(c[0])], ends[key(c[-1])])
        if near > 5:
            deck[i] = max(deck[i], near)
for i in list(deck):
    if deck[i] < 5:
        continue
    a = LineString([xy(p) for p in roads[i]["geometry"]["coordinates"]])
    for j in list(deck):
        if j != i and roads[j]["properties"].get("o") and roads[i]["properties"].get("o") and roads[j]["properties"].get("r") == roads[i]["properties"].get("r"):
            b = LineString([xy(p) for p in roads[j]["geometry"]["coordinates"]])
            if a.distance(b) < 25 and abs(a.length - b.length) < 40:
                deck[i] = deck[j] = max(deck[i], deck[j])

graph = defaultdict(list)
for f in roads:
    if f["properties"].get("b"):
        continue
    k = f["properties"]["k"]
    grade = 0.035 if k in BIG else 0.055 if k in ("tertiary", "unclassified") else 0.09
    c = f["geometry"]["coordinates"]
    for a, b in zip(c, c[1:]):
        d = math.dist(xy(a), xy(b)) * grade
        graph[key(a)].append((key(b), d))
        graph[key(b)].append((key(a), d))
top = {}
heap = []
for i, h in deck.items():
    c = roads[i]["geometry"]["coordinates"]
    size = LineString([xy(p) for p in c]).length
    # Town flyovers are mapped with their slopes, so both ends are near the ground.
    whole = roads[i]["properties"]["k"] != "trunk" and size > 600
    for p in (c[0], c[-1]):
        heapq.heappush(heap, (-(1.2 if whole else h), key(p)))
while heap:
    h, n = heapq.heappop(heap)
    if -h <= top.get(n, 0.05):
        continue
    top[n] = -h
    for m, drop in graph[n]:
        if -h - drop > top.get(m, 0.05):
            heapq.heappush(heap, (h + drop, m))


def smooth(t):
    return t * t * (3 - 2 * t)


raised = 0
for i, f in enumerate(roads):
    c = f["geometry"]["coordinates"]
    ends = [top.get(key(p), 0) for p in c]
    if i not in deck and max(ends) < 0.12:
        continue
    k = f["properties"]["k"]
    grade = 0.035 if k in BIG else 0.055 if k in ("tertiary", "unclassified") else 0.09
    # Cut long pieces so a slope can start and stop part way along them.
    out, z = [c[0]], [ends[0]]
    for a, b, za, zb in zip(c, c[1:], ends, ends[1:]):
        L = math.dist(xy(a), xy(b))
        n = max(1, math.ceil(L / 15))
        for s in range(1, n + 1):
            t = s / n
            if i in deck:
                v = za + (zb - za) * t
            else:  # whichever end's slope still reaches here
                v = max(0, za - grade * L * t, zb - grade * L * (1 - t))
            out.append([round(a[0] + (b[0] - a[0]) * t, 7), round(a[1] + (b[1] - a[1]) * t, 7)] if s < n else b)
            z.append(v)
    if i in deck:  # crown the deck between unequal ends
        line = [0]
        for a, b in zip(out, out[1:]):
            line.append(line[-1] + math.dist(xy(a), xy(b)))
        rise = grade * 1.2
        z = [max(v, min(deck[i], z[0] + rise * s, z[-1] + rise * (line[-1] - s))) for v, s in zip(z, line)]
    if max(z) < 0.12:
        continue
    f["geometry"]["coordinates"] = out
    f["properties"]["z"] = [round(v, 2) for v in z]
    raised += 1
# The ride follows the same decks and slopes.
at = defaultdict(list)
for i, f in enumerate(roads):
    for n, p in enumerate(f["geometry"]["coordinates"]):
        at[key(p)].append((i, n))
way = json.load(open(OUT / "route.json", encoding="utf-8"))
line = way["features"][0]
c, path, pz = line["geometry"]["coordinates"], [], []
for a, b in zip(c, c[1:]):
    cut = [a, b], [0, 0]
    for i, n in at[key(a)]:
        for j, m in at[key(b)]:
            if i == j and n != m:
                s = 1 if m > n else -1
                g, q = roads[i]["geometry"]["coordinates"], roads[i]["properties"].get("z") or [0] * len(roads[i]["geometry"]["coordinates"])
                cut = [g[v] for v in range(n, m + s, s)], [q[v] for v in range(n, m + s, s)]
    path += cut[0][:-1]
    pz += cut[1][:-1]
line["geometry"]["coordinates"] = path + [c[-1]]
line["properties"]["z"] = pz + [0]
json.dump(way, open(OUT / "route.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("route points", len(path) + 1, "highest", max(pz))
json.dump(doc, open(OUT / "roads.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
high = [f for f in roads if max(f["properties"].get("z", [0])) > 5]
print("raised", raised, "of", len(roads), "above 5 m", len(high), "km", round(sum(LineString([xy(p) for p in f["geometry"]["coordinates"]]).length for f in high) / 1000, 1))
for f in sorted(high, key=lambda f: -len(f["geometry"]["coordinates"]))[:14]:
    p = f["properties"]
    print(p["k"], p.get("n"), p.get("r"), "bridge" if p.get("b") else "ramp", max(p["z"]), "ends", p["z"][0], p["z"][-1])
