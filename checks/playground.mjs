// Optional release smoke test. Copy this file and the standalone HTML into a
// separate Playwright workspace (see .github/workflows/ci.yml).
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'

const engine = process.argv[2] ?? 'chromium'
const browser = await ({ chromium, firefox, webkit })[engine].launch()
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(7000)
  await page.goto(new URL('index.html', import.meta.url).href + '#from=2023-11&to=2024-02')
  const get = selector => page.locator(selector)
  await get('#title:not(:empty)').waitFor()
  assert.equal(await get('#length').textContent(), '4 months · 121 days')
  assert.equal(await get('.group').count(), 4)
  await get('#fiscal').selectOption('4')
  await get('[data-quarter="4"]').click()
  assert.equal(await get('#start').textContent(), '2024-01-01')
  assert.equal(await get('#end').textContent(), '2024-04-01')
  assert.match(await get('#snippet').textContent(), /'2023-Q4', \{ fiscalStart: 4 \}/)
  await get('[data-month="2023-04"]').click()
  await page.keyboard.press('ArrowRight')
  assert.equal(await get('.pk-in').count(), 2)
  await page.keyboard.press('Tab')
  assert.equal(await get('.pk-in').count(), 3)
  await get('#fiscal').focus()
  assert.equal(await get('.pk-in').count(), 1)
  await get('[data-step="1"]').click()
  await get('[data-month="2024-05"]').click()
  await get('[data-tab="range"]').click()
  assert.deepEqual(JSON.parse(await get('#snippet').textContent()), {
    start: '2023-04-01', endExclusive: '2024-06-01',
  })
  await get('#compare').selectOption('off')
  assert.equal(await get('.past').count(), 0)
  await get('button[data-theme="dark"]').click()
  assert.equal(await get('html').getAttribute('data-theme'), 'dark')
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.deepEqual(errors, [])
  console.log(engine, browser.version(), 'passed')
} finally {
  await browser.close()
}
