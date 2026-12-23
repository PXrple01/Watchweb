import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isManga, numberOf, placeOf, tracker, markThrough, moments } from './tracker.js'
import { completed, prepareRatings } from './ratings.js'
import { earned } from './stickers.js'
import { createIndex, search } from './search.js'

// The words come from ui.js, which expects a page while it loads. This one is empty.
globalThis.window = {}
globalThis.document = {querySelector:() => null, addEventListener() {}}
const { alone, extend, highest, lines, parts, readingLog, upTo } = await import('./manga.js')

const data = name => JSON.parse(readFileSync('data/'+name+'.json','utf8'))
const catalog = data('manga'), guides = data('guides')
function load(id, length = 0) {
  const entry = catalog[id]
  const show = extend({id,kind:id,name:entry.name,media:'manga',minutes:entry.minutes,entry,seen:{},filmSeen:{},films:[]},length)
  return prepareRatings(show,guides[entry.slug])
}

test('every manga has a source, a year and an arc or stage for each chapter', () => {
  assert.deepEqual(Object.keys(catalog),['bluelock','pickmeup','overgeared'])
  for (const id in catalog) {
    const show = load(id), numbers = show.episodes.map(ep => ep.no)
    assert.ok(isManga(show) && show.year!==0 && catalog[id].year>2000)
    assert.deepEqual(numbers,[...numbers].sort((a,b) => a-b),id)
    assert.equal(new Set(numbers).size,numbers.length)
    assert.deepEqual(show.arcs.flatMap(arc => arc.members),show.episodes.map(ep => ep.n))
    for (const ep of show.episodes) assert.equal(ep.url,`https://mangakatana.com/manga/${catalog[id].slug}/c${ep.no}`)
    assert.equal(show.source.seasons.reduce((a,b) => a+b),show.episodes.length)
  }
})

// Check marks belong to the place in the list. A chapter that is squeezed in would move them
// all, so the catalog may only grow at its end. These places must stay true for ever.
test('chapters keep their places, or saved check marks would move', () => {
  const places = {bluelock:{1:1,58:58,58.5:59,59:60,212:215,287:290,288.1:291,288.2:292,340.2:347,371:379}, pickmeup:{1:1,232:232}, overgeared:{0:1,1:2,352:353}}
  for (const id in places) {
    const show = load(id)
    for (const [number,n] of Object.entries(places[id])) {
      assert.equal(placeOf(show,Number(number)),n,id+' '+number)
      assert.equal(numberOf(show,n),Number(number))
    }
  }
  assert.equal(placeOf(load('bluelock'),58.2),0)
  assert.equal(placeOf(load('bluelock'),288),0)
})

test('entering where you are checks off everything before it', () => {
  const show = load('bluelock')
  for (const [number,n] of [[0,0],[212,215],[288,290],[58.5,59],[58.2,58],[371,379],[372,380],[371.5,379],[99999,879]]) assert.equal(upTo(show,number),n,String(number))
  assert.equal(upTo(load('overgeared'),0.5),1)
  markThrough(show,upTo(show,212))
  assert.deepEqual(tracker(show),{count:215,total:379,skipped:0,next:216,status:'watching'})
  assert.equal(numberOf(show,216),213)
  // It is one entry, not 215 chapters in one evening.
  assert.equal(moments([show]).length,0)
  assert.equal(alone(show,5),false)
  assert.deepEqual(readingLog(show).map(stamp => stamp.text),['1–212'])
  show.seen[216] = 5
  assert.equal(alone(show,216),true)
  // An arc you have finished can be rated, but only if you like.
  assert.ok(completed(show,show.arcs[4]) && !completed(show,show.arcs[5]))
  assert.equal(earned(show).length,5)
})

test('the list grows at its end when new chapters come out', () => {
  const show = load('bluelock',381)
  assert.deepEqual(show.episodes.slice(-2).map(ep => ep.no),[372,373])
  assert.equal(show.episodes.at(-1).url,'https://mangakatana.com/manga/blue-lock.22750/c373')
  assert.equal(show.arcs.at(-1).members.at(-1),381)
  assert.equal(load('pickmeup',100000).episodes.length,732)
  assert.equal(highest({3:1,240:1},undefined,{241:8}),241)
  // A stage has forty chapters. The last one is open until it is full.
  const stages = load('pickmeup',241).arcs
  assert.deepEqual([stages.length,stages[5].members.length,stages[6].members.length,stages[5].ongoing,stages[6].ongoing],[7,40,1,false,true])
})

test('chapters without a title show their arc, and the choice next to the search has hundreds', () => {
  const show = load('bluelock'), other = load('pickmeup')
  assert.deepEqual(lines(show,show.episodes[0]),['Kapitel 1','Dream'])
  assert.deepEqual(lines(other,other.episodes[44]),['Etappe 2','Kapitel 45'])
  assert.deepEqual(parts(other).map(part => part.name),['1–100','101–200','201–232'])
  assert.equal(parts(load('overgeared'))[0].name.split('–')[0],'0')
})

test('the search finds chapters by their own number', () => {
  const index = createIndex(Object.keys(catalog).map(id => load(id)))
  const found = query => search(index,query).episodes.map(({show,item}) => show.id+' '+item.no)
  assert.equal(found('blue lock 59')[0],'bluelock 59')
  assert.equal(found('Blue Lock 58.5')[0],'bluelock 58.5')
  assert.equal(found('58,5')[0],'bluelock 58.5')
  assert.equal(found('overgeared 100')[0],'overgeared 100')
  assert.ok(['bluelock 100','pickmeup 100','overgeared 100'].every(row => found('100').slice(0,3).includes(row)))
  // "Kapitel 12" is no title, so the word alone finds nothing.
  assert.deepEqual(found('kapitel'),[])
})
