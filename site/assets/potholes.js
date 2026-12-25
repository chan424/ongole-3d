// Mapped town road-condition hotspots, plus visitor reports kept in this browser.
const KEY = "ongole-3d-pothole-reports";
const MAX_REPORTS = 80;
const SEVERITIES = ["Minor", "Moderate", "Severe", "Critical"];
export const POTHOLE_FILTERS = ["All", "Critical", "Severe", "Moderate", "Minor", "User Reported"];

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
  H("ong-rgukt-ssn", "Ongole", "RGUKT Ongole inner drive", "Moderate", 79.9718, 15.5388, "Campus-drive patches between the gate and academic blocks."),
  H("ong-trunk-1", "Ongole", "Trunk Road", "Severe", 80.0498, 15.5002, "Sunken trench covers near the church quarter."),
  H("ong-trunk-2", "Ongole", "Trunk Road / Collectorate", "Moderate", 80.0494, 15.4986, "Rutted bus lane beside the civic offices."),
  H("ong-santhapet", "Ongole", "Santhapet", "Critical", 80.0482, 15.4964, "Deep potholes on the market street after rain."),
  H("ong-bus", "Ongole", "Addanki Bus Stand", "Severe", 80.0416, 15.511, "Broken apron and standing water at the bus-stand exit."),
  H("ong-bypass-1", "Ongole", "NH-16 bypass service road", "Severe", 80.0764, 15.5088, "Unpaved service-road holes beside the eastern bypass."),
  H("ong-bypass-2", "Ongole", "NH-16 bypass service road", "Moderate", 80.0738, 15.5284, "Loose gravel and edge drops on the north service road."),
  H("ong-bypass-3", "Ongole", "Ongole Bypass / NH-16", "Severe", 80.0788, 15.4972, "Shoulder ruts where town traffic joins the bypass."),
  H("ong-station", "Ongole", "Station Road", "Moderate", 80.0562, 15.4984, "Worn approach to Ongole Railway Station."),
  H("ong-hospital", "Ongole", "Hospital Road", "Minor", 80.0468, 15.4882, "Shallow patches near Government General Hospital."),
  H("ong-court", "Ongole", "Court Road", "Moderate", 80.0518, 15.5036, "Uneven slabs on the court-side street."),
  H("tpt-alipiri", "Tirupati", "Alipiri Road", "Severe", 79.368, 13.646, "Pilgrim-traffic wear on the Alipiri climb."),
  H("tpt-station", "Tirupati", "Railway Station Road", "Moderate", 79.4194, 13.6296, "Broken slabs outside the station forecourt."),
  H("tpt-renigunta", "Tirupati", "Renigunta corridor", "Moderate", 79.468, 13.642, "Shoulder cuts on the airport road."),
  H("tpt-ghat", "Tirupati", "Tirumala Ghat approach", "Severe", 79.3492, 13.658, "Hairpin patches on the ghat approach."),
  H("svu-gate", "Tirupati", "SVU Main Gate / University Road", "Severe", 79.3985, 13.6264, "Worn university-road surface at the SVU gate."),
  H("svu-campus", "Tirupati", "SVU campus road", "Moderate", 79.3994, 13.6288, "Patched inner road beside the clock-tower lawn."),
  H("vja-benz", "Vijayawada", "Benz Circle", "Severe", 80.6466, 16.4976, "Junction wear and open cuts at Benz Circle."),
  H("vja-mg", "Vijayawada", "MG Road", "Moderate", 80.628, 16.5084, "Uneven commercial stretch on MG Road."),
  H("vja-eluru", "Vijayawada", "Eluru Road", "Severe", 80.656, 16.524, "Deep holes after monsoon cuts."),
  H("vja-barrage", "Vijayawada", "Prakasam Barrage approach", "Moderate", 80.608, 16.5072, "Deck-approach joints and patched lanes."),
  H("gnt-core", "Guntur", "Brodipet / city core", "Severe", 80.4368, 16.3062, "Market-road potholes in the Guntur core."),
  H("gnt-nh16", "Guntur", "NH-16 city approach", "Moderate", 80.452, 16.292, "Service-road wear on the NH-16 approach."),
  H("gnt-amaravati", "Guntur", "Guntur–Amaravati road", "Moderate", 80.478, 16.402, "Shoulder drops on the capital road north of Guntur."),
  H("viz-gajuwaka", "Visakhapatnam", "NH-16 Gajuwaka", "Severe", 83.212, 17.692, "Heavy-vehicle ruts on the Gajuwaka stretch."),
  H("viz-nad", "Visakhapatnam", "NAD Junction", "Critical", 83.2242, 17.7338, "Broken junction surface at NAD."),
  H("viz-maddila", "Visakhapatnam", "Maddilapalem", "Moderate", 83.316, 17.7356, "Bus-stop cuts on NH-16."),
  H("viz-beach", "Visakhapatnam", "Beach Road", "Minor", 83.334, 17.7138, "Salt-worn patches along Beach Road."),
  H("knl-core", "Kurnool", "Bellary Road / city core", "Severe", 78.0428, 15.8304, "Town-centre potholes near the old bus stand."),
  H("knl-sh39", "Kurnool", "SH-39 city approach", "Moderate", 78.068, 15.812, "Shoulder drops on the Ongole–Kurnool road."),
  H("knl-nh44", "Kurnool", "NH-44 city stretch", "Severe", 78.0373, 15.8281, "Heavy-vehicle wear on the NH-44 town crossing."),
  H("nlr-core", "Nellore", "Trunk Road", "Severe", 79.9868, 14.4488, "Worn city trunk road through Nellore."),
  H("nlr-nh16", "Nellore", "NH-16 bypass", "Moderate", 80.012, 14.456, "Bypass service-road holes."),
  H("nuz-town", "Nuzvid", "Nuzvid town road", "Moderate", 80.845, 16.788, "Town-road patches toward the RGUKT campus."),
  H("nuz-campus", "Nuzvid", "RGUKT Nuzvid approach", "Severe", 80.8224, 16.7906, "Broken approach road at the campus gate."),
  H("nuz-hanuman", "Nuzvid", "Hanuman Junction / NH-16", "Severe", 80.968, 16.642, "Junction wear where campus traffic leaves NH-16."),
  H("nuz-town-2", "Nuzvid", "Nuzvid bazaar road", "Critical", 80.851, 16.784, "Deep market-road holes on the town approach."),
  H("nuz-gate", "Nuzvid", "RGUKT Nuzvid campus gate", "Moderate", 80.8238, 16.7918, "Rough gate apron after rain cuts."),
  H("sklm-town", "Srikakulam", "Town main road", "Moderate", 83.8936, 18.2944, "Worn main road through Srikakulam."),
  H("sklm-campus", "Srikakulam", "RGUKT Srikakulam approach", "Severe", 83.8256, 18.2868, "Rain-cut campus approach at Etcherla."),
  H("sklm-etcherla", "Srikakulam", "NH-16 Etcherla", "Severe", 83.812, 18.252, "Broken NH-16 shoulder at the Etcherla junction."),
  H("sklm-smpuram", "Srikakulam", "SM Puram campus road", "Critical", 83.8268, 18.2896, "Deep holes on the last stretch to the campus gate."),
  H("sklm-town-2", "Srikakulam", "Srikakulam RTC road", "Moderate", 83.898, 18.297, "Bus-stand patches on the town road."),
  H("rkv-approach", "RK Valley", "Idupulapaya approach", "Severe", 78.5398, 14.3334, "Rough campus approach from the valley road."),
  H("rkv-gate", "RK Valley", "RGUKT RK Valley campus gate", "Critical", 78.5386, 14.3348, "Broken gate approach after monsoon cuts."),
  H("rkv-vempalli", "RK Valley", "Vempalli–Idupulapaya road", "Severe", 78.492, 14.352, "Rural stretch wear between Vempalli and the campus."),
  H("rkv-pulivendula", "RK Valley", "Pulivendula approach", "Moderate", 78.268, 14.408, "Shoulder drops on the Pulivendula side road."),
  H("kadapa-rkv", "Kadapa", "Kadapa–RK Valley road", "Critical", 78.72, 14.42, "Broken rural stretch on the Kadapa approach to RK Valley."),
  H("kadapa-core", "Kadapa", "Kadapa city road", "Moderate", 78.822, 14.475, "Town-centre patches in Kadapa."),
  H("kadapa-nh40", "Kadapa", "NH-40 Kadapa", "Severe", 78.824, 14.467, "Heavy-vehicle ruts on the NH-40 town crossing."),
  H("chirala-core", "Chirala", "Chirala town road", "Severe", 80.352, 15.824, "Market-road potholes through Chirala."),
  H("chirala-nh16", "Chirala", "NH-16 Chirala approach", "Moderate", 80.338, 15.812, "Service-road wear on the coastal highway."),
  H("markapur-core", "Markapur", "Markapur town road", "Severe", 79.272, 15.735, "Worn SH-39 town stretch in Markapur."),
  H("markapur-slate", "Markapur", "Markapur industrial road", "Moderate", 79.286, 15.728, "Truck-worn patches on the slate-town roads."),
  H("kandukur-core", "Kandukur", "Kandukur town road", "Severe", 79.904, 15.216, "Broken town road through Kandukur."),
  H("kandukur-nh16", "Kandukur", "NH-16 Kandukur", "Moderate", 79.918, 15.228, "Bypass-edge holes on the Nellore–Ongole highway."),
  H("addanki-core", "Addanki", "Addanki town road", "Severe", 79.974, 15.811, "Market-road potholes in Addanki."),
  H("addanki-ongole", "Addanki", "Addanki–Ongole road", "Moderate", 80.012, 15.692, "Rural patches on the road toward Ongole."),
  H("rjy-core", "Rajahmundry", "Rajahmundry town road", "Severe", 81.804, 17.0005, "Worn city road near the Godavari bund."),
  H("rjy-bridge", "Rajahmundry", "Godavari Bridge approach", "Critical", 81.782, 16.986, "Deck-approach joints and broken lanes at the bridge."),
  H("kkd-core", "Kakinada", "Kakinada town road", "Severe", 82.2475, 16.9891, "Port-town potholes on the main road."),
  H("kkd-port", "Kakinada", "Kakinada port road", "Moderate", 82.268, 16.978, "Heavy-vehicle wear on the harbour approach."),
  H("eluru-core", "Eluru", "Eluru town road", "Severe", 81.1154, 16.7104, "Town-centre potholes on the NH-16 city road."),
  H("eluru-canal", "Eluru", "Eluru canal road", "Moderate", 81.102, 16.704, "Canal-side edge drops and patched cuts."),
  H("atp-core", "Anantapur", "Anantapur town road", "Severe", 77.6006, 14.6819, "Worn city road through Anantapur."),
  H("atp-nh44", "Anantapur", "NH-44 Anantapur", "Moderate", 77.586, 14.656, "Highway-edge holes on the NH-44 approach."),
  H("ctr-core", "Chittoor", "Chittoor town road", "Severe", 79.1004, 13.2172, "Town-centre potholes in Chittoor."),
  H("ctr-tirupati", "Chittoor", "Chittoor–Tirupati road", "Moderate", 79.168, 13.312, "Shoulder cuts on the road toward Tirupati."),
  H("mcl-core", "Machilipatnam", "Machilipatnam town road", "Severe", 81.1389, 16.1875, "Coastal-town potholes on the main road."),
  H("mcl-port", "Machilipatnam", "Bandar port road", "Moderate", 81.152, 16.176, "Salt-worn patches on the port approach."),
];

