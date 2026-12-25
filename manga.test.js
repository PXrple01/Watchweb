import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isManga, numberOf, placeOf, tracker, markThrough, moments } from './tracker.js'
import { completed, prepareRatings } from './ratings.js'
import { earned } from './stickers.js'
import { createIndex, search } from './search.js'

// The words come from ui.js, which expects a page while it loads. This one is empty.
globalThis.window = {}
globalThis.document = {querySelector:() => null, addEventListener() {}}
globalThis.matchMedia = () => ({matches:true})
const { alone, delivery, extend, highest, leaflet, lines, readingLog, upTo } = await import('./manga.js')
const { choices, covers, heading, shelve, volumeRow, within } = await import('./volumes.js')

const data = name => JSON.parse(readFileSync('data/'+name+'.json','utf8'))
const catalog = data('manga'), guides = data('guides')
function load(id, length = 0, entry = catalog[id], found) {
  const show = extend({id,kind:id,name:entry.name,media:'manga',minutes:entry.minutes,entry,found,seen:{},filmSeen:{},films:[]},length)
  return prepareRatings(show,guides[entry.slug])
}

test('every manga has a source, a year and an arc or stage for each chapter', () => {
  assert.deepEqual(Object.keys(catalog),['bluelock','pickmeup','overgeared'])
  for (const id in catalog) {
    const show = load(id), numbers = show.episodes.map(ep => ep.no)
    assert.ok(isManga(show) && show.year!==0 && catalog[id].year>2000)
    assert.deepEqual(numbers,[...numbers].sort((a,b) => a-b),id)
    assert.equal(new Set(numbers).size,numbers.length)
    assert.deepEqual(show.arcs.flatMap(arc => arc.members),show.episodes.map(ep => ep.n))
    for (const ep of show.episodes) assert.equal(ep.url,`https://mangakatana.com/manga/${catalog[id].slug}/c${ep.no}`)
    assert.equal(show.source.seasons.reduce((a,b) => a+b),show.episodes.length)
  }
})

// Check marks belong to the place in the list. A chapter that is squeezed in would move them
// all, so the catalog may only grow at its end. These places must stay true for ever.
test('chapters keep their places, or saved check marks would move', () => {
  const places = {bluelock:{1:1,58:58,58.5:59,59:60,212:215,287:290,288.1:291,288.2:292,340.2:347,371:379}, pickmeup:{1:1,232:232}, overgeared:{0:1,1:2,352:353}}
  for (const id in places) {
    const show = load(id)
    for (const [number,n] of Object.entries(places[id])) {
      assert.equal(placeOf(show,Number(number)),n,id+' '+number)
      assert.equal(numberOf(show,n),Number(number))
    }
  }
  assert.equal(placeOf(load('bluelock'),58.2),0)
  assert.equal(placeOf(load('bluelock'),288),0)
})

test('entering where you are checks off everything before it', () => {
  const show = load('bluelock')
  for (const [number,n] of [[0,0],[212,215],[288,290],[58.5,59],[58.2,58],[371,379],[372,380],[371.5,379],[99999,879]]) assert.equal(upTo(show,number),n,String(number))
  assert.equal(upTo(load('overgeared'),0.5),1)
  markThrough(show,upTo(show,212))
  assert.deepEqual(tracker(show),{count:215,total:379,skipped:0,next:216,status:'watching'})
  assert.equal(numberOf(show,216),213)
  // It is one entry, not 215 chapters in one evening.
  assert.equal(moments([show]).length,0)
  assert.equal(alone(show,5),false)
  assert.deepEqual(readingLog(show).map(stamp => stamp.text),['1–212'])
  show.seen[216] = 5
  assert.equal(alone(show,216),true)
  // An arc you have finished can be rated, but only if you like.
  assert.ok(completed(show,show.arcs[4]) && !completed(show,show.arcs[5]))
  assert.equal(earned(show).length,5)
})

