// A small mesh builder. Frame: x east, y south, z up, metres.
// Vertex: position (3 floats), normal + material (4 bytes), colour (4 bytes).
export const MAT = { matte: 0, gloss: 1, glass: 2, lamp: 3, plaster: 4, metal: 5, rail: 6, concrete: 7, sheet: 8, legA: 10, legB: 11, cloth: 12, frond: 13, flag: 14, arcade: 15, brick: 16, roof: 17, tar: 18 };

export class Geo {
  constructor(verts = 4096) {
    this.b = new ArrayBuffer(verts * 20);
    this.views();
    this.i = [];
    this.n = 0;
    this.at();
  }
  views() {
    this.f = new Float32Array(this.b);
    this.s = new Int8Array(this.b);
    this.u = new Uint8Array(this.b);
  }
  /** Place what follows: position, heading in radians (x axis turns towards y), scale. */
  at(x = 0, y = 0, z = 0, a = 0, k = 1) {
    this.t = [x, y, z, Math.cos(a) * k, Math.sin(a) * k, k];
    return this;
  }
  v(x, y, z, nx, ny, nz, c, m) {
    if ((this.n + 1) * 20 > this.b.byteLength) {
      const b = new ArrayBuffer(this.b.byteLength * 2);
      new Uint8Array(b).set(this.u);
      this.b = b;
      this.views();
    }
    const [ox, oy, oz, ca, sa, k] = this.t, o = this.n * 20, l = 126 / (Math.hypot(nx, ny, nz) || 1);
    this.f[o / 4] = ox + x * ca - y * sa;
    this.f[o / 4 + 1] = oy + x * sa + y * ca;
    this.f[o / 4 + 2] = oz + z * k;
    this.s[o + 12] = ((nx * ca - ny * sa) / k) * l;
    this.s[o + 13] = ((nx * sa + ny * ca) / k) * l;
    this.s[o + 14] = nz * l;
    this.s[o + 15] = m;
    this.u[o + 16] = c[0] * 255;
    this.u[o + 17] = c[1] * 255;
    this.u[o + 18] = c[2] * 255;
    this.u[o + 19] = c[3] === undefined ? 255 : c[3]; // 1 = takes the instance tint
    return this.n++;
  }
  quad(a, b, c, d, n, col, m = 0) {
    const s = this.v(...a, ...n, col, m);
    this.v(...b, ...n, col, m);
    this.v(...c, ...n, col, m);
    this.v(...d, ...n, col, m);
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  /** Axis-aligned box in the current placement. skip: string of faces to leave out (x X y Y z Z). */
  box(x0, x1, y0, y1, z0, z1, col, m = 0, skip = "z") {
    const q = (f, ...a) => skip.includes(f) || this.quad(...a, col, m);
    q("x", [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0]);
    q("X", [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]);
    q("y", [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
    q("Y", [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]);
    q("z", [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]);
    q("Z", [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
  }
  /** Turn a profile of [radius, height] round a vertical axis. ribs flutes the surface. */
  lathe(x, y, z, profile, seg, col, m = 0, ribs = 0) {
    const s = this.n, P = profile.length;
    for (let j = 0; j < P; j++) {
      const a = profile[Math.max(0, j - 1)], b = profile[Math.min(P - 1, j + 1)];
      const nz = a[0] - b[0], nr = b[1] - a[1];
      for (let i = 0; i <= seg; i++) {
        const t = (i / seg) * 6.28319, r = profile[j][0] * (1 - (ribs && i % 2 ? ribs : 0));
        this.v(x + Math.cos(t) * r, y + Math.sin(t) * r, z + profile[j][1], Math.cos(t) * nr, Math.sin(t) * nr, nz, col, m);
      }
    }
    for (let j = 0; j + 1 < P; j++)
      for (let i = 0; i < seg; i++) {
        const p = s + j * (seg + 1) + i, q = p + seg + 1;
        this.i.push(p, p + 1, q + 1, p, q + 1, q);
      }
  }
  /** Skin a list of rings with equal point counts; normals are averaged for a smooth body. */
  loft(rings, col, m = 0, closed = true, paint) {
    const R = rings.length, K = rings[0].length, nrm = [];
    const at = (j, i) => rings[Math.max(0, Math.min(R - 1, j))][closed ? (i + K) % K : Math.max(0, Math.min(K - 1, i))];
    const mid = rings.map((r) => r.reduce((s, p) => [s[0] + p[0] / K, s[1] + p[1] / K, s[2] + p[2] / K], [0, 0, 0]));
    const s = this.n;
    for (let j = 0; j < R; j++)
      for (let i = 0; i < K; i++) {
        const u = at(j, i + 1).map((v, k) => v - at(j, i - 1)[k]), w = at(j + 1, i).map((v, k) => v - at(j - 1, i)[k]);
        let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const p = rings[j][i];
        if (n[0] * (p[0] - mid[j][0]) + n[1] * (p[1] - mid[j][1]) + n[2] * (p[2] - mid[j][2]) < 0) n = n.map((v) => -v);
        this.v(...p, ...n, paint ? paint(j, i, p) : col, m);
        nrm.push(n);
      }
    for (let j = 0; j + 1 < R; j++)
      for (let i = 0; i < (closed ? K : K - 1); i++) {
        const p = s + j * K + i, q = s + j * K + ((i + 1) % K);
        this.i.push(p, q, q + K, p, q + K, p + K);
      }
  }
  wheel(x, y, r, w) {
    const s = this.n, seg = 14;
    for (const [side, rr, c] of [[-1, r, [0.07, 0.07, 0.08]], [1, r, [0.07, 0.07, 0.08]]])
      for (let i = 0; i <= seg; i++) {
        const t = (i / seg) * 6.28319;
        this.v(x + Math.cos(t) * rr, y + (side * w) / 2, r + Math.sin(t) * rr, Math.cos(t), 0, Math.sin(t), c, 0);
      }
    for (let i = 0; i < seg; i++) this.i.push(s + i, s + i + 1, s + i + seg + 2, s + i, s + i + seg + 2, s + i + seg + 1);
    for (const side of [-1, 1])
      for (const [rr, c, m, o] of [[r, [0.09, 0.09, 0.1], 0, 0], [r * 0.62, [0.62, 0.63, 0.65], 5, 0.012]]) {
        const h = this.v(x, y + side * (w / 2 + o), r, 0, side, 0, c, m);
        for (let i = 0; i <= seg; i++) {
          const t = (i / seg) * 6.28319;
          this.v(x + Math.cos(t) * rr, y + side * (w / 2 + o), r + Math.sin(t) * rr, 0, side, 0, c, m);
          if (i) this.i.push(h, h + i, h + i + 1);
        }
      }
  }
}

/**
 * A coarser copy for viewing from further away: corners that fall in the same
 * `cell` metres become one, and triangles that vanish are dropped.
 */
export function simplify(g, cell) {
  const f = new Float32Array(g.b), u = new Uint32Array(g.b), i8 = new Int8Array(g.b), seen = new Map(), to = new Uint32Array(g.n), done = new Set();
  const out = { b: new ArrayBuffer(g.n * 20), n: 0, i: [] }, w = new Uint32Array(out.b);
  for (let v = 0; v < g.n; v++) {
    const o = v * 5, b = v * 20 + 12, face = (Math.round(i8[b] / 80) + 1) * 9 + (Math.round(i8[b + 1] / 80) + 1) * 3 + Math.round(i8[b + 2] / 80) + 1;
    const k = `${Math.round(f[o] / cell)},${Math.round(f[o + 1] / cell)},${Math.round(f[o + 2] / cell)},${face},${u[o + 4]}`;
    let s = seen.get(k);
    if (s === undefined) {
      seen.set(k, (s = out.n++));
      for (let j = 0; j < 5; j++) w[s * 5 + j] = u[o + j];
    }
    to[v] = s;
  }
  const p = new Float32Array(out.b), at = (v) => `${Math.round(p[v * 5] / cell)},${Math.round(p[v * 5 + 1] / cell)},${Math.round(p[v * 5 + 2] / cell)}`;
  for (let t = 0; t < g.i.length; t += 3) {
    const [a, b, c] = [to[g.i[t]], to[g.i[t + 1]], to[g.i[t + 2]]];
    if (a === b || b === c || a === c) continue;
    const pa = at(a), pb = at(b), pc = at(c);
    if (pa === pb || pb === pc || pa === pc) continue;
    const k = [a, b, c].sort((x, y) => x - y).join();
    if (done.has(k)) continue;
    done.add(k);
    out.i.push(a, b, c);
  }
  return out;
}
