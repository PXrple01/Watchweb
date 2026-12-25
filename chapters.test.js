import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { continued, lastNumber, readChapters, readVolumes, requestChapters, together } from './chapters.js'
import { chaptersOn, grow } from './robot/chapters.js'

globalThis.window = {}
globalThis.document = {querySelector:() => null, addEventListener() {}}
const { extend } = await import('./manga.js')
const { since, unannounced } = await import('./news.js')
const catalog = JSON.parse(readFileSync('data/manga.json','utf8'))

const row = (slug, no, text, date) => `<tr data-jump="0"><td><div class="chapter"><a href="https://mangakatana.com/manga/${slug}/c${no}">${text}</a> <span class="new">New</span></div></td><td><div class="update_time">${date}</div></td></tr>`

test('the robot reads number, title and date, and only of the right manga', () => {
  const html = '<a href="https://mangakatana.com/manga/some-spin-off.26584/c36">Chapter 36</a><table>'+
    row('blue-lock.22750','373.5','Chapter 373.5: Ego &amp; &#8220;Goal&#8221; <b>!</b>','Dec-30-2026')+
    row('blue-lock.22750','373','Chapter 373 [END]','Dec-30-2026')+row('blue-lockX22750','9','Chapter 9','Dec-30-2026')+
    row('another.1','400','Chapter 400','Dec-30-2026')+row('blue-lock.22750','0','Chapter 0','')+'</table>'
  assert.deepEqual(chaptersOn(html,'blue-lock.22750'),[
    {no:373.5,title:'Ego & “Goal” !',date:'2026-12-30'},{no:373,date:'2026-12-30'},{no:0}])
  assert.deepEqual(chaptersOn('<html>Please wait</html>','blue-lock.22750'),[])
})

// Check marks belong to the place in the list, so nothing may ever be squeezed in or removed.
test('the list of the robot only grows at its end', () => {
  const entry = {chapters:'1-58,58.5,59-371'}, known = grow(entry,[],[{no:372,date:'2026-12-23'},{no:371},{no:58.2}])
  assert.equal(lastNumber(entry),371)
  assert.deepEqual(known,[{no:372,date:'2026-12-23'}])
  const next = grow(entry,known,[{no:374},{no:373.5},{no:373},{no:372,title:'Goal',date:'2027-01-01'},{no:371.5},{no:3740}])
  // The title arrived later, the first date stays. 371.5 comes too late, 3740 is a mistake.
  assert.deepEqual(next,[{no:372,title:'Goal',date:'2026-12-23'},{no:373},{no:373.5},{no:374}])
  assert.deepEqual(grow(entry,next,[]),next)
  // A newer catalog does not change what older pages rely on.
  assert.deepEqual(grow({chapters:'1-380'},known,[{no:372},{no:373}]).map(({no}) => no),[372,373])
})

test('a damaged list does no harm', () => {
  assert.deepEqual(readChapters(null),{})
  assert.deepEqual(readChapters({chapters:{a:'no list',b:[{no:'3'},{no:5},{no:4},{no:6,title:'x'.repeat(500),date:'yesterday'}]}}),
    {a:[],b:[{no:5},{no:6,title:'x'.repeat(160)}]})
})

test('volumes go on where the one before ends, and a damaged list of them does no harm', () => {
  const read = found => readVolumes({volumes:{a:found}}).a
  assert.deepEqual(readVolumes(null),{})
  assert.deepEqual([null,'text',{},{edition:'XX',chapters:'1-4'},{edition:'JP',chapters:'4-1'},{edition:'JP',covers:',,'}].map(read),Array(6).fill(undefined))
  assert.deepEqual(read({edition:'JP',width:.634,chapters:'1-4,5,6-9,11-14',covers:'aaaaaaaaaaaa,,"><script>,b_b-bbbbbbbb,'}),
    {edition:'JP',width:.634,chapters:['1-4','5','6-9'],covers:['aaaaaaaaaaaa','','','b_b-bbbbbbbb']})
  assert.equal(read({edition:'KR',width:5,chapters:'0-3'}).width,undefined)
  const next = next => read({edition:'JP',chapters:'1-4',next}).next
  assert.deepEqual(next({no:2,date:'2027-01-15',more:1}),{no:2,date:'2027-01-15'})
  assert.deepEqual([null,2,{no:'2',date:'2027-01-15'},{no:2,date:'soon'},{no:0,date:'2027-01-15'}].map(next),Array(5).fill(undefined))
})

