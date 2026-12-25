// Sri Venkateswara University, Tirupati. Local frame matches Tirumala:
// x east, y north, metres from the temple origin. Buildings sit on the
// satellite photo; only architecture, paths, trees and lamps are drawn.
import { Geo, MAT } from "./geo.js";

const ORIGIN = [79.3474, 13.6833];
const MX = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
const MY = 110650;

export function svuLocal(lng, lat) {
  return [(lng - ORIGIN[0]) * MX(ORIGIN[1]), (lat - ORIGIN[1]) * MY];
}

const WHITE = [0.97, 0.96, 0.93], CREAM = [0.93, 0.88, 0.76], STONE = [0.78, 0.7, 0.58];
const PALE = [0.9, 0.88, 0.82], BLUE = [0.12, 0.28, 0.62], GOLD = [0.92, 0.74, 0.22];
const DARK = [0.18, 0.16, 0.14], GLASS = [0.22, 0.34, 0.4], REDTILE = [0.62, 0.28, 0.2];
const LEAF = [0.22, 0.46, 0.18], DARKLEAF = [0.12, 0.32, 0.12], EARTH = [0.62, 0.46, 0.3];
const PATH = [0.62, 0.6, 0.56];
const LAMP = [1, 0.86, 0.5], PINK = [0.86, 0.74, 0.68];

export const SVU_VIEW = {
  campus: { center: [79.3986, 13.6284], zoom: 16.05, pitch: 56, bearing: -16 },
  gate: { center: [79.398482, 13.62612], zoom: 18.95, pitch: 54, bearing: 0 },
  admin: { center: [79.39783, 13.62828], zoom: 17.28, pitch: 48, bearing: 0 },
  library: { center: [79.401148, 13.63078], zoom: 17.95, pitch: 50, bearing: 8 },
  auditorium: { center: [79.39918, 13.62918], zoom: 18.05, pitch: 50, bearing: 0 },
  svuce: { center: [79.39707, 13.62672], zoom: 17.55, pitch: 54, bearing: -18 },
  stadium: { center: [79.403756, 13.62662], zoom: 16.62, pitch: 48, bearing: 8 },
};

function tree(g, x, y, h = 8) {
  g.at();
  g.lathe(x, y, 0, [[0.22, 0], [0.13, h * 0.4]], 5, [0.34, 0.24, 0.16], 0);
  g.lathe(x, y, h * 0.28, [[h * 0.28, 0], [h * 0.36, h * 0.22], [h * 0.2, h * 0.5], [0.05, h * 0.62]], 7, h > 9 ? DARKLEAF : LEAF, 0);
}

function lamp(g, x, y) {
  g.at();
  g.lathe(x, y, 0, [[0.08, 0], [0.06, 5.2]], 6, [0.35, 0.34, 0.32], MAT.metal);
  g.lathe(x, y, 5.2, [[0.18, 0], [0.22, 0.18], [0.08, 0.32]], 8, LAMP, MAT.lamp);
}

function ribbon(g, pts, width, col, lift = 0.12) {
  g.at();
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = (-(y1 - y0) / len) * width * 0.5, ny = ((x1 - x0) / len) * width * 0.5;
    g.quad([x0 - nx, y0 - ny, lift], [x0 + nx, y0 + ny, lift], [x1 + nx, y1 + ny, lift], [x1 - nx, y1 - ny, lift], [0, 0, 1], col, MAT.tar);
  }
}

function windows(g, w, d, floors, yawFace = 1) {
  for (let f = 0; f < floors; f++) {
    const z = f * 3.15 + 0.95;
    for (let px = -w / 2 + 1.4; px < w / 2 - 1.5; px += 2.7) {
      const yf = yawFace * (d / 2);
      g.quad([px, yf + yawFace * 0.04, z], [px + 1.25, yf + yawFace * 0.04, z], [px + 1.25, yf + yawFace * 0.04, z + 1.35], [px, yf + yawFace * 0.04, z + 1.35], [0, yawFace, 0], GLASS, MAT.glass);
    }
  }
}

function block(g, x, y, w, d, floors, col, yaw = 0) {
  g.at(x, y, 0, yaw);
  const h = floors * 3.15;
  g.box(-w / 2, w / 2, -d / 2, d / 2, 0, h, col, MAT.plaster);
  g.box(-w / 2 - 0.2, w / 2 + 0.2, -d / 2 - 0.2, d / 2 + 0.2, h, h + 0.28, PALE, MAT.roof, "z");
  windows(g, w, d, floors, 1);
  windows(g, w, d, floors, -1);
  g.at();
  return { x, y, w: w + 2, d: d + 2, h };
}

function hostel(g, x, y, w, d, floors, col, yaw = 0) {
  return block(g, x, y, w, d, floors, col, yaw);
}

function signBoard(g, x, y, yaw, w = 8) {
  g.at(x, y, 0, yaw);
  g.lathe(-w * 0.42, 0, 0, [[0.07, 0], [0.06, 2.4]], 6, [0.4, 0.4, 0.38], MAT.metal);
  g.lathe(w * 0.42, 0, 0, [[0.07, 0], [0.06, 2.4]], 6, [0.4, 0.4, 0.38], MAT.metal);
  g.box(-w / 2, w / 2, -0.08, 0.08, 1.55, 2.55, BLUE, MAT.metal, "");
  g.at();
}

function sideGate(g, x, y, yaw) {
  g.at(x, y, 0, yaw);
  for (const px of [-5.4, 5.4]) {
    g.box(px - 0.55, px + 0.55, -0.55, 0.55, 0, 4.6, WHITE, MAT.plaster);
    g.lathe(px, 0, 4.6, [[0.42, 0], [0.18, 0.45]], 8, WHITE, MAT.plaster);
  }
  g.box(-5.6, 5.6, -0.18, 0.18, 3.7, 4.25, BLUE, MAT.metal, "");
  g.at();
}

