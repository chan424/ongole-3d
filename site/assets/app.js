import { World, BOUNDS, metres, heading } from "./world.js";
import { Mover } from "./mover.js";
import { townLayer } from "./town.js";
import { theme } from "./theme.js";
import { sun, weather, news, ago } from "./live.js";
import { outpostLayer, CampusWalk, DESTINATIONS } from "./outpost.js";
import { CAMPUSES, allCampusMarks, campusMarks } from "./campuses.js";
import { TIRUPATI, tirupatiMarks } from "./tirupati.js";
import { airQuality, aqiBand, airBlobs, peopleBlobs, paintHeat, istHour, SITES } from "./heat.js";
import { loadStreetView, createStreetView, streetViewPlaces } from "./streetview.js";
import { liveDisasters, paintDisasters, bannerText, topAlert, alertSignature, hitDisaster, stationStatus, stationAlerts, AP_VIEW, AP_BOUNDS, BASINS, CAMPUS_WX } from "./disasters.js";
import { AP_DISTRICTS, AP_PLACES, VILLAGE_CATEGORIES, apSearchPlaces, categoryCounts, filterApPlaces, formatPop, nearestRgukt } from "./ap-places.js";
import { paintVillages, hitVillage } from "./villages.js";
import { liveCorridors, paintTraffic, hitCorridor, trafficNote, filterCorridors, corridorFocus, TRAFFIC_FILTERS } from "./traffic.js";
import { allPotholes, paintPotholes, hitPothole, saveReport, deleteReport, clearReports, reloadReports, SEVERITIES, POTHOLE_FILTERS, potholeTowns, filterPotholes, potholeCounts, formatSaved } from "./potholes.js";

const $ = (id) => document.getElementById(id);
const CAMPUS = [79.969, 15.5377];
const CAMPUS_GATE = { x: 79.96907, y: 15.53635, bearing: 8, exact: true };
const TIMES = {
  morning: { night: 0, sun: [0.78, 0.22, 0.36], sky: ["#6aa4d8", "#f0d2b0", "#e4d8cc"] },
  noon: { night: 0, sun: [-0.18, 0.2, 0.94], sky: ["#3f86cf", "#dbe9f2", "#dbe4e8"] },
  golden: { night: 0.45, sun: [-0.82, 0.3, 0.2], sky: ["#3a4d78", "#e39a62", "#c9a48a"] },
  night: { night: 1, sun: [-0.8, 0.18, 0.3], sky: ["#141d3a", "#d98452", "#4a4152"] },
};
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = matchMedia("(pointer: coarse)").matches || matchMedia("(max-width: 768px)").matches;
const phone = () => matchMedia("(max-width: 768px)").matches;
const url = (p) => new URL(p, document.baseURI).href;
const json = async (p) => {
  const r = await fetch(url(p));
  if (!r.ok) throw new Error(`${p}: ${r.status}`);
  return r.json();
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const world = new World();
let map, app, mover, town, landmarks = [], places = [], photos = [], mode = "map", card = null, night = false, tourRun = 0;
let tod = "noon", region = "ongole", outpost = null, walker = null, airOn = false, peopleOn = false, airNow = null, heatTimer = 0;
let sv = null, svPlaces = [];
let alertsOn = false, alertNow = null, alertDismissed = false, alertCard = false, alertPick = null, alertDismissedSig = "";
let villagesOn = false, village = null, apAway = false, explorerOpen = false, villageCat = "All", villageDistrict = "All";
let trafficOn = false, potholesOn = false, trafficNow = [], roadPick = null;
let trafficPanelOpen = false, trafficFilter = "All", trafficStamp = "";
let potholePanelOpen = false, potholeSev = "All", potholeTown = "All", potholeStamp = "";
let reportMode = false, pendingPin = null, reportSeverity = "Moderate";
const campusPlaces = allCampusMarks();
const tirupatiPlaces = tirupatiMarks();
const villagePlaces = apSearchPlaces();
const away = () => region !== "ongole";
const destMeta = (id = region) => DESTINATIONS[id];

// ------------------------------------------------------------------ loading
function fail(message) {
  $("load").classList.add("fail");
  $("loadmsg").textContent = message;
  $("retry").hidden = false;
}
$("retry").onclick = () => location.reload();
const slow = setTimeout(() => ($("loadmsg").textContent = "Still loading. The first visit downloads the whole map."), 12000);
// Browsers pause drawing in background tabs, so count only the time the page is seen.
// On a slow line, keep waiting as long as files still arrive.
let seen = 0, arrived = 0;
const files = (w) => (w?.performance.setResourceTimingBufferSize(5000), w?.performance.getEntriesByType("resource").length ?? 0);
const dead = setInterval(() => {
  const now = files(window) + files($("map").contentWindow);
  if (now !== arrived) (arrived = now), (seen = 0);
  if (document.hidden || ++seen < 90) return;
  clearInterval(dead);
  fail("The map did not start. Check your connection and try again.");
}, 1000);

const engine = new Promise((resolve) => (window.ongoleExplorerReady = resolve)).then((e) => (performance.mark("ready:engine"), e));
const project = (name) => `?url=${encodeURIComponent(url(`data/${name}.geolibre.json`))}`;
if (!document.createElement("canvas").getContext("webgl2")) {
  clearInterval(dead);
  fail("This browser cannot show 3D maps. Try a current version of Chrome, Edge, Firefox or Safari.");
} else {
  $("map").src = `app/index.html${project("explore")}&maponly&theme=light`;
  $("open").href = `app/index.html${project("ongole")}&layout=viewer&theme=light`;
  boot().catch((e) => {
    console.error(e);
    clearInterval(dead);
    fail("Part of the map did not load. Check your connection and try again.");
  });
}

async function boot() {
  const extra = Promise.all([json("data/shift.json").catch(() => null), json("data/land.json").catch(() => null)]);
  const land = world.addRelief(url("data/relief")).catch((err) => console.warn("relief:", err.message)); // flat without it
  const [e, marks, list, shots, route, roads, buildings, trees, svRoute] = await Promise.all([engine, json("data/landmarks.json"), json("data/places.json"), json("data/photos.json").catch(() => []), json("data/route.json"), json("data/roads.json"), json("data/buildings.json"), fetch(url("data/trees.bin")).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null), loadStreetView(json).catch((err) => (console.warn("street view:", err.message), null))]);
  await land;
  performance.mark("ready:data");
  ({ map, app } = e);
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") window.ongole3d = { map, world, get mover() { return mover; }, get walker() { return walker; }, get mode() { return mode; }, get town() { return town; }, get outpost() { return outpost; }, get region() { return region; }, get sv() { return sv; }, heat: () => ({ airOn, peopleOn, region }), alerts: () => ({ alertsOn, alertNow }), villages: () => ({ villagesOn, village, apAway, explorerOpen, villageCat, villageDistrict, count: AP_PLACES.length }), roads: () => ({ trafficOn, potholesOn, trafficPanelOpen, potholePanelOpen, trafficFilter, potholeSev, potholeTown, reportMode, pendingPin, reports: reloadReports(), corridors: trafficNow.length, hotspots: allPotholes().length }) };
  landmarks = marks.features.map((f) => ({ ...f.properties, at: f.geometry.coordinates }));
  places = list;
  photos = shots;
  world.areas = list.filter((p) => p[1] === "Area");
  world.addRoads(roads);
  world.addBuildings(buildings);
  performance.mark("ready:index");
  // GeoLibre adds the project's layers after the map exists.
  const drawn = performance.now();
  while (!map.getStyle()?.layers?.some((l) => l.id === "layer-route-line")) {
    if (performance.now() - drawn > 45000) throw new Error("route layer missing");
    await sleep(80);
  }

  performance.mark("ready:layers");
  mover = new Mover(map, world);
  const way = route.features[0];
  mover.setRoute(way.geometry.coordinates.map((p, i) => [...p, way.properties.z?.[i] ?? 0]));
  mover.onmove = moved;
  const [shift, landmap] = await extra;
  town = townLayer(world, trees, places, { shift: shift ?? {}, rails: (landmap?.features ?? []).filter((f) => f.properties.k === "rail").map((f) => f.geometry.coordinates), way: way.geometry.coordinates });
  outpost = outpostLayer();
  walker = new CampusWalk(map, outpost);
  walker.onmove = () => (moved(), drawHeat());
  // GeoLibre rebuilds layers when its project state changes, so re-check ours.
  const keep = () => {
    if (!map.getLayer(town.id)) map.addLayer(town);
    if (outpost && !map.getLayer(outpost.id)) map.addLayer(outpost);
    sv?.ensureLayers();
    sv?.showRoute(region === "ongole");
    const order = map.getLayersOrder(); // unlike getStyle(), this lists our own layer
    if (order.indexOf("area-name") < Math.max(order.indexOf(town.id), order.indexOf("layer-route-line"))) for (const id of LABELS) map.moveLayer(id);
    if (needsApView()) map.setMinZoom(5);
    plain();
    ground();
  };
  keep();
  map.on("styledata", keep);
  app.setLayerVisibility?.("landmarks", false);
  map.setMaxBounds([BOUNDS[0] - 0.05, BOUNDS[1] - 0.05, BOUNDS[2] + 0.05, BOUNDS[3] + 0.05]);
  // This page has its own controls and credit line.
  const own = $("map").contentDocument.createElement("style");
  own.textContent = ".maplibregl-control-container{display:none}html,body,.maplibregl-map,.maplibregl-canvas-container,.maplibregl-canvas{touch-action:none}";
  $("map").contentDocument.head.append(own);
  sky();
  if (svRoute) {
    svPlaces = streetViewPlaces(svRoute);
    sv = createStreetView({
      map,
      url,
      route: svRoute,
      flyTo,
      onOpen: () => (stopTour(), showCard(null), openNow(false), mode !== "map" && go("map")),
      onClose: () => moved(),
    });
    sv.ensureLayers();
  }
  makeSigns();
  drawMini();
  liveNow();
  watchAlerts();
  map.on("move", moved);
  map.on("move", drawHeat);
  map.on("move", drawAlerts);
  map.on("move", drawVillages);
  map.on("move", drawTraffic);
  map.on("move", drawPotholes);
  measure();
  map.on("click", (ev) => {
    if (mode !== "map" && mode !== "orbit") return;
    if (potholesOn && reportMode) return dropPin(ev.lngLat);
    if (potholesOn) {
      const hole = hitPothole(map, ev.lngLat, visiblePotholes());
      if (hole) return showRoad(hole, "pothole");
    }
    if (trafficOn) {
      const corridor = hitCorridor(map, ev.lngLat, visibleCorridors());
      if (corridor) return showRoad(corridor, "traffic");
    }
    if (villagesOn) {
      const hit = hitVillage(map, ev.lngLat, 16, filterApPlaces({ category: villageCat, district: villageDistrict }));
      if (hit) return visitAp(hit);
    }
    if (alertsOn) {
      const hit = hitDisaster(map, ev.lngLat, alertNow);
      if (hit) return inspectDisaster(hit);
      showCard(null);
      return;
    }
    if (region === "ongole" && !apAway) {
      const i = sv?.hit(ev);
      if (i != null) return sv.start(i);
    }
    if (apAway) return;
    showCard({ name: streetAt(ev.lngLat.lng, ev.lngLat.lat) || "This spot", note: world.area(ev.lngLat.lng, ev.lngLat.lat), at: [ev.lngLat.lng, ev.lngLat.lat] });
  });
  addEventListener("wheel", zoomMap, { passive: false });
  for (const w of [window, $("map").contentWindow]) {
    w.addEventListener("wheel", (ev) => ev.ctrlKey && ev.preventDefault(), { passive: false });
    for (const g of ["gesturestart", "gesturechange"]) w.addEventListener(g, (ev) => ev.preventDefault(), { passive: false });
    w.addEventListener("keydown", keydown);
    w.addEventListener("keyup", (ev) => (mover?.keys.delete(ev.code), walker?.keys.delete(ev.code)));
    w.addEventListener("blur", () => releaseControls());
  }
  addEventListener("visibilitychange", () => document.hidden && releaseControls());
  addEventListener("pointercancel", () => releaseControls());
  addEventListener("touchcancel", () => releaseControls(), { passive: true });
  moved();
  if (!map.loaded()) await Promise.race([new Promise((r) => map.once("idle", r)), sleep(2500)]);
  clearTimeout(slow);
  clearInterval(dead);
  performance.mark("ready:shown");
  map.on("render", tune);
  map.on("move", rest);
  rest();
  $("load").classList.add("done");
  setTimeout(() => ($("load").hidden = true), 700);
  restore();
  restoreStreet();
}

