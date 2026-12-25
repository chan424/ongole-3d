// Tirupati town and Tirumala, modelled on the satellite map.
// Local frame: x east, y north, metres from the temple. The hills stay the
// real satellite photo; only the temple, roads, trees and town landmarks are drawn.
import { Geo, MAT } from "./geo.js";
import { buildSvu, svuMarks } from "./svu.js";

const MX = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
const MY = 110650;

export const TIRUPATI = {
  id: "tirupati",
  name: "Tirupati & Tirumala",
  te: "తిరుపతి – తిరుమల",
  place: "Seshachalam hills and Tirupati town, Andhra Pradesh",
  origin: [79.3474, 13.6833],
  view: { center: [79.3477, 13.6832], zoom: 16.55, pitch: 58, bearing: -22 },
  temple: { center: [79.34768, 13.68322], zoom: 18.05, pitch: 48, bearing: -88 },
  aerial: { center: [79.372, 13.668], zoom: 14.15, pitch: 58, bearing: -22 },
  spawn: [79.34855, 13.68205],
  aliases: ["Tirupati", "Tirumala", "Tirupathi", "Tirumala Hills", "TTD", "Seven Hills", "Seshachalam", "Venkateswara", "Balaji", "SVU", "Sri Venkateswara University"],
};

export function toLocal(lng, lat) {
  const o = TIRUPATI.origin;
  return [(lng - o[0]) * MX(o[1]), (lat - o[1]) * MY];
}
export function toLngLat(x, y) {
  const o = TIRUPATI.origin;
  return [o[0] + x / MX(o[1]), o[1] + y / MY];
}

const STONE = [0.86, 0.78, 0.62], SANDSTONE = [0.9, 0.74, 0.52], CREAM = [0.97, 0.92, 0.8];
const WHITE = [0.98, 0.96, 0.9], GOLD = [1, 0.86, 0.18], GOLD_DEEP = [0.98, 0.74, 0.1];
const GOLD_WARM = [1, 0.9, 0.28], BRASS = [0.9, 0.66, 0.18], GOPURAM = [0.98, 0.78, 0.32];
const GOPURAM_B = [0.92, 0.38, 0.22], GOPURAM_C = [0.22, 0.58, 0.62];
const WATER = [0.1, 0.56, 0.82], WATER_DEEP = [0.05, 0.38, 0.64], LEAF = [0.2, 0.48, 0.18];
const DARKLEAF = [0.1, 0.32, 0.12], ROAD = [0.42, 0.4, 0.38], PATH = [0.74, 0.66, 0.5];
const LAMP = [1, 0.86, 0.5], DEEPAM = [1, 0.72, 0.28], PINK = [0.86, 0.62, 0.58], TEAL = [0.22, 0.42, 0.4];
const COURT = [0.96, 0.91, 0.8], ROCK = [0.52, 0.46, 0.4], ROCK_B = [0.62, 0.54, 0.46];
const RAIL = [0.28, 0.28, 0.3], CANOPY = [0.78, 0.74, 0.66];
const OCHRE = [0.78, 0.52, 0.28], STRIPE_R = [0.78, 0.16, 0.14], STRIPE_W = [0.96, 0.94, 0.9];
const GRANITE = [0.9, 0.88, 0.82], QUEUE = [0.72, 0.28, 0.2];

/** Satellite ground is the map plane, as on Ongole and the RGUKT campuses. */
export function groundZ() {
  return 0;
}

function tree(g, x, y, h = 8) {
  g.at();
  g.lathe(x, y, 0, [[0.22, 0], [0.13, h * 0.4]], 5, [0.34, 0.24, 0.16], 0);
  g.lathe(x, y, h * 0.28, [[h * 0.28, 0], [h * 0.36, h * 0.22], [h * 0.2, h * 0.5], [0.05, h * 0.62]], 7, h > 9 ? DARKLEAF : LEAF, 0);
}

function lamp(g, x, y) {
  g.at();
  g.lathe(x, y, 0, [[0.08, 0], [0.06, 4.4]], 6, [0.35, 0.34, 0.32], MAT.metal);
  g.lathe(x, y, 4.4, [[0.18, 0], [0.22, 0.18], [0.08, 0.32]], 8, LAMP, MAT.lamp);
}

function deepam(g, x, y, z = 0) {
  g.at();
  g.lathe(x, y, z, [[0.16, 0], [0.2, 0.08], [0.07, 0.22], [0.05, 1.15]], 8, BRASS, MAT.metal);
  g.lathe(x, y, z + 1.12, [[0.18, 0], [0.22, 0.08], [0.1, 0.16]], 8, BRASS, MAT.metal);
  g.lathe(x, y, z + 1.26, [[0.07, 0], [0.05, 0.1], [0.02, 0.22]], 6, DEEPAM, MAT.lamp);
}

function ribbon(g, pts, width, col, lift = 0.35) {
  g.at();
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = (-(y1 - y0) / len) * width * 0.5, ny = ((x1 - x0) / len) * width * 0.5;
    g.quad([x0 - nx, y0 - ny, lift], [x0 + nx, y0 + ny, lift], [x1 + nx, y1 + ny, lift], [x1 - nx, y1 - ny, lift], [0, 0, 1], col, MAT.tar);
  }
}

function steps(g, pts) {
  g.at();
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = (-(y1 - y0) / len) * 1.6, ny = ((x1 - x0) / len) * 1.6;
    const n = Math.max(2, Math.round(len / 0.55));
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n;
      const ax = x0 + (x1 - x0) * t0, ay = y0 + (y1 - y0) * t0;
      const bx = x0 + (x1 - x0) * t1, by = y0 + (y1 - y0) * t1;
      const z = 0.16 + (k % 2) * 0.04;
      g.quad([ax - nx, ay - ny, z], [ax + nx, ay + ny, z], [bx + nx, by + ny, z], [bx - nx, by - ny, z], [0, 0, 1], PATH, MAT.concrete);
    }
  }
}

