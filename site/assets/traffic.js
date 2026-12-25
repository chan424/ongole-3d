// Modeled Andhra Pradesh traffic corridors. There is no free live feed for
// these roads, so congestion follows the IST clock: peaks, midday and night.
import { istHour } from "./heat.js";

export const TRAFFIC_COLORS = {
  smooth: "#2e9d57",
  moderate: "#d4b12a",
  heavy: "#e07a1f",
  congested: "#c8322b",
};

export const TRAFFIC_LABELS = {
  smooth: "Smooth",
  moderate: "Moderate",
  heavy: "Heavy",
  congested: "Congested",
};

export const TRAFFIC_FILTERS = ["All", "4 RGUKT Campuses", "Ongole", "Tirupati & SVU", "AP Highways & Cities"];

const C = (id, name, town, kind, free, path, note, groups) => ({ id, name, town, kind, free, path, note, groups });

export const CORRIDORS = [
  C("ongole-kurnool", "Kurnool Road / SH-39", "Ongole", "campus", 42, [
    [80.0496, 15.5078], [80.0338, 15.5164], [80.0182, 15.5268], [80.0051, 15.5336], [79.9864, 15.5362], [79.9690, 15.5377],
  ], "Town to Pernamitta and the SSN / RGUKT Ongole campus.", ["campus", "ongole"]),
  C("ongole-trunk", "Trunk Road", "Ongole", "urban", 32, [
    [80.0571, 15.4978], [80.0524, 15.4992], [80.0498, 15.5001], [80.0462, 15.5034], [80.0418, 15.5112],
  ], "Station, church quarter and the APSRTC bus stand.", ["ongole"]),
  C("ongole-santhapet", "Santhapet", "Ongole", "urban", 26, [
    [80.0448, 15.4994], [80.0476, 15.4972], [80.0508, 15.4954], [80.0536, 15.4938],
  ], "Market streets south of Trunk Road.", ["ongole"]),
  C("ongole-bus", "Addanki Bus Stand", "Ongole", "urban", 28, [
    [80.0386, 15.5088], [80.0418, 15.5112], [80.0454, 15.5136], [80.0488, 15.5168],
  ], "Bus-stand approaches and the tank-side roads.", ["ongole"]),
  C("ongole-bypass", "Ongole Bypass / NH-16", "Ongole", "highway", 72, [
    [80.0688, 15.4784], [80.0762, 15.4966], [80.0794, 15.5128], [80.0746, 15.5312], [80.0662, 15.5468],
  ], "Eastern bypass taking NH-16 around the town.", ["ongole", "highways"]),
  C("nuzvid-approach", "RGUKT Nuzvid approach", "Nuzvid", "campus", 40, [
    [80.968, 16.642], [80.932, 16.688], [80.888, 16.742], [80.845, 16.788], [80.8226, 16.7924],
  ], "Hanuman Junction / NH-16 – Nuzvid – RGUKT Nuzvid campus gate.", ["campus"]),
  C("rkv-approach", "RGUKT RK Valley approach", "RK Valley", "campus", 38, [
    [78.824, 14.467], [78.742, 14.438], [78.658, 14.402], [78.572, 14.368], [78.5392, 14.3354], [78.458, 14.365], [78.342, 14.392], [78.225, 14.421],
  ], "Kadapa / Vempalli – Idupulapaya / RK Valley campus gate – Pulivendula.", ["campus"]),
  C("sklm-approach", "RGUKT Srikakulam approach", "Srikakulam", "campus", 40, [
    [83.812, 18.248], [83.818, 18.268], [83.8254, 18.2888], [83.852, 18.292], [83.8938, 18.2949],
  ], "NH-16 Etcherla – RGUKT Srikakulam campus gate – Srikakulam town.", ["campus"]),
  C("nh16", "NH-16 coastal corridor", "Andhra Pradesh", "highway", 78, [
    [79.9865, 14.4426], [79.912, 14.78], [80.012, 15.18], [80.072, 15.51], [80.18, 15.78],
    [80.167, 16.089], [80.4365, 16.3067], [80.648, 16.5062], [80.92, 16.62], [81.1154, 16.7104],
    [81.46, 16.86], [81.804, 17.0005], [82.2475, 16.9891], [82.68, 17.22], [83.0035, 17.689],
    [83.2185, 17.6868], [83.42, 17.98], [83.62, 18.16], [83.8938, 18.2949],
  ], "Nellore – Ongole – Chilakaluripet – Guntur – Vijayawada – Eluru – Rajahmundry – Visakhapatnam – Srikakulam.", ["highways"]),
  C("sh39", "Kurnool Road / SH-39", "Prakasam–Kurnool", "highway", 58, [
    [80.0499, 15.5057], [79.868, 15.582], [79.612, 15.604], [79.272, 15.735], [78.926, 15.478],
    [78.4807, 15.4736], [78.22, 15.62], [78.0425, 15.8309],
  ], "Ongole – Chimakurthy – Podili – Markapur – Kurnool.", ["highways"]),
  C("tpt-alipiri", "Alipiri Road", "Tirupati", "urban", 30, [
    [79.4192, 13.6288], [79.398, 13.636], [79.372, 13.644], [79.352, 13.6504],
  ], "Town toward the Alipiri footpath and ghat gate.", ["tirupati"]),
  C("tpt-ghat", "Tirumala Ghat approach", "Tirupati", "ghat", 28, [
    [79.352, 13.6504], [79.3488, 13.662], [79.3478, 13.672], [79.3474, 13.6833],
  ], "Ghat climb from Alipiri to Tirumala.", ["tirupati"]),
  C("tpt-station", "Tirupati Station / RTC", "Tirupati", "urban", 26, [
    [79.4192, 13.6288], [79.4198, 13.6324], [79.4216, 13.6358], [79.4232, 13.6316],
  ], "Railway station and RTC bus stand.", ["tirupati"]),
  C("tpt-renigunta", "Renigunta corridor", "Tirupati", "highway", 52, [
    [79.4232, 13.6316], [79.452, 13.638], [79.482, 13.646], [79.512, 13.651],
  ], "Tirupati toward Renigunta and the airport road.", ["tirupati", "highways"]),
  C("svu-university", "SVU Tirupati / University Road", "Tirupati", "campus", 32, [
    [79.4192, 13.6288], [79.412, 13.6282], [79.4054, 13.6274], [79.3985, 13.6263], [79.3986, 13.6284],
  ], "Tirupati town to the Sri Venkateswara University main gate and campus roads.", ["tirupati"]),
  C("vja-benz", "Benz Circle", "Vijayawada", "urban", 24, [
    [80.638, 16.492], [80.6465, 16.4975], [80.654, 16.503], [80.658, 16.51],
  ], "Benz Circle junction on the city ring.", ["highways"]),
  C("vja-mg", "MG Road", "Vijayawada", "urban", 26, [
    [80.612, 16.508], [80.624, 16.509], [80.636, 16.507], [80.648, 16.5062],
  ], "MG Road through the commercial core.", ["highways"]),
  C("vja-eluru", "Eluru Road", "Vijayawada", "urban", 28, [
    [80.648, 16.5062], [80.652, 16.516], [80.658, 16.528], [80.664, 16.538],
  ], "Eluru Road north of the city centre.", ["highways"]),
  C("vja-barrage", "Prakasam Barrage / NH-65", "Vijayawada", "highway", 48, [
    [80.582, 16.504], [80.605, 16.507], [80.628, 16.508], [80.648, 16.5062],
  ], "Barrage crossing and the NH-65 approach.", ["highways"]),
  C("viz-nh16", "NH-16 Gajuwaka – NAD – Maddilapalem", "Visakhapatnam", "highway", 46, [
    [83.209, 17.686], [83.218, 17.71], [83.224, 17.734], [83.268, 17.736], [83.318, 17.736],
  ], "NH-16 through Gajuwaka, NAD Junction and Maddilapalem.", ["highways"]),
  C("viz-beach", "Beach Road", "Visakhapatnam", "urban", 32, [
    [83.302, 17.708], [83.318, 17.712], [83.337, 17.714], [83.348, 17.722],
  ], "Coastal Beach Road along the city.", ["highways"]),
  C("viz-port", "Port Connectivity", "Visakhapatnam", "highway", 40, [
    [83.268, 17.704], [83.278, 17.698], [83.287, 17.693], [83.298, 17.69],
  ], "Port and harbour approach roads.", ["highways"]),
  C("gnt-amaravati", "Guntur – Amaravati", "Guntur", "highway", 54, [
    [80.4365, 16.3067], [80.452, 16.348], [80.478, 16.402], [80.498, 16.458], [80.5158, 16.513],
  ], "Guntur city toward Amaravati and the capital roads.", ["highways"]),
  C("nlr-nh16", "Nellore NH-16", "Nellore", "highway", 68, [
    [79.9865, 14.392], [79.992, 14.418], [79.9865, 14.4426], [80.004, 14.478], [80.018, 14.512],
  ], "NH-16 through Nellore and the city bypass.", ["highways"]),
  C("knl-nh44", "Kurnool NH-44", "Kurnool", "highway", 70, [
    [78.012, 15.762], [78.028, 15.798], [78.0373, 15.8281], [78.052, 15.862], [78.068, 15.898],
  ], "NH-44 through Kurnool and the city approaches.", ["highways"]),
  C("kdp-nh40", "Kadapa NH-40", "Kadapa", "highway", 62, [
    [78.742, 14.492], [78.786, 14.478], [78.824, 14.467], [78.862, 14.452], [78.904, 14.438],
  ], "NH-40 through Kadapa toward the Rayalaseema towns.", ["highways"]),
  C("atp-nh44", "Anantapur NH-44", "Anantapur", "highway", 70, [
    [77.572, 14.628], [77.586, 14.656], [77.6006, 14.6819], [77.618, 14.712], [77.636, 14.742],
  ], "NH-44 through Anantapur and the city ring.", ["highways"]),
  C("rjy-bridge", "Rajahmundry Godavari Bridge", "Rajahmundry", "highway", 48, [
    [81.768, 16.978], [81.782, 16.986], [81.796, 16.994], [81.804, 17.0005], [81.818, 17.012],
  ], "Godavari bridge crossing and the Rajahmundry approaches.", ["highways"]),
  C("kkd-town", "Kakinada town roads", "Kakinada", "urban", 30, [
    [82.228, 16.972], [82.238, 16.982], [82.2475, 16.9891], [82.258, 16.998], [82.268, 17.006],
  ], "Kakinada town, port road and the NH-216 approaches.", ["highways"]),
];