// ------------------------------------------------------------ light and layers
function sky() {
  const t = TIMES[tod] ?? TIMES.noon;
  map.setSky(night
    ? { "sky-color": t.sky[0], "horizon-color": t.sky[1], "fog-color": t.sky[2], "sky-horizon-blend": 0.8, "horizon-fog-blend": 0.6, "fog-ground-blend": 0.9 }
    : { "sky-color": t.sky[0], "horizon-color": t.sky[1], "fog-color": t.sky[2], "sky-horizon-blend": 0.85, "horizon-fog-blend": 0.5, "fog-ground-blend": 0.92 });
}
function light() {
  liveSky();
  const t = TIMES[tod] ?? TIMES.noon;
  if (!live) {
    night = t.night >= 0.9;
    if (town) Object.assign(town, { night: t.night, sun: t.sun });
    if (outpost) Object.assign(outpost, { night: t.night, sun: t.sun });
  }
  map.setLight(night || t.night > 0.3 ? { anchor: "map", position: [1.4, 265, 70], color: "#ffb27a", intensity: 0.3 } : { anchor: "map", position: [1.4, 215, 38], color: "#fff6e6", intensity: 0.2 });
  sky();
  ground();
}
let photo = true;
const LABELS = ["road-name", "road-ref", "area-name"];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Colours and visibility of the map under the buildings, for the current view. */
function ground() {
  const eye = mode === "walk" || mode === "ride" || mode === "fly";
  const real = photo || eye; // at eye level the ground is always the photo
  Object.assign(town, { photo: real, street: eye });
  for (const [id, want] of Object.entries(theme({ night, photo: real, eye: mode === "walk" || mode === "ride", fly: mode === "fly" }))) {
    if (!map.getLayer(id)) continue;
    for (const [k, v] of Object.entries(want)) {
      if (k === "show") {
        const s = v ? "visible" : "none";
        if ((map.getLayoutProperty(id, "visibility") ?? "visible") !== s) map.setLayoutProperty(id, "visibility", s);
      } else if (!same(map.getPaintProperty(id, k), v)) map.setPaintProperty(id, k, v);
    }
  }
  map.triggerRepaint();
}
/** Our own town replaces GeoLibre's plain volumes. */
function plain() {
  for (const l of map.getStyle().layers) if (l.type === "fill-extrusion" && l.layout?.visibility !== "none") map.setLayoutProperty(l.id, "visibility", "none");
}

// --------------------------------------------------------------------- signs
const signs = [];
function makeSigns() {
  for (const m of [...landmarks, ...campusPlaces, ...tirupatiPlaces]) {
    const b = document.createElement("button");
    b.className = m.id === "campus" ? "sign end" : "sign";
    const s = document.createElement("span");
    const te = document.createElement("small");
    te.lang = "te";
    te.textContent = m.te;
    s.append(te, m.name);
    b.append(s);
    b.onclick = () => (stopTour(), visit(m));
    if (m.region && m.region !== "ongole") b.dataset.campus = m.region;
    $("signs").append(b);
    signs.push({ m, b, w: b.offsetWidth, h: b.offsetHeight });
  }
  // Where a real photograph was taken.
  for (const p of photos.filter((q) => !q.lm)) {
    const b = document.createElement("button");
    b.className = "shot";
    b.title = p.t;
    b.setAttribute("aria-label", `Photo: ${p.t}`);
    b.onclick = () => (stopTour(), visit({ name: p.t, at: p.at, note: world.area(...p.at), shots: [p] }));
    $("signs").append(b);
    signs.push({ m: { at: p.at }, b, w: b.offsetWidth, h: b.offsetHeight, shot: true });
  }
  document.fonts?.ready.then(() => signs.forEach((s) => ((s.w = s.b.offsetWidth), (s.h = s.b.offsetHeight))));
}
function placeSigns() {
  const W = innerWidth, H = innerHeight;
  const used = ["board", "view", "stone", "card", "now", "nameplate", "switch", "fly", "dest", "alertbar", "compass"].map((id) => $(id)?.getBoundingClientRect()).filter((r) => r?.width).map((r) => [r.x, r.y, r.width, r.height]);
  const street = mode === "walk" || mode === "fly" || mode === "ride";
    const eye = street ? (away() ? [walker.lng, walker.lat] : [mover.x, mover.y]) : map.getCenter().toArray();
    const face = street ? (away() ? walker.bearing + walker.look : mover.bearing + mover.look) : 0;
  const reach = mode === "walk" ? 700 : mode === "ride" ? 1200 : 4500;
  const near = signs.map((s) => ({ s, d: metres(eye, s.m.at) })).sort((a, b) => !!a.s.shot - !!b.s.shot || (b.s.m.id === "campus") - (a.s.m.id === "campus") || a.d - b.d);
  for (const { s, d } of near) {
    let ok = $("signs").hidden === false && !alertsOn;
    if (ok && needsApView() && map.getZoom() < 11) ok = false;
    if (ok && (s.m.campus || s.m.region === "tirupati") && (s.m.region ?? "ongole") !== region) ok = false;
    if (ok && street) {
      const off = Math.abs((((heading(eye, s.m.at) - face) % 360) + 540) % 360 - 180);
      ok = off < 70 && d < reach && d > 12;
    }
    let p;
    if (ok) {
      p = map.project(s.m.at);
      const k = street ? Math.max(0.62, 1.1 - d / (reach * 1.6)) : 1;
      const lift = street ? Math.min(H * 0.32, (H * 9) / Math.max(d, 20)) : 0;
      const box = [p.x - (s.w * k) / 2, p.y - s.h * k - lift, s.w * k, s.h * k];
      ok = p.x > -60 && p.x < W + 60 && p.y > 40 && p.y < H + 40 && !used.some((u) => box[0] < u[0] + u[2] && box[0] + box[2] > u[0] && box[1] < u[1] + u[3] && box[1] + box[3] > u[1]);
      if (ok) {
        used.push(box);
        s.b.style.transform = `translate(${box[0].toFixed(1)}px,${box[1].toFixed(1)}px) scale(${k.toFixed(3)})`;
      }
    }
    if (s.shown !== ok) {
      s.shown = ok;
      s.b.style.visibility = ok ? "visible" : "hidden";
    }
  }
}

// ------------------------------------------------------------ smoothness
// While moving, draw as sharply as the device can manage smoothly. Once the
// view rests, draw it at the full sharpness of the screen.
let sharpest = 1, sharp = 1, ratio = 0, resting = false, restTimer = 0, frames = [], lastFrame = 0;
/** Dots per page pixel this screen can show. Follows the browser's own zoom. */
function measure() {
  const most = touch ? 2.6e6 : 5e6; // dots in one picture
  sharpest = Math.max(0.8, Math.min(devicePixelRatio || 1, Math.sqrt(most / (innerWidth * innerHeight))));
  setSharp(true);
}
function setSharp(force) {
  const quick = Math.min(sharpest, touch ? 1.5 : 2, Math.sqrt((touch ? 1.1e6 : 3.2e6) / (innerWidth * innerHeight)));
  const next = resting ? sharpest : Math.max(quick * sharp, 0.7);
  if (!force && Math.abs(next - ratio) < 0.01) return;
  ratio = next;
  // In a frame of its own: this is often called while the map is drawing.
  cancelAnimationFrame(setSharp.frame);
  setSharp.frame = requestAnimationFrame(() => {
    setSharp.busy = true; // resizing the picture reports a move
    map.setPixelRatio(ratio);
    map.redraw();
    setSharp.busy = false;
  });
}
function rest() {
  if (setSharp.busy) return;
  if (resting) (resting = false), (frames = []), setSharp();
  clearTimeout(restTimer);
  restTimer = setTimeout(() => ((resting = true), setSharp()), 320);
}
function tune() {
  const now = performance.now(), gap = now - lastFrame;
  lastFrame = now;
  if (resting || gap > 200 || document.hidden) return void (frames = []); // paused, not slow
  frames.push(gap);
  if (frames.length < 45) return;
  const mid = frames.sort((a, b) => a - b)[22];
  frames = [];
  const next = mid > 27 ? Math.max(0.55, sharp - 0.14) : mid < 17.5 ? Math.min(1, sharp + 0.07) : sharp;
  if (next === sharp || (next > sharp && now < tune.wait)) return;
  if (next < sharp) tune.wait = now + 20000; // do not go straight back up
  sharp = next;
  setSharp();
}
// Pinching or Ctrl + wheel zooms the map, never the page: a stretched page
// would only show the same picture in bigger blocks.
function zoomMap(e) {
  if (!e.ctrlKey && !e.target.closest?.("#signs")) return;
  e.preventDefault();
  if ((mode !== "map" && mode !== "orbit") || e.target.id === "look") return;
  const r = $("map").getBoundingClientRect();
  map.jumpTo({ zoom: map.getZoom() - e.deltaY * (e.ctrlKey ? 0.01 : 0.0025), around: map.unproject([e.clientX - r.left, e.clientY - r.top]) });
}

// ---------------------------------------------------- readouts and mini map
const mini = document.createElement("canvas");
const MINI = 9000; // pixels per degree
function drawMini() {
  mini.width = (BOUNDS[2] - BOUNDS[0]) * MINI * 1.6;
  mini.height = (BOUNDS[3] - BOUNDS[1]) * MINI * 1.6;
  const c = mini.getContext("2d");
  c.fillStyle = "#d9dfcb";
  c.fillRect(0, 0, mini.width, mini.height);
  c.lineCap = c.lineJoin = "round";
  for (const pass of [0, 1])
    for (const f of world.roads) {
      const big = /trunk|primary|secondary/.test(f.properties.k);
      if (big !== !!pass) continue;
      c.strokeStyle = big ? "#e0a526" : "#fff";
      c.lineWidth = big ? 4 : 1.8;
      c.beginPath();
      for (const p of f.geometry.coordinates) c.lineTo(...miniXY(p[0], p[1]));
      c.stroke();
    }
  c.strokeStyle = "#0b6b3f";
  c.lineWidth = 3;
  c.beginPath();
  for (const p of mover.route) c.lineTo(...miniXY(p[0], p[1]));
  c.stroke();
}
const miniXY = (x, y) => [(x - BOUNDS[0]) * MINI * 1.6, (BOUNDS[3] - y) * MINI * 1.6];
function paintMini() {
  const c = $("mini").getContext("2d");
  const [x, y] = miniXY(mover.x, mover.y);
  const dir = ((mover.bearing + mover.look) * Math.PI) / 180;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = "#d9dfcb";
  c.fillRect(0, 0, 320, 320);
  c.translate(160, 160);
  c.rotate(-dir);
  c.scale(2.1, 2.1);
  c.drawImage(mini, -x, -y);
  c.setTransform(1, 0, 0, 1, 160, 160);
  c.fillStyle = "#c8322b";
  c.strokeStyle = "#fff";
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(0, -21);
  c.lineTo(15, 15);
  c.lineTo(0, 7);
  c.lineTo(-15, 15);
  c.closePath();
  c.stroke();
  c.fill();
}
function streetAt(x, y) {
  const r = world.road(x, y);
  if (!r || r.d > 30) return "";
  const named = r.p.n ? r : world.road(x, y, 1, (p) => p.n || p.r);
  const p = named && named.d < 18 ? named.p : r.p;
  return p.n ? p.n + (p.r ? ` (${p.r})` : "") : p.r ?? "";
}
let lastText = 0, queued = false;
function moved() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    placeSigns();
    sv?.placePins();
    const street = mode === "walk" || mode === "fly" || mode === "ride";
    const at = street ? (away() ? [walker.lng, walker.lat] : [mover.x, mover.y]) : map.getCenter().toArray();
    town.eye = street && !away() ? [mover.x, mover.y, mover.up] : null;
    $("n-tr").href = google.traffic(...at);
    $("needle").parentNode.style.transform = `rotate(${-map.getBearing()}deg)`;
    if (street && region === "ongole") paintMini();
    const now = performance.now();
    if (now - lastText < 180) return void setTimeout(moved, 190);
    lastText = now;
    const km = metres(at, CAMPUS) / 1000;
    $("km").textContent = km < 9.95 ? km.toFixed(1) : Math.round(km);
    if (street && away()) {
      $("street").textContent = destMeta().name;
      $("area").textContent = destMeta().place;
    } else if (street) {
      const area = world.area(...at);
      $("street").textContent = streetAt(...at) || area || "Ongole";
      $("area").textContent = $("street").textContent === area ? "" : area;
      if (mode === "ride") $("seek").value = Math.round((mover.s / mover.length) * 1000);
      if (mode === "ride" && mover.s >= mover.length - 12 && !mover.arrived) {
        mover.arrived = true;
        rideButton("Again");
        showCard(landmarks.find((l) => l.id === "campus"));
      }
    }
  });
}

