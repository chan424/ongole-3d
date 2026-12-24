// RGUKT campuses outside Ongole, placed on their real satellite footprints.
// Local frame: x east, y north, metres from each campus origin.
import { Geo, MAT } from "./geo.js";
import { RKV, NUZVID, NUZVID_WAYS, NUZVID_AB3, SKLM } from "./footprints.js";

const CREAM = [0.93, 0.9, 0.82], WHITE = [0.96, 0.95, 0.92], BRICK = [0.62, 0.32, 0.24], TERR = [0.72, 0.4, 0.28];
const ROOF = [0.62, 0.58, 0.52], GLASS = [0.18, 0.28, 0.34], TEAL = [0.12, 0.32, 0.3], GOLD = [0.78, 0.62, 0.22];
const PINK = [0.78, 0.55, 0.5], SAND = [0.72, 0.58, 0.38], PALE = [0.9, 0.86, 0.78], LEAF = [0.28, 0.5, 0.2];
const ROOF_TERR = [0.58, 0.34, 0.26], ROOF_BROWN = [0.46, 0.38, 0.32], ROOF_GRAY = [0.62, 0.62, 0.6], ROOF_CREAM = [0.78, 0.74, 0.66];

const MX = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
const MY = 110650;

export function toLocal(origin, lng, lat) {
  return [(lng - origin[0]) * MX(origin[1]), (lat - origin[1]) * MY];
}
export function toLngLat(origin, x, y) {
  return [origin[0] + x / MX(origin[1]), origin[1] + y / MY];
}

function ringArea(ring) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[(i + 1) % ring.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}
function inTri(p, a, b, c) {
  const s = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
  return s(a, b, p) >= -1e-6 && s(b, c, p) >= -1e-6 && s(c, a, p) >= -1e-6;
}
function ears(ring) {
  const pts = ring.map((p) => p);
  const tris = [];
  let guard = 0;
  while (pts.length > 3 && guard++ < 800) {
    let clipped = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i + pts.length - 1) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (cross <= 0) continue;
      if (pts.some((q) => q !== a && q !== b && q !== c && inTri(q, a, b, c))) continue;
      tris.push([a, b, c]);
      pts.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) break;
  }
  if (pts.length === 3) tris.push(pts);
  return tris;
}
function tri(g, a, b, c, n, col, m) {
  const s = g.v(...a, ...n, col, m);
  g.v(...b, ...n, col, m);
  g.v(...c, ...n, col, m);
  g.i.push(s, s + 1, s + 2);
}
function localRing(origin, lnglat) {
  let ring = lnglat.map(([lng, lat]) => toLocal(origin, lng, lat));
  if (ring.length > 2 && Math.hypot(ring[0][0] - ring.at(-1)[0], ring[0][1] - ring.at(-1)[1]) < 0.4) ring = ring.slice(0, -1);
  if (ringArea(ring) < 0) ring = ring.reverse();
  return ring;
}
function centroid(ring) {
  const x = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const y = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  return [x, y];
}
function bounds(ring) {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs) + 2, d: Math.max(...ys) - Math.min(...ys) + 2 };
}
const FRAME = [0.86, 0.84, 0.78], SILL = [0.72, 0.7, 0.66], PLINTH = [0.58, 0.54, 0.48];
function walls(g, ring, h, col) {
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % ring.length];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = (y1 - y0) / len, ny = (x0 - x1) / len;
    g.quad([x0, y0, 0], [x1, y1, 0], [x1, y1, h], [x0, y0, h], [nx, ny, 0], col, MAT.plaster);
    g.quad([x0 + nx * 0.04, y0 + ny * 0.04, 0], [x1 + nx * 0.04, y1 + ny * 0.04, 0], [x1 + nx * 0.04, y1 + ny * 0.04, 0.42], [x0 + nx * 0.04, y0 + ny * 0.04, 0.42], [nx, ny, 0], PLINTH, MAT.concrete);
    if (len < 5.5) continue;
    const floors = Math.max(1, Math.round(h / 3.15));
    const ux = (x1 - x0) / len, uy = (y1 - y0) / len;
    for (let f = 0; f < floors; f++) {
      const z = f * 3.15 + 0.95;
      g.quad([x0 + nx * 0.03, y0 + ny * 0.03, f * 3.15 + 3.02], [x1 + nx * 0.03, y1 + ny * 0.03, f * 3.15 + 3.02], [x1 + nx * 0.03, y1 + ny * 0.03, f * 3.15 + 3.14], [x0 + nx * 0.03, y0 + ny * 0.03, f * 3.15 + 3.14], [nx, ny, 0], FRAME, MAT.plaster);
      for (let t = 1.15; t < len - 2.05; t += 2.55) {
        const ax = x0 + ux * t, ay = y0 + uy * t, bx = ax + ux * 1.22, by = ay + uy * 1.22;
        const ox = nx * 0.07, oy = ny * 0.07, ix = nx * 0.02, iy = ny * 0.02;
        g.quad([ax - ux * 0.08 + ox, ay - uy * 0.08 + oy, z - 0.08], [bx + ux * 0.08 + ox, by + uy * 0.08 + oy, z - 0.08], [bx + ux * 0.08 + ox, by + uy * 0.08 + oy, z + 1.48], [ax - ux * 0.08 + ox, ay - uy * 0.08 + oy, z + 1.48], [nx, ny, 0], FRAME, MAT.plaster);
        g.quad([ax + ix, ay + iy, z], [bx + ix, by + iy, z], [bx + ix, by + iy, z + 1.32], [ax + ix, ay + iy, z + 1.32], [nx, ny, 0], GLASS, MAT.glass);
        g.quad([ax - ux * 0.1 + nx * 0.12, ay - uy * 0.1 + ny * 0.12, z - 0.1], [bx + ux * 0.1 + nx * 0.12, by + uy * 0.1 + ny * 0.12, z - 0.1], [bx + ux * 0.1 + nx * 0.12, by + uy * 0.1 + ny * 0.12, z - 0.02], [ax - ux * 0.1 + nx * 0.12, ay - uy * 0.1 + ny * 0.12, z - 0.02], [nx, ny, 0.2], SILL, MAT.concrete);
      }
    }
  }
}
function parapet(g, ring, h, col) {
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % ring.length];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = (y1 - y0) / len, ny = (x0 - x1) / len;
    g.quad([x0, y0, h], [x1, y1, h], [x1, y1, h + 0.72], [x0, y0, h + 0.72], [nx, ny, 0], col, MAT.plaster);
    g.quad([x0 - nx * 0.08, y0 - ny * 0.08, h + 0.72], [x1 - nx * 0.08, y1 - ny * 0.08, h + 0.72], [x1 + nx * 0.16, y1 + ny * 0.16, h + 0.72], [x0 + nx * 0.16, y0 + ny * 0.16, h + 0.72], [0, 0, 1], col, MAT.plaster);
  }
}
function roofOf(col) {
  return col.map((v, i) => (i < 3 ? Math.min(1, v * 0.55 + 0.38) : v));
}
function inside(p, ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi + 1e-12) + xi) hit = !hit;
  }
  return hit;
}
function bridgeHole(outer, hole) {
  let hi = 0;
  for (let i = 1; i < hole.length; i++) if (hole[i][0] > hole[hi][0]) hi = i;
  const hp = hole[hi];
  let best = 0, bestD = Infinity;
  for (let i = 0; i < outer.length; i++) {
    const d = Math.hypot(outer[i][0] - hp[0], outer[i][1] - hp[1]);
    if (d < bestD) { bestD = d; best = i; }
  }
  const merged = outer.slice(0, best + 1);
  for (let k = 0; k <= hole.length; k++) merged.push(hole[(hi + k) % hole.length]);
  merged.push(outer[best]);
  return merged.concat(outer.slice(best + 1));
}