test('what the catalog says about the volumes stays, the robot goes on from there', () => {
  const books = (chapters, covers, more = {}) => ({edition:'JP',chapters,covers,...more})
  assert.equal(together(null,undefined),null)
  assert.deepEqual(together(null,books(['1-4'],['a'],{width:.7})),books(['1-4'],['a'],{width:.7}))
  assert.deepEqual(together(books(['1-4','5-9'],['a','']),books(['1-3','4-9','10-12'],['x','b','','d'],{edition:'EN',width:.7})),
    books(['1-4','5-9','10-12'],['a','b','','d']))
  // Its next volume begins somewhere else, so it counts in another way.
  assert.deepEqual(together(books(['1-4'],[]),books(['1-5','6-9'],[])).chapters,['1-4'])
  // A day can move, and after that volume comes another one.
  const next = (...days) => together(...days.map(next => books(['1-4'],[],next && {next}))).next, old = {no:5,date:'2027-01-15'}
  assert.deepEqual([next(old,{no:5,date:'2027-02-01'}).date,next(old,{no:6,date:'2027-04-01'}).no,next(old,null).no,next(null,old).no,next(null,null)],['2027-02-01',6,5,5,undefined])
})

test('new chapters follow the catalog and keep every place', () => {
  const entry = catalog.bluelock, fresh = [{no:371},{no:372,date:'2026-12-23'},{no:372.5,title:'Extra'}]
  assert.equal(continued(entry,[]),entry)
  const load = (length, list = fresh) => extend({entry,fresh:list,media:'manga'},length), show = load(0), plain = load(0,[])
  assert.deepEqual(show.episodes.slice(0,379),plain.episodes)
  assert.deepEqual(show.episodes.slice(379).map(({n,no,title,date}) => [n,no,title,date]),[[380,372,'Kapitel 372','2026-12-23'],[381,372.5,'Extra',undefined]])
  assert.equal(show.source.seasons.reduce((a,b) => a+b),381)
  // Added by hand before the robot saw it: the same place, and the list does not get shorter.
  assert.deepEqual(load(383).episodes.slice(379).map(({no}) => no),[372,372.5,373,374])
  assert.equal(load(380,[]).episodes.at(-1).no,372)
})

test('nothing but the public list is asked for', async () => {
  const asked = []
  const found = await requestChapters(async (url,options) => {
    asked.push(url,options.credentials,options.referrerPolicy)
    return {ok:true,json:async () => ({chapters:{bluelock:[{no:372}]},volumes:{bluelock:{edition:'JP',covers:'aaaaaaaaaaaa'}}})}
  })
  assert.deepEqual(found,{lists:{bluelock:[{no:372}]},volumes:{bluelock:{edition:'JP',chapters:[],covers:['aaaaaaaaaaaa']}}})
  assert.match(asked[0],/^https:\/\/raw\.githubusercontent\.com\/.+\/chapters\/chapters\.json$/)
  assert.deepEqual(asked.slice(1),['omit','no-referrer'])
  await assert.rejects(requestChapters(async () => ({ok:false,status:404})))
})

test('the slip names only what is new and unread', () => {
  const episodes = (count, dates = {}) => Array.from({length:count},(_,i) => ({n:i+1,date:dates[i+1]}))
  const a = {id:'a',seen:{},episodes:episodes(12,{12:'2026-12-20'})}, b = {id:'b',seen:{11:1},episodes:episodes(12,{12:'2026-12-23'})}
  const names = known => unannounced([a,b],known).map(({show,list}) => [show.id,...list.map(ep => ep.n)])
  assert.deepEqual(names({a:10,b:10}),[['b',12],['a',11,12]])
  assert.deepEqual(names({a:12,b:12}),[])
  // Never seen before on this device, or the list got shorter: no news.
  assert.deepEqual(names({}),[])
  assert.deepEqual(names({a:20,b:null}),[])
})

test('the day of a chapter is told in words', () => {
  const now = new Date(2026,11,23,0,30)
  assert.equal(since('2026-12-23',now),'heute')
  assert.equal(since('2026-12-24',now),'heute')
  assert.equal(since('2026-12-22',now),'gestern')
  assert.equal(since('2026-12-19',now),'vor 4 Tagen')
  assert.equal(since('2026-12-01',now),'1. Dezember')
  assert.equal(since(undefined,now),'')
})
