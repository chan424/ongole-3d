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
  temple: { center: [79.34758, 13.68326], zoom: 18.55, pitch: 48, bearing: -90 },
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
  g.lathe(x, y, z, [[0.22 * scale, 0], [0.36 * scale, 0.2 * scale], [0.14 * scale, 0.52 * scale], [0.3 * scale, 0.76 * scale], [0.08 * scale, 1.05 * scale], [0.03 * scale, 1.42 * scale]], 12, GOLD_WARM, MAT.metal);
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

/** White lime-washed Tirumala gopuram: tall tapering storeys, sala roof, gold kalasams only on the crest. */
function whiteGopuram(g, x, y, z, yaw, baseW, baseD, height, tiers, kalasams) {
  g.at(x, y, z, yaw);
  const w0 = baseW / 2, d0 = baseD / 2;
  const baseH = height * 0.22;
  const STUCCO = [1, 0.99, 0.97], SHADE = [0.94, 0.93, 0.89];
  g.box(-w0, w0, -d0, d0, 0, baseH, STUCCO, MAT.plaster, "");
  g.box(-w0 - 0.28, w0 + 0.28, -d0 - 0.22, d0 + 0.22, baseH - 0.28, baseH, WHITE, MAT.plaster, "");
  g.box(-2.15, 2.15, d0 - 0.06, d0 + 0.28, 0, baseH * 0.82, [0.08, 0.06, 0.04], MAT.matte, "");
  g.box(-2.55, 2.55, d0 + 0.16, d0 + 0.42, baseH * 0.82, baseH * 1.02, GOLD, MAT.metal, "");
  for (const sx of [-w0 + 0.7, w0 - 0.7]) {
    g.box(sx - 0.32, sx + 0.32, d0 - 0.02, d0 + 0.28, 0.12, baseH - 0.12, WHITE, MAT.plaster, "");
    g.box(sx - 0.32, sx + 0.32, -d0 - 0.28, -d0 + 0.02, 0.12, baseH - 0.12, WHITE, MAT.plaster, "");
  }
  let w = w0 * 0.98, d = d0 * 0.98, zz = baseH;
  const roofH = Math.max(2.8, height * 0.2);
  const body = height - baseH - roofH;
  for (let t = 0; t < tiers; t++) {
    const h = (body / tiers) * (1.1 - t * 0.055);
    const w1 = w * 0.82, d1 = d * 0.84;
    const ring = (ww, dd, z) => [[-ww, -dd, z], [ww, -dd, z], [ww, dd, z], [-ww, dd, z]];
    g.loft([ring(w, d, zz), ring(w1, d1, zz + h * 0.78)], STUCCO, MAT.plaster, true);
    g.quad([-w1, -d1, zz + h * 0.78], [w1, -d1, zz + h * 0.78], [w1, d1, zz + h * 0.78], [-w1, d1, zz + h * 0.78], [0, 0, 1], STUCCO, MAT.plaster);
    g.box(-w1 - 0.42, w1 + 0.42, -d1 - 0.32, d1 + 0.32, zz + h * 0.78, zz + h, WHITE, MAT.plaster, "");
    for (const sx of [-w1 + 0.18, w1 - 0.18]) {
      g.box(sx - 0.22, sx + 0.22, d1 + 0.04, d1 + 0.42, zz + 0.08, zz + h * 0.72, WHITE, MAT.plaster, "");
      g.box(sx - 0.22, sx + 0.22, -d1 - 0.42, -d1 - 0.04, zz + 0.08, zz + h * 0.72, WHITE, MAT.plaster, "");
    }
    const niches = Math.max(3, 7 - Math.floor(t / 2));
    for (let i = 0; i < niches; i++) {
      const s = ((i + 0.5) / niches - 0.5) * 1.55 * w1;
      g.box(s - 0.26, s + 0.26, d1 + 0.1, d1 + 0.46, zz + 0.12, zz + h * 0.62, WHITE, MAT.plaster, "");
      g.lathe(s, d1 + 0.36, zz + h * 0.28, [[0.22, 0], [0.3, 0.22], [0.14, 0.62], [0.03, 0.92]], 8, STUCCO, MAT.plaster);
      g.lathe(s, -d1 - 0.36, zz + h * 0.28, [[0.2, 0], [0.26, 0.2], [0.12, 0.56], [0.03, 0.84]], 8, STUCCO, MAT.plaster);
    }
    zz += h;
    w = w1;
    d = d1;
  }
  // Barrel-vaulted sala roof; gold kalasams sit only along the crest.
  const half = Math.max(3.6, w * 1.28);
  const dRoof = Math.max(2.05, d * 1.28);
  const sala = [];
  for (let s = 0; s <= 14; s++) {
    const sx = -half + (s / 14) * half * 2;
    const ring = [];
    for (let i = 0; i <= 22; i++) {
      const t = (i / 22) * Math.PI;
      ring.push([sx, Math.cos(t) * dRoof, zz + Math.sin(t) * roofH]);
    }
    sala.push(ring);
  }
  g.loft(sala, STUCCO, MAT.plaster, false);
  for (const sx of [-half, half]) {
    for (let i = 0; i < 22; i++) {
      const t0 = (i / 22) * Math.PI, t1 = ((i + 1) / 22) * Math.PI;
      const face = sx < 0 ? -1 : 1;
      g.quad(
        [sx, 0, zz],
        [sx, Math.cos(t0) * dRoof, zz + Math.sin(t0) * roofH],
        [sx, Math.cos(t1) * dRoof, zz + Math.sin(t1) * roofH],
        [sx, 0, zz],
        [face, 0, 0], STUCCO, MAT.plaster,
      );
    }
  }
  g.lathe(-half - 0.08, 0, zz + 0.15, [[0.62, 0], [0.88, 0.42], [0.32, 1.15], [0.05, 1.7]], 12, WHITE, MAT.plaster);
  g.lathe(half + 0.08, 0, zz + 0.15, [[0.62, 0], [0.88, 0.42], [0.32, 1.15], [0.05, 1.7]], 12, WHITE, MAT.plaster);
  const span = Math.max(2.6, half * 0.82);
  const kScale = 0.78;
  for (let i = 0; i < kalasams; i++) {
    const t = kalasams === 1 ? 0 : (i / (kalasams - 1) - 0.5) * 2;
    kalasam(g, t * span, 0, zz + roofH * 0.94, kScale);
  }
  g.at();
}

