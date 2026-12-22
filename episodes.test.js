import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readEpisodes, following, append } from './episodes.js'
import { setSource, tracker } from './tracker.js'
import { prepareRatings } from './ratings.js'
import { snapshot, merge } from './sync.js'

const json = name => JSON.parse(readFileSync(`data/${name}.json`,'utf8'))
const video = (n, more) => ({type:'EPS',shortNumber:String(n),name:'Titel '+n,releaseDate:'2027-04-04T18:00:00Z',duration:1416,
  image:`https://media.animationdigitalnetwork.com/images/video/abc-${n}/thumbnail.fr`,...more})
const later = Date.parse('2027-05-01')
const onepiece = () => {
  const source = json('aniworld').onepiece, guide = structuredClone(json('guides')['one-piece'])
  const show = setSource({id:'onepiece',name:'One Piece',episodes:json('onepiece'),design:[0,0,0],seen:{}},source)
  return {show:prepareRatings(show,guide),guide}
}

test('only released and numbered episodes are read', () => {
  const list = readEpisodes([video(1182,{releaseDate:'2027-06-01T18:00:00Z'}),video(1181),video('Épisode spécial 21'),video(1183,{type:'PV'}),null,
    video(1180,{name:'',image:'https://example.org/x.jpg'})],later)
  assert.deepEqual(list.map(ep=>ep.n),[1181,1180])
  assert.equal(list[0].date,'2027-04-04')
  assert.match(list[0].stills[0],/thumbnail\.de\.width=560/)
  assert.deepEqual([list[1].title,list[1].en,list[1].stills],['Folge 1180','Episode 1180',[]])
  assert.deepEqual(readEpisodes(undefined),[])
})

test('new episodes go on without a gap', () => {
  const ep = n => ({n})
  assert.deepEqual(following(10,[ep(11)],[ep(12),ep(14),ep(9)]).map(e=>e.n),[11,12])
  assert.deepEqual(following(10,[],[ep(12)]),[])
})

test('new episodes join the newest season and the open arc', () => {
  const {show,guide} = onepiece(), length = show.episodes.length, before = show.episodes.at(-1)
  for (const {n} of show.episodes) show.seen[n] = 1
  assert.equal(tracker(show).status,'done')
  const list = readEpisodes([video(length+2),video(length+1)],later).reverse()
  assert.equal(append(show,guide,list).length,2)
  prepareRatings(show,guide,show.ratings)
  const last = show.episodes.at(-1)
  assert.deepEqual([last.season,last.number],[before.season,before.number+2])
  assert.equal(last.arc.id,before.arc.id)
  assert.deepEqual([tracker(show).status,tracker(show).next],['watching',length+1])
  // A title that is added later replaces the number.
  assert.deepEqual(append(show,guide,[{...list[0],title:'Neu'}]),[])
  assert.equal(show.episodes[length].title,'Neu')
})

test('a checkmark survives on a device that does not know the episode yet', () => {
  const phone = onepiece(), tablet = onepiece(), n = phone.show.episodes.length+1, list = readEpisodes([video(n)],later)
  append(phone.show,phone.guide,list); phone.show.seen[n] = 5
  const base = snapshot([phone.show])
  const merged = merge(base,snapshot([tablet.show],base),base)
  assert.equal(merged.shows.onepiece.seen[n],5)
})
