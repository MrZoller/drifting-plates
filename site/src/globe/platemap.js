// The plates as one flat picture of the globe, each filled with its tint, for the shader to lay
// over the faded terrain in the plates view. It is redrawn whenever the age changes.
//
// An outline is a loop on a sphere, and a flat picture of the globe has two awkward places: the
// line where east meets west, and the poles. A loop that crosses that line is unrolled and drawn
// three times, a full turn apart. A loop that runs all the way round the axis holds one pole, and
// is closed along that pole's edge of the picture. A loop that holds both poles is the whole
// picture less the loop.

import { CanvasTexture, ClampToEdgeWrapping, LinearFilter, NoColorSpace, RepeatWrapping } from 'three';
import { inRing, outsideOf } from './plates.js';

// Seven tints, light enough that the terrain's shading reads through them. The pipeline shares
// them out so that plates that ever touch differ wherever seven are enough.
export const PLATE_TINTS = ['#EFE3B5', '#CFE5C3', '#C4DDEE', '#F3CFD0', '#DAD2F0', '#F5D5AE', '#BFE6DC'];
const WIDTH = 1024;
const HEIGHT = 512;
const SMALL = 4;            // the lookup copy is this many times smaller each way
const DEG = 180 / Math.PI;

// The loop as [lon, lat] in degrees, with longitude unrolled so that no step jumps half a turn.
export function unrolled(ring) {
  const out = [];
  let last = 0;
  let turns = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const p = ring[i];
    const lon = Math.atan2(p[1], p[0]) * DEG;
    if (i && lon - last > 180) turns -= 1;
    if (i && lon - last < -180) turns += 1;
    last = lon;
    out.push([lon + 360 * turns, Math.asin(Math.max(-1, Math.min(1, p[2]))) * DEG]);
  }
  return out;
}

// How to fill one outline on the flat picture: { points, round: 0 or the pole it runs round (1 north, -1 south), hole }.
export function flatOutline(ring) {
  const points = unrolled(ring);
  const first = points[0][0];
  let back = points[points.length - 1][0] - first;        // close the loop: the step from the last point to the first
  back -= 360 * Math.round(back / 360);
  const turns = Math.round((points[points.length - 1][0] - back - first) / 360);
  const outside = outsideOf(ring);
  const north = inRing(ring, outside, [0, 0, 1]);
  if (turns !== 0) return { points, round: north ? 1 : -1, hole: false, turns };
  return { points, round: 0, hole: north && inRing(ring, outside, [0, 0, -1]), turns: 0 };
}

export class PlateMap {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = WIDTH;
    this.canvas.height = HEIGHT;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new CanvasTexture(this.canvas);
    this.texture.colorSpace = NoColorSpace;
    this.texture.minFilter = LinearFilter;
    this.texture.magFilter = LinearFilter;
    this.texture.generateMipmaps = false;
    this.texture.wrapS = RepeatWrapping;
    this.texture.wrapT = ClampToEdgeWrapping;
    // A small copy in which each plate is filled with a color that says which plate it is, to ask
    // "which plate is this spot on" without walking the outlines.
    this.lookup = document.createElement('canvas');
    this.lookup.width = WIDTH / SMALL;
    this.lookup.height = HEIGHT / SMALL;
    this.lookupCtx = this.lookup.getContext('2d', { willReadFrequently: true });
    this.pixels = null;
  }

  // outlines: from outlinesAt()
  draw(outlines) {
    const flat = outlines.map((plate) => plate.rings.map(flatOutline));
    this.fill(this.ctx, 1, '#FFFFFF', flat, (i) => PLATE_TINTS[outlines[i].tint % PLATE_TINTS.length]);
    this.texture.needsUpdate = true;
    // In the copy, red says which plate, and green repeats it scrambled: a pixel on an edge, where two
    // plates blend, fails the match and counts as no plate.
    this.fill(this.lookupCtx, 1 / SMALL, '#000000', flat, (i) => `rgb(${i + 1}, ${((i + 1) * 37) % 256}, 0)`);
    this.pixels = this.lookupCtx.getImageData(0, 0, this.lookup.width, this.lookup.height).data;
  }

  // Which of the outlines last drawn holds the spot v (a unit vector), as its place in that list, or -1.
  plateAt(v) {
    if (!this.pixels) return -1;
    const w = this.lookup.width;
    const h = this.lookup.height;
    const px = Math.min(w - 1, Math.floor((Math.atan2(v[1], v[0]) * DEG + 180) / 360 * w));
    const py = Math.min(h - 1, Math.floor((90 - Math.asin(Math.max(-1, Math.min(1, v[2]))) * DEG) / 180 * h));
    const o = (py * w + px) * 4;
    const red = this.pixels[o];
    return red > 0 && this.pixels[o + 1] === (red * 37) % 256 ? red - 1 : -1;
  }

  fill(c, scale, ground, flat, colorOf) {
    const x = (lon) => (lon + 180) / 360 * WIDTH * scale;
    const y = (lat) => (90 - lat) / 180 * HEIGHT * scale;
    c.fillStyle = ground;
    c.fillRect(0, 0, WIDTH * scale, HEIGHT * scale);
    flat.forEach((rings, i) => {
      c.fillStyle = colorOf(i);
      for (const { points, round, hole, turns } of rings) {
        c.beginPath();
        if (hole) c.rect(-10, -10, WIDTH * scale + 20, HEIGHT * scale + 20);
        for (const shift of [-360, 0, 360]) {
          points.forEach(([lon, lat], k) => (k ? c.lineTo(x(lon + shift), y(lat)) : c.moveTo(x(lon + shift), y(lat))));
          if (round) {
            const edge = y(90 * round) - 4 * round;
            c.lineTo(x(points[0][0] + 360 * turns + shift), y(points[0][1]));
            c.lineTo(x(points[0][0] + 360 * turns + shift), edge);
            c.lineTo(x(points[0][0] + shift), edge);
          }
          c.closePath();
        }
        c.fill(hole ? 'evenodd' : 'nonzero');
      }
    });
  }
}
