// The code that runs on the host. Cloudflare serves every file of the built site by itself, without
// calling this; an address with no file comes here. There are three kinds:
//
// 1. A link copied from Share, /at?…. It gets the site's page, with the few lines at its top that a
//    chat or a feed reads for a preview rewritten for the link's place and time (host/preview.js).
//    Nothing about the request is written down or kept, and the answer is never kept either.
// 2. A preview picture that is no longer here. The pictures' folder is named after its contents, so
//    a new set has new addresses, and an app that kept an old address would find nothing. It gets the
//    site's one picture instead.
// 3. Anything else: there is no such page (host/missing.js).

import missing from './missing.js';
import { PATH, previewOf, withPreview } from './preview.js';

const reading = (request) => request.method === 'GET' || request.method === 'HEAD';

async function sharedLink(request, env, url) {
  if (!reading(request)) return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  // one address for a link, so that the page's own files are found beside it and not under /at/
  if (url.pathname !== PATH) return Response.redirect(`${url.origin}${PATH}${url.search}`, 308);
  const page = await env.ASSETS.fetch(new URL('/index.html', url));
  if (!page.ok) return missing.fetch(request, env);
  const headers = new Headers(page.headers);       // the page's own headers, the security ones among them
  headers.set('Cache-Control', 'no-store');        // the address holds a place and a time: no copy of the answer is kept anywhere
  headers.delete('ETag');
  headers.delete('Content-Length');
  const preview = previewOf(url.search, url.origin);
  const body = preview ? withPreview(await page.text(), preview).page : await page.text();
  return new Response(request.method === 'HEAD' ? null : body, { status: 200, headers });
}

async function lostPicture(request, env, url) {
  const picture = await env.ASSETS.fetch(new URL('/share.jpg', url));
  if (!picture.ok) return missing.fetch(request, env);
  const headers = new Headers(picture.headers);
  headers.set('Cache-Control', 'public, max-age=3600');
  headers.delete('ETag');
  return new Response(request.method === 'HEAD' ? null : picture.body, { status: 200, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === PATH || url.pathname === `${PATH}/`) return sharedLink(request, env, url);
    if (reading(request) && /^\/previews\/[^/]+\/[a-z0-9-]+\.jpg$/.test(url.pathname)) return lostPicture(request, env, url);
    return missing.fetch(request, env);
  },
};
