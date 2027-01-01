// Makes everything the 3D version needs out of the browser version: npm run build in the main folder does it.
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { bundle } from './make/bundle.mjs'
import { made, parts } from './make/made.mjs'
import { game, rule, setup } from './make/setup.mjs'

const here = path => fileURLToPath(new URL(path,import.meta.url))
const write = (path, data) => { const to = here(path); let old; try { old = readFileSync(to) } catch {} if (!old || Buffer.compare(old,Buffer.from(data))) writeFileSync(to,data) }
// The first four bytes say how long it is when it is open again
const small = data => { const size = Buffer.alloc(4), out = gzipSync(data,{level:9}); size.writeUInt32LE(data.length); out[9] = 255; return Buffer.concat([size,out]) }
write('rules/all.js',bundle(rule('main.js'),setup))
// The bodies take a while, so a file of them is only made again when something it comes from is different
{
  let last = {}
  try { last = JSON.parse(readFileSync(here('models/made.txt'),'utf8')) } catch {}
  const old = Object.keys(parts).filter(file => process.argv[2]==='all' || last[file]!==made[file] || !existsSync(here(`models/${file}.bin`)) || file==='worlds' && !existsSync(here('models/lands.json')))
  if (old.length) mkdirSync(here('models'),{recursive:true})
  for (const file of old) {
    write(`models/${file}.bin`,small(await (await import('./make/models.mjs')).pack(file)))
    if (file==='worlds') write('models/lands.json',JSON.stringify((await import('./make/worlds.mjs')).lands))
    write('models/made.txt',JSON.stringify(last = {...last,[file]:made[file]}))
  }
}
for (const dir of ['items','fonts','models']) mkdirSync(here(dir),{recursive:true})
// The floor of every place, lying and upright, and the surface of its stone. Only when they have changed: that takes a minute
{
  const mark = made.floors, list = JSON.parse(readFileSync(here('models/made.txt'),'utf8')), {signs,stone} = await import('./make/floors.mjs')
  const all = Object.keys(signs).flatMap(id => ['wide','tall'].map(shape => [here(`models/floor-${id}-${shape}.bin`),id,shape]))
  if (list.floors!==mark || !existsSync(here('models/floors.bin')) || all.some(([file]) => !existsSync(file))) {
    write('models/floors.bin',small(stone()))
    await Promise.all([0,1,2,3].map(i => new Promise((done, fail) => execFile(process.execPath,[here('make/slabs.mjs'),...all.filter((_, k) => k%4===i).flat()],e => e ? fail(e) : done()))))
    write('models/made.txt',JSON.stringify({...list,floors:mark}))
  }
}
// The dents of the clay on the pages: 128 x 128 points that fit together at all sides
{
  const n = 128, out = Buffer.alloc(n*n*4), byte = v => Math.max(0,Math.min(255,Math.round(v*255)))
  let seed = 7
  const chance = () => (seed = seed*16807%2147483647)/2147483647
  // Prints of thumbs, wide and soft. hill: how high the surface is, and how it leans there
  const prints = (count, small, large) => Array.from({length:count},() => [chance(),chance(),small+chance()*(large-small),chance()<.5 ? -1 : 1])
  const hill = (list, u, v) => { let h = 0, a = 0, b = 0; for (const [x,y,r,way] of list) { let p = u-x, q = v-y; p -= Math.round(p); q -= Math.round(q); const e = Math.exp(-(p*p+q*q)/(r*r))*way; h += e; a -= 2*p/r*e; b -= 2*q/r*e } return [h,a,b] }
  const thumbs = prints(46,.07,.2), hand = [prints(30,.09,.18),prints(30,.09,.18)]
  for (let y = 0; y<n; y++) for (let x = 0; x<n; x++) {
    const o = (y*n+x)*4, [,a,b] = hill(thumbs,x/n,y/n), [c] = hill(hand[0],x/n,y/n), [d] = hill(hand[1],x/n,y/n)
    out[o] = byte(.5+a*.16); out[o+1] = byte(.5+b*.16); out[o+2] = byte(.5+c*.2); out[o+3] = byte(.5+d*.2)
  }
  write('models/dents.bin',out)
}
// The pictures of the items and the letters are the same as in the browser
for (const name of readdirSync(game('items'))) if (name.endsWith('.webp')) write('items/'+name,readFileSync(game('items/'+name)))
for (const name of readdirSync(game('ults'))) write('items/ult-'+name,readFileSync(game('ults/'+name)))
for (const name of ['jost','manrope']) write(`fonts/${name}.woff2`,readFileSync(game(name+'.woff2')))
await import('./make/signs.mjs') // the star, the dice and a few more
