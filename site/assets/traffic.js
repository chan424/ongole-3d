// Made-up street life on the real street network: vehicles keep left, follow
// one another, turn at junctions; people and cattle use the edges.
const KIND = {
  bike: { v: 9, len: 2, side: 0.62, n: 34 }, pair: { v: 8.5, len: 2, side: 0.6, n: 14 }, auto: { v: 7.5, len: 2.8, side: 0.52, n: 20 },
  car: { v: 9, len: 4, side: 0.42, n: 14 }, suv: { v: 9, len: 4.2, side: 0.42, n: 8 }, bus: { v: 8, len: 10.3, side: 0.4, n: 3, min: 6.5 }, lorry: { v: 7, len: 7.6, side: 0.4, n: 3, min: 6.5 },
  man: { v: 1.25, len: 0.6, walk: 1, n: 26 }, woman: { v: 1.1, len: 0.6, walk: 1, n: 22 }, bull: { v: 0.35, len: 2.4, walk: 1, n: 4 },
};
const PAINT = { car: ["#e9e9e6", "#d8dadb", "#8d9195", "#a51d1f", "#2a4a7d", "#1d1f22", "#e9e9e6", "#7a2f22"], suv: ["#f0f0ee", "#f0f0ee", "#2b2d30", "#6d7276", "#5b1f1f"], bike: ["#1b1c1f", "#8b1417", "#1f3f7a", "#24262a"], pair: ["#1b1c1f", "#7d1518", "#39444f"], auto: ["#c9543a", "#e2e2dc", "#3d6fa8", "#8a4f9a"], bus: ["#b3242a", "#b3242a", "#2f7d4a", "#c9a227"], lorry: ["#7c4a25", "#3b5f86", "#8a2b24"], man: ["#e4e4df", "#9db7cf", "#c9b48a", "#6f8f72", "#b0563f", "#4b5b78", "#e4e4df"], woman: ["#b3262f", "#d58a1e", "#2f7f6d", "#7a3b8c", "#d2567c", "#2d55a0", "#c7b23c"], bull: ["#ffffff"] };
const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.15);
const pick = (a) => a[(Math.random() * a.length) | 0];
const SKIP = /path|steps|track|construction|footway|cycleway|corridor/;

/** Streets inside the college grounds. */
const QUIET = (f) => f.geometry.coordinates.every(([x, y]) => x > 79.9672 && x < 79.9712 && y > 15.5355 && y < 15.5396);

