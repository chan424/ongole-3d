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
const TRACK = [0.72, 0.22, 0.16], GRASS = [0.34, 0.5, 0.26], PATH = [0.62, 0.6, 0.56];
const LAMP = [1, 0.86, 0.5], PINK = [0.86, 0.74, 0.68], PEACH = [0.86, 0.7, 0.56];

export const SVU_VIEW = {
  campus: { center: [79.3986, 13.6284], zoom: 16.05, pitch: 56, bearing: -16 },
  gate: { center: [79.39848, 13.62605], zoom: 17.85, pitch: 62, bearing: -8 },
  admin: { center: [79.39783, 13.62855], zoom: 17.55, pitch: 58, bearing: -12 },
  library: { center: [79.40115, 13.63107], zoom: 17.7, pitch: 54, bearing: 18 },
  auditorium: { center: [79.39918, 13.62949], zoom: 17.65, pitch: 56, bearing: 8 },
  svuce: { center: [79.39707, 13.62699], zoom: 17.35, pitch: 56, bearing: -22 },
  stadium: { center: [79.40375, 13.62644], zoom: 17.15, pitch: 52, bearing: 12 },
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

function mainGate(g, x, y) {
  g.at(x, y, 0, 0.04);
  // Twin vehicle openings with white cylindrical pillars and spherical lamps.
  for (const px of [-16.4, -6.2, 6.2, 16.4]) {
    g.lathe(px, 0, 0, [[0.72, 0], [0.68, 7.4], [0.78, 7.7]], 12, WHITE, MAT.plaster);
    g.lathe(px, 0, 7.7, [[0.55, 0], [0.62, 0.35], [0.28, 0.85], [0.08, 1.05]], 10, WHITE, MAT.plaster);
  }
  // Sloping butterfly roof slabs.
  g.quad([-17.6, -2.4, 7.55], [-5.4, -2.4, 7.55], [-5.4, 2.6, 9.55], [-17.6, 2.6, 9.55], [0, -0.35, 0.94], WHITE, MAT.roof);
  g.quad([5.4, -2.4, 7.55], [17.6, -2.4, 7.55], [17.6, 2.6, 9.55], [5.4, 2.6, 9.55], [0, -0.35, 0.94], WHITE, MAT.roof);
  g.quad([-17.6, 2.6, 9.55], [-5.4, 2.6, 9.55], [-5.4, -2.4, 7.55], [-17.6, -2.4, 7.55], [0, 0.35, 0.94], WHITE, MAT.plaster);
  g.quad([5.4, 2.6, 9.55], [17.6, 2.6, 9.55], [17.6, -2.4, 7.55], [5.4, -2.4, 7.55], [0, 0.35, 0.94], WHITE, MAT.plaster);
  // Blue name boards.
  g.box(-15.6, -6.8, 1.05, 1.22, 5.55, 7.15, BLUE, MAT.metal, "");
  g.box(6.8, 15.6, 1.05, 1.22, 5.55, 7.15, BLUE, MAT.metal, "");
  // Central emblem pier.
  g.box(-3.4, 3.4, -1.5, 1.5, 0, 8.6, WHITE, MAT.plaster);
  g.lathe(0, 1.55, 4.5, [[1.35, 0], [1.35, 0.12]], 16, GOLD, MAT.metal);
  g.box(-2.2, 2.2, 1.52, 1.68, 1.7, 3.5, DARK, MAT.matte, "");
  g.box(-2.6, 2.6, 1.5, 1.7, 7.3, 8.15, BLUE, MAT.metal, "");
  // Guard huts with red tiled roofs.
  for (const sx of [-22.5, 22.5]) {
    g.box(sx - 2.1, sx + 2.1, -2.1, 2.1, 0, 2.7, WHITE, MAT.plaster);
    g.lathe(sx, 0, 2.7, [[2.8, 0], [2.2, 0.7], [0.2, 1.55]], 4, REDTILE, MAT.roof);
  }
  // Golden Dr. B.R. Ambedkar statue on the approach.
  g.box(-1.5, 1.5, -8.6, -5.6, 0, 1.55, DARK, MAT.concrete, "");
  g.lathe(0, -7.1, 1.55, [[0.42, 0], [0.38, 1.7], [0.5, 1.9], [0.22, 2.55]], 10, GOLD, MAT.metal);
  g.lathe(0, -7.1, 4.05, [[0.28, 0], [0.32, 0.28], [0.18, 0.5]], 8, GOLD, MAT.metal);
  g.box(0.15, 0.85, -7.25, -6.95, 3.15, 4.55, GOLD, MAT.metal, "");
  g.at();
}

function clockTowerAdmin(g, x, y) {
  g.at(x, y, 0, 0.02);
  // Multi-wing white modernist block, ~113 × 52 m.
  g.box(-56, 56, -18, 18, 0, 10.4, WHITE, MAT.plaster);
  g.box(-56.3, 56.3, -18.3, 18.3, 10.4, 10.75, PALE, MAT.roof, "z");
  g.box(-28, 28, -22, -18, 0, 9.6, WHITE, MAT.plaster);
  g.box(-18, 18, 18, 26, 0, 9.2, WHITE, MAT.plaster);
  // Recessed window bays with horizontal louvres.
  for (const face of [1, -1]) {
    for (let f = 0; f < 3; f++) {
      const z = f * 3.15 + 1.05;
      for (let px = -52; px < 52; px += 4.4) {
        if (Math.abs(px) < 8) continue;
        const yf = face * 18;
        g.box(px, px + 2.6, Math.min(yf, yf + face * 0.55), Math.max(yf, yf + face * 0.55), z, z + 1.7, [0.82, 0.84, 0.82], MAT.plaster, "");
        g.quad([px + 0.15, yf + face * 0.58, z + 0.12], [px + 2.45, yf + face * 0.58, z + 0.12], [px + 2.45, yf + face * 0.58, z + 1.55], [px + 0.15, yf + face * 0.58, z + 1.55], [0, face, 0], GLASS, MAT.glass);
      }
    }
  }
  // Entrance portico.
  g.box(-7.5, 7.5, -24.5, -18, 0, 0.22, STONE, MAT.concrete, "z");
  for (const px of [-6.2, -2.1, 2.1, 6.2]) g.lathe(px, -23.2, 0.22, [[0.28, 0], [0.24, 4.4]], 8, WHITE, MAT.plaster);
  g.box(-8, 8, -24.8, -18, 4.6, 5.05, WHITE, MAT.roof, "z");
  // Tall central clock tower, not a dome.
  g.box(-5.4, 5.4, -5.4, 5.4, 10.4, 28.6, WHITE, MAT.plaster);
  g.box(-6.1, 6.1, -6.1, 6.1, 28.6, 29.3, PALE, MAT.roof, "z");
  g.box(-4.2, 4.2, -4.2, 4.2, 22.4, 27.6, WHITE, MAT.plaster);
  g.lathe(0, -5.5, 23.3, [[1.55, 0], [1.55, 0.12]], 18, WHITE, MAT.plaster);
  g.lathe(0, -5.62, 23.3, [[1.15, 0], [1.15, 0.08]], 16, DARK, MAT.matte);
  g.box(-0.08, 0.08, -5.7, -5.55, 23.3, 24.35, DARK, MAT.matte, "");
  g.box(-0.7, 0.08, -5.7, -5.55, 23.22, 23.38, DARK, MAT.matte, "");
  g.at();
  // Front lawn and first Vice-Chancellor statue.
  g.at();
  g.box(x - 28, x + 28, y - 48, y - 26, 0.02, 0.08, GRASS, MAT.matte, "z");
  g.box(x - 1.3, x + 1.3, y - 34, y - 31.4, 0, 2.4, DARK, MAT.concrete, "");
  g.lathe(x, y - 32.7, 2.4, [[0.38, 0], [0.34, 1.8], [0.46, 2.05], [0.2, 2.7]], 8, [0.28, 0.28, 0.3], MAT.metal);
}

function library(g, x, y) {
  g.at(x, y, 0, 0.08);
  // Octagonal pale drum with a cream dome, matching the satellite roof.
  g.lathe(0, 0, 0, [[18.5, 0], [18.5, 9.4]], 8, WHITE, MAT.plaster);
  g.lathe(0, 0, 9.4, [[19.1, 0], [19.1, 0.45]], 8, PALE, MAT.roof);
  g.lathe(0, 0, 9.85, [[12.4, 0], [12.8, 1.1], [11.6, 3.4], [8.4, 5.6], [4.2, 7.1], [1.1, 7.7]], 20, CREAM, MAT.plaster);
  g.lathe(0, 0, 17.5, [[1.3, 0], [1.5, 0.35], [0.7, 0.9], [0.15, 1.5]], 10, CREAM, MAT.plaster);
  // Rectangular entrance wing, stone-cream bay and colonnaded portico.
  g.box(-11, 11, 16.2, 28.5, 0, 8.8, WHITE, MAT.plaster);
  g.box(-4.6, 4.6, 28.3, 29.1, 1.1, 7.4, STONE, MAT.concrete, "");
  g.box(-5.2, 5.2, 28.9, 32.4, 0, 0.2, STONE, MAT.concrete, "z");
  for (const px of [-4.2, -1.4, 1.4, 4.2]) g.lathe(px, 31.4, 0.2, [[0.26, 0], [0.22, 3.6]], 8, WHITE, MAT.plaster);
  g.box(-5.6, 5.6, 29.2, 32.6, 3.8, 4.2, WHITE, MAT.roof, "z");
  g.box(-6.4, 6.4, 28.55, 28.85, 7.5, 8.35, BLUE, MAT.metal, "");
  for (const face of [-1, 1]) {
    for (let f = 0; f < 2; f++) {
      const z = 1.2 + f * 3.3;
      for (const px of [-8.5, -5.5, 5.5, 8.5]) {
        g.quad([px, face * 18.6, z], [px + 1.4, face * 18.6, z], [px + 1.4, face * 18.6, z + 1.5], [px, face * 18.6, z + 1.5], [0, face, 0], GLASS, MAT.glass);
      }
    }
  }
  g.at();
}

function barrelVault(g, x, y, yaw, w, d, h, col) {
  g.at(x, y, 0, yaw);
  g.box(-w / 2, w / 2, -d / 2, d / 2, 0, h * 0.42, col, MAT.plaster);
  const rings = [];
  const segs = 14;
  for (const sx of [-w / 2, w / 2]) {
    const ring = [];
    for (let i = 0; i <= segs; i++) {
      const t = (i / segs) * Math.PI;
      ring.push([sx, Math.cos(t) * (d / 2), h * 0.42 + Math.sin(t) * (h * 0.58)]);
    }
    rings.push(ring);
  }
  g.loft(rings, col, MAT.roof, false);
  g.at();
}

function srinivasa(g, x, y) {
  barrelVault(g, x, y, 0.06, 54, 42, 16.5, CREAM);
  g.at(x, y, 0, 0.06);
  // Scalloped front arcade and entry steps.
  for (let i = 0; i < 11; i++) {
    const px = -22 + i * 4.4;
    g.lathe(px, 21.4, 0, [[0.38, 0], [0.34, 3.5]], 8, CREAM, MAT.plaster);
    g.lathe(px + 2.2, 21.55, 3.15, [[1.7, 0], [1.7, 0.18], [1.15, 0.85], [0.2, 1.15]], 8, CREAM, MAT.plaster);
  }
  g.box(-24, 24, 21.2, 23.6, 4.3, 4.7, CREAM, MAT.roof, "z");
  g.box(-10, 10, 21.8, 22.05, 5.0, 6.15, BLUE, MAT.metal, "");
  for (let s = 0; s < 5; s++) g.box(-8, 8, 23.6 + s * 0.55, 24.15 + s * 0.55, 0, 0.16 + s * 0.02, STONE, MAT.concrete, "z");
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
  g.box(x - 16, x + 16, y - 10, y + 10, 0.02, 0.08, GRASS, MAT.matte, "z");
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

function stadium(g, x, y) {
  g.at();
  // Earth/grass athletic field with a red running-track oval.
  const rx = 62, ry = 38;
  for (let i = 0; i < 48; i++) {
    const a0 = (i / 48) * Math.PI * 2, a1 = ((i + 1) / 48) * Math.PI * 2;
    const o = (r, a, s) => [x + Math.cos(a) * r * s, y + Math.sin(a) * r * 0.62 * s];
    const p0 = o(rx, a0, 1), p1 = o(rx, a1, 1), q0 = o(rx, a0, 0.78), q1 = o(rx, a1, 0.78);
    g.quad([p0[0], p0[1], 0.08], [p1[0], p1[1], 0.08], [q1[0], q1[1], 0.08], [q0[0], q0[1], 0.08], [0, 0, 1], TRACK, MAT.matte);
    const r0 = o(rx, a0, 0.76), r1 = o(rx, a1, 0.76);
    g.quad([q0[0], q0[1], 0.07], [q1[0], q1[1], 0.07], [r1[0], r1[1], 0.07], [r0[0], r0[1], 0.07], [0, 0, 1], EARTH, MAT.matte);
  }
  g.lathe(x, y, 0.05, [[22, 0], [22, 0.04]], 20, GRASS, MAT.matte);
  // Cream spectator pavilion with a blue name board.
  g.at(x, y + 48, 0, 0);
  g.box(-16, 16, -6, 6, 0, 6.4, CREAM, MAT.plaster);
  g.box(-16.4, 16.4, -6.4, 6.4, 6.4, 6.8, PEACH, MAT.roof, "z");
  for (const px of [-12, -6, 0, 6, 12]) g.lathe(px, -6.2, 0, [[0.28, 0], [0.24, 3.4]], 8, WHITE, MAT.plaster);
  g.box(-10, 10, -6.35, -6.15, 4.5, 5.7, BLUE, MAT.metal, "");
  g.at();
}

function openAir(g, x, y) {
  g.at(x, y, 0, 0.2);
  for (let i = 0; i < 7; i++) {
    const r = 10 + i * 2.4;
    g.lathe(0, 0, i * 0.42, [[r, 0], [r, 0.38], [r - 1.6, 0.38]], 18, i % 2 ? CREAM : STONE, MAT.concrete);
  }
  g.box(-8, 8, -16, -10, 0, 1.1, WHITE, MAT.plaster);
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
    mark("svu-library", "SVU Central Library", "కేంద్ర గ్రంథాలయం", 79.401148, 13.631071, "Pale-domed Central Library with a stone-cream entrance bay and colonnaded portico.", ["SVU Library", "University Library Tirupati"], SVU_VIEW.library),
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
  add({ x: gx - 16.4, y: gy, w: 2.2, d: 2.2, h: 8 });
  add({ x: gx + 16.4, y: gy, w: 2.2, d: 2.2, h: 8 });
  add({ x: gx, y: gy, w: 7.2, d: 3.4, h: 8.6 });

  const [ax, ay] = at(13.6289, 79.39783);
  clockTowerAdmin(g, ax, ay);
  add({ x: ax, y: ay, w: 114, d: 54, h: 29 });

  const [lx, ly] = at(13.631071, 79.401148);
  library(g, lx, ly);
  add({ x: lx, y: ly, w: 40, d: 52, h: 18 });

  const [ux, uy] = at(13.62949, 79.39918);
  srinivasa(g, ux, uy);
  add({ x: ux, y: uy, w: 58, d: 48, h: 17 });

  const [ex, ey] = at(13.626998, 79.397068);
  svuce(g, ex, ey, add);

  const [sx, sy] = at(13.62644, 79.403746);
  stadium(g, sx, sy);
  add({ x: sx, y: sy + 48, w: 34, d: 14, h: 7 });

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
  ribbon(g, avenue, 9.5, [0.38, 0.38, 0.36], 0.1);
  const eastWest = [at(13.6272, 79.3965), at(13.6274, 79.3985), at(13.6276, 79.4012), at(13.6278, 79.4037)];
  ribbon(g, eastWest, 8.2, [0.4, 0.39, 0.37], 0.1);
  const libraryWalk = [at(13.6289, 79.39783), at(13.6296, 79.3992), at(13.6304, 79.4003), at(13.631071, 79.401148)];
  ribbon(g, libraryWalk, 4.4, PATH, 0.11);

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