function footprint(g, origin, lnglat, floors, col, holes = [], roof) {
  roof = roof ?? roofOf(col);
  g.at();
  const ring = localRing(origin, lnglat);
  const h = floors * 3.15;
  walls(g, ring, h, col);
  let roofRing = ring;
  const holeRings = holes.map((hole) => {
    let hr = localRing(origin, hole);
    if (ringArea(hr) > 0) hr = hr.reverse();
    walls(g, hr, h, col);
    return hr;
  });
  for (const hr of holeRings) roofRing = bridgeHole(roofRing, hr);
  for (const [a, b, c] of ears(roofRing)) {
    const mid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
    if (holeRings.some((hr) => inside(mid, hr))) continue;
    tri(g, [a[0], a[1], h], [b[0], b[1], h], [c[0], c[1], h], [0, 0, 1], roof, MAT.roof);
  }
  parapet(g, ring, h, roof);
  const box = bounds(ring);
  return { ...box, h };
}

function quadRing(ring) {
  if (ring.length === 4) return ring;
  const [cx, cy] = centroid(ring);
  let best = 0, span = -1;
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % ring.length];
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len > span) { span = len; best = Math.atan2(y1 - y0, x1 - x0); }
  }
  const c = Math.cos(-best), s = Math.sin(-best);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of ring) {
    const dx = x - cx, dy = y - cy;
    const rx = dx * c - dy * s, ry = dx * s + dy * c;
    minX = Math.min(minX, rx); maxX = Math.max(maxX, rx);
    minY = Math.min(minY, ry); maxY = Math.max(maxY, ry);
  }
  const back = (x, y) => [cx + x * Math.cos(best) - y * Math.sin(best), cy + x * Math.sin(best) + y * Math.cos(best)];
  return [back(minX, minY), back(maxX, minY), back(maxX, maxY), back(minX, maxY)];
}
function courtOn(g, origin, lnglat, floors, col, roof) {
  roof = roof ?? roofOf(col);
  g.at();
  const ring = quadRing(localRing(origin, lnglat));
  const [cx, cy] = centroid(ring);
  const inner = ring.map(([x, y]) => [cx + (x - cx) * 0.62, cy + (y - cy) * 0.62]);
  const h = floors * 3.15;
  walls(g, ring, h, col);
  walls(g, inner, h, col);
  const bridged = bridgeHole(ring, inner[0] && ringArea(inner) > 0 ? inner.slice().reverse() : inner);
  for (const [a, b, c] of ears(bridged)) {
    const mid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
    if (inside(mid, inner)) continue;
    tri(g, [a[0], a[1], h], [b[0], b[1], h], [c[0], c[1], h], [0, 0, 1], roof, MAT.roof);
  }
  g.quad([inner[0][0], inner[0][1], 0.04], [inner[1][0], inner[1][1], 0.04], [inner[2]?.[0] ?? inner[0][0], inner[2]?.[1] ?? inner[0][1], 0.04], [inner[3]?.[0] ?? inner[1][0], inner[3]?.[1] ?? inner[1][1], 0.04], [0, 0, 1], [0.45, 0.52, 0.34], MAT.matte);
  parapet(g, ring, h, roof);
  const box = bounds(ring);
  return { ...box, h };
}

