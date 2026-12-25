// The page address keeps the view: the time, the future scenario if the time is ahead of today,
// and the pin with the plate it rides.
//
// The plate is kept because a pin dropped by a tap in the past may sit on crust that lies under
// another plate's outline today; the coordinates alone would not say which of the two it was.
// A pin placed by device location is never written to the address.

import { SPAN, snapAge } from './time.js';
import { aheadLimit, scenarioNamed } from './scenarios.js';

export function encodeLink({ age, pin, scenario = null }) {
  const parts = [];
  const t = snapAge(age);
  if (t !== 0) parts.push(`t=${t}`);
  if (t < 0 && scenarioNamed(scenario)) parts.push(`s=${scenario}`);
  if (pin && !pin.personal) {
    parts.push(`p=${pin.lat.toFixed(3)},${pin.lon.toFixed(3)}`, `c=${pin.plateId}`);
    // a pin known only by its coordinates carries no name: the coordinates are already in the link
    if (pin.name && pin.subject !== 'this spot') parts.push(`n=${encodeURIComponent(pin.name)}`);
  }
  return parts.length ? `#${parts.join('&')}` : '';
}

// Returns { age, scenario, pin } where age is a number or null (negative for a time ahead), scenario
// is a scenario's key or null, and pin is null or
// { lat, lon, name (may be empty), plateId (a number or null) }. Anything malformed is dropped.
export function decodeLink(hash) {
  const q = new URLSearchParams(String(hash).replace(/^#/, ''));
  const t = Number(q.get('t'));
  const scenario = scenarioNamed(q.get('s'))?.key ?? null;
  // a time ahead goes no further than the fork without a scenario, or than the scenario runs
  const age = q.has('t') && Number.isFinite(t) && t !== 0 ? Math.max(-aheadLimit(scenario), Math.min(SPAN, t)) : null;
  const p = (q.get('p') ?? '').split(',').map(Number);
  let pin = null;
  if (p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180) {
    const c = Number(q.get('c'));
    pin = { lat: p[0], lon: p[1], name: (q.get('n') ?? '').slice(0, 60), plateId: q.has('c') && Number.isInteger(c) && c >= 0 ? c : null };
  }
  return { age, scenario: age !== null && age < 0 ? scenario : null, pin };
}
