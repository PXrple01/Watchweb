// The recap of a year: its numbers, its questions and the fifteen editions.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { prepareRatings } from './ratings.js'
import { setChapters, setSource } from './tracker.js'
import { knows } from './osd.js'

// The editions write their pages for a browser. They need only these few things of it.
const nothing = () => {}
const pen = new Proxy({},{get:() => () => ({addColorStop:nothing}),set:() => true})
globalThis.window = {coverArt:() => '<img src="cover.webp">'}
globalThis.document = {hidden:false, querySelector:() => null, querySelectorAll:() => [], getElementsByTagName:() => [], getElementsByClassName:() => [], addEventListener:nothing,
  createElement:() => ({style:{},dataset:{},append:nothing,remove:nothing,getContext:() => pen,toDataURL:() => 'data:,'})}
globalThis.matchMedia = () => ({matches:false,addEventListener:nothing})
globalThis.addEventListener = nothing
globalThis.MutationObserver = globalThis.IntersectionObserver = globalThis.ResizeObserver = class { observe() {} disconnect() {} }
globalThis.Path2D = class { moveTo() {} lineTo() {} arc() {} closePath() {} ellipse() {} rect() {} addPath() {} quadraticCurveTo() {} bezierCurveTo() {} }

const { years, yearFacts } = await import('./rewind/facts.js')
const { question, topics, kinds, title, place } = await import('./rewind/words.js')
const { editions, editionOf, firstYear } = await import('./rewind/editions.js')
const { souvenir } = await import('./rewind/souvenirs.js')
const { toolbox, larger, shot } = await import('./rewind/kit.js')
const { setEnglish } = await import('./ui.js')
const { sounds } = await import('./sound.js')

const read = name => JSON.parse(readFileSync(new URL(`./data/${name}.json`,import.meta.url)))
const sources = read('aniworld'), guides = read('guides'), books = read('manga'), minute = 6e4
const on = (year, month, day, hour = 20) => new Date(year,month-1,day,hour).getTime()
const numbers = (from, to) => Array.from({length:to-from+1},(_,i) => from+i)
// Marked in one go, or one after the other
const bulk = (from, to, time) => Object.fromEntries(numbers(from,to).map(n => [n,time]))
const evening = (from, to, start) => Object.fromEntries(numbers(from,to).map((n,i) => [n,start+i*25*minute]))
const shelf = (seen, scores = {}) => [
  ...Object.entries(sources).map(([id,source]) => prepareRatings(setSource({id,kind:source.kind || id,name:source.name,minutes:source.minutes,episodes:read(id),seen:{...seen[id]},filmSeen:{},picks:{},design:[0,0,0]},source),guides[source.slug],{episodes:{...scores[id]}})),
  ...Object.entries(books).map(([id,entry]) => prepareRatings(setChapters({id,kind:entry.kind,name:entry.name,minutes:entry.minutes,media:'manga',entry,seen:{...seen[id]},filmSeen:{},picks:{},design:[0,0,0]},entry),guides[entry.slug],{episodes:{...scores[id]}}))
]

// The first year is brought along, the second one is watched: five series on many evenings.
const first = {onepiece:bulk(1,300,on(2026,12,22)),bleach:bulk(1,40,on(2026,12,22,21)),bluelock:bulk(1,90,on(2026,12,22,22))}
const second = Object.fromEntries(Object.entries(first).map(([id,seen]) => [id,{...seen}]))
for (const month of numbers(1,12)) {
  Object.assign(second.onepiece,evening(297+month*4,300+month*4,on(2027,month,3+month)))
  Object.assign(second.monster ??= {},evening(month*2-1,month*2,on(2027,month,4+month,23)+50*minute))
  Object.assign(second.bluelock,evening(90+month,90+month,on(2027,month,20,17)))
}
Object.assign(second.bleach,evening(41,52,on(2027,5,28,17)))
second.ippo = evening(1,6,on(2027,8,2))
second.fmab = bulk(1,64,on(2027,9,9))
const scores = {onepiece:{35:9.7,36:8.1,310:7.4,311:8.8,312:9.1,313:6.2},bleach:{3:7.7,4:7.1,5:8,42:8.4,43:7.9,44:8.1},monster:{1:8.9,2:9.2,3:9.4,10:10},ippo:{1:8,2:8.2,3:7.5}}
const later = on(2028,1,3)
const samples = {
  first:yearFacts(shelf(first,scores),2026,{now:on(2027,1,3)}),
  second:yearFacts(shelf(second,scores),2027,{now:later}),
  short:yearFacts(shelf({monster:evening(1,11,on(2027,6,1,15))}),2027,{now:later}),
  manga:yearFacts(shelf({bluelock:Object.assign({},...numbers(1,12).map(month => evening(month*3-2,month*3,on(2027,month,8)))),pickmeup:bulk(1,20,on(2027,3,3))},{bluelock:{1:8,5:7,9:9}}),2027,{now:later})
}