// --------------------------------------------------------------------- modes
async function blink(change) {
  const run = going;
  $("fade").classList.add("on");
  await sleep(calm ? 0 : 230);
  if (run !== going) return $("fade").classList.remove("on");
  await change();
  if (run !== going) return $("fade").classList.remove("on");
  await Promise.race([new Promise((r) => map.once("idle", r)), sleep(900)]);
  $("fade").classList.remove("on");
}
const rideButton = (text) => (document.querySelector('[data-act="pause"]').textContent = text);
const HELP = {
  walk: ["W A S D or arrow keys to walk. Drag to look around. Shift to run.", "Use the pad to walk. Drag the view to look around."],
  fly: ["W A S D to fly. Drag to look. E and Q to rise and descend. Shift for speed.", "Use the pad to fly. Drag to look. Arrows change height."],
  ride: ["Drag to look around while riding.", "Drag to look around while riding."],
};
let helpTimer;
function hideHelp() {
  clearTimeout(helpTimer);
  $("help").style.opacity = 0;
  $("help").hidden = true;
}
function help(m) {
  clearTimeout(helpTimer);
  if (!HELP[m] || m === "ride" || phone() || !$("card").hidden) return hideHelp();
  $("help").hidden = false;
  $("help").style.opacity = 1;
  $("help").textContent = HELP[m][touch ? 1 : 0];
  helpTimer = setTimeout(() => ($("help").style.opacity = 0), 9000);
}
const HANDLERS = ["dragPan", "dragRotate", "scrollZoom", "boxZoom", "doubleClickZoom", "keyboard", "touchZoomRotate", "touchPitch"];
function steer(lock) {
  if (!map) return;
  for (const name of HANDLERS) {
    try {
      lock ? map[name]?.disable?.() : map[name]?.enable?.();
    } catch {}
  }
}
function setPlaces(on) {
  document.body.classList.toggle("places-open", Boolean(on));
  $("places-toggle")?.setAttribute("aria-expanded", String(Boolean(on)));
}
function releaseControls() {
  drag = null;
  padId = null;
  mover?.keys.clear();
  walker?.keys.clear();
  if (mover) mover.stick = [0, 0], (mover.lift = 0);
  if (walker) walker.stick = [0, 0], (walker.lift = 0);
  const knob = $("pad")?.firstElementChild;
  if (knob) knob.style.transform = "";
}
function ui(m) {
  mode = m;
  document.body.dataset.mode = m;
  const street = m === "walk" || m === "fly" || m === "ride";
  for (const b of document.querySelectorAll(".modes button")) b.setAttribute("aria-pressed", String(b.dataset.mode === m || (m === "map" && b.dataset.mode === "orbit" && orbiting)));
  $("nameplate").hidden = !street;
  $("ridebar").hidden = m !== "ride";
  if (trafficOn) drawTraffic();
  if (potholesOn) drawPotholes();
  $("pad").hidden = !(touch && (m === "walk" || m === "fly"));
  $("lift").hidden = !(touch && m === "fly");
  ground();
  document.querySelector('[data-act="satellite"]').disabled = m === "walk" || m === "ride" || m === "fly";
  help(m);
  $("view").classList.remove("open");
  document.querySelector('[data-act="menu"]').setAttribute("aria-expanded", "false");
  setPlaces(false);
  steer(street);
  if (street) showCard(null), openNow(false), hideHelp();
}
const stopTour = () => (tourRun++, mode === "tour" && ui("map"));
let going = 0, orbiting = false;

async function go(m, at) {
  const run = ++going;
  tourRun++;
  const from = mode;
  map.stop();
  releaseControls();
  walker?.stop();
  mover?.stop();
  orbiting = m === "orbit";
  if (m === "orbit") m = "map";
  if (away()) {
    if (m === "walk" || m === "fly") {
      ui(m);
      const c = map.getCenter();
      walker.start(region, at ? [at.x, at.y] : [c.lng, c.lat], m);
      $("street").textContent = destMeta().name;
      $("area").textContent = destMeta().place;
      return;
    }
    ui(orbiting ? "orbit" : "map");
    if (m === "map" || m === "fly" || m === "orbit") flyTo({ ...destView(), pitch: m === "fly" ? 70 : destView().pitch });
    return;
  }
  if (m === "tour") return leaveStreet(from, null).then(tour);
  if (m === "map") return leaveStreet(from, null);
  const wasStreet = from === "walk" || from === "fly" || from === "ride";
  let start = at ?? (wasStreet ? { x: mover.x, y: mover.y, z: mover.z, bearing: mover.bearing + mover.look } : null);
  if (!start) {
    const c = map.getCenter();
    start = { x: c.lng, y: c.lat, bearing: map.getBearing() };
  }
  if (m === "walk" && region === "ongole" && !(start.exact && !world.blocked(start.x, start.y, 1.7))) start = ontoRoad(start);
  ui(m);
  if (m === "ride") rideButton("Pause");
  await blink(() => {
    if (run !== going) return;
    map.setMaxBounds(null);
    map.setCenterClampedToGround(false);
    map.setMaxZoom(25);
    map.setMaxPitch(100);
    map.setVerticalFieldOfView(m === "fly" ? 45 : 55);
    mover.arrived = false;
    mover.start(m, start);
    // Bring the road network up close even when the walker starts far away.
    moved();
  });
}
function ontoRoad(p) {
  const r = world.road(p.x, p.y, 2, (q) => !/track|path|steps|construction/.test(q.k));
  if (!r) return p;
  const flip = Math.abs((((r.bearing - (p.bearing ?? 0)) % 360) + 540) % 360 - 180) > 90;
  return { ...p, x: r.at[0], y: r.at[1], bearing: r.bearing + (flip ? 180 : 0) };
}
async function leaveStreet(from, view) {
  const run = going;
  const wasStreet = from === "walk" || from === "fly" || from === "ride";
  ui(orbiting ? "orbit" : "map");
  if (walker?.running) walker.stop();
  if (!wasStreet) return;
  if (away()) return flyTo(destView());
  const at = [mover.x, mover.y], bearing = mover.bearing;
  mover.stop();
  await blink(() => {
    if (run !== going) return;
    map.setVerticalFieldOfView(36.87);
    map.setCenterClampedToGround(true);
    map.jumpTo({ elevation: 0, ...(view ?? { center: at, zoom: 16.4, pitch: 60, bearing }) });
    map.setMaxZoom(20);
    map.setMaxBounds([BOUNDS[0] - 0.05, BOUNDS[1] - 0.05, BOUNDS[2] + 0.05, BOUNDS[3] + 0.05]);
  });
}
const flyTo = (o) => (map.stop(), calm ? map.jumpTo(o) : map.flyTo({ duration: 3200, essential: true, ...o }));
function destView(id = region) {
  const view = destMeta(id).view;
  return view;
}
async function openStreetView(at) {
  if (!sv) return;
  if (region !== "ongole") await setRegion("ongole", false);
  if (mode !== "map" && mode !== "orbit") await go("map");
  if (Number.isInteger(at)) return sv.start(at);
  const c = map.getCenter();
  const i = sv.nearest(c.lng, c.lat);
  const f = sv.route.frames[i];
  sv.start(metres([c.lng, c.lat], [f.lng, f.lat]) < 900 ? i : 0);
}
async function visit(p, view = {}) {
  map.stop();
  releaseControls();
  if (p.sv != null) return openStreetView(p.sv);
  const dest = p.region ?? (p.at && (p.at[0] < BOUNDS[0] || p.at[0] > BOUNDS[2] || p.at[1] < BOUNDS[1] || p.at[1] > BOUNDS[3]) ? region : "ongole");
  if (dest !== region) await setRegion(dest, false);
  if (away()) {
    if (mode === "walk" || mode === "fly") {
      walker.stop();
      walker.start(region, p.at, mode);
      ui(mode);
    } else flyTo({ center: p.at, zoom: p.campus && String(p.id).endsWith("campus") ? 16.4 : region === "tirupati" ? 17.55 : 17.2, pitch: 58, bearing: map.getBearing() + 18, ...(p.view ?? (p.id === "tirupati" ? TIRUPATI.view : p.id === "tirumala-temple" ? TIRUPATI.temple : {})), ...view });
    if (mode === "map" || mode === "orbit" || mode === "tour") showCard(p);
    return;
  }
  if (mode === "walk" || mode === "fly" || mode === "ride") {
    const o = { x: p.at[0], y: p.at[1] - 0.0011, bearing: 0, alt: 70, pitch: 62 };
    await go(mode === "walk" ? "walk" : "fly", mode === "walk" ? { x: p.at[0], y: p.at[1] } : o);
  } else flyTo({ center: p.at, zoom: p.id === "campus" || p.campus ? 16.7 : 17, pitch: 62, bearing: map.getBearing() + 30, ...view });
  if (mode === "map" || mode === "orbit" || mode === "tour") showCard(p);
}
async function tour() {
  const run = ++tourRun;
  ui("tour");
  const order = ["station", "church", "temple", "stadium", "tank", "bus", "mall", "pernamitta", "campus"].map((id) => landmarks.find((l) => l.id === id));
  for (const m of order) {
    if (run !== tourRun) return;
    await visit(m);
    await sleep(calm ? 300 : 3400);
    if (run !== tourRun) return;
    if (!calm) map.rotateTo(map.getBearing() + 50, { duration: 6500, easing: (t) => t });
    await sleep(6600);
  }
  if (run === tourRun) ui("map");
}

// ---------------------------------------------------------------------- card
function showCard(p) {
  card = p;
  $("card").hidden = !p;
  document.body.classList.toggle("card-open", Boolean(p));
  if (p) hideHelp();
  if (!p) return;
  showVillage(null);
  showRoad(null);
  openNow(false);
  const mine = p.shots ?? photos.filter((q) => p.id && q.lm === p.id);
  $("c-photo").hidden = !mine.length;
  $("c-photo").replaceChildren(...(mine.length ? picture(mine) : []));
  $("c-sv").href = google.street(...p.at, map.getBearing());
  $("c-tr").href = google.traffic(...p.at);
  $("c-dir").href = google.route(...p.at);
  $("c-te").textContent = p.te ?? "";
  $("c-name").textContent = p.name;
  $("c-note").textContent = p.note ?? "";
}

/** A photo with its credit; more than one can be stepped through. */
function picture(list) {
  let i = 0;
  const img = new Image(), cap = document.createElement("figcaption"), by = document.createElement("a"), lic = document.createElement("a"), step = document.createElement("button");
  for (const a of [by, lic]) (a.target = "_blank"), (a.rel = "noopener");
  const show = () => {
    const p = list[i];
    img.width = p.w;
    img.height = p.h;
    img.src = url(`photos/${p.f}`);
    img.alt = p.t;
    by.textContent = p.by;
    by.href = p.page;
    lic.textContent = p.lic;
    lic.href = p.lu;
  };
  show();
  cap.append("Photo: ", by, ", ", lic);
  step.textContent = "Next photo";
  step.onclick = () => ((i = (i + 1) % list.length), show());
  return list.length > 1 ? [img, cap, step] : [img, cap];
}
const xy = (x, y) => `${(+y).toFixed(6)},${(+x).toFixed(6)}`;
const google = {
  street: (x, y, b = 0) => `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${xy(x, y)}&heading=${Math.round((((b + 180) % 360) + 360) % 360 - 180)}`,
  traffic: (x, y) => `https://www.google.com/maps/@?api=1&map_action=map&center=${xy(x, y)}&zoom=15&layer=traffic`,
  route: (x, y) => `https://www.google.com/maps/dir/?api=1&destination=${xy(x, y)}`,
};

