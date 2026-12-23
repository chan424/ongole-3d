// Street life, modelled in code: x is forward, z is up, metres.
import { Geo, MAT } from "./geo.js";

const TINT = [1, 1, 1, 0]; // takes the colour given with each instance
const BLACK = [0.06, 0.06, 0.07], GLASS = [0.07, 0.09, 0.1], SKIN = [0.42, 0.27, 0.18], HAIR = [0.05, 0.04, 0.04];
/** Rounded rectangle across the body at x. */
const ring = (x, w, z0, z1, r = 0.12) => {
  const p = [], c = Math.min(r, w * 0.9, (z1 - z0) * 0.49);
  for (const [sy, sz, a0] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]])
    for (const a of [0, 45, 90]) {
      const t = ((a0 + a) * Math.PI) / 180;
      p.push([x, sy * (w - c) + Math.cos(t) * c, (sz < 0 ? z0 + c : z1 - c) + Math.sin(t) * c]);
    }
  return p;
};
/** Skin over a row of sections, closed at both ends. */
const body = (g, st, col, m) => {
  g.loft(st.map((s) => ring(...s)), col, m);
  for (const [s, d] of [[st[0], -1], [st[st.length - 1], 1]]) {
    const r = ring(...s), n0 = g.n;
    for (const p of r) g.v(...p, d, 0, 0, col, m);
    for (let i = 1; i + 1 < r.length; i++) g.i.push(n0, n0 + i, n0 + i + 1);
  }
};
const tube = (g, a, b, r, col, m = 0, r2 = r) => {
  const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d) || 1, u = d.map((v) => v / l);
  const s = Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let e = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]];
  const el = Math.hypot(...e);
  e = e.map((v) => v / el);
  const f = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  g.loft([[a, r], [b, r2]].map(([p, q]) => Array.from({ length: 7 }, (_, i) => p.map((v, k) => v + (e[k] * Math.cos(i * 0.8976) + f[k] * Math.sin(i * 0.8976)) * q))), col, m);
};
const ball = (g, x, y, z, r, col, m = 0, k = 1) => g.lathe(x, y, z, Array.from({ length: 7 }, (_, i) => [Math.max(0.001, Math.sin((i / 6) * Math.PI)) * r, -Math.cos((i / 6) * Math.PI) * r * k]), 10, col, m);