/** Winding Tirumala Ghat Road from Alipiri, stopping outside the temple streets. */
export const GHAT = [
  [5680, -3720], [5420, -3480], [5180, -3560], [4920, -3320], [4680, -3380],
  [4440, -3120], [4180, -3180], [3960, -2920], [3720, -2980], [3480, -2720],
  [3220, -2780], [2980, -2500], [2740, -2560], [2500, -2280], [2260, -2140],
  [1980, -1980], [1720, -1760], [1480, -1520], [1220, -1280], [980, -1040],
  [760, -820], [540, -620], [340, -420], [250, -300], [210, -230], [188, -188],
];

/** Steeper Alipiri Mettu footpath, ending before the prakaram. */
export const METTU = [
  [5620, -3660], [5280, -3380], [4920, -3080], [4540, -2760], [4120, -2420],
  [3680, -2060], [3220, -1680], [2740, -1280], [2260, -900], [1760, -540],
  [1260, -240], [760, -40], [280, 40], [190, 24], [168, 12],
];

function kalasam(g, x, y, z, scale = 1) {
  g.lathe(x, y, z, [[0.22 * scale, 0], [0.36 * scale, 0.2 * scale], [0.14 * scale, 0.52 * scale], [0.3 * scale, 0.76 * scale], [0.08 * scale, 1.05 * scale], [0.03, 1.42 * scale]], 12, GOLD_WARM, MAT.metal);
}

function gopuram(g, x, y, z, yaw, scale = 1, tiers = 9) {
  g.at(x, y, z, yaw);
  const w0 = 17.6 * scale, d0 = 10.4 * scale;
  g.box(-w0, w0, -d0, d0, 0, 11.2 * scale, SANDSTONE, MAT.plaster, "");
  g.box(-w0 - 0.4 * scale, w0 + 0.4 * scale, -d0 - 0.25, d0 + 0.25, 10.8 * scale, 11.6 * scale, CREAM, MAT.plaster, "");
  g.box(-3.8 * scale, 3.8 * scale, d0 - 0.25, d0 + 0.22, 0, 7.1 * scale, [0.14, 0.09, 0.07], MAT.matte, "");
  g.box(-4.3 * scale, 4.3 * scale, d0 + 0.05, d0 + 0.28, 7.1 * scale, 7.7 * scale, GOLD, MAT.metal, "");
  g.box(-4.6 * scale, 4.6 * scale, d0 + 0.08, d0 + 0.32, 7.7 * scale, 8.15 * scale, GOLD_WARM, MAT.metal, "");
  let w = w0 * 0.94, d = d0 * 0.94, zz = 11.6 * scale;
  const paints = [GOPURAM, CREAM, GOPURAM_B, GOPURAM_C, GOPURAM, CREAM, GOPURAM_B, GOLD, CREAM];
  for (let t = 0; t < tiers; t++) {
    const h = (3.35 - t * 0.15) * scale;
    g.box(-w, w, -d, d, zz, zz + h * 0.76, paints[t % paints.length], MAT.plaster, "");
    g.box(-w - 0.32 * scale, w + 0.32 * scale, -d - 0.32 * scale, d + 0.32 * scale, zz + h * 0.76, zz + h, t > 6 ? GOLD : CREAM, t > 6 ? MAT.metal : MAT.plaster, "");
    const niches = 6 - Math.min(3, Math.floor(t / 2));
    for (let i = 0; i < niches; i++) {
      const s = ((i + 0.5) / niches - 0.5) * 1.62 * w;
      g.lathe(s, d + 0.1, zz + 0.28 * scale, [[0.32 * scale, 0], [0.4 * scale, 0.4 * scale], [0.18 * scale, 0.95 * scale], [0.02, 1.28 * scale]], 6, paints[(t + i) % 5], MAT.plaster);
    }
    zz += h;
    w *= 0.86;
    d *= 0.86;
  }
  g.lathe(0, 0, zz, [[w * 1.15, 0], [w * 1.28, 0.5 * scale], [w * 0.72, 1.15 * scale], [0.25, 1.5 * scale]], 16, GOLD, MAT.metal);
  for (const k of [-0.72, -0.36, 0, 0.36, 0.72]) kalasam(g, k * w * 1.05, 0, zz + 1.42 * scale, 1.15 * scale);
  g.at();
}

/** White lime-washed Tirumala gopuram: gold kalasams only on the crest. */
function whiteGopuram(g, x, y, z, yaw, baseW, baseD, height, tiers, kalasams) {
  g.at(x, y, z, yaw);
  const w0 = baseW / 2, d0 = baseD / 2;
  const body = height * 0.78;
  g.box(-w0, w0, -d0, d0, 0, body * 0.28, WHITE, MAT.plaster, "");
  g.box(-2.1, 2.1, d0 - 0.2, d0 + 0.18, 0, body * 0.22, [0.16, 0.1, 0.08], MAT.matte, "");
  g.box(-2.4, 2.4, d0 + 0.12, d0 + 0.28, body * 0.22, body * 0.26, GOLD, MAT.metal, "");
  let w = w0 * 0.96, d = d0 * 0.96, zz = body * 0.28;
  for (let t = 0; t < tiers; t++) {
    const h = (body * 0.72) / tiers;
    g.box(-w, w, -d, d, zz, zz + h * 0.78, t % 2 ? CREAM : WHITE, MAT.plaster, "");
    g.box(-w - 0.18, w + 0.18, -d - 0.18, d + 0.18, zz + h * 0.78, zz + h, WHITE, MAT.plaster, "");
    const niches = Math.max(3, 5 - Math.floor(t / 2));
    for (let i = 0; i < niches; i++) {
      const s = ((i + 0.5) / niches - 0.5) * 1.55 * w;
      g.lathe(s, d + 0.08, zz + 0.18, [[0.18, 0], [0.22, 0.28], [0.1, 0.62], [0.02, 0.82]], 6, WHITE, MAT.plaster);
    }
    zz += h;
    w *= 0.86;
    d *= 0.86;
  }
  g.lathe(0, 0, zz, [[w * 1.12, 0], [w * 1.22, 0.28], [w * 0.7, 0.62], [0.18, 0.82]], 14, WHITE, MAT.plaster);
  const span = Math.max(0.35, w * 0.92);
  for (let i = 0; i < kalasams; i++) {
    const t = kalasams === 1 ? 0 : (i / (kalasams - 1) - 0.5) * 2;
    kalasam(g, t * span, 0, zz + 0.78, 0.72);
  }
  g.at();
}

