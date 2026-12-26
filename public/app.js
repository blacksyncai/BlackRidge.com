(function () {
  'use strict'

  var menu = document.getElementById('menu')
  var links = document.getElementById('links')

  function toggle(open) {
    if (!menu || !links) return
    menu.setAttribute('aria-expanded', String(open))
    links.classList.toggle('visible', open)
  }

  if (menu) {
    menu.addEventListener('click', function () {
      toggle(menu.getAttribute('aria-expanded') !== 'true')
    })
  }
  if (links) {
    links.addEventListener('click', function () { toggle(false) })
  }

  function pageMeta(form) {
    return {
      city: form.dataset.city || '',
      state: form.dataset.state || '',
      source: form.dataset.source || location.pathname,
      address: form.querySelector('input') ? form.querySelector('input').value.trim() : ''
    }
  }

  function lead(options) {
    toggle(false)
    if (!window.BlackRidge || !window.BlackRidge.startLead) return
    window.BlackRidge.startLead(options)
  }

  document.addEventListener('click', function (event) {
    var trigger = event.target.closest('[data-lead]')
    if (!trigger) return
    event.preventDefault()
    var form = trigger.form || document.getElementById('start')
    lead({ returnFocus: trigger, source: form ? pageMeta(form).source : location.pathname })
  })

  Array.prototype.forEach.call(document.querySelectorAll('#start'), function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault()
      var meta = pageMeta(form)
      if (!meta.address || meta.address.length < 4) {
        var input = form.querySelector('input')
        if (input) {
          input.focus()
          input.reportValidity()
        }
        return
      }
      lead({ address: meta.address, city: meta.city, state: meta.state, source: meta.source })
    })
  })

  var refer = document.getElementById('refer')
  if (refer) {
    refer.addEventListener('click', function () {
      lead({ kind: 'agent', returnFocus: refer })
    })
  }

  if (location.hash === '#offer' && window.BlackRidge) {
    history.replaceState(null, '')
    lead({ source: location.pathname })
  }
})()
