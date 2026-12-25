// Live Andhra Pradesh disaster checks. Alerts are raised only from live
// Open-Meteo, USGS and GDACS readings. Baseline risk zones are labelled as
// such and never presented as an active emergency.
const WX = "https://api.open-meteo.com/v1/forecast";
const QUAKE = "https://earthquake.usgs.gov/fdsnws/event/1/query";
const GDACS = "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH";

export const POINTS = [
  { id: "rgukt-ongole", name: "RGUKT Ongole", short: "Ongole SSN", at: [79.969, 15.5377], coast: false, campus: true },
  { id: "rgukt-rkv", name: "RGUKT RK Valley", short: "RK Valley", at: [78.5392, 14.3354], coast: false, campus: true },
  { id: "rgukt-nuzvid", name: "RGUKT Nuzvid", short: "Nuzvid", at: [80.8226, 16.7924], coast: false, campus: true },
  { id: "rgukt-sklm", name: "RGUKT Srikakulam", short: "Srikakulam", at: [83.8254, 18.2888], coast: true, campus: true },
  { id: "ongole", name: "Ongole", at: [80.0499, 15.5057], coast: true },
  { id: "vizag", name: "Visakhapatnam", at: [83.2185, 17.6868], coast: true },
  { id: "kakinada", name: "Kakinada", at: [82.2475, 16.9891], coast: true },
  { id: "nellore", name: "Nellore", at: [79.9865, 14.4426], coast: true },
  { id: "machili", name: "Machilipatnam", at: [81.1389, 16.1875], coast: true },
  { id: "sklm", name: "Srikakulam", at: [83.8938, 18.2949], coast: true },
  { id: "tirupati", name: "Tirupati", at: [79.4192, 13.6288], coast: false },
  { id: "vijayawada", name: "Vijayawada", at: [80.648, 16.5062], coast: false },
  { id: "kurnool", name: "Kurnool", at: [78.0373, 15.8281], coast: false },
  { id: "anantapur", name: "Anantapur", at: [77.6006, 14.6819], coast: false },
  { id: "paderu", name: "Paderu / Araku Agency", short: "Paderu Agency", at: [82.6646, 18.0833], coast: false },
];

export const CAMPUS_WX = POINTS.filter((p) => p.campus);

export const AP_VIEW = { center: [80.45, 16.22], zoom: 6.38, pitch: 28, bearing: 0, elevation: 0 };
export const AP_BOUNDS = [76.7, 12.4, 84.9, 19.3];

/** Coastal watch corridor along Andhra Pradesh — a baseline risk zone. */
export const COAST = [
  [84.12, 19.12], [83.95, 18.32], [83.32, 17.72], [82.28, 16.98], [81.18, 16.18],
  [80.62, 15.82], [80.15, 15.42], [80.05, 14.45], [80.18, 13.72],
];

export const BASINS = [
  { id: "godavari", name: "Godavari basin", at: [81.78, 16.92], r: 0.55, kind: "flood", color: "rgba(36, 92, 168, 0.32)" },
  { id: "krishna", name: "Krishna basin", at: [80.62, 16.18], r: 0.48, kind: "flood", color: "rgba(28, 122, 148, 0.32)" },
  { id: "penna", name: "Penna basin", at: [79.85, 14.48], r: 0.38, kind: "flood", color: "rgba(64, 92, 176, 0.32)" },
  { id: "vamsadhara", name: "Vamsadhara / Nagavali", at: [83.92, 18.42], r: 0.32, kind: "flood", color: "rgba(32, 128, 132, 0.34)" },
];

const BOB = { lat0: 5, lat1: 23.2, lng0: 77, lng1: 98.5 };
const AP = { lat0: 12.2, lat1: 19.7, lng0: 76.5, lng1: 85.2 };
const cache = { at: 0, data: null };
const rank = (s) => (s === "severe" ? 3 : s === "warning" ? 2 : s === "watch" ? 1 : 0);

const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
const inside = (lat, lng, box) => lat >= box.lat0 && lat <= box.lat1 && lng >= box.lng0 && lng <= box.lng1;

async function get(url, ms = 14000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), credentials: "omit", referrerPolicy: "no-referrer" });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

function peak(arr, lo, hi) {
  if (!Array.isArray(arr) || !arr.length) return null;
  let m = null;
  for (const v of arr) {
    const n = num(v, lo, hi);
    if (n == null) continue;
    m = m == null ? n : Math.max(m, n);
  }
  return m;
}

function total(arr, lo, hi) {
  if (!Array.isArray(arr) || !arr.length) return 0;
  let s = 0;
  for (const v of arr) s += num(v, lo, hi) ?? 0;
  return s;
}

function worse(a, b) {
  return rank(a) >= rank(b) ? a : b;
}