/** Three-storey Dravidian vimana of Ananda Nilayam, sheathed in gold. Footprint ~10 × 11 m. */
function vimana(g, x, y, z) {
  g.at(x, y, z, 0);
  g.box(-5.1, 5.1, -5.6, 5.6, 0, 0.7, STONE, MAT.concrete, "");
  g.box(-4.8, 4.8, -5.3, 5.3, 0.7, 5.4, GOLD_DEEP, MAT.metal, "");
  g.box(-5.05, 5.05, -5.55, 5.55, 5.2, 5.7, GOLD, MAT.metal, "");
  const tiers = [
    [4.35, 5.7, 8.15, GOLD_DEEP],
    [3.7, 8.15, 10.45, GOLD],
    [3.05, 10.45, 12.55, GOLD_WARM],
  ];
  for (const [w, z0, z1, col] of tiers) {
    g.box(-w, w, -w * 1.08, w * 1.08, z0, z1 - 0.22, col, MAT.metal, "");
    g.box(-w - 0.18, w + 0.18, -w * 1.08 - 0.18, w * 1.08 + 0.18, z1 - 0.22, z1, GOLD, MAT.metal, "");
  }
  g.lathe(0, 0, 12.55, [[3.15, 0], [3.35, 0.45], [2.95, 1.25], [2.15, 2.05], [1.15, 2.65], [0.35, 2.95]], 22, GOLD, MAT.metal);
  kalasam(g, 0, 0, 15.45, 1.35);
  g.at();
}

function colonnade(g, x0, x1, y0, y1, z, h, alongX) {
  const span = alongX ? x1 - x0 : y1 - y0;
  const n = Math.max(2, Math.round(span / 4.2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = alongX ? x0 + (x1 - x0) * t : (x0 + x1) / 2;
    const y = alongX ? (y0 + y1) / 2 : y0 + (y1 - y0) * t;
    g.lathe(x, y, z, [[0.28, 0], [0.24, h * 0.82], [0.34, h * 0.88], [0.34, h]], 8, CREAM, MAT.plaster);
  }
  g.box(x0 - 0.2, x1 + 0.2, y0 - 0.2, y1 + 0.2, z + h, z + h + 0.38, WHITE, MAT.plaster, "");
}

function prakaram(g, x, y, z, hw, hd, h, col, gates = true) {
  g.at();
  const t = 1.55, gap = gates ? 7.4 : 0;
  const wall = (ax0, ax1, ay0, ay1) => g.box(ax0, ax1, ay0, ay1, z, z + h, col, MAT.plaster, "");
  if (gates) {
    wall(x - hw, x + hw, y + hd - t, y + hd);
    wall(x - hw, x - gap, y - hd, y - hd + t);
    wall(x + gap, x + hw, y - hd, y - hd + t);
    wall(x - hw, x - hw + t, y - hd, y - gap);
    wall(x - hw, x - hw + t, y + gap, y + hd);
    wall(x + hw - t, x + hw, y - hd, y - gap);
    wall(x + hw - t, x + hw, y + gap, y + hd);
  } else {
    wall(x - hw, x + hw, y + hd - t, y + hd);
    wall(x - hw, x + hw, y - hd, y - hd + t);
    wall(x - hw, x - hw + t, y - hd, y + hd);
    wall(x + hw - t, x + hw, y - hd, y + hd);
  }
  g.box(x - hw - 0.25, x + hw + 0.25, y + hd - t - 0.2, y + hd + 0.25, z + h, z + h + 0.42, CREAM, MAT.plaster, "");
  g.box(x - hw - 0.25, x + hw + 0.25, y - hd - 0.25, y - hd + t + 0.2, z + h, z + h + 0.42, CREAM, MAT.plaster, "");
  g.box(x - hw - 0.25, x - hw + t + 0.2, y - hd, y + hd, z + h, z + h + 0.42, CREAM, MAT.plaster, "");
  g.box(x + hw - t - 0.2, x + hw + 0.25, y - hd, y + hd, z + h, z + h + 0.42, CREAM, MAT.plaster, "");
  const inset = t + 1.35, ch = Math.max(3.4, h - 1.6);
  colonnade(g, x - hw + inset, x + hw - inset, y + hd - inset - 0.7, y + hd - inset + 0.7, z, ch, true);
  colonnade(g, x - hw + inset, x + hw - inset, y - hd + inset - 0.7, y - hd + inset + 0.7, z, ch, true);
  colonnade(g, x - hw + inset - 0.7, x - hw + inset + 0.7, y - hd + inset, y + hd - inset, z, ch, false);
  colonnade(g, x + hw - inset - 0.7, x + hw - inset + 0.7, y - hd + inset, y + hd - inset, z, ch, false);
}

function dwajasthambam(g, x, y) {
  g.at();
  g.box(x - 2.4, x + 2.4, y - 2.4, y + 2.4, 0, 0.55, STONE, MAT.concrete, "");
  g.lathe(x, y, 0.55, [[0.42, 0], [0.36, 16.8], [0.48, 17.2], [0.22, 17.7]], 12, GOLD, MAT.metal);
  g.lathe(x, y, 18.2, [[0.55, 0], [0.18, 0.7], [0.04, 1.15]], 10, GOLD_WARM, MAT.metal);
  g.box(x + 0.2, x + 2.6, y - 0.04, y + 0.04, 16.4, 17.5, [0.92, 0.18, 0.12], MAT.cloth, "");
}

function baliPeetham(g, x, y) {
  g.at();
  g.box(x - 1.5, x + 1.5, y - 1.5, y + 1.5, 0, 0.42, STONE, MAT.concrete, "");
  g.box(x - 1.05, x + 1.05, y - 1.05, y + 1.05, 0.42, 1.15, SANDSTONE, MAT.plaster, "");
  g.lathe(x, y, 1.15, [[0.85, 0], [0.95, 0.22], [0.55, 0.55], [0.12, 0.78]], 10, CREAM, MAT.plaster);
}

function garudaMandapam(g, x, y) {
  g.at();
  g.box(x - 5.4, x + 5.4, y - 4.6, y + 4.6, 0, 0.38, STONE, MAT.concrete, "");
  for (const dx of [-4.2, -1.4, 1.4, 4.2]) for (const dy of [-3.4, 3.4]) {
    g.lathe(x + dx, y + dy, 0.38, [[0.26, 0], [0.22, 3.5], [0.32, 3.7]], 8, CREAM, MAT.plaster);
  }
  g.box(x - 5.6, x + 5.6, y - 4.8, y + 4.8, 4.05, 4.5, WHITE, MAT.roof, "z");
  g.lathe(x, y, 4.5, [[2.4, 0], [2.6, 0.4], [1.4, 1.2], [0.15, 1.7]], 12, GOLD, MAT.metal);
  kalasam(g, x, y, 6.15, 0.9);
  g.lathe(x, y + 0.4, 0.38, [[0.55, 0], [0.42, 1.6], [0.7, 1.85], [0.2, 2.5]], 8, GOLD_DEEP, MAT.metal);
}

function tank(g, x, y, z, w, d) {
  g.at();
  const stepsN = 8, tread = 1.15;
  for (let i = 0; i < stepsN; i++) {
    const outer = 9.2 - i * tread;
    const inner = outer - tread;
    const top = z + 0.28 + (stepsN - i) * 0.26;
    const col = i % 2 ? OCHRE : [0.7, 0.46, 0.24];
    const x0 = x - w / 2 - outer, x1 = x + w / 2 + outer;
    const y0 = y - d / 2 - outer, y1 = y + d / 2 + outer;
    const ix0 = x - w / 2 - inner, ix1 = x + w / 2 + inner;
    const iy0 = y - d / 2 - inner, iy1 = y + d / 2 + inner;
    g.box(x0, x1, y1 - tread, y1, z, top, col, MAT.concrete, "");
    g.box(x0, x1, y0, y0 + tread, z, top, col, MAT.concrete, "");
    g.box(x0, x0 + tread, iy0, iy1, z, top, col, MAT.concrete, "");
    g.box(x1 - tread, x1, iy0, iy1, z, top, col, MAT.concrete, "");
  }
  g.box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, z + 0.06, z + 0.18, WATER_DEEP, MAT.gloss, "Z");
  g.quad([x - w / 2, y - d / 2, z + 0.22], [x + w / 2, y - d / 2, z + 0.22], [x + w / 2, y + d / 2, z + 0.22], [x - w / 2, y + d / 2, z + 0.22], [0, 0, 1], WATER, MAT.gloss);
  // Neerali Mandapam on the distinctive red-and-white striped base.
  for (let i = 0; i < 8; i++) {
    const col = i % 2 ? STRIPE_R : STRIPE_W;
    g.box(x - 5.4, x + 5.4, y - 5.4, y + 5.4, z + 0.22 + i * 0.16, z + 0.38 + i * 0.16, col, MAT.concrete, "");
  }
  const mz = z + 1.5;
  for (const dx of [-3.6, 3.6]) for (const dy of [-3.6, 3.6]) {
    g.lathe(x + dx, y + dy, mz, [[0.22, 0], [0.18, 2.5], [0.28, 2.7]], 8, GOLD, MAT.metal);
  }
  for (const dx of [-1.2, 1.2]) for (const dy of [-3.6, 3.6]) {
    g.lathe(x + dx, y + dy, mz, [[0.2, 0], [0.16, 2.5], [0.26, 2.7]], 8, GOLD, MAT.metal);
  }
  g.box(x - 4.8, x + 4.8, y - 4.8, y + 4.8, mz + 2.65, mz + 3.05, GOLD, MAT.metal, "z");
  g.lathe(x, y, mz + 3.05, [[3.6, 0], [3.9, 0.42], [2.2, 1.4], [0.18, 2.05]], 16, GOLD, MAT.metal);
  kalasam(g, x, y, mz + 5.05, 1.25);
}

