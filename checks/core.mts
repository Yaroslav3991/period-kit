// This must compile without the DOM library.
import { createPeriod, type Period, type DateRange } from 'period-kit'

const p: Period = createPeriod({ from: '2023-11', to: '2024-02' })
const range: DateRange = p.previous().next().toRange()
const from: string = range.start
const days: number = p.days
const query: string = p.lastYear().toQuery()

// @ts-expect-error Periods are immutable, including operations.
p.next = p.previous
// @ts-expect-error An explicit range needs both endpoints.
createPeriod({ from: '2023-11' })
// @ts-expect-error Fiscal settings must be an options object.
createPeriod('2026-Q1', 4)
