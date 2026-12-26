(function () {
  'use strict'

  var SITE_SOURCE = {
    us: ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming']
  }

  var ABBR = {
    Michigan: 'MI', Ohio: 'OH', Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE', Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Minnesota: 'MN', Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT', Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY'
  }

  var CONDITIONS = [
    ['move-in', 'Move-in ready', 'Nothing needs doing'],
    ['minor', 'Needs minor work', 'Paint, carpet, a little updating'],
    ['major', 'Needs major work', 'Roof, systems or big repairs'],
    ['unlivable', 'Not livable right now', 'Vacant, damaged or gutted']
  ]

  var TIMELINES = [
    ['asap', 'As soon as possible', 'I need out quickly'],
    ['30-days', 'Within 30 days', 'Next month works'],
    ['1-3-months', '1–3 months', 'I have some time'],
    ['exploring', 'Just exploring', 'Curious what it is worth']
  ]

  var OCCUPANCY = [
    ['owner', 'I live there', 'Owner-occupied'],
    ['tenant', 'A tenant lives there', 'Rented out'],
    ['vacant', 'It is vacant', 'Empty right now'],
    ['second-home', 'Second home or investment', 'I do not live there']
  ]

  var REASONS = [
    ['inherited', 'Inherited it'],
    ['relocating', 'Relocating'],
    ['financial', 'Financial pressure'],
    ['maintenance', 'Too much maintenance'],
    ['tenant-issues', 'Problem tenants'],
    ['other', 'Something else']
  ]

  var STEPS = [
    {
      id: 'street',
      question: 'What is the property address?',
      sub: 'Just the street. You will add the city next.',
      body: function (v) {
        return '<input class="wiz-input" id="wiz-street" name="street" autocomplete="street-address" maxlength="180" placeholder="1234 Main Street" aria-label="Street address" value="' + esc(v.street) + '">'
      },
      focus: '#wiz-street',
      check: function (v) {
        if (v.street.trim().length < 4) return 'Please enter the property address.'
        return null
      }
    },
    {
      id: 'place',
      question: 'Which city and ZIP code?',
      sub: 'This tells us which market the house is in.',
      body: function (v) {
        var options = SITE_SOURCE.us.map(function (state) {
          var selected = v.state === state ? ' selected' : ''
          return '<option value="' + state + '"' + selected + '>' + state + '</option>'
        }).join('')
        return '<div class="wiz-row">' +
          '<input class="wiz-input" id="wiz-city" name="city" autocomplete="address-level2" maxlength="80" placeholder="City" aria-label="City" value="' + esc(v.city) + '">' +
          '<select class="wiz-input" id="wiz-state" name="state" autocomplete="address-level1" aria-label="State">' +
          '<option value="">State</option>' + options +
          '</select></div>' +
          '<input class="wiz-input" id="wiz-zip" name="zip" inputmode="numeric" autocomplete="postal-code" maxlength="5" placeholder="ZIP code" aria-label="ZIP code" value="' + esc(v.zip) + '">'
      },
      focus: '#wiz-city',
      check: function (v) {
        if (v.city.trim().length < 2) return 'Please enter the city.'
        if (!v.state) return 'Please choose the state.'
        if (!/^\d{5}$/.test(v.zip)) return 'Please enter a 5-digit ZIP code.'
        return null
      }
    },
    {
      id: 'condition',
      question: 'What condition is the house in?',
      sub: 'Be honest. It does not change whether we buy it.',
      chips: CONDITIONS,
      hint: 'every',
      check: function (v) {
        if (!v.condition) return 'Please pick the closest match.'
        return null
      }
    },
    {
      id: 'timeline',
      question: 'How soon do you want to sell?',
      sub: 'We can close in a couple of weeks or wait until you are ready.',
      chips: TIMELINES,
      hint: 'every',
      check: function (v) {
        if (!v.timeline) return 'Please pick a timeline.'
        return null
      }
    },
    {
      id: 'occupancy',
      question: 'Who is living in the house?',
      sub: 'Tenants and vacant properties are both fine.',
      chips: OCCUPANCY,
      hint: 'every',
      check: function (v) {
        if (!v.occupancy) return 'Please pick one.'
        return null
      }
    },
    {
      id: 'price',
      question: 'What are you hoping to get for it?',
      sub: 'Optional. A rough number helps us see if we are in the same range.',
      body: function (v) {
        return '<div class="wiz-currency"><span>$</span><input class="wiz-input" id="wiz-price" name="price" inputmode="numeric" maxlength="12" placeholder="150,000" aria-label="Asking price" value="' + esc(v.price) + '"></div>'
      },
      focus: '#wiz-price',
      optional: true
    },
    {
      id: 'reason',
      question: 'What has you thinking about selling?',
      sub: 'Optional, and it helps us be useful rather than pushy.',
      chips: REASONS,
      optional: true
    },
    {
      id: 'name',
      question: 'What is your name?',
      sub: 'So we know who we are talking to.',
      body: function (v) {
        return '<input class="wiz-input" id="wiz-name" name="name" autocomplete="name" maxlength="100" placeholder="First and last name" aria-label="Your name" value="' + esc(v.name) + '">'
      },
      focus: '#wiz-name',
      check: function (v) {
        if (v.name.trim().length < 2) return 'Please enter your name.'
        return null
      }
    },
    {
      id: 'contact',
      question: 'Where should we send the offer?',
      sub: 'Email for the written offer. A phone number lets us answer questions faster.',
      body: function (v) {
        return '<input class="wiz-input" id="wiz-email" name="email" type="email" autocomplete="email" maxlength="200" placeholder="you@email.com" aria-label="Email address" value="' + esc(v.email) + '">' +
          '<input class="wiz-input" id="wiz-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="24" placeholder="Phone number (optional)" aria-label="Phone number" value="' + esc(v.phone) + '">'
      },
      focus: '#wiz-email',
      check: function (v) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) return 'Please enter a valid email address.'
        if (v.phone && v.phone.replace(/\D/g, '').length < 10) return 'That phone number looks short. Please check it.'
        return null
      }
    },
    {
      id: 'review',
      question: 'Does this look right?',
      sub: 'One check before we send your offer request.',
      review: true
    }
  ]

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  var values = {}
  var index = 0
  var open = false
  var meta = {}
  var startedAt = 0
  var submitting = false
  var closing = false
  var root, shell, progressBar, stepLabel, backBtn, nextBtn, bodyEl, questionEl, subEl, errorEl, closeBtn

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function build() {
    if (root) return
    root = document.createElement('div')
    root.className = 'wiz'
    root.id = 'br-wizard'
    root.hidden = true
    root.innerHTML =
      '<div class="wiz-shell" role="dialog" aria-modal="true" aria-labelledby="wiz-q" tabindex="-1">' +
        '<div class="wiz-top">' +
          '<button class="wiz-back" type="button" aria-label="Previous question" hidden>←</button>' +
          '<div class="wiz-progress" role="progressbar" aria-valuemin="1" aria-valuemax="100" aria-valuenow="0" aria-label="Progress"><span></span></div>' +
          '<span class="wiz-count"></span>' +
          '<button class="wiz-close" type="button" aria-label="Close offer form">×</button>' +
        '</div>' +
        '<form class="wiz-body" novalidate>' +
          '<h2 class="wiz-q" id="wiz-q"></h2>' +
          '<p class="wiz-sub"></p>' +
          '<div class="wiz-fields"></div>' +
          '<p class="wiz-error" role="alert"></p>' +
          '<input type="text" name="company" class="wiz-trap" tabindex="-1" autocomplete="off" aria-hidden="true">' +
          '<div class="wiz-actions">' +
            '<button class="dark wiz-next" type="submit">Continue →</button>' +
            '<button class="wiz-skip" type="button">Skip this one</button>' +
          '</div>' +
        '</form>' +
      '</div>'
    document.body.appendChild(root)

    shell = root.querySelector('.wiz-shell')
    progressBar = root.querySelector('.wiz-progress')
    stepLabel = root.querySelector('.wiz-count')
    backBtn = root.querySelector('.wiz-back')
    nextBtn = root.querySelector('.wiz-next')
    bodyEl = root.querySelector('.wiz-body')
    questionEl = root.querySelector('.wiz-q')
    subEl = root.querySelector('.wiz-sub')
    errorEl = root.querySelector('.wiz-error')
    closeBtn = root.querySelector('.wiz-close')

    backBtn.addEventListener('click', function () {
      if (index === 0) return close()
      history.back()
    })
    closeBtn.addEventListener('click', function () { close() })
    root.querySelector('.wiz-skip').addEventListener('click', function () { advance(true) })
    bodyEl.addEventListener('submit', function (event) {
      event.preventDefault()
      advance(false)
    })
    bodyEl.addEventListener('change', function (event) {
      if (event.target.type !== 'radio') return
      readStep()
      var step = STEPS[index]
      if (!step.chips) return
      setTimeout(function () { advance(true) }, REDUCED ? 0 : 160)
    })
    bodyEl.addEventListener('input', function (event) {
      if (event.target.type === 'radio') return
      readStep()
    })
    document.addEventListener('keydown', function (event) {
      if (!open) return
      if (event.key === 'Escape') { event.preventDefault(); close() }
      if (event.key === 'Tab') trapFocus(event)
    })
  }

  function trapFocus(event) {
    var focusable = shell.querySelectorAll('button, input:not([tabindex="-1"]), select, a[href]')
    if (!focusable.length) return
    var first = focusable[0]
    var last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
  }

  function readStep() {
    var step = STEPS[index]
    if (!step || step.review) return
    var container = bodyEl.querySelector('.wiz-fields')
    var radios = container.querySelectorAll('input[type=radio]')
    if (radios.length) {
      var picked = container.querySelector('input[type=radio]:checked')
      values[step.id] = picked ? picked.value : ''
      return
    }
    Array.prototype.forEach.call(container.querySelectorAll('.wiz-input'), function (field) {
      if (field.name) values[field.name] = field.value
    })
  }

  function advance(skipped) {
    var step = STEPS[index]
    readStep()
    if (!skipped && step && step.check) {
      var message = step.check(values)
      if (message) {
        errorEl.textContent = message
        shell.classList.remove('wiz-shake')
        void shell.offsetWidth
        shell.classList.add('wiz-shake')
        var target = step.focus ? shell.querySelector(step.focus) : null
        if (target) target.focus()
        return
      }
    }
    errorEl.textContent = ''
    if (index === STEPS.length - 1) return submit()
    index += 1
    history.pushState({ br: index }, '')
    render()
  }

  function render() {
    var step = STEPS[index]
    open = true
    root.hidden = false
    document.body.classList.add('wiz-locked')
    var numeric = index + 1
    var total = STEPS.length
    progressBar.setAttribute('aria-valuenow', String(Math.round((numeric / total) * 100)))
    progressBar.firstChild.style.width = Math.round((numeric / total) * 100) + '%'
    stepLabel.textContent = 'Step ' + numeric + ' of ' + total
    questionEl.textContent = step.question
    subEl.textContent = step.sub || ''
    subEl.hidden = !step.sub
    backBtn.hidden = false
    backBtn.setAttribute('aria-label', index === 0 ? 'Close form' : 'Previous question')

    if (step.review) {
      bodyEl.querySelector('.wiz-fields').innerHTML = reviewHtml()
      nextBtn.textContent = 'Send my request →'
      bodyEl.querySelector('.wiz-skip').hidden = true
    } else if (step.chips) {
      bodyEl.querySelector('.wiz-fields').innerHTML = chipsHtml(step)
      nextBtn.textContent = 'Continue →'
      bodyEl.querySelector('.wiz-skip').hidden = !step.optional
    } else {
      bodyEl.querySelector('.wiz-fields').innerHTML = step.body(values)
      nextBtn.textContent = index === 0 ? 'Start my offer →' : 'Continue →'
      bodyEl.querySelector('.wiz-skip').hidden = !step.optional
    }

    var fields = bodyEl.querySelector('.wiz-fields')
    fields.classList.remove('wiz-in')
    void fields.offsetWidth
    fields.classList.add('wiz-in')

    window.requestAnimationFrame(function () {
      var target = step.focus ? shell.querySelector(step.focus) : null
      if (target) { target.focus({ preventScroll: true }); return }
      var checked = shell.querySelector('input[type=radio]:checked')
      if (checked) { checked.focus({ preventScroll: true }); return }
      nextBtn.focus({ preventScroll: true })
    })
  }

  function chipsHtml(step) {
    var saved = values[step.id] || ''
    return '<fieldset class="wiz-chips"><legend class="wiz-legend">Options</legend>' +
      step.chips.map(function (pair) {
        var checked = saved === pair[0] ? ' checked' : ''
        return '<label class="wiz-chip"><input type="radio" name="' + step.id + '" value="' + pair[0] + '"' + checked + '>' +
          '<span><strong>' + pair[1] + '</strong><small>' + pair[2] + '</small></span></label>'
      }).join('') +
      '</fieldset>'
  }

  function labelFor(list, value) {
    for (var i = 0; i < list.length; i++) if (list[i][0] === value) return list[i][1]
    return value || '—'
  }

  function reviewHtml() {
    var rows = [
      ['Property', [values.street, values.city, values.state, values.zip].filter(Boolean).join(', ')],
      ['Condition', labelFor(CONDITIONS, values.condition)],
      ['Timeline', labelFor(TIMELINES, values.timeline)],
      ['Occupancy', labelFor(OCCUPANCY, values.occupancy)],
      ['Asking price', values.price ? '$' + Number(String(values.price).replace(/\D/g, '') || 0).toLocaleString('en-US') : 'Not sure yet'],
      ['Reason', labelFor(REASONS, values.reason)],
      ['Name', values.name],
      ['Email', values.email]
    ]
    if (values.phone) rows.push(['Phone', values.phone])
    return '<dl class="wiz-review">' + rows.map(function (row) {
      return '<div><dt>' + esc(row[0]) + '</dt><dd>' + esc(row[1]) + '</dd></div>'
    }).join('') + '</dl>' +
      '<label class="wiz-consent"><input type="checkbox" name="consent" checked>' +
      '<span>BlackRidge may contact me by email or phone about this request. No spam, no obligation.</span></label>'
  }

  function submit() {
    if (submitting) return
    var consent = bodyEl.querySelector('input[name=consent]')
    if (consent && !consent.checked) {
      errorEl.textContent = 'Please confirm we can contact you about the request.'
      consent.focus()
      return
    }
    var trap = bodyEl.querySelector('.wiz-trap')
    readStep()
    submitting = true
    nextBtn.disabled = true
    nextBtn.textContent = 'Sending…'

    var payload = {
      kind: meta.kind || 'cash',
      street: values.street || '',
      city: values.city || '',
      stateAbbr: values.state ? ABBR[values.state] || values.state : '',
      state: values.state || '',
      zip: values.zip || '',
      address: [values.street, values.city, values.state, values.zip].filter(Boolean).join(', '),
      condition: values.condition || '',
      timeline: values.timeline || '',
      occupancy: values.occupancy || '',
      price: values.price || '',
      reason: values.reason || '',
      name: values.name || '',
      email: values.email || '',
      phone: values.phone || '',
      source: meta.source || location.pathname,
      page: location.pathname,
      referrer: document.referrer || '',
      utm: readUtm(),
      company: trap ? trap.value : '',
      elapsedMs: Date.now() - startedAt
    }

    send(payload)
  }

  function readUtm() {
    var params = new URLSearchParams(location.search)
    var utm = {}
    ;['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'].forEach(function (key) {
      var value = params.get(key)
      if (value) utm[key] = value
    })
    return utm
  }

  function send(payload) {
    var endpoints = ['/api/lead', '/requests']
    var attempt = 0

    function next() {
      if (attempt >= endpoints.length) return failed()
      var url = endpoints[attempt++]
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (response) {
        if (response.status === 404 || response.status === 405) return next()
        if (!response.ok) throw new Error('bad status')
        done(payload)
      }).catch(function () {
        if (attempt < endpoints.length) next()
        else failed()
      })
    }
    next()
  }

  function done(payload) {
    submitting = false
    var step = STEPS[STEPS.length - 1]
    questionEl.textContent = 'Request received.'
    subEl.textContent = 'Thanks, ' + (payload.name.split(' ')[0] || 'there') + '.'
    subEl.hidden = false
    backBtn.hidden = true
    bodyEl.querySelector('.wiz-fields').innerHTML =
      '<div class="wiz-done">' +
        '<p>We have your ' + esc(payload.address) + ' request. You will get a written cash offer within 24–48 hours at <strong>' + esc(payload.email) + '</strong>.</p>' +
        '<p>Nothing is committed until you accept an offer, and the request costs nothing.</p>' +
        '<button class="dark" type="button" data-wiz-close>Back to the site</button>' +
      '</div>'
    bodyEl.querySelector('.wiz-actions').hidden = true
    progressBar.firstChild.style.width = '100%'
    progressBar.setAttribute('aria-valuenow', '100')
    stepLabel.textContent = 'Done'
    bodyEl.querySelector('[data-wiz-close]').addEventListener('click', function () { close() })
    shell.querySelector('[data-wiz-close]').focus()
  }

  function failed() {
    submitting = false
    nextBtn.disabled = false
    nextBtn.textContent = 'Send my request →'
    errorEl.textContent = 'That did not go through. Please try again, or email us and we will pick it up from there.'
  }

  function close() {
    if (history.state && typeof history.state.br === 'number') {
      closing = true
      open = false
      history.go(-(history.state.br + 1))
      return
    }
    finishClose()
  }

  function finishClose() {
    open = false
    closing = false
    if (root) root.hidden = true
    document.body.classList.remove('wiz-locked')
    if (meta.returnFocus && meta.returnFocus.focus) meta.returnFocus.focus({ preventScroll: true })
  }

  window.addEventListener('popstate', function (event) {
    if (!root) return
    var state = event.state
    if (state && typeof state.br === 'number') {
      closing = false
      index = state.br
      render()
      return
    }
    finishClose()
  })

  function start(options) {
    options = options || {}
    build()
    if (open) return
    var stateName = options.stateAbbr || options.state || ''
    if (stateName.length <= 2) {
      var full = ''
      for (var candidate in ABBR) if (ABBR[candidate] === stateName.toUpperCase()) full = candidate
      stateName = full
    }
    values = {
      street: options.address || '',
      city: options.city || '',
      state: stateName,
      zip: '',
      name: '', email: '', phone: '', price: '',
      condition: '', timeline: '', occupancy: '', reason: ''
    }
    meta = {
      kind: options.kind || 'cash',
      source: options.source || location.pathname,
      returnFocus: options.returnFocus || document.activeElement
    }
    index = 0
    startedAt = Date.now()
    errorEl.textContent = ''
    bodyEl.querySelector('.wiz-actions').hidden = false
    if (!history.state || typeof history.state.br !== 'number') history.pushState({ br: 0 }, '')
    render()
  }

  window.BlackRidge = window.BlackRidge || {}
  window.BlackRidge.startLead = start
})()
