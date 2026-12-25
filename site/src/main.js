// Drifting Plates, Phase 1: the globe, time, and one place followed through it.

import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/instrument-sans/index.css';
import './styles.css';

import { Globe, webglAvailable } from './globe/renderer.js';
import { Controls } from './globe/controls.js';
import { Overlay } from './globe/overlay.js';
import { Paleo, layersAt } from './globe/paleo.js';
import { loadOutlines } from './globe/outlines.js';
import { loadPlates, outlinesAt, streaksAt, stretchesAt } from './globe/plates.js';
import { PlateMap } from './globe/platemap.js';
import { fillRotations, loadMotion, lonLatToVec, vecToLonLat } from './geo/rotate.js';
import { findCrust, loadMesh } from './geo/mesh.js';
import { CERTAINTY, PERIODS, SPAN, ageToX, ageWords, letteringOn, periodAt, periodAtX, periodSpan, snapAge, xToAge } from './time.js';
import { coordinateName, readout } from './readout.js';
import { PERIOD_NOTES } from './period-notes.js';
import { Places, placeLabel } from './places.js';
import { NONE, SEA_WORDS, Sea, readingAt, seaSummary, spans } from './sea.js';
import { crustToday, makePin, pinPosition } from './pin.js';
import { decodeLink, encodeLink } from './link.js';

const DATA = new URL('data/v1/', document.baseURI).href;
const FIRST_STOP = 250;        // the first run rests here, at Pangaea
const FIRST_RUN_SECONDS = 8;
const PLAY_RATE = FIRST_STOP / FIRST_RUN_SECONDS;      // million years per second
// Playback speeds, in million years per second. Normal is the pace of the first run.
const SPEEDS = [{ name: 'slow', rate: 8 }, { name: 'normal', rate: PLAY_RATE }, { name: 'fast', rate: 125 }];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const $ = (id) => document.getElementById(id);
const app = $('app');
const el = {
  when: $('when'), period: $('period'), stage: $('stage'), shadow: $('shadow'), toast: $('toast'),
  pick: $('pick'), pinned: $('pinned'), form: $('place-form'), input: $('place'), matches: $('matches'),
  pinName: $('pin-name'), pinWhere: $('pin-where'), speed: $('speed'), outlines: $('outlines'), latitude: $('latitude'), plates: $('plates'), platesLegend: $('plates-legend'),
  formNote: $('form-note'), main: $('readout-main'), note: $('readout-note'), status: $('status'),
  track: $('track'), periods: $('periods'), sure: $('sure'), handle: $('handle'), periodChip: $('period-chip'),
  whenPeriod: $('when-period'), periodButton: $('period-button'), periodNote: $('period-note-text'), periodMore: $('period-note-more'),
  tag: $('period-tag'), tagChip: $('period-tag-chip'), tagName: $('period-tag-name'), tagSpan: $('period-tag-span'),
  tagSea: $('period-tag-sea'), sea: $('sea'), seaLegend: $('sea-legend'),
  playPast: $('play-past'), playToday: $('play-today'), credit: $('credit'),
  sources: $('sources'), sourceList: $('source-list'), loadingWords: $('loading-words'),
};

const state = {
  age: 0,              // shown age, million years before today
  target: 0,           // the age the timeline was last set to; the shown age eases toward it
  playing: 0,          // +1 back in time, -1 toward today, 0 stopped
  rate: PLAY_RATE,
  speed: 1,            // which of SPEEDS the play buttons use
  outlines: true,      // whether today's coasts and borders are drawn over the globe
  latitude: true,      // whether the equator and the other latitude lines are drawn
  plates: false,       // whether the plates view is on
  ownPace: false,      // the current run set its own rate, such as the first run
  stopAt: null,        // where the current run ends
  pin: null,
  follow: false,       // the camera keeps the pin in view
  idle: true,          // the globe turns slowly until someone touches anything
  flight: null,        // a camera move in progress
};

let globe, overlay, controls, motion, mesh;
// The plates view's data arrives the first time the view is opened. shown: what was worked out for the age last drawn.
const plates = { data: null, map: null, loading: null, shown: { age: null, stretches: [], streaks: [] } };
const places = new Places(DATA);
const sea = new Sea(DATA);
const paleo = new Paleo(DATA, () => { globe?.setAge(state.age); requestFrame(); });
let frameRequested = false;
let lastTime = 0;
let drawnAge = -1;
let slowFrames = 0;
let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
let placeChoice = 0;        // goes up whenever a place is chosen or cleared, so a slow answer can tell it is out of date

// A handle for automated checks and for poking at the site from the browser console.
window.driftingPlates = { state, get globe() { return globe; }, get motion() { return motion; }, get mesh() { return mesh; } };

start();

