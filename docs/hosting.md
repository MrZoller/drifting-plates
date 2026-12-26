# Hosting

How Drifting Plates is put on the internet, what the host is told to do, and the steps that have to be done by hand in the Cloudflare account. Phase 4, part 5.

## In short

- **Where.** Cloudflare, as a Worker that serves static files. Cloudflare [recommends this over Pages for new projects](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/), and requests for static files [are free](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/).
- **How it gets there.** Cloudflare builds the site from this repository on every push to `main` and deploys it. Nothing is uploaded by hand, and no key is stored on GitHub.
- **The data.** The data bundle is in the repository, in `site/public/data/v1`, and is deployed with the site. The spec first put it in a separate store (R2). At 7 MB in 25 files that bought nothing, and it would have meant a second address, an upload key and a way for code and data to fall out of step.
- **Private first.** Until the domain is pointed at it, the site lives at the `workers.dev` address Cloudflare gives every Worker. That address is linked from nowhere and tells search engines to stay away. Anyone who has the address can open it.

## What is in the repository

| File | What it does |
| --- | --- |
| `site/wrangler.jsonc` | Tells Cloudflare what to deploy: the built site in `site/dist`, and one small script |
| `site/public/_headers` | What a browser may keep and for how long, the security headers, and "noindex" on `workers.dev` |
| `site/public/_redirects` | Second addresses: the front page at `/`, the reading pages at `/about` and `/methods` |
| `site/public/404.html` | The page for an address with no file |
| `site/public/robots.txt` | Lets crawlers in, so that they can read the "noindex" where it is set, and names the site map |
| `site/public/sitemap.xml`, `site.webmanifest`, `share.jpg` | The three pages for search engines, the home-screen icon for Android, and the picture a shared link shows |
| `site/host/missing.js` | The one script that runs on the host. It answers for addresses that have no file |
| `site/.node-version` | The version of Node the build uses, on Cloudflare and on GitHub alike |
| `site/vite.config.js` | Serves the data bundle from a folder named after its contents |
| `passes/host.py` | Asks a deployed address whether it is served as these files say |

## What the host is told

- **Built files and data files may be kept for a year.** Each has an address that changes when its contents change. Vite names every built file after its contents. The data bundle is served from a folder named after its manifest, which lists the SHA-256 of every other file in it: `data/a003e8894d94b9d1/` for the bundle of 25 December 2026. A rebuilt bundle gets a new folder by itself, and a deploy that changes only code leaves every data address as it was.
- **Pages are checked for a newer copy every time.** That is the host's default and is left alone.
- **A missing address answers 404, and that answer is never kept.** This is what the script is for. A deploy takes [up to a few seconds to reach every Cloudflare location](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/), so for a moment a browser can be handed the new page by one location and ask another, still on the old site, for the new page's files. Tried on Cloudflare's local server, the "keep for a year" rule marked that "not found" answer too. One unlucky visitor would have kept a broken page until the next deploy. So every address with no file goes to `site/host/missing.js`, which sends the not-found page with `Cache-Control: no-store`.
- **Pages keep their file names.** `about.html` is served as `about.html`, with no redirect, the same as on any other server. `/`, `/about` and `/methods` serve the same pages without sending the browser anywhere.
- **Every answer carries the security headers.** Scripts may come only from the site itself and from Cloudflare's page counter. No inline script, no `eval`. The site may not be framed by another site. The device's location may be asked for only by the site itself. A browser that has been to the site once is told to use HTTPS for a year.
- **A `workers.dev` address is kept out of search engines.** That covers the Worker's own address and the address of every branch preview. The site's own domain never carries that header.
- **Every other branch gets a preview.** Cloudflare builds each branch that is not `main` and serves it at an address of its own, `<branch>-drifting-plates.<your-subdomain>.workers.dev`, with a comment on the pull request. It refuses to without a `previews` block in `wrangler.jsonc`; the block is empty, because a preview is the same static files and the same script. A preview is public to anyone who has its address, and carries "noindex" like every `workers.dev` address.

## Counting visits

