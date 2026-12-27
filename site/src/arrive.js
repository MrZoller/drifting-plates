// A link copied from Share carries the place and time before the # sign, at /at?…, so that the host can
// read them and an app the link is pasted into can show a preview of that time (host/preview.js).
// The page's own address never does: the first thing the page does on arriving by such a link is move
// them behind the # sign, where a browser sends them to no one. It runs before anything else on the
// page, the page counter included, so nothing that runs later can find them in the address.

// The address a page that arrived at pathname + search should show, or null to leave it alone.
export function arrivedAt(pathname, search) {
  if (!/^\/at\/?$/.test(pathname)) return null;
  const state = search.replace(/^\?/, '');
  return `/${state ? `#${state}` : ''}`;
}

if (typeof location !== 'undefined' && typeof history !== 'undefined') {
  const to = arrivedAt(location.pathname, location.search);
  if (to !== null) history.replaceState(history.state, '', to);
}
