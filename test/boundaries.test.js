import test from 'node:test'
import assert from 'node:assert/strict'
import { createPeriod } from '../index.js'

test('February follows Gregorian leap rules even for years below 100', () => {
  for (const [year, days] of [
    ['0004', 29], ['0099', 28], ['0100', 28], ['0400', 29],
    ['1900', 28], ['2000', 29], ['2024', 29], ['2100', 28],
  ]) {
    const february = createPeriod(`${year}-02`)
    assert.equal(february.days, days, year)
    assert.equal(february.start, `${year}-02-01`)
    assert.equal(february.endExclusive, `${year}-03-01`)
  }
})

test('fiscal quarters belong to the year in which the fiscal year starts', () => {
  const options = { fiscalStart: 12 }
  const year = createPeriod('2023', options)
  const first = createPeriod('2023-Q1', options)
  const last = createPeriod('2023-Q4', options)
  assert.deepEqual(year.toRange(), { start: '2023-12-01', endExclusive: '2024-12-01' })
  assert.equal(year.days, 366)
  assert.equal(first.start, year.start)
  assert.equal(first.endExclusive, '2024-03-01')
  assert.equal(first.days, 91)
  assert.equal(first.lastYear().days, 90)
  assert.equal(last.from, '2024-09')
  assert.equal(last.endExclusive, year.endExclusive)
  assert.deepEqual(last.next().toRange(), createPeriod('2024-Q1', options).toRange())
})

test('explicit months ignore fiscal offsets and shifts preserve the month count', () => {
  const options = { fiscalStart: 4 }
  const range = createPeriod({ from: '2023-11', to: '2024-02' }, options)
  assert.equal(createPeriod('2023-11', options).start, '2023-11-01')
  assert.equal(range.months, 4)
  assert.equal(range.days, 121)
  assert.equal(range.toQuery(), 'start=2023-11-01&endExclusive=2024-03-01')
  assert.deepEqual(range.previous().toRange(), { start: '2023-07-01', endExclusive: '2023-11-01' })
  assert.deepEqual(range.next().toRange(), { start: '2024-03-01', endExclusive: '2024-07-01' })
  assert.deepEqual(range.lastYear().toRange(), { start: '2022-11-01', endExclusive: '2023-03-01' })
  assert.deepEqual(range.previous().next().toRange(), range.toRange())
})

test('the exclusive upper bound must also fit a four-digit year', () => {
  const first = createPeriod('0001-01')
  const last = createPeriod('9999-11')
  assert.equal(first.from, '0001-01')
  assert.equal(last.endExclusive, '9999-12-01')
  assert.throws(() => first.previous())
  assert.throws(() => first.lastYear())
  assert.throws(() => last.next())
  for (const value of ['0000', '0000-12', '9999-12', '9999-Q4', '9999', '10000-01']) {
    assert.throws(() => createPeriod(value), value)
  }
})

test('invalid periods and fractional fiscal starts are never normalized', () => {
  for (const value of [
    '', ' 2024', '2024-02 ', '2024-02\n', '24-02', '2024-2', '2024-00',
    '2024-13', '2024-Q0', '2024-Q5', '2024-02-01', null, 2024, {},
    { from: '2024-01' }, { from: '2024-03', to: '2024-02' },
    { from: '2024-13', to: '2025-02' },
  ]) {
    assert.throws(() => createPeriod(value), JSON.stringify(value))
  }
  for (const fiscalStart of [0, 13, 1.5, NaN, '4']) {
    assert.throws(() => createPeriod('2024', { fiscalStart }), String(fiscalStart))
  }
})
