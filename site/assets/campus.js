// The SSN / RGUKT Ongole campus: white arcaded blocks with onion domes round a
// playground. Positions are traced from satellite imagery; storeys, arches,
// domes, sheds and wall follow photographs of the campus. Sizes are estimates.
import { Geo, MAT } from "./geo.js";

export const CENTRE = [79.96907, 15.53777];
const WHITE = [0.95, 0.94, 0.91], SHADE = [0.86, 0.85, 0.82], CREAM = [0.93, 0.87, 0.7], DOOR = [0.36, 0.13, 0.1], PINK = [0.9, 0.7, 0.63], RED = [0.78, 0.22, 0.2];
// Plan positions are pixels of a z18 satellite mosaic whose corner is tile 189300/119613.
const PX = 0.5972 * Math.cos((15.5377 * Math.PI) / 180);
const plan = (u, v) => [(620 + u * 0.34722 - PC[0]) * PX, (560 + v * 0.34722 - PC[1]) * PX];
const worldPx = (lng, lat) => {
  const n = 2 ** 18 * 256;
  return [((lng + 180) / 360) * n - 189300 * 256, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n - 119613 * 256];
};
const PC = worldPx(...CENTRE);

const ONION = [[0.86, 0], [1.02, 0.18], [1.1, 0.45], [1.06, 0.75], [0.9, 1.04], [0.64, 1.28], [0.36, 1.46], [0.14, 1.58], [0.1, 1.66], [0.17, 1.74], [0.17, 1.82], [0.07, 1.92], [0.1, 2.0], [0.02, 2.36]];

/** Open pavilion with a fluted onion dome. */
function chhatri(g, x, y, z, r, col = WHITE, tall = 1) {
  const n = 8, h = r * 1.35 * tall;
  g.lathe(x, y, z, [[r * 1.22, 0], [r * 1.22, 0.35], [r * 1.05, 0.45]], 8, col, MAT.plaster);
  g.lathe(x, y, z, [[r * 0.62, 0.4], [r * 0.62, h + 0.5]], 8, [0.42, 0.41, 0.42], MAT.plaster);
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n) * 6.28319;
    g.lathe(x + Math.cos(t) * r * 0.95, y + Math.sin(t) * r * 0.95, z + 0.4, [[r * 0.13, 0], [r * 0.1, 0.2], [r * 0.1, h - 0.3], [r * 0.2, h]], 6, col, MAT.plaster);
  }
  g.lathe(x, y, z + 0.4 + h - 0.45 * r, [[r * 0.98, 0], [r * 1.06, r * 0.45], [r * 1.3, r * 0.5], [r * 1.34, r * 0.62], [r * 1.0, r * 0.72], [r * 0.86, r * 0.95]], 16, col, MAT.plaster);
  g.lathe(x, y, z + 0.4 + h + 0.5 * r, ONION.map(([a, b]) => [a * r * 0.95, b * r]), 24, col, MAT.plaster, 0.045);
}
/** Slim round tower, as at the block ends. */
function turret(g, x, y, z, r, tiers, col = WHITE) {
  for (let t = 0; t < tiers; t++) {
    const h = 3 * (1 - t * 0.08), rr = r * (1 - t * 0.1);
    g.lathe(x, y, z, [[rr * 1.15, 0], [rr * 1.15, 0.3], [rr * 0.9, 0.42], [rr * 0.9, h - 0.4], [rr * 1.18, h - 0.2], [rr * 1.18, h]], 12, col, MAT.plaster);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.28319, q = rr * 0.92, w = rr * 0.24, c = Math.cos(a), s = Math.sin(a);
      g.quad([x + c * q - s * w, y + s * q + c * w, z + 0.7], [x + c * q + s * w, y + s * q - c * w, z + 0.7], [x + c * q + s * w, y + s * q - c * w, z + h - 0.75], [x + c * q - s * w, y + s * q + c * w, z + h - 0.75], [c, s, 0], [0.2, 0.19, 0.2], 0);
    }
    z += h;
  }
  g.lathe(x, y, z, ONION.map(([a, b]) => [a * r * 0.92, b * r]), 20, col, MAT.plaster, 0.045);
}

