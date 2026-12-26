// Turning and zooming the globe by touch, mouse or keyboard.
//
// Motion has weight: a drag carries on briefly after the finger lifts and then settles. Nothing
// bounces, and nothing moves unless the visitor moved it.

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;          // about where the 6 arc-minute relief stops holding up
const TAP_PIXELS = 7;
const TAP_MS = 450;
const GLIDE = 0.28;          // seconds for a released drag to lose most of its speed

export class Controls {
  // el: the element that receives input. view: { lon, lat, zoom }, changed in place.
  // on: { change(), tap(x, y), grab() }
  constructor(el, view, getRadius, on) {
    this.el = el;
    this.view = view;
    this.getRadius = getRadius;
    this.on = on;
    this.pointers = new Map();
    this.velocity = { lon: 0, lat: 0 };
    this.gliding = false;
    el.addEventListener('pointerdown', (e) => this.down(e));
    el.addEventListener('pointermove', (e) => this.move(e));
    el.addEventListener('pointerup', (e) => this.up(e));
    el.addEventListener('pointercancel', (e) => this.up(e, true));
    el.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    el.addEventListener('keydown', (e) => this.key(e));
  }

  // With the globe in focus: the arrow keys turn it, by less the closer it is; plus and minus bring it
  // nearer and farther; Enter is a tap on its middle. Shift turns it three times as far.
  key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const step = (e.shiftKey ? 30 : 10) / this.view.zoom;
    const turns = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (turns[e.key]) {
      this.stop();
      this.on.grab?.();
      this.turn(...turns[e.key]);
    } else if (e.key === '+' || e.key === '=') {
      this.on.grab?.();
      this.zoomBy(1.25);
    } else if (e.key === '-' || e.key === '_') {
      this.on.grab?.();
      this.zoomBy(0.8);
    } else if (e.key === 'Enter') {
      const r = this.el.getBoundingClientRect();
      this.on.tap?.(r.width / 2, r.height / 2, true);
    } else return;
    e.preventDefault();
  }

  local(e) {
    const r = this.el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  down(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.el.setPointerCapture(e.pointerId);
    const p = this.local(e);
    const now = performance.now();
    this.pointers.set(e.pointerId, { ...p, startX: p.x, startY: p.y, t: now, t0: now });
    this.gliding = false;
    this.velocity.lon = 0;
    this.velocity.lat = 0;
    this.moved = false;
    if (this.pointers.size === 2) {
      // Two fingers are never a tap, and the visitor now has hold of the globe: say so here, because
      // a finger left down after the pinch carries on as a drag without passing the tap threshold.
      this.pinch = this.spread();
      this.moved = true;
      this.on.grab?.();
    }
  }

  spread() {
    const [a, b] = [...this.pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  move(e) {
    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;
    const p = this.local(e);
    const now = performance.now();
    if (this.pointers.size === 1) {
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      if (!this.moved && Math.hypot(p.x - prev.startX, p.y - prev.startY) < TAP_PIXELS) return;
      if (!this.moved) {
        this.moved = true;
        this.on.grab?.();
      }
      // one pixel of drag turns the globe so the surface under the finger keeps up with it
      const perPixel = 180 / Math.PI / this.getRadius();
      const dLon = -dx * perPixel / Math.max(0.35, Math.cos((this.view.lat * Math.PI) / 180));
      const dLat = dy * perPixel;
      this.turn(dLon, dLat);
      const dt = Math.max(1, now - prev.t) / 1000;
      this.velocity.lon = 0.6 * this.velocity.lon + 0.4 * (dLon / dt);
      this.velocity.lat = 0.6 * this.velocity.lat + 0.4 * (dLat / dt);
    }
    this.pointers.set(e.pointerId, { ...prev, x: p.x, y: p.y, t: now });
    if (this.pointers.size === 2) {
      const s = this.spread();
      if (this.pinch > 0) this.zoomBy(s / this.pinch);
      this.pinch = s;
      this.moved = true;
    }
  }

  up(e, cancelled = false) {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    this.pointers.delete(e.pointerId);
    if (this.pointers.size > 0) return;
    const now = performance.now();
    const quick = now - p.t < 120;            // still moving when the finger lifted
    if (!this.moved && !cancelled && now - p.t0 < TAP_MS) {
      this.on.tap?.(p.x, p.y);
    } else if (this.moved && quick && Math.hypot(this.velocity.lon, this.velocity.lat) > 8) {
      this.gliding = true;
      this.on.change();
    }
  }

  wheel(e) {
    e.preventDefault();
    this.zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)));
    this.on.grab?.();
  }

  zoomBy(factor) {
    const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.view.zoom * factor));
    if (z !== this.view.zoom) {
      this.view.zoom = z;
      this.on.change();
    }
  }

  turn(dLon, dLat) {
    this.view.lon = ((this.view.lon + dLon + 540) % 360) - 180;
    this.view.lat = Math.max(-85, Math.min(85, this.view.lat + dLat));
    this.on.change();
  }

  // Called once per frame. Returns true while the globe is still coasting.
  step(dt) {
    if (!this.gliding) return false;
    const keep = Math.exp(-dt / GLIDE);
    this.turn(this.velocity.lon * dt, this.velocity.lat * dt);
    this.velocity.lon *= keep;
    this.velocity.lat *= keep;
    if (Math.hypot(this.velocity.lon, this.velocity.lat) < 2) this.gliding = false;
    return this.gliding;
  }

  stop() {
    this.gliding = false;
  }
}
