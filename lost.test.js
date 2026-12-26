// Achtung: Hier steht, was passiert. Wer sich überraschen lassen will, liest nicht weiter.
// Stop reading here if you want to be surprised. See AGENTS.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { merge, snapshot } from './sync.js'
import { finds, setFinds } from './finds.js'

const saved = {}
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key => saved[key] ?? null,setItem:(key,value) => { saved[key] = value }}})
const lost = await import('./lost.js')
const { arrange, entries, rack } = await import('./lost/aisle.js')
const { story } = await import('./lost/story.js')

const hour = 36e5, day = 24*hour, start = new Date(2027,0,4,18,30).getTime(), at = (days, hours = 0) => new Date(2027,0,4+days,hours).getTime()
const mangas = ['bluelock','pickmeup','overgeared'], kinds = ['onepiece','naruto','bleach','ippo','monster','fmab',...mangas]
const nine = () => kinds.map(id => ({id,kind:id,media:mangas.includes(id) ? 'manga' : undefined,seen:{},filmSeen:{}}))
// As far as this step, one day for each
const upTo = (last, shows = nine()) => {
  for (const key of Object.keys(saved)) delete saved[key]
  lost.forget(start)
  if (last==='start') return shows
  lost.reach('name',start)
  if (last==='name') return shows
  for (const {kind,due} of lost.parcels(shows,start)) lost.reach('part-'+kind,due+20*hour)
  for (const [i,id] of ['fold','code','gap'].entries()) { if (last==='parts') return shows; lost.reach(id,at(8+4*i,19)); if (last===id) return shows }
  for (const {show} of lost.tapes(shows)) lost.reach('tape-'+show.id,at(17,20))
  if (last==='tapes') return shows
  lost.reach('door',at(17,22))
  if (last==='end') lost.reach('end',at(17,22.1))
  return shows
}

test('the first word works in both languages, forwards and backwards',() => {
  upTo('start')
  for (const text of ['RETÄPS RÜF','retäps rüf ','Retaps Ruf','reteaps reuf','RETAL  ROF']) assert.equal(lost.asked(text),'backwards',text)
  for (const text of ['Für später','für spaeter','fuer spaeter','FOR LATER','for later!']) assert.equal(lost.asked(text),'right',text)
  for (const text of ['','später','naruto','for late','rof']) assert.equal(lost.asked(text),null,text)
  assert.deepEqual([false,true].map(lost.lostName),['Für später','For later'])
  for (const [english,line] of [[false,'RETÄPS RÜF'],[true,'RETAL ROF']]) {
    assert.equal(lost.openItem(english)[1],line)
    assert.equal(lost.asked(line),'backwards')
    assert.equal(lost.rewound(line).toLowerCase(),lost.lostName(english).toLowerCase())
  }
  assert.equal(lost.reach('name',start),true)
  assert.equal(lost.reach('name',start+day),false)
  assert.equal(lost.when('name'),start)
  assert.equal(lost.openItem(false),null)
})

test('something comes every day, and nothing gets stuck',() => {
  const shows = upTo('name'), open = now => lost.parcels(shows,now).filter(({come}) => come).length
  assert.deepEqual([0,.9,1,2,3,4,5,6,7,9].map(days => open(start+days*day)),[2,3,3,4,5,6,7,8,9,9])
  assert.deepEqual(lost.parcels(shows).map(({part}) => part).sort(),[0,1,2,3,4,5,6,7,8])
  const [first] = lost.parcels(shows,start), late = shows.find(({kind}) => kind==='fmab')
  assert.equal(lost.parcelFor(first.show,shows,start).kind,first.kind)
  assert.equal(lost.parcelFor(late,shows,start),undefined)
  lost.reach('part-'+first.kind,start+hour)
  assert.equal(lost.parcelFor(first.show,shows,start+2*hour),undefined)
  // Somebody took all but two series off the shelf. The rest is simply there when its day has come.
  const few = shows.filter(({kind}) => ['onepiece','fmab'].includes(kind))
  assert.equal(lost.complete(few,start+8*day),false)
  assert.equal(lost.parcels(few,start+8*day).filter(({here}) => !here).length,1)
  assert.equal(lost.parcels(few,start).find(({kind}) => kind==='naruto').here,false)
  lost.reach('part-fmab',start+8*day)
  assert.equal(lost.complete(few,start+8*day),true)
  assert.equal(lost.stage(few,start+8*day),'fold')
})