/** Someone seated: hips at x, z. */
function rider(g, x, y, z, shirt, helmet) {
  body(g, [[x - 0.15, 0.17, z, z + 0.5, 0.1], [x - 0.02, 0.21, z - 0.04, z + 0.58, 0.12], [x + 0.12, 0.17, z, z + 0.5, 0.1]].map(([a, b, c, d, e]) => [a, b, c, d, e]), shirt, 0);
  ball(g, x + 0.05, y, z + 0.74, 0.125, helmet ?? SKIN, helmet ? MAT.gloss : 0, 1.15);
  if (!helmet) ball(g, x + 0.02, y, z + 0.79, 0.127, HAIR);
  for (const s of [-1, 1]) {
    tube(g, [x + 0.02, y + s * 0.2, z + 0.48], [x + 0.24, y + s * 0.24, z + 0.26], 0.05, shirt);
    tube(g, [x + 0.24, y + s * 0.24, z + 0.26], [x + 0.5, y + s * 0.24, z + 0.32], 0.04, SKIN);
    tube(g, [x, y + s * 0.11, z + 0.05], [x + 0.4, y + s * 0.17, z + 0.02], 0.08, [0.13, 0.15, 0.22]);
    tube(g, [x + 0.4, y + s * 0.17, z + 0.02], [x + 0.3, y + s * 0.17, z - 0.4], 0.06, [0.13, 0.15, 0.22]);
  }
}
function lights(g, x0, x1, w, z) {
  for (const s of [-1, 1]) {
    g.box(x1 - 0.04, x1 + 0.02, s * w - 0.13, s * w + 0.13, z - 0.06, z + 0.07, [1, 0.98, 0.9], MAT.lamp, "");
    g.box(x0 - 0.02, x0 + 0.04, s * w - 0.1, s * w + 0.1, z - 0.02, z + 0.14, [0.75, 0.05, 0.04], MAT.lamp, "");
  }
}
function car(suv) {
  const g = new Geo(3000), k = suv ? 0.16 : 0;
  body(g, [[-1.95, 0.6, 0.42, 0.78 + k], [-1.88, 0.77, 0.3, 0.94 + k], [-1.35, 0.84, 0.24, 1.0 + k], [-0.3, 0.86, 0.22, 1.0 + k], [0.75, 0.86, 0.22, 0.97 + k], [1.35, 0.82, 0.24, 0.9 + k], [1.78, 0.76, 0.28, 0.78 + k], [1.96, 0.6, 0.36, 0.64 + k]], TINT, MAT.gloss);
  const h = k * 1.4;
  body(g, [[suv ? -1.86 : -1.62, 0.66, 0.92 + k, 1.0 + k], [suv ? -1.7 : -1.22, 0.7, 0.9 + k, 1.4 + h], [-0.4, 0.73, 0.9 + k, 1.5 + h], [0.35, 0.71, 0.9 + k, 1.46 + h], [1.08, 0.68, 0.88 + k, 0.97 + k]], GLASS, MAT.glass);
  body(g, [[suv ? -1.72 : -1.24, 0.58, 1.39 + h, 1.43 + h, 0.03], [-0.4, 0.64, 1.47 + h, 1.545 + h, 0.05], [0.36, 0.6, 1.43 + h, 1.49 + h, 0.04]], TINT, MAT.gloss);
  for (const s of [-1, 1]) {
    for (const [x0, x1, z0, z1] of [[-0.42, -0.36, 0.98, 1.5], [1.02, 0.34, 0.95, 1.46], [suv ? -1.86 : -1.58, suv ? -1.72 : -1.2, 0.98, 1.4]]) tube(g, [x0, s * 0.745, z0 + k], [x1, s * 0.66, z1 + h], 0.035, TINT, MAT.gloss);
    g.box(0.72, 0.9, s * 0.95 - 0.08, s * 0.95 + 0.08, 0.98 + k, 1.12 + k, TINT, MAT.gloss, "");
    for (const x of [-1.22, 1.24]) g.wheel(x, s * 0.76, 0.31 + k * 0.4, 0.2);
  }
  g.box(1.93, 1.98, -0.45, 0.45, 0.42 + k, 0.56 + k, BLACK, 0, "");
  g.box(-1.99, -1.94, -0.24, 0.24, 0.52, 0.63, [0.95, 0.95, 0.92], 0, "");
  lights(g, -1.93, 1.9, 0.62, 0.68 + k);
  return g;
}
function auto() {
  const g = new Geo(3500), Y = [0.93, 0.7, 0.08], K = [0.08, 0.08, 0.09];
  body(g, [[-1.3, 0.5, 0.34, 0.72], [-1.22, 0.62, 0.28, 0.86], [-0.6, 0.65, 0.26, 0.86], [-0.3, 0.65, 0.26, 0.42, 0.06], [0.45, 0.62, 0.26, 0.4, 0.05], [0.62, 0.56, 0.26, 0.84], [0.95, 0.38, 0.3, 0.86], [1.18, 0.2, 0.38, 0.74]], Y, MAT.gloss);
  // canopy, open at the sides
  const bow = (x, w, z0, z1) => Array.from({ length: 11 }, (_, i) => { const t = (i / 10) * Math.PI; return [x, Math.cos(t) * w, z0 + Math.pow(Math.sin(t), 0.45) * (z1 - z0)]; });
  g.loft([bow(-1.28, 0.6, 0.8, 1.5), bow(-1.1, 0.64, 0.84, 1.68), bow(-0.62, 0.65, 0.86, 1.72)], K, MAT.matte, false);
  g.loft([bow(-0.62, 0.65, 1.36, 1.72), bow(0.2, 0.63, 1.38, 1.72), bow(0.62, 0.58, 1.36, 1.64)], K, MAT.matte, false);
  g.loft([bow(-1.29, 0.61, 0.8, 1.52).map((p) => [p[0], p[1], Math.min(p[2], 1.0)]), bow(-0.6, 0.66, 0.8, 1.52).map((p) => [p[0], p[1], Math.min(p[2], 1.0)])], Y, MAT.gloss, false);
  g.quad([0.92, -0.46, 0.86], [0.92, 0.46, 0.86], [0.66, 0.52, 1.52], [0.66, -0.52, 1.52], [0.9, 0, 0.35], [0.12, 0.15, 0.16], MAT.glass);
  for (const s of [-1, 1]) tube(g, [0.92, s * 0.47, 0.84], [0.64, s * 0.55, 1.5], 0.025, K), tube(g, [-0.55, s * 0.62, 0.8], [-0.55, s * 0.62, 1.45], 0.025, K), g.wheel(-0.82, s * 0.56, 0.22, 0.12);
  g.box(-1.0, -0.42, -0.55, 0.55, 0.5, 0.62, [0.25, 0.1, 0.09], 0, ""), g.box(-1.1, -0.95, -0.55, 0.55, 0.6, 1.1, [0.25, 0.1, 0.09], 0, "");
  g.wheel(1.02, 0, 0.21, 0.11);
  rider(g, 0.12, 0, 0.62, [0.55, 0.45, 0.3]);
  rider(g, -0.72, 0.22, 0.64, TINT);
  g.box(1.16, 1.21, -0.08, 0.08, 0.58, 0.72, [1, 0.96, 0.85], MAT.lamp, "");
  for (const s of [-1, 1]) g.box(-1.33, -1.28, s * 0.5 - 0.06, s * 0.5 + 0.06, 0.62, 0.72, [0.8, 0.06, 0.05], MAT.lamp, "");
  return g;
}
function bike(two) {
  const g = new Geo(2500), M = [0.55, 0.56, 0.58];
  g.wheel(-0.62, 0, 0.29, 0.09), g.wheel(0.64, 0, 0.29, 0.08);
  body(g, [[-0.1, 0.09, 0.62, 0.8, 0.05], [0.08, 0.13, 0.6, 0.86, 0.08], [0.32, 0.1, 0.66, 0.84, 0.06]], TINT, MAT.gloss);
  body(g, [[-0.75, 0.1, 0.72, 0.8, 0.03], [-0.4, 0.13, 0.68, 0.79, 0.04], [0.0, 0.11, 0.7, 0.79, 0.04]], BLACK, 0);
  body(g, [[-0.72, 0.07, 0.5, 0.7, 0.03], [-0.2, 0.1, 0.46, 0.68, 0.04]], TINT, MAT.gloss);
  g.box(-0.18, 0.2, -0.12, 0.12, 0.26, 0.6, [0.2, 0.2, 0.21], MAT.metal, "");
  for (const s of [-1, 1]) tube(g, [0.64, s * 0.07, 0.29], [0.4, s * 0.07, 0.92], 0.022, M, MAT.metal), tube(g, [0.4, 0, 0.98], [0.3, s * 0.34, 1.02], 0.016, M, MAT.metal), tube(g, [-0.62, s * 0.08, 0.29], [-0.1, s * 0.08, 0.4], 0.018, M, MAT.metal);
  tube(g, [0.1, 0.13, 0.3], [-0.75, 0.15, 0.36], 0.035, M, MAT.metal);
  g.box(0.5, 0.56, -0.08, 0.08, 0.82, 0.97, [1, 0.97, 0.88], MAT.lamp, "");
  g.box(-0.8, -0.76, -0.06, 0.06, 0.7, 0.77, [0.8, 0.06, 0.05], MAT.lamp, "");
  rider(g, -0.12, 0, 0.82, [0.82, 0.82, 0.8], two ? undefined : [0.1, 0.1, 0.12]);
  if (two) rider(g, -0.5, 0, 0.86, [0.72, 0.2, 0.34]);
  return g;
}
function bus() {
  const g = new Geo(3000), W = [0.93, 0.92, 0.88];
  body(g, [[-5.1, 1.1, 0.55, 2.9, 0.25], [-5.0, 1.22, 0.45, 3.02, 0.22], [4.6, 1.22, 0.45, 3.02, 0.22], [5.0, 1.16, 0.45, 2.9, 0.25], [5.1, 1.05, 0.55, 2.7, 0.25]], TINT, MAT.gloss);
  for (const s of [-1, 1]) {
    const y = s * 1.235;
    g.quad([-4.9, y, 1.2], [4.5, y, 1.2], [4.5, y, 1.42], [-4.9, y, 1.42], [0, s, 0], W, MAT.gloss);
    g.quad([-4.9, y, 0.7], [4.5, y, 0.7], [4.5, y, 0.82], [-4.9, y, 0.82], [0, s, 0], W, MAT.gloss);
    for (let i = 0; i < 9; i++) g.quad([-4.75 + i, y, 1.62], [-3.87 + i, y, 1.62], [-3.87 + i, y, 2.5], [-4.75 + i, y, 2.5], [0, s, 0], GLASS, MAT.glass);
    for (const x of [-3.1, 3.2]) g.wheel(x, s * 1.08, 0.5, 0.3);
    g.box(4.6, 4.75, s * 1.42 - 0.1, s * 1.42 + 0.1, 1.7, 2.2, BLACK, 0, "");
  }
  g.quad([5.13, -1.02, 1.35], [5.13, 1.02, 1.35], [5.08, 1.0, 2.45], [5.08, -1.0, 2.45], [1, 0, 0.05], GLASS, MAT.glass);
  g.quad([5.12, -0.8, 2.5], [5.12, 0.8, 2.5], [5.06, 0.8, 2.76], [5.06, -0.8, 2.76], [1, 0, 0.1], [0.95, 0.75, 0.2], MAT.lamp);
  g.quad([-5.13, -0.9, 1.5], [-5.13, 0.9, 1.5], [-5.1, 0.9, 2.4], [-5.1, -0.9, 2.4], [-1, 0, 0], GLASS, MAT.glass);
  lights(g, -5.12, 5.12, 0.85, 0.85);
  return g;
}
function lorry() {
  const g = new Geo(3000), O = [0.86, 0.42, 0.1];
  body(g, [[1.9, 1.0, 0.7, 2.6, 0.12], [2.0, 1.1, 0.6, 2.72, 0.14], [3.5, 1.1, 0.6, 2.7, 0.14], [3.75, 1.02, 0.65, 2.4, 0.14]], O, MAT.gloss);
  g.quad([3.79, -0.92, 1.6], [3.79, 0.92, 1.6], [3.7, 0.9, 2.36], [3.7, -0.9, 2.36], [1, 0, 0.1], GLASS, MAT.glass);
  g.box(-3.9, 1.75, -1.2, 1.2, 0.95, 1.12, [0.25, 0.2, 0.17], 0, "");
  g.box(-3.9, 1.75, -1.2, 1.2, 1.12, 2.5, TINT, MAT.gloss, "zZ");
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) g.box(-3.85 + i * 0.78, -3.76 + i * 0.78, s * 1.23 - 0.04, s * 1.23 + 0.04, 1.0, 2.55, [0.8, 0.72, 0.3], 0, "");
  body(g, [[-3.7, 1.0, 2.2, 2.6, 0.2], [-1, 1.1, 2.2, 2.95, 0.3], [1.5, 1.0, 2.2, 2.6, 0.2]], [0.45, 0.42, 0.33], 0);
  for (const s of [-1, 1]) for (const x of [-2.9, -1.8, 2.8]) g.wheel(x, s * 0.98, 0.48, 0.3), g.quad([2.3, s * 1.115, 1.6], [3.3, s * 1.115, 1.6], [3.25, s * 1.115, 2.35], [2.3, s * 1.115, 2.35], [0, s, 0], GLASS, MAT.glass);
  lights(g, -3.92, 3.78, 0.85, 0.95);
  return g;
}
function person(sari) {
  const g = new Geo(1200);
  for (const s of [-1, 1]) {
    tube(g, [0, s * 0.09, 0.86], [0.01, s * 0.09, 0.06], sari ? 0.05 : 0.075, sari ? SKIN : [0.16, 0.18, 0.25], s < 0 ? MAT.legA : MAT.legB, 0.055);
    body(g, [[-0.06, 0.035, 0, 0.06, 0.02], [0.14, 0.03, 0, 0.05, 0.02]].map(([x, w, a, b, r]) => [x, w, a, b, r]), [0.12, 0.08, 0.06], s < 0 ? MAT.legA : MAT.legB);
  }
  if (sari) g.lathe(0, 0, 0.1, [[0.25, 0], [0.2, 0.45], [0.17, 0.8], [0.15, 0.95]], 10, TINT, MAT.cloth, 0.05);
  const up = [[-0.1, 0.12, 0.86, 1.36, 0.08], [0, 0.185, 0.84, 1.44, 0.12], [0.1, 0.13, 0.86, 1.36, 0.08]];
  body(g, up, TINT, MAT.cloth);
  for (const s of [-1, 1]) tube(g, [0, s * 0.21, 1.36], [0.04, s * 0.25, 1.08], 0.045, TINT, 0, 0.04), tube(g, [0.04, s * 0.25, 1.08], [0.14, s * 0.22, 0.86], 0.034, SKIN);
  tube(g, [0, 0, 1.4], [0.01, 0, 1.52], 0.05, SKIN);
  ball(g, 0.02, 0, 1.6, 0.095, SKIN, 0, 1.2);
  ball(g, -0.015, 0, 1.635, 0.1, HAIR, 0, 1.05);
  if (sari) tube(g, [-0.09, 0, 1.58], [-0.13, 0, 1.12], 0.045, HAIR, 0, 0.02), g.quad([-0.11, 0.06, 1.42], [-0.11, 0.19, 1.42], [-0.16, 0.2, 0.7], [-0.16, 0.04, 0.7], [-1, 0, 0], TINT, MAT.cloth);
  return g;
}
/** The Ongole breed: white, with a tall hump and a long dewlap. */
function bull() {
  const g = new Geo(2000), W = [0.88, 0.86, 0.82], D = [0.6, 0.57, 0.53];
  body(g, [[-1.0, 0.1, 0.95, 1.2, 0.09], [-0.92, 0.26, 0.72, 1.36, 0.22], [-0.5, 0.31, 0.62, 1.4, 0.26], [0.0, 0.33, 0.58, 1.38, 0.28], [0.4, 0.31, 0.56, 1.44, 0.26], [0.72, 0.22, 0.62, 1.42, 0.2], [0.98, 0.14, 0.82, 1.5, 0.13], [1.2, 0.1, 1.08, 1.58, 0.1]], W, 0);
  ball(g, 0.42, 0, 1.46, 0.23, D, 0, 1.15);
  body(g, [[1.12, 0.1, 1.3, 1.62, 0.09], [1.3, 0.12, 1.26, 1.66, 0.1], [1.52, 0.08, 1.14, 1.44, 0.07], [1.68, 0.07, 1.08, 1.28, 0.06]], W, 0);
  body(g, [[1.66, 0.065, 1.08, 1.26, 0.05], [1.73, 0.05, 1.1, 1.22, 0.04]], [0.12, 0.11, 0.11], 0);
  for (const s of [-1, 1]) {
    tube(g, [1.24, s * 0.08, 1.62], [1.2, s * 0.16, 1.86], 0.03, [0.2, 0.18, 0.16], 0, 0.01);
    tube(g, [1.2, s * 0.1, 1.54], [1.12, s * 0.34, 1.44], 0.05, D, 0, 0.02);
    tube(g, [0.62, s * 0.16, 0.78], [0.64, s * 0.16, 0.02], 0.085, W, s < 0 ? MAT.legA : MAT.legB, 0.05);
    tube(g, [-0.8, s * 0.17, 0.85], [-0.84, s * 0.17, 0.02], 0.1, W, s < 0 ? MAT.legB : MAT.legA, 0.05);
  }
  tube(g, [-1.0, 0, 1.2], [-1.08, 0, 0.62], 0.025, W, 0, 0.02), ball(g, -1.08, 0, 0.55, 0.05, HAIR, 0, 1.8);
  return g;
}
function pole() {
  const g = new Geo(600), C = [0.62, 0.6, 0.56];

  g.lathe(0, 0, 0, [[0.17, 0], [0.1, 8.6]], 6, C, MAT.concrete);
  g.box(-0.05, 0.05, -0.9, 0.9, 8.1, 8.2, [0.35, 0.35, 0.36], MAT.metal, "");
  for (const y of [-0.8, 0, 0.8]) g.lathe(0, y, y ? 8.2 : 8.6, [[0.05, 0], [0.06, 0.06], [0.03, 0.16]], 6, [0.75, 0.74, 0.7], MAT.gloss);
  tube(g, [0, 0, 6.4], [0, 1.5, 7.0], 0.03, [0.45, 0.46, 0.47], MAT.metal);
  g.box(-0.1, 0.1, 1.35, 1.95, 6.96, 7.06, [0.7, 0.7, 0.7], MAT.metal, ""), g.quad([-0.08, 1.4, 6.95], [0.08, 1.4, 6.95], [0.08, 1.92, 6.95], [-0.08, 1.92, 6.95], [0, 0, -1], [1, 0.9, 0.7], MAT.lamp);
  return g;
}
/** Coconut palm, 9 m; instances scale it. */
function palm() {
  const g = new Geo(3000), B = [0.42, 0.36, 0.29];
  const c = (t) => [0.9 * t * t, 0.25 * t * t, 7.4 * t];
  g.loft(Array.from({ length: 9 }, (_, i) => { const t = i / 8, p = c(t), r = 0.17 - 0.07 * t + (i ? 0 : 0.09); return Array.from({ length: 8 }, (_, k) => [p[0] + Math.cos(k * 0.7854) * r, p[1] + Math.sin(k * 0.7854) * r, p[2]]); }), B, 0);
  const top = c(1);
  for (let i = 0; i < 18; i++) {
    const a = i * 2.3999, up = 0.95 - (i / 18) * 1.35, L = 2.9, col = i > 14 ? [0.42, 0.36, 0.18] : [0.2 + 0.05 * (i % 3), 0.34 + 0.04 * (i % 2), 0.1];
    let p = [...top], el = up;
    for (let s = 0; s < 6; s++) {
      const q = [p[0] + Math.cos(a) * Math.cos(el) * (L / 6), p[1] + Math.sin(a) * Math.cos(el) * (L / 6), p[2] + Math.sin(el) * (L / 6)];
      const w0 = 0.42 * Math.sin(((s + 0.35) / 6.6) * Math.PI), w1 = 0.42 * Math.sin(((s + 1.35) / 6.6) * Math.PI), n = [-Math.cos(a) * Math.sin(el), -Math.sin(a) * Math.sin(el), Math.cos(el)];
      for (const y of [-1, 1]) g.quad(p, q, [q[0] - Math.sin(a) * w1 * y, q[1] + Math.cos(a) * w1 * y, q[2] - w1 * 0.45], [p[0] - Math.sin(a) * w0 * y, p[1] + Math.cos(a) * w0 * y, p[2] - w0 * 0.45], n, col, MAT.frond);
      p = q;
      el -= 0.3;
    }
  }
  for (let i = 0; i < 6; i++) ball(g, top[0] + Math.cos(i) * 0.25, top[1] + Math.sin(i) * 0.25, top[2] - 0.2, 0.13, [0.42, 0.45, 0.16]);
  return g;
}
/** Painted tower over a temple's shrine: stepped tiers under a rounded crown. */
function temple() {
  const g = new Geo(4000), P = [[0.93, 0.78, 0.42], [0.86, 0.5, 0.36], [0.45, 0.66, 0.72], [0.92, 0.86, 0.72], [0.8, 0.42, 0.5]];
  let z = 0, w = 2.1;
  for (let t = 0; t < 5; t++) {
    const h = 1.15 - t * 0.09;
    g.box(-w, w, -w, w, z, z + h * 0.72, P[t], MAT.plaster, "");
    g.box(-w - 0.13, w + 0.13, -w - 0.13, w + 0.13, z + h * 0.72, z + h * 0.86, [0.95, 0.9, 0.78], MAT.plaster, "");
    for (let i = 0; i < 5; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const s = (i / 4 - 0.5) * 1.8 * w, x = dx ? dx * w : s, y = dy ? dy * w : s;
      g.lathe(x, y, z + h * 0.1, [[0.13, 0], [0.17, 0.2], [0.1, 0.4], [0.12, 0.5], [0.01, 0.66]], 6, P[(t + i + 1) % 5], 0);
    }
    z += h * 0.86, (w *= 0.82);
  }
  g.lathe(0, 0, z, [[w, 0], [w * 1.12, 0.35], [w * 0.95, 0.8], [w * 0.45, 1.15], [0.12, 1.25]], 16, [0.93, 0.78, 0.42], MAT.gloss, 0.08);
  g.lathe(0, 0, z + 1.22, [[0.1, 0], [0.22, 0.15], [0.12, 0.32], [0.16, 0.42], [0.01, 0.8]], 10, [0.9, 0.68, 0.2], MAT.metal);
  return g;
}
function mosque() {
  const g = new Geo(3000), W = [0.93, 0.93, 0.89], G = [0.18, 0.48, 0.32];
  g.lathe(0, 0, 0, [[2.0, 0], [2.0, 0.9], [2.15, 1.0], [2.3, 1.7], [2.05, 2.6], [1.3, 3.4], [0.4, 3.9], [0.1, 4.2]], 20, G, MAT.gloss);
  g.lathe(0, 0, 4.1, [[0.1, 0], [0.2, 0.2], [0.05, 0.5], [0.02, 1]], 8, [0.9, 0.7, 0.25], MAT.metal);
  for (const x of [-3.6, 3.6]) for (const y of [-3.6, 3.6]) {
    g.lathe(x, y, 0, [[0.42, 0], [0.36, 3.6], [0.62, 3.8], [0.62, 4.1], [0.34, 4.12], [0.32, 5.2], [0.46, 5.3]], 10, W, MAT.plaster);
    g.lathe(x, y, 5.3, [[0.4, 0], [0.48, 0.35], [0.3, 0.8], [0.03, 1.3]], 10, G, MAT.gloss);
  }
  return g;
}
function church() {
  const g = new Geo(2000), S = [0.24, 0.23, 0.23], R = [0.62, 0.24, 0.17];
  // pitched roof along x, bell tower at the front
  for (const s of [-1, 1]) g.quad([-5, s * 3.2, 0], [3.4, s * 3.2, 0], [3.4, 0, 2.7], [-5, 0, 2.7], [0, s * 0.64, 0.77], R, MAT.sheet);
  for (const x of [-4.9, 3.3]) g.quad([x, -3.1, 0], [x, 3.1, 0], [x, 0, 2.65], [x, 0, 2.65], [Math.sign(x), 0, 0], S, MAT.plaster);
  g.box(2.6, 4.8, -1.1, 1.1, -1, 4.4, S, MAT.plaster, "");
  g.box(2.45, 4.95, -1.25, 1.25, 4.4, 4.65, R, MAT.plaster, "");
  for (const [x, y] of [[4.82, 0], [2.58, 0]]) g.quad([x, y - 0.4, 2.4], [x, y + 0.4, 2.4], [x, y + 0.4, 3.8], [x, y - 0.4, 3.8], [Math.sign(x - 3.7), 0, 0], [0.16, 0.14, 0.13], 0);
  for (const s of [-1, 1]) g.quad([3.3, s * 1.12, 2.4], [4.1, s * 1.12, 2.4], [4.1, s * 1.12, 3.8], [3.3, s * 1.12, 3.8], [0, s, 0], [0.16, 0.14, 0.13], 0);
  for (const x of [2.55, 4.85]) for (const y of [-1.15, 1.15]) g.box(x - 0.28, x + 0.28, y - 0.28, y + 0.28, 4.65, 5.7, R, MAT.plaster, ""), g.lathe(x, y, 5.7, [[0.36, 0], [0.02, 0.9]], 6, R, 0);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.box(2.95 + i * 0.42, 3.17 + i * 0.42, s * 1.18 - 0.08, s * 1.18 + 0.08, 4.65, 5.1, R, 0, ""), g.box(3.7 + s * 1.18 - 0.08, 3.7 + s * 1.18 + 0.08, -0.74 + i * 0.42, -0.52 + i * 0.42, 4.65, 5.1, R, 0, "");
  g.box(3.62, 3.78, -0.08, 0.08, 4.65, 7.2, [0.95, 0.2, 0.15], MAT.lamp, ""), g.box(3.62, 3.78, -0.5, 0.5, 6.3, 6.46, [0.95, 0.2, 0.15], MAT.lamp, "");
  return g;
}
const guard = (g) => (g.i.some((i) => i >= g.n) ? new Geo() : g);
export const PROPS = { car: () => car(false), suv: () => car(true), auto, bike: () => bike(false), pair: () => bike(true), bus, lorry, man: () => person(false), woman: () => person(true), bull, pole, palm, temple, mosque, church };
export const make = (name) => guard(PROPS[name]());
