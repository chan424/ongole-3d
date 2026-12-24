// Drive photographs along Kurnool Road (SH-39), shown as Street View on the 3D map.
import { metres } from "./world.js";

export const SV_LAYERS = ["sv-line-hit", "sv-case", "sv-line", "sv-nodes", "sv-here"];
const CHIPS = [
  { id: "start", label: "Start", index: 0 },
  { id: "revat", label: "Revat Labs", index: 14 },
  { id: "hill", label: "Pernamitta Hill", index: 19 },
  { id: "aku", label: "Andhra Kesari University", index: 28 },
  { id: "iocl", label: "IndianOil Station", index: 46 },
  { id: "end", label: "End", index: 55 },
];
const NOTE = "Coordinates are timestamp-aligned along Kurnool Road (SH-39).";

export function streetViewPlaces(route) {
  const at = (i) => [route.frames[i].lng, route.frames[i].lat];
  return [
    { id: "sv-kurnool", name: "Kurnool Road Street View (Pernamitta)", group: "Street View", note: "56 drive photographs west along SH-39, from east of Pernamitta toward SSN / RGUKT Ongole.", at: at(0), sv: 0, boost: 9, extra: "street view kurnool road sh-39 pernamitta drive" },
    { id: "sv-revat", name: "Revat Laboratories", group: "Street View", note: "On the left of Kurnool Road, opposite the Tobacco Board.", at: at(14), sv: 14, boost: 8, extra: "revat labs laboratory kurnool" },
    { id: "sv-hill", name: "Pernamitta Hill", group: "Street View", note: "Rocky hill ahead on the left of Kurnool Road.", at: at(19), sv: 19, boost: 8, extra: "pernamitta hill konda" },
    { id: "sv-aku", name: "Andhra Kesari University – Pernamitta Campus", group: "Street View", note: "Campus sign and entrance on the left of Kurnool Road.", at: at(28), sv: 28, boost: 9, extra: "aku andhra kesari university pernamitta campus" },
    { id: "sv-iocl", name: "IndianOil Station", group: "Street View", note: "Sree Lakshmi Narayana filling station and CNG, left of Kurnool Road.", at: at(46), sv: 46, boost: 8, extra: "indianoil petrol pump cng pernamitta" },
  ];
}

export function nearestFrame(route, lng, lat) {
  let best = 0, dist = Infinity;
  route.frames.forEach((f, i) => {
    const d = metres([lng, lat], [f.lng, f.lat]);
    if (d < dist) (dist = d), (best = i);
  });
  return best;
}

export async function loadStreetView(json) {
  const route = await json("streetview/manifest.json");
  if (!route?.frames?.length) throw new Error("street view manifest missing");
  return route;
}