async function start() {
  buildTimeline();
  if (!webglAvailable()) return unsupported();
  try {
    const get = (name, kind) => fetch(DATA + name).then((r) => {
      if (!r.ok) throw new Error(`${name}: ${r.status}`);
      return r[kind]();
    });
    globe = new Globe($('globe'));
    const pictures = globe.loadPictures(`${DATA}relief.webp`, `${DATA}water.webp`);
    const [meshMeta, meshBytes, motionMeta, motionBytes, manifest] = await Promise.all([
      get('mesh.json', 'json'), get('mesh.bin', 'arrayBuffer'), get('motion.json', 'json'), get('motion.bin', 'arrayBuffer'),
      get('manifest.json', 'json'), pictures,
    ]);
    motion = loadMotion(motionMeta, motionBytes);
    mesh = loadMesh(meshMeta, meshBytes);
    globe.setMesh(mesh);
    buildSources(manifest.sources);
  } catch (error) {
    console.error(error);
    el.loadingWords.textContent = 'The plates did not load. Check the connection and reload the page.';
    document.querySelector('.ridge').style.animation = 'none';
    return;
  }
  overlay = new Overlay($('overlay'), globe);
  controls = new Controls($('overlay'), globe.view, () => globe.size.radius, {
    change: requestFrame,
    grab: () => {
      // Taking hold of the globe ends a camera move, but not the run that was to follow it.
      touched();
      const flight = state.flight;
      state.flight = null;
      flight?.then?.();
      state.follow = false;
    },
    tap: onTap,
  });
  bindUi();
  new ResizeObserver(resize).observe(el.stage);
  resize();
  app.dataset.state = 'ready';
  restoreFromLink();
  setAgeUi(state.age);
  requestFrame();
  // The place list is not needed for the first picture; fetch it once that is up. The time limit
  // matters on a slow device, where drawing the globe can leave no idle moment at all.
  const whenIdle = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 300);
  whenIdle(() => places.load().then(fillContext).catch(() => {}));
  // Nor are today's outlines, which only help once the globe has left today.
  whenIdle(() => loadOutlines(DATA).then((outlines) => { globe.setOutlines(outlines, state.outlines); requestFrame(); })
    .catch((error) => console.warn("Today's outlines did not load.", error)));
  // Nor are the ancient shorelines: until they arrive the globe carries today's surface back.
  globe.setPaleo(paleo);
  whenIdle(() => paleo.load(() => layersAt(paleo.meta.ages, state.age).lower).catch((error) => console.warn('The ancient maps did not load.', error)));
}

// No blank screens: a device that cannot draw the globe gets a still picture of it and a plain reason.
function unsupported() {
  app.dataset.state = 'unsupported';
  const still = new Image();
  still.className = 'still';
  still.src = new URL('still.webp', document.baseURI).href;
  still.alt = 'The globe as it is today: a relief model of the Americas with the Atlantic and Pacific sea floors showing through clear water.';
  el.stage.append(still);
  el.pick.innerHTML = '<h2>This device cannot draw the globe</h2><p class="lede">Drifting Plates needs WebGL 2, which this browser does not offer. A current version of Safari, Chrome, Firefox or Edge will show it.</p>';
}

// The plates view's data: boundary lines, the stretches of them in force at each age, and rotations for
// ridges and for plates that have since sunk. Fetched once, when the view is first opened.
function loadPlatesData() {
  const get = (name, kind) => fetch(DATA + name).then((r) => {
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return r[kind]();
  });
  plates.loading ??= Promise.all([get('plates.json', 'json'), get('plates.bin', 'arrayBuffer')]).then(([meta, bytes]) => {
    plates.data = loadPlates(meta, bytes, motion);
    plates.map = new PlateMap();
  }).catch((error) => {
    plates.loading = null;
    throw error;
  });
  return plates.loading;
}

// ---------- frame loop ----------

function requestFrame() {
  if (!frameRequested) {
    frameRequested = true;
    requestAnimationFrame(frame);
  }
}

let timeWasMoving = false;
let zoomedIn = false;

