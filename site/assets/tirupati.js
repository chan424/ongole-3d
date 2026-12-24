// Tirupati town and Tirumala, modelled on the satellite map.
// Local frame: x east, y north, metres from the temple. The hills stay the
// real satellite photo; only the temple, roads, trees and town landmarks are drawn.
import { Geo, MAT } from "./geo.js";

const MX = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
const MY = 110650;

export const TIRUPATI = {
  id: "tirupati",
  name: "Tirupati & Tirumala",
  te: "తిరుపతి – తిరుమల",
  place: "Seshachalam hills and Tirupati town, Andhra Pradesh",
  origin: [79.3474, 13.6833],
  view: { center: [79.3477, 13.6832], zoom: 16.55, pitch: 58, bearing: -22 },
  temple: { center: [79.34758, 13.68362], zoom: 17.72, pitch: 34, bearing: -22 },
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

const STONE = [0.86, 0.78, 0.62], SANDSTONE = [0.9, 0.74, 0.52], CREAM = [0.97, 0.92, 0.8];
const WHITE = [0.98, 0.96, 0.9], GOLD = [1, 0.84, 0.28], GOLD_DEEP = [0.92, 0.68, 0.16];
const GOPURAM = [0.96, 0.84, 0.52], GOPURAM_B = [0.9, 0.46, 0.3], GOPURAM_C = [0.38, 0.62, 0.66];
const WATER = [0.08, 0.58, 0.86], WATER_DEEP = [0.05, 0.4, 0.68], LEAF = [0.2, 0.48, 0.18];
const DARKLEAF = [0.1, 0.32, 0.12], ROAD = [0.42, 0.4, 0.38], PATH = [0.74, 0.66, 0.5];
const LAMP = [1, 0.86, 0.5], PINK = [0.86, 0.62, 0.58], TEAL = [0.22, 0.42, 0.4];
const COURT = [0.96, 0.91, 0.8];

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
  g.lathe(x, y, z, [[0.22 * scale, 0], [0.34 * scale, 0.22 * scale], [0.16 * scale, 0.55 * scale], [0.28 * scale, 0.78 * scale], [0.04, 1.35 * scale]], 10, GOLD, MAT.metal);
}

