// The SSN / RGUKT Ongole campus. The plan is traced from the May 2025 satellite
// photo; storeys, arches, domes, gate, walls and gardens follow photographs of
// the campus. Heights and small details are estimates.
import { Geo, MAT } from "./geo.js";
import { ball, tube } from "./props.js";

export const CENTRE = [79.96907, 15.53777];
const WHITE = [0.99, 0.97, 0.92], SHADE = [0.62, 0.6, 0.57], DARK = [0.3, 0.29, 0.29], DOOR = [0.4, 0.13, 0.1], RED = [0.8, 0.22, 0.2], PINK = [0.9, 0.72, 0.66];
const GOLD = [0.82, 0.62, 0.16], ROSE = [0.9, 0.6, 0.63], SKY = [0.68, 0.82, 0.88], TEAL = [0.1, 0.24, 0.22], STEEL = [0.55, 0.52, 0.58], ORANGE = [0.78, 0.27, 0.1];
export const PAINTS = [[0.93, 0.8, 0.27], [0.2, 0.62, 0.36], [0.88, 0.5, 0.36]]; // yellow, green, salmon

// Plan positions are pixels of the z18 photo whose corner is tile 189301/119614.
// The photo lies 6.2 m west of the mapped streets here, so everything moves east.
const PX = 0.5972 * Math.cos((CENTRE[1] * Math.PI) / 180);
const N18 = 2 ** 18 * 256;
const PC = [((CENTRE[0] + 180) / 360) * N18 - 189301 * 256, ((1 - Math.asinh(Math.tan((CENTRE[1] * Math.PI) / 180)) / Math.PI) / 2) * N18 - 119614 * 256];
export const plan = (x, y) => [(x - PC[0]) * PX + 6.2, (y - PC[1]) * PX - 0.3];
const span = (a, b) => {
  const A = plan(...a), B = plan(...b);
  return { A, B, L: Math.hypot(B[0] - A[0], B[1] - A[1]), a: Math.atan2(B[1] - A[1], B[0] - A[0]) };
};

// ------------------------------------------------------------ shared pieces
const DOME = [[0.96, 0], [1.03, 0.1], [1.03, 0.32], [0.96, 0.58], [0.8, 0.84], [0.56, 1.03], [0.3, 1.15], [0.15, 1.21], [0.11, 1.3], [0.2, 1.37], [0.22, 1.47], [0.12, 1.57], [0.14, 1.66], [0.02, 1.98]];
/** Round pavilion under a dome: a drum with lancet openings and a deep cornice. */
function chhatri(g, x, y, z, r, near, col = WHITE, lantern = false) {
  const n = near ? 10 : 8, h = r * 1.35, seg = near ? 20 : 12;
  g.lathe(x, y, z, [[r * 1.16, 0], [r * 1.16, 0.18], [r * 1.02, 0.26], [r * 1.02, 0.7]], seg, col, MAT.plaster);
  g.lathe(x, y, z, [[r * 0.8, 0.5], [r * 0.8, h + 0.3]], seg, DARK, 0);
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n) * 6.28319;
    g.lathe(x + Math.cos(t) * r * 0.92, y + Math.sin(t) * r * 0.92, z + 0.6, [[r * 0.13, 0], [r * 0.085, r * 0.25], [r * 0.085, h - r * 0.55], [r * 0.24, h - 0.28]], near ? 6 : 4, col, MAT.plaster);
  }
  g.lathe(x, y, z + h, [[r * 0.98, 0], [r * 1.04, r * 0.26], [r * 1.18, r * 0.32], [r * 1.18, r * 0.42], [r * 0.98, r * 0.5]], seg, col, MAT.plaster);
  g.lathe(x, y, z + h + r * 0.48, (lantern ? DOME.slice(0, 7) : DOME).map(([a, b]) => [a * r, b * r]), seg, col, MAT.plaster);
  if (lantern) {
    const k = r * 0.2, top = z + h + r * 1.6;
    g.lathe(x, y, top, [[k * 1.4, 0], [k * 1.4, k * 0.4], [k * 0.8, k * 0.5], [k * 0.8, k * 2], [k * 1.3, k * 2.1], [k * 1.2, k * 2.5], [k * 0.7, k * 3.2], [k * 0.2, k * 3.6], [k * 0.25, k * 4], [0.02, k * 5]], 10, col, MAT.plaster);
  }
}
/** Outline of a three-lobed arch, half width 1 and height 1: [across, up]. */
const LOBES = [-1, -0.93, -0.8, -0.7, -0.55, -0.36, -0.15, 0, 0.15, 0.36, 0.55, 0.7, 0.8, 0.93, 1].map((t) => {
  const u = Math.abs(t);
  return [t, u >= 0.7 ? 0.32 * Math.sqrt(Math.max(0, 1 - ((u - 0.7) / 0.3) ** 2)) : 0.32 + 0.68 * Math.sqrt(1 - (u / 0.7) ** 2) ** 0.9];
});
const BOW = [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1];

