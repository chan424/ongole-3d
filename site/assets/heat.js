// Live air-quality and time-of-day population overlays.
// Both stay off until the visitor turns them on.
import { AP_DISTRICTS, AP_PLACES } from "./ap-places.js";

const AQ = "https://air-quality-api.open-meteo.com/v1/air-quality";
const FIELDS = "pm2_5,pm10,us_aqi,nitrogen_dioxide,ozone,european_aqi";

export const SITES = {
  ongole: {
    name: "Ongole",
    people: "About 2.1 lakh residents in the mapped town",
    box: [79.948, 15.468, 80.078, 15.548],
    samples: [
      [80.0499, 15.5057],
      [79.9679, 15.5378],
      [80.0571, 15.4978],
      [80.0418, 15.5112],
      [80.038, 15.5088],
      [80.0338, 15.4956],
      [80.062, 15.518],
      [79.99, 15.49],
    ],
    hot: [
      { at: [80.0498, 15.5001], r: 0.0042, kind: "core", road: 1.18, label: "Church Center" },
      { at: [80.0418, 15.5112], r: 0.0038, kind: "transit", road: 1.22, label: "Bus Stand" },
      { at: [80.0571, 15.4978], r: 0.004, kind: "transit", road: 1.2, label: "Railway Station" },
      { at: [80.0497, 15.4988], r: 0.0032, kind: "civic", road: 1.08, label: "Collectorate" },
      { at: [80.045, 15.505], r: 0.0065, kind: "core", road: 1.12, label: "Town core" },
      { at: [79.969, 15.5377], r: 0.0048, kind: "campus", road: 0.78, label: "RGUKT Ongole" },
      { at: [80.044, 15.492], r: 0.004, kind: "civic", road: 0.72, label: "Tank" },
    ],
  },
  rkv: {
    name: "RGUKT RK Valley",
    people: "About 6,000 students and staff on a 354-acre valley campus",
    box: [78.5358, 14.3328, 78.5442, 14.3384],
    samples: [
      [78.5389, 14.3352],
      [78.536, 14.337],
      [78.542, 14.333],
      [78.54, 14.332],
    ],
    hot: [
      { at: [78.5384, 14.3352], r: 0.0016, kind: "academic", road: 0.92, label: "Academic blocks" },
      { at: [78.538407, 14.335594], r: 0.0011, kind: "library", road: 0.88, label: "Library" },
      { at: [78.536685, 14.333902], r: 0.0014, kind: "hostel", road: 0.9, label: "Boys hostels" },
      { at: [78.53841, 14.33436], r: 0.0014, kind: "hostel", road: 0.9, label: "Girls hostels" },
      { at: [78.5378, 14.33725], r: 0.0018, kind: "sports", road: 0.7, label: "Sports grounds" },
      { at: [78.53992, 14.33328], r: 0.001, kind: "gate", road: 1.22, label: "Main gate" },
    ],
  },
  nuzvid: {
    name: "RGUKT Nuzvid",
    people: "About 5,500 students and staff among the mango groves",
    box: [80.8188, 16.7902, 80.8262, 16.7952],
    samples: [
      [80.8226, 16.7918],
      [80.8209, 16.7928],
      [80.825, 16.793],
      [80.8224, 16.7906],
    ],
    hot: [
      { at: [80.82125, 16.7919], r: 0.0017, kind: "academic", road: 0.9, label: "AB-1 / AB-2 / AB-3" },
      { at: [80.82249, 16.79327], r: 0.0011, kind: "library", road: 0.86, label: "Central Library" },
      { at: [80.82552, 16.79278], r: 0.0014, kind: "hostel", road: 0.9, label: "I-block hostels" },
      { at: [80.82555, 16.79172], r: 0.0014, kind: "hostel", road: 0.9, label: "K-block hostels" },
      { at: [80.8196, 16.7934], r: 0.0018, kind: "sports", road: 0.68, label: "Sports complex" },
      { at: [80.8222, 16.7905], r: 0.001, kind: "gate", road: 1.22, label: "Main gate" },
    ],
  },
  sklm: {
    name: "RGUKT Srikakulam",
    people: "About 4,000 students and staff on the coastal campus",
    box: [83.8234, 18.2864, 83.8282, 18.2912],
    samples: [
      [83.8254, 18.2888],
      [83.8242, 18.2896],
      [83.8268, 18.2882],
      [83.8258, 18.2872],
    ],
    hot: [
      { at: [83.8257, 18.2879], r: 0.0017, kind: "academic", road: 0.9, label: "Academic complex" },
      { at: [83.82476, 18.28872], r: 0.0011, kind: "library", road: 0.86, label: "Library" },
      { at: [83.82641, 18.29026], r: 0.0013, kind: "hostel", road: 0.9, label: "Boys hostels" },
      { at: [83.82752, 18.28928], r: 0.0013, kind: "hostel", road: 0.9, label: "Girls hostels" },
      { at: [83.8242, 18.2874], r: 0.0018, kind: "sports", road: 0.68, label: "Sports grounds" },
      { at: [83.8258, 18.28662], r: 0.001, kind: "gate", road: 1.22, label: "Main gate" },
    ],
  },
  tirupati: {
    name: "Tirupati & Tirumala",
    people: "Pilgrim town and hill temple: Tirupati streets by day, Tirumala queues through the day and evening",
    box: [79.33, 13.60, 79.46, 13.70],
    samples: [
      [79.3474, 13.6833],
      [79.4192, 13.6288],
      [79.3998, 13.6504],
      [79.4478, 13.6073],
    ],
    hot: [
      { at: [79.3474, 13.6833], r: 0.0032, kind: "civic", road: 1.05, label: "Tirumala temple" },
      { at: [79.3487, 13.68215], r: 0.0024, kind: "transit", road: 1.18, label: "Vaikuntam queues" },
      { at: [79.4193, 13.6284], r: 0.0034, kind: "transit", road: 1.2, label: "Tirupati station" },
      { at: [79.4165, 13.63], r: 0.0026, kind: "civic", road: 1.08, label: "Govindaraja Temple" },
      { at: [79.3998, 13.6504], r: 0.0022, kind: "gate", road: 1.16, label: "Alipiri" },
      { at: [79.4478, 13.6073], r: 0.0024, kind: "civic", road: 1.02, label: "Tiruchanur" },
    ],
  },
};

