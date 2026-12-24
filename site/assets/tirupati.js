// Tirupati town and the Tirumala Seven Hills, modelled in the same local
// frame as the other destination scenes: x east, y north, metres from the
// temple. Heights are relative to the Tirupati plain so the satellite map
// stays at z = 0 in town and the hills rise above it.
import { Geo, MAT } from "./geo.js";

const MX = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
const MY = 110650;
const BASE = 156;

export const TIRUPATI = {
  id: "tirupati",
  name: "Tirupati & Tirumala",
  te: "తిరుపతి – తిరుమల",
  place: "Seshachalam hills and Tirupati town, Andhra Pradesh",
  origin: [79.3474, 13.6833],
  view: { center: [79.34755, 13.68315], zoom: 17.05, pitch: 62, bearing: -28 },
  aerial: { center: [79.372, 13.668], zoom: 14.15, pitch: 58, bearing: -22 },
  spawn: [79.34855, 13.68205],
  aliases: ["Tirupati", "Tirumala", "Tirupathi", "Tirumala Hills", "TTD", "Seven Hills", "Seshachalam", "Venkateswara", "Balaji"],
};

export function toLocal(lng, lat) {
  const o = TIRUPATI.origin;
  return [(lng - o[0]) * MX(o[1]), (lat - o[1]) * MY];
}
export function toLngLat(x, y) {
  const o = TIRUPATI.origin;
  return [o[0] + x / MX(o[1]), o[1] + y / MY];
}

const STONE = [0.78, 0.72, 0.62], SANDSTONE = [0.72, 0.58, 0.42], CREAM = [0.93, 0.88, 0.76];
const WHITE = [0.96, 0.94, 0.9], GOLD = [0.86, 0.68, 0.18], GOLD_DEEP = [0.72, 0.52, 0.12];
const GOPURAM = [0.9, 0.78, 0.52], GOPURAM_B = [0.82, 0.42, 0.32], GOPURAM_C = [0.55, 0.62, 0.7];
const WATER = [0.18, 0.42, 0.52], WATER_DEEP = [0.12, 0.32, 0.42], FOREST = [0.16, 0.38, 0.18];
const LEAF = [0.22, 0.46, 0.2], DARKLEAF = [0.12, 0.3, 0.14], ROCK = [0.48, 0.44, 0.38];
const ROAD = [0.28, 0.28, 0.3], PATH = [0.62, 0.56, 0.46], LAMP = [1, 0.86, 0.55];
const PINK = [0.86, 0.62, 0.58], TEAL = [0.22, 0.42, 0.4];

const PEAKS = [
  { name: "Venkatadri", x: 40, y: 80, h: 1040, r: 780 },
  { name: "Seshadri", x: -620, y: 420, h: 1120, r: 700 },
  { name: "Neeladri", x: 780, y: 260, h: 1080, r: 640 },
  { name: "Garudadri", x: -280, y: -540, h: 1060, r: 620 },
  { name: "Anjanadri", x: 520, y: -480, h: 1050, r: 600 },
  { name: "Vrishabhadri", x: -980, y: -80, h: 1140, r: 700 },
  { name: "Narayanadri", x: 180, y: 860, h: 1110, r: 660 },
];

function gauss(x, y, cx, cy, r) {
  const d = Math.hypot(x - cx, y - cy) / r;
  return Math.exp(-d * d);
}

/** Absolute metres above sea level. */
export function elevation(x, y) {
  const town = gauss(x, y, 7760, -6040, 4200);
  const plateau = gauss(x, y, 0, 40, 1450);
  let h = 168 + town * 18;
  h += plateau * 690;
  for (const p of PEAKS) h += gauss(x, y, p.x, p.y, p.r) * (p.h - 820) * 0.55;
  // Steep scarp from Alipiri up to the plateau.
  const along = (x - 5600) * 0.42 + (y + 3680) * 0.9;
  const scarp = 1 / (1 + Math.exp(along / 380));
  h = h * (0.28 + 0.72 * scarp) + 168 * (1 - scarp) * 0.35;
  const ridge = gauss(x, y, 2400, -1600, 2600);
  h += ridge * 210 * scarp;
  return Math.max(150, h);
}

export function groundZ(x, y) {
  // Keep the hills clearly raised, but low enough for the map camera to see
  // the temple, roads and town instead of looking up at the underside.
  return Math.max(0, (elevation(x, y) - BASE) * 0.34);
}

