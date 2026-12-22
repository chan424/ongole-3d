import { World, BOUNDS, metres, heading } from "./world.js";
import { Mover } from "./mover.js";
import { facadeLayer } from "./facades.js";

const $ = (id) => document.getElementById(id);
const CAMPUS = [79.969, 15.5377];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = matchMedia("(pointer: coarse)").matches;
const url = (p) => new URL(p, document.baseURI).href;
const json = async (p) => {
  const r = await fetch(url(p));
  if (!r.ok) throw new Error(`${p}: ${r.status}`);
  return r.json();
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const world = new World();
let map, app, mover, facades, landmarks = [], places = [], mode = "map", card = null, night = false, tourRun = 0;

// ------------------------------------------------------------------ loading
function fail(message) {
  $("load").classList.add("fail");
  $("loadmsg").textContent = message;
  $("retry").hidden = false;
}
$("retry").onclick = () => location.reload();
const slow = setTimeout(() => ($("loadmsg").textContent = "Still loading. The first visit downloads the whole map."), 12000);
// Browsers pause drawing in background tabs, so count only the time the page is seen.
let seen = 0;
const dead = setInterval(() => {
  if (document.hidden || ++seen < 90) return;
  clearInterval(dead);
  fail("The map did not start. Check your connection and try again.");
}, 1000);

const engine = new Promise((resolve) => (window.ongoleExplorerReady = resolve)).then((e) => (performance.mark("ready:engine"), e));
const project = `?url=${encodeURIComponent(url("data/ongole.geolibre.json"))}`;
if (!document.createElement("canvas").getContext("webgl2")) {
  clearInterval(dead);
  fail("This browser cannot show 3D maps. Try a current version of Chrome, Edge, Firefox or Safari.");
} else {
  $("map").src = `app/index.html${project}&maponly&theme=light`;
  $("open").href = `app/index.html${project}&layout=viewer&theme=light`;
  boot().catch((e) => {
    console.error(e);
    clearInterval(dead);
    fail("Part of the map did not load. Check your connection and try again.");
  });
}

async function boot() {
  const [e, marks, list, route, roads, buildings] = await Promise.all([engine, json("data/landmarks.json"), json("data/places.json"), json("data/route.json"), json("data/roads.json"), json("data/buildings.json")]);
  performance.mark("ready:data");
  ({ map, app } = e);
  window.ongole3d = { map, world, get mover() { return mover; }, get facades() { return facades; } }; // handy in the console
  landmarks = marks.features.map((f) => ({ ...f.properties, at: f.geometry.coordinates }));
  places = list;
  world.areas = list.filter((p) => p[1] === "Area");
  world.addRoads(roads);
  world.addBuildings(buildings);
  performance.mark("ready:index");
  // GeoLibre adds the project's layers after the map exists.
  const drawn = performance.now();
  while (!map.getStyle()?.layers?.some((l) => l.type === "fill-extrusion")) {
    if (performance.now() - drawn > 45000) throw new Error("buildings layer missing");
    await sleep(80);
  }

  performance.mark("ready:layers");
  mover = new Mover(map, world);
  mover.setRoute(route.features[0].geometry.coordinates);
  mover.onmove = moved;
  facades = facadeLayer(world);
  // GeoLibre rebuilds layers when its project state changes, so re-check ours.
  const keep = () => {
    if (!map.getLayer(facades.id)) map.addLayer(facades);
    const order = map.getStyle().layers.map((l) => l.id);
    if (order.indexOf("area-name") < order.findIndex((id) => /buildings/.test(id))) for (const id of LABELS) map.moveLayer(id);
    ground();
  };
  keep();
  map.on("styledata", keep);
  app.setLayerVisibility?.("landmarks", false);
  map.setMaxBounds([BOUNDS[0] - 0.05, BOUNDS[1] - 0.05, BOUNDS[2] + 0.05, BOUNDS[3] + 0.05]);
  // This page has its own controls and credit line.
  const own = $("map").contentDocument.createElement("style");
  own.textContent = ".maplibregl-control-container{display:none}";
  $("map").contentDocument.head.append(own);
  sky();
  makeSigns();
  drawMini();
  map.on("move", moved);
  map.on("click", (ev) => mode === "map" && showCard({ name: streetAt(ev.lngLat.lng, ev.lngLat.lat) || "This spot", note: world.area(ev.lngLat.lng, ev.lngLat.lat), at: [ev.lngLat.lng, ev.lngLat.lat] }));
  for (const w of [window, $("map").contentWindow]) {
    w.addEventListener("keydown", keydown);
    w.addEventListener("keyup", (ev) => mover.keys.delete(ev.code));
    w.addEventListener("blur", () => mover.keys.clear());
  }
  moved();
  if (!map.loaded()) await Promise.race([new Promise((r) => map.once("idle", r)), sleep(9000)]);
  clearTimeout(slow);
  clearInterval(dead);
  performance.mark("ready:shown");
  $("load").classList.add("done");
  setTimeout(() => ($("load").hidden = true), 700);
  restore();
}

// ------------------------------------------------------------ light and layers
function sky() {
  map.setSky(night
    ? { "sky-color": "#101a33", "horizon-color": "#e08a4e", "fog-color": "#4a4152", "sky-horizon-blend": 0.75, "horizon-fog-blend": 0.6, "fog-ground-blend": 0.9 }
    : { "sky-color": "#5f9fd0", "horizon-color": "#e6eef0", "fog-color": "#dfe6e2", "sky-horizon-blend": 0.7, "horizon-fog-blend": 0.5, "fog-ground-blend": 0.92 });
}
const DUSK = {
  ground: ["background-color", "#2b3436"], town: ["fill-color", "#30383c"], industrial: ["fill-color", "#2f363c"], campus: ["fill-color", "#2c3a3a"],
  park: ["fill-color", "#27402f"], water: ["fill-color", "#23465c"], stream: ["line-color", "#23465c"], "road-edge": ["line-color", "#1f2629"],
  "road-minor": ["line-color", "#56585e"], "road-major": ["line-color", "#8b7552"], "road-dash": ["line-color", "#cfc9b4"], "rail-bed": ["line-color", "#3a3a3d"],
  satellite: ["raster-brightness-max", 0.42],
  "road-name": ["text-color", "#f1ead9"], "road-ref": ["text-color", "#f5c95a"], "area-name": ["text-color", "#f4efe2"],
};
const dayPaint = new Map(), MAJOR = "road-major|line-color";
function setPaint(layer, prop, value) {
  const k = `${layer}|${prop}`;
  if (!dayPaint.has(k)) dayPaint.set(k, map.getPaintProperty(layer, prop));
  map.setPaintProperty(layer, prop, night ? value : dayPaint.get(k));
}
function light() {
  for (const [layer, [prop, value]] of Object.entries(DUSK)) if (map.getLayer(layer)) setPaint(layer, prop, value);
  for (const layer of LABELS) if (map.getLayer(layer)) setPaint(layer, "text-halo-color", "#1d2629");
  for (const l of map.getStyle().layers.filter((x) => x.type === "fill-extrusion"))
    setPaint(l.id, "fill-extrusion-color", ["match", ["%", ["get", "a"], 4], 0, "#5a5f6d", 1, "#646571", 2, "#6b6468", "#555d6b"]);
  map.setLight(night ? { anchor: "map", position: [1.4, 265, 70], color: "#ffb27a", intensity: 0.3 } : { anchor: "map", position: [1.4, 215, 38], color: "#fff6e6", intensity: 0.2 });
  facades.night = night ? 1 : 0;
  ground();
  sky();
  map.triggerRepaint();
}
// Drawn streets at eye level, satellite photo from above.
let photo = true;
const LABELS = ["road-name", "road-ref", "area-name"];
function ground() {
  const show = photo && mode !== "walk" && mode !== "ride" ? "visible" : "none";
  if (map.getLayoutProperty("satellite", "visibility") !== show) map.setLayoutProperty("satellite", "visibility", show);
  // Map colours and flat lettering look wrong underfoot: use tarmac, and let the nameplate name the road.
  const eye = mode === "walk" || mode === "ride", names = eye ? "none" : "visible";
  for (const id of LABELS) if (map.getLayer(id) && (map.getLayoutProperty(id, "visibility") ?? "visible") !== names) map.setLayoutProperty(id, "visibility", names);
  if (!dayPaint.has(MAJOR)) dayPaint.set(MAJOR, map.getPaintProperty("road-major", "line-color"));
  const tar = eye ? (night ? "#4c4e54" : "#86878a") : night ? DUSK["road-major"][1] : dayPaint.get(MAJOR);
  if (JSON.stringify(map.getPaintProperty("road-major", "line-color")) !== JSON.stringify(tar)) map.setPaintProperty("road-major", "line-color", tar);
}
let hills = true;
const terrain = (on) => app.setTerrainEnabled?.(on);

// --------------------------------------------------------------------- signs
const signs = [];
function makeSigns() {
  for (const m of landmarks) {
    const b = document.createElement("button");
    b.className = m.id === "campus" ? "sign end" : "sign";
    const s = document.createElement("span");
    const te = document.createElement("small");
    te.lang = "te";
    te.textContent = m.te;
    s.append(te, m.name);
    b.append(s);
    b.onclick = () => (stopTour(), visit(m));
    $("signs").append(b);
    signs.push({ m, b, w: b.offsetWidth, h: b.offsetHeight });
  }
  document.fonts?.ready.then(() => signs.forEach((s) => ((s.w = s.b.offsetWidth), (s.h = s.b.offsetHeight))));
}
function placeSigns() {
  const W = innerWidth, H = innerHeight;
  const used = ["board", "view", "stone", "card", "nameplate"].map((id) => $(id).getBoundingClientRect()).filter((r) => r.width).map((r) => [r.x, r.y, r.width, r.height]);
  const street = mode === "walk" || mode === "fly" || mode === "ride";
  const eye = street ? [mover.x, mover.y] : map.getCenter().toArray();
  const face = street ? mover.bearing + mover.look : 0;
  const reach = mode === "walk" ? 700 : mode === "ride" ? 1200 : 4500;
  const near = signs.map((s) => ({ s, d: metres(eye, s.m.at) })).sort((a, b) => (b.s.m.id === "campus") - (a.s.m.id === "campus") || a.d - b.d);
  for (const { s, d } of near) {
    let ok = $("signs").hidden === false;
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
    const street = mode === "walk" || mode === "fly" || mode === "ride";
    const at = street ? [mover.x, mover.y] : map.getCenter().toArray();
    facades.focus = street ? at : null;
    $("needle").parentNode.style.transform = `rotate(${-map.getBearing()}deg)`;
    if (street) paintMini();
    const now = performance.now();
    if (now - lastText < 180) return void setTimeout(moved, 190);
    lastText = now;
    const km = metres(at, CAMPUS) / 1000;
    $("km").textContent = km < 9.95 ? km.toFixed(1) : Math.round(km);
    if (street) {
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
  $("fade").classList.add("on");
  await sleep(calm ? 0 : 230);
  await change();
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
function help(m) {
  clearTimeout(helpTimer);
  $("help").hidden = !HELP[m] || m === "ride";
  $("help").style.opacity = 1;
  if (!HELP[m]) return;
  $("help").textContent = HELP[m][touch ? 1 : 0];
  helpTimer = setTimeout(() => ($("help").style.opacity = 0), 9000);
}
function ui(m) {
  mode = m;
  document.body.dataset.mode = m;
  const street = m === "walk" || m === "fly" || m === "ride";
  for (const b of document.querySelectorAll(".modes button")) b.setAttribute("aria-pressed", String(b.dataset.mode === m));
  $("nameplate").hidden = !street;
  $("ridebar").hidden = m !== "ride";
  $("pad").hidden = !(touch && (m === "walk" || m === "fly"));
  $("lift").hidden = !(touch && m === "fly");
  document.querySelector('[data-act="hills"]').disabled = street;
  document.querySelector('[data-act="satellite"]').disabled = m === "walk" || m === "ride";
  ground();
  help(m);
  if (street) showCard(null);
}
const stopTour = () => (tourRun++, mode === "tour" && ui("map"));

async function go(m, at) {
  tourRun++;
  const from = mode;
  map.stop();
  if (m === "tour") return leaveStreet(from, null).then(tour);
  if (m === "map") return leaveStreet(from, null);
  const wasStreet = from === "walk" || from === "fly" || from === "ride";
  let start = at ?? (wasStreet ? { x: mover.x, y: mover.y, bearing: mover.bearing + mover.look } : null);
  if (!start) {
    const c = map.getCenter();
    start = { x: c.lng, y: c.lat, bearing: map.getBearing() };
  }
  if (m === "walk" && !(start.exact && !world.blocked(start.x, start.y, 1.7))) start = ontoRoad(start);
  ui(m);
  if (m === "ride") rideButton("Pause");
  await blink(() => {
    terrain(false);
    map.setMaxBounds(null);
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
  const wasStreet = from === "walk" || from === "fly" || from === "ride";
  ui("map");
  if (!wasStreet) return;
  const at = [mover.x, mover.y], bearing = mover.bearing;
  mover.stop();
  await blink(() => {
    map.setVerticalFieldOfView(36.87);
    map.jumpTo(view ?? { center: at, zoom: 16.4, pitch: 60, bearing });
    map.setMaxZoom(20);
    map.setMaxBounds([BOUNDS[0] - 0.05, BOUNDS[1] - 0.05, BOUNDS[2] + 0.05, BOUNDS[3] + 0.05]);
    terrain(hills);
  });
}
const flyTo = (o) => (calm ? map.jumpTo(o) : map.flyTo({ duration: 3200, essential: true, ...o }));
async function visit(p, view = {}) {
  if (mode === "walk" || mode === "fly" || mode === "ride") {
    const o = { x: p.at[0], y: p.at[1] - 0.0011, bearing: 0, alt: 70, pitch: 62 };
    await go(mode === "walk" ? "walk" : "fly", mode === "walk" ? { x: p.at[0], y: p.at[1] } : o);
  } else flyTo({ center: p.at, zoom: p.id === "campus" ? 16.7 : 17, pitch: 62, bearing: map.getBearing() + 30, ...view });
  showCard(p);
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
  if (!p) return;
  $("c-te").textContent = p.te ?? "";
  $("c-name").textContent = p.name;
  $("c-note").textContent = p.note ?? "";
}

// -------------------------------------------------------------------- search
let hits = [], pick = -1;
function search(q) {
  q = q.trim().toLowerCase();
  const box = $("results");
  if (!q) return closeSearch();
  const words = q.split(/\s+/);
  const all = [...landmarks.map((l) => ({ ...l, boost: 3, extra: l.te })), ...places.map(([name, group, x, y]) => ({ name, group, at: [x, y], boost: group === "Area" ? 1 : 0 }))];
  hits = all
    .map((p) => {
      const n = `${p.name} ${p.extra ?? ""} ${p.group}`.toLowerCase();
      if (!words.every((w) => n.includes(w))) return null;
      return { p, score: (p.name.toLowerCase().startsWith(q) ? 5 : 0) + (` ${n}`.includes(` ${words[0]}`) ? 2 : 0) + p.boost };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.p.name.length - b.p.name.length)
    .slice(0, 8)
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
      const s = document.createElement("small");
      s.textContent = p.group;
      li.append(p.name, s);
      li.onpointerdown = (e) => (e.preventDefault(), choose(i));
      return li;
    }),
  );
  box.hidden = false;
  $("q").setAttribute("aria-expanded", "true");
  mark();
}
function mark() {
  [...$("results").children].forEach((li, i) => li.setAttribute("aria-selected", String(i === pick)));
  pick >= 0 ? $("q").setAttribute("aria-activedescendant", `r${pick}`) : $("q").removeAttribute("aria-activedescendant");
}
function closeSearch() {
  $("results").hidden = true;
  $("q").setAttribute("aria-expanded", "false");
}
function choose(i) {
  const p = hits[i];
  if (!p) return;
  closeSearch();
  $("q").value = p.name;
  $("q").blur();
  stopTour();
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
  if (e.key === "Escape" && mode !== "map") return void go("map");
  if (e.ctrlKey || e.metaKey || e.altKey || !(mode === "walk" || mode === "fly" || mode === "ride")) return;
  if (e.target.closest?.("input")) return;
  if (e.code === "Space" && e.target.closest?.("button")) return;
  if (!MOVE.test(e.code)) return;
  e.preventDefault();
  mover.keys.add(e.code);
  $("help").style.opacity = 0;
}
let drag = null;
$("look").onpointerdown = (e) => {
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  $("look").setPointerCapture(e.pointerId);
};
$("look").onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  const k = 0.16;
  mover.turnBy(-(e.clientX - drag.x) * k, (e.clientY - drag.y) * k);
  drag.x = e.clientX;
  drag.y = e.clientY;
};
$("look").onpointerup = $("look").onpointercancel = () => (drag = null);
$("look").addEventListener("wheel", (e) => {
  e.preventDefault();
  if (mode !== "fly") return;
  mover.alt = Math.max(6, Math.min(900, mover.alt * Math.exp(e.deltaY * 0.0012)));
  mover.dirty = true;
}, { passive: false });
const pad = $("pad");
const stick = (e) => {
  const r = pad.getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / 45, y = (e.clientY - r.top - r.height / 2) / 45;
  const l = Math.max(1, Math.hypot(x, y));
  mover.stick = [x / l, y / l];
  pad.firstElementChild.style.transform = `translate(${(x / l) * 37}px,${(y / l) * 37}px)`;
};
pad.onpointerdown = (e) => (pad.setPointerCapture(e.pointerId), stick(e));
pad.onpointermove = (e) => pad.hasPointerCapture(e.pointerId) && stick(e);
pad.onpointerup = pad.onpointercancel = () => ((mover.stick = [0, 0]), (pad.firstElementChild.style.transform = ""));
for (const b of document.querySelectorAll("[data-lift]")) {
  b.onpointerdown = () => (mover.lift = +b.dataset.lift);
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => (mover.lift = 0);
}
$("seek").oninput = (e) => ((mover.s = (e.target.value / 1000) * mover.length), (mover.arrived = false), (mover.dirty = true), rideButton(mover.paused ? "Go" : "Pause"));
$("stone").onclick = () => map && (stopTour(), visit(landmarks.find((l) => l.id === "campus")));
for (const b of document.querySelectorAll(".modes button")) b.onclick = () => map && (b.blur(), go(b.dataset.mode));

const toggle = (b) => {
  const on = b.getAttribute("aria-pressed") !== "true";
  b.setAttribute("aria-pressed", String(on));
  return on;
};
const ACT = {
  evening: (b) => ((night = toggle(b)), light()),
  satellite: (b) => ((photo = toggle(b)), ground()),
  hills: (b) => terrain((hills = toggle(b))),
  signs: (b) => (($("signs").hidden = !toggle(b)), placeSigns()),
  in: () => map.zoomIn(),
  out: () => map.zoomOut(),
  north: () => map.easeTo({ bearing: 0 }),
  close: () => (stopTour(), showCard(null)),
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
  if (b && map && mover) ACT[b.dataset.act](b);
});

// ------------------------------------------------------------- shared views
function state() {
  const n = (v, d) => (+v).toFixed(d);
  if (mode === "walk" || mode === "fly" || mode === "ride")
    return `#${mode === "ride" ? "walk" : mode}/${n(mover.x, 5)}/${n(mover.y, 5)}/${n(((mover.bearing % 360) + 360) % 360, 0)}/${n(mover.pitch, 0)}/${n(mover.alt, 0)}`;
  const c = map.getCenter();
  return `#map/${n(c.lng, 5)}/${n(c.lat, 5)}/${n(map.getBearing(), 0)}/${n(map.getPitch(), 0)}/${n(map.getZoom(), 2)}`;
}
function restore() {
  const [m, ...v] = location.hash.slice(1).split("/");
  const [x, y, bearing, pitch, last] = v.map(Number);
  if (v.length !== 5 || ![x, y, bearing, pitch, last].every(Number.isFinite)) return;
  if (x < BOUNDS[0] || x > BOUNDS[2] || y < BOUNDS[1] || y > BOUNDS[3]) return;
  if (m === "map") map.jumpTo({ center: [x, y], bearing, pitch: Math.min(85, Math.max(0, pitch)), zoom: last });
  else if (m === "walk" || m === "fly") go(m, { exact: true, x, y, bearing, pitch: Math.min(85, Math.max(25, pitch)), alt: Math.min(900, Math.max(6, last)) });
}
addEventListener("resize", () => map && moved());
