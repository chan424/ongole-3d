"""Download the open data that build_data.py turns into the map.

Usage: pip install -r scripts/requirements.txt
       python scripts/fetch_sources.py RAW_DIR
Nothing here needs an account or a key. Expect a few minutes.
Files already in RAW_DIR are kept, so run it again if a server was busy.
"""
import json, math, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import duckdb
import numpy as np
import rasterio
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds

RAW = Path(sys.argv[1])
RAW.mkdir(parents=True, exist_ok=True)
W, S, E, N = 79.94, 15.44, 80.12, 15.57
OVERTURE = "s3://overturemaps-us-west-2/release/2026-12-16.0"
HEIGHTS = "open-buildings-temporal-data"
# Google, Microsoft and OpenStreetMap footprints combined by VIDA; this file covers coastal Andhra.
MORE = ("https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/vida/google-microsoft-osm-open-buildings/"
        "geoparquet/by_country_s2/country_iso=IND/4200451077453119488.parquet")
BOX = f"({S},{W},{N},{E})"
KINDS = "amenity shop tourism historic leisure office railway public_transport healthcare building natural".split()
OSM = {
    "osm_context": "(" + "".join(f"way[{k}]{BOX};" for k in "highway railway waterway natural landuse leisure amenity".split())
    + f"relation[natural=water]{BOX};);out geom tags;",
    "osm_poi": "(" + "".join(f"nwr[name][{k}]{BOX};" for k in KINDS) + ");out center tags;",
    "osm_places": '(nwr["name"~"SSN|S\\\\.S\\\\.N|RGUKT|Rajiv Gandhi University|IIIT",i](15.3,79.8,15.7,80.25);'
    'node["place"](15.38,79.9,15.62,80.2););out center tags;',
}


OVERPASS = ("https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter")


