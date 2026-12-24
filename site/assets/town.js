// Draws the town over GeoLibre's map: buildings with the satellite photo on
// their roofs, painted fronts, shadows, trees and street-level tarmac.
// Work is split into z16 map tiles, built and textured as they come into view.
import { BODY_VS, BODY_FS, SHADOW_FS, TREE_VS, TREE_FS, ROAD_VS, ROAD_FS, GROUND_VS, GROUND_FS, APRON_VS, APRON_FS, PROP_VS, PROP_FS, LEAF_VS, LEAF_FS, LEAF_SHADOW_FS, WEED_VS, WEED_FS, SKY_VS, SKY_FS, BOARD_VS, BOARD_FS } from "./shaders.js";
import { campus, facade, plan, CENTRE } from "./campus.js";
import { TREES as CAMPUS_TREES } from "./campus-trees.js";
import { make } from "./props.js";
import { Geo, MAT, simplify } from "./geo.js";

const Z = 16, N = 2 ** Z;
const mercX = (lng) => (lng + 180) / 360;
const mercY = (lat) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;
const latOf = (my) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * my))) * 180) / Math.PI;
// Three addresses of one server: browsers open only six connections to each.
const PHOTO = (z, x, y) => `https://wayback${["", "-a", "-b"][(x + y) % 3]}.maptiles.arcgis.com/arcgis/rest/services/world_imagery/wmts/1.0.0/default028mm/mapserver/tile/32553/${z}/${y}/${x}`; // the clear May 2025 photo
const TREEBOX = [79.94, 15.44, 80.12, 15.57];
const small = matchMedia("(pointer: coarse)").matches, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const REACH = small ? { detail: 420, z18: 480, z17: 1300, tree: 1500, leaf: 260, road: 1500, card: 110, board: 160, prop: 330 } : { detail: 700, z18: 850, z17: 2300, tree: 3000, leaf: 480, road: 2600, card: 230, board: 330, prop: 650 };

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

/** A picture of leaves for the tree crowns. */
function leafPicture() {
  const cv = document.createElement("canvas"), n = 256;
  cv.width = cv.height = n;
  const g = cv.getContext("2d");
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = 13 + r() * 12, v = 70 + (i / 150) * 90 + r() * 40;
    g.save();
    g.translate(x, y);
    g.rotate(a + (r() - 0.5) * 1.6);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath();
    g.moveTo(-l, 0);
    g.quadraticCurveTo(0, -l * 0.62, l, 0);
    g.quadraticCurveTo(0, l * 0.62, -l, 0);
    g.fill();
    g.strokeStyle = `rgba(0,0,0,.25)`;
    g.beginPath();
    g.moveTo(-l, 0);
    g.lineTo(l, 0);
    g.stroke();
    g.restore();
  }
  return cv;
}
/** Which roof a place of worship gets, from its name. */
const HOLY = (names) => {
  const n = names?.find(([, g]) => g === "Worship")?.[0];
  return !n ? null : /masjid|mosque|dargah|idgah|eidgah/i.test(n) ? "mosque" : /church|fellowship|calvary|gospel|prayer|baptist|christ|lutheran|hebron|bethel|pentecost|cathedral/i.test(n) ? "church" : /ashram|asramam|meditation|jain/i.test(n) ? null : "temple";
};
const BOARD_COLOURS = { Health: ["#0c6b4b", "#fff"], Money: ["#123c7c", "#fff"], Education: ["#7a1f2b", "#ffe9a8"], Food: ["#b3261e", "#ffe37a"], Shops: ["#e3a712", "#5a1010"], Stay: ["#3d2a63", "#fff"], Worship: ["#f2e4c0", "#8a2a12"], Transport: ["#1d2a33", "#ffd54a"], Civic: ["#1f4f8f", "#fff"], Leisure: ["#a3195b", "#fff"], Other: ["#f3f1ea", "#20333f"] };

/** 4x4 inverse, column-major. */
function invert(m) {
  const o = new Float64Array(16), a = Float64Array.from(m), e = Float64Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  for (let c = 0; c < 4; c++) {
    let p = c;
    for (let r = c + 1; r < 4; r++) if (Math.abs(a[c * 4 + r]) > Math.abs(a[c * 4 + p])) p = r;
    for (let k = 0; k < 4; k++) [a[k * 4 + c], a[k * 4 + p]] = [a[k * 4 + p], a[k * 4 + c]], ([e[k * 4 + c], e[k * 4 + p]] = [e[k * 4 + p], e[k * 4 + c]]);
    const d = a[c * 4 + c];
    for (let k = 0; k < 4; k++) (a[k * 4 + c] /= d), (e[k * 4 + c] /= d);
    for (let r = 0; r < 4; r++) {
      if (r === c) continue;
      const f = a[c * 4 + r];
      for (let k = 0; k < 4; k++) (a[k * 4 + r] -= f * a[k * 4 + c]), (e[k * 4 + r] -= f * e[k * 4 + c]);
    }
  }
  o.set(e);
  return o;
}