test('one step follows the other',() => {
  for (const [last,next] of [['start','name'],['name','parts'],['parts','fold'],['fold','code'],['code','gap'],['gap','tapes'],['tapes','door'],['end','end']]) {
    const shows = upTo(last)
    assert.equal(lost.stage(shows,at(17,23)),next,last)
  }
  upTo('code')
  const sent = lost.when('code')
  assert.equal(lost.delivery(),lost.day(sent,3))
  assert.deepEqual([sent,lost.day(sent,3)-1,lost.day(sent,3),sent+20*day].map(lost.arrived),[false,false,true,true])
  lost.reach('gap',sent+4*day)
  assert.equal(lost.arrived(sent+5*day),false)
})

test('the pictures are the same every time, and they differ',() => {
  const shows = upTo('gap'), list = lost.tapes(shows)
  assert.deepEqual(list.map(({show}) => show.id),['onepiece','naruto','bleach','ippo','monster','fmab'])
  assert.deepEqual(lost.tapes(shows),list)
  assert.ok(!lost.allSeen(shows))
  let same = new Set()
  for (let i=0; i<400; i++) {
    const sides = lost.tapes(shows,start+i*7919).map(({back}) => back)
    assert.ok(sides.includes(true) && sides.includes(false),`${sides}`)
    same.add(sides.join())
  }
  // Six tapes have 62 ways to stand that count.
  assert.ok(same.size>50,`${same.size}`)
  assert.equal(lost.tapes(shows.slice(0,1))[0].back,true)
  assert.deepEqual(lost.tapes([]),[])
  assert.equal(lost.allSeen([]),false)
  const many = Array.from({length:12},(_,i) => ({id:'own-'+i,kind:'custom',seen:{}}))
  assert.equal(lost.tapes(many).length,8)
})

test('whoever is stuck gets a word after a day and a clearer one after three',() => {
  const shows = upTo('fold'), last = lost.when('fold')
  assert.deepEqual([0,.9,1,2.9,3,30].map(days => lost.helped(shows,last+days*day)),[0,0,1,1,2,2])
  // While you wait for something there is nothing to help with.
  upTo('name')
  for (const {kind} of lost.parcels(shows,start).filter(({come}) => come)) lost.reach('part-'+kind,start+hour)
  assert.deepEqual([start+5*hour,at(1),at(1)+23*hour,at(2)].map(now => lost.helped(shows,now)),[0,0,0,1])
  upTo('code')
  assert.deepEqual([1,2.9,3.9,6.3].map(days => lost.helped(shows,lost.when('code')+days*day)),[0,0,1,2])
  upTo('end')
  assert.equal(lost.helped(shows,at(300)),0)
  for (const steps of Object.values(story.notes)) assert.equal(steps.length,2)
})

test('the page says when something is new, and stops when you have looked',() => {
  const shows = upTo('name'), news = now => lost.fresh(shows,now)
  assert.equal(news(start+hour),true)
  lost.looked(start+hour)
  assert.equal(news(start+2*hour),false)
  assert.equal(news(at(1)),true)
  lost.looked(at(1,9))
  assert.equal(news(at(1,10)),false)
  lost.reach('part-onepiece',at(1,11))
  assert.equal(news(at(1,12)),true)
  upTo('end')
  assert.equal(news(at(40)),false)
  upTo('start')
  assert.equal(news(at(40)),false)
})

test('a letter comes after three days and once more after ten',() => {
  upTo('start')
  assert.deepEqual([0,2.9,3].map(days => lost.overdue(start+days*day)),[false,false,true])
  assert.equal(lost.remind(),0)
  assert.deepEqual([3,9.9,10].map(days => lost.overdue(start+days*day)),[false,false,true])
  assert.equal(lost.remind(),1)
  assert.deepEqual([10,23.9,24].map(days => lost.overdue(start+days*day)),[false,false,true])
  assert.equal(lost.remind(),2)
  assert.equal(lost.overdue(start+100*day),false)
  upTo('name')
  assert.equal(lost.overdue(start+100*day),false)
})

