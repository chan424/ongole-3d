// Windows, doors, shop shutters and floor bands for buildings near the camera.
// GeoLibre draws the plain volumes; this adds storey-height detail on top, in
// the same depth buffer, so distance and size read correctly at street level.
import { MX, MY, cellOf, cellOrigin } from "./world.js";

const VS = `#version 300 es
uniform mat4 u_m; uniform float u_bias;
in vec3 a_pos; in vec4 a_info;
out vec2 v_uv; flat out float v_kind; flat out float v_rnd;
void main(){ v_uv=a_info.xy; v_kind=a_info.z*255.; v_rnd=a_info.w; gl_Position=u_m*vec4(a_pos,1.); gl_Position.z-=u_bias*gl_Position.w; }`;
const FS = `#version 300 es
precision mediump float;
uniform float u_night;
in vec2 v_uv; flat in float v_kind; flat in float v_rnd; out vec4 o;
void main(){
  vec3 day, eve;
  if(v_kind<.5){
    float e=min(min(v_uv.x,1.-v_uv.x)*1.2,min(v_uv.y,1.-v_uv.y)*1.3);
    float bar=min(step(.03,abs(v_uv.x-.5)),step(.07,e));
    vec3 glass=mix(vec3(.24,.33,.38),vec3(.47,.58,.63),v_uv.y*.8+v_rnd*.2);
    day=mix(vec3(.93,.92,.88),glass,bar);
    vec3 lit=mix(vec3(1.,.77,.42),vec3(.93,.95,1.),step(.86,v_rnd));
    eve=mix(vec3(.21,.22,.27),v_rnd>.52?lit*(.82+.18*v_uv.y):vec3(.07,.1,.15),bar);
  }else if(v_kind<1.5){
    vec3 c=v_rnd<.25?vec3(.20,.42,.60):v_rnd<.5?vec3(.55,.58,.58):v_rnd<.75?vec3(.24,.48,.38):vec3(.66,.30,.22);
    float s=.86+.14*step(.35,fract(v_uv.y*16.));
    day=c*s; eve=v_rnd>.6?vec3(1.,.84,.55)*(.7+.3*v_uv.y):c*.28*s;
  }else if(v_kind<2.5){ day=vec3(.80,.77,.71); eve=vec3(.20,.21,.26); }
  else { float p=step(.12,v_uv.x)*step(v_uv.x,.88)*step(v_uv.y,.94); day=mix(vec3(.85,.82,.76),vec3(.42,.27,.17),p); eve=day*.25; }
  o=vec4(mix(day,eve,u_night),1.);
}`;
const FLOOR = 3.1;
const OUT = 0.1;

function buildCell(list, ox, oy) {
  const data = [];
  const quad = (p, q, z0, z1, kind, rnd) => {
    // Counter-clockwise from outside; local frame is x east, y south, z up.
    const v = [[p, z0, 0, 0], [q, z0, 255, 0], [q, z1, 255, 255], [p, z0, 0, 0], [q, z1, 255, 255], [p, z1, 0, 255]];
    for (const [c, z, u, w] of v) data.push(c[0], c[1], z, u, w, kind, rnd);
  };
  for (const b of list) {
    const r = b.ring.map(([x, y]) => [(x - ox) * MX, (y - oy) * MY]);
    let area = 0;
    for (let i = 1; i < r.length; i++) area += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1];
    if (area < 0) r.reverse();
    let seed = (Math.abs(Math.round(b.ring[0][0] * 1e6) * 31 + Math.round(b.ring[0][1] * 1e6) * 17) % 9973) + 1;
    const rand = () => ((seed = (seed * 16807) % 2147483647) % 1000) / 1000;
    const floors = Math.max(1, Math.min(14, Math.round(b.h / FLOOR)));
    const fh = b.h / floors;
    let front = 0, longest = 0;
    for (let i = 1; i < r.length; i++) {
      const L = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
      if (L > longest) (longest = L), (front = i);
    }
    const shop = floors > 1 && b.a > 60 && rand() < 0.42;
    for (let i = 1; i < r.length; i++) {
      const [ax, ay] = r[i - 1];
      const dx = r[i][0] - ax, dy = r[i][1] - ay;
      const L = Math.hypot(dx, dy);
      if (L < 2.2) continue;
      const ux = dx / L, uy = dy / L;
      const at = (s, out) => [ax + ux * s + uy * out, -(ay + uy * s - ux * out)];
      for (let f = 1; f < floors; f++) quad(at(0, OUT), at(L, OUT), f * fh - 0.12, f * fh + 0.1, 2, 0);
      const n = Math.max(1, Math.min(18, Math.floor((L - 0.7) / 2.9)));
      const step = L / n;
      for (let f = 0; f < floors; f++)
        for (let c = 0; c < n; c++) {
          const mid = (c + 0.5) * step;
          const rnd = Math.round(rand() * 255);
          const z = f * fh;
          if (f === 0 && i === front && (shop || c === Math.floor(n / 2))) {
            const w = shop ? Math.min(2.3, step - 0.5) : 1.05;
            quad(at(mid - w / 2, OUT + 0.02), at(mid + w / 2, OUT + 0.02), 0.05, Math.min(shop ? 2.5 : 2.1, fh - 0.3), shop ? 1 : 3, rnd);
          } else if (rnd > 22 && fh > 2.4) {
            const w = Math.min(1.35, step - 0.6);
            if (w > 0.4) quad(at(mid - w / 2, OUT), at(mid + w / 2, OUT), z + 0.95, z + Math.min(2.25, fh - 0.35), 0, rnd);
          }
        }
    }
  }
  const n = data.length / 7;
  const buf = new ArrayBuffer(n * 16);
  const f32 = new Float32Array(buf), u8 = new Uint8Array(buf);
  for (let i = 0; i < n; i++) {
    f32[i * 4] = data[i * 7];
    f32[i * 4 + 1] = data[i * 7 + 1];
    f32[i * 4 + 2] = data[i * 7 + 2];
    for (let k = 0; k < 4; k++) u8[i * 16 + 12 + k] = data[i * 7 + 3 + k];
  }
  return { buf, n };
}

