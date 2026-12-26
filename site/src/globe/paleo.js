// Ancient land, sea floor and ice for the globe.
//
// The pipeline packed one small picture per map age, 109 of them about 5 million years apart,
// each in present-day coordinates: a pixel says how high or deep that piece of ground was then.
// The globe looks them up from where the crust sits today, so shorelines ride on the plates.
// A second, smaller picture per age says where the old maps have a reading at all, and where an
// ice sheet lay. The pictures arrive as a few sheets of tiles after the first view, and are handed
// to the graphics chip as stacks the shader can read two neighboring ages from at once.

import { ClampToEdgeWrapping, DataArrayTexture, LinearFilter, NoColorSpace, RedFormat, RepeatWrapping, UnsignedByteType } from 'three';

function stack(width, height, depth) {
  const t = new DataArrayTexture(new Uint8Array(width * height * depth), width, height, depth);
  t.format = RedFormat;
  t.type = UnsignedByteType;
  t.colorSpace = NoColorSpace;
  t.minFilter = LinearFilter;
  t.magFilter = LinearFilter;
  t.wrapS = RepeatWrapping;           // east meets west
  t.wrapT = ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.unpackAlignment = 1;
  return t;
}

// The gray values of a sheet, one byte per pixel. The sheet is loaded as a picture, the way the
// relief is, and read back through a canvas; the sheets carry no color profile, so the values
// come back as they were packed.
export async function grays(url) {
  const picture = new Image();
  picture.decoding = 'async';
  picture.src = url;
  await picture.decode();
  const { naturalWidth: width, naturalHeight: height } = picture;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(picture, 0, 0);
  const rgba = ctx.getImageData(0, 0, width, height).data;
  const gray = new Uint8Array(width * height);
  for (let i = 0, j = 0; i < gray.length; i += 1, j += 4) gray[i] = rgba[j];
  canvas.width = canvas.height = 0;     // give the memory back now
  return { gray, width };
}

// Copy a sheet's tiles into layers of a stack, starting at layer `first`.
function unpack(sheet, texture, first, count, cols) {
  const { width, height } = texture.image;
  const layer = width * height;
  for (let n = 0; n < count; n += 1) {
    const x0 = (n % cols) * width;
    const y0 = Math.floor(n / cols) * height;
    const at = (first + n) * layer;
    for (let y = 0; y < height; y += 1) {
      const from = (y0 + y) * sheet.width + x0;
      texture.image.data.set(sheet.gray.subarray(from, from + width), at + y * width);
    }
    texture.addLayerUpdate(first + n);
  }
  texture.needsUpdate = true;
}

// Which sheet to fetch next: the one that holds the age on screen, then the rest, youngest first.
export function nextSheet(files, loaded, layer) {
  const holds = files.findIndex((f) => layer >= f.first && layer < f.first + f.count);
  if (holds >= 0 && !loaded[holds]) return holds;
  return loaded.findIndex((done) => !done);
}

// Where an age falls in the stack: the layer at or before it, the one after, and how far between.
export function layersAt(ages, age) {
  const last = ages.length - 1;
  const step = (ages[last] - ages[0]) / last;
  const at = Math.max(0, Math.min(last, (age - ages[0]) / step));
  const lower = Math.min(last, Math.floor(at));
  return { lower, upper: Math.min(last, lower + 1), between: at - lower };
}

export class Paleo {
  // base: where the data bundle lives. changed: called whenever more of it is ready to draw.
  constructor(base, changed) {
    this.base = base;
    this.changed = changed;
    this.meta = null;
    this.loaded = [];
    this.started = false;       // today's part is in
    this.starting = null;
    this.loading = null;
  }

  // Today's part: the index, and the small picture of where the maps are used and where ice lay.
  // The globe's first picture needs it, because today's ice sheets are drawn from it; the heights
  // themselves are not used at today, where the painted relief is sharper.
  first() {
    this.starting ??= (async () => {
      this.meta = await (await fetch(`${this.base}paleo.json`)).json();
      const { size: [width, height], ages, files, known, base } = this.meta;
      this.heights = stack(width, height, ages.length);
      this.known = stack(known.size[0], known.size[1], ages.length);
      // what lies between and beyond the plates: one picture per age, in the globe's own frame
      this.fill = stack(base.size[0], base.size[1], ages.length);
      this.fillIce = stack(base.size[0], base.size[1], ages.length);
      this.loaded = files.map(() => false);
      unpack(await grays(this.base + known.file), this.known, 0, ages.length, known.cols);
      this.started = true;
      this.changed();
    })();
    this.starting.catch(() => { this.starting = null; });        // a failed start can be tried again
    return this.starting;
  }

  async sheet(n) {
    const f = this.meta.files[n];
    unpack(await grays(this.base + f.file), this.heights, f.first, f.count, f.cols);
    this.loaded[n] = true;
    this.changed();
  }

  // Everything else: the pictures of what lies between the plates, then the heights, a sheet at a
  // time. `layer` says which age is on screen, so its sheet comes first.
  load(layer) {
    this.loading ??= (async () => {
      await this.first();
      const { ages, files, base } = this.meta;
      unpack(await grays(this.base + base.file), this.fill, 0, ages.length, base.cols);
      unpack(await grays(this.base + base.ice), this.fillIce, 0, ages.length, base.cols);
      for (;;) {
        const n = nextSheet(files, this.loaded, layer());
        if (n < 0) break;
        await this.sheet(n);
        await new Promise((done) => { setTimeout(done, 60); });       // let a frame or two through between sheets
      }
    })();
    this.loading.catch(() => { this.loading = null; });
    return this.loading;
  }

  // What the shader needs for an age, or null until today's part is in. `heights` says whether that
  // age's own pictures have arrived: until they have, the globe can draw the ice of that age, and
  // carries today's land and sea back under it.
  at(age) {
    if (!this.started) return null;
    const { ages, files } = this.meta;
    const { lower, upper, between } = layersAt(ages, age);
    const has = (layer) => this.loaded[files.findIndex((f) => layer >= f.first && layer < f.first + f.count)];
    return { lower, upper, between, heights: Boolean(has(lower) && has(upper)) };
  }
}
