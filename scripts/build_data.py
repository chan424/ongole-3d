"""Turn the raw open-data downloads into the small files the map loads.

Usage: python scripts/build_data.py RAW_DIR
RAW_DIR is filled by scripts/fetch_sources.py. Output goes to site/data/.
"""
import heapq, json, math, re, sys
from pathlib import Path

import duckdb
import numpy as np
from rasterio.features import rasterize, shapes
from rasterio.transform import from_origin
from rasterio.warp import transform as warp
import shapely
from shapely.geometry import mapping, shape

RAW = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[1] / "site" / "data"
OUT.mkdir(parents=True, exist_ok=True)
W, S, E, N = 79.94, 15.44, 80.12, 15.57
STATION, CAMPUS = (80.0568, 15.4982), (79.9690, 15.5377)


def write(name, obj):
    p = OUT / name
    p.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{name:16} {p.stat().st_size / 1e6:6.2f} MB")


def fc(features):
    return {"type": "FeatureCollection", "features": features}


def feat(geom, **props):
    return {"type": "Feature", "properties": {k: v for k, v in props.items() if v not in (None, "")}, "geometry": geom}


def osm(name):
    return json.loads((RAW / name).read_text(encoding="utf-8"))["elements"]


def coords(way):
    return [[round(p["lon"], 6), round(p["lat"], 6)] for p in way["geometry"]]


# ---------------------------------------------------------------- buildings
rows = duckdb.connect().execute(
    f"select g, class, subtype, name from '{(RAW / 'buildings.parquet').as_posix()}'").fetchall()
z = np.load(RAW / "heights.npz")
H, (bx0, by0, bx1, by1), R = z["h"], z["b"], float(z["R"])
geoms, meta = [], []
for g, cls, sub, name in rows:
    s = shape(json.loads(g))
    for p in (s.geoms if s.geom_type == "MultiPolygon" else [s]):
        p = p.simplify(0.000002)
        if p.is_empty or p.geom_type != "Polygon":
            continue
        geoms.append(p)
        meta.append((cls, sub, name))

# Overture leaves out many outlines in the crowded middle of town. Add those that
# the combined Google and Microsoft set has, where no outline stands yet.
more = [shapely.make_valid(shape(json.loads(g))) for g, in duckdb.connect().execute(
    f"select g from '{(RAW / 'more_buildings.parquet').as_posix()}'").fetchall()]
have = shapely.make_valid(np.array(geoms))
i, j = shapely.STRtree(have).query(more, predicate="intersects")
over = np.zeros(len(more))
np.add.at(over, i, shapely.area(shapely.intersection(np.array(more)[i], have[j])))
under = {}
for a, b in zip(i, j):
    under.setdefault(a, []).append(b)
known = len(geoms)
for k, p in enumerate(more):
    if over[k] > 0.25 * p.area:
        continue
    if k in under:  # shave off the sliver that lies on a neighbour
        p = p.difference(shapely.union_all(have[under[k]]))
    p = max(getattr(p, "geoms", [p]), key=lambda q: q.area).simplify(0.000002)
    if p.geom_type == "Polygon" and not p.is_empty:
        geoms.append(p)
        meta.append((None, None, None))
print("outlines", known, "+", len(geoms) - known)

flat = np.concatenate([np.asarray(p.exterior.coords)[:, :2] for p in geoms])
ux, uy = map(np.asarray, warp("EPSG:4326", "EPSG:32644", flat[:, 0], flat[:, 1]))
rings, areas, i = [], [], 0
for p in geoms:
    n = len(p.exterior.coords)
    x, y = ux[i:i + n], uy[i:i + n]
    i += n
    rings.append({"type": "Polygon", "coordinates": [np.c_[x, y].tolist()]})
    areas.append(abs(np.dot(x[:-1] - x[0], y[1:] - y[0]) - np.dot(x[1:] - x[0], y[:-1] - y[0])) / 2)
label = rasterize(((r, k + 1) for k, r in enumerate(rings)), out_shape=H.shape,
                  transform=from_origin(bx0, by1, R, R), all_touched=True, dtype="int32")
m = (label > 0) & (H > 1.5)
lab, val = label[m], H[m]
o = np.lexsort((val, lab))
lab, val = lab[o], val[o]
start = np.searchsorted(lab, np.arange(1, len(geoms) + 1), "left")
end = np.searchsorted(lab, np.arange(1, len(geoms) + 1), "right")
cells = np.bincount(label.ravel(), minlength=len(geoms) + 1)[1:]
measured, feats, hs, grounds = 0, [], [], []


