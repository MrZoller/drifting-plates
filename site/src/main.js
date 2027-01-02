// Drifting Plates, Phase 1: the globe, time, and one place followed through it.

import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/instrument-sans/index.css';
import './styles.css';

import './arrive.js';
import './counter.js';
import { DATA_DIR } from './data-dir.js';
import { Globe, webglAvailable } from './globe/renderer.js';
import { Controls } from './globe/controls.js';
import { Overlay } from './globe/overlay.js';
import { LESS_MOTION, motionWords, watchMotion } from './motion.js';
import { Paleo, layersAt } from './globe/paleo.js';
import { loadOutlines } from './globe/outlines.js';
import { loadPlates, outlinesAt, streaksAt, stretchesAt } from './globe/plates.js';
import { PlateMap } from './globe/platemap.js';
import { fillRotations, loadMotion, lonLatToVec, rotate, slerp, vecToLonLat } from './geo/rotate.js';
import { aheadRotation, blockAt, blockCaps, blockMasks, blockUnder, landInView, landView, loadFuture, scenarioOf, strokeGrains, turnsAhead } from './geo/future.js';
import { findCrust, loadMesh } from './geo/mesh.js';
import { CERTAINTY, FORK, FUTURE, PERIODS, SPAN, ageToTrack, ageToX, ageWords, letteringOn, oldestRest, periodAt, periodAtX, periodSpan, snapAge, trackToAge } from './time.js';
import { coordinateName, readout, readoutAhead, travelLine } from './readout.js';
import { loadFrame } from './geo/frame.js';
import { travelAt, travelOf } from './travel.js';
import { NEAR_FUTURE, NOT_A_FORECAST, SCENARIOS, SHARED, aheadLimit, branchOffset, scenarioNamed } from './scenarios.js';
import { buildFutures } from './futures-sheet.js';
import { linesAhead, loadFutureLines } from './globe/future-lines.js';
import { PERIOD_NOTES } from './period-notes.js';
import { Places, placeLabel } from './places.js';
import { drawPlace, placeId } from './draw-place.js';
import { NONE, SEA_WORDS, Sea, readingAt, seaStory, stripOf } from './sea.js';
import { agesReader } from './floor-age.js';
import { buildWhy, whyNamed } from './why.js';
import { crustToday, makePin, pinPosition } from './pin.js';
import { decodeLink, encodeLink, shareAddress } from './link.js';
import { MOMENTS, momentAt } from './moments.js';
import { shareWords } from './share.js';
import { FACES, STILL_SIDE, drawPostcard, postcardWords } from './postcard.js';
import { REWIND_SECONDS, STEP_SECONDS, STORIES, storyNamed } from './stories.js';
import { placeStory } from './place-story.js';
import { fillLimits } from './limits.js';
import { creditLine } from './manifest.js';
import { unpacked } from './unpack.js';

const DATA = new URL(DATA_DIR, document.baseURI).href;
const PANGAEA = 250;           // a run back from today rests here, with most of the land in one continent: a new pin's first run, and every run after it
const FIRST_RUN_SECONDS = 8;
const PLAY_RATE = PANGAEA / FIRST_RUN_SECONDS;      // million years per second
const JUMP_SECONDS = 2.5;      // a jump to a named moment takes this long, however far it is
const MOMENT_NOTICE_MS = 8000;      // a moment's line is two sentences: it stays long enough to read while looking
// Playback speeds, in million years per second. Normal is the pace of the first run.
const SPEEDS = [{ name: 'slow', rate: 8 }, { name: 'normal', rate: PLAY_RATE }, { name: 'fast', rate: 125 }];
// Where the visitor's device asks for less motion, `lessMotion.still` is true until the visitor turns motion on (motion.js).
// (`motion`, further down, is the plates' motion: the data the globe moves by.)
const lessMotion = watchMotion(window.matchMedia(LESS_MOTION), () => showMotion());

const $ = (id) => document.getElementById(id);
const app = $('app');
const el = {
  when: $('when'), period: $('period'), stage: $('stage'), shadow: $('shadow'), toast: $('toast'),
  pick: $('pick'), pinned: $('pinned'), form: $('place-form'), input: $('place'), matches: $('matches'),
  pinName: $('pin-name'), pinStory: $('pin-story'), pinWhere: $('pin-where'), speed: $('speed'), outlines: $('outlines'), latitude: $('latitude'), motion: $('motion'), motionName: $('motion-name'), motionWhy: $('motion-why'), plates: $('plates'), platesLegend: $('plates-legend'), floorAge: $('floor-age'), floorAgeSmall: $('floor-age-small'), floorKey: $('floor-key'),
  formNote: $('form-note'), main: $('readout-main'), note: $('readout-note'), travel: $('readout-travel'), travelFirst: $('travel-first'), travelMore: $('travel-more'), status: $('status'),
  track: $('track'), periods: $('periods'), sure: $('sure'), handle: $('handle'), periodChip: $('period-chip'),
  whenPeriod: $('when-period'), periodButton: $('period-button'), periodNote: $('period-note-text'), periodMore: $('period-note-more'),
  tag: $('period-tag'), tagChip: $('period-tag-chip'), tagName: $('period-tag-name'), tagSpan: $('period-tag-span'),
  tagSea: $('period-tag-sea'), sea: $('sea'), seaBegins: $('sea-begins'), seaLegend: $('sea-legend'),
  playPast: $('play-past'), playToday: $('play-today'), credit: $('credit'),
  sources: $('sources'), sourceList: $('source-list'), loadingWords: $('loading-words'),
  past: $('past'), fork: $('fork'), scenarios: $('scenarios'), faceLand: $('face-land'), goAhead: $('go-ahead'),
  futures: $('futures'), scenarioMore: $('scenario-more'), sketchLegend: $('sketch-legend'),
  shareSheet: $('share-sheet'), shareLede: $('share-lede'), shareLink: $('share-link'), shareNote: $('share-note'),
  postcard: $('postcard'), postcardWait: $('postcard-wait'), savePostcard: $('save-postcard'),
  moments: $('moments'), momentList: $('moment-list'), card: $('card'),
  story: $('story'), storyTitle: $('story-title'), storyCount: $('story-count'), storyStep: $('story-step'), storyText: $('story-text'),
  storyFrom: $('story-from'), storyBack: $('story-back'), storyNext: $('story-next'), storyAway: $('story-away'),
  storyAwayText: $('story-away-text'), storyReturn: $('story-return'), storyOffer: $('story-offer'),
};
// The time in words ends in a small mark that says it can be pressed. The mark stays tied to the last word.
const whenLast = el.when.querySelector('.when-last');
const jumpMark = whenLast.querySelector('.jump-mark');

const state = {
  age: 0,              // shown age, million years before today; negative for a time ahead of today
  target: 0,           // the age the timeline was last set to; the shown age eases toward it
  playing: 0,          // +1 back in time, -1 toward today, 0 stopped
  rate: PLAY_RATE,
  speed: 1,            // which of SPEEDS the play buttons use
  outlines: true,      // whether today's coasts and borders are drawn over the globe
  latitude: true,      // whether the equator and the other latitude lines are drawn
  plates: false,       // whether the plates view is on
  floorAge: false,     // within the plates view: whether the sea floor is colored by its age
  scenario: null,      // the future scenario picked, by its key; none until the visitor picks at the fork
  end: 0,              // where the current run stops if nothing else stops it
  ownPace: false,      // the current run set its own rate, such as the first run
  stopAt: null,        // where the current run ends
  pin: null,
  follow: false,       // the camera keeps the pin in view
  landTarget: null,    // where the camera is heading to keep land in view on a run ahead of today: [longitude, latitude]
  idle: true,          // the globe turns slowly until someone touches anything
  flight: null,        // a camera move in progress
  moment: null,        // the named moment the current run is going to, if it was asked for by name
  viewPrivate: false,  // the globe was last turned to a place found by device location, so its facing stays out of links
  story: null,         // the guided story being shown: { story, index, running, away }
};

let globe, overlay, controls, motion, mesh;
let homeView = null;       // the way the globe faces when the page opens
// The plates view's data arrives the first time the view is opened. shown: what was worked out for the age last drawn.
const plates = { data: null, map: null, loading: null, shown: { age: null, stretches: [], streaks: [] } };
// The future scenarios: their data, each block's rotation as the globe shows it now, and a change
// of scenario that is under way.
const ahead = { data: null, loading: null, turns: null, swap: null };
const NEAR_RATE = 10;            // million years per second, at most, on a run from today to the fork
// The scenarios' sketched ridges and trenches, for the plates view ahead of today: fetched when that is
// first asked for, and how strongly they are drawn now.
const sketch = { data: null, loading: null, shown: 0 };
const SWAP_S = 0.45;           // the blocks take this long to move from one scenario's places to another's
const LAND_AWAY = 0.12;         // with less of the land than this facing the viewer, the continents count as out of sight
const TRAIL_STEP = 5;          // a pin's path ahead is worked out every this many million years
let pastShare = 0.77;          // the past's share of the timeline's width; the stylesheet decides it
let wasAhead = false;
const places = new Places(DATA);
const sea = new Sea(DATA);
// The turn from the globe's frame to the mantle's, which a pin's speed and distance are measured against.
// Small, and fetched with the first pin.
const mantle = { frame: null, loading: null };
const paleo = new Paleo(DATA, () => { globe?.setAge(state.age); requestFrame(); });
let frameRequested = false;
let lastTime = 0;
// The Share sheet's postcard. fresh: the one on show is of the picture as it now is.
const card = { open: false, fresh: false, busy: false, making: 0, file: null, url: null, words: null, fits: null, held: false };
let drawnAge = NaN;
let slowFrames = 0;
let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
let storyAsked = 0;         // goes up whenever a story is asked for or left, so one that waited for data can tell it is out of date
let storyCall = false;      // true while a story itself is setting time running or picking a scenario, so the two can tell it from the visitor
let placeChoice = 0;        // goes up whenever a place is chosen or cleared, so a slow answer can tell it is out of date

// A handle for automated checks and for poking at the site from the browser console.
window.driftingPlates = { state, get globe() { return globe; }, get motion() { return motion; }, get mesh() { return mesh; }, get postcard() { return card; } };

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
    homeView = { ...globe.view };
    const pictures = globe.loadPictures(`${DATA}relief.webp`, `${DATA}water.webp`);
    const [meshMeta, meshBytes, motionMeta, motionBytes, manifest] = await Promise.all([
      get('mesh.json', 'json'), get('mesh.bin', 'arrayBuffer').then(unpacked), get('motion.json', 'json'), get('motion.bin', 'arrayBuffer').then(unpacked),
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
  // The address is read once, before anything can draw: a frame drawn while the scenarios are on
  // their way must not find a view to save and write an empty address over the link.
  const linked = decodeLink(location.hash);
  bindUi();
  new ResizeObserver(resize).observe(el.stage);
  resize();
  // The room the card has changes with the screen, with the page's own steps and when the fonts arrive.
  // The card's own box is not enough to watch: beside the globe the card is as tall as its words and no
  // taller, so a window made taller leaves its box as it was while giving it room for more.
  new ResizeObserver(fitTravel).observe(el.card);
  window.addEventListener('resize', fitTravel);
  document.fonts?.ready.then(fitTravel);
  // A link to a time ahead needs the scenarios before it can be shown.
  if (linked.age !== null && linked.age < 0) await loadAhead().catch((error) => console.warn('The future scenarios did not load.', error));
  app.dataset.state = 'ready';
  restoreFromLink(linked);
  linkRestored = true;
  setAgeUi(state.age);
  requestFrame();
  // What a first visit downloads by itself stays small: today's globe, and then, once that is up, its
  // outlines and the scenarios' few kilobytes. The time limit matters on a slow device, where drawing
  // the globe can leave no idle moment at all.
  const whenIdle = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 300);
  whenIdle(() => loadOutlines(DATA).then((outlines) => { globe.setOutlines(outlines, state.outlines); requestFrame(); })
    .catch((error) => console.warn("Today's outlines did not load.", error)));
  whenIdle(() => loadAhead().catch((error) => console.warn('The future scenarios did not load.', error)));
  // And the small mask that says where ice lay at each age: today's ice sheets are drawn from it.
  globe.setPaleo(paleo);
  whenIdle(() => paleo.first().catch((error) => console.warn('The ancient maps did not load.', error)));
  // The heavy rest waits for the visitor: the place list, and the maps of each age, which
  // together weigh more than the first view. They are fetched at the first sign of use (a touch, a
  // key, a turn of the wheel), so they are usually there before they are needed, and a visitor who
  // only looks pays for nothing more. A link that already names a place or a time asks for its part
  // at once. A browser set to save data waits for the need itself: the list when the place box is
  // used, the maps when time first moves (frame() asks). Until the maps arrive the globe carries
  // today's surface back, under the ice of the age on screen.
  if (state.pin) places.load().then(fillContext).catch(() => {});
  if (navigator.connection?.saveData !== true) {
    const signs = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    const used = () => {
      for (const sign of signs) removeEventListener(sign, used, true);
      whenIdle(() => { places.load().then(fillContext).catch(() => {}); wantPast(); });
    };
    for (const sign of signs) addEventListener(sign, used, { capture: true, passive: true });
  }
}

