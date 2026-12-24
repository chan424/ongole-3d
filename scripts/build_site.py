"""Assemble the published site: explorer page + data + a locked-down GeoLibre.

Usage: python scripts/build_site.py https://owner.github.io/repo/ [--wheel FILE]
Uses only the Python standard library. Output goes to dist/.
"""
import argparse, hashlib, io, json, re, shutil, subprocess, sys, urllib.request, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
VERSION = "3.15.0"
WHEEL = f"geolibre-{VERSION}-py3-none-any.whl"
SHA256 = "409b98f0d6c631683bc4348f6f64673cb79041ca5a1f2bab1a15b803f965f50c"
PREFIX = "geolibre/static/app/"
# Engines this viewer never starts: SQL, AI, Python, geoprocessing, Cesium.
SKIP = re.compile(r"^(cesium/|pyodide/|whitebox-|assets/(duckdb-|geolibre-cli-|geolibre_wasm|ort-wasm).*\.wasm$)")
IMAGERY = "https://wayback.maptiles.arcgis.com https://wayback-a.maptiles.arcgis.com https://wayback-b.maptiles.arcgis.com"
TERRAIN = "https://s3.amazonaws.com https://tiles.mapterhorn.com"
APP_CSP = ("default-src 'self'; script-src 'self' blob: 'unsafe-eval' 'wasm-unsafe-eval'; worker-src 'self' blob:; "
           "style-src 'self' 'unsafe-inline'; font-src 'self' data:; "
           f"img-src 'self' data: blob: {IMAGERY} {TERRAIN}; connect-src 'self' data: blob: {IMAGERY} {TERRAIN}; "
           "object-src 'none'; base-uri 'self'; form-action 'none'")

ap = argparse.ArgumentParser()
ap.add_argument("base", help="public URL of the site")
ap.add_argument("--wheel", type=Path, help="already downloaded GeoLibre wheel")
ap.add_argument("--keep-app", action="store_true", help="reuse dist/app from the last build")
ap.add_argument("--no-news", action="store_true", help="skip the headlines")
args = ap.parse_args()
base = args.base.rstrip("/") + "/"


def wheel_bytes():
    if args.wheel:
        data = args.wheel.read_bytes()
    else:
        with urllib.request.urlopen(f"https://pypi.org/pypi/geolibre/{VERSION}/json", timeout=60) as r:
            url = next(u["url"] for u in json.load(r)["urls"] if u["filename"] == WHEEL)
        with urllib.request.urlopen(url, timeout=300) as r:
            data = r.read()
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise SystemExit("GeoLibre download does not match the pinned SHA-256; refusing to build.")
    return data


def sub_once(pattern, repl, text, what):
    text, n = re.subn(pattern, repl, text)
    if n != 1:
        raise SystemExit(f"{what}: expected one match, found {n}. GeoLibre's build changed; review before upgrading.")
    return text


app = DIST / "app"


def unpack():
    """Extract GeoLibre and make the few build-time changes it needs."""
    with zipfile.ZipFile(io.BytesIO(wheel_bytes())) as z:
        for name in z.namelist():
            rel = name.removeprefix(PREFIX)
            if rel == name or name.endswith("/") or SKIP.match(rel):
                continue
            target = (app / rel).resolve()
            if not target.is_relative_to(app.resolve()):
                raise SystemExit(f"unsafe path in wheel: {name}")
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(z.read(name))

    # Register our plugin the way GeoLibre's own build registers bundled plugins:
    # its list of baked-in manifests is empty in the stock build.
    patched = basemaps = 0
    DEFAULT_BASEMAP = "https://tiles.openfreemap.org/styles/liberty"
    for js in (app / "assets").glob("*.js"):
        text = js.read_text(encoding="utf-8")
        if DEFAULT_BASEMAP in text:  # start on our own basemap instead of a third-party one
            text = text.replace(DEFAULT_BASEMAP, base + "data/basemap.style.json")
            js.write_text(text, encoding="utf-8")
            basemaps += 1
        hook = r"return [\w$]+(\.map\((\w+)=>new URL\(\2,new URL\()"
        if re.search(hook, text):
            js.write_text(sub_once(hook, r'return["plugins/ongole-explorer/plugin.json"]\1', text, "plugin hook"),
                          encoding="utf-8")
            patched += 1
    if patched != 1 or not basemaps:
        raise SystemExit(f"plugin hook found in {patched} files (expected 1), default basemap in {basemaps}")

    page = app / "index.html"
    html = sub_once(r'(<meta charset="UTF-8" />)',
                    lambda m: f'{m[1]}\n    <meta http-equiv="Content-Security-Policy" content="{APP_CSP}" />\n'
                              '    <meta name="robots" content="noindex" />\n'
                              '    <script src="./plugins/ongole-explorer/smooth.js"></script>', page.read_text(encoding="utf-8"), "app page")
    page.write_text(html, encoding="utf-8")


