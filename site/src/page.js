// The reading pages, About and Methods. They are plain documents: this fills in the two parts of the
// methods page that are generated, so that they cannot drift from the app or from the data.
//   - what to keep in mind: the same list the app's Sources sheet shows (limits.js);
//   - what each layer is made from, and the versions: the data bundle's own manifest.
import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/instrument-sans/index.css';
import './pages.css';
import './counter.js';
import { DATA_DIR } from './data-dir.js';
import { fillLimits } from './limits.js';
import { creditLine, datasetsOf, longDate } from './manifest.js';

const $ = (id) => document.getElementById(id);
const node = (tag, text, className) => {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text) n.textContent = text;
  return n;
};
const link = (href, text) => Object.assign(node('a', text), { href, rel: 'noopener' });

// A link can point into the page (methods.html#report). The browser jumps there before the generated
// parts have their height, so the page jumps again once they do, unless the reader has already moved.
let moved = false;
for (const kind of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(kind, () => { moved = true; }, { once: true, passive: true });
const settle = () => {
  if (!moved && location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
};

if ($('limits')) fillLimits($('limits'));
if ($('layers')) {
  fetch(`${import.meta.env.BASE_URL}${DATA_DIR}manifest.json`)
    .then((reply) => (reply.ok ? reply.json() : Promise.reject(new Error(String(reply.status)))))
    .then(showManifest)
    .catch(() => {
      $('layers').replaceChildren(node('p', 'The list of datasets did not load. The notice of licenses on GitHub holds the same list.'));
      $('bundle').textContent = 'The versions did not load. The notice of licenses on GitHub names each dataset.';
      $('versions').hidden = true;
    })
    .then(settle);
}

function showManifest(manifest) {
  $('layers').replaceChildren(...manifest.sources.map((s) => {
    const div = node('div', '', 'layer');
    const title = node('p');
    title.append(link(s.record, s.title));
    div.append(node('h3', s.label), title, node('p', creditLine(s)), node('p', s.processing, 'what'));
    return div;
  }));
  $('bundle').textContent = `The data the site is showing is bundle ${manifest.version}, built on ${longDate(manifest.built)}.`;
  const rows = datasetsOf(manifest.sources).map((d) => {
    const tr = node('tr');
    const name = node('td');
    name.append(link(d.record, d.title));
    // each cell carries its column's name, which a phone shows in place of the table's head
    const cells = [['Version', d.version || 'Not numbered'], ['DOI', d.doi || 'None'], ['Fetched', d.retrieved ? longDate(d.retrieved) : 'Not recorded'], ['License', d.license]].map(([label, text]) => {
      const td = node('td', text);
      td.setAttribute('data-label', label);
      return td;
    });
    tr.append(name, ...cells);
    return tr;
  });
  $('versions').querySelector('tbody').replaceChildren(...rows);
}
