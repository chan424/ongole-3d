// Draws the town over GeoLibre's map: buildings with the satellite photo on
// their roofs, painted fronts, shadows, trees and street-level tarmac.
// Work is split into z16 map tiles, built and textured as they come into view.
import { BODY_VS, BODY_FS, SHADOW_FS, TREE_VS, TREE_FS, ROAD_VS, ROAD_FS, GROUND_VS, GROUND_FS } from "./shaders.js";

const Z = 16, N = 2 ** Z;
const mercX = (lng) => (lng + 180) / 360;
const mercY = (lat) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;
const latOf = (my) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * my))) * 180) / Math.PI;
const PHOTO = (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
const TREEBOX = [79.94, 15.44, 80.12, 15.57];
const small = matchMedia("(pointer: coarse)").matches;
const REACH = small ? { detail: 420, z18: 480, z17: 1300, tree: 1500, leaf: 260, road: 1500 } : { detail: 700, z18: 850, z17: 2300, tree: 3000, leaf: 480, road: 2600 };

/** Ear clipping; rings here have a handful of corners. */
function triangles(p) {
  const idx = p.map((_, i) => i), out = [];
  const cross = (a, b, c) => (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]);
  let guard = 400;
  while (idx.length > 3 && guard--) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
      if (cross(a, b, c) <= 0) continue;
      if (idx.some((k) => k !== a && k !== b && k !== c && cross(a, b, k) >= 0 && cross(b, c, k) >= 0 && cross(c, a, k) >= 0)) continue;
      out.push(a, b, c);
      idx.splice(i, 1);
      cut = true;
      break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push(...idx);
  else for (let i = 1; i + 1 < idx.length; i++) out.push(idx[0], idx[i], idx[i + 1]);
  return out;
}

/** Where the map's camera is: [lng, lat, metres up]. */
function camera(map) {
  const c = map.getCenter(), rad = Math.PI / 180, p = map.getPitch() * rad, b = map.getBearing() * rad;
  const away = map.getCanvas().clientHeight / 2 / Math.tan((map.getVerticalFieldOfView() * rad) / 2); // pixels
  const world = 512 * 2 ** map.getZoom(), back = (away * Math.sin(p)) / world;
  const y = mercY(c.lat) + Math.cos(b) * back;
  return [c.lng - Math.sin(b) * back * 360, latOf(y), (away * Math.cos(p) * 40075016.686 * Math.cos(c.lat * rad)) / world];
}

class Mesh {
  constructor(quads) {
    this.v = new ArrayBuffer(quads * 28);
    this.f = new Float32Array(this.v);
    this.u16 = new Uint16Array(this.v);
    this.i16 = new Int16Array(this.v);
    this.i8 = new Int8Array(this.v);
    this.i = [];
    this.n = 0;
  }
  vert(x, y, z, s, L, b, nx, ny, kind, flags) {
    if ((this.n + 1) * 28 > this.v.byteLength) this.grow();
    const o = this.n * 28;
    this.f[o / 4] = x;
    this.f[o / 4 + 1] = y;
    this.f[o / 4 + 2] = z;
    this.u16[o / 2 + 6] = Math.min(65535, s * 100);
    this.u16[o / 2 + 7] = Math.min(65535, L * 100);
    this.u16[o / 2 + 8] = b.h * 10;
    this.u16[o / 2 + 9] = b.seed;
    this.i16[o / 2 + 10] = b.cx * 10;
    this.i16[o / 2 + 11] = b.cy * 10;
    this.i8[o + 24] = nx * 127;
    this.i8[o + 25] = ny * 127;
    this.i8[o + 26] = kind;
    this.i8[o + 27] = flags;
    return this.n++;
  }
  grow() {
    const v = new ArrayBuffer(Math.max(this.v.byteLength * 2, 2800));
    new Uint8Array(v).set(new Uint8Array(this.v));
    this.v = v;
    this.f = new Float32Array(v);
    this.u16 = new Uint16Array(v);
    this.i16 = new Int16Array(v);
    this.i8 = new Int8Array(v);
  }
  wall(a, c, z0, z1, b, kind, flags) {
    const dx = c[0] - a[0], dy = c[1] - a[1], L = Math.hypot(dx, dy);
    if (L < 0.05) return;
    const nx = -dy / L, ny = dx / L; // outward for our winding
    const p = this.vert(a[0], a[1], z0, 0, L, b, nx, ny, kind, flags);
    this.vert(c[0], c[1], z0, L, L, b, nx, ny, kind, flags);
    this.vert(c[0], c[1], z1, L, L, b, nx, ny, kind, flags);
    this.vert(a[0], a[1], z1, 0, L, b, nx, ny, kind, flags);
    this.i.push(p, p + 1, p + 2, p, p + 2, p + 3);
  }
  lid(ring, z, b, kind, flags = 0) {
    const s = this.n;
    for (const p of ring) this.vert(p[0], p[1], z, 0, 0, b, 0, 0, kind, flags);
    for (const t of triangles(ring.map((p) => [p[0], -p[1]]))) this.i.push(s + t);
  }
  block(ring, z0, z1, b, kind) {
    for (let i = 0; i < ring.length; i++) this.wall(ring[i], ring[(i + 1) % ring.length], z0, z1, b, kind, 0);
    this.lid(ring, z1, b, kind);
  }
}

