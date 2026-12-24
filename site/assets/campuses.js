// Procedural 3D campuses for the three RGUKT institutes outside Ongole.
// Plans follow published campus descriptions: academic blocks, library,
// auditorium, hostels, sports grounds, gate and tree-lined avenues.
import { Geo, MAT } from "./geo.js";

const CREAM = [0.93, 0.9, 0.82], WHITE = [0.96, 0.95, 0.92], BRICK = [0.62, 0.32, 0.24], TERR = [0.72, 0.4, 0.28];
const ROOF = [0.55, 0.5, 0.45], GLASS = [0.18, 0.28, 0.34], ROAD = [0.28, 0.28, 0.27], LAWN = [0.33, 0.48, 0.22];
const GOLD = [0.78, 0.62, 0.22], TEAL = [0.16, 0.38, 0.36], SAND = [0.72, 0.58, 0.38];

function windows(g, x0, x1, y, z0, floors, face = 1) {
  const w = 1.15, h = 1.35;
  for (let f = 0; f < floors; f++) {
    const z = z0 + f * 3.2 + 1.05;
    for (let x = x0 + 1.4; x < x1 - 1.2; x += 2.6) {
      g.quad([x, y + face * 0.04, z], [x + w, y + face * 0.04, z], [x + w, y + face * 0.04, z + h], [x, y + face * 0.04, z + h], [0, face, 0], GLASS, MAT.glass);
      g.box(x - 0.08, x + w + 0.08, y, y + face * 0.18, z + h, z + h + 0.12, WHITE, MAT.plaster, "");
    }
  }
}

function block(g, x, y, w, d, floors, col, name) {
  const h = floors * 3.2;
  g.box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, 0, h, col, MAT.plaster);
  g.box(x - w / 2 - 0.2, x + w / 2 + 0.2, y - d / 2 - 0.2, y + d / 2 + 0.2, h, h + 0.35, ROOF, MAT.roof, "z");
  windows(g, x - w / 2, x + w / 2, y + d / 2, 0, floors, 1);
  windows(g, x - w / 2, x + w / 2, y - d / 2, 0, floors, -1);
  g.box(x - 1.4, x + 1.4, y + d / 2, y + d / 2 + 1.6, 0, 3.1, col, MAT.plaster);
  return { x, y, w, d, h, name };
}

function hostel(g, x, y, w, d, floors, col) {
  return block(g, x, y, w, d, floors, col, "Hostel");
}

function tree(g, x, y, h = 7, mango = false) {
  g.lathe(x, y, 0, [[0.18, 0], [0.12, h * 0.45]], 6, [0.38, 0.28, 0.18], 0);
  const leaf = mango ? [0.22, 0.4, 0.14] : [0.18, 0.36, 0.12];
  g.lathe(x, y, h * 0.35, [[h * 0.28, 0], [h * 0.34, h * 0.18], [h * 0.22, h * 0.42], [0.05, h * 0.55]], 8, leaf, 0);
}

function lamp(g, x, y) {
  g.lathe(x, y, 0, [[0.08, 0], [0.06, 6.4]], 6, [0.35, 0.38, 0.36], MAT.metal);
  g.box(x - 0.35, x + 0.35, y - 0.12, y + 0.12, 6.3, 6.5, [0.95, 0.9, 0.7], MAT.lamp, "");
}

function road(g, x0, y0, x1, y1, w = 7) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = (-dy / L) * w * 0.5, ny = (dx / L) * w * 0.5;
  g.quad([x0 + nx, y0 + ny, 0.04], [x1 + nx, y1 + ny, 0.04], [x1 - nx, y1 - ny, 0.04], [x0 - nx, y0 - ny, 0.04], [0, 0, 1], ROAD, MAT.tar);
}

function lawn(g, x, y, w, d) {
  g.quad([x - w / 2, y - d / 2, 0.03], [x + w / 2, y - d / 2, 0.03], [x + w / 2, y + d / 2, 0.03], [x - w / 2, y + d / 2, 0.03], [0, 0, 1], LAWN, MAT.matte);
}

function gate(g, titleCol = TEAL) {
  g.box(-16, -12.5, -128, -122, 0, 7.2, CREAM, MAT.plaster);
  g.box(12.5, 16, -128, -122, 0, 7.2, CREAM, MAT.plaster);
  g.box(-16, 16, -127.2, -122.8, 6.4, 7.6, titleCol, MAT.plaster, "");
  g.lathe(-14.2, -125, 7.6, [[1.1, 0], [1.1, 0.8], [0.2, 1.6]], 10, GOLD, MAT.metal);
  g.lathe(14.2, -125, 7.6, [[1.1, 0], [1.1, 0.8], [0.2, 1.6]], 10, GOLD, MAT.metal);
  g.box(-4.2, 4.2, -126.4, -123.6, 0, 0.2, SAND, MAT.concrete);
}

