import test from 'node:test'
import assert from 'node:assert/strict'
import { GOAL, NIGHT, PAUSE, sessions, watched, review, receipt, cleanReceipts, note, settle, nights, receipts, setNights, setReceipts, unprinted, printed } from './marathon.js'
import { prepareRatings } from './ratings.js'
import { markThrough } from './tracker.js'
import { merge, snapshot, readDocument } from './sync.js'

const minute = 60*1000, evening = new Date(2026,11,23,18).getTime()
const guide = {filler:'9', mixed:'7-8', arcs:[{name:'Start',episodes:'1-3'},{name:'Beach',episodes:'4-5'},{name:'Side story',episodes:'6-9',extra:true}]}
const series = (id = 'show', change) => prepareRatings({id,name:id.toUpperCase(),minutes:24,episodes:Array.from({length:40},(_,i)=>({n:i+1})),seen:{},source:{slug:id},design:[0,0,0],...change},guide)
// Checks episodes one by one, "gaps" are the minutes in between.
function watch(show, numbers, gaps = 24, start = evening) {
  let time = start
  return numbers.map((n,i) => {
    if (i) time += (Array.isArray(gaps) ? gaps[i-1] : gaps)*minute
    show.seen[n] = time
    return {id:show.id,n,time}
  })
}
const numbers = list => list.map(({n})=>n)

test('five episodes in one go are a marathon, and it ends after 45 quiet minutes',()=>{
  const show = series(), notes = watch(show,[1,2,3,4,5]), last = notes.at(-1).time
  assert.equal(GOAL,5); assert.equal(PAUSE,45*minute)
  const running = review(notes,[show],last+PAUSE-1)
  assert.deepEqual(numbers(running.running),[1,2,3,4,5])
  assert.equal(running.ends,last+PAUSE)
  assert.deepEqual(running.ended,[])
  assert.equal(running.rest.length,5)
  const over = review(notes,[show],last+PAUSE)
  assert.deepEqual(over.ended.map(numbers),[[1,2,3,4,5]])
  assert.deepEqual([over.running,over.ends,over.rest],[[],0,[]])
})

test('four episodes or a long break are no marathon',()=>{
  const show = series(), late = evening+600*minute
  assert.deepEqual(review(watch(show,[1,2,3,4]),[show],late).ended,[])
  const split = watch(show,[1,2,3,4,5,6],[24,24,45,24,24])
  assert.deepEqual(sessions(split).map(numbers),[[1,2,3],[4,5,6]])
  assert.deepEqual(review(split,[show],late).ended,[])
  // One minute less is only a break.
  assert.equal(review(watch(show,[1,2,3,4,5],[24,44,24,24]),[show],late).ended.length,1)
  // An evening of old notes is forgotten, whatever comes later is counted anew.
  const two = [...watch(show,[1,2,3,4,5,6]),...watch(show,[11,12,13,14,15],20,late)]
  assert.deepEqual(review(two,[show],late+900*minute).ended.map(numbers),[[1,2,3,4,5,6],[11,12,13,14,15]])
})

test('marking a range, a file or another device never starts a marathon',()=>{
  const show = series(), other = series()
  markThrough(show,30)
  assert.deepEqual(review([],[show],evening).running,[])
  // The other device has a real evening. Its check marks arrive here, its notes do not.
  watch(other,[1,2,3,4,5,6])
  const state = {base:snapshot([series()]),local:snapshot([series()]),remote:snapshot([other])}
  Object.assign(show,merge(state.base,state.local,state.remote).shows.show)
  assert.equal(Object.keys(show.seen).length,6)
  assert.deepEqual(review([],[show],evening+900*minute).ended,[])
})

test('catching up on the list does not count, a double tap after two episodes does',()=>{
  const show = series(), length = () => 24*60
  assert.deepEqual(numbers(watched(watch(show,[1,2,3,4,5,6,7],.05),length)),[1])
  // Two together, but there was time for both.
  assert.deepEqual(numbers(watched(watch(show,[1,2,3,4,5],[24,40,.1,24]),length)),[1,2,3,4,5])
  // Old episodes in the middle of a real evening
  assert.deepEqual(numbers(watched(watch(show,[1,2,20,21,22,3,4],[24,.1,.1,.1,24,24]),length)),[1,2,3,4])
  // Without openings and a little faster
  assert.equal(watched(watch(show,[1,2,3,4,5],13),length).length,5)
})

