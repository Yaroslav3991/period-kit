import { createPeriod } from './index.js'

function yearOf(month, fiscalStart) {
  return Number(month.slice(0, 4)) - (Number(month.slice(5)) < fiscalStart ? 1 : 0)
}

function between(a, b) {
  return a < b ? { from: a, to: b } : { from: b, to: a }
}

// Build the static controls once, without an HTML parser or a Trusted Types policy.
function append(parent, tag, className, text = '') {
  const node = parent.ownerDocument.createElement(tag)
  if (className) node.className = className
  node.textContent = text
  parent.append(node)
  return node
}

function button(parent, className, text) {
  const node = append(parent, 'button', className, text)
  node.type = 'button'
  return node
}

function controls(root) {
  const header = append(root, 'div', 'pk-header')
  const prev = button(header, '', '‹')
  prev.dataset.step = '-1'
  prev.setAttribute('aria-label', 'Previous year')
  const heading = append(header, 'strong')
  heading.setAttribute('aria-live', 'polite')
  const next = button(header, '', '›')
  next.dataset.step = '1'
  next.setAttribute('aria-label', 'Next year')
  const full = button(header, 'pk-year', 'Full year')
  const grid = append(root, 'div', 'pk-months')
  const cells = []
  const quarters = []
  for (let q = 1; q <= 4; q++) {
    const quarter = button(grid, 'pk-quarter', 'Q' + q)
    quarter.dataset.quarter = q
    quarters.push(quarter)
    for (let i = 0; i < 3; i++) cells.push(button(grid, 'pk-month'))
  }
  const hint = append(root, 'div', 'pk-hint')
  hint.setAttribute('role', 'status')
  return { prev, next, heading, full, grid, cells, quarters, hint }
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

  const root = target.ownerDocument.createElement('div')
  root.className = 'pk-picker'
  root.setAttribute('role', 'group')
  root.setAttribute('aria-label', 'Select a month, quarter or year')
  const { prev, next, heading, full, grid, cells, quarters, hint } = controls(root)

  function paint(preview) {
    const { from, to } = preview && anchor ? between(anchor, preview) : selected
    for (const cell of cells) {
      const key = cell.dataset.month
      cell.classList.toggle('pk-in', key >= from && key <= to)
      cell.classList.toggle('pk-edge', key === from || key === to)
    }
  }

  function renderYear() {
    const y = String(year).padStart(4, '0')
    const fiscal = fiscalStart !== 1
    const following = String(year + 1).padStart(4, '0')
    const label = fiscal && year < 9999 ? y + ' / ' + following : y
    heading.textContent = year === 0 ? following : label
    prev.disabled = year <= (fiscal ? 0 : 1)
    next.disabled = year >= (fiscalStart === 12 ? 9998 : 9999)
    full.disabled = year === 0 || year === 9999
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
    }
    renderSelection()
  }

  function renderSelection() {
    full.setAttribute('aria-pressed', selected.months === 12 && selected.from === cells[0].dataset.month)
    for (const [i, quarter] of quarters.entries()) {
      const start = cells[i * 3]
      const end = cells[i * 3 + 2]
      quarter.disabled = year === 0 || start.disabled || end.disabled
      quarter.setAttribute('aria-pressed', !quarter.disabled && selected.from === start.dataset.month && selected.to === end.dataset.month)
    }
    for (const cell of cells) {
      const key = cell.dataset.month
      cell.setAttribute('aria-pressed', key >= selected.from && key <= selected.to)
    }
    hint.textContent = anchor
      ? 'Choose an end month or press Esc to finish.'
      : 'Pick a month, then a second month for a range.'
    paint()
  }

  function update(next, pending = null) {
    selected = next
    anchor = pending
    renderSelection()
    onChange?.(selected)
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button || button.disabled) return
    const { step, month, quarter } = button.dataset
    if (step) {
      year += Number(step)
      renderYear()
      const focus = button.disabled ? (button === prev ? next : prev) : button
      focus.focus({ preventScroll: true })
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
      renderSelection()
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

  renderYear()
  target.append(root)
  return {
    get value() { return selected },
    setValue(input) {
      selected = parse(input)
      anchor = null
      year = yearOf(selected.from, fiscalStart)
      renderYear()
    },
    destroy() { root.remove() },
  }
}