/** Three-storey Dravidian vimana of Ananda Nilayam, sheathed in gold. Footprint ~10 × 11 m. */
function vimana(g, x, y, z) {
  g.at(x, y, z, 0);
  g.box(-5.05, 5.05, -5.55, 5.55, 0, 0.55, STONE, MAT.concrete, "");
  g.box(-4.9, 4.9, -5.4, 5.4, 0.55, 4.35, GOLD_DEEP, MAT.metal, "");
  g.box(-5.15, 5.15, -5.65, 5.65, 4.35, 4.75, GOLD, MAT.metal, "");
  const tiers = [
    [4.55, 4.75, 7.05, GOLD_DEEP],
    [4.05, 7.05, 9.15, GOLD_DEEP],
    [3.5, 9.15, 11.05, GOLD],
  ];
  for (const [w, z0, z1, col] of tiers) {
    g.box(-w, w, -w * 1.1, w * 1.1, z0, z1 - 0.22, col, MAT.metal, "");
    g.box(-w - 0.18, w + 0.18, -w * 1.1 - 0.18, w * 1.1 + 0.18, z1 - 0.22, z1, GOLD, MAT.metal, "");
    for (const sx of [-w * 0.62, 0, w * 0.62]) {
      g.lathe(sx, w * 1.12, z0 + 0.12, [[0.22, 0], [0.28, 0.28], [0.12, 0.72], [0.03, 0.95]], 8, GOLD, MAT.metal);
    }
  }
  // Photographed Ananda Nilayam: three gold storeys, a rounded ribbed dome, one crowning kalasam.
  g.lathe(0, 0, 11.05, [[2.55, 0], [2.95, 0.18], [2.85, 0.42]], 48, GOLD, MAT.metal);
  const dome = [[2.95, 0]];
  for (let i = 1; i <= 36; i++) {
    const t = (i / 36) * Math.PI * 0.52;
    dome.push([Math.max(0.1, Math.cos(t) * 2.95), Math.sin(t) * 3.15]);
  }
  g.lathe(0, 0, 11.45, dome, 64, GOLD_DEEP, MAT.metal, 0.06);
  kalasam(g, 0, 0, 14.55, 1.05);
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
  const t = 0.85, gap = gates ? 8.4 : 0;
  const wall = (ax0, ax1, ay0, ay1) => g.box(ax0, ax1, ay0, ay1, z, z + h, col, MAT.plaster, "");
  wall(x - hw, x + hw, y + hd - t, y + hd);
  wall(x - hw, x + hw, y - hd, y - hd + t);
  wall(x - hw, x - hw + t, y - hd, y + hd);
  if (gates) {
    wall(x + hw - t, x + hw, y - hd, y - gap);
    wall(x + hw - t, x + hw, y + gap, y + hd);
  } else {
    wall(x + hw - t, x + hw, y - hd, y + hd);
  }
  g.box(x - hw - 0.25, x + hw + 0.25, y + hd - t - 0.2, y + hd + 0.25, z + h, z + h + 0.38, CREAM, MAT.plaster, "");
  g.box(x - hw - 0.25, x + hw + 0.25, y - hd - 0.25, y - hd + t + 0.2, z + h, z + h + 0.38, CREAM, MAT.plaster, "");
  g.box(x - hw - 0.25, x - hw + t + 0.2, y - hd, y + hd, z + h, z + h + 0.38, CREAM, MAT.plaster, "");
  if (!gates) g.box(x + hw - t - 0.2, x + hw + 0.25, y - hd, y + hd, z + h, z + h + 0.38, CREAM, MAT.plaster, "");
  const inset = t + 2.15, ch = Math.max(3.4, h + 0.4);
  colonnade(g, x - hw + inset, x + hw - inset, y + hd - inset - 0.7, y + hd - inset + 0.7, z, ch, true);
  colonnade(g, x - hw + inset, x + hw - inset, y - hd + inset - 0.7, y - hd + inset + 0.7, z, ch, true);
  colonnade(g, x - hw + inset - 0.7, x - hw + inset + 0.7, y - hd + inset, y + hd - inset, z, ch, false);
  if (!gates) colonnade(g, x + hw - inset - 0.7, x + hw - inset + 0.7, y - hd + inset, y + hd - inset, z, ch, false);
  else {
    colonnade(g, x + hw - inset - 0.7, x + hw - inset + 0.7, y - hd + inset, y - gap - 1.2, z, ch, false);
    colonnade(g, x + hw - inset - 0.7, x + hw - inset + 0.7, y + gap + 1.2, y + hd - inset, z, ch, false);
  }
}

