// Month indexes have no clock or time zone. January of year Y is Y * 12.
function monthIndex(value) {
  if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw new RangeError('Expected a month in YYYY-MM format')
  }
  return Number(value.slice(0, 4)) * 12 + Number(value.slice(5)) - 1
}

function monthKey(index) {
  return String(Math.floor(index / 12)).padStart(4, '0') + '-' +
    String(index % 12 + 1).padStart(2, '0')
}

// Both the first month and the month just past the end must be representable.
function range(first, limit) {
  if (first < 12 || limit >= 120000 || first >= limit) {
    throw new RangeError('Expected an ordered range within years 0001–9999, including its exclusive end')
  }

  const from = monthKey(first)
  const start = from + '-01'
  const endExclusive = monthKey(limit) + '-01'
  const months = limit - first

  return Object.freeze({
    from,
    to: monthKey(limit - 1),
    start,
    endExclusive,
    months,
    // ECMAScript parses date-only ISO strings at midnight UTC, including years < 100.
    days: (Date.parse(endExclusive) - Date.parse(start)) / 86400000,
    previous: () => range(first - months, first),
    next: () => range(limit, limit + months),
    lastYear: () => range(first - 12, limit - 12),
    toRange: () => ({ start, endExclusive }),
    toQuery: () => 'start=' + start + '&endExclusive=' + endExclusive,
  })
}

/** Whole months, inclusive at input and half-open at output. FY labels use the starting year. */
export function createPeriod(input, options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('Expected an options object, e.g. { fiscalStart: 4 }')
  }
  const { fiscalStart = 1 } = options
  if (!Number.isInteger(fiscalStart) || fiscalStart < 1 || fiscalStart > 12) {
    throw new RangeError('fiscalStart must be an integer from 1 to 12')
  }

  if (input && typeof input === 'object') {
    return range(monthIndex(input.from), monthIndex(input.to) + 1)
  }
  if (typeof input !== 'string') throw new TypeError('Expected a period string or { from, to }')

  const match = /^(\d{4})(?:-Q([1-4]))?$/.exec(input)
  if (!match) {
    const first = monthIndex(input)
    return range(first, first + 1)
  }

  const year = Number(match[1])
  if (year === 0) throw new RangeError('Year must be at least 0001')
  const quarter = match[2]
  const first = year * 12 + fiscalStart - 1 + (quarter ? (Number(quarter) - 1) * 3 : 0)
  return range(first, first + (quarter ? 3 : 12))
}
