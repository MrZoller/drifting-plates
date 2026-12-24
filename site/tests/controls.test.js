import test from 'node:test';
import assert from 'node:assert/strict';
import { Controls } from '../src/globe/controls.js';

// A stand-in for the canvas: keeps the listeners so a test can send pointer events by hand.
function surface() {
  const handlers = {};
  return {
    handlers,
    addEventListener: (type, fn) => { handlers[type] = fn; },
    setPointerCapture: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
  };
}

function setup() {
  const el = surface();
  const view = { lon: 0, lat: 0, zoom: 1 };
  const seen = { grabs: 0, taps: 0, changes: 0 };
  new Controls(el, view, () => 200, {
    change: () => { seen.changes += 1; },
    tap: () => { seen.taps += 1; },
    grab: () => { seen.grabs += 1; },
  });
  const send = (type, pointerId, x, y) => el.handlers[type]({ pointerId, clientX: x, clientY: y, pointerType: 'touch', button: 0 });
  return { view, seen, send };
}

test('a drag past the tap threshold takes hold of the globe once', () => {
  const { view, seen, send } = setup();
  send('pointerdown', 1, 100, 100);
  send('pointermove', 1, 103, 100);
  assert.equal(seen.grabs, 0, 'a few pixels is still a tap');
  send('pointermove', 1, 130, 100);
  send('pointermove', 1, 160, 100);
  assert.equal(seen.grabs, 1);
  assert.notEqual(view.lon, 0);
  send('pointerup', 1, 160, 100);
  assert.equal(seen.taps, 0);
});

test('a pinch takes hold of the globe, and a finger left down afterward keeps turning it', () => {
  const { view, seen, send } = setup();
  send('pointerdown', 1, 100, 100);
  send('pointerdown', 2, 200, 100);
  assert.equal(seen.grabs, 1, 'the second finger landing is the grab');
  send('pointermove', 2, 260, 100);
  assert.ok(view.zoom > 1, 'spreading the fingers zooms in');
  send('pointerup', 2, 260, 100);
  const before = view.lon;
  send('pointermove', 1, 140, 100);
  assert.notEqual(view.lon, before, 'the remaining finger drags');
  send('pointerup', 1, 140, 100);
  assert.equal(seen.grabs, 1);
  assert.equal(seen.taps, 0, 'a pinch never ends as a tap');
});

test('a quick touch without movement is a tap and does not take hold', () => {
  const { seen, send } = setup();
  send('pointerdown', 1, 100, 100);
  send('pointerup', 1, 101, 100);
  assert.equal(seen.taps, 1);
  assert.equal(seen.grabs, 0);
});
