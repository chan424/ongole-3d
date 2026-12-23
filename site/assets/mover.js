// Camera for walking, flying and riding. Position is in degrees, height in metres.
import { BOUNDS, MX, MY, heading, metres } from "./world.js";

const rad = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turn = (from, to, k) => from + ((((to - from) % 360) + 540) % 360 - 180) * k;

export class Mover {
  constructor(map, world) {
    Object.assign(this, { map, world, mode: null, x: 0, y: 0, z: 0, alt: 1.7, bearing: 0, pitch: 82, keys: new Set(), stick: [0, 0], lift: 0, vx: 0, vy: 0, speed: 2, s: 0, paused: false, look: 0 });
    this.tick = this.tick.bind(this);
  }
  setRoute(points) {
    // Even 4 m spacing, then a moving average so corners become curves.
    const even = [points[0]];
    let carry = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], L = metres(a, b);
      for (let d = 4 - carry; d <= L; d += 4) even.push([0, 1, 2].map((k) => (a[k] ?? 0) + (((b[k] ?? 0) - (a[k] ?? 0)) * d) / L));
      carry = (carry + L) % 4;
    }
    this.route = even.map((_, i) => {
      const n = Math.min(4, i, even.length - 1 - i);
      const s = [0, 0, 0];
      for (let k = -n; k <= n; k++) for (let c = 0; c < 3; c++) s[c] += (even[i + k][c] ?? 0) / (2 * n + 1);
      return s;
    });
    this.length = (this.route.length - 1) * 4;
  }
  onRoute(s) {
    const t = clamp(s / 4, 0, this.route.length - 1.001), i = Math.floor(t), f = t - i;
    const a = this.route[i], b = this.route[i + 1];
    return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * f);
  }
  start(mode, at) {
    this.mode = mode;
    this.keys.clear();
    this.stick = [0, 0];
    this.lift = this.vx = this.vy = this.look = 0;
    this.paused = false;
    if (mode === "ride") {
      this.s = 0;
      this.alt = 4.5;
      this.pitch = 80;
      this.follow(0);
      this.bearing = heading(this.onRoute(0), this.onRoute(30));
    } else {
      this.x = clamp(at.x, BOUNDS[0], BOUNDS[2]);
      this.y = clamp(at.y, BOUNDS[1], BOUNDS[3]);
      this.bearing = at.bearing ?? this.map.getBearing();
      this.alt = mode === "walk" ? 1.7 : at.alt ?? 70;
      const g = this.world.ground(this.x, this.y), r = this.world.road(this.x, this.y, 0), deck = r && r.d < (r.p.w ?? 4) / 2 ? r.z : 0;
      this.z = mode === "walk" ? this.world.floor(this.x, this.y, at.z ?? g + deck) ?? g + deck : g;
      this.pitch = at.pitch ?? (mode === "walk" ? 88 : 74);
    }
    this.last = performance.now();
    this.dirty = true;
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.tick);
  }
  follow(s) {
    const [x, y, z] = this.onRoute(s);
    Object.assign(this, { x, y, z: z + this.world.ground(x, y) });
  }
  /** Eye height above the plain. */
  get up() {
    return this.z + this.alt;
  }
  stop() {
    this.mode = null;
    cancelAnimationFrame(this.raf);
  }
  turnBy(dx, dy) {
    if (this.mode === "ride") this.look = clamp(this.look + dx, -150, 150);
    else this.bearing += dx;
    this.pitch = clamp(this.pitch + dy, this.mode === "walk" ? 55 : 25, 98);
    this.dirty = true;
  }
  axes() {
    const on = (...k) => (k.some((c) => this.keys.has(c)) ? 1 : 0);
    return {
      f: clamp(on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown") - this.stick[1], -1, 1),
      r: clamp(on("KeyD") - on("KeyA") + this.stick[0], -1, 1),
      t: on("ArrowRight") - on("ArrowLeft"),
      u: clamp(on("KeyE", "Space") - on("KeyQ") + this.lift, -1, 1),
      run: on("ShiftLeft", "ShiftRight"),
    };
  }
  tick(now) {
    if (!this.mode) return;
    const dt = Math.min(0.06, (now - this.last) / 1000);
    this.last = now;
    const a = this.axes();
    if (this.mode === "ride") {
      if (!this.paused && this.s < this.length - 12) {
        this.s += 14 * this.speed * dt;
        this.dirty = true;
      }
      if (a.t) this.look = clamp(this.look + a.t * 70 * dt, -150, 150), (this.dirty = true);
      this.follow(this.s);
      this.bearing = turn(this.bearing, heading([this.x, this.y], this.onRoute(this.s + 26)), Math.min(1, dt * 3.2));
    } else {
      if (a.t) this.turnBy(a.t * 85 * dt, 0);
      if (this.mode === "fly" && a.u) {
        this.alt = clamp(this.alt * Math.exp(a.u * 1.1 * dt), 6, 900);
        this.dirty = true;
      }
      const top = this.mode === "walk" ? (a.run ? 15 : 5) : (8 + this.alt * 0.75) * (a.run ? 2.5 : 1);
      const sin = Math.sin(this.bearing * rad), cos = Math.cos(this.bearing * rad);
      const len = Math.max(1, Math.hypot(a.f, a.r));
      const ease = Math.min(1, dt * 9);
      this.vx += (((sin * a.f + cos * a.r) / len) * top - this.vx) * ease;
      this.vy += (((cos * a.f - sin * a.r) / len) * top - this.vy) * ease;
      if (Math.abs(this.vx) + Math.abs(this.vy) > 0.03) {
        const nx = clamp(this.x + (this.vx * dt) / MX, BOUNDS[0], BOUNDS[2]);
        const ny = clamp(this.y + (this.vy * dt) / MY, BOUNDS[1], BOUNDS[3]);
        const foot = this.mode === "walk", at = (x, y) => (foot ? this.world.floor(x, y, this.z) : this.world.ground(x, y));
        const free = (x, y) => at(x, y) !== null && !this.world.blocked(x, y, this.alt + (foot ? this.z - this.world.ground(x, y) : 0));
        // Slide along a wall instead of stopping dead; never trap someone inside.
        if (free(nx, ny) || !free(this.x, this.y)) (this.x = nx), (this.y = ny);
        else if (free(nx, this.y)) this.x = nx;
        else if (free(this.x, ny)) this.y = ny;
        const z = at(this.x, this.y) ?? this.z;
        this.z += (z - this.z) * (foot ? Math.min(1, dt * 12) : Math.min(1, dt * 1.6)); // flying follows the land gently
        this.dirty = true;
      }
    }
    if (this.dirty) {
      this.dirty = false;
      this.apply();
      this.onmove?.();
    }
    this.raf = requestAnimationFrame(this.tick);
  }
  apply() {
    // Aim at a point ahead at the height of the land here. The map draws nothing
    // nearer than a fiftieth of that distance, so it must not grow with the hill.
    const p = this.pitch * rad, b = (this.bearing + this.look) * rad, D = clamp(this.alt / Math.max(Math.cos(p), 0.045), 14, 3000);
    const lng = this.x + (D * Math.sin(p) * Math.sin(b)) / MX, lat = this.y + (D * Math.sin(p) * Math.cos(b)) / MY;
    const px = this.map.getCanvas().clientHeight / 2 / Math.tan((this.map.getVerticalFieldOfView() * rad) / 2);
    this.map.jumpTo({ center: [lng, lat], elevation: this.up - D * Math.cos(p), zoom: Math.log2((px * 40075016.686 * Math.cos(lat * rad)) / (512 * D)), bearing: this.bearing + this.look, pitch: this.pitch, roll: 0 });
  }
}