test('a note follows its check mark',()=>{
  const show = series(), notes = watch(show,[1,2,3,4,5]), now = notes.at(-1).time+minute, count = () => review(notes,[show],now).running.length
  const time = show.seen[5]
  delete show.seen[5]
  assert.equal(count(),4)
  assert.equal(review(notes,[show],now).rest.length,5)
  show.seen[5] = time
  assert.equal(count(),5)
  show.removed = true
  assert.equal(count(),0)
  // A clock that was wrong for a while blocks nothing.
  show.removed = false
  show.seen[30] = now+900*minute
  assert.equal(review([...notes,{id:'show',n:30,time:show.seen[30]}],[show],now).running.length,5)
})

test('the receipt adds up episodes, time, ratings and progress',()=>{
  const show = series('show',{seen:{1:1,2:2}}), second = series('other'), start = evening+2*minute
  show.episodes[3].seconds = 1500
  const notes = [...watch(show,[3,4,5],24,start),...watch(second,[1,2],24,start+72*minute)]
  Object.assign(show.ratings,{episodes:{3:8.5,2:4},arcs:{1:9}})
  const bon = receipt(notes,[show,second])
  assert.equal(bon.seconds,4*24*60+1500)
  assert.equal(bon.start,start-24*minute)
  assert.equal(bon.end,start+96*minute)
  assert.deepEqual(bon.shows,[
    {id:'show',name:'SHOW',episodes:[3,4,5],ratings:{3:8.5},arcs:{1:9,4:null},count:5,total:40},
    {id:'other',name:'OTHER',episodes:[1,2],ratings:{},arcs:{},count:2,total:40}
  ])
  // It survives a file, and nonsense in a file does not get through.
  const saved = JSON.parse(JSON.stringify({[start]:bon}))
  assert.deepEqual(cleanReceipts(saved),saved)
  assert.deepEqual(cleanReceipts({x:bon,5:null,6:{...bon,end:'late'},7:{...bon,shows:[{id:'show'}]},8:{...bon,shows:'<b>'}}),{})
  assert.deepEqual(cleanReceipts({9:{...bon,shows:[{...bon.shows[0],ratings:{3:'<img>',4:7},arcs:{1:99,4:null}}]}})[9].shows[0].ratings,{4:7})
  assert.deepEqual(cleanReceipts('nonsense'),{})
})

test('side stories are not on the receipt as finished arcs, skipped fillers are not missing',()=>{
  const show = series('show',{skipFiller:true})
  const [part] = receipt(watch(show,[4,5,6,7,8]),[show]).shows
  assert.deepEqual(part.arcs,{4:null})
  assert.equal(part.total,39)
})

test('notes and receipts stay in the browser until they are printed',()=>{
  const saved = {}, before = globalThis.localStorage
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>saved[key] ?? null,setItem:(key,value)=>{ saved[key] = value }}})
  try {
    const show = series(), notes = watch(show,[1,2,3,4,5]), last = notes.at(-1).time
    notes.forEach(({id,n,time},i) => {
      note(id,n,time)
      assert.equal(settle([show],time).count,i<4 ? 0 : 5)
    })
    assert.equal(unprinted(),undefined)
    assert.deepEqual(settle([show],last+PAUSE),{count:0,chapters:0,ends:0,finished:true})
    assert.equal(unprinted(),String(evening))
    assert.deepEqual(Object.keys(receipts()),[String(evening)])
    // Closed and opened again: there is one receipt and it still waits.
    assert.equal(settle([show],last+PAUSE+1).finished,false)
    assert.equal(unprinted(),String(evening))
    printed()
    assert.equal(unprinted(),undefined)
    setReceipts({})
    assert.deepEqual(receipts(),{})
    saved['kassetto-marathon'] = '{"notes":[null,{"id":4}],"fresh":7}'
    assert.deepEqual(settle([show],last),{count:0,chapters:0,ends:0,finished:false})
  } finally { Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:before}) }
})

