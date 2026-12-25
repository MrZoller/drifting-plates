// Today's coastlines and country borders, to find one's way by on a globe that shows ancient shores.
//
// The pipeline packed them as distances, not lines: for every spot of a present-day picture, how far
// the nearest coast or border is, with a sign for which side the spot is on (pipeline/outlines.py).
// The globe's shader draws a line wherever that distance is under a pixel's width on the screen. So
// the lines ride on the plates with the land, and stay thin at any zoom.

import { ClampToEdgeWrapping, DataTexture, LinearFilter, NoColorSpace, RGBAFormat, RepeatWrapping, UnsignedByteType } from 'three';
import { grays } from './paleo.js';

// How strongly to draw the two kinds of line at an age, each 0 to 1.
// Borders help at any age. Today's coast is plain to see today, so its outline comes in only as
// the old shores take over from it.
export function outlineStrength(age, on) {
  if (!on) return { coast: 0, borders: 0 };
  const t = Math.max(0, Math.min(1, age / 3));
  return { coast: t * t * (3 - 2 * t), borders: 1 };
}

// Fetch the picture and hand back what the globe needs: a texture with the coast field in red and
// the two border fields in green and blue, and the distance the stored values stand for.
export async function loadOutlines(base) {
  const meta = await (await fetch(`${base}outlines.json`)).json();
  const [width, height] = meta.size;
  const sheet = await grays(base + meta.file);
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const to = (y * width + x) * 4;
      const from = y * sheet.width + x;
      data[to] = sheet.gray[from];
      data[to + 1] = sheet.gray[from + width];
      data[to + 2] = sheet.gray[from + 2 * width];
      data[to + 3] = 255;
    }
  }
  const texture = new DataTexture(data, width, height, RGBAFormat, UnsignedByteType);
  texture.colorSpace = NoColorSpace;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return { texture, maxKm: meta.max_km };
}