function forestColor(x, y, z, slope) {
  if (z < 8) return [0.46, 0.5, 0.34];
  if (slope > 0.7) return [0.56, 0.5, 0.4];
  const n = 0.5 + 0.5 * Math.sin(x * 0.011 + y * 0.017);
  return [
    0.2 + n * 0.1,
    0.4 + n * 0.14,
    0.18 + n * 0.06,
  ];
}

function terrain(g) {
  g.at();
  const x0 = -2800, x1 = 9800, y0 = -8200, y1 = 2600;
  const nx = 78, ny = 72;
  const dx = (x1 - x0) / nx, dy = (y1 - y0) / ny;
  const zAt = [];
  for (let j = 0; j <= ny; j++) {
    zAt[j] = [];
    for (let i = 0; i <= nx; i++) zAt[j][i] = groundZ(x0 + i * dx, y0 + j * dy);
  }
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const xa = x0 + i * dx, ya = y0 + j * dy, xb = xa + dx, yb = ya + dy;
      const za = zAt[j][i], zb = zAt[j][i + 1], zc = zAt[j + 1][i + 1], zd = zAt[j + 1][i];
      if (Math.max(za, zb, zc, zd) < 7) continue;
      const slope = Math.hypot(zb - za, zd - za) / Math.max(dx, 1);
      const col = forestColor((xa + xb) / 2, (ya + yb) / 2, (za + zc) / 2, slope);
      const n1 = normal(xa, ya, za, xb, ya, zb, xb, yb, zc);
      const n2 = normal(xa, ya, za, xb, yb, zc, xa, yb, zd);
      tri(g, [xa, ya, za], [xb, ya, zb], [xb, yb, zc], n1, col);
      tri(g, [xa, ya, za], [xb, yb, zc], [xa, yb, zd], n2, col);
    }
  }
}

function normal(ax, ay, az, bx, by, bz, cx, cy, cz) {
  const ux = bx - ax, uy = by - ay, uz = bz - az;
  const vx = cx - ax, vy = cy - ay, vz = cz - az;
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz) || 1;
  if (nz < 0) (nx = -nx), (ny = -ny), (nz = -nz);
  return [nx / l, ny / l, nz / l];
}
function tri(g, a, b, c, n, col) {
  const s = g.v(...a, ...n, col, MAT.matte);
  g.v(...b, ...n, col, MAT.matte);
  g.v(...c, ...n, col, MAT.matte);
  g.i.push(s, s + 1, s + 2);
}

function tree(g, x, y, h = 8) {
  const z = groundZ(x, y);
  g.at();
  g.lathe(x, y, z, [[0.22, 0], [0.13, h * 0.4]], 5, [0.34, 0.24, 0.16], 0);
  g.lathe(x, y, z + h * 0.28, [[h * 0.28, 0], [h * 0.36, h * 0.22], [h * 0.2, h * 0.5], [0.05, h * 0.62]], 7, h > 9 ? DARKLEAF : LEAF, 0);
}

function lamp(g, x, y, z) {
  g.at();
  g.lathe(x, y, z, [[0.08, 0], [0.06, 4.4]], 6, [0.35, 0.34, 0.32], MAT.metal);
  g.lathe(x, y, z + 4.4, [[0.18, 0], [0.22, 0.18], [0.08, 0.32]], 8, LAMP, MAT.lamp);
}

function ribbon(g, pts, width, col, lift = 0.6) {
  g.at();
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = (-(y1 - y0) / len) * width * 0.5, ny = ((x1 - x0) / len) * width * 0.5;
    const z0 = groundZ(x0, y0) + lift, z1 = groundZ(x1, y1) + lift;
    g.quad([x0 - nx, y0 - ny, z0], [x0 + nx, y0 + ny, z0], [x1 + nx, y1 + ny, z1], [x1 - nx, y1 - ny, z1], [0, 0, 1], col, MAT.tar);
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
      const z = groundZ(ax, ay) + 0.18 + (k % 2) * 0.04;
      g.quad([ax - nx, ay - ny, z], [ax + nx, ay + ny, z], [bx + nx, by + ny, z], [bx - nx, by - ny, z], [0, 0, 1], PATH, MAT.concrete);
    }
  }
}

