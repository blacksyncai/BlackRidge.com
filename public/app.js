const $ = s => document.querySelector(s)
const dialog = $('dialog'), form = $('#request'), menu = $('#menu')
function toggle(open) {
  menu.setAttribute('aria-expanded',open)
  $('#links').classList.toggle('visible',open)
}
menu.onclick = () => toggle(menu.getAttribute('aria-expanded') !== 'true')
$('nav').onclick = () => toggle(false)
function begin(kind) {
  toggle(false)
  form.hidden = false
  form.dataset.kind = kind
  $('#status').textContent = ''
  $('#title').textContent = kind === 'cash' ? 'Get your cash offer' : 'Find a local agent'
  form.elements.address.value = $('#street').value.trim()
  dialog.showModal()
  form.elements.address.focus()
}
$('#start').onsubmit = e => { e.preventDefault(); begin('cash') }
document.querySelectorAll('[data-start]').forEach(b => b.onclick = () => {
  toggle(false)
  $('#street').focus()
  $('#street').scrollIntoView({block:'center'})
})
$('#refer').onclick = () => begin('agent')
$('#close').onclick = () => dialog.close()
form.onsubmit = async e => {
  e.preventDefault()
  const button = form.querySelector('button')
  button.disabled = true
  $('#status').textContent = 'Submitting…'
  try {
    const response = await fetch('/requests', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...Object.fromEntries(new FormData(form)), kind:form.dataset.kind})
    })
    if (!response.ok) throw Error()
    form.hidden = true
    form.reset()
    $('#start').reset()
    $('#title').textContent = 'Request received'
    $('#status').textContent = 'Thank you. We’ll follow up by email.'
  } catch {
    $('#status').textContent = 'We couldn’t save your request. Check your details and try again.'
  } finally { button.disabled = false }
}