function hall(g, x, y, z, w, d, h, col, yaw = 0) {
  g.at(x, y, z, yaw);
  g.box(-w / 2, w / 2, -d / 2, d / 2, 0, h, col, MAT.plaster, "");
  g.box(-w / 2 - 0.4, w / 2 + 0.4, -d / 2 - 0.4, d / 2 + 0.4, h, h + 0.45, CREAM, MAT.roof, "z");
  for (let px = -w / 2 + 1.6; px < w / 2 - 1.4; px += 3.1) {
    g.quad([px, d / 2 + 0.05, 1.1], [px + 1.3, d / 2 + 0.05, 1.1], [px + 1.3, d / 2 + 0.05, 2.6], [px, d / 2 + 0.05, 2.6], [0, 1, 0], [0.16, 0.22, 0.26], MAT.glass);
  }
  g.at();
}

function smallTemple(g, x, y, z, yaw, scale = 1) {
  g.at(x, y, z, yaw);
  g.box(-8 * scale, 8 * scale, -7 * scale, 7 * scale, 0, 4.6 * scale, CREAM, MAT.plaster, "");
  g.at();
  gopuram(g, x, y + 7.4 * scale, z, yaw, 0.42 * scale);
  g.at(x, y, z, yaw);
  g.lathe(0, -1.2 * scale, 4.6 * scale, [[3.4 * scale, 0], [3.6 * scale, 0.5 * scale], [2.2 * scale, 1.6 * scale], [0.2, 2.3 * scale]], 12, GOLD, MAT.metal);
  g.at();
}

function mada(g, cx, cy) {
  const hw = 92, hd = 78;
  const loop = [
    [cx - hw, cy - hd], [cx + hw, cy - hd], [cx + hw, cy + hd], [cx - hw, cy + hd], [cx - hw, cy - hd],
  ];
  ribbon(g, loop, 14.5, [0.78, 0.72, 0.58], 0.16);
  for (let i = 0; i < 24; i++) {
    const t = (i % 6) / 6;
    const side = Math.floor(i / 6);
    let x, y, yaw;
    if (side === 0) (x = cx - hw + 18 + t * (hw * 2 - 36)), (y = cy - hd - 12), (yaw = 0);
    else if (side === 1) (x = cx + hw + 12), (y = cy - hd + 16 + t * (hd * 2 - 32)), (yaw = 1.57);
    else if (side === 2) (x = cx + hw - 18 - t * (hw * 2 - 36)), (y = cy + hd + 12), (yaw = 0);
    else (x = cx - hw - 12), (y = cy + hd - 16 - t * (hd * 2 - 32)), (yaw = 1.57);
    hall(g, x, y, 0, 12, 8, 5.2, i % 3 ? CREAM : WHITE, yaw);
    lamp(g, x, y + (side === 0 ? 8 : side === 2 ? -8 : 0));
  }
}