function slopedBeam(g, x0, y0, z0, x1, y1, z1, w, h, col) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * w * 0.5, ny = (dx / len) * w * 0.5;
  const t0 = [x0 - nx, y0 - ny, z0 + h], t1 = [x0 + nx, y0 + ny, z0 + h];
  const t2 = [x1 + nx, y1 + ny, z1 + h], t3 = [x1 - nx, y1 - ny, z1 + h];
  const b0 = [t0[0], t0[1], z0], b1 = [t1[0], t1[1], z0], b2 = [t2[0], t2[1], z1], b3 = [t3[0], t3[1], z1];
  g.quad(t0, t1, t2, t3, [0, 0, 1], col, MAT.roof);
  g.quad(b3, b2, b1, b0, [0, 0, -1], col, MAT.plaster);
  g.quad(b0, b1, t1, t0, [dx / len, dy / len, 0], col, MAT.plaster);
  g.quad(b2, b3, t3, t2, [-dx / len, -dy / len, 0], col, MAT.plaster);
  g.quad(b1, b2, t2, t1, [ny, -nx, 0], col, MAT.plaster);
  g.quad(b3, b0, t0, t3, [-ny, nx, 0], col, MAT.plaster);
}

function gableRoof(g, x0, x1) {
  // Photographed gateway: thin white concrete beams form an inverted V over
  // each vehicle bay, with the blue name board hanging under the slope.
  const mid = (x0 + x1) / 2;
  slopedBeam(g, x0, 0, 8.72, mid, 0, 12.55, 3.4, 0.42, WHITE);
  slopedBeam(g, mid, 0, 12.55, x1, 0, 8.72, 3.4, 0.42, WHITE);
  slopedBeam(g, x0 + 0.35, -2.55, 8.55, mid, -2.55, 12.15, 0.55, 0.28, WHITE);
  slopedBeam(g, mid, -2.55, 12.15, x1 - 0.35, -2.55, 8.55, 0.55, 0.28, WHITE);
  g.box(mid - 0.22, mid + 0.22, -1.8, 1.8, 12.42, 12.82, WHITE, MAT.roof, "z");
}

function discSouth(g, x, y, z, r, col, m) {
  const seg = 36;
  const c = g.v(x, y, z, 0, -1, 0, col, m);
  const start = g.n;
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    g.v(x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0, -1, 0, col, m);
  }
  for (let i = 0; i < seg; i++) g.i.push(c, start + i, start + i + 1);
}

function clockFace(g, y, z, r) {
  // Photographed tower clock: pale dial, dark rim, twelve ticks and two hands.
  discSouth(g, 0, y, z, r, [0.08, 0.08, 0.1], MAT.metal);
  discSouth(g, 0, y - 0.18, z, r * 0.9, [0.98, 0.97, 0.93], MAT.plaster);
  discSouth(g, 0, y - 0.3, z, r * 0.8, [1, 0.99, 0.96], MAT.plaster);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tx = Math.sin(a) * r * 0.62, tz = z + Math.cos(a) * r * 0.62;
    const tick = i % 3 === 0 ? 0.48 : 0.24;
    g.box(tx - tick, tx + tick, y - 0.52, y - 0.28, tz - tick, tz + tick, [0.08, 0.08, 0.1], MAT.matte, "");
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const sx = Math.sin(a) * r * 0.42, sz = z + Math.cos(a) * r * 0.42;
    g.box(sx - 0.09, sx + 0.09, y - 0.5, y - 0.32, sz - 0.09, sz + 0.09, [0.14, 0.14, 0.16], MAT.matte, "");
  }
  g.box(-0.22, 0.22, y - 0.64, y - 0.3, z - 0.12, z + r * 0.54, [0.08, 0.08, 0.1], MAT.matte, "");
  g.box(-r * 0.52, 0.18, y - 0.64, y - 0.3, z - 0.18, z + 0.18, [0.08, 0.08, 0.1], MAT.matte, "");
  discSouth(g, 0, y - 0.68, z, 0.42, [0.08, 0.08, 0.1], MAT.matte);
}