// The maps of each age: asked for once, when they are first wanted.
let pastAsked = false;
function wantPast() {
  if (pastAsked) return;
  pastAsked = true;
  paleo.load(() => layersAt(paleo.meta.ages, state.age).lower).catch((error) => console.warn('The ancient maps did not load.', error));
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
  plates.loading ??= Promise.all([get('plates.json', 'json'), get('plates.bin', 'arrayBuffer').then(unpacked)]).then(([meta, bytes]) => {
    plates.data = loadPlates(meta, bytes, motion);
    plates.map = new PlateMap();
  }).catch((error) => {
    plates.loading = null;
    throw error;
  });
  return plates.loading;
}

// The future scenarios: where each of ten blocks is at each stored time, and which block each spot
// of today's globe rides. Small, and fetched once the first picture is up.
function loadAhead() {
  ahead.loading ??= fetch(`${DATA}future.json`).then((r) => {
    if (!r.ok) throw new Error(`future.json: ${r.status}`);
    return r.json();
  }).then((json) => {
    ahead.data = loadFuture(json);
    globe.setBlocks(blockMasks(ahead.data), ahead.data.width, ahead.data.height, strokeGrains(ahead.data), blockCaps(ahead.data));
    refreshPinAhead();
    setScenarioUi();
    requestFrame();
  }).catch((error) => {
    ahead.loading = null;
    throw error;
  });
  return ahead.loading;
}

// How far ahead time may go: nowhere until the scenarios have loaded, to the fork until one is
// picked, then to where that one ends.
const limitAhead = () => (ahead.data ? aheadLimit(state.scenario) : 0);

// Each block's rotation at a time ahead, in the picked scenario or, before one is picked, on the
// path three of the four share.
const turnsAt = (far) => turnsAhead(ahead.data, scenarioOf(ahead.data, state.scenario ?? SHARED), far);

// The future on the globe. A change of scenario is not a jump: each block glides from where one
// scenario has it to where the other does, so the eye can follow which continent went where.
function stepAhead(dt) {
  if (!ahead.data) return false;
  const far = Math.max(0, -state.age);
  let turns = turnsAt(far);
  let moving = false;
  if (ahead.swap) {
    ahead.swap.t = lessMotion.still ? 1 : Math.min(1, ahead.swap.t + dt / SWAP_S);
    const t = ahead.swap.t;
    if (t >= 1) ahead.swap = null;
    else {
      turns = turns.map((q, b) => slerp(ahead.swap.from[b], q, t * t * (3 - 2 * t)));
      moving = true;
    }
  }
  ahead.turns = turns;
  globe.setFuture(far, turns);
  return moving;
}

// ---------- frame loop ----------

// Asks for a frame because something has changed: a press, a turn, data that has arrived.
function requestFrame() {
  // Under the Share sheet nothing can be pressed, so what has changed is data arriving late: a map, the
  // outlines, a place's record or its name. A postcard on show is of the picture before, so it is made
  // again from the frame to come. No arrival has to remember to say so.
  card.fresh = false;
  nextFrame();
}

// Asks for a frame because the one being drawn has something still moving. That alone changes no postcard.
function nextFrame() {
  if (!frameRequested) {
    frameRequested = true;
    requestAnimationFrame(frame);
  }
}

let timeWasMoving = false;
let zoomedIn = false;