/** One arcaded side of a block, along x from x0 to x1, facing dir (+1/-1) in y at y = face. */
function arcade(g, x0, x1, face, dir, levels, col, trim) {
  const deep = 2.1, back = face - dir * deep, bays = Math.max(1, Math.round((x1 - x0) / 3.7)), w = (x1 - x0) / bays;
  let z = 0;
  const top = levels.reduce((s, l) => s + l.h, 0);
  levels.forEach((lv, f) => {
    const h = lv.h, spring = lv.spring, rise = lv.rise, half = w / 2 - 0.24;
    // back wall of the gallery, floor and ceiling
    g.quad([x0, back, z], [x1, back, z], [x1, back, z + h], [x0, back, z + h], [0, dir, 0], SHADE, MAT.plaster);
    g.quad([x0, back, z + h - 0.02], [x1, back, z + h - 0.02], [x1, face, z + h - 0.02], [x0, face, z + h - 0.02], [0, 0, -1], SHADE, MAT.plaster);
    g.quad([x0, back, z + 0.02], [x1, back, z + 0.02], [x1, face, z + 0.02], [x0, face, z + 0.02], [0, 0, 1], [0.62, 0.6, 0.57], MAT.concrete);
    if (f) g.box(x0, x1, Math.min(face, face + dir * 0.28), Math.max(face, face + dir * 0.28), z - 0.26, z + 0.06, trim, MAT.plaster, "");
    for (let b = 0; b < bays; b++) {
      const cx = x0 + (b + 0.5) * w, N = 10, y = face;
      // door and windows inside
      const d = (a, e, zz0, zz1, c, m) => g.quad([cx + a, back + dir * 0.03, z + zz0], [cx + e, back + dir * 0.03, z + zz0], [cx + e, back + dir * 0.03, z + zz1], [cx + a, back + dir * 0.03, z + zz1], [0, dir, 0], c, m);
      const door = (b + f) % 3 === 0;
      d(-0.72, 0.72, door ? 0.02 : 0.85, 2.3, WHITE, MAT.plaster);
      door ? d(-0.5, 0.5, 0.02, 2.15, DOOR, 0) : (d(-0.62, -0.03, 0.95, 2.2, [0.1, 0.12, 0.14, 60], MAT.glass), d(0.03, 0.62, 0.95, 2.2, [0.1, 0.12, 0.14, 60], MAT.glass));
      // front plate: the wall above the arch, with its underside
      const arc = Array.from({ length: N + 1 }, (_, i) => {
        const t = Math.PI * (1 - i / N);
        // slightly pointed, scalloped where the storey is tall
        const s = Math.pow(Math.sin(t), 0.8);
        return [cx + Math.cos(t) * half, z + spring + s * rise];
      });
      const t0 = z + h - 0.02;
      for (let i = 0; i < N; i++) {
        const [ax, az] = arc[i], [bx, bz] = arc[i + 1];
        g.quad([ax, y, az], [bx, y, bz], [bx, y, t0], [ax, y, t0], [0, dir, 0], col, MAT.plaster);
        const nx = -(bz - az), nz = bx - ax;
        g.quad([ax, y, az], [bx, y, bz], [bx, y - dir * 0.35, bz], [ax, y - dir * 0.35, az], [-nx, 0, -nz], SHADE, MAT.plaster);
        // raised moulding round the arch
        const k = 1.075;
        g.quad([ax, y + dir * 0.05, az], [bx, y + dir * 0.05, bz], [cx + (bx - cx) * k, y + dir * 0.05, z + spring + (bz - z - spring) * k + 0.09], [cx + (ax - cx) * k, y + dir * 0.05, z + spring + (az - z - spring) * k + 0.09], [0, dir, 0], trim, MAT.plaster);
      }
      if (lv.inner) {
        // the tall ground arches of the south blocks open on a second gallery
        const zi = z + lv.inner, yi = y - dir * 0.7;
        g.box(cx - w / 2, cx + w / 2, Math.min(yi, back), Math.max(yi, back), zi - 0.2, zi, WHITE, MAT.plaster, "");
        rail(g, cx - half, cx + half, yi, dir, zi, col);
        d(-0.6, 0.6, lv.inner + 0.05, lv.inner + 2.2, DOOR, 0);
      }
      if (f || lv.rail) rail(g, cx - half, cx + half, y - dir * 0.06, dir, z + 0.05, col);
    }
    for (let b = 0; b <= bays; b++) {
      const cx = x0 + b * w;
      g.lathe(cx, face - dir * 0.17, z, [[0.3, 0], [0.3, 0.3], [0.2, 0.42], [0.185, spring - 0.32], [0.3, spring - 0.12], [0.3, spring + 0.02]], 8, col, MAT.plaster);
      g.box(cx - 0.25, cx + 0.25, face - 0.17 * dir - 0.17, face - 0.17 * dir + 0.17, z + spring, z + h, col, MAT.plaster, "zZ");
      if (f === levels.length - 1) g.lathe(cx, face, top + 1.05, [[0.2, 0], [0.24, 0.15], [0.1, 0.35], [0.16, 0.55], [0.02, 0.95]], 6, col, MAT.plaster);
    }
    z += h;
  });
  // cornice and roof balustrade
  g.box(x0 - 0.2, x1 + 0.2, Math.min(face - dir * 0.2, face + dir * 0.55), Math.max(face - dir * 0.2, face + dir * 0.55), top - 0.12, top + 0.16, trim, MAT.plaster, "");
  rail(g, x0, x1, face, dir, top + 0.16, col);
}
function rail(g, x0, x1, y, dir, z, col) {
  g.quad([x0, y, z], [x1, y, z], [x1, y, z + 0.82], [x0, y, z + 0.82], [0, dir, 0], col, MAT.rail);
  g.box(x0, x1, y - 0.09, y + 0.09, z + 0.78, z + 0.92, col, MAT.plaster, "xXz");
}

