// Runs the accuracy checks that need only the site's code and the data bundle, and prints the result
// as JSON. The data build calls this as its last step (pipeline/check.py) and adds what needs other
// tools: fresh answers from pyGPlates, the outside web service, and the pictures.
//
// Usage: node site/checks/run.mjs <reference.json> [places-and-ages.json]
//   reference.json        pyGPlates' answers for the point test, written by pipeline/check.py
//   places-and-ages.json  { places: [[name, lon, lat]], ages: [] } to also report where the site puts them

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { knownEvents, loadBundle, pointTest, positions, travelTest } from './accuracy.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const [referencePath, samplePath] = process.argv.slice(2);
if (!referencePath) { console.error('usage: node site/checks/run.mjs <reference.json> [places-and-ages.json]'); process.exit(2); }

const bundle = loadBundle(path.join(here, '..', 'public', 'data', 'v1'));
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const out = {
  point_test: pointTest(bundle, read(referencePath)),
  known_events: knownEvents(bundle, read(path.join(here, 'known-events.json'))),
};
if (out.point_test && read(referencePath).travel) out.travel_test = travelTest(bundle, read(referencePath));
if (samplePath) { const { places, ages } = read(samplePath); out.positions = positions(bundle, places, ages); }
process.stdout.write(`${JSON.stringify(out)}\n`);
