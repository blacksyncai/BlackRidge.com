import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITE, locations } from '../data/locations.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const PUBLIC = join(ROOT, 'public')

const escapeHtml = value =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const header = () => `<header>
<a class="brand" href="/" aria-label="BlackRidge home"><svg viewBox="0 0 54 36" fill="currentColor" aria-hidden="true"><path d="M0 33 21 2l6 9-15 22zm17 0L35 6l19 27H42l-7-11-7 11z"/></svg>BlackRidge</a>
<nav id="links"><a href="/#how">How it works</a><a href="/#why">Why BlackRidge</a><a href="/locations/">Locations</a><a href="/#faq">FAQs</a></nav>
<button class="dark" data-lead>Get my offer <span>→</span></button>
<button id="menu" aria-controls="links" aria-expanded="false" aria-label="Menu">☰</button>
</header>`

const footer = () => `<footer>
<div class="foot-grid">
<div>
<p class="foot-brand">BlackRidge</p>
<p class="foot-note">We buy houses as-is for cash. Offers in ${SITE.offerWindow}, no agent commissions, no obligation.</p>
</div>
<nav class="foot-links" aria-label="Locations">
<p>Where we buy</p>
${locations.map(location => `<a href="${location.path}">${escapeHtml(location.city)}${location.type === 'state' ? '' : ', ' + location.stateAbbr}</a>`).join('\n')}
</nav>
</div>
<p class="foot-legal">© BlackRidge. Cash offers are subject to a walkthrough and clear title. Nothing here is an offer to buy a specific property. <a href="/">Back to top ↑</a></p>
</footer>`

const breadcrumbs = location => {
  const trail = [{ name: 'Home', path: '/' }]
  if (location.type === 'city') {
    if (location.slug.startsWith('ohio/')) trail.push({ name: 'Ohio', path: '/ohio/' })
  }
  trail.push({ name: location.city, path: location.path })
  return trail
}

const breadcrumbHtml = location => {
  const trail = breadcrumbs(location)
  const items = trail.slice(0, -1).map(item => `<a href="${item.path}">${escapeHtml(item.name)}</a>`)
  items.push(`<span aria-current="page">${escapeHtml(location.city)}</span>`)
  return `<nav class="crumbs" aria-label="Breadcrumb">${items.join('<span class="sep">/</span>')}</nav>`
}

const structuredData = location => {
  const trail = breadcrumbs(location)
  const graph = [
    {
      '@type': 'LocalBusiness',
      '@id': `${SITE.url}/#business`,
      name: SITE.name,
      url: SITE.url,
      description: SITE.tagline,
      priceRange: '$$',
      areaServed: {
        '@type': 'AdministrativeArea',
        name: `${location.city}${location.type === 'state' ? '' : ', ' + location.state}`
      }
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: SITE.url + item.path
      }))
    },
    {
      '@type': 'FAQPage',
      mainEntity: location.faqs.map(faq => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: { '@type': 'Answer', text: faq.a }
      }))
    }
  ]
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2)
}

const keywordList = location => `<ul class="kw">
${location.keywords.map(keyword => `<li>${escapeHtml(keyword)}</li>`).join('\n')}
</ul>`

const areasServed = location => {
  if (location.type === 'state') {
    const cities = locations.filter(item => item.slug.startsWith('ohio/'))
    return `<section class="block areas">
<h2>Cities we buy in across Ohio</h2>
<div class="city-grid">
${cities.map(city => `<a class="city-card" href="${city.path}">
<strong>${escapeHtml(city.city)}</strong>
<span>${escapeHtml(city.county ?? city.state)}</span>
<em>Sell my house fast in ${escapeHtml(city.city)} →</em>
</a>`).join('\n')}
</div>
<p class="areas-note">Outside these cities? Send the address anyway. If we cannot help directly we will tell you who can.</p>
</section>`
  }
  return `<section class="block areas">
<h2>Neighborhoods we buy in ${escapeHtml(location.city)}</h2>
<p class="lede">We buy in every part of ${escapeHtml(location.county ?? location.city)}, including these neighborhoods:</p>
<ul class="chips">
${location.neighborhoods.map(area => `<li>${escapeHtml(area)}</li>`).join('\n')}
</ul>
<h3 class="zips-title">ZIP codes we buy in</h3>
<p class="zips">${location.zips.map(zip => `<span>${zip}</span>`).join(' ')}</p>
</section>`
}