/** Winding Tirumala Ghat Road from Alipiri up to the temple plateau. */
export const GHAT = [
  [5680, -3720], [5420, -3480], [5180, -3560], [4920, -3320], [4680, -3380],
  [4440, -3120], [4180, -3180], [3960, -2920], [3720, -2980], [3480, -2720],
  [3220, -2780], [2980, -2500], [2740, -2560], [2500, -2280], [2260, -2140],
  [1980, -1980], [1720, -1760], [1480, -1520], [1220, -1280], [980, -1040],
  [760, -820], [540, -620], [340, -420], [180, -240], [60, -80], [0, 20],
];

/** Steeper Alipiri Mettu footpath. */
export const METTU = [
  [5620, -3660], [5280, -3380], [4920, -3080], [4540, -2760], [4120, -2420],
  [3680, -2060], [3220, -1680], [2740, -1280], [2260, -900], [1760, -540],
  [1260, -240], [760, -40], [280, 40], [40, 20],
];

function gopuram(g, x, y, z, yaw, scale = 1) {
  g.at(x, y, z, yaw);
  const w0 = 13.2 * scale, d0 = 8.1 * scale;
  g.box(-w0, w0, -d0, d0, 0, 8.6 * scale, SANDSTONE, MAT.plaster, "");
  g.box(-3.1 * scale, 3.1 * scale, d0 - 0.2, d0 + 0.15, 0, 5.6 * scale, [0.18, 0.12, 0.1], MAT.matte, "");
  let w = w0 * 0.92, d = d0 * 0.92, zz = 8.6 * scale;
  const paints = [GOPURAM, CREAM, GOPURAM_B, GOPURAM_C, GOPURAM, CREAM, GOLD];
  for (let t = 0; t < 7; t++) {
    const h = (2.7 - t * 0.13) * scale;
    g.box(-w, w, -d, d, zz, zz + h * 0.78, paints[t], MAT.plaster, "");
    g.box(-w - 0.28 * scale, w + 0.28 * scale, -d - 0.28 * scale, d + 0.28 * scale, zz + h * 0.78, zz + h, CREAM, MAT.plaster, "");
    const niches = 5 - Math.min(2, t);
    for (let i = 0; i < niches; i++) {
      const s = ((i + 0.5) / niches - 0.5) * 1.55 * w;
      g.lathe(s, d + 0.08, zz + 0.25 * scale, [[0.28 * scale, 0], [0.34 * scale, 0.35 * scale], [0.16 * scale, 0.85 * scale], [0.02, 1.15 * scale]], 6, paints[(t + i) % 5], MAT.plaster);
    }
    zz += h;
    w *= 0.86;
    d *= 0.86;
  }
  g.lathe(0, 0, zz, [[w * 1.05, 0], [w * 1.15, 0.45 * scale], [w * 0.7, 1.05 * scale], [0.2, 1.35 * scale]], 14, GOLD, MAT.metal);
  for (const k of [-0.55, 0, 0.55]) g.lathe(k * w, 0, zz + 1.28 * scale, [[0.16 * scale, 0], [0.22 * scale, 0.18 * scale], [0.08 * scale, 0.55 * scale], [0.02, 0.95 * scale]], 8, GOLD, MAT.metal);
  g.at();
}

function vimana(g, x, y, z) {
  g.at(x, y, z, 0);
  g.box(-11.2, 11.2, -11.2, 11.2, 0, 7.4, SANDSTONE, MAT.plaster, "");
  g.box(-9.6, 9.6, -9.6, 9.6, 7.4, 10.2, GOLD_DEEP, MAT.metal, "");
  g.lathe(0, 0, 10.2, [[9.2, 0], [9.8, 1.4], [8.8, 3.2], [6.2, 5.4], [3.1, 7.1], [0.8, 8.0]], 22, GOLD, MAT.metal, 0.04);
  g.lathe(0, 0, 18.2, [[0.7, 0], [1.05, 0.45], [0.5, 1.15], [0.7, 1.55], [0.14, 3.1]], 12, GOLD, MAT.metal);
  g.at();
}

function prakaram(g, x, y, z, hw, hd, h, col) {
  g.at();
  const t = 1.35;
  g.box(x - hw, x + hw, y + hd - t, y + hd, z, z + h, col, MAT.plaster, "");
  g.box(x - hw, x + hw, y - hd, y - hd + t, z, z + h, col, MAT.plaster, "");
  g.box(x - hw, x - hw + t, y - hd, y + hd, z, z + h, col, MAT.plaster, "");
  g.box(x + hw - t, x + hw, y - hd, y + hd, z, z + h, col, MAT.plaster, "");
  g.box(x - hw - 0.2, x + hw + 0.2, y + hd - t - 0.15, y + hd + 0.2, z + h, z + h + 0.35, CREAM, MAT.plaster, "");
}