function block(g, x, y, w, d, floors, col, yaw = 0, roof) {
  roof = roof ?? roofOf(col);
  g.at(x, y, 0, yaw);
  const h = floors * 3.15;
  g.box(-w / 2, w / 2, -d / 2, d / 2, 0, h, col, MAT.plaster);
  g.box(-w / 2 - 0.08, w / 2 + 0.08, -d / 2 - 0.08, d / 2 + 0.08, 0, 0.4, PLINTH, MAT.concrete, "z");
  g.box(-w / 2 - 0.28, w / 2 + 0.28, -d / 2 - 0.28, d / 2 + 0.28, h, h + 0.22, roof, MAT.roof, "z");
  g.box(-w / 2 - 0.12, w / 2 + 0.12, -d / 2 - 0.12, d / 2 + 0.12, h + 0.22, h + 0.92, roof, MAT.plaster, "z");
  const floorsN = floors;
  for (let f = 0; f < floorsN; f++) {
    const z = f * 3.15 + 0.95;
    g.box(-w / 2, w / 2, d / 2 + 0.02, d / 2 + 0.08, f * 3.15 + 3.02, f * 3.15 + 3.14, FRAME, MAT.plaster, "z");
    g.box(-w / 2, w / 2, -d / 2 - 0.08, -d / 2 - 0.02, f * 3.15 + 3.02, f * 3.15 + 3.14, FRAME, MAT.plaster, "z");
    for (let px = -w / 2 + 1.15; px < w / 2 - 1.35; px += 2.5) {
      for (const face of [1, -1]) {
        const yf = face * (d / 2);
        g.quad([px - 0.08, yf + face * 0.08, z - 0.08], [px + 1.28, yf + face * 0.08, z - 0.08], [px + 1.28, yf + face * 0.08, z + 1.48], [px - 0.08, yf + face * 0.08, z + 1.48], [0, face, 0], FRAME, MAT.plaster);
        g.quad([px, yf + face * 0.03, z], [px + 1.2, yf + face * 0.03, z], [px + 1.2, yf + face * 0.03, z + 1.32], [px, yf + face * 0.03, z + 1.32], [0, face, 0], GLASS, MAT.glass);
        g.box(px - 0.1, px + 1.3, Math.min(yf, yf + face * 0.16), Math.max(yf, yf + face * 0.16), z - 0.12, z - 0.02, SILL, MAT.concrete, "");
      }
    }
  }
  g.box(-1.6, 1.6, d / 2, d / 2 + 1.7, 0, 0.18, [0.62, 0.58, 0.52], MAT.concrete);
  g.box(-1.8, 1.8, d / 2 + 1.55, d / 2 + 1.85, 2.55, 2.78, roof, MAT.plaster, "");
  for (const px of [-1.55, 1.55]) g.lathe(px, d / 2 + 1.55, 0, [[0.16, 0], [0.14, 2.55]], 8, WHITE, MAT.plaster);
  g.at();
  return { x, y, w: w + 2, d: d + 2, h: h + 0.92, yaw };
}

function tree(g, x, y, h = 7, mango = false) {
  g.at();
  const trunk = mango ? [0.4, 0.28, 0.16] : [0.36, 0.26, 0.16];
  g.lathe(x, y, 0, [[0.26, 0], [0.16, h * 0.38], [0.12, h * 0.48]], 7, trunk, 0);
  const leaf = mango ? [0.32, 0.52, 0.16] : LEAF;
  const shade = mango ? [0.24, 0.42, 0.14] : [0.22, 0.42, 0.16];
  g.lathe(x, y, h * 0.34, [[h * 0.28, 0], [h * 0.4, h * 0.18], [h * 0.26, h * 0.42], [0.08, h * 0.56]], 9, leaf, 0);
  g.lathe(x + h * 0.12, y - h * 0.06, h * 0.4, [[h * 0.16, 0], [h * 0.22, h * 0.12], [0.05, h * 0.28]], 7, shade, 0);
  g.lathe(x - h * 0.1, y + h * 0.08, h * 0.38, [[h * 0.14, 0], [h * 0.2, h * 0.1], [0.04, h * 0.24]], 7, leaf, 0);
}

function lamp(g, x, y) {
  g.at();
  g.lathe(x, y, 0, [[0.12, 0], [0.07, 6.6]], 6, [0.32, 0.36, 0.34], MAT.metal);
  g.box(x - 0.42, x + 0.42, y - 0.12, y + 0.12, 6.5, 6.68, [0.92, 0.88, 0.72], MAT.lamp, "");
}

function tank(g, x, y, z = 0) {
  g.at();
  if (z > 1) for (const [dx, dy] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) g.lathe(x + dx, y + dy, 0, [[0.1, 0], [0.08, z]], 5, [0.5, 0.5, 0.48], MAT.metal);
  g.lathe(x, y, z, [[1.15, 0], [1.15, 0.35], [1.35, 0.45], [1.35, 2.15], [1.15, 2.28], [0.2, 2.4]], 12, [0.78, 0.8, 0.82], MAT.metal);
}

function flag(g, x, y) {
  g.at();
  g.lathe(x, y, 0, [[0.55, 0], [0.55, 0.28], [0.12, 0.36], [0.08, 12.4], [0.14, 12.5], [0.02, 12.8]], 8, [0.9, 0.9, 0.88], MAT.metal);
  [[1, 0.45, 0.1], [0.97, 0.97, 0.97], [0.05, 0.45, 0.15]].forEach((c, i) => {
    g.quad([x + 0.1, y, 12.2 - i * 0.7], [x + 2.5, y, 12.2 - i * 0.7], [x + 2.5, y, 11.5 - i * 0.7], [x + 0.1, y, 11.5 - i * 0.7], [0, 1, 0.08], c, MAT.flag);
  });
}