test('the list grows at its end when new chapters come out', () => {
  const show = load('bluelock',381)
  assert.deepEqual(show.episodes.slice(-2).map(ep => ep.no),[372,373])
  assert.equal(show.episodes.at(-1).url,'https://mangakatana.com/manga/blue-lock.22750/c373')
  assert.equal(show.arcs.at(-1).members.at(-1),381)
  assert.equal(load('pickmeup',100000).episodes.length,732)
  assert.equal(highest({3:1,240:1},undefined,{241:8}),241)
  // A stage has forty chapters. The last one is open until it is full.
  const stages = load('pickmeup',241).arcs
  assert.deepEqual([stages.length,stages[5].members.length,stages[6].members.length,stages[5].ongoing,stages[6].ongoing],[7,40,1,false,true])
})

test('the last releases tell the day of the next chapter', () => {
  const at = (id, day, {fresh = [], looked, length} = {}) => {
    const now = new Date(day+'T19:00'), show = extend({...load(id),entry:catalog[id],fresh,looked:looked ? now-6e4 : 0},length)
    const {no,date,state} = delivery(show,now) ?? {}
    return state ? [no,date?.toISOString().slice(0,10),state].filter(Boolean).join(' ') : ''
  }
  const wednesday = [{no:372,date:'2026-12-23'}]
  assert.equal(at('bluelock','2026-12-24',{fresh:wednesday}),'373 2026-12-30 soon')
  assert.equal(at('bluelock','2026-12-30',{fresh:wednesday}),'373 2026-12-30 today')
  // Later than its day of the week: the next one comes on the usual day all the same.
  assert.equal(at('bluelock','2026-12-26',{fresh:[{no:372,date:'2026-12-25'}]}),'373 2026-12-30 soon')
  // The day is over. Only a fresh look tells that nothing came.
  assert.equal(at('bluelock','2026-12-31',{fresh:wednesday}),'')
  assert.equal(at('bluelock','2026-12-31',{fresh:wednesday,looked:true}),'373 2026-12-30 late')
  assert.equal(at('bluelock','2027-01-04',{fresh:wednesday,looked:true}),'373 2027-01-06 soon')
  assert.equal(at('bluelock','2027-03-04',{fresh:wednesday,looked:true}),'373 break')
  // Added by hand before the robot saw it
  assert.equal(at('bluelock','2026-12-30',{fresh:wednesday,length:381}),'374 2027-01-06 soon')
  assert.equal(at('pickmeup','2026-12-18'),'233 2026-12-24 soon')
  assert.equal(at('overgeared','2026-12-18'),'353 2026-12-19 soon')
  // Without dates there is no leaf.
  assert.equal(delivery({episodes:Array.from({length:9},(_,i) => ({n:i+1,no:i+1}))}),null)
  const leaf = leaflet({...load('pickmeup'),looked:0},new Date('2026-12-18T19:00'))
  assert.deepEqual([leaf.chapter,leaf.month,leaf.day,leaf.word,leaf.note],['Kapitel 233','Dezember','24','Donnerstag','voraussichtlich'])
  assert.equal(leaf.text,'Kapitel 233 kommt voraussichtlich am Donnerstag, 24. Dezember')
})

test('chapters without a title show their arc', () => {
  const show = load('bluelock'), other = load('pickmeup')
  assert.deepEqual(lines(show,show.episodes[0]),['Kapitel 1','Dream'])
  assert.deepEqual(lines(other,other.episodes[44]),['Etappe 2','Kapitel 45'])
})

