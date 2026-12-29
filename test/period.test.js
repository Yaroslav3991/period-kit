import test from 'node:test'
import assert from 'node:assert/strict'
import { createPeriod } from 'period-kit'

test('an inclusive selection yields immutable dates and a portable query', () => {
  const input = { from: '2026-04', to: '2026-09' }
  const p = createPeriod(input)
  input.to = '2026-12'
  assert.equal(p.days, 183)
  assert.equal(p.months, 6)
  assert.equal(p.to, '2026-09')
  assert.equal(p.start, '2026-04-01')
  assert.equal(p.endExclusive, '2026-10-01')
  assert.deepEqual(Object.fromEntries(new URLSearchParams(p.toQuery())), p.toRange())
  assert.throws(() => { p.from = '2027-02' }, TypeError)
  assert.deepEqual(createPeriod(p).toRange(), p.toRange())
})

test('each fiscal year is exactly partitioned by its four quarters', () => {
  for (const year of ['1899', '1999', '2024', '2026']) {
    for (let fiscalStart = 1; fiscalStart <= 12; fiscalStart++) {
      const options = { fiscalStart }
      const whole = createPeriod(year, options)
      const quarters = [1, 2, 3, 4].map(q => createPeriod(year + '-Q' + q, options))
      assert.equal(quarters[0].start, whole.start)
      assert.equal(quarters[3].endExclusive, whole.endExclusive)
      assert.equal(quarters.reduce((sum, q) => sum + q.days, 0), whole.days)
      for (let i = 1; i < 4; i++) assert.equal(quarters[i - 1].endExclusive, quarters[i].start)
    }
  }
})

test('a full Gregorian cycle contains 146097 days in every host time zone', () => {
  const range = createPeriod({ from: '1801-01', to: '2200-12' })
  assert.equal(range.days, 146097)
  assert.equal(range.previous().endExclusive, range.start)
  assert.equal(range.next().start, range.endExclusive)
})

test('mistyped fiscal options cannot silently shift a report to January', () => {
  for (const options of [4, '4', true, null, []]) {
    assert.throws(() => createPeriod('2026-Q1', options), TypeError)
  }
  assert.equal(createPeriod('2026-Q1', { fiscalStart: 4 }).from, '2026-04')
  assert.equal(createPeriod('2026-Q1').from, '2026-01')
})

test('period operations cannot be overwritten', () => {
  const p = createPeriod('2026')
  assert.throws(() => { p.next = p.previous }, TypeError)
  assert.equal(p.next().from, '2027-01')
})