const INDIA_BANDS = [
  [50, "Good", "#2e9d57"],
  [100, "Satisfactory", "#8fbf3a"],
  [200, "Moderate", "#d4b12a"],
  [300, "Poor", "#e08a2a"],
  [400, "Very poor", "#d2453a"],
  [999, "Severe", "#6e2438"],
];

export function aqiBand(v) {
  return INDIA_BANDS.find(([top]) => v <= top) ?? INDIA_BANDS.at(-1);
}

function subIndex(v, breaks) {
  if (!Number.isFinite(v)) return null;
  for (const [c0, c1, i0, i1] of breaks) {
    if (v <= c1) return i0 + ((v - c0) / Math.max(1e-6, c1 - c0)) * (i1 - i0);
  }
  return 500;
}

/** CPCB National AQI from live PM2.5 and PM10. */
export function indianAqi(pm25, pm10) {
  const a = subIndex(pm25, [
    [0, 30, 0, 50],
    [30, 60, 50, 100],
    [60, 90, 100, 200],
    [90, 120, 200, 300],
    [120, 250, 300, 400],
    [250, 380, 400, 500],
  ]);
  const b = subIndex(pm10, [
    [0, 50, 0, 50],
    [50, 100, 50, 100],
    [100, 250, 100, 200],
    [250, 350, 200, 300],
    [350, 430, 300, 400],
    [430, 510, 400, 500],
  ]);
  const v = Math.max(a ?? 0, b ?? 0);
  return v || null;
}

const cache = new Map();