def get(url, data=None):
    req = urllib.request.Request(url, data, {"User-Agent": "map-build/1.0"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def osm():
    for name, query in OSM.items():
        if (RAW / f"{name}.json").exists():
            continue
        body = urllib.parse.urlencode({"data": f"[out:json][timeout:80];{query}"}).encode()
        for attempt in range(6):  # the public server is often busy
            try:
                raw = get(OVERPASS[attempt % 2], body)
                if json.loads(raw).get("remark"):
                    raise OSError("query was cut short")
                break
            except (OSError, ValueError) as e:
                if attempt == 5:
                    raise
                print(name, "retrying:", e)
                time.sleep(10 * (attempt + 1))
        (RAW / f"{name}.json").write_bytes(raw)
        print(name, len(raw))


def overture(theme, kind, columns, out):
    if (RAW / out).exists():
        return
    db = duckdb.connect()
    db.execute("install httpfs; load httpfs; install spatial; load spatial; set s3_region='us-west-2'")
    db.execute(f"""copy (select {columns} from read_parquet('{OVERTURE}/theme={theme}/type={kind}/*', hive_partitioning=0)
        where bbox.xmin < {E} and bbox.xmax > {W} and bbox.ymin < {N} and bbox.ymax > {S})
        to '{(RAW / out).as_posix()}' (format parquet)""")
    print(out, "done")


def more_buildings():
    if (RAW / "more_buildings.parquet").exists():
        return
    db = duckdb.connect()
    db.execute("install httpfs; load httpfs; install spatial; load spatial")
    db.execute(f"""copy (select bf_source, confidence, ST_AsGeoJSON(geometry) g from read_parquet('{MORE}')
        where bbox.xmin < {E} and bbox.xmax > {W} and bbox.ymin < {N} and bbox.ymax > {S})
        to '{(RAW / "more_buildings.parquet").as_posix()}' (format parquet)""")
    print("more_buildings done")


def heights():
    """2023 building heights at 2 m, from the tiles of UTM zone 44 that touch the map."""
    if (RAW / "heights.npz").exists():
        return
    names, token = [], ""
    while token is not None:
        page = json.loads(get(f"https://storage.googleapis.com/storage/v1/b/{HEIGHTS}/o?prefix=v1/manifests/"
                              f"&maxResults=1000&fields=items(name),nextPageToken&pageToken={token}"))
        names += [i["name"] for i in page.get("items", []) if "32644" in i["name"] and "2023" in i["name"]]
        token = page.get("nextPageToken")
    b = transform_bounds("EPSG:4326", "EPSG:32644", W, S, E, N)
    with ThreadPoolExecutor(6) as pool:
        manifests = list(pool.map(lambda n: json.loads(get(f"https://storage.googleapis.com/{HEIGHTS}/{n}")), names))
    urls = set()
    for m in manifests:
        for s in (s for t in m["tilesets"] for s in t["sources"]):
            x, y = s["affineTransform"]["translateX"], s["affineTransform"]["translateY"]
            w, h = s["dimensions"]["width"] * 0.5, s["dimensions"]["height"] * 0.5
            if x < b[2] and x + w > b[0] and y > b[1] and y - h < b[3]:
                urls.add((m["uriPrefix"] + s["uris"][0]).replace("gs://", "https://storage.googleapis.com/"))
    step = 2.0
    grid = np.zeros((int((b[3] - b[1]) / step), int((b[2] - b[0]) / step)), "f4")

    def read(url):
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY=3), rasterio.open("/vsicurl/" + url) as r:
            x0, y0, x1, y1 = max(b[0], r.bounds.left), max(b[1], r.bounds.bottom), min(b[2], r.bounds.right), min(b[3], r.bounds.top)
            if x0 >= x1 or y0 >= y1:
                return None
            band = next((i for i, d in enumerate(r.descriptions, 1) if d and "height" in d), 2)
            a = r.read(band, window=from_bounds(x0, y0, x1, y1, r.transform), out_shape=(int((y1 - y0) / step), int((x1 - x0) / step)))
            return a, int((x0 - b[0]) / step), int((b[3] - y1) / step)

    with ThreadPoolExecutor(6) as pool:
        for part in filter(None, pool.map(read, sorted(urls))):
            a, c, r = part
            a = np.nan_to_num(a)
            a = np.where(a > 200, 0, a)
            sub = grid[r:r + a.shape[0], c:c + a.shape[1]]
            np.maximum(sub, a[:sub.shape[0], :sub.shape[1]], out=sub)
    np.savez_compressed(RAW / "heights.npz", h=grid, b=np.array(b), R=step)
    print("heights.npz", int((grid > 1).sum()), "cells with a building")


def canopy():
    """Tree heights at 1 m from Meta and WRI's canopy map (one zoom-9 tile covers the town)."""
    if (RAW / "canopy.npz").exists():
        return
    r = 6378137
    mx, my = lambda lng: math.radians(lng) * r, lambda lat: r * math.asinh(math.tan(math.radians(lat)))
    url = "https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/123312003.tif"
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY=3), rasterio.open("/vsicurl/" + url) as f:
        c = f.read(1, window=from_bounds(mx(W), my(S), mx(E), my(N), f.transform))
        np.savez_compressed(RAW / "canopy.npz", c=c, res=f.res[0], x0=mx(W), y1=my(N))
    print("canopy.npz", c.shape)


def land():
    """Copernicus GLO-30 height tiles, for the hills."""
    (RAW / "dem").mkdir(exist_ok=True)
    for lng in (79, 80):
        name = f"Copernicus_DSM_COG_10_N15_00_E{lng:03d}_00_DEM"
        if not (RAW / "dem" / f"{name}.tif").exists():
            (RAW / "dem" / f"{name}.tif").write_bytes(get(f"https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif"))


if __name__ == "__main__":
    with ThreadPoolExecutor(4) as pool:
        jobs = [
            pool.submit(osm),
            pool.submit(heights),
            pool.submit(more_buildings),
            pool.submit(canopy),
            pool.submit(land),
            pool.submit(overture, "buildings", "building", "class, subtype, names.primary as name, ST_AsGeoJSON(geometry) g", "buildings.parquet"),
            pool.submit(overture, "places", "place", "* exclude (geometry), ST_X(geometry) x, ST_Y(geometry) y", "places.parquet"),
        ]
        for job in jobs:
            job.result()