function frame(time) {
  frameRequested = false;
  const dt = Math.min(0.25, lastTime ? (time - lastTime) / 1000 : 0.016);     // on a slow device time keeps its pace and the picture steps
  lastTime = time;
  let moving = false;

  if (state.playing) {
    let next = state.target + state.playing * state.rate * dt;
    const end = state.stopAt ?? (state.playing > 0 ? SPAN : 0);
    if ((state.playing > 0 && next >= end) || (state.playing < 0 && next <= end)) {
      next = end;
      state.target = next;
      state.age = next;
      stopPlaying(true);
    } else {
      state.target = next;
      state.age = next;
      moving = true;
    }
  } else if (Math.abs(state.target - state.age) > 0.004) {
    state.age += (state.target - state.age) * (1 - Math.exp(-dt / 0.085));     // time has a little weight
    moving = true;
  } else {
    state.age = state.target;
  }

  // the period's note steps back while time itself is moving, and returns when it rests
  const timeMoving = state.playing !== 0 || state.age !== state.target;
  if (timeMoving !== timeWasMoving) {
    timeWasMoving = timeMoving;
    el.whenPeriod.classList.toggle('moving', timeMoving);
  }

  if (controls.step(dt)) moving = true;
  if (state.idle && !reducedMotion.matches) {
    globe.view.lon = ((globe.view.lon + 2.4 * dt + 540) % 360) - 180;
    moving = true;
  }
  if (state.flight && stepFlight(dt)) moving = true;

  if (state.age !== drawnAge) {
    fillRotations(motion, state.age, globe.rotations);
    globe.setAge(state.age);
    setAgeUi(state.age);
  }
  if (globe.easeMaps(reducedMotion.matches ? 1 : dt)) moving = true;
  if (globe.easePlates(reducedMotion.matches ? 1 : dt)) moving = true;
  const platesStrength = plates.data ? globe.uniforms.uPlates.value : 0;
  if (plates.data && (state.plates || platesStrength > 0) && plates.shown.age !== state.age) {
    const at = Math.max(0, state.age);
    const stretches = stretchesAt(plates.data, at);
    const outlines = outlinesAt(plates.data, stretches);
    plates.map.draw(outlines);
    plates.shown = { age: state.age, stretches, streaks: streaksAt(plates.data, outlines, at, { inside: (i, v) => plates.map.plateAt(v) === i }) };
  }
  const now = pinNow();
  if (state.follow && now && !state.flight) {
    const [lon, lat] = vecToLonLat(now);
    if (easeView(lon, Math.max(-70, Math.min(70, lat * 0.85)), dt, 0.4)) moving = true;
  }
  if ((globe.view.zoom > 1.001) !== zoomedIn) {
    zoomedIn = !zoomedIn;
    el.stage.classList.toggle('zoomed', zoomedIn);        // the marks over the globe fade at the edge only while zoomed in
  }
  globe.place();
  globe.render();
  overlay.draw(state.pin, state.age, now, platesStrength > 0 ? { ...plates.shown, strength: platesStrength } : null);
  if (state.age !== drawnAge) {
    drawnAge = state.age;
    setReadout(now);
  }

  // If frames run slow while things move, draw at a lower resolution once, and stay there.
  if (moving && dt > 0.04 && pixelRatio > 1 && (slowFrames += 1) > 20) {
    pixelRatio = 1;
    resize();
  }
  if (moving) requestFrame();
  else {
    lastTime = 0;
    saveLink();
  }
}

function resize() {
  const r = el.stage.getBoundingClientRect();
  if (r.width < 2 || r.height < 2 || !globe) return;
  globe.resize(r.width, r.height, pixelRatio);
  overlay?.resize(r.width, r.height, pixelRatio);
  layoutBackdrop();
  requestFrame();
}

// The table's far edge sits behind the globe, and the globe casts a soft shadow on the table.
function layoutBackdrop() {
  const r = el.stage.getBoundingClientRect();
  const radius = globe.size.radius;
  const cy = r.height / 2;
  document.documentElement.style.setProperty('--horizon', `${Math.round(r.top + cy + radius * 0.2)}px`);
  // how wide the fade at the stage's edges is: a little less than the room the resting globe leaves there
  el.stage.style.setProperty('--fade', `${Math.round(Math.max(8, Math.min(30, Math.min(r.width, r.height) * 0.045)))}px`);
  const w = Math.min(radius * 1.5, r.width);
  Object.assign(el.shadow.style, { width: `${w}px`, height: `${radius * 0.22}px`, left: `${r.width / 2 - w / 2}px`, top: `${Math.min(r.height - radius * 0.14, cy + radius * 0.9)}px` });
}

// ---------- time ----------

function buildTimeline() {
  el.periods.innerHTML = PERIODS.map((p) => `<i style="flex:${p.weight} 0 0;background:${p.color};color:${letteringOn(p.color)}"><span>${p.name}</span></i>`).join('');
  el.sure.innerHTML = CERTAINTY.map((c) => {
    const left = ageToX(c.to) * 100;
    const right = ageToX(c.from) * 100;
    return `<i class="${c.line}" style="left:${left.toFixed(2)}%;width:${(right - left - 0.8).toFixed(2)}%"></i>`;
  }).join('');
  el.handle.style.left = '100%';
  new ResizeObserver(fitNames).observe(el.track);
  document.fonts?.ready.then(fitNames);
}

// The periods' names are written in the bar only where all of them fit but the Quaternary's, whose
// stretch is too short for any name: a bar with two or three names on it would read as a mistake.
// A narrower bar gets slightly smaller lettering before it gets none.
function fitNames() {
  const items = [...el.periods.children];
  let fits = [];
  let named = false;
  for (const [size, room] of [[11, 8], [10, 6]]) {
    el.periods.style.setProperty('--name-size', `${size}px`);
    fits = items.map((i) => i.firstElementChild.offsetWidth + room <= i.clientWidth);
    named = fits.filter(Boolean).length >= items.length - 1;
    if (named) break;
  }
  el.periods.classList.toggle('named', named);
  items.forEach((i, k) => i.classList.toggle('fits', named && fits[k]));
}

