export interface MonthRange {
  /** First included month, YYYY-MM. */
  readonly from: string
  /** Last included month, YYYY-MM. */
  readonly to: string
}

export interface DateRange {
  /** First included date, YYYY-MM-DD. */
  readonly start: string
  /** First date after the period, YYYY-MM-DD. */
  readonly endExclusive: string
}

export interface Period extends MonthRange, DateRange {
  readonly months: number
  readonly days: number
  readonly previous: () => Period
  readonly next: () => Period
  readonly lastYear: () => Period
  readonly toRange: () => DateRange
  readonly toQuery: () => string
}

export interface PeriodOptions {
  /** First month of the fiscal year, from 1 (January) to 12 (December). Defaults to 1. */
  fiscalStart?: number
}

/** Accepts YYYY-MM, YYYY-Q1 … YYYY-Q4, YYYY or an inclusive month range.
 * Fiscal years are named by the year in which they begin. */
export function createPeriod(input: string | MonthRange, options?: PeriodOptions): Period