function vaikuntam(g, cx, cy, yaw = 0.15) {
  g.at();
  for (const [r, n, h] of [[26, 8, 8.6], [40, 11, 7.6], [54, 13, 6.8]]) {
    for (let i = 0; i < n; i++) {
      const t = Math.PI * 0.08 + (i / (n - 1)) * Math.PI * 0.84;
      const x = cx + Math.cos(t + yaw) * r, y = cy + Math.sin(t + yaw) * r * 0.7;
      hall(g, x, y, 0, 13.2, 8.6, h, i % 2 ? CREAM : WHITE, t + yaw + Math.PI / 2);
      g.at(x, y, h, t + yaw + Math.PI / 2);
      g.box(-6.8, 6.8, -4.5, 4.5, 0, 0.35, QUEUE, MAT.roof, "z");
      g.at();
    }
  }
  hall(g, cx, cy, 0, 22, 12, 6.4, SANDSTONE, yaw);
}

function silathoranam(g, x, y) {
  g.at();
  g.box(x - 16, x - 6, y - 5, y + 6, 0, 11.5, ROCK, MAT.concrete, "");
  g.box(x + 6, x + 17, y - 6, y + 5, 0, 12.2, ROCK_B, MAT.concrete, "");
  g.box(x - 15, x - 7, y - 4, y + 5, 11.5, 14.2, ROCK_B, MAT.concrete, "");
  g.box(x + 7, x + 16, y - 5, y + 4, 12.2, 14.6, ROCK, MAT.concrete, "");
  g.box(x - 8, x + 8, y - 2.4, y + 2.6, 12.6, 15.4, ROCK, MAT.concrete, "");
  g.box(x - 6.2, x + 6.2, y - 1.6, y + 1.8, 11.4, 12.7, ROCK_B, MAT.concrete, "");
  g.box(x - 22, x + 22, y - 14, y - 8, 0, 0.28, PATH, MAT.concrete, "z");
  g.box(x - 3, x + 3, y - 18, y - 14, 0, 0.9, STONE, MAT.concrete, "");
}

function station(g, x, y, z) {
  hall(g, x, y, z, 68, 20, 8.8, [0.86, 0.8, 0.7], 0.08);
  g.at(x, y, z, 0.08);
  g.box(-10, 10, 9.6, 12.4, 0, 11.4, CREAM, MAT.plaster, "");
  g.box(-6.2, 6.2, 12.2, 12.7, 0, 7.4, [0.14, 0.1, 0.08], MAT.matte, "");
  g.lathe(0, 11.2, 11.4, [[7.4, 0], [7.8, 0.7], [4.6, 2.1], [0.3, 3.1]], 14, GOPURAM, MAT.plaster);
  kalasam(g, 0, 11.2, 14.4, 1.15);
  g.box(-36, 36, 10.2, 17.4, 0, 1.15, [0.55, 0.55, 0.52], MAT.concrete, "");
  g.box(-30, 30, -1.4, 1.4, 8.8, 10.4, TEAL, MAT.plaster, "");
  for (const py of [22, 32]) {
    g.box(-40, 40, py, py + 6.2, 0, 0.55, [0.62, 0.6, 0.56], MAT.concrete, "");
    g.box(-38, 38, py + 0.4, py + 5.8, 4.6, 5.05, CANOPY, MAT.sheet, "z");
    for (let px = -34; px <= 34; px += 8.5) g.lathe(px, py + 3.1, 0.55, [[0.12, 0], [0.1, 4.05]], 6, [0.4, 0.4, 0.38], MAT.metal);
    g.box(-40, 40, py + 6.4, py + 7.1, 0.08, 0.22, RAIL, MAT.metal, "z");
    g.box(-40, 40, py + 7.5, py + 8.2, 0.08, 0.22, RAIL, MAT.metal, "z");
  }
  g.at();
}

function sapthagiriGate(g, x, y, z) {
  g.at(x, y, z, 0.2, 1.45);
  for (const px of [-20, -8.2, 8.2, 20]) {
    g.box(px - 2.3, px + 2.3, -3.8, 3.8, 0, 12.6, CREAM, MAT.plaster, "");
    g.box(px - 2.6, px + 2.6, -4.1, 4.1, 12.6, 13.5, SANDSTONE, MAT.plaster, "");
  }
  for (const [x0, x1, top] of [[-17.5, -10.7, 9.4], [-5.7, 5.7, 10.4], [10.7, 17.5, 9.4]]) {
    g.box(x0, x1, -3.5, 3.5, 0, top, [0.16, 0.12, 0.1], MAT.matte, "");
    g.lathe((x0 + x1) / 2, 3.55, top - 0.2, [[(x1 - x0) * 0.52, 0], [(x1 - x0) * 0.52, 0.15], [(x1 - x0) * 0.28, 1.5], [0.2, 2.3]], 12, GOPURAM, MAT.plaster);
  }
  g.box(-23.2, 23.2, -3.4, 3.4, 13.5, 15.4, GOPURAM, MAT.plaster, "");
  g.box(-12, 12, 3.45, 3.95, 14.1, 15.15, GOLD, MAT.metal, "");
  kalasam(g, -20, 0, 15.4, 1.4);
  kalasam(g, 0, 0, 15.4, 1.7);
  kalasam(g, 20, 0, 15.4, 1.4);
  g.box(-4.2, 4.2, 4.2, 20, 0.04, 0.22, PATH, MAT.concrete, "z");
  g.at();
}