function dwajasthambam(g, x, y) {
  g.at();
  g.box(x - 1.35, x + 1.35, y - 1.35, y + 1.35, 0, 0.42, STONE, MAT.concrete, "");
  g.lathe(x, y, 0.42, [[0.26, 0], [0.2, 18.8], [0.3, 19.25], [0.1, 19.7]], 12, GOLD, MAT.metal);
  g.lathe(x, y, 20.05, [[0.34, 0], [0.16, 0.55], [0.04, 0.95]], 10, GOLD_WARM, MAT.metal);
  g.box(x + 0.12, x + 1.85, y - 0.03, y + 0.03, 17.6, 18.55, [0.92, 0.18, 0.12], MAT.cloth, "");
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

function tank(g, x, y, z, w, d, mandapam = false) {
  g.at();
  const stepsN = mandapam ? 8 : 5, tread = mandapam ? 0.55 : 0.78;
  const OCHRE_G = [0.74, 0.56, 0.34], CREAM_G = [0.8, 0.72, 0.56];
  for (let i = 0; i < stepsN; i++) {
    const outer = stepsN * tread - i * tread;
    const rise = mandapam ? 0.055 : 0.1;
    const top = z + 0.04 + (stepsN - i) * rise;
    const bot = Math.max(z, top - rise - 0.02);
    const col = i % 2 ? OCHRE_G : CREAM_G;
    const x0 = x - w / 2 - outer, x1 = x + w / 2 + outer;
    const y0 = y - d / 2 - outer, y1 = y + d / 2 + outer;
    g.box(x0, x1, y1 - tread, y1, bot, top, col, MAT.concrete, "");
    g.box(x0, x1, y0, y0 + tread, bot, top, col, MAT.concrete, "");
    g.box(x0, x0 + tread, y0 + tread, y1 - tread, bot, top, col, MAT.concrete, "");
    g.box(x1 - tread, x1, y0 + tread, y1 - tread, bot, top, col, MAT.concrete, "");
  }
  // Green temple-tank water, sitting flush with the satellite ground.
  g.quad([x - w / 2, y - d / 2, z + 0.05], [x + w / 2, y - d / 2, z + 0.05], [x + w / 2, y + d / 2, z + 0.05], [x - w / 2, y + d / 2, z + 0.05], [0, 0, 1], [0.08, 0.32, 0.28], MAT.matte);
  if (!mandapam) return;
  // Neerali Mandapam: open gilded pavilion on the photographed red-and-white striped base.
  const half = 7.4;
  const baseTop = z + 2.15;
  g.box(x - half, x + half, y - half, y + half, z + 0.06, baseTop, STRIPE_W, MAT.concrete, "");
  for (let i = 0; i < 18; i++) {
    const t0 = (i / 18) * (half * 2) - half, t1 = t0 + (half * 2) / 18 - 0.04;
    const col = i % 2 ? STRIPE_R : STRIPE_W;
    g.box(x + t0, x + t1, y - half - 0.28, y - half + 0.08, z + 0.06, baseTop, col, MAT.concrete, "");
    g.box(x + t0, x + t1, y + half - 0.08, y + half + 0.28, z + 0.06, baseTop, col, MAT.concrete, "");
    g.box(x - half - 0.28, x - half + 0.08, y + t0, y + t1, z + 0.06, baseTop, col, MAT.concrete, "");
    g.box(x + half - 0.08, x + half + 0.28, y + t0, y + t1, z + 0.06, baseTop, col, MAT.concrete, "");
  }
  const mz = baseTop;
  g.box(x - half - 0.18, x + half + 0.18, y - half - 0.18, y + half + 0.18, mz, mz + 0.18, GOLD, MAT.metal, "z");
  for (const dx of [-5.4, -2.7, 0, 2.7, 5.4]) for (const dy of [-5.4, 5.4]) {
    g.lathe(x + dx, y + dy, mz + 0.18, [[0.26, 0], [0.22, 3.55], [0.34, 3.95]], 10, GOLD, MAT.metal);
  }
  for (const dy of [-2.7, 0, 2.7]) for (const dx of [-5.4, 5.4]) {
    g.lathe(x + dx, y + dy, mz + 0.18, [[0.24, 0], [0.2, 3.55], [0.32, 3.95]], 8, GOLD, MAT.metal);
  }
  g.box(x - 6.6, x + 6.6, y - 6.6, y + 6.6, mz + 4.05, mz + 4.38, [0.93, 0.9, 0.82], MAT.plaster, "z");
  g.box(x - 6.15, x + 6.15, y - 6.15, y + 6.15, mz + 4.38, mz + 4.68, GOLD, MAT.metal, "z");
  g.at(x, y, mz + 4.68, 0);
  g.box(-4.55, 4.55, -4.55, 4.55, 0, 0.95, GOLD_DEEP, MAT.metal, "");
  g.box(-4.9, 4.9, -4.9, 4.9, 0.95, 1.28, GOLD, MAT.metal, "");
  g.box(-3.35, 3.35, -3.35, 3.35, 1.28, 2.25, GOLD_DEEP, MAT.metal, "");
  g.box(-3.7, 3.7, -3.7, 3.7, 2.25, 2.58, GOLD, MAT.metal, "");
  g.box(-2.25, 2.25, -2.25, 2.25, 2.58, 3.35, GOLD_DEEP, MAT.metal, "");
  const roof = [[2.15, 0]];
  for (let i = 1; i <= 28; i++) {
    const t = (i / 28) * Math.PI * 0.54;
    roof.push([Math.max(0.1, Math.cos(t) * 2.15), Math.sin(t) * 2.45]);
  }
  g.lathe(0, 0, 3.35, roof, 48, GOLD_WARM, MAT.metal);
  for (const [kx, ky] of [[-5.7, -5.7], [5.7, -5.7], [-5.7, 5.7], [5.7, 5.7], [0, -6.05], [0, 6.05], [-6.05, 0], [6.05, 0]]) {
    kalasam(g, kx, ky, -0.42, 0.58);
  }
  kalasam(g, 0, 0, 5.75, 1.2);
  g.at();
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

function whiteShrine(g, x, y, z, yaw, scale = 1) {
  g.at(x, y, z, yaw);
  g.box(-8.4 * scale, 8.4 * scale, -7.2 * scale, 7.2 * scale, 0, 4.6 * scale, WHITE, MAT.plaster, "");
  g.box(-8.8 * scale, 8.8 * scale, -7.6 * scale, 7.6 * scale, 4.6 * scale, 5.05 * scale, CREAM, MAT.roof, "z");
  for (const px of [-5.4, -1.8, 1.8, 5.4]) {
    g.lathe(px * scale, -7.6 * scale, 0, [[0.22 * scale, 0], [0.18 * scale, 3.4 * scale]], 8, WHITE, MAT.plaster);
  }
  g.box(-6.4 * scale, 6.4 * scale, -8.4 * scale, -7.2 * scale, 3.4 * scale, 3.75 * scale, WHITE, MAT.roof, "z");
  g.at();
  whiteGopuram(g, x, y + 7.4 * scale, z, yaw, 6.8 * scale, 5.6 * scale, 9.2 * scale, 3, 5);
  g.at(x, y, z, yaw);
  g.lathe(0, -0.6 * scale, 5.05 * scale, [[2.6 * scale, 0], [2.85 * scale, 0.35 * scale], [1.55 * scale, 1.25 * scale], [0.16, 1.85 * scale]], 16, GOLD, MAT.metal);
  kalasam(g, 0, -0.6 * scale, 6.85 * scale, 0.9 * scale);
  g.at();
}

function gallery(g, x, y, yaw) {
  g.at(x, y, 0, yaw);
  g.box(-5.4, 5.4, -2.3, 2.3, 0, 0.16, STONE, MAT.concrete, "z");
  for (const px of [-4.4, -2.2, 0, 2.2, 4.4]) {
    g.lathe(px, -1.7, 0.16, [[0.15, 0], [0.13, 3.15]], 8, CREAM, MAT.plaster);
    g.lathe(px, 1.7, 0.16, [[0.15, 0], [0.13, 3.15]], 8, CREAM, MAT.plaster);
  }
  g.box(-5.55, 5.55, -2.4, 2.4, 3.3, 3.52, WHITE, MAT.roof, "z");
  g.at();
}

function mada(g, cx, cy, hw, hd) {
  // Four wide ceremonial streets outside the prakaram, leaving the courtyards clear.
  ribbon(g, [[cx - hw, cy - hd], [cx + hw, cy - hd]], 7.4, [0.78, 0.74, 0.64], 0.05);
  ribbon(g, [[cx + hw, cy - hd], [cx + hw, cy + hd]], 7.4, [0.78, 0.74, 0.64], 0.05);
  ribbon(g, [[cx + hw, cy + hd], [cx - hw, cy + hd]], 7.4, [0.78, 0.74, 0.64], 0.05);
  ribbon(g, [[cx - hw, cy + hd], [cx - hw, cy - hd]], 7.4, [0.78, 0.74, 0.64], 0.05);
  for (let i = 0; i < 24; i++) {
    const t = (i % 6) / 5;
    const side = Math.floor(i / 6);
    let x, y, yaw;
    if (side === 0) (x = cx - hw + 16 + t * (hw * 2 - 32)), (y = cy - hd - 11), (yaw = 0);
    else if (side === 1) (x = cx + hw + 11), (y = cy - hd + 14 + t * (hd * 2 - 28)), (yaw = 1.57);
    else if (side === 2) (x = cx + hw - 16 - t * (hw * 2 - 32)), (y = cy + hd + 11), (yaw = 0);
    else (x = cx - hw - 11), (y = cy + hd - 14 - t * (hd * 2 - 28)), (yaw = 1.57);
    gallery(g, x, y, yaw);
    lamp(g, x, y + (side === 0 ? 7 : side === 2 ? -7 : 0));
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
  temple: { center: [79.34758, 13.68326], zoom: 18.55, pitch: 48, bearing: -90 },
  ananda: { center: [79.34718, 13.6832], zoom: 19.35, pitch: 50, bearing: -96 },
  pushkarini: { center: [79.34791, 13.68455], zoom: 18.55, pitch: 44, bearing: 14 },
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
    mark("varahaswamy", "Sri Varahaswamy Temple", "శ్రీ వరాహస్వామి ఆలయం", 79.347633, 13.684899, "Varahaswamy temple on the north bank of Swami Pushkarini.", ["Varahaswamy", "Varaha Swamy Temple"], { center: [79.347633, 13.68478], zoom: 18.45, pitch: 60, bearing: 8 }),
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
  // Outer Sampangi prakaram sits on the east-west axis, with Mahadwaram in the east gateway.
  const east = mx + 1.2, west = anx - 16;
  const cx = (east + west) / 2, cy = (my + any) / 2;
  const hw = (east - west) / 2, hd = 36;
  prakaram(g, cx, cy, 0, hw, hd, 3.4, GRANITE);
  prakaram(g, (vxk + anx) / 2 + 1, cy, 0, (vxk - anx) / 2 + 4, 24, 3.1, WHITE);
  prakaram(g, anx + 2, any, 0, 14, 12, 2.8, CREAM, false);
  whiteGopuram(g, mx, my, 0, yawEW - Math.PI / 2, 12, 10, 15.2, 5, 7);
  whiteGopuram(g, vxk, vyk, 0, yawEW - Math.PI / 2, 8.4, 7.2, 12.2, 3, 7);
  vimana(g, anx, any, 0);
  dwajasthambam(g, dx, dy);
  baliPeetham(g, (dx + vxk) / 2, (dy + vyk) / 2);
  garudaMandapam(g, (vxk + bx) / 2, (vyk + by) / 2);
  g.at(bx, by, 0, yawEW);
  g.box(-1.7, 1.7, -0.4, 0.4, 0, 4.6, GOLD, MAT.metal, "");
  g.box(-2.2, 2.2, -0.6, 0.6, 4.6, 5.1, GOLD_WARM, MAT.metal, "");
  g.at();
  hall(g, tx - 8, ty - 18, 0, 18, 10, 4.6, CREAM);
  hall(g, tx - 6, ty + 16, 0, 12, 12, 4.2, WHITE);
  hall(g, anx - 4, any + 12, 0, 10, 12, 4.2, WHITE);
  const [pkx, pky] = toLocal(79.34791, 13.684552);
  // OSM way 1548291853: Swami Pushkarini is 121.5 m north–south by 57.2 m east–west.
  tank(g, pkx, pky, 0, 57.2, 121.5, true);
  const [vhx, vhy] = toLocal(79.347633, 13.684899);
  whiteShrine(g, vhx, vhy, 0, 0.05, 1.28);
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
  mada(g, cx, cy, hw + 16, hd + 14);
  // Walk the courtyards; collide with prakaram walls and the sanctum masses.
  add(cx, cy + hd, hw * 2 + 4, 2.6, 4);
  add(cx, cy - hd, hw * 2 + 4, 2.6, 4);
  add(cx - hw, cy, 2.6, hd * 2 + 4, 4);
  add(cx + hw, cy - hd * 0.62, 2.6, hd * 0.7, 4);
  add(cx + hw, cy + hd * 0.62, 2.6, hd * 0.7, 4);
  add(mx, my, 13, 11, 16);
  add(vxk, vyk, 10, 8, 11);
  add(anx, any, 12, 13, 18);
  add(pkx, pky, 72, 136, 6);
  add(vx, vy, 110, 80, 10);
  add(v2x, v2y, 110, 80, 10);
  add(apx, apy, 80, 50, 12);
  add(akx, aky, 40, 26, 10);
  add(sx0, sy0, 40, 28, 14);
  add(vhx, vhy, 22, 18, 10);

  for (const [x, y] of [[tx - 78, ty - 68], [tx + 78, ty - 68], [tx + 78, ty + 68], [tx - 78, ty + 68], [mx + 10, my - 8], [mx + 10, my + 8], [tx - 40, ty - 78], [tx + 40, ty - 78], [pkx - 30, pky + 18], [pkx + 30, pky + 18]]) lamp(g, x, y);
  for (const [x, y] of [[dx + 4, dy + 8], [dx + 4, dy - 8], [bx + 6, by + 8], [bx + 6, by - 8], [mx + 8, my + 6], [mx + 8, my - 6]]) deepam(g, x, y);

  const ghat = GHAT.filter(([x, y]) => Math.hypot(x - tx, y - ty) > 130 && Math.hypot(x - pkx, y - pky) > 82);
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
    if (Math.hypot(x - pkx, y - pky) < 78) continue;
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