/** Floors of arches along x from x0 to x1, looking out along dir. */
function arcade(g, x0, x1, face, dir, floors, near, o = {}) {
  const bays = Math.max(1, Math.round((x1 - x0) / (o.w ?? 2.85))), w = (x1 - x0) / bays, h0 = o.h ?? 3.65, layer = o.layer ?? 0, zz = o.z ?? 0, top = zz + floors * h0;
  if (!near) {
    // From afar: a drawing of the same arches (see facade() below).
    const q = (x, z, u, v) => g.v(x, face, z, 0, dir, 0, [u / 255, v / 255, layer / 255], MAT.arcade), s = q(x0, zz, 0, 0);
    q(x1, zz, bays, 0), q(x1, top, bays, floors), q(x0, top, 0, floors);
    g.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
    if (!o.bare) g.box(x0, x1, face - 0.15, face + 0.15, top, top + 1.05, WHITE, MAT.plaster);
    return;
  }
  const deep = o.deep ?? 2.1, back = face - dir * deep, pier = o.pier ?? 0.2, half = w / 2 - pier, bow = o.bow ?? 0.5, tall = layer === 2;
  for (let f = 0; f < floors; f++) {
    const z = zz + f * h0, H = h0, spring = o.spring ?? 2.05, rise = o.rise ?? 1.0;
    g.quad([x0, back, z], [x1, back, z], [x1, back, z + H], [x0, back, z + H], [0, dir, 0], SHADE, MAT.plaster);
    g.quad([x0, back, z + H - 0.03], [x1, back, z + H - 0.03], [x1, face, z + H - 0.03], [x0, face, z + H - 0.03], [0, 0, -1], SHADE, MAT.plaster);
    g.quad([x0, back, z + 0.03], [x1, back, z + 0.03], [x1, face, z + 0.03], [x0, face, z + 0.03], [0, 0, 1], [0.6, 0.57, 0.54], MAT.concrete);
    for (let b = 0; b < bays; b++) {
      const cx = x0 + (b + 0.5) * w;
      const flat = (a, e, z0, z1, c, m = 0, d = 0.03) => g.quad([cx + a, back + dir * d, z + z0], [cx + e, back + dir * d, z + z0], [cx + e, back + dir * d, z + z1], [cx + a, back + dir * d, z + z1], [0, dir, 0], c, m);
      if (o.open && !f) flat(-half, half, 0, H - 0.4, [0.16, 0.13, 0.12]);
      else if ((b * 7 + f * 3) % 5 === 0) flat(-0.52, 0.52, 0.03, 2.15, DOOR);
      else flat(-0.72, 0.72, 0.85, 2.15, [0.2, 0.15, 0.14]), flat(-0.62, -0.03, 0.95, 2.05, [0.1, 0.11, 0.13, 60], MAT.glass, 0.05), flat(0.03, 0.62, 0.95, 2.05, [0.1, 0.11, 0.13, 60], MAT.glass, 0.05);
      if (tall) flat(-0.6, 0.6, 3.75, 5.75, DOOR), rail(g, cx - half, cx + half, back + dir * 0.9, dir, z + 3.65), g.box(cx - w / 2, cx + w / 2, Math.min(back, back + dir), Math.max(back, back + dir), z + 3.45, z + 3.65, WHITE, MAT.plaster, "");
      // the wall round the arch, its underside and a raised lip
      const arc = LOBES.map(([t, v]) => [cx + t * half, z + spring + v * rise]), t0 = z + H;
      for (let i = 0; i + 1 < arc.length; i++) {
        const [ax, az] = arc[i], [bx, bz] = arc[i + 1], k = 1.05, up = 0.1;
        g.quad([ax, face, az], [bx, face, bz], [bx, face, t0], [ax, face, t0], [0, dir, 0], WHITE, MAT.plaster);
        g.quad([ax, face, az], [bx, face, bz], [bx, face - dir * 0.3, bz], [ax, face - dir * 0.3, az], [bz - az, 0, ax - bx], SHADE, MAT.plaster);
        g.quad([ax, face + dir * 0.05, az], [bx, face + dir * 0.05, bz], [cx + (bx - cx) * k, face + dir * 0.05, bz + up], [cx + (ax - cx) * k, face + dir * 0.05, az + up], [0, dir, 0], WHITE, MAT.matte);
      }
      if (f || o.plinth === false) {
        if (!(o.open && !f)) balcony(g, cx, w, face, dir, z, bow);
      } else if (!o.open) g.box(cx - w / 2, cx + w / 2, face - 0.12, face + 0.12, 0, 0.95, WHITE, MAT.plaster), g.box(cx - w / 2, cx + w / 2, face - 0.17, face + 0.17, 0.95, 1.05, WHITE, MAT.plaster, "");
    }
    for (let b = 0; b <= bays; b++) {
      const cx = x0 + b * w;
      g.box(cx - pier, cx + pier, face - 0.17, face + 0.17, z, z + 1.05, WHITE, MAT.plaster, "zZ");
      g.lathe(cx, face, z, [[pier, 1.05], [pier * 0.8, 1.15], [pier * 0.75, spring - 0.25], [pier * 1.15, spring - 0.12], [pier * 1.25, spring + 0.02]], 8, WHITE, MAT.plaster);
      g.box(cx - pier - 0.02, cx + pier + 0.02, face - 0.2, face + 0.2, z + spring, z + H, WHITE, MAT.plaster, "zZ");
    }
  }
  if (o.bare) return;
  // roof edge: bowed panels between pointed posts
  for (let b = 0; b < bays; b++) balcony(g, x0 + (b + 0.5) * w, w, face, dir, top, bow, true);
  for (let b = 0; b <= bays; b++) g.box(x0 + b * w - 0.17, x0 + b * w + 0.17, face - 0.17, face + 0.17, top, top + 1.1, WHITE, MAT.plaster), g.lathe(x0 + b * w, face, top + 1.1, [[0.2, 0], [0.22, 0.1], [0.1, 0.22], [0.14, 0.36], [0.02, 0.75]], 6, WHITE, 0);
}
/** One bowed balcony: moulded slab, solid sides, turned posts in the middle. */
function balcony(g, cx, w, face, dir, z, bow, solid = false) {
  const at = (u) => [cx + (u - 0.5) * w, face + dir * (0.14 + bow * (1 - (2 * u - 1) ** 2))];
  for (let i = 0; i + 1 < BOW.length; i++) {
    const [ax, ay] = at(BOW[i]), [bx, by] = at(BOW[i + 1]), n = [(by - ay) * -dir * dir, (bx - ax) * dir, 0], mid = i > 0 && i < 5 && !solid;
    const band = (z0, z1, out, m = MAT.plaster) => g.quad([ax, ay + dir * out, z0], [bx, by + dir * out, z0], [bx, by + dir * out, z1], [ax, ay + dir * out, z1], n, WHITE, m);
    band(z - 0.34, z - 0.02, 0.1), band(z - 0.02, z + 0.22, 0), band(z + 0.22, z + 0.86, 0, mid ? MAT.rail : MAT.plaster), band(z + 0.86, z + 1.02, 0.07);
    g.quad([ax, face, z + 0.05], [bx, face, z + 0.05], [bx, by, z + 0.05], [ax, ay, z + 0.05], [0, 0, 1], SHADE, 0);
    g.quad([ax, face, z - 0.34], [bx, face, z - 0.34], [bx, by + dir * 0.1, z - 0.34], [ax, ay + dir * 0.1, z - 0.34], [0, 0, -1], SHADE, 0);
    g.quad([ax, ay + dir * 0.07, z + 1.02], [bx, by + dir * 0.07, z + 1.02], [bx, by - dir * 0.1, z + 1.02], [ax, ay - dir * 0.1, z + 1.02], [0, 0, 1], WHITE, 0);
  }
}
function rail(g, x0, x1, y, dir, z, col = WHITE) {
  g.quad([x0, y, z], [x1, y, z], [x1, y, z + 0.82], [x0, y, z + 0.82], [0, dir, 0], col, MAT.rail);
  g.box(x0, x1, y - 0.07, y + 0.07, z + 0.78, z + 0.9, col, MAT.plaster, "xXz");
}
/** Square tower with small arched windows and a dome on top. */
function tower(g, x, y, s, z0, z1, r, near, dome = true) {
  g.box(x - s, x + s, y - s, y + s, z0, z1, WHITE, MAT.plaster);
  for (let z = z0 + 1.1; z + 1.6 < z1; z += 3.65)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const e = s + 0.03, w = 0.5, p = (a, b) => [x + dx * e + (dy ? a : 0), y + dy * e + (dx ? a : 0), z + b];
      g.quad(p(-w, 0), p(w, 0), p(w, 1.5), p(-w, 1.5), [dx, dy, 0], [0.24, 0.13, 0.12], 0);
      if (near) g.box(x + dx * e - (dy ? 0.7 : 0.12), x + dx * e + (dy ? 0.7 : 0.12), y + dy * e - (dx ? 0.7 : 0.12), y + dy * e + (dx ? 0.7 : 0.12), z + 1.6, z + 1.72, WHITE, 0, "");
    }
  g.box(x - s - 0.2, x + s + 0.2, y - s - 0.2, y + s + 0.2, z1 - 0.1, z1 + 0.14, WHITE, MAT.plaster, "");
  if (near) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.lathe(x + a * s, y + b * s, z1 + 0.1, [[0.22, 0], [0.24, 0.5], [0.1, 0.62], [0.14, 0.8], [0.02, 1.2]], 6, WHITE, 0);
  if (dome) chhatri(g, x, y, z1 + 0.1, r, near);
}