def blocks_inside(k):
    """Recover the separate blocks inside a campus outline from the height raster."""
    x, y = np.asarray(rings[k]["coordinates"][0]).T
    c0, c1 = int((x.min() - bx0) / R), int((x.max() - bx0) / R) + 1
    r0, r1 = int((by1 - y.max()) / R), int((by1 - y.min()) / R) + 1
    win, mask = H[r0:r1, c0:c1], label[r0:r1, c0:c1] == k + 1
    tf = from_origin(bx0 + c0 * R, by1 - r0 * R, R, R)
    for g, v in shapes(((win > 2.5) & mask).astype("uint8"), transform=tf):
        s = shape(g).simplify(2.2)
        if not v or s.area < 40 or s.geom_type != "Polygon":
            continue
        inside = win[rasterize([g], out_shape=win.shape, transform=tf) == 1]
        box = s.minimum_rotated_rectangle
        s = box if s.area / box.area > 0.72 else s
        gx, gy = np.asarray(s.exterior.coords).T
        lo, la = warp("EPSG:32644", "EPSG:4326", gx, gy)
        yield [[round(a, 6), round(b, 6)] for a, b in zip(lo, la)], round(s.area), float(np.percentile(inside, 80))


for k, p in enumerate(geoms):
    if areas[k] < 8:
        continue
    cnt = end[k] - start[k]
    if areas[k] > 5000 and cnt / max(cells[k], 1) < 0.6:  # an outline of grounds, not one building
        grounds.append(feat(mapping(p), k="campus", n=meta[k][2]))
        inner = list(blocks_inside(k))
        print("grounds:", meta[k][2], round(areas[k]), "m2 ->", len(inner), "blocks")
        for ring, a, h in inner:
            feats.append(feat({"type": "Polygon", "coordinates": [ring]}, h=round(max(2.8, h), 1), e=1, a=a, t="education" if "college" in (meta[k][2] or "").lower() else None, n=meta[k][2]))
        continue
    if cnt >= 2:
        h = float(val[start[k] + int(cnt * 0.8)])
        src = 1
        measured += 1
    else:  # no usable height sample: assume a single storey
        h, src = 3.2, 0
    h = round(max(2.8, h), 1)
    hs.append(h)
    cls, sub, name = meta[k]
    rs = [[[round(x, 6), round(y, 6)] for x, y in r.coords] for r in [p.exterior, *p.interiors]]
    feats.append(feat({"type": "Polygon", "coordinates": rs}, h=h, e=src,
                      a=round(areas[k]), t=(cls or sub), n=name))
write("buildings.json", fc(feats))
print("buildings", len(feats), "with sampled height", measured, "height pct", np.percentile(hs, [5, 50, 90, 99, 100]))
print("largest", sorted(((round(a), meta[k][2]) for k, a in enumerate(areas)), key=lambda t: -t[0])[:8])

# ------------------------------------------------------------ roads and land
ctx = osm("osm_context.json")
WIDTH = dict(motorway=11, trunk=10, trunk_link=6, primary=9, primary_link=6, secondary=8, tertiary=7, unclassified=5.5,
             residential=5, living_street=4.5, service=4, track=3, pedestrian=4, footway=2, path=1.5, steps=2,
             construction=7, road=5)
SPEED = dict(trunk=80, trunk_link=45, primary=60, primary_link=40, secondary=50, tertiary=40, unclassified=30,
             residential=22, living_street=15, service=12)
roads, areas_f, lines, graph, node = [], [], [], {}, {}
clean = lambda s: re.sub(r"\s+", " ", s).strip().replace("TRUNK Road", "Trunk Road") if s else None


def dist(a, b):
    k = math.cos(math.radians((a[1] + b[1]) / 2))
    return math.hypot((a[0] - b[0]) * k, a[1] - b[1]) * 111320


def add(a, b, w):
    graph.setdefault(a, []).append((b, w))
    graph.setdefault(b, [])


for w in ctx:
    t = w["tags"]
    if w["type"] == "relation":
        for mem in w.get("members", []):
            if mem.get("role") == "outer" and mem.get("geometry") and len(mem["geometry"]) > 3:
                c = coords(mem)
                if c[0] == c[-1]:
                    areas_f.append(feat({"type": "Polygon", "coordinates": [c]}, k="water", n=t.get("name")))
        continue
    c = coords(w)
    closed = len(c) > 3 and c[0] == c[-1]
    hw = t.get("highway")
    if hw and hw in WIDTH and t.get("area") != "yes":
        roads.append(feat({"type": "LineString", "coordinates": c}, k=hw.replace("_link", ""), w=WIDTH[hw],
                          n=clean(t.get("name")), r=t.get("ref") if re.match(r"^(NH|SH|MDR)\d", t.get("ref", "")) else None,
                          b=1 if t.get("bridge") else None,
                          o=1 if t.get("oneway") == "yes" else None))
        if hw in SPEED:
            for (ida, a), (idb, b) in zip(zip(map(tuple, c), c), zip(map(tuple, c[1:]), c[1:])):
                node[ida], node[idb] = a, b
                cost = dist(a, b) / SPEED[hw]
                if t.get("oneway") != "-1":
                    add(ida, idb, cost)
                if t.get("oneway") not in ("yes", "1"):
                    add(idb, ida, cost)
    elif t.get("railway") == "rail":
        lines.append(feat({"type": "LineString", "coordinates": c}, k="rail"))
    elif t.get("waterway") and not closed:
        lines.append(feat({"type": "LineString", "coordinates": c}, k="water", w=14 if t["waterway"] == "river" else 5,
                          n=t.get("name")))
    elif closed and "building" not in t:
        k = ("water" if t.get("natural") == "water" else
             "park" if t.get("leisure") in ("park", "pitch", "playground", "stadium") or t.get("natural") == "scrub" else
             "campus" if t.get("amenity") in ("college", "university", "school", "hospital") else
             "industrial" if t.get("landuse") in ("industrial", "commercial") else
             "town" if t.get("landuse") == "residential" else None)
        if k:
            areas_f.append(feat({"type": "Polygon", "coordinates": [c]}, k=k, n=t.get("name")))