function plaza(g, x, y, r = 16) {
  g.at();
  g.lathe(x, y, 0, [[r, 0], [r, 0.08], [r * 0.72, 0.1]], 24, [0.7, 0.64, 0.54], MAT.brick);
  g.lathe(x, y, 0.08, [[r * 0.28, 0], [r * 0.28, 0.12]], 16, [0.42, 0.5, 0.32], MAT.matte);
}

function courtPad(g, x, y, w, d, col) {
  g.at();
  g.box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, 0, 0.06, col, MAT.concrete);
  const line = [0.94, 0.94, 0.9];
  g.box(x - w / 2 + 0.4, x + w / 2 - 0.4, y - d / 2 + 0.35, y - d / 2 + 0.42, 0.06, 0.08, line, MAT.matte, "");
  g.box(x - w / 2 + 0.4, x + w / 2 - 0.4, y + d / 2 - 0.42, y + d / 2 - 0.35, 0.06, 0.08, line, MAT.matte, "");
  g.box(x - w / 2 + 0.35, x - w / 2 + 0.42, y - d / 2 + 0.4, y + d / 2 - 0.4, 0.06, 0.08, line, MAT.matte, "");
  g.box(x + w / 2 - 0.42, x + w / 2 - 0.35, y - d / 2 + 0.4, y + d / 2 - 0.4, 0.06, 0.08, line, MAT.matte, "");
}

function walkway(g, x0, y0, x1, y1) {
  const L = Math.hypot(x1 - x0, y1 - y0) || 1, a = Math.atan2(y1 - y0, x1 - x0);
  g.at((x0 + x1) / 2, (y0 + y1) / 2, 0, a);
  g.box(-L / 2, L / 2, -1.5, 1.5, 0, 0.08, [0.66, 0.62, 0.54], MAT.concrete);
  g.box(-L / 2, L / 2, -1.7, -1.45, 2.55, 2.72, [0.78, 0.42, 0.28], MAT.sheet, "");
  g.box(-L / 2, L / 2, 1.45, 1.7, 2.55, 2.72, [0.78, 0.42, 0.28], MAT.sheet, "");
  g.quad([-L / 2, -1.7, 2.72], [L / 2, -1.7, 2.72], [L / 2, 1.7, 2.72], [-L / 2, 1.7, 2.72], [0, 0, 1], [0.74, 0.38, 0.26], MAT.sheet);
  for (let s = -L / 2 + 1.2; s < L / 2; s += 3.4) for (const y of [-1.45, 1.45]) g.lathe(s, y, 0, [[0.09, 0], [0.08, 2.55]], 6, [0.55, 0.52, 0.48], MAT.metal);
  g.at();
}

function gate(g, x, y, yaw, kind) {
  g.at(x, y, 0, yaw);
  if (kind === "arch") {
    g.box(-15, -10.5, -3.4, 3.4, 0, 8.2, CREAM, MAT.plaster);
    g.box(10.5, 15, -3.4, 3.4, 0, 8.2, CREAM, MAT.plaster);
    g.box(-10.6, 10.6, -1.1, 1.1, 6.6, 8.0, TERR, MAT.plaster, "");
    g.box(-15.4, 15.4, -2.6, 2.6, 7.4, 9.2, TERR, MAT.plaster, "");
    g.box(-11, 11, 2.7, 3.05, 7.7, 8.7, GOLD, MAT.metal, "");
    g.lathe(-13.2, 0, 9.2, [[1.1, 0], [1.1, 0.6], [0.15, 1.4]], 10, GOLD, MAT.metal);
    g.lathe(13.2, 0, 9.2, [[1.1, 0], [1.1, 0.6], [0.15, 1.4]], 10, GOLD, MAT.metal);
    for (const s of [-1, 1]) g.box(Math.min(s * 12.0, s * 13.4), Math.max(s * 12.0, s * 13.4), 3.42, 3.55, 1.15, 2.55, GLASS, MAT.glass, "");
  } else if (kind === "colonnade") {
    g.box(-18, -14.5, -3.2, 3.2, 0, 6.8, CREAM, MAT.plaster);
    g.box(14.5, 18, -3.2, 3.2, 0, 6.8, CREAM, MAT.plaster);
    for (const px of [-10, -6, -2, 2, 6, 10]) {
      g.box(px - 0.45, px + 0.45, -1.05, 1.05, 0, 6.2, WHITE, MAT.plaster);
      g.lathe(px, 0, 6.2, [[0.55, 0], [0.62, 0.18], [0.4, 0.32]], 8, WHITE, MAT.plaster);
    }
    g.box(-18.5, 18.5, -2.3, 2.3, 6.1, 7.5, BRICK, MAT.plaster, "");
    g.box(-12, 12, 2.4, 2.7, 6.35, 7.2, GOLD, MAT.metal, "");
  } else {
    g.box(-14, -10, -2.8, 2.8, 0, 6.4, WHITE, MAT.plaster);
    g.box(10, 14, -2.8, 2.8, 0, 6.4, WHITE, MAT.plaster);
    g.box(-10.2, 10.2, -0.9, 0.9, 5.4, 6.5, TEAL, MAT.plaster, "");
    g.box(-14.5, 14.5, -1.8, 1.8, 5.8, 7.1, TEAL, MAT.plaster, "");
    g.box(-9, 9, 1.9, 2.2, 6.05, 6.85, GOLD, MAT.metal, "");
    g.lathe(-12, 0, 7.1, [[0.7, 0], [0.7, 0.4], [0.12, 1.05]], 8, GOLD, MAT.metal);
    g.lathe(12, 0, 7.1, [[0.7, 0], [0.7, 0.4], [0.12, 1.05]], 8, GOLD, MAT.metal);
  }
  g.at();
}