const cleanNote = (s) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 140);
const okSev = (s) => SEVERITIES.includes(s);
const okAt = (at) => Array.isArray(at) && at.length === 2 && Number.isFinite(at[0]) && Number.isFinite(at[1]) && at[0] >= 76.5 && at[0] <= 85 && at[1] >= 12.3 && at[1] <= 19.6;
const isoOf = (v) => {
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v) && Number.isFinite(Date.parse(v))) return v;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? new Date(n).toISOString() : new Date().toISOString();
};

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
      saved: isoOf(r.saved),
    }));
  } catch {
    return [];
  }
}

function writeStore(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.map((r) => ({ id: r.id, at: r.at, severity: r.severity, road: r.road, note: r.note, saved: isoOf(r.saved) }))));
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

export function potholeTowns() {
  return [...new Set(HOTSPOTS.map((p) => p.town))].sort((a, b) => a.localeCompare(b));
}

export function filterPotholes(items, { severity = "All", town = "All" } = {}) {
  return items.filter((p) => {
    if (severity === "User Reported" && !p.user) return false;
    if (severity !== "All" && severity !== "User Reported" && p.severity !== severity) return false;
    if (town !== "All" && p.town !== town) return false;
    return true;
  });
}

export function potholeCounts(items) {
  const counts = { All: items.length, Critical: 0, Severe: 0, Moderate: 0, Minor: 0, "User Reported": 0 };
  for (const p of items) {
    if (p.user) counts["User Reported"] += 1;
    if (counts[p.severity] != null) counts[p.severity] += 1;
  }
  return counts;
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
    saved: new Date().toISOString(),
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

export function clearReports() {
  if (!reports.length) return false;
  reports = [];
  writeStore(reports);
  return true;
}

export function reloadReports() {
  reports = readStore();
  return reports.slice();
}

export function formatSaved(saved) {
  const t = Date.parse(isoOf(saved));
  if (!Number.isFinite(t)) return "";
  return new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) + " IST";
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function paintPotholes(ctx, map, items, selectedId, pending) {
  const w = ctx.canvas.clientWidth, h = ctx.canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  const zoom = map.getZoom();
  const r0 = zoom < 7.2 ? 3.6 : zoom < 9.4 ? 4.6 : zoom < 12 ? 5.6 : 6.2;
  const visible = [];
  for (const p of items) {
    const at = map.project(p.at);
    if (at.x < -24 || at.y < -24 || at.x > w + 24 || at.y > h + 24) continue;
    visible.push({ p, at });
  }
  visible.sort((a, b) => {
    const rank = (p) => (p.id === selectedId ? 4 : p.user ? 3 : p.severity === "Critical" ? 2 : p.severity === "Severe" ? 1 : 0);
    return rank(b.p) - rank(a.p);
  });
  ctx.save();
  for (const { p, at } of visible) {
    const selected = p.id === selectedId;
    const r = selected ? r0 + 2.6 : p.user ? r0 + 1 : r0;
    if (selected) {
      ctx.beginPath();
      ctx.arc(at.x, at.y, r + 6.2, 0, Math.PI * 2);
      ctx.strokeStyle = "#f5b81c";
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(at.x, at.y, r + 2.6, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.95)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
    ctx.fillStyle = POTHOLE_COLORS[p.severity] ?? "#e07a1f";
    ctx.fill();
    ctx.lineWidth = selected ? 2.6 : 1.6;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    if (p.user) {
      ctx.beginPath();
      ctx.arc(at.x, at.y, r + 3.2, 0, Math.PI * 2);
      ctx.strokeStyle = "#1a73e8";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  const taken = [];
  for (const { p, at } of visible) {
    const selected = p.id === selectedId;
    const label = selected || p.user || zoom >= (zoom < 9 ? 12.2 : 11.2);
    if (!label) continue;
    const text = p.user ? "User reported" : p.severity;
    ctx.font = "600 11px 'Anek Telugu', sans-serif";
    const box = { x: at.x + 9, y: at.y - 8, w: Math.ceil(ctx.measureText(text).width) + 4, h: 14 };
    if (!selected && taken.some((other) => overlaps(box, other))) continue;
    taken.push(box);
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
