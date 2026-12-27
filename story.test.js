import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cut, reel } from './story.js'
import { setChapters, tracker } from './tracker.js'
import { prepareRatings } from './ratings.js'

const data = id => JSON.parse(readFileSync('data/'+id+'.json'))
const catalog = data('previously')
const anime = data('aniworld'), manga = data('manga')
const now = Date.UTC(2026,11,27)
const day = 86400000
const seenThrough = (n,ago=0) => Object.fromEntries(Array.from({length:n},(_,i)=>[i+1,now-day*ago]))
const series = n => ({episodes:Array.from({length:n},(_,i)=>({n:i+1})),seen:{}})

test('a later check cannot unlock a missing episode, its picture or its context', () => {
  const show = series(6)
  show.seen = {...seenThrough(2,7),4:now,5:now}
  const book = {events:{1:['A','a'],2:['B','b']},context:{2:['safe']}}
  const never = {get(){ assert.fail('Read past the gap') }}
  for (const ep of show.episodes.slice(2)) {
    for (const key of ['stills','title','arc']) Object.defineProperty(ep,key,never)
    for (const part of Object.values(book)) Object.defineProperty(part,ep.n,never)
  }
  const history = reel(show,now)
  const {scenes,place} = cut(show,history,book)
  assert.deepEqual(scenes.map(x=>x.ep.n),[1,2])
  assert.equal(history.continueAt.n,3)
  assert.equal(history.days,7)
  assert.equal(place.ep.n,2)
  assert.deepEqual(show.seen,{...seenThrough(2,7),4:now,5:now})
  delete show.seen[1]
  assert.deepEqual(reel(show,now).past,[])
})

test('only skipped filler can bridge a gap and hidden episodes stay out of the story', () => {
  const show = series(10)
  show.seen = {...seenThrough(7),9:now}
  show.episodes[2].tag = show.episodes[3].tag = show.episodes[9].tag = 'filler'
  show.episodes[7].tag = 'mixed'
  delete show.seen[3]
  const ids = () => {
    const history = reel(show,now)
    assert.equal(history.continueAt?.n,tracker(show).status==='done' ? undefined : tracker(show).next)
    return history.past.map(ep=>ep.n)
  }
  assert.deepEqual(ids(),[1,2])
  show.skipFiller = true
  assert.deepEqual(ids(),[1,2,4,5,6,7])
  show.hideFiller = true
  assert.deepEqual(ids(),[1,2,5,6,7])
  show.seen[8] = now
  assert.deepEqual(ids(),[1,2,5,6,7,8,9])
  assert.equal(reel(show,now).continueAt,null)
})

test('the cut changes with the break, keeps the last episodes and never repeats scenes', () => {
  const show = series(201)
  for (const [days,count] of [[0,3],[2,3],[3,3],[6,3],[7,5],[29,5],[30,10],[89,10],[90,15]]) {
    show.seen = seenThrough(200,days)
    const history = reel(show,now)
    const {scenes,place} = cut(show,history,catalog.onepiece)
    const ids = scenes.map(x=>x.ep.n)
    assert.equal(ids.length,count)
    assert.deepEqual(ids,[...new Set(ids)].sort((a,b)=>a-b))
    assert.deepEqual(ids.slice(-3),[198,199,200])
    assert.equal(place.ep.n,200)
    assert.match(place.details[0][0],/G-8/)
    assert.equal(history.days,days)
    assert.equal(history.continueAt.n,201)
  }
  show.seen = {1:true,2:1,3:now+day}
  assert.equal(reel(show,now).days,0)
  assert.equal(cut(show,reel(show,now)).scenes.length,3)
})

test('chapters use printed numbers, retain the exact bookmark and never round up to the next scene', () => {
  const show = setChapters({media:'manga',seen:seenThrough(3)}, {slug:'demo',chapters:'0-1,1.5,2'})
  const book = {events:{0:['A','a'],1.5:['B','b'],2:['C','c']},context:{0:['here'],2:['later']}}
  const history = reel(show,now)
  const {scenes,place} = cut(show,history,book)
  assert.deepEqual(scenes.map(x=>x.lines[0]),['A','B'])
  assert.equal(place.ep.no,0)
  assert.equal(history.past.at(-1).no,1.5)
  assert.equal(history.continueAt.no,2)
  const blue = setChapters({media:'manga',seen:seenThrough(59)},manga.bluelock)
  const mark = reel(blue,now)
  assert.equal(mark.past.at(-1).no,58.5)
  assert.equal(mark.continueAt.no,59)
  assert.equal(cut(blue,mark,catalog.bluelock).scenes.at(-1).ep.no,57)
})

test('every included title has bilingual scenes and context tied to real episode or chapter numbers', () => {
  const guides = data('guides')
  assert.deepEqual(Object.keys(catalog).sort(),[...Object.keys(anime),...Object.keys(manga)].sort())
  for (const [id,{events,context}] of Object.entries(catalog)) {
    const source = anime[id] || manga[id]
    const show = manga[id] ? setChapters({media:'manga'},source) : {source,episodes:data(id)}
    prepareRatings(show,guides[source.slug])
    const keys = new Set(show.episodes.map(ep=>String(ep.no ?? ep.n)))
    assert.ok(context[show.episodes[0].no ?? 1],id)
    assert.ok(Object.keys(context).length>2,id)
    if (anime[id]) assert.deepEqual(Object.keys(events),[...keys],id)
    for (const [key,lines] of Object.entries(events)) {
      assert.ok(keys.has(key),id+key)
      assert.ok(lines.length===2 || (lines.length===3 && Number.isSafeInteger(lines[2])))
      assert.ok(lines[0]!==lines[1] && lines[0].trim() && lines[1].trim(),id+key)
    }
    for (const [key,languages] of Object.entries(context)) {
      assert.ok(events[key],id+key)
      assert.equal(languages.length,2)
      for (const parts of languages) {
        assert.equal(parts.length,3)
        assert.ok(parts.every(s=>s.trim()) && parts[2].endsWith('?'))
      }
    }
    show.seen = seenThrough(show.episodes.length,90)
    for (const skipFiller of [false,true]) {
      show.skipFiller = show.hideFiller = skipFiller
      const {scenes,place} = cut(show,reel(show,now),catalog[id])
      assert.ok(scenes.length<=15 && scenes.length>0 && place,id)
      assert.ok(scenes.every(({ep,lines})=>lines && (!skipFiller || ep.tag!=='filler')))
    }
  }
})