const nearbyLinks = location => {
  const links = location.nearby
    .map(slug => locations.find(item => item.slug === slug))
    .filter(Boolean)
  if (!links.length) return ''
  return `<section class="block nearby">
<h2>Other areas we buy in</h2>
<ul class="nearby-list">
${links.map(link => `<li><a href="${link.path}">${escapeHtml(link.city)}${link.type === 'state' ? '' : ', ' + link.stateAbbr} — sell as-is for cash</a></li>`).join('\n')}
</ul>
</section>`
}

function render(location) {
  const [h1Lead, h1Accent] = location.h1
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(location.title)}</title>
<meta name="description" content="${escapeHtml(location.description)}">
<link rel="canonical" href="${SITE.url}${location.path}">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeHtml(location.title)}">
<meta property="og:description" content="${escapeHtml(location.description)}">
<meta property="og:url" content="${SITE.url}${location.path}">
<meta property="og:site_name" content="${SITE.name}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" as="font" href="/dm.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">
${structuredData(location)}
</script>
</head>
<body class="location-page">
${header()}
<main>
${breadcrumbHtml(location)}
<section class="hero hero-loc">
<h1>${escapeHtml(h1Lead)}<br><em>${escapeHtml(h1Accent)}<svg viewBox="0 0 240 23" preserveAspectRatio="none" aria-hidden="true"><path d="M3 15 Q89 -6 236 7 Q241 9 232 11 Q104 10 6 23Z" fill="#adf440"/></svg></em></h1>
<p>${escapeHtml(location.type === 'state' ? `Cash offers for houses anywhere in ${location.city}.` : `Cash offers for houses in ${location.city}, ${location.state}.`)} No repairs, no agent commissions, no showings. Offer within <strong>${SITE.offerWindow}.</strong></p>
<form id="start" data-city="${escapeHtml(location.city)}" data-state="${location.stateAbbr}" data-source="${escapeHtml(location.path)}">
<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10q0 5-8 12-8-7-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/></svg>
<input id="street" aria-label="Property address" placeholder="Enter your property address" autocomplete="street-address" required minlength="5" maxlength="220" pattern=".*\\S.*">
<button class="offer" type="submit"><span>Get my offer <b>→</b></span><small>Within ${SITE.offerWindow}</small></button>
</form>
<div class="note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v7q0 6 8 10 8-4 8-10V5Z M8.5 12l2.5 2.5 5-5"/></svg>Free, with no obligation to accept</div>
</section>
<section class="block loc-intro">
${location.intro.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('\n')}
${keywordList(location)}
</section>
${location.sections.map(section => `<section class="block loc-section">
<h2>${escapeHtml(section.h2)}</h2>
${section.body.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('\n')}
</section>`).join('\n')}
<section class="block loc-notes">
<h2>What to know about selling in ${escapeHtml(location.city)}</h2>
<ul>
${location.localNotes.map(note => `<li>${escapeHtml(note)}</li>`).join('\n')}
</ul>
</section>
${areasServed(location)}
<section class="block faq-block">
<h2>${escapeHtml(location.city)} seller questions</h2>
${location.faqs.map(faq => `<details><summary>${escapeHtml(faq.q)}</summary>${escapeHtml(faq.a)}</details>`).join('\n')}
</section>
<section class="cta-band">
<h2>Ready for your ${escapeHtml(location.city)} cash offer?</h2>
<p>Start with the address. We will send a written offer within ${SITE.offerWindow}, and you decide from there.</p>
<button class="dark" data-lead>Get my offer →</button>
</section>
${nearbyLinks(location)}
</main>
${footer()}
<script src="/lead.js"></script>
<script src="/app.js"></script>
</body>
</html>
`
}

function renderHub() {
  const states = [...new Set(locations.filter(item => item.type === 'city').map(item => item.state))]
  const groups = [
    ...states.map(state => ({
      heading: state,
      items: locations.filter(item => item.type === 'city' && item.state === state)
    })),
    {
      heading: 'Statewide',
      items: locations.filter(item => item.type === 'state')
    }
  ]
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Where BlackRidge Buys Houses | Cash Home Buyers in Michigan and Ohio</title>
<meta name="description" content="BlackRidge buys houses as-is for cash in Detroit, Grand Rapids and across Ohio, including Cleveland, Columbus, Cincinnati, Toledo and Dayton. Offer in ${SITE.offerWindow}.">
<link rel="canonical" href="${SITE.url}/locations/">
<meta property="og:type" content="website">
<meta property="og:title" content="Where BlackRidge buys houses">
<meta property="og:description" content="Cash home buyers in Michigan and Ohio. Sell as-is, with no agent commissions.">
<meta property="og:url" content="${SITE.url}/locations/">
<link rel="preload" as="font" href="/dm.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">
${JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ItemList',
      name: 'Cities where BlackRidge buys houses',
      itemListElement: locations.filter(item => item.type === 'city').map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: `${item.city}, ${item.stateAbbr}`,
        url: SITE.url + item.path
      }))
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.url}/` },
        { '@type': 'ListItem', position: 2, name: 'Locations', item: `${SITE.url}/locations/` }
      ]
    }
  ]
}, null, 2)}
</script>
</head>
<body class="location-page">
${header()}
<main>
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span class="sep">/</span><span aria-current="page">Locations</span></nav>
<section class="hero hero-loc">
<h1>Where we buy<br><em>houses for cash<svg viewBox="0 0 240 23" preserveAspectRatio="none" aria-hidden="true"><path d="M3 15 Q89 -6 236 7 Q241 9 232 11 Q104 10 6 23Z" fill="#adf440"/></svg></em></h1>
<p>Pick your market to see how a cash sale works locally. Or just send the address and we will tell you where you stand.</p>
<form id="start" data-source="/locations/">
<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10q0 5-8 12-8-7-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/></svg>
<input id="street" aria-label="Property address" placeholder="Enter your property address" autocomplete="street-address" required minlength="5" maxlength="220" pattern=".*\\S.*">
<button class="offer" type="submit"><span>Get my offer <b>→</b></span><small>Within ${SITE.offerWindow}</small></button>
</form>
<div class="note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v7q0 6 8 10 8-4 8-10V5Z M8.5 12l2.5 2.5 5-5"/></svg>Free, with no obligation to accept</div>
</section>
${groups.map(group => `<section class="block">
<h2>${escapeHtml(group.heading)}</h2>
<div class="city-grid">
${group.items.map(item => `<a class="city-card" href="${item.path}">
<strong>${escapeHtml(item.city)}</strong>
<span>${escapeHtml(item.county ?? item.state)}</span>
<em>Sell my house fast in ${escapeHtml(item.city)} →</em>
</a>`).join('\n')}
</div>
</section>`).join('\n')}
<section class="cta-band">
<h2>Not seeing your city?</h2>
<p>We buy across both states and the smaller towns around these metros. Send the address and we will confirm coverage.</p>
<button class="dark" data-lead>Get my offer →</button>
</section>
</main>
${footer()}
<script src="/lead.js"></script>
<script src="/app.js"></script>
</body>
</html>
`
}

function sitemap() {
  const urls = [{ path: '/', priority: '1.0' }, { path: '/locations/', priority: '0.7' }]
  for (const location of locations) {
    urls.push({ path: location.path, priority: location.type === 'state' ? '0.9' : '0.8' })
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${SITE.url}${url.path}</loc><priority>${url.priority}</priority></url>`).join('\n')}
</urlset>
`
}

for (const location of locations) {
  const target = join(PUBLIC, location.slug, 'index.html')
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, render(location))
  console.log(`wrote ${location.path}`)
}

await mkdir(join(PUBLIC, 'locations'), { recursive: true })
await writeFile(join(PUBLIC, 'locations', 'index.html'), renderHub())
console.log('wrote /locations/')

await writeFile(join(PUBLIC, 'sitemap.xml'), sitemap())
console.log('wrote /sitemap.xml')
