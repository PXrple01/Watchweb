import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { prepareRatings } from './ratings.js'
import { markThrough } from './tracker.js'
import { merge, snapshot } from './sync.js'
import { geometry } from './props/geometry.js'
import { capsule, glass, machine, token } from './capsules/model.js'
import { cleanFigures, collection, dateOf, dayOf, draw, editions, everything, figures, opened, setCollection, take, tokens, untried, welcome } from './figures.js'

const hour = 36e5, day = 24*hour, evening = (days = 0, hours = 19) => new Date(2026,11,25+days,hours).getTime()
const series = (id, seen = {}) => prepareRatings({id,kind:id,name:id,minutes:24,episodes:Array.from({length:400},(_,i) => ({n:i+1})),seen,filmSeen:{},source:{slug:id},design:[0,0,0]},{})
const nine = () => [...new Set(figures.map(({kind}) => kind))].map(id => series(id))
const memory = act => {
  const saved = {}, before = globalThis.localStorage
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key => saved[key] ?? null,setItem:(key,value) => { saved[key] = value }}})
  try { act(saved) } finally { Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:before}) }
}

test('one token lies there from the beginning, and every day with a check mark adds one',() => {
  const show = series('onepiece'), now = evening(9)
  assert.deepEqual(tokens([show],{},now),[welcome])
  assert.ok(!untried([show],{}))
  show.seen = {1:evening(),2:evening()+hour,3:evening(2)}
  assert.deepEqual(tokens([show],{},now),[welcome,'20261225','20261227'])
  assert.ok(untried([show],{},now))
  // A used token is gone, the oldest one goes first.
  assert.deepEqual(tokens([show],{[welcome]:{},20261225:{}},now),['20261227'])
  // A movie counts as well. What was before the machine and what is still to come does not.
  show.filmSeen = {1:evening(4)}
  show.seen[4] = opened-1
  show.seen[5] = now+day
  assert.deepEqual(tokens([show],{[welcome]:{}},now),['20261225','20261227','20261229'])
})

test('marking many episodes at once gives no token',() => {
  const show = series('naruto')
  markThrough(show,30,evening(1))
  assert.deepEqual(tokens([show],{},evening(3)),[welcome])
})

test('a day is a day on the clock on your wall',() => {
  const late = new Date(2027,0,1,23,59).getTime()
  assert.equal(dayOf(late),'20270101')
  assert.equal(dayOf(late+2*60000),'20270102')
  assert.equal(dateOf('20270101').getTime(),new Date(2027,0,1).getTime())
  assert.equal(dayOf(opened),'20261225')
})

test('the same day gives the same capsule, no figure comes twice, and one day all are there',() => {
  const shows = nine(), pile = {}
  shows.forEach((show,i) => { show.seen[1] = evening(0,8+i) })
  for (let i=0; i<everything; i++) {
    const id = dayOf(evening(i)), one = draw(id,shows,pile)
    assert.deepEqual(draw(id,structuredClone(shows),{...pile}),one)
    pile[id] = {...one,time:evening(i)}
  }
  assert.equal(everything,81)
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
  // Three of eleven parts instead of one of nine
  assert.ok(Math.abs(own/days-3/11)<.04,own/days)
})

test('a figure is yours as soon as the token is used',() => memory(saved => {
  const show = series('bleach',{1:evening(),2:evening(1)}), now = evening(1)+hour
  const first = take([show],now)
  assert.equal(first.day,welcome)
  assert.deepEqual(collection(),{[welcome]:{key:first.key,edition:first.edition,time:now}})
  assert.deepEqual([take([show],now).day,take([show],now).day,take([show],now)],['20261225','20261226',null])
  assert.equal(Object.keys(collection()).length,3)
  saved['kassetto-figures'] = '{"broken'
  assert.deepEqual(collection(),{})
}))

test('damaged entries are ignored, and a figure that came twice gives its token back',() => {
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
  const needed = figures.flatMap(({key}) => editions.map(edition => `capsules/${key}${edition==='colour' ? '' : '-'+edition}.webp`))
  assert.equal(new Set(needed).size,everything)
  for (const file of needed) assert.ok(existsSync(file),file)
  assert.equal(readdirSync('capsules').filter(name => name.endsWith('.webp')).length,needed.length)
  const list = readFileSync('sw.js','utf8')
  for (const name of readdirSync('capsules')) assert.ok(list.includes(`'capsules/${name}'`),name)
})

test('the machine is a clean and light model',() => {
  const sizes = {machine:14500,small:1000,large:3500,token:2100,glass:100}
  for (const [name,shape] of Object.entries({machine,small:capsule(false),large:capsule(true),token,glass})) {
    const mesh = geometry(shape)
    assert.ok(mesh.length/24<=sizes[name],name+' '+mesh.length/24)
    assert.ok(mesh.every(Number.isFinite),name)
    for (let i=0; i<mesh.length; i+=8) assert.ok(Math.hypot(mesh[i],mesh[i+1],mesh[i+2])<3.1 && Math.hypot(mesh[i+3],mesh[i+4],mesh[i+5])>0,name)
  }
})