function mainGate(g, x, y) {
  g.at(x, y, 0, 0.04);
  // Photographed gateway: four round columns, twin inverted-V roofs, blue boards,
  // a central stone pier with the university seal, and the Ambedkar statue in front.
  for (const px of [-17.2, -7.4, 7.4, 17.2]) {
    g.lathe(px, 0, 0, [[1.22, 0], [1.08, 8.55], [1.32, 9.25]], 28, WHITE, MAT.plaster);
    g.lathe(px, 0, 9.25, [[0.72, 0], [0.88, 0.38], [0.32, 1.05], [0.08, 1.28]], 18, WHITE, MAT.plaster);
    g.lathe(px, 0, 10.48, [[0.46, 0], [0.56, 0.24], [0.14, 0.52]], 14, LAMP, MAT.lamp);
  }
  gableRoof(g, -19.8, -5.0);
  gableRoof(g, 5.0, 19.8);
  g.box(-16.6, -7.9, -1.85, -1.55, 6.15, 8.45, BLUE, MAT.metal, "");
  g.box(7.9, 16.6, -1.85, -1.55, 6.15, 8.45, BLUE, MAT.metal, "");
  discSouth(g, -12.25, -1.95, 7.3, 0.78, GOLD, MAT.metal);
  discSouth(g, 12.25, -1.95, 7.3, 0.78, GOLD, MAT.metal);
  // Central pier stands between the vehicle openings; the statue is in front of it.
  g.box(-3.35, 3.35, -1.45, 1.65, 0, 10.15, [0.93, 0.93, 0.91], MAT.concrete, "");
  g.box(-3.65, 3.65, -1.65, 1.85, 10.15, 10.65, WHITE, MAT.plaster, "z");
  discSouth(g, 0, -1.58, 7.15, 1.72, [0.18, 0.2, 0.24], MAT.metal);
  discSouth(g, 0, -1.68, 7.15, 1.42, GOLD, MAT.metal);
  discSouth(g, 0, -1.76, 7.15, 1.02, [0.16, 0.22, 0.42], MAT.metal);
  for (const sx of [-24.6, 24.6]) {
    g.box(sx - 2.45, sx + 2.45, -2.45, 2.45, 0, 2.95, WHITE, MAT.plaster, "");
    g.box(sx - 1.15, sx + 1.15, -2.52, -2.28, 0.35, 2.35, [0.16, 0.14, 0.12], MAT.matte, "");
    g.lathe(sx, 0, 2.95, [[3.25, 0], [2.35, 1.05], [0.12, 2.05]], 4, REDTILE, MAT.roof);
    g.lathe(sx, 0, 4.92, [[0.22, 0], [0.28, 0.16], [0.08, 0.34]], 8, WHITE, MAT.plaster);
  }
  g.box(-26.4, 26.4, -15.4, -13.6, 0, 1.35, [0.58, 0.64, 0.66], MAT.concrete, "");
  g.box(-26.4, 26.4, -15.55, -15.25, 1.35, 1.52, [0.42, 0.48, 0.5], MAT.concrete, "z");
  const STATUE = [1, 0.82, 0.18], SUIT = [0.96, 0.76, 0.14];
  // Pedestal and a standing gold figure facing the approach, right arm raised as photographed.
  g.box(-2.15, 2.15, -11.25, -6.85, 0, 3.75, [0.38, 0.18, 0.12], MAT.concrete, "");
  g.box(-2.4, 2.4, -11.5, -6.6, 3.75, 4.35, [0.18, 0.1, 0.07], MAT.concrete, "z");
  g.box(-1.25, 1.25, -9.65, -7.95, 2.05, 3.45, [0.08, 0.07, 0.06], MAT.matte, "");
  g.box(-0.88, -0.16, -9.35, -8.15, 4.35, 7.75, STATUE, MAT.metal, "");
  g.box(0.16, 0.88, -9.35, -8.15, 4.35, 7.75, STATUE, MAT.metal, "");
  g.box(-1.18, 1.18, -9.45, -8.05, 7.65, 11.55, SUIT, MAT.metal, "");
  g.box(-1.38, 1.38, -9.55, -7.95, 10.75, 11.75, [1, 0.86, 0.28], MAT.metal, "");
  g.lathe(0, -8.75, 11.55, [[0.5, 0], [0.54, 0.4], [0.3, 1.02]], 16, STATUE, MAT.metal);
  g.box(1.18, 1.78, -9.35, -8.2, 8.05, 11.05, STATUE, MAT.metal, "");
  g.box(1.42, 2.28, -9.4, -8.15, 7.55, 8.55, [1, 0.86, 0.28], MAT.metal, "");
  g.box(-1.88, -1.18, -9.35, -8.2, 9.75, 11.35, STATUE, MAT.metal, "");
  g.box(-2.22, -1.28, -9.4, -8.15, 11.25, 14.85, STATUE, MAT.metal, "");
  g.box(-2.48, -1.08, -9.45, -8.1, 14.65, 15.35, STATUE, MAT.metal, "");
  g.at();
}