// --------------------------------------------------------- what is on now
let sky3 = null, live = false;
/** Sun, night and cloud for the town: the real ones when Live sky is on. */
function liveSky() {
  const s = live ? sun() : null;
  if (s) night = s[2] < 0.02;
  // Between day and night the light slides from one to the other.
  const dusk = s ? Math.min(1, Math.max(0, (0.13 - s[2]) / 0.16)) : +night;
  const cloud = live && sky3?.cloud != null ? sky3.cloud / 100 : night ? 0.3 : 0.35;
  Object.assign(town, { night: dusk, sun: s && s[2] > 0.02 ? [s[0], s[1], Math.max(s[2], 0.3)] : null, cloud, dull: live && dusk < 0.9 ? Math.max(0, (cloud - 0.6) / 0.4) * 0.75 : 0 });
  for (const b of document.querySelectorAll('[data-act="tod"]')) {
    b.setAttribute("aria-pressed", String(!live && b.dataset.tod === tod));
    b.disabled = live;
  }
}
function openNow(on) {
  $("now").hidden = !on;
  $("nowbar").setAttribute("aria-expanded", String(on));
  if (on) $("card").hidden = true, (card = null), showVillage(null), nearby();
  if (map) placeSigns();
}
async function liveNow() {
  chips();
  news().then(showNews, () => showNews({ items: [] }));
  const check = async () => {
    try {
      sky3 = await weather();
      if (trafficOn) trafficNow = liveCorridors(undefined, undefined, wetRoads()), drawTraffic();
      const t = sky3.temp === null ? "" : `${Math.round(sky3.temp)}°`;
      $("nowtext").textContent = [t, sky3.sky].filter(Boolean).join(" ") || "Now in Ongole";
      $("n-sky").textContent = [t && `${t}C`, sky3.sky, sky3.wind !== null && `wind ${Math.round(sky3.wind)} km/h`].filter(Boolean).join(", ");
      $("n-air").textContent = sky3.air === null ? "" : `Air quality index ${Math.round(sky3.air)}, ${sky3.airWord}`;
      $("nowmore").textContent = sky3.air === null ? "News and places" : `Air ${Math.round(sky3.air)} · News and places`;
      if (live) light();
    } catch {
      if (!sky3) $("n-sky").textContent = "The weather service did not answer.";
    }
  };
  check();
  setInterval(() => !document.hidden && check(), 15 * 60e3);
  setInterval(() => live && !document.hidden && light(), 60e3);
}
function showNews({ items }) {
  const list = items.slice(0, 12);
  $("n-news").replaceChildren(
    ...(list.length ? list : [null]).map((s) => {
      const li = document.createElement("li");
      if (!s) return (li.textContent = "No recent headlines about Ongole."), li;
      const a = document.createElement("a"), small = document.createElement("small");
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      if (/[\u0c00-\u0c7f]/.test(s.title)) a.lang = "te";
      a.textContent = s.title;
      small.textContent = [s.kind !== "News" && s.kind, s.source, ago(s.at)].filter(Boolean).join(" · ");
      li.append(a, small);
      const spot = mentioned(s.title);
      if (spot) {
        const b = document.createElement("button");
        b.textContent = "Show on map";
        b.onclick = () => (stopTour(), visit(spot));
        li.append(b);
      }
      return li;
    }),
  );
}
/** A landmark or area a headline names, other than the town itself. */
function mentioned(title) {
  const t = ` ${title.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")} `;
  const words = { campus: ["rgukt", "iiit ongole"], station: ["railway station"], bus: ["bus stand", "bus station"], hospital: ["ggh", "rims", "government general hospital", "medical college"], stadium: ["stadium"], collector: ["collectorate"], church: ["jewett"], aku: ["andhra kesari university"], tank: ["rangarayudu"] };
  const m = landmarks.find((l) => words[l.id]?.some((w) => t.includes(` ${w} `)));
  if (m) return m;
  const a = world.areas.find(([n]) => n.length > 5 && t.includes(` ${n.toLowerCase()} `));
  return a ? { name: a[0], at: [a[2], a[3]], note: "Area" } : null;
}
const NEAR = { Food: "Food", Shops: "Shops", Leisure: "Leisure", Worship: "Temples", Health: "Hospitals", Stay: "Hotels" };
let kind = "Food";
function chips() {
  $("n-chips").replaceChildren(
    ...Object.entries(NEAR).map(([k, label]) => {
      const b = document.createElement("button");
      b.textContent = label;
      b.setAttribute("aria-pressed", String(k === kind));
      b.onclick = () => {
        kind = k;
        for (const o of $("n-chips").children) o.setAttribute("aria-pressed", String(o === b));
        nearby();
      };
      return b;
    }),
  );
}
function nearby() {
  const street = mode === "walk" || mode === "fly" || mode === "ride", at = street && region === "ongole" ? [mover.x, mover.y] : map.getCenter().toArray();
  const near = places.filter((p) => p[1] === kind).map(([name, group, x, y]) => ({ name, note: group, at: [x, y], d: metres(at, [x, y]) })).sort((a, b) => a.d - b.d).slice(0, 5);
  $("n-places").replaceChildren(
    ...near.map((p) => {
      const li = document.createElement("li"), b = document.createElement("button"), s = document.createElement("small");
      s.textContent = p.d < 950 ? `${Math.max(10, Math.round(p.d / 10) * 10)} m` : `${(p.d / 1000).toFixed(1)} km`;
      b.append(p.name, s);
      b.onclick = () => (stopTour(), visit(p));
      li.append(b);
      return li;
    }),
  );
}

// -------------------------------------------------------------------- search
let hits = [], pick = -1;
function search(q) {
  q = q.trim().toLowerCase();
  const box = $("results");
  if (!q) return closeSearch();
  const words = q.split(/\s+/);
    const all = [...svPlaces, ...campusPlaces.map((l) => ({ ...l, boost: 6, extra: `${l.te ?? ""} ${(l.aliases ?? []).join(" ")}` })), ...tirupatiPlaces.map((l) => ({ ...l, boost: 5, extra: `${l.te ?? ""} ${(l.aliases ?? []).join(" ")}` })), ...landmarks.map((l) => ({ ...l, boost: 3, extra: l.te })), ...villagePlaces, ...places.map(([name, group, x, y]) => ({ name, group, at: [x, y], boost: group === "Area" ? 1 : 0 }))];
  hits = all
    .map((p) => {
      const name = p.name.toLowerCase();
      const extra = `${p.extra ?? ""}`.toLowerCase();
      const aliases = (p.aliases ?? []).map((a) => String(a).toLowerCase());
      const n = `${name} ${extra} ${p.group ?? ""}`.toLowerCase();
      if (!words.every((w) => n.includes(w))) return null;
      const campusQuery = /rgukt|iiit|ssn|ongole|rk valley|nuzvid|srikakulam/.test(q);
      const villagePenalty = p.village && campusQuery ? -8 : 0;
      return { p, score: (name === q || aliases.includes(q) ? 20 : 0) + (aliases.includes(q) ? 16 : 0) + (name.startsWith(q) ? 8 : 0) + (name.includes(q) ? 6 : 0) + (extra.includes(q) ? 5 : 0) + (` ${n}`.includes(` ${words[0]}`) ? 2 : 0) + p.boost + villagePenalty };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.p.name.length - b.p.name.length)
    .slice(0, 10)
    .map((h) => h.p);
  pick = hits.length ? 0 : -1;
  box.replaceChildren(
    ...(hits.length ? hits : [null]).map((p, i) => {
      const li = document.createElement("li");
      if (!p) {
        li.className = "none";
        li.textContent = "No place with that name on this map.";
        return li;
      }
      li.id = `r${i}`;
      li.role = "option";
      li.setAttribute("aria-selected", String(i === pick));
      const nm = document.createElement("span");
      nm.className = "nm";
      nm.textContent = p.name;
      const s = document.createElement("small");
      s.textContent = p.group;
      li.append(nm, s);
      li.onpointerdown = (e) => (e.preventDefault(), choose(i));
      return li;
    }),
  );
  box.hidden = false;
  $("q").setAttribute("aria-expanded", "true");
  document.body.classList.add("search-open");
  mark();
}
function mark() {
  [...$("results").children].forEach((li, i) => li.setAttribute("aria-selected", String(i === pick)));
  pick >= 0 ? $("q").setAttribute("aria-activedescendant", `r${pick}`) : $("q").removeAttribute("aria-activedescendant");
}
function closeSearch() {
  $("results").hidden = true;
  $("q").setAttribute("aria-expanded", "false");
  document.body.classList.remove("search-open");
}
function choose(i) {
  const p = hits[i];
  if (!p) return;
  closeSearch();
  $("q").value = p.name;
  $("q").blur();
  stopTour();
  if (p.sv != null) return openStreetView(p.sv);
  if (p.village) return visitAp(p);
  visit({ ...p, note: p.note ?? [p.group === "Area" ? "" : p.group, world.area(...p.at)].filter(Boolean).join(", ") });
}
$("q").oninput = (e) => map && search(e.target.value);
$("q").onfocus = (e) => e.target.select();
$("q").onblur = closeSearch;
$("q").onkeydown = (e) => {
  e.stopPropagation();
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (hits.length) pick = (pick + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length;
    mark();
  } else if (e.key === "Enter") choose(pick);
  else if (e.key === "Escape") closeSearch(), e.target.blur();
};

// ------------------------------------------------------------------ controls
const MOVE = /^(Key[WASDQE]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right))$/;
function keydown(e) {
  if (sv?.key(e)) return;
  if (e.key === "Escape" && (reportMode || pendingPin || !$("reportcard").hidden)) return exitReport();
  if (e.key === "Escape" && !$("roadcard").hidden) return showRoad(null);
  if (e.key === "Escape" && !$("village").hidden) return showVillage(null);
  if (e.key === "Escape" && explorerOpen) return setExplorer(false);
  if (e.key === "Escape" && potholePanelOpen) return setPotholePanel(false);
  if (e.key === "Escape" && trafficPanelOpen) return setTrafficPanel(false);
  if (e.key === "Escape" && $("view").classList.contains("open")) return ($("view").classList.remove("open"), document.querySelector(".view .more")?.setAttribute("aria-expanded", "false"));
  if (e.key === "Escape" && !$("now").hidden) return openNow(false);
  if (e.key === "Escape" && document.body.classList.contains("places-open")) return setPlaces(false);
  if (e.key === "Escape" && mode !== "map" && mode !== "orbit") return void go("map");
  if (away() && (mode === "walk" || mode === "fly") && walker) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.("input")) return;
    if (!MOVE.test(e.code)) return;
    e.preventDefault();
    walker.keys.add(e.code);
      hideHelp();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || !(mode === "walk" || mode === "fly" || mode === "ride")) return;
  if (e.target.closest?.("input")) return;
  if (e.code === "Space" && e.target.closest?.("button")) return;
  if (!MOVE.test(e.code)) return;
  e.preventDefault();
  mover.keys.add(e.code);
  hideHelp();
}
let drag = null, padId = null;
const endLook = (e) => {
  if (e && drag && e.pointerId !== drag.id) return;
  drag = null;
};
$("look").onpointerdown = (e) => {
  hideHelp();
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  try { $("look").setPointerCapture(e.pointerId); } catch {}
};
$("look").onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  const k = 0.16;
  if (away()) walker.turnBy(-(e.clientX - drag.x) * k, (e.clientY - drag.y) * k);
  else mover.turnBy(-(e.clientX - drag.x) * k, (e.clientY - drag.y) * k);
  drag.x = e.clientX;
  drag.y = e.clientY;
};
$("look").onpointerup = $("look").onpointercancel = $("look").onlostpointercapture = endLook;
$("look").addEventListener("touchend", endLook, { passive: true });
$("look").addEventListener("touchcancel", endLook, { passive: true });
$("look").addEventListener("wheel", (e) => {
  e.preventDefault();
  if (mode !== "fly") return;
  if (away() && walker) walker.alt = Math.max(8, Math.min(900, walker.alt * Math.exp(e.deltaY * 0.0012))), walker.place();
  else mover.alt = Math.max(6, Math.min(900, mover.alt * Math.exp(e.deltaY * 0.0012))), (mover.dirty = true);
}, { passive: false });
const pad = $("pad");
const stick = (e) => {
  const r = pad.getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / 45, y = (e.clientY - r.top - r.height / 2) / 45;
  const l = Math.max(1, Math.hypot(x, y));
  if (walker && away()) walker.stick = [x / l, y / l];
  else if (mover) mover.stick = [x / l, y / l];
  pad.firstElementChild.style.transform = `translate(${(x / l) * 37}px,${(y / l) * 37}px)`;
};
const endPad = (e) => {
  if (e && padId != null && e.pointerId !== padId) return;
  padId = null;
  if (mover) mover.stick = [0, 0];
  if (walker) walker.stick = [0, 0];
  pad.firstElementChild.style.transform = "";
};
pad.onpointerdown = (e) => {
  hideHelp();
  padId = e.pointerId;
  try { pad.setPointerCapture(e.pointerId); } catch {}
  stick(e);
};
pad.onpointermove = (e) => padId === e.pointerId && stick(e);
pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = endPad;
pad.addEventListener("touchend", endPad, { passive: true });
pad.addEventListener("touchcancel", endPad, { passive: true });
for (const b of document.querySelectorAll("[data-lift]")) {
  b.onpointerdown = (e) => {
    e.preventDefault();
    const v = +b.dataset.lift;
    if (away() && walker) walker.lift = v;
    else if (mover) mover.lift = v;
  };
  b.onpointerup = b.onpointerleave = b.onpointercancel = b.onlostpointercapture = () => {
    if (mover) mover.lift = 0;
    if (walker) walker.lift = 0;
  };
}
$("seek").oninput = (e) => ((mover.s = (e.target.value / 1000) * mover.length), (mover.arrived = false), (mover.dirty = true), rideButton(mover.paused ? "Go" : "Pause"));
$("stone").onclick = () => map && (stopTour(), visit(region === "ongole" ? landmarks.find((l) => l.id === "campus") : region === "tirupati" ? tirupatiPlaces[1] : campusMarks(region)[0]));
for (const b of document.querySelectorAll(".modes button")) b.onclick = () => map && (b.blur(), go(b.dataset.mode));