function kapila(g, x, y) {
  g.at();
  g.box(x - 38, x + 8, y + 18, y + 52, 0, 9.5, ROCK, MAT.concrete, "");
  g.box(x - 32, x + 2, y + 28, y + 58, 9.5, 18.5, ROCK_B, MAT.concrete, "");
  g.box(x - 26, x - 4, y + 38, y + 64, 18.5, 27.5, ROCK, MAT.concrete, "");
  g.box(x - 22, x - 8, y + 48, y + 68, 27.5, 34, ROCK_B, MAT.concrete, "");
  g.quad([x - 22, y + 50, 32.5], [x - 10, y + 51.4, 32.5], [x - 8, y + 28, 18.8], [x - 20, y + 26.6, 18.8], [0.15, -0.55, 0.82], [0.62, 0.78, 0.86], MAT.gloss);
  g.quad([x - 20, y + 26.6, 18.6], [x - 8, y + 28, 18.6], [x - 6, y + 12, 8.8], [x - 18, y + 10.6, 8.8], [0.1, -0.45, 0.88], WATER, MAT.gloss);
  g.quad([x - 18, y + 10.6, 8.6], [x - 6, y + 12, 8.6], [x - 2, y + 2, 0.28], [x - 16, y + 0.6, 0.28], [0.05, -0.2, 0.98], WATER, MAT.gloss);
  g.box(x - 18, x + 6, y - 10, y + 4, 0.04, 0.2, WATER_DEEP, MAT.gloss, "Z");
  g.quad([x - 18, y - 10, 0.24], [x + 6, y - 10, 0.24], [x + 6, y + 4, 0.24], [x - 18, y + 4, 0.24], [0, 0, 1], WATER, MAT.gloss);
  for (let i = 0; i < 4; i++) {
    const o = 1.1 + i * 0.9;
    g.box(x - 18 - o, x + 6 + o, y - 10 - o, y - 10 - o + 0.9, 0, 0.22 + i * 0.16, i % 2 ? CREAM : STONE, MAT.concrete, "");
  }
}

function govindaraja(g, x, y) {
  prakaram(g, x, y, 0, 30, 26, 5.4, SANDSTONE);
  gopuram(g, x + 32, y, 0, -Math.PI / 2, 1.28, 7);
  g.at(x - 4, y, 0, 0);
  g.box(-9, 9, -8, 8, 0, 5.2, CREAM, MAT.plaster, "");
  g.lathe(0, -1, 5.2, [[4.2, 0], [4.5, 0.55], [2.6, 1.8], [0.2, 2.6]], 14, GOLD, MAT.metal);
  kalasam(g, 0, -1, 7.7, 1.15);
  g.at();
  for (const dx of [-16, -8, 8, 16]) for (const dy of [-12, 12]) {
    g.lathe(x + dx, y + dy, 0, [[0.28, 0], [0.24, 4.2], [0.34, 4.45]], 8, CREAM, MAT.plaster);
  }
  tank(g, x - 2, y + 42, 0, 36, 24);
}

function mark(id, name, te, lng, lat, note, aliases = [], view = null) {
  return { id, name, te, group: "Tirupati & Tirumala", note, at: [lng, lat], region: "tirupati", aliases, view };
}

const VIEW = {
  temple: { center: [79.34768, 13.68322], zoom: 18.05, pitch: 48, bearing: -88 },
  ananda: { center: [79.34715, 13.68321], zoom: 18.45, pitch: 42, bearing: -86 },
  pushkarini: { center: [79.34791, 13.68455], zoom: 18.18, pitch: 44, bearing: 6 },
  vaikuntam: { center: [79.34681, 13.68186], zoom: 17.85, pitch: 50, bearing: 28 },
  sila: { center: [79.33996, 13.68739], zoom: 17.7, pitch: 52, bearing: -50 },
  alipiri: { center: [79.3998, 13.6504], zoom: 18.45, pitch: 42, bearing: -8 },
  gali: { center: toLngLat(2488, -1124), zoom: 18.05, pitch: 50, bearing: -18 },
  kapila: { center: [79.42055, 13.65185], zoom: 18.05, pitch: 48, bearing: -8 },
  govinda: { center: [79.41685, 13.63005], zoom: 17.95, pitch: 48, bearing: -42 },
  padma: { center: [79.4478, 13.6073], zoom: 17.55, pitch: 52, bearing: -20 },
  station: { center: [79.4193, 13.62855], zoom: 17.6, pitch: 50, bearing: 12 },
};