function setAgeUi(age) {
  const shown = snapAge(age);
  const words = ageWords(shown);
  if (el.when.textContent !== words) el.when.textContent = words;
  const { name: period, color } = periodAt(shown);
  if (el.period.textContent !== period || !el.periodNote.textContent) {
    el.period.textContent = period;
    el.periodChip.style.background = color;
    const { note, more } = PERIOD_NOTES[period];
    el.periodNote.textContent = note;
    el.periodMore.textContent = more[0];
    el.periodMore.href = more[1];
  }
  el.handle.style.left = `${(ageToX(age) * 100).toFixed(3)}%`;
  el.track.setAttribute('aria-valuenow', String(-Math.round(shown)));
  el.track.setAttribute('aria-valuetext', `${words}, ${period}`);
}

function setTarget(age) {
  state.target = Math.max(0, Math.min(SPAN, age));
  requestFrame();
}

// A camera move that is under way, and whatever was to follow it, such as the first run.
function cancelFlight() {
  state.flight = null;
}

function play(direction, { stopAt = null, rate = null } = {}) {
  touched();
  cancelFlight();
  if (direction > 0 && state.target >= SPAN) return;
  if (direction < 0 && state.target <= 0) return;
  state.playing = direction;
  state.stopAt = stopAt;
  state.ownPace = rate !== null;
  state.rate = rate ?? SPEEDS[state.speed].rate;
  if (state.pin) state.follow = true;
  if (reducedMotion.matches && stopAt !== null) {        // no long animations: go straight there
    state.target = stopAt;
    state.age = stopAt;
    stopPlaying(true);
  }
  setPlayButtons();
  requestFrame();
}

function stopPlaying(arrived = false) {
  state.playing = 0;
  state.stopAt = null;
  state.target = snapAge(state.target);
  if (!arrived) state.age = state.target;
  setPlayButtons();
  announce();
  requestFrame();
}

function setPlayButtons() {
  el.playPast.setAttribute('aria-pressed', String(state.playing > 0));
  el.playToday.setAttribute('aria-pressed', String(state.playing < 0));
  el.playPast.setAttribute('aria-label', state.playing > 0 ? 'Pause' : 'Play back in time');
  el.playToday.setAttribute('aria-label', state.playing < 0 ? 'Pause' : 'Play toward today');
}

// ---------- the pin ----------

function pinNow() {
  return state.pin ? pinPosition(motion, state.pin, state.age) : null;
}

// Drop a pin on a piece of crust: what findCrust returned for a tap, or crustToday for a place
// picked by name. Returns false when there is no crust to pin.
function dropPin(crust, name, { run = true, personal = false, subject, context = '' } = {}) {
  if (!crust) return false;
  placeChoice += 1;
  state.pin = makePin(motion, crust, { name, subject, personal });
  state.pin.context = context;          // the state or country, shown beside the name
  const { lon, lat } = state.pin;
  el.pick.hidden = true;
  el.pinned.hidden = false;
  el.pinName.textContent = name;
  el.pinWhere.textContent = context;
  if (!context) fillContext();
  el.formNote.textContent = '';
  attachSea();
  touched();
  drawnAge = -1;
  if (run && state.age < 0.5) {
    const stop = Math.min(FIRST_STOP, Math.floor(state.pin.until));
    flyTo(lon, lat * 0.85, () => {
      if (stop >= 1) play(1, { stopAt: stop, rate: Math.max(4, stop / FIRST_RUN_SECONDS) });
    });
  } else {
    state.follow = true;
  }
  requestFrame();
  return true;
}

const pinToday = (lon, lat, name, options, plateId = null) => dropPin(crustToday(mesh, motion, lonLatToVec(lon, lat), plateId), name, options);

function clearPin() {
  placeChoice += 1;
  cancelFlight();
  if (state.playing) stopPlaying();
  state.pin = null;
  state.follow = false;
  attachSea();
  el.pinned.hidden = true;
  el.pick.hidden = false;
  el.input.value = '';
  showMatches([]);
  drawnAge = -1;
  requestFrame();
  el.input.focus({ preventScroll: true });
}

function setReadout(now) {
  if (!state.pin) return;
  const lat = now ? vecToLonLat(now)[1] : null;
  const r = readout(state.pin, snapAge(state.age), lat, seaFor(state.pin, snapAge(state.age)));
  if (el.main.textContent !== r.main) el.main.textContent = r.main;
  if (el.note.textContent !== r.note) el.note.textContent = r.note;
  $('go-back').hidden = state.age >= Math.min(state.pin.until, SPAN) - 0.5;
  $('go-today').hidden = state.age < 0.5;
}

