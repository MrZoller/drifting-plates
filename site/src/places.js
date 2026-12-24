// Place search over the bundled list. Nothing typed here leaves the device.
//
// The list comes in two files: places of 100,000 people or more load first, the rest after.

const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export class Places {
  constructor(base) {
    this.base = base;
    this.rows = [];
    this.countries = [];
    this.regions = [];
    this.loading = null;
    this.rest = null;
    this.complete = false;      // true once the smaller places are in too
    this.onMore = null;         // called when they arrive
  }

  // Starts loading if it has not begun. Resolves when the first file is in; the second follows.
  load() {
    if (!this.loading) {
      const get = (name) => fetch(`${this.base}${name}`).then((r) => {
        if (!r.ok) throw new Error(`${name}: ${r.status}`);
        return r.json();
      });
      this.loading = get('places-1.json').then((first) => {
        this.countries = first.countries;
        this.regions = first.regions;
        this.add(first.rows);
        this.rest = get('places-2.json').then((more) => {
          this.add(more.rows);
          this.complete = true;
          this.onMore?.();
        }).catch(() => {});
      });
      this.loading.catch(() => { this.loading = null; });      // a failed start can be tried again
    }
    return this.loading;
  }

  // Resolves when loading has finished, whether or not the smaller places arrived.
  async whenComplete() {
    try {
      await this.load();
      await this.rest;
    } catch {
      // nothing loaded; `complete` stays false
    }
  }

  add(rows) {
    for (const [name, plain, region, country, lat, lon, thousands] of rows) {
      this.rows.push({ name, key: fold(plain || name), region: region >= 0 ? this.regions[region] : '', country: this.countries[country], lat, lon, thousands });
    }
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
    for (const r of this.rows) {
      const at = r.key.indexOf(q);
      if (at < 0) continue;
      if (extra.length && !extra.every((w) => fold(`${r.region} ${r.country}`).includes(w))) continue;
      if (at === 0) starts.push(r);
      else if (r.key[at - 1] === ' ') inside.push(r);
    }
    const bySize = (a, b) => b.thousands - a.thousands;
    const exact = starts.filter((r) => r.key === q).sort(bySize);
    const others = starts.filter((r) => r.key !== q).sort(bySize);
    return [...exact, ...others, ...inside.sort(bySize)].slice(0, limit);
  }

  // The nearest listed place within maxKm of a point, for naming a tapped spot.
  nearest(lat, lon, maxKm = 80) {
    let best = null;
    let bestKm = maxKm;
    const cosLat = Math.cos((lat * Math.PI) / 180);
    for (const r of this.rows) {
      const dLat = r.lat - lat;
      if (Math.abs(dLat) > 1.5) continue;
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

export function placeLabel(r) {
  return r.region && r.region !== r.name ? `${r.region}, ${r.country}` : r.country;
}
