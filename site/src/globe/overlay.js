// What is drawn over the globe: the pin, its trail and their paper tags.
//
// The trail is the pin's whole path, drawn as a pale cord. Its line follows the map-maker's
// convention used across the site: solid where the position is known, dashed where approximate,
// dotted where inferred. A bead in the period's color marks each change of geologic period.

import { PERIODS, certaintyAt } from '../time.js';

const INK = '#1B1D1E';
const AXIS_LENGTH = 0.11;          // how far the axis pin stands out of each pole, as a share of the globe's radius
const PAPER = '#FBFAF7';
const DASH = { solid: [], dashed: [9, 7], dotted: [0.1, 6.5] };

export class Overlay {
  constructor(canvas, globe) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.globe = globe;
  }

  resize(width, height, ratio) {
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.ratio = ratio;
    this.width = width;
    this.height = height;
  }

  // pin: null or { name, trail: [[x,y,z] per million years from today], until }
  // now: the pin's position at the shown age (unit vector) or null if its ground did not exist yet
  draw(pin, age, now) {
    const c = this.ctx;
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    c.clearRect(0, 0, this.width, this.height);
    this.pole([0, 0, 1], 'North Pole');
    this.pole([0, 0, -1], 'South Pole');
    if (!pin) return { pinVisible: false };
    const pts = pin.trail.map((v) => this.globe.toScreen(v));
    this.cord(pts, age);
    this.beads(pin, pts);
    const start = pts[0];
    const here = now ? this.globe.toScreen(now) : null;
    const apart = here && start ? Math.hypot(here.x - start.x, here.y - start.y) : 0;
    if (start.front && (!here || apart > 46 || !here.front)) {
      this.dot(start.x, start.y, 4, PAPER);
      this.tag('Today', start.x, start.y, { side: -1, tilt: 3, small: true });
    }
    if (here && here.front) {
      this.pin(here.x, here.y);
      this.tag(pin.name, here.x, here.y, { side: 1, tilt: -4 });
    }
    return { pinVisible: Boolean(here && here.front) };
  }

  // The axis the globe turns on, as the pin of a desk globe: a short stem out of each pole with a small
  // ball on its end. The ball is what makes it read as a thing and not a drawn line: seen end on,
  // the stem shortens to nothing but the ball stays, sitting on the pole. In this model the axis is
  // the one thing that never moves; the continents move past it.
  // part: 'stem' or 'knob'. They are drawn apart so that the pole's own dot can sit between them.
  axis(v, part) {
    const from = this.globe.toScreen(v);
    const to = this.globe.toScreen(v.map((x) => x * (1 + AXIS_LENGTH)));
    const c = this.ctx;
    c.save();
    if (!from.front) {
      // round the back: only what clears the globe's edge can be seen
      c.beginPath();
      c.rect(0, 0, this.width, this.height);
      c.arc(this.width / 2, this.height / 2, this.globe.size.radius, 0, Math.PI * 2);
      c.clip('evenodd');
    }
    if (part === 'stem') {
      c.lineCap = 'round';
      for (const [width, color] of [[4.6, 'rgba(251, 250, 247, 0.8)'], [2.2, INK]]) {
        c.beginPath();
        c.moveTo(from.x, from.y);
        c.lineTo(to.x, to.y);
        c.lineWidth = width;
        c.strokeStyle = color;
        c.stroke();
      }
    } else {
      // lit from the upper left, like the globe and the pin
      const r = Math.max(3.6, Math.min(6, this.globe.size.radius * 0.016));
      const g = c.createRadialGradient(to.x - r * 0.35, to.y - r * 0.4, r * 0.1, to.x, to.y, r);
      g.addColorStop(0, '#C3C9CA');
      g.addColorStop(0.45, '#4A5052');
      g.addColorStop(1, INK);
      c.beginPath();
      c.arc(to.x, to.y, r, 0, Math.PI * 2);
      c.fillStyle = g;
      c.fill();
      c.lineWidth = 1.2;
      c.strokeStyle = 'rgba(251, 250, 247, 0.85)';
      c.stroke();
    }
    c.restore();
  }

  // The poles are always marked, so that north and south can be told at any age.
  pole(v, label) {
    this.axis(v, 'stem');
    const p = this.globe.toScreen(v);
    if (p.front) this.poleMark(p, label);
    this.axis(v, 'knob');
  }

  poleMark(p, label) {
    const c = this.ctx;
    c.beginPath();
    c.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
    c.fillStyle = INK;
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = PAPER;
    c.stroke();
    c.font = '600 11px "Instrument Sans Variable", "Instrument Sans", system-ui, sans-serif';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    const w = c.measureText(label).width;
    const x = p.x + 8 + w > this.width - 2 ? p.x - 8 - w : p.x + 8;
    c.lineWidth = 3;
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(251, 250, 247, 0.85)';
    c.strokeText(label, x, p.y);
    c.fillStyle = INK;
    c.fillText(label, x, p.y);
  }

  cord(pts, age) {
    const c = this.ctx;
    c.lineJoin = 'round';
    // one run per stretch that is on the near side and shares a line style
    let run = [];
    let style = null;
    const flush = () => {
      if (run.length > 1) {
        const walked = run[0].age <= age;         // the part between today and the shown age is drawn stronger
        for (const [width, color] of [[5.5, INK], [3, PAPER]]) {
          c.beginPath();
          run.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
          c.setLineDash(DASH[style]);
          c.lineCap = style === 'dotted' ? 'round' : 'butt';
          c.lineWidth = style === 'dotted' ? width - 0.5 : width;
          c.strokeStyle = color;
          c.globalAlpha = walked ? 1 : 0.5;
          c.stroke();
        }
      }
      run = [];
    };
    for (let a = 0; a < pts.length; a += 1) {
      const p = pts[a];
      const s = certaintyAt(a).line;
      const walked = a <= age;
      if (!p.front || s !== style || (run.length && (run[0].age <= age) !== walked)) {
        const last = run[run.length - 1];
        flush();
        style = s;
        if (p.front && last && last.front) run.push({ ...last, age: a - 0.5 });    // keep the cord joined across a change
      }
      if (p.front) run.push({ x: p.x, y: p.y, front: true, age: a });
    }
    flush();
    c.setLineDash([]);
    c.globalAlpha = 1;
  }

  beads(pin, pts) {
    for (const period of PERIODS) {
      const a = Math.round(period.top);
      if (a <= 0 || a >= pts.length || !pts[a].front) continue;
      this.dot(pts[a].x, pts[a].y, 3.6, period.color);
    }
  }

  dot(x, y, r, fill) {
    const c = this.ctx;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    c.lineWidth = 1.2;
    c.strokeStyle = INK;
    c.stroke();
  }

  pin(x, y) {
    const c = this.ctx;
    c.beginPath();
    c.ellipse(x + 1.5, y + 9, 9, 3.2, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(20, 30, 34, 0.32)';
    c.fill();
    const g = c.createRadialGradient(x - 3, y - 3.5, 0.5, x, y, 10);
    g.addColorStop(0, '#F8A27F');
    g.addColorStop(0.42, '#E2522C');
    g.addColorStop(1, '#B93A1A');
    c.beginPath();
    c.arc(x, y, 9.5, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    c.lineWidth = 1;
    c.strokeStyle = INK;
    c.stroke();
  }

  // A small paper label, set at a slight angle, with a hard shadow, like a tag on a model.
  tag(text, x, y, { side, tilt, small = false }) {
    const c = this.ctx;
    c.font = `${small ? 600 : 700} ${small ? 12 : 13}px "Instrument Sans Variable", "Instrument Sans", system-ui, sans-serif`;
    const label = text.length > 28 ? `${text.slice(0, 27)}…` : text;
    const w = c.measureText(label).width + (small ? 14 : 18);
    const h = small ? 20 : 23;
    let left = side > 0 ? x + 15 : x - 15 - w;
    if (left + w > this.width - 4) left = x - 15 - w;
    if (left < 4) left = Math.min(this.width - 4 - w, x + 15);
    const top = Math.max(4, Math.min(this.height - h - 6, y - h - 6));
    c.save();
    c.translate(left + w / 2, top + h / 2);
    c.rotate((tilt * Math.PI) / 180);
    c.fillStyle = 'rgba(27, 29, 30, 0.5)';
    c.fillRect(-w / 2, -h / 2 + 2, w, h);
    c.fillStyle = PAPER;
    c.fillRect(-w / 2, -h / 2, w, h);
    c.lineWidth = 1;
    c.strokeStyle = INK;
    c.strokeRect(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1);
    c.fillStyle = INK;
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.fillText(label, 0, 1);
    c.restore();
  }
}