function clockTowerAdmin(g, x, y) {
  g.at(x, y, 0, 0.02);
  // Photographed white modernist wings, stepped central bay, and the tall clock tower.
  g.box(-54, 54, -14.6, 14.6, 0, 11.4, WHITE, MAT.plaster);
  g.box(-54.4, 54.4, -15.0, 15.0, 11.4, 11.85, PALE, MAT.roof, "z");
  for (const z of [3.55, 6.9, 10.25]) g.box(-54.15, 54.15, -14.78, -14.52, z, z + 0.22, [0.86, 0.86, 0.84], MAT.plaster, "");
  g.box(-18.5, 18.5, -20.8, -14.6, 0, 15.6, WHITE, MAT.plaster);
  g.box(-18.9, 18.9, -21.2, -14.2, 15.6, 16.05, PALE, MAT.roof, "z");
  g.box(-11.4, 11.4, -22.6, -20.8, 0, 18.4, WHITE, MAT.plaster);
  g.box(-11.8, 11.8, -23.0, -20.4, 18.4, 18.85, PALE, MAT.roof, "z");
  g.box(-16.8, 16.8, 14.6, 22.8, 0, 10.2, WHITE, MAT.plaster);
  for (const face of [1, -1]) {
    for (let f = 0; f < 3; f++) {
      const z = f * 3.35 + 1.05;
      for (let px = -50.5; px < 50; px += 4.6) {
        if (Math.abs(px) < 16.5) continue;
        const yf = face * 14.6;
        g.box(px, px + 0.32, Math.min(yf, yf + face * 0.55), Math.max(yf, yf + face * 0.55), z - 0.15, z + 2.55, WHITE, MAT.plaster, "");
        g.quad([px + 0.48, yf + face * 0.08, z + 0.15], [px + 2.55, yf + face * 0.08, z + 0.15], [px + 2.55, yf + face * 0.08, z + 2.25], [px + 0.48, yf + face * 0.08, z + 2.25], [0, face, 0], [0.42, 0.52, 0.58], MAT.glass);
        for (const lz of [z + 0.55, z + 1.15, z + 1.75]) {
          g.box(px + 0.42, px + 2.6, Math.min(yf + face * 0.1, yf + face * 0.28), Math.max(yf + face * 0.1, yf + face * 0.28), lz, lz + 0.08, WHITE, MAT.plaster, "");
        }
      }
    }
  }
  for (let f = 0; f < 4; f++) {
    const z = 1.15 + f * 3.35;
    for (const px of [-8.6, -4.2, 4.2, 8.6]) {
      g.quad([px, -22.7, z], [px + 2.05, -22.7, z], [px + 2.05, -22.7, z + 2.15], [px, -22.7, z + 2.15], [0, -1, 0], GLASS, MAT.glass);
    }
  }
  g.box(-8.4, 8.4, -26.4, -22.6, 0, 0.22, STONE, MAT.concrete, "z");
  for (const px of [-6.2, -2.1, 2.1, 6.2]) g.lathe(px, -25.0, 0.22, [[0.32, 0], [0.28, 4.7]], 10, WHITE, MAT.plaster);
  g.box(-9.0, 9.0, -26.8, -22.4, 4.9, 5.35, WHITE, MAT.roof, "z");
  // Clock tower rises from the central south bay: white shaft, dark south dial, slotted crown.
  g.box(-7.4, 7.4, -16.8, -4.2, 18.85, 28.4, WHITE, MAT.plaster);
  g.box(-6.7, 6.7, -16.2, -4.8, 28.4, 35.4, WHITE, MAT.plaster);
  g.box(-7.2, 7.2, -16.6, -4.4, 35.4, 44.8, WHITE, MAT.plaster);
  g.box(-6.3, 6.3, -15.8, -5.2, 44.8, 49.5, WHITE, MAT.plaster);
  g.box(-6.7, 6.7, -16.2, -4.8, 49.5, 50.25, PALE, MAT.roof, "z");
  for (const px of [-2.7, 0, 2.7]) {
    g.box(px - 0.5, px + 0.5, -16.95, -16.35, 28.9, 34.6, [0.18, 0.26, 0.34], MAT.glass, "");
    g.box(px - 0.42, px + 0.42, -16.95, -16.35, 19.4, 27.6, [0.18, 0.26, 0.34], MAT.glass, "");
  }
  for (const px of [-2.05, 0, 2.05]) {
    g.box(px - 0.42, px + 0.42, -16.05, -15.45, 45.25, 48.45, [0.18, 0.26, 0.34], MAT.glass, "");
    g.box(px - 0.16, px + 0.16, -16.15, -15.55, 49.65, 50.15, WHITE, MAT.plaster, "");
  }
  g.box(-7.15, 7.15, -18.15, -16.45, 33.85, 46.35, WHITE, MAT.plaster, "");
  clockFace(g, -18.35, 40.15, 6.85);
  g.at();
  g.box(x - 2.6, x + 2.6, y - 37.2, y - 32.4, 0, 4.35, [0.12, 0.12, 0.13], MAT.concrete, "");
  g.box(x - 2.95, x + 2.95, y - 37.55, y - 32.05, 4.35, 4.85, [0.08, 0.08, 0.09], MAT.concrete, "z");
  g.lathe(x - 0.38, y - 34.8, 4.85, [[0.28, 0], [0.24, 3.4]], 10, [0.1, 0.1, 0.11], MAT.metal);
  g.lathe(x + 0.38, y - 34.8, 4.85, [[0.28, 0], [0.24, 3.4]], 10, [0.1, 0.1, 0.11], MAT.metal);
  g.box(x - 0.95, x + 0.95, y - 35.45, y - 34.15, 8.15, 12.35, [0.1, 0.1, 0.11], MAT.metal, "");
  g.lathe(x, y - 34.8, 12.35, [[0.42, 0], [0.46, 0.42], [0.22, 0.82]], 12, [0.1, 0.1, 0.11], MAT.metal);
  g.box(x - 1.55, x - 0.85, y - 35.35, y - 34.25, 8.55, 12.05, [0.1, 0.1, 0.11], MAT.metal, "");
  g.box(x + 0.85, x + 1.45, y - 35.35, y - 34.25, 8.55, 11.85, [0.1, 0.1, 0.11], MAT.metal, "");
}

