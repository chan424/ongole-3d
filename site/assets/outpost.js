// Draws the RK Valley, Nuzvid and Srikakulam campuses and the Tirupati /
// Tirumala showcase, including SVU, on the satellite map, and walks those grounds.
import { buildCampus, CAMPUSES, toLngLat, toLocal } from "./campuses.js";
import { buildTirupati, TIRUPATI, toLocal as tirupatiLocal, toLngLat as tirupatiLngLat } from "./tirupati.js";

export const DESTINATIONS = { ...CAMPUSES, tirupati: TIRUPATI };

const VS = `#version 300 es
uniform mat4 u_m; in vec3 a_pos; in vec4 a_nm; in vec4 a_col;
out vec3 v_n; out vec4 v_c; out vec3 v_p; out float v_m;
void main(){ v_p=a_pos; v_n=a_nm.xyz/127.; v_c=a_col; v_m=a_nm.w; gl_Position=u_m*vec4(a_pos,1.); }`;
const FS = `#version 300 es
precision highp float; in vec3 v_n; in vec4 v_c; in vec3 v_p; in float v_m; out vec4 o;
uniform vec3 u_sun; uniform float u_night; uniform vec3 u_fog; uniform float u_mist;
void main(){
  vec3 n=normalize(v_n); if(!gl_FrontFacing) n=-n;
  float d=max(dot(n, normalize(u_sun)),0.);
  vec3 day=v_c.rgb*(0.74+0.38*d)*mix(vec3(1.),vec3(1.07,.98,.88),0.32);
  vec3 eve=v_c.rgb*(0.58+0.36*d)*vec3(1.1,.86,.60);
  vec3 c=mix(day,eve,u_night);
  if(v_m>2.5 && v_m<3.5) c=mix(c, v_c.rgb*1.42+vec3(.34,.2,.05), max(u_night,0.42));
  if(v_m>4.5 && v_m<5.5) c+=v_c.rgb*(0.2+0.46*u_night)+vec3(.14,.08,.015)*(0.22+1.15*u_night);
  if(v_m>0.5 && v_m<1.5) c=mix(c, vec3(.08,.52,.82)+v_c.rgb*.25, 0.55);
  float shade=v_c.a>0.9?1.:0.72;
  float fog=u_mist*(0.04+0.08*clamp(v_p.z*0.000462,0.,1.));
  o=vec4(mix(c,u_fog,0.03+fog)*shade,1.);
}`;

/** MapLibre's mercator matrix, rebuilt in float64 for local east/north/up metres. */
function localClipMatrix(M, ox, oy, mpu) {
  const L = new Float32Array(16);
  for (let r = 0; r < 4; r++) {
    const m0 = M[r], m1 = M[4 + r], m2 = M[8 + r], m3 = M[12 + r];
    L[r] = m0 * mpu;
    L[4 + r] = -m1 * mpu;
    L[8 + r] = m2 * mpu;
    L[12 + r] = m0 * ox + m1 * oy + m3;
  }
  return L;
}

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

const mercX = (lng) => (lng + 180) / 360;
const mercY = (lat) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;

function pack(id) {
  const built = id === "tirupati" ? buildTirupati() : buildCampus(id);
  const { origin } = built.meta;
  const mpu = 1 / (40075016.686 * Math.cos((origin[1] * Math.PI) / 180));
  const ox = mercX(origin[0]), oy = mercY(origin[1]);
  const src = new Float32Array(built.geo.b, 0, built.geo.n * 5);
  const raw = new Uint8Array(built.geo.b, 0, built.geo.n * 20);
  const out = new Uint8Array(built.geo.n * 20);
  const f = new Float32Array(out.buffer);
  const s = new Int8Array(out.buffer);
  const u = new Uint8Array(out.buffer);
  for (let i = 0; i < built.geo.n; i++) {
    const x = src[i * 5], y = src[i * 5 + 1], z = src[i * 5 + 2];
    // Keep local metres. Absolute Web Mercator in float32 snaps to about 2 m,
    // which shatters domes, clock faces and gate columns far from the origin.
    f[i * 5] = x;
    f[i * 5 + 1] = y;
    f[i * 5 + 2] = z;
    const o = i * 20;
    s[o + 12] = raw[o + 12];
    s[o + 13] = -raw[o + 13];
    s[o + 14] = raw[o + 14];
    s[o + 15] = raw[o + 15];
    u[o + 16] = raw[o + 16];
    u[o + 17] = raw[o + 17];
    u[o + 18] = raw[o + 18];
    u[o + 19] = raw[o + 19];
  }
  return { ...built, verts: out, index: new Uint32Array(built.geo.i), mpu, ox, oy };
}

