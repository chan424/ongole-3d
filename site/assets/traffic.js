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

const C = (id, name, town, kind, free, path, note) => ({ id, name, town, kind, free, path, note });

export const CORRIDORS = [
  C("ongole-kurnool", "Kurnool Road / SH-39", "Ongole", "campus", 42, [
    [80.0496, 15.5078], [80.0338, 15.5164], [80.0182, 15.5268], [80.0051, 15.5336], [79.9864, 15.5362], [79.9690, 15.5377],
  ], "Town to Pernamitta and the SSN / RGUKT Ongole campus."),
  C("ongole-trunk", "Trunk Road", "Ongole", "urban", 32, [
    [80.0571, 15.4978], [80.0524, 15.4992], [80.0498, 15.5001], [80.0462, 15.5034], [80.0418, 15.5112],
  ], "Station, church quarter and the APSRTC bus stand."),
  C("ongole-santhapet", "Santhapet", "Ongole", "urban", 26, [
    [80.0448, 15.4994], [80.0476, 15.4972], [80.0508, 15.4954], [80.0536, 15.4938],
  ], "Market streets south of Trunk Road."),
  C("ongole-bus", "Addanki Bus Stand", "Ongole", "urban", 28, [
    [80.0386, 15.5088], [80.0418, 15.5112], [80.0454, 15.5136], [80.0488, 15.5168],
  ], "Bus-stand approaches and the tank-side roads."),
  C("ongole-bypass", "Ongole Bypass / NH-16", "Ongole", "highway", 72, [
    [80.0688, 15.4784], [80.0762, 15.4966], [80.0794, 15.5128], [80.0746, 15.5312], [80.0662, 15.5468],
  ], "Eastern bypass taking NH-16 around the town."),
  C("nh16", "NH-16 coastal corridor", "Andhra Pradesh", "highway", 78, [
    [79.9865, 14.4426], [79.912, 14.78], [80.012, 15.18], [80.072, 15.51], [80.18, 15.78],
    [80.167, 16.089], [80.4365, 16.3067], [80.648, 16.5062], [80.92, 16.62], [81.1154, 16.7104],
    [81.46, 16.86], [81.804, 17.0005], [82.2475, 16.9891], [82.68, 17.22], [83.0035, 17.689],
    [83.2185, 17.6868], [83.42, 17.98], [83.62, 18.16], [83.8938, 18.2949],
  ], "Nellore – Ongole – Chilakaluripet – Guntur – Vijayawada – Eluru – Rajahmundry – Visakhapatnam – Srikakulam."),
  C("sh39", "Kurnool Road / SH-39", "Prakasam–Kurnool", "highway", 58, [
    [80.0499, 15.5057], [79.868, 15.582], [79.612, 15.604], [79.272, 15.735], [78.926, 15.478],
    [78.4807, 15.4736], [78.22, 15.62], [78.0425, 15.8309],
  ], "Ongole – Chimakurthy – Podili – Markapur – Kurnool."),
  C("tpt-alipiri", "Alipiri Road", "Tirupati", "urban", 30, [
    [79.4192, 13.6288], [79.398, 13.636], [79.372, 13.644], [79.352, 13.6504],
  ], "Town toward the Alipiri footpath and ghat gate."),
  C("tpt-ghat", "Tirumala Ghat approach", "Tirupati", "ghat", 28, [
    [79.352, 13.6504], [79.3488, 13.662], [79.3478, 13.672], [79.3474, 13.6833],
  ], "Ghat climb from Alipiri to Tirumala."),
  C("tpt-station", "Tirupati Station / RTC", "Tirupati", "urban", 26, [
    [79.4192, 13.6288], [79.4198, 13.6324], [79.4216, 13.6358], [79.4232, 13.6316],
  ], "Railway station and RTC bus stand."),
  C("tpt-renigunta", "Renigunta corridor", "Tirupati", "highway", 52, [
    [79.4232, 13.6316], [79.452, 13.638], [79.482, 13.646], [79.512, 13.651],
  ], "Tirupati toward Renigunta and the airport road."),
  C("vja-benz", "Benz Circle", "Vijayawada", "urban", 24, [
    [80.638, 16.492], [80.6465, 16.4975], [80.654, 16.503], [80.658, 16.51],
  ], "Benz Circle junction on the city ring."),
  C("vja-mg", "MG Road", "Vijayawada", "urban", 26, [
    [80.612, 16.508], [80.624, 16.509], [80.636, 16.507], [80.648, 16.5062],
  ], "MG Road through the commercial core."),
  C("vja-eluru", "Eluru Road", "Vijayawada", "urban", 28, [
    [80.648, 16.5062], [80.652, 16.516], [80.658, 16.528], [80.664, 16.538],
  ], "Eluru Road north of the city centre."),
  C("vja-barrage", "Prakasam Barrage / NH-65", "Vijayawada", "highway", 48, [
    [80.582, 16.504], [80.605, 16.507], [80.628, 16.508], [80.648, 16.5062],
  ], "Barrage crossing and the NH-65 approach."),
  C("viz-nh16", "NH-16 Gajuwaka – NAD – Maddilapalem", "Visakhapatnam", "highway", 46, [
    [83.209, 17.686], [83.218, 17.71], [83.224, 17.734], [83.268, 17.736], [83.318, 17.736],
  ], "NH-16 through Gajuwaka, NAD Junction and Maddilapalem."),
  C("viz-beach", "Beach Road", "Visakhapatnam", "urban", 32, [
    [83.302, 17.708], [83.318, 17.712], [83.337, 17.714], [83.348, 17.722],
  ], "Coastal Beach Road along the city."),
  C("viz-port", "Port Connectivity", "Visakhapatnam", "highway", 40, [
    [83.268, 17.704], [83.278, 17.698], [83.287, 17.693], [83.298, 17.69],
  ], "Port and harbour approach roads."),
];