function library(g, x, y) {
  g.at(x, y, 0, 0.08);
  // Photographed University Library: white stepped wings, stone entrance, pale sphere on a square tower.
  g.box(-27.5, 27.5, -8.8, 16.2, 0, 8.6, WHITE, MAT.plaster);
  g.box(-27.9, 27.9, -9.2, 16.6, 8.6, 9.05, PALE, MAT.roof, "z");
  g.box(-38.5, -27.5, -4.8, 12.4, 0, 6.4, WHITE, MAT.plaster);
  g.box(27.5, 38.5, -4.8, 12.4, 0, 6.4, WHITE, MAT.plaster);
  g.box(-9.6, 9.6, -12.6, 11.2, 0, 18.8, WHITE, MAT.plaster);
  g.box(-10.0, 10.0, -13.0, 11.6, 18.8, 19.25, PALE, MAT.roof, "z");
  g.box(-5.6, 5.6, -15.4, -12.6, 0, 12.6, [0.56, 0.4, 0.3], MAT.concrete, "");
  g.box(-6.0, 6.0, -15.8, -12.3, 12.6, 13.05, PALE, MAT.roof, "z");
  g.quad([-3.6, -15.5, 4.6], [3.6, -15.5, 4.6], [3.6, -15.5, 11.6], [-3.6, -15.5, 11.6], [0, -1, 0], [0.22, 0.38, 0.48], MAT.glass);
  g.box(-1.55, 1.55, -15.55, -15.15, 0.3, 4.15, [0.2, 0.12, 0.08], MAT.matte, "");
  g.box(-7.6, 7.6, -15.7, -15.25, 13.15, 14.45, [0.92, 0.78, 0.14], MAT.metal, "");
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const cx = Math.cos(a) * 7.4, cy = -0.7 + Math.sin(a) * 7.4;
    g.quad([cx - 0.38, cy - 0.38, 19.45], [cx + 0.38, cy + 0.38, 19.45], [cx + 0.38, cy + 0.38, 21.15], [cx - 0.38, cy - 0.38, 21.15], [Math.cos(a), Math.sin(a), 0], [0.16, 0.26, 0.34], MAT.glass);
  }
  g.lathe(0, -0.7, 19.25, [[7.55, 0], [8.15, 0.28], [8.2, 0.62]], 72, [0.97, 0.95, 0.9], MAT.plaster);
  const domeR = 8.35;
  const sphere = [];
  for (let i = 0; i <= 40; i++) {
    const t = -0.22 * Math.PI + (i / 40) * 1.14 * Math.PI;
    sphere.push([Math.max(0.08, Math.cos(t) * domeR), Math.sin(t) * domeR]);
  }
  g.lathe(0, -0.7, 20.55, sphere, 96, [0.96, 0.94, 0.88], MAT.plaster);
  g.lathe(0, -0.7, 20.55 + domeR * 0.98, [[0.42, 0], [0.58, 0.32], [0.22, 0.85], [0.06, 1.28]], 16, GOLD, MAT.metal);
  g.box(-9.4, 9.4, -20.6, -15.6, 0, 0.22, STONE, MAT.concrete, "z");
  for (const px of [-6.6, -2.2, 2.2, 6.6]) g.lathe(px, -18.4, 0.22, [[0.28, 0], [0.24, 3.85]], 10, WHITE, MAT.plaster);
  g.box(-9.8, 9.8, -21.0, -15.4, 4.05, 4.5, WHITE, MAT.roof, "z");
  g.lathe(10.4, -18.2, 0, [[0.32, 0], [0.28, 2.65], [0.4, 2.9], [0.12, 3.5]], 8, [0.72, 0.72, 0.7], MAT.metal);
  for (const face of [-1, 1]) {
    for (let f = 0; f < 2; f++) {
      const z = 1.15 + f * 3.35;
      for (const px of [-23.6, -18.4, 18.4, 23.6]) {
        const yf = face < 0 ? -8.88 : 16.28;
        g.quad([px, yf, z], [px + 1.45, yf, z], [px + 1.45, yf, z + 2.25], [px, yf, z + 2.25], [0, face, 0], GLASS, MAT.glass);
      }
    }
  }
  g.at();
}

function barrelVault(g, x, y, yaw, w, d, h, col) {
  g.at(x, y, 0, yaw);
  const spring = h * 0.28, rise = h * 0.72, segs = 32;
  g.box(-w / 2, w / 2, -d / 2, d / 2, 0, spring, col, MAT.plaster);
  const rings = [];
  // Barrel runs north-south so the photographed curved gable, mural and arcade face the south lawn.
  for (let s = 0; s <= 10; s++) {
    const sy = -d / 2 + (s / 10) * d;
    const ring = [];
    for (let i = 0; i <= segs; i++) {
      const t = (i / segs) * Math.PI;
      ring.push([Math.cos(t) * (w / 2), sy, spring + Math.sin(t) * rise]);
    }
    rings.push(ring);
  }
  g.loft(rings, [0.9, 0.82, 0.68], MAT.roof, false);
  for (const sy of [-d / 2, d / 2]) {
    const face = sy < 0 ? -1 : 1;
    for (let i = 0; i < segs; i++) {
      const t0 = (i / segs) * Math.PI, t1 = ((i + 1) / segs) * Math.PI;
      g.quad(
        [0, sy, spring],
        [Math.cos(t0) * (w / 2), sy, spring + Math.sin(t0) * rise],
        [Math.cos(t1) * (w / 2), sy, spring + Math.sin(t1) * rise],
        [0, sy, spring],
        [0, face, 0], col, MAT.plaster,
      );
    }
  }
  g.at();
}

function archBand(g, x0, x1, y, z, r, col) {
  const segs = 8;
  for (let i = 0; i < segs; i++) {
    const a0 = Math.PI - (i / segs) * Math.PI, a1 = Math.PI - ((i + 1) / segs) * Math.PI;
    const p0 = [x0 + (x1 - x0) * 0.5 + Math.cos(a0) * r, y, z + Math.sin(a0) * r];
    const p1 = [x0 + (x1 - x0) * 0.5 + Math.cos(a1) * r, y, z + Math.sin(a1) * r];
    g.quad(p0, p1, [p1[0], y, p1[2] + 0.38], [p0[0], y, p0[2] + 0.38], [0, -1, 0], col, MAT.plaster);
  }
}

