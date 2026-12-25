// The "Four futures" sheet: one card per scenario, read top to bottom like the Sources sheet.
//
// It is one scrolling page, not tabs. Reading about a scenario is not picking it, so the sheet never
// changes what the globe shows by being opened or scrolled; each card has its own button for that.

import { SCENARIOS } from './scenarios.js';
import { FOUR_FUTURES, PAPER, SCENARIO_CARDS, SUMMARY } from './scenario-cards.js';

const node = (tag, text, className) => {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (className) n.className = className;
  return n;
};

const link = ([label, href]) => {
  const a = node('a', label);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
};

// body: the element the cards go in. show(key): called when a card's button asks for its scenario
// on the globe. Returns { at(key) }: the card element for a scenario, to scroll to.
export function buildFutures(body, { show }) {
  const cards = new Map();
  const intro = node('div', '', 'futures-intro');
  for (const p of FOUR_FUTURES.intro) intro.append(node('p', p));
  // the four at a glance, by the one thing that tells them apart; each row goes to its card
  const glance = node('ul', '', 'futures-glance');
  for (const s of SCENARIOS) {
    const li = node('li');
    const jump = node('button', '', 'link');
    jump.type = 'button';
    const closes = SCENARIO_CARDS[s.key].closes;
    jump.append(node('b', s.name), `: ${closes[0].toLowerCase()}${closes.slice(1)}`);
    jump.addEventListener('click', () => cards.get(s.key).scrollIntoView({ block: 'start', behavior: 'smooth' }));
    li.append(jump);
    glance.append(li);
  }
  body.append(intro, glance);

  for (const s of SCENARIOS) {
    const c = SCENARIO_CARDS[s.key];
    const card = node('section', '', 'future-card');
    card.id = `future-${s.key}`;
    const steps = node('ol');
    for (const step of c.steps) steps.append(node('li', step));
    const proposed = node('p', c.proposed[0]);
    if (c.proposed[1]) proposed.append(' ', link(['Read that paper', c.proposed[1]]), '.');
    const button = node('button', `Show ${s.name} on the globe`, 'quiet');
    button.type = 'button';
    button.addEventListener('click', () => show(s.key));
    card.append(node('h3', s.name), node('p', `${c.closes}.`, 'future-closes'),
      node('h4', 'It assumes'), node('p', c.assumes),
      node('h4', 'What would have to happen'), steps,
      node('h4', 'Where it ends'), node('p', c.ends),
      node('h4', 'Where it comes from'), proposed);
    if (c.view) card.append(node('p', c.view));
    card.append(button);
    cards.set(s.key, card);
    body.append(card);
  }

  const made = node('section', '', 'future-made');
  const list = node('ul', '', 'limits');
  for (const line of FOUR_FUTURES.made) list.append(node('li', line));
  const read = node('ul', '', 'limits');
  for (const source of [PAPER, SUMMARY]) {
    const li = node('li');
    li.append(link(source));
    read.append(li);
  }
  made.append(node('h3', 'How the four were made'), list, node('p', 'Each of the four is a published scenario, not a forecast.', 'future-closes'),
    node('h3', 'To read more'), read);
  body.append(made);
  return { at: (key) => cards.get(key) ?? null };
}
