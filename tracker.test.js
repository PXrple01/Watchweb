import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { connection, tracker, markThrough, historyRows } from './tracker.js'

for (const [id, length] of [['onepiece', 1180], ['naruto', 500]]) {
  const episodes = JSON.parse(readFileSync('data/' + id + '.json', 'utf8'))
  test(`${id} has a complete, chronological catalog`, () => {
    assert.equal(episodes.length, length)
    episodes.forEach((episode, i) => {
      assert.equal(episode.n, i+1)
      assert.ok(episode.title.trim().length)
      assert.match(episode.date, /^\d{4}-\d{2}-\d{2}$/)
      if (i) assert.ok(episode.date >= episodes[i-1].date)
    })
    if (id === 'naruto') assert.equal(episodes[0].title, 'Die Heimkehr')
  })

  test(`${id} preserves individual gaps and resolves the next episode`, () => {
    const s = {episodes, seen:{}}
    assert.equal(tracker(s).status, 'planned')
    markThrough(s, 50)
    assert.equal(tracker(s).next, 51)
    delete s.seen[12]
    assert.equal(tracker(s).next, 12)
    markThrough(s, length-1)
    assert.equal(tracker(s).next, length)
    assert.equal(tracker(s).status, 'watching')
    markThrough(s, length)
    assert.equal(tracker(s).status, 'done')
    assert.equal(tracker(s).next, length)
    markThrough(s, 0)
    assert.equal(tracker(s).count, 0)
    assert.equal(tracker(s).next, 1)
  })
}

test('most recently watched episodes come first even across series', () => {
  const episodes = [{n:1}, {n:2}, {n:3}]
  const rows = historyRows([{episodes, seen:{2:200}}, {episodes, seen:{1:100, 3:300}}])
  assert.deepEqual(rows.map(row => row.episode.n), [3,2,1])
})

import { setSource, parseSource, slugFor, addProviderStills } from './tracker.js'
test('after the last episode there is a ticket to the manga, but only with numbers that are right', () => {
  const sources = JSON.parse(readFileSync('data/aniworld.json','utf8')), guides = JSON.parse(readFileSync('data/guides.json','utf8'))
  const expected = {onepiece:['change',1151],naruto:['epilogue',700],bleach:['end',undefined,686],ippo:['change',558],monster:['end',undefined,162],fmab:['end',undefined,108],
    shangrila:['change',127],aoashi:['change',170,410],shadow:['change',46]}
  for (const [id,{slug,seasons}] of Object.entries(sources)) {
    const total = seasons.reduce((sum,n) => sum+n,0)
    const show = {episodes:Array.from({length:total},(_,i) => ({n:i+1,...(i===2 && {tag:'filler'})})),seen:{},onward:guides[slug].manga}
    assert.equal(connection(show),null)
    markThrough(show,total-1)
    assert.equal(connection(show),null,id)
    show.seen[total] = 1
    const {kind,next,last} = connection(show), [wanted,chapter,end = last] = expected[id]
    assert.deepEqual([kind,next,last],[wanted,chapter,end],id)
    // A filler that you skip is not missing.
    delete show.seen[3]
    assert.equal(connection(show),null)
    show.skipFiller = true
    assert.equal(connection(show).kind,kind)
    // One more episode, and nobody has looked where it ends.
    show.episodes.push({n:total+1})
    show.seen[total+1] = 1
    assert.equal(connection(show),null)
  }
  assert.equal(connection({episodes:[{n:1}],seen:{1:1}}),null)
})

const sources = JSON.parse(readFileSync('data/aniworld.json','utf8'))
for (const [id, source] of Object.entries(sources)) {
  test(id + ' has unique episode links and stills for every catalog entry', () => {
    const episodes = JSON.parse(readFileSync('data/'+id+'.json','utf8'))
    setSource({episodes}, source)
    assert.equal(new Set(episodes.map(e=>e.url)).size, episodes.length)
    assert.equal(new Set(episodes.map(e=>e.stills[0])).size, episodes.length)
    for (const ep of episodes) {
      assert.match(ep.url,/^https:\/\/aniworld\.to\/anime\/[a-z0-9-]+\/staffel-\d+\/episode-\d+$/)
      assert.ok(ep.stills.length >= 1)
      for (const src of ep.stills) assert.match(src,/^https:\/\//)
    }
    const links = id === 'onepiece'
      ? [[61,1,61],[62,2,1],[200,7,5],[1089,22,1],[1156,23,1],[1180,23,25]]
      : id === 'naruto' ? [[1,1,1],[32,1,32],[33,2,1],[180,9,5],[500,20,87]] : []
    for (const [n,s,e] of links) assert.equal(episodes[n-1].url,
      'https://aniworld.to/anime/'+source.slug+'/staffel-'+s+'/episode-'+e)
    if (id==='onepiece') {
      assert.equal(episodes[199].url,'https://aniworld.to/anime/one-piece/staffel-7/episode-5')
      assert.equal(episodes[199].title,'Die Rettungsaktion')
      assert.ok(episodes[590].stills.some(url => url.endsWith('/4552175.jpg')))
      assert.match(episodes[199].stills[0],/^https:\/\/media\.animationdigitalnetwork\.com\//)
      assert.equal(episodes.filter(e => new URL(e.stills[0]).hostname === 'ichef.bbci.co.uk').length,279)
      assert.deepEqual(episodes.filter(e => new URL(e.stills[0]).hostname === 'static.tvmaze.com').map(e=>e.n),[492,542,590])
      assert.equal(episodes.filter(e => new URL(e.stills[0]).hostname === 'media.animationdigitalnetwork.com').length,898)
    } else if (id === 'naruto') {
      assert.ok(episodes.every(e=>new URL(e.stills[0]).hostname === 'cmsapi-frontend.naruto-official.com'))
    }
  })
}
test('custom sources use separate seasonal and continuous numbering',()=>{
  const parsed = parseSource('https://aniworld.to/anime/stream/test-abc/staffel-2/episode-1','1, 2')
  assert.equal(slugFor('Test ABC'),'test-abc')
  assert.deepEqual(parsed,{slug:'test-abc',seasons:[1,2]})
  const custom = setSource({episodes:[{n:1},{n:2},{n:3}]},parsed)
  assert.equal(custom.episodes[2].url,'https://aniworld.to/anime/test-abc/staffel-2/episode-2')
  assert.throws(()=>setSource({episodes:[]},parsed))
  assert.equal(parseSource('https://aniworld.to.example.org/anime/demo','23'),null)
  assert.equal(parseSource('https://aniworld.to/anime/demo','24,0'),null)
})

test('numbered provider thumbnails take priority and each catalog fallback is kept once', () => {
  const tvdb = 'https://artworks.thetvdb.com/banners/episodes/79824/320623.jpg'
  const thumbnail = 'https://img1.ak.crunchyroll.com/i/spire1-tmb/f6edc43fdd35d99fbe8e6f794717cf381229989826_full.jpg'
  const first = {title:'Episode 1 - Homecoming', site:'Crunchyroll', thumbnail}
  const episodes = [{n:1, stills:[tvdb]},{n:2}]
  addProviderStills(episodes, [first, first, {...first,title:'Episode 2.5 - Special'},
    {...first,title:'Episode 3'}, {...first,title:'Episode 2', thumbnail:'http://example.invalid/'}])
  assert.deepEqual(episodes[0].stills,[thumbnail,tvdb])
  assert.equal(episodes[1].stills,undefined)
  addProviderStills(episodes,[{...first,title:'Episode 2'}])
  assert.deepEqual(episodes[1].stills,[thumbnail])
})