function srinivasa(g, x, y) {
  barrelVault(g, x, y, 0.06, 56, 32, 19.4, CREAM);
  g.at(x, y, 0, 0.06);
  // South gable: cream barrel, red mural panels, blue name board, scalloped arcade.
  g.box(-19.4, 19.4, -16.45, -15.85, 8.15, 14.35, [0.62, 0.2, 0.16], MAT.plaster, "");
  for (let i = 0; i < 5; i++) {
    const px = -17.4 + i * 7.05;
    g.box(px, px + 5.4, -16.55, -16.15, 8.5, 13.95, [0.9, 0.86, 0.78], MAT.plaster, "");
  }
  g.box(-12.2, 12.2, -16.7, -16.2, 6.25, 7.95, [0.16, 0.36, 0.66], MAT.metal, "");
  for (let row = 0; row < 2; row++) {
    const z = 3.75 + row * 1.55;
    for (let px = -23.5; px < 23.5; px += 1.35) {
      g.box(px, px + 0.55, -16.38, -16.12, z, z + 0.7, [0.78, 0.72, 0.62], MAT.plaster, "");
    }
  }
  g.box(-28.2, 28.2, -23.6, -16.2, 0, 6.35, CREAM, MAT.plaster);
  for (let i = 0; i < 14; i++) {
    const px = -27.2 + i * 3.95;
    g.box(px, px + 0.48, -24.05, -23.25, 0, 4.15, CREAM, MAT.plaster, "");
    archBand(g, px + 0.48, px + 3.5, -24.08, 4.15, 1.72, CREAM);
    g.box(px + 0.7, px + 3.25, -23.95, -23.35, 0.15, 3.85, [0.42, 0.4, 0.36], MAT.matte, "");
  }
  g.box(27.35, 27.9, -24.05, -23.25, 0, 4.15, CREAM, MAT.plaster, "");
  g.box(-29.0, 29.0, -24.6, -22.5, 6.35, 6.95, [0.78, 0.52, 0.4], MAT.roof, "z");
  for (let s = 0; s < 5; s++) g.box(-9.6, 9.6, -25.0 - s * 0.48, -24.5 - s * 0.48, 0, 0.16 + s * 0.04, STONE, MAT.concrete, "z");
  g.at();
}

function svuce(g, x, y, add) {
  const wings = [
    [0, 18, 62, 14, 3, WHITE, 0.04],
    [0, -18, 62, 14, 3, PALE, 0.04],
    [-28, 0, 14, 42, 3, CREAM, 0.04],
    [28, 0, 14, 42, 3, WHITE, 0.04],
    [-8, 0, 16, 12, 2, PINK, 0.04],
  ];
  for (const [dx, dy, w, d, fl, col, yaw] of wings) add(block(g, x + dx, y + dy, w, d, fl, col, yaw));
  g.at();
  // Shaded walkways between wings.
  for (const [x0, y0, x1, y1] of [[x - 22, y, x + 22, y], [x, y - 14, x, y + 14]]) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, a = Math.atan2(y1 - y0, x1 - x0);
    g.at((x0 + x1) / 2, (y0 + y1) / 2, 0, a);
    g.box(-L / 2, L / 2, -1.4, 1.4, 0, 0.08, PATH, MAT.concrete);
    g.quad([-L / 2, -1.6, 2.7], [L / 2, -1.6, 2.7], [L / 2, 1.6, 2.7], [-L / 2, 1.6, 2.7], [0, 0, 1], [0.74, 0.4, 0.28], MAT.sheet);
    for (let s = -L / 2 + 1.2; s < L / 2; s += 3.6) for (const yy of [-1.35, 1.35]) g.lathe(s, yy, 0, [[0.08, 0], [0.07, 2.55]], 6, [0.55, 0.52, 0.48], MAT.metal);
    g.at();
  }
}

function ovalFill(g, x, y, rx, ry, z, col) {
  g.at();
  const segs = 72;
  const c = g.v(x, y, z, 0, 0, 1, col, MAT.matte);
  const start = g.n;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    g.v(x + Math.cos(a) * rx, y + Math.sin(a) * ry, z, 0, 0, 1, col, MAT.matte);
  }
  for (let i = 0; i < segs; i++) g.i.push(c, start + i, start + i + 1);
}

function ovalRing(g, x, y, rx0, ry0, rx1, ry1, z, col) {
  g.at();
  const segs = 80;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
    g.quad(
      [x + Math.cos(a0) * rx0, y + Math.sin(a0) * ry0, z],
      [x + Math.cos(a1) * rx0, y + Math.sin(a1) * ry0, z],
      [x + Math.cos(a1) * rx1, y + Math.sin(a1) * ry1, z],
      [x + Math.cos(a0) * rx1, y + Math.sin(a0) * ry1, z],
      [0, 0, 1], col, MAT.matte,
    );
  }
}

function stadium(g, x, y) {
  g.at();
  // OSM ways 368741711 / 368741712: the athletic oval runs north–south, 171.9 m by 119.9 m.
  ovalFill(g, x, y, 49.5, 75.7, 0.12, [0.72, 0.56, 0.36]);
  ovalRing(g, x, y, 59.95, 85.95, 49.5, 75.7, 0.18, [0.74, 0.28, 0.16]);
  for (const s of [0.97, 0.925, 0.88, 0.835]) ovalRing(g, x, y, 59.95 * s, 85.95 * s, 59.95 * s - 0.85, 85.95 * s - 1.15, 0.3, [0.98, 0.96, 0.92]);
  // Cream spectator pavilion sits north of the track, as on the satellite photo.
  g.at(x, y + 98, 0, 0);
  g.box(-30, 30, -8.6, 8.6, 0, 8.8, [0.9, 0.8, 0.68], MAT.plaster);
  g.box(-15.2, 15.2, -8.8, 8.8, 8.8, 12.6, CREAM, MAT.plaster);
  g.box(-30.5, 30.5, -9.0, 9.0, 8.8, 9.28, CREAM, MAT.roof, "z");
  g.box(-15.7, 15.7, -9.2, 9.2, 12.6, 13.1, CREAM, MAT.roof, "z");
  g.box(-26.5, 26.5, -8.95, -8.35, 9.35, 11.85, [0.94, 0.86, 0.72], MAT.metal, "");
  g.box(-10.2, 10.2, -9.8, -8.45, 3.4, 6.7, [0.4, 0.18, 0.5], MAT.cloth, "");
  g.box(-4.8, 4.8, -8.55, -7.3, 0, 5.8, [0.28, 0.16, 0.12], MAT.matte, "");
  for (const [px, col] of [[-26, [0.16, 0.38, 0.72]], [-18, [0.86, 0.72, 0.16]], [14, [0.78, 0.18, 0.16]], [22, [0.16, 0.38, 0.72]]]) {
    g.box(px, px + 5.4, -8.72, -8.28, 2.15, 5.55, col, MAT.metal, "");
  }
  for (const [fx, col] of [[-8.2, [0.82, 0.16, 0.14]], [0, [0.95, 0.82, 0.2]], [8.2, [0.16, 0.42, 0.72]]]) {
    g.lathe(fx, -9.1, 0, [[0.08, 0], [0.06, 7.6]], 6, [0.4, 0.4, 0.38], MAT.metal);
    g.box(fx + 0.08, fx + 2.3, -9.16, -9.0, 6.35, 7.45, col, MAT.flag, "");
  }
  g.at();
}