if not args.keep_app:
    shutil.rmtree(DIST, ignore_errors=True)
    unpack()
shutil.copytree(ROOT / "site", DIST, dirs_exist_ok=True)
shutil.copytree(ROOT / "plugin" / "ongole-explorer", app / "plugins" / "ongole-explorer", dirs_exist_ok=True)
entry = json.loads((app / "plugins/ongole-explorer/plugin.json").read_text(encoding="utf-8"))["entry"]
if not (app / "plugins/ongole-explorer" / entry).is_file():
    raise SystemExit(f"plugin file missing: {entry}")
shutil.copy(ROOT / "config" / "deployment.json", app / "deployment.json")
# An empty local registry, so visitors' browsers never ask GeoLibre's servers.
(app / "plugins" / "registry.json").write_text('{"version":1,"plugins":[]}', encoding="utf-8")
(app / "plugins" / "blocklist.json").write_text('{"version":1,"blocked":[]}', encoding="utf-8")


for name in ("ongole.geolibre.json", "basemap.style.json"):
    doc = json.loads((ROOT / "config" / name).read_text(encoding="utf-8").replace("{{BASE}}", base))
    for layer in doc["layers"]:  # small layers travel inside the project file
        if layer.get("id") in ("route", "landmarks") and layer["type"] == "geojson":
            layer["source"] = {"type": "geojson"}
            layer["geojson"] = json.loads((ROOT / "site" / "data" / f"{layer['id']}.json").read_text(encoding="utf-8"))
    out = DIST / "data" / name
    out.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    if name == "ongole.geolibre.json":  # the explorer page draws the buildings itself, so GeoLibre need not hold them too
        doc["layers"] = [layer for layer in doc["layers"] if layer.get("id") != "buildings"]
        doc["basemapStyleUrl"] = base + "data/explore.style.json"
        (DIST / "data" / "explore.geolibre.json").write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    else:  # MapLibre waits for every tile in view before it reports ready: the page turns the photo on afterwards
        for layer in doc["layers"]:
            if layer.get("source") == "sat":
                layer.setdefault("layout", {})["visibility"] = "none"
        (DIST / "data" / "explore.style.json").write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

places = json.loads((DIST / "data" / "places.json").read_text(encoding="utf-8"))
(DIST / "data" / "areas.json").write_text(json.dumps({"type": "FeatureCollection", "features": [
    {"type": "Feature", "properties": {"n": n}, "geometry": {"type": "Point", "coordinates": [x, y]}}
    for n, g, x, y in places if g == "Area"]}, ensure_ascii=False), encoding="utf-8")

# Headlines are gathered afresh for each build; the last list stands in if that fails.
if not args.no_news:
    subprocess.run([sys.executable, str(ROOT / "scripts" / "build_news.py"), str(DIST / "data" / "news.json"), "--previous", base + "data/news.json"], check=False)
if not (DIST / "data" / "news.json").is_file():
    (DIST / "data" / "news.json").write_text('{"at":"2026-01-01T00:00Z","items":[]}', encoding="utf-8")

(DIST / ".nojekyll").touch()

def harden():
    """Ship a minified production bundle: no source maps, no comments, no debug globals."""
    assets = DIST / "assets"
    entry = assets / "app.js"
    cmd = ["esbuild", str(entry), "--bundle", "--minify", "--format=esm", "--legal-comments=none",
           "--drop:console", "--drop:debugger", "--allow-overwrite", f"--outfile={entry}"]
    try:
        subprocess.run(cmd, check=True)
    except FileNotFoundError:
        subprocess.run(["npx", "--yes", "esbuild", *cmd[1:]], check=True)
    keep = {"app.js", "app.css", "about.css", "icon.svg", "materials.webp", "OFL.txt",
            "anek-telugu-latin.woff2", "anek-telugu-telugu.woff2"}
    for path in assets.iterdir():
        if path.suffix in {".js", ".map"} and path.name not in keep:
            path.unlink()
        if path.suffix == ".map":
            path.unlink()
    plugin = app / "plugins" / "ongole-explorer"
    for js in plugin.rglob("*.js"):
        try:
            subprocess.run(["esbuild", str(js), "--minify", "--legal-comments=none", "--drop:console", "--allow-overwrite", f"--outfile={js}"], check=True)
        except FileNotFoundError:
            subprocess.run(["npx", "--yes", "esbuild", str(js), "--minify", "--legal-comments=none", "--drop:console", "--allow-overwrite", f"--outfile={js}"], check=True)
    leftover = list(DIST.rglob("*.map"))
    if leftover:
        raise SystemExit(f"source maps must not ship: {leftover}")

harden()
files = [f for f in DIST.rglob("*") if f.is_file()]
print(f"dist/: {len(files)} files, {sum(f.stat().st_size for f in files) / 1e6:.0f} MB for {base}")
