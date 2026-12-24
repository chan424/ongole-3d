// Mapped town road-condition hotspots, plus visitor reports kept in this browser.
const KEY = "ongole-3d-pothole-reports";
const MAX_REPORTS = 80;
const SEVERITIES = ["Minor", "Moderate", "Severe", "Critical"];

export const POTHOLE_COLORS = {
  Minor: "#d4b12a",
  Moderate: "#e07a1f",
  Severe: "#c8322b",
  Critical: "#7a1f1a",
};

const H = (id, town, road, severity, lng, lat, note) => ({
  id, town, road, severity, at: [lng, lat], note, user: false,
});

export const HOTSPOTS = [
  H("ong-kurnool-1", "Ongole", "Kurnool Road / SH-39", "Severe", 80.0184, 15.5266, "Broken edges and patched cuts on the Pernamitta stretch toward RGUKT."),
  H("ong-kurnool-2", "Ongole", "Kurnool Road / RGUKT approach", "Moderate", 79.9868, 15.5361, "Uneven shoulder and rain cuts on the campus approach."),
  H("ong-kurnool-3", "Ongole", "Kurnool Road near IndianOil", "Moderate", 80.0052, 15.5334, "Worn surface at the Pernamitta junction."),
  H("ong-rgukt-gate", "Ongole", "RGUKT SSN campus gate", "Minor", 79.9691, 15.5364, "Short rough patch at the campus entrance."),
  H("ong-trunk-1", "Ongole", "Trunk Road", "Severe", 80.0498, 15.5002, "Sunken trench covers near the church quarter."),
  H("ong-trunk-2", "Ongole", "Trunk Road / Collectorate", "Moderate", 80.0494, 15.4986, "Rutted bus lane beside the civic offices."),
  H("ong-santhapet", "Ongole", "Santhapet", "Critical", 80.0482, 15.4964, "Deep potholes on the market street after rain."),
  H("ong-bus", "Ongole", "Addanki Bus Stand", "Severe", 80.0416, 15.511, "Broken apron and standing water at the bus-stand exit."),
  H("ong-bypass-1", "Ongole", "NH-16 bypass service road", "Severe", 80.0764, 15.5088, "Unpaved service-road holes beside the eastern bypass."),
  H("ong-bypass-2", "Ongole", "NH-16 bypass service road", "Moderate", 80.0738, 15.5284, "Loose gravel and edge drops on the north service road."),
  H("ong-station", "Ongole", "Station Road", "Moderate", 80.0562, 15.4984, "Worn approach to Ongole Railway Station."),
  H("ong-hospital", "Ongole", "Hospital Road", "Minor", 80.0468, 15.4882, "Shallow patches near Government General Hospital."),
  H("tpt-alipiri", "Tirupati", "Alipiri Road", "Severe", 79.368, 13.646, "Pilgrim-traffic wear on the Alipiri climb."),
  H("tpt-station", "Tirupati", "Railway Station Road", "Moderate", 79.4194, 13.6296, "Broken slabs outside the station forecourt."),
  H("tpt-renigunta", "Tirupati", "Renigunta corridor", "Moderate", 79.468, 13.642, "Shoulder cuts on the airport road."),
  H("tpt-ghat", "Tirupati", "Tirumala Ghat approach", "Severe", 79.3492, 13.658, "Hairpin patches on the ghat approach."),
  H("vja-benz", "Vijayawada", "Benz Circle", "Severe", 80.6466, 16.4976, "Junction wear and open cuts at Benz Circle."),
  H("vja-mg", "Vijayawada", "MG Road", "Moderate", 80.628, 16.5084, "Uneven commercial stretch on MG Road."),
  H("vja-eluru", "Vijayawada", "Eluru Road", "Severe", 80.656, 16.524, "Deep holes after monsoon cuts."),
  H("vja-barrage", "Vijayawada", "Prakasam Barrage approach", "Moderate", 80.608, 16.5072, "Deck-approach joints and patched lanes."),
  H("gnt-core", "Guntur", "Brodipet / city core", "Severe", 80.4368, 16.3062, "Market-road potholes in the Guntur core."),
  H("gnt-nh16", "Guntur", "NH-16 city approach", "Moderate", 80.452, 16.292, "Service-road wear on the NH-16 approach."),
  H("viz-gajuwaka", "Visakhapatnam", "NH-16 Gajuwaka", "Severe", 83.212, 17.692, "Heavy-vehicle ruts on the Gajuwaka stretch."),
  H("viz-nad", "Visakhapatnam", "NAD Junction", "Critical", 83.2242, 17.7338, "Broken junction surface at NAD."),
  H("viz-maddila", "Visakhapatnam", "Maddilapalem", "Moderate", 83.316, 17.7356, "Bus-stop cuts on NH-16."),
  H("viz-beach", "Visakhapatnam", "Beach Road", "Minor", 83.334, 17.7138, "Salt-worn patches along Beach Road."),
  H("knl-core", "Kurnool", "Bellary Road / city core", "Severe", 78.0428, 15.8304, "Town-centre potholes near the old bus stand."),
  H("knl-sh39", "Kurnool", "SH-39 city approach", "Moderate", 78.068, 15.812, "Shoulder drops on the Ongole–Kurnool road."),
  H("nlr-core", "Nellore", "Trunk Road", "Severe", 79.9868, 14.4488, "Worn city trunk road through Nellore."),
  H("nlr-nh16", "Nellore", "NH-16 bypass", "Moderate", 80.012, 14.456, "Bypass service-road holes."),
  H("nuz-town", "Nuzvid", "Nuzvid town road", "Moderate", 80.845, 16.788, "Town-road patches toward the RGUKT campus."),
  H("nuz-campus", "Nuzvid", "RGUKT Nuzvid approach", "Severe", 80.8224, 16.7906, "Broken approach road at the campus gate."),
  H("sklm-town", "Srikakulam", "Town main road", "Moderate", 83.8936, 18.2944, "Worn main road through Srikakulam."),
  H("sklm-campus", "Srikakulam", "RGUKT Srikakulam approach", "Severe", 83.8256, 18.2868, "Rain-cut campus approach at Etcherla."),
  H("rkv-approach", "RK Valley", "Idupulapaya approach", "Severe", 78.5398, 14.3334, "Rough campus approach from the valley road."),
  H("kadapa-rkv", "Kadapa", "Kadapa–RK Valley road", "Critical", 78.72, 14.42, "Broken rural stretch on the Kadapa approach to RK Valley."),
  H("kadapa-core", "Kadapa", "Kadapa city road", "Moderate", 78.822, 14.475, "Town-centre patches in Kadapa."),
];