function tank(g, x, y, z, w, d) {
  g.at();
  const stepsN = 7;
  for (let i = 0; i < stepsN; i++) {
    const k = i * 0.85;
    g.box(x - w / 2 - 3.2 + k, x + w / 2 + 3.2 - k, y - d / 2 - 3.2 + k, y + d / 2 + 3.2 - k, z - i * 0.28, z - i * 0.28 + 0.26, i % 2 ? STONE : CREAM, MAT.concrete, "Z");
  }
  g.box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, z - 2.1, z - 1.55, WATER_DEEP, MAT.gloss, "z");
  g.quad([x - w / 2, y - d / 2, z - 1.52], [x + w / 2, y - d / 2, z - 1.52], [x + w / 2, y + d / 2, z - 1.52], [x - w / 2, y + d / 2, z - 1.52], [0, 0, 1], WATER, MAT.gloss);
  g.box(x - 4.2, x + 4.2, y - 4.2, y + 4.2, z - 1.5, z + 2.4, CREAM, MAT.plaster, "");
  g.lathe(x, y, z + 2.4, [[3.4, 0], [3.6, 0.4], [2.2, 1.3], [0.2, 1.8]], 12, GOLD, MAT.metal);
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

function mada(g, z) {
  const loop = [
    [-78, -70], [78, -70], [78, 70], [-78, 70], [-78, -70],
  ];
  ribbon(g, loop, 9.5, [0.55, 0.5, 0.42], 0.35);
  for (let i = 0; i < 18; i++) {
    const t = i / 18;
    const side = i % 4;
    let x, y;
    if (side === 0) (x = -70 + t * 140), (y = -78);
    else if (side === 1) (x = 78), (y = -70 + t * 140);
    else if (side === 2) (x = 70 - t * 140), (y = 78);
    else (x = -78), (y = 70 - t * 140);
    hall(g, x, y, z, 11, 8, 5.4, i % 3 ? CREAM : WHITE, side * 1.57);
    lamp(g, x * 0.92, y * 0.92, z);
  }
}

function station(g, x, y, z) {
  hall(g, x, y, z, 62, 18, 8.5, [0.86, 0.8, 0.7], 0.08);
  g.at(x, y, z, 0.08);
  g.box(-34, 34, 10, 16, 0, 1.1, [0.55, 0.55, 0.52], MAT.concrete, "");
  g.box(-28, 28, -1.2, 1.2, 8.5, 10.2, TEAL, MAT.plaster, "");
  g.at();
}

function sapthagiriGate(g, x, y, z) {
  g.at(x, y, z, 0.55);
  g.box(-16, -11, -3.2, 3.2, 0, 11, CREAM, MAT.plaster, "");
  g.box(11, 16, -3.2, 3.2, 0, 11, CREAM, MAT.plaster, "");
  g.box(-16.5, 16.5, -2.4, 2.4, 10.2, 12.4, GOPURAM, MAT.plaster, "");
  g.lathe(-13.5, 0, 12.4, [[1.3, 0], [1.4, 0.5], [0.2, 1.6]], 10, GOLD, MAT.metal);
  g.lathe(13.5, 0, 12.4, [[1.3, 0], [1.4, 0.5], [0.2, 1.6]], 10, GOLD, MAT.metal);
  g.box(-8, 8, 2.5, 2.9, 10.6, 11.8, GOLD, MAT.metal, "");
  g.at();
}

function falls(g, x, y) {
  const zTop = groundZ(x - 40, y + 80) + 8;
  const zBot = groundZ(x, y);
  g.at();
  g.quad([x - 46, y + 78, zTop], [x - 34, y + 82, zTop], [x - 8, y + 10, zBot + 1.2], [x - 18, y + 6, zBot + 1.2], [0.4, 0.2, 0.4], [0.55, 0.72, 0.78], MAT.gloss);
  g.quad([x - 18, y + 6, zBot + 1.2], [x - 8, y + 10, zBot + 1.2], [x + 10, y - 8, zBot + 0.2], [x - 2, y - 12, zBot + 0.2], [0, 0, 1], WATER, MAT.gloss);
}

