import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { activity } from './tracker.js'
import { prepareRatings } from './ratings.js'
import { earned, loadStickers, sheet } from './stickers.js'

const at = (y,m,d,h=20) => new Date(y,m-1,d,h).getTime()
const show = seen => ({episodes:Array.from({length:9},(_,i)=>({n:i+1})),seen,filmSeen:{}})

test('the calendar counts days and keeps a streak open until tonight', () => {
  const now = at(2026,4,1,9) // Wednesday, after the change to daylight saving time
  const result = activity([show({1:at(2026,3,28),2:at(2026,3,29),3:at(2026,3,30),4:at(2026,3,31),5:at(2026,3,31,23)})],now,2)
  assert.equal(result.streak,4)
  assert.equal(result.week,3)
  assert.deepEqual(result.days.map(d=>d.count),[0,0,0,0,0,1,1,1,2,0])
  assert.equal(result.days[0].date.getDay(),1)
})

test('marking many episodes at once is not a watching day', () => {
  const now = at(2026,4,1)
  assert.equal(activity([show({1:now,2:now,3:now})],now).streak,0)
})

test('the offline copy contains every file the app needs', () => {
  const files = [...readFileSync('sw.js','utf8').match(/const shell = \[([^]*?)\n\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1])
  for (const file of files) assert.ok(existsSync(file),file)
  const needed = ['assets','data','props','vhs'].flatMap(dir=>readdirSync(dir)
    .filter(name=>/\.(js|json|css|svg|ttf)$|-logo\./.test(name)).map(name=>dir+'/'+name))
  for (const [,file] of readFileSync('app.js','utf8').matchAll(/from '\.\/([^']+)'/g)) needed.push(file)
  assert.deepEqual(needed.filter(file=>!files.includes(file)),[])
  for (const {src} of JSON.parse(readFileSync('manifest.webmanifest')).icons) assert.ok(existsSync(src),src)
})

const guides = JSON.parse(readFileSync('data/guides.json'))
const stickers = JSON.parse(readFileSync('data/stickers.json'))

test('every arc has a sticker motif', () => {
  for (const [slug,{arcs}] of Object.entries(guides)) for (const arc of arcs ?? []) {
    assert.ok(stickers.glyphs[stickers.motifs[slug]?.[parseInt(arc.episodes)]],slug+' '+arc.name)
  }
})

test('stickers follow finished arcs and keep their places', () => {
  loadStickers(stickers)
  const slug = 'fullmetal-alchemist-brotherhood'
  const series = prepareRatings({episodes:Array.from({length:64},(_,i)=>({n:i+1})),seen:{},source:{slug}},guides[slug])
  assert.equal(sheet(series,arc=>arc.name),'')
  const watch = n => { for (let i=1;i<=n;i++) series.seen[i] = i }
  watch(5)
  const first = sheet(series,arc=>arc.name).match(/<g data-arc="1"[^>]+>/)[0]
  watch(64)
  assert.equal(earned(series).length,series.arcs.length)
  assert.ok(sheet(series,arc=>arc.name).includes(first))
  for (const slug of Object.keys(guides)) {
    const full = prepareRatings({episodes:Array.from({length:1200},(_,i)=>({n:i+1})),seen:{},source:{slug}},guides[slug])
    for (let i=1;i<=1200;i++) full.seen[i] = i
    const places = [...sheet(full,arc=>arc.name).matchAll(/translate\(([\d.]+ [\d.]+)\) rotate/g)].map(m=>m[1])
    assert.equal(new Set(places).size,earned(full).length,slug)
  }
  delete series.seen[3]
  assert.ok(!earned(series).some(arc=>arc.id===1))
})