export const CAMPUSES = {
  rkv: {
    id: "rkv",
    name: "RGUKT RK Valley",
    te: "ఆర్‌జీయూకేటీ ఆర్‌కే వ్యాలీ",
    place: "Idupulapaya, Vempalli, YSR Kadapa",
    origin: [78.5392, 14.3354],
    view: { center: [78.5391, 14.3353], zoom: 16.55, pitch: 60, bearing: -18 },
    spawn: [78.53992, 14.33328],
    aliases: ["IIIT RK Valley", "IIIT Idupulapaya", "RK Valley", "Idupulapaya", "RGUKT Kadapa"],
  },
  nuzvid: {
    id: "nuzvid",
    name: "RGUKT Nuzvid",
    te: "ఆర్‌జీయూకేటీ నూజివీడు",
    place: "Nuzvid, Eluru district",
    origin: [80.8226, 16.7924],
    view: { center: [80.8227, 16.7931], zoom: 16.4, pitch: 58, bearing: 18 },
    spawn: [80.8222, 16.7905],
    aliases: ["IIIT Nuzvid", "IIIT Nuzvidu", "Nuzvid", "RGUKT Nuzividu"],
  },
  sklm: {
    id: "sklm",
    name: "RGUKT Srikakulam",
    te: "ఆర్‌జీయూకేటీ శ్రీకాకుళం",
    place: "SM Puram, Etcherla, Srikakulam",
    origin: [83.8254, 18.2888],
    view: { center: [83.8257, 18.2884], zoom: 16.75, pitch: 58, bearing: -12 },
    spawn: [83.8258, 18.28662],
    aliases: ["IIIT Srikakulam", "IIIT SKLM", "Etcherla", "SM Puram", "RGUKT SKLM"],
  },
};

function mark(campus, id, name, te, lng, lat, note, aliases = []) {
  return { id, name, te, group: campus.name, note, at: [lng, lat], region: campus.id, campus: true, aliases };
}

function landmarkAliases(name) {
  const aliases = [name];
  if (/Academic/i.test(name)) aliases.push("Academic Blocks", "Academic Block");
  if (/Hostel/i.test(name)) aliases.push("Hostels", "Boys & Girls Hostels");
  if (/Library/i.test(name)) aliases.push("Central Library", "Library");
  if (/Gate/i.test(name)) aliases.push("Main Gate");
  if (/Auditorium|SAC/i.test(name)) aliases.push("Auditorium", "SAC");
  if (/Sports/i.test(name)) aliases.push("Sports Ground");
  return aliases;
}