write("roads.json", fc(roads))
write("land.json", fc(areas_f + grounds + lines))

# ------------------------------------------------------ station -> campus route
def nearest(p):
    return min((n for n in graph if graph[n]), key=lambda n: dist(node[n], p))


src, dst = nearest(STATION), nearest(CAMPUS)
best, prev, q = {src: 0}, {}, [(0, src)]
while q:
    d, u = heapq.heappop(q)
    if u == dst:
        break
    if d > best[u]:
        continue
    for v, w in graph[u]:
        if d + w < best.get(v, 1e18):  # ways that share a node share its exact coordinates
            best[v], prev[v] = d + w, u
            heapq.heappush(q, (d + w, v))
path = [dst]
while path[-1] != src:
    path.append(prev[path[-1]])
line = [node[n] for n in reversed(path)]
km = sum(dist(a, b) for a, b in zip(line, line[1:])) / 1000
write("route.json", fc([feat({"type": "LineString", "coordinates": line}, name="Ongole station to SSN / RGUKT campus",
                             km=round(km, 1))]))
print("route km", round(km, 2), "points", len(line), "campus gap m", round(dist(line[-1], CAMPUS)))

# ------------------------------------------------------------- searchable places
GROUP = [("hospital|clinic|doctor|dentist|dental|medical|health|pharmacy|diagnostic", "Health"),
         ("college|university|school|learning|education|library", "Education"),
         ("temple|worship|church|mosque|shrine|hindu|christian|muslim|religio", "Worship"),
         ("restaurant|eatery|cafe|food|bakery|sweet|juice|coffee|beverage|dessert", "Food"),
         ("hotel|lodg|motel|hostel|guest", "Stay"),
         ("bank|atm|financial|insurance|credit", "Money"),
         ("cinema|theat|movie|stadium|park|arena|pitch|playground|event|sport|gym|fitness", "Leisure"),
         ("station|bus|transport|travel|fuel|gas_station|parking", "Transport"),
         ("government|police|post_office|townhall|courthouse|public|civic", "Civic"),
         ("shop|store|mall|market|dealer|retail|supermarket|clothes|electronics|jewel", "Shops")]


def group(cat):
    return next((g for pat, g in GROUP if re.search(pat, cat or "")), "Other")


places, seen = [], []


def add_place(name, cat, x, y, grp=None):
    name = clean(name)
    if not name or not (W <= x <= E and S <= y <= N):
        return
    key = re.sub(r"[^a-z0-9]", "", name.lower())
    if any(k == key and dist((x, y), q) < 250 for k, q in seen):
        return
    seen.append((key, (x, y)))
    places.append([name, grp or group(cat), round(x, 5), round(y, 5)])


for e in osm("osm_places.json"):  # localities first so they win duplicates
    t, c = e["tags"], e.get("center", e)
    if t.get("place") and t.get("name"):
        add_place(t["name"], "", c["lon"], c["lat"], "Area")
for e in osm("osm_poi.json"):
    t, c = e["tags"], e.get("center", e)
    cat = " ".join(t.get(k, "") for k in ("amenity", "shop", "tourism", "leisure", "office", "railway", "historic"))
    if cat.strip() and t["name"] != "SSN engineering college":
        add_place(t["name"], cat, c["lon"], c["lat"])
for n, c, x, y in duckdb.connect().execute(
        f"select names.primary, basic_category, x, y from '{(RAW / 'places.parquet').as_posix()}' "
        "where confidence >= 0.7 and basic_category is not null and names.primary is not null "
        "and coalesce(operating_status,'open') = 'open' order by confidence desc").fetchall():
    add_place(n, c, x, y)
write("places.json", places)
print("places", len(places))