test('all devices know the same, and the first time counts',() => {
  upTo('start')
  assert.deepEqual(lost.lostFinds(),{})
  upTo('fold')
  setFinds({logo:start})
  const mine = {...finds(),...lost.lostFinds()}
  assert.equal(mine['lost-fold'],lost.when('fold'))
  assert.equal(mine['lost-start'],undefined)
  const [a,b] = [snapshot([],undefined,{finds:mine}),snapshot([],undefined,{finds:{logo:start+day,'lost-name':start-day,'lost-code':at(9)}})]
  const both = merge(undefined,a,b).finds
  assert.deepEqual([both.logo,both['lost-name'],both['lost-code']],[start,start-day,at(9)])
  // An old page version only knows its own finds and leaves the rest alone.
  setFinds(both)
  assert.deepEqual(finds(),{logo:start})
  lost.setLost(both)
  assert.deepEqual([lost.when('name'),lost.when('code'),lost.when('start')],[start-day,at(9),start])
  lost.setLost({'lost-<b>':1,'lost-door':'x','lost-end':-1,other:5})
  assert.deepEqual([lost.when('door'),lost.when('end'),lost.when('other')],[undefined,undefined,undefined])
  assert.ok(Object.keys(JSON.parse(saved['kassetto-lost'])).every(id => /^[\w-]+$/.test(id)))
})

test('everything has its place in the order of time',() => {
  const make = (n, step) => nine().map((show,i) => ({...show,seen:Object.fromEntries(Array.from({length:i%4===3 ? 0 : n},(_,k) => [k+1,start-(n-k)*step+i*977])),filmSeen:i ? {} : {1:start-5*day}}))
  assert.deepEqual(entries(nine()),[])
  const nothing = arrange([])
  assert.deepEqual([nothing.places.length,nothing.count],[0,1])
  for (const [n,step] of [[1,day],[12,day],[90,day/2],[700,day/3]]) {
    const list = entries(make(n,step)), {places,months,rows,length,count,last,spot} = arrange(list)
    assert.equal(places.length,list.length)
    assert.deepEqual(list.map(({time}) => time),list.map(({time}) => time).sort((a,b) => a-b))
    assert.ok(length<40 && spot>length+1 && last===count+1,`${length} ${spot}`)
    for (const level of rows) {
      const row = places.filter(place => place.level===level)
      for (const [i,{at,size:[wide]}] of row.entries()) {
        if (i) assert.ok(at-wide/2>=row[i-1].at+row[i-1].size[0]/2-1e-9,'two of them overlap')
        const wall = Math.round((at-rack.wall)/rack.unit)*rack.unit+rack.wall
        assert.ok(Math.abs(at-wall)>=wide/2+rack.thick/2-1e-9,'one stands in a wall')
      }
    }
    // Everything of a month stands behind its sign and before the next one.
    for (const {at,time} of places) {
      const month = months.findLast(({from}) => from<=at), [a,b] = [new Date(time),new Date(month.time)]
      assert.deepEqual([a.getMonth(),a.getFullYear()],[b.getMonth(),b.getFullYear()])
    }
    for (const [i,{from}] of months.entries()) if (i) assert.ok(from-months[i-1].from>=.15-1e-9,'two signs overlap')
  }
})

test('all texts are there in both languages, and they fit together',() => {
  const pairs = []
  const walk = (value, path) => {
    if (!value || typeof value!=='object') return
    if (Array.isArray(value) && value.length===2 && value.every(text => typeof text==='string')) return pairs.push([path,...value])
    for (const [key,part] of Object.entries(value)) walk(part,path+'.'+key)
  }
  walk({...story,goods:undefined},'story')
  assert.ok(pairs.length>45)
  for (const [path,german,english] of pairs) assert.ok(german.trim() && english.trim(),path)
  // The numbers on the receipt say which letters count.
  for (const language of [1,2]) assert.equal(story.goods.map(goods => goods[language][goods[0]-1]).join('').toUpperCase(),'HALT')
  // Without the part in the middle the letter says the opposite.
  const read = (language, columns) => story.sheet.map(line => columns.map(c => line[c]?.[language]).filter(Boolean).join(' ')).join(' ')
  assert.deepEqual([read(0,[0,1,2]),read(0,[0,2]),read(1,[0,2])].map(text => createHash('sha256').update(text).digest('hex').slice(0,16)),['7215c475259bf712','f8465e11cf16e7cf','0c08dade24694bbf'])
})
