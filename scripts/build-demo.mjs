import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const data = (mime, value) => 'data:' + mime + ';base64,' + Buffer.from(value).toString('base64')
const imports = {
  './chart.js': data('text/javascript', read('demo/chart.js')),
  'period-kit': data('text/javascript', read('index.js')),
  'period-kit/picker': data('text/javascript', read('picker.js').replace("'./index.js'", "'period-kit'")),
}
const styles = (read('picker.css') + '\n' + read('demo/styles.css'))
  .replace('@manrope@', data('font/woff2', readFileSync('demo/fonts/manrope.woff2')))
  .replace('@plex@', data('font/woff2', readFileSync('demo/fonts/plex.woff2')))
const licenses = ['Manrope', 'Plex'].map(name => read('demo/fonts/LICENSE-' + name + '.txt')).join('\n')
const html = read('demo/template.html')
  .replace('@version@', JSON.parse(read('package.json')).version)
  .replace('/* styles */', () => styles + '\n/*\n' + licenses + '\n*/')
  .replace('@imports@', () => JSON.stringify({ imports }))
  .replace('/* preview */', () => read('demo/main.js'))
mkdirSync('playground', { recursive: true })
writeFileSync('playground/index.html', html)
console.log('Built standalone playground/index.html (' + Buffer.byteLength(html) + ' bytes)')
