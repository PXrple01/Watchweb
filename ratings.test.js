import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { prepareRatings, completed, rate, stats, highlight } from './ratings.js'
import { earned } from './stickers.js'
import { markThrough } from './tracker.js'

const data = id => JSON.parse(readFileSync('data/'+id+'.json','utf8'))
const catalog = data('aniworld')
const guides = data('guides')
function load(id, ratings) {
  return prepareRatings({source:catalog[id],minutes:catalog[id].minutes,episodes:data(id),seen:{}}, guides[catalog[id].slug], ratings)
}

for (const [id, source] of Object.entries(catalog)) {
  test(id+' has an arc for each episode, with no gaps or duplicate votes', () => {
    assert.ok(source.name.trim())
    const guide = guides[source.slug]
    assert.ok(guide)
    const {arcs,episodes} = load(id)
    assert.equal(arcs.length,guide.arcs.length)
    assert.ok(arcs.every(a => a.name.trim() && a.members.length))
    assert.deepEqual(arcs.flatMap(a=>a.members).sort((a,b)=>a-b),episodes.map(e=>e.n))
    for (const ep of episodes) assert.ok(ep.arc.members.includes(ep.n))
    const counts = [arcs.length,...['filler','mixed'].map(tag => episodes.filter(e=>e.tag===tag).length)]
    if (id==='onepiece') assert.deepEqual(counts,[59,94,43])
    if (id==='naruto') assert.deepEqual(counts,[29,203,64])
  })
}

test('skipping a side story leaves only that story incomplete, ongoing arcs stay locked',()=>{
  const show = load('onepiece')
  const arc = show.episodes[44].arc
  const sideStory = show.episodes[45].arc
  markThrough(show,show.episodes.length)
  delete show.seen[47]
  assert.equal(completed(show,sideStory),false)
  assert.equal(completed(show,arc),true)
  assert.equal(rate(show,'arcs',arc.id,9),true)
  assert.equal(rate(show,'arcs',sideStory.id,7),false)
  const ongoing = show.arcs.at(-1)
  assert.equal(completed(show,ongoing),false)
  assert.equal(rate(show,'arcs',ongoing.id,10),false)
})

test('only active scores contribute, even after undoing and restoring progress',()=>{
  const show = load('naruto')
  assert.equal(stats(show).all.average,null)
  markThrough(show,32)
  assert.equal(rate(show,'arcs',1,10),true)
  assert.equal(rate(show,'episodes',2,5),true)
  assert.equal(rate(show,'episodes',1,1),true)
  assert.equal(rate(show,'episodes',1,6),true)
  assert.equal(stats(show).all.average,7)
  assert.equal(stats(show).episodes.average,5.5)
  delete show.seen[16]
  assert.equal(stats(show).arcs.average,null)
  assert.equal(stats(show).all.average,5.5)
  show.seen[16] = 100
  assert.equal(stats(show).arcs.average,10)
  assert.equal(rate(show,'episodes',1,null),true)
  assert.equal(stats(show).all.average,7.5)
  assert.deepEqual(stats(show).all.counts,[0,0,0,0,1,0,0,0,0,1])
  assert.equal(rate(show,'arcs',1,null),true)
  assert.equal(stats(show).all.average,5)
})

test('saves and edits accept only valid ratings from 1 to 10',()=>{
  const show = load('onepiece',{episodes:{1:8,2:0,3:7.11,9000:9}, arcs:{1:4,2:9}})
  assert.deepEqual(show.ratings,{episodes:{1:8},arcs:{1:4}})
  for (const score of [0,11,-1,1.33,NaN,'8',undefined]) assert.equal(rate(show,'episodes',1,score),false)
  assert.equal(rate(show,'episodes',12345,7),false)
  assert.equal(stats(show).all.average,8)
})

test('a new series uses the same markings, rating scale and completion rules',()=>{
  const guide = {filler:'2',mixed:'3',arcs:[{name:'Start',episodes:'1-3'}]}
  const show = prepareRatings({episodes:[{n:1},{n:2},{n:3}], seen:{1:123,3:123}},guide)
  assert.deepEqual(show.episodes.map(e=>e.tag),[undefined,'filler','mixed'])
  assert.equal(rate(show,'arcs',1,3),false)
  show.seen[2] = 123
  assert.equal(rate(show,'arcs',1,3),true)
  assert.equal(stats(show).all.average,3)
})

test('side stories of the anime are extras: no rating, but still a sticker',()=>{
  const count = Object.fromEntries(Object.keys(catalog).map(id => [id,load(id).arcs.filter(a=>a.extra).length]))
  assert.deepEqual(count,{onepiece:23,naruto:10,bleach:5,ippo:0,monster:0,fmab:0,shangrila:0,aoashi:0,shadow:1})
  // An old rating of an extra stays in the save and counts nowhere.
  const show = load('onepiece',{arcs:{1:8,131:2,54:3}})
  markThrough(show,143)
  const [pure,shared] = [131,54].map(id=>show.arcs.find(a=>a.id===id))
  for (const arc of [pure,shared]) {
    assert.ok(arc.extra && completed(show,arc),arc.name)
    assert.equal(rate(show,'arcs',arc.id,9),false)
  }
  assert.equal(shared.filler,false)
  assert.deepEqual(show.ratings.arcs,{1:8,54:3,131:2})
  assert.deepEqual(stats(show).arcs.items.map(row=>row.id),[1])
  assert.equal(stats(show).all.average,8)
  assert.equal(highlight(show,'arcs',stats(show)).row.id,1)
  assert.ok(earned(show).includes(pure))
})

test('every movie says what it tells and points to episodes that exist',()=>{
  const kinds = {recap:0,original:0,retelling:0,variant:0,canon:0,sequel:0,prequel:0}
  for (const id of Object.keys(catalog)) {
    const {films,arcs,episodes} = load(id)
    for (const {name,story,arc,lead,note,noteEn} of films) {
      assert.ok(story in kinds,name)
      kinds[story]++
      assert.equal(!!arc,['retelling','variant'].includes(story),name)
      if (arc) assert.ok(arcs.some(a=>a.id===arc),name)
      if (lead) for (const n of lead.split('-')) assert.ok(episodes[n-1],name)
      assert.equal(!!note,!!noteEn,name)
    }
  }
  assert.deepEqual(kinds,{recap:1,original:24,retelling:1,variant:1,canon:1,sequel:2,prequel:1})
})