test('ten chapters in one go are a reading night, apart from the episodes of the same evening',()=>{
  const saved = {}, before = globalThis.localStorage
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>saved[key] ?? null,setItem:(key,value)=>{ saved[key] = value }}})
  try {
    const book = series('book',{media:'manga',minutes:5}), tape = series('tape'), list = numbers => numbers.map(n => n+1)
    const read = watch(book,list([...Array(NIGHT).keys()]),7), seen = watch(tape,[1,2,3,4],24,evening+minute), all = [...read,...seen].sort((a,b) => a.time-b.time)
    for (const {id,n,time} of all) note(id,n,time)
    const last = all.at(-1).time, state = settle([book,tape],last)
    // Four episodes and ten chapters are not a marathon of fourteen.
    assert.deepEqual(state,{count:0,chapters:NIGHT,ends:read.at(-1).time+PAUSE,finished:false})
    assert.deepEqual(settle([book,tape],last+PAUSE),{count:0,chapters:0,ends:0,finished:true})
    assert.deepEqual(receipts(),{})
    const [[id,night]] = Object.entries(nights()), [part] = night.shows
    assert.equal(unprinted(),id)
    assert.equal(night.seconds,NIGHT*300)
    assert.deepEqual(part.episodes,read.map(({n}) => n))
    assert.deepEqual(part.times,read.map(({time}) => time))
    // A file with a damaged list of times keeps the chapters.
    assert.ok(!('times' in cleanReceipts({5:{...night,shows:[{...part,times:[1]}]}})[5].shows[0]))
    printed()
    setNights({})
    assert.equal(unprinted(),undefined)
    // Nine are not enough, and ten that were checked off within a minute were not read.
    for (const [start,gap,count] of [[1,7,NIGHT-1],[20,.1,NIGHT]]) for (const {id,n,time} of watch(book,list([...Array(count).keys()]).map(n => n+start),gap,evening+start*600*minute)) note(id,n,time)
    settle([book,tape],evening+90000*minute)
    assert.deepEqual(nights(),{})
  } finally { Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:before}) }
})

test('the slip of a night shows a light for every chapter and the moon of that night',async()=>{
  globalThis.window = {}
  globalThis.document = {querySelector:()=>null,addEventListener() {}}
  globalThis.matchMedia = () => ({matches:true})
  const {moonPhase,nightPaper} = await import('./night.js')
  const near = (time, phase) => assert.ok(Math.abs((moonPhase(Date.parse(time))-phase+1.5)%1-.5)<.02,time)
  near('2026-12-24T01:28Z',.5); near('2027-01-07T20:24Z',0); near('2026-08-12T17:37Z',0); near('2027-01-15T20:34Z',.25)
  const book = series('book',{media:'manga',minutes:5}), night = receipt(watch(book,[1,2,3,4,5,6,7,8,9,10,11,12],7),[book])
  const lights = html => html.split('fill="#ffd76b" d="')[1].split('"')[0].split('M').length-1
  assert.equal(lights(nightPaper('1766600000000',night,[book])),12)
  assert.equal(nightPaper('1766600000000',night,[book]),nightPaper('1766600000000',night,[book]))
  // The short one has room for all of them, or it says how many are missing.
  assert.equal(nightPaper('1',night,[book],{limit:12}).match(/<li/g).length,12)
  assert.match(nightPaper('1',night,[book],{limit:8}),/<b>\+5<\/b>/)
})

test('receipts travel between devices, and a deleted one stays deleted',()=>{
  const show = series(), bon = receipt(watch(show,[1,2,3,4,5]),[show]), state = receipts => snapshot([show],undefined,{receipts})
  const [none,one,two] = [state(),state({1:bon}),state({2:bon})]
  // Without a receipt the file looks like before.
  assert.ok(!('receipts' in none) && !('receipts' in state({})))
  assert.deepEqual(Object.keys(merge(null,one,two).receipts),['1','2'])
  assert.deepEqual(Object.keys(merge(one,snapshot([show],one,{receipts:{1:bon,2:bon}}),one).receipts),['1','2'])
  const emptied = snapshot([show],one,{receipts:{}})
  assert.deepEqual(merge(one,emptied,one).receipts,{})
  assert.deepEqual(merge(one,one,emptied).receipts,{})
  // The slips of the nights have a list of their own.
  const slip = snapshot([show],undefined,{nights:{9:bon}})
  assert.deepEqual(Object.keys(merge(null,one,slip)).sort(),['nights','receipts','shows','version'])
  assert.deepEqual(merge(slip,snapshot([show],slip,{nights:{}}),slip).nights,{})
  assert.deepEqual(merge(slip,slip,snapshot([show])).nights,{9:bon})
  // An older page version does not know receipts and cannot delete them.
  assert.deepEqual(Object.keys(merge(one,one,none).receipts),['1'])
  assert.deepEqual(Object.keys(merge(none,none,one).receipts),['1'])
  assert.deepEqual(readDocument(JSON.stringify(one)).receipts,{1:bon})
})