export function tirupatiMarks() {
  const gali = toLngLat(2488, -1124);
  const anna = [79.34924, 13.68583];
  const akhi = [79.3491, 13.6834];
  return [
    mark("tirupati", "Tirupati & Tirumala", "తిరుపతి – తిరుమల", 79.3474, 13.6816, "Featured Andhra Pradesh destination: Tirumala temple on the Seven Hills and Tirupati town below.", TIRUPATI.aliases, TIRUPATI.view),
    mark("tirumala-temple", "Sri Venkateswara Swamy Temple", "శ్రీ వేంకటేశ్వర స్వామి ఆలయం", 79.347683, 13.683222, "Tirumala temple on its east-to-west axis: Mahadwaram, Dwajasthambam, Vendi Vakili, Bangaru Vakili and the gilded Ananda Nilayam vimana.", ["Balaji Temple", "Tirumala Temple", "Venkateswara Temple", "Sri Venkateswara Temple", "Srivari Temple", "Mahadwaram"], VIEW.temple),
    mark("ananda-nilayam", "Ananda Nilayam", "ఆనంద నిలయం", 79.347154, 13.683213, "Gilded three-storey vimana over the sanctum of Sri Venkateswara, with a rounded golden dome and a single crowning kalasam.", ["Gold Vimana", "Ananda Nilayam Vimana"], VIEW.ananda),
    mark("pushkarini", "Swami Pushkarini", "స్వామి పుష్కరిణి", 79.34791, 13.684552, "Sacred tank north of the temple, with ochre stepped ghats and the central gilded Neerali Mandapam on a red-and-white striped base.", ["Swami Pushkarini tank", "Pushkarini", "Neerali Mandapam"], VIEW.pushkarini),
    mark("varahaswamy", "Sri Varahaswamy Temple", "శ్రీ వరాహస్వామి ఆలయం", 79.347633, 13.684899, "Varahaswamy temple on the north bank of Swami Pushkarini.", ["Varahaswamy", "Varaha Swamy Temple"], { center: [79.347633, 13.684899], zoom: 18.2, pitch: 46, bearing: 12 }),
    mark("vaikuntam", "Vaikuntam Queue Complex", "వైకుంఠం క్యూ కాంప్లెక్స్", 79.346808, 13.681855, "Curved darshan halls of Vaikuntam Queue Complex 1 southwest of the temple.", ["Vaikuntam", "Queue Complex", "VQC", "Vaikuntam Queue Complex 1"], VIEW.vaikuntam),
    mark("vaikuntam-2", "Vaikuntam Queue Complex 2", "వైకుంఠం క్యూ కాంప్లెక్స్ 2", 79.344548, 13.682667, "Western Vaikuntam Queue Complex with curved compartments matching the satellite plan.", ["VQC 2", "Vaikuntam 2"], { center: [79.344548, 13.682667], zoom: 17.7, pitch: 50, bearing: 18 }),
    mark("annaprasadam", "Annaprasadam Complex", "అన్నప్రసాదం కాంప్లెక్స్", anna[0], anna[1], "Matrusri Tarigonda Vengamamba Annaprasadam dining halls north of the Tirumala temple.", ["Annaprasadam", "Anna Prasadam", "Nitya Annadanam"], { center: anna, zoom: 17.7, pitch: 50, bearing: 16 }),
    mark("akhilandam", "Akhilandam", "అఖిలాండం", akhi[0], akhi[1], "Akhilandam complex opposite the Mahadwaram of the Tirumala temple.", ["Akhilandam"], { center: akhi, zoom: 17.85, pitch: 50, bearing: -28 }),
    mark("silathoranam", "Silathoranam", "శిలాతోరణం", 79.33996, 13.68739, "Natural rock arch and viewpoint on the Tirumala hills.", ["Silathoranam", "Natural Arch", "Sila Thoranam"], VIEW.sila),
    mark("mada", "Tirumala Mada Streets", "మాడ వీధులు", 79.34635, 13.68235, "North, South, East and West Mada Streets around the temple.", ["Mada Streets", "North Mada Street"]),
    mark("ghat-road", "Tirumala Ghat Road", "తిరుమల ఘాట్ రోడ్", 79.372, 13.662, "Winding hill road from Alipiri to Tirumala.", ["Ghat Road", "Tirumala Road"], TIRUPATI.aerial),
    mark("mettu", "Alipiri Mettu", "అలిపిరి మెట్టు", 79.378, 13.658, "Stepped footpath climbing from Alipiri to Tirumala.", ["Mettu", "Footpath", "Alipiri steps", "Srivari Mettu"]),
    mark("alipiri", "Alipiri Sapthagiri Gate", "అలిపిరి సప్తగిరి గేట్", 79.3998, 13.6504, "Multi-arch gateway at the foot of the Tirumala hills and the start of the Alipiri footpath.", ["Alipiri", "Sapthagiri Gate", "Alipiri Gate"], VIEW.alipiri),
    mark("galigopuram", "Galigopuram", "గాలి గోపురం", gali[0], gali[1], "Galigopuram beside the Alipiri Mettu footpath, a resting point on the climb to Tirumala.", ["Gali Gopuram", "Galigopuram", "Gaali Gopuram"], VIEW.gali),
    mark("kapila", "Kapila Theertham", "కపిల తీర్థం", 79.4206, 13.6517, "Waterfall, cliff temple and sacred tank at the foothills north of Tirupati.", ["Kapila Theertham", "Kapila Teertham"], VIEW.kapila),
    mark("govindaraja", "Sri Govindaraja Swamy Temple", "శ్రీ గోవిందరాజ స్వామి ఆలయం", 79.4165, 13.6300, "Historic temple in Tirupati town with a tall eastern Raja Gopuram, pillared courtyard and tank.", ["Govindaraja Temple", "Govindaraja Swamy"], VIEW.govinda),
    mark("padmavathi", "Sri Padmavathi Ammavari Temple", "శ్రీ పద్మావతి అమ్మవారి ఆలయం", 79.4478, 13.6073, "Padmavathi temple at Tiruchanur.", ["Padmavathi Temple", "Tiruchanur", "Alamelu Manga"], VIEW.padma),
    mark("tirupati-station", "Tirupati Railway Station", "తిరుపతి రైల్వే స్టేషన్", 79.4193, 13.6284, "Main railway station of Tirupati, with a temple-arch facade, concourse and platform canopies.", ["Tirupati Station", "TPTY"], VIEW.station),
    mark("seven-hills", "Tirumala Seven Hills", "తిరుమల ఏడు కొండలు", 79.3474, 13.686, "Seshachalam ridges: Seshadri, Neeladri, Garudadri, Anjanadri, Vrishabhadri, Narayanadri and Venkatadri.", ["Seven Hills", "Saptagiri", "Edu Kondalu"], TIRUPATI.aerial),
    ...svuMarks(),
  ];
}

