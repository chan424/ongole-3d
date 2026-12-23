// Town geometry the explorer needs besides what GeoLibre draws:
// where walls are (collision, facades) and which street you are on.
export const LAT0 = 15.51;
export const MX = 111320 * Math.cos((LAT0 * Math.PI) / 180);
export const MY = 110650;
export const BOUNDS = [79.942, 15.442, 80.118, 15.568];
const CELL = 0.002;
const key = (cx, cy) => cx * 4096 + cy;
export const cellOf = (x, y) => [Math.floor((x - 79.9) / CELL), Math.floor((y - 15.4) / CELL)];
export const cellOrigin = (cx, cy) => [79.9 + cx * CELL, 15.4 + cy * CELL];
export const metres = (a, b) => Math.hypot((a[0] - b[0]) * MX, (a[1] - b[1]) * MY);
export const heading = (a, b) => (Math.atan2((b[0] - a[0]) * MX, (b[1] - a[1]) * MY) * 180) / Math.PI;

export class World {
  constructor() {
    this.walls = new Map();
    this.segs = new Map();
    this.high = new Map(); // decks and ramps
    this.areas = [];
  }
  /** Heights of the land: a picture holding centimetres in red and green. */
  async addRelief(url) {
    const meta = await (await fetch(`${url}.json`)).json(), img = await createImageBitmap(await (await fetch(`${url}.png`)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const [w, h] = meta.size, cv = new OffscreenCanvas(w, h), g = cv.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, w, h).data, z = new Float32Array(w * h);
    for (let i = 0; i < z.length; i++) z[i] = (px[i * 4] * 256 + px[i * 4 + 1]) / 100;
    this.relief = { z, w, h, box: meta.bounds };
  }
  /** Height of the land in metres; 0 on the plain. */
  ground(x, y) {
    const r = this.relief;
    if (!r) return 0;
    const u = ((x - r.box[0]) / (r.box[2] - r.box[0])) * r.w - 0.5, v = ((r.box[3] - y) / (r.box[3] - r.box[1])) * r.h - 0.5;
    if (!(u >= 0 && v >= 0 && u < r.w - 1 && v < r.h - 1)) return 0;
    const i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, o = j * r.w + i;
    return (r.z[o] * (1 - fx) + r.z[o + 1] * fx) * (1 - fy) + (r.z[o + r.w] * (1 - fx) + r.z[o + r.w + 1] * fx) * fy;
  }
  /** Height underfoot for someone now at height `from`, or null if a wall is in the way. */
  floor(x, y, from) {
    const g = this.ground(x, y), [cx, cy] = cellOf(x, y);
    let on = null, wall = false;
    for (const s of this.high.get(key(cx, cy)) ?? []) {
      const ux = (s.b[0] - s.a[0]) * MX, uy = (s.b[1] - s.a[1]) * MY, vx = (x - s.a[0]) * MX, vy = (y - s.a[1]) * MY;
      const t = Math.max(0, Math.min(1, (ux * vx + uy * vy) / (ux * ux + uy * uy || 1)));
      if (Math.hypot(vx - ux * t, vy - uy * t) > (s.p.w ?? 4) / 2 - 0.2) continue;
      const h = g + s.z[0] + (s.z[1] - s.z[0]) * t;
      // Where a slip road leaves a ramp the two differ a little: step across.
      if (h - from <= 1.5 && from - h <= 2.2) on = on === null || Math.abs(h - from) < Math.abs(on - from) ? h : on;
      else if (!s.p.b && h > from) wall = true;
    }
    return on ?? (wall || from - g > 1.4 ? null : g);
  }
  addBuildings(fc) {
    for (const f of fc.features) {
      const ring = f.geometry.coordinates[0];
      let x0 = 999, y0 = 999, x1 = -999, y1 = -999;
      for (const [x, y] of ring) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
      const c = cellOf((x0 + x1) / 2, (y0 + y1) / 2);
      const k = key(...c);
      if (!this.walls.has(k)) this.walls.set(k, []);
      this.walls.get(k).push({ ring, h: f.properties.h, a: f.properties.a, t: f.properties.t, n: f.properties.n, box: [x0, y0, x1, y1] });
    }
  }
  /** Swap the outlines matching `out` for solid shapes of our own: [{ring, h}]. */
  replace(out, shapes) {
    for (const [k, list] of this.walls) this.walls.set(k, list.filter((b) => !out(b)));
    this.addBuildings({ features: shapes.map((s) => ({ geometry: { coordinates: [s.ring] }, properties: { h: s.h, a: 0, t: "model" } })) });
  }
  addRoads(fc) {
    this.roads = fc.features;
    for (const f of fc.features) {
      const c = f.geometry.coordinates;
      for (let i = 1; i < c.length; i++) {
        const up = f.properties.z, s = { a: c[i - 1], b: c[i], p: f.properties, z: up && [up[i - 1], up[i]] };
        const [ax, ay] = cellOf(Math.min(s.a[0], s.b[0]), Math.min(s.a[1], s.b[1]));
        const [bx, by] = cellOf(Math.max(s.a[0], s.b[0]), Math.max(s.a[1], s.b[1]));
        for (let x = ax; x <= bx; x++)
          for (let y = ay; y <= by; y++) {
            const k = key(x, y);
            if (!this.segs.has(k)) this.segs.set(k, []);
            this.segs.get(k).push(s);
            if (s.z && s.z[0] + s.z[1] > 0) {
              if (!this.high.has(k)) this.high.set(k, []);
              this.high.get(k).push(s);
            }
          }
      }
    }
  }
  cell(cx, cy) {
    return this.walls.get(key(cx, cy));
  }
  /** True when a point at this height is inside a building. */
  blocked(x, y, alt) {
    const [cx, cy] = cellOf(x, y);
    const px = 0.35 / MX;
    for (let i = cx - 1; i <= cx + 1; i++)
      for (let j = cy - 1; j <= cy + 1; j++)
        for (const b of this.walls.get(key(i, j)) ?? []) {
          if (alt > b.h + 0.5 || x < b.box[0] - px || x > b.box[2] + px || y < b.box[1] - px || y > b.box[3] + px) continue;
          let inside = false;
          const r = b.ring;
          for (let m = 0, n = r.length - 1; m < r.length; n = m++)
            if (r[m][1] > y !== r[n][1] > y && x < ((r[n][0] - r[m][0]) * (y - r[m][1])) / (r[n][1] - r[m][1]) + r[m][0]) inside = !inside;
          if (inside) return true;
        }
    return false;
  }
  /** Nearest road segment: {d, at:[x,y], bearing, p, z}; z is its height above the land. */
  road(x, y, reach = 1, ok = () => true) {
    const [cx, cy] = cellOf(x, y);
    let best = null;
    for (let i = cx - reach; i <= cx + reach; i++)
      for (let j = cy - reach; j <= cy + reach; j++)
        for (const s of this.segs.get(key(i, j)) ?? []) {
          if (!ok(s.p)) continue;
          const ux = (s.b[0] - s.a[0]) * MX, uy = (s.b[1] - s.a[1]) * MY;
          const vx = (x - s.a[0]) * MX, vy = (y - s.a[1]) * MY;
          const t = Math.max(0, Math.min(1, (ux * vx + uy * vy) / (ux * ux + uy * uy || 1)));
          const d = Math.hypot(vx - ux * t, vy - uy * t);
          if (!best || d < best.d) best = { d, at: [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t], bearing: heading(s.a, s.b), p: s.p, z: s.z ? s.z[0] + (s.z[1] - s.z[0]) * t : 0 };
        }
    return best;
  }
  area(x, y) {
    let best = null;
    for (const [name, , ax, ay] of this.areas) {
      const d = metres([x, y], [ax, ay]);
      if (d < 1500 && (!best || d < best.d)) best = { name, d };
    }
    return best?.name ?? "";
  }
}