export function campusMarks(id) {
  if (id === "ongole") {
    const c = [79.969, 15.5377];
    return [
      { id: "ongole-campus", name: "RGUKT Ongole (SSN Engineering College)", te: "ఆర్‌జీయూకేటీ ఒంగోలు", group: "RGUKT Ongole", note: "SSN Engineering College, RGUKT Ongole.", at: c, region: "ongole", campus: true, aliases: ["IIIT Ongole", "SSN", "SSN Engineering College", "RGUKT Ongole", "IIIT RGUKT Ongole"] },
      { id: "ongole-gate", name: "RGUKT Ongole Main Gate", te: "ప్రధాన ద్వారం", group: "RGUKT Ongole", note: "Campus entrance on the Nandyal road.", at: [79.96907, 15.53635], region: "ongole", campus: true, aliases: ["Main Gate", "SSN Main Gate"] },
      { id: "ongole-academic", name: "RGUKT Ongole Academic Blocks", te: "విద్యా భవనాలు", group: "RGUKT Ongole", note: "Golden Block and teaching buildings.", at: [79.9692, 15.5381], region: "ongole", campus: true, aliases: ["Academic Blocks", "Golden Block"] },
      { id: "ongole-library", name: "RGUKT Ongole Central Library", te: "కేంద్ర గ్రంథాలయం", group: "RGUKT Ongole", note: "Central Library on the Ongole campus.", at: [79.9684, 15.5379], region: "ongole", campus: true, aliases: ["Central Library", "Library"] },
      { id: "ongole-auditorium", name: "RGUKT Ongole Auditorium", te: "ఆడిటోరియం", group: "RGUKT Ongole", note: "Campus auditorium.", at: [79.9701, 15.5376], region: "ongole", campus: true, aliases: ["Auditorium"] },
      { id: "ongole-boys", name: "RGUKT Ongole Boys Hostels", te: "బాలుర వసతి గృహాలు", group: "RGUKT Ongole", note: "Boys hostel blocks.", at: [79.9678, 15.5386], region: "ongole", campus: true, aliases: ["Boys Hostels", "Hostels", "Boys & Girls Hostels"] },
      { id: "ongole-girls", name: "RGUKT Ongole Girls Hostels", te: "బాలికల వసతి గృహాలు", group: "RGUKT Ongole", note: "Girls hostel blocks.", at: [79.9704, 15.5385], region: "ongole", campus: true, aliases: ["Girls Hostels", "Hostels", "Boys & Girls Hostels"] },
      { id: "ongole-sports", name: "RGUKT Ongole Sports Ground", te: "క్రీడా మైదానం", group: "RGUKT Ongole", note: "Playground and running track.", at: [79.9696, 15.5392], region: "ongole", campus: true, aliases: ["Sports Ground"] },
    ];
  }
  const c = CAMPUSES[id];
  if (!c) return [];
  const spots = {
    rkv: [
      ["gate", "Main Gate", "ప్రధాన ద్వారం", 78.53992, 14.33328, "Grand entrance arch on the valley road."],
      ["academic", "Academic Blocks", "విద్యా భవనాలు", 78.5384, 14.3352, "Terracotta and cream academic courts."],
      ["ab1", "Academic Block AB-1", "అకడమిక్ బ్లాక్ 1", 78.537117, 14.335162, "Academic Block 1, terracotta and cream."],
      ["ab2", "Academic Block AB-2", "అకడమిక్ బ్లాక్ 2", 78.539689, 14.335241, "Academic Block 2."],
      ["library", "Central Library", "కేంద్ర గ్రంథాలయం", 78.538407, 14.335594, "Central Library west of the star block."],
      ["auditorium", "Auditorium", "ఆడిటోరియం", 78.539269, 14.336188, "Star-plan auditorium."],
      ["boys", "Boys Hostels", "బాలుర వసతి గృహాలు", 78.536685, 14.333902, "Boys hostel courts."],
      ["girls", "Girls Hostels", "బాలికల వసతి గృహాలు", 78.53841, 14.33436, "Girls hostel courts south of the academic blocks."],
      ["sports", "Sports Ground", "క్రీడా మైదానం", 78.5378, 14.33725, "Sports ground north of the academic blocks."],
      ["plaza", "Central Plaza", "కేంద్ర ప్రాంగణం", 78.5384, 14.33515, "Open plaza between the academic blocks."],
    ],
    nuzvid: [
      ["gate", "Main Gate", "ప్రధాన ద్వారం", 80.8222, 16.7905, "Colonnaded entrance with the university name board."],
      ["academic", "Academic Blocks", "విద్యా భవనాలు", 80.82125, 16.7919, "Star-plan academic blocks AB-1, AB-2 and AB-3."],
      ["ab1", "Academic Block AB-1", "అకడమిక్ బ్లాక్ 1", 80.821579, 16.792498, "Red-brick academic block."],
      ["ab2", "Academic Block AB-2", "అకడమిక్ బ్లాక్ 2", 80.821084, 16.791866, "Cream academic block."],
      ["ab3", "Academic Block AB-3", "అకడమిక్ బ్లాక్ 3", 80.82105, 16.79128, "Terracotta star-plan block."],
      ["library", "Central Library", "కేంద్ర గ్రంథాలయం", 80.82249, 16.79327, "Central Library with the blue dome."],
      ["auditorium", "SAC / Auditorium", "ఆడిటోరియం", 80.82305, 16.79355, "Student activity centre and auditorium."],
      ["admin", "Admin Block", "పరిపాలన భవనం", 80.822605, 16.794226, "Administrative courtyard blocks."],
      ["boys", "Boys Hostels", "బాలుర వసతి గృహాలు", 80.82552, 16.79278, "Hostel courts east of the academic blocks."],
      ["girls", "Girls Hostels", "బాలికల వసతి గృహాలు", 80.82555, 16.79172, "Hostel courts south of the boys' blocks."],
      ["sports", "Sports Ground", "క్రీడా మైదానం", 80.8196, 16.7934, "Sports grounds west of the academic blocks."],
    ],
    sklm: [
      ["gate", "Main Gate", "ప్రధాన ద్వారం", 83.8258, 18.28662, "Campus entrance from the Etcherla road."],
      ["academic", "Academic Blocks", "విద్యా భవనాలు", 83.8257, 18.2879, "Curved and stepped academic complex."],
      ["library", "Central Library", "కేంద్ర గ్రంథాలయం", 83.82476, 18.28872, "Library courtyard beside the academic blocks."],
      ["auditorium", "Auditorium", "ఆడిటోరియం", 83.82512, 18.28862, "Campus auditorium."],
      ["boys", "Boys Hostels", "బాలుర వసతి గృహాలు", 83.82648, 18.2903, "Boys hostel rows."],
      ["girls", "Girls Hostels", "బాలికల వసతి గృహాలు", 83.82755, 18.28955, "Girls hostel rows."],
      ["sports", "Sports Ground", "క్రీడా మైదానం", 83.8242, 18.2874, "Sports grounds south-west of the academic blocks."],
      ["lawn", "Central Lawn", "కేంద్ర పచ్చిక", 83.82535, 18.28885, "Wide lawn between the academic blocks."],
    ],
  }[id];
  return [
    { id: `${id}-campus`, name: c.name, te: c.te, group: c.name, note: c.place, at: c.view.center, region: id, campus: true, aliases: c.aliases },
    ...spots.map(([sid, name, te, lng, lat, note]) => mark(c, `${id}-${sid}`, `${c.name} ${name}`, te, lng, lat, note, landmarkAliases(name))),
  ];
}

export function allCampusMarks() {
  return ["ongole", "rkv", "nuzvid", "sklm"].flatMap(campusMarks);
}

const RKV_COURTS = {
  "ACADEMIC BLOCK 1": [4, TERR],
  "ACADEMIC BLOCK 2": [4, CREAM],
  "BOYS HOSTEL 1": [4, CREAM],
  "BOYS HOSTEL 2": [4, CREAM],
  "GIRLS HOSTEL 1": [4, PALE],
  "GIRLS HOSTEL 2": [4, PALE],
  "Old campus Girls Hostel 1": [3, WHITE],
  "Old campus Girls hostel 2": [3, WHITE],
};

