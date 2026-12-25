// The four published futures, as the page names and explains them. Where each one puts the
// continents comes from the data bundle (geo/future.js); a test holds the two to each other.
//
// The notes restate the scenarios' own summary by their authors (Green, Davies and Duarte), which
// each note links to. The site ranks none of them: the order is the order the authors list them in.

import { FORK, FUTURE } from './time.js';

export { FORK, FUTURE };

export const SCENARIOS = [
  { key: 'novopangaea', name: 'Novopangaea', ends: 200,
    note: 'The Atlantic keeps widening and the Pacific keeps closing. The continents gather on the far side of the globe from where Pangaea was.' },
  { key: 'pangaea-ultima', name: 'Pangaea Ultima', ends: 250,
    note: 'The Atlantic stops widening and closes. The Americas rejoin Europe and Africa.' },
  { key: 'aurica', name: 'Aurica', ends: 250,
    note: 'The Atlantic and the Pacific both close, and a new ocean opens through Asia. One landmass forms near the equator.' },
  { key: 'amasia', name: 'Amasia', ends: 200,
    note: 'The continents keep drifting north. All but Antarctica gather near the North Pole.' },
];

// Until a scenario is picked, the globe follows the path three of the four share to the fork.
// Any of the three would do: they put no ground more than 13 km apart. Novopangaea is the one that differs.
export const SHARED = 'pangaea-ultima';

export const NEAR_FUTURE = {
  name: 'Before the fork',
  note: `For the next ${FORK} million years, three of the four published scenarios move the continents the same way. Then they part, and the timeline forks.`,
};

export const NOT_A_FORECAST = 'One of four published scenarios, not a forecast.';

export const SCENARIO_MORE = ['four scenarios for the next supercontinent',
  'https://www.weforum.org/stories/2018/12/what-planet-earth-might-look-like-when-the-next-supercontinent-forms-four-scenarios/'];

export const scenarioNamed = (key) => SCENARIOS.find((s) => s.key === key) ?? null;

// How far ahead time may go: to the fork until a scenario is picked, then to where that one ends.
export const aheadLimit = (key) => scenarioNamed(key)?.ends ?? FORK;

// The fork as the timeline draws it: how far above or below the middle line a scenario's branch
// runs, in pixels, `ahead` million years on. The branches leave the shared line at the fork and
// are level with each other some way beyond it.
const SPREAD = 6;
export function branchOffset(key, ahead) {
  const i = SCENARIOS.findIndex((s) => s.key === key);
  if (i < 0) return 0;
  const t = Math.max(0, Math.min(1, (ahead - FORK) / 45));
  return (i - (SCENARIOS.length - 1) / 2) * SPREAD * t * t * (3 - 2 * t) || 0;      // never a negative zero
}