export function outpostLayer() {
  let gl, map, prog, u, meshes = {}, active = null;
  const layer = {
    id: "rgukt-outposts",
    type: "custom",
    renderingMode: "3d",
    night: 0,
    sun: [0.35, 0.25, 0.9],
    fog: [0.75, 0.82, 0.88],
    mist: 0,
    on: true,
    show(id) {
      active = id && id !== "ongole" && DESTINATIONS[id] ? id : null;
      this.mist = active === "tirupati" ? 0.12 : 0;
      map?.triggerRepaint();
    },
    onAdd(m, g) {
      map = m;
      gl = g;
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
      gl.bindAttribLocation(prog, 0, "a_pos");
      gl.bindAttribLocation(prog, 1, "a_nm");
      gl.bindAttribLocation(prog, 2, "a_col");
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      u = {
        m: gl.getUniformLocation(prog, "u_m"),
        sun: gl.getUniformLocation(prog, "u_sun"),
        night: gl.getUniformLocation(prog, "u_night"),
        fog: gl.getUniformLocation(prog, "u_fog"),
        mist: gl.getUniformLocation(prog, "u_mist"),
      };
    },
    mesh(id) {
      if (meshes[id]) return meshes[id];
      const packed = pack(id);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const vb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, packed.verts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.BYTE, false, 20, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, packed.index, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return (meshes[id] = { vao, n: packed.index.length, solids: packed.solids, meta: packed.meta, ox: packed.ox, oy: packed.oy, mpu: packed.mpu });
    },
    solids(id) {
      return this.mesh(id).solids;
    },
    render(_, args) {
      if (!this.on || !active || !DESTINATIONS[active]) return;
      const mesh = this.mesh(active);
      const raw = args?.defaultProjectionData?.mainMatrix ?? args;
      const M = localClipMatrix(raw, mesh.ox, mesh.oy, mesh.mpu);
      gl.useProgram(prog);
      gl.bindVertexArray(mesh.vao);
      gl.uniformMatrix4fv(u.m, false, M);
      gl.uniform3fv(u.sun, this.sun);
      gl.uniform1f(u.night, this.night);
      gl.uniform3fv(u.fog, this.fog);
      gl.uniform1f(u.mist, this.mist);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.CULL_FACE);
      gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_INT, 0);
      gl.bindVertexArray(null);
    },
  };
  return layer;
}

export class CampusWalk {
  constructor(map, layer) {
    this.map = map;
    this.layer = layer;
    this.keys = new Set();
    this.stick = [0, 0];
    this.lift = 0;
    this.running = false;
    this.id = null;
    this.mode = "walk";
    this.alt = 1.7;
  }
  start(id, at, mode = "walk") {
    this.stop();
    this.id = id;
    this.mode = mode === "fly" ? "fly" : "walk";
    const meta = DESTINATIONS[id];
    const spot = at ?? meta.spawn;
    this.lng = spot[0];
    this.lat = spot[1];
    this.bearing = 0;
    this.look = 0;
    this.pitch = this.mode === "fly" ? 68 : 78;
    this.alt = this.mode === "fly" ? 72 : 1.7;
    this.running = true;
    this.last = performance.now();
    this.place();
    const tick = (now) => {
      if (!this.running) return;
      this.step(Math.min(0.05, (now - this.last) / 1000));
      this.last = now;
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.keys.clear();
    this.stick = [0, 0];
    this.lift = 0;
  }
  turnBy(dx, dy) {
    this.bearing += dx;
    this.look = 0;
    const lo = this.mode === "fly" ? 25 : 55, hi = this.mode === "fly" ? 88 : 85;
    this.pitch = Math.max(lo, Math.min(hi, this.pitch + dy));
    this.place();
  }
  local(lng, lat) {
    return this.id === "tirupati" ? tirupatiLocal(lng, lat) : toLocal(DESTINATIONS[this.id].origin, lng, lat);
  }
  lngLat(x, y) {
    return this.id === "tirupati" ? tirupatiLngLat(x, y) : toLngLat(DESTINATIONS[this.id].origin, x, y);
  }
  blocked(lng, lat) {
    const [x, y] = this.local(lng, lat);
    return this.layer.solids(this.id).some((b) => Math.abs(x - b.x) < b.w / 2 + 0.6 && Math.abs(y - b.y) < b.d / 2 + 0.6);
  }
  step(dt) {
    const on = (...k) => (k.some((c) => this.keys.has(c)) ? 1 : 0);
    let f = on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown") - this.stick[1];
    let s = on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft") + this.stick[0];
    const run = on("ShiftLeft", "ShiftRight") ? 2.1 : 1;
    const rise = on("KeyE", "Space") - on("KeyQ") + this.lift;
    let moved = false;
    if (this.mode === "fly" && rise) {
      this.alt = Math.max(8, Math.min(900, this.alt * Math.exp(rise * 1.1 * dt)));
      moved = true;
    }
    if (f || s) {
      const len = Math.hypot(f, s) || 1;
      f /= len;
      s /= len;
      const yaw = ((this.bearing + this.look) * Math.PI) / 180;
      const speed = (this.mode === "fly" ? 18 + this.alt * 0.55 : this.id === "tirupati" ? 9.4 : 7.2) * run * dt;
      const east = (Math.sin(yaw) * f + Math.cos(yaw) * s) * speed;
      const north = (Math.cos(yaw) * f - Math.sin(yaw) * s) * speed;
      const next = this.lngLat(...this.local(this.lng, this.lat).map((v, i) => v + (i ? north : east)));
      if (this.mode === "fly" || !this.blocked(next[0], this.lat)) this.lng = next[0];
      if (this.mode === "fly" || !this.blocked(this.lng, next[1])) this.lat = next[1];
      moved = true;
    }
    if (moved) {
      this.place();
      this.onmove?.();
    }
  }
  place() {
    const fly = this.mode === "fly";
    this.map.jumpTo({
      center: [this.lng, this.lat],
      zoom: fly ? (this.id === "tirupati" ? 16.15 : 16.7) : this.id === "tirupati" ? 17.55 : 18.15,
      pitch: this.pitch,
      bearing: this.bearing + this.look,
      elevation: fly ? this.alt : 1.7,
    });
  }
}
