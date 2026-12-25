// The song of the year: what it is made of, and the fifteen tapes on which it plays.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { prepareRatings } from './ratings.js'
import { setChapters, setSource } from './tracker.js'
import { composeYear } from './soundtrack/year.js'
import { pick } from './soundtrack/band.js'
import { chart, lanes, levels, Round, speed } from './soundtrack/rules.js'

// A canvas that looks closely: nobody may draw to a place that does not exist or with a colour
// that is none. "faults" collects what went wrong.
const nothing = () => {}, faults = new Set(), colour = /^(#[\da-f]{3,8}|(rgb|hsl)a?\([^()]*\d[^()]*\)|transparent|white|black)$/i
const numbers = (name, list) => { if (list.some(value => typeof value==='number' && !Number.isFinite(value) || value===undefined)) faults.add(`${name}(${list.map(String).join(', ').slice(0,120)})`) }
const shapes = Object.fromEntries(['moveTo','lineTo','arc','arcTo','closePath','ellipse','rect','roundRect','quadraticCurveTo','bezierCurveTo'].map(name => [name,(...list) => numbers(name,list)]))
class Path { constructor() { Object.assign(this,shapes,{addPath:nothing}) } }
function penOf(canvas) {
  const state = {globalAlpha:1,lineWidth:1,font:'10px sans-serif',fillStyle:'#000',strokeStyle:'#000',globalCompositeOperation:'source-over',imageSmoothingEnabled:true}
  const gradient = name => (...list) => { numbers(name,list); return {addColorStop(at, ink) { if (!(at>=0 && at<=1) || !colour.test(ink)) faults.add(`addColorStop(${at}, ${ink})`) }} }
  const known = {
    canvas, ...shapes, createLinearGradient:gradient('createLinearGradient'), createRadialGradient:gradient('createRadialGradient'), createConicGradient:gradient('createConicGradient'),
    createPattern:() => ({setTransform:nothing}), getTransform:() => ({a:1,b:0,c:0,d:1,e:0,f:0}),
    measureText:text => ({width:String(text).length*20,actualBoundingBoxAscent:30,actualBoundingBoxDescent:8}),
    getImageData:(x, y, width, height) => ({data:new Uint8ClampedArray(width*height*4).fill(90),width,height}), createImageData:(width, height) => ({data:new Uint8ClampedArray(width*height*4),width,height})
  }
  return new Proxy(state,{
    get:(_, name) => known[name] ?? (name in state ? state[name] : (...list) => numbers(name,list)),
    set(_, name, value) {
      if (value===undefined || Number.isNaN(value) || typeof value==='string' && (/undefined|NaN/.test(value) || /Style$/.test(name) && !colour.test(value))) faults.add(`${name} = ${value}`)
      state[name] = value
      return true
    }
  })
}
const paper = (width = 300, height = 150) => {
  const canvas = {width,height,clientWidth:width,clientHeight:height,style:{setProperty:nothing},dataset:{},append:nothing,remove:nothing,before:nothing,setAttribute:nothing,toDataURL:() => 'data:,'}, pen = penOf(canvas)
  return Object.assign(canvas,{getContext:() => pen,parentNode:{style:{setProperty:nothing}}})
}
globalThis.window = {coverArt:() => '<img src="cover.webp">'}
globalThis.document = {hidden:false, querySelector:() => null, querySelectorAll:() => [], getElementsByTagName:() => [], getElementsByClassName:() => [], addEventListener:nothing, createElement:() => paper()}
globalThis.matchMedia = () => ({matches:false,addEventListener:nothing})
globalThis.addEventListener = globalThis.requestAnimationFrame = globalThis.cancelAnimationFrame = nothing
globalThis.devicePixelRatio = 1
globalThis.MutationObserver = globalThis.IntersectionObserver = globalThis.ResizeObserver = class { observe() {} disconnect() {} }
globalThis.Path2D = Path

const { yearFacts } = await import('./rewind/facts.js')
const { editions } = await import('./rewind/editions.js')
const { toolbox } = await import('./rewind/kit.js')
const { Road, middle } = await import('./rewind/road.js')
const { setEnglish } = await import('./ui.js')

const read = name => JSON.parse(readFileSync(new URL(`./data/${name}.json`,import.meta.url)))
const sources = read('aniworld'), guides = read('guides'), books = read('manga'), day = 864e5, start = new Date(2027,0,4,20).getTime()
const span = (from, to) => Array.from({length:to-from+1},(_,i) => from+i)
// One episode after the other, a few of them on every evening
const evenings = (from, to, first = 0) => Object.fromEntries(span(from,to).map((n,i) => [n,start+(first+Math.floor(i/4)*5)*day+i%4*15e5]))
// Ratings that jump about, the same ones in every run
const opinions = (from, to) => Object.fromEntries(span(from,to).filter(n => n%3===0).map(n => [n,[7.5,9.2,5.8,8.1,8.8,6.9,9.6,8][n*7%8]]))
const own = (name, seen, episodes) => prepareRatings(setSource({id:'s1',kind:'custom',userAdded:true,name,episodes:span(1,24).map(n => ({n,title:'Episode '+n})),seen,filmSeen:{},picks:{},design:[1,2,0]},{slug:'x',seasons:[24]}),undefined,{episodes})
const shelf = (seen, scores = {}) => [
  ...Object.entries(sources).map(([id,source]) => prepareRatings(setSource({id,kind:source.kind || id,name:source.name,minutes:source.minutes,episodes:read(id),seen:{...seen[id]},filmSeen:{},picks:{},design:[0,0,0]},source),guides[source.slug],{episodes:{...scores[id]}})),
  ...Object.entries(books).map(([id,entry]) => prepareRatings(setChapters({id,kind:entry.kind,name:entry.name,minutes:entry.minutes,media:'manga',entry,seen:{...seen[id]},filmSeen:{},picks:{},design:[0,0,0]},entry),guides[entry.slug],{episodes:{...scores[id]}}))
]
const year = (seen, scores, more = []) => yearFacts([...shelf(seen,scores),...more],2027,{now:start+500*day})
const years = {
  // Seven titles, among them a manga and a series somebody has added
  rich:year({onepiece:evenings(1,130),naruto:evenings(1,48,20),bleach:evenings(1,63,9),monster:evenings(1,11,40),ippo:evenings(1,6,60),bluelock:evenings(1,60,30),fmab:evenings(1,3,80)},
    {onepiece:opinions(1,130),naruto:opinions(1,48),bleach:opinions(1,63),monster:opinions(1,11),bluelock:opinions(1,60)},[own('Dandadan',evenings(1,24,50),opinions(1,24))]),
  single:year({monster:evenings(1,15)},{monster:{4:9.4}}),
  tiny:year({ippo:evenings(1,10)}),
  manga:year({bluelock:evenings(1,40),pickmeup:evenings(1,12,30)},{bluelock:opinions(1,40)}),
  added:yearFacts([own('Frieren',evenings(1,24),opinions(1,24))],2027,{now:start+500*day})
}
const songs = Object.entries(years).map(([name,f]) => [name,f,composeYear(f)])

test('up to five titles play, and your number one comes last',() => {
  const {rich:f} = years, seconds = f.song.map(({id}) => f.list.concat(f.books).find(part => part.id===id).seconds)
  assert.equal(f.song.length,5)
  assert.equal(f.song.at(-1).id,f.top.id)
  assert.deepEqual(seconds.slice(0,-1),[...seconds.slice(0,-1)].sort((a,b) => a-b))
  // Three episodes are no verse, unless there is nothing else.
  assert.ok(f.song.every(({episodes}) => episodes.length>3))
  assert.equal(year({fmab:evenings(1,3),onepiece:evenings(1,2)}).song.length,2)
  for (const [name,f,song] of songs) {
    assert.deepEqual(song.sections.map(({title}) => title),f.song,name)
    for (const [i,{title,arc,count,time}] of song.sections.entries()) {
      const own = song.notes.filter(({part}) => part===i)
      assert.equal(own.length,count,name)
      assert.ok(count>0 && own[0].time>=time,name)
      assert.ok(!arc || title.arcs.includes(arc),name)
    }
  }
})

test('every note is an episode of this year, and the same year always sounds the same',() => {
  for (const [name,f,song] of songs) {
    assert.deepEqual(composeYear(f),song,name)
    for (const [i,{n,part,time,pitch,last,force}] of song.notes.entries()) {
      const before = song.notes[i-1]
      assert.ok(f.song[part].episodes.some(ep => ep.n===n),`${name}: ${n}`)
      assert.ok(Number.isInteger(pitch) && last>0 && force>0 && force<=1,`${name}: ${n}`)
      assert.ok(!before || time>before.time && (part>before.part || n>before.n),`${name}: ${n} comes after the one before it`)
    }
  }
  // The better your rating, the higher the note, for every single band.
  const [,f,song] = songs[0], mean = list => list.reduce((a,b) => a+b,0)/list.length
  for (const [i,{episodes,name}] of f.song.entries()) {
    const scores = new Map(episodes.map(({n,score}) => [n,score])), pitches = test => song.notes.filter(({n,part}) => part===i && test(scores.get(n))).map(({pitch}) => pitch)
    const [high,low] = [pitches(score => score>=9),pitches(score => score<7)]
    if (high.length && low.length) assert.ok(mean(high)>mean(low),name)
    for (const {n,star} of song.notes.filter(({part}) => part===i)) if (scores.get(n)>=9) assert.ok(star,`${name} ${n} is golden`)
  }
})

test('the bands take turns without a gap, each with its own instruments',() => {
  for (const [name,f,{style,styles,measures,sections,notes,events,end}] of songs) {
    const tables = styles.map(({kit}) => JSON.parse(readFileSync(`soundtrack/${kit}.json`)))
    assert.equal(style.kit,styles.at(-1).kit)
    for (const [i,{time,length,pace,part}] of measures.entries()) {
      const next = measures[i+1]?.time ?? end
      assert.ok(Math.abs(time+length*pace-next)<.02 || !measures[i+1],`${name}: bar ${i}`)
      assert.ok(part>=(measures[i-1]?.part ?? 0),name)
    }
    for (const {voice,part,time,pitch,force} of events) {
      assert.ok(tables[part][voice],`${name}: ${voice}`)
      assert.ok(time>=0 && force>0,`${name}: ${voice}`)
      assert.ok(Math.abs(Math.log2(pick(tables[part][voice],pitch).speed))*12<4.01,`${name}: ${voice} ${pitch}`)
      // Nobody starts before it is their turn, except for an upbeat.
      assert.ok(time>=sections[part].time-.35,`${name}: ${voice} of band ${part}`)
    }
    assert.deepEqual(events.filter(({lead}) => lead).map(({note}) => note).filter((note,i,all) => note!==all[i-1]),notes.map((_,i) => i),name)
    assert.ok(end>notes.at(-1).time,name)
  }
  // About as long as any other song
  const [[,,rich],[,,single]] = songs
  assert.ok(rich.end>60 && rich.end<150,`${rich.end} seconds`)
  assert.ok(single.end>10 && single.end<70,`${single.end} seconds`)
})

test('you can play along with your year on three levels',() => {
  for (const [name,,song] of songs) for (const level of Object.keys(levels)) {
    const map = chart(song,level), round = new Round(map)
    assert.ok(map.gems.length>0 && map.gems.every(({lane,time}) => lane>=0 && lane<lanes && time<song.end),`${name} ${level}`)
    for (const [time,what,lane] of map.gems.flatMap(({time,hold,lane}) => [[time,'press',lane],[time+(hold || .05)+.01,'release',lane]]).sort(([a],[b]) => a-b)) {
      assert.equal(round.pass(time).length,0)
      round[what](lane,time)
    }
    assert.equal(round.result().stars,5,`${name} ${level}`)
  }
})

// --- The tapes ---

const windows = [[1440,900],[1366,1024],[1194,834],[900,900],[834,1194],[844,390],[390,844]], levelNames = Object.keys(levels)
const stage = (width, height) => ({stage:{clientWidth:width,clientHeight:height,dataset:{},style:{setProperty:nothing}},root:{}})
async function skinOf(id, f) {
  const {default:made} = await import(new URL(`./rewind/${id}.js`,import.meta.url))
  const page = made.scenes(toolbox(f,stage(1440,900))).filter(Boolean).find(scene => scene.id==='song')
  page.enter?.({querySelector:() => paper()})
  return page
}
function hang(skin, song, [width,height]) {
  const canvas = paper(width,height), titles = song.sections.map(({title},i) => ({...title,rank:song.sections.length-i,thing:paper(300,260),picture:paper(960,540)})), road = new Road(canvas,skin,song,titles)
  titles.forEach((title,i) => skin.develop?.(title,i))
  road.resize()
  return road
}

for (const {id} of editions) test(`the tape of the ${id} edition runs in every window`,async () => {
  for (const english of [false,true]) {
    setEnglish(english)
    for (const [name,f] of songs) {
      const page = await skinOf(id,f)
      assert.ok(page.name && !/undefined|NaN/.test(page.html),name)
    }
  }
  setEnglish(false)
  for (const [name,f,song] of songs) {
    const {skin} = await skinOf(id,f), {look} = skin
    assert.equal(look.lanes.length,lanes)
    for (const ink of [look.tape,look.star,...look.inks,...look.lanes]) assert.match(ink,/^#[\da-f]{6}$/i)
    for (const size of name==='rich' ? windows : windows.slice(0,1)) {
      const road = hang(skin,song,size), where = `${name}, ${size.join('x')}`, map = chart(song,'medium'), {gems} = map
      gems.forEach((gem,i) => { gem.state = [,'hit','missed','held'][i%4] })
      const draw = (time, more) => {
        road.draw(time,{beat:.6,off:.2,...more})
        assert.deepEqual([...faults],[],`${where} at ${time.toFixed(1)} seconds`)
      }
      for (const [i,{time}] of song.sections.entries()) {
        road.turn(i,i%2===0)
        for (const note of song.notes.filter(({part}) => part===i).slice(0,2)) road.hit(note)
        draw(time+.5,{words:1,tune:1})
        draw(time+5,{words:.4,tune:.5,tracks:.5,tilt:.5,chart:map,taps:[.9,0,.4,0],fuzz:.3})
        road.flash(i%lanes,i%2===0)
        draw(time+6,{words:1,tune:0,tracks:1,tilt:1,chart:map,taps:[.9,0,.4,0],fuzz:.6})
      }
      draw(0,{words:0,tune:0,tilt:1})
      draw(song.end,{tune:1})
      road.destroy()
    }
  }
})

test('a finger on a ring always finds its track',async () => {
  const [,f,song] = songs[0]
  for (const {id} of editions) for (const size of windows) {
    const {skin} = await skinOf(id,f), road = hang(skin,song,size), [W,H] = size, where = `${id}, ${size.join('x')}`
    road.draw(0,{tilt:1,tracks:1})
    for (const lane of span(0,lanes-1)) {
      const [X,Y,s] = road.place.at(middle(lane),0)
      assert.ok(X-s*.19>0 && X+s*.19<W && Y>road.place.cut && Y<H,where)
      assert.equal(road.lane(X/W,Y/H),lane,where)
      for (const side of [-.15,.15]) assert.equal(road.lane((X+side*s)/W,Y/H),lane,where)
      // The letter of its key lies below it, still in the window.
      const [x,y] = road.cap(lane)
      assert.ok(x>0 && x<1 && y>Y/H-.001 && y<1,`${where}: key ${lane} at ${x}, ${y}`)
    }
    // Above the tape you pull nothing.
    assert.equal(road.holds(.02),false,where)
    // You see every note coming, and two on the same track do not lie on top of each other.
    for (const level of levelNames) {
      const pace = speed(level,song.style.speed,road.distance), last = [], {front,far} = road.distance
      assert.ok((far*.85-front)/pace>levels[level].ahead-.001,`${where} ${level}`)
      for (const {lane,time,hold} of chart(song,level).gems) {
        assert.ok((time-(last[lane] ?? -9))*pace>.2,`${where} ${level}`)
        last[lane] = time+hold
      }
    }
    road.destroy()
  }
})