// ------------------------------------------------------------------ blocks
/** kind: long (four arcaded floors), south (two-storey arches below), trio (three large domes). */
function block(g, sp, width, kind, near) {
  const { A, L, a } = sp, W = width / 2, south = kind === "south", h = 3.65, H = south ? 7.6 + h : 4 * h, m = kind === "trio" ? 5.2 : 3.1, c0 = L / 2 - m, c1 = L / 2 + m;
  g.at(A[0], A[1], 0, a);
  const end = south ? 4.6 : 0;
  for (const dir of [1, -1]) {
    const y = W * dir;
    for (const [x0, x1] of [[end, c0], [c1, L - end]]) {
      if (south) {
        arcade(g, x0, x1, y, dir, 1, near, { w: 4.9, h: 7.6, spring: 4.6, rise: 2.3, layer: 2, pier: 0.34, bare: true });
        arcade(g, x0, x1, y, dir, 1, near, { z: 7.6, plinth: false, w: 2.45 });
      } else arcade(g, x0, x1, y, dir, 4, near);
    }
    // the middle steps forward and climbs one storey higher
    arcade(g, c0, c1, y + dir * 1.3, dir, Math.round(H / h) + 1, near, { w: 2 * m, h: (H + h) / (Math.round(H / h) + 1), layer: 1, bow: 0.8, pier: 0.42, deep: 3.2, open: true, bare: true, rise: 1.05 });
    for (const x of [c0, c1]) g.box(x - 0.25, x + 0.25, Math.min(y, y + dir * 1.45), Math.max(y, y + dir * 1.45), 0, H + h, WHITE, MAT.plaster, "z");
    g.box(c0 + 0.5, c1 - 0.5, Math.min(y + dir * 1.2, y + dir * 4.6), Math.max(y + dir * 1.2, y + dir * 4.6), 0, 0.16, ORANGE, MAT.matte);
  }
  // ends
  for (const [x, n] of [[0, -1], [L, 1]]) {
    g.box(x - 0.15, x + 0.15, -W, W, 0, H + 1.05, WHITE, MAT.plaster);
    if (!south)
      for (let z = 1; z < H - 1; z += h)
        for (const k of [-0.5, 0, 0.5]) {
          const e = x + n * 0.18;
          g.quad([e, k * W * 1.1 - 0.5, z], [e, k * W * 1.1 + 0.5, z], [e, k * W * 1.1 + 0.5, z + 1.6], [e, k * W * 1.1 - 0.5, z + 1.6], [n, 0, 0], [0.24, 0.13, 0.12], 0);
          if (near) g.box(e - 0.12, e + 0.12, k * W * 1.1 - 0.7, k * W * 1.1 + 0.7, z + 1.7, z + 1.84, WHITE, 0, "");
        }
  }
  // roof: weathered slab, stair heads and tanks
  g.quad([0, -W, H + 0.06], [L, -W, H + 0.06], [L, W, H + 0.06], [0, W, H + 0.06], [0, 0, 1], [0.69, 0.64, 0.56], MAT.roof);
  g.quad([c0, -W - 1.3, H + h], [c1, -W - 1.3, H + h], [c1, W + 1.3, H + h], [c0, W + 1.3, H + h], [0, 0, 1], [0.72, 0.68, 0.61], MAT.roof);
  for (const t of [0.2, 0.33, 0.68, 0.82]) if (L > 45) g.box(L * t - 1, L * t + 1, -1, 0.9, H, H + 1.1, [0.82, 0.8, 0.76], MAT.plaster);
  if (near) {
    g.lathe(L * 0.28, 0.4, H + 0.1, [[1.15, 0], [1.15, 0.3], [1.32, 0.4], [1.32, 1.85], [1.1, 1.98], [0.18, 2.08]], 12, [0.78, 0.8, 0.82], MAT.metal);
    g.lathe(L * 0.72, -0.3, H + 0.1, [[1.05, 0], [1.05, 0.28], [1.22, 0.38], [1.22, 1.7], [1.02, 1.82], [0.16, 1.92]], 12, [0.76, 0.78, 0.8], MAT.metal);
  }
  if (kind === "trio") {
    g.box(L / 2 - 4, L / 2 + 4, -W + 1, W - 1, H + h, H + h + 1.6, WHITE, MAT.plaster);
    chhatri(g, L / 2, 0, H + h + 1.6, 3.2, near);
    for (const x of [3.2, L - 3.2]) tower(g, x, 0, 3.1, H, H + 4.2, 2.3, near);
  } else {
    // side pavilions on the bays next to the middle, then the main dome
    for (const x of [c0 - 1.5, c1 + 1.5]) for (const s of [-1, 1]) {
      g.box(x - 1.45, x + 1.45, s * (W - 1.35) - 1.45, s * (W - 1.35) + 1.45, H, H + h, WHITE, MAT.plaster);
      for (const [dx, dy] of [[0, s], [x < L / 2 ? -1 : 1, 0]]) {
        const p = (u, z) => [x + dx * 1.48 + (dy ? u : 0), s * (W - 1.35) + dy * 1.48 + (dx ? u : 0), H + z];
        g.quad(p(-0.72, 1.6), p(0.72, 1.6), p(0.72, 2.5), p(-0.72, 2.5), [dx, dy, 0], [0.3, 0.14, 0.12], 0);
      }
      chhatri(g, x, s * (W - 1.35), H + h, 1.35, near);
    }
    g.box(L / 2 - 2.6, L / 2 + 2.6, -2.6, 2.6, H + h, H + h + 2.3, WHITE, MAT.plaster);
    chhatri(g, L / 2, 0, H + h + 2.3, 2.1, near, WHITE, true);
    if (south) for (const x of [2.3, L - 2.3]) for (const y of [-W + 2.1, W - 2.1]) tower(g, x, y, 2.3, 0, H + 3.4, 1.4, near);
    else for (const x of [1.6, L - 1.6]) for (const y of [-W + 1.5, W - 1.5]) tower(g, x, y, 1.45, H, H + 2.6, 1.2, near);
  }
  g.at();
}

