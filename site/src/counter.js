// The page counter. On the site's own domain the host adds Cloudflare Web Analytics to each page.
//
// Left to itself, its script reports a page view every time the page's address changes. Here the
// address changes whenever the place, the time or the view does, so each of a visitor's moves would
// be reported: not where to, since the script drops what follows the # sign, but that it happened,
// and when. The rehearsal's short visit sent 16 reports that way, where 6 pages were opened.
//
// This asks the script to report a page once, when it is opened. It reads this object before it
// starts. passes/counter.py rehearses that with Cloudflare's script as it is served today, and
// passes/host.py checks it on the site's own domain, so a change on Cloudflare's side is noticed.
if (typeof window !== 'undefined') window.__cfBeacon = { ...window.__cfBeacon, spa: false };
