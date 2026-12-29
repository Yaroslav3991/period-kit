import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

for (const file of ['index.js', 'picker.js', 'picker.css']) {
  const contents = readFileSync(file)
  console.log(file, contents.length, 'bytes,', gzipSync(contents, { level: 9 }).length, 'bytes gzip')
}
