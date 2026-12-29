import { createPeriod } from 'period-kit'
import { mountPicker } from 'period-kit/picker'
import { label, drawChart } from './chart.js'

const $ = selector => document.querySelector(selector)
const fiscal = $('#fiscal')
const compare = $('#compare')
const now = new Date()
const year = now.getFullYear()
const current = now.getMonth() + 1
const monthKey = (y, m) => y + '-' + String(m).padStart(2, '0')
const initial = { from: year + '-04', to: year + '-09' }
const options = () => ({ fiscalStart: Number(fiscal.value) })
let tab = 'js'
let period
let picker
let comparison

for (let i = 0; i < 12; i++) {
  const name = new Date(2024, i, 1).toLocaleString('en', { month: 'long' })
  fiscal.add(new Option(name, i + 1))
}

function refreshPicker() {
  picker?.destroy()
  picker = mountPicker($('#picker'), { ...options(), value: period, onChange: refresh })
}

function selectionHash() {
  const { from, to } = period
  return '#' + new URLSearchParams({ from, to, fiscal: fiscal.value, compare: compare.value })
}

function updateAddress(hash = selectionHash()) {
  if (location.hash === hash) return
  try {
    history.replaceState(null, '', location.href.split('#')[0] + hash)
  } catch (error) {
    // Some embedded or local documents disallow changing their URL.
    if (error.name !== 'SecurityError') throw error
  }
}

function fromLink() {
  const params = new URLSearchParams(location.hash.slice(1))
  const start = params.get('fiscal')
  fiscal.value = [...fiscal.options].some(option => option.value === start) ? start : '1'
  compare.value = ['lastYear', 'off'].includes(params.get('compare')) ? params.get('compare') : 'previous'
  try {
    period = createPeriod({ from: params.get('from'), to: params.get('to') })
  } catch {
    period = createPeriod(initial)
  }
  refreshPicker()
  refresh(period, false)
}

function asCode() {
  const { from, to, months } = period
  const { fiscalStart } = options()
  const offset = (Number(from.slice(5)) - fiscalStart + 12) % 12
  const startYear = Number(from.slice(0, 4)) - (Number(from.slice(5)) < fiscalStart ? 1 : 0)
  const y = String(startYear).padStart(4, '0')
  let input = "{ from: '" + from + "', to: '" + to + "' }"
  let relative = false
  if (months === 1) input = "'" + from + "'"
  if (startYear > 0 && (months === 3 && offset % 3 === 0 || months === 12 && offset === 0)) {
    input = "'" + y + (months === 3 ? '-Q' + (offset / 3 + 1) : '') + "'"
    relative = true
  }
  const fiscalArg = relative && fiscalStart !== 1 ? ', { fiscalStart: ' + fiscalStart + ' }' : ''
  if (tab === 'range') return JSON.stringify(period.toRange(), null, 2)
  if (tab === 'query') return period.toQuery()
  if (tab === 'picker') return `import { mountPicker } from 'period-kit/picker'
import 'period-kit/picker.css'

const target = document.getElementById('period')
if (!target) throw new Error('Missing #period container')

mountPicker(target, {
  value: ${input},
  fiscalStart: ${fiscalStart},
  onChange: period => console.log(period.toRange()),
})`
  return `import { createPeriod } from 'period-kit'

const period = createPeriod(${input}${fiscalArg})
const range = period.toRange()${comparison ? '\nconst comparison = period.' + compare.value + '().toRange()' : ''}`
}

function renderCode() {
  const code = $('#snippet')
  code.replaceChildren()
  for (const part of asCode().split(/('[^']*'|"[^"]*"|\b(?:const|import|from)\b)/g)) {
    if (!part) continue
    if (/^['"]/.test(part) || /^(const|import|from)$/.test(part)) {
      const token = document.createElement('span')
      token.className = /^['"]/.test(part) ? 'string' : 'key'
      token.textContent = part
      code.append(token)
    } else code.append(part)
  }
  $('#manual').hidden = true
}

function refresh(next, sync = true) {
  period = next
  $('#title').textContent = label(period)
  $('#length').textContent = period.months + (period.months === 1 ? ' month' : ' months') + ' · ' + period.days + ' days'
  $('#start').textContent = period.start
  $('#end').textContent = period.endExclusive
  comparison = null
  for (const name of ['previous', 'lastYear']) {
    const option = compare.querySelector('[value="' + name + '"]')
    try {
      const other = period[name]()
      option.disabled = false
      if (name === compare.value) comparison = other
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      option.disabled = true
      if (compare.value === name) compare.value = 'off'
    }
  }
  drawChart(period, comparison)
  renderCode()
  if (sync) updateAddress()
}

function choose(input) {
  picker.setValue(input)
  refresh(picker.value)
}

for (const button of document.querySelectorAll('[data-preset]')) {
  button.onclick = () => {
    const start = options().fiscalStart
    const firstYear = year - (current < start ? 1 : 0)
    const quarter = Math.floor((current - start + 12) % 12 / 3) + 1
    choose({
      month: monthKey(year, current),
      quarter: firstYear + '-Q' + quarter,
      ytd: { from: monthKey(firstYear, start), to: monthKey(year, current) },
    }[button.dataset.preset])
  }
}
fiscal.onchange = () => {
  // Keep explicit dates stable when the fiscal calendar is rearranged.
  refreshPicker()
  renderCode()
  updateAddress()
}
compare.onchange = () => refresh(period)
for (const item of document.querySelectorAll('[data-tab]')) {
  item.onclick = () => {
    $('button[data-tab][aria-pressed=true]').setAttribute('aria-pressed', false)
    tab = item.dataset.tab
    item.setAttribute('aria-pressed', true)
    renderCode()
  }
}
$('#resetBtn').onclick = () => {
  fiscal.value = '1'
  compare.value = 'previous'
  period = createPeriod(initial)
  refreshPicker()
  refresh(period, false)
  $('[data-tab="js"]').click()
  updateAddress('')
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme
  for (const button of document.querySelectorAll('button[data-theme]')) {
    button.setAttribute('aria-pressed', button.dataset.theme === theme)
  }
}
try { setTheme(localStorage.getItem('period-kit-theme') === 'dark' ? 'dark' : 'light') } catch {}
for (const button of document.querySelectorAll('button[data-theme]')) {
  button.onclick = () => {
    setTheme(button.dataset.theme)
    try { localStorage.setItem('period-kit-theme', button.dataset.theme) } catch {}
  }
}

let toast
async function copy(text, message) {
  $('#manual').hidden = true
  try {
    await navigator.clipboard.writeText(text)
    clearTimeout(toast)
    $('#status').textContent = message
    toast = setTimeout(() => { $('#status').textContent = '' }, 1800)
  } catch {
    $('#manual').hidden = false
    $('#copyField').value = text
    $('#copyField').focus()
    $('#copyField').select()
  }
}

$('#clipboard').onclick = () => copy(asCode(), 'Code copied')
$('#share').onclick = () => {
  const base = location.protocol === 'file:' ? 'https://yaroslav3991.github.io/period-kit/' : location.href.split('#')[0]
  copy(base + selectionHash(), 'Link copied')
}
window.addEventListener('hashchange', fromLink)
fromLink()