const mercX = (lng) => (lng + 180) / 360;
const mercY = (lat) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;

export function facadeLayer(world) {
  let gl, prog, loc, map;
  const cells = new Map();
  return {
    id: "ongole-facades",
    type: "custom",
    renderingMode: "3d",
    night: 0,
    focus: null, // [lng, lat] of the walker, or null for the map centre
    on: true,
    stats: { cells: 0, quads: 0 },
    onAdd(m, g) {
      map = m;
      gl = g;
      cells.clear();
      const sh = (t, s) => {
        const o = gl.createShader(t);
        gl.shaderSource(o, s);
        gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
        return o;
      };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      loc = { m: gl.getUniformLocation(prog, "u_m"), night: gl.getUniformLocation(prog, "u_night"), bias: gl.getUniformLocation(prog, "u_bias"), pos: gl.getAttribLocation(prog, "a_pos"), info: gl.getAttribLocation(prog, "a_info") };
    },
    onRemove() {
      for (const c of cells.values()) if (c.vbo) gl.deleteBuffer(c.vbo), gl.deleteVertexArray(c.vao);
      cells.clear();
      gl.deleteProgram(prog);
    },
    render(_, args) {
      if (!this.on || map.getTerrain() || (!this.focus && map.getZoom() < 15.9)) return;
      const c = this.focus ?? map.getCenter().toArray();
      const [cx, cy] = cellOf(c[0], c[1]);
      const reach = 3;
      const M = args.defaultProjectionData.mainMatrix;
      let built = 0, more = false, quads = 0, shown = 0;
      gl.useProgram(prog);
      gl.uniform1f(loc.night, this.night);
      gl.uniform1f(loc.bias, 0.00012);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.frontFace(gl.CCW);
      gl.disable(gl.BLEND);
      const order = [];
      for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) if (i * i + j * j <= 11) order.push([i * i + j * j, cx + i, cy + j]);
      order.sort((a, b) => a[0] - b[0]);
      for (const [, x, y] of order) {
        const k = x * 4096 + y;
        let e = cells.get(k);
        if (!e) {
          const list = world.cell(x, y);
          if (!list) continue;
          if (built >= 2) {
            more = true;
            continue;
          }
          built++;
          const o = cellOrigin(x, y);
          const g = buildCell(list, o[0], o[1]);
          e = { n: g.n, o, vao: gl.createVertexArray(), vbo: gl.createBuffer() };
          gl.bindVertexArray(e.vao);
          gl.bindBuffer(gl.ARRAY_BUFFER, e.vbo);
          gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(g.buf), gl.STATIC_DRAW);
          gl.enableVertexAttribArray(loc.pos);
          gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, 16, 0);
          gl.enableVertexAttribArray(loc.info);
          gl.vertexAttribPointer(loc.info, 4, gl.UNSIGNED_BYTE, true, 16, 12);
        } else cells.delete(k);
        cells.set(k, e); // most recently used last
        const tx = mercX(e.o[0]), ty = mercY(e.o[1]);
        const sx = 1 / (360 * MX);
        const sy = (mercY(e.o[1] - 0.001) - ty) / (0.001 * MY);
        const sz = 1 / (40075016.686 * Math.cos((e.o[1] * Math.PI) / 180));
        const m = new Float32Array(16);
        for (let r = 0; r < 4; r++) {
          m[r] = M[r] * sx;
          m[4 + r] = M[4 + r] * sy;
          m[8 + r] = M[8 + r] * sz;
          m[12 + r] = M[r] * tx + M[4 + r] * ty + M[12 + r];
        }
        gl.uniformMatrix4fv(loc.m, false, m);
        gl.bindVertexArray(e.vao);
        gl.drawArrays(gl.TRIANGLES, 0, e.n);
        quads += e.n / 6;
        shown++;
      }
      gl.bindVertexArray(null);
      while (cells.size > 90) {
        const [k, e] = cells.entries().next().value;
        gl.deleteBuffer(e.vbo);
        gl.deleteVertexArray(e.vao);
        cells.delete(k);
      }
      this.stats = { cells: shown, quads };
      if (more) map.triggerRepaint();
    },
  };
}