function classify(p) {
  const alerts = [];
  const gustNow = p.gust ?? 0, windNow = p.wind ?? 0, rainNow = p.rain ?? 0;
  const gust = Math.max(gustNow, p.peakGust ?? 0), wind = Math.max(windNow, p.peakWind ?? 0);
  const rain = Math.max(rainNow, p.peakRain ?? 0), rain24 = p.rain24 ?? 0;
  const temp = Math.max(p.temp ?? -99, p.peakTemp ?? -99);
  const code = p.code ?? 0, storm = code >= 95 || p.storm24;
  const ahead = gust > gustNow + 4 || wind > windNow + 4 || rain > rainNow + 1 || rain24 >= 64.5 || (p.peakTemp ?? 0) > (p.temp ?? 0) + 0.6;
  const when = ahead ? " Next 24 h peak is included." : "";
  if (p.coast && (gust >= 62 || wind >= 50)) {
    alerts.push({
      kind: "cyclone",
      severity: gust >= 118 || wind >= 90 ? "severe" : gust >= 89 || wind >= 63 ? "warning" : "watch",
      title: gust >= 89 ? "Cyclonic wind on the coast" : "Coastal gale watch",
      detail: `${p.name}: wind ${Math.round(windNow)} km/h, gusts ${Math.round(gustNow)} km/h; 24 h peak gusts ${Math.round(gust)} km/h.${when}`,
    });
  } else if (gust >= 75 || wind >= 60) {
    alerts.push({
      kind: "wind",
      severity: gust >= 100 || wind >= 80 ? "severe" : "warning",
      title: "Damaging wind",
      detail: `${p.name}: wind ${Math.round(windNow)} km/h, gusts ${Math.round(gustNow)} km/h; 24 h peak gusts ${Math.round(gust)} km/h.${when}`,
    });
  }
  if (rain >= 15.6 || rain24 >= 64.5 || code >= 82) {
    const heavy = rain >= 35 || rain24 >= 115.6;
    alerts.push({
      kind: "flood",
      severity: heavy ? "severe" : rain24 >= 64.5 || rain >= 15.6 ? "warning" : "watch",
      title: heavy ? "Very heavy rain" : "Heavy rain / flood risk",
      detail: `${p.name}: ${rainNow.toFixed(1)} mm this hour; 24 h peak ${rain.toFixed(1)} mm/h, total ${rain24.toFixed(1)} mm.${when}`,
    });
  }
  if (temp >= 0 && ((p.coast && temp >= 40) || (!p.coast && temp >= 42) || temp >= 45)) {
    alerts.push({
      kind: "heat",
      severity: temp >= 45 ? "severe" : "warning",
      title: "Heatwave conditions",
      detail: `${p.name}: ${p.temp == null ? "—" : Math.round(p.temp)}°C now; 24 h peak ${Math.round(temp)}°C.${when}`,
    });
  }
  if (storm) {
    alerts.push({
      kind: "storm",
      severity: "warning",
      title: "Thunderstorm",
      detail: `${p.name}: thunderstorm in the live model${p.storm24 && code < 95 ? " during the next 24 hours" : ""}.`,
    });
  }
  return alerts;
}

function readRow(row, site) {
  const c = row.current ?? {};
  const h = row.hourly ?? {};
  const codes = Array.isArray(h.weather_code) ? h.weather_code : [];
  return {
    ...site,
    temp: num(c.temperature_2m, -10, 55),
    rain: num(c.precipitation, 0, 400) ?? num(c.rain, 0, 400) ?? 0,
    wind: num(c.wind_speed_10m, 0, 250) ?? 0,
    gust: num(c.wind_gusts_10m, 0, 300) ?? 0,
    code: num(c.weather_code, 0, 99) ?? 0,
    peakTemp: peak(h.temperature_2m, -10, 55),
    peakRain: peak(h.precipitation, 0, 400) ?? 0,
    rain24: total(h.precipitation, 0, 400),
    peakWind: peak(h.wind_speed_10m, 0, 250) ?? 0,
    peakGust: peak(h.wind_gusts_10m, 0, 300) ?? 0,
    storm24: codes.some((v) => (num(v, 0, 99) ?? 0) >= 95),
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
    source: "USGS",
  };
}

