// What a shared link says about itself, for the share sheet of a phone or a message it is pasted into.
//
// The words describe the view the link opens, and nothing the link itself leaves out: a pin placed
// by device location is not in the link, so it is not in the words either.

import { ageWords, snapAge } from './time.js';
import { NOT_A_FORECAST } from './scenarios.js';

// age: million years before today, negative ahead. readout: the sentence the card shows for the pin,
// or '' with no pin. personal: the pin was placed by device location. scenario: its name, or null.
// tagline: the line under the site's name.
export function shareWords({ age, readout = '', personal = false, scenario = null, tagline }) {
  const t = snapAge(age);
  const ahead = t < 0;
  if (readout && !personal) return ahead ? `${readout} ${NOT_A_FORECAST}` : readout;
  if (t === 0) return tagline;
  const when = ageWords(t);
  if (!ahead) return `The continents ${when}.`;
  return `The continents ${when}${scenario ? `, as ${scenario} has them` : ''}. ${NOT_A_FORECAST}`;
}
