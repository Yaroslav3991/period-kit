import type { MonthRange, Period, PeriodOptions } from './index.js'

export interface PickerOptions extends PeriodOptions {
  /** Initially selected period. Defaults to the local current month. */
  value?: string | MonthRange
  /** Month names only. The remaining controls are in English. */
  locale?: string
  /** Called after a user selection, including the first click of a range. */
  onChange?: (period: Period) => void
}

export interface Picker {
  readonly value: Period
  /** Set the period and reset the visible year without calling onChange. */
  setValue(input: string | MonthRange): void
  destroy(): void
}

export function mountPicker(target: HTMLElement, options?: PickerOptions): Picker