// --------------------------------------------------------------- the gate
/** Round disc or drum lying on its side, axis along y. */
function drum(g, x, z, r, y0, y1, col, m = 0) {
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28319, b = ((i + 1) / n) * 6.28319, p = (t, y) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r];
    g.quad(p(a, y0), p(b, y0), p(b, y1), p(a, y1), [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)], col, m);
    for (const [y, d] of [[y0, -1], [y1, 1]]) g.quad([x, y, z], p(a, y), p(b, y), p(b, y), [0, d, 0], col, m);
  }
}
function path(g, pts, r, col, m = 0, r2 = r) {
  for (let i = 0; i + 1 < pts.length; i++) tube(g, pts[i], pts[i + 1], r + ((r2 - r) * i) / (pts.length - 1), col, m, r + ((r2 - r) * (i + 1)) / (pts.length - 1)), i && ball(g, ...pts[i], r + ((r2 - r) * i) / (pts.length - 1), col, m);
}
/** An elephant climbing the arch; s = -1 left, 1 right. */
function elephant(g, s) {
  const t = 0.62, c = Math.cos(t), d = Math.sin(t), E = (u, v, y = 0) => [s * (3.35 - u * c + v * d), y, 7.95 + u * d + v * c];
  const skin = STEEL, rings = [[-1.25, 0.25], [-1.1, 0.5], [-0.7, 0.68], [-0.1, 0.7], [0.45, 0.62], [0.8, 0.45], [0.95, 0.25]];
  g.loft(rings.map(([u, r]) => Array.from({ length: 12 }, (_, i) => E(u, Math.sin(i * 0.5236) * r, Math.cos(i * 0.5236) * r * 0.8))), skin, 1);
  g.loft([[-0.6, 0.72], [-0.1, 0.74], [0.35, 0.68]].map(([u, r]) => Array.from({ length: 9 }, (_, i) => E(u, Math.cos((i - 4) * 0.42) * r, Math.sin((i - 4) * 0.42) * r * 0.84))), [0.62, 0.66, 0.32], 0, false);
  ball(g, ...E(1.15, 0.42), 0.48, skin, 1);
  path(g, [E(1.45, 0.35), E(1.85, 0.6), E(2.15, 1.05), E(2.3, 1.5)], 0.2, skin, 1, 0.07);
  for (const y of [-1, 1]) {
    g.quad(E(1.05, 0.75, y * 0.42), E(0.75, 0.55, y * 0.72), E(0.8, -0.05, y * 0.7), E(1.1, 0.05, y * 0.45), [0, y, 0.1], [0.62, 0.55, 0.62], 0);
    tube(g, E(1.4, 0.15, y * 0.2), E(1.85, 0.2, y * 0.26), 0.05, [0.95, 0.93, 0.85], 1, 0.02);
    for (const u of [-0.85, 0.5]) tube(g, E(u, -0.3, y * 0.38), [E(u, 0)[0] + s * (u < 0 ? 0.1 : -0.15), y * 0.38, E(u, 0)[2] - 1.15], 0.2, skin, 1, 0.17);
  }
  tube(g, E(-1.2, 0.2), E(-1.55, -0.3), 0.05, skin);
}
const LETTERS = {
  S: [[0.42, 1.28], [0.18, 1.45], [-0.18, 1.45], [-0.42, 1.24], [-0.38, 0.95], [0, 0.76], [0.38, 0.58], [0.42, 0.26], [0.18, 0.05], [-0.18, 0.05], [-0.42, 0.22]],
  N: [[-0.38, 0.03], [-0.38, 1.47], [0.38, 0.03], [0.38, 1.47]],
};
function gate(g, near) {
  const { A, B, a, L } = span([929, 377], [957.5, 382.5]), mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  g.at(...mid, 0, a);
  const seg = near ? 18 : 10;
  for (const s of [-1, 1]) {
    // banded pillars
    const x = s * 4.3;
    for (const [z0, z1, r0, r1, col] of [[0, 0.8, 0.62, 0.62, TEAL], [0.8, 1.35, 0.72, 0.56, ROSE], [1.35, 2.2, 0.54, 0.54, TEAL], [2.2, 2.55, 0.6, 0.6, GOLD], [2.55, 2.8, 0.55, 0.55, PINK], [2.8, 3.15, 0.6, 0.6, GOLD], [3.15, 4.2, 0.54, 0.54, TEAL], [4.2, 5.0, 0.56, 0.66, ROSE], [5.0, 5.75, 0.62, 0.82, PINK]])
      g.lathe(x, 0, z0, [[r0, 0], [(r0 + r1) / 2 + 0.03, (z1 - z0) / 2], [r1, z1 - z0], [0.3, z1 - z0]], seg, col, 1);
    drum(g, s * 4.95, 6.15, 0.62, -0.42, 0.42, GOLD, 1), drum(g, s * 4.95, 6.15, 0.42, -0.46, 0.46, ROSE);
    elephant(g, s);
    // gatehouse
    const h = (L / 2) * s, w = 2.1;
    g.box(h - w, h + w, -w, w, 0, 4.5, SKY, MAT.plaster);
    for (const cx of [-w, w]) for (const cy of [-w, w]) g.box(h + cx - 0.22, h + cx + 0.22, cy - 0.22, cy + 0.22, 0, 4.4, [0.78, 0.86, 0.88], MAT.plaster), g.lathe(h + cx, cy, 4.75, [[0.2, 0], [0.38, 0.12], [0.42, 0.4], [0.3, 0.75], [0.05, 1.15], [0.01, 1.35]], 10, GOLD, 1);
    g.box(h - w - 0.35, h + w + 0.35, -w - 0.35, w + 0.35, 4.4, 4.75, PINK, MAT.plaster, "");
    for (const f of [-1, 1]) {
      const y = f * (w + 0.03), q = (x0, x1, z0, z1, c, m = 0, k = 0) => g.quad([h + x0, y + f * k, z0], [h + x1, y + f * k, z0], [h + x1, y + f * k, z1], [h + x0, y + f * k, z1], [0, f, 0], c, m);
      q(-1.75, 1.75, 3.6, 4.3, [0.9, 0.9, 0.88]), q(-1.55, 1.55, 3.98, 4.14, [0.42, 0.36, 0.16], 0, 0.01), q(-1.55, 1.55, 3.72, 3.86, [0.42, 0.36, 0.16], 0, 0.01);
      q(-0.95, 0.95, 2.05, 3.35, [0.42, 0.15, 0.13]), q(-0.82, -0.32, 2.15, 3.25, [0.1, 0.1, 0.12], MAT.glass, 0.01), q(-0.25, 0.25, 2.15, 3.25, [0.1, 0.1, 0.12], MAT.glass, 0.01), q(0.32, 0.82, 2.15, 3.25, [0.1, 0.1, 0.12], MAT.glass, 0.01);
    }
    g.lathe(h, 0, 4.75, [[1.75, 0], [1.75, 0.5], [1.7, 0.55], [1.7, 1.05], [1.95, 1.2], [1.95, 1.32], [1.7, 1.38]], seg + 6, ROSE, MAT.plaster);
    g.lathe(h, 0, 6.1, [[1.72, 0], [1.86, 0.3], [1.82, 0.75], [1.5, 1.35], [0.95, 1.78], [0.5, 1.98]], seg + 6, SKY, 1);
    g.lathe(h, 0, 8.05, [[0.62, 0], [0.5, 0.15], [0.3, 0.3], [0.14, 0.55], [0.2, 0.7], [0.12, 0.85], [0.16, 1.05], [0.03, 1.9]], 10, GOLD, 1);
  }
  // the arch: an S-curve from scroll to scroll, gold with a rose band
  const curve = Array.from({ length: 25 }, (_, i) => { const x = -4.9 + (i / 24) * 9.8; return [x, 5.85 + 2.0 * (0.5 + 0.5 * Math.cos((x / 4.6) * Math.PI * (Math.abs(x) < 4.6 ? 1 : 0.999)))]; });
  for (let i = 0; i < 24; i++) {
    const [ax, az] = curve[i], [bx, bz] = curve[i + 1], n = [az - bz, 0, bx - ax];
    const strip = (lo, hi, y, col) => {
      for (const f of [-1, 1]) g.quad([ax, f * y, az + lo], [bx, f * y, bz + lo], [bx, f * y, bz + hi], [ax, f * y, az + hi], [0, f, 0], col, 1);
      g.quad([ax, -y, az + hi], [bx, -y, bz + hi], [bx, y, bz + hi], [ax, y, az + hi], n, col, 1);
      g.quad([ax, -y, az + lo], [bx, -y, bz + lo], [bx, y, bz + lo], [ax, y, az + lo], n.map((v) => -v), col, 1);
    };
    strip(0, 0.16, 0.42, GOLD), strip(0.16, 0.34, 0.34, [0.5, 0.42, 0.16]), strip(0.34, 0.48, 0.42, GOLD);
    if (near && i % 2) g.lathe((ax + bx) / 2, 0, (az + bz) / 2 - 0.26, [[0.01, 0], [0.12, 0.27]], 5, GOLD, 1);
  }
  // plume and letters
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) path(g, [[s * 0.1, 0, 8.2], [s * (0.2 + k * 0.22), 0, 8.8 + (3 - k) * 0.18], [s * (0.35 + k * 0.36), 0, 9.1 + (3 - k) * 0.22], [s * (0.55 + k * 0.36), 0, 8.95 + (3 - k) * 0.2]], 0.09, k % 2 ? ROSE : [0.93, 0.88, 0.85], 0, 0.05);
  g.box(-1.75, 1.75, -0.16, 0.16, 9.78, 9.96, GOLD, 1, "");
  for (const [ch, x] of [["S", -1.15], ["S", 0], ["N", 1.15]]) path(g, LETTERS[ch].map(([u, v]) => [-x - u, 0, 9.98 + v]), 0.12, GOLD, 1);
  // gold leaves of the gate, standing ajar
  for (const s of [-1, 1]) {
    const w = 3.6, turn = s < 0 ? 0.95 : 0.16, P = (u, z, d = 0) => [s * (3.72 - u * Math.cos(turn)), u * Math.sin(turn) + d, z], top = (u) => 2.7 + 1.5 * Math.sin((u / w) * 1.5708);
    for (let i = 0; i <= 18; i++) { const u = (i / 18) * w; tube(g, P(u, 0.15), P(u, top(u)), i % 6 ? 0.025 : 0.06, GOLD, MAT.metal); }
    for (const z of [0.2, 0.9, 1.0, 2.4]) tube(g, P(0, z), P(w, z), 0.045, GOLD, MAT.metal);
    if (near) for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const u = 0.3 + i * 0.6, z = 1.35 + j * 0.7; path(g, [0, 1, 2, 3, 4, 5, 6].map((k) => P(u + Math.cos(k * 1.047) * 0.22, z + Math.sin(k * 1.047) * 0.26)), 0.022, GOLD, MAT.metal); }
    path(g, Array.from({ length: 8 }, (_, i) => P((i / 7) * w, top((i / 7) * w))), 0.06, GOLD, MAT.metal);
  }
  g.at();
}
/** Goddess Saraswati with the veena, seated on a lotus, in the middle of the forecourt. */
function statue(g) {
  const [x, y] = plan(948.7, 347.8), { a } = span([929, 377], [957.5, 382.5]), skin = [0.93, 0.89, 0.8], cloth = [0.95, 0.94, 0.9], hair = [0.12, 0.09, 0.08];
  g.at(x, y, 0, a); // she looks along -y, towards the road
  g.lathe(0, 0, 0, [[2.65, 0], [2.65, 0.5], [2.55, 0.56], [0.1, 0.56]], 36, [0.6, 0.25, 0.2], MAT.plaster);
  for (const [n, r, z, k] of [[18, 1.85, 0.56, 1], [16, 1.6, 0.8, 0.9]]) for (let i = 0; i < n; i++) { const t = (i / n) * 6.28319; ball(g, Math.cos(t) * r, Math.sin(t) * r, z, 0.32 * k, i % 2 ? ROSE : PINK, 1, 0.75); }
  g.lathe(0, 0, 0.7, [[1.6, 0], [1.25, 0.3], [0.95, 0.5], [0.95, 0.65], [1.3, 1.05], [1.45, 1.45]], 28, ROSE, 1, 0.05);
  g.lathe(0, 0, 2.12, [[1.45, 0], [1.52, 0.1], [1.45, 0.24], [0.1, 0.26]], 28, GOLD, 1);
  const Z = 2.36;
  // hips, crossed leg, hanging leg with pleats
  ball(g, 0, 0.1, Z + 0.32, 0.72, cloth, MAT.plaster, 0.62);
  path(g, [[-0.35, -0.1, Z + 0.35], [-1.15, -0.6, Z + 0.28], [-0.1, -0.95, Z + 0.26]], 0.34, cloth, MAT.plaster, 0.2);
  path(g, [[0.35, -0.1, Z + 0.4], [0.95, -0.95, Z + 0.32], [0.9, -1.15, Z - 0.75], [0.8, -1.2, Z - 1.35]], 0.34, cloth, MAT.plaster, 0.16);
  ball(g, 0.75, -1.42, Z - 1.42, 0.2, skin, 0, 0.55);
  for (let i = 0; i < 9; i++) tube(g, [-0.35 + i * 0.13, -1.0 - Math.sin(i * 0.39) * 0.12, Z + 0.15], [-0.5 + i * 0.16, -1.22 - Math.sin(i * 0.39) * 0.1, Z - 1.2], 0.08, i % 2 ? cloth : [0.86, 0.85, 0.8], 0, 0.1), ball(g, -0.5 + i * 0.16, -1.22 - Math.sin(i * 0.39) * 0.1, Z - 1.22, 0.1, GOLD);
  // body, sash, neck, head
  g.loft([[0.52, 0.36, 0.5], [0.42, 0.3, 0.85], [0.46, 0.33, 1.15], [0.56, 0.37, 1.45], [0.6, 0.33, 1.7], [0.42, 0.26, 1.88], [0.17, 0.17, 1.98]].map(([rx, ry, z]) => Array.from({ length: 14 }, (_, i) => [Math.cos(i * 0.4488) * rx, Math.sin(i * 0.4488) * ry, Z + z])), skin, MAT.plaster);
  g.lathe(0, 0, Z + 0.5, [[0.58, 0], [0.6, 0.12], [0.5, 0.28]], 16, GOLD, 1);
  path(g, [[0.5, -0.12, Z + 1.75], [0.2, -0.42, Z + 1.35], [-0.25, -0.42, Z + 0.95], [-0.5, -0.2, Z + 0.65]], 0.15, cloth, 0, 0.2);
  for (const r of [0.27, 0.4]) path(g, Array.from({ length: 8 }, (_, i) => { const t = Math.PI + (i / 7) * Math.PI; return [Math.cos(t) * r, -0.24 - Math.abs(Math.sin(t)) * 0.12, Z + 1.88 + Math.sin(t) * r * 1.2]; }), 0.035, GOLD, 1);
  tube(g, [0, 0, Z + 1.9], [0, -0.02, Z + 2.15], 0.15, skin);
  ball(g, 0, -0.02, Z + 2.42, 0.33, skin, MAT.plaster, 1.18);
  ball(g, 0, 0.1, Z + 2.46, 0.37, hair, 0, 1.12);
  ball(g, 0, -0.35, Z + 2.38, 0.05, skin);
  for (const s of [-1, 1]) ball(g, s * 0.12, -0.31, Z + 2.48, 0.045, hair, 0, 0.5), ball(g, s * 0.35, 0, Z + 2.35, 0.09, GOLD, 1), tube(g, [s * 0.3, 0.14, Z + 2.35], [s * 0.42, 0.2, Z + 1.5], 0.14, hair, 0, 0.07);
  ball(g, 0, -0.33, Z + 2.27, 0.06, [0.7, 0.2, 0.18], 0, 0.45), ball(g, 0, -0.35, Z + 2.58, 0.035, [0.7, 0.12, 0.1]);
  g.lathe(0, 0.02, Z + 2.62, [[0.4, 0], [0.42, 0.12], [0.34, 0.2], [0.36, 0.34], [0.27, 0.44], [0.28, 0.58], [0.18, 0.7], [0.18, 0.82], [0.07, 0.95], [0.02, 1.15]], 16, GOLD, 1);
  // four arms: two play, one blesses, one holds beads
  const arm = (p) => (path(g, p, 0.16, skin, MAT.plaster, 0.1), ball(g, ...p[p.length - 1], 0.14, skin, 0, 1.2), ball(g, ...p[1], 0.18, GOLD, 1, 0.5));
  arm([[-0.55, 0, Z + 1.65], [-0.95, 0.1, Z + 1.1], [-1.2, -0.05, Z + 1.85]]), arm([[0.55, 0, Z + 1.65], [1.0, 0.1, Z + 1.15], [1.15, -0.1, Z + 1.95]]);
  arm([[-0.52, -0.1, Z + 1.55], [-0.8, -0.3, Z + 0.95], [-0.45, -0.7, Z + 0.95]]), arm([[0.52, -0.1, Z + 1.55], [0.9, -0.3, Z + 1.05], [0.75, -0.62, Z + 1.4]]);
  // veena
  tube(g, [-1.3, -0.72, Z + 0.45], [1.5, -0.5, Z + 2.05], 0.085, [0.25, 0.16, 0.12], 1), ball(g, -1.05, -0.75, Z + 0.55, 0.36, [0.34, 0.2, 0.12], 1, 0.8), ball(g, 0.95, -0.42, Z + 1.55, 0.24, [0.34, 0.2, 0.12], 1);
  g.at();
}