function dressCampus(g, id, at) {
  const spots = {
    rkv: {
      plaza: [78.5384, 14.33515],
      flag: [78.53855, 14.33505],
      tanks: [[78.5367, 14.3340], [78.5385, 14.3344], [78.5403, 14.3342]],
      lamps: [[78.5397, 14.3336], [78.5393, 14.3342], [78.5388, 14.3348], [78.5384, 14.3354], [78.5376, 14.3353]],
      courts: [[78.5378, 14.33725, 28, 16, [0.42, 0.55, 0.38]], [78.5384, 14.33705, 18, 10, [0.72, 0.42, 0.32]]],
      walks: [[78.5381, 14.3349, 78.5387, 14.3354]],
      trees: [[78.5382, 14.3350, 8.1, true], [78.5387, 14.3353, 7.4, false], [78.5395, 14.3348, 6.8, true], [78.5372, 14.3358, 7.6, false], [78.5398, 14.3356, 8.4, true], [78.5369, 14.3344, 6.5, false]],
    },
    nuzvid: {
      plaza: [80.8214, 16.7921],
      flag: [80.82155, 16.7920],
      tanks: [[80.8254, 16.7926], [80.8256, 16.7916], [80.8226, 16.7941]],
      lamps: [[80.8222, 16.7908], [80.8220, 16.7914], [80.8216, 16.7919], [80.8213, 16.7924], [80.8225, 16.7931]],
      courts: [[80.8196, 16.7934, 32, 18, [0.4, 0.54, 0.36]], [80.8199, 16.7931, 16, 9, [0.7, 0.4, 0.3]]],
      walks: [[80.8212, 16.7917, 80.8218, 16.7923]],
      trees: [[80.8210, 16.7920, 7.8, true], [80.8216, 16.7926, 7.2, false], [80.8228, 16.7930, 8.0, true], [80.8206, 16.7928, 6.6, false], [80.8234, 16.7922, 7.5, true]],
    },
    sklm: {
      plaza: [83.82535, 18.28885],
      flag: [83.82545, 18.2887],
      tanks: [[83.8265, 18.2901], [83.8274, 18.2894], [83.8257, 18.2880]],
      lamps: [[83.8258, 18.2869], [83.8257, 18.2875], [83.8256, 18.2882], [83.8254, 18.2888], [83.8251, 18.2886]],
      courts: [[83.8242, 18.2874, 30, 16, [0.41, 0.54, 0.37]], [83.8245, 18.28715, 16, 9, [0.71, 0.41, 0.31]]],
      walks: [[83.8252, 18.2884, 83.8257, 18.2889]],
      trees: [[83.8251, 18.2887, 7.6, true], [83.8256, 18.2883, 8.2, false], [83.8248, 18.2882, 6.8, true], [83.8260, 18.2888, 7.1, false], [83.8259, 18.2876, 7.8, true]],
    },
  }[id];
  if (!spots) return;
  const [px, py] = at(...spots.plaza);
  plaza(g, px, py, id === "sklm" ? 18 : 15);
  const [fx, fy] = at(...spots.flag);
  flag(g, fx, fy);
  for (const [lng, lat] of spots.tanks) {
    const [x, y] = at(lng, lat);
    tank(g, x, y, 12.6);
  }
  for (const [lng, lat] of spots.lamps) {
    const [x, y] = at(lng, lat);
    lamp(g, x, y);
  }
  for (const [lng, lat, w, d, col] of spots.courts) {
    const [x, y] = at(lng, lat);
    courtPad(g, x, y, w, d, col);
  }
  for (const [a, b, c, d] of spots.walks) {
    const [x0, y0] = at(a, b), [x1, y1] = at(c, d);
    walkway(g, x0, y0, x1, y1);
  }
  for (const [lng, lat, h, mango] of spots.trees) {
    const [x, y] = at(lng, lat);
    tree(g, x, y, h, mango);
  }
}