const toggle = (b) => {
  const on = b.getAttribute("aria-pressed") !== "true";
  b.setAttribute("aria-pressed", String(on));
  return on;
};
const ACT = {
  tod: (b) => {
    tod = b.dataset.tod;
    live = false;
    document.querySelector('[data-act="live"]')?.setAttribute("aria-pressed", "false");
    light();
    paintLegend();
  },
  air: async (b) => {
    airOn = toggle(b);
    if (airOn) airNow = await airQuality(region);
    drawHeat();
    paintLegend();
    $("view").classList.remove("open");
  },
  people: async (b) => {
    peopleOn = toggle(b);
    if (peopleOn) await enterApView(true);
    else await leaveApView();
    drawHeat();
    paintLegend();
    $("view").classList.remove("open");
  },
  villages: async (b) => {
    villagesOn = toggle(b);
    if (villagesOn) {
      explorerOpen = true;
      await enterApView(true);
    } else {
      explorerOpen = false;
      showVillage(null);
      await leaveApView();
    }
    drawVillages();
    $("view").classList.remove("open");
  },
  alerts: async (b) => {
    const on = b.getAttribute("aria-pressed") !== "true";
    await setAlerts(on);
    $("view").classList.remove("open");
  },
  traffic: async (b) => {
    trafficOn = toggle(b);
    if (trafficOn) {
      trafficPanelOpen = true;
      if (phone()) potholePanelOpen = false;
      trafficNow = liveCorridors(undefined, undefined, wetRoads());
      await enterApView(true);
    } else {
      trafficPanelOpen = false;
      showRoad(null);
      await leaveApView();
    }
    drawTraffic();
    $("view").classList.remove("open");
  },
  potholes: async (b) => {
    potholesOn = toggle(b);
    if (potholesOn) {
      potholePanelOpen = true;
      if (phone()) trafficPanelOpen = false;
      await enterApView(true);
    } else {
      potholePanelOpen = false;
      exitReport();
      showRoad(null);
      await leaveApView();
    }
    drawPotholes();
    $("view").classList.remove("open");
  },
  "report-pothole": () => setReportMode(!reportMode),
  "save-report": () => commitReport(),
  "cancel-report": () => exitReport(),
  "close-road": () => showRoad(null),
  "delete-report": () => {
    if (roadPick?.user && deleteReport(roadPick.id)) showRoad(null), (potholeStamp = ""), drawPotholes();
  },
  "clear-reports": () => {
    if (clearReports()) {
      if (roadPick?.user) showRoad(null);
      potholeStamp = "";
      drawPotholes();
    }
  },
  "close-traffic-explorer": () => setTrafficPanel(false),
  "open-traffic-explorer": () => setTrafficPanel(true),
  "close-pothole-explorer": () => setPotholePanel(false),
  "open-pothole-explorer": () => setPotholePanel(true),
  "dismiss-alert": () => {
    alertDismissed = true;
    alertDismissedSig = alertSignature(alertNow);
    $("alertbar").hidden = true;
  },
  "open-alert": async () => {
    if (!alertsOn) await setAlerts(true);
    else {
      alertCard = true;
      paintAlertCard();
    }
    const top = topAlert(alertNow);
    if (top?.at) flyTo({ center: top.at, zoom: 8.1, pitch: 36, bearing: 0 });
  },
  "close-alert": () => {
    alertCard = false;
    alertPick = null;
    $("alertcard").hidden = true;
  },
  "fly-station": (b) => flyDisasterStation(b.dataset.id),
  "fly-alert": (b) => flyDisasterAlert(+b.dataset.idx),
  satellite: (b) => ((photo = toggle(b)), ground()),
  signs: (b) => (($("signs").hidden = !toggle(b)), placeSigns()),
  live: (b) => {
    live = toggle(b);
    if (!live) tod = "noon", night = false;
    light();
  },
  menu: (b) => b.setAttribute("aria-expanded", String($("view").classList.toggle("open"))),
  now: () => openNow($("now").hidden),
  sv: () => openStreetView(),
  streetview: () => {
    const street = mode === "walk" || mode === "fly" || mode === "ride", c = map.getCenter();
    const here = street && region === "ongole" ? [mover.x, mover.y, mover.bearing + mover.look] : [c.lng, c.lat, map.getBearing()];
    window.open(google.street(...here), "_blank", "noopener");
  },
  in: () => map.zoomIn(),
  out: () => map.zoomOut(),
  north: () => map.easeTo({ bearing: 0 }),
  close: () => (stopTour(), showCard(null)),
  "close-village": () => showVillage(null),
  "close-explorer": () => setExplorer(false),
  "open-explorer": () => setExplorer(true),
  "fly-nearest-rgukt": () => flyNearestRgukt(),
  "back-ongole": () => backToOngole(),
  "walk-here": () => card && go("walk", { x: card.at[0], y: card.at[1], bearing: map.getBearing() }),
  "fly-here": () => card && go("fly", { x: card.at[0], y: card.at[1] - 0.0016, bearing: 0, alt: 80, pitch: 66 }),
  pause: () => {
    if (mover.arrived) return void go("ride");
    mover.paused = !mover.paused;
    rideButton(mover.paused ? "Go" : "Pause");
  },
  speed: (b) => ((mover.speed = { 1: 2, 2: 4, 4: 1 }[mover.speed]), (b.textContent = `${mover.speed}×`)),
  share: async (b) => {
    const u = `${location.origin}${location.pathname}${state()}`;
    history.replaceState(null, "", u);
    try {
      await navigator.clipboard.writeText(u);
      b.textContent = "Link copied";
    } catch {
      b.textContent = "Link is in the address bar";
    }
    setTimeout(() => (b.textContent = "Copy link"), 2200);
  },
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (b && map && mover && ACT[b.dataset.act]) ACT[b.dataset.act](b);
});

// ------------------------------------------------------------- shared views
function state() {
  const n = (v, d) => (+v).toFixed(d);
  if ((mode === "walk" || mode === "fly" || mode === "ride") && region === "ongole")
    return `#${mode === "ride" ? "walk" : mode}/${n(mover.x, 5)}/${n(mover.y, 5)}/${n(((mover.bearing % 360) + 360) % 360, 0)}/${n(mover.pitch, 0)}/${n(mover.alt, 0)}`;
  const c = map.getCenter();
  return `#map/${n(c.lng, 5)}/${n(c.lat, 5)}/${n(map.getBearing(), 0)}/${n(map.getPitch(), 0)}/${n(map.getZoom(), 2)}`;
}
function restore() {
  const [m, ...v] = location.hash.slice(1).split("/");
  const [x, y, bearing, pitch, last] = v.map(Number);
  if (v.length !== 5 || ![x, y, bearing, pitch, last].every(Number.isFinite)) return;
  const inOngole = x >= BOUNDS[0] && x <= BOUNDS[2] && y >= BOUNDS[1] && y <= BOUNDS[3];
  const inTirupati = x >= 79.32 && x <= 79.47 && y >= 13.58 && y <= 13.71;
  const campus = Object.values(CAMPUSES).find((c) => Math.hypot(x - c.origin[0], y - c.origin[1]) < 0.03);
  if (!inOngole && !inTirupati && !campus && !(x >= AP_BOUNDS[0] && x <= AP_BOUNDS[2] && y >= AP_BOUNDS[1] && y <= AP_BOUNDS[3])) return;
  const jump = async () => {
    if (inTirupati) await setRegion("tirupati", false);
    else if (campus) await setRegion(campus.id, false);
    else if (!inOngole) map.setMaxBounds(null);
    if (m === "map") map.jumpTo({ center: [x, y], bearing, pitch: Math.min(85, Math.max(0, pitch)), zoom: last });
    else if (m === "walk" || m === "fly") go(m, { exact: true, x, y, bearing, pitch: Math.min(85, Math.max(25, pitch)), alt: Math.min(900, Math.max(6, last)) });
  };
  jump();
}
function restoreStreet() {
  const m = location.hash.slice(1).split("/")[0];
  const n = Number(location.hash.slice(1).split("/")[1]);
  if (m === "sv" && Number.isInteger(n) && n >= 1 && n <= 56) openStreetView(n - 1);
}
// Hand the graphics memory back at once when the page is left or reloaded.
addEventListener("pagehide", (e) => {
  if (e.persisted || !town) return;
  map.getCanvas().getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
  town.free();
  world.walls.clear();
  $("map").remove();
});
addEventListener("resize", () => map && (measure(), rest(), moved(), drawHeat(), drawAlerts(), drawVillages(), drawTraffic(), drawPotholes()));

