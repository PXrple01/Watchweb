import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { prepareRatings, completed, skippedArc, rate, stats, highlight } from './ratings.js'
import { tracker, markThrough, setSource, watchTime, veiled } from './tracker.js'

const data = id => JSON.parse(readFileSync('data/'+id+'.json','utf8'))
const catalog = data('aniworld')
const guides = data('guides')
function load(id) {
  const {slug,seasons,minutes} = catalog[id]
  const show = setSource({minutes,episodes:data(id),seen:{}},{slug,seasons})
  return prepareRatings(show,guides[slug])
}

test('skipping the G-8 arc advances to 207 without adding a vote, time, or watched entries',()=>{
  const show = load('onepiece')
  const arc = show.episodes[199].arc
  markThrough(show,195)
  const before = watchTime(show)
  assert.equal(arc.filler,true)
  assert.equal(tracker(show).next,196)
  show.skipFiller = true
  markThrough(show,206)
  assert.ok(skippedArc(show,arc))
  assert.equal(tracker(show).next,207)
  assert.equal(tracker(show).count,195)
  assert.equal(rate(show,'episodes',200,9.2),false)
  assert.equal(rate(show,'arcs',arc.id,9.3),false)
  assert.equal(stats(show).all.average,null)
  assert.equal(watchTime(show).watched,before.watched)
  assert.ok(watchTime(show).remaining < before.remaining)
  show.skipFiller = false
  assert.equal(tracker(show).next,196)
})

test('skipping omits pure fillers and keeps mixed episodes required',()=>{
  const show = load('onepiece')
  show.skipFiller = true
  markThrough(show,99)
  const arc = show.episodes[100].arc
  assert.equal(arc.extra,false)
  assert.equal(tracker(show).next,100)
  markThrough(show,130)
  delete show.seen[101]
  assert.equal(tracker(show).next,101)
  assert.equal(completed(show,arc),false)
  show.seen[101] = 123
  assert.ok(completed(show,arc))
  assert.ok(rate(show,'arcs',arc.id,8.7))
  assert.equal(stats(show).arcs.average,8.7)
  show.skipFiller = false
  assert.equal(stats(show).arcs.average,null)
})

test('hidden fillers leave the list for as long as fillers are skipped',()=>{
  const show = load('onepiece'), list = () => show.episodes.filter(ep=>!veiled(show,ep)).length
  show.hideFiller = true
  assert.equal(list(),1180)
  show.skipFiller = true
  // Watching one does not bring it back. Episodes with canon parts always stay.
  show.seen[54] = 123
  assert.equal(list(),1180-94)
  assert.equal(veiled(show,show.episodes[60]),false)
})

test('highlights start with the top score and retain a confirmed choice',()=>{
  const show = load('fmab')
  assert.equal(highlight(show,'episodes',stats(show)).row,undefined)
  rate(show,'episodes',1,7.3)
  rate(show,'episodes',2,9.7)
  assert.equal(stats(show).episodes.average,8.5)
  assert.equal(stats(show).episodes.counts[9],1)
  assert.equal(highlight(show,'episodes',stats(show)).row.id,2)
  show.picks.episodes = 1
  assert.equal(highlight(show,'episodes',stats(show)).confirmed,true)
  assert.equal(highlight(show,'episodes',stats(show)).row.id,1)
  rate(show,'episodes',1,null)
  assert.equal(highlight(show,'episodes',stats(show)).confirmed,false)
})

test('films add time but never change episode, season or arc progress',()=>{
  const show = load('ippo')
  assert.deepEqual(show.films.map(f=>f.id),[3,1,2])
  markThrough(show,75)
  const before = watchTime(show)
  show.filmSeen[1] = 123
  const after = watchTime(show)
  assert.equal(after.watched-before.watched,90*60)
  assert.equal(before.remaining-after.remaining,90*60)
  assert.equal(tracker(show).next,76)
  assert.match(show.episodes[75].url,/fighting-spirit\/staffel-2\/episode-1$/)
  assert.equal(load('onepiece').films.at(-1).url,'https://aniworld.to/anime/one-piece/staffel-0/episode-34')
  assert.match(load('fmab').films[0].url,/^https:\/\/www.primevideo.com\//)
})

test('every series has both languages, runtimes, dates, source links and correctly placed films',()=>{
  for (const id of Object.keys(catalog)) {
    const show = load(id)
    assert.ok(show.minutes>0)
    assert.equal(new Set(show.films.map(f=>f.id)).size,show.films.length)
    for (const film of show.films) {
      assert.ok(film.after>=1 && film.after<=show.episodes.length)
      assert.ok(film.minutes>0)
      assert.match(film.url,/^https:\/\//)
    }
    for (const [i,ep] of show.episodes.entries()) {
      assert.equal(ep.n,i+1)
      assert.ok(ep.en?.trim() && ep.title?.trim(),id+' #'+ep.n)
      assert.match(ep.date,/^\d{4}-\d{2}-\d{2}$/)
      if (i) assert.ok(ep.date>=show.episodes[i-1].date,id+' #'+ep.n)
      if (ep.seconds) assert.ok(Number.isInteger(ep.seconds) && ep.seconds>0)
    }
  }
})

test('season two starts at the right episode even with a separate recap',()=>{
  for (const [id,last] of [['shangrila',25],['aoashi',24],['shadow',20]]) {
    const {episodes} = load(id)
    const source = 'https://aniworld.to/anime/'+catalog[id].slug
    assert.equal(episodes[last-1].url,source+'/staffel-1/episode-'+last)
    assert.equal(episodes[last].url,source+'/staffel-2/episode-1')
  }
  const frontier = load('shangrila')
  const [recap] = frontier.films
  assert.equal(recap.after,14)
  assert.equal(recap.url,'https://aniworld.to/anime/shangri-la-frontier/staffel-0/episode-1')
  frontier.filmSeen[recap.id] = 123
  markThrough(frontier,14)
  assert.equal(tracker(frontier).next,15)
  assert.match(frontier.episodes[14].url,/staffel-1\/episode-15$/)
  const shadow = load('shadow')
  shadow.skipFiller = true
  markThrough(shadow,27)
  assert.equal(tracker(shadow).next,29)
  assert.equal(shadow.episodes[27].arc.extra,true)
})
