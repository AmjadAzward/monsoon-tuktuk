import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
// Fingerprint the full asset set, including unversioned models and the decoder.
const files = readdirSync('dist', { recursive: true })
  .filter((f) => f !== 'sw.js' && statSync('dist/' + f).isFile())
  .sort()
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(readFileSync('dist/' + file))
const worker = readFileSync('scripts/worker.js', 'utf8')
const version = hash.update(worker).digest('hex').slice(0, 16)
writeFileSync(
  'dist/sw.js',
  "const version='monsoon-" +
    version +
    "',files=" +
    JSON.stringify(files.map((f) => '/' + f)) +
    '\n' +
    worker,
)