function gdacsAlert(f) {
  const p = f.properties ?? {};
  const current = String(p.iscurrent ?? "").toLowerCase() === "true";
  if (!current) return null;
  const type = String(p.eventtype ?? "").toUpperCase();
  if (type !== "TC" && type !== "FL") return null;
  const geom = f.geometry;
  let lng, lat;
  if (geom?.type === "Point") [lng, lat] = geom.coordinates ?? [];
  else if (Array.isArray(f.bbox) && f.bbox.length >= 2) [lng, lat] = f.bbox;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const country = String(p.country ?? "");
  const nearBob = inside(lat, lng, BOB);
  const nearAp = inside(lat, lng, AP) || (/india/i.test(country) && inside(lat, lng, { lat0: 8, lat1: 22, lng0: 76, lng1: 88 }));
  if (type === "TC" && !nearBob) return null;
  if (type === "FL" && !nearAp) return null;
  const level = String(p.alertlevel ?? "Green").toLowerCase();
  if (type === "FL" && level === "green" && !inside(lat, lng, AP)) return null;
  const severity = level === "red" ? "severe" : level === "orange" ? "warning" : "watch";
  const name = String(p.name || p.eventname || (type === "TC" ? "Tropical cyclone" : "Flood"));
  const wind = p.severitydata?.severity;
  const windText = type === "TC" && Number.isFinite(wind) ? ` Peak wind about ${Math.round(wind)} km/h.` : "";
  return {
    kind: type === "TC" ? "cyclone" : "flood",
    severity,
    title: type === "TC" ? `GDACS cyclone · ${name}` : `GDACS flood · ${name}`,
    detail: `${p.htmldescription || p.description || name}.${windText}`.replace(/\.\./g, "."),
    at: [lng, lat],
    source: "GDACS",
    eventid: p.eventid,
    alertlevel: p.alertlevel,
  };
}

export function stationAlerts(p, alerts) {
  return (alerts ?? []).filter((a) => a.stationId === p.id || (a.place === p.name && a.source !== "GDACS" && a.kind !== "quake"));
}

export function stationStatus(p, alerts) {
  let s = "clear";
  for (const a of stationAlerts(p, alerts)) s = worse(s, a.severity);
  return s;
}