test('one printed volume goes on where the one before it ends', () => {
  const least = {bluelock:41,pickmeup:6,overgeared:3}
  for (const id in catalog) {
    const show = load(id), {volumes,episodes} = show, ids = covers(show)
    // A new manga may come without any. Then the robot looks for them.
    assert.ok(volumes.length>=(least[id] ?? 0),id)
    volumes.forEach(({from,to},i) => assert.ok(from<=to && from===(i ? volumes[i-1].to+1 : episodes[0].no),id+' volume '+(i+1)))
    for (const {no,season} of episodes) {
      const at = volumes.findIndex(({from,to}) => Math.floor(no)>=from && Math.floor(no)<=to)+1
      assert.ok(at ? season===at : season>volumes.length && no>(volumes.at(-1)?.to ?? -1),id+' '+no)
    }
    // A cover for every volume or for none, and none of them twice. There can be volumes whose
    // chapters nobody knows.
    assert.ok(!ids.length || ids.length>=volumes.length,id)
    assert.equal(catalog[id].volumes?.covers ?? '',ids.join())
    assert.equal(new Set(ids).size,ids.length)
    for (const one of ids) assert.match(one,/^[\w-]{12}$/)
  }
  // An extra belongs to the chapter before it.
  const show = load('bluelock'), volume = number => show.episodes[placeOf(show,number)-1].season
  assert.deepEqual([50,58,58.5,59,288.1,288.2,362].map(volume),[7,7,7,8,33,33,41])
  assert.ok(volume(363)>41)
})

test('the list has a heading for every volume, and the choice next to the search has them all', () => {
  const show = load('bluelock',381), [volumes,later] = choices(show), all = show.episodes
  assert.deepEqual(volumes.list.slice(0,2).map(({value,name}) => value+' '+name),['1 Band 1 · 1–4','2 Band 2 · 5–13'])
  // Chapters that are newer than the last volume stand behind it.
  assert.deepEqual([later.label,...later.list.map(({value,name}) => value+' '+name)],['Nach Band '+volumes.list.length,`rest ${show.volumes.at(-1).to+1}–373`])
  assert.equal(all.filter(within(show,'rest')).length+volumes.list.reduce((sum,{value}) => sum+all.filter(within(show,value)).length,0),all.length)
  show.seen[1] = 1
  const lines = all.map(ep => heading(show,ep,'all')).filter(Boolean)
  assert.equal(lines.length,show.volumes.length+1)
  assert.match(lines[0],/Band 01.*Kapitel 1–4.*1 \/ 4/s)
  // Many chapters without a volume are split into hundreds as well.
  assert.deepEqual(choices(load('overgeared'))[1].list.map(({name}) => name),['39–352','39–100','101–200','201–300','301–352'])
  // A manga that was never printed has only those.
  const plain = load('pickmeup',0,{...catalog.pickmeup,volumes:undefined})
  assert.deepEqual(choices(plain).map(({label,list}) => [label,...list.map(({name}) => name)]),[[undefined,'1–100','101–200','201–232']])
  assert.equal(volumeRow(plain)+heading(plain,plain.episodes[0],'all'),'')
})

test('what the robot found goes on where the catalog ends', () => {
  const show = load('bluelock'), found = {edition:'JP',width:.7,chapters:[...catalog.bluelock.volumes.chapters.split(','),'363-370'],covers:[...Array(41).fill('xxxxxxxxxxxx'),'yyyyyyyyyyyy']}
  const before = covers(show), later = load('bluelock',0,{...catalog.bluelock},found)
  assert.deepEqual(covers(later),[...before,'yyyyyyyyyyyy'])
  assert.deepEqual([later.volumes.length,later.volumes.at(-1)],[42,{from:363,to:370}])
  // The places of the chapters stay, only the volume of some is another one now.
  assert.deepEqual(later.episodes.map(({n,no}) => [n,no]),show.episodes.map(({n,no}) => [n,no]))
  assert.deepEqual([placeOf(later,363),placeOf(later,371)].map(n => later.episodes[n-1].season),[42,43])
  assert.match(volumeRow(later),/--width:0\.663/)
})

