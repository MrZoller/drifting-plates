// Reading the data bundle's manifest: for the app's Sources sheet and for the methods page.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// '2026-12-22' as '22 December 2026'.
export function longDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// The manifest lists layers, and several layers can come from one dataset. This is each dataset once,
// in the order it first appears, with what identifies the copy the site was built from.
export function datasetsOf(sources) {
  const seen = new Map();
  for (const s of sources) {
    if (!seen.has(s.record)) seen.set(s.record, { title: s.title, record: s.record, version: s.version, doi: s.doi, retrieved: s.retrieved, license: s.license });
  }
  return [...seen.values()];
}

// Who made a dataset, which version, and on what terms, as one line. Authors' lists end in an initial
// and its full stop, which is kept as the sentence's own.
export function creditLine(s) {
  const authors = s.authors.endsWith('.') ? s.authors : `${s.authors}.`;
  return `${authors} ${s.version ? `Version ${s.version}. ` : ''}License: ${s.license}.`;
}
