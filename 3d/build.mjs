// Makes everything the 3D version needs out of the browser version: npm run build in the main folder does it.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { heroes } from './make/heroes.mjs'
import { foes } from './make/foes.mjs'
import { pack } from './make/models.mjs'
import { bundle } from './make/bundle.mjs'
import { lands, models } from './make/worlds.mjs'

const here = path => fileURLToPath(new URL(path,import.meta.url))
const write = (path, data) => { const to = here(path); let old; try { old = readFileSync(to) } catch {} if (!old || Buffer.compare(old,Buffer.from(data))) writeFileSync(to,data) }
// The first four bytes say how long it is when it is open again
const small = data => { const size = Buffer.alloc(4), out = gzipSync(data,{level:9}); size.writeUInt32LE(data.length); out[9] = 255; return Buffer.concat([size,out]) }
write('models/figures.bin',small(pack({...Object.fromEntries(Object.entries(heroes).map(([id,make]) => ['hero:'+id,make()])),...foes})))
const rule = name => here('rules/'+name), game = name => here('../phase-shift/'+name)
write('rules/all.js',bundle(rule('main.js'),{page:rule('page.js'),instead:{[game('draw.js')]:rule('picture.js'),[game('sounds.js')]:rule('noise.js'),[game('fresh.js')]:rule('still.js')}}))
write('models/worlds.bin',small(pack(models)))
write('models/lands.json',JSON.stringify(lands))
// The pictures of the items and the letters are the same as in the browser
for (const dir of ['items','fonts','models']) mkdirSync(here(dir),{recursive:true})
for (const name of readdirSync(game('items'))) if (name.endsWith('.webp')) write('items/'+name,readFileSync(game('items/'+name)))
write('fonts/manrope.woff2',readFileSync(game('manrope.woff2')))
