// The only code that runs on the host, and it runs only for an address that has no file.
//
// Cloudflare serves every file of the built site by itself, without calling this. An address with
// no file comes here and gets the "not found" page (public/404.html) with the status 404, and with
// one header that matters: the answer is never kept.
//
// Why that matters. The addresses of built files and data files are told to be kept for a year
// (public/_headers), which is safe because a file's address changes whenever its contents do. But
// for a few seconds after a deploy, some of Cloudflare's locations serve the new site and some the
// old, so a browser can be handed the new page and then ask a location still on the old site for
// the new page's files. If that "not found" were kept for a year like the file it stands in for,
// one unlucky visitor would have a broken page until the next deploy.
export default {
  async fetch(request, env) {
    const page = await env.ASSETS.fetch(new URL('/404.html', request.url));
    const headers = new Headers(page.headers);     // the page's own headers, the security ones among them
    headers.set('Cache-Control', 'no-store');
    headers.delete('ETag');
    return new Response(request.method === 'HEAD' ? null : page.body, { status: 404, headers });
  },
};
