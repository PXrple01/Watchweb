import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { prepareRatings } from './ratings.js'
import { markThrough } from './tracker.js'
import { merge, snapshot } from './sync.js'
import { bring, cleanFigures, collection, dateOf, dayOf, draw, due, editions, everything, figures, opened, setCollection, welcome } from './figures.js'

const hour = 36e5, day = 24*hour, evening = (days = 0, hours = 19) => new Date(2026,11,25+days,hours).getTime()
const series = (id, seen = {}) => prepareRatings({id,kind:id,name:id,minutes:24,episodes:Array.from({length:400},(_,i) => ({n:i+1})),seen,filmSeen:{},source:{slug:id},design:[0,0,0]},{})
const nine = () => [...new Set(figures.map(({kind}) => kind))].map(id => series(id))
const memory = act => {
  const saved = {}, before = globalThis.localStorage
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key => saved[key] ?? null,setItem:(key,value) => { saved[key] = value }}})
  try { act(saved) } finally { Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:before}) }
}

test('one figure is there from the beginning, and every day with a check mark brings one',() => {
  const show = series('onepiece'), now = evening(9)
  assert.deepEqual(due([show],{},now),[welcome])
  show.seen = {1:evening(),2:evening()+hour,3:evening(2)}
  assert.deepEqual(due([show],{},now),[welcome,'20261225','20261227'])
  // A day whose figure is there is done.
  assert.deepEqual(due([show],{[welcome]:{},20261225:{}},now),['20261227'])
  // A movie counts as well. What was before the cabinet and what is still to come does not.
  show.filmSeen = {1:evening(4)}
  show.seen[4] = opened-1
  show.seen[5] = now+day
  assert.deepEqual(due([show],{[welcome]:{}},now),['20261225','20261227','20261229'])
})

test('marking many episodes at once brings no figure',() => {
  const show = series('naruto')
  markThrough(show,30,evening(1))
  assert.deepEqual(due([show],{},evening(3)),[welcome])
})

test('a day is a day on the clock on your wall',() => {
  const late = new Date(2027,0,1,23,59).getTime()
  assert.equal(dayOf(late),'20270101')
  assert.equal(dayOf(late+2*60000),'20270102')
  assert.equal(dateOf('20270101').getTime(),new Date(2027,0,1).getTime())
  assert.equal(dayOf(opened),'20261225')
})

test('the same day brings the same figure, no figure comes twice, and one day all are there',() => {
  const shows = nine(), pile = {}
  shows.forEach((show,i) => { show.seen[1] = evening(0,8+i) })
  for (let i=0; i<everything; i++) {
    const id = dayOf(evening(i)), one = draw(id,shows,pile)
    assert.deepEqual(draw(id,structuredClone(shows),{...pile}),one)
    pile[id] = {...one,time:evening(i)}
  }
  assert.equal(everything,135)
  assert.equal(new Set(Object.values(pile).map(({key,edition}) => key+edition)).size,everything)
  assert.equal(draw(dayOf(evening(everything)),shows,pile),null)
  assert.deepEqual(cleanFigures(pile),pile)
})

test('print and gold are rare, and the series of the day comes more often',() => {
  const count = {colour:0,print:0,gold:0}, shows = nine(), days = 1500
  let own = 0
  for (let i=0; i<days; i++) {
    const show = shows[i%shows.length], id = dayOf(evening(i))
    for (const one of shows) one.seen = {}
    show.seen[1] = evening(i)
    const {key,edition} = draw(id,shows,{})
    count[edition]++
    own += figures.find(figure => figure.key===key).kind===show.kind
  }
  const share = Object.fromEntries(editions.map(edition => [edition,count[edition]/days]))
  assert.ok(share.colour>.78 && share.colour<.87,JSON.stringify(share))
  assert.ok(share.print>.1 && share.print<.17,JSON.stringify(share))
  assert.ok(share.gold>.03 && share.gold<.07,JSON.stringify(share))
  // Weighting one of the twelve series threefold
  assert.ok(Math.abs(own/days-3/14)<.04,own/days)
})

test('the figures of all days move in together, and only once',() => memory(saved => {
  const show = series('bleach',{1:evening()}), now = evening(1)+hour
  assert.deepEqual(bring([show],evening()),[welcome,'20261225'])
  const before = collection()
  assert.equal(before[welcome].time,evening())
  show.seen[2] = evening(1)
  assert.deepEqual(bring([show],now),['20261226'])
  assert.deepEqual(bring([show],now),[])
  const {20261226:last,...rest} = collection()
  assert.deepEqual(rest,before)
  assert.equal(last.time,now)
  assert.equal(new Set([...Object.values(before),last].map(({key,edition}) => key+edition)).size,3)
  saved['kassetto-figures'] = '{"broken'
  assert.deepEqual(collection(),{})
}))

test('damaged entries are ignored, and a figure that came twice leaves its later day',() => {
  const time = evening(3), good = {key:'football',edition:'gold',time}
  assert.deepEqual(cleanFigures({20261226:good,welcome:{...good,key:'nothing'},hello:good,20261227:{...good,edition:'silver'},20261228:{...good,time:-1},20261229:null}),{20261226:good})
  assert.deepEqual(cleanFigures(null),{})
  const twice = cleanFigures({20261229:good,20261226:good,20261227:{...good,edition:'colour'}})
  assert.deepEqual(Object.keys(twice),['20261226','20261227'])
  assert.deepEqual(Object.keys(cleanFigures({20261226:good,[welcome]:good})),[welcome])
})

test('figures travel between devices',() => memory(() => {
  const show = series('monster'), one = {key:'tape',edition:'colour',time:evening()}, two = {key:'book',edition:'print',time:evening(1)}
  const state = (figures, base) => snapshot([show],base,{figures})
  assert.ok(!('figures' in state({})))
  const both = merge(null,state({20261225:one}),state({20261226:two}))
  assert.deepEqual(both.figures,{20261225:one,20261226:two})
  setCollection(both.figures)
  assert.deepEqual(collection(),both.figures)
  // The same figure on two days: the later one leaves both devices again.
  const doubled = merge(null,state({20261225:one}),state({20261226:{...one,time:evening(1)}})), cleaned = state(cleanFigures(doubled.figures),doubled)
  assert.deepEqual(merge(doubled,cleaned,doubled).figures,{20261225:one})
}))

test('every figure has its three pictures, and nothing else lies in the folder',() => {
  const needed = figures.flatMap(({key}) => editions.map(edition => `cabinet/${key}${edition==='colour' ? '' : '-'+edition}.webp`))
  assert.equal(new Set(needed).size,everything)
  for (const file of needed) assert.ok(existsSync(file),file)
  assert.equal(readdirSync('cabinet').filter(name => name.endsWith('.webp')).length,needed.length)
  const list = readFileSync('sw.js','utf8')
  for (const name of readdirSync('cabinet')) assert.ok(list.includes(`'cabinet/${name}'`),name)
})