function fountain(g, x, y) {
  g.lathe(x, y, 0, [[4.2, 0], [4.2, 0.45], [3.4, 0.5], [0.3, 0.5]], 18, [0.7, 0.72, 0.74], MAT.concrete);
  g.lathe(x, y, 0.5, [[0.35, 0], [0.22, 1.6], [0.08, 2.1]], 10, [0.55, 0.7, 0.78], MAT.glass);
}

function hills(g, kind) {
  const n = 28, span = 420;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x0 = -span / 2 + (i * span) / n, y0 = -span / 2 + (j * span) / n;
      const x1 = x0 + span / n, y1 = y0 + span / n;
      const h = (x, y) => {
        const r = Math.hypot(x, y);
        if (kind === "valley") return Math.max(0, (r - 150) * 0.18 + 8 * Math.sin(x * 0.02) * Math.cos(y * 0.017));
        if (kind === "grove") return Math.max(0, 2.2 * Math.sin(x * 0.03) + 1.6 * Math.cos(y * 0.025));
        return Math.max(0, 1.4 * Math.sin(x * 0.02 + y * 0.01));
      };
      const z00 = h(x0, y0), z10 = h(x1, y0), z11 = h(x1, y1), z01 = h(x0, y1);
      const col = kind === "valley" ? [0.42, 0.5, 0.28] : [0.36, 0.5, 0.24];
      g.quad([x0, y0, z00], [x1, y0, z10], [x1, y1, z11], [x0, y1, z01], [0, 0, 1], col, MAT.matte);
    }
}

function avenue(g, y0, y1, mango = false) {
  road(g, 0, y0, 0, y1, 8);
  for (let y = y0 + 8; y < y1; y += 12) {
    tree(g, -8.5, y, mango ? 6.2 : 7.4, mango);
    tree(g, 8.5, y, mango ? 6.4 : 7.2, mango);
    if ((y / 12) % 2 === 0) lamp(g, -5.2, y), lamp(g, 5.2, y);
  }
}

function ground(g, col) {
  g.quad([-210, -210, 0], [210, -210, 0], [210, 210, 0], [-210, 210, 0], [0, 0, 1], col, MAT.matte);
}

function sports(g, x, y) {
  g.quad([x - 55, y - 38, 0.05], [x + 55, y - 38, 0.05], [x + 55, y + 38, 0.05], [x - 55, y + 38, 0.05], [0, 0, 1], [0.3, 0.5, 0.24], MAT.matte);
  g.quad([x - 18, y - 10, 0.07], [x + 18, y - 10, 0.07], [x + 18, y + 10, 0.07], [x - 18, y + 10, 0.07], [0, 0, 1], [0.72, 0.55, 0.32], MAT.concrete);
}

export const CAMPUSES = {
  rkv: {
    id: "rkv",
    name: "RGUKT RK Valley",
    te: "ఆర్‌జీయూకేటీ ఆర్‌కే వ్యాలీ",
    place: "Idupulapaya, Vempalli, YSR Kadapa",
    spawn: { x: 0, y: -118, yaw: 0 },
    orbit: { x: 0, y: 20, dist: 210, pitch: 0.72, yaw: 0.4 },
  },
  nuzvid: {
    id: "nuzvid",
    name: "RGUKT Nuzvid",
    te: "ఆర్‌జీయూకేటీ నూజివీడు",
    place: "Nuzvid, Eluru district",
    spawn: { x: 0, y: -118, yaw: 0 },
    orbit: { x: 0, y: 18, dist: 200, pitch: 0.7, yaw: -0.3 },
  },
  sklm: {
    id: "sklm",
    name: "RGUKT Srikakulam",
    te: "ఆర్‌జీయూకేటీ శ్రీకాకుళం",
    place: "SM Puram, Etcherla, Srikakulam",
    spawn: { x: 0, y: -118, yaw: 0 },
    orbit: { x: 0, y: 16, dist: 205, pitch: 0.68, yaw: 0.2 },
  },
};

