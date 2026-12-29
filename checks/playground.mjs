// Run in the isolated consumer workspace in .github/workflows/ci.yml.
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { checkPicker } from './picker.mjs'

const engine = process.argv[2] ?? 'chromium'
const options = engine === 'chromium' ? { channel: process.env.BROWSER_CHANNEL } : {}
const browser = await ({ chromium, firefox, webkit })[engine].launch(options)
try {
  await checkPicker(browser)
  const page = await browser.newPage({ reducedMotion: 'reduce', hasTouch: true })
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
  const link = new URL(page.url())
  assert.equal(link.hash, '#from=2023-04&to=2024-05&fiscal=4&compare=off')
  await page.reload()
  await get('#title:not(:empty)').waitFor()
  assert.equal(await get('#end').textContent(), '2024-06-01')
  assert.equal(await get('#compare').inputValue(), 'off')
  assert.equal(await get('#fiscal').inputValue(), '4')
  await get('[data-tab="picker"]').click()
  assert.match(await get('#snippet').textContent(), /if \(!target\) throw/)
  await page.setViewportSize({ width: 360, height: 850 })
  await get('.group').first().tap()
  assert.ok(await get('.tip').isVisible())
  await get('#amount').tap()
  assert.ok(await get('.tip').isHidden())
  await get('button[data-theme="dark"]').click()
  assert.equal(await get('html').getAttribute('data-theme'), 'dark')
  await page.evaluate(() => { location.hash = 'from=1800-01&to=2099-12&compare=lastYear' })
  await get('#start').filter({ hasText: '1800-01-01' }).waitFor()
  assert.equal(await get('#change').textContent(), '0.0%')
  const ticks = await get('.group .label').allTextContents()
  assert.equal(new Set(ticks).size, 12, 'Grouped labels must distinguish centuries')
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    assert.ok(await get('#end').evaluate(el => el.getBoundingClientRect().bottom + scrollY < innerHeight))
    for (const bar of [get('.group').first(), get('.group').last()]) {
      await bar.focus()
      assert.ok(await get('.tip').evaluate(el => {
        const rect = el.getBoundingClientRect()
        return rect.width > 0 && rect.left >= 0 && rect.right <= innerWidth
      }), `Tooltip outside ${width}px viewport`)
      await page.keyboard.press('Escape')
      assert.ok(await get('.tip').isHidden())
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.deepEqual(errors, [])
  console.log(engine, browser.version(), 'passed')
} finally {
  await browser.close()
}
