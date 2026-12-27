// The page address keeps the view: the time, the future scenario if the time is ahead of today,
// the pin with the plate it rides, and which way the globe is turned.
//
// The plate is kept because a pin dropped by a tap in the past may sit on crust that lies under
// another plate's outline today; the coordinates alone would not say which of the two it was.
// A pin placed by device location is never written to the address. Neither is the way the globe is
// turned while that could give the location away: the page decides that, and passes no view then.

import { SPAN, snapAge } from './time.js';
import { aheadLimit, scenarioNamed } from './scenarios.js';

const MAX_LAT = 85;          // as far as the globe tilts
const MAX_ZOOM = 4;
const turn = (lon) => ((((lon + 180) % 360) + 360) % 360) - 180;

// view: { lon, lat, zoom }, or null to leave it out. home: the view the page opens with; a link that
// says nothing else does not spell that view out.
export function encodeLink({ age, pin, scenario = null, view = null, home = null }) {
  const parts = [];
  const t = snapAge(age);
  if (t !== 0) parts.push(`t=${t}`);
  if (t < 0 && scenarioNamed(scenario)) parts.push(`s=${scenario}`);
  if (pin && !pin.personal) {
    parts.push(`p=${pin.lat.toFixed(3)},${pin.lon.toFixed(3)}`, `c=${pin.plateId}`);
    // a pin known only by its coordinates carries no name: the coordinates are already in the link
    if (pin.name && pin.subject !== 'this spot') parts.push(`n=${encodeURIComponent(pin.name)}`);
  }
  if (view) {
    // whole degrees are plenty for which way a globe faces
    const at = [Math.round(turn(view.lon)), Math.round(Math.max(-MAX_LAT, Math.min(MAX_LAT, view.lat)))].map((n) => n + 0);      // + 0: no minus zero
    const zoom = Math.round(Math.max(1, Math.min(MAX_ZOOM, view.zoom ?? 1)) * 10) / 10;
    const same = home && at[0] === Math.round(turn(home.lon)) && at[1] === Math.round(home.lat) && zoom === (home.zoom ?? 1);
    if (parts.length || !same) parts.push(`v=${at.join(',')}${zoom > 1 ? `,${zoom}` : ''}`);
  }
  return parts.length ? `#${parts.join('&')}` : '';
}

// The link Share hands over, for a page at `href` whose view encodeLink wrote as `hash`. It is the one
// address that carries the view before the # sign, at /at?…, where the host can read it: that is what
// lets an app the link is pasted into show a preview of that place and time (host/preview.js). The page
// that opens from it moves the view back behind the # sign (arrive.js). A view that says nothing is the
// site's plain address.
export function shareAddress(href, hash) {
  const state = String(hash).replace(/^#/, '');
  return new URL(state ? `/at?${state}` : '/', href).href;
}

// Returns { age, scenario, pin, view } where age is a number or null (negative for a time ahead),
// scenario is a scenario's key or null, pin is null or
// { lat, lon, name (may be empty), plateId (a number or null) }, and view is null or { lon, lat, zoom }.
// Anything malformed is dropped.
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
  const v = (q.get('v') ?? '').split(',').map(Number);
  let view = null;
  if ((v.length === 2 || v.length === 3) && q.get('v').trim() !== '' && v.every(Number.isFinite) && Math.abs(v[0]) <= 180 && Math.abs(v[1]) <= MAX_LAT) {
    view = { lon: v[0], lat: v[1], zoom: Math.max(1, Math.min(MAX_ZOOM, v[2] ?? 1)) };
  }
  return { age, scenario: age !== null && age < 0 ? scenario : null, pin, view };
}
