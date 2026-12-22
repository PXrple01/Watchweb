import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createIndex, fold, search } from './search.js'
import { prepareRatings } from './ratings.js'
import { setSource } from './tracker.js'

const read = name => JSON.parse(readFileSync('data/'+name+'.json','utf8'))
const sources = read('aniworld'), guides = read('guides')
const shows = Object.entries(sources).map(([id,source]) =>
  prepareRatings(setSource({id,name:source.name,episodes:read(id),seen:{}},source),guides[source.slug]))
const index = createIndex(shows)
const found = (query,group = 'episodes') => search(index,query)[group].map(({show,item}) => show.id+' '+(item.n ?? item.id))

test('capital letters, accents and punctuation do not matter', () => {
  assert.equal(fold('  Gum-Gum: Die GROẞE Überraschung!  '),'gum gum die grosse uberraschung')
  assert.equal(fold('Ruffy’s Schiff'),fold("ruffy's schiff"))
})

test('an episode is found by its German and by its English title', () => {
  const {title,en} = shows.find(show=>show.id==='naruto').episodes[0]
  assert.equal(found(title)[0],'naruto 1')
  assert.equal(found(en.toUpperCase())[0],'naruto 1')
})

test('a number means the episode, a series next to it narrows the choice', () => {
  assert.ok(['onepiece 312','naruto 312','bleach 312'].every(row=>found('312').slice(0,3).includes(row)))
  for (const query of ['one piece 312','op 312','312 One Piece']) {
    assert.equal(found(query)[0],'onepiece 312',query)
    assert.ok(!found(query).includes('naruto 312'),query)
  }
})

test('arcs and movies are found as well', () => {
  assert.ok(found('romance dawn','arcs')[0].startsWith('onepiece'))
  const film = shows.find(show=>show.films.length).films[0]
  assert.ok(found(film.name ?? film.title,'films').length)
})

test('an empty search shows every series, nonsense shows nothing', () => {
  assert.equal(search(index,' ').series.length,shows.length)
  const {series,arcs,films,episodes} = search(index,'xyzxyz')
  assert.equal(series.length+arcs.length+films.length+episodes.length,0)
})

test('a removed series can be found, its episodes cannot', () => {
  const removed = createIndex(shows.map(show=>show.id==='monster' ? {...show,removed:true} : show))
  assert.deepEqual(search(removed,'monster').series.map(({show})=>show.id),['monster'])
  assert.ok(!search(removed,'monster 74').episodes.some(({show})=>show.id==='monster'))
})
