const MAX_BODY = 8 * 1024

const clean = (value, max) => String(value == null ? '' : value).trim().slice(0, max)

const isEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)

function readBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body)
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', chunk => {
      raw += chunk
      if (raw.length > MAX_BODY) reject(new Error('payload too large'))
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        reject(new Error('invalid json'))
      }
    })
    req.on('error', reject)
  })
}

function normalize(input) {
  const state = clean(input.state, 40)
  return {
    kind: clean(input.kind, 12) === 'agent' ? 'agent' : 'cash',
    street: clean(input.street, 180),
    city: clean(input.city, 80),
    state,
    stateAbbr: clean(input.stateAbbr, 3),
    zip: clean(input.zip, 10),
    address: clean(input.address, 300),
    condition: clean(input.condition, 24),
    timeline: clean(input.timeline, 24),
    occupancy: clean(input.occupancy, 24),
    price: clean(input.price, 20),
    reason: clean(input.reason, 24),
    name: clean(input.name, 100),
    email: clean(input.email, 200).toLowerCase(),
    phone: clean(input.phone, 24),
    source: clean(input.source, 200),
    page: clean(input.page, 200),
    referrer: clean(input.referrer, 400),
    utm: input.utm && typeof input.utm === 'object' ? input.utm : {},
    elapsedMs: Number(input.elapsedMs) || 0,
    receivedAt: new Date().toISOString()
  }
}

function validate(lead) {
  if (!lead.address && !lead.street) return 'address is required'
  if (!lead.name) return 'name is required'
  if (!isEmail(lead.email)) return 'a valid email is required'
  if (lead.phone && lead.phone.replace(/\D/g, '').length < 10) return 'phone number is too short'
  return null
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload)
  })
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new Error(`${url} responded ${response.status} ${text.slice(0, 200)}`)
  }
  return response
}

function toWeb3Forms(lead) {
  const lines = [
    `Address: ${lead.address || lead.street}`,
    `City/State/ZIP: ${lead.city}, ${lead.state} ${lead.zip}`,
    `Condition: ${lead.condition}`,
    `Timeline: ${lead.timeline}`,
    `Occupancy: ${lead.occupancy}`,
    `Asking price: ${lead.price || 'not given'}`,
    `Reason: ${lead.reason || 'not given'}`,
    `Phone: ${lead.phone || 'not given'}`,
    `Request type: ${lead.kind}`,
    `Page: ${lead.page}`,
    `Source: ${lead.source}`,
    `Referrer: ${lead.referrer || 'none'}`,
    `Campaign: ${JSON.stringify(lead.utm)}`,
    `Received: ${lead.receivedAt}`
  ]
  return {
    access_key: process.env.WEB3FORMS_ACCESS_KEY,
    subject: `New ${lead.kind} lead: ${lead.city || lead.street} (${lead.stateAbbr || lead.state || 'unknown'})`,
    from_name: 'BlackRidge website',
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    address: lead.address || lead.street,
    message: lines.join('\n'),
    condition: lead.condition,
    timeline: lead.timeline,
    occupancy: lead.occupancy,
    asking_price: lead.price,
    reason: lead.reason,
    request_type: lead.kind
  }
}

module.exports = async function handler(req, res) {
  const web3formsKey = process.env.WEB3FORMS_ACCESS_KEY
  const webhookUrl = process.env.LEAD_WEBHOOK_URL
  // Check configuration without creating a lead or contacting a provider.
  if (req.method === 'HEAD') {
    res.setHeader('Cache-Control', 'no-store')
    return res.status(web3formsKey || webhookUrl ? 204 : 503).end()
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, HEAD')
    return res.status(405).json({ ok: false, error: 'method not allowed' })
  }

  let body
  try {
    body = await readBody(req)
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message })
  }

  if (clean(body.company, 40)) {
    return res.status(200).json({ ok: true, delivered: [] })
  }

  const lead = normalize(body)
  const problem = validate(lead)
  if (problem) return res.status(400).json({ ok: false, error: problem })

  if (!web3formsKey && !webhookUrl) {
    console.error('lead: no WEB3FORMS_ACCESS_KEY or LEAD_WEBHOOK_URL configured')
    return res.status(503).json({ ok: false, error: 'lead delivery is not configured' })
  }

  const deliveries = []
  if (web3formsKey) deliveries.push(['web3forms', postJson('https://api.web3forms.com/submit', toWeb3Forms(lead))])
  if (webhookUrl) deliveries.push(['webhook', postJson(webhookUrl, lead)])

  const results = await Promise.allSettled(deliveries.map(([, promise]) => promise))
  const delivered = []
  const failed = []
  results.forEach((result, index) => {
    const name = deliveries[index][0]
    if (result.status === 'fulfilled') delivered.push(name)
    else {
      failed.push(name)
      console.error(`lead: ${name} delivery failed`, result.reason && result.reason.message)
    }
  })

  if (!delivered.length) {
    return res.status(502).json({ ok: false, error: 'lead delivery failed', failed })
  }

  return res.status(200).json({ ok: true, delivered, failed })
}