function mark(id, name, te, lng, lat, note, aliases = []) {
  return { id, name, te, group: "Tirupati & Tirumala", note, at: [lng, lat], region: "tirupati", aliases };
}

export function tirupatiMarks() {
  return [
    mark("tirupati", "Tirupati & Tirumala", "తిరుపతి – తిరుమల", 79.3474, 13.6833, "Featured Andhra Pradesh destination: Tirumala temple on the Seven Hills and Tirupati town below.", TIRUPATI.aliases),
    mark("tirumala-temple", "Sri Venkateswara Swamy Temple", "శ్రీ వేంకటేశ్వర స్వామి ఆలయం", 79.3474, 13.6833, "Tirumala temple with the Rajagopuram, concentric prakaram walls and the gilded Ananda Nilayam vimana.", ["Balaji Temple", "Tirumala Temple", "Venkateswara Temple", "Ananda Nilayam"]),
    mark("ananda-nilayam", "Ananda Nilayam", "ఆనంద నిలయం", 79.34738, 13.68342, "Gilded vimana over the sanctum of Sri Venkateswara.", ["Gold Vimana", "Ananda Nilayam Vimana"]),
    mark("pushkarini", "Swami Pushkarini", "స్వామి పుష్కరిణి", 79.34755, 13.68455, "Sacred tank with stepped ghats north of the Tirumala temple.", ["Swami Pushkarini tank", "Pushkarini"]),
    mark("vaikuntam", "Vaikuntam Queue Complex", "వైకుంఠం క్యూ కాంప్లెక్స్", 79.3487, 13.68215, "Covered queue complex for darshan at Tirumala.", ["Vaikuntam", "Queue Complex", "VQC"]),
    mark("mada", "Tirumala Mada Streets", "మాడ వీధులు", 79.3474, 13.6833, "North, South, East and West Mada Streets around the temple.", ["Mada Streets", "North Mada Street"]),
    mark("ghat-road", "Tirumala Ghat Road", "తిరుమల ఘాట్ రోడ్", 79.372, 13.662, "Winding hill road from Alipiri to Tirumala.", ["Ghat Road", "Tirumala Road"]),
    mark("mettu", "Alipiri Mettu", "అలిపిరి మెట్టు", 79.378, 13.658, "Stepped footpath climbing from Alipiri to Tirumala.", ["Mettu", "Footpath", "Alipiri steps", "Srivari Mettu"]),
    mark("alipiri", "Alipiri Sapthagiri Gate", "అలిపిరి సప్తగిరి గేట్", 79.3998, 13.6504, "Gateway at the foot of the Tirumala hills.", ["Alipiri", "Sapthagiri Gate", "Alipiri Gate"]),
    mark("kapila", "Kapila Theertham", "కపిల తీర్థం", 79.4206, 13.6517, "Waterfall and temple at the foothills north of Tirupati.", ["Kapila Theertham", "Kapila Teertham"]),
    mark("govindaraja", "Sri Govindaraja Swamy Temple", "శ్రీ గోవిందరాజ స్వామి ఆలయం", 79.4165, 13.6300, "Historic temple in Tirupati town.", ["Govindaraja Temple", "Govindaraja Swamy"]),
    mark("padmavathi", "Sri Padmavathi Ammavari Temple", "శ్రీ పద్మావతి అమ్మవారి ఆలయం", 79.4478, 13.6073, "Padmavathi temple at Tiruchanur.", ["Padmavathi Temple", "Tiruchanur", "Alamelu Manga"]),
    mark("tirupati-station", "Tirupati Railway Station", "తిరుపతి రైల్వే స్టేషన్", 79.4193, 13.6284, "Main railway station of Tirupati.", ["Tirupati Station", "TPTY"]),
    mark("seven-hills", "Tirumala Seven Hills", "తిరుమల ఏడు కొండలు", 79.3474, 13.686, "Seshachalam ridges: Seshadri, Neeladri, Garudadri, Anjanadri, Vrishabhadri, Narayanadri and Venkatadri.", ["Seven Hills", "Saptagiri", "Edu Kondalu"]),
  ];
}

