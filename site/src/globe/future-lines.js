// The ridges and trenches the future scenarios' authors sketched, for the plates view ahead of today.
//
// These are not moving boundaries. Each line stands for a stretch of time, 25 or 50 million years,
// and stays where it was drawn for all of it; the next stretch has its own lines (pipeline/
// future_lines.py). So the site shows the lines of the stretch the shown time falls in, and lets one
// set give way to the next over a few million years instead of in one frame.
//
// The files do not say which side of a trench sinks, so a trench is drawn without teeth.

import { lonLatToVec } from '../geo/rotate.js';

const RIDGE = 0;                   // as the overlay numbers its kinds: a ridge is a double line
const TRENCH_NO_SIDE = 3;          // and this is a trench drawn with no teeth
const STEP_DEG = 2;                // points are added along a line so none are further apart than this
const FADE_MYR = 1.5;              // one stretch's lines give way to the next over this long either side

// Tenths of a degree, the first point whole and then steps, back to [longitude, latitude] pairs.
export function unpackLine(numbers, unit) {
  let lon = numbers[0];
  let lat = numbers[1];
  const out = [[lon * unit, lat * unit]];
  for (let i = 2; i < numbers.length; i += 2) {
    lon = ((lon + numbers[i] + 1800) % 3600 + 3600) % 3600 - 1800;
    lat += numbers[i + 1];
    out.push([lon * unit, lat * unit]);
  }
  return out;
}

// Unit vectors along a line, with points added on the great circle between two that are far apart:
// the overlay joins points with straight strokes, which only pass for arcs when the points are close.
function along(lonlat) {
  const pts = lonlat.map(([lon, lat]) => lonLatToVec(lon, lat));
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1];
    const b = pts[i];
    const angle = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    const pieces = Math.max(1, Math.ceil(angle / (STEP_DEG * Math.PI / 180)));
    for (let k = 1; k <= pieces; k += 1) {
      const t = k / pieces;
      const s = Math.sin(angle) || 1;
      const wa = pieces === 1 ? 0 : Math.sin((1 - t) * angle) / s;
      const wb = pieces === 1 ? 1 : Math.sin(t * angle) / s;
      out.push([wa * a[0] + wb * b[0], wa * a[1] + wb * b[1], wa * a[2] + wb * b[2]]);
    }
  }
  return out;
}

// json: the bundle's future-lines.json. Returns, per scenario key, { ends, lines }, each line as
// { kind, from, to, points }: the overlay's kind, the million years ahead it stands from and until,
// and unit vectors along it.
export function loadFutureLines(json) {
  const out = {};
  for (const [key, lines] of Object.entries(json.scenarios)) {
    const read = lines.map(([kind, from, to, numbers]) => ({
      kind: json.kinds[kind] === 'ridge' ? RIDGE : TRENCH_NO_SIDE, from, to, points: along(unpackLine(numbers, json.unit_degrees)),
    }));
    out[key] = { ends: Math.max(...read.map((l) => l.to)), lines: read };
  }
  return out;
}

// The lines to draw `ahead` million years on in a scenario, each with how strongly: full within its
// stretch, fading over FADE_MYR at either end unless that end is today or the scenario's own end.
export function linesAhead(lines, key, ahead) {
  const scenario = lines[key];
  if (!scenario) return [];
  const out = [];
  for (const line of scenario.lines) {
    const rise = line.from <= 0 ? 1 : (ahead - (line.from - FADE_MYR)) / (2 * FADE_MYR);
    const fall = line.to >= scenario.ends ? 1 : ((line.to + FADE_MYR) - ahead) / (2 * FADE_MYR);
    const alpha = Math.max(0, Math.min(1, rise, fall));
    if (alpha > 0) out.push({ kind: line.kind, points: line.points, alpha });
  }
  return out;
}
