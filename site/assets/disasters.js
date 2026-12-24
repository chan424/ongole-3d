// Live Andhra Pradesh disaster checks. Alerts are raised only from live
// Open-Meteo and USGS readings. Baseline risk zones are labelled as such
// and never presented as an active emergency.
const WX = "https://api.open-meteo.com/v1/forecast";
const QUAKE = "https://earthquake.usgs.gov/fdsnws/event/1/query";

export const POINTS = [
  { id: "ongole", name: "Ongole", at: [80.0499, 15.5057], coast: true },
  { id: "vizag", name: "Visakhapatnam", at: [83.2185, 17.6868], coast: true },
  { id: "kakinada", name: "Kakinada", at: [82.2475, 16.9891], coast: true },
  { id: "nellore", name: "Nellore", at: [79.9865, 14.4426], coast: true },
  { id: "tirupati", name: "Tirupati", at: [79.4192, 13.6288], coast: false },
  { id: "machili", name: "Machilipatnam", at: [81.1389, 16.1875], coast: true },
  { id: "sklm", name: "Srikakulam", at: [83.8938, 18.2949], coast: true },
];

export const AP_VIEW = { center: [80.7, 16.2], zoom: 6.55, pitch: 28, bearing: 0, elevation: 0 };
export const AP_BOUNDS = [76.7, 12.4, 84.9, 19.3];

/** Coastal watch corridor along Andhra Pradesh — a baseline risk zone. */
export const COAST = [
  [84.12, 19.12], [83.95, 18.32], [83.32, 17.72], [82.28, 16.98], [81.18, 16.18],
  [80.62, 15.82], [80.15, 15.42], [80.05, 14.45], [80.18, 13.72],
];

export const BASINS = [
  { id: "godavari", name: "Godavari basin", at: [81.78, 16.92], r: 0.55, kind: "flood" },
  { id: "krishna", name: "Krishna basin", at: [80.62, 16.18], r: 0.48, kind: "flood" },
  { id: "penna", name: "Penna basin", at: [79.85, 14.48], r: 0.38, kind: "flood" },
];

const cache = { at: 0, data: null };

const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);

async function get(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(14000), credentials: "omit", referrerPolicy: "no-referrer" });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

function classify(p) {
  const alerts = [];
  const gust = p.gust ?? 0, wind = p.wind ?? 0, rain = p.rain ?? 0, temp = p.temp, code = p.code ?? 0;
  if (p.coast && (gust >= 62 || wind >= 50)) {
    alerts.push({
      kind: "cyclone",
      severity: gust >= 118 || wind >= 90 ? "severe" : gust >= 89 || wind >= 63 ? "warning" : "watch",
      title: gust >= 89 ? "Cyclonic wind on the coast" : "Coastal gale watch",
      detail: `${p.name}: wind ${Math.round(wind)} km/h, gusts ${Math.round(gust)} km/h.`,
    });
  } else if (gust >= 75 || wind >= 60) {
    alerts.push({
      kind: "wind",
      severity: "warning",
      title: "Damaging wind",
      detail: `${p.name}: wind ${Math.round(wind)} km/h, gusts ${Math.round(gust)} km/h.`,
    });
  }
  if (rain >= 15.6 || code >= 82) {
    alerts.push({
      kind: "flood",
      severity: rain >= 35 ? "severe" : "warning",
      title: rain >= 35 ? "Very heavy rain" : "Heavy rain / flood risk",
      detail: `${p.name}: ${rain.toFixed(1)} mm precipitation in the current hour.`,
    });
  }
  if (temp != null && ((p.coast && temp >= 40) || (!p.coast && temp >= 42) || temp >= 45)) {
    alerts.push({
      kind: "heat",
      severity: temp >= 45 ? "severe" : "warning",
      title: "Heatwave conditions",
      detail: `${p.name}: ${Math.round(temp)}°C.`,
    });
  }
  if (code >= 95) {
    alerts.push({
      kind: "storm",
      severity: "warning",
      title: "Thunderstorm",
      detail: `${p.name}: thunderstorm reported by the weather model.`,
    });
  }
  return alerts;
}

function readRow(row, site) {
  const c = row.current ?? {};
  return {
    ...site,
    temp: num(c.temperature_2m, -10, 55),
    rain: num(c.precipitation, 0, 400) ?? num(c.rain, 0, 400) ?? 0,
    wind: num(c.wind_speed_10m, 0, 250) ?? 0,
    gust: num(c.wind_gusts_10m, 0, 300) ?? 0,
    code: num(c.weather_code, 0, 99) ?? 0,
  };
}

