# BlackRidge

Cash-offer landing site for selling a house as-is. Static pages in `public/`, a small Python
server for local development, and one serverless function that delivers lead submissions.

## Run locally

```bash
python3 server.py
```

Visit http://localhost:8000. Set `PORT` to change the port.

The development server stores lead submissions in `requests.sqlite3`, outside the public
directory. With no `WEB3FORMS_ACCESS_KEY` or `LEAD_WEBHOOK_URL` set, the browser posts to
`/requests` instead of `/api/lead`, so the whole form works offline and nothing leaves the machine.

## Pages

| Path | What it is |
| --- | --- |
| `/` | Main landing page |
| `/locations/` | Index of every market |
| `/detroit/`, `/grand-rapids/` | Michigan city pages |
| `/ohio/` | Ohio state page |
| `/ohio/cleveland/`, `/ohio/columbus/`, `/ohio/cincinnati/`, `/ohio/toledo/`, `/ohio/dayton/` | Ohio city pages |

Each location page targets five search variations, and has its own title, meta description,
canonical, breadcrumbs, neighborhoods, ZIP codes, local copy and FAQ with `FAQPage` structured data.
`public/sitemap.xml` and `public/robots.txt` are generated with the pages.

## Editing location pages

Never edit `public/<city>/index.html` by hand. Those files are generated. Edit
`data/locations.mjs` (copy, keywords, neighborhoods, ZIPs, FAQs) and run:

```bash
node scripts/build-locations.mjs
```

That rewrites every location page, the `/locations/` index and `sitemap.xml`. Adding a city means
adding an entry to `data/locations.mjs`, then linking it from `nearby` and from the homepage
`#locations` section.

## The offer form

`public/lead.js` builds a full-screen, one-question-at-a-time wizard: address, city/state/ZIP,
condition, timeline, occupancy, asking price, reason, name, contact, review. Steps are defined in
the `STEPS` array, so adding or reordering a question is a data change.

- Chips auto-advance once chosen; text steps advance on Enter or the button.
- Every step validates before moving on, with the error announced through `role="alert"`.
- Browser back steps backwards through the questions, and closing returns you to the page.
- Optional steps carry a Skip control.
- The final screen shows a summary and a consent checkbox before sending.
- A hidden honeypot field and a fill-time measurement are submitted for spam filtering.
- `utm_*`, `gclid` and `fbclid` parameters, the landing page and the referrer travel with the lead.

Start it from any page:

```js
BlackRidge.startLead({ address, city, state: 'MI', source: '/detroit/' })
```

Any element with `data-lead` opens it, and a hero `form#start` submits the typed address straight in.

## Lead delivery

`api/lead.js` is a Vercel serverless function (`POST /api/lead`). It validates and normalises the
payload, drops honeypot submissions, then fans out to whichever destinations are configured, in
parallel. A lead counts as delivered if at least one destination accepts it.

| Variable | Destination |
| --- | --- |
| `WEB3FORMS_ACCESS_KEY` | Emails the lead through [Web3Forms](https://web3forms.com) |
| `LEAD_WEBHOOK_URL` | POSTs the normalised JSON to your own webhook (Google Apps Script, Make, Zapier, n8n) |

Set both in Vercel under **Project → Settings → Environment Variables**. With neither set the
function returns `503` and the browser falls back to `/requests`. `api/lead.js` is never called by
the Python dev server.

## Deploy

Vercel, static output from `public/` plus the `api/` function. `vercel.json` pins
`outputDirectory` and `trailingSlash`, so `/detroit/` is the canonical form and `/detroit`
redirects to it.

Pushing to `main` deploys. Nothing in this repository deploys on its own.

## Known limitations

- The site collects name, email and phone. A privacy notice and a stated retention policy still
  need to be written before running paid traffic.
- Offer timing, fees and agent coverage in the copy must match what is actually delivered before
  launch.
- No analytics are installed; page views and form starts are not measured.