function openAir(g, x, y) {
  g.at(x, y, 0, 0.2);
  // Semicircular stepped bowl facing a low stage, not a full ring on the lawn.
  for (let i = 0; i < 6; i++) {
    const r0 = 9.5 + i * 2.15, r1 = r0 + 1.85, z = i * 0.48;
    const segs = 16;
    for (let s = 0; s < segs; s++) {
      const a0 = Math.PI * 0.12 + (s / segs) * Math.PI * 0.76;
      const a1 = Math.PI * 0.12 + ((s + 1) / segs) * Math.PI * 0.76;
      g.quad(
        [Math.cos(a0) * r0, Math.sin(a0) * r0, z + 0.42],
        [Math.cos(a1) * r0, Math.sin(a1) * r0, z + 0.42],
        [Math.cos(a1) * r1, Math.sin(a1) * r1, z + 0.42],
        [Math.cos(a0) * r1, Math.sin(a0) * r1, z + 0.42],
        [0, 0, 1], i % 2 ? CREAM : STONE, MAT.concrete,
      );
    }
  }
  g.box(-8, 8, -16.5, -10.5, 0, 1.15, WHITE, MAT.plaster);
  g.at();
}

function indoor(g, x, y) {
  g.at(x, y, 0, 0.1);
  g.box(-28, 28, -16, 16, 0, 8.4, CREAM, MAT.plaster);
  g.box(-8, 8, 16, 18.5, 0, 3.2, WHITE, MAT.plaster);
  g.at();
  barrelVault(g, x, y, 0.1, 56, 32, 14, PALE);
}

function mark(id, name, te, lng, lat, note, aliases = [], view = null) {
  return { id, name, te, group: "Tirupati & Tirumala", note, at: [lng, lat], region: "tirupati", aliases, view };
}

export function svuMarks() {
  return [
    mark("svu", "SVU University (Tirupati)", "శ్రీ వేంకటేశ్వర విశ్వవిద్యాలయం", 79.3986, 13.6284, "Sri Venkateswara University campus in Tirupati, with the main gate, clock-tower administrative building, Central Library, Srinivasa Auditorium, SVUCE and stadium.", ["SVU", "SV University", "Sri Venkateswara University", "SVU Tirupati", "Sri Venkateswara University Tirupati"], SVU_VIEW.campus),
    mark("svu-gate", "SVU Main Gate", "ఎస్‌వీయూ ప్రధాన ద్వారం", 79.398482, 13.626272, "White concrete gateway with sloping roofs, blue name boards and the golden Dr. B.R. Ambedkar statue, with the Tirumala hills behind.", ["SVU Main Entrance", "SVU Gate", "Ambedkar statue SVU"], SVU_VIEW.gate),
    mark("svu-admin", "SVU Administrative Building", "పరిపాలన భవనం", 79.39783, 13.6289, "White modernist administrative block with the tall central clock tower, Senate Hall and landscaped front lawn.", ["SVU Clock Tower", "Admin Clock Tower", "Senate Hall", "SVU Admin"], SVU_VIEW.admin),
    mark("svu-library", "SVU Central Library", "కేంద్ర గ్రంథాలయం", 79.401148, 13.631071, "University Library with a pale dome, stone entrance bay and colonnaded portico.", ["SVU Library", "University Library Tirupati"], SVU_VIEW.library),
    mark("svu-auditorium", "Srinivasa Auditorium", "శ్రీనివాస ఆడిటోరియం", 79.39918, 13.62949, "Cream barrel-vaulted auditorium with a scalloped front arcade and entry steps.", ["SVU Auditorium", "Srinivasa Auditorium SVU"], SVU_VIEW.auditorium),
    mark("svu-svuce", "SVU College of Engineering", "ఎస్‌వీయూ ఇంజనీరింగ్ కళాశాల", 79.397068, 13.626998, "Multi-block SVUCE complex with academic wings, a courtyard and shaded walkways.", ["SVUCE", "SVU Engineering", "University College of Engineering Tirupati"], SVU_VIEW.svuce),
    mark("svu-stadium", "SVU Stadium", "ఎస్‌వీయూ స్టేడియం", 79.403746, 13.62644, "Athletic field with a red running-track oval and cream spectator pavilion.", ["SVU Sports Ground", "SVU Stadium Tirupati"], SVU_VIEW.stadium),
    mark("svu-openair", "SVU Open-Air Auditorium", "బహిరంగ ఆడిటోరియం", 79.3977, 13.6262, "Open-air auditorium south of the administrative lawn.", ["Open Air Auditorium SVU"], { center: [79.3977, 13.6262], zoom: 17.6, pitch: 54, bearing: 10 }),
    mark("svu-indoor", "SVU Indoor Stadium", "ఇండోర్ స్టేడియం", 79.396061, 13.618245, "Indoor stadium on the southern campus.", ["Indoor Stadium SVU"], { center: [79.396061, 13.618245], zoom: 17.2, pitch: 54, bearing: -8 }),
  ];
}