const KIND_PEAK = { highway: 0.42, urban: 0.78, campus: 0.7, ghat: 0.62 };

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

export function corridorState(corridor, hour = istHour(), when = new Date()) {
  const weekend = /Sat|Sun/.test(istWeekday(when));
  const load = demand(corridor.kind, hour, weekend);
  const status = statusOf(load);
  const speed = Math.max(8, Math.round(corridor.free * (1 - load * 0.72)));
  const km = pathKm(corridor.path);
  const delay = Math.max(0, Math.round((km / speed - km / corridor.free) * 60));
  return { ...corridor, load, status, speed, delay, km, hour, weekend, color: TRAFFIC_COLORS[status], label: TRAFFIC_LABELS[status] };
}

export function liveCorridors(hour = istHour(), when = new Date()) {
  return CORRIDORS.map((c) => corridorState(c, hour, when));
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

export function paintTraffic(ctx, map, corridors, selectedId) {
  const w = ctx.canvas.clientWidth, h = ctx.canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  const zoom = map.getZoom();
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const c of corridors) {
    const wide = c.id === selectedId ? 11 : zoom < 8 ? 5.5 : 7.5;
    projectLine(ctx, map, c.path);
    ctx.strokeStyle = "rgba(255,255,255,0.88)";
    ctx.lineWidth = wide + 3;
    ctx.stroke();
    projectLine(ctx, map, c.path);
    ctx.strokeStyle = c.color;
    ctx.lineWidth = wide;
    ctx.globalAlpha = 0.92;
    ctx.stroke();
    ctx.globalAlpha = 1;
    const show = zoom >= (c.kind === "highway" && c.town === "Andhra Pradesh" ? 6.4 : 9.2) || c.id === selectedId;
    if (!show) continue;
    const at = map.project(mid(c.path));
    if (at.x < -40 || at.y < -20 || at.x > w + 40 || at.y > h + 20) continue;
    ctx.font = "600 12px 'Anek Telugu', sans-serif";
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

export function trafficNote(hour = istHour()) {
  const peak = (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20);
  return `IST ${String(hour).padStart(2, "0")}:00 · ${peak ? "peak-hour model" : "off-peak model"}. Speeds and delays are estimates, not a live feed.`;
}
