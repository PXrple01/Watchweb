import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareRatings } from './ratings.js'

globalThis.window = {}
globalThis.document = {querySelector:() => null, addEventListener() {}}
const { enough, instantUnder, known, question } = await import('./quiz.js')

// Series that do not exist, with three arcs. "seen" is a list of numbers.
const until = count => Array.from({length:count},(_,i) => i+1)
const series = (id, seen, change) => prepareRatings({id,name:id,minutes:24,
  episodes:until(60).map(n => ({n,title:'Folge '+n,stills:[`https://example.org/${id}/${n}.jpg`]})),
  seen:Object.fromEntries(seen.map(n => [n,1000+n])),source:{slug:id},design:[0,0,0],...change},
{arcs:[{name:'Start',episodes:'1-20'},{name:'Beach',episodes:'21-40'},{name:'City',episodes:'41-60'}]})
// The same dice in every run
const dice = (state = 1) => () => (state = state*16807%2147483647)/2147483647
const names = choices => choices.map(({show,episode}) => show.id+' '+episode.n)

test('the quiz only shows what you have seen and what has a picture',() => {
  const show = series('lamp',[1,2,5]), manga = series('book',until(9),{media:'manga'}), untouched = series('new',[])
  show.episodes[1].stills = []
  assert.deepEqual(known([show,manga,untouched]).map(({show,episodes}) => [show.id,episodes.map(({n}) => n)]),[['lamp',[1,5]]])
})

test('the photo comes with the fourth episode',() => {
  const lamp = series('lamp',until(2)), rain = series('rain',[7])
  assert.equal(enough([lamp,rain]),false)
  assert.equal(instantUnder([lamp,rain]),'')
  assert.equal(question([lamp,rain]),undefined)
  rain.seen[8] = 1
  assert.equal(enough([lamp,rain]),true)
  assert.match(instantUnder([lamp,rain]),/Welche Folge war das\?/)
})

test('a question has four different answers, one of them is right',() => {
  const shows = [series('lamp',until(50)),series('rain',until(12))], random = dice()
  for (let i = 0; i<200; i++) {
    const {show,episode,choices} = question(shows,new Set(),random)
    assert.equal(new Set(names(choices)).size,4)
    assert.equal(choices.filter(choice => choice.show===show && choice.episode===episode).length,1)
    assert.ok(choices.every(({show,episode}) => show.seen[episode.n]))
    // One series is enough here, so its look gives nothing away.
    assert.ok(choices.every(choice => choice.show===show))
  }
})

test('the wrong answers come from other arcs first',() => {
  const random = dice(5), show = series('lamp',until(60))
  for (let i = 0; i<60; i++) assert.equal(new Set(question([show],new Set(),random).choices.map(({episode}) => episode.arc)).size,3)
})

test('the right answer can stand in every place',() => {
  const random = dice(3), show = series('lamp',until(30)), places = [0,0,0,0]
  for (let i = 0; i<400; i++) {
    const {episode,choices} = question([show],new Set(),random)
    places[choices.findIndex(choice => choice.episode===episode)]++
  }
  assert.ok(places.every(count => count>60),places.join())
})

test('a series with few episodes borrows answers from the others',() => {
  const shows = [series('lamp',[3]),series('rain',[4]),series('snow',[5]),series('wind',[6])]
  const {choices} = question(shows,new Set(),dice())
  assert.deepEqual(names(choices).sort(),['lamp 3','rain 4','snow 5','wind 6'])
})

test('no episode comes twice before all have been asked',() => {
  const shows = [series('lamp',until(9)),series('rain',until(3))], asked = new Set(), random = dice(9)
  const round = () => Array.from({length:12},() => question(shows,asked,random)).map(({show,episode}) => show.id+' '+episode.n)
  assert.equal(new Set(round()).size,12)
  assert.equal(new Set(round()).size,12)
})

test('a long series is asked more often, but a short one has its turn too',() => {
  const shows = [series('lamp',until(49)),series('rain',until(4))], random = dice(4)
  const short = Array.from({length:900},() => question(shows,new Set(),random)).filter(({show}) => show.id==='rain').length
  assert.ok(short>120 && short<300,String(short))
})