// Without the volume that comes out next, because its day will be over at some point
const printed = (id, next) => load(id,0,{...catalog[id],volumes:{...catalog[id].volumes,next}})
test('a volume without known chapters only shows its book', () => {
  const show = printed('overgeared'), books = shelve(show)
  assert.deepEqual(books.map(({value}) => value),['1','2','3','4','5','6','7','8','9','10','11','rest'])
  assert.deepEqual(books.slice(2,5).map(({size,here,done}) => [size>0,here,done]),[[true,false,false],[false,false,false],[false,false,false]])
  const row = volumeRow(show)
  assert.equal(row.match(/<button class="volume"/g).length,4)
  assert.equal(row.match(/<div class="volume" data-book="\d+" role="img" data-cover="[\w-]{12}"/g).length,8)
  assert.equal(row.match(/Kapitel offen/g).length,8)
  assert.match(row,/Bände <span>11<\/span>/)
  assert.match(heading(show,show.episodes[39],'all'),/Nach Band 3.*Kapitel 39–352.*Welche Kapitel in Band 4–11 sind, ist noch nicht belegt/s)
  // Whoever has read everything has also read those.
  for (const {n} of show.episodes) show.seen[n] = 1
  assert.ok(shelve(show).every(({done}) => done))
  // A new manga whose covers are all that the robot found
  const fresh = load('pickmeup',0,{...catalog.pickmeup,volumes:undefined},{edition:'EN',width:.7,chapters:[],covers:['','aaaaaaaaaaaa']})
  assert.deepEqual(shelve(fresh).map(({value,size}) => value+size),['10','20'])
  assert.match(volumeRow(fresh),/Englische Ausgabe.*id=aaaaaaaaaaaa.*--width:0\.7"/s)
  assert.equal(heading(fresh,fresh.episodes[0],'all'),'')
  assert.equal(choices(fresh)[0].list.length,3)
})

test('the next volume is an outline until its day has come', () => {
  const last = (date, no = 13, id = 'overgeared') => shelve(printed(id,{no,date})).slice(-3).map(({value}) => value)
  // Volume 12 is out already, but nobody has a cover of it. The loose pages come before the next one.
  assert.deepEqual(last('2099-03-09'),['12','rest','next'])
  assert.deepEqual(last('2026-03-09'),['12','13','rest'])
  assert.deepEqual(last('2099-01-15',42,'bluelock'),['41','rest','next'])
  // It has a cover, so it is not the next one any more.
  assert.deepEqual(last('2099-03-09',11),['10','11','rest'])
  // You are behind the last volume with known chapters, so this part of the row is drawn at once.
  const show = printed('overgeared',{no:13,date:'2099-03-09'}), read = count => { for (let n = 1; n<=count; n++) show.seen[n] = 1 }
  read(40)
  const row = volumeRow(show)
  assert.match(row,/Bände <span>12<\/span>/)
  assert.match(row,/<div class="volume" data-book="next" role="img" ><span class="lying"><span class="outline"><b>13<\/b>.*Band 13.*9\. März 2099/s)
  // Whoever has read everything has not read this one.
  read(show.episodes.length)
  assert.deepEqual(shelve(show).filter(({done}) => !done).map(({value}) => value),['next'])
})

test('the search finds chapters by their own number', () => {
  const index = createIndex(Object.keys(catalog).map(id => load(id)))
  const found = query => search(index,query).episodes.map(({show,item}) => show.id+' '+item.no)
  assert.equal(found('blue lock 59')[0],'bluelock 59')
  assert.equal(found('Blue Lock 58.5')[0],'bluelock 58.5')
  assert.equal(found('58,5')[0],'bluelock 58.5')
  assert.equal(found('overgeared 100')[0],'overgeared 100')
  assert.ok(['bluelock 100','pickmeup 100','overgeared 100'].every(row => found('100').slice(0,3).includes(row)))
  // "Kapitel 12" is no title, so the word alone finds nothing.
  assert.deepEqual(found('kapitel'),[])
})
