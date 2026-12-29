// Run in a clean consumer project after installing the actual tarball.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createPeriod } from 'period-kit'
import { mountPicker } from 'period-kit/picker'

const root = new URL('./', import.meta.resolve('period-kit/package.json'))
const read = file => readFileSync(new URL(file, root), 'utf8')
const pkg = JSON.parse(read('package.json'))
assert.deepEqual(readdirSync(root).sort(), [
  'LICENSE', 'README.md', 'index.d.ts', 'index.js', 'package.json',
  'picker.css', 'picker.css.d.ts', 'picker.d.ts', 'picker.js',
])
for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
  assert.deepEqual(Object.keys(pkg[field] ?? {}), [], field)
}
assert.equal(import.meta.resolve('period-kit/picker.css'), new URL('picker.css', root).href)
assert.equal(typeof mountPicker, 'function')
const q4 = createPeriod('2026-Q4', { fiscalStart: 4 })
assert.deepEqual(q4.toRange(), { start: '2027-01-01', endExclusive: '2027-04-01' })
assert.equal(q4.previous().from, '2026-10')
assert.equal(q4.lastYear().from, '2026-01')

// Compile the example that people actually copy, not a second hand-written version.
const readme = read('README.md')
assert.ok(readme.includes('npm install period-kit'))
const block = readme.split('## Browser picker')[1]?.split('```js\n')[1]?.split('```')[0]
assert.ok(block?.includes('mountPicker('))
writeFileSync('readme-picker.mts', block)
console.log('Verified package contents, exports, dependencies and fiscal dates for', pkg.version)