// ------------------------------------------------------------------ walls
/** Pink road wall: arched panels with a red coping, small posts, a grand post now and then. */
function roadWall(g, pts, near) {
  for (let k = 0; k + 1 < pts.length; k++) {
    const { A, L, a } = span(pts[k], pts[k + 1]), n = Math.max(1, Math.round(L / 2.9)), w = L / n;
    g.at(A[0], A[1], 0, a);
    if (!near) { g.box(0, L, -0.12, 0.12, 0, 1.9, PINK, MAT.plaster), g.box(0, L, -0.16, 0.16, 1.9, 2.05, RED, MAT.plaster, ""); continue; }
    for (let i = 0; i < n; i++) {
      const x = i * w, H = (t) => 1.62 + 0.42 * Math.sqrt(Math.max(0, 1 - t * t));
      for (let j = 0; j < 8; j++) {
        const u = j / 4 - 1, v = (j + 1) / 4 - 1, x0 = x + (w * j) / 8, x1 = x + (w * (j + 1)) / 8;
        for (const s of [-1, 1]) g.quad([x0, s * 0.1, 0], [x1, s * 0.1, 0], [x1, s * 0.1, H(v)], [x0, s * 0.1, H(u)], [0, s, 0], PINK, MAT.plaster), g.quad([x0, s * 0.16, H(u) - 0.02], [x1, s * 0.16, H(v) - 0.02], [x1, s * 0.16, H(v) + 0.13], [x0, s * 0.16, H(u) + 0.13], [0, s, 0], RED, MAT.plaster);
        g.quad([x0, -0.16, H(u) + 0.13], [x1, -0.16, H(v) + 0.13], [x1, 0.16, H(v) + 0.13], [x0, 0.16, H(u) + 0.13], [u, 0, 1], RED, MAT.plaster);
      }
      if (i % 7) g.box(x - 0.17, x + 0.17, -0.19, 0.19, 0, 1.75, RED, MAT.plaster);
      else g.box(x - 0.34, x + 0.34, -0.34, 0.34, 0, 2.2, RED, MAT.plaster), g.box(x - 0.42, x + 0.42, -0.42, 0.42, 2.2, 2.35, RED, MAT.plaster, ""), g.lathe(x, 0, 2.35, [[0.36, 0], [0.4, 0.18], [0.3, 0.32], [0.05, 0.4]], 10, RED, MAT.plaster);
    }
  }
  g.at();
}
/** Pale blue wall of the forecourt: niches with small white figures, gold finials. */
function blueWall(g, a, b, near) {
  const s = span(a, b), n = Math.max(1, Math.round(s.L / 2.7)), w = s.L / n;
  g.at(s.A[0], s.A[1], 0, s.a);
  g.box(0, s.L, -0.1, 0.1, 0, 2.35, SKY, MAT.plaster), g.box(0, s.L, -0.18, 0.18, 0, 0.35, PINK, MAT.plaster);
  for (let i = 0; i <= n; i++) {
    const x = i * w;
    g.box(x - 0.2, x + 0.2, -0.22, 0.22, 0, 2.5, [0.85, 0.89, 0.88], MAT.plaster), g.box(x - 0.28, x + 0.28, -0.28, 0.28, 2.3, 2.5, GOLD, 0, "");
    g.lathe(x, 0, 2.5, [[0.16, 0], [0.27, 0.12], [0.29, 0.32], [0.18, 0.6], [0.03, 0.95]], near ? 10 : 6, i % 2 ? GOLD : SKY, 1);
    if (!near || i === n) continue;
    for (const f of [-1, 1]) {
      for (let j = 0; j < 8; j++) {
        const t0 = Math.PI * (1 - j / 8), t1 = Math.PI * (1 - (j + 1) / 8), c = x + w / 2, r = w / 2 - 0.32, p = (t, k) => [c + Math.cos(t) * r * k, f * 0.14, 1.35 + Math.sin(t) * 0.75 * k];
        g.quad(p(t0, 1), p(t1, 1), p(t1, 1.14), p(t0, 1.14), [0, f, 0], ROSE, 0);
      }
      if (i % 2) g.lathe(x + w / 2, f * 0.3, 0.35, [[0.26, 0], [0.26, 0.2], [0.17, 0.25], [0.2, 0.55], [0.13, 0.85], [0.2, 1.1], [0.09, 1.25], [0.13, 1.4], [0.02, 1.62]], 8, [0.93, 0.92, 0.9], MAT.plaster);
    }
  }
  g.at();
}
/** Knee-high garden wall in yellow, green and salmon lengths with ringed posts. */
function gardenWall(g, line, colours = PAINTS, h = 0.55, own = -1) {
  let c = 0;
  for (let k = 0; k + 1 < line.length; k++) {
    const [A, B] = [line[k], line[k + 1]], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(L / 4.6)), w = L / n;
    g.at(A[0], A[1], 0, Math.atan2(B[1] - A[1], B[0] - A[0]));
    for (let i = 0; i < n; i++, c++) {
      const col = colours[c % colours.length], u = (i + 0.5) / n;
      if (offRoad(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, own) < 2.6) continue; // open at junctions
      g.box(i * w, (i + 1) * w, -0.13, 0.13, 0, h, col, MAT.plaster);
      if (colours.length > 1) g.lathe(i * w, 0, 0, [[0.2, 0], [0.2, h + 0.05], [0.24, h + 0.12], [0.13, h + 0.2], [0.2, h + 0.27], [0.1, h + 0.36], [0.15, h + 0.43], [0.03, h + 0.62]], 7, col, 0);
    }
  }
  g.at();
}
/** The two edges of a drive, w metres to either side of its middle line. */
const edges = (pts, w) => {
  const p = pts.map((q) => plan(...q));
  return [-1, 1].map((s) => p.map((q, i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [q[0] - ((b[1] - a[1]) / L) * w * s, q[1] + ((b[0] - a[0]) / L) * w * s];
  }));
};
/** How far a point lies outside the nearest other drive; negative on its tarmac. */
const offRoad = (x, y, own) => Math.min(...DRIVES.map(([pts, w], k) => {
  if (k === own) return 99;
  const p = pts.map((q) => plan(...q));
  return Math.min(...p.slice(1).map((b, i) => {
    const a = p[i], u = [b[0] - a[0], b[1] - a[1]], s = Math.max(0, Math.min(1, ((x - a[0]) * u[0] + (y - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2)));
    return Math.hypot(x - a[0] - u[0] * s, y - a[1] - u[1] * s) - w;
  }));
}));

// ------------------------------------------------------- sheds, courts, hall
function shed(g, a, b, width, pavilions = true) {
  const s = span(a, b), W = width / 2, L = s.L;
  g.at(s.A[0], s.A[1], 0, s.a);
  for (const f of [-1, 1]) g.quad([-0.5, f * (W + 0.5), 3.0], [L + 0.5, f * (W + 0.5), 3.0], [L + 0.5, 0, 3.9], [-0.5, 0, 3.9], [0, f * 0.3, 1], RED, MAT.sheet);
  for (let x = 1; x < L; x += 4.2) for (const y of [-W, W]) g.lathe(x, y, 0, [[0.16, 0], [0.11, 0.3], [0.11, 3.1]], 6, RED, MAT.plaster);
  for (let x = 2; x < L; x += 4.2) g.lathe(x, 0, 3.85, [[0.12, 0], [0.18, 0.2], [0.03, 0.55]], 6, [0.95, 0.9, 0.86], 0);
  if (pavilions)
    for (const x of [-2.6, L + 2.6]) {
      g.box(x - 2.1, x + 2.1, -W, W, 0, 4.2, PINK, MAT.plaster);
      g.box(x - 2.35, x + 2.35, -W - 0.25, W + 0.25, 3.55, 3.75, WHITE, MAT.plaster, "");
      g.box(x - 2.1, x + 2.1, -W, W, 4.2, 4.65, [0.93, 0.85, 0.8], MAT.plaster), g.box(x - 1.85, x + 1.85, -W + 0.25, W - 0.25, 4.5, 4.7, [0.66, 0.62, 0.58], MAT.concrete, "xXyYz");
      for (const f of [-1, 1]) g.quad([x - 0.5, f * (W + 0.03), 0], [x + 0.5, f * (W + 0.03), 0], [x + 0.5, f * (W + 0.03), 2.2], [x - 0.5, f * (W + 0.03), 2.2], [0, f, 0], [0.42, 0.18, 0.14], 0), g.quad([x - 1.4, f * (W + 0.03), 2.75], [x + 1.4, f * (W + 0.03), 2.75], [x + 1.4, f * (W + 0.03), 3.2], [x - 1.4, f * (W + 0.03), 3.2], [0, f, 0], [0.62, 0.3, 0.24], 0);
    }
  g.at();
}
/** Paint on the ground, laid out with the campus grid. x, y: photo pixels; the rest metres. */
function courts(g) {
  const turn = 0.193, line = [0.95, 0.95, 0.93];
  const pad = (x, y, w, h, col, z = 0.05) => (g.at(...plan(x, y), 0, turn), g.box(-w / 2, w / 2, -h / 2, h / 2, 0, z, col, MAT.concrete)); // stays placed for the marks
  const area = (x, y, w, h, col, z) => g.quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], [0, 0, 1], col, MAT.concrete);
  const frame = (x, y, w, h, z = 0.13, t = 0.07) => (area(x, y - h / 2, w, t, line, z), area(x, y + h / 2, w, t, line, z), area(x - w / 2, y, t, h, line, z), area(x + w / 2, y, t, h, line, z));
  const net = (x, w, h = 1.6) => { for (const s of [-1, 1]) g.lathe(x + (s * w) / 2, 0, 0, [[0.05, 0], [0.04, h + 0.1]], 6, [0.3, 0.32, 0.35], MAT.metal); g.quad([x - w / 2, 0, h - 0.7], [x + w / 2, 0, h - 0.7], [x + w / 2, 0, h], [x - w / 2, 0, h], [0, 1, 0], [0.85, 0.85, 0.82], MAT.rail); };
  const GREY = [0.62, 0.68, 0.74], ROSY = [0.86, 0.6, 0.56], SAND = [0.86, 0.79, 0.45];
  for (const [x, y] of [[593, 370], [632, 378]]) {
    pad(x, y, 18.5, 17, GREY);
    for (const c of [-4.6, 4.6]) area(c, 0, 6.1, 13.4, ROSY, 0.09), frame(c, 0, 6.1, 13.4), frame(c, 0, 5.18, 13.4), area(c, -1.98, 6.1, 0.07, line, 0.13), area(c, 1.98, 6.1, 0.07, line, 0.13), net(c, 6.1);
  }
  for (const [x, y] of [[582, 425.5], [621, 433.5]]) {
    pad(x, y, 17, 35.5, GREY);
    area(0, 0, 13.6, 29, ROSY, 0.09), frame(0, 0, 13.6, 29), area(0, 0, 13.6, 0.07, line, 0.13);
    for (const s of [-1, 1]) {
      area(0, s * 11.6, 4.9, 5.8, SAND, 0.11), frame(0, s * 11.6, 4.9, 5.8, 0.15);
      for (let i = 0; i < 14; i++) { const t0 = (i / 14) * Math.PI, t1 = ((i + 1) / 14) * Math.PI, p = (t, r) => [Math.cos(t) * r, s * (14.4 - Math.sin(t) * r), 0.13]; g.quad(p(t0, 6.2), p(t1, 6.2), p(t1, 6.3), p(t0, 6.3), [0, 0, 1], line, 0); }
      g.lathe(0, s * 15.2, 0, [[0.1, 0], [0.09, 3.1]], 8, [0.2, 0.3, 0.6], MAT.metal), tube(g, [0, s * 15.2, 3.0], [0, s * 13.9, 3.4], 0.06, [0.2, 0.3, 0.6], MAT.metal), g.box(-0.9, 0.9, s * 13.85 - 0.03, s * 13.85 + 0.03, 2.9, 3.95, [0.95, 0.95, 0.95], MAT.gloss, "");
      path(g, Array.from({ length: 9 }, (_, i) => [Math.cos(i * 0.785) * 0.23, s * 13.55 + Math.sin(i * 0.785) * 0.23, 3.05]), 0.02, [0.85, 0.3, 0.1], 0);
    }
  }
  for (const [x, y] of [[682, 391], [718.5, 398], [670, 455.5], [706.5, 462.5]]) pad(x, y, 15.5, 25, GREY), area(0, 0, 11, 20, line, 0.09), area(0, 0, 9, 18, SAND, 0.11), frame(0, 0, 9, 18, 0.15), area(0, -3, 9, 0.07, line, 0.15), area(0, 3, 9, 0.07, line, 0.15), net(0, 10, 2.43);
  for (const [x, y, h] of [[774, 404, 19.5], [814, 412, 19.5], [763, 463, 37], [802, 471, 37]]) pad(x, y, 18, h, [0.78, 0.72, 0.65]), frame(0, 0, 15, h - 4, 0.09);
  g.at();
}
/** The domed hall behind the gate. */
function hall(g, near) {
  const [x, y] = plan(969.5, 407), W = 6.9, seg = near ? 40 : 22;
  g.at(x, y, 0, 0.21);
  g.box(-W, W, -W, W, 0, 7.4, WHITE, MAT.plaster);
  for (const z of [3.6, 7.2]) g.box(-W - 0.25, W + 0.25, -W - 0.25, W + 0.25, z, z + 0.25, WHITE, MAT.plaster, "");
  for (const [c, s] of [[1, 0], [0, 1], [-1, 0], [0, -1]])
    for (const f of [0, 1]) for (let i = -2; i <= 2; i++) {
      const p = (u, z, d = 0.03) => [c * (W + d) - s * (i * 2.6 + u), s * (W + d) + c * (i * 2.6 + u), f * 3.75 + z];
      g.quad(p(-0.75, 0.7), p(0.75, 0.7), p(0.75, 2.4), p(-0.75, 2.4), [c, s, 0], DARK, 0), g.quad(p(-0.75, 2.4), p(0.75, 2.4), p(0.3, 2.95), p(-0.3, 2.95), [c, s, 0], DARK, 0);
      if (near) g.quad(p(-0.95, 0.62, 0.12), p(0.95, 0.62, 0.12), p(0.95, 0.8, 0.12), p(-0.95, 0.8, 0.12), [c, s, 0], WHITE, 0);
    }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) chhatri(g, sx * (W - 0.7), sy * (W - 0.7), 7.45, 0.75, near);
  g.lathe(0, 0, 7.4, [[6.1, 0], [6.1, 0.5], [5.9, 0.6], [5.9, 1.9], [6.15, 2.05], [6.15, 2.25], [5.85, 2.35]], seg, WHITE, MAT.plaster);
  const R = 5.85, dome = Array.from({ length: 12 }, (_, i) => [Math.cos((i / 11) * 1.46) * R, Math.sin((i / 11) * 1.46) * R * 0.98]);
  g.lathe(0, 0, 9.7, dome, seg, WHITE, MAT.plaster);
  // plaster reliefs round the dome
  if (near) for (let i = 0; i < 8; i++) {
    const t = (i / 8) * 6.28319, e = 0.5, n = [Math.cos(t) * Math.cos(e), Math.sin(t) * Math.cos(e), Math.sin(e)], u = [-Math.sin(t), Math.cos(t), 0], v = [-Math.cos(t) * Math.sin(e), -Math.sin(t) * Math.sin(e), Math.cos(e)];
    const at = (p, q, d) => [0, 1, 2].map((k) => n[k] * (R + d) + u[k] * p + v[k] * q + (k === 2 ? 9.7 : 0));
    for (const r of [1.25, 0.8, 0.35]) path(g, Array.from({ length: 17 }, (_, j) => at(Math.cos(j * 0.3927) * r, Math.sin(j * 0.3927) * r, -0.05 - r * r * 0.09)), 0.09, WHITE, 0);
    for (let j = 0; j < 8; j++) tube(g, at(Math.cos(j * 0.785) * 0.4, Math.sin(j * 0.785) * 0.4, -0.04), at(Math.cos(j * 0.785) * 0.76, Math.sin(j * 0.785) * 0.76, -0.1), 0.1, WHITE, 0, 0.05);
  }
  for (const [e, r] of [[0.12, 0.12], [0.98, 0.1]]) path(g, Array.from({ length: seg + 1 }, (_, j) => { const t = (j / seg) * 6.28319; return [Math.cos(t) * Math.cos(e) * R, Math.sin(t) * Math.cos(e) * R, 9.7 + Math.sin(e) * R * 0.98]; }), r, WHITE, 0);
  g.lathe(0, 0, 15.25, [[1.5, 0], [1.7, 0.25], [1.2, 0.5], [0.5, 0.7], [0.3, 1.0], [0.55, 1.3], [0.45, 1.7], [0.15, 1.95], [0.2, 2.2], [0.03, 2.9]], 18, WHITE, MAT.plaster);
  g.at();
}
/** Red garden tables with four high-backed chairs each. */
function tables(g) {
  let r = 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, C = [0.75, 0.13, 0.1], [rx, ry] = plan(692, 673);
  for (let y = 505; y < 830; y += 15.5) for (let x = 470; x < 660; x += 15.5) {
    const px = x + rnd() * 6, py = y + rnd() * 6, [X, Y] = plan(px, py), west = 553 - (py - 478) * 0.213 + 9, foot = 806 + (px - 483) * 0.18 - 9, head = 482 + (px - 553) * 0.17 + 9;
    if (px < west || py > foot || py < head || Math.hypot(X - rx, Y - ry) < 74 || offRoad(X, Y, -1) < 2 || rnd() < 0.18) continue;
    const spin = rnd() * 1.57;
    g.at(X, Y, 0, spin);
    g.lathe(0, 0, 0, [[0.3, 0], [0.12, 0.12], [0.12, 0.62], [0.62, 0.68], [0.62, 0.74], [0.01, 0.75]], 12, C, 1);
    for (let i = 0; i < 4; i++) {
      g.at(X + Math.cos(spin + i * 1.5708) * 1.05, Y + Math.sin(spin + i * 1.5708) * 1.05, 0, spin + i * 1.5708);
      g.box(-0.24, 0.24, -0.25, 0.25, 0.3, 0.44, C, 1, ""), g.lathe(0, 0, 0, [[0.2, 0], [0.12, 0.3]], 6, C, 0);
      for (const f of [0, 1]) g.quad([0.2 + f * 0.07, -0.25, 0.42], [0.2 + f * 0.07, 0.25, 0.42], [0.28 + f * 0.07, 0.17, 1.05], [0.28 + f * 0.07, -0.17, 1.05], [f ? 1 : -1, 0, 0], C, 1), g.quad([0.28 + f * 0.07, -0.17, 1.05], [0.28 + f * 0.07, 0.17, 1.05], [0.3 + f * 0.07, 0, 1.28], [0.3 + f * 0.07, 0, 1.28], [f ? 1 : -1, 0, 0], C, 1);
    }
  }
  g.at();
}