// Screen readers hear the result when time comes to rest, not every step along the way.
// The sentence is worked out for the time that was set, not read off the card: the card is only
// brought up to date on the next frame, and would still describe the time before.
function announce() {
  const age = snapAge(state.target);
  const words = `${ageWords(age)}, ${periodAt(age).name}.`;
  if (!state.pin) {
    el.status.textContent = words;
    return;
  }
  const there = pinPosition(motion, state.pin, age);
  el.status.textContent = `${words} ${readout(state.pin, age, there ? vecToLonLat(there)[1] : null, seaFor(state.pin, age)).main}`;
}

// ---------- the pin's history of land and sea ----------

// What the readout needs from the sea history at an age, or null while it is not loaded.
function seaFor(pin, age) {
  if (!pin.sea) return null;
  return { then: readingAt(pin.sea, sea.meta.ages, age), summary: pin.seaSummary };
}

// Looks up the pin's history, fetching the grid first if this is the first pin, and draws its strip.
function attachSea() {
  const pin = state.pin;
  el.track.classList.toggle('has-pin', Boolean(pin));
  if (!pin) return drawSea();
  const read = () => {
    pin.sea = sea.history(pin.lat, pin.lon);
    pin.seaSummary = seaSummary(pin.sea, sea.meta.ages);
  };
  if (sea.ready) read();
  else {
    sea.load().then(() => {
      if (state.pin !== pin) return;             // the pin was changed while the grid was on its way
      read();
      drawSea();
      setReadout(pinNow());
    }).catch(() => {});                          // without the grid the site works as before, with no strip
  }
  drawSea();
}

// The strip under the timeline: one band per stretch of the same reading, from the oldest map to today.
function drawSea() {
  const pin = state.pin;
  const reads = pin?.sea;
  el.sea.hidden = !reads;
  el.seaLegend.hidden = !reads;
  if (!reads) return;
  // the key lists only what this place has been
  for (const item of el.seaLegend.children) item.hidden = !reads.includes(Number(item.dataset.code));
  const { ages } = sea.meta;
  const left = ageToX(ages[ages.length - 1]);
  el.sea.style.left = `${(left * 100).toFixed(2)}%`;
  el.sea.style.right = '0';
  const kind = ['sea-none', 'sea-land', 'sea-shore', 'sea-shallow', 'sea-deep', 'sea-ice'];
  const within = (age) => ((ageToX(age) - left) / (1 - left)) * 100;
  el.sea.innerHTML = spans(reads, ages).map((p) => {
    const x0 = within(p.to);
    return `<i class="${kind[p.code]}" style="left:${x0.toFixed(2)}%;width:${(within(p.from) - x0).toFixed(2)}%"></i>`;
  }).join('');
}

function onTap(x, y) {
  touched();
  const world = globe.fromScreen(x, y);
  if (!world) return;
  const hit = findCrust(mesh, globe.rotations, state.age, world);
  if (!hit) {
    toast('That sea floor has since sunk into the mantle. Tap ground that still exists today.');
    return;
  }
  if (hit.since > 0) {
    toast('That piece of crust is gone today. Tap ground that still exists.');
    return;
  }
  const [lon, lat] = vecToLonLat(hit.present);
  const near = places.rows.length ? places.nearest(lat, lon) : null;
  const [name, options] = spotName(near, lat, lon, { run: state.age < 0.5 });
  dropPin(hit, name, options);       // the crust that was tapped, not a second lookup at today's positions
}

// A tag for a pin that was not picked by name, how a sentence should refer to it, and the state
// or country of the place it is named after.
function spotName(near, lat, lon, options = {}) {
  if (!near) return [coordinateName(lat, lon), { ...options, subject: 'this spot' }];
  const context = placeLabel(near.place);
  if (near.km < 12) return [near.place.name, { ...options, context }];
  return [`Near ${near.place.name}`, { ...options, context, subject: `this spot near ${near.place.name}` }];
}

// A pin restored from a link has no state or country yet. Once the place list is in, take it from
// the place the pin is named after. A pin named only by its coordinates gets none: the nearest
// town can be across a border, and its state would then be a wrong claim about the spot.
function fillContext() {
  const pin = state.pin;
  if (!pin || pin.context || !pin.name || !places.rows.length) return;
  const named = pin.name.replace(/^Near /, '');
  const near = places.nearest(pin.lat, pin.lon, 80, (r) => r.name === named);
  if (!near) return;
  pin.context = placeLabel(near.place);
  el.pinWhere.textContent = pin.context;
}

// ---------- camera ----------

function touched() {
  state.idle = false;
}

function easeView(lon, lat, dt, seconds) {
  const v = globe.view;
  const dLon = ((lon - v.lon + 540) % 360) - 180;
  const dLat = lat - v.lat;
  if (Math.abs(dLon) < 0.02 && Math.abs(dLat) < 0.02) return false;
  const k = reducedMotion.matches ? 1 : 1 - Math.exp(-dt / seconds);
  v.lon = ((v.lon + dLon * k + 540) % 360) - 180;
  v.lat = Math.max(-85, Math.min(85, v.lat + dLat * k));
  return true;
}