The spec asks for analytics without cookies. [Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/) uses no cookies and no local storage, and does not fingerprint visitors. For a domain that runs through Cloudflare it can be [switched on for the hostname, and Cloudflare adds its script to each page](https://developers.cloudflare.com/web-analytics/get-started/). The content policy in `_headers` already allows that one script and its reports, as [Cloudflare's own table says a policy must](https://05bf19d8.preview.developers.cloudflare.com/fundamentals/reference/policies-compliances/content-security-policies/).

It is not switched on yet. It belongs with the domain: at the private address the only visitors are the people building the site. "Going public", below, has the step, and what the counter was found to report.

## One-time setup in the Cloudflare account

Done on 26 December 2026. The steps are kept here for the record, and for anyone who hosts a copy. They need the account's owner, and follow [Cloudflare's guide to connecting a repository](https://developers.cloudflare.com/workers/ci-cd/builds/).

1. In the Cloudflare dashboard, open **Workers & Pages** and choose **Create application**.
2. Choose **GitHub**. If asked, sign in to GitHub and give Cloudflare's app access to the `drifting-plates` repository. The repository is private, so it has to be granted by name.
3. Pick the `drifting-plates` repository.
4. Fill in the settings:
   - **Project name:** `drifting-plates`. It has to match the name in `site/wrangler.jsonc`, or the build fails.
   - **Production branch:** `main`. The form may not ask: `main` is what it uses when it does not.
   - **Root directory:** `site`. The form labels it **Path**.
   - **Build command:** `npm run build`.
   - **Deploy command:** leave it as `npx wrangler deploy`.
   - **API token:** let Cloudflare create one. It stays inside Cloudflare.
   - **Preview command:** leave it as it is. If builds for other branches are offered, turn them on: each pull request then gets its own address.
5. Choose **Save and Deploy**. The first build takes a minute or two.
6. Note the address it ends with: `drifting-plates.<your-subdomain>.workers.dev`.

Nothing else needs setting. Do not add a custom domain yet: that is part 6.

## Checking a deployed address

```
python3 passes/host.py https://drifting-plates.<your-subdomain>.workers.dev
```

It needs only Python for everything but its last check, which opens the site in a browser and needs Playwright. It reports, and records in `passes/results/host.json`:

1. Every data file is there and is byte for byte the file the manifest describes. The packed files arrive as packed, and the text files compressed on the way.
2. What a first visit fetches by itself stays inside the speed pass's budget, weighed as this host sends it.
3. Built files and data files may be kept for a year, and pages may not.
4. Six addresses with no file, asked three ways each, answer 404 and `no-store`. The files that only instruct the host are not served.
5. The second addresses serve their pages.
6. The security headers are on pages, files and the not-found answer.
7. A `workers.dev` address says "noindex" on every answer, and any other address never does.
8. Each page names its official address and the picture for shared links, and that picture, the site map and the home-screen icons are all there.
9. In a browser: the globe draws, a pin drops, time runs, the reading pages open, nothing is refused by the content policy, and no request goes to any other host. On the site's own domain the page counter is allowed, and what it reports is read.

The record names the kind of address that was asked, never the address.

To try the rules before a deploy, serve the built site with Cloudflare's own local server and ask that:

```
cd site && npm run build && npm run host      # Cloudflare's local server, at http://127.0.0.1:8787
python3 passes/host.py http://127.0.0.1:8787
```

GitHub does this on every pull request, without the browser check.

## Day to day

- **A change to the site.** Merge it into `main`. Cloudflare builds and deploys it.
- **A new data bundle.** Run `python3 pipeline/build.py`, which rebuilds `site/public/data/v1` and runs the accuracy checks. Commit the whole folder. The build serves it from a new folder by itself. A tab left open from before the deploy will find its old data folder gone and has to be reloaded.
- **A bad deploy.** In the dashboard, open the Worker, then **Deployments**, and roll back to the version before. Or revert the commit on `main`.
- **Old previews.** A preview stays after its branch is merged. Delete it in the dashboard, under the Worker's previews, or with `npx wrangler preview delete --name <branch>`.
- **What it costs.** Static files are free to serve. The script runs only for addresses with no file, which counts against the free plan's daily allowance of Worker requests. If that ran out, missing addresses would get Cloudflare's own error page. Every real file would still be served.

## Going public

Part 6. The repository's side is done: the pages name their official address, a shared link has a picture, there is a site map and a home-screen icon, HTTPS is asked for by header, and the About page says what the site knows about a visitor. These steps are in the accounts and need their owner. The order matters only in that the domain comes before the page counter.

1. **The contact address.** In Google Workspace, add `driftingplates.com` as a domain of the existing account, and give it the address `contact@driftingplates.com`. Google's setup lists the mail records it wants. Add them in Cloudflare, under the domain's DNS records, with the proxy off. Then send a message to the address and reply from it.
2. **The domain.** In Cloudflare, open **Workers & Pages**, then the `drifting-plates` Worker, then **Settings**, **Domains & Routes**, **Add**, **Custom Domain**, and enter `driftingplates.com`. Cloudflare [makes the DNS record and the certificate itself](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). The site is public from this moment.
3. **The page counter.** In Cloudflare, open **Web Analytics**, choose **Add a site**, and pick `driftingplates.com`. Cloudflare then adds its script to each page.
4. **Failure reports.** For a domain of its own, Cloudflare's `report-to` and `nel` headers [have a switch](https://developers.cloudflare.com/network-error-logging/get-started/): on the account's home page, under **Network**, **Network Error Logging Monitoring**. Off is the simpler thing to describe on the About page, and the site has no use for the reports.
5. **Check it.** `python3 passes/host.py https://driftingplates.com`. On the site's own domain the pass expects no "noindex", allows the page counter and nothing else from outside, and reads what the counter reports.
6. **The repository.** On GitHub, under the repository's settings, change its visibility to public. Before that, read the sweep in the Phase 4 report.

`www.driftingplates.com` is not set up. It can be added later as a second custom domain with a redirect to the bare name.

### What the page counter is told

The About page says the counter is not told the place or the time a visitor is looking at. Both live in the page's address after the `#` sign. That is true of Cloudflare's script as it stood on 26 December 2026 (version 2026.10.1): before it reports an address, its own or the one a visitor came from, it removes everything from the `?` and the `#` on. Cloudflare can change its script, so the host pass reads the reports themselves on each run against the domain and fails if an address in one carries a `?` or a `#`.

## Not done here

- A link-preview picture made for each shared link. Every link shows the same picture for now.
- The spec plans a small function at the edge to draw that picture for each link. The script that answers for missing addresses is the place it would go.
- The repository is still private, so the links on the site to its code and its licenses lead nowhere for a visitor until part 6.