function hourIndex(times) {
  const now = Date.now();
  let best = 0, gap = Infinity;
  times.forEach((t, i) => {
    const d = Math.abs(new Date(t).getTime() - now);
    if (d < gap) (gap = d), (best = i);
  });
  return best;
}

function pick(src, key, i) {
  const v = i == null ? src?.[key] : src?.[key]?.[i];
  return Number.isFinite(v) ? v : null;
}

function readPoint(row, sample) {
  const cur = row.current ?? {};
  const h = row.hourly ?? {};
  const k = hourIndex(h.time ?? []);
  const pm25 = pick(cur, "pm2_5") ?? pick(h, "pm2_5", k);
  const pm10 = pick(cur, "pm10") ?? pick(h, "pm10", k);
  const us = pick(cur, "us_aqi") ?? pick(h, "us_aqi", k) ?? pick(h, "european_aqi", k);
  return {
    lng: sample[0],
    lat: sample[1],
    pm25,
    pm10,
    us,
    india: indianAqi(pm25, pm10) ?? us,
    no2: pick(cur, "nitrogen_dioxide") ?? pick(h, "nitrogen_dioxide", k),
    o3: pick(cur, "ozone") ?? pick(h, "ozone", k),
  };
}

function summarise(id, points, live, cached = false) {
  const avg = (key) => {
    const v = points.map((p) => p[key]).filter((n) => n !== null && Number.isFinite(n));
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  return {
    at: Date.now(),
    live,
    cached,
    points,
    pm25: avg("pm25"),
    pm10: avg("pm10"),
    us: avg("us"),
    aqi: avg("india") ?? avg("us"),
    no2: avg("no2"),
    o3: avg("o3"),
    id,
  };
}

/** Live Open-Meteo air quality for one region. Falls back to a labelled estimate. */
export async function airQuality(id) {
  const site = SITES[id];
  const hit = cache.get(id);
  if (hit?.live && Date.now() - hit.at < 12 * 60e3) return hit;
  const lat = site.samples.map((p) => p[1]).join(",");
  const lng = site.samples.map((p) => p[0]).join(",");
  try {
    const r = await fetch(`${AQ}?latitude=${lat}&longitude=${lng}&current=${FIELDS}&hourly=${FIELDS}&timezone=Asia%2FKolkata&forecast_days=1`, {
      signal: AbortSignal.timeout(12000),
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!r.ok) throw new Error(String(r.status));
    const raw = await r.json();
    const rows = Array.isArray(raw) ? raw : [raw];
    const points = rows.map((row, i) => readPoint(row, site.samples[i] ?? site.samples[0]));
    const out = summarise(id, points, true);
    cache.set(id, out);
    return out;
  } catch {
    if (hit) return { ...hit, live: false, cached: true, at: Date.now() };
    const guess = { ongole: 118, rkv: 62, nuzvid: 74, sklm: 68, tirupati: 72 }[id] ?? 80;
    const points = site.samples.map(([lng, lat], i) => ({
      lng,
      lat,
      pm25: 18 + i * 2,
      pm10: 36 + i * 3,
      us: guess + i * 3,
      india: guess + i * 2,
      no2: 12,
      o3: 40,
    }));
    const out = summarise(id, points, false);
    cache.set(id, out);
    return out;
  }
}

export function istHour(when = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).formatToParts(when);
  return Number(parts.find((p) => p.type === "hour")?.value ?? 12);
}

function weight(kind, hour) {
  if (kind === "academic" || kind === "library" || kind === "campus") return hour >= 8 && hour <= 17 ? 1 : hour >= 18 && hour <= 20 ? 0.35 : 0.12;
  if (kind === "hostel") return hour >= 21 || hour <= 7 ? 1 : hour >= 18 ? 0.75 : 0.28;
  if (kind === "sports") return hour >= 16 && hour <= 19 ? 1 : hour >= 6 && hour <= 8 ? 0.45 : 0.15;
  if (kind === "transit") return (hour >= 7 && hour <= 10) || (hour >= 17 && hour <= 20) ? 1 : 0.45;
  if (kind === "gate") return (hour >= 7 && hour <= 9) || (hour >= 16 && hour <= 18) ? 0.9 : 0.3;
  return hour >= 9 && hour <= 20 ? 0.85 : 0.4;
}

export function populationField(id, hour = istHour()) {
  return SITES[id].hot.map((h) => ({ ...h, w: weight(h.kind, hour) }));
}

function heatColor(t, kind) {
  t = Math.max(0, Math.min(1, t));
  if (kind === "air") {
    if (t < 0.33) return [46, 157, 87, 0.2 + t * 0.34];
    if (t < 0.66) return [224, 168, 42, 0.24 + t * 0.28];
    return [210, 69, 58, 0.28 + t * 0.26];
  }
  if (t < 0.4) return [48, 120, 196, 0.18 + t * 0.3];
  if (t < 0.7) return [232, 176, 48, 0.22 + t * 0.26];
  return [196, 64, 72, 0.26 + t * 0.24];
}

function metres(a, b) {
  const kx = 111320 * Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
  return Math.hypot((a[0] - b[0]) * kx, (a[1] - b[1]) * 110650);
}

function idw(samples, at, key) {
  let w = 0, v = 0;
  for (const p of samples) {
    const val = p[key];
    if (!Number.isFinite(val)) continue;
    const d = metres([p.lng, p.lat], at);
    const ww = 1 / Math.max(80, d * d);
    w += ww;
    v += ww * val;
  }
  return w ? v / w : null;
}

function idwLocal(samples, at, key) {
  let w = 0, v = 0;
  for (const p of samples) {
    const val = p[key];
    if (!Number.isFinite(val) || !p.xy) continue;
    const d = Math.hypot(at[0] - p.xy[0], at[1] - p.xy[1]);
    const ww = 1 / Math.max(24, d * d);
    w += ww;
    v += ww * val;
  }
  return w ? v / w : null;
}

function roadBoost(site, at, local) {
  let boost = 1;
  for (const h of site.hot) {
    const d = local ? Math.hypot(at[0] - h.xy[0], at[1] - h.xy[1]) : metres(at, h.at);
    const span = local ? h.r * 1.8 : h.r * 111000 * 1.8;
    if (d >= span) continue;
    const k = 1 - d / span;
    boost += ((h.road ?? 1) - 1) * k;
  }
  return Math.max(0.62, Math.min(1.35, boost));
}

function grid(box, nx, ny) {
  const cells = [];
  const dx = (box[2] - box[0]) / nx, dy = (box[3] - box[1]) / ny;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) cells.push({ x: box[0] + (i + 0.5) * dx, y: box[1] + (j + 0.5) * dy, dx, dy });
  return cells;
}

