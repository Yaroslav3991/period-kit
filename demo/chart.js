// A deterministic example series. No analytics or external requests.
const baseline = [12500, 15100, 13100, 16000, 13900, 18700, 15800, 21200, 23100, 13200, 16400, 14800]
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const short = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const percent = new Intl.NumberFormat('en-US', { style: 'percent', signDisplay: 'exceptZero', minimumFractionDigits: 1 })
const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })
const month = key => monthLabel.format(new Date(key + '-01'))
const dated = key => month(key) + ' ' + key.slice(0, 4)

// A tap on plain text doesn't always blur a focused button in mobile WebKit.
document.addEventListener('pointerdown', event => {
  const tip = document.querySelector('#chart .tip:not([hidden])')
  if (tip && !event.target.closest('#chart .group')) tip.hidden = true
})

export function label({ from, to }) {
  if (from === to) return dated(from)
  return (from.slice(0, 4) === to.slice(0, 4) ? month(from) : dated(from)) + ' – ' + dated(to)
}

// Reduce longer selections to at most twelve matching groups of whole months.
function series(period) {
  const first = new Date(period.start)
  const step = Math.ceil(period.months / 12)
  const buckets = []
  let total = 0
  for (let i = 0; i < period.months; i++) {
    const key = first.toISOString().slice(0, 7)
    if (i % step === 0) buckets.push({ from: key, amount: 0 })
    const bucket = buckets.at(-1)
    const value = baseline[first.getUTCMonth()] + (first.getUTCFullYear() % 11) * 330
    bucket.to = key
    bucket.amount += value
    total += value
    first.setUTCMonth(first.getUTCMonth() + 1)
  }
  return { buckets, total, monthsPerBucket: step }
}

function node(parent, name, className, text = '') {
  const item = document.createElement(name)
  item.className = className
  item.textContent = text
  parent.append(item)
  return item
}

export function drawChart(period, comparison) {
  const chart = document.querySelector('#chart')
  const { buckets, total, monthsPerBucket } = series(period)
  const past = comparison ? series(comparison) : null
  document.querySelector('#amount').textContent = usd.format(total)
  document.querySelector('#primary').textContent = label(period)
  const secondary = document.querySelector('#secondary')
  const change = document.querySelector('#change')
  secondary.hidden = change.hidden = !past
  if (past) {
    secondary.textContent = label(comparison)
    const delta = percent.format(total / past.total - 1)
    change.classList.toggle('down', delta.startsWith('-'))
    change.classList.toggle('flat', delta === percent.format(0))
    change.textContent = delta
  }

  chart.replaceChildren()
  const peak = Math.max(...buckets.concat(past?.buckets ?? []).map(b => b.amount))
  const step = 10 ** (Math.floor(Math.log10(peak)) - 1)
  const tick = Math.ceil(peak / 4 / step) * step
  for (let i = 0; i <= 4; i++) {
    const rule = node(chart, 'div', 'rule')
    rule.style.bottom = i * 25 + '%'
    node(rule, 'small', '', '$' + short.format(tick * i))
  }

  const bars = node(chart, 'div', 'bars')
  const tip = node(chart, 'div', 'tip')
  tip.hidden = true
  tip.setAttribute('aria-hidden', 'true')
  const hide = () => { tip.hidden = true }
  for (const [i, bucket] of buckets.entries()) {
    const group = node(bars, 'button', 'group')
    const values = past ? [bucket, past.buckets[i]] : [bucket]
    const rows = values.map(b => [label(b), usd.format(b.amount)])
    group.setAttribute('aria-label', rows.map(row => row.join(' ')).join(', '))
    for (const b of values) {
      const bar = node(group, 'i', b === bucket ? 'current' : 'past')
      bar.style.height = b.amount / (tick * 4) * 100 + '%'
    }
    let axis = month(bucket.from)
    if (monthsPerBucket >= 12) axis = bucket.from.slice(0, 4)
    else if (monthsPerBucket > 1) axis += ' ’' + bucket.from.slice(2, 4)
    node(group, 'span', 'label', axis)
    function show() {
      tip.replaceChildren()
      for (const [dates, amount] of rows) {
        node(tip, 'span', '', dates)
        node(tip, 'b', '', amount)
      }
      tip.hidden = false
      const half = tip.offsetWidth / 2
      const x = group.offsetLeft + group.offsetWidth / 2
      tip.style.left = Math.max(half - 25, Math.min(chart.clientWidth - half, x)) + 'px'
    }
    group.onpointerenter = group.onfocus = show
    group.onclick = () => {
      group.focus({ preventScroll: true })
      show()
    }
    group.onpointerleave = group.onblur = hide
    group.onkeydown = event => { if (event.key === 'Escape') hide() }
  }
  bars.classList.toggle('dense', buckets.length > 7)
  bars.classList.toggle('grouped', monthsPerBucket > 1)
}