function flyTo(lon, lat, then) {
  controls.stop();
  state.flight = { lon, lat, then, left: reducedMotion.matches ? 0 : 0.9 };
  requestFrame();
}

function stepFlight(dt) {
  const f = state.flight;
  f.left -= dt;
  const moving = easeView(f.lon, f.lat, dt, 0.22);
  if (f.left <= 0 || !moving) {
    if (reducedMotion.matches) Object.assign(globe.view, { lon: f.lon, lat: f.lat });
    state.flight = null;
    state.follow = Boolean(state.pin);
    f.then?.();
    return false;
  }
  return true;
}

// ---------- controls outside the globe ----------

function bindUi() {
  // The timeline: drag or tap to set the time, arrow keys to step.
  let dragging = false;
  const fromPointer = (e) => {
    const r = el.track.getBoundingClientRect();
    return snapAge(xToAge((e.clientX - r.left) / r.width));
  };
  // A tag names the period under a mouse pointer, or under a finger while it is down. It stands
  // clear of a fingertip, and stays on the screen at either end of the timeline.
  let tagTimer = 0;
  const showTag = (e) => {
    clearTimeout(tagTimer);
    const r = el.track.getBoundingClientRect();
    const x = Math.max(0, Math.min(r.width, e.clientX - r.left));
    const p = periodAtX(x / r.width);
    if (el.tagName.textContent !== p.name) {
      el.tagName.textContent = p.name;
      el.tagSpan.textContent = periodSpan(p);
      el.tagChip.style.background = p.color;
    }
    // with a pin placed, the tag also says what that place was at the time under the pointer
    const reads = state.pin?.sea;
    const then = reads ? readingAt(reads, sea.meta.ages, xToAge(x / r.width)) : null;
    el.tagSea.hidden = !reads;
    if (reads) {
      el.tagSea.textContent = then === null ? 'The sea maps do not reach this far back'
        : then === NONE ? `${state.pin.name}: no record` : `${state.pin.name}: ${SEA_WORDS[then]}`;
    }
    el.tag.hidden = false;
    el.tag.classList.toggle('lifted', e.pointerType !== 'mouse');
    const half = el.tag.offsetWidth / 2;
    const least = half + 8 - r.left;
    const most = r.width + (document.documentElement.clientWidth - r.right) - half - 8;
    el.tag.style.left = `${Math.max(least, Math.min(most, x))}px`;
  };
  const hideTag = (after = 0) => {
    clearTimeout(tagTimer);
    if (after) tagTimer = setTimeout(() => { el.tag.hidden = true; }, after);
    else el.tag.hidden = true;
  };
  el.track.addEventListener('pointerdown', (e) => {
    dragging = true;
    el.track.setPointerCapture(e.pointerId);
    touched();
    cancelFlight();                 // setting the time by hand calls off a first run that has not begun
    if (state.playing) stopPlaying();
    if (state.pin) state.follow = true;
    setTarget(fromPointer(e));
    showTag(e);
  });
  el.track.addEventListener('pointermove', (e) => {
    if (dragging) setTarget(fromPointer(e));
    if (dragging || e.pointerType === 'mouse') showTag(e);
  });
  const release = (e) => {
    if (!dragging) return;
    dragging = false;
    announce();
    const r = el.track.getBoundingClientRect();
    const over = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (e.pointerType !== 'mouse') hideTag(900);        // long enough to read once the finger is out of the way
    else if (!over) hideTag();
  };
  el.track.addEventListener('pointerup', release);
  el.track.addEventListener('pointercancel', release);
  // a finger lifting also counts as leaving; its tag is already set to linger
  el.track.addEventListener('pointerleave', (e) => { if (!dragging && e.pointerType === 'mouse') hideTag(); });

  // The period's name opens and closes its note. On a screen with room the note is always shown,
  // and the name is plain text.
  const roomy = window.matchMedia('(min-width: 860px) and (min-height: 760px)');
  const setNoteOpen = (open) => {
    el.whenPeriod.classList.toggle('open', open);
    el.periodButton.setAttribute('aria-expanded', String(open));
  };
  const fitNote = () => {
    setNoteOpen(false);
    el.periodButton.disabled = roomy.matches;
    if (roomy.matches) el.periodButton.removeAttribute('aria-expanded');
  };
  roomy.addEventListener('change', fitNote);
  fitNote();
  el.periodButton.addEventListener('click', () => setNoteOpen(!el.whenPeriod.classList.contains('open')));
  document.addEventListener('pointerdown', (e) => {
    if (el.whenPeriod.classList.contains('open') && !el.whenPeriod.contains(e.target)) setNoteOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !el.whenPeriod.classList.contains('open')) return;
    setNoteOpen(false);
    el.periodButton.focus();
  });

  const stepTime = (delta) => {
    touched();
    cancelFlight();
    if (state.playing) stopPlaying();
    if (state.pin) state.follow = true;
    const fine = state.target < 10 && Math.abs(delta) === 1 ? delta * 0.5 : delta;
    setTarget(snapAge(state.target + fine));
    announce();
  };
  const onKey = (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement && e.key === ' ' || el.sources.open) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const big = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowLeft') stepTime(big);
    else if (e.key === 'ArrowRight') stepTime(-big);
    else if (e.key === 'Home' && e.target === el.track) { stepTime(SPAN); }
    else if (e.key === 'End' && e.target === el.track) { stepTime(-SPAN); }
    else if (e.key === ' ') {
      if (state.playing) stopPlaying();
      else play(state.target <= 0 ? 1 : state.lastDirection ?? 1);
    } else return;
    e.preventDefault();
  };
  window.addEventListener('keydown', onKey);

  const toggle = (direction) => () => {
    if (state.playing === direction) stopPlaying();
    else {
      state.lastDirection = direction;
      play(direction);
    }
  };
  el.playPast.addEventListener('click', toggle(1));
  el.playToday.addEventListener('click', toggle(-1));

  $('go-back').addEventListener('click', () => play(1, { stopAt: Math.floor(Math.min(state.pin?.until ?? SPAN, SPAN)) }));
  $('go-today').addEventListener('click', () => play(-1, { stopAt: 0, rate: Math.max(PLAY_RATE, state.target / 2.5) }));
  $('change-place').addEventListener('click', clearPin);

  // Place search
  let active = -1;
  let current = [];
  const refresh = async () => {
    await places.load().catch(() => {});
    if (el.pick.hidden) return;                   // a place was picked while the list was loading
    current = places.search(el.input.value);
    active = -1;
    showMatches(current, (r) => choose(r));
  };
  // The smaller places arrive after the larger ones. If someone is mid-search then, search again.
  places.onMore = () => {
    fillContext();
    if (!el.pick.hidden && document.activeElement === el.input && el.input.value.trim().length >= 2) refresh();
  };

  // Today's coasts and borders over the globe: on until turned off.
  el.outlines.addEventListener('click', () => {
    state.outlines = !state.outlines;
    el.outlines.textContent = `Outlines: ${state.outlines ? 'on' : 'off'}`;
    el.outlines.setAttribute('aria-pressed', String(state.outlines));
    globe.setOutlines(null, state.outlines);
    requestFrame();
  });
  // The plates view: the terrain steps back, and plates, their boundaries and their motion show.
  el.plates.addEventListener('click', async () => {
    state.plates = !state.plates;
    if (state.plates && !plates.data) {
      el.plates.setAttribute('aria-busy', 'true');
      try {
        await loadPlatesData();
      } catch (error) {
        console.warn('The plates did not load.', error);
        state.plates = false;
        toast('The plates view did not load. Check the connection and try again.');
      }
      el.plates.removeAttribute('aria-busy');
    }
    el.plates.setAttribute('aria-pressed', String(state.plates));
    el.platesLegend.hidden = !state.plates;
    globe.setPlates(plates.map?.texture ?? null, state.plates);
    resize();
  });
  // The latitude lines: on until turned off, for anyone who wants the globe bare.
  el.latitude.addEventListener('click', () => {
    state.latitude = !state.latitude;
    el.latitude.textContent = `Latitude lines: ${state.latitude ? 'on' : 'off'}`;
    el.latitude.setAttribute('aria-pressed', String(state.latitude));
    globe.setLatitude(state.latitude);
    requestFrame();
  });
  // Playback speed: one button that steps through slow, normal and fast.
  el.speed.addEventListener('click', () => {
    state.speed = (state.speed + 1) % SPEEDS.length;
    el.speed.textContent = `Speed: ${SPEEDS[state.speed].name}`;
    if (state.playing && !state.ownPace) state.rate = SPEEDS[state.speed].rate;
  });
  const choose = (r) => {
    el.input.value = r.name;
    showMatches([]);
    el.input.blur();
    pinToday(r.lon, r.lat, r.name, { context: placeLabel(r) });
  };
  el.input.addEventListener('focus', () => { touched(); places.load().catch(() => {}); });
  el.input.addEventListener('input', refresh);
  el.input.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (!current.length) return;
    e.preventDefault();
    active = (active + (e.key === 'ArrowDown' ? 1 : -1) + current.length) % current.length;
    [...el.matches.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
    el.input.setAttribute('aria-activedescendant', `match-${active}`);
  });
  el.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const typed = el.input.value;
    if (typed.trim().length < 2) {
      el.formNote.textContent = 'Type the name of a city or town.';
      return;
    }
    // Each wait below can outlast the visitor: they may type on, or pick a place another way.
    const asked = placeChoice;
    const stale = () => asked !== placeChoice || el.input.value !== typed;
    await places.load().catch(() => {});
    if (stale()) return;
    let pick = active >= 0 && current[active] ? current[active] : places.search(typed)[0];
    if (!pick && !places.complete) {              // the name may be among the smaller places still on their way
      el.formNote.textContent = 'Looking through the smaller towns.';
      await places.whenComplete();
      if (stale()) return;
      pick = places.search(typed)[0];
    }
    if (pick) choose(pick);
    else el.formNote.textContent = places.complete ? 'No place by that name is in the list. Try a larger town nearby, or tap the globe.' : 'The place list did not load. Check the connection, or tap the globe.';
  });

  $('locate').addEventListener('click', () => {
    if (!navigator.geolocation) {
      el.formNote.textContent = 'This browser cannot share a location. Type a place instead.';
      return;
    }
    el.formNote.textContent = '';
    const asked = placeChoice;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude, longitude } = pos.coords;
      await places.load().catch(() => {});
      if (asked !== placeChoice) return;          // the answer came after another place was picked: leave that pin alone
      const near = places.nearest(latitude, longitude, 60);
      // The location stays on this device: it is not put in the page address or sent anywhere.
      const [name, options] = spotName(near, latitude, longitude, { personal: true });
      pinToday(longitude, latitude, near ? name : 'Where you are', options);
    }, () => {
      if (asked === placeChoice) el.formNote.textContent = 'Location is off for this page. Type a place instead.';
    }, { maximumAge: 600000, timeout: 10000 });
  });

  $('open-sources').addEventListener('click', () => el.sources.showModal());
  $('close-sources').addEventListener('click', () => el.sources.close());
  el.sources.addEventListener('click', (e) => { if (e.target === el.sources) el.sources.close(); });
  reducedMotion.addEventListener?.('change', requestFrame);
}

