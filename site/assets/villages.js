// Categorized Andhra Pradesh village and district markers.
// The overlay stays off until the visitor turns it on.
import { AP_PLACES } from "./ap-places.js";

export const VILLAGE_COLORS = {
  "District HQ": "#0b6b3f",
  "Tribal / Agency": "#c45c26",
  "Nallamala Forest": "#2d6a4f",
  "Remote Rural": "#3d6cb3",
  "Coastal / Island": "#1a73e8",
};

export function villageColor(category) {
  return VILLAGE_COLORS[category] ?? "#3d6cb3";
}

export function paintVillages(ctx, map, selectedId) {
  const w = ctx.canvas.clientWidth, h = ctx.canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  const zoom = map.getZoom();
  const showHq = zoom >= 6.2;
  const showVillage = zoom >= 8.4;
  ctx.save();
  for (const p of AP_PLACES) {
    const at = map.project(p.at);
    if (at.x < -20 || at.y < -20 || at.x > w + 20 || at.y > h + 20) continue;
    const hq = p.category === "District HQ";
    const r = p.id === selectedId ? 8 : hq ? 6.5 : 4.5;
    ctx.beginPath();
    ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
    ctx.fillStyle = villageColor(p.category);
    ctx.fill();
    ctx.lineWidth = p.id === selectedId ? 2.4 : 1.4;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    const label = (hq && showHq) || (!hq && showVillage) || p.id === selectedId;
    if (!label) continue;
    ctx.font = hq ? "600 12px 'Anek Telugu', sans-serif" : "500 11px 'Anek Telugu', sans-serif";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.fillStyle = "#1d2422";
    ctx.strokeText(p.name, at.x + 8, at.y + 4);
    ctx.fillText(p.name, at.x + 8, at.y + 4);
  }
  ctx.restore();
}

export function hitVillage(map, lngLat, maxPx = 16) {
  if (!map) return null;
  const tap = map.project([lngLat.lng, lngLat.lat]);
  let best = null, gap = maxPx;
  for (const p of AP_PLACES) {
    const at = map.project(p.at);
    const d = Math.hypot(at.x - tap.x, at.y - tap.y);
    if (d < gap) (gap = d), (best = p);
  }
  return best;
}