export function buildTirupati() {
  const g = new Geo(280000);
  const solids = [];
  const add = (x, y, w, d, h) => solids.push({ x, y, w, d, h });

  const [tx, ty] = toLocal(79.347683, 13.683222);
  const [mx, my] = toLocal(79.348001, 13.683319);
  const [dx, dy] = toLocal(79.347664, 13.683275);
  const [vxk, vyk] = toLocal(79.347618, 13.683267);
  const [bx, by] = toLocal(79.347522, 13.683258);
  const [anx, any] = toLocal(79.347154, 13.683213);
  const yawEW = Math.atan2(my - any, mx - anx);

  g.at();
  // Thin courtyard paving only, so the satellite ground stays visible around the walls.
  g.box(tx - 54, tx + 54, ty - 40, ty + 40, 0.03, 0.09, COURT, MAT.concrete, "z");
  prakaram(g, tx, ty, 0, 56, 42, 6.6, GRANITE);
  prakaram(g, tx - 2, ty, 0, 40, 30, 5.8, WHITE);
  prakaram(g, anx + 8, any, 0, 22, 18, 5.1, CREAM, false);
  whiteGopuram(g, mx, my, 0, yawEW - Math.PI / 2, 12, 10, 15.2, 5, 7);
  whiteGopuram(g, vxk, vyk, 0, yawEW - Math.PI / 2, 8.4, 7.2, 9.4, 3, 7);
  vimana(g, anx, any, 0);
  dwajasthambam(g, dx, dy);
  baliPeetham(g, (dx + vxk) / 2, (dy + vyk) / 2);
  garudaMandapam(g, (vxk + bx) / 2, (vyk + by) / 2);
  g.at(bx, by, 0, yawEW);
  g.box(-1.6, 1.6, -0.35, 0.35, 0, 4.4, GOLD, MAT.metal, "");
  g.box(-2.1, 2.1, -0.55, 0.55, 4.4, 4.85, GOLD_WARM, MAT.metal, "");
  g.at();
  hall(g, tx + 6, ty - 22, 0, 22, 12, 5.2, CREAM);
  hall(g, tx + 10, ty + 16, 0, 12, 14, 4.6, WHITE);
  hall(g, tx - 18, ty + 14, 0, 12, 14, 4.6, WHITE);
  const [pkx, pky] = toLocal(79.34791, 13.684552);
  tank(g, pkx, pky, 0, 78, 52);
  const [vhx, vhy] = toLocal(79.347633, 13.684899);
  smallTemple(g, vhx, vhy, 0, 0.05, 0.72);
  const [vx, vy] = toLocal(79.346808, 13.681855);
  vaikuntam(g, vx, vy, 0.35);
  const [v2x, v2y] = toLocal(79.344548, 13.682667);
  vaikuntam(g, v2x, v2y, -0.2);
  const [apx, apy] = toLocal(79.34924, 13.68583);
  hall(g, apx, apy, 0, 72, 28, 12.4, CREAM, 0.08);
  hall(g, apx + 8, apy - 26, 0, 54, 18, 8.6, WHITE, 0.08);
  const [akx, aky] = toLocal(79.3491, 13.6834);
  hall(g, akx, aky, 0, 36, 22, 9.2, SANDSTONE, 0.04);
  const [sx0, sy0] = toLocal(79.33996, 13.68739);
  silathoranam(g, sx0, sy0);
  mada(g, tx, ty);
  add(tx, ty, 118, 90, 16);
  add(pkx, pky, 96, 70, 6);
  add(vx, vy, 110, 80, 10);
  add(v2x, v2y, 110, 80, 10);
  add(apx, apy, 80, 50, 12);
  add(akx, aky, 40, 26, 10);
  add(sx0, sy0, 40, 28, 14);
  add(vhx, vhy, 22, 18, 10);

  for (const [x, y] of [[tx - 78, ty - 68], [tx + 78, ty - 68], [tx + 78, ty + 68], [tx - 78, ty + 68], [mx + 10, my - 8], [mx + 10, my + 8], [tx - 40, ty - 78], [tx + 40, ty - 78], [pkx - 30, pky + 18], [pkx + 30, pky + 18]]) lamp(g, x, y);
  for (const [x, y] of [[dx + 4, dy + 8], [dx + 4, dy - 8], [bx + 6, by + 8], [bx + 6, by - 8], [mx + 8, my + 6], [mx + 8, my - 6]]) deepam(g, x, y);

  const ghat = GHAT.filter(([x, y]) => Math.hypot(x - tx, y - ty) > 130 && Math.hypot(x - pkx, y - pky) > 70);
  const mettu = METTU.filter(([x, y]) => Math.hypot(x - tx, y - ty) > 120);
  ribbon(g, ghat, 10.5, ROAD, 0.32);
  steps(g, mettu);
  for (let i = 0; i < ghat.length; i += 2) lamp(g, ghat[i][0] + 7, ghat[i][1] + 4);

  const [ax, ay] = toLocal(79.3998, 13.6504);
  sapthagiriGate(g, ax, ay, 0);
  add(ax, ay, 62, 22, 18);
  gopuram(g, 2488, -1124, 0, 0.4, 0.92, 7);
  add(2488, -1124, 28, 18, 22);
  lamp(g, 2504, -1110);

  const [kx, ky] = toLocal(79.4206, 13.6517);
  kapila(g, kx, ky);
  smallTemple(g, kx + 18, ky - 16, 0, 0.2, 0.95);
  add(kx + 18, ky - 16, 22, 20, 12);
  add(kx - 12, ky + 40, 50, 50, 28);

  const [gx, gy] = toLocal(79.4165, 13.63);
  govindaraja(g, gx, gy);
  add(gx, gy, 68, 58, 16);
  add(gx - 2, gy + 42, 48, 36, 4);

  const [px, py] = toLocal(79.4478, 13.6073);
  smallTemple(g, px, py, 0, -0.1, 1.05);
  prakaram(g, px, py, 0, 26, 22, 5, PINK);
  add(px, py, 56, 48, 12);

  const [sx, sy] = toLocal(79.4193, 13.6284);
  station(g, sx, sy, 0);
  add(sx, sy, 80, 52, 12);

  const town = [
    [79.414, 13.631, 18, 14], [79.417, 13.633, 22, 12], [79.422, 13.631, 16, 16],
    [79.415, 13.626, 20, 12], [79.423, 13.626, 18, 14], [79.412, 13.629, 14, 18],
    [79.426, 13.629, 16, 12], [79.418, 13.624, 24, 10], [79.41, 13.633, 12, 12],
  ];
  for (const [lng, lat, w, d] of town) {
    const [x, y] = toLocal(lng, lat);
    hall(g, x, y, 0, w, d, 7 + (w % 5), CREAM, 0.1);
  }

  const grove = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    grove.push([Math.cos(a) * 148, Math.sin(a) * 132]);
  }
  grove.push([-168, -70], [168, -80], [-40, 210], [50, 214], [-90, 200], [110, 196], [-180, 40], [186, 30]);
  for (const [x, y] of grove) {
    if (Math.hypot(x - pkx, y - pky) < 62) continue;
    if (Math.hypot(x - tx, y - ty) < 100) continue;
    tree(g, x, y, 8.5 + (Math.abs(x + y) % 5));
  }

  let seed = 17;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    const t = rnd();
    const p = GHAT[Math.min(GHAT.length - 2, Math.floor(t * (GHAT.length - 1)))];
    const x = p[0] + (rnd() - 0.5) * 46, y = p[1] + (rnd() - 0.5) * 46;
    if (Math.hypot(x - tx, y - ty) < 170) continue;
    tree(g, x, y, 6.5 + rnd() * 5);
  }

  buildSvu(g, (b) => b && solids.push(b));

  return { geo: g, solids, meta: TIRUPATI, marks: tirupatiMarks() };
}

export function tirupatiGround() {
  return 0;
}