/** Draw a soft ground heatmap. project(blob) returns canvas pixels and radii. */
export function paintHeat(ctx, blobs, project, kind, clear = true) {
  const w = ctx.canvas.clientWidth, h = ctx.canvas.clientHeight;
  if (clear) ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
  for (const b of blobs) {
    const p = project(b);
    if (!p) continue;
    if (p.x < -120 || p.y < -120 || p.x > w + 120 || p.y > h + 120) continue;
    const capX = kind === "people" ? 280 : 160;
    const capY = kind === "people" ? 210 : 120;
    const floorX = kind === "people" ? 16 : 12;
    const floorY = kind === "people" ? 14 : 10;
    const rx = Math.max(floorX, Math.min(p.rx ?? p.r ?? 36, capX));
    const ry = Math.max(floorY, Math.min(p.ry ?? p.r ?? 36, capY));
    const [r, gch, bl, a] = heatColor(b.t, kind);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    g.addColorStop(0, `rgba(${r},${gch},${bl},${a})`);
    g.addColorStop(0.55, `rgba(${r},${gch},${bl},${a * 0.42})`);
    g.addColorStop(1, `rgba(${r},${gch},${bl},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function airBlobs(id, aq) {
  const site = SITES[id];
  const cells = site.local ? grid(site.box, 14, 14) : grid(site.box, 16, 14);
  const localPts = site.local ? aq.points.map((p, i) => ({ ...p, xy: site.spots[i] ?? site.spots[0] })) : null;
  return cells.map((c) => {
    const at = [c.x, c.y];
    const base = site.local ? idwLocal(localPts, at, "india") ?? aq.aqi ?? 80 : idw(aq.points, at, "india") ?? aq.aqi ?? 80;
    const t = Math.min(1, (base * roadBoost(site, at, site.local)) / 320);
    return site.local ? { xy: at, r: Math.max(c.dx, c.dy) * 0.95, t } : { at, r: Math.max(c.dx, c.dy) * 0.95, t };
  });
}

const DELTA_HUBS = [
  { at: [81.78, 16.72], r: 0.52, t: 0.74, label: "Godavari delta" },
  { at: [81.12, 16.42], r: 0.4, t: 0.7, label: "West Godavari delta" },
  { at: [80.92, 16.12], r: 0.42, t: 0.72, label: "Krishna delta" },
  { at: [80.54, 16.32], r: 0.36, t: 0.8, label: "Vijayawada–Guntur" },
  { at: [83.22, 17.69], r: 0.32, t: 0.82, label: "Visakhapatnam" },
  { at: [80.05, 15.5], r: 0.22, t: 0.58, label: "Ongole coast" },
];

const SPARSE_HUBS = [
  { at: [82.66, 18.08], r: 0.48, t: 0.14, label: "Paderu Agency" },
  { at: [82.88, 18.32], r: 0.34, t: 0.16, label: "Araku Agency" },
  { at: [81.72, 17.52], r: 0.4, t: 0.13, label: "Maredumilli forests" },
  { at: [83.55, 18.78], r: 0.36, t: 0.15, label: "Manyam Agency" },
  { at: [78.92, 15.92], r: 0.46, t: 0.12, label: "Nallamala" },
  { at: [79.18, 15.72], r: 0.3, t: 0.14, label: "Nallamala east" },
];

export function apPeopleBlobs(hour = istHour()) {
  const day = hour >= 8 && hour <= 20 ? 1 : 0.74;
  const blobs = [];
  for (const d of AP_DISTRICTS) {
    const urban = d.pop >= 2000000;
    blobs.push({
      at: d.at,
      r: 0.34 + Math.min(0.22, d.pop / 9e6),
      t: (0.4 + Math.min(0.48, d.pop / 3.4e6)) * day,
      label: d.name,
      kind: urban ? "core" : "civic",
    });
  }
  for (const hub of DELTA_HUBS) blobs.push({ ...hub, t: hub.t * day, kind: "core" });
  for (const hub of SPARSE_HUBS) blobs.push({ ...hub, t: hub.t * day, kind: "civic" });
  for (const p of AP_PLACES) {
    const urban = p.category === "District HQ" || p.pop >= 80000;
    const sparse = p.category === "Tribal / Agency" || p.category === "Nallamala Forest";
    const t = (urban ? 0.58 + Math.min(0.34, p.pop / 2.4e6) : sparse ? 0.14 : 0.28) * day;
    const r = urban ? 0.16 + Math.min(0.18, p.pop / 5e6) : sparse ? 0.08 : 0.1;
    blobs.push({ at: p.at, r, t, label: p.name, kind: urban ? "core" : "civic" });
  }
  return blobs;
}

/** Local Ongole / campus density when zoomed in; AP-wide field when zoomed out. */
export function peopleBlobs(id, hour = istHour(), zoom = 14) {
  const local = populationField(id, hour).map((h) => ({ ...h, t: h.w }));
  if (zoom >= 12.35) return local;
  const state = apPeopleBlobs(hour);
  if (zoom >= 10.1) return [...state, ...local];
  return state;
}