function frame(time) {
  lessMotion.sync();        // the device's setting may have changed since the last frame (motion.js)
  frameRequested = false;
  const dt = Math.min(0.25, lastTime ? (time - lastTime) / 1000 : 0.016);     // on a slow device time keeps its pace and the picture steps
  lastTime = time;
  let moving = false;
  let viewMoving = false;        // the camera, which a postcard of a pinned place does not wait for: it faces the pin

  if (state.playing) {
    // From today to the fork is a short step on this timeline, and the globe changes from a model to a
    // sketch on the way. A run ahead takes it at no more than NEAR_RATE, so both can be seen.
    const rate = state.playing < 0 && state.target <= 0 && state.target > -FORK ? Math.min(state.rate, NEAR_RATE) : state.rate;
    let next = state.target + state.playing * rate * dt;
    // no run goes past what the picked scenario holds, whatever it set out for
    const end = state.playing < 0 ? Math.max(state.end, -limitAhead()) : state.end;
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

  // the notice at the fork comes down once time is off the fork, by a pick, the play button or a hand on the timeline
  if (forkNotice && (state.playing || Math.abs(state.target + FORK) >= 0.5)) hideToast();

  // the period's note steps back while time itself is moving, and returns when it rests
  const timeMoving = state.playing !== 0 || state.age !== state.target;
  if (timeMoving !== timeWasMoving) {
    timeWasMoving = timeMoving;
    el.whenPeriod.classList.toggle('moving', timeMoving);
  }

  if (controls.step(dt)) viewMoving = true;
  // The slow turn of a globe nobody has touched yet. It holds still under the Share sheet, which is of one view.
  if (state.idle && !lessMotion.still && !card.open) {
    globe.view.lon = ((globe.view.lon + 2.4 * dt + 540) % 360) - 180;
    moving = true;
  }
  if (state.flight && stepFlight(dt)) viewMoving = true;

  if (state.age !== drawnAge) {
    const past = Math.max(0, state.age);        // ahead of today the plates stay where they are today, under the sketch
    fillRotations(motion, past, globe.rotations);
    globe.setAge(past);
    setAgeUi(state.age);
  }
  if (state.story) markStory();
  const aheadMoving = stepAhead(dt);
  if (aheadMoving) moving = true;
  if ((state.age < 0) !== wasAhead) {
    wasAhead = state.age < 0;
    setAheadUi(wasAhead);
  }
  let landAway = false;
  if (wasAhead && ahead.turns) {
    // the control that turns the globe to the land stands out while most of the land is out of sight
    landAway = landInView(ahead.data, ahead.turns, lonLatToVec(globe.view.lon, globe.view.lat)) < LAND_AWAY;
    el.faceLand.classList.toggle('away', landAway);
  }
  const mapsEasing = globe.easeMaps(lessMotion.still ? 1 : dt);
  const platesEasing = globe.easePlates(lessMotion.still ? 1 : dt);
  const floorEasing = globe.easeFloor(lessMotion.still ? 1 : dt);
  if (mapsEasing || platesEasing || floorEasing) moving = true;
  const platesStrength = plates.data ? globe.uniforms.uPlates.value : 0;
  // (not ahead of today: the plate model has no boundaries there, and the sketched ones are worked out below)
  if (plates.data && ((state.plates && state.age >= 0) || platesStrength > 0) && plates.shown.age !== state.age) {
    const at = Math.max(0, state.age);
    const stretches = stretchesAt(plates.data, at);
    const outlines = outlinesAt(plates.data, stretches);
    plates.map.draw(outlines);
    plates.shown = { age: state.age, stretches, streaks: streaksAt(plates.data, outlines, at, { inside: (i, v) => plates.map.plateAt(v) === i }) };
  }
  const now = pinNow();
  if (state.follow && now && !state.flight && !state.story) {      // a story turns the globe itself
    const [lon, lat] = vecToLonLat(now);
    // Coming back to a place found by device location, as after a story has turned the globe elsewhere,
    // makes the facing private again from the first frame of the move.
    if (state.pin.personal) state.viewPrivate = true;
    if (easeView(lon, Math.max(-70, Math.min(70, lat * 0.85)), dt, 0.4)) viewMoving = true;
    else if (!state.pin.personal) state.viewPrivate = false;      // at rest on a place that was named: the facing says nothing private now
  } else if (state.follow && !state.pin && !state.flight && wasAhead && ahead.turns) {
    // With no pin to follow, a run ahead of today keeps land in view. When the continents drift out
    // of sight the globe comes round, slowly, to where it will see the most land when the run ends.
    if (state.playing && landAway && !state.landTarget) state.landTarget = landView(ahead.data, turnsAt(Math.max(0, -state.end)));
    if (state.landTarget) {
      if (easeView(state.landTarget[0], state.landTarget[1], dt, 1.1, 0.5)) viewMoving = true;       // near enough: this is a view, not a mark to hit
      else state.landTarget = null;
    }
  } else state.landTarget = null;
  if ((globe.view.zoom > 1.001) !== zoomedIn) {
    zoomedIn = !zoomedIn;
    el.stage.classList.toggle('zoomed', zoomedIn);        // the marks over the globe fade at the edge only while zoomed in
  }
  globe.place();
  globe.render();
  // Ahead of today the plates view is the scenario's sketched ridges and trenches. They come and go
  // over a third of a second, as the view does in the past, and with the sketch itself just past today.
  const wantSketch = state.plates && wasAhead && sketch.data ? 1 : 0;
  if (sketch.shown !== wantSketch) {
    const step = lessMotion.still ? 1 : dt / 0.35;
    sketch.shown = wantSketch ? Math.min(1, sketch.shown + step) : Math.max(0, sketch.shown - step);
    moving = true;
  }
  globe.uniforms.uStepBack.value = sketch.shown;
  const sketched = sketch.shown > 0 && state.age < 0
    ? { stretches: linesAhead(sketch.data, state.scenario ?? SHARED, -state.age), streaks: [], strength: sketch.shown * globe.uniforms.uFuture.value }
    : null;
  const over = [state.pin, state.age, now, sketched ?? (platesStrength > 0 ? { ...plates.shown, strength: platesStrength } : null), state.pin?.ahead ?? null];
  overlay.draw(...over);
  if (state.age !== drawnAge) {
    drawnAge = state.age;
    setReadout(now);
  }
  if (card.open) {
    // The postcard is made from a frame in which the picture has come to rest: time, the maps, a pin still
    // gliding. With no pin it shows the globe as the visitor has it turned, so it waits for the camera too.
    // It is made again from the next such frame if anything has asked for one since (requestFrame).
    const atRest = !moving && !state.playing && state.age === state.target && sketch.shown === wantSketch && (Boolean(state.pin) || !viewMoving);
    if (!atRest) card.fresh = false;
    if (!card.fresh && card.file) holdPostcard();       // the one on show is of the picture before, and is not to be saved
    if (atRest && !card.fresh && !card.busy) {      // one at a time: a postcard being drawn is finished and shown before the next is begun
      card.fresh = true;
      makePostcard(now, over);
    }
  }
  if (!pastAsked && (state.age > 0 || state.target > 0)) wantPast();

  // If frames run slow while things move, draw at a lower resolution once, and stay there.
  if ((moving || viewMoving) && dt > 0.04 && pixelRatio > 1 && (slowFrames += 1) > 20) {
    pixelRatio = 1;
    resize();
  }
  if (moving || viewMoving) nextFrame();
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
  fitTravel();        // the globe's share of the screen has changed, and so may the card's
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
  drawFork();
  new ResizeObserver(() => {
    pastShare = el.past.offsetWidth / el.track.offsetWidth || pastShare;
    fitNames();
    setAgeUi(state.age);
    fitBegins();          // the room beside the mark where a place's ground begins changes with the timeline's width
  }).observe(el.track);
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

// The timeline's future: one line from today to the fork, then a branch for each scenario, each as
// long as its scenario runs. The picked one is drawn in ink, over the others.
function drawFork() {
  const mid = 20;
  const branch = (s) => {
    let d = `M${FORK} ${mid}`;
    for (let a = FORK + 5; a <= s.ends; a += 5) d += `L${a} ${(mid + branchOffset(s.key, a)).toFixed(2)}`;
    const y = mid + branchOffset(s.key, s.ends);
    const on = s.key === state.scenario ? ' class="chosen"' : '';
    return `<path${on} d="${d}"/><path${on} d="M${s.ends} ${(y - 3.5).toFixed(2)}V${(y + 3.5).toFixed(2)}"/>`;
  };
  const order = [...SCENARIOS].sort((a, b) => (a.key === state.scenario) - (b.key === state.scenario));
  el.fork.innerHTML = `${order.map(branch).join('')}<path class="stem" d="M0 ${mid}H${FORK}"/>`;
}

// What stands beside the time: the geologic period and its note or, ahead of today, the scenario.
function besideTime(shown) {
  if (shown >= 0) {
    const { name, color } = periodAt(shown);
    return { name, color, ...PERIOD_NOTES[name] };
  }
  // ahead of today "More" opens the scenario's card on the Four futures sheet, not a page elsewhere
  const s = scenarioNamed(state.scenario);
  if (!s) return { ...NEAR_FUTURE, color: null, card: 'the four scenarios' };
  return { name: s.name, color: null, note: `${s.note} ${NOT_A_FORECAST}`, card: `what ${s.name} assumes` };
}

function setAgeUi(age) {
  const shown = snapAge(age);
  const words = ageWords(shown);
  if (el.when.textContent !== words) setWhen(words);
  app.classList.toggle('time-moved', shown !== 0);      // on a small screen the line under the name steps aside
  const beside = besideTime(shown);
  if (el.period.textContent !== beside.name || !el.periodNote.textContent) {
    el.period.textContent = beside.name;
    el.periodChip.style.background = beside.color ?? '';
    el.periodChip.classList.toggle('sketch', !beside.color);       // no period has a color yet; the chip is hatched like the sketch
    el.periodNote.textContent = beside.note;
    el.periodMore.hidden = Boolean(beside.card);
    el.scenarioMore.hidden = !beside.card;
    if (beside.card) el.scenarioMore.textContent = beside.card;
    else {
      el.periodMore.textContent = beside.more[0];
      el.periodMore.href = beside.more[1];
    }
  }
  el.handle.style.left = `${(ageToTrack(age, pastShare) * 100).toFixed(3)}%`;
  // past the fork the handle rides the picked scenario's branch
  el.handle.style.transform = age < 0 ? `translateY(${branchOffset(state.scenario, -age).toFixed(2)}px)` : '';
  el.track.setAttribute('aria-valuenow', String(-Math.round(shown)));
  el.track.setAttribute('aria-valuetext', `${words}, ${beside.name}`);
}

// Writes the time in words, keeping the mark on the same line as the last word.
function setWhen(words) {
  const cut = words.lastIndexOf(' ') + 1;
  whenLast.replaceChildren(words.slice(cut), jumpMark);
  el.when.replaceChildren(words.slice(0, cut), whenLast);
}

function setTarget(age) {
  state.target = Math.max(-limitAhead(), Math.min(SPAN, age));
  requestFrame();
}

// What changes on the page when time passes today, either way: the scenarios take the place of the
// keys to the past, and the plates view, which has no future data, gives its corner to the control
// that turns the globe to the land.
function setAheadUi(on) {
  app.classList.toggle('ahead-of-today', on);
  el.scenarios.hidden = !on;
  el.faceLand.hidden = !on;
  showPlatesView();
}

// The plates view's data, for the side of today that time is on. Back to today it is the plate model's
// boundaries; ahead it is the ridges and trenches the scenarios' authors sketched.
function loadSketchLines() {
  sketch.loading ??= fetch(`${DATA}future-lines.json`).then((r) => {
    if (!r.ok) throw new Error(`future-lines.json: ${r.status}`);
    return r.json();
  }).then((json) => {
    sketch.data = loadFutureLines(json);
    requestFrame();
  }).catch((error) => {
    sketch.loading = null;
    throw error;
  });
  return sketch.loading;
}

// Brings the plates view in line with its switch and with which side of today time is on: fetches
// what that side needs if it is not here yet, and shows that side's key. The switch stays put when
// time crosses today, so the view carries across.
async function showPlatesView() {
  const ahead = () => state.age < 0;
  const apply = () => {
    el.plates.setAttribute('aria-pressed', String(state.plates));
    el.platesLegend.hidden = !state.plates;
    el.sketchLegend.hidden = !(state.plates && ahead());
    globe.setPlates(plates.map?.texture ?? null, state.plates && !ahead());
    // The sea floor's age belongs to the plates view, and to the past and present: ahead of today no one
    // has an age for a floor that has not formed. Its switch stands only where it can do something. A phone
    // on its side has no keys at all, and the colors are not shown without theirs. And a story is told with
    // the globe as its steps were written and checked: the visitor's own switch waits until it is left, and
    // the ages show in a story only at a step written to be told with them (stories.js).
    const floorCan = state.plates && !ahead() && !state.story && !NO_KEYS.matches;
    const told = Boolean(state.story?.story.steps[state.story.index]?.floor) && state.plates && !ahead() && !NO_KEYS.matches;
    for (const control of [el.floorAge, el.floorAgeSmall]) {      // a button for a large stage, a link for everywhere else: the styles show whichever fits
      control.hidden = !floorCan;
      control.setAttribute('aria-pressed', String(state.floorAge));
    }
    el.floorAgeSmall.textContent = `Sea-floor age: ${state.floorAge ? 'on' : 'off'}`;
    const floorShown = (state.story ? told : floorCan && state.floorAge) && floor.ready;
    floor.shown = floorShown;
    el.floorKey.hidden = !floorShown;
    app.classList.toggle('floor-by-age', floorShown);      // the credit under the globe names the ages' source while they show
    globe.setFloor(floorShown);
    if (state.pin) setReadout(pinNow());        // the card says a speed only out of the plates view
    resize();
    requestFrame();
  };
  apply();
  if (!state.plates) return;
  const need = ahead() ? (sketch.data ? null : loadSketchLines) : (plates.data ? null : loadPlatesData);
  if (!need) return;
  el.plates.setAttribute('aria-busy', 'true');
  try {
    await need();
  } catch (error) {
    console.warn('The plates view did not load.', error);
    state.plates = false;
    toast('The plates view did not load. Check the connection and try again.');
  }
  el.plates.removeAttribute('aria-busy');
  apply();
}

// The sea floor colored by its age, within the plates view. The picture of ages is fetched the first time
// it is asked for: most visits never need it, and it is no part of the first load.
// read: the age under one point, from the same picture, for the card (floor-age.js). shown: whether the
// ages are on the globe now.
const floor = { ready: false, loading: null, read: null, shown: false };
// The screens on which the keys under the timeline are put away: a phone on its side (styles.css). When a screen
// turns into one or out of one, the plates view is brought in line again.
const NO_KEYS = window.matchMedia('(min-width: 540px) and (max-height: 519px)');
NO_KEYS.addEventListener('change', () => globe && showPlatesView());

function loadFloorAge() {
  floor.loading ??= fetch(`${DATA}floor-age.json`).then((r) => {
    if (!r.ok) throw new Error(`floor-age.json: ${r.status}`);
    return r.json();
  }).then((meta) => globe.loadFloorAge(DATA + meta.file, meta.age_step).then((image) => {
    floor.read = agesReader(image, meta.age_step);
  })).then(() => {
    floor.ready = true;
  }).catch((error) => {
    floor.loading = null;
    throw error;
  });
  return floor.loading;
}

async function showFloorAge() {
  showPlatesView();
  if (!state.floorAge || floor.ready) return;
  for (const control of [el.floorAge, el.floorAgeSmall]) control.setAttribute('aria-busy', 'true');
  try {
    await loadFloorAge();
  } catch (error) {
    console.warn('The sea-floor ages did not load.', error);
    state.floorAge = false;
    toast('The sea-floor ages did not load. Check the connection and try again.');
  }
  for (const control of [el.floorAge, el.floorAgeSmall]) control.removeAttribute('aria-busy');
  showPlatesView();
}

function setScenarioUi() {
  for (const b of el.scenarios.children) b.setAttribute('aria-pressed', String(b.dataset.key === state.scenario));
  el.track.setAttribute('aria-valuemax', String(limitAhead()));
  drawFork();
}

// The fork is where the visitor picks: the site does not pick a future for them.
let forkNotice = false;        // the notice at the fork is up
let nudgedAt = -1e9;
function askScenario() {
  const now = performance.now();
  if (now - nudgedAt > 1500) {                  // a drag asks on every move; the nudge runs once through
    el.scenarios.classList.remove('ask');
    void el.scenarios.offsetWidth;              // lets the nudge run again
    el.scenarios.classList.add('ask');
    nudgedAt = now;
  }
  // The notice stays while time rests at the fork: it is the one thing on the page that says why time
  // stopped and what to do. The frame loop takes it down when time moves off the fork.
  const picked = scenarioNamed(state.scenario);
  toast(picked ? `Four scenarios part here. Pick one, or play on with ${picked.name}.` : 'Four scenarios part here. Pick one to go on.', { stay: true });
  forkNotice = true;
}

// setOff: at the fork, set time running along the picked branch.
function chooseScenario(key, { setOff = true } = {}) {
  if (!ahead.data || !scenarioNamed(key)) return;
  touched();
  if (!storyCall) {
    cancelFlight();
    // The visitor's own pick outlasts the story's, and takes time over from it: a run the story had
    // under way is theirs from here, on the branch they picked, and nothing the story had queued follows.
    if (state.story) Object.assign(state.story, { scenarioWas: key, running: false, legs: [] });
  }
  const atFork = Math.abs(state.target + FORK) < 0.5;
  const limit = aheadLimit(key);
  if (key !== state.scenario) {
    if (ahead.turns && state.age < 0) ahead.swap = { from: ahead.turns, t: 0 };
    state.scenario = key;
    if (state.target < -limit) {                // the new scenario ends sooner than the time shown
      if (state.playing) stopPlaying();
      state.target = -limit;
      state.age = -limit;
    }
  }
  // A run headed ahead of today now ends where the picked scenario does. That holds for a pick made on
  // the way to the fork too, the same one or another: it is a pick, and the run does not stop to ask again.
  if (state.playing < 0 && state.end < 0) {
    state.end = -limit;
    if (state.stopAt !== null) state.stopAt = -limit;
  }
  setScenarioUi();
  refreshPinAhead();
  drawnAge = NaN;
  // A tap on a branch at the fork sets off along it, the one already picked or another. The run has its
  // end named, so with reduced motion set it is a cut to that end, as a first run is.
  if (setOff && atFork && !state.playing) play(-1, { stopAt: -limit });
  else announce();
  saveLink();                                   // the address names the scenario at once, not when the globe comes to rest
  requestFrame();
}

// From a scenario's card: put that scenario on the globe. Past the fork that is a change of scenario
// where time stands. Short of the fork, time runs to the scenario's end with no stop there: the pick
// has just been made, by name. From the past, time first comes to today, as a cut.
function showScenario(key) {
  el.futures.close();
  if (!ahead.data || !scenarioNamed(key)) return;
  const short = state.target > -FORK - 0.5;       // short of the fork, or at it
  if (state.playing) stopPlaying();
  if (state.target > 0) {
    state.target = 0;
    state.age = 0;
  }
  chooseScenario(key, { setOff: false });         // the run below is this pick's run, from the fork too
  const limit = aheadLimit(key);
  if (short && !state.playing) play(-1, { stopAt: -limit, rate: Math.max(4, limit / FIRST_RUN_SECONDS), through: true });
}

// Into the future from wherever time stands: to the fork, or along the picked scenario to its end.
async function intoFuture() {
  if (!ahead.data) {
    try {
      await loadAhead();
    } catch {
      toast('The future scenarios did not load. Check the connection and try again.');
      return;
    }
  }
  const limit = limitAhead();
  if (state.target <= -limit) {
    if (!state.scenario) askScenario();
    return;
  }
  play(-1, { stopAt: -limit, rate: Math.max(4, (limit + Math.max(0, state.target)) / FIRST_RUN_SECONDS) });
}

// A camera move that is under way, and whatever was to follow it, such as the first run.
function cancelFlight() {
  state.flight = null;
}

// through: the run does not rest at the fork or at Pangaea on its way, because where it is going was
// asked for by name: a scenario, or a named moment. moment: that moment, whose line is shown on arriving.
function play(direction, { stopAt = null, rate = null, through = false, moment = null } = {}) {
  // Under the Share sheet time stands still. Nothing on the page can be pressed there, so a run that starts
  // is one set up before the sheet opened: the run that follows the camera to a place just picked, or one
  // that was waiting for the scenarios to load. It is dropped, not put off: the visitor chose to share this moment.
  if (card.open) return;
  touched();
  if (!storyCall) {
    cancelFlight();
    if (state.story) Object.assign(state.story, { running: false, legs: [] });      // the visitor has taken time over
  }
  if (direction > 0 && state.target >= SPAN) return;
  if (direction < 0 && state.target <= -limitAhead()) {
    if (!ahead.data) loadAhead().then(() => play(direction, { stopAt, rate, through, moment })).catch(() => toast('The future scenarios did not load. Check the connection and try again.'));
    else if (!state.scenario) askScenario();
    return;
  }
  state.playing = direction;
  state.moment = moment;
  // Today is a place to rest whichever way time is running: a run stops there, and the next one goes on.
  // So is the fork, for a run that comes to it from today's side, whether or not a scenario has been
  // picked before: it is where one is picked, and the one place a pick can be changed before time runs on.
  const nearSide = state.target > -FORK + 0.5;
  if (!through && direction < 0 && state.target <= 0 && nearSide && stopAt !== null && stopAt < -FORK) stopAt = -FORK;
  // Going back, Pangaea is the same kind of place: a new pin's first run rests there, so every run that
  // comes to it from today's side does, from the play button or the card. The next run goes on.
  const sincePangaea = state.target >= 0 && state.target < PANGAEA - 0.5;
  if (!through && direction > 0 && sincePangaea && stopAt !== null && stopAt > PANGAEA) stopAt = PANGAEA;
  state.stopAt = stopAt;
  state.end = stopAt ?? (direction > 0 ? (state.target < 0 ? 0 : (sincePangaea ? PANGAEA : SPAN)) : (state.target > 0 ? 0 : (nearSide ? -FORK : -limitAhead())));
  state.ownPace = rate !== null;
  state.rate = rate ?? SPEEDS[state.speed].rate;
  state.follow = true;         // the pin, or ahead of today and with no pin, the land
  state.landTarget = null;
  if (lessMotion.still && stopAt !== null) {        // no long animations: go straight there
    state.target = stopAt;
    state.age = stopAt;
    stopPlaying(true);
  }
  setPlayButtons();
  requestFrame();
}

// Where ground that is at [lon, lat] today was at an age, as [lon, lat], or null if it did not exist yet.
function placeThen([lon, lat], age) {
  const crust = crustToday(mesh, motion, lonLatToVec(lon, lat));
  const then = crust && pinPosition(motion, makePin(motion, crust), age);
  return then ? vecToLonLat(then) : null;
}

// Goes to a named moment: time runs there in a couple of seconds, without resting on the way, and the
// moment's line is shown on arriving. With a pin placed the globe keeps to the pin; with none it turns
// to where the moment happened.
async function jumpTo(moment) {
  if (moment.age < 0 && !ahead.data) {
    try {
      await loadAhead();
    } catch {
      toast('The future scenarios did not load. Check the connection and try again.');
      return;
    }
  }
  if (state.playing) stopPlaying();
  hideToast();
  const from = state.target;
  if (Math.abs(from - moment.age) < 0.5) {
    touched();
    if (moment.age === -FORK && !state.scenario) askScenario();
    else if (moment.age !== 0) toast(moment.line, { ms: MOMENT_NOTICE_MS });
  } else {
    play(moment.age > from ? 1 : -1, { stopAt: moment.age, rate: Math.max(PLAY_RATE, Math.abs(moment.age - from) / JUMP_SECONDS), through: true, moment });
  }
  const facing = !state.pin && moment.at ? placeThen(moment.at, moment.age) : null;
  if (facing) flyTo(facing[0], Math.max(-70, Math.min(70, facing[1])), undefined, { clears: true });
}

function stopPlaying(arrived = false) {
  const forward = state.playing < 0;
  const back = state.playing > 0;
  state.playing = 0;
  state.stopAt = null;
  state.target = snapAge(state.target);
  if (!arrived) state.age = state.target;
  setPlayButtons();
  const moment = state.moment;
  state.moment = null;
  // A story's own run: on arriving it goes on to the next leg of the step, if there is one, and says
  // nothing of its own at the fork or at Pangaea, since the card is doing the telling. Stopped short,
  // it is over.
  if (state.story?.running) {
    if (arrived) runLeg();
    else Object.assign(state.story, { running: false, legs: [] });
    if (!state.playing) announce();
    requestFrame();
    return;
  }
  announce();
  if (arrived && forward && ahead.data && Math.abs(state.target + FORK) < 0.5) askScenario();      // a run has come to the fork
  // A jump has come to the moment it was sent to: say what there is to see. Today needs no telling.
  else if (arrived && moment && moment.age !== 0 && Math.abs(state.target - moment.age) < 0.5) toast(moment.line, { ms: MOMENT_NOTICE_MS });
  // A run back has come to rest at Pangaea. With a pin the card says where the place was and offers the
  // next step; with none, a notice says why time stopped here.
  else if (arrived && back && !state.pin && !state.story && Math.abs(state.target - PANGAEA) < 0.5) toast('Most of the world’s land is one continent here: Pangaea. Play on to go further back.');
  requestFrame();
}

function setPlayButtons() {
  el.playPast.setAttribute('aria-pressed', String(state.playing > 0));
  el.playToday.setAttribute('aria-pressed', String(state.playing < 0));
  el.playPast.setAttribute('aria-label', state.playing > 0 ? 'Pause' : 'Play back in time');
  el.playToday.setAttribute('aria-label', state.playing < 0 ? 'Pause' : 'Play forward in time');
}

// ---------- guided stories ----------

// The card has three faces: a story's step, the pinned place, or the form to pick one.
function showCard() {
  const inStory = Boolean(state.story);
  el.story.hidden = !inStory;
  el.pick.hidden = inStory || Boolean(state.pin);
  el.pinned.hidden = inStory || !state.pin;
  el.card.setAttribute('aria-label', inStory ? 'Story' : 'Place');
  const wasInStory = app.classList.contains('in-story');
  app.classList.toggle('in-story', inStory);
  if (wasInStory !== inStory && state.plates) showPlatesView();      // the sea floor's ages stand down for a story, and come back after it
  fitTravel();
}

async function startStory(story) {
  const asked = (storyAsked += 1);
  const place = placeChoice;
  // a story that goes ahead of today needs the scenarios before its first step
  if (!ahead.data && story.steps.some((step) => step.age < 0)) {
    try {
      await loadAhead();
    } catch {
      if (asked === storyAsked) toast('The future scenarios did not load. Check the connection and try again.');
      return;
    }
    // While the scenarios were on their way the visitor chose something else: another story, leaving
    // one, or a place. That choice stands, and this story does not start over it.
    if (asked !== storyAsked || place !== placeChoice) return;
  }
  if (state.playing) stopPlaying();
  restorePin();          // a story being replaced hands the visitor's pin back first
  // platesWas, scenarioWas: how the visitor had the plates view and which scenario they had picked, to
  // go back to after a step that sets its own. A story picked from the sheet while another is running
  // takes over that story's record: the view may be on only because the step being left turned it on.
  const was = state.story ?? { platesWas: state.plates, scenarioWas: state.scenario };
  state.story = { story, index: 0, running: false, away: false, legs: [], platesWas: was.platesWas, scenarioWas: was.scenarioWas };
  // A place's own story is about the pin the visitor already has: it is the story's pin from the start, and
  // theirs to keep when the story is left.
  if (story.of) Object.assign(state.story, { pin: story.of, pinWas: story.of });
  if (story.steps.some((step) => step.floor)) wantFloorAges();
  showCard();
  goToStep(0);
  el.storyNext.focus({ preventScroll: true });
}

// A step told with the sea floor's ages needs their picture. It is asked for as soon as such a story starts,
// to be here by the step that shows it. If it does not come the step is told without: no step's words lean
// on the colors.
function wantFloorAges() {
  if (floor.ready) return;
  loadFloorAge().then(() => {
    if (state.story) showPlatesView();
  }).catch((error) => console.warn('The sea-floor ages did not load.', error));
}

// Shows a step: its words at once, to read while time runs to its age and the globe turns to its place.
// The run takes the same few seconds however far it is, and does not rest on the way.
function goToStep(index) {
  const s = state.story;
  const step = s.story.steps[index];
  s.index = index;
  touched();
  if (state.playing) stopPlaying();
  hideToast();
  const inPlates = state.plates;
  setPlatesView(Boolean(step.plates) || s.platesWas);
  // A step told with the sea floor's ages turns them on, and the next step that is not turns them off.
  // Where the plates view stayed as it was, nothing else has brought the globe in line with the step.
  if (step.floor) wantFloorAges();
  if (state.plates && inPlates) showPlatesView();
  // A story about a place pins it, so the strip under the timeline is that place's own history. If the
  // visitor has dropped a pin of their own since, that one is now theirs to get back.
  const place = s.story.pin;
  const own = s.story.of;
  if (own && state.pin !== own) usePin(own, true);          // the visitor's own pin, as it was: back from one dropped since
  else if (place && state.pin !== s.pin) {
    s.pinWas = state.pin;
    pinToday(place.at[0], place.at[1], place.name, { run: false, stay: true, context: place.context });
    s.pin = state.pin;
  }
  s.legs = legsTo(step);
  runLeg();
  renderStory();
  // the visitor's own pin is followed as the piece of crust it is: looked up again from where it is today, it
  // could land on another plate where two outlines overlap (pin.js)
  const there = own ? pinPosition(motion, own, step.age) : null;
  const facing = step.look ?? (step.age < 0 ? landAhead(step) : own ? (there && vecToLonLat(there)) : placeThen(step.at ?? place.at, step.age));
  if (facing) flyTo(facing[0], Math.max(-70, Math.min(70, facing[1])), undefined, { clears: true, slow: true });
  requestFrame();
}

// The runs that take time to a step. One, for most. A step ahead of today in another scenario than the
// one showing takes two: back to the fork, then down the other branch, because that is where the
// scenarios part. A step at or before today hands the scenario back to the visitor's own pick, if any,
// once time is out of the future: a story picks no scenario for anyone.
function legsTo(step) {
  if (step.age >= 0) return [{ to: step.age, seconds: STEP_SECONDS }, { before: restoreScenario }];
  const change = Boolean(step.scenario) && step.scenario !== state.scenario;
  const legs = [];
  if (change && state.target < -FORK - 0.5) legs.push({ to: -FORK, seconds: REWIND_SECONDS });
  legs.push({ before: change ? () => chooseScenario(step.scenario, { setOff: false }) : null, to: step.age, seconds: STEP_SECONDS });
  return legs;
}

// Sets off the next leg of the step being shown. The end of its run comes back here, from stopPlaying.
function runLeg() {
  const s = state.story;
  while (s.legs.length) {
    const leg = s.legs.shift();
    storyCall = true;
    try {
      leg.before?.();
      const far = leg.to === undefined ? 0 : Math.abs(leg.to - state.target);
      if (far < 0.5) continue;
      s.running = true;
      play(leg.to > state.target ? 1 : -1, { stopAt: leg.to, rate: Math.max(8, far / leg.seconds), through: true });
    } finally {
      storyCall = false;
    }
    if (state.playing) return;      // with reduced motion the run was a cut, and has already gone on from here
  }
  s.running = false;
}

// Where a step ahead of today faces unless it says otherwise: wherever the most land will be.
function landAhead(step) {
  const scenario = scenarioOf(ahead.data, step.scenario ?? state.scenario ?? SHARED);
  return landView(ahead.data, turnsAhead(ahead.data, scenario, -step.age));
}

// Puts back the pin the visitor had before a story about a place dropped its own, or none. If they have
// dropped another since, that one stays. A place's own story dropped no pin, and has none to put back.
function restorePin() {
  const s = state.story;
  if (!s?.pin || state.pin !== s.pin) return;
  const pin = s.pinWas ?? null;
  s.pin = null;
  if (pin !== state.pin) usePin(pin);
}

// Makes a pin the visitor had before the pinned place again, or leaves none pinned. stay: the globe is
// about to be turned by whoever asked, and is not to follow the pin there itself.
function usePin(pin, stay = false) {
  placeChoice += 1;
  state.pin = pin;
  if (pin) {
    el.pinName.textContent = pin.name;
    el.pinWhere.textContent = pin.context ?? '';
    refreshPinAhead();
  }
  if (stay) state.follow = false;
  el.status.textContent = '';
  attachSea();
  attachTravel();
  offerStory();
  drawnAge = NaN;
  requestFrame();
}

function restoreScenario() {
  const s = state.story;
  if (!s || state.scenario === s.scenarioWas || state.target < 0) return;
  state.scenario = s.scenarioWas;
  setScenarioUi();
  refreshPinAhead();
  drawnAge = NaN;
  saveLink();
}

// Opens the why card of that name (set up with the page's other sheets, below).
let openWhy = () => {};

function renderStory() {
  const { story, index } = state.story;
  const step = story.steps[index];
  const last = index === story.steps.length - 1;
  el.storyTitle.textContent = story.title;
  el.storyCount.textContent = `Step ${index + 1} of ${story.steps.length}`;
  el.storyText.textContent = step.text;
  // one source, or for a step written from a place's record as many as its sentence rests on
  const sources = Array.isArray(step.from[0]) ? step.from : [step.from];
  const links = sources.flatMap(([who, url], i) => [i ? '; ' : '', Object.assign(document.createElement('a'), { href: url, textContent: who, target: '_blank', rel: 'noopener' })]);
  el.storyFrom.replaceChildren(sources.length > 1 ? 'Sources: ' : 'Source: ', ...links, '.');
  // a step about something a why card explains leads on to the card
  const card = step.why ? whyNamed(step.why) : null;
  if (card) {
    const more = Object.assign(document.createElement('button'), { type: 'button', className: 'link story-why', textContent: `More on ${card.many}` });
    more.addEventListener('click', () => openWhy(card.key));
    el.storyFrom.append(' ', more);
  }
  // Back has nowhere to go on the first step. If the keyboard was on it, Next takes the focus before it greys out.
  if (index === 0 && document.activeElement === el.storyBack) el.storyNext.focus({ preventScroll: true });
  el.storyBack.disabled = index === 0;
  el.storyNext.textContent = last ? story.after.label : 'Next';
  el.storyAwayText.textContent = `You have moved away from step ${index + 1}.`;
  el.storyReturn.textContent = `Return to step ${index + 1}`;
  markStory(true);
}

// The step's words describe one moment. When time is taken somewhere else by hand, the card says so
// and offers the way back, in place of words that no longer match the globe.
function markStory(force = false) {
  const s = state.story;
  const step = s.story.steps[s.index];
  // off the step's time, or looking at another scenario than the one its words are about
  // or, in a story about a place, at a pin the visitor has dropped somewhere else
  const away = !s.running && (Math.abs(state.target - step.age) >= 0.5 || (step.age < 0 && Boolean(step.scenario) && state.scenario !== step.scenario) || (Boolean(s.pin) && state.pin !== s.pin));
  if (away === s.away && !force) return;
  // a press on the face that is about to go keeps the keyboard's place in the card
  const held = (away ? el.storyStep : el.storyAway).contains(document.activeElement);
  s.away = away;
  el.storyStep.hidden = away;
  el.storyAway.hidden = !away;
  if (held) (away ? el.storyReturn : el.storyNext).focus({ preventScroll: true });
}

// Leaves the story where it stands: the time and the way the globe faces stay as they are.
// onward: the story's last button is taking the visitor on to another moment. A story about a place then leaves
// its place pinned, as the visitor's own from here on, so that what comes next is still about the place the
// story was about. Left any other way, the story puts back the pin the visitor had, or none.
function leaveStory({ onward = false } = {}) {
  storyAsked += 1;          // a story still waiting for its data does not start after this
  if (!state.story) return;
  if (state.story.running && state.playing) stopPlaying();
  cancelFlight();
  setPlatesView(state.story.platesWas);
  restoreScenario();          // unless time is ahead of today: there the scenario on show stays, with the view
  if (!onward) restorePin();
  state.story = null;
  state.follow = false;
  offerStory();          // a place the story has left pinned has a story of its own to offer now
  showCard();
  drawnAge = NaN;       // the place card comes back up to date
  requestFrame();
  el.card.focus({ preventScroll: true });
}

// Turns the plates view on or off, as a press on its button would.
function setPlatesView(on) {
  if (state.plates === on) return;
  state.plates = on;
  showPlatesView();
}

function storyNext() {
  const { story, index } = state.story;
  if (index < story.steps.length - 1) return goToStep(index + 1);
  const moment = MOMENTS.find((m) => m.key === story.after.moment);
  leaveStory({ onward: Boolean(moment) });
  if (moment) jumpTo(moment);
}

// ---------- the pinned place's own story ----------

const COUNT_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const stepsOf = (story) => `${COUNT_WORDS[story.steps.length] ?? story.steps.length} steps`;

// The pin that is the visitor's own: not one that a written story about a place has put down while it runs.
const ownPin = () => (state.story && !state.story.story.of && state.story.pin === state.pin ? null : state.pin);

// The story a pin's record can tell (place-story.js), or null: for a place whose record is too short for one,
// and until the sea maps and the mantle table have both arrived, since a story written without them would be
// a poorer one than the same place gets a moment later.
function storyOf(pin) {
  if (!pin || !sea.ready || !mantle.frame) return null;
  const story = placeStory({
    name: pin.name,
    subject: pin.subject,
    lats: pin.trail.map((v) => vecToLonLat(v)[1]),
    sea: pin.sea ?? null,
    ages: sea.meta.ages,
    speed: (age) => travelAt(pin.travel, pin, age)?.cm ?? null,
    traveled: travelAt(pin.travel, pin, 0),
  });
  // `of` is the pin the story is about. The player keeps to it while the story runs, and leaves it pinned after.
  return story && { ...story, pin: { name: pin.name, context: pin.context ?? '', at: [pin.lon, pin.lat] }, of: pin };
}

// Offers the pinned place's story, where it has one: the place's name on the card becomes the way in, with
// a small open book after it. The span around the name is always there. It is a button, to the keyboard, to
// a screen reader and to the eye, only while there is a story to start (styles.css). Asked again whenever
// the pin changes, or what is known of it does.
function offerStory() {
  const story = storyOf(ownPin());
  const link = el.pinStory;
  if (!story) {
    for (const name of ['role', 'tabindex', 'aria-label', 'title']) link.removeAttribute(name);
    return;
  }
  link.setAttribute('role', 'button');
  link.tabIndex = 0;
  // the name starts with the words on show, and then says what pressing them does
  link.setAttribute('aria-label', `${state.pin.name}: its story, in ${stepsOf(story)}`);
  link.title = `Its story, in ${stepsOf(story)}`;
}

function startPlaceStory() {
  const story = storyOf(ownPin());
  if (story) startStory(story);
}

// ---------- the pin ----------

function pinNow() {
  if (!state.pin) return null;
  return state.age < 0 ? pinAhead(state.pin, ahead.turns) : pinPosition(motion, state.pin, state.age);
}

// Where a pin is at a time ahead: carried by its block, or nowhere the scenarios say.
// turns: each block's rotation then.
function pinAhead(pin, turns) {
  return turns && pin.block >= 0 ? rotate(turns[pin.block], pin.present) : null;
}

// Which block carries the pin, and its path through the picked scenario, or along the shared path to
// the fork before one is picked. Worked out again when the pin, the scenario or the data changes.
function refreshPinAhead() {
  const pin = state.pin;
  if (!pin || !ahead.data) return;
  pin.block = blockAt(ahead.data, pin.lon, pin.lat);
  pin.ahead = null;
  if (pin.block < 0) return;
  const scenario = scenarioOf(ahead.data, state.scenario ?? SHARED);
  const pts = [];
  for (let far = 0; far <= aheadLimit(state.scenario); far += TRAIL_STEP) pts.push(rotate(aheadRotation(scenario, pin.block, far), pin.present));
  pin.ahead = { pts, step: TRAIL_STEP };
}

// Drop a pin on a piece of crust: what findCrust returned for a tap, or crustToday for a place
// picked by name. Returns false when there is no crust to pin.
// run: at today, fly to the pin and set off the first run back. stay: leave the globe as it is turned.
function dropPin(crust, name, { run = true, stay = false, personal = false, subject, context = '' } = {}) {
  if (!crust) return false;
  placeChoice += 1;
  state.pin = makePin(motion, crust, { name, subject, personal });
  // The globe turns to a pin unless it was dropped by a tap. Turned to where the visitor is, its facing
  // would give that away, so it stays out of links from here on. It is let back in only once the globe
  // has come to rest somewhere else that was asked for by name: see the frame, and the end of a flight.
  if (personal) state.viewPrivate = true;
  state.pin.context = context;          // the state or country, shown beside the name
  refreshPinAhead();
  const { lon, lat } = state.pin;
  showCard();
  el.status.textContent = '';          // "Pin removed." is no longer true
  el.pinName.textContent = name;
  el.pinWhere.textContent = context;
  if (!context) fillContext();
  el.formNote.textContent = '';
  attachSea();
  attachTravel();
  offerStory();
  touched();
  drawnAge = NaN;
  if (run && !state.story && Math.abs(state.age) < 0.5) {
    const stop = Math.min(PANGAEA, oldestRest(state.pin.until));
    flyTo(lon, lat * 0.85, () => {
      if (stop >= 1) play(1, { stopAt: stop, rate: Math.max(4, stop / FIRST_RUN_SECONDS) });
    });
  } else {
    // a camera move still under way belongs to the place picked before, and so does the run it was to set off
    cancelFlight();
    state.follow = !stay;
    announce();          // no run follows to say where the place is, so say it now
  }
  requestFrame();
  return true;
}

const pinToday = (lon, lat, name, options, plateId = null) => dropPin(crustToday(mesh, motion, lonLatToVec(lon, lat), plateId), name, options);

// Removes the pin. Nothing is selected afterwards, and the card goes back to the form for picking a place.
function clearPin() {
  placeChoice += 1;
  cancelFlight();
  if (state.playing) stopPlaying();
  state.pin = null;
  state.follow = false;
  attachSea();
  offerStory();
  showCard();
  el.input.value = '';
  showMatches([]);
  drawnAge = NaN;
  requestFrame();
  // With a mouse and keyboard the cursor lands in the box, ready for the next place. On a touch screen
  // that would bring the keyboard up, as if another place had to be typed, so the card takes the focus.
  (window.matchMedia('(pointer: coarse)').matches ? el.card : el.input).focus({ preventScroll: true });
  el.status.textContent = 'Pin removed.';
}

function setReadout(now) {
  if (!state.pin) return;
  const shown = snapAge(state.age);
  // Ahead of today the sentence is worked out from where the scenario puts the place, not from where
  // the globe is drawing it: during a change of scenario the pin is still gliding from its old place,
  // and the sentence names the new scenario from its first frame.
  const there = state.age < 0 ? (ahead.data ? pinAhead(state.pin, turnsAt(-state.age)) : null) : now;
  const lat = there ? vecToLonLat(there)[1] : null;
  const r = shown < 0 ? readoutAhead(state.pin, -shown, lat, scenarioNamed(state.scenario)?.name ?? null)
    : readout(state.pin, shown, lat, seaFor(state.pin, shown), shown === 0 ? floorUnder(state.pin) : null);
  showMain(r.main);
  // At today the note is the line on the place's whole record, and the moments it names are ways to go there.
  // While the sea floor is colored by its age, the age under the pin comes first in it.
  showNote(r.note, shown === 0 && state.pin.seaSummary && r.note.endsWith(state.pin.seaSummary) ? state.pin.seaJumps ?? [] : []);
  // How fast and how far, for the last 180 million years: never ahead of today, and not where the ground did not
  // exist yet. Nor in the plates view, whose streaks show motion against the spin axis: two speeds by two
  // yardsticks do not belong side by side.
  const travel = shown >= 0 && !r.missing && !state.plates ? travelLine(shown, travelAt(state.pin.travel, state.pin, shown)) : null;
  if (el.travelFirst.textContent !== (travel?.first ?? '')) el.travelFirst.textContent = travel?.first ?? '';
  if (el.travelMore.textContent !== (travel?.more ?? '')) el.travelMore.textContent = travel?.more ?? '';
  el.travel.hidden = !travel;
  // two next steps at most: further the way time last went, and back to today
  // Gone once time is as far back as this ground goes: the same age its run stops at, so the button is never
  // there with nothing left to do.
  $('go-back').hidden = state.age < -0.5 || shown >= oldestRest(state.pin.until);
  $('go-back').textContent = state.age < 0.5 ? 'Into the past' : 'Go further back';      // at today nothing has been gone back to yet
  $('go-today').hidden = Math.abs(state.age) < 0.5;
  el.goAhead.hidden = state.age > 0.5 || (ahead.data !== null && state.age <= -limitAhead() + 0.5);
  el.goAhead.textContent = state.age < -0.5 ? 'Go further ahead' : 'Into the future';
  // Fit the travel line to the room the card has, once everything else on the card is in place, and only when
  // something on it has changed: while time runs most frames change nothing.
  const holds = [r.main, r.note, travel?.first, travel?.more, $('go-back').hidden, $('go-back').textContent, $('go-today').hidden, el.goAhead.hidden, el.goAhead.textContent].join('|');
  if (holds !== cardHolds) {
    cardHolds = holds;
    fitTravel();
  }
}

// The place's sentence. Where it names something a why card explains, those words open the card.
// The link stays in the page while the words around it change, as they do at every step of time: a press
// that began on it still lands on it, and the keyboard stays where it was.
const IN_A_SENTENCE = [['a shallow sea', 'shallow-sea']];
let mainLink = null;          // { key, link, before, after } while the sentence holds a link
function showMain(text) {
  if (el.main.textContent === text) return;
  const found = IN_A_SENTENCE.find(([words, key]) => text.includes(words) && whyNamed(key));
  if (!found) {
    mainLink = null;
    el.main.textContent = text;
    return;
  }
  const [words, key] = found;
  const at = text.indexOf(words);
  if (mainLink?.key !== key || mainLink.link.parentNode !== el.main) {
    const link = Object.assign(document.createElement('button'), { type: 'button', className: 'link why-inline', textContent: words });
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', () => openWhy(key));
    mainLink = { key, link, before: document.createTextNode(''), after: document.createTextNode('') };
    el.main.replaceChildren(mainLink.before, link, mainLink.after);
  }
  mainLink.before.data = text.slice(0, at);
  mainLink.after.data = text.slice(at + words.length);
}

// The measured age of the sea floor under a pin, while the ages are on the globe: the number its color
// stands for. Read once for each pin, from the picture the colors come from.
function floorUnder(pin) {
  if (!floor.shown || !floor.read) return null;
  if (pin.floorMy === undefined) pin.floorMy = floor.read(pin.lon, pin.lat);
  return pin.floorMy;
}

// The note under the place's sentence. Where its words name a moment of the place's own past, those words are
// a link to it: the same letters in the same places, so the card is laid out exactly as it was. The link's
// address is that moment as a view of the page, which is what a new tab opened from it shows; pressed in
// place, time runs there (ownMoment). A pin placed by device location is left out of the address, as it is
// left out of every other.
let noteShown = null;
function showNote(text, jumps) {
  const pin = state.pin;
  const key = [text, pin.lat, pin.lon, ...jumps.map((jump) => `${jump.words}@${jump.age}`)].join('|');
  if (key === noteShown) return;
  noteShown = key;
  const parts = [];
  let rest = text;
  for (const jump of [...jumps].sort((a, b) => text.indexOf(a.words) - text.indexOf(b.words))) {
    const at = rest.indexOf(jump.words);
    if (at < 0) continue;
    if (at > 0) parts.push(rest.slice(0, at));
    const a = document.createElement('a');
    a.className = 'own-moment';
    a.href = encodeLink({ age: jump.age, pin }) || '#';
    a.dataset.age = String(jump.age);
    a.textContent = jump.words;
    // the name starts with the words on show, and then says what pressing them does
    a.setAttribute('aria-label', `${jump.words}: go to ${jump.kind === 'ice' ? 'the last time it did' : 'that time'}`);
    parts.push(a);
    rest = rest.slice(at + jump.words.length);
  }
  if (rest) parts.push(rest);
  el.note.replaceChildren(...parts);
}

// Goes to a moment of the pinned place's own past that its card names: time runs there in a couple of
// seconds, as it does to a named moment, and on arriving the card says what the link said of it.
function ownMoment(age) {
  if (!state.pin || state.story) return;
  touched();
  if (state.playing) stopPlaying();
  hideToast();
  if (Math.abs(state.target - age) >= 0.5) {
    play(age > state.target ? 1 : -1, { stopAt: age, rate: Math.max(PLAY_RATE, Math.abs(age - state.target) / JUMP_SECONDS), through: true });
  }
  el.card.focus({ preventScroll: true });          // the link pressed goes as soon as time moves
}

// How much of the travel line the card has room for: both sentences, the speed alone, or neither.
//
// It is measured, not worked out from the size of the screen. The page's layout changes in steps as a screen
// gets shorter, so the room left over does not shrink evenly, and a sentence wraps differently for every place
// and time. The one rule: the line never makes the card run past its box, where its buttons would be out of
// sight, and never makes the page longer than the screen. The globe keeps its own floor (styles.css).
//
// Each fit starts from the fullest and steps down, all before the browser draws, so the choice is the same
// whatever was showing before, and only the result is ever seen.
const ROOM = ['both', 'speed', 'none'];
let cardHolds = '';        // what the pinned card held when the line was last fitted to it

function fitTravel() {
  if (el.travel.hidden || el.pinned.hidden) return;
  const over = () => el.card.scrollHeight > el.card.clientHeight || document.documentElement.scrollHeight > window.innerHeight;
  for (let room = 0; ; room += 1) {
    if (el.travel.dataset.room !== ROOM[room]) el.travel.dataset.room = ROOM[room];
    if (room === ROOM.length - 1 || !over()) break;
  }
}

// Screen readers hear the result when time comes to rest, not every step along the way.
// The sentence is worked out for the time that was set, not read off the card: the card is only
// brought up to date on the next frame, and would still describe the time before.
function announce() {
  const age = snapAge(state.target);
  if (age < 0) {
    const s = scenarioNamed(state.scenario);
    const words = `${ageWords(age)}, ${s ? `in the ${s.name} scenario` : 'before the scenarios part'}.`;
    const there = state.pin && ahead.data ? pinAhead(state.pin, turnsAt(-age)) : null;
    el.status.textContent = state.pin ? `${words} ${readoutAhead(state.pin, -age, there ? vecToLonLat(there)[1] : null, s?.name ?? null).main}` : words;
    return;
  }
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

// Measures the pin's path against the mantle, fetching the frame's table first if this is the first pin.
function attachTravel() {
  const pin = state.pin;
  if (!pin) return;
  if (mantle.frame) {
    pin.travel = travelOf(motion, mantle.frame, pin);
    return;
  }
  mantle.loading ??= fetch(`${DATA}frame.json`).then((r) => {
    if (!r.ok) throw new Error(`frame.json: ${r.status}`);
    return r.json();
  }).then((json) => {
    mantle.frame = loadFrame(json);
  }).catch((error) => {
    mantle.loading = null;                       // a failed download is tried again with the next pin
    throw error;
  });
  mantle.loading.then(() => {
    if (state.pin !== pin) return;               // the pin was changed while the table was on its way
    pin.travel = travelOf(motion, mantle.frame, pin);
    offerStory();
    setReadout(pinNow());
    requestFrame();
  }).catch(() => {});                            // without the table the card says where the place was, and no more
}

// Looks up the pin's history, fetching the grid first if this is the first pin, and draws its strip.
function attachSea() {
  const pin = state.pin;
  el.track.classList.toggle('has-pin', Boolean(pin));
  if (!pin) return drawSea();
  const read = () => {
    pin.sea = sea.history(pin.lat, pin.lon);
    const story = seaStory(pin.sea, sea.meta.ages);
    pin.seaSummary = story.line;
    // The moments that line names, as far as the card can go to them. The maps and the plate model are two
    // sources, and for some places the maps reach back further than the model follows the ground: there the
    // card would say "This ground did not exist yet", so the words stay plain words.
    pin.seaJumps = story.jumps.filter((jump) => jump.age <= pin.until);
  };
  if (sea.ready) read();
  else {
    sea.load().then(() => {
      if (state.pin !== pin) return;             // the pin was changed while the grid was on its way
      read();
      drawSea();
      offerStory();
      setReadout(pinNow());
      requestFrame();                            // a postcard on show was drawn without the record
    }).catch(() => {});                          // without the grid the site works as before, with no strip
  }
  drawSea();
}

// The strip under the timeline: one band per stretch of the same reading, from today back to the oldest
// map, or to where the place's ground begins if that is younger. Where the ground begins inside the
// timeline, a mark says so: the start of the strip, or a stroke by itself if the ground is older than the
// maps, with two words beside it where there is room for them.
function drawSea() {
  const pin = state.pin;
  const reads = pin?.sea;
  const strip = reads ? stripOf(reads, sea.meta.ages, pin.until) : null;
  const drawn = Boolean(strip?.spans.length);
  el.sea.hidden = !drawn;
  el.seaLegend.hidden = !drawn;
  el.seaBegins.hidden = true;
  if (!drawn) return;
  // the key lists only what this place has been, "no record" among them
  for (const item of el.seaLegend.children) item.hidden = !strip.spans.some((p) => p.code === Number(item.dataset.code));
  const left = ageToX(strip.oldest);
  el.sea.style.left = `${(left * 100).toFixed(2)}%`;
  el.sea.style.right = '0';
  const kind = ['sea-none', 'sea-land', 'sea-shore', 'sea-shallow', 'sea-deep', 'sea-ice'];
  const within = (age) => ((ageToX(age) - left) / (1 - left)) * 100;
  el.sea.innerHTML = strip.spans.map((p) => {
    const x0 = within(p.to);
    return `<i class="${kind[p.code]}" style="left:${x0.toFixed(2)}%;width:${(within(p.from) - x0).toFixed(2)}%"></i>`;
  }).join('');
  fitBegins();
}

// The mark where a pinned place's ground begins: its right edge stands at that age. It is there only for
// ground younger than the timeline, and only where the row has room for its words to the left of it.
function fitBegins() {
  const pin = state.pin;
  const mark = el.seaBegins;
  if (!pin?.sea || el.sea.hidden || pin.until >= SPAN) {
    mark.hidden = true;
    return;
  }
  const x = ageToX(pin.until);
  mark.hidden = false;
  mark.style.right = `${((1 - x) * 100).toFixed(2)}%`;
  mark.classList.toggle('alone', pin.until > sea.meta.ages[sea.meta.ages.length - 1]);      // older than the maps: the strip starts later, so the mark draws its own stroke
  if (x * el.past.offsetWidth < mark.offsetWidth + 4) mark.hidden = true;
}

// A tap on the globe drops a pin and nothing more: time stays where it is and the globe does not turn.
// A tap is often a way of looking for a place, or of finding a city one has heard of, and a run back
// through time set off by every tap gets in the way of that. The card offers the run; a place picked
// by name, which is a choice and not a search, still gets it at once.
const TAPPED = { run: false, stay: true };

// The place list is fetched at the first touch of the page, so the first tap can come before it is
// in. The tap waits for it, briefly: a pin named "Near Austin" is worth a third of a second.
// A tap on ground is the choice of place from the moment it is made, not from when its pin lands: of
// two taps waiting here the later one wins, and a slow answer to an earlier search gives way to both.
// Resolves to false for a tap that was overtaken while it waited.
async function placesSoon() {
  placeChoice += 1;
  const mine = placeChoice;
  if (!places.rows.length) await Promise.race([places.load().catch(() => {}), new Promise((done) => { setTimeout(done, 900); })]);
  return mine === placeChoice;
}

async function onTap(x, y, byKey = false) {
  touched();
  // A finger taps what is drawn. Enter means the middle of the view as it now is, and the keys that
  // turned it may have come since the last frame was drawn: put the camera there before reading it.
  if (byKey) globe.place();
  const world = globe.fromScreen(x, y);
  // What was tapped is settled here, at the age on screen. The wait below is only for its name:
  // time may be running, and by the end of the wait other ground would lie under the finger.
  const crust = world ? tappedCrust(world) : null;
  if (!crust) return;
  const [lon, lat] = vecToLonLat(crust.present);
  if (!await placesSoon()) return;
  const near = places.rows.length ? places.nearest(lat, lon) : null;
  dropPin(crust, ...spotName(near, lat, lon, TAPPED));
  nameLater(state.pin, lat, lon);
}

// The ground under a tap at the age on screen, as dropPin takes it. Null, with a word to the visitor,
// where there is nothing a pin could hold on to.
function tappedCrust(world) {
  if (state.age < 0) {
    // ahead of today the ground under a finger is a block's: turn it back to find the place it is today
    const under = ahead.turns ? blockUnder(ahead.data, ahead.turns, world) : null;
    const crust = under ? crustToday(mesh, motion, under.present) : null;
    if (!crust) toast('The scenarios move ten blocks of continent. Tap one of them.');
    return crust;
  }
  const hit = findCrust(mesh, globe.rotations, state.age, world);
  if (!hit) toast('That sea floor has since sunk into the mantle. Tap ground that still exists today.');
  else if (hit.since > 0) toast('That piece of crust is gone today. Tap ground that still exists.');
  return hit && !(hit.since > 0) ? hit : null;     // the crust that was tapped, not a second lookup at today's positions
}

// When the list is slow, a tapped pin is named by its coordinates. This gives it its proper name once
// the list arrives, if it is still the pin. Only the name changes: by then the visitor may have set
// time running or the globe turning, and neither is this late answer's to undo.
function nameLater(pin, lat, lon) {
  if (places.rows.length) return;
  places.load().then(() => {
    const found = pin && state.pin === pin ? places.nearest(lat, lon) : null;
    if (!found) return;
    const [name, { subject, context }] = spotName(found, lat, lon);
    Object.assign(pin, { name, subject, context });
    el.pinName.textContent = name;
    el.pinWhere.textContent = context;
    offerStory();            // its story calls the place by its name
    drawnAge = NaN;          // the readout's sentence and the tag on the globe both name the pin, and so does a postcard
    requestFrame();
  }).catch(() => {});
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
  if (card.open) requestFrame();        // the postcard carries the region under the place's name
}

// ---------- camera ----------

function touched() {
  state.idle = false;
}

function easeView(lon, lat, dt, seconds, near = 0.02) {
  const v = globe.view;
  const dLon = ((lon - v.lon + 540) % 360) - 180;
  const dLat = lat - v.lat;
  if (Math.abs(dLon) < near && Math.abs(dLat) < near) return false;
  const k = lessMotion.still ? 1 : 1 - Math.exp(-dt / seconds);
  v.lon = ((v.lon + dLon * k + 540) % 360) - 180;
  v.lat = Math.max(-85, Math.min(85, v.lat + dLat * k));
  return true;
}

// clears: this move ends on a place that was asked for by name and is not followed after, so arriving
// lets the globe's facing back into links. A move that is taken hold of on the way does not arrive.
// slow: a turn to watch, as a story makes between steps, not a quick move to a place just picked.
function flyTo(lon, lat, then, { clears = false, slow = false } = {}) {
  controls.stop();
  state.flight = { lon, lat, then, clears, ease: slow ? 0.5 : 0.22, left: lessMotion.still ? 0 : (slow ? 2.4 : 0.9) };
  requestFrame();
}

function stepFlight(dt) {
  const f = state.flight;
  f.left -= dt;
  const moving = easeView(f.lon, f.lat, dt, f.ease);
  // A move that lets the facing back into links runs until it has truly arrived, not until its time is up.
  if ((f.left <= 0 && !(f.clears && state.viewPrivate && !lessMotion.still)) || !moving) {
    if (lessMotion.still) Object.assign(globe.view, { lon: f.lon, lat: f.lat });
    state.flight = null;
    state.follow = Boolean(state.pin);
    if (f.clears) state.viewPrivate = false;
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
    const age = trackToAge((e.clientX - r.left) / r.width, pastShare);
    // a pull past the fork with no scenario picked stops at the fork, and says why
    if (ahead.data && !state.scenario && age < -FORK - 12) askScenario();
    return snapAge(age);
  };
  // A tag names the period under a mouse pointer, or under a finger while it is down. It stands
  // clear of a fingertip, and stays on the screen at either end of the timeline.
  let tagTimer = 0;
  const showTag = (e) => {
    clearTimeout(tagTimer);
    const r = el.track.getBoundingClientRect();
    const x = Math.max(0, Math.min(r.width, e.clientX - r.left));
    const at = trackToAge(x / r.width, pastShare);
    const s = scenarioNamed(state.scenario);
    // over the future the tag names the scenario, or says what the fork is
    const p = at >= 0 ? periodAtX(x / r.width / pastShare)
      : { name: s?.name ?? (-at <= FORK ? NEAR_FUTURE.name : 'Four scenarios'), color: null };
    const span = at >= 0 ? periodSpan(p) : (s || -at <= FORK ? ageWords(snapAge(Math.max(at, -aheadLimit(state.scenario)))) : 'Pick one to go past the fork');
    if (el.tagName.textContent !== p.name) {
      el.tagName.textContent = p.name;
      el.tagChip.style.background = p.color ?? '';
      el.tagChip.classList.toggle('sketch', !p.color);
    }
    if (el.tagSpan.textContent !== span) el.tagSpan.textContent = span;
    // with a pin placed, the tag also says what that place was at the time under the pointer
    const reads = at >= 0 ? state.pin?.sea : null;
    const then = reads ? readingAt(reads, sea.meta.ages, at) : null;
    el.tagSea.hidden = !reads;
    if (reads) {
      // before its ground formed the place has no reading to give, and the tag says why
      el.tagSea.textContent = at > state.pin.until ? `${state.pin.name}: its ground did not exist yet`
        : then === null ? 'The sea maps do not reach this far back'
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
  const roomy = window.matchMedia('(min-width: 860px) and (min-height: 800px)');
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
    const fine = Math.abs(state.target) < 10 && Math.abs(delta) === 1 ? delta * 0.5 : delta;
    if (delta < 0 && ahead.data && !state.scenario && state.target <= -FORK) askScenario();      // a step past the fork needs a pick first
    setTarget(snapAge(state.target + fine));
    announce();
  };
  const onKey = (e) => {
    // Under an open sheet the keys belong to the sheet, whichever sheet it is: the time behind it stays where it was.
    // And Space on a button presses the button: a button element, or the place's name where it is one (role="button").
    const onButton = e.target instanceof HTMLButtonElement || Boolean(e.target.closest?.('[role="button"]'));
    if (e.target instanceof HTMLInputElement || onButton && e.key === ' ' || document.querySelector('dialog[open]')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.id === 'overlay' && e.key.startsWith('Arrow')) return;       // with the globe in focus the arrows turn it (controls.js)
    const big = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowLeft') stepTime(big);
    else if (e.key === 'ArrowRight') stepTime(-big);
    else if (e.key === 'Home' && e.target === el.track) { stepTime(SPAN - state.target); }       // to the oldest age, from either side of today
    else if (e.key === 'End' && e.target === el.track) { stepTime(state.target > 0 ? -state.target : -FUTURE); }       // to today, then to the end of the future
    else if (e.key === ' ') {
      if (state.playing) stopPlaying();
      else play(state.target === 0 ? 1 : state.lastDirection ?? (state.target < 0 ? -1 : 1));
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

  $('go-back').addEventListener('click', () => {
    const oldest = oldestRest(state.pin?.until ?? SPAN);
    // From today this is the first run again: to Pangaea, or as far back as the ground goes, at the first
    // run's pace. From anywhere else it goes on to the oldest age the ground has, resting at Pangaea on the way.
    if (state.target < 0.5) {
      const stop = Math.min(PANGAEA, oldest);
      play(1, { stopAt: stop, rate: Math.max(4, stop / FIRST_RUN_SECONDS) });
    } else play(1, { stopAt: oldest });
  });
  // Back to today, from either side of it: on a pinned place's card, and beside the time when no place is pinned.
  const backToToday = () => play(state.target > 0 ? -1 : 1, { stopAt: 0, rate: Math.max(PLAY_RATE, Math.abs(state.target) / 2.5) });
  $('go-today').addEventListener('click', backToToday);
  $('when-today').addEventListener('click', backToToday);
  $('stage-today').addEventListener('click', backToToday);
  el.goAhead.addEventListener('click', intoFuture);
  el.scenarios.addEventListener('click', (e) => {
    const key = e.target.closest('.scenario')?.dataset.key;
    if (key) chooseScenario(key);
  });
  // Two of the scenarios gather the continents on the far side of the globe from where they are now.
  el.faceLand.addEventListener('click', () => {
    if (!ahead.turns) return;
    touched();
    const [lon, lat] = landView(ahead.data, ahead.turns);
    state.follow = false;
    flyTo(lon, lat, () => { state.follow = false; });
  });
  $('remove-pin').addEventListener('click', clearPin);
  // A moment the card's note names. With a key held, or another button, the browser does what it does with
  // any link: the address is that moment, in a new tab or window.
  el.note.addEventListener('click', (e) => {
    const link = e.target.closest?.('a.own-moment');
    if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    ownMoment(Number(link.dataset.age));
  });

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
  el.plates.addEventListener('click', () => {
    state.plates = !state.plates;
    if (state.story) state.story.platesWas = state.plates;      // the visitor's own choice outlasts the story's
    showPlatesView();
  });
  // Within the plates view: the sea floor by its age, in place of the plates' tints.
  for (const control of [el.floorAge, el.floorAgeSmall]) {
    control.addEventListener('click', () => {
      state.floorAge = !state.floorAge;
      showFloorAge();
    });
  }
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

  // "Pick one for me": a larger city, drawn here on the device. It is pinned as a place found by name is,
  // and the globe turns to it, but no run sets off: the visitor asked for a place, not yet for its past.
  // What has been drawn is kept in the page's memory for this visit only, so that no place comes up twice
  // and the next comes from another part of the world and another plate.
  const drawn = new Set();
  let lastDraw = { box: null, plate: null };
  $('pick-one').addEventListener('click', async () => {
    touched();
    el.formNote.textContent = '';
    const asked = placeChoice;
    await places.load().catch(() => {});
    if (asked !== placeChoice || el.pick.hidden) return;          // a place was picked another way while the list loaded
    const plateOf = (r) => {
      const crust = crustToday(mesh, motion, lonLatToVec(r.lon, r.lat));
      return crust ? motion.ids[crust.plate] : null;
    };
    const pick = drawPlace(places.rows, { drawn, lastBox: lastDraw.box, lastPlate: lastDraw.plate, plateOf });
    if (!pick) {
      el.formNote.textContent = 'The place list did not load. Check the connection, or tap the globe.';
      return;
    }
    const { row } = pick;
    drawn.add(placeId(row));
    lastDraw = pick;
    el.input.value = '';
    showMatches([]);
    const where = placeLabel(row);
    pinToday(row.lon, row.lat, row.name, { run: false, context: where });
    // The visitor did not choose the name, so a screen reader is told it in full before where the place is.
    el.status.textContent = `Picked for you: ${row.name}, ${where}. ${el.status.textContent}`;
    el.card.focus({ preventScroll: true });          // the button pressed has gone with its face of the card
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

  // The Four futures sheet: a card for each scenario. It opens at the card asked for, or at the top.
  const futures = buildFutures($('futures-body'), { show: showScenario });
  const openFutures = (key = null) => {
    setNoteOpen(false);
    el.futures.showModal();
    const card = futures.at(key);
    if (card) card.scrollIntoView({ block: 'start' });
    else el.futures.scrollTop = 0;
  };
  el.scenarioMore.addEventListener('click', () => openFutures(state.scenario));
  $('about-scenarios').addEventListener('click', () => openFutures());
  $('close-futures').addEventListener('click', () => el.futures.close());
  el.futures.addEventListener('click', (e) => { if (e.target === el.futures) el.futures.close(); });
  el.toast.addEventListener('click', hideToast);        // a notice in the way can be tapped away

  // Stories: a way in from the card when no place is picked, and from the top of the moments sheet.
  // With one story the link starts it. With more it opens the sheet with only the stories in it.
  el.storyOffer.addEventListener('click', () => (STORIES.length === 1 ? startStory(STORIES[0]) : openMoments(true)));
  el.storyBack.addEventListener('click', () => { if (state.story.index > 0) goToStep(state.story.index - 1); });
  el.storyNext.addEventListener('click', storyNext);
  el.storyReturn.addEventListener('click', () => goToStep(state.story.index));
  $('story-leave').addEventListener('click', () => leaveStory());
  // The place's name as the way in to its story is a span, so that it wraps as the name did (styles.css). It
  // answers to the keys a button answers to: Enter as it goes down, Space as it comes up. With no story to
  // start it is not a button, cannot take the focus, and a press on it does nothing.
  el.pinStory.addEventListener('click', startPlaceStory);
  el.pinStory.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    // Space would scroll the page. Enter would press again: the story takes the focus to its Next button as
    // it starts, and the rest of the same key press would land there and skip the first step.
    e.preventDefault();
    if (e.key === 'Enter') startPlaceStory();
  });
  el.pinStory.addEventListener('keyup', (e) => { if (e.key === ' ') startPlaceStory(); });

  // The moments sheet does what its name says first: a row for each named moment, from just ahead of today back
  // into the past. The stories follow under a heading of their own, which says what a story is, so that the two
  // kinds of row are told apart by more than their order.
  const rows = new Map();
  const part = (cls, text) => Object.assign(document.createElement('span'), { className: cls, textContent: text });
  // The stories sit below every moment, so the list opens with a way straight down to them.
  const skipItem = document.createElement('li');
  skipItem.className = 'moments-skip';
  const skip = Object.assign(document.createElement('button'), { type: 'button', className: 'link', id: 'skip-to-stories', textContent: 'Skip to the stories' });
  skipItem.append(skip);
  el.momentList.append(skipItem);
  for (const m of MOMENTS) {
    const row = Object.assign(document.createElement('button'), { type: 'button', className: 'moment' });
    // the name, then the time and what there is to see, as one sentence would say it
    const line = part('moment-line', m.line);
    if (m.age !== 0) line.prepend(part('moment-when', `${ageWords(m.age)[0].toUpperCase()}${ageWords(m.age).slice(1)}.`), ' ');
    row.append(part('moment-name', m.name), line);
    row.addEventListener('click', () => {
      el.moments.close();
      jumpTo(m);
    });
    const item = document.createElement('li');
    item.append(row);
    el.momentList.append(item);
    rows.set(m.key, row);
  }
  const storiesHead = document.createElement('li');
  storiesHead.className = 'moments-part';
  storiesHead.append(Object.assign(document.createElement('h3'), { textContent: 'Stories' }),
    Object.assign(document.createElement('p'), { textContent: 'A story takes you through several moments, one step at a time.' }));
  el.momentList.append(storiesHead);
  // First among the stories, the pinned place's own, where it has one: its row is put in, and filled in, each time the sheet opens.
  const ownItem = document.createElement('li');
  const ownRow = Object.assign(document.createElement('button'), { type: 'button', className: 'moment story-row', id: 'own-story-row' });
  ownRow.addEventListener('click', () => {
    el.moments.close();
    startPlaceStory();
  });
  ownItem.append(ownRow);
  for (const story of STORIES) {
    const row = Object.assign(document.createElement('button'), { type: 'button', className: 'moment story-row' });
    const line = part('moment-line', story.lead);
    line.prepend(part('moment-when', `A story in ${stepsOf(story)}.`), ' ');
    row.append(part('moment-name', story.title), line);
    row.addEventListener('click', () => {
      el.moments.close();
      startStory(story);
    });
    const item = document.createElement('li');
    item.append(row);
    el.momentList.append(item);
  }
  // The way down brings the heading up under the sheet's name, its rule tucked behind that name, and hands the
  // keyboard the first story. It measures the name: on a narrow phone it takes two lines.
  skip.addEventListener('click', () => {
    const name = el.moments.querySelector('.sheet-head').getBoundingClientRect();
    el.moments.scrollTop += storiesHead.getBoundingClientRect().top + storiesHead.clientTop - name.bottom;
    storiesHead.nextElementSibling.querySelector('.story-row').focus({ preventScroll: true });
  });
  // storiesOnly: the sheet as a short list to pick a story from, without the moments or the heading, since its name says what it lists.
  const openMoments = (storiesOnly = false) => {
    setNoteOpen(false);
    const here = storiesOnly ? null : momentAt(state.target);
    const own = storyOf(ownPin());
    if (own) {
      const line = part('moment-line', own.lead);
      line.prepend(part('moment-when', `A story in ${stepsOf(own)}.`), ' ');
      ownRow.replaceChildren(part('moment-name', own.title), line);
      storiesHead.after(ownItem);
    } else ownItem.remove();
    for (const [key, row] of rows) {
      if (key === here?.key) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    }
    el.moments.classList.toggle('stories-only', storiesOnly);
    $('moments-title').textContent = storiesOnly ? 'Pick a story' : 'Jump to a moment';
    el.moments.showModal();
    el.moments.scrollTop = 0;
    if (here) rows.get(here.key).scrollIntoView({ block: 'nearest' });
  };
  $('open-moments').addEventListener('click', () => openMoments());
  // The Sources sheet ends its list of limits with where the site's own words come from.
  fillLimits($('limits'));
  $('close-moments').addEventListener('click', () => el.moments.close());
  el.moments.addEventListener('click', (e) => { if (e.target === el.moments) el.moments.close(); });
  $('share').addEventListener('click', openShare);
  $('close-share').addEventListener('click', () => el.shareSheet.close());
  el.shareSheet.addEventListener('click', (e) => { if (e.target === el.shareSheet) el.shareSheet.close(); });
  el.shareSheet.addEventListener('close', closeShare);
  el.shareLink.addEventListener('click', shareLink);
  el.savePostcard.addEventListener('click', savePostcard);
  $('open-sources').addEventListener('click', () => el.sources.showModal());
  $('close-sources').addEventListener('click', () => el.sources.close());

  const why = $('why');
  // Why cards: each opens from the thing it explains. A card's last answer can point at evidence the globe
  // itself can show, the sea floor by its age or a story; where the page cannot show it now, the card goes
  // without that link. A story is told as written, so a card opened from one offers neither.
  const canSee = (what) => {
    if (state.story) return false;
    if (what.story) return Boolean(storyNamed(what.story));
    return what.layer === 'floor-age' && state.age >= 0 && !NO_KEYS.matches && !floor.shown;
  };
  const seeEvidence = (what, asking = false) => {
    if (asking) return canSee(what);
    why.close();
    if (what.story) return startStory(storyNamed(what.story));
    state.floorAge = true;
    if (state.plates) return showFloorAge();
    state.plates = true;
    return showPlatesView().then(showFloorAge);
  };
  openWhy = (key) => {
    const card = whyNamed(key);
    if (!card) return;
    $('why-title').innerHTML = card.sign ?? '';          // the card's own sign, written in why.js
    $('why-title').append(card.title);
    buildWhy($('why-body'), card, { see: seeEvidence, open: openWhy });
    if (!why.open) why.showModal();
    else $('close-why').focus({ preventScroll: true });          // one card opened from another: the link pressed is gone
    why.scrollTop = 0;
  };
  for (const link of document.querySelectorAll('[data-why]')) link.addEventListener('click', () => openWhy(link.dataset.why));
  $('close-why').addEventListener('click', () => why.close());
  why.addEventListener('click', (e) => { if (e.target === why) why.close(); });
  el.sources.addEventListener('click', (e) => { if (e.target === el.sources) el.sources.close(); });
  // Motion, where the device asks for less of it: off until the visitor turns it on, for this visit.
  el.motion.addEventListener('click', () => lessMotion.choose(lessMotion.still));
  showMotion();
}

// The control is there only where the device asks for less motion. The page's own styles follow the choice too.
function showMotion() {
  const words = motionWords(lessMotion);
  el.motion.hidden = !words.show;
  el.motionName.textContent = words.name;
  el.motionWhy.textContent = words.why;
  el.motion.title = words.title;
  el.motion.setAttribute('aria-pressed', String(words.pressed));
  document.documentElement.classList.toggle('motion-on', lessMotion.asked && lessMotion.chosen);
  // Motion turned off while a run with a named end is under way: a cut to that end, as it would have been
  // had the run begun this way. (A camera move and an easing map finish at the next frame by themselves.)
  if (lessMotion.still && state.playing && state.stopAt !== null) {
    state.target = state.stopAt;
    state.age = state.stopAt;
    stopPlaying(true);
    setPlayButtons();
  }
  requestFrame();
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

// A notice at the foot of the globe. Most go after a few seconds. One that says what to do next where
// time has stopped stays for as long as that is true (stay), and is taken down by hideToast or a tap.
let toastTimer = 0;
// ms: how long it stays, for a notice with more to read than most.
function toast(text, { stay = false, ms = 4200 } = {}) {
  el.toast.textContent = text;
  el.toast.hidden = false;
  el.toast.classList.toggle('standing', stay);
  clearTimeout(toastTimer);
  if (!stay) {
    forkNotice = false;
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, ms);
  }
}

function hideToast() {
  clearTimeout(toastTimer);
  forkNotice = false;
  el.toast.hidden = true;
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
  // the credit names what is on the screen: the past's sources or, ahead of today, the scenarios'
  const past = document.createElement('span');
  past.className = 'credit-past';
  const relief = document.createElement('span');
  relief.className = 'credit-relief';
  relief.append('Land, sea floor, sea and ice history from ', link(byKey('relief')), more);
  past.append('Plate motion from ', link(byKey('motion')), '. ', relief);
  // while the sea floor is colored by its age, the ages' source takes that clause's place, and the
  // clause, shortened, follows where there is room
  if (byKey('floor-age')) {
    const ages = document.createElement('span');
    ages.className = 'credit-floor';
    const also = document.createElement('span');
    also.className = 'credit-more';
    also.append('. Land, sea and ice from ', link(byKey('relief')));
    ages.append('Sea-floor ages from ', link(byKey('floor-age')), also);
    past.append(ages);
  }
  past.append('.');
  const coming = document.createElement('span');
  coming.className = 'credit-ahead';
  if (byKey('future')) coming.append('Future scenarios from ', link(byKey('future')), ", drawn as published. Today's coasts and borders from ", link(byKey('outlines')), '.');
  el.credit.replaceChildren(past, coming);
  el.sourceList.replaceChildren(...sources.map((s) => {
    const div = document.createElement('div');
    div.className = 'source';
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
    div.append(part('h3', s.label), title, part('p', creditLine(s)),
      part('p', s.processing, 'what'));
    return div;
  }));
}

// ---------- a link that restores the view ----------

// Share this view: a sheet with the link to it, and a postcard of it to keep or send.

// The postcard on show: `fresh` once it matches the frame on screen, `making` counts the tries so
// that a slow one cannot overwrite a later one.

// A phone or tablet hands a link or a picture to its own share sheet. Anything else copies or downloads.
const handsOver = (data) => window.matchMedia('(pointer: coarse)').matches && Boolean(navigator.share) && (!navigator.canShare || navigator.canShare(data));

function openShare() {
  if (state.playing) stopPlaying();        // a postcard is of one moment
  const personal = Boolean(state.pin?.personal);
  el.shareLede.textContent = personal
    ? 'The link opens this time. Your location is not in it. The picture does show your pin, and it goes only where you send it.'
    : `Anyone who opens the link lands on this ${state.pin ? 'place and time' : 'time'}.`;
  el.shareLink.textContent = handsOver({ title: 'Drifting Plates', text: 'x', url: location.href }) ? 'Share link' : 'Copy link';
  el.shareNote.textContent = '';
  el.postcard.hidden = true;
  el.postcardWait.hidden = false;
  el.postcardWait.textContent = 'Drawing the postcard';
  el.savePostcard.disabled = true;
  card.open = true;
  card.fresh = false;
  el.shareSheet.showModal();
  requestFrame();
}

// The postcard on show no longer matches the page. It stays in view until the next one is drawn, but cannot be saved.
function holdPostcard() {
  card.file = null;
  card.held ||= document.activeElement === el.savePostcard;       // the button gets the focus back with its picture
  el.savePostcard.disabled = true;
}

function closeShare() {
  card.open = false;
  card.making += 1;
  card.file = null;
  card.held = false;
  card.words = null;
  requestFrame();        // the globe's slow turn, if it was waiting, goes on
  if (card.url) URL.revokeObjectURL(card.url);
  card.url = null;
  el.postcard.removeAttribute('src');
}

// A still of the globe and of what is drawn over it, turned to face the pin and with the whole globe
// in the picture. The stage is put back exactly as it was before the browser next paints.
// now, over: as the frame that has just been drawn had them.
function stillOfGlobe(now, over) {
  const ratio = 2;
  const view = { ...globe.view };
  if (now) {
    const [lon, lat] = vecToLonLat(now);
    globe.view.lon = lon;
    globe.view.lat = Math.max(-70, Math.min(70, lat * 0.85));
  }
  globe.view.zoom = 1;
  const out = document.createElement('canvas');
  out.width = STILL_SIDE * ratio;
  out.height = STILL_SIDE * ratio;
  try {
    globe.resize(STILL_SIDE, STILL_SIDE, ratio);
    overlay.resize(STILL_SIDE, STILL_SIDE, ratio);
    globe.render();
    overlay.draw(...over);
    const c = out.getContext('2d');
    c.drawImage(globe.canvas, 0, 0);          // in the same task as the drawing, while the picture is still there to read
    c.drawImage(overlay.canvas, 0, 0);
  } finally {
    Object.assign(globe.view, view);
    const r = el.stage.getBoundingClientRect();
    globe.resize(r.width, r.height, pixelRatio);
    overlay.resize(r.width, r.height, pixelRatio);
    globe.render();
    overlay.draw(...over);
  }
  return out;
}

// What the postcard says, for the moment and the pin on screen.
function wordsNow(now) {
  const age = snapAge(state.target);
  const pin = state.pin;
  return postcardWords({
    age, pin, latThen: pin && now ? vecToLonLat(now)[1] : null,
    sea: pin && age >= 0 ? seaFor(pin, age) : null, reads: pin?.sea ?? null, ages: sea?.meta?.ages ?? null,
    scenario: scenarioNamed(state.scenario),
  });
}

async function makePostcard(now, over) {
  const turn = (card.making += 1);
  const current = () => card.open && turn === card.making;
  card.busy = true;
  try {
    const words = wordsNow(now);
    let still = null;
    try {
      still = stillOfGlobe(now, over);
    } catch {
      still = null;       // the card is still worth having without the globe beside it
    }
    await Promise.all(FACES.map((face) => document.fonts.load(face))).catch(() => {});
    if (!current()) return;
    const canvas = document.createElement('canvas');
    card.fits = drawPostcard(canvas, words, still, 2).fits;
    card.words = words;
    const blob = await new Promise((done) => { canvas.toBlob(done, 'image/jpeg', 0.92); });
    if (!current()) return;
    if (!blob) {
      el.postcardWait.textContent = 'The postcard could not be drawn on this device. The link still works.';
      return;
    }
    if (card.url) URL.revokeObjectURL(card.url);
    card.url = URL.createObjectURL(blob);
    el.postcard.src = card.url;
    el.postcard.alt = words.alt;
    el.postcard.hidden = false;
    el.postcardWait.hidden = true;
    // If the page has changed while this one was being drawn, it is shown, since it is nearer the page than
    // what was there, but it is not handed over: the next one, begun below, will be.
    if (!card.fresh) return;
    card.file = new File([blob], words.file, { type: 'image/jpeg' });
    el.savePostcard.disabled = false;
    // The focus goes back to the button it was taken from, unless the visitor has since put it somewhere else.
    if (card.held && [document.body, el.shareSheet, el.savePostcard, null].includes(document.activeElement)) el.savePostcard.focus();
    card.held = false;
  } finally {
    card.busy = false;
    if (card.open && !card.fresh) nextFrame();       // something changed meanwhile: the frame to come makes the next one
  }
}

// Hands the link to this view to the visitor: the share sheet on a phone or tablet, the clipboard elsewhere.
async function shareLink() {
  // Not the page's own address: the form of it the host can read, so that the link shows a preview where it is pasted.
  const url = new URL(shareAddress(location.href, linkNow()));
  const personal = Boolean(state.pin?.personal);
  const words = shareWords({
    age: state.target, readout: state.pin ? el.main.textContent : '', personal,
    scenario: scenarioNamed(state.scenario)?.name ?? null, tagline: document.querySelector('.tagline').textContent,
  });
  const data = { title: 'Drifting Plates', text: words, url: url.href };
  if (handsOver(data)) {
    try {
      await navigator.share(data);
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;        // the visitor closed the share sheet
    }
  }
  try {
    await navigator.clipboard.writeText(url.href);
    el.shareNote.textContent = personal || state.viewPrivate ? 'Link copied. Your location is not in it.' : 'Link copied.';
  } catch {
    el.shareNote.textContent = 'Copy the link from the address bar. It keeps this view.';
  }
}

// Hands the postcard over: to the share sheet on a phone or tablet, where Save Image is, and to the
// downloads elsewhere. The picture was made on this device, and this is the only way it leaves.
async function savePostcard() {
  const { file, url } = card;
  if (!file) return;
  if (handsOver({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  el.shareSheet.append(a);
  a.click();
  a.remove();
  el.shareNote.textContent = 'Saved with your downloads.';
}

let linkRestored = false;      // the address is not written until the view it arrived with has been restored
// Which way the globe faces, for a link: left out until the visitor has touched anything, and while it
// could give away a place found by device location.
const linkView = () => (state.idle || state.viewPrivate ? null : { ...globe.view });
const linkNow = () => encodeLink({ age: state.target, pin: state.pin, scenario: state.scenario, view: linkView(), home: homeView });

function saveLink() {
  if (!motion || !linkRestored) return;
  const hash = linkNow();
  if (hash === location.hash) return;
  try {
    history.replaceState(null, '', hash || location.pathname + location.search);
  } catch {
    // an embedding page may forbid changing the address; the view simply is not saved there
  }
}

function restoreFromLink({ age, scenario, pin, view }) {
  // a time ahead of today is restored only if the scenarios loaded; without them the link opens at today
  if (age !== null && (age >= 0 || ahead.data)) {
    if (age < 0) {
      state.scenario = scenario;
      setScenarioUi();
      ahead.turns = turnsAt(-age);
      // with no pin to look at, the view opens on the land, wherever the scenario has taken it
      const [lon, lat] = landView(ahead.data, ahead.turns);
      Object.assign(globe.view, { lon, lat });
    }
    state.target = age;
    state.age = age;
    touched();
  }
  if (pin) {
    const name = pin.name || coordinateName(pin.lat, pin.lon);
    const subject = name.startsWith('Near ') ? `this spot near ${name.slice(5)}` : (pin.name ? undefined : 'this spot');
    if (pinToday(pin.lon, pin.lat, name, { run: false, subject }, pin.plateId)) {
      const [lon, lat] = vecToLonLat(pinNow() ?? state.pin.present);
      Object.assign(globe.view, { lon, lat: lat * 0.85 });
    }
  }
  // The link says which way the globe was turned: open on that, and do not swing round to the pin.
  if (view) {
    Object.assign(globe.view, view);
    state.follow = false;
    touched();
    requestFrame();
  }
}
