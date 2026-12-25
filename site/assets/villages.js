// Categorized Andhra Pradesh village and district markers.
// The overlay stays off until the visitor turns it on.
import { AP_PLACES, filterApPlaces } from "./ap-places.js";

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

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function labelBox(ctx, name, x, y, hq) {
  ctx.font = hq ? "600 12px 'Anek Telugu', sans-serif" : "500 11px 'Anek Telugu', sans-serif";
  const w = Math.ceil(ctx.measureText(name).width) + 4;
  return { x: x + 8, y: y - 10, w, h: hq ? 16 : 14 };
}

/** Draw zoom-aware dots and collision-avoiding labels for the filtered overlay. */
export function paintVillages(ctx, map, selectedId, places = AP_PLACES) {
  const w = ctx.canvas.clientWidth, h = ctx.canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  const zoom = map.getZoom();
  const showHq = zoom >= 6.05;
  const showVillage = zoom >= 8.15;
  const hqR = zoom < 6.4 ? 5.2 : zoom < 9 ? 6.2 : 7;
  const vR = zoom < 6.4 ? 3.1 : zoom < 8.4 ? 3.8 : zoom < 11 ? 4.6 : 5.2;
  const visible = [];
  for (const p of places) {
    const at = map.project(p.at);
    if (at.x < -24 || at.y < -24 || at.x > w + 24 || at.y > h + 24) continue;
    visible.push({ p, at });
  }
  visible.sort((a, b) => {
    const as = a.p.id === selectedId ? 3 : a.p.category === "District HQ" ? 2 : 1;
    const bs = b.p.id === selectedId ? 3 : b.p.category === "District HQ" ? 2 : 1;
    return bs - as || (b.p.pop ?? 0) - (a.p.pop ?? 0);
  });
  ctx.save();
  for (const { p, at } of visible) {
    const hq = p.category === "District HQ";
    const selected = p.id === selectedId;
    const r = selected ? Math.max(8, (hq ? hqR : vR) + 2.4) : hq ? hqR : vR;
    if (selected) {
      ctx.beginPath();
      ctx.arc(at.x, at.y, r + 5.5, 0, Math.PI * 2);
      ctx.strokeStyle = "#f5b81c";
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(at.x, at.y, r + 2.2, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.95)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
    ctx.fillStyle = villageColor(p.category);
    ctx.fill();
    ctx.lineWidth = selected ? 2.4 : 1.4;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
  }
  const taken = [];
  for (const { p, at } of visible) {
    const hq = p.category === "District HQ";
    const selected = p.id === selectedId;
    const want = selected || (hq && showHq) || (!hq && showVillage);
    if (!want) continue;
    const box = labelBox(ctx, p.name, at.x, at.y, hq);
    if (!selected && taken.some((other) => overlaps(box, other))) continue;
    taken.push(box);
    ctx.font = hq ? "600 12px 'Anek Telugu', sans-serif" : "500 11px 'Anek Telugu', sans-serif";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.fillStyle = "#1d2422";
    ctx.strokeText(p.name, at.x + 8, at.y + 4);
    ctx.fillText(p.name, at.x + 8, at.y + 4);
  }
  ctx.restore();
}

export function hitVillage(map, lngLat, maxPx = 16, places = AP_PLACES) {
  if (!map) return null;
  const tap = map.project([lngLat.lng, lngLat.lat]);
  let best = null, gap = maxPx;
  for (const p of places) {
    const at = map.project(p.at);
    const d = Math.hypot(at.x - tap.x, at.y - tap.y);
    if (d < gap) (gap = d), (best = p);
  }
  return best;
}

export function overlayPlaces(filter) {
  return filterApPlaces(filter);
}