const KIND_PEAK = { highway: 0.42, urban: 0.78, campus: 0.7, ghat: 0.62 };
const CITY_MARKS = [
  ["Ongole", 80.0499, 15.5057], ["Tirupati", 79.4192, 13.6288], ["Vijayawada", 80.648, 16.5062],
  ["Visakhapatnam", 83.2185, 17.6868], ["Guntur", 80.4365, 16.3067], ["Nellore", 79.9865, 14.4426],
  ["Kurnool", 78.0373, 15.8281], ["Kadapa", 78.824, 14.467], ["Anantapur", 77.6006, 14.6819],
  ["Rajahmundry", 81.804, 17.0005], ["Kakinada", 82.2475, 16.9891], ["Nuzvid", 80.845, 16.788],
  ["Srikakulam", 83.8938, 18.2949], ["RK Valley", 78.5392, 14.3354], ["SVU", 79.3986, 13.6284],
];

function istWeekday(when = new Date()) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Asia/Kolkata" }).format(when);
}

function demand(kind, hour, weekend) {
  const peak = (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20);
  const school = hour >= 7 && hour <= 9 || hour >= 16 && hour <= 18;
  const midday = hour >= 11 && hour <= 16;
  const night = hour >= 22 || hour <= 5;
  let load = night ? 0.12 : midday ? 0.38 : 0.28;
  if (peak) load = 0.72;
  if (kind === "campus" && school) load = Math.max(load, 0.68);
  if (kind === "ghat") {
    if (hour >= 5 && hour <= 11) load = Math.max(load, weekend ? 0.82 : 0.64);
    if (hour >= 16 && hour <= 21) load = Math.max(load, weekend ? 0.78 : 0.58);
  }
  if (kind === "urban" && peak) load = Math.max(load, 0.84);
  if (kind === "highway" && peak) load = Math.max(load, 0.62);
  if (weekend && kind !== "ghat") load *= 0.82;
  load *= 0.55 + KIND_PEAK[kind] * 0.45;
  return Math.max(0.08, Math.min(0.96, load));
}