// Tarred drives and their half widths in metres.
const DRIVES = [
  [[[563.3, 334.2], [552.9, 417.5], [544.6, 467.5], [525.8, 550.8], [500.8, 680.0], [480.0, 805.8]], 3.9],
  [[[544.6, 469.6], [734.2, 502.9], [909.2, 532.1]], 3.6],
  [[[480.0, 805.8], [559.2, 825.8], [655.0, 843.3], [746.7, 861.2], [836.2, 873.8]], 3.6],
  [[[940.4, 394.6], [909.2, 532.1], [869.6, 721.7], [838.3, 863.3], [827.9, 946.7]], 3.9],
  [[[727.9, 502.9], [719.6, 550.8]], 3.2],
  [[[513.3, 648.8], [572.5, 660.0]], 3.2],
  [[[665.8, 797.9], [652.9, 842.5], [648.8, 884.2]], 3.2],
  [[[813.3, 709.2], [871.7, 718.3]], 3.2],
  [[[563.3, 827.9], [559.2, 861.2]], 3.6],
  [[[746.7, 861.2], [740.4, 898.8]], 3.6],
  [[[656.2, 361.2], [635.0, 484.2]], 2.4],
  [[[750.0, 373.8], [732.1, 498.8]], 2.4],
  [[[836.2, 392.5], [820.8, 515.4]], 2.4],
];
const BLOCKS = [
  ["long", [527, 318], [507, 454], 14], ["long", [499, 463], [473, 631], 14], ["trio", [462, 645], [454, 706], 14.5], ["long", [446, 720], [421, 879], 14],
  ["south", [471, 873], [640, 903], 17.5], ["south", [652, 906], [820, 938], 17.5],
  ["long", [961, 431], [947, 541], 13.5], ["long", [936, 548], [911, 718], 14], ["trio", [903, 732], [895, 794], 14.5], ["long", [886, 808], [862, 963], 14],
];
const ring = (a0, a1, n = 24, r = 120.5) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + ((a1 - a0) * i) / n; return plan(693 + Math.cos(t) * r, 674 + Math.sin(t) * r); });

