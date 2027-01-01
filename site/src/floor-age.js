// The age of the sea floor under one point, read from the picture the plates view colors the floor from
// (pipeline/floor_age.py): rows north to south, columns from 180 west, red the age in steps, green the share
// of the pixel that is sea floor with a measured age.

// The pixel that holds a point of today's globe.
export function pixelOf(lon, lat, width, height) {
  const x = Math.floor((((lon + 180) % 360 + 360) % 360) / 360 * width);
  const y = Math.floor((90 - lat) / 180 * height);
  return [Math.min(width - 1, x), Math.min(height - 1, Math.max(0, y))];
}

// The age a pixel stands for, in million years, or null where less than half of it is floor with an age:
// there the red byte only repeats the nearest floor's, to keep the colors from fraying at a coast.
export function ageOf(red, green, step) {
  return green < 128 ? null : red * step;
}

// What the card says of it. The picture keeps ages in steps of more than a million years, so the
// youngest floor is not given a number it does not have. dry: the place is land today. The ages are of
// crust made at a ridge, and a little of it stands above the sea, as Iceland does: there the card says
// crust, since the line that follows may say the place was never under the sea.
export function floorAgeLine(my, dry = false) {
  if (my === null || my === undefined) return '';
  return `The ${dry ? 'crust' : 'sea floor'} under it is ${my < 2 ? 'less than 2' : `about ${Math.round(my)}`} million years old.`;
}

// Makes the reader: (lon, lat) -> million years, or null. It reads one pixel at a time through a 2D canvas.
// Some browsers blur or blank what a page reads back from a canvas, so that it cannot be used to tell
// visitors apart. The reader first reads back a color it has just painted; where that comes back changed
// it reads nothing, and the card goes without its line sooner than say a wrong age.
export function agesReader(image, step, doc = document) {
  const none = () => null;
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return none;
  const read = () => ctx.getImageData(0, 0, 1, 1).data;
  try {
    ctx.fillStyle = 'rgb(59, 127, 44)';
    ctx.fillRect(0, 0, 1, 1);
    const back = read();
    if (back[0] !== 59 || back[1] !== 127 || back[2] !== 44 || back[3] !== 255) return none;
  } catch {
    return none;
  }
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  return (lon, lat) => {
    const [x, y] = pixelOf(lon, lat, width, height);
    try {
      ctx.clearRect(0, 0, 1, 1);
      ctx.drawImage(image, x, y, 1, 1, 0, 0, 1, 1);
      const [red, green] = read();
      return ageOf(red, green, step);
    } catch {
      return null;
    }
  };
}