export async function liveDisasters() {
  if (cache.data && Date.now() - cache.at < 8 * 60e3) return cache.data;
  const lat = POINTS.map((p) => p.at[1]).join(",");
  const lng = POINTS.map((p) => p.at[0]).join(",");
  const start = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const from = new Date(Date.now() - 12 * 864e5).toISOString().slice(0, 10);
  const to = new Date().toISOString().slice(0, 10);
  const wxUrl = `${WX}?latitude=${lat}&longitude=${lng}&current=temperature_2m,precipitation,rain,wind_speed_10m,wind_gusts_10m,weather_code&hourly=temperature_2m,precipitation,wind_speed_10m,wind_gusts_10m,weather_code&forecast_hours=24&timezone=Asia%2FKolkata`;
  const qUrl = `${QUAKE}?format=geojson&starttime=${start}&minlatitude=8&maxlatitude=22&minlongitude=76&maxlongitude=92&minmagnitude=3.5&orderby=time&limit=40`;
  const gUrl = `${GDACS}?eventlist=TC;FL&fromdate=${from}&todate=${to}&alertlevel=green;orange;red`;
  const [wx, qu, gd] = await Promise.allSettled([get(wxUrl), get(qUrl), get(gUrl, 10000)]);
  const points = [];
  const alerts = [];
  let weatherLive = false, quakeLive = false, gdacsLive = false;
  if (wx.status === "fulfilled") {
    weatherLive = true;
    const rows = Array.isArray(wx.value) ? wx.value : [wx.value];
    rows.forEach((row, i) => {
      const p = readRow(row, POINTS[i] ?? POINTS[0]);
      points.push(p);
      for (const a of classify(p)) alerts.push({ ...a, at: p.at, place: p.name, stationId: p.id, live: true, source: "Open-Meteo" });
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
  const gdacs = [];
  if (gd.status === "fulfilled") {
    gdacsLive = true;
    const seen = new Set();
    for (const f of gd.value?.features ?? []) {
      const a = gdacsAlert(f);
      if (!a) continue;
      const key = `${a.kind}:${a.eventid ?? a.title}:${a.at}`;
      if (seen.has(key)) continue;
      seen.add(key);
      gdacs.push(a);
      alerts.push({ ...a, live: true, place: a.title });
    }
  }
  alerts.sort((a, b) => rank(b.severity) - rank(a.severity));
  const data = {
    at: Date.now(),
    live: weatherLive || quakeLive || gdacsLive,
    weatherLive,
    quakeLive,
    gdacsLive,
    points,
    quakes,
    gdacs,
    alerts,
    failed: !weatherLive && !quakeLive && !gdacsLive,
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
  return { p, r };
}

function drawLabel(ctx, text, x, y, fill = "#1d2422", size = 12) {
  ctx.font = `600 ${size}px "Anek Telugu", sans-serif`;
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = "rgba(255,255,255,0.94)";
  ctx.fillStyle = fill;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

function ring(ctx, x, y, r, color, width = 3) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

const SEV = { severe: "#b42318", warning: "#d97706", watch: "#ca8a04", clear: "#0b6b3f" };

/** Draw baseline risk zones and live alerts. Live alerts are the only filled red markers. */
export function paintDisasters(ctx, map, data, selectedId) {
  const w = ctx.canvas.clientWidth, h = ctx.canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = 0.92;
  projectLine(ctx, map, COAST, "rgba(36, 92, 168, 0.55)", 18);
  projectLine(ctx, map, COAST, "rgba(245, 184, 28, 0.95)", 3);
  const taken = [];
  const placeLabel = (text, x, y, fill, size) => {
    ctx.font = `600 ${size}px "Anek Telugu", sans-serif`;
    const tw = ctx.measureText(text).width;
    const box = { x, y: y - size, w: tw, h: size + 4 };
    if (taken.some((t) => box.x < t.x + t.w + 4 && box.x + box.w + 4 > t.x && box.y < t.y + t.h + 2 && box.y + box.h + 2 > t.y)) return;
    if (box.x < 4 || box.y < 4 || box.x + box.w > w - 4 || box.y + box.h > h - 4) return;
    taken.push(box);
    drawLabel(ctx, text, x, y, fill, size);
  };
  const coastAt = map.project([82.55, 16.55]);
  placeLabel("Bay of Bengal Coastal Cyclone Watch", coastAt.x + 8, coastAt.y, "#245ca8", 12);
  for (const b of BASINS) {
    const { p } = blob(ctx, map, b.at, b.r * 111000, b.color);
    ring(ctx, p.x, p.y, Math.max(16, b.r * 18), "rgba(36, 92, 168, 0.55)", 1.4);
    placeLabel(`${b.name} · baseline`, p.x + 10, p.y + 16, "#245ca8", 11);
  }
  const alerts = data?.alerts ?? [];
  const zoom = map.getZoom();
  const ordered = [...(data?.points ?? [])].sort((a, b) => Number(b.campus) - Number(a.campus));
  for (const p of ordered) {
    const at = map.project(p.at);
    if (at.x < -30 || at.y < -30 || at.x > w + 30 || at.y > h + 30) continue;
    const status = p.failed ? "failed" : stationStatus(p, alerts);
    const selected = selectedId === p.id;
    if (status !== "clear" && status !== "failed") ring(ctx, at.x, at.y, selected ? 14 : 11, SEV[status], 3);
    ctx.fillStyle = p.failed ? "#8d9692" : p.campus ? "#0b6b3f" : "#1f7a4d";
    ctx.beginPath();
    ctx.arc(at.x, at.y, selected ? 7 : p.campus ? 6.2 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = selected ? 2.2 : 1.5;
    ctx.stroke();
    if (p.campus || selected || zoom >= 7.15) {
      placeLabel(p.short ?? p.name, at.x + 9, at.y + 4, status === "clear" || status === "failed" ? "#1d2422" : SEV[status], p.campus ? 12 : 11);
    }
  }
  for (const a of alerts) {
    if (!a.at || a.stationId) continue;
    const at = map.project(a.at);
    ring(ctx, at.x, at.y, 13, SEV[a.severity] ?? "#d97706", 3);
    ctx.fillStyle = SEV[a.severity] ?? "#d97706";
    ctx.beginPath();
    ctx.arc(at.x, at.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
    drawLabel(ctx, a.title, at.x + 12, at.y + 4, SEV[a.severity] ?? "#b42318", 12);
  }
  ctx.restore();
}

export function hitDisaster(map, lngLat, data, maxPx = 18) {
  if (!map || !data) return null;
  const tap = map.project([lngLat.lng, lngLat.lat]);
  let best = null, gap = maxPx;
  for (const a of data.alerts ?? []) {
    if (!a.at || a.stationId) continue;
    const at = map.project(a.at);
    const d = Math.hypot(at.x - tap.x, at.y - tap.y);
    if (d < gap) (gap = d), (best = { type: "alert", alert: a, at: a.at, id: a.eventid ?? a.title });
  }
  for (const p of data.points ?? []) {
    const at = map.project(p.at);
    const d = Math.hypot(at.x - tap.x, at.y - tap.y);
    if (d < gap) (gap = d), (best = { type: "station", station: p, at: p.at, id: p.id });
  }
  return best;
}

export function bannerText(data) {
  if (!data?.alerts?.length) return "";
  const top = data.alerts.slice().sort((a, b) => rank(b.severity) - rank(a.severity))[0];
  const n = data.alerts.length;
  return `${top.title} · ${top.detail}${n > 1 ? ` · ${n} live alerts` : ""}`;
}

export function topAlert(data) {
  if (!data?.alerts?.length) return null;
  return data.alerts.slice().sort((a, b) => rank(b.severity) - rank(a.severity))[0];
}

export function alertSignature(data) {
  const top = topAlert(data);
  return top ? `${top.severity}|${top.kind}|${top.title}|${top.at}` : "";
}