function grounds(g, near) {
  shed(g, [588, 338.5], [651, 350], 6.6), shed(g, [676, 355], [737, 367], 6.6), shed(g, [768, 374], [830, 385.5], 6.6), shed(g, [856, 391.5], [913, 401.5], 6.6);
  shed(g, [955.5, 649], [943, 726], 6.2, false), shed(g, [903.5, 900], [890.5, 971], 6.4, false);
  for (const [x, y, w, d] of [[661.5, 351, 3, 3.6], [895, 332.5, 5, 4.4]]) g.at(...plan(x, y), 0, 0.12), g.quad([-w, -d, 3], [w, -d, 3], [w, d, 3.4], [-w, d, 3.4], [0, -0.1, 1], [0.35, 0.5, 0.78], MAT.sheet), [-1, 1].forEach((a) => [-1, 1].forEach((b) => g.lathe(a * (w - 0.2), b * (d - 0.2), 0, [[0.07, 0], [0.07, 3.1]], 5, [0.4, 0.42, 0.45], MAT.metal))), g.at();
  roadWall(g, [[507, 303], [845, 297.5], [913, 297.5]], near), roadWall(g, [[1003, 300.5], [1160, 303]], near);
  roadWall(g, [[507, 303], [395, 888], [1008, 1015], [1060, 760]], false);
  // stage and flag
  g.at(...plan(612, 772), 0, 0.6), g.box(-5.5, 5.5, -4.5, 4.5, 0, 0.9, [0.86, 0.83, 0.78], MAT.concrete);
  g.lathe(0, 0, 0.9, [[0.3, 0], [0.09, 0.5], [0.06, 14], [0.13, 14.1], [0.02, 14.4]], 8, [0.9, 0.9, 0.9], MAT.metal);
  [[1, 0.45, 0.1], [0.97, 0.97, 0.97], [0.05, 0.45, 0.15]].forEach((c, i) => {
    for (let k = 0; k < 8; k++) g.quad([0.07 + k * 0.42, 0, 13.9 - i * 0.75], [0.49 + k * 0.42, 0, 13.9 - i * 0.75], [0.49 + k * 0.42, 0, 13.15 - i * 0.75], [0.07 + k * 0.42, 0, 13.15 - i * 0.75], [0, 1, 0.1], c, MAT.flag);
  });
  g.at();
  // the ring round the ground: painted on the far side, pale blue towards the west
  const blue = [[0.62, 0.78, 0.84]];
  for (const [a, b] of [[-1.46, -0.08], [0.32, 1.62]]) gardenWall(g, ring(a, b, 26), PAINTS, 0.95);
  for (const [a, b] of [[1.82, 3.12], [3.3, 4.63]]) gardenWall(g, ring(a, b, 26), blue, 0.95);
  if (!near) return;
  for (const [i, [d, w]] of DRIVES.entries()) {
    const [a, b] = edges(d, w), z = 0.03 + (i % 5) * 0.004;
    for (let k = 0; k + 1 < a.length; k++) g.quad([...a[k], z], [...b[k], z], [...b[k + 1], z], [...a[k + 1], z], [0, 0, 1], [0.5, 0.49, 0.48], MAT.tar);
    for (const e of edges(d, w + 0.5)) gardenWall(g, e, PAINTS, 0.55, i);
  }
  // brick forecourt
  const p = [[912, 291], [1004, 293], [959, 377], [927, 372]].map((q) => plan(...q));
  g.quad(...p.map((q) => [...q, 0.04]), [0, 0, 1], [0.66, 0.44, 0.36], MAT.brick);
  courts(g), tables(g);
  for (const [x, y] of [[545, 560], [512, 730], [600, 812], [760, 846], [880, 640], [852, 800], [640, 487], [820, 516], [700, 540], [780, 620], [560, 640], [900, 500], [500, 500], [730, 780]]) {
    g.at(...plan(x, y)), g.lathe(0, 0, 0, [[0.13, 0], [0.07, 7.2]], 6, [0.3, 0.45, 0.4], MAT.metal), g.box(-0.5, 0.5, -0.12, 0.12, 7.1, 7.25, [0.9, 0.88, 0.8], MAT.lamp, "");
  }
  // shaded walk between the academic drives
  for (const [a, b] of [[[656, 430], [750, 448]], [[620, 500], [700, 515]]]) {
    const s = span(a, b);
    g.at(s.A[0], s.A[1], 0, s.a);
    g.box(0, s.L, -1.4, 1.4, 0, 0.08, [0.7, 0.66, 0.58], MAT.concrete);
    g.quad([0, -1.6, 2.7], [s.L, -1.6, 2.7], [s.L, 1.6, 2.7], [0, 1.6, 2.7], [0, 0, 1], [0.78, 0.42, 0.28], MAT.sheet);
    for (let x = 1; x < s.L; x += 3.6) for (const y of [-1.35, 1.35]) g.lathe(x, y, 0, [[0.09, 0], [0.08, 2.55]], 6, [0.55, 0.52, 0.48], MAT.metal);
  }
  g.at();
}
function entrance(g, near) {
  gate(g, near), hall(g, near), statue(g);
  // Name board over the entrance, readable from the road and from the lawn.
  g.at(...plan(943, 318), 0, 0.12);
  g.box(-11.5, 11.5, -0.18, 0.18, 5.4, 7.15, [0.12, 0.28, 0.2], MAT.plaster);
  g.box(-11.7, 11.7, -0.22, 0.22, 5.25, 5.45, GOLD, MAT.metal, "");
  g.box(-11.7, 11.7, -0.22, 0.22, 7.1, 7.28, GOLD, MAT.metal, "");
  g.at();
  for (const [a, b] of [[[925, 370], [920.5, 335]], [[920.5, 335], [915, 299]], [[963, 372], [984, 335]], [[984, 335], [1001, 301]]]) blueWall(g, a, b, near);
}