export function buildTirupati() {
  const g = new Geo(180000);
  const solids = [];
  const add = (x, y, w, d, h) => solids.push({ x, y, w, d, h });
  terrain(g);

  const tz = groundZ(0, 0);
  prakaram(g, 0, 0, tz, 62, 54, 7.2, SANDSTONE);
  prakaram(g, 0, 0, tz, 46, 40, 6.4, STONE);
  prakaram(g, 0, 0, tz, 30, 26, 5.6, CREAM);
  gopuram(g, 0, -56, tz, 0, 1.05);
  gopuram(g, 0, 56, tz, Math.PI, 0.72);
  gopuram(g, 64, 0, tz, -Math.PI / 2, 0.68);
  gopuram(g, -64, 0, tz, Math.PI / 2, 0.68);
  vimana(g, 0, 2, tz);
  hall(g, 0, -22, tz, 22, 16, 5.2, CREAM);
  hall(g, 18, 8, tz, 14, 18, 4.8, WHITE);
  hall(g, -18, 8, tz, 14, 18, 4.8, WHITE);
  tank(g, 4, 128, tz, 78, 52);
  hall(g, 92, -78, tz, 86, 34, 9.5, [0.88, 0.84, 0.76], 0.12);
  hall(g, 92, -118, tz, 70, 22, 7.2, WHITE, 0.12);
  mada(g, tz + 0.05);
  add(0, 0, 130, 118, 18);
  add(4, 128, 90, 64, 4);
  add(92, -90, 96, 70, 10);

  for (const [x, y] of [[-40, -90], [40, -90], [-90, 20], [90, 30], [20, 90], [-30, 150], [50, 150]]) lamp(g, x, y, tz);

  ribbon(g, GHAT, 11.5, [0.22, 0.22, 0.24], 1.4);
  steps(g, METTU);
  for (let i = 0; i < GHAT.length; i += 2) lamp(g, GHAT[i][0] + 6, GHAT[i][1], groundZ(GHAT[i][0], GHAT[i][1]));

  const [ax, ay] = toLocal(79.3998, 13.6504);
  sapthagiriGate(g, ax, ay, groundZ(ax, ay));
  add(ax, ay, 36, 12, 12);

  const [kx, ky] = toLocal(79.4206, 13.6517);
  falls(g, kx, ky);
  smallTemple(g, kx + 18, ky - 16, groundZ(kx + 18, ky - 16), 0.2, 0.85);
  add(kx + 18, ky - 16, 22, 20, 10);

  const [gx, gy] = toLocal(79.4165, 13.63);
  smallTemple(g, gx, gy, groundZ(gx, gy), 0.05, 1.15);
  prakaram(g, gx, gy, groundZ(gx, gy), 28, 24, 5.2, SANDSTONE);
  add(gx, gy, 60, 52, 14);

  const [px, py] = toLocal(79.4478, 13.6073);
  smallTemple(g, px, py, groundZ(px, py), -0.1, 1.05);
  prakaram(g, px, py, groundZ(px, py), 26, 22, 5, PINK);
  add(px, py, 56, 48, 12);

  const [sx, sy] = toLocal(79.4193, 13.6284);
  station(g, sx, sy, groundZ(sx, sy));
  add(sx, sy, 68, 28, 10);

  // Town blocks so Tirupati reads as a city around the station, not empty ground.
  const town = [
    [79.414, 13.631, 18, 14], [79.417, 13.633, 22, 12], [79.422, 13.631, 16, 16],
    [79.415, 13.626, 20, 12], [79.423, 13.626, 18, 14], [79.412, 13.629, 14, 18],
    [79.426, 13.629, 16, 12], [79.418, 13.624, 24, 10], [79.41, 13.633, 12, 12],
  ];
  for (const [lng, lat, w, d] of town) {
    const [x, y] = toLocal(lng, lat);
    hall(g, x, y, groundZ(x, y), w, d, 7 + (w % 5), CREAM, 0.1);
  }

  let seed = 17;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 280; i++) {
    const x = -2400 + rnd() * 6200, y = -5200 + rnd() * 6800;
    const z = groundZ(x, y);
    if (z < 40 || z > 760) continue;
    if (Math.hypot(x, y) < 180) continue;
    tree(g, x, y, 6.5 + rnd() * 5);
  }

  return { geo: g, solids, meta: TIRUPATI, marks: tirupatiMarks() };
}

export function tirupatiGround(lng, lat) {
  const [x, y] = toLocal(lng, lat);
  return groundZ(x, y);
}
