import { createPeriod } from './index.js'

function yearOf(month, fiscalStart) {
  return Number(month.slice(0, 4)) - (Number(month.slice(5)) < fiscalStart ? 1 : 0)
}

function between(a, b) {
  return a < b ? { from: a, to: b } : { from: b, to: a }
}

/** Mount once. User picks emit changes, programmatic updates are silent. */
export function mountPicker(target, { value, fiscalStart = 1, locale = 'en', onChange } = {}) {
  const parse = input => createPeriod(input, { fiscalStart })
  const format = month => new Intl.DateTimeFormat(locale, { month, timeZone: 'UTC', calendar: 'gregory' })
  const short = format('short')
  const long = format('long')
  const today = new Date()
  const now = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0')
  let selected = parse(value === undefined ? now : value)
  let year = yearOf(selected.from, fiscalStart)
  let anchor = null

  const root = document.createElement('div')
  root.className = 'pk-picker'
  root.setAttribute('role', 'group')
  root.setAttribute('aria-label', 'Select a month, quarter or year')
  root.innerHTML = `
    <div class="pk-header">
      <button type="button" data-step="-1" aria-label="Previous year">‹</button>
      <strong aria-live="polite"></strong>
      <button type="button" data-step="1" aria-label="Next year">›</button>
      <button type="button" class="pk-year">Full year</button>
    </div>
    <div class="pk-months"></div>
    <div class="pk-hint" role="status"></div>`

  const grid = root.querySelector('.pk-months')
  const cells = []
  const quarters = []
  for (let q = 1; q <= 4; q++) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = 'Q' + q
    button.className = 'pk-quarter'
    button.dataset.quarter = q
    quarters.push(button)
    grid.append(button)
    for (let i = 0; i < 3; i++) {
      const cell = document.createElement('button')
      cell.type = 'button'
      cell.className = 'pk-month'
      cells.push(cell)
      grid.append(cell)
    }
  }

  function paint(preview) {
    const { from, to } = preview && anchor ? between(anchor, preview) : selected
    for (const cell of cells) {
      const key = cell.dataset.month
      cell.setAttribute('aria-pressed', key >= selected.from && key <= selected.to)
      cell.classList.toggle('pk-in', key >= from && key <= to)
      cell.classList.toggle('pk-edge', key === from || key === to)
    }
  }

  function render() {
    const y = String(year).padStart(4, '0')
    const fiscal = fiscalStart !== 1
    const following = String(year + 1).padStart(4, '0')
    const label = fiscal && year < 9999 ? y + ' / ' + following : y
    root.querySelector('strong').textContent = year === 0 ? following : label
    root.querySelector('[data-step="-1"]').disabled = year <= (fiscal ? 0 : 1)
    root.querySelector('[data-step="1"]').disabled = year >= (fiscalStart === 12 ? 9998 : 9999)
    const full = root.querySelector('.pk-year')
    full.disabled = year === 0 || year === 9999
    full.setAttribute('aria-pressed', selected.months === 12 && selected.from === y + '-' + String(fiscalStart).padStart(2, '0'))
    for (const [i, cell] of cells.entries()) {
      const offset = fiscalStart - 1 + i
      const calendarYear = year + Math.floor(offset / 12)
      const date = new Date(0)
      date.setUTCFullYear(calendarYear, offset % 12, 1)
      const key = date.toISOString().slice(0, 7)
      cell.disabled = calendarYear < 1 || calendarYear > 9999 || key >= '9999-12'
      cell.dataset.month = cell.disabled ? '' : key
      cell.textContent = short.format(date)
      cell.setAttribute('aria-label', long.format(date) + ' ' + calendarYear)
      cell.title = cell.getAttribute('aria-label')
      if (i % 3 === 2) {
        const quarter = quarters[Math.floor(i / 3)]
        const start = cells[i - 2]
        quarter.disabled = year === 0 || start.disabled || cell.disabled
        quarter.setAttribute('aria-pressed', selected.from === start.dataset.month && selected.to === key)
      }
    }
    root.querySelector('.pk-hint').textContent = anchor
      ? 'Choose an end month or press Esc to finish.'
      : 'Pick a month, then a second month for a range.'
    paint()
  }

  function update(next, pending = null) {
    selected = next
    anchor = pending
    render()
    onChange?.(selected)
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button || button.disabled) return
    const { step, month, quarter } = button.dataset
    if (step) {
      year += Number(step)
      render()
    } else if (month) {
      // WebKit does not always focus a clicked button. Keep arrow navigation available.
      button.focus({ preventScroll: true })
      if (anchor) update(parse(between(anchor, month)))
      else update(parse(month), month)
    } else {
      update(parse(String(year).padStart(4, '0') + (quarter ? '-Q' + quarter : '')))
    }
  })

  grid.addEventListener('pointerover', event => {
    if (anchor && event.pointerType === 'mouse') paint(event.target.dataset.month)
  })
  grid.addEventListener('pointerleave', () => { if (anchor) paint() })
  grid.addEventListener('focusin', event => { if (anchor) paint(event.target.dataset.month) })
  grid.addEventListener('focusout', event => {
    if (anchor && !grid.contains(event.relatedTarget)) paint()
  })
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape' && anchor) {
      anchor = null
      render()
      event.preventDefault()
      return
    }
    const i = cells.indexOf(event.target)
    if (i < 0) return
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[event.key]
    if (!delta) return
    event.preventDefault()
    const next = cells[i + delta]
    if (next && !next.disabled) next.focus()
  })

  render()
  target.append(root)
  return {
    get value() { return selected },
    setValue(input) {
      selected = parse(input)
      anchor = null
      year = yearOf(selected.from, fiscalStart)
      render()
    },
    destroy() { root.remove() },
  }
}