function gopuram(g, x, y, z, yaw, scale = 1) {
  g.at(x, y, z, yaw);
  const w0 = 17.6 * scale, d0 = 10.4 * scale;
  g.box(-w0, w0, -d0, d0, 0, 11.2 * scale, SANDSTONE, MAT.plaster, "");
  g.box(-w0 - 0.4 * scale, w0 + 0.4 * scale, -d0 - 0.25, d0 + 0.25, 10.8 * scale, 11.6 * scale, CREAM, MAT.plaster, "");
  g.box(-3.8 * scale, 3.8 * scale, d0 - 0.25, d0 + 0.22, 0, 7.1 * scale, [0.14, 0.09, 0.07], MAT.matte, "");
  g.box(-4.3 * scale, 4.3 * scale, d0 + 0.05, d0 + 0.28, 7.1 * scale, 7.7 * scale, GOLD, MAT.metal, "");
  let w = w0 * 0.94, d = d0 * 0.94, zz = 11.6 * scale;
  const paints = [GOPURAM, CREAM, GOPURAM_B, GOPURAM_C, GOPURAM, CREAM, GOPURAM_B, GOLD, CREAM];
  for (let t = 0; t < 9; t++) {
    const h = (3.35 - t * 0.15) * scale;
    g.box(-w, w, -d, d, zz, zz + h * 0.76, paints[t], MAT.plaster, "");
    g.box(-w - 0.32 * scale, w + 0.32 * scale, -d - 0.32 * scale, d + 0.32 * scale, zz + h * 0.76, zz + h, CREAM, MAT.plaster, "");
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

function vimana(g, x, y, z) {
  g.at(x, y, z, 0);
  g.box(-13.6, 13.6, -13.6, 13.6, 0, 9.4, SANDSTONE, MAT.plaster, "");
  g.box(-14.1, 14.1, -14.1, 14.1, 9.1, 9.8, CREAM, MAT.plaster, "");
  g.box(-11.6, 11.6, -11.6, 11.6, 9.8, 14.6, GOLD_DEEP, MAT.metal, "");
  g.lathe(0, 0, 14.6, [[11.6, 0], [12.6, 1.8], [11.5, 4.1], [8.4, 7.1], [4.4, 9.6], [1.2, 10.8]], 28, GOLD, MAT.metal, 0.03);
  kalasam(g, 0, 0, 25.2, 2.5);
  g.at();
}

function prakaram(g, x, y, z, hw, hd, h, col) {
  g.at();
  const t = 1.55;
  g.box(x - hw, x + hw, y + hd - t, y + hd, z, z + h, col, MAT.plaster, "");
  g.box(x - hw, x + hw, y - hd, y - hd + t, z, z + h, col, MAT.plaster, "");
  g.box(x - hw, x - hw + t, y - hd, y + hd, z, z + h, col, MAT.plaster, "");
  g.box(x + hw - t, x + hw, y - hd, y + hd, z, z + h, col, MAT.plaster, "");
  g.box(x - hw - 0.25, x + hw + 0.25, y + hd - t - 0.2, y + hd + 0.25, z + h, z + h + 0.42, CREAM, MAT.plaster, "");
  g.box(x - hw - 0.25, x + hw + 0.25, y - hd - 0.25, y - hd + t + 0.2, z + h, z + h + 0.42, CREAM, MAT.plaster, "");
  g.box(x - hw - 0.25, x - hw + t + 0.2, y - hd, y + hd, z + h, z + h + 0.42, CREAM, MAT.plaster, "");
  g.box(x + hw - t - 0.2, x + hw + 0.25, y - hd, y + hd, z + h, z + h + 0.42, CREAM, MAT.plaster, "");
}

function tank(g, x, y, z, w, d) {
  g.at();
  const stepsN = 7;
  for (let i = 0; i < stepsN; i++) {
    const outer = 8.4 - i * 1.05;
    const inner = outer - 1.05;
    const top = z + 0.34 + (stepsN - i) * 0.28;
    const col = i % 2 ? CREAM : STONE;
    const x0 = x - w / 2 - outer, x1 = x + w / 2 + outer;
    const y0 = y - d / 2 - outer, y1 = y + d / 2 + outer;
    const ix0 = x - w / 2 - inner, ix1 = x + w / 2 + inner;
    const iy0 = y - d / 2 - inner, iy1 = y + d / 2 + inner;
    g.box(x0, x1, y1 - (outer - inner), y1, z, top, col, MAT.concrete, "");
    g.box(x0, x1, y0, y0 + (outer - inner), z, top, col, MAT.concrete, "");
    g.box(x0, x0 + (outer - inner), iy0, iy1, z, top, col, MAT.concrete, "");
    g.box(x1 - (outer - inner), x1, iy0, iy1, z, top, col, MAT.concrete, "");
  }
  g.box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, z + 0.08, z + 0.22, WATER_DEEP, MAT.gloss, "Z");
  g.quad([x - w / 2, y - d / 2, z + 0.26], [x + w / 2, y - d / 2, z + 0.26], [x + w / 2, y + d / 2, z + 0.26], [x - w / 2, y + d / 2, z + 0.26], [0, 0, 1], WATER, MAT.gloss);
  g.box(x - 4.6, x + 4.6, y - 4.6, y + 4.6, z + 0.26, z + 3.1, CREAM, MAT.plaster, "");
  g.lathe(x, y, z + 3.1, [[3.8, 0], [4.1, 0.45], [2.4, 1.45], [0.2, 2.05]], 14, GOLD, MAT.metal);
  kalasam(g, x, y, z + 5.1, 1.2);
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

function mada(g) {
  const loop = [
    [-96, -88], [96, -88], [96, 88], [-96, 88], [-96, -88],
  ];
  ribbon(g, loop, 6.4, [0.78, 0.7, 0.54], 0.22);
  for (let i = 0; i < 20; i++) {
    const t = (i % 5) / 5;
    const side = Math.floor(i / 5);
    let x, y;
    if (side === 0) (x = -80 + t * 160), (y = -104);
    else if (side === 1) (x = 104), (y = -80 + t * 160);
    else if (side === 2) (x = 80 - t * 160), (y = 104);
    else (x = -104), (y = 80 - t * 160);
    hall(g, x, y, 0, 11, 8, 5.4, i % 3 ? CREAM : WHITE, side * 1.57);
    lamp(g, x * 0.9, y * 0.9);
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
  kalasam(g, -13.5, 0, 12.4, 1.3);
  kalasam(g, 13.5, 0, 12.4, 1.3);
  g.box(-8, 8, 2.5, 2.9, 10.6, 11.8, GOLD, MAT.metal, "");
  g.at();
}

function falls(g, x, y) {
  g.at();
  g.quad([x - 46, y + 78, 10], [x - 34, y + 82, 10], [x - 8, y + 10, 1.4], [x - 18, y + 6, 1.4], [0.4, 0.2, 0.4], [0.55, 0.72, 0.78], MAT.gloss);
  g.quad([x - 18, y + 6, 1.4], [x - 8, y + 10, 1.4], [x + 10, y - 8, 0.3], [x - 2, y - 12, 0.3], [0, 0, 1], WATER, MAT.gloss);
}

function mark(id, name, te, lng, lat, note, aliases = []) {
  return { id, name, te, group: "Tirupati & Tirumala", note, at: [lng, lat], region: "tirupati", aliases };
}

export function tirupatiMarks() {
  return [
    mark("tirupati", "Tirupati & Tirumala", "తిరుపతి – తిరుమల", 79.3474, 13.6816, "Featured Andhra Pradesh destination: Tirumala temple on the Seven Hills and Tirupati town below.", TIRUPATI.aliases),
    mark("tirumala-temple", "Sri Venkateswara Swamy Temple", "శ్రీ వేంకటేశ్వర స్వామి ఆలయం", 79.34815, 13.68255, "Tirumala temple with the Rajagopuram, concentric prakaram walls and the gilded Ananda Nilayam vimana.", ["Balaji Temple", "Tirumala Temple", "Venkateswara Temple", "Ananda Nilayam"]),
    mark("ananda-nilayam", "Ananda Nilayam", "ఆనంద నిలయం", 79.34685, 13.68372, "Gilded vimana over the sanctum of Sri Venkateswara.", ["Gold Vimana", "Ananda Nilayam Vimana"]),
    mark("pushkarini", "Swami Pushkarini", "స్వామి పుష్కరిణి", 79.34805, 13.68485, "Sacred tank with stepped ghats north of the Tirumala temple.", ["Swami Pushkarini tank", "Pushkarini"]),
    mark("vaikuntam", "Vaikuntam Queue Complex", "వైకుంఠం క్యూ కాంప్లెక్స్", 79.3487, 13.68215, "Covered queue complex for darshan at Tirumala.", ["Vaikuntam", "Queue Complex", "VQC"]),
    mark("mada", "Tirumala Mada Streets", "మాడ వీధులు", 79.34635, 13.68235, "North, South, East and West Mada Streets around the temple.", ["Mada Streets", "North Mada Street"]),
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
  const g = new Geo(120000);
  const solids = [];
  const add = (x, y, w, d, h) => solids.push({ x, y, w, d, h });

  g.at();
  g.box(-70, 70, -62, 62, 0.04, 0.18, COURT, MAT.concrete, "z");
  prakaram(g, 0, 0, 0, 68, 58, 7.4, CREAM);
  prakaram(g, 0, 0, 0, 50, 43, 6.4, WHITE);
  prakaram(g, 0, 0, 0, 32, 27, 5.4, [0.98, 0.94, 0.84]);
  gopuram(g, 76, 0, 0, -Math.PI / 2, 1.72);
  gopuram(g, 0, -64, 0, 0, 0.95);
  gopuram(g, 0, 64, 0, Math.PI, 0.86);
  gopuram(g, -74, 0, 0, Math.PI / 2, 0.86);
  vimana(g, -6, 0, 0);
  hall(g, 10, -26, 0, 24, 16, 5.4, CREAM);
  hall(g, 22, 10, 0, 14, 18, 4.8, WHITE);
  hall(g, -24, 10, 0, 14, 18, 4.8, WHITE);
  tank(g, 10, 142, 0, 104, 68);
  hall(g, 118, -96, 0, 64, 24, 8.2, CREAM, 0.12);
  hall(g, 118, -128, 0, 52, 16, 6.4, WHITE, 0.12);
  mada(g);
  add(0, 0, 148, 128, 22);
  add(6, 132, 96, 68, 4);
  add(108, -100, 96, 70, 10);

  for (const [x, y] of [[-78, -68], [78, -68], [78, 68], [-78, 68], [86, -8], [86, 8], [-40, -78], [40, -78], [20, 78], [-20, 150], [40, 150]]) lamp(g, x, y);

  ribbon(g, GHAT, 10.5, ROAD, 0.32);
  steps(g, METTU);
  for (let i = 0; i < GHAT.length; i += 2) lamp(g, GHAT[i][0] + 7, GHAT[i][1] + 4);

  const [ax, ay] = toLocal(79.3998, 13.6504);
  sapthagiriGate(g, ax, ay, 0);
  add(ax, ay, 36, 12, 12);

  const [kx, ky] = toLocal(79.4206, 13.6517);
  falls(g, kx, ky);
  smallTemple(g, kx + 18, ky - 16, 0, 0.2, 0.85);
  add(kx + 18, ky - 16, 22, 20, 10);

  const [gx, gy] = toLocal(79.4165, 13.63);
  smallTemple(g, gx, gy, 0, 0.05, 1.15);
  prakaram(g, gx, gy, 0, 28, 24, 5.2, SANDSTONE);
  add(gx, gy, 60, 52, 14);

  const [px, py] = toLocal(79.4478, 13.6073);
  smallTemple(g, px, py, 0, -0.1, 1.05);
  prakaram(g, px, py, 0, 26, 22, 5, PINK);
  add(px, py, 56, 48, 12);

  const [sx, sy] = toLocal(79.4193, 13.6284);
  station(g, sx, sy, 0);
  add(sx, sy, 68, 28, 10);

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
    if (Math.hypot(x - 8, y - 138) < 62) continue;
    tree(g, x, y, 8.5 + (Math.abs(x + y) % 5));
  }

  let seed = 17;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    const t = rnd();
    const p = GHAT[Math.min(GHAT.length - 2, Math.floor(t * (GHAT.length - 1)))];
    const x = p[0] + (rnd() - 0.5) * 46, y = p[1] + (rnd() - 0.5) * 46;
    if (Math.hypot(x, y) < 170) continue;
    tree(g, x, y, 6.5 + rnd() * 5);
  }

  return { geo: g, solids, meta: TIRUPATI, marks: tirupatiMarks() };
}

export function tirupatiGround() {
  return 0;
}