function statusOf(load) {
  if (load < 0.32) return "smooth";
  if (load < 0.55) return "moderate";
  if (load < 0.78) return "heavy";
  return "congested";
}

function pathKm(path) {
  let km = 0;
  for (let i = 1; i < path.length; i++) {
    const [x1, y1] = path[i - 1], [x2, y2] = path[i];
    const mx = 111.32 * Math.cos((((y1 + y2) / 2) * Math.PI) / 180);
    km += Math.hypot((x2 - x1) * mx, (y2 - y1) * 110.65);
  }
  return km;
}

export function isPeakHour(hour = istHour()) {
  return (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20);
}

export function corridorState(corridor, hour = istHour(), when = new Date(), wet = false) {
  const weekend = /Sat|Sun/.test(istWeekday(when));
  let load = demand(corridor.kind, hour, weekend);
  if (wet) load = Math.min(0.96, load + 0.12);
  const status = statusOf(load);
  const free = wet ? corridor.free * 0.88 : corridor.free;
  const speed = Math.max(8, Math.round(free * (1 - load * 0.72)));
  const km = pathKm(corridor.path);
  const delay = Math.max(0, Math.round((km / speed - km / corridor.free) * 60));
  return { ...corridor, load, status, speed, delay, km, hour, weekend, wet, color: TRAFFIC_COLORS[status], label: TRAFFIC_LABELS[status] };
}

