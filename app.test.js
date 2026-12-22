import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { activity } from './tracker.js'
import { prepareRatings } from './ratings.js'
import { earned, loadStickers, sheet } from './stickers.js'
import { signs } from './recorder.js'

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
  const modules = new Set(['app.js'])
  for (const file of modules) if (!file.includes('/')) {
    for (const [,name] of readFileSync(file,'utf8').matchAll(/from '\.\/([^']+)'/g)) modules.add(name)
  }
  needed.push(...modules)
  assert.deepEqual(needed.filter(file=>!files.includes(file)),[])
  for (const {src} of JSON.parse(readFileSync('manifest.webmanifest')).icons) assert.ok(existsSync(src),src)
})

test('every design has a name and colours that are easy to read', () => {
  const [css,app,html] = ['style.css','app.js','index.html'].map(file=>readFileSync(file,'utf8'))
  const ids = [...html.matchAll(/<button data-theme="(\w+)"/g)].map(m=>m[1])
  assert.deepEqual(ids,['light','dark','glut','roehre','mitternacht','neon'])
  const luminance = hex => hex.slice(1).match(/../g).map(part=>parseInt(part,16)/255)
    .map(v=>v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0)
  const contrast = (a,b) => { const [x,y] = [luminance(a),luminance(b)].sort((p,q)=>q-p); return (x+.05)/(y+.05) }
  for (const id of ids) {
    const rule = css.match(new RegExp(`\\[data-theme=${id}\\] \\{([^}]+)`))[1]
    const color = Object.fromEntries([...rule.matchAll(/--([\w-]+):(#\w{6})\b/g)].map(m=>[m[1],m[2]]))
    assert.match(app,new RegExp(`\\b${id}:(t\\(|')`),id)
    if (id==='light' || id==='dark') continue
    for (const pair of ['ink bg','ink paper','sub bg','sub paper','accent bg','accent-text bg','accent-text paper','on-accent accent']) {
      const [text,ground] = pair.split(' ').map(name=>color[name])
      assert.ok(contrast(text,ground)>=6,`${id} ${pair} ${contrast(text,ground).toFixed(2)}`)
    }
  }
})

test('the recorder display knows every sign it has to show', () => {
  for (const sign of 'FOLGE EPISODE EJECT 0123456789 --:--'.replaceAll(' ','')) assert.ok(signs[sign],sign)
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