const FLOOR = { h: 3.55, spring: 2.05, rise: 0.92 };
/** A whole block between two plan points. */
function block(g, a, b, width, floors, o = {}) {
  const A = plan(...a), B = plan(...b), L = Math.hypot(B[0] - A[0], B[1] - A[1]), ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
  const levels = o.tall ? [{ h: 8.2, spring: 4.9, rise: 2.35, inner: 3.6 }, { h: 3.9, spring: 2.5, rise: 0.85 }] : Array.from({ length: floors }, () => FLOOR);
  const H = levels.reduce((s, l) => s + l.h, 0), W = width / 2, trim = o.gold ? CREAM : WHITE;
  g.at(A[0], A[1], 0, ang);
  const tw = o.centre ?? 0, m0 = L / 2 - tw / 2, m1 = L / 2 + tw / 2;
  for (const dir of [1, -1]) {
    if (tw) {
      arcade(g, 0, m0, W * dir, dir, levels, WHITE, trim);
      arcade(g, m1, L, W * dir, dir, levels, WHITE, trim);
      // projecting centre, one storey taller
      const lv = Array.from({ length: Math.round(H / 3.55) + 1 }, () => ({ ...FLOOR, h: (H + 3.55) / (Math.round(H / 3.55) + 1), rail: false }));
      arcade(g, m0, m1, (W + 1.8) * dir, dir, lv, WHITE, o.gold ? CREAM : WHITE);
      for (const x of [m0, m1]) g.box(x - 0.35, x + 0.35, Math.min(W * dir, (W + 1.95) * dir), Math.max(W * dir, (W + 1.95) * dir), 0, H + 3.7, WHITE, MAT.plaster, "z");
    } else arcade(g, 0, L, W * dir, dir, levels, WHITE, trim);
  }
  // end walls with rows of arched windows
  for (const [x, n] of [[0, -1], [L, 1]]) {
    g.box(x - 0.2, x + 0.2, -W - 0.1, W + 0.1, 0, H + 1.05, WHITE, MAT.plaster, "z");
    for (let z = 0; z < H - 2; z += 3.55)
      for (let k = -1; k <= 1; k++) {
        const y = k * W * 0.55, e = x + n * 0.23;
        g.quad([e, y - 0.62, z + 0.85], [e, y + 0.62, z + 0.85], [e, y + 0.62, z + 2.75], [e, y - 0.62, z + 2.75], [n, 0, 0], SHADE, MAT.plaster);
        g.quad([e + n * 0.02, y - 0.46, z + 1], [e + n * 0.02, y + 0.46, z + 1], [e + n * 0.02, y + 0.46, z + 2.55], [e + n * 0.02, y - 0.46, z + 2.55], [n, 0, 0], [0.12, 0.13, 0.15, 60], MAT.glass);
      }
  }
  g.quad([0, -W, H + 0.05], [L, -W, H + 0.05], [L, W, H + 0.05], [0, W, H + 0.05], [0, 0, 1], [0.66, 0.62, 0.56], MAT.concrete);
  const r = o.r ?? 1.7;
  if (tw) {
    const z = H + 3.55;
    g.quad([m0, -W - 1.8, z], [m1, -W - 1.8, z], [m1, W + 1.8, z], [m0, W + 1.8, z], [0, 0, 1], [0.7, 0.67, 0.62], MAT.concrete);
    g.box(L / 2 - 3.2, L / 2 + 3.2, -3.2, 3.2, z, z + 2.6, WHITE, MAT.plaster);
    chhatri(g, L / 2, 0, z + 2.6, r * 1.75, WHITE, 0.9);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) chhatri(g, L / 2 + sx * (tw / 2 - 1.4), sy * (W - 0.2), z, r * 0.92);
  }
  if (o.ends !== 0)
    for (const x of [1.7, L - 1.7])
      for (const y of [-W + 1.6, W - 1.6]) (o.ends === "chhatri" ? chhatri(g, x, y, H + 0.1, r) : turret(g, x, y, H + 0.1, r * 0.82, 2));
  for (const t of o.also ?? []) chhatri(g, L * t, 0, H + 0.1, r * 1.35);
  g.at();
  return { ring: [[0, -W], [L, -W], [L, W], [0, W]].map(([x, y]) => [A[0] + x * Math.cos(ang) - y * Math.sin(ang), A[1] + x * Math.sin(ang) + y * Math.cos(ang)]), h: H };
}
function shed(g, a, b, width, pavilions = true) {
  const A = plan(...a), B = plan(...b), L = Math.hypot(B[0] - A[0], B[1] - A[1]), W = width / 2;
  g.at(A[0], A[1], 0, Math.atan2(B[1] - A[1], B[0] - A[0]));
  g.quad([-0.5, -W - 0.5, 3.1], [L + 0.5, -W - 0.5, 3.1], [L + 0.5, 0, 4.3], [-0.5, 0, 4.3], [0, -0.3, 1], RED, MAT.sheet);
  g.quad([-0.5, W + 0.5, 3.1], [L + 0.5, W + 0.5, 3.1], [L + 0.5, 0, 4.3], [-0.5, 0, 4.3], [0, 0.3, 1], RED, MAT.sheet);
  for (let x = 1; x < L; x += 4.2) for (const y of [-W, W]) g.lathe(x, y, 0, [[0.16, 0], [0.12, 0.3], [0.12, 3.2]], 8, RED, MAT.plaster);
  if (pavilions)
    for (const x of [-2.6, L + 2.6]) {
      g.box(x - 2.1, x + 2.1, -W - 0.4, W + 0.4, 0, 4.6, PINK, MAT.plaster);
      g.box(x - 2.35, x + 2.35, -W - 0.65, W + 0.65, 4.2, 4.6, WHITE, MAT.plaster, "");
      for (const s of [-1, 1]) g.quad([x - 0.65, s * (W + 0.43), 0], [x + 0.65, s * (W + 0.43), 0], [x + 0.65, s * (W + 0.43), 2.6], [x - 0.65, s * (W + 0.43), 2.6], [0, s, 0], [0.3, 0.17, 0.13], 0);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.lathe(x + sx * 1.9, sy * (W + 0.2), 4.6, [[0.25, 0], [0.3, 0.3], [0.06, 0.8]], 6, WHITE, MAT.plaster);
    }
  g.at();
}
/** Low wall with arched tops and red posts, as along the main road. */
function wall(g, pts, h = 1.9, posts = true) {
  for (let k = 0; k + 1 < pts.length; k++) {
    const A = plan(...pts[k]), B = plan(...pts[k + 1]), L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(L / 3)), w = L / n;
    g.at(A[0], A[1], 0, Math.atan2(B[1] - A[1], B[0] - A[0]));
    for (let i = 0; i < n; i++) {
      const x = i * w;
      for (let j = 0; j < 6; j++) {
        const u = (j / 6) * 2 - 1, v = ((j + 1) / 6) * 2 - 1, zz = (t) => h - 0.45 + 0.45 * Math.sqrt(Math.max(0, 1 - t * t));
        const x0 = x + (w * j) / 6, x1 = x + (w * (j + 1)) / 6;
        for (const s of [-1, 1]) g.quad([x0, s * 0.1, 0], [x1, s * 0.1, 0], [x1, s * 0.1, zz(v)], [x0, s * 0.1, zz(u)], [0, s, 0], PINK, MAT.plaster);
        g.quad([x0, -0.14, zz(u)], [x1, -0.14, zz(v)], [x1, 0.14, zz(v)], [x0, 0.14, zz(u)], [0, 0, 1], RED, MAT.plaster);
      }
      if (posts) g.box(x - 0.16, x + 0.16, -0.17, 0.17, 0, h - 0.2, i % 6 ? PINK : RED, MAT.plaster), i % 6 || g.lathe(x, 0, h - 0.2, [[0.3, 0], [0.34, 0.3], [0.18, 0.5], [0.22, 0.8], [0.02, 1.3]], 8, RED, MAT.plaster);
    }
  }
  g.at();
}