test('a year can be rewound from 27 December on, if there is enough to tell',() => {
  assert.deepEqual(years(shelf(first),on(2026,12,26,23)),[])
  assert.deepEqual(years(shelf(first),on(2026,12,27,0)),[2026])
  assert.deepEqual(years(shelf(second),on(2027,12,26)),[2026])
  assert.deepEqual(years(shelf(second),later),[2026,2027])
  assert.deepEqual(years(shelf({monster:bulk(1,9,on(2026,5,1))}),later),[])
  assert.deepEqual(years(shelf({}),later),[])
})

test('the first year counts what you brought along, but knows no times',() => {
  const {first:f} = samples
  assert.ok(f.whole)
  assert.equal(f.episodes,340)
  assert.equal(f.chapters,90)
  assert.equal(f.times,null)
  assert.equal(f.before,null)
  assert.equal(f.top.id,'onepiece')
  assert.equal(f.best.score,9.7)
  assert.equal(f.best.n,35)
  assert.equal(f.hours,f.days*24+f.rest)
  assert.equal(f.type,'distance')
})

test('a later year only counts what was watched in it',() => {
  const {second:f} = samples
  assert.ok(!f.whole)
  assert.equal(f.episodes,48+24+12+6)
  assert.equal(f.chapters,12)
  // A whole series entered in one go was not watched this year.
  assert.equal(f.added,64)
  assert.ok(f.list.every(({id}) => id!=='fmab'))
  assert.equal(f.before.episodes,340)
  // The best episode of the first year does not win again.
  assert.equal(f.best.score,10)
  assert.equal(f.best.id,'monster')
  assert.equal(f.times.busiest.count,12)
  assert.equal(new Date(f.times.busiest.time).getMonth(),4)
  assert.equal(f.times.strongest,4)
  assert.equal(f.times.night.count,12)
  assert.deepEqual(f.times.night.names,['Bleach'])
  assert.equal(f.times.months.reduce((sum,{count}) => sum+count,0),f.episodes+f.chapters)
  assert.equal(f.times.daily.flat().reduce((sum,count) => sum+count,0),f.episodes+f.chapters)
  assert.equal(f.times.daily[1].length,28)
})

test('readers get a year as well',() => {
  const {manga:f} = samples
  assert.equal(f.series.length,0)
  assert.equal(f.chapters,56)
  assert.equal(f.list,f.books)
  assert.ok(f.hours>0)
  assert.ok(f.best.manga)
})

test('every question has three different answers, and exactly one is right',() => {
  const asked = new Set()
  for (const f of Object.values(samples)) for (const topic of topics) {
    const found = question(f,topic)
    if (!found) continue
    asked.add(found.id)
    assert.equal(new Set(found.options.map(({text}) => text)).size,3,found.ask)
    assert.equal(found.options.filter(({right}) => right).length,1,found.ask)
    assert.ok(found.yes && found.no && !/undefined|NaN/.test(JSON.stringify(found)),found.ask)
    // The same year asks the same way on every device.
    assert.deepEqual(question(f,topic),found)
  }
  assert.deepEqual([...asked].sort(),[...topics].sort())
})

test('a series you add yourself belongs to your year like every other one',() => {
  const total = 24, own = prepareRatings(setSource({id:'s1',kind:'custom',userAdded:true,name:'Dandadan',episodes:Array.from({length:total},(_,i) => ({n:i+1,title:'Episode '+(i+1)})),seen:evening(1,total,on(2026,12,23)),filmSeen:{},picks:{},design:[1,2,0]},{slug:'dandadan',seasons:[12,12]}),undefined,{episodes:{3:6.1,5:9.9,8:7.2,9:8.3,10:7.5,11:7.9,12:6.8,14:8.8,15:7.7,16:7},arcs:{}})
  const f = yearFacts([...shelf({onepiece:bulk(1,20,on(2026,12,22))}),own],2026,{now:on(2027,1,2)})
  assert.equal(f.list[0].name,'Dandadan')
  assert.deepEqual([f.best.name,f.best.no,f.best.untitled],['Dandadan',5,true])
  // It has no titles. So the pages call the episode by the name of the series, never only "Episode 5".
  assert.equal(title(f.best),'Dandadan')
  assert.equal(question(f,'worst').id,'worst')
  assert.ok(question(f,'worst').options.every(({text}) => /^Dandadan, Folge\u00a0\d+$/.test(text)))
  // The recorder and the teletext draw their letters themselves and need a sign for all of them.
  assert.ok(knows(place(f.best)))
})

test('every kind of viewer has a name and a reason',() => {
  for (const [id,kind] of Object.entries(kinds)) {
    const {name,text} = kind(samples.second)
    assert.ok(name && text && !/undefined|NaN/.test(text),id)
  }
})