function showMatches(list, onChoose) {
  el.matches.hidden = list.length === 0;
  el.input.setAttribute('aria-expanded', String(list.length > 0));
  el.input.removeAttribute('aria-activedescendant');
  el.matches.replaceChildren(...list.map((r, i) => {
    const li = document.createElement('li');
    li.id = `match-${i}`;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', 'false');
    const name = document.createElement('span');
    name.textContent = r.name;
    const where = document.createElement('span');
    where.textContent = r.via ?? placeLabel(r);
    li.append(name, where);
    li.addEventListener('pointerdown', (e) => { e.preventDefault(); onChoose(r); });
    return li;
  }));
}

let toastTimer = 0;
function toast(text) {
  el.toast.textContent = text;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.toast.hidden = true; }, 4200);
}

// ---------- sources ----------

function buildSources(sources) {
  const link = (s) => {
    const a = document.createElement('a');
    a.href = s.record;
    a.rel = 'noopener';
    a.textContent = s.short;
    return a;
  };
  const byKey = (key) => sources.find((s) => s.key === key);
  const more = document.createElement('span');
  more.className = 'credit-more';
  more.textContent = '. Shores are drawn from maps of each age back to 540 million years ago';
  el.credit.replaceChildren('Plate motion from ', link(byKey('motion')), '. Land, sea floor, sea and ice history from ', link(byKey('relief')), more, '.');
  el.sourceList.replaceChildren(...sources.map((s) => {
    const div = document.createElement('div');
    div.className = 'source';
    const version = s.version ? `, version ${s.version}` : '';
    const part = (tag, text, className) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text) node.textContent = text;
      return node;
    };
    const title = part('p');
    const a = part('a', s.title);
    a.href = s.record;
    a.rel = 'noopener';
    title.append(a);
    div.append(part('h3', s.label), title, part('p', `${s.authors.replace(/\.$/, '')}${version}. License: ${s.license}.`),
      part('p', s.processing, 'what'));
    return div;
  }));
}

// ---------- a link that restores the view ----------

function saveLink() {
  if (!motion) return;
  const hash = encodeLink({ age: state.target, pin: state.pin });
  if (hash === location.hash) return;
  try {
    history.replaceState(null, '', hash || location.pathname + location.search);
  } catch {
    // an embedding page may forbid changing the address; the view simply is not saved there
  }
}

function restoreFromLink() {
  const { age, pin } = decodeLink(location.hash);
  if (age !== null) {
    state.target = age;
    state.age = age;
    touched();
  }
  if (!pin) return;
  const name = pin.name || coordinateName(pin.lat, pin.lon);
  const subject = name.startsWith('Near ') ? `this spot near ${name.slice(5)}` : (pin.name ? undefined : 'this spot');
  if (pinToday(pin.lon, pin.lat, name, { run: false, subject }, pin.plateId)) {
    const [lon, lat] = vecToLonLat(pinNow() ?? state.pin.present);
    Object.assign(globe.view, { lon, lat: lat * 0.85 });
  }
}