const make = (fn) => (near) => { const g = new Geo(20000); fn(g, near); return g; };
/** Pieces of the campus, each able to draw itself near or far, and the outlines nobody can walk through. */
export function campus() {
  const parts = [], solid = [];
  const wall = (cx, cy, w, d, a, h) => solid.push({ h, ring: [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, y]) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]) });
  for (const [kind, a, b, width] of BLOCKS) {
    const s = span(a, b), x = (s.A[0] + s.B[0]) / 2, y = (s.A[1] + s.B[1]) / 2;
    parts.push({ x, y, r: s.L / 2, make: make((g, near) => block(g, s, width, kind, near)) });
    wall(x, y, s.L / 2, width / 2, s.a, 15);
  }
  parts.push({ x: 0, y: 0, r: 170, make: make(grounds) });
  const [ex, ey] = plan(950, 380);
  parts.push({ x: ex, y: ey, r: 30, make: make(entrance) });
  for (const [x, y, w] of [[969.5, 407, 6.9], [929, 377, 2.2], [957.5, 382.5, 2.2], [948.7, 347.8, 1.8]]) wall(...plan(x, y), w, w, 0.2, 6);
  return { parts, solid };
}

// ---------------------------------------------------------- seen from afar
/** Drawings of one bay each, used in place of real arches at a distance. */
export function facade() {
  const S = 256;
  return [[2.85, 3.65, 2.05, 1.0, 0.2], [6.2, 3.65, 2.05, 1.05, 0.42], [4.9, 7.6, 4.6, 2.3, 0.34]].map(([w, h, spring, rise, pier], layer) => {
    const cv = document.createElement("canvas"), g = cv.getContext("2d");
    cv.width = cv.height = S;
    const X = (x) => (x / w + 0.5) * S, Y = (z) => (1 - z / h) * S, box = (x0, x1, z0, z1, c) => ((g.fillStyle = c), g.fillRect(X(x0), Y(z1), X(x1) - X(x0), Y(z0) - Y(z1)));
    g.fillStyle = "#efeeea", g.fillRect(0, 0, S, S);
    const half = w / 2 - pier;
    g.save(), g.beginPath(), g.moveTo(X(-half), Y(0));
    for (const [t, v] of LOBES) g.lineTo(X(t * half), Y(spring + v * rise));
    g.lineTo(X(half), Y(0)), g.closePath(), g.clip();
    const dusk = g.createLinearGradient(0, Y(spring + rise), 0, Y(0));
    dusk.addColorStop(0, "#4b4746"), dusk.addColorStop(1, "#8e8a86"), (g.fillStyle = dusk), g.fillRect(0, 0, S, S);
    box(-0.7, 0.7, 0.85, 2.15, layer === 1 ? "#1d1a1a" : "#372827");
    if (layer === 2) box(-0.6, 0.6, 3.75, 5.8, "#5a2a24"), box(-half, half, 3.4, 4.5, "#c9c7c2");
    g.restore();
    // balcony front with its shadow line
    box(-w / 2, w / 2, 0, 1.02, "#e9e8e4"), box(-w / 2, w / 2, 0.98, 1.06, "#fbfaf7"), box(-w / 2, w / 2, 0.86, 0.9, "#b9b7b3");
    for (let i = 0; i < 9; i++) box(-w * 0.26 + i * w * 0.062, -w * 0.26 + i * w * 0.062 + w * 0.028, 0.25, 0.84, "#a9a6a2");
    box(-w / 2, w / 2, h - 0.34, h, "#e2e0dc"), box(-w / 2, w / 2, h - 0.4, h - 0.34, "#aaa8a4");
    for (const s of [-1, 1]) box(s * (w / 2) - pier, s * (w / 2) + pier, 0, h, "#f6f5f1"), box(s * (w / 2 - pier) - 0.05, s * (w / 2 - pier) + 0.03, 0, spring, "#b4b1ad");
    return g.getImageData(0, 0, S, S);
  });
}