function heatCanvas(id = "heat") {
  const c = $(id);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = Math.floor(innerWidth * dpr), h = Math.floor(innerHeight * dpr);
  if (c.width !== w || c.height !== h) (c.width = w), (c.height = h);
  const ctx = c.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
function projectOngole(blob) {
  if (!map || !blob.at) return null;
  const p = map.project(blob.at);
  const metres = (blob.r ?? 0.004) * 111000;
  const east = map.project([blob.at[0] + metres / (111320 * Math.cos((blob.at[1] * Math.PI) / 180)), blob.at[1]]);
  const north = map.project([blob.at[0], blob.at[1] + metres / 110650]);
  return { x: p.x, y: p.y, rx: Math.hypot(east.x - p.x, east.y - p.y), ry: Math.hypot(north.x - p.x, north.y - p.y) };
}
function drawHeat() {
  const on = airOn || peopleOn;
  $("heat").hidden = !on;
  $("legend").hidden = !on;
  if (!on) return;
  const ctx = heatCanvas();
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  if (airOn && airNow) paintHeat(ctx, airBlobs(region, airNow), projectOngole, "air", false);
  if (peopleOn) paintHeat(ctx, peopleBlobs(region, istHour(), map.getZoom()), projectOngole, "people", false);
  if (peopleOn && !airOn) paintLegend();
}
function paintLegend() {
  if (!airOn && !peopleOn) return void ($("legend").hidden = true);
  $("legend").hidden = false;
  const site = SITES[region];
  if (airOn && airNow) {
    const band = aqiBand(airNow.aqi ?? 0);
    $("leg-title").textContent = `${site.name}: ${band[1]}`;
    $("leg-title").style.color = band[2];
    $("leg-body").textContent = `Indian AQI ${Math.round(airNow.aqi ?? 0)} · US AQI ${Math.round(airNow.us ?? 0)} · PM2.5 ${airNow.pm25?.toFixed(1) ?? "–"} · PM10 ${airNow.pm10?.toFixed(1) ?? "–"} · NO2 ${airNow.no2?.toFixed(1) ?? "–"} · O3 ${airNow.o3?.toFixed(1) ?? "–"}`;
    const src = airNow.live ? "Live Open-Meteo" : airNow.cached ? "Cached / estimated — live fetch failed" : "Cached / estimated — live fetch failed";
    $("leg-note").textContent = `${src} · ${new Date(airNow.at).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })} IST${peopleOn ? ` · ${site.people}` : ""}`;
  } else {
    $("leg-title").style.color = "";
    const statewide = map.getZoom() < 12.35;
    $("leg-title").textContent = statewide ? "Statewide Andhra Pradesh population" : `${site.name} population`;
    $("leg-body").textContent = statewide
      ? "Approximate density across all 26 districts: Krishna and Godavari deltas and city hubs run hotter; Araku, Paderu and Nallamala stay sparse."
      : site.people;
    $("leg-note").textContent = statewide
      ? `Statewide heatmap · IST ${String(istHour()).padStart(2, "0")}:00. Zoom in on Ongole or an RGUKT campus for local density.`
      : `Density follows IST ${String(istHour()).padStart(2, "0")}:00 — academic blocks by day, hostels at night, sports late afternoon.`;
  }
  $("leg-scale")?.setAttribute("data-kind", airOn ? "air" : "people");
}
async function refreshAir() {
  if (!airOn) return;
  airNow = await airQuality(region);
  drawHeat();
  paintLegend();
}

function showOngole(on) {
  $("map").hidden = false;
  $("campus").hidden = true;
  $("stone").hidden = false;
  document.querySelector('[data-act="satellite"]').hidden = false;
  document.querySelector('[data-act="streetview"]').hidden = false;
  document.querySelector('[data-act="sv"]').hidden = !on;
  $("sv-entry").hidden = !on;
  sv?.showRoute(on);
  const tiruFly = new Set(["tirumala-temple", "pushkarini", "vaikuntam", "silathoranam", "alipiri", "galigopuram", "ghat-road", "kapila", "govindaraja", "padmavathi", "tirupati-station", "svu", "svu-gate", "svu-admin", "svu-library", "svu-auditorium", "svu-svuce", "svu-stadium", "walk-campus"]);
  const ongoleFly = new Set(["campus", "walk-campus", "station", "church", "bus", "collector", "tank", "tirupati"]);
  for (const b of $("fly").querySelectorAll("button")) {
    if (region === "tirupati") b.hidden = !tiruFly.has(b.dataset.fly);
    else if (on) b.hidden = !ongoleFly.has(b.dataset.fly);
    else b.hidden = b.dataset.fly !== "walk-campus" && b.dataset.fly !== "campus";
  }
  $("fly").querySelector('[data-fly="campus"]').textContent = on ? "RGUKT Ongole" : destMeta()?.name ?? "Campus";
  $("fly").querySelector('[data-fly="walk-campus"]').hidden = false;
  $("fly").querySelector('[data-fly="walk-campus"]').textContent = on ? "Walk RGUKT Campus" : region === "tirupati" ? "Walk Tirumala" : "Walk this campus";
  for (const b of document.querySelectorAll('.modes [data-mode="ride"], .modes [data-mode="tour"]')) b.hidden = !on;
  const place = on ? { te: "ఒంగోలు", en: "Ongole" } : { rkv: { te: "ఆర్‌కే వ్యాలీ", en: "RK Valley" }, nuzvid: { te: "నూజివీడు", en: "Nuzvid" }, sklm: { te: "శ్రీకాకుళం", en: "Srikakulam" }, tirupati: { te: "తిరుపతి", en: "Tirupati" } }[region];
  if (place) {
    $("place-te").textContent = place.te;
    $("place-en").textContent = place.en;
  }
}

function clearHeat() {
  airOn = peopleOn = false;
  airNow = null;
  document.querySelector('[data-act="air"]')?.setAttribute("aria-pressed", "false");
  document.querySelector('[data-act="people"]')?.setAttribute("aria-pressed", "false");
  $("heat").hidden = true;
  $("legend").hidden = true;
}

async function setRegion(id, fly = true) {
  region = id;
  document.body.dataset.region = id;
  for (const b of $("switch").children) b.setAttribute("aria-pressed", String(b.dataset.region === id));
  $("dest").querySelector("[data-region]")?.setAttribute("aria-pressed", String(id === "tirupati"));
  clearHeat();
  villagesOn = false;
  explorerOpen = false;
  apAway = false;
  showVillage(null);
  document.querySelector('[data-act="villages"]')?.setAttribute("aria-pressed", "false");
  $("villages").hidden = true;
  $("village-legend").hidden = true;
  $("village-explorer").hidden = true;
  $("explorer-reopen").hidden = true;
  $("traffic-explorer").hidden = true;
  $("pothole-explorer").hidden = true;
  $("traffic-reopen").hidden = true;
  $("pothole-reopen").hidden = true;
  clearRoads();
  map.stop();
  releaseControls();
  walker?.stop();
  mover?.stop();
  sv?.close();
  showCard(null);
  setPlaces(false);
  if (mode !== "map" && mode !== "orbit") {
    ui("map");
  }
  outpost?.show(id);
  map.setCenterClampedToGround(true);
  syncBounds();
  showOngole(id === "ongole");
  photo = true;
  ground();
  if (fly) {
    if (id === "ongole") flyTo({ center: [80.045, 15.505], zoom: 14.6, pitch: 50, bearing: -20 });
    else flyTo(destView(id));
    map.setCenterClampedToGround(true);
  }
  if (id === "ongole" || phone()) hideHelp();
  else {
    $("help").hidden = false;
    $("help").textContent = "Drag to orbit. Scroll to zoom. Walk uses W A S D.";
    $("help").style.opacity = 1;
  }
  drawHeat();
  paintLegend();
  drawAlerts();
}

async function flyPlace(id) {
  map.stop();
  releaseControls();
  if (id === "tirupati") return setRegion("tirupati");
  if (id === "walk-campus") {
    if (away()) return go("walk");
    return go("walk", CAMPUS_GATE);
  }
  if (id === "campus" && away()) return visit(region === "tirupati" ? tirupatiPlaces[1] : campusMarks(region)[0]);
  if (id === "ghat-road" || id === "seven-hills") {
    if (region !== "tirupati") await setRegion("tirupati", false);
    flyTo(TIRUPATI.aerial);
    showCard(tirupatiPlaces.find((p) => p.id === "ghat-road"));
    return;
  }
  const tiru = tirupatiPlaces.find((p) => p.id === id);
  if (tiru) return visit(tiru);
  if (away()) return;
  const mark = landmarks.find((l) => l.id === id);
  if (mark) visit(mark);
}

$("switch").onclick = (e) => {
  const b = e.target.closest("[data-region]");
  if (b) (setPlaces(false), setRegion(b.dataset.region));
};
$("dest").onclick = (e) => {
  const b = e.target.closest("[data-region]");
  if (b) (setPlaces(false), setRegion(b.dataset.region));
};
$("fly").onclick = (e) => {
  const b = e.target.closest("[data-fly]");
  if (b) (setPlaces(false), flyPlace(b.dataset.fly));
};
$("places-toggle").onclick = () => setPlaces(!document.body.classList.contains("places-open"));
$("campus").addEventListener("contextmenu", (e) => e.preventDefault());

function drawAlerts() {
  $("alerts").hidden = !alertsOn;
  if (!alertsOn || !map) return;
  paintDisasters(heatCanvas("alerts"), map, alertNow, alertPick?.id);
}
function feedStatus() {
  if (!alertNow) return "Checking live feeds";
  if (alertNow.failed) return "Live feeds did not answer. No emergency is invented.";
  const bit = (ok, name) => `${name} ${ok ? "live" : "unavailable"}`;
  const when = new Date(alertNow.at).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" });
  return `${bit(alertNow.weatherLive, "Open-Meteo")} · ${bit(alertNow.quakeLive, "USGS")} · ${bit(alertNow.gdacsLive, "GDACS")} · ${when} IST`;
}
function paintCampusStrip() {
  const box = $("a-campus");
  const points = alertNow?.points ?? [];
  box.replaceChildren(
    ...CAMPUS_WX.map((c) => {
      const p = points.find((x) => x.id === c.id) ?? c;
      const st = p.failed ? "failed" : stationStatus(p, alertNow?.alerts);
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.act = "fly-station";
      b.dataset.id = c.id;
      b.dataset.st = st === "failed" ? "clear" : st;
      const name = document.createElement("b");
      name.textContent = c.short ?? c.name;
      const line = document.createElement("span");
      const temp = p.temp == null ? "—" : `${Math.round(p.temp)}°C`;
      const wind = `${Math.round(p.wind ?? 0)}/${Math.round(p.gust ?? 0)} km/h`;
      const rain = `${(p.rain ?? 0).toFixed(1)} mm`;
      line.textContent = `${temp} · ${wind} · ${rain} · ${st === "failed" ? "No reading" : st[0].toUpperCase() + st.slice(1)}`;
      b.append(name, line);
      return b;
    }),
  );
}
function paintInspect() {
  const box = $("a-inspect");
  if (!alertPick) {
    box.hidden = true;
    box.replaceChildren();
    return;
  }
  box.hidden = false;
  const bits = [];
  const title = document.createElement("b");
  const note = document.createElement("p");
  const go = document.createElement("button");
  go.type = "button";
  go.className = "flyto";
  if (alertPick.type === "station") {
    const p = alertPick.station;
    const st = p.failed ? "No reading" : stationStatus(p, alertNow?.alerts);
    title.textContent = p.name;
    note.textContent = p.failed
      ? "This station did not return a live reading."
      : `${p.temp == null ? "—" : Math.round(p.temp) + "°C"} · wind ${Math.round(p.wind ?? 0)} km/h, gusts ${Math.round(p.gust ?? 0)} km/h · rain ${Number(p.rain ?? 0).toFixed(1)} mm · 24 h peak gusts ${Math.round(p.peakGust ?? p.gust ?? 0)} km/h · ${st[0].toUpperCase() + st.slice(1)}`;
    go.dataset.act = "fly-station";
    go.dataset.id = p.id;
    go.textContent = "Fly to station";
    const extra = stationAlerts(p, alertNow?.alerts);
    if (extra.length) note.textContent += ` · ${extra.map((a) => a.title).join("; ")}`;
  } else {
    const a = alertPick.alert;
    title.textContent = a.title;
    note.textContent = `${a.severity} · ${a.detail}`;
    go.dataset.act = "fly-alert";
    go.dataset.idx = String((alertNow?.alerts ?? []).indexOf(a));
    go.textContent = "Fly to alert";
  }
  bits.push(title, note, go);
  box.replaceChildren(...bits);
}
function paintAlertCard() {
  $("alertcard").hidden = !alertCard;
  if (!alertCard) return;
  const live = alertNow?.alerts ?? [];
  $("a-title").textContent = live.length ? "Active live alerts" : "All clear — no active emergencies";
  $("a-feeds").textContent = feedStatus();
  paintCampusStrip();
  paintInspect();
  $("a-note").textContent = live.length
    ? "These alerts come from live Open-Meteo weather, USGS earthquakes and the GDACS feed. Baseline risk zones are shown separately and are not emergencies."
    : "All clear — no active emergencies across AP & 4 RGUKT campuses. Blue coastal and river overlays are baseline risk zones, not active emergencies.";
  const items = [
    ...live.map((a, idx) => ({ live: true, title: a.title, detail: a.detail, severity: a.severity, idx, at: a.at })),
    { live: false, title: "Bay of Bengal Coastal Cyclone Watch", detail: "Baseline Andhra coast risk corridor. Not an active cyclone unless a live alert is listed above." },
    ...BASINS.map((b) => ({ live: false, title: b.name, detail: "Baseline flood-prone river basin. Not an active flood unless a live heavy-rain alert is listed above." })),
  ];
  $("a-list").replaceChildren(
    ...items.map((it) => {
      const li = document.createElement("li");
      const b = document.createElement("b");
      b.className = it.live ? "live" : "base";
      b.textContent = `${it.live ? `${it.severity} · Live alert` : "Baseline risk"} · ${it.title}`;
      const s = document.createElement("span");
      s.textContent = it.detail;
      li.append(b, s);
      if (it.live && it.at) {
        const go = document.createElement("button");
        go.type = "button";
        go.className = "flyto";
        go.dataset.act = "fly-alert";
        go.dataset.idx = String(it.idx);
        go.textContent = "Fly to";
        li.append(go);
      }
      return li;
    }),
  );
  $("a-fine").textContent = "Tap a station on the map to inspect live temperature, wind, rainfall and campus safety. GDACS: Global Disaster Awareness and Coordination System.";
}
function paintBanner() {
  const text = bannerText(alertNow);
  const sig = alertSignature(alertNow);
  if (sig && sig !== alertDismissedSig) alertDismissed = false;
  const show = Boolean(text) && !alertDismissed;
  $("alertbar").hidden = !show;
  if (!show) return;
  $("alerttext").textContent = text;
  const n = alertNow?.alerts?.length ?? 0;
  $("alertcount").textContent = n > 1 ? `${n} alerts` : "1 alert";
}
async function flyDisasterStation(id) {
  const p = (alertNow?.points ?? []).find((x) => x.id === id) ?? CAMPUS_WX.find((x) => x.id === id);
  if (!p?.at || !map) return;
  alertPick = { type: "station", station: p, at: p.at, id: p.id };
  alertCard = true;
  flyTo({ center: p.at, zoom: p.campus ? 11.4 : 9.2, pitch: 42, bearing: -8 });
  paintAlertCard();
  drawAlerts();
}
async function flyDisasterAlert(idx) {
  const a = alertNow?.alerts?.[idx];
  if (!a?.at || !map) return;
  alertPick = { type: "alert", alert: a, at: a.at, id: a.eventid ?? a.title };
  alertCard = true;
  flyTo({ center: a.at, zoom: 8.2, pitch: 36, bearing: 0 });
  paintAlertCard();
  drawAlerts();
}
function inspectDisaster(hit) {
  alertPick = hit;
  alertCard = true;
  showCard(null);
  paintAlertCard();
  drawAlerts();
}
async function refreshAlerts() {
  try {
    alertNow = await liveDisasters();
  } catch {
    alertNow = { at: Date.now(), live: false, weatherLive: false, quakeLive: false, gdacsLive: false, points: [], quakes: [], gdacs: [], alerts: [], failed: true };
  }
  paintBanner();
  if (alertsOn) drawAlerts(), paintAlertCard();
}
async function watchAlerts() {
  await refreshAlerts();
  setInterval(() => !document.hidden && refreshAlerts(), 10 * 60e3);
}
async function setAlerts(on) {
  alertsOn = on;
  for (const b of document.querySelectorAll('[data-act="alerts"]')) b.setAttribute("aria-pressed", String(on));
  if (on) {
    alertCard = true;
    await enterApView(true);
    if (!alertNow) await refreshAlerts();
    drawAlerts();
    paintAlertCard();
  } else {
    alertCard = false;
    alertPick = null;
    $("alertcard").hidden = true;
    $("alerts").hidden = true;
    await leaveApView();
  }
}

function needsApView() {
  return alertsOn || villagesOn || peopleOn || trafficOn || potholesOn || apAway;
}
function syncBounds() {
  if (!map) return;
  if (needsApView()) {
    map.setMaxBounds(null);
    map.setMinZoom(5);
  } else {
    map.setMinZoom(0);
    if (region === "ongole") map.setMaxBounds([BOUNDS[0] - 0.05, BOUNDS[1] - 0.05, BOUNDS[2] + 0.05, BOUNDS[3] + 0.05]);
    else if (region === "tirupati") map.setMaxBounds([79.30, 13.58, 79.48, 13.72]);
    else map.setMaxBounds(null);
  }
}
async function enterApView(fly) {
  if (mode !== "map") await go("map");
  walker?.stop();
  sv?.close();
  map.setCenterClampedToGround(true);
  syncBounds();
  outpost?.show(null);
  if (fly) {
    map.jumpTo(AP_VIEW);
    map.setZoom(AP_VIEW.zoom);
    flyTo(AP_VIEW);
  }
}
async function leaveApView() {
  if (needsApView()) {
    syncBounds();
    return;
  }
  map.setMinZoom(0);
  outpost?.show(region);
  syncBounds();
  flyTo(region === "ongole" ? { center: [80.045, 15.505], zoom: 14.6, pitch: 50, bearing: -20 } : destView());
}
function filteredVillages() {
  return filterApPlaces({ category: villageCat, district: villageDistrict });
}
function setExplorer(on) {
  explorerOpen = Boolean(on) && villagesOn;
  drawVillages();
}
function paintExplorer() {
  const panel = $("village-explorer");
  if (!panel) return;
  const districtPlaces = filterApPlaces({ category: "All", district: villageDistrict });
  const counts = categoryCounts(districtPlaces);
  const places = filteredVillages();
  $("v-count").textContent = `${places.length} of ${AP_PLACES.length} reference places · all 26 districts`;
  if (!$("v-cats").children.length) {
    $("v-cats").replaceChildren(
      ...VILLAGE_CATEGORIES.map((cat) => {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.cat = cat;
        b.onclick = () => {
          villageCat = cat;
          explorerStamp = "";
          drawVillages();
        };
        return b;
      }),
    );
  }
  for (const b of $("v-cats").children) {
    const cat = b.dataset.cat;
    b.textContent = `${cat} ${counts[cat] ?? 0}`;
    b.setAttribute("aria-pressed", String(cat === villageCat));
  }
  if (!$("v-district").options.length) {
    const all = document.createElement("option");
    all.value = "All";
    all.textContent = "All 26 districts";
    $("v-district").append(all);
    for (const d of AP_DISTRICTS) {
      const o = document.createElement("option");
      o.value = d.name;
      o.textContent = d.name;
      $("v-district").append(o);
    }
    $("v-district").onchange = () => {
      villageDistrict = $("v-district").value;
      explorerStamp = "";
      drawVillages();
    };
  }
  $("v-district").value = villageDistrict;
  $("v-list").replaceChildren(
    ...places.map((p) => {
      const li = document.createElement("li"), b = document.createElement("button"), s = document.createElement("small");
      b.type = "button";
      b.setAttribute("aria-current", String(village?.id === p.id));
      s.textContent = p.category === "District HQ" ? p.district : p.mandal;
      b.append(p.name, s);
      b.onclick = () => visitAp(p);
      li.append(b);
      return li;
    }),
  );
}
let explorerStamp = "";
function drawVillages() {
  $("villages").hidden = !villagesOn;
  $("village-explorer").hidden = !(villagesOn && explorerOpen);
  $("village-legend").hidden = !(villagesOn && !explorerOpen);
  $("explorer-reopen").hidden = !(villagesOn && !explorerOpen && $("village").hidden);
  if (villagesOn && explorerOpen) {
    const stamp = `${villageCat}|${villageDistrict}|${village?.id ?? ""}`;
    if (stamp !== explorerStamp) (explorerStamp = stamp), paintExplorer();
  }
  if (!villagesOn || !map) return;
  paintVillages(heatCanvas("villages"), map, village?.id, filteredVillages());
}
function paintBack() {
  $("back-ongole").hidden = !(apAway && $("village").hidden);
}
function showVillage(p) {
  village = p;
  $("village").hidden = !p;
  document.body.classList.toggle("village-open", Boolean(p));
  paintBack();
  if (!p) {
    drawVillages();
    return;
  }
  showCard(null);
  showRoad(null);
  openNow(false);
  const near = nearestRgukt(p.at);
  $("v-kicker").textContent = p.district;
  $("v-name").textContent = p.name;
  $("v-cat").textContent = p.category;
  $("v-cat").dataset.cat = p.category;
  $("v-where").textContent = `${p.mandal} mandal · ${p.district} district`;
  $("v-stats").textContent = `${formatPop(p.pop)} people · about ${p.elev} m elevation`;
  $("v-note").textContent = p.note;
  $("v-campus").textContent = `Nearest RGUKT campus: ${near.name} · about ${near.km < 10 ? near.km.toFixed(1) : Math.round(near.km)} km`;
  $("v-fly-rgukt").textContent = `Fly to ${near.short}`;
  $("v-fly-rgukt").dataset.campus = near.id;
  drawVillages();
}
async function flyNearestRgukt() {
  const id = $("v-fly-rgukt")?.dataset.campus;
  if (!id) return;
  showVillage(null);
  await setRegion(id);
}
async function visitAp(p) {
  stopTour();
  const keepVillages = villagesOn, keepPeople = peopleOn, keepAlerts = alertsOn, keepTraffic = trafficOn, keepPotholes = potholesOn;
  const keepTrafficPanel = trafficPanelOpen, keepPotholePanel = potholePanelOpen;
  if (region !== "ongole") await setRegion("ongole", false);
  villagesOn = keepVillages;
  explorerOpen = keepVillages;
  peopleOn = keepPeople;
  alertsOn = keepAlerts;
  trafficOn = keepTraffic;
  potholesOn = keepPotholes;
  trafficPanelOpen = keepTrafficPanel;
  potholePanelOpen = keepPotholePanel;
  document.querySelector('[data-act="villages"]')?.setAttribute("aria-pressed", String(villagesOn));
  document.querySelector('[data-act="people"]')?.setAttribute("aria-pressed", String(peopleOn));
  document.querySelector('[data-act="traffic"]')?.setAttribute("aria-pressed", String(trafficOn));
  document.querySelector('[data-act="potholes"]')?.setAttribute("aria-pressed", String(potholesOn));
  for (const b of document.querySelectorAll('[data-act="alerts"]')) b.setAttribute("aria-pressed", String(alertsOn));
  apAway = true;
  await enterApView(false);
  flyTo({ center: p.at, zoom: p.category === "District HQ" ? 12.2 : 13.15, pitch: 46, bearing: -10 });
  showVillage(p);
  paintBack();
  drawHeat();
  paintLegend();
  drawAlerts();
  drawTraffic();
  drawPotholes();
}
async function backToOngole() {
  apAway = false;
  paintBack();
  showVillage(null);
  villagesOn = false;
  explorerOpen = false;
  document.querySelector('[data-act="villages"]')?.setAttribute("aria-pressed", "false");
  $("villages").hidden = true;
  $("village-legend").hidden = true;
  $("village-explorer").hidden = true;
  $("explorer-reopen").hidden = true;
  $("traffic-explorer").hidden = true;
  $("pothole-explorer").hidden = true;
  $("traffic-reopen").hidden = true;
  $("pothole-reopen").hidden = true;
  if (peopleOn) {
    peopleOn = false;
    document.querySelector('[data-act="people"]')?.setAttribute("aria-pressed", "false");
    $("heat").hidden = true;
    $("legend").hidden = true;
  }
  if (alertsOn) await setAlerts(false);
  if (trafficOn || potholesOn) {
    trafficOn = potholesOn = false;
    document.querySelector('[data-act="traffic"]')?.setAttribute("aria-pressed", "false");
    document.querySelector('[data-act="potholes"]')?.setAttribute("aria-pressed", "false");
    clearRoads();
  }
  await setRegion("ongole");
}

function roadCardOpen() {
  return !$("roadcard").hidden || !$("reportcard").hidden;
}
function wetRoads() {
  if ((sky3?.rain ?? 0) > 0.1) return true;
  if ((sky3?.code ?? 0) >= 51) return true;
  return Boolean(alertNow?.points?.some((p) => (p.rain ?? 0) > 0.2 || (p.code ?? 0) >= 61));
}
function visibleCorridors() {
  return filterCorridors(trafficNow, trafficFilter);
}
function visiblePotholes() {
  return filterPotholes(allPotholes(), { severity: potholeSev, town: potholeTown });
}
function setTrafficPanel(on) {
  trafficPanelOpen = Boolean(on) && trafficOn;
  drawTraffic();
}
function setPotholePanel(on) {
  potholePanelOpen = Boolean(on) && potholesOn;
  drawPotholes();
}
function paintTrafficExplorer() {
  const panel = $("traffic-explorer");
  if (!panel) return;
  const wet = wetRoads();
  const hour = trafficNow[0]?.hour;
  const list = visibleCorridors();
  $("t-clock").textContent = trafficNote(hour, wet);
  $("t-count").textContent = `${list.length} of ${trafficNow.length} corridors · IST local model`;
  if (!$("t-filters").children.length) {
    $("t-filters").replaceChildren(
      ...TRAFFIC_FILTERS.map((name) => {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.filter = name;
        b.onclick = () => {
          trafficFilter = name;
          trafficStamp = "";
          drawTraffic();
        };
        return b;
      }),
    );
  }
  for (const b of $("t-filters").children) {
    const name = b.dataset.filter;
    const n = filterCorridors(trafficNow, name).length;
    b.textContent = `${name} ${n}`;
    b.setAttribute("aria-pressed", String(name === trafficFilter));
  }
  $("t-list").replaceChildren(
    ...list.map((c) => {
      const li = document.createElement("li"), b = document.createElement("button"), s = document.createElement("small");
      b.type = "button";
      b.setAttribute("aria-current", String(roadPick?.id === c.id));
      s.textContent = `${c.label} · ${c.speed} km/h · ${c.delay} min`;
      b.append(c.name, s);
      b.onclick = () => visitCorridor(c);
      li.append(b);
      return li;
    }),
  );
  $("traffic-note").textContent = "Speeds and delays follow the IST clock. This is not a live sensor feed.";
}
function paintPotholeExplorer() {
  const panel = $("pothole-explorer");
  if (!panel) return;
  const townItems = filterPotholes(allPotholes(), { severity: "All", town: potholeTown });
  const counts = potholeCounts(townItems);
  const list = visiblePotholes();
  $("p-count").textContent = `${list.length} of ${allPotholes().length} road-condition notes`;
  if (!$("p-sevs").children.length) {
    $("p-sevs").replaceChildren(
      ...POTHOLE_FILTERS.map((name) => {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.sev = name;
        b.onclick = () => {
          potholeSev = name;
          potholeStamp = "";
          drawPotholes();
        };
        return b;
      }),
    );
  }
  for (const b of $("p-sevs").children) {
    const name = b.dataset.sev;
    b.textContent = `${name} ${counts[name] ?? 0}`;
    b.setAttribute("aria-pressed", String(name === potholeSev));
  }
  if ($("p-town").options.length < 2) {
    const all = document.createElement("option");
    all.value = "All";
    all.textContent = "All towns";
    $("p-town").append(all);
    for (const town of [...potholeTowns(), "User reported"]) {
      const o = document.createElement("option");
      o.value = town;
      o.textContent = town;
      $("p-town").append(o);
    }
    $("p-town").onchange = () => {
      potholeTown = $("p-town").value;
      potholeStamp = "";
      drawPotholes();
    };
  }
  $("p-town").value = potholeTown;
  $("p-list").replaceChildren(
    ...list.map((p) => {
      const li = document.createElement("li"), b = document.createElement("button"), s = document.createElement("small");
      b.type = "button";
      b.setAttribute("aria-current", String(roadPick?.id === p.id));
      s.textContent = p.user ? "User reported" : p.severity;
      b.append(p.road, s);
      b.onclick = () => visitPothole(p);
      li.append(b);
      return li;
    }),
  );
  $("p-clear").hidden = !userReportCount();
}
function userReportCount() {
  return allPotholes().filter((p) => p.user).length;
}
async function visitCorridor(c) {
  const keepTraffic = trafficOn, keepPotholes = potholesOn, keepTrafficPanel = trafficPanelOpen, keepPotholePanel = potholePanelOpen;
  if (region !== "ongole") await setRegion("ongole", false);
  trafficOn = keepTraffic;
  potholesOn = keepPotholes;
  trafficPanelOpen = keepTrafficPanel;
  potholePanelOpen = keepPotholePanel;
  document.querySelector('[data-act="traffic"]')?.setAttribute("aria-pressed", String(trafficOn));
  document.querySelector('[data-act="potholes"]')?.setAttribute("aria-pressed", String(potholesOn));
  apAway = true;
  await enterApView(false);
  flyTo(corridorFocus(c));
  showRoad(c, "traffic");
  paintBack();
}
async function visitPothole(p) {
  const keepTraffic = trafficOn, keepPotholes = potholesOn, keepTrafficPanel = trafficPanelOpen, keepPotholePanel = potholePanelOpen;
  if (region !== "ongole") await setRegion("ongole", false);
  trafficOn = keepTraffic;
  potholesOn = keepPotholes;
  trafficPanelOpen = keepTrafficPanel;
  potholePanelOpen = keepPotholePanel;
  document.querySelector('[data-act="traffic"]')?.setAttribute("aria-pressed", String(trafficOn));
  document.querySelector('[data-act="potholes"]')?.setAttribute("aria-pressed", String(potholesOn));
  apAway = true;
  await enterApView(false);
  flyTo({ center: p.at, zoom: 14.2, pitch: 48, bearing: -10 });
  showRoad(p, "pothole");
  paintBack();
}
function drawTraffic() {
  $("traffic").hidden = !trafficOn;
  const street = mode === "walk" || mode === "fly" || mode === "ride";
  $("traffic-explorer").hidden = !(trafficOn && trafficPanelOpen && !street);
  $("traffic-legend").hidden = !trafficOn || trafficPanelOpen || roadCardOpen() || street;
  $("traffic-reopen").hidden = !(trafficOn && !trafficPanelOpen && !roadCardOpen() && !street);
  document.body.classList.toggle("layers-both", trafficOn && potholesOn);
  document.body.classList.toggle("traffic-open", trafficOn && trafficPanelOpen);
  if (trafficOn && trafficPanelOpen) {
    if (!trafficNow.length) trafficNow = liveCorridors(undefined, undefined, wetRoads());
    const stamp = `${trafficFilter}|${roadPick?.id ?? ""}|${trafficNow[0]?.hour ?? ""}|${wetRoads()}|${trafficNow.map((c) => c.status).join(",")}`;
    if (stamp !== trafficStamp) (trafficStamp = stamp), paintTrafficExplorer();
  }
  if (!trafficOn || !map) return;
  if (!trafficNow.length) trafficNow = liveCorridors(undefined, undefined, wetRoads());
  paintTraffic(heatCanvas("traffic"), map, visibleCorridors(), roadPick?.path ? roadPick.id : null);
  const note = trafficNote(trafficNow[0]?.hour, wetRoads());
  $("traffic-note").textContent = "Speeds and delays follow the IST clock. This is not a live sensor feed.";
  if ($("traffic-legend-note")) $("traffic-legend-note").textContent = note;
}
function drawPotholes() {
  $("potholes").hidden = !potholesOn;
  const street = mode === "walk" || mode === "fly" || mode === "ride";
  $("pothole-explorer").hidden = !(potholesOn && potholePanelOpen && !street);
  $("pothole-legend").hidden = !potholesOn || potholePanelOpen || roadCardOpen() || street;
  $("pothole-reopen").hidden = !(potholesOn && !potholePanelOpen && $("roadcard").hidden && !street);
  $("report-pothole").hidden = !potholesOn || !$("reportcard").hidden || street;
  document.body.classList.toggle("layers-both", trafficOn && potholesOn);
  document.body.classList.toggle("potholes-open", potholesOn && potholePanelOpen);
  if (!potholesOn) {
    $("report-help").hidden = true;
    $("pothole-explorer").hidden = true;
    $("pothole-reopen").hidden = true;
    return;
  }
  $("report-help").hidden = !reportMode || !$("reportcard").hidden;
  if (potholePanelOpen) {
    const stamp = `${potholeSev}|${potholeTown}|${roadPick?.id ?? ""}|${userReportCount()}`;
    if (stamp !== potholeStamp) (potholeStamp = stamp), paintPotholeExplorer();
  }
  if (!map) return;
  paintPotholes(heatCanvas("potholes"), map, visiblePotholes(), roadPick && !roadPick.path ? roadPick.id : null, pendingPin);
}
function showRoad(item, kind) {
  roadPick = item;
  $("roadcard").hidden = !item;
  document.body.classList.toggle("road-open", Boolean(item));
  if (!item) {
    drawTraffic();
    drawPotholes();
    return;
  }
  showCard(null);
  showVillage(null);
  openNow(false);
  $("r-actions").querySelector('[data-act="delete-report"]').hidden = !item.user;
  if (kind === "traffic" || item.path) {
    $("r-kicker").textContent = item.town;
    $("r-title").textContent = item.name;
    $("r-status").textContent = item.label;
    $("r-status").dataset.st = item.status;
    $("r-status").dataset.sev = "";
    $("r-where").textContent = item.note;
    $("r-stats").textContent = `${item.label} · about ${item.speed} km/h · delay about ${item.delay} min over ${item.km.toFixed(item.km > 40 ? 0 : 1)} km`;
    $("r-note").textContent = trafficNote(item.hour);
    $("r-fine").textContent = "Color follows the IST clock. This is a local congestion model, not a live sensor feed.";
  } else {
    $("r-kicker").textContent = item.user ? "User reported" : item.town;
    $("r-title").textContent = item.road;
    $("r-status").textContent = item.user ? `${item.severity} · User reported` : item.severity;
    $("r-status").dataset.sev = item.severity;
    $("r-status").dataset.st = "";
    $("r-where").textContent = item.user ? `Saved only in this browser${item.saved ? ` · ${formatSaved(item.saved)}` : ""}.` : `${item.town} · mapped road-condition note`;
    $("r-stats").textContent = `${item.at[1].toFixed(4)}°N, ${item.at[0].toFixed(4)}°E`;
    $("r-note").textContent = item.note;
    $("r-fine").textContent = item.user ? "Delete removes this pin from this device." : "Mapped spots are approximate reference notes, not a municipal survey.";
  }
  drawTraffic();
  drawPotholes();
}
function setReportMode(on) {
  reportMode = Boolean(on) && potholesOn;
  document.body.dataset.report = reportMode ? "pin" : "";
  $("report-pothole").setAttribute("aria-pressed", String(reportMode));
  $("report-help").hidden = !reportMode || !$("reportcard").hidden;
  $("report-pothole").hidden = !potholesOn || !$("reportcard").hidden;
  if (!reportMode) {
    pendingPin = null;
    $("reportcard").hidden = true;
  }
  drawPotholes();
}
function exitReport() {
  setReportMode(false);
}
function dropPin(lngLat) {
  pendingPin = [lngLat.lng, lngLat.lat];
  reportSeverity = "Moderate";
  for (const b of $("sev-picks").children) b.setAttribute("aria-pressed", String(b.dataset.sev === reportSeverity));
  $("report-road").value = "";
  $("report-note").value = "";
  $("reportcard").hidden = false;
  showRoad(null);
  drawPotholes();
}
function commitReport() {
  if (!pendingPin) return;
  const saved = saveReport({ at: pendingPin, severity: reportSeverity, road: $("report-road").value, note: $("report-note").value });
  if (!saved) return;
  pendingPin = null;
  $("reportcard").hidden = true;
  setReportMode(false);
  potholeStamp = "";
  showRoad(saved, "pothole");
}
function clearRoads() {
  trafficOn = potholesOn = false;
  trafficPanelOpen = potholePanelOpen = false;
  trafficNow = [];
  roadPick = null;
  trafficStamp = potholeStamp = "";
  exitReport();
  document.querySelector('[data-act="traffic"]')?.setAttribute("aria-pressed", "false");
  document.querySelector('[data-act="potholes"]')?.setAttribute("aria-pressed", "false");
  $("traffic").hidden = true;
  $("potholes").hidden = true;
  $("traffic-legend").hidden = true;
  $("pothole-legend").hidden = true;
  $("traffic-explorer").hidden = true;
  $("pothole-explorer").hidden = true;
  $("traffic-reopen").hidden = true;
  $("pothole-reopen").hidden = true;
  $("report-pothole").hidden = true;
  $("roadcard").hidden = true;
  $("reportcard").hidden = true;
  document.body.classList.remove("layers-both", "traffic-open", "potholes-open", "road-open");
}
$("sev-picks").onclick = (e) => {
  const b = e.target.closest("[data-sev]");
  if (!b || !SEVERITIES.includes(b.dataset.sev)) return;
  reportSeverity = b.dataset.sev;
  for (const x of $("sev-picks").children) x.setAttribute("aria-pressed", String(x === b));
};

setInterval(() => {
  if (peopleOn) drawHeat(), paintLegend();
  else if (airOn) drawHeat();
  if (alertsOn) drawAlerts();
  if (villagesOn) drawVillages();
  if (trafficOn) trafficNow = liveCorridors(undefined, undefined, wetRoads()), drawTraffic();
  if (potholesOn) drawPotholes();
}, 1000);
setInterval(() => refreshAir(), 12 * 60e3);