test('there is an edition for every year, and nobody has to build the next one',() => {
  assert.equal(new Set(editions.map(({id}) => id)).size,15)
  assert.equal(editionOf(firstYear).id,'videotape')
  assert.equal(new Set(numbers(2026,2040).map(year => editionOf(year).id)).size,15)
  assert.equal(editionOf(2041).id,editionOf(2026).id)
  assert.equal(editionOf(2025).id,editionOf(2040).id)
})

const near = name => new URL('./rewind/'+name,import.meta.url)
const stage = (width, height) => ({stage:{clientWidth:width,clientHeight:height,dataset:{},style:{setProperty:nothing}},root:{}})
for (const {id,name} of editions) test(`the ${id} edition tells every kind of year in both languages`,async () => {
  const {default:made} = await import(near(id+'.js')), css = readFileSync(near(id+'.css'),'utf8')
  for (const file of Object.values(made.fonts ?? {})) assert.ok(existsSync(near(file)),file)
  for (const family of new Set(Object.keys(made.fonts ?? {}).map(font => font.split('/')[0]))) assert.ok(css.includes(family) || readFileSync(near(id+'.js'),'utf8').split(family).length>2,family)
  for (const english of [false,true]) {
    setEnglish(english)
    for (const [year,f] of Object.entries(samples)) for (const size of [[1440,900],[834,1194]]) {
      const scenes = made.scenes(toolbox(f,stage(...size))).filter(Boolean), where = `${year} ${english ? 'en' : 'de'}`
      assert.ok(scenes.length>=(f.times ? 7 : 6),where)
      assert.equal(new Set(scenes.map(({id}) => id)).size,scenes.length,where)
      for (const scene of scenes) {
        assert.ok(scene.name,where)
        assert.doesNotMatch(scene.html,/\b(undefined|NaN|null|Infinity)\b|\[object/,`${where} ${scene.id}`)
      }
      // The last page puts the souvenir on the board, starts again or shows the other editions.
      for (const way of ['keep','again','others']) assert.match(scenes.at(-1).html,new RegExp(`data-end="${way}"`),where)
      assert.ok(/class="[^"]*\bopen\b/.test(scenes.map(({html}) => html).join('')) || !f.best,where)
      assert.match(souvenir(id,f),new RegExp(`^<svg viewBox="0 0 200 \\d+".*aria-label="[^"]* ${f.year}"`),where)
      assert.doesNotMatch(souvenir(id,f),/undefined|NaN/,where)
    }
  }
  setEnglish(false)
  assert.ok(name())
})

test('the picture of the best episode is asked for in its larger size',async () => {
  const all = Object.values(sources).flatMap((_,i) => read(Object.keys(sources)[i])).flatMap(({stills = []}) => stills)
  for (const host of ['ichef.bbci.co.uk','m.media-amazon.com','cs1.animestore.docomo.ne.jp','img1.ak.crunchyroll.com','image.tmdb.org','media.animationdigitalnetwork.com']) {
    const some = all.filter(src => src.startsWith('https://'+host+'/'))
    assert.ok(some.length,host)
    for (const src of some) { assert.notEqual(larger(src),src,src); assert.equal(new URL(larger(src)).host,host) }
  }
  // The sharpest one wins. If the large one is missing, the one from the list is taken.
  const widths = {'https://a/1.jpg':400,'https://ichef.bbci.co.uk/images/ic/464x261/2.jpg':464,'https://a/tiny.jpg':160}, asked = []
  globalThis.Image = class { async decode() { asked.push(this.src); this.naturalWidth = widths[this.src]; if (!this.naturalWidth) throw new Error('404') } }
  assert.equal((await shot(['https://a/1.jpg','https://ichef.bbci.co.uk/images/ic/464x261/2.jpg'])).naturalWidth,464)
  assert.ok(asked.includes('https://ichef.bbci.co.uk/images/ic/1920x1080/2.jpg'))
  assert.equal(await shot(['https://a/tiny.jpg','https://a/gone.jpg']),undefined)
  assert.equal(await shot(),undefined)
  delete globalThis.Image
})

test('the editions only use sounds and files that exist',() => {
  for (const file of readdirSync(near('')).filter(name => name.endsWith('.js'))) {
    const text = readFileSync(near(file),'utf8')
    for (const [,name] of text.matchAll(/\bplay\('(\w+)'/g)) assert.ok(sounds[name],`${file}: ${name}`)
  }
  for (const file of readdirSync(near('')).filter(name => name.endsWith('.css'))) assert.doesNotMatch(readFileSync(near(file),'utf8').replaceAll('http://www.w3.org/',''),/https?:|url\((?!["']?(?:data:|#))/,file)
})