export function buildSvu(g, add) {
  const at = (lat, lng) => svuLocal(lng, lat);
  const [gx, gy] = at(13.626272, 79.398482);
  mainGate(g, gx, gy);
  for (const px of [-16.4, -6.2, 6.2, 16.4]) add({ x: gx + px, y: gy, w: 2.6, d: 2.6, h: 9 });
  add({ x: gx, y: gy - 9, w: 4.8, d: 4.4, h: 15.4 });

  const [ax, ay] = at(13.6289, 79.39783);
  clockTowerAdmin(g, ax, ay);
  add({ x: ax, y: ay, w: 110, d: 40, h: 15 });
  add({ x: ax, y: ay - 10.5, w: 16, d: 14, h: 50 });

  const [lx, ly] = at(13.631071, 79.401148);
  library(g, lx, ly);
  add({ x: lx, y: ly, w: 70, d: 46, h: 34 });

  const [ux, uy] = at(13.62949, 79.39918);
  srinivasa(g, ux, uy);
  add({ x: ux, y: uy, w: 58, d: 48, h: 17 });

  const [ex, ey] = at(13.626998, 79.397068);
  svuce(g, ex, ey, add);

  const [sx, sy] = at(13.626538, 79.403756);
  stadium(g, sx, sy);
  add({ x: sx, y: sy + 98, w: 62, d: 20, h: 13 });

  const [ox, oy] = at(13.6262, 79.3977);
  openAir(g, ox, oy);

  const [ix, iy] = at(13.618245, 79.396061);
  indoor(g, ix, iy);
  add({ x: ix, y: iy, w: 58, d: 34, h: 14 });

  const hostels = [
    [13.62834, 79.403335, 46, 18, 3, CREAM, 0.08],
    [13.629526, 79.403091, 44, 18, 3, WHITE, 0.08],
    [13.63062, 79.397462, 52, 16, 3, PALE, -0.04],
    [13.629507, 79.39555, 38, 14, 3, CREAM, 0.12],
    [13.629412, 79.394508, 36, 14, 3, WHITE, 0.12],
    [13.630603, 79.395291, 40, 14, 3, CREAM, 0.1],
  ];
  for (const [lat, lng, w, d, fl, col, yaw] of hostels) {
    const [x, y] = at(lat, lng);
    add(hostel(g, x, y, w, d, fl, col, yaw));
  }

  for (const [lat, lng, yaw] of [
    [13.627743, 79.404102, 1.2],
    [13.627127, 79.401978, 1.15],
    [13.626692, 79.400481, 1.1],
    [13.625606, 79.396493, -0.2],
  ]) {
    const [x, y] = at(lat, lng);
    sideGate(g, x, y, yaw);
  }

  // Campus avenues, lamps, trees and signage. Paths stay thin so the satellite ground remains visible.
  const avenue = [
    at(13.6259, 79.39848),
    at(13.626272, 79.398482),
    at(13.6274, 79.3982),
    at(13.6284, 79.39795),
    at(13.6289, 79.39783),
  ];
  ribbon(g, avenue, 6.4, [0.52, 0.5, 0.46], 0.08);
  const eastWest = [at(13.6272, 79.3965), at(13.6274, 79.3985), at(13.6276, 79.4012), at(13.6278, 79.4037)];
  ribbon(g, eastWest, 5.6, [0.54, 0.52, 0.48], 0.08);
  const libraryWalk = [at(13.6289, 79.39783), at(13.6296, 79.3992), at(13.6304, 79.4003), at(13.631071, 79.401148)];
  ribbon(g, libraryWalk, 3.6, PATH, 0.09);

  const lamps = [
    [13.6264, 79.3982], [13.6264, 79.3988], [13.6272, 79.3981], [13.6272, 79.3987],
    [13.6281, 79.3979], [13.6281, 79.3985], [13.6288, 79.3984], [13.6294, 79.3996],
    [13.6302, 79.4004], [13.6309, 79.4010], [13.6273, 79.4005], [13.6275, 79.4020],
    [13.6266, 79.4034], [13.6265, 79.4040], [13.6270, 79.3971], [13.6295, 79.3956],
  ];
  for (const [lat, lng] of lamps) {
    const [x, y] = at(lat, lng);
    lamp(g, x, y);
  }

  signBoard(g, gx - 18, gy - 10, 0.1, 7.5);
  signBoard(g, ax + 22, ay - 30, 0.05, 8);
  signBoard(g, lx - 16, ly - 22, 0.2, 7);
  signBoard(g, ux + 18, uy - 28, 0.1, 8);
  signBoard(g, sx - 20, sy - 8, 0.3, 7);

  let seed = 29;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const groves = [
    [13.6270, 79.3976, 18], [13.6278, 79.3990, 16], [13.6286, 79.4002, 14],
    [13.6298, 79.3988, 12], [13.6304, 79.4022, 14], [13.6274, 79.4028, 12],
    [13.6268, 79.3962, 12], [13.6292, 79.3968, 10], [13.6314, 79.3996, 10],
    [13.6258, 79.3994, 10], [13.6280, 79.4044, 10], [13.6190, 79.3964, 8],
  ];
  for (const [lat, lng, n] of groves) {
    const [cx, cy] = at(lat, lng);
    for (let i = 0; i < n; i++) tree(g, cx + (rnd() - 0.5) * 46, cy + (rnd() - 0.5) * 36, 6.5 + rnd() * 4);
  }
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    const lat = 13.62635 + t * 0.0025, lng = 79.39815 + (i % 2) * 0.00055;
    const [x, y] = at(lat, lng);
    tree(g, x, y, 8.2);
  }
}