export class Traffic {
  /** toXY turns [lng, lat] into the flat frame the renderer uses (x east, y south, metres). */
  constructor(world, toXY, few) {
    this.world = world;
    this.few = few;
    this.busy = 1; // share of the usual number on the street
    this.list = [];
    this.nodes = new Map();
    this.grid = new Map();
    this.roads = world.roads.filter((f) => !SKIP.test(f.properties.k)).map((f, id) => ({ id, p: f.geometry.coordinates.map(toXY), ll: f.geometry.coordinates, z: f.properties.z, w: f.properties.w ?? 4, quiet: /service|living/.test(f.properties.k) || QUIET(f), one: f.properties.o, k: f.properties.k }));
    for (const r of this.roads)
      r.p.forEach((p, i) => {
        const n = `${r.ll[i][0].toFixed(6)},${r.ll[i][1].toFixed(6)}`;
        if (!this.nodes.has(n)) this.nodes.set(n, []);
        this.nodes.get(n).push([r, i]);
        if (i) {
          const q = r.p[i - 1], g = `${Math.floor((p[0] + q[0]) / 400)},${Math.floor((p[1] + q[1]) / 400)}`;
          if (!this.grid.has(g)) this.grid.set(g, []);
          this.grid.get(g).push([r, i - 1, Math.hypot(p[0] - q[0], p[1] - q[1])]);
        }
      });
  }
  near(x, y, R) {
    const out = [];
    for (let i = Math.floor((x - R) / 200); i <= Math.floor((x + R) / 200); i++)
      for (let j = Math.floor((y - R) / 200); j <= Math.floor((y + R) / 200); j++) for (const s of this.grid.get(`${i},${j}`) ?? []) out.push(s);
    return out;
  }
  spawn(kind, fx, fy, R, first) {
    const K = KIND[kind], segs = this.segs;
    for (let t = 0; t < 14; t++) {
      const [r, i, L] = pick(segs) ?? [];
      if (!r || r.w < (K.min ?? 0)) continue;
      const weight = K.walk ? 0.8 : r.w >= 8 ? 1 : r.w >= 6.5 ? 0.75 : r.quiet ? 0.05 : 0.22;
      if (Math.random() > weight * Math.min(1, L / 25)) continue;
      const o = { kind, K, r, i, dir: r.one ? 1 : Math.random() < 0.5 ? 1 : -1, d: Math.random() * L, v: K.v * (0.75 + 0.5 * Math.random()), now: 0, tint: rgb(pick(PAINT[kind])), size: K.walk ? 0.92 + 0.14 * Math.random() : 1, wob: Math.random() * 9 };
      if (K.walk && r.one) o.dir = Math.random() < 0.5 ? 1 : -1;
      if (o.dir < 0) o.i = i + 1;
      o.side = K.walk ? (Math.random() < 0.5 ? -1 : 1) * (r.w / 2 + 0.7 + Math.random() * 0.8) : (r.w / 2) * (r.one ? Math.random() * 1.1 - 0.55 : K.side + 0.1 * (Math.random() - 0.5));
      const at = this.spot(o), gap = Math.hypot(at[0] - fx, at[1] - fy);
      if (gap > R || (!first && gap < R * 0.55)) continue;
      if (K.walk && (this.world.blocked(...this.toLL(at), 1) || this.onRoad(o, at))) continue;
      if (this.list.some((q) => Math.hypot(q.x - at[0], q.y - at[1]) < (K.len + q.K.len) / 2 + 1)) continue;
      [o.x, o.y] = at;
      o.a = Math.atan2(at[3], at[2]);
      o.now = o.v;
      return this.list.push(o);
    }
  }
  /** Feet on the tarmac of some other street? */
  onRoad(o, at) {
    const near = this.world.road(...this.toLL(at), 1, (p) => !SKIP.test(p.k));
    return !!near && near.d < (near.p.w ?? 4) / 2 + 0.2;
  }
  /** Where an item wants to be: its lane, left of the direction of travel. */
  spot(o) {
    const p = o.r.p[o.i], q = o.r.p[o.i + o.dir] ?? p, L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, dx = (q[0] - p[0]) / L, dy = (q[1] - p[1]) / L;
    const z = o.r.z;
    o.z = z ? z[o.i] + ((z[o.i + o.dir] ?? z[o.i]) - z[o.i]) * Math.min(1, o.d / L) : 0;
    return [p[0] + dx * o.d + dy * o.side, p[1] + dy * o.d - dx * o.side, dx, dy, L];
  }
  step(dt, fx, fy, R, walker) {
    dt = Math.min(dt, 0.1);
    if (!this.segs || Math.hypot(fx - this.sx, fy - this.sy) > 60 || R !== this.sr) {
      const first = !this.segs || Math.hypot(fx - this.sx, fy - this.sy) > R;
      Object.assign(this, { sx: fx, sy: fy, sr: R, segs: this.near(fx, fy, R) });
      if (first) (this.list = []), (this.fresh = true);
    }
    this.list = this.list.filter((o) => !o.gone && Math.hypot(o.x - fx, o.y - fy) < R + 70);
    const room = Math.min(1, this.segs.reduce((s, [r, , L]) => s + L * (r.w >= 6.5 ? 1 : r.quiet ? 0.1 : 0.35), 0) / 1500) * this.busy * (this.few ? 0.5 : 1) * Math.min(1.5, R / 230);
    for (const [k, K] of Object.entries(KIND)) {
      const want = Math.round(K.n * room), have = this.list.reduce((s, o) => s + (o.kind === k), 0);
      for (let i = have; i < want && (this.fresh || i < have + 1); i++) this.spawn(k, fx, fy, R, this.fresh);
    }
    this.fresh = false;
    for (const o of this.list) {
      let goal = o.v;
      const c = Math.cos(o.a), s = Math.sin(o.a);
      if (!o.K.walk)
        for (const q of this.list) {
          if (q === o || q.K.walk) continue;
          const ax = (q.x - o.x) * c + (q.y - o.y) * s, ay = -(q.x - o.x) * s + (q.y - o.y) * c;
          const gap = ax - (o.K.len + q.K.len) / 2;
          if (ax > 0 && gap < 12 && Math.abs(ay) < 1.25 && Math.cos(q.a - o.a) > 0.3) goal = Math.min(goal, gap < 1.6 ? 0 : q.now + (gap - 1.6) * 0.5);
        }
      if (walker) {
        const ax = (walker[0] - o.x) * c + (walker[1] - o.y) * s, ay = -(walker[0] - o.x) * s + (walker[1] - o.y) * c;
        if (ax > 0 && ax < o.K.len / 2 + 5 && Math.abs(ay) < 1.4) goal = 0, (o.held = (o.held ?? 0) + dt);
        else o.held = 0;
        if (o.held > 5) o.gone = Math.hypot(walker[0] - o.x, walker[1] - o.y) > 3;
      }
      o.now += Math.max(-7 * dt, Math.min(2.2 * dt, goal - o.now));
      if (o.check && Math.random() < dt * 0.3) o.gone = this.onRoad(o, this.spot(o)) && o.r.w >= 6.5;
      let [tx, ty, dx, dy, L] = this.spot(o);
      const bend = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - o.a), Math.cos(Math.atan2(dy, dx) - o.a)));
      const v = o.now * (1 - Math.min(0.6, bend * 0.6));
      o.d += v * dt;
      if (o.d >= L) this.turn(o, o.d - L);
      [tx, ty, dx, dy] = this.spot(o);
      // Steer towards the lane rather than snapping to it.
      const k = Math.min(1, dt * (o.K.walk ? 3 : 0.9 + v * 0.28)), px = o.x, py = o.y;
      o.x += dx * v * dt + (tx - o.x - dx * v * dt) * k;
      o.y += dy * v * dt + (ty - o.y - dy * v * dt) * k;
      if (v > 0.05) {
        const want = Math.hypot(o.x - px, o.y - py) > 0.002 ? Math.atan2(o.y - py, o.x - px) : o.a;
        o.a += Math.atan2(Math.sin(want - o.a), Math.cos(want - o.a)) * Math.min(1, dt * 6);
      }
    }
  }
  turn(o, over) {
    const at = o.i + o.dir, end = at === 0 || at === o.r.p.length - 1;
    const n = `${o.r.ll[at][0].toFixed(6)},${o.r.ll[at][1].toFixed(6)}`;
    const p = o.r.p[o.i], q = o.r.p[at], ux = q[0] - p[0], uy = q[1] - p[1], ways = [];
    for (const [r, i] of this.nodes.get(n) ?? [])
      for (const dir of [1, -1]) {
        const to = r.p[i + dir];
        if (!to || (r.one && dir < 0 && !o.K.walk) || r.w < (o.K.min ?? 0)) continue;
        const vx = to[0] - q[0], vy = to[1] - q[1], cos = (ux * vx + uy * vy) / ((Math.hypot(ux, uy) || 1) * (Math.hypot(vx, vy) || 1));
        if (cos < -0.8) continue; // no U-turns
        ways.push([r, i, dir, (r === o.r ? 6 : 1) * (1.3 + cos) * r.w * r.w]);
      }
    let roll = Math.random() * ways.reduce((s, w) => s + w[3], 0);
    const w = ways.find((e) => (roll -= e[3]) <= 0) ?? ways[0];
    if (!w) {
      if (end) return void (o.gone = true);
      o.i = at;
    } else {
      if (o.r !== w[0]) {
        o.check = o.K.walk;
        o.side = o.K.walk ? Math.sign(o.side) * (w[0].w / 2 + 1) : (w[0].w / 2) * (w[0].one ? 0.2 : o.K.side);
      }
      [o.r, o.i, o.dir] = w;
    }
    o.d = over;
  }
}
