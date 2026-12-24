// Poles, palms and roof pieces, modelled in code: z is up, metres.
import { Geo, MAT } from "./geo.js";

export const tube = (g, a, b, r, col, m = 0, r2 = r) => {
  const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d) || 1, u = d.map((v) => v / l);
  const s = Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let e = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]];
  const el = Math.hypot(...e);
  e = e.map((v) => v / el);
  const f = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  g.loft([[a, r], [b, r2]].map(([p, q]) => Array.from({ length: 7 }, (_, i) => p.map((v, k) => v + (e[k] * Math.cos(i * 0.8976) + f[k] * Math.sin(i * 0.8976)) * q))), col, m);
};
export const ball = (g, x, y, z, r, col, m = 0, k = 1) => g.lathe(x, y, z, Array.from({ length: 7 }, (_, i) => [Math.max(0.001, Math.sin((i / 6) * Math.PI)) * r, -Math.cos((i / 6) * Math.PI) * r * k]), 10, col, m);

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
/** Concrete bench with a back, as on town pavements. */
function bench() {
  const g = new Geo(400), C = [0.62, 0.6, 0.56], W = [0.55, 0.42, 0.28];
  g.box(-0.85, 0.85, -0.28, 0.28, 0.38, 0.48, W, MAT.concrete, "");
  g.box(-0.85, 0.85, 0.2, 0.3, 0.48, 0.92, W, MAT.concrete, "");
  for (const x of [-0.7, 0.7]) g.box(x - 0.06, x + 0.06, -0.24, 0.24, 0, 0.4, C, MAT.concrete);
  return g;
}
/** Open bus shelter with a sheet roof, common on Kurnool Road and Trunk Road. */
function shelter() {
  const g = new Geo(800), P = [0.42, 0.44, 0.46], R = [0.55, 0.22, 0.16];
  for (const x of [-1.6, 1.6]) for (const y of [-0.7, 0.7]) g.lathe(x, y, 0, [[0.07, 0], [0.06, 2.45]], 6, P, MAT.metal);
  g.quad([-1.8, -0.85, 2.45], [1.8, -0.85, 2.45], [1.8, 0.85, 2.62], [-1.8, 0.85, 2.62], [0, -0.2, 1], R, MAT.sheet);
  g.box(-1.7, 1.7, 0.62, 0.72, 0.4, 2.4, [0.72, 0.78, 0.82], MAT.glass, "");
  g.box(-0.7, 0.7, -0.22, 0.22, 0.38, 0.48, [0.55, 0.42, 0.28], MAT.concrete, "");
  return g;
}
const guard = (g) => (g.i.some((i) => i >= g.n) ? new Geo() : g);
export const PROPS = { pole, palm, temple, mosque, church, bench, shelter };
export const make = (name) => guard(PROPS[name]());