export function buildCampus(id) {
  const g = new Geo(60000);
  const solids = [];
  const add = (b) => solids.push(b);
  if (id === "rkv") {
    hills(g, "valley");
    ground(g, [0.5, 0.4, 0.26]);
    lawn(g, 0, 10, 70, 90);
    avenue(g, -130, 170, false);
    road(g, -120, 40, 120, 40, 7);
    gate(g, [0.55, 0.22, 0.16]);
    add(block(g, -38, 28, 42, 18, 4, CREAM, "AB-1"));
    add(block(g, 38, 28, 42, 18, 4, CREAM, "AB-2"));
    add(block(g, 0, 62, 36, 16, 3, WHITE, "AB-3"));
    add(block(g, 0, -8, 28, 18, 3, [0.9, 0.86, 0.74], "Central Library"));
    add(block(g, 52, -18, 26, 20, 2, TERR, "Auditorium"));
    add(block(g, -54, -16, 22, 16, 2, TEAL, "Innovation Hub"));
    add(hostel(g, -95, 78, 22, 48, 4, CREAM));
    add(hostel(g, -95, 128, 22, 36, 4, CREAM));
    add(hostel(g, 96, 80, 22, 48, 4, [0.9, 0.84, 0.8]));
    add(hostel(g, 96, 128, 22, 36, 4, [0.9, 0.84, 0.8]));
    sports(g, 0, 155);
    fountain(g, 0, 18);
  } else if (id === "nuzvid") {
    hills(g, "grove");
    ground(g, [0.4, 0.46, 0.28]);
    lawn(g, 0, 8, 80, 100);
    avenue(g, -130, 175, true);
    road(g, -130, 36, 130, 36, 7);
    // Modern colonnaded gate, after the Nuzvid entrance.
    g.box(-18, 18, -128, -118, 0, 1.1, WHITE, MAT.plaster);
    for (const x of [-16, -10, -4, 4, 10, 16]) g.box(x - 0.7, x + 0.7, -126, -120, 1.1, 7.4, WHITE, MAT.plaster);
    g.box(-18.5, 18.5, -126.4, -119.6, 7.2, 8.3, WHITE, MAT.plaster, "");
    g.box(-14, 14, -125.6, -125.2, 5.6, 6.6, [0.12, 0.16, 0.28], MAT.gloss, "");
    add(block(g, -40, 30, 40, 18, 4, BRICK, "AB-1"));
    add(block(g, 40, 30, 40, 18, 4, CREAM, "AB-2"));
    add(block(g, 0, 64, 38, 16, 4, TERR, "AB-3"));
    add(block(g, 6, -10, 26, 18, 3, WHITE, "Central Library"));
    add(block(g, -50, -14, 24, 18, 2, [0.86, 0.8, 0.7], "SAC / Auditorium"));
    add(hostel(g, -92, 82, 20, 44, 4, CREAM));
    add(hostel(g, -92, 130, 20, 34, 4, CREAM));
    add(hostel(g, 94, 84, 20, 44, 4, [0.91, 0.86, 0.8]));
    add(hostel(g, 94, 128, 20, 34, 4, [0.91, 0.86, 0.8]));
    add(block(g, 48, -8, 18, 14, 4, [0.88, 0.84, 0.78], "Admin I-3"));
    sports(g, 8, 158);
    fountain(g, 0, 16);
    for (let i = 0; i < 18; i++) tree(g, -140 + (i % 6) * 16, 40 + Math.floor(i / 6) * 18, 6, true);
  } else {
    hills(g, "coast");
    ground(g, [0.38, 0.48, 0.3]);
    lawn(g, 0, 6, 90, 110);
    avenue(g, -130, 170, false);
    road(g, -125, 34, 125, 34, 7);
    gate(g, TEAL);
    // Curved / stepped academic front.
    add(block(g, 0, 36, 64, 20, 4, WHITE, "Academic complex"));
    g.box(-28, 28, 46, 52, 12.8, 16.2, CREAM, MAT.plaster);
    g.box(-18, 18, 50, 56, 16.2, 19.2, WHITE, MAT.plaster);
    add(block(g, -48, 8, 22, 16, 3, CREAM, "Library"));
    add(block(g, 50, 6, 26, 18, 2, TERR, "Auditorium"));
    add(hostel(g, -94, 80, 22, 46, 4, CREAM));
    add(hostel(g, 95, 78, 22, 46, 4, [0.9, 0.86, 0.82]));
    add(block(g, 0, -12, 24, 14, 3, [0.88, 0.84, 0.76], "Admin"));
    sports(g, 0, 154);
    fountain(g, 0, 14);
  }
  for (let i = 0; i < 40; i++) {
    const x = -160 + (i * 37) % 320, y = -90 + (i * 53) % 250;
    if (Math.abs(x) < 14 && y < 160) continue;
    tree(g, x, y, 5.5 + (i % 4), id === "nuzvid");
  }
  return { geo: g, solids, meta: CAMPUSES[id] };
}
