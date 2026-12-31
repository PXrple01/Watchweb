// Makes everything the 3D version needs out of the browser version: npm run build in the main folder does it.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { bundle } from './make/bundle.mjs'
import { game, rule, setup } from './make/setup.mjs'

const here = path => fileURLToPath(new URL(path,import.meta.url))
const write = (path, data) => { const to = here(path); let old; try { old = readFileSync(to) } catch {} if (!old || Buffer.compare(old,Buffer.from(data))) writeFileSync(to,data) }
// The first four bytes say how long it is when it is open again
const small = data => { const size = Buffer.alloc(4), out = gzipSync(data,{level:9}); size.writeUInt32LE(data.length); out[9] = 255; return Buffer.concat([size,out]) }
write('rules/all.js',bundle(rule('main.js'),setup))
// The bodies take a while, so they are only made again when one of the files they come from is different
const from = [...readdirSync(here('make')).filter(n => n.endsWith('.mjs')).sort().map(n => here('make/'+n)),game('figures.js'),game('ink.js')], hash = createHash('sha256')
for (const file of from) hash.update(readFileSync(file))
export const made = hash.digest('hex').slice(0,16)
if (process.argv[2]==='all' || !['figures.bin','worlds.bin','lands.json','made.txt'].every(n => existsSync(here('models/'+n))) || readFileSync(here('models/made.txt'),'utf8')!==made) {
  const [{pack},{lands}] = await Promise.all(['models','worlds'].map(n => import(`./make/${n}.mjs`)))
  for (const file of ['figures','worlds']) write(`models/${file}.bin`,small(await pack(file)))
  write('models/lands.json',JSON.stringify(lands))
  write('models/made.txt',made)
}
// The pictures of the items and the letters are the same as in the browser
for (const dir of ['items','fonts','models']) mkdirSync(here(dir),{recursive:true})
for (const name of readdirSync(game('items'))) if (name.endsWith('.webp')) write('items/'+name,readFileSync(game('items/'+name)))
write('fonts/manrope.woff2',readFileSync(game('manrope.woff2')))
