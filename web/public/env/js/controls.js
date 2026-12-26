// Map-style camera: drag to move, right-drag / two fingers to turn and tilt, wheel to zoom at the pointer, WASD to move.
// While `pilot` is set something else (the bird, js/mod/bird.js) moves the camera and all of this stands aside.
import { Vector3, Quaternion } from 'three';
import { EDGE } from './place.js';
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export class Controls {
  constructor(cam, el) {
    this.cam = cam;
    this.el = el;
    this.t = new Vector3(0, 0, 0);
    this.d = 1500;
    this.yaw = 0;
    this.pit = 0.5;
    this.g = { x: 0, y: 0, z: 0, d: 1500, yaw: 0, pit: 0.5 };
    this.keys = new Set();
    this.ptr = new Map();
    this.fly = null;
    this.tour = null;
    this.idle = 0;
    this.pilot = null;
    this.mix = null;
    this.fov = 0;
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => {
      if (this.pilot) return;
      el.setPointerCapture(e.pointerId);
      this.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button || (e.ctrlKey || e.shiftKey ? 2 : 0) });
      this.stop();
      el.classList.add('drag');
    });
    const up = (e) => {
      this.ptr.delete(e.pointerId);
      if (!this.ptr.size) el.classList.remove('drag');
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointermove', (e) => {
      const p = this.ptr.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y,
        g = this.g;
      if (this.ptr.size === 2) {
        const o = [...this.ptr.entries()].find(([k]) => k !== e.pointerId)[1],
          a0 = Math.atan2(p.y - o.y, p.x - o.x),
          a1 = Math.atan2(e.clientY - o.y, e.clientX - o.x),
          l0 = Math.hypot(p.x - o.x, p.y - o.y),
          l1 = Math.hypot(e.clientX - o.x, e.clientY - o.y);
        let da = a1 - a0;
        if (da > Math.PI) da -= 2 * Math.PI;
        if (da < -Math.PI) da += 2 * Math.PI;
        g.yaw -= da;
        g.d = cl((g.d * l0) / Math.max(l1, 20), 12, 45000);
        g.pit = cl(g.pit + dy * 0.0022, 0.03, 1.55);
      } else if (p.b) {
        g.yaw -= dx * 0.0045;
        g.pit = cl(g.pit + dy * 0.0035, 0.03, 1.55);
      } else {
        const k = (2 * Math.tan((cam.fov * Math.PI) / 360) * g.d) / el.clientHeight,
          f = Math.min(3.2, 1 / Math.max(Math.sin(g.pit), 0.2)),
          c = Math.cos(g.yaw),
          s = Math.sin(g.yaw);
        g.x -= (dx * c + dy * f * s) * k;
        g.z -= (-dx * s + dy * f * c) * k;
        this.clamp();
      }
      p.x = e.clientX;
      p.y = e.clientY;
    });
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (this.pilot) return;
        this.stop();
        const g = this.g,
          k = Math.exp(cl(e.deltaY * (e.deltaMode ? 18 : 1), -160, 160) * 0.0014),
          nd = cl(g.d * k, 12, 45000),
          q = this.pick(e.clientX, e.clientY);
        if (q) {
          const f = 1 - nd / g.d;
          g.x += (q.x - g.x) * f;
          g.z += (q.z - g.z) * f;
        }
        g.d = nd;
        this.clamp();
      },
      { passive: false },
    );
    addEventListener('keydown', (e) => {
      if (this.pilot || /INPUT|TEXTAREA|SELECT|DIALOG/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (/^([wasdqe=+-]|shift|arrow\w+)$/.test(k)) {
        this.keys.add(k);
        if (k !== 'shift') this.stop();
        if (k.startsWith('arrow')) e.preventDefault();
      }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.keys.clear());
  }
  /** Glide from the present view to whatever comes next, over so many seconds */
  hold(sec) {
    this.fov ||= this.cam.fov;
    this.mix = sec ? { p: this.cam.position.clone(), q: this.cam.quaternion.clone(), f: this.cam.fov, t: 0, T: sec } : null;
  }
  settle(dt) {
    const m = this.mix,
      c = this.cam;
    if (!m) return;
    m.t += dt / m.T;
    if (m.t >= 1) return (this.mix = null);
    const k = m.t * m.t * (3 - 2 * m.t);
    c.position.lerpVectors(m.p, c.position, k);
    c.quaternion.copy(q0.copy(m.q).slerp(c.quaternion, k));
    c.fov = m.f + (c.fov - m.f) * k;
  }
  stop() {
    this.idle = 0;
    if (this.fly) {
      const f = this.fly;
      this.fly = null;
      this.g = { ...this.now() };
      f.end?.(false);
    }
    if (this.tour) {
      this.tour = null;
      this.onTour?.(false);
    }
  }
  now() {
    return { x: this.t.x, y: this.t.y, z: this.t.z, d: this.d, yaw: this.yaw, pit: this.pit };
  }
  clamp() {
    this.g.x = cl(this.g.x, EDGE.west, EDGE.east);
    this.g.z = cl(this.g.z, EDGE.north, EDGE.south);
  }
  pick(X, Y) {
    const r = this.el.getBoundingClientRect(),
      v = new Vector3(((X - r.left) / r.width) * 2 - 1, 1 - ((Y - r.top) / r.height) * 2, 0.5)
        .unproject(this.cam)
        .sub(this.cam.position)
        .normalize();
    if (v.y > -0.02) return null;
    const t = -(this.cam.position.y - this.t.y) / v.y;
    return t > 40000 ? null : this.cam.position.clone().addScaledVector(v, t);
  }
  set(o) {
    Object.assign(this.g, o);
    this.t.set(this.g.x, this.g.y, this.g.z);
    this.d = this.g.d;
    this.yaw = this.g.yaw;
    this.pit = this.g.pit;
    this.place();
  }
  go(o, sec) {
    const a = this.now(),
      b = { ...this.g, y: 0, ...o };
    let dy = b.yaw - a.yaw;
    dy = ((((dy + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    b.yaw = a.yaw + dy;
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    this.fly = {
      a,
      b,
      t: 0,
      T: sec || cl(1.6 + Math.log2(1 + L / 400) * 0.75, 1.8, 7),
      hop: Math.max(0, L * 0.55 - Math.max(a.d, b.d) * 0.35),
    };
    this.tour = null;
    return this.fly;
  }
  update(dt) {
    const g = this.g;
    this.idle += dt;
    if (this.pilot) {
      this.pilot(dt);
      this.settle(dt);
      return;
    }
    this.move(dt);
    this.settle(dt);
  }
  move(dt) {
    const g = this.g;
    if (this.fly) {
      const f = this.fly;
      f.t += dt / f.T;
      const t = Math.min(f.t, 1),
        e = ease(t),
        { a, b } = f;
      for (const k of ['x', 'y', 'z', 'yaw']) g[k] = a[k] + (b[k] - a[k]) * e;
      const h = 4 * e * (1 - e);
      g.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * e) + f.hop * h;
      g.pit = a.pit + (b.pit - a.pit) * e + h * Math.min(0.35, f.hop / 9000);
      this.set(g);
      if (t >= 1) {
        this.fly = null;
        f.end?.(true);
      }
      return;
    }
    if (this.tour) {
      this.tour(dt);
      return;
    }
    const K = this.keys;
    if (K.size) {
      const sp = Math.max(g.d, 40) * 0.75 * dt * (K.has('shift') ? 3 : 1),
        c = Math.cos(g.yaw),
        s = Math.sin(g.yaw),
        on = (...k) => (k.some((q) => K.has(q)) ? 1 : 0),
        f = on('w', 'arrowup') - on('s', 'arrowdown'),
        r = on('d') - on('a'),
        tu = on('arrowright', 'e') - on('arrowleft', 'q');
      g.x += (r * c - f * s) * sp;
      g.z += (-r * s - f * c) * sp;
      g.yaw -= tu * dt * 1.1;
      g.d = cl(g.d * Math.exp((on('-') - on('=', '+')) * dt * 1.2), 12, 45000);
      this.clamp();
    }
    const k = 1 - Math.exp(-dt * 9);
    this.t.x += (g.x - this.t.x) * k;
    this.t.y += (g.y - this.t.y) * k;
    this.t.z += (g.z - this.t.z) * k;
    this.d += (g.d - this.d) * k;
    this.yaw += (g.yaw - this.yaw) * k;
    this.pit += (g.pit - this.pit) * k;
    this.place();
  }
  place() {
    const p = cl(this.pit, 0.02, 1.555),
      c = Math.cos(p);
    this.cam.position.set(
      this.t.x + Math.sin(this.yaw) * c * this.d,
      Math.max(this.t.y + Math.sin(p) * this.d, 2.4),
      this.t.z + Math.cos(this.yaw) * c * this.d,
    );
    this.cam.up.set(0, 1, 0);
    this.cam.lookAt(this.t);
    if (this.fov) this.cam.fov = this.fov;
  }
}
const q0 = new Quaternion();

// The visitor's hand on the bird: mouse, touch, keys or gamepad, all read into the same few numbers.
//   x, y  -1..1  bank left and right, point down and up       flap, dive  0..1       land  a wish, once
//   lookX, lookY  radians the camera is swung round           idle  seconds since anything was asked for
export class Stick {
  constructor(el, { over = () => false, take = () => {}, zoom = () => {} } = {}) {
    this.el = el;
    this.over = over; // whether the pointer is on a control, where it must not steer
    this.live = false;
    this.keys = new Set();
    this.mouse = null; // where the pointer is, -1..1 each way
    this.press = 0; // which mouse button is down: 1 left, 2 right
    this.touch = new Map();
    this.pad = { flap: 0, dive: 0 }; // from the buttons on a phone
    this.turn = [0, 0];
    this.sx = this.sy = 0;
    this.quiet = 0;
    this.want = false;
    const wake = () => (this.quiet = 0);
    this.wake = wake;
    addEventListener('pointermove', (e) => {
      if (!this.live) return;
      if (e.pointerType === 'mouse') {
        if (this.press === 2) {
          this.turn[0] -= e.movementX * 0.005;
          this.turn[1] = cl(this.turn[1] + e.movementY * 0.004, -0.6, 1.1);
          return wake();
        }
        const x = (e.clientX / innerWidth) * 2 - 1,
          y = 1 - (e.clientY / innerHeight) * 2;
        if (!this.mouse || Math.hypot(x - this.mouse[0], y - this.mouse[1]) > 0.004) wake();
        this.mouse = this.over(e) ? null : [x, y];
      } else {
        const t = this.touch.get(e.pointerId);
        if (!t) return;
        t.x = e.clientX;
        t.y = e.clientY;
        wake();
      }
    });
    document.addEventListener('pointerleave', () => (this.mouse = null));
    el.addEventListener('pointerdown', (e) => {
      if (!this.live) return;
      take('press', e);
      wake();
      if (e.pointerType === 'mouse') {
        this.press = e.button ? 2 : 1;
        el.setPointerCapture(e.pointerId);
      } else this.touch.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
    });
    const up = (e) => {
      if (e.pointerType === 'mouse') this.press = 0;
      this.touch.delete(e.pointerId);
    };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => this.live && zoom(Math.exp(cl(e.deltaY, -120, 120) * 0.0012)), { passive: true });
    addEventListener('keydown', (e) => {
      if (!this.live || /INPUT|TEXTAREA|SELECT|DIALOG/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (!/^([wasde ]|arrow\w+)$/.test(k)) return;
      if (k === ' ' && e.target.tagName === 'BUTTON') return;
      if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
      if (k === 'e') this.want = !e.repeat;
      this.keys.add(k);
      take('key', e);
      wake();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => {
      this.keys.clear();
      this.press = 0;
    });
    this.takeOver = take;
  }
  read(dt, h) {
    const K = this.keys,
      on = (...k) => (k.some((q) => K.has(q)) ? 1 : 0),
      bend = (x) => Math.sign(x) * Math.max(0, (Math.abs(x) - 0.05) / 0.95) ** 1.35;
    this.quiet += dt;
    let x = 0,
      y = 0,
      flap = on('w', ' '),
      dive = on('s');
    const kx = on('d', 'arrowright') - on('a', 'arrowleft'),
      ky = on('arrowup') - on('arrowdown');
    if (kx || ky || flap || dive) this.keyed = 1.2;
    else this.keyed = Math.max(0, (this.keyed || 0) - dt);
    if (this.touch.size) {
      const [a, b] = [...this.touch.values()],
        r = Math.min(innerWidth, innerHeight) * 0.24;
      x = bend(cl((a.x - a.x0) / r, -1, 1));
      y = -bend(cl((a.y - a.y0) / r, -1, 1));
      if (b) flap = 1;
      this.quiet = 0;
    } else if (this.mouse && !kx && !ky) {
      x = bend(cl(this.mouse[0] * 1.15, -1, 1));
      y = bend(cl(this.mouse[1] * 1.15, -1, 1));
    }
    if (kx) x = kx;
    if (ky) y = ky * 0.75;
    if (this.press === 1) flap = 1;
    flap = Math.max(flap, this.pad.flap);
    dive = Math.max(dive, this.pad.dive);
    let lx = 0,
      ly = 0;
    for (const p of navigator.getGamepads?.() || []) {
      if (!p || !p.connected || p.axes.length < 2) continue;
      const a = (i) => (Math.abs(p.axes[i] || 0) > 0.12 ? p.axes[i] : 0),
        b = (i) => p.buttons[i]?.value || 0;
      if (a(0) || a(1)) {
        x = a(0);
        y = a(1); // stick back to climb
      }
      flap = Math.max(flap, b(0), b(7));
      dive = Math.max(dive, b(1), b(6));
      if (b(2) && !this.x2) this.want = true;
      this.x2 = b(2) > 0;
      lx = -a(2) * 2.6;
      ly = a(3) * 0.7;
      if (a(0) || a(1) || a(2) || a(3) || flap || dive) {
        this.takeOver('pad');
        this.quiet = 0;
      }
    }
    // a hand does not jump
    const k = 1 - Math.exp(-dt * 9);
    this.sx += (x - this.sx) * k;
    this.sy += (y - this.sy) * k;
    if (this.press !== 2) for (const i of [0, 1]) this.turn[i] *= Math.exp(-dt * (this.quiet > 0.5 ? 1.2 : 0.3));
    h.x = this.sx;
    h.y = this.sy;
    h.flap = flap;
    h.dive = dive;
    h.land = this.want;
    this.want = false;
    h.lookX = this.turn[0] + lx;
    h.lookY = this.turn[1] + ly;
    h.idle = this.quiet;
  }
}