/** shift: metres the photo is off, per z16 tile. rails: lines of [lng, lat]. way: the ride. */
export function townLayer(world, treeBytes, places = [], { shift = {}, rails = [], way = [] } = {}) {
  // The campus has its own model; its outlines replace the mapped ones.
  const CX = mercX(CENTRE[0]), CY = mercY(CENTRE[1]), CM = 1 / (40075016.686 * Math.cos((CENTRE[1] * Math.PI) / 180));
  const model = campus();
  world.replace((b) => /SSN engineering/i.test(b.n ?? ""), model.solid.map((s) => ({ h: s.h, ring: [...s.ring, s.ring[0]].map(([x, y]) => [(CX + x * CM) * 360 - 180, latOf(CY + y * CM)]) })));
  // One flat frame for the whole town.
  const GX = mercX(80.05), GY = mercY(15.505), GM = 1 / (40075016.686 * Math.cos((15.505 * Math.PI) / 180));
  const flat = ([x, y]) => [(mercX(x) - GX) / GM, (mercY(y) - GY) / GM];
  const boards = new Map(); // building -> names on it
  for (const [name, group, x, y] of places) {
    if (group === "Area" || name.length > 46) continue;
    let best = null, bd = 16 / 111000;
    for (const list of around(x, y))
      for (const b of list) {
        if (b.t === "model" || b.a < 25) continue;
        const d = Math.hypot(Math.max(b.box[0] - x, 0, x - b.box[2]), Math.max(b.box[1] - y, 0, y - b.box[3]));
        if (d < bd) (bd = d), (best = b);
      }
    if (best) boards.has(best) ? boards.get(best).push([name, group]) : boards.set(best, [[name, group]]);
  }
  function* around(x, y) {
    const cx = Math.floor((x - 79.9) / 0.002), cy = Math.floor((y - 15.4) / 0.002);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) yield world.cell(cx + i, cy + j) ?? [];
  }
  let gl, map, P = {}, blank, square, mats, leafs, leaf, weed, shadow, land = [], relief, props = {}, arches, clock = 0, trees = [];
  const cells = new Map(), joints = new Map(), jkey = (p) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
  /** Sideways direction at each point of a line, so that edges stay parallel round bends. */
  const mitres = (g) => {
    const q = g.map(flat), side = q.slice(1).map((b, i) => {
      const L = Math.hypot(b[0] - q[i][0], b[1] - q[i][1]) || 1;
      return [-(b[1] - q[i][1]) / L, (b[0] - q[i][0]) / L];
    });
    return q.map((_, i) => {
      const a = side[Math.max(0, i - 1)], b = side[Math.min(side.length - 1, i)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1, k = 1 / Math.max(0.6, (x * b[0] + y * b[1]) / l);
      return [(x / l) * k, (y / l) * k];
    });
  };
  const cellAt = (lng, lat) => Math.floor(mercX(lng) * N) * 1e5 + Math.floor(mercY(lat) * N);
  const cell = (k) => {
    let c = cells.get(k);
    if (!c) {
      const x = Math.floor(k / 1e5), y = k % 1e5, my = (y + 0.5) / N;
      const mpu = 1 / (40075016.686 * Math.cos((latOf(my) * Math.PI) / 180)); // mercator units per metre
      cells.set(k, (c = { x, y, ox: x / N, oy: y / N, mpu, size: 1 / N / mpu, builds: [], trees: [], palms: [], segs: [], ups: [], rails: [], path: [], level: 0, top: 6, rise: 0, furniture: null }));
    }
    return c;
  };
  for (const list of world.walls.values())
    for (const b of list) {
      if (b.t === "model") continue;
      const c = cell(cellAt((b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2));
      c.builds.push(b);
      c.top = Math.max(c.top, b.h + 3);
    }
  for (const f of world.roads) {
    const g = f.geometry.coordinates, wide = (f.properties.w ?? 4) / 2;
    let s = 0;
    const z = f.properties.z, mitre = z && mitres(g);
    if (z) for (const p of g) joints.set(jkey(p), (joints.get(jkey(p)) ?? 0) + (p === g[0] || p === g.at(-1) ? 1 : 2));
    for (let i = 1; i < g.length; i++) {
      const c = cell(cellAt((g[i - 1][0] + g[i][0]) / 2, (g[i - 1][1] + g[i][1]) / 2));
      const seg = [g[i - 1], g[i], wide, s, f.properties.k];
      if (z && z[i - 1] + z[i] > 0.1) c.ups.push(Object.assign(seg, { z: [z[i - 1], z[i]], m: [mitre[i - 1], mitre[i]], p: f.properties })), (c.top = Math.max(c.top, Math.max(z[i - 1], z[i]) + 10));
      c.segs.push(seg);
      s += Math.hypot((mercX(g[i][0]) - mercX(g[i - 1][0])) / c.mpu, (mercY(g[i][1]) - mercY(g[i - 1][1])) / c.mpu);
    }
  }
  for (let i = 1; i < way.length; i++) cell(cellAt((way[i - 1][0] + way[i][0]) / 2, (way[i - 1][1] + way[i][1]) / 2)).path.push([way[i - 1], way[i], 0.34, i, "way"]);
  for (const line of rails) {
    let s = 0;
    for (let i = 1; i < line.length; i++) {
      const c = cell(cellAt((line[i - 1][0] + line[i][0]) / 2, (line[i - 1][1] + line[i][1]) / 2));
      c.rails.push([line[i - 1], line[i], 2.1, s, "rail"]);
      s += Math.hypot((mercX(line[i][0]) - mercX(line[i - 1][0])) / c.mpu, (mercY(line[i][1]) - mercY(line[i - 1][1])) / c.mpu);
    }
  }
  if (treeBytes) {
    const d = new DataView(treeBytes);
    for (let o = 0; o + 5 <= treeBytes.byteLength; o += 5) {
      const lng = TREEBOX[0] + (d.getUint16(o, true) / 65535) * (TREEBOX[2] - TREEBOX[0]);
      const lat = TREEBOX[1] + (d.getUint16(o + 2, true) / 65535) * (TREEBOX[3] - TREEBOX[1]);
      const h = d.getUint8(o + 4);
      if (lng > 79.96715 && lng < 79.9716 && lat > 15.5356 && lat < 15.5403) continue; // see campus-trees.js
      const c = cell(cellAt(lng, lat));
      const tx = (mercX(lng) - c.ox) / c.mpu, ty = (mercY(lat) - c.oy) / c.mpu, luck = ((o * 7919) % 10007) / 10007;
      if (h >= 7 && luck < 0.3) c.palms.push(tx, ty, 0, luck * 700, 1, 1, 1, Math.min(1.5, h / 8.3));
      else c.trees.push(tx, ty, h, luck);
      c.top = Math.max(c.top, h + 2);
    }
  }

  for (let i = 0; i < CAMPUS_TREES.length; i += 3) {
    const [x, y] = plan(CAMPUS_TREES[i], CAMPUS_TREES[i + 1]), lng = (CX + x * CM) * 360 - 180, lat = latOf(CY + y * CM), c = cell(cellAt(lng, lat));
    c.trees.push((mercX(lng) - c.ox) / c.mpu, (mercY(lat) - c.oy) / c.mpu, CAMPUS_TREES[i + 2], ((i * 7919) % 1009) / 1009);
    c.top = Math.max(c.top, 14);
  }

  // Cells with a hill in them, including those with nothing built there.
  const lngAt = (c, x) => (c.ox + x * c.mpu) * 360 - 180, latAt = (c, y) => latOf(c.oy + y * c.mpu);
  if (world.relief) {
    const { z, w, h, box } = world.relief;
    for (let j = 0; j < h; j += 8) for (let i = 0; i < w; i += 8) if (z[j * w + i] > 0.3) cell(cellAt(box[0] + ((i + 0.5) / w) * (box[2] - box[0]), box[3] - ((j + 0.5) / h) * (box[3] - box[1])));
    for (const c of cells.values()) {
      for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14; j++) c.rise = Math.max(c.rise, world.ground(lngAt(c, (c.size * i) / 14), latAt(c, (c.size * j) / 14)));
      c.top += c.rise * 1.1;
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
      const busy = near && near.d < 30 && near.p.w >= 6.5, tall = b.h, luck = (seed * 7) % 100, plainUse = !boards.get(b) && !b.t;
      const L4 = r.map((p, i) => Math.hypot(r[(i + 1) % 4][0] - p[0], r[(i + 1) % 4][1] - p[1])), box4 = r.length === 4 && Math.abs(L4[0] - L4[2]) < 1.2 && Math.abs(L4[1] - L4[3]) < 1.2 && Math.min(...L4) > 2.2;
      const shed = box4 && (b.t === "industrial" || (b.a > 330 && tall < 8 && plainUse && luck < 80)) && Math.min(...L4) < 40;
      const cottage = box4 && !shed && plainUse && tall < 3.7 && b.a < 95 && luck < (busy ? 18 : 42);
      return { shed, pitch: shed ? 0.16 : cottage ? 0.2 + (seed % 5) * 0.03 : 0, brick: !shed && plainUse && tall < 4.5 && seed % 17 === 3, names: boards.get(b), stone: !!boards.get(b)?.some(([n]) => /jewet/i.test(n)), r, cx, cy, h: b.h, a: b.a, seed, front, holy: HOLY(boards.get(b)), shop: !shed && !HOLY(boards.get(b)) && b.h > 3.4 && b.a > 45 && seed % 100 < (busy ? 78 : 16), edu: false };
    });
    return c.local;
  }
  /** Two slopes and two gable ends over a four-cornered building. */
  function pitched(m, b) {
    const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const r = d(b.r[0], b.r[1]) >= d(b.r[1], b.r[2]) ? b.r : [b.r[1], b.r[2], b.r[3], b.r[0]]; // eaves: 0-1 and 2-3
    const L = d(r[0], r[1]), W = d(r[1], r[2]), up = b.pitch * W, ux = (r[1][0] - r[0][0]) / L, uy = (r[1][1] - r[0][1]) / L, o = Math.min(0.5, W * 0.08), e = Math.min(0.45, L * 0.05);
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], A = mid(r[0], r[3]), B = mid(r[1], r[2]);
    for (const [p, q, a, c] of [[r[0], r[1], A, B], [r[2], r[3], B, A]]) {
      const s = p === r[0] ? 1 : -1, vx = p[0] - a[0], vy = p[1] - a[1], w = Math.hypot(vx, vy) || 1, k = 1 + o / w, drop = (up * o) / w, len = Math.hypot(up, w), nx = ((vx / w) * up) / len, ny = ((vy / w) * up) / len, X = ux * e * s, Y = uy * e * s;
      const v = [m.vert(a[0] + vx * k - X, a[1] + vy * k - Y, b.h - drop, 0, L, b, nx, ny, 4, 0), m.vert(c[0] + (q[0] - c[0]) * k + X, c[1] + (q[1] - c[1]) * k + Y, b.h - drop, L, L, b, nx, ny, 4, 0), m.vert(c[0] + X, c[1] + Y, b.h + up, L, L, b, nx, ny, 4, 0), m.vert(a[0] - X, a[1] - Y, b.h + up, 0, L, b, nx, ny, 4, 0)];
      m.i.push(v[0], v[1], v[2], v[0], v[2], v[3]);
    }
    for (const [p, q, t, s] of [[r[3], r[0], A, -1], [r[1], r[2], B, 1]]) {
      const v = [p, q].map((u) => m.vert(u[0], u[1], b.h, 0, L, b, ux * s, uy * s, 2, 0));
      m.i.push(v[0], v[1], m.vert(t[0], t[1], b.h + up, 0, L, b, ux * s, uy * s, 2, 0));
    }
  }
  /** Swept earth round the foot of each building: x, y, strength. */
  function apron(c) {
    const v = [], idx = [];
    for (const b of ready(c)) {
      const n = b.r.length, w = 0.9 + (b.seed % 9) * 0.12, side = b.r.map((p, i) => {
        const q = b.r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        return [-(q[1] - p[1]) / L, (q[0] - p[0]) / L];
      }), s = v.length / 3;
      b.r.forEach((p, i) => {
        const a = side[(i + n - 1) % n], q = side[i], x = a[0] + q[0], y = a[1] + q[1], l = Math.hypot(x, y) || 1, k = (w * 1.25) / l;
        v.push(p[0], p[1], 1, p[0] + x * k, p[1] + y * k, 0);
        const j = (i + 1) % n;
        idx.push(s + i * 2, s + i * 2 + 1, s + j * 2 + 1, s + i * 2, s + j * 2 + 1, s + j * 2);
      });
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const bufs = [buffer(gl.ARRAY_BUFFER, new Float32Array(v)), buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx))];
    gl.enableVertexAttribArray(0), gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return { vao, bufs, n: idx.length };
  }
  function body(c) {
    const list = ready(c), m = new Mesh(list.length * 28 + 8);
    for (const b of list) {
      const rise = b.pitch ? 0 : b.h > 5 || b.a > 90 ? 0.85 : 0.25;
      // On a slope the walls reach down to the lowest corner.
      const g0 = c.rise > 0.3 ? world.ground(lngAt(c, b.cx), latAt(c, b.cy)) : 0;
      const foot = g0 || c.rise > 0.3 ? Math.min(0, ...b.r.map((p) => world.ground(lngAt(c, p[0]), latAt(c, p[1])) - g0)) - 0.3 : 0;
      b.r.forEach((p, i) => m.wall(p, b.r[(i + 1) % b.r.length], foot, b.h + rise, b, 0, (i === b.front ? 1 : 0) + (!b.shed && (b.shop || (b.names && !b.holy)) ? 2 : 0) + (b.brick ? 4 : 0) + (b.stone ? 8 : 0) + (b.shed ? 16 : 0)));
      if (b.pitch) pitched(m, b);
      else m.lid(b.r, b.h, b, 1);
    }
    return upload(m);
  }
  /** A low wall round the plot where there is room for one, with a gap for the gate. */
  function yard(c, b) {
    if (b.yard !== undefined || b.r.length !== 4 || b.a < 55 || b.a > 420 || b.shop || b.names || (b.seed * 3) % 100 > 46) return (b.yard ??= null);
    b.yard = null;
    const n = 4, gap = 2 + (b.seed % 4) * 0.5, side = b.r.map((p, i) => {
      const q = b.r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [-(q[1] - p[1]) / L, (q[0] - p[0]) / L];
    });
    const R = b.r.map((p, i) => [p[0] + (side[(i + 3) % 4][0] + side[i][0]) * gap, p[1] + (side[(i + 3) % 4][1] + side[i][1]) * gap]);
    for (let i = 0; i < 4; i++)
      for (let t = 0; t < 1; t += 0.16) {
        const x = lngAt(c, R[i][0] + (R[(i + 1) % 4][0] - R[i][0]) * t), y = latAt(c, R[i][1] + (R[(i + 1) % 4][1] - R[i][1]) * t), near = world.road(x, y, 0);
        if (world.blocked(x, y, 1) || (near && near.d < (near.p.w ?? 4) / 2 + 0.5)) return;
      }
    b.yard = [];
    const h = 1.2 + (b.seed % 5) * 0.15;
    R.forEach((p, i) => {
      const q = R[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, gate = i === b.front ? [L * 0.5 - 1.4, L * 0.5 + 1.4] : [L, L];
      for (const [s, e] of [[0, gate[0]], [gate[1], L]]) {
        if (e - s < 0.4) continue;
        const at = (d, o) => [p[0] + ux * d + side[i][0] * o, p[1] + uy * d + side[i][1] * o], w = [at(s, 0), at(s, 0.16), at(e, 0.16), at(e, 0)].reverse();
        w.h = h;
        b.yard.push(w);
      }
    });
    world.addBuildings({ features: b.yard.map((w) => ({ geometry: { coordinates: [[...w, w[0]].map(([x, y]) => [lngAt(c, x), latAt(c, y)])] }, properties: { h, a: 0, t: "model" } })) });
  }
  function fences(c) {
    const m = new Mesh(2000);
    for (const b of ready(c)) {
      yard(c, b);
      if (b.yard) for (const w of b.yard) m.block(w, -0.3, w.h, b, 2);
    }
    return upload(m);
  }
  function extras(c) {
    const m = new Mesh(4000);
    for (const b of ready(c)) {
      const { r, front } = b, p = r[front], q = r[(front + 1) % r.length];
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 2) continue;
      if (b.pitch) continue;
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
          const ring = Array.from({ length: 12 }, (_, i) => [tx + 0.68 * Math.cos((-i * Math.PI) / 6), ty + 0.68 * Math.sin((-i * Math.PI) / 6)]);
          m.block(ring, b.h + 0.55, b.h + 1.95, b, 3);
          m.block(box(tx, ty, 1.25, 1.25), b.h, b.h + 0.55, b, 2);
          if (b.seed % 3 === 0) {
            const sx = tx - ux * 2.1, sy = ty - uy * 2.1;
            if (inside(sx, sy)) {
              const ring2 = Array.from({ length: 10 }, (_, i) => [sx + 0.5 * Math.cos((-i * Math.PI) / 5), sy + 0.5 * Math.sin((-i * Math.PI) / 5)]);
              m.block(ring2, b.h + 0.4, b.h + 1.45, b, 3);
            }
          }
        }
      }
    }
    return upload(m);
  }
  const LANE = /residential|service|living|track|path|pedestrian|footway|steps|unclassified/;
  const roadVao = (v, idx) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const bufs = [buffer(gl.ARRAY_BUFFER, new Float32Array(v)), buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx))];
    for (const [i, n, o] of [[0, 4, 0], [1, 4, 16], [2, 2, 32]]) gl.enableVertexAttribArray(i), gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o);
    gl.bindVertexArray(null);
    return { vao, bufs, n: idx.length };
  };
  /** Street surfaces: x y sideways | along side half-width cap | height lane. */
  function roads(c, segs = c.segs.filter((s) => !s.z).concat(c.rails)) {
    const v = [], idx = [], xy = (p) => [(mercX(p[0]) - c.ox) / c.mpu, (mercY(p[1]) - c.oy) / c.mpu];
    for (const s of segs)
      for (const e of s[4] === "rail" || s[4] === "way" ? [] : [0, 1]) {
        const [x, y] = xy(s[e]), n = v.length / 10, w = s[2], z = s.z?.[e] ?? 0, l = LANE.test(s[4]) && w < 3.3 ? 1 : 0;
        v.push(x, y, 0, 0, 0, 0, w, 1, z, l);
        for (let k = 0; k < 10; k++) v.push(x, y, Math.cos(k * 0.6283), Math.sin(k * 0.6283), 0, 1, w, 1, z, l), idx.push(n, n + 1 + k, n + 1 + ((k + 1) % 10));
      }
    for (const seg of segs) {
      const [a, b, w, s0, k] = seg, p = xy(a), q = xy(b), L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 0.05) continue;
      const l = k === "way" ? 3 : k === "rail" ? 2 : LANE.test(k) && w < 3.3 ? 1 : 0, N = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L], M = seg.m ?? [N, N], z = seg.z ?? [0, 0];
      const steep = c.rise > 0.3 && [a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]].some((t) => world.ground(...t) > 0.05), parts = steep ? Math.ceil(L / 7) : 1;
      for (let i = 0; i < parts; i++) {
        const at = (t) => ({ x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, n: t === 0 ? M[0] : t === 1 ? M[1] : N, z: z[0] + (z[1] - z[0]) * t, s: s0 + L * t }), A = at(i / parts), B = at((i + 1) / parts), n = v.length / 10;
        for (const [e, d] of [[A, 1], [A, -1], [B, -1], [B, 1]]) v.push(e.x, e.y, e.n[0] * d, e.n[1] * d, e.s, d, w, 0, e.z, l);
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
      }
    }
    return roadVao(v, idx);
  }
  /** Flyovers, bridges and the slopes up to them. */
  function decks(c) {
    const posts = [], g = new Geo(6000), xy = (p) => [(mercX(p[0]) - c.ox) / c.mpu, (mercY(p[1]) - c.oy) / c.mpu];
    const GREY = [0.62, 0.605, 0.57], PALE = [0.73, 0.715, 0.67], DARK = [0.47, 0.455, 0.43], SOIL = [0.45, 0.40, 0.27], GRASS = [0.37, 0.40, 0.22];
    for (const s of c.ups) {
      const p = xy(s[0]), q = xy(s[1]), hw = s[2], big = /trunk|primary|secondary/.test(s[4]), over = !!s.p.b, L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 0.05) continue;
      const land = [world.ground(...s[0]), world.ground(...s[1])], z = [land[0] + s.z[0], land[1] + s.z[1]], hi = Math.max(...s.z);
      const open = [0, 1].some((i) => (joints.get(jkey(s[i])) ?? 0) > 2);
      // The far half of a divided road, to fill the strip between the two.
      const mx = (s[0][0] + s[1][0]) / 2, my = (s[0][1] + s[1][1]) / 2, twin = big && s.p.o && !over ? world.road(mx, my, 0, (o) => o !== s.p && o.o && o.k === s.p.k && !o.b) : null;
      const between = twin ? twin.d - hw - (twin.p.w ?? 4) / 2 : 0, tw = between > 0.3 && between < 12 ? xy(twin.at) : null;
      for (const d of [1, -1]) {
        const n = [-(q[1] - p[1]) / L * d, ((q[0] - p[0]) / L) * d], at = (i, o, h) => { const e = i ? q : p, m = s.m[i]; return [e[0] + m[0] * d * o, e[1] + m[1] * d * o, h]; };
        const strip = (o1, h1, o2, h2, nz, col, m = MAT.concrete) => g.quad(at(0, o1, h1[0]), at(1, o1, h1[1]), at(1, o2, h2[1]), at(0, o2, h2[0]), [n[0] * (1 - Math.abs(nz)), n[1] * (1 - Math.abs(nz)), nz], col, m);
        const lift = (k) => z.map((v) => v + k), base = land.map((v) => v - 0.4), out = hw + 0.32;
        if (tw && (tw[0] - (p[0] + q[0]) / 2) * n[0] + (tw[1] - (p[1] + q[1]) / 2) * n[1] > 0) {
          strip(hw - 0.05, lift(-0.02), hw, lift(0.2), 0, PALE), strip(hw, lift(0.2), hw + between / 2 + 0.05, lift(0.24), 1, GRASS, MAT.matte);
          continue;
        }
        const wall = over || big || hi > 5.5;
        if (hi > 0.6 && !open && (wall || hi > 1.5)) {
          const h = wall ? 0.9 : 0.55, w = wall ? 0.32 : 0.2;
          strip(hw, lift(0), hw, lift(h), 0, PALE), g.i.length, strip(hw, lift(h), hw + w, lift(h), 1, PALE), strip(hw + w, lift(h), hw + w, lift(wall ? -0.1 : -0.3), 0, PALE);
        }
        if (over) strip(out, lift(0), out, lift(hi > 3 ? -1.1 : -0.5), 0, GREY), strip(out, lift(hi > 3 ? -1.1 : -0.5), 0, lift(hi > 3 ? -1.1 : -0.5), -1, DARK);
        else if (wall) strip(hw, lift(0), out, lift(0), 1, GREY), strip(out, lift(0), out, base, 0, GREY);
        else strip(hw - 0.1, lift(-0.03), hw + 0.9, lift(-0.08), 1, SOIL, MAT.matte), strip(hw + 0.9, lift(-0.08), hw + 0.9 + 1.5 * hi, [land[0] - 0.05, land[1] - 0.05], 0.75, s.p.k.length % 2 ? SOIL : GRASS, MAT.matte);
      }
      // Piers with a cross beam, kept off the streets and tracks below.
      if (over && hi > 3.5)
        for (let k = Math.ceil(s[3] / 22) * 22 - s[3]; k < L; k += 22) {
          const t = k / L, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, top = z[0] + (z[1] - z[0]) * t - 1.1, ground = land[0] + (land[1] - land[0]) * t;
          const under = world.road(lngAt(c, x), latAt(c, y), 0, (o) => !o.z);
          if (under && under.d < (under.p.w ?? 4) / 2 + 1) continue;
          const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, half = Math.min(1.6, hw * 0.4);
          posts.push([[0.7, half], [0.7, -half], [-0.7, -half], [-0.7, half]].map(([a, b]) => [x + ux * a - uy * b, y + uy * a + ux * b]));
          g.at(x, y, 0, Math.atan2(q[1] - p[1], q[0] - p[0]));
          g.box(-0.9, 0.9, -hw * 0.95, hw * 0.95, top - 1, top, GREY, MAT.concrete, "Z");
          g.box(-0.7, 0.7, -Math.min(1.6, hw * 0.4), Math.min(1.6, hw * 0.4), ground - 0.3, top - 1, PALE, MAT.concrete, "zZ");
          g.at();
        }
    }
    if (posts.length) world.addBuildings({ features: posts.map((r) => ({ geometry: { coordinates: [[...r, r[0]].map(([x, y]) => [lngAt(c, x), latAt(c, y)])] }, properties: { h: 4, a: 0, t: "model" } })) });
    const road = roads(c, c.ups), m = propMesh(g);
    return { road, frame: { vao: propVao(m), n: m.n }, vao: road.vao, bufs: [...road.bufs, m.vb, m.ib], n: road.n };
  }
  function grove(c) {
    const data = buffer(gl.ARRAY_BUFFER, new Float32Array(c.trees));
    c.trees.count = c.trees.length / 4;
    const pb = buffer(gl.ARRAY_BUFFER, new Float32Array(c.palms)), card = gl.createVertexArray();
    gl.bindVertexArray(card);
    gl.bindBuffer(gl.ARRAY_BUFFER, leaf.vb);
    gl.enableVertexAttribArray(0), gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(2), gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, data);
    gl.enableVertexAttribArray(1), gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 16, 0), gl.vertexAttribDivisor(1, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, leaf.ib);
    gl.bindVertexArray(null);
    return {
      card, palms: [props.palm, props.palm.lo, props.palm.far].map((m) => ({ vao: propVao(m, pb), n: m.n })), pn: c.palms.length / 8,
      n: c.trees.count, bufs: [data, pb],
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

  /** Weeds and scrub where the photo is green and nothing is built: grass tufts in 8 x 8 blocks. */
  function scrub(c) {
    const n = 8, S = 512, k = S / c.size, cv = new OffscreenCanvas(S, S), g = cv.getContext("2d", { willReadFrequently: true });
    const line = (p) => [((mercX(p[0]) - c.ox) / c.mpu) * k, ((mercY(p[1]) - c.oy) / c.mpu) * k];
    g.fillStyle = g.strokeStyle = "#000";
    for (const s of c.segs) g.lineWidth = (s[2] * 2 + 1.2) * k, g.beginPath(), g.moveTo(...line(s[0])), g.lineTo(...line(s[1])), g.stroke();
    for (const b of ready(c)) {
      g.beginPath();
      b.r.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)));
      g.closePath(), (g.lineWidth = 1.4 * k), g.fill(), g.stroke();
    }
    const used = g.getImageData(0, 0, S, S).data, T = c.tint, blocks = Array.from({ length: n * n }, () => []), step = small ? 2.6 : 1.7;
    let r = (c.x * 7919 + c.y * 104729) % 2147483647 || 1;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < c.size; y += step)
      for (let x = 0; x < c.size; x += step) {
        const px = x + rnd() * step, py = y + rnd() * step, a = rnd(), b = rnd();
        if (px >= c.size || py >= c.size) continue;
        const o = (Math.floor((py / c.size) * T.height) * T.width + Math.floor((px / c.size) * T.width)) * 4, green = T.data[o + 1] - Math.max(T.data[o], T.data[o + 2]);
        const wild = green > 14 ? 0.6 : green > 3 ? 0.32 : 0.045;
        if (a > wild || used[(Math.floor(py * k) * S + Math.floor(px * k)) * 4 + 3] > 20) continue;
        blocks[Math.floor((py / c.size) * n) * n + Math.floor((px / c.size) * n)].push(px, py, 0.2 + b * b * (green > 3 ? 0.55 : 0.25) + (b > 0.97 ? 0.4 : 0), rnd());
      }
    const all = blocks.flat(), data = buffer(gl.ARRAY_BUFFER, new Float32Array(all)), list = [];
    let from = 0;
    blocks.forEach((v, i) => {
      if (!v.length) return;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, weed.vb);
      gl.enableVertexAttribArray(0), gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, data);
      gl.enableVertexAttribArray(1), gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 16, from * 4), gl.vertexAttribDivisor(1, 1);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, weed.ib);
      gl.bindVertexArray(null);
      list.push({ vao, n: v.length / 4, x: (((i % n) + 0.5) * c.size) / n, y: ((Math.floor(i / n) + 0.5) * c.size) / n });
      from += v.length;
    });
    return { list, bufs: [data] };
  }

  const propMesh = (g) => {
    const vb = buffer(gl.ARRAY_BUFFER, new Uint8Array(g.b, 0, g.n * 20)), ib = buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(g.i));
    return { vb, ib, n: g.i.length };
  };
  /** Vertex array for a detailed mesh, with an optional instance buffer (x y z heading, r g b size). */
  const propVao = (m, inst) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vb);
    gl.enableVertexAttribArray(0), gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1), gl.vertexAttribPointer(1, 4, gl.BYTE, false, 20, 12);
    gl.enableVertexAttribArray(2), gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
    if (inst) {
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      for (const [i, o] of [[3, 0], [4, 16]]) gl.enableVertexAttribArray(i), gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, o), gl.vertexAttribDivisor(i, 1);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
    gl.bindVertexArray(null);
    return vao;
  };
  const NEAR = small ? 120 : 240;
  /** Pieces of the campus in as much detail as their distance deserves. */
  function campusDraw(F) {
    const CF = F.campus, out = [];
    for (const p of model.parts) {
      p.d = Math.hypot(Math.max(0, Math.hypot(CF.e[0] - p.x, CF.e[1] - p.y) - p.r), F.alt * 0.7);
      if (!p.near && p.d < NEAR * 1.15 && !F.more) (p.near = whole(p.make(true))), (F.more = true);
      if (p.near && p.d > NEAR * 3) drop(p.near), (p.near = null);
      out.push(p.d < NEAR && p.near ? p.near : p.far);
    }
    return out;
  }
  const whole = (g) => {
    const m = propMesh(g);
    m.vao = propVao(m);
    m.bufs = [m.vb, m.ib].filter(Boolean);
    return m;
  };
  const lone = (m) => (gl.vertexAttrib4f(3, 0, 0, 0, 0), gl.vertexAttrib4f(4, 1, 1, 1, 1), m);
  /** Poles beside the wider streets of a cell, and the wires between them. */
  function poles(c) {
    const inst = [], line = [], clear = (x, y) => !world.blocked((c.ox + x * c.mpu) * 360 - 180, latOf(c.oy + y * c.mpu), 1);
    let last = null;
    for (const seg of c.segs) {
      const [a, b, hw, s0, k] = seg;
      if ((a[0] > 79.9672 && a[0] < 79.9712 && a[1] > 15.5355 && a[1] < 15.5396) || hw < 2.4 || /track|path|motorway|service/.test(k)) continue;
      const p = [(mercX(a[0]) - c.ox) / c.mpu, (mercY(a[1]) - c.oy) / c.mpu], q = [(mercX(b[0]) - c.ox) / c.mpu, (mercY(b[1]) - c.oy) / c.mpu];
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L;
      if (!s0) last = null;
      for (let s = Math.ceil((s0 - 15) / 30) * 30 + 15 - s0; s < L; s += 30) {
        if (s < 0) continue;
        const o = hw + (seg.z ? 0.12 : 0.75), zz = seg.z ? seg.z[0] + (seg.z[1] - seg.z[0]) * (s / L) : 0, x = p[0] + ux * s + uy * o, y = p[1] + uy * s - ux * o;
        if (!clear(x, y) && zz < 3) {
          last = null;
          continue;
        }
        // the lamp arm (+y of the model) reaches over the road
        const at = [x, y, Math.atan2(-uy, -ux) + Math.PI, zz + (c.rise > 0.3 ? world.ground(lngAt(c, x), latAt(c, y)) : 0)];
        inst.push(x, y, zz, at[2], 1, 1, 1, 1);
        if (zz > 0.8) {
          last = null;
          continue;
        }
        if (last && Math.hypot(last[0] - x, last[1] - y) < 45)
          for (const e of [-0.8, 0, 0.8]) {
            const w = (t, z) => [t[0] - Math.sin(t[2]) * e, t[1] + Math.cos(t[2]) * e, z + t[3]], h = e ? 8.35 : 8.75, A = w(last, h), B = w(at, h);
            for (let i = 0; i < 6; i++) for (const f of [i / 6, (i + 1) / 6]) line.push(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f - 2.6 * f * (1 - f));
          }
        last = at;
      }
      last && Math.hypot(q[0] - last[0], q[1] - last[1]) > 60 && (last = null);
    }
    const ib = buffer(gl.ARRAY_BUFFER, new Float32Array(inst)), lb = buffer(gl.ARRAY_BUFFER, new Float32Array(line)), wire = gl.createVertexArray();
    gl.bindVertexArray(wire);
    gl.bindBuffer(gl.ARRAY_BUFFER, lb);
    gl.enableVertexAttribArray(0), gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return { bufs: [ib, lb], vao: propVao(props.pole, ib), n: inst.length / 8, wire, wn: line.length / 3 };
  }
  /** Benches and bus shelters beside the wider streets. */
  function furniture(c) {
    const benches = [], shelters = [];
    const clear = (x, y) => !world.blocked((c.ox + x * c.mpu) * 360 - 180, latOf(c.oy + y * c.mpu), 1);
    for (const seg of c.segs) {
      const [a, b, hw, s0, k] = seg;
      if (hw < 3.1 || /track|path|motorway|service|footway/.test(k) || (a[0] > 79.9672 && a[0] < 79.9712 && a[1] > 15.5355 && a[1] < 15.5396)) continue;
      const p = [(mercX(a[0]) - c.ox) / c.mpu, (mercY(a[1]) - c.oy) / c.mpu], q = [(mercX(b[0]) - c.ox) / c.mpu, (mercY(b[1]) - c.oy) / c.mpu];
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L;
      const heading = Math.atan2(-uy, -ux);
      for (let s = Math.ceil((s0 - 40) / 80) * 80 + 40 - s0; s < L; s += 80) {
        if (s < 0) continue;
        const o = hw + 1.15, x = p[0] + ux * s + uy * o, y = p[1] + uy * s - ux * o;
        if (!clear(x, y)) continue;
        const wide = /trunk|primary|secondary/.test(k);
        if (wide && ((s0 + s) | 0) % 160 < 80) shelters.push(x, y, 0, heading, 1, 1, 1, 1);
        else benches.push(x, y, 0, heading, 1, 1, 1, 1);
      }
    }
    const pack = (arr, mesh) => {
      if (!arr.length) return null;
      const ib = buffer(gl.ARRAY_BUFFER, new Float32Array(arr));
      return { buf: ib, vao: propVao(mesh, ib), n: arr.length / 8 };
    };
    return { benches: pack(benches, props.bench), shelters: pack(shelters, props.shelter) };
  }
  /** Temple towers, domes and steeples on places of worship. */
  function roofs(c) {
    const out = [];
    for (const kind of ["temple", "mosque", "church"]) {
      const inst = [];
      for (const b of ready(c)) {
        if (b.holy !== kind) continue;
        const p = b.r[b.front], q = b.r[(b.front + 1) % b.r.length], s = Math.max(0.55, Math.min(kind === "church" ? 1.7 : 1.5, Math.sqrt(b.a) / (kind === "temple" ? 8 : 10)));
        inst.push(b.cx, b.cy, b.h, Math.atan2(q[0] - p[0], -(q[1] - p[1])), 1, 1, 1, s);
        c.top = Math.max(c.top, b.h + 10 * s);
      }
      if (!inst.length) continue;
      const ib = buffer(gl.ARRAY_BUFFER, new Float32Array(inst));
      out.push({ kind, vao: propVao(props[kind], ib), n: inst.length / 8 });
    }
    return { list: out };
  }
  /** Boards with real names on the fronts of a cell's buildings. */
  function signs(c) {
    const list = ready(c).filter((b) => b.names), all = list.flatMap((b) => b.names.slice(0, 5));
    const cv = document.createElement("canvas"), rows = Math.max(1, Math.min(64, Math.ceil(all.length / 2)));
    cv.width = 1024;
    cv.height = 2 ** Math.ceil(Math.log2(rows * 64));
    const g = cv.getContext("2d"), v = [], idx = [];
    g.textAlign = "center";
    g.textBaseline = "middle";
    let slot = 0;
    for (const b of list) {
      const p = b.r[b.front], q = b.r[(b.front + 1) % b.r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const names = b.names.slice(0, 5);
      if (L < 2.2) continue;
      const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, nx = -uy, ny = ux, across = Math.max(1, Math.min(names.length, Math.floor(L / 4)));
      names.forEach(([name, group], i) => {
        if (slot >= rows * 2) return;
        const col = i % across, row = Math.floor(i / across), w = Math.min(6.4, (L - 0.3) / across - 0.2), h = Math.min(0.95, w / 5), mid = (L / across) * (col + 0.5);
        const top = Math.min(b.h - 0.05, 3.55) + row * (h + 0.15), out = b.h > 3.4 ? 0.16 : 0.08, sx = (slot % 2) * 512, sy = Math.floor(slot / 2) * 64;
        const [bg, fg] = BOARD_COLOURS[group] ?? BOARD_COLOURS.Other;
        g.fillStyle = bg;
        g.fillRect(sx, sy, 512, 64);
        g.strokeStyle = fg;
        g.globalAlpha = 0.5;
        g.strokeRect(sx + 4, sy + 4, 504, 56);
        g.globalAlpha = 1;
        g.fillStyle = fg;
        let size = 40;
        do g.font = `700 ${size}px "Anek Telugu", sans-serif`;
        while (g.measureText(name).width > 484 && (size -= 2) > 14);
        g.fillText(name, sx + 256, sy + 35);
        const g0 = world.ground(lngAt(c, b.cx), latAt(c, b.cy)), at = (s, o, z) => [p[0] + ux * s + nx * o, p[1] + uy * s + ny * o, z + g0], s = v.length / 7, k = 1 / cv.height;
        // left to right as seen from the street
        for (const [e, z, tu, tv] of [[mid + w / 2, top - h, sx + 1, sy + 63], [mid - w / 2, top - h, sx + 511, sy + 63], [mid - w / 2, top, sx + 511, sy + 1], [mid + w / 2, top, sx + 1, sy + 1]]) v.push(...at(e, out, z), tu / 1024, tv * k, nx, ny);
        idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
        slot++;
      });
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const bufs = [buffer(gl.ARRAY_BUFFER, new Float32Array(v)), buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx))];
    for (const [i, n, o] of [[0, 3, 0], [1, 2, 12], [2, 2, 20]]) gl.enableVertexAttribArray(i), gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o);
    gl.bindVertexArray(null);
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    sharpen();
    return { vao, bufs, n: idx.length, tex };
  }
  /** Tell a shader where a frame lies on the height picture. */
  const reliefBox = world.relief?.box ?? [79.93, 15.43, 80.13, 15.58], rx = [mercX(reliefBox[0]), mercX(reliefBox[2])], ry = [mercY(reliefBox[3]), mercY(reliefBox[1])];
  const place = (u, f) => u.u_ro && gl.uniform4f(u.u_ro, (f.ox - rx[0]) / (rx[1] - rx[0]), (f.oy - ry[0]) / (ry[1] - ry[0]), f.mpu / (rx[1] - rx[0]), f.mpu / (ry[1] - ry[0]));
  const sharpen = (target = gl.TEXTURE_2D) => {
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (ext) gl.texParameterf(target, ext.TEXTURE_MAX_ANISOTROPY_EXT, small ? 2 : 4);
  };
  async function loadMaterials() {
    const img = await createImageBitmap(await (await fetch(new URL("materials.webp", import.meta.url))).blob());
    const cv = document.createElement("canvas"), n = img.height / 512;
    cv.width = 512;
    cv.height = img.height;
    const g = cv.getContext("2d");
    g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, 512, img.height);
    img.close();
    cv.width = cv.height = 0;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, mats);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, 512, 512, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.data.buffer));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    sharpen(gl.TEXTURE_2D_ARRAY);
    gl.activeTexture(gl.TEXTURE0);
    map?.triggerRepaint();
  }

  // Satellite pictures, coarse first, sharper when close.
  let loading = 0, flying = 0; // cells waiting for a picture, photo tiles on their way
  const kept = new Map(); // photo tiles in use lately, shared by neighbouring cells
  function photoTile(z, x, y) {
    const k = `${z}/${x}/${y}`, have = kept.get(k);
    if (have) return kept.delete(k), kept.set(k, have), have;
    const got = fetch(PHOTO(z, x, y)).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then(createImageBitmap);
    flying++;
    got.catch(() => kept.delete(k)).finally(() => flying--);
    kept.set(k, got);
    if (kept.size > (small ? 60 : 140)) kept.delete([...kept.keys()].find((k) => !k.startsWith("12/"))); // the coarse ones stay
    return got;
  }
  /** One light picture of the whole town, so that no place is ever blank. */
  function overview() {
    const n = 2 ** 12 / N, at = [...cells.values()].map((c) => `${Math.floor(c.x * n)}/${Math.floor(c.y * n)}`);
    for (const k of new Set(at)) photoTile(12, ...k.split("/").map(Number)).catch(() => {});
  }
  async function picture(c, z) {
    c.wants = z;
    loading++;
    // Slide the photo so that it lies under the buildings it shows.
    const w = 256 * 2 ** (z - Z), size = Math.max(64, w), [x0, y0] = (shift[`${c.x}/${c.y}`] ?? [0, 0]).map((v, i) => (i ? c.y : c.x) * w + (v / c.size) * w);
    try {
      const jobs = [];
      for (let i = Math.floor(x0 / 256); i * 256 < x0 + w; i++)
        for (let j = Math.floor(y0 / 256); j * 256 < y0 + w; j++) jobs.push(photoTile(z, i, j).then((b) => [b, i, j]));
      const parts = await Promise.all(jobs), cv = document.createElement("canvas"), k = size / w;
      cv.width = cv.height = size;
      const g = cv.getContext("2d");
      for (const [b, i, j] of parts) g.drawImage(b, (i * 256 - x0) * k, (j * 256 - y0) * k, 256 * k, 256 * k);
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
    if (z > 16 && !c.tint) {
      const t = new OffscreenCanvas(256, 256).getContext("2d", { willReadFrequently: true });
      t.drawImage(cv, 0, 0, 256, 256);
      c.tint = t.getImageData(0, 0, 256, 256);
    }
    c.pending = null;
    if (c.tex) gl.deleteTexture(c.tex);
    c.tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, c.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    cv.width = cv.height = 0; // up to 4 MB each: do not wait for the browser to tidy up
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
    get programs() { return P; }, // for measuring
    dull: 0, // 0 sunny .. 1 overcast
    cloud: 0.35, // share of sky covered
    sun: null, // direction to the sun, or null for a pleasant default
    on: true,
    stats: {},
    onAdd(m, g) {
      map = m;
      gl = g;
      const attrs = ["a_pos", "a_w", "a_c", "a_n"];
      P = {
        body: program(BODY_VS, BODY_FS, attrs), shade: program(BODY_VS, SHADOW_FS, attrs),
        tree: program(TREE_VS, TREE_FS, ["a_v", "a_t"]), treeShade: program(TREE_VS, SHADOW_FS, ["a_v", "a_t"]),
        prop: program(PROP_VS, PROP_FS, ["a_pos", "a_nm", "a_col", "a_i", "a_j"]), propShade: program(PROP_VS, SHADOW_FS, ["a_pos", "a_nm", "a_col", "a_i", "a_j"]),
        leaf: program(LEAF_VS, LEAF_FS, ["a_v", "a_t", "a_k"]), leafShade: program(LEAF_VS, LEAF_SHADOW_FS, ["a_v", "a_t", "a_k"]),
        weed: program(WEED_VS, WEED_FS, ["a_v", "a_t"]),
        sky: program(SKY_VS, SKY_FS, ["a_g"]), board: program(BOARD_VS, BOARD_FS, ["a_pos", "a_uv", "a_n"]),
        road: program(ROAD_VS, ROAD_FS, ["a_r", "a_d", "a_z"]), ground: program(GROUND_VS, GROUND_FS, ["a_g"]), apron: program(APRON_VS, APRON_FS, ["a_g"]),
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
      land = [64, 24].map((k) => {
        const v = [], ix = [];
        for (let j = 0; j <= k; j++) for (let i = 0; i <= k; i++) v.push(i / k, j / k);
        for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) ix.push(j * (k + 1) + i, j * (k + 1) + i + 1, (j + 1) * (k + 1) + i, j * (k + 1) + i + 1, (j + 1) * (k + 1) + i + 1, (j + 1) * (k + 1) + i);
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        buffer(gl.ARRAY_BUFFER, new Float32Array(v)), buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix));
        gl.enableVertexAttribArray(0), gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindVertexArray(null);
        return { vao, n: ix.length };
      });
      relief = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, relief);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      if (world.relief) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, world.relief.w, world.relief.h, 0, gl.RED, gl.FLOAT, world.relief.z);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1, 1, 0, gl.RED, gl.FLOAT, new Float32Array(1));
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      blank = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, blank);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([150, 144, 132, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      mats = gl.createTexture(); // neutral until the materials arrive
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, mats);
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, 1, 1, 8, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(32).fill(128));
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      overview();
      loadMaterials().catch((e) => console.warn("materials:", e.message));
      leafs = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, leafs);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, leafPicture());
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      {
        // leaf cards spread evenly over the crown
        const cards = (N, span) => {
        const q = [], ix = [];
        for (let i = 0; i < N; i++) {
          const z = 1 - ((i + 0.5) / N) * span, r = Math.sqrt(Math.max(0, 1 - z * z)), a = i * 2.39996, k = i % 4 ? 0.95 : 0.6;
          for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.push(Math.cos(a) * r * k, Math.sin(a) * r * k, z * k, x, y, (i * 0.618) % 1);
          ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
        }
        gl.bindVertexArray(null);
        return { vb: buffer(gl.ARRAY_BUFFER, new Float32Array(q)), ib: buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix)), n: ix.length };
        };
        leaf = cards(small ? 44 : 84, 1.7);
        const w = [], wi = [];
        for (let i = 0; i < 3; i++) for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) w.push(x, y, i * 1.047);
        for (let i = 0; i < 12; i += 4) wi.push(i, i + 1, i + 2, i, i + 2, i + 3);
        weed = { vb: buffer(gl.ARRAY_BUFFER, new Float32Array(w)), ib: buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(wi)), n: wi.length };
      }
      const S = small ? 1024 : 2048;
      shadow = { S, tex: gl.createTexture(), fb: gl.createFramebuffer(), key: "" };
      gl.bindTexture(gl.TEXTURE_2D, shadow.tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow.tex, 0);
      gl.drawBuffers([gl.NONE]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindVertexArray(null);
      for (const k of ["pole", "palm", "temple", "mosque", "church", "bench", "shelter"]) {
        props[k] = propMesh(make(k));
        if (k !== "pole" && k !== "bench" && k !== "shelter") props[k].lo = propMesh(simplify(make(k), k === "palm" ? 0.5 : 0.25));
        if (k === "palm") props[k].far = propMesh(simplify(make(k), 0.8));
      }
      for (const p of model.parts) (p.far = whole(p.make(false))), (p.near = null);
      arches = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, arches);
      const bays = facade();
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, bays[0].width, bays[0].height, bays.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      bays.forEach((b, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, b.width, b.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, b));
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      sharpen(gl.TEXTURE_2D_ARRAY);
      for (const c of cells.values()) c.body = c.extra = c.road = c.way = c.deck = c.apron = c.fence = c.scrub = c.grove = c.tex = c.pole = c.sign = c.holy = c.furniture = null, (c.level = 0);
    },
    /** Let go of everything large when the page is left. */
    free() {
      for (const t of kept.values()) t.then((b) => b.close?.(), () => {});
      kept.clear(), cells.clear();
    },
    onRemove() {
      for (const c of cells.values()) {
        drop(c.body), drop(c.extra), drop(c.road), drop(c.deck), drop(c.way), drop(c.apron), drop(c.fence), drop(c.pole), drop(c.sign);
        if (c.furniture?.benches) gl.deleteBuffer(c.furniture.benches.buf), gl.deleteVertexArray(c.furniture.benches.vao);
        if (c.furniture?.shelters) gl.deleteBuffer(c.furniture.shelters.buf), gl.deleteVertexArray(c.furniture.shelters.vao);
        if (c.sign) gl.deleteTexture(c.sign.tex);
        for (const s of c.scrub?.list ?? []) gl.deleteVertexArray(s.vao);
        c.scrub?.bufs.forEach((b) => gl.deleteBuffer(b));
        c.grove?.bufs.forEach((b) => gl.deleteBuffer(b));
        c.grove?.vaos.forEach((v) => gl.deleteVertexArray(v));
        if (c.tex) gl.deleteTexture(c.tex);
        c.body = c.extra = c.road = c.way = c.deck = c.apron = c.fence = c.scrub = c.grove = c.tex = c.pole = c.sign = c.holy = c.furniture = null;
      }
      Object.values(P).forEach((p) => gl.deleteProgram(p.p));
    },
    /** Everything both passes need for this frame. False when we should not draw. */
    prepare(M) {
      if (!this.on || map.getTerrain() || map.getZoom() < 12.6) return false;
      const t0 = performance.now(), dt = Math.min(0.1, (t0 - (this.then ?? t0)) / 1000), eye = this.eye ?? camera(map), zoom = map.getZoom();
      this.then = t0;
      const low = eye[2] - (this.eye ? world.ground(eye[0], eye[1]) : 0);
      clock = (clock + dt) % 3600;
      const ex = mercX(eye[0]), ey = mercY(eye[1]), alt = eye[2];
      const frame = (ox, oy, k, o = {}) => {
        o.e = [(ex - ox) / k, (ey - oy) / k, alt];
        const m = (o.m ??= new Float32Array(16));
        for (let r = 0; r < 4; r++) {
          m[r] = M[r] * k;
          m[4 + r] = M[4 + r] * k;
          m[8 + r] = M[8 + r] * k;
          m[12 + r] = M[r] * ox + M[4 + r] * oy + M[12 + r];
        }
        return Object.assign(o, { ox, oy, mpu: k });
      };
      const inView = (m, x0, y0, x1, y1, top) => {
        let l = 0, rr = 0, b = 0, t = 0, w = 0;
        for (let i = 0; i < 8; i++) {
          const x = i & 1 ? x1 : x0, y = i & 2 ? y1 : y0, z = i & 4 ? top : 0;
          const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], W = m[3] * x + m[7] * y + m[11] * z + m[15];
          X < -W && l++, X > W && rr++, Y < -W && b++, Y > W && t++, W <= 0 && w++;
        }
        return l < 8 && rr < 8 && b < 8 && t < 8 && w < 8;
      };
      const seen = [];
      for (const c of cells.values()) {
        frame(c.ox, c.oy, c.mpu, c);
        const gx = Math.max(0, -c.e[0], c.e[0] - c.size), gy = Math.max(0, -c.e[1], c.e[1] - c.size);
        c.d = Math.hypot(gx, gy, alt * 0.75);
        if (inView(c.m, -6, -6, c.size + 6, c.size + 6, c.top)) seen.push(c);
      }
      seen.sort((a, b) => a.d - b.d);
      const n = this.night, up = this.sun ?? (n ? [-0.8, 0.18, 0.3] : [-0.5, 0.56, 0.66]), sl = Math.hypot(...up), S = up.map((v) => v / sl);
      const F = (this.now = { t0, eye, alt, low, zoom, seen, frame, S, cast: [-S[0] / S[2], -S[1] / S[2]].map((v) => v * (n ? 0.55 : 1)), more: false });
      F.campus = frame(CX, CY, CM, (this.campusFrame ??= {}));
      F.campus.d = Math.hypot(Math.max(0, Math.abs(F.campus.e[0]) - 150), Math.max(0, Math.abs(F.campus.e[1]) - 190), alt * 0.6);
      F.campus.on = F.campus.d < 5200 && inView(F.campus.m, -170, -210, 190, 210, 36);
      // Where the detail is wanted: ahead of the eye, or the middle of the map.
      const close = this.street && low < 120, b = (map.getBearing() * Math.PI) / 180, ahead = close ? 0.62 : 0, mid = map.getCenter();
      const R = close ? 105 + low * 1.4 : Math.max(90, 470 * 2 ** (17 - zoom));
      F.R = R;
      F.at = close ? [(ex - GX) / GM + Math.sin(b) * R * ahead, (ey - GY) / GM - Math.cos(b) * R * ahead] : this.street ? [(ex - GX) / GM + Math.sin(b) * low * 1.6, (ey - GY) / GM - Math.cos(b) * low * 1.6] : [(mercX(mid.lng) - GX) / GM, (mercY(mid.lat) - GY) / GM];
      F.shade = R < 1500;
      const step = R * 0.12; // move in steps so the shadow map can be reused between frames
      F.focus = F.at;
      F.at = F.at.map((v) => Math.round(v / step) * step);
      const g0 = Math.round(world.ground((GX + F.at[0] * GM) * 360 - 180, latOf(GY + F.at[1] * GM)) / 4) * 4; // the shadow map follows hills
      if (F.shade) {
        const rl = Math.hypot(S[0], S[1]), ri = [S[1] / rl, -S[0] / rl, 0], v = [ri[1] * S[2], -ri[0] * S[2], ri[0] * S[1] - ri[1] * S[0]], k = 1 / (2 * R), D = 1 / (2.6 * R + 140), px = shadow.S;
        const a = (ri[0] * F.at[0] + ri[1] * F.at[1]) * k * px, c = (v[0] * F.at[0] + v[1] * F.at[1] + v[2] * g0) * k * px;
        const A = Math.floor(a) / px, C = Math.floor(c) / px;
        /** Local frame -> shadow map coordinates (0..1, depth away from the sun). */
        F.light = (f, clip) => {
          const o = [(f.ox - GX) / GM, (f.oy - GY) / GM], g = f.mpu / GM, s = clip ? 2 : 1, h = clip ? 0 : 0.5;
          const q = [ri[0] * o[0] + ri[1] * o[1], v[0] * o[0] + v[1] * o[1], S[0] * (o[0] - F.at[0]) + S[1] * (o[1] - F.at[1]) - S[2] * g0];
          return new Float32Array([ri[0] * k * s * g, v[0] * k * s * g, -S[0] * D * s, 0, ri[1] * k * s * g, v[1] * k * s * g, -S[1] * D * s, 0, 0, v[2] * k * s, -S[2] * D * s, 0, (q[0] * k - A) * s + h, (q[1] * k - C) * s + h, -q[2] * D * s + h, 1]);
        };
        F.key = [A, C, g0.toFixed(1), R.toFixed(1), S.map((x) => x.toFixed(4))].join();
      }
      return true;
    },
    prerender(a, b) {
      const args = b ?? a;
      this.ready = this.prepare(args.defaultProjectionData.mainMatrix);
      if (!this.ready || !this.now.shade) return;
      const F = this.now, near = [];
      for (const c of cells.values()) {
        const x = (c.ox - GX) / GM - F.at[0], y = (c.oy - GY) / GM - F.at[1];
        if (Math.hypot(Math.max(0, x, -x - c.size), Math.max(0, y, -y - c.size)) < F.R * 1.45) near.push(c);
      }
      const key = `${F.key}|${near.map((c) => (c.body ? 1 : 0) + (c.extra ? 2 : 0) + (c.grove ? 4 : 0) + (c.deck ? 8 : 0) + (c.fence ? 16 : 0)).join("")}`;
      if (key === shadow.key) return;
      shadow.key = key;
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fb);
      gl.viewport(0, 0, shadow.S, shadow.S);
      gl.disable(gl.STENCIL_TEST), gl.disable(gl.SCISSOR_TEST), gl.disable(gl.CULL_FACE), gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.clearDepth(1);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 2);
      const go = (p, f) => (gl.useProgram(p.p), gl.uniform3f(p.u.u_shadow, 0, 0, 0), gl.uniform1i(p.u.u_rel, 4), p.u.u_abs && gl.uniform1f(p.u.u_abs, 0), f(p.u));
      gl.activeTexture(gl.TEXTURE4), gl.bindTexture(gl.TEXTURE_2D, relief), gl.activeTexture(gl.TEXTURE0);
      go(P.shade, (u) => {
        for (const c of near) {
          place(u, c);
          gl.uniformMatrix4fv(u.u_m, false, F.light(c, true));
          for (const o of [c.body, c.extra, F.R < 260 ? c.fence : null]) if (o) gl.bindVertexArray(o.vao), gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_INT, 0);
        }
      });
      go(P.propShade, (u) => {
        gl.uniform1f(u.u_time, 0);
        if (Math.hypot((CX - GX) / GM - F.at[0], (CY - GY) / GM - F.at[1]) < F.R * 1.45 + 260) place(u, F.campus), gl.uniformMatrix4fv(u.u_m, false, F.light(F.campus, true)), lone(), model.parts.forEach(({ far: o }) => (gl.bindVertexArray(o.vao), gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_INT, 0)));
        gl.uniform1f(u.u_abs, 1);
        for (const c of near) if (c.deck) gl.uniformMatrix4fv(u.u_m, false, F.light(c, true)), lone(), gl.bindVertexArray(c.deck.frame.vao), gl.drawElements(gl.TRIANGLES, c.deck.frame.n, gl.UNSIGNED_INT, 0);
      });
      if (F.R < 700)
        go(P.treeShade, (u) => {
          gl.uniform1f(u.u_fat, 0.85);
          for (const c of near) if (c.grove) place(u, c), gl.uniformMatrix4fv(u.u_m, false, F.light(c, true)), gl.bindVertexArray(c.grove.vaos[2]), gl.drawElementsInstanced(gl.TRIANGLES, trees[2].n, gl.UNSIGNED_SHORT, 0, c.grove.n);
        });
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    render(_, args) {
      if (!(this.ready ?? this.prepare(args.defaultProjectionData.mainMatrix))) return void (this.ready = undefined);
      this.ready = undefined;
      const { t0, eye, alt, low, zoom, seen, S, cast, campus: CF } = this.now, F = this.now, n = this.night;
      // --- build and load, a little per frame
      let more = false;
      // Tarmac at eye level, and over the photo once the map is close enough.
      const tar = this.street ? 1 : this.photo ? Math.min(1, Math.max(0, (zoom - 15.4) / 0.8)) : 0;
      const busy = () => performance.now() - t0 > (this.eager ? 60 : 9);
      for (const c of seen) {
        const want = (key, cond, make) => {
          if (c[key] || !cond) return;
          if (busy()) more = true;
          else c[key] = make(c);
        };
        want("body", c.builds.length, body);
        want("road", tar > 0 && c.d < REACH.road && c.segs.length + c.rails.length, (c) => roads(c));
        want("way", this.street && c.path.length && c.d < REACH.road, (c) => roads(c, c.path));
        want("deck", c.ups.length && c.d < REACH.road * 1.6, decks);
        want("apron", c.d < REACH.prop * 0.7 && c.builds.length && this.photo, apron);
        want("grove", c.d < REACH.tree && (c.trees.length || c.palms.length), grove);
        want("extra", c.d < REACH.detail && c.builds.length, extras);
        want("scrub", this.street && low < 60 && c.tint && c.d < 130, scrub);
        want("fence", c.d < REACH.prop * 0.4 && c.builds.length && c.body, fences);
        want("pole", c.d < REACH.prop && c.segs.length && zoom > 15.8, poles);
        want("furniture", c.d < REACH.prop && c.segs.length && zoom > 16.1, furniture);
        want("holy", c.builds.length && c.body, roofs);
        want("sign", c.d < REACH.board && c.builds.length && zoom > 15.8, signs);
        if (c.pending) busy() ? (more = true) : applyPicture(c);
        c.used = t0;
      }
      // Something everywhere, but the surroundings sharpen before the horizon loads.
      if (this.photo && flying < 18) {
        const due = [];
        for (const c of seen) {
          const z = c.d < REACH.z18 ? 18 : c.d < REACH.z17 ? 17 : c.d < 4200 ? 16 : c.d < 7500 ? 15 : 14;
          if (!c.wants && !c.pending && c.level < z && !(c.retry > performance.now())) {
            // Coarse everywhere first, then one tile each, then sharp from the nearest out.
            const next = !c.level ? 12 : c.level < 16 ? Math.min(z, 16) : z;
            due.push([(next < 15 ? 0.4 : next < 17 ? 0.7 : 1.4) * c.d * (this.street && c.d > 1500 ? 3 : 1) + (next > 16 ? 250 : 0), c, next]);
          }
        }
        due.sort((a, b) => a[0] - b[0]);
        for (const [, c, z] of due) {
          if (flying >= 18 && z > 12) break;
          picture(c, z);
        }
      }
      // --- shared state
      const hazeK = [1 / ((this.eye ? 2600 : 9000) * (1 - 0.45 * this.dull)), this.eye ? 0.78 : 0.35];
      const use = (p) => {
        gl.useProgram(p.p);
        const u = p.u;
        if (u.u_sun) gl.uniform3fv(u.u_sun, S);
        if (u.u_night) gl.uniform1f(u.u_night, n);
        if (u.u_dull) gl.uniform1f(u.u_dull, this.dull);
        if (u.u_haze) gl.uniform2fv(u.u_haze, hazeK);
        if (u.u_time) gl.uniform1f(u.u_time, calm ? 0 : clock);
        if (u.u_tex) gl.uniform1i(u.u_tex, 0);
        if (u.u_sm) gl.uniform1i(u.u_sm, 1);
        if (u.u_mat) gl.uniform1i(u.u_mat, 2);
        if (u.u_leafs) gl.uniform1i(u.u_leafs, 3);
        if (u.u_rel) gl.uniform1i(u.u_rel, 4);
        if (u.u_fac) gl.uniform1i(u.u_fac, 5);
        if (u.u_lift) gl.uniform1f(u.u_lift, 0.03);
        if (u.u_abs) gl.uniform1f(u.u_abs, 0);
        if (u.u_fat) gl.uniform1f(u.u_fat, 1);
        if (u.u_shadow) gl.uniform3f(u.u_shadow, 0, 0, 0);
        if (u.u_son) gl.uniform2f(u.u_son, F.shade ? 1 : 0, (2 * F.R) / shadow.S);
        return u;
      };
      const bind = (u, c) => {
        gl.uniformMatrix4fv(u.u_m, false, c.m);
        place(u, c);
        if (u.u_eye) gl.uniform3fv(u.u_eye, c.e);
        if (u.u_sl && F.shade) gl.uniformMatrix4fv(u.u_sl, false, F.light(c));
        if (u.u_photo) gl.uniform1f(u.u_photo, this.photo ? 1 : 0);
        if (u.u_size) {
          gl.bindTexture(gl.TEXTURE_2D, (this.photo && c.tex) || blank);
          gl.uniform1f(u.u_size, c.size);
          gl.uniform1f(u.u_lod, c.tex && this.photo ? Math.log2((7 * 256 * 2 ** (c.level - Z)) / c.size) : 0);
        }
      };
      const mesh = (o, type = gl.UNSIGNED_INT) => (gl.bindVertexArray(o.vao), gl.drawElements(gl.TRIANGLES, o.n, type, 0));
      const many = (vao, count, n, type) => (gl.bindVertexArray(vao), gl.drawElementsInstanced(gl.TRIANGLES, count, type, 0, n));
      gl.activeTexture(gl.TEXTURE1), gl.bindTexture(gl.TEXTURE_2D, shadow.tex);
      gl.activeTexture(gl.TEXTURE2), gl.bindTexture(gl.TEXTURE_2D_ARRAY, mats);
      gl.activeTexture(gl.TEXTURE3), gl.bindTexture(gl.TEXTURE_2D, leafs);
      gl.activeTexture(gl.TEXTURE4), gl.bindTexture(gl.TEXTURE_2D, relief);
      gl.activeTexture(gl.TEXTURE5), gl.bindTexture(gl.TEXTURE_2D_ARRAY, arches);
      gl.activeTexture(gl.TEXTURE0);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // --- hills first: they hide what is behind them
      gl.depthMask(true);
      {
        const u = use(P.ground);
        gl.uniform1f(u.u_lift, 0);
        for (const c of seen) if (c.rise > 0.3 && (c.tex || !this.photo)) bind(u, c), mesh(land[c.d < 1500 ? 0 : 1], gl.UNSIGNED_SHORT);
      }
      gl.depthMask(false);
      // --- ground and tarmac
      const reach = this.street ? 900 : 9000;
      if (this.photo && (this.street ? low < 400 : zoom > 15.2)) {
        const u = use(P.ground);
        gl.uniform2f(u.u_reach, reach * 0.28, reach);
        for (const c of seen) {
          if (!c.tex || c.d > reach) continue;
          bind(u, c);
          if (c.rise > 0.3) mesh(land[0], gl.UNSIGNED_SHORT);
          else gl.bindVertexArray(square), gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        const w = use(P.apron);
        for (const c of seen) if (c.apron && c.d < REACH.prop * 0.7) bind(w, c), mesh(c.apron);
      }
      if (tar > 0) {
        const u = use(P.road);
        gl.uniform1f(u.u_alpha, tar);
        gl.uniform1f(u.u_far, REACH.road);
        for (const grow of [1.3, 0]) {
          gl.uniform1f(u.u_grow, grow);
          for (const c of seen) if (c.road && c.d < REACH.road) bind(u, c), mesh(c.road);
        }
        if (this.street) for (const c of seen) if (c.way && c.d < REACH.road) bind(u, c), mesh(c.way);
      }
      // --- shadows on the ground, each spot darkened once
      const lod = (c) => (c.d < REACH.leaf ? 0 : c.d < REACH.leaf * 2.4 ? 1 : 2);
      const withTrees = zoom > 14.6 || !!this.eye, cards = (c) => c.grove && c.d < REACH.card && (this.eye || zoom > 16.3);
      const dark = (n ? [0, 0, 0.02, 0.34] : this.photo ? [0.012, 0.016, 0.03, 0.5] : [0.04, 0.05, 0.08, 0.17]).map((v) => v * (1 - 0.72 * this.dull));
      const flatten = (p) => {
        const u = use(p);
        gl.uniform3f(u.u_shadow, cast[0], cast[1], 1);
        gl.uniform4fv(u.u_col, dark);
        return u;
      };
      gl.enable(gl.STENCIL_TEST);
      gl.stencilMask(255);
      gl.clearStencil(0);
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.stencilFunc(gl.EQUAL, 0, 255);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      {
        const u = flatten(P.shade);
        for (const c of seen) if (c.body && c.d < 6000) bind(u, c), mesh(c.body);
      }
      {
        const u = flatten(P.propShade);
        if (CF.on && CF.d < 2500) bind(u, CF), lone(), model.parts.forEach((p) => mesh(p.far));
        gl.uniform1f(u.u_abs, 1);
        for (const c of seen) if (c.deck) bind(u, c), lone(), mesh(c.deck.frame);
        gl.uniform1f(u.u_abs, 0);
        for (const c of seen) {
          if (c.holy && c.d < REACH.tree) for (const o of c.holy.list) bind(u, c), many(o.vao, props[o.kind].n, o.n, gl.UNSIGNED_INT);
          if (c.pole?.n && c.d < REACH.prop * 0.5) bind(u, c), many(c.pole.vao, props.pole.n, c.pole.n, gl.UNSIGNED_INT);
          if (c.grove?.pn && c.d < REACH.prop) bind(u, c), many(c.grove.palms[2].vao, c.grove.palms[2].n, c.grove.pn, gl.UNSIGNED_INT);
        }
      }
      if (withTrees) {
        let u = flatten(P.treeShade);
        for (const c of seen) if (c.grove && c.d < REACH.tree * 0.6 && !cards(c)) bind(u, c), many(c.grove.vaos[2], trees[2].n, c.grove.n, gl.UNSIGNED_SHORT);
        u = flatten(P.leafShade);
        for (const c of seen) if (cards(c)) bind(u, c), many(c.grove.card, leaf.n, c.grove.n, gl.UNSIGNED_SHORT);
      }
      gl.disable(gl.STENCIL_TEST);
      // --- buildings, campus, trees
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      let tris = 0;
      {
        const u = use(P.body);
        for (const c of seen) for (const o of [c.body, c.d < REACH.detail ? c.extra : null, c.d < REACH.prop * 0.4 ? c.fence : null]) if (o) bind(u, c), mesh(o), (tris += o.n / 3);
      }
      {
        const u = use(P.prop);
        if (CF.on) {
          bind(u, CF), lone();
          for (const o of campusDraw(F)) mesh(o), (tris += o.n / 3);
          if (F.more) map.triggerRepaint();
        }
        for (const c of seen) {
          if (c.holy && c.d < 4000) for (const o of c.holy.list) bind(u, c), many(o.vao, props[o.kind].n, o.n, gl.UNSIGNED_INT);
          if (c.pole?.n && c.d < REACH.prop) bind(u, c), many(c.pole.vao, props.pole.n, c.pole.n, gl.UNSIGNED_INT);
          if (c.furniture?.benches && c.d < REACH.prop) bind(u, c), many(c.furniture.benches.vao, props.bench.n, c.furniture.benches.n, gl.UNSIGNED_INT);
          if (c.furniture?.shelters && c.d < REACH.prop) bind(u, c), many(c.furniture.shelters.vao, props.shelter.n, c.furniture.shelters.n, gl.UNSIGNED_INT);
          if (c.grove?.pn && c.d < REACH.tree) {
            const q = c.grove.palms[c.d < 60 ? 0 : c.d < 260 ? 1 : 2];
            bind(u, c), many(q.vao, q.n, c.grove.pn, gl.UNSIGNED_INT), (tris += (q.n / 3) * c.grove.pn);
          }
        }
      }
      {
        const u = use(P.prop);
        gl.uniform1f(u.u_abs, 1);
        for (const c of seen) if (c.deck) bind(u, c), lone(), mesh(c.deck.frame), (tris += c.deck.frame.n / 3);
        const w = use(P.road);
        gl.uniform1f(w.u_lift, 0), gl.uniform1f(w.u_grow, 0), gl.uniform1f(w.u_alpha, 1), gl.uniform1f(w.u_far, 1e6);
        for (const c of seen) if (c.deck) bind(w, c), mesh(c.deck.road);
      }
      {
        const u = use(P.board);
        for (const c of seen) if (c.sign?.n && c.d < REACH.board * 1.6) bind(u, c), gl.bindTexture(gl.TEXTURE_2D, c.sign.tex), mesh(c.sign);
      }
      if (withTrees) {
        let u = use(P.tree);
        for (const c of seen) {
          if (!c.grove?.n || c.d > REACH.tree) continue;
          const near = cards(c), l = near ? 1 : lod(c);
          bind(u, c);
          gl.uniform1f(u.u_leaf, l === 0 ? 1 : 0);
          gl.uniform1f(u.u_fat, near ? 0.5 : 1);
          many(c.grove.vaos[l], trees[l].n, c.grove.n, gl.UNSIGNED_SHORT);
          tris += (trees[l].n / 3) * c.grove.n;
        }
        if (this.street && low < 60) {
          u = use(P.weed);
          for (const c of seen) {
            if (!c.scrub || c.d > 130) continue;
            let set = false;
            for (const s of c.scrub.list) {
              const d = Math.hypot(s.x - c.e[0], s.y - c.e[1]);
              if (d > (small ? 85 : 130)) continue;
              set || (bind(u, c), (set = true));
              many(s.vao, weed.n, s.n, gl.UNSIGNED_SHORT), (tris += (weed.n / 3) * s.n);
            }
          }
        }
        u = use(P.leaf);
        for (const c of seen) if (cards(c)) bind(u, c), many(c.grove.card, leaf.n, c.grove.n, gl.UNSIGNED_SHORT), (tris += (leaf.n / 3) * c.grove.n);
      }
      // --- sky, only where nothing stands in front of it
      if (this.eye || map.getPitch() > 62) {
        const u = use(P.sky), f = F.frame(mercX(eye[0]), mercY(eye[1]), GM, (this.skyFrame ??= {}));
        // Built in double precision: the eye sits at the origin of this frame.
        const M = args.defaultProjectionData.mainMatrix, m = new Float64Array(16);
        for (let r = 0; r < 4; r++) (m[r] = M[r] * GM), (m[4 + r] = M[4 + r] * GM), (m[8 + r] = M[8 + r] * GM), (m[12 + r] = M[r] * f.ox + M[4 + r] * f.oy + M[8 + r] * GM * alt + M[12 + r]);
        gl.uniformMatrix4fv(u.u_inv, false, new Float32Array(invert(m)));
        gl.uniform1f(u.u_cloud, this.cloud);
        gl.depthMask(false);
        gl.bindVertexArray(square);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.depthMask(true);
      }
      if (this.street && alt < 60) {
        const u = use(P.propShade);
        lone();
        gl.uniform4f(u.u_col, 0.09, 0.09, 0.1, 1);
        for (const c of seen) if (c.pole?.wn && c.d < 160) bind(u, c), gl.bindVertexArray(c.pole.wire), gl.drawArrays(gl.LINES, 0, c.pole.wn);
      }
      gl.bindVertexArray(null);
      // --- forget sharp pictures and small parts that are far behind
      const old = [...cells.values()].filter((c) => c.level > 16 && c.used !== t0);
      const cap = small ? 14 : 40;
      if (old.length > cap)
        for (const c of old.sort((a, b) => a.used - b.used).slice(0, old.length - cap)) {
          gl.deleteTexture(c.tex), (c.tex = null), (c.level = 0);
          drop(c.extra), (c.extra = null);
          if (c.sign) gl.deleteTexture(c.sign.tex), drop(c.sign), (c.sign = null);
        }
      this.stats = { cells: seen.length, tris: Math.round(tris), loading, more, ms: +(performance.now() - t0).toFixed(1) };
      if (more || (!calm && this.eye)) map.triggerRepaint();
    },
  };
}