const cleanNote = (s) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 140);
const okSev = (s) => SEVERITIES.includes(s);
const okAt = (at) => Array.isArray(at) && at.length === 2 && Number.isFinite(at[0]) && Number.isFinite(at[1]) && at[0] >= 76.5 && at[0] <= 85 && at[1] >= 12.3 && at[1] <= 19.6;

function readStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((r) => r && typeof r.id === "string" && okAt(r.at) && okSev(r.severity)).slice(0, MAX_REPORTS).map((r) => ({
      id: r.id,
      town: "User reported",
      road: cleanNote(r.road) || "Dropped pin",
      severity: r.severity,
      at: [Number(r.at[0]), Number(r.at[1])],
      note: cleanNote(r.note) || "Reported on this device.",
      user: true,
      saved: Number(r.saved) || Date.now(),
    }));
  } catch {
    return [];
  }
}

function writeStore(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.map((r) => ({ id: r.id, at: r.at, severity: r.severity, road: r.road, note: r.note, saved: r.saved }))));
  } catch {
    /* private mode or quota: keep the in-memory list */
  }
}

let reports = readStore();

export function userReports() {
  return reports.slice();
}

export function allPotholes() {
  return [...HOTSPOTS, ...reports];
}

export function saveReport({ at, severity, road, note }) {
  if (!okAt(at) || !okSev(severity) || reports.length >= MAX_REPORTS) return null;
  const item = {
    id: `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    town: "User reported",
    road: cleanNote(road) || "Dropped pin",
    severity,
    at: [Number(at[0]), Number(at[1])],
    note: cleanNote(note) || "Reported on this device.",
    user: true,
    saved: Date.now(),
  };
  reports = [...reports, item];
  writeStore(reports);
  return item;
}

export function deleteReport(id) {
  const next = reports.filter((r) => r.id !== id);
  if (next.length === reports.length) return false;
  reports = next;
  writeStore(reports);
  return true;
}

export function reloadReports() {
  reports = readStore();
  return reports.slice();
}

export function paintPotholes(ctx, map, items, selectedId, pending) {
  const w = ctx.canvas.clientWidth, h = ctx.canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  const zoom = map.getZoom();
  ctx.save();
  for (const p of items) {
    const at = map.project(p.at);
    if (at.x < -24 || at.y < -24 || at.x > w + 24 || at.y > h + 24) continue;
    const r = p.id === selectedId ? 8.5 : p.user ? 7 : 6;
    ctx.beginPath();
    ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
    ctx.fillStyle = POTHOLE_COLORS[p.severity] ?? "#e07a1f";
    ctx.fill();
    ctx.lineWidth = p.id === selectedId ? 2.6 : 1.6;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    if (p.user) {
      ctx.beginPath();
      ctx.arc(at.x, at.y, r + 3.2, 0, Math.PI * 2);
      ctx.strokeStyle = "#1a73e8";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const label = zoom >= 11.2 || p.id === selectedId || p.user;
    if (!label) continue;
    const text = p.user ? "User reported" : p.severity;
    ctx.font = "600 11px 'Anek Telugu', sans-serif";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(255,255,255,0.94)";
    ctx.fillStyle = "#1d2422";
    ctx.strokeText(text, at.x + 9, at.y + 4);
    ctx.fillText(text, at.x + 9, at.y + 4);
  }
  if (pending) {
    const at = map.project(pending);
    ctx.beginPath();
    ctx.arc(at.x, at.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#1a73e8";
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  ctx.restore();
}

export function hitPothole(map, lngLat, items, maxPx = 16) {
  if (!map) return null;
  const tap = map.project([lngLat.lng, lngLat.lat]);
  let best = null, gap = maxPx;
  for (const p of items) {
    const at = map.project(p.at);
    const d = Math.hypot(at.x - tap.x, at.y - tap.y);
    if (d < gap) (gap = d), (best = p);
  }
  return best;
}

export { SEVERITIES };
