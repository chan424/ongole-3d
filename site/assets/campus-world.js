// Stand-alone explorer for the RK Valley, Nuzvid and Srikakulam campuses.
import { buildCampus, CAMPUSES } from "./campuses.js";

const VS = `#version 300 es
uniform mat4 u_m; in vec3 a_pos; in vec4 a_nm; in vec4 a_col;
out vec3 v_n; out vec4 v_c; out vec3 v_p;
void main(){ v_p=a_pos; v_n=a_nm.xyz/127.; v_c=a_col; gl_Position=u_m*vec4(a_pos,1.); }`;
const FS = `#version 300 es
precision highp float; in vec3 v_n; in vec4 v_c; in vec3 v_p; out vec4 o;
uniform vec3 u_sun; uniform float u_night; uniform vec3 u_eye;
void main(){
  vec3 n=normalize(v_n); if(!gl_FrontFacing) n=-n;
  float d=max(dot(n,u_sun),0.);
  vec3 day=v_c.rgb*(0.44+0.60*d)*mix(vec3(1.),vec3(1.08,.97,.86),0.34);
  vec3 eve=v_c.rgb*(0.22+0.36*d)*vec3(1.08,.70,.46);
  vec3 c=mix(day,eve,u_night);
  float dist=length(u_eye-v_p); float fog=1.-exp(-dist*0.0015);
  c=mix(c, mix(vec3(.72,.82,.9), vec3(.18,.16,.22), u_night), fog);
  o=vec4(c,1.);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function program(gl) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VS));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, FS));
  gl.bindAttribLocation(p, 0, "a_pos");
  gl.bindAttribLocation(p, 1, "a_nm");
  gl.bindAttribLocation(p, 2, "a_col");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}
function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2), o = new Float32Array(16);
  o[0] = f / aspect;
  o[5] = f;
  o[10] = (far + near) / (near - far);
  o[11] = -1;
  o[14] = (2 * far * near) / (near - far);
  return o;
}
function lookAt(eye, target) {
  let fx = target[0] - eye[0], fy = target[1] - eye[1], fz = target[2] - eye[2];
  const fl = Math.hypot(fx, fy, fz) || 1;
  fx /= fl;
  fy /= fl;
  fz /= fl;
  let rx = fy, ry = -fx, rz = 0;
  const rl = Math.hypot(rx, ry, rz) || 1;
  rx /= rl;
  ry /= rl;
  const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
  const o = new Float32Array(16);
  o[0] = rx;
  o[1] = ux;
  o[2] = -fx;
  o[4] = ry;
  o[5] = uy;
  o[6] = -fy;
  o[8] = rz;
  o[9] = uz;
  o[10] = -fz;
  o[12] = -(rx * eye[0] + ry * eye[1] + rz * eye[2]);
  o[13] = -(ux * eye[0] + uy * eye[1] + uz * eye[2]);
  o[14] = fx * eye[0] + fy * eye[1] + fz * eye[2];
  o[15] = 1;
  return o;
}

export class CampusWorld {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
    if (!this.gl) throw new Error("WebGL2 needed");
    this.prog = program(this.gl);
    this.u = {
      m: this.gl.getUniformLocation(this.prog, "u_m"),
      sun: this.gl.getUniformLocation(this.prog, "u_sun"),
      night: this.gl.getUniformLocation(this.prog, "u_night"),
      eye: this.gl.getUniformLocation(this.prog, "u_eye"),
    };
    this.mode = "orbit";
    this.keys = new Set();
    this.stick = [0, 0];
    this.night = 0;
    this.sun = [0.45, 0.35, 0.82];
    this.running = false;
    this.id = null;
    this.onmove = null;
    canvas.addEventListener("pointerdown", (e) => this.down(e));
    canvas.addEventListener("pointermove", (e) => this.move(e));
    canvas.addEventListener("pointerup", () => (this.drag = null));
    canvas.addEventListener("wheel", (e) => this.wheel(e), { passive: false });
  }
  load(id) {
    this.freeMesh();
    const built = buildCampus(id);
    this.id = id;
    this.meta = built.meta;
    this.solids = built.solids;
    const g = built.geo, gl = this.gl;
    this.n = g.i.length;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(g.b, 0, g.n * 20), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.BYTE, false, 20, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
    this.ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(g.i), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.setMode("orbit");
    this.start();
  }
  setMode(mode) {
    this.mode = mode;
    const m = this.meta;
    if (mode === "walk") Object.assign(this, { x: m.spawn.x, y: m.spawn.y, z: 1.7, yaw: m.spawn.yaw, pitch: 0.08, vx: 0, vy: 0 });
    else Object.assign(this, { ...m.orbit, x: m.orbit.x, y: m.orbit.y });
  }
  setLight(night, sun) {
    this.night = night;
    if (sun) this.sun = sun;
  }
  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this.step(Math.min(0.05, (now - this.last) / 1000));
      this.last = now;
      this.draw();
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
  blocked(x, y) {
    return this.solids.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(y - b.y) < b.d / 2 + 0.4);
  }
  step(dt) {
    const on = (...k) => (k.some((c) => this.keys.has(c)) ? 1 : 0);
    if (this.mode === "walk") {
      const f = Math.max(-1, Math.min(1, on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown") - this.stick[1]));
      const r = Math.max(-1, Math.min(1, on("KeyD") - on("KeyA") + this.stick[0]));
      const run = on("ShiftLeft", "ShiftRight") ? 2.2 : 1;
      const sp = 6.2 * run, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      const nx = this.x + (sy * f + cy * r) * sp * dt, ny = this.y + (cy * f - sy * r) * sp * dt;
      if (!this.blocked(nx, ny)) (this.x = nx), (this.y = ny);
      else if (!this.blocked(nx, this.y)) this.x = nx;
      else if (!this.blocked(this.x, ny)) this.y = ny;
      this.x = Math.max(-190, Math.min(190, this.x));
      this.y = Math.max(-190, Math.min(190, this.y));
    }
    this.onmove?.();
  }
  eye() {
    if (this.mode === "walk") return [this.x, this.y, this.z];
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    return [this.x + Math.sin(this.yaw) * this.dist * cp, this.y - Math.cos(this.yaw) * this.dist * cp, 8 + this.dist * sp];
  }
  target() {
    if (this.mode === "walk") return [this.x + Math.sin(this.yaw) * 8, this.y + Math.cos(this.yaw) * 8, this.z + this.pitch * 6];
    return [this.x, this.y, 6];
  }
  draw() {
    const gl = this.gl, c = this.canvas, dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.floor(c.clientWidth * dpr), h = Math.floor(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) (c.width = w), (c.height = h);
    gl.viewport(0, 0, w, h);
    const sky = this.night > 0.6 ? [0.07, 0.09, 0.16, 1] : this.night > 0.2 ? [0.72, 0.48, 0.32, 1] : [0.55, 0.74, 0.9, 1];
    gl.clearColor(...sky);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(this.prog);
    const eye = this.eye();
    const mvp = mul(perspective(1.05, w / h, 0.4, 900), lookAt(eye, this.target()));
    gl.uniformMatrix4fv(this.u.m, false, mvp);
    gl.uniform3fv(this.u.sun, this.sun);
    gl.uniform1f(this.u.night, this.night);
    gl.uniform3fv(this.u.eye, eye);
    gl.bindVertexArray(this.vao);
    gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_INT, 0);
    this.mvp = mvp;
    this.viewEye = eye;
  }
  project(x, y, z = 0.4) {
    const m = this.mvp;
    if (!m) return null;
    const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], W = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (W <= 0.1) return null;
    return { x: ((X / W) * 0.5 + 0.5) * this.canvas.clientWidth, y: (1 - ((Y / W) * 0.5 + 0.5)) * this.canvas.clientHeight };
  }
  down(e) {
    this.canvas.setPointerCapture(e.pointerId);
    this.drag = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey };
  }
  move(e) {
    if (!this.drag) return;
    const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
    this.drag.x = e.clientX;
    this.drag.y = e.clientY;
    if (this.mode === "walk") {
      this.yaw -= dx * 0.005;
      this.pitch = Math.max(-0.6, Math.min(0.7, this.pitch - dy * 0.004));
    } else if (this.drag.pan) {
      this.x -= Math.cos(this.yaw) * dx * 0.12;
      this.y -= Math.sin(this.yaw) * dx * 0.12;
      this.x += Math.sin(this.yaw) * dy * 0.12;
      this.y -= Math.cos(this.yaw) * dy * 0.12;
    } else {
      this.yaw -= dx * 0.005;
      this.pitch = Math.max(0.18, Math.min(1.25, this.pitch + dy * 0.004));
    }
  }
  wheel(e) {
    e.preventDefault();
    if (this.mode !== "orbit") return;
    this.dist = Math.max(28, Math.min(420, this.dist * Math.exp(e.deltaY * 0.0012)));
  }
  freeMesh() {
    const gl = this.gl;
    if (this.vb) gl.deleteBuffer(this.vb);
    if (this.ib) gl.deleteBuffer(this.ib);
    if (this.vao) gl.deleteVertexArray(this.vao);
    this.vb = this.ib = this.vao = null;
  }
  dispose() {
    this.stop();
    this.freeMesh();
  }
}

export { CAMPUSES };
