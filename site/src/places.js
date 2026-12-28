// Place search over the bundled list. Nothing typed here leaves the device.
//
// The list comes in two files: places of 100,000 people or more load first, the rest after.

// Lower case, accents dropped, anything that is not a letter or a digit turned into one space.
// Letters that have no plain form, such as the Polish Ł, are kept as they are.
const fold = (s) => s.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Where q starts a word in key: 0 at the very start, a larger number inside, -1 if nowhere.
function wordStart(key, q) {
  for (let at = key.indexOf(q); at >= 0; at = key.indexOf(q, at + 1)) {
    if (at === 0 || key[at - 1] === ' ') return at;
  }
  return -1;
}

export class Places {
  constructor(base) {
    this.base = base;
    this.rows = [];
    this.countries = [];
    this.regions = [];
    this.loading = null;
    this.firstIn = false;
    this.rest = null;
    this.complete = false;      // true once the smaller places are in too
    this.onMore = null;         // called when they arrive
    this.byCountry = new Map();  // country -> { key, capital, largest }
    this.byRegion = new Map();   // "region, country" -> { key, largest }
  }

  // Starts loading if it has not begun. Resolves when the first file is in; the second follows.
  // If the second file failed earlier, calling this again tries it again.
  load() {
    if (!this.loading) {
      this.loading = this.get('places-1.json').then((first) => {
        this.countries = first.countries;
        this.regions = first.regions;
        this.add(first.rows, true);
        this.firstIn = true;
        this.more();
      });
      this.loading.catch(() => { this.loading = null; });      // a failed start can be tried again
    } else if (this.firstIn) {
      this.more();
    }
    return this.loading;
  }

  // Fetch the smaller places, once. A failure is forgotten, so that a later call can try again.
  more() {
    if (!this.complete && !this.rest) {
      this.rest = this.get('places-2.json').then((more) => {
        this.add(more.rows);
        this.complete = true;
        this.onMore?.();
      }).catch(() => {
        this.rest = null;
      });
    }
    return this.rest;
  }

  get(name) {
    return fetch(`${this.base}${name}`).then((r) => {
      if (!r.ok) throw new Error(`${name}: ${r.status}`);
      return r.json();
    });
  }

  // Resolves when loading has finished, whether or not the smaller places arrived.
  async whenComplete() {
    try {
      await this.load();
      await this.more();
    } catch {
      // nothing loaded; `complete` stays false
    }
  }

  // A row ends in 1 for a country's capital, and in 2 for any other place that "Pick one for me" may draw.
  // A capital may be drawn too if it is in the first file, which holds the places of 100,000 people or more.
  add(rows, large = false) {
    for (const [name, plain, region, country, lat, lon, thousands, kind] of rows) {
      const capital = kind === 1;
      // a place is found by its own name and by its plain-letter spelling: Łódź and Lodz
      const keys = [...new Set([fold(name), fold(plain || name)])].filter(Boolean);
      const row = { name, keys, region: region >= 0 ? this.regions[region] : '', country: this.countries[country], lat, lon, thousands, capital, draw: large && (kind === 1 || kind === 2) };
      this.rows.push(row);
      // what a search for a country or a region offers: the capital, or the largest place
      let c = this.byCountry.get(row.country);
      if (!c) this.byCountry.set(row.country, (c = { key: fold(row.country), capital: null, largest: row }));
      if (capital) c.capital = row;
      if (thousands > c.largest.thousands) c.largest = row;
      if (row.region && row.region !== row.name) {
        const label = `${row.region}, ${row.country}`;
        const r = this.byRegion.get(label);
        if (!r) this.byRegion.set(label, { key: fold(row.region), largest: row });
        else if (thousands > r.largest.thousands) r.largest = row;
      }
    }
  }

  // Places that stand for a country or a region whose name matches: "Kenya" offers Nairobi.
  areas(q) {
    if (q.length < 3) return [];
    const found = [];
    for (const [country, c] of this.byCountry) {
      const at = wordStart(c.key, q);
      if (at < 0) continue;
      const row = c.capital ?? c.largest;
      found.push({ ...row, via: c.capital ? `Capital of ${country}` : `Largest city in ${country}`, rank: (at === 0 ? 0 : 1) + (c.key === q ? -1 : 0), size: c.largest.thousands });
    }
    for (const [label, r] of this.byRegion) {
      const at = wordStart(r.key, q);
      if (at < 0) continue;
      found.push({ ...r.largest, via: `Largest city in ${label}`, rank: (at === 0 ? 0.5 : 1.5) + (r.key === q ? -1 : 0), size: r.largest.thousands });
    }
    return found.sort((a, b) => a.rank - b.rank || b.size - a.size).slice(0, 3);
  }

  // Best matches for what has been typed: names that start with it first, larger places first.
  // "san antonio, texas" also works: words after a comma must appear in the region or country.
  search(text, limit = 6) {
    const [first, ...rest] = text.split(',');
    const q = fold(first);
    if (q.length < 2) return [];
    const extra = rest.map(fold).filter(Boolean);
    const starts = [];
    const inside = [];
    const exact = [];
    for (const r of this.rows) {
      let best = -1;
      for (const key of r.keys) {
        const at = wordStart(key, q);
        if (at >= 0 && (best < 0 || at < best)) best = at;
      }
      if (best < 0) continue;
      if (extra.length && !extra.every((w) => fold(`${r.region} ${r.country}`).includes(w))) continue;
      if (best > 0) inside.push(r);
      else if (r.keys.includes(q)) exact.push(r);
      else starts.push(r);
    }
    const bySize = (a, b) => b.thousands - a.thousands;
    exact.sort(bySize);
    const others = starts.sort(bySize);
    // A country or region by that name comes right after any place with exactly that name.
    const seen = new Set();
    const out = [];
    for (const r of [...exact, ...(extra.length ? [] : this.areas(q)), ...others, ...inside.sort(bySize)]) {
      const id = `${r.name}|${r.lat}|${r.lon}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(r);
      if (out.length === limit) break;
    }
    return out;
  }

  // The nearest listed place within maxKm of a point, for naming a tapped spot.
  // The closest listed place within maxKm, or the closest one that passes `only` when it is given.
  nearest(lat, lon, maxKm = 80, only = null) {
    let best = null;
    let bestKm = maxKm;
    const cosLat = Math.cos((lat * Math.PI) / 180);
    for (const r of this.rows) {
      const dLat = r.lat - lat;
      if (Math.abs(dLat) > 1.5) continue;
      if (only && !only(r)) continue;
      const dLon = (((r.lon - lon + 540) % 360) - 180) * cosLat;
      const km = 111.2 * Math.hypot(dLat, dLon);
      if (km < bestKm) {
        bestKm = km;
        best = r;
      }
    }
    return best ? { place: best, km: bestKm } : null;
  }
}

// The state or province and the country, or the country alone where the region would only repeat the
// place's name or the country's: "Reunion", not "Reunion, Reunion".
export function placeLabel(r) {
  return r.region && r.region !== r.name && r.region !== r.country ? `${r.region}, ${r.country}` : r.country;
}