export function liveCorridors(hour = istHour(), when = new Date(), wet = false) {
  return CORRIDORS.map((c) => corridorState(c, hour, when, wet));
}

export function filterCorridors(list, filter = "All") {
  if (!filter || filter === "All") return list;
  if (filter === "4 RGUKT Campuses") return list.filter((c) => c.groups?.includes("campus"));
  if (filter === "Ongole") return list.filter((c) => c.groups?.includes("ongole"));
  if (filter === "Tirupati & SVU") return list.filter((c) => c.groups?.includes("tirupati"));
  if (filter === "AP Highways & Cities") return list.filter((c) => c.groups?.includes("highways"));
  return list;
}

export function corridorFocus(corridor) {
  const path = corridor.path;
  const mid = path[Math.floor(path.length / 2)];
  const zoom = corridor.km > 80 ? 7.4 : corridor.km > 28 ? 9.2 : corridor.km > 10 ? 11.4 : 13.4;
  return { center: mid, zoom, pitch: 42, bearing: -8 };
}

function projectLine(ctx, map, coords) {
  ctx.beginPath();
  coords.forEach((ll, i) => {
    const p = map.project(ll);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
}

function mid(path) {
  return path[Math.floor(path.length / 2)];
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function corridorWidth(zoom, selected, kind) {
  const highway = kind === "highway";
  let w = zoom < 6.6 ? (highway ? 3.4 : 2.6) : zoom < 8.2 ? (highway ? 4.5 : 3.6) : zoom < 11.2 ? 6.1 : 7.6;
  if (selected) w += zoom < 8 ? 3.4 : 4.6;
  return w;
}

function cityBoxes(ctx, map, zoom) {
  if (zoom < 7.2) return [];
  ctx.font = "600 13px 'Anek Telugu', sans-serif";
  return CITY_MARKS.map(([name, lng, lat]) => {
    const at = map.project([lng, lat]);
    const w = Math.ceil(ctx.measureText(name).width) + 18;
    return { x: at.x - w / 2, y: at.y - 16, w, h: 22 };
  });
}

export function paintTraffic(ctx, map, corridors, selectedId) {
  const w = ctx.canvas.clientWidth, h = ctx.canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  const zoom = map.getZoom();
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const ordered = [...corridors].sort((a, b) => (a.id === selectedId ? 1 : 0) - (b.id === selectedId ? 1 : 0));
  for (const c of ordered) {
    const selected = c.id === selectedId;
    const wide = corridorWidth(zoom, selected, c.kind);
    if (selected) {
      projectLine(ctx, map, c.path);
      ctx.strokeStyle = c.color;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = wide + 12;
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 18;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
    projectLine(ctx, map, c.path);
    ctx.strokeStyle = "rgba(255,255,255,0.88)";
    ctx.lineWidth = wide + (zoom < 8 ? 2.2 : 3);
    ctx.stroke();
    projectLine(ctx, map, c.path);
    ctx.strokeStyle = c.color;
    ctx.lineWidth = wide;
    ctx.globalAlpha = selected ? 1 : 0.92;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const taken = cityBoxes(ctx, map, zoom);
  const labels = [...corridors].sort((a, b) => {
    const as = a.id === selectedId ? 3 : a.groups?.includes("campus") ? 2 : 1;
    const bs = b.id === selectedId ? 3 : b.groups?.includes("campus") ? 2 : 1;
    return bs - as;
  });
  for (const c of labels) {
    const selected = c.id === selectedId;
    const show = selected || zoom >= (c.kind === "highway" && c.town === "Andhra Pradesh" ? 6.4 : zoom < 8.4 ? 10.4 : 9.2);
    if (!show) continue;
    const at = map.project(mid(c.path));
    if (at.x < -40 || at.y < -20 || at.x > w + 40 || at.y > h + 20) continue;
    ctx.font = selected ? "700 12.5px 'Anek Telugu', sans-serif" : "600 12px 'Anek Telugu', sans-serif";
    const box = { x: at.x + 8, y: at.y - 18, w: Math.ceil(ctx.measureText(c.name).width) + 6, h: 16 };
    if (!selected && taken.some((other) => overlaps(box, other))) continue;
    taken.push(box);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = "rgba(255,255,255,0.94)";
    ctx.fillStyle = "#1d2422";
    ctx.strokeText(c.name, at.x + 8, at.y - 8);
    ctx.fillText(c.name, at.x + 8, at.y - 8);
  }
  ctx.restore();
}

function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function hitCorridor(map, lngLat, corridors, maxPx = 16) {
  if (!map) return null;
  const tap = map.project([lngLat.lng, lngLat.lat]);
  let best = null, gap = maxPx;
  for (const c of corridors) {
    for (let i = 1; i < c.path.length; i++) {
      const a = map.project(c.path[i - 1]), b = map.project(c.path[i]);
      const d = distToSeg(tap.x, tap.y, a.x, a.y, b.x, b.y);
      if (d < gap) (gap = d), (best = c);
    }
  }
  return best;
}

export function trafficNote(hour = istHour(), wet = false) {
  const peak = isPeakHour(hour);
  const rain = wet ? " Open-Meteo shows rain; this model applies a wet-road slowdown." : "";
  return `IST ${String(hour).padStart(2, "0")}:00 · ${peak ? "peak-hour" : "off-peak"} IST traffic model, not a live sensor feed.${rain}`;
}