/** Everything on the campus as one mesh, plus the outlines people cannot walk through. */
export function campus() {
  const g = new Geo(300000), solid = [];
  const B = (...a) => solid.push(block(g, ...a));
  // west row, north to south
  B([490, 92], [487, 128], 21, 5, { ends: "chhatri", r: 2.2 });
  B([478, 140], [408, 452], 14, 5, { centre: 13, r: 1.7 });
  B([398, 470], [313, 982], 15, 5, { centre: 14, r: 1.8 });
  B([291, 1000], [262, 1188], 15, 5, { ends: "chhatri", also: [0.55], r: 1.8 });
  B([249, 1222], [172, 1672], 13.5, 5, { centre: 13, r: 1.7 });
  // south pair
  B([318, 1662], [794, 1768], 17.5, 3, { tall: true, centre: 13, r: 1.6 });
  B([842, 1766], [1318, 1866], 17.5, 3, { tall: true, centre: 13, r: 1.6 });
  // east row
  B([1748, 292], [1738, 340], 15, 5, { ends: "chhatri", r: 2 });
  B([1738, 372], [1664, 712], 14, 6, { centre: 13, r: 1.7 });
  B([1660, 724], [1584, 1218], 14.5, 6, { centre: 14, r: 1.8 });
  B([1556, 1256], [1528, 1440], 15, 6, { gold: true, centre: 11, ends: "chhatri", r: 1.8 });
  B([1514, 1466], [1444, 1932], 14, 6, { centre: 13, r: 1.7 });
  shed(g, [662, 100], [800, 128], 5.6);
  shed(g, [918, 153], [1056, 180], 5.6);
  shed(g, [1182, 206], [1320, 234], 5.6);
  shed(g, [1424, 256], [1566, 286], 5.6);
  shed(g, [1696, 1000], [1663, 1220], 6, false);
  shed(g, [1547, 1722], [1511, 1924], 6, false);
  // road wall, side walls and the playground ring
  wall(g, [[405, 2], [900, -28], [1560, -38]]);
  wall(g, [[405, 2], [60, 1690], [1400, 1965]], 1.7, false);
  const ring = Array.from({ length: 41 }, (_, i) => [940 + 348 * Math.cos((i / 40) * 6.28319), 1066 + 348 * Math.sin((i / 40) * 6.28319)]);
  for (const [a, b] of [[1, 9], [11, 19], [21, 29], [31, 39]]) wall(g, ring.slice(a, b + 1), 1, false);
  // gate: two domed posts and the arch between them
  const P = plan(1624, 222), Q = plan(1708, 238);
  for (const [x, y] of [P, Q]) g.at(x, y), g.box(-1.3, 1.3, -1.3, 1.3, 0, 6, PINK, MAT.plaster), g.box(-1.55, 1.55, -1.55, 1.55, 5.6, 6, WHITE, MAT.plaster, ""), chhatri(g, 0, 0, 6, 1.05);
  g.at(P[0], P[1], 0, Math.atan2(Q[1] - P[1], Q[0] - P[0]));
  const span = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
  g.box(0, span, -0.4, 0.4, 5.6, 7, WHITE, MAT.plaster, "");
  g.box(1.6, span - 1.6, -0.5, 0.5, 5.9, 6.7, [0.12, 0.2, 0.45], 0, "");
  // stage and flag
  const [fx, fy] = plan(712, 1352);
  g.at(fx, fy, 0, 0.55);
  g.box(-5, 5, -5, 5, 0, 0.9, [0.8, 0.77, 0.7], MAT.concrete);
  g.lathe(0, 0, 0.9, [[0.3, 0], [0.09, 0.5], [0.06, 14], [0.13, 14.1], [0.02, 14.4]], 8, [0.9, 0.9, 0.9], MAT.metal);
  [[1, 0.45, 0.1], [0.97, 0.97, 0.97], [0.05, 0.45, 0.15]].forEach((c, i) => {
    for (let k = 0; k < 8; k++) g.quad([0.07 + k * 0.42, 0, 13.9 - i * 0.75], [0.49 + k * 0.42, 0, 13.9 - i * 0.75], [0.49 + k * 0.42, 0, 13.15 - i * 0.75], [0.07 + k * 0.42, 0, 13.15 - i * 0.75], [0, 1, 0.1], c, MAT.flag);
  });
  g.at();
  // basketball posts and lamp masts
  for (const [u, v] of [[632, 268], [610, 428], [748, 300], [720, 448]]) {
    const [x, y] = plan(u, v);
    g.at(x, y);
    g.lathe(0, 0, 0, [[0.08, 0], [0.08, 3.4]], 6, [0.2, 0.3, 0.6], MAT.metal);
    g.box(-0.9, 0.9, -0.03, 0.03, 2.9, 3.95, [0.95, 0.95, 0.95], MAT.gloss, "");
  }
  for (const [u, v] of [[500, 560], [430, 960], [360, 1420], [600, 1500], [900, 1560], [1330, 1650], [1450, 1230], [1500, 960], [1560, 700], [1040, 560], [1300, 600]]) {
    const [x, y] = plan(u, v);
    g.at(x, y);
    g.lathe(0, 0, 0, [[0.13, 0], [0.07, 7.2]], 6, [0.3, 0.45, 0.4], MAT.metal);
    g.box(-0.5, 0.5, -0.12, 0.12, 7.1, 7.25, [0.9, 0.88, 0.8], MAT.lamp, "");
  }
  g.at();
  return { geo: g, solid };
}