export function buildCampus(id) {
  const meta = CAMPUSES[id];
  const g = new Geo(280000);
  const solids = [];
  const add = (b) => b && solids.push(b);
  const at = (lng, lat) => toLocal(meta.origin, lng, lat);
  const put = (lng, lat, w, d, floors, col, yaw = 0, roof) => {
    const [x, y] = at(lng, lat);
    add(block(g, x, y, w, d, floors, col, yaw, roof));
  };
  const shape = (ring, floors, col, holes = [], roof) => add(footprint(g, meta.origin, ring, floors, col, holes, roof));
  const court = (ring, floors, col, roof) => add(courtOn(g, meta.origin, ring, floors, col, roof));

  if (id === "rkv") {
    const [gx, gy] = at(78.53992, 14.33328);
    gate(g, gx, gy, 0.04, "arch");
    for (const [name, ring] of Object.entries(RKV)) {
      if (RKV_COURTS[name]) court(ring, RKV_COURTS[name][0], RKV_COURTS[name][1], /ACADEMIC/.test(name) ? ROOF_TERR : ROOF_CREAM);
      else if (name === "CENTRAL LIBRARY") shape(ring, 3, WHITE, [], ROOF_GRAY);
      else if (name === "Student Activity Center(SAC)") shape(ring, 3, CREAM, [], ROOF_CREAM);
      else if (/MESS/.test(name)) shape(ring, 2, SAND, [], ROOF_TERR);
      else if (/Block|BLOCK|IQAC|LAB|WORKSHOP|POWER|POLICE/.test(name)) shape(ring, /POWER|POLICE/.test(name) ? 2 : 4, /EEE|Chemical|Civil/.test(name) ? PALE : CREAM, [], ROOF_CREAM);
    }
    shape([
      [78.5389604, 14.3363448], [78.539073, 14.3364591], [78.5391837, 14.3363568], [78.5393952, 14.3363651],
      [78.5394701, 14.3364486], [78.5395758, 14.3363597], [78.5394763, 14.3362487], [78.539611, 14.3362561],
      [78.5396177, 14.3361423], [78.5394811, 14.3361348], [78.5395964, 14.3360109], [78.5394799, 14.3359092],
      [78.5394036, 14.3359912], [78.5392035, 14.3359985], [78.5390866, 14.3358777], [78.5389609, 14.3359918],
      [78.539077, 14.3361117], [78.5389846, 14.3361093], [78.5389809, 14.3362411], [78.5390701, 14.3362435],
    ], 3, WHITE, [], ROOF_GRAY);
    for (const [lng, lat] of [[78.53655, 14.3349], [78.5367, 14.3355], [78.5389, 14.3350], [78.5392, 14.3357], [78.5400, 14.3359], [78.5374, 14.3364], [78.5386, 14.3347]]) {
      const [x, y] = at(lng, lat);
      tree(g, x, y, 7.2);
    }
  } else if (id === "nuzvid") {
    const [gx, gy] = at(80.8222, 16.7905);
    gate(g, gx, gy, 0.35, "colonnade");
    const paints = { 10973118: CREAM, 10973119: PALE, 10973120: [0.9, 0.86, 0.78], 10973121: CREAM, 10973122: BRICK };
    const roofs = { 10973121: ROOF_BROWN, 10973122: ROOF_TERR };
    NUZVID.forEach((rel) => shape(rel.outer, 4, paints[rel.id] ?? CREAM, rel.holes, roofs[rel.id] ?? ROOF_GRAY));
    shape(NUZVID_AB3, 4, TERR, [], ROOF_BROWN);
    for (const ring of NUZVID_WAYS) shape(ring, 3, WHITE, [], ROOF_GRAY);
    shape([[80.8219972, 16.7932778], [80.8226303, 16.7933908], [80.8227054, 16.7929695], [80.8220724, 16.7928565]], 3, WHITE, [], ROOF_GRAY);
    const [lx, ly] = at(80.82242, 16.7932);
    g.at(lx, ly, 9.6, 0);
    g.lathe(0, 0, 0, [[9.2, 0], [8.8, 1.6], [5.6, 3.0], [0.4, 3.6]], 18, [0.28, 0.5, 0.58], MAT.metal);
    g.at();
    shape([[80.8227805, 16.7932983], [80.8232418, 16.7933497], [80.8232955, 16.7928873], [80.8228341, 16.792836]], 2, SAND, [], ROOF_CREAM);
    // Hostel courts sit on the pink, green and blue roofs east of the academic stars.
    court([[80.8246473, 16.7930004], [80.8252052, 16.7929695], [80.8251838, 16.7925174], [80.8246259, 16.7925483]], 4, PINK, [0.72, 0.42, 0.4]);
    court([[80.8253018, 16.7928976], [80.8261065, 16.7928565], [80.8260743, 16.7923119], [80.8252696, 16.792353]], 4, PINK, [0.72, 0.42, 0.4]);
    court([[80.8249585, 16.7922503], [80.8259884, 16.7922092], [80.8259455, 16.7915002], [80.8249155, 16.7915413]], 4, [0.55, 0.68, 0.58], [0.42, 0.58, 0.46]);
    court([[80.8250336, 16.7913666], [80.8258919, 16.7913358], [80.8258597, 16.7910892], [80.8250014, 16.79112]], 4, [0.62, 0.72, 0.78], [0.4, 0.55, 0.66]);
    for (let i = 0; i < 14; i++) {
      const [x, y] = at(80.8233 + (i % 7) * 0.00018, 16.7917 + Math.floor(i / 7) * 0.00022);
      tree(g, x, y, 6.6, true);
    }
    for (let i = 0; i < 10; i++) {
      const [x, y] = at(80.8204 + (i % 5) * 0.00024, 16.7924 + Math.floor(i / 5) * 0.00026);
      tree(g, x, y, 7.4, true);
    }
  } else {
    const [gx, gy] = at(83.8258, 18.28662);
    gate(g, gx, gy, -0.15, "modern");
    court(SKLM["acad-nw"], 4, WHITE, ROOF_GRAY);
    court([[83.825642, 18.289529], [83.826242, 18.289498], [83.826232, 18.289019], [83.82562, 18.28905]], 4, CREAM, ROOF_GRAY);
    put(83.82631, 18.28922, 16, 42, 3, WHITE, 0.08, ROOF_GRAY);
    court(SKLM.library, 3, [0.92, 0.9, 0.84], ROOF_CREAM);
    shape([[83.82502, 18.28870], [83.82524, 18.28868], [83.82522, 18.28852], [83.82500, 18.28854]], 2, TERR, [], ROOF_TERR);
    const [cx, cy] = at(83.82578, 18.28786);
    g.at(cx, cy, 0, 0);
    g.lathe(0, 0, 0, [[16, 0], [16, 1.2], [12, 1.2]], 20, CREAM, MAT.plaster);
    g.lathe(0, 0, 1.2, [[11, 0], [11, 2.4], [7, 2.4]], 18, WHITE, MAT.plaster);
    g.lathe(0, 0, 3.6, [[6.2, 0], [6.2, 2.2], [0.4, 3.4]], 16, CREAM, MAT.plaster);
    g.at();
    add({ x: cx, y: cy, w: 36, d: 36, h: 8 });
    for (const ring of SKLM.radial) shape(ring, 3, WHITE, [], ROOF_GRAY);
    shape(SKLM.blue, 3, [0.55, 0.7, 0.78], [], [0.38, 0.55, 0.68]);
    // Hostel rows sit on the long roofs north and east of the academic courts.
    for (const ring of SKLM.hostels) shape(ring, 4, CREAM, [], [0.42, 0.4, 0.38]);
    for (const [lng, lat] of [[83.8247, 18.2889], [83.8252, 18.2890], [83.8255, 18.2885], [83.8249, 18.2881], [83.8262, 18.2886]]) {
      const [x, y] = at(lng, lat);
      tree(g, x, y, 6.5);
    }
  }
  dressCampus(g, id, at);
  return { geo: g, solids, meta, marks: campusMarks(id) };
}
