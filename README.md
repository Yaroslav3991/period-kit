<div align="center">

# period-kit

**Month ranges and fiscal quarters for JavaScript and TypeScript.**

[![npm version](https://img.shields.io/npm/v/period-kit?color=234be3)](https://www.npmjs.com/package/period-kit)
[![CI](https://github.com/Yaroslav3991/period-kit/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Yaroslav3991/period-kit/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-35405c)](https://github.com/Yaroslav3991/period-kit/blob/main/LICENSE)

[Open the playground](https://yaroslav3991.github.io/period-kit/) · [npm](https://www.npmjs.com/package/period-kit) · [Try an April fiscal year](https://yaroslav3991.github.io/period-kit/#from=2027-01&to=2027-03&fiscal=4&compare=lastYear) · [Download the offline demo](https://raw.githubusercontent.com/Yaroslav3991/period-kit/main/playground/index.html)

</div>

<a href="https://yaroslav3991.github.io/period-kit/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Yaroslav3991/period-kit/main/docs/playground-dark.png">
    <img src="https://raw.githubusercontent.com/Yaroslav3991/period-kit/main/docs/playground.png" alt="Select a period, compare sample revenue and copy the matching JavaScript" width="100%">
  </picture>
</a>

Pick **April through September**. Get **April 1 up to, but excluding, October 1**. The same boundaries work in a dashboard, a URL or a server query. You never have to calculate the last millisecond of September.

- One pure function. No runtime dependencies, DOM, timers or time zone configuration in the core.
- Optional browser picker with keyboard controls and a separate stylesheet.
- ESM with TypeScript declarations. No compilation step.

## Quick start

```sh
npm install period-kit
```

```js
import { createPeriod } from 'period-kit'

const report = createPeriod({ from: '2026-04', to: '2026-09' })

report.toRange()  // { start: '2026-04-01', endExclusive: '2026-10-01' }
report.months     // 6
report.days       // 183
report.toQuery()  // 'start=2026-04-01&endExclusive=2026-10-01'
```

### Months, quarters and years

| Input to `createPeriod` | First included month | Last included month |
| --- | --- | --- |
| `'2024-02'` | Feb 2024 | Feb 2024 |
| `'2026-Q3'` | Jul 2026 | Sep 2026 |
| `'2026'` | Jan 2026 | Dec 2026 |
| `{ from: '2025-11', to: '2026-02' }` | Nov 2025 | Feb 2026 |

A fiscal year takes the name of its **starting year**. The optional `fiscalStart` month (1–12, default 1) shifts years and quarters. Explicit months always keep their calendar dates.

```js
const q4 = createPeriod('2026-Q4', { fiscalStart: 4 })
q4.toRange() // { start: '2027-01-01', endExclusive: '2027-04-01' }
q4.previous().from // '2026-10'
q4.next().from     // '2027-04'
q4.lastYear().from // '2026-01'
```

Periods are immutable. `previous()` and `next()` shift by the same number of **months**, so day counts can change. `lastYear()` shifts by twelve months. Each returns a new period.

### Filter a report

Use `from` and `to` as inclusive `YYYY-MM` values in the UI. For ISO date-only data, compare `start <= date < endExclusive` as shown below.

```js
const { start, endExclusive } = report.toRange()
const included = rows.filter(row => row.date >= start && row.date < endExclusive)
```

If your database stores instants, convert both date boundaries to midnight in your reporting time zone before querying. The library works with whole calendar months and never chooses that time zone for you.

Dates use four-digit Gregorian years from 0001 to 9999. The exclusive end must also fit, so November 9999 is the last selectable month. Invalid formats, reversed ranges and shifts outside these bounds throw.

## Browser picker

Add a `<div id="period"></div>` to your page. With a bundler that supports CSS imports you can use the following.

```js
import { mountPicker } from 'period-kit/picker'
import 'period-kit/picker.css'

const target = document.getElementById('period')
if (!target) throw new Error('Missing #period container')

const picker = mountPicker(target, {
  value: '2026-Q1',
  fiscalStart: 4,
  locale: 'en',
  onChange: period => console.log(period.toRange()),
})
```

Without a bundler, serve `index.js`, `picker.js` and `picker.css` together. Import `mountPicker` from `./picker.js` in a module script and load `picker.css` using a stylesheet link.

- Pick one month to apply it immediately. Pick a second in either direction to extend the selection, even across years. Press Escape to keep just the first month.
- Use arrows between months, Tab for controls and Enter or Space to select. A quarter or full year takes one click.
- `value` defaults to the local current month. `locale` controls month names. The remaining controls are in English.
- Read `picker.value`, call `picker.setValue('2026-Q2')` to update silently, and call `picker.destroy()` to detach it.
- Customize `--pk-accent`, `--pk-on`, `--pk-tint`, `--pk-ink`, `--pk-muted` and `--pk-line` on the container.

## Development

To try the latest source, run these scripts from a [repository clone](https://github.com/Yaroslav3991/period-kit) with Node.js 22 or later. No install step is needed.

```sh
npm test
npm run size
npm run build:demo
```

Open [playground/index.html](https://github.com/Yaroslav3991/period-kit/blob/main/playground/index.html) locally. The standalone page embeds the library, fonts and styles. Its chart uses synthetic data. The URL tracks the selected months, fiscal start and comparison mode, so you can bookmark or share any selection.

Edit the files in [demo](https://github.com/Yaroslav3991/period-kit/tree/main/demo) and regenerate the standalone page before committing. CI installs the tarball in a clean project, checks strict TypeScript examples, verifies the build and tests the picker and playground on Chromium, Firefox and WebKit. The test tools stay outside the package and its dependency tree.

## License

[MIT](https://github.com/Yaroslav3991/period-kit/blob/main/LICENSE). The playground embeds [Manrope](https://github.com/Yaroslav3991/period-kit/blob/main/demo/fonts/LICENSE-Manrope.txt) and [IBM Plex Mono](https://github.com/Yaroslav3991/period-kit/blob/main/demo/fonts/LICENSE-Plex.txt) under the SIL Open Font License.