export function createStreetView({ map, url, route, onOpen, onClose, flyTo }) {
  const root = document.getElementById("sv");
  const photo = document.getElementById("sv-photo");
  const photoB = document.getElementById("sv-photo-b");
  const mini = document.getElementById("sv-mini");
  const seek = document.getElementById("sv-seek");
  const count = document.getElementById("sv-count");
  const time = document.getElementById("sv-time");
  const land = document.getElementById("sv-land");
  const playBtn = document.getElementById("sv-play");
  const speedBtn = document.getElementById("sv-speed");
  const splitBtn = document.getElementById("sv-split");
  const chips = document.getElementById("sv-chips");
  const cache = new Map();
  let index = 0, open = false, playing = false, speed = 1, split = false, timer = 0, fade = 0, shown = photo, pins = [];

  const frameUrl = (i) => url(`streetview/frames/${route.frames[i].filename}`);
  const clamp = (i) => Math.max(0, Math.min(route.frames.length - 1, i));
  const landmarkAt = (i) => {
    const hit = [...CHIPS].reverse().find((c) => c.index <= i && (c.id === "start" || c.id === "end" ? c.index === i : i - c.index < 3));
    return route.frames[i].landmark || (hit && hit.id !== "start" && hit.id !== "end" ? hit.label : "") || (i === 0 ? "Start of the drive" : i === route.frames.length - 1 ? "Toward RGUKT Ongole" : "Kurnool Road (SH-39)");
  };

  function preload(i) {
    for (const n of [i - 1, i, i + 1, i + 2]) {
      if (n < 0 || n >= route.frames.length || cache.has(n)) continue;
      const img = new Image();
      img.decoding = "async";
      img.src = frameUrl(n);
      cache.set(n, img);
    }
    for (const n of [...cache.keys()]) if (Math.abs(n - i) > 6) cache.delete(n);
  }

  function paintPhoto(i, instant) {
    const next = shown === photo ? photoB : photo;
    const src = frameUrl(i);
    const ready = () => {
      next.src = src;
      next.alt = `Kurnool Road, frame ${i + 1} of ${route.frames.length}`;
      if (instant) {
        photo.style.opacity = next === photo ? "1" : "0";
        photoB.style.opacity = next === photoB ? "1" : "0";
      } else {
        next.style.opacity = "1";
        shown.style.opacity = "0";
      }
      shown = next;
    };
    const img = cache.get(i);
    if (img?.complete) ready();
    else {
      const wait = img ?? new Image();
      wait.onload = ready;
      wait.src = src;
      cache.set(i, wait);
    }
  }

  const realm = (data) => map.getCanvas().ownerDocument.defaultView.JSON.parse(JSON.stringify(data));
  function hereData() {
    const here = route.frames[index];
    return { type: "FeatureCollection", features: [{ type: "Feature", properties: { kind: "here", heading: here.heading }, geometry: { type: "Point", coordinates: [here.lng, here.lat] } }] };
  }

  function ensureLayers() {
    if (!map.getSource("sv")) map.addSource("sv", { type: "geojson", data: url("streetview/route.geojson") });
    if (!map.getSource("sv-here")) map.addSource("sv-here", { type: "geojson", data: realm(hereData()) });
    const add = (layer) => {
      if (!map.getLayer(layer.id)) map.addLayer(layer);
    };
    add({ id: "sv-line-hit", type: "line", source: "sv", filter: ["==", ["get", "kind"], "line"], paint: { "line-color": "#1a73e8", "line-width": 26, "line-opacity": 0.01 } });
    add({ id: "sv-case", type: "line", source: "sv", filter: ["==", ["get", "kind"], "line"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": 13, "line-opacity": 0.9 } });
    add({ id: "sv-line", type: "line", source: "sv", filter: ["==", ["get", "kind"], "line"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#1a73e8", "line-width": 8, "line-opacity": 1 } });
    add({ id: "sv-nodes", type: "circle", source: "sv", filter: ["==", ["get", "kind"], "node"], paint: { "circle-radius": 4.2, "circle-color": "#ffffff", "circle-stroke-color": "#0b57d0", "circle-stroke-width": 1.8 } });
    add({ id: "sv-here", type: "circle", source: "sv-here", paint: { "circle-radius": 9, "circle-color": "#1a73e8", "circle-stroke-color": "#ffffff", "circle-stroke-width": 3 } });
  }

  function showRoute(on) {
    for (const id of SV_LAYERS) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
    for (const p of pins) p.b.hidden = !on;
  }

  function syncSource() {
    map.getSource("sv-here")?.setData(realm(hereData()));
  }

  function makePins() {
    const host = document.getElementById("signs");
    for (const chip of CHIPS.filter((c) => c.id !== "start" && c.id !== "end")) {
      const f = route.frames[chip.index];
      const b = document.createElement("button");
      b.className = "sv-pin";
      b.type = "button";
      b.innerHTML = `<i></i><span>${chip.label}</span>`;
      b.title = chip.label;
      b.onclick = (e) => (e.stopPropagation(), start(chip.index));
      host.append(b);
      pins.push({ b, at: [f.lng, f.lat] });
    }
  }

  function placePins() {
    if (!pins.length) return;
    const W = innerWidth, H = innerHeight;
    for (const p of pins) {
      if (p.b.hidden) continue;
      const pt = map.project(p.at);
      const w = p.b.offsetWidth, h = p.b.offsetHeight;
      const ok = pt.x > -40 && pt.x < W + 40 && pt.y > 20 && pt.y < H + 20 && document.body.dataset.region === "ongole" && document.body.dataset.sv !== "full" && map.getZoom() >= 11;
      p.b.style.visibility = ok ? "visible" : "hidden";
      if (ok) p.b.style.transform = `translate(${(pt.x - w / 2).toFixed(1)}px,${(pt.y - h - 8).toFixed(1)}px)`;
    }
  }

  function drawMini() {
    const c = mini.getContext("2d");
    const w = mini.width, h = mini.height;
    const lngs = route.frames.map((f) => f.lng), lats = route.frames.map((f) => f.lat);
    const pad = 0.004;
    const x0 = Math.min(...lngs) - pad, x1 = Math.max(...lngs) + pad, y0 = Math.min(...lats) - pad, y1 = Math.max(...lats) + pad;
    const xy = (lng, lat) => [((lng - x0) / (x1 - x0)) * (w - 24) + 12, ((y1 - lat) / (y1 - y0)) * (h - 24) + 12];
    mini._xy = xy;
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#d7e4f2";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#1a73e8";
    c.lineWidth = 5;
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    route.frames.forEach((f, i) => {
      const [x, y] = xy(f.lng, f.lat);
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    });
    c.stroke();
    for (const chip of CHIPS) {
      const f = route.frames[chip.index];
      const [x, y] = xy(f.lng, f.lat);
      c.fillStyle = chip.index === index ? "#0b57d0" : "#fff";
      c.strokeStyle = "#0b57d0";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, chip.id === "start" || chip.id === "end" ? 4 : 5.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    const here = route.frames[index];
    const [x, y] = xy(here.lng, here.lat);
    const dir = ((here.heading - 90) * Math.PI) / 180;
    c.save();
    c.translate(x, y);
    c.rotate(dir);
    c.fillStyle = "#1a73e8";
    c.strokeStyle = "#fff";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(16, 0);
    c.lineTo(-8, 9);
    c.lineTo(-4, 0);
    c.lineTo(-8, -9);
    c.closePath();
    c.stroke();
    c.fill();
    c.restore();
  }

  function paintHud() {
    const f = route.frames[index];
    count.textContent = `${index + 1} / ${route.frames.length}`;
    time.textContent = `${f.timestampIst} IST`;
    land.textContent = landmarkAt(index);
    seek.max = String(route.frames.length - 1);
    seek.value = String(index);
    playBtn.textContent = playing ? "Pause" : "Play";
    playBtn.setAttribute("aria-pressed", String(playing));
    speedBtn.textContent = `${speed}×`;
    splitBtn.setAttribute("aria-pressed", String(split));
    splitBtn.textContent = split ? "Full view" : "Split map";
    for (const b of chips.querySelectorAll("button")) b.setAttribute("aria-pressed", String(+b.dataset.index === index || (b.dataset.id === "aku" && (index === 28 || index === 29))));
    document.body.dataset.sv = open ? (split ? "split" : "full") : "";
    drawMini();
    syncSource();
    placePins();
    relayout();
  }

  function relayout() {
    const fit = () => map.resize?.();
    requestAnimationFrame(() => (fit(), requestAnimationFrame(fit)));
    setTimeout(fit, 80);
  }

  function lookAtFrame() {
    const f = route.frames[index];
    map.jumpTo({ center: [f.lng, f.lat], bearing: f.heading, pitch: 58, zoom: 16.6 });
  }

  function goTo(i, instant) {
    index = clamp(i);
    preload(index);
    paintPhoto(index, instant);
    paintHud();
    if (split) relayout(), setTimeout(lookAtFrame, 90);
  }

  function stopPlay() {
    playing = false;
    clearTimeout(timer);
    playBtn.textContent = "Play";
    playBtn.setAttribute("aria-pressed", "false");
  }

  function tick() {
    if (!playing) return;
    if (index >= route.frames.length - 1) return stopPlay();
    goTo(index + 1);
    const wait = Math.max(220, 980 / speed);
    timer = setTimeout(tick, wait);
  }

  function start(i = 0) {
    const first = !open;
    open = true;
    root.hidden = false;
    stopPlay();
    goTo(i, first);
    if (first) onOpen?.(index);
    const f = route.frames[index];
    flyTo?.({ center: [f.lng, f.lat], zoom: 16.6, pitch: 62, bearing: f.heading });
  }

  function close() {
    if (!open) return;
    stopPlay();
    open = false;
    split = false;
    root.hidden = true;
    document.body.dataset.sv = "";
    onClose?.();
    placePins();
    relayout();
  }

  function hit(ev) {
    if (!map.getLayer("sv-line")) return null;
    const layers = SV_LAYERS.filter((id) => map.getLayer(id));
    const found = map.queryRenderedFeatures(ev.point, { layers });
    if (found.length) {
      const node = found.find((f) => f.properties?.kind === "node");
      if (node) return +node.properties.i;
      return nearestFrame(route, ev.lngLat.lng, ev.lngLat.lat);
    }
    const i = nearestFrame(route, ev.lngLat.lng, ev.lngLat.lat);
    const f = route.frames[i];
    return metres([ev.lngLat.lng, ev.lngLat.lat], [f.lng, f.lat]) < 40 ? i : null;
  }

  chips.replaceChildren(
    ...CHIPS.map((chip) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.index = String(chip.index);
      b.dataset.id = chip.id;
      b.textContent = chip.label;
      b.onclick = () => (stopPlay(), goTo(chip.index));
      return b;
    }),
  );

  document.getElementById("sv-prev").onclick = () => (stopPlay(), goTo(index - 1));
  document.getElementById("sv-next").onclick = () => (stopPlay(), goTo(index + 1));
  playBtn.onclick = () => {
    if (playing) return stopPlay();
    if (index >= route.frames.length - 1) goTo(0, true);
    playing = true;
    playBtn.textContent = "Pause";
    playBtn.setAttribute("aria-pressed", "true");
    tick();
  };
  speedBtn.onclick = () => {
    speed = speed === 1 ? 2 : 1;
    speedBtn.textContent = `${speed}×`;
  };
  splitBtn.onclick = () => {
    split = !split;
    paintHud();
    if (split) setTimeout(lookAtFrame, 90);
  };
  document.getElementById("sv-close").onclick = close;
  seek.oninput = () => (stopPlay(), goTo(+seek.value));
  mini.addEventListener("click", (e) => {
    const r = mini.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * mini.width;
    const y = ((e.clientY - r.top) / r.height) * mini.height;
    let best = 0, dist = Infinity;
    route.frames.forEach((f, i) => {
      const [px, py] = mini._xy(f.lng, f.lat);
      const d = Math.hypot(px - x, py - y);
      if (d < dist) (dist = d), (best = i);
    });
    stopPlay();
    goTo(best);
  });

  let swipe = null;
  root.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, input, canvas, .sv-hud")) return;
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  root.addEventListener("pointerup", (e) => {
    if (!swipe || swipe.id !== e.pointerId) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy)) return;
    stopPlay();
    goTo(index + (dx < 0 ? 1 : -1));
  });

  let lastKey = 0, lastCode = "";
  function key(e) {
    if (!open) return false;
    const step = e.key === "Escape" || e.code === "Space" || e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "ArrowDown" || e.code === "KeyS" || e.code === "KeyW";
    if (!step) return false;
    if (e.target.closest?.("input") && e.key !== "Escape") return false;
    const now = performance.now();
    if (now - lastKey < 40 && lastCode === (e.code || e.key)) return e.preventDefault(), true;
    lastKey = now;
    lastCode = e.code || e.key;
    if (e.key === "Escape") return close(), true;
    if (e.key === "ArrowRight" || e.code === "KeyS" || e.key === "ArrowUp") return e.preventDefault(), stopPlay(), goTo(index + 1), true;
    if (e.key === "ArrowLeft" || e.code === "KeyW" || e.key === "ArrowDown") return e.preventDefault(), stopPlay(), goTo(index - 1), true;
    if (e.code === "Space") return e.preventDefault(), playBtn.click(), true;
    return false;
  }

  makePins();
  ensureLayers();
  map.on("move", placePins);
  map.on("mousemove", (ev) => {
    const canvas = map.getCanvas();
    if (document.body.dataset.region !== "ongole") return;
    canvas.style.cursor = hit(ev) != null ? "pointer" : "";
  });

  return {
    start,
    close,
    key,
    hit,
    ensureLayers,
    showRoute,
    placePins,
    nearest: (lng, lat) => nearestFrame(route, lng, lat),
    get open() { return open; },
    get index() { return index; },
    route,
  };
}
