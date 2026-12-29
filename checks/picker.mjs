import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

// Use the installed CSS and JS as-is, outside the playground's styling and import map.
export async function checkPicker(browser) {
  const page = await browser.newPage({ viewport: { width: 320, height: 740 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const root = new URL('./', import.meta.resolve('period-kit/package.json'))
  await page.route('https://period.test/**', route => {
    const file = new URL(route.request().url()).pathname.slice(1)
    if (['index.js', 'picker.js', 'picker.css'].includes(file)) {
      return route.fulfill({ path: fileURLToPath(new URL(file, root)) })
    }
    return route.fulfill({
      contentType: 'text/html',
      headers: { 'Content-Security-Policy': "require-trusted-types-for 'script'" },
      body: `<!doctype html><link rel="stylesheet" href="picker.css">
        <main style="display:flex"><div id="period"></div></main>
        <script type="module">
          import { mountPicker } from './picker.js'
          window.changes = []
          window.picker = mountPicker(document.getElementById('period'), {
            value: '2024-05', onChange: p => changes.push(p.months)
          })
        </script>`,
    })
  })
  await page.goto('https://period.test/')
  assert.deepEqual(errors, [])
  for (const css of ['display:flex', 'display:grid;grid-template-columns:auto 1fr',
    'display:inline-block', 'width:max-content', 'position:absolute']) {
    const fits = await page.evaluate(style => {
      document.querySelector('main').style.cssText = style
      const month = document.querySelector('.pk-month')
      return month.clientWidth >= month.scrollWidth && month.clientWidth > 35 &&
        document.documentElement.scrollWidth <= innerWidth
    }, css)
    assert.ok(fits, 'Unusable picker in ' + css)
  }
  await page.locator('[data-month="2024-05"]').click()
  await page.getByRole('button', { name: 'Next year' }).click()
  await page.keyboard.press('Escape')
  await page.locator('[data-month="2025-05"]').click()
  await page.locator('[data-month="2025-03"]').click()
  assert.deepEqual(await page.evaluate(() => changes), [1, 1, 3])
  assert.deepEqual(await page.evaluate(() => {
    picker.setValue('2024-Q2')
    return [picker.value.from, changes.length]
  }), ['2024-04', 3])
  await page.evaluate(() => picker.destroy())
  assert.equal(await page.locator('.pk-picker').count(), 0)
  assert.deepEqual(errors, [])
  await page.close()
}