function quakeAlert(f) {
  const mag = f.properties?.mag, place = String(f.properties?.place ?? "South India");
  const [lng, lat] = f.geometry?.coordinates ?? [];
  if (!Number.isFinite(mag) || !Number.isFinite(lat) || mag < 4) return null;
  const nearAp = lat >= 12.4 && lat <= 19.6 && lng >= 76.5 && lng <= 87.5;
  if (!nearAp && mag < 5) return null;
  return {
    kind: "quake",
    severity: mag >= 5.5 ? "severe" : mag >= 4.5 ? "warning" : "watch",
    title: `Earthquake M${mag.toFixed(1)}`,
    detail: place,
    at: [lng, lat],
    mag,
    time: f.properties.time,
  };
}

export async function liveDisasters() {
  if (cache.data && Date.now() - cache.at < 8 * 60e3) return cache.data;
  const lat = POINTS.map((p) => p.at[1]).join(",");
  const lng = POINTS.map((p) => p.at[0]).join(",");
  const start = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const wxUrl = `${WX}?latitude=${lat}&longitude=${lng}&current=temperature_2m,precipitation,rain,wind_speed_10m,wind_gusts_10m,weather_code&timezone=Asia%2FKolkata`;
  const qUrl = `${QUAKE}?format=geojson&starttime=${start}&minlatitude=8&maxlatitude=22&minlongitude=76&maxlongitude=92&minmagnitude=3.5&orderby=time&limit=40`;
  const [wx, qu] = await Promise.allSettled([get(wxUrl), get(qUrl)]);
  const points = [];
  const alerts = [];
  let weatherLive = false, quakeLive = false;
  if (wx.status === "fulfilled") {
    weatherLive = true;
    const rows = Array.isArray(wx.value) ? wx.value : [wx.value];
    rows.forEach((row, i) => {
      const p = readRow(row, POINTS[i] ?? POINTS[0]);
      points.push(p);
      for (const a of classify(p)) alerts.push({ ...a, at: p.at, place: p.name, live: true });
    });
  } else {
    for (const site of POINTS) points.push({ ...site, temp: null, rain: 0, wind: 0, gust: 0, code: 0, failed: true });
  }
  const quakes = [];
  if (qu.status === "fulfilled") {
    quakeLive = true;
    for (const f of qu.value?.features ?? []) {
      const a = quakeAlert(f);
      if (!a) continue;
      quakes.push(a);
      alerts.push({ ...a, live: true, place: a.detail });
    }
  }
  const data = {
    at: Date.now(),
    live: weatherLive || quakeLive,
    weatherLive,
    quakeLive,
    points,
    quakes,
    alerts,
    failed: !weatherLive && !quakeLive,
  };
  cache.at = Date.now();
  cache.data = data;
  return data;
}

function projectLine(ctx, map, coords, color, width) {
  ctx.beginPath();
  coords.forEach((ll, i) => {
    const p = map.project(ll);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
}

function blob(ctx, map, at, metres, fill) {
  const p = map.project(at);
  const east = map.project([at[0] + metres / (111320 * Math.cos((at[1] * Math.PI) / 180)), at[1]]);
  const r = Math.max(10, Math.hypot(east.x - p.x, east.y - p.y));
  const g = ctx.createRadialGradient(p.x, p.y, r * 0.1, p.x, p.y, r);
  g.addColorStop(0, fill);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw baseline risk zones and live alerts. Live alerts are the only filled red markers. */
export function paintDisasters(ctx, map, data) {
  const w = ctx.canvas.clientWidth, h = ctx.canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = 0.9;
  projectLine(ctx, map, COAST, "rgba(36, 92, 168, 0.55)", 18);
  projectLine(ctx, map, COAST, "rgba(245, 184, 28, 0.9)", 3);
  for (const b of BASINS) blob(ctx, map, b.at, b.r * 111000, "rgba(48, 120, 196, 0.28)");
  for (const p of data?.points ?? []) {
    const at = map.project(p.at);
    ctx.fillStyle = p.failed ? "#8d9692" : "#0b6b3f";
    ctx.beginPath();
    ctx.arc(at.x, at.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  for (const a of data?.alerts ?? []) {
    if (!a.at) continue;
    const at = map.project(a.at);
    ctx.fillStyle = a.severity === "severe" ? "#b42318" : "#d97706";
    ctx.beginPath();
    ctx.arc(at.x, at.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function bannerText(data) {
  if (!data?.alerts?.length) return "";
  const top = data.alerts.slice().sort((a, b) => rank(b.severity) - rank(a.severity))[0];
  return `${top.title} · ${top.detail}`;
}
const rank = (s) => (s === "severe" ? 3 : s === "warning" ? 2 : 1);