function icosphere(level) {
  const t = (1 + Math.sqrt(5)) / 2;
  let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((p) => p.map((c) => c / Math.hypot(1, t)));
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < level; k++) {
    const mid = new Map(), g = [];
    const m = (a, b) => {
      const key = a < b ? a * 9999 + b : b * 9999 + a;
      if (!mid.has(key)) {
        const p = [0, 1, 2].map((c) => v[a][c] + v[b][c]), l = Math.hypot(...p);
        mid.set(key, v.push(p.map((c) => c / l)) - 1);
      }
      return mid.get(key);
    };
    for (const [a, b, c] of f) {
      const x = m(a, b), y = m(b, c), z = m(c, a);
      g.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]);
    }
    f = g;
  }
  const i = f.flat();
  // Trunk: corners at height 6..7 so the shader can tell them apart.
  const s = v.length;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * 6.283;
    v.push([Math.cos(a), Math.sin(a), 6], [Math.cos(a), Math.sin(a), 7]);
  }
  for (let k = 0; k < 5; k++) {
    const a = s + k * 2, b = s + ((k + 1) % 5) * 2;
    i.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return { v: new Float32Array(v.flat()), i: new Uint16Array(i) };
}

export function townLayer(world, treeBytes) {
  let gl, map, P = {}, blank, square, trees = [];
  const cells = new Map();
  const cellAt = (lng, lat) => Math.floor(mercX(lng) * N) * 1e5 + Math.floor(mercY(lat) * N);
  const cell = (k) => {
    let c = cells.get(k);
    if (!c) {
      const x = Math.floor(k / 1e5), y = k % 1e5, my = (y + 0.5) / N;
      const mpu = 1 / (40075016.686 * Math.cos((latOf(my) * Math.PI) / 180)); // mercator units per metre
      cells.set(k, (c = { x, y, ox: x / N, oy: y / N, mpu, size: 1 / N / mpu, builds: [], trees: [], segs: [], level: 0, top: 6 }));
    }
    return c;
  };
  for (const list of world.walls.values())
    for (const b of list) {
      const c = cell(cellAt((b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2));
      c.builds.push(b);
      c.top = Math.max(c.top, b.h + 3);
    }
  for (const f of world.roads) {
    const g = f.geometry.coordinates, wide = (f.properties.w ?? 4) / 2;
    let s = 0;
    for (let i = 1; i < g.length; i++) {
      const c = cell(cellAt((g[i - 1][0] + g[i][0]) / 2, (g[i - 1][1] + g[i][1]) / 2));
      c.segs.push([g[i - 1], g[i], wide, s]);
      s += Math.hypot((mercX(g[i][0]) - mercX(g[i - 1][0])) / c.mpu, (mercY(g[i][1]) - mercY(g[i - 1][1])) / c.mpu);
    }
  }
  if (treeBytes) {
    const d = new DataView(treeBytes);
    for (let o = 0; o + 5 <= treeBytes.byteLength; o += 5) {
      const lng = TREEBOX[0] + (d.getUint16(o, true) / 65535) * (TREEBOX[2] - TREEBOX[0]);
      const lat = TREEBOX[1] + (d.getUint16(o + 2, true) / 65535) * (TREEBOX[3] - TREEBOX[1]);
      const h = d.getUint8(o + 4);
      const c = cell(cellAt(lng, lat));
      c.trees.push((mercX(lng) - c.ox) / c.mpu, (mercY(lat) - c.oy) / c.mpu, h, ((o * 7919) % 10007) / 10007);
      c.top = Math.max(c.top, h + 2);
    }
  }

  const shader = (t, s) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    return o;
  };
  const program = (vs, fs, attrs) => {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name;
      u[n] = gl.getUniformLocation(p, n);
    }
    return { p, u };
  };
  const buffer = (target, data) => {
    const b = gl.createBuffer();
    gl.bindBuffer(target, b);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return b;
  };
  const upload = (m) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const bufs = [buffer(gl.ARRAY_BUFFER, new Uint8Array(m.v, 0, m.n * 28)), buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.i))];
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
    gl.vertexAttribPointer(1, 4, gl.UNSIGNED_SHORT, false, 28, 12);
    gl.vertexAttribPointer(2, 2, gl.SHORT, false, 28, 20);
    gl.vertexAttribPointer(3, 4, gl.BYTE, false, 28, 24);
    gl.bindVertexArray(null);
    return { vao, bufs, n: m.i.length };
  };
  const drop = (o) => {
    if (!o) return;
    o.bufs.forEach((b) => gl.deleteBuffer(b));
    gl.deleteVertexArray(o.vao);
  };

  function ready(c) {
    // One pass of facts about each building: local ring, seed, front wall.
    if (c.local) return c.local;
    c.local = c.builds.map((b) => {
      let r = b.ring.slice(0, -1).map(([x, y]) => [(mercX(x) - c.ox) / c.mpu, (mercY(y) - c.oy) / c.mpu]);
      let area = 0, cx = 0, cy = 0;
      r.forEach((p, i) => {
        const q = r[(i + 1) % r.length];
        area += p[0] * q[1] - q[0] * p[1];
        cx += p[0] / r.length;
        cy += p[1] / r.length;
      });
      if (area > 0) r = r.reverse(); // y points south: this makes outsides face out
      const seed = Math.abs(Math.round(b.ring[0][0] * 1e6) * 31 + Math.round(b.ring[0][1] * 1e6) * 17) % 65521;
      // The front is the wall facing the nearest street.
      const near = world.road(b.ring[0][0], b.ring[0][1], 0);
      let front = 0, best = -1e9;
      const rx = near ? (mercX(near.at[0]) - c.ox) / c.mpu - cx : 0, ry = near ? (mercY(near.at[1]) - c.oy) / c.mpu - cy : 0;
      r.forEach((p, i) => {
        const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const facing = near ? (-(q[1] - p[1]) * rx + (q[0] - p[0]) * ry) / L / (Math.hypot(rx, ry) || 1) : 0;
        const score = Math.min(L, 12) * (0.25 + Math.max(0, facing));
        if (score > best) (best = score), (front = i);
      });
      const busy = near && near.d < 30 && near.p.w >= 6.5;
      return { r, cx, cy, h: b.h, a: b.a, seed, front, shop: b.h > 3.4 && b.a > 45 && seed % 100 < (busy ? 78 : 16), edu: b.t === "education" };
    });
    return c.local;
  }
  function body(c) {
    const list = ready(c), m = new Mesh(list.length * 28 + 8);
    for (const b of list) {
      const rise = b.h > 5 || b.a > 90 ? 0.85 : 0.25;
      b.r.forEach((p, i) => m.wall(p, b.r[(i + 1) % b.r.length], 0, b.h + rise, b, 0, (i === b.front ? 1 : 0) + (b.shop ? 2 : 0) + (b.edu ? 4 : 0)));
      m.lid(b.r, b.h, b, 1);
    }
    return upload(m);
  }
  function extras(c) {
    const m = new Mesh(4000);
    for (const b of ready(c)) {
      const { r, front } = b, p = r[front], q = r[(front + 1) % r.length];
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 2) continue;
      const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, nx = -uy, ny = ux;
      const at = (s, o) => [p[0] + ux * s + nx * o, p[1] + uy * s + ny * o];
      const floors = Math.max(1, Math.round(b.h / 3.1)), fh = b.h / floors;
      if (floors > 1 && floors < 8 && !b.edu && b.seed % 10 < 7 && L > 4) {
        const wide = b.seed % 3 ? L * 0.92 : L * 0.5, s0 = (L - wide) / 2 + 0.05, out = 1.05;
        const deck = [at(s0, 0), at(s0, out), at(s0 + wide, out), at(s0 + wide, 0)];
        for (let f = 1; f < floors; f++) {
          m.block(deck, f * fh - 0.14, f * fh, b, 2);
          const rail = [at(s0, out - 0.08), at(s0, out), at(s0 + wide, out), at(s0 + wide, out - 0.08)];
          m.block(rail, f * fh, f * fh + 0.85, b, 2);
          if (b.seed % 2) m.block([at(s0, 0), at(s0, out), at(s0 + 0.08, out), at(s0 + 0.08, 0)], f * fh, f * fh + 0.85, b, 2), m.block([at(s0 + wide - 0.08, 0), at(s0 + wide - 0.08, out), at(s0 + wide, out), at(s0 + wide, 0)], f * fh, f * fh + 0.85, b, 2);
        }
      } else if (b.shop && L > 3) m.block([at(0.1, 0), at(0.1, 1.2), at(L - 0.1, 1.2), at(L - 0.1, 0)], fh - 0.12, fh, b, 2);
      if (b.h > 5 && b.a > 50) {
        // Stair room and water tank on the flat roof.
        const inside = (x, y) => {
          let ok = false;
          for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) ok = !ok;
          return ok;
        };
        const box = (x, y, w, d) => [[x - (ux * w) / 2 - (nx * d) / 2, y - (uy * w) / 2 - (ny * d) / 2], [x - (ux * w) / 2 + (nx * d) / 2, y - (uy * w) / 2 + (ny * d) / 2], [x + (ux * w) / 2 + (nx * d) / 2, y + (uy * w) / 2 + (ny * d) / 2], [x + (ux * w) / 2 - (nx * d) / 2, y + (uy * w) / 2 - (ny * d) / 2]];
        const k = ((b.seed % 7) - 3) * 0.35;
        const room = box(b.cx + ux * k, b.cy + uy * k, 2.6, 3.4);
        if (b.seed % 10 < 7 && room.every((v) => inside(...v))) m.block(room, b.h, b.h + 2.3, b, 2);
        const tx = b.cx + ux * (k + 2.6), ty = b.cy + uy * (k + 2.6);
        if (b.seed % 10 < 8 && inside(tx + 1, ty) && inside(tx - 1, ty) && inside(tx, ty + 1) && inside(tx, ty - 1)) {
          const ring = Array.from({ length: 8 }, (_, i) => [tx + 0.62 * Math.cos((-i * Math.PI) / 4), ty + 0.62 * Math.sin((-i * Math.PI) / 4)]);
          m.block(ring, b.h + 0.5, b.h + 1.8, b, 3);
          m.block(box(tx, ty, 1.2, 1.2), b.h, b.h + 0.5, b, 2);
        }
      }
    }
    return upload(m);
  }
  function roads(c) {
    const v = [], idx = [];
    const xy = (p) => [(mercX(p[0]) - c.ox) / c.mpu, (mercY(p[1]) - c.oy) / c.mpu];
    for (const [a, , w] of c.segs.concat(c.segs.map((s) => [s[1], s[1], s[2]]))) {
      const [x, y] = xy(a), s = v.length / 8;
      v.push(x, y, 0, 0, 0, 0, w, 1);
      for (let k = 0; k < 10; k++) v.push(x, y, Math.cos(k * 0.6283), Math.sin(k * 0.6283), 0, 1, w, 1), idx.push(s, s + 1 + k, s + 1 + ((k + 1) % 10));
    }
    for (const [a, b, w, s0] of c.segs) {
      const p = xy(a), q = xy(b), L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 0.05) continue;
      const nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L, s = v.length / 8;
      v.push(p[0], p[1], nx, ny, s0, 1, w, 0, p[0], p[1], -nx, -ny, s0, -1, w, 0, q[0], q[1], -nx, -ny, s0 + L, -1, w, 0, q[0], q[1], nx, ny, s0 + L, 1, w, 0);
      idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const bufs = [buffer(gl.ARRAY_BUFFER, new Float32Array(v)), buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx))];
    for (let i = 0; i < 2; i++) gl.enableVertexAttribArray(i), gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
    gl.bindVertexArray(null);
    return { vao, bufs, n: idx.length };
  }
  function grove(c) {
    const data = buffer(gl.ARRAY_BUFFER, new Float32Array(c.trees));
    c.trees.count = c.trees.length / 4;
    return {
      n: c.trees.count, bufs: [data],
      vaos: trees.map((t) => {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, t.vb);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, data);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 16, 0);
        gl.vertexAttribDivisor(1, 1);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, t.ib);
        gl.bindVertexArray(null);
        return vao;
      }),
    };
  }

  // Satellite pictures, coarse first, sharper when close.
  let loading = 0;
  async function picture(c, z) {
    c.wants = z;
    loading++;
    const n = 2 ** (z - Z);
    try {
      const jobs = [];
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++)
          jobs.push(fetch(PHOTO(z, c.x * n + i, c.y * n + j)).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then(createImageBitmap).then((b) => [b, i, j]));
      const parts = await Promise.all(jobs);
      const cv = document.createElement("canvas");
      cv.width = cv.height = 256 * n;
      const g = cv.getContext("2d");
      for (const [b, i, j] of parts) g.drawImage(b, i * 256, j * 256, 256, 256), b.close();
      c.pending = [cv, z];
    } catch {
      c.retry = performance.now() + 15000;
    }
    c.wants = 0;
    loading--;
    map?.triggerRepaint();
  }
  function applyPicture(c) {
    const [cv, z] = c.pending;
    c.pending = null;
    if (c.tex) gl.deleteTexture(c.tex);
    c.tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, c.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    c.level = z;
  }

  return {
    id: "ongole-town",
    type: "custom",
    renderingMode: "3d",
    night: 0,
    photo: true,
    street: false, // walking, riding or flying low: draw tarmac
    eye: null, // [lng, lat, metres]
    on: true,
    stats: {},
    onAdd(m, g) {
      map = m;
      gl = g;
      const attrs = ["a_pos", "a_w", "a_c", "a_n"];
      P = {
        body: program(BODY_VS, BODY_FS, attrs), shade: program(BODY_VS, SHADOW_FS, attrs),
        tree: program(TREE_VS, TREE_FS, ["a_v", "a_t"]), treeShade: program(TREE_VS, SHADOW_FS, ["a_v", "a_t"]),
        road: program(ROAD_VS, ROAD_FS, ["a_r", "a_d"]), ground: program(GROUND_VS, GROUND_FS, ["a_g"]),
      };
      trees = [2, 1, 0].map((l) => {
        const t = icosphere(l);
        gl.bindVertexArray(null);
        return { vb: buffer(gl.ARRAY_BUFFER, t.v), ib: buffer(gl.ELEMENT_ARRAY_BUFFER, t.i), n: t.i.length };
      });
      square = gl.createVertexArray();
      gl.bindVertexArray(square);
      buffer(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      blank = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, blank);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([150, 144, 132, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      for (const c of cells.values()) c.body = c.extra = c.road = c.grove = c.tex = null, (c.level = 0);
    },
    onRemove() {
      for (const c of cells.values()) {
        drop(c.body), drop(c.extra), drop(c.road);
        c.grove?.bufs.forEach((b) => gl.deleteBuffer(b));
        c.grove?.vaos.forEach((v) => gl.deleteVertexArray(v));
        if (c.tex) gl.deleteTexture(c.tex);
        c.body = c.extra = c.road = c.grove = c.tex = null;
      }
      Object.values(P).forEach((p) => gl.deleteProgram(p.p));
    },
    render(_, args) {
      if (!this.on || map.getTerrain() || map.getZoom() < 12.6) return;
      const M = args.defaultProjectionData.mainMatrix, t0 = performance.now();
      const eye = this.eye ?? camera(map);
      const ex = mercX(eye[0]), ey = mercY(eye[1]), alt = eye[2];
      // --- what is in view, nearest first
      const seen = [];
      for (const c of cells.values()) {
        c.e = [(ex - c.ox) / c.mpu, (ey - c.oy) / c.mpu, alt];
        const gx = Math.max(0, -c.e[0], c.e[0] - c.size), gy = Math.max(0, -c.e[1], c.e[1] - c.size);
        c.d = Math.hypot(gx, gy, alt * 0.75);
        const m = (c.m ??= new Float32Array(16)), k = c.mpu;
        for (let r = 0; r < 4; r++) {
          m[r] = M[r] * k;
          m[4 + r] = M[4 + r] * k;
          m[8 + r] = M[8 + r] * k;
          m[12 + r] = M[r] * c.ox + M[4 + r] * c.oy + M[12 + r];
        }
        let l = 0, rr = 0, b = 0, t = 0, w = 0;
        for (let i = 0; i < 8; i++) {
          const x = i & 1 ? c.size + 6 : -6, y = i & 2 ? c.size + 6 : -6, z = i & 4 ? c.top : 0;
          const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Wd = m[3] * x + m[7] * y + m[11] * z + m[15];
          X < -Wd && l++, X > Wd && rr++, Y < -Wd && b++, Y > Wd && t++, Wd <= 0 && w++;
        }
        if (l < 8 && rr < 8 && b < 8 && t < 8 && w < 8) seen.push(c);
      }
      seen.sort((a, b) => a.d - b.d);
      // --- build and load, a little per frame
      let more = false;
      // Tarmac at eye level, and over the photo once the map is close enough.
      const tar = this.street ? 1 : this.photo ? Math.min(1, Math.max(0, (map.getZoom() - 15.4) / 0.8)) : 0;
      const busy = () => performance.now() - t0 > (this.eager ? 60 : 7);
      for (const c of seen) {
        const want = (key, cond, make) => {
          if (c[key] || !cond) return;
          if (busy()) more = true;
          else c[key] = make(c);
        };
        want("body", c.builds.length, body);
        want("road", tar > 0 && c.d < REACH.road && c.segs.length, roads);
        want("grove", c.d < REACH.tree && c.trees.length, grove);
        want("extra", c.d < REACH.detail && c.builds.length, extras);
        if (c.pending) busy() ? (more = true) : applyPicture(c);
        if (this.photo && !c.wants && loading < 5 && !(c.retry > performance.now())) {
          const z = c.d < REACH.z18 ? 18 : c.d < REACH.z17 ? 17 : 16;
          if (c.level < z) picture(c, c.level === 0 ? 16 : z);
        }
        c.used = t0;
      }
      // --- shared state
      const n = this.night, sun = n ? [-0.80, 0.18, 0.30] : [-0.46, 0.52, 0.72], sl = Math.hypot(...sun);
      const S = sun.map((v) => v / sl), cast = [-S[0] / S[2], -S[1] / S[2]].map((v) => v * (n ? 0.55 : 1));
      const hazeK = [1 / (this.eye ? 2600 : 9000), this.eye ? 0.75 : 0.35];
      const use = (p) => {
        gl.useProgram(p.p);
        const u = p.u;
        if (u.u_sun) gl.uniform3fv(u.u_sun, S);
        if (u.u_night) gl.uniform1f(u.u_night, n);
        if (u.u_haze) gl.uniform2fv(u.u_haze, hazeK);
        if (u.u_tex) gl.uniform1i(u.u_tex, 0);
        return u;
      };
      const bind = (u, c) => {
        gl.uniformMatrix4fv(u.u_m, false, c.m);
        if (u.u_eye) gl.uniform3fv(u.u_eye, c.e);
        if (u.u_size) {
          gl.bindTexture(gl.TEXTURE_2D, (this.photo && c.tex) || blank);
          gl.uniform1f(u.u_size, c.size);
          gl.uniform1f(u.u_photo, this.photo ? 1 : 0);
          gl.uniform1f(u.u_lod, c.tex && this.photo ? Math.log2((7 * 256 * 2 ** (c.level - Z)) / c.size) : 0);
        }
      };
      gl.activeTexture(gl.TEXTURE0);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      // --- tarmac
      if (this.street && this.photo && eye[2] < 60) {
        const u = use(P.ground);
        gl.disable(gl.DEPTH_TEST);
        gl.bindVertexArray(square);
        for (const c of seen) if (c.tex && c.d < 200) bind(u, c), gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (tar > 0) {
        const u = use(P.road);
        gl.disable(gl.DEPTH_TEST);
        gl.uniform1f(u.u_alpha, tar);
        gl.uniform1f(u.u_far, REACH.road);
        for (const grow of [1.3, 0]) {
          gl.uniform1f(u.u_grow, grow);
          for (const c of seen) if (c.road && c.d < REACH.road) bind(u, c), gl.bindVertexArray(c.road.vao), gl.drawElements(gl.TRIANGLES, c.road.n, gl.UNSIGNED_INT, 0);
        }
      }
      // --- shadows on the ground, each spot darkened once
      const lod = (c) => (c.d < REACH.leaf ? 0 : c.d < REACH.leaf * 2.4 ? 1 : 2);
      const withTrees = map.getZoom() > 14.6 || !!this.eye;
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.STENCIL_TEST);
      gl.stencilMask(255);
      gl.clearStencil(0);
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.stencilFunc(gl.EQUAL, 0, 255);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      const dark = n ? [0, 0, 0.02, 0.34] : this.photo ? [0.01, 0.015, 0.03, 0.42] : [0.04, 0.05, 0.08, 0.17];
      {
        const u = use(P.shade);
        gl.uniform3f(u.u_shadow, cast[0], cast[1], 1);
        gl.uniform4fv(u.u_col, dark);
        for (const c of seen) if (c.body && c.d < 6000) bind(u, c), gl.bindVertexArray(c.body.vao), gl.drawElements(gl.TRIANGLES, c.body.n, gl.UNSIGNED_INT, 0);
      }
      if (withTrees) {
        const u = use(P.treeShade);
        gl.uniform3f(u.u_shadow, cast[0], cast[1], 1);
        gl.uniform4fv(u.u_col, dark);
        for (const c of seen) if (c.grove && c.d < REACH.tree * 0.6) bind(u, c), gl.bindVertexArray(c.grove.vaos[2]), gl.drawElementsInstanced(gl.TRIANGLES, trees[2].n, gl.UNSIGNED_SHORT, 0, c.grove.n);
      }
      gl.disable(gl.STENCIL_TEST);
      // --- buildings and trees
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      let tris = 0;
      {
        const u = use(P.body);
        gl.uniform3f(u.u_shadow, 0, 0, 0);
        for (const c of seen)
          for (const o of [c.body, c.d < REACH.detail ? c.extra : null]) if (o) bind(u, c), gl.bindVertexArray(o.vao), gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_INT, 0), (tris += o.n / 3);
      }
      if (withTrees) {
        const u = use(P.tree);
        gl.uniform3f(u.u_shadow, 0, 0, 0);
        for (const c of seen) {
          if (!c.grove || c.d > REACH.tree) continue;
          const l = lod(c);
          bind(u, c);
          gl.uniform1f(u.u_leaf, l === 0 ? 1 : 0);
          gl.bindVertexArray(c.grove.vaos[l]);
          gl.drawElementsInstanced(gl.TRIANGLES, trees[l].n, gl.UNSIGNED_SHORT, 0, c.grove.n);
          tris += (trees[l].n / 3) * c.grove.n;
        }
      }
      gl.bindVertexArray(null);
      // --- forget sharp pictures and small parts that are far behind
      const old = [...cells.values()].filter((c) => c.level > 16 && c.used !== t0);
      const cap = small ? 14 : 40;
      if (old.length > cap) for (const c of old.sort((a, b) => a.used - b.used).slice(0, old.length - cap)) gl.deleteTexture(c.tex), (c.tex = null), (c.level = 0), drop(c.extra), (c.extra = null);
      this.stats = { cells: seen.length, tris: Math.round(tris), loading, more, ms: +(performance.now() - t0).toFixed(1) };
      if (more) map.triggerRepaint();
    },
  };
}
