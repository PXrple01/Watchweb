// The songs: every episode is a note, your ratings bend the tune, and the end stays open.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { prepareRatings } from './ratings.js'
import { setChapters, setSource } from './tracker.js'
import { answer, chord, compose } from './soundtrack/score.js'
import { accompany, perform, pick } from './soundtrack/band.js'
import { styleOf } from './soundtrack/styles.js'
import { looks } from './soundtrack/looks.js'
import { mix } from './soundtrack/mix.js'
import { chart, lanes, levels, Round, speed } from './soundtrack/rules.js'
import { layout } from './soundtrack/scene.js'
import { Voice } from './soundtrack/voice.js'

globalThis.document = {querySelector:() => null, querySelectorAll:() => [], addEventListener() {}}
globalThis.window = {}
globalThis.matchMedia = () => ({matches:false,addEventListener() {}})
const { banners } = await import('./banners.js')
const { songButton, songName } = await import('./song.js')
const { setEnglish } = await import('./ui.js')

const read = name => JSON.parse(readFileSync(new URL(`./data/${name}.json`,import.meta.url)))
const sources = read('aniworld'), guides = read('guides'), books = read('manga'), names = [...Object.keys(sources),...Object.keys(books)]
const numbers = (from, to) => Array.from({length:to-from+1},(_,i) => from+i)
const seen = list => Object.fromEntries(list.map(n => [n,1000+n]))
function series(id, list, ratings = {}, arcs = {}) {
  const source = sources[id], entry = books[id], base = {id, seen:seen(list), filmSeen:{}, picks:{}, design:[0,0,0]}
  const show = entry ? setChapters({...base,kind:entry.kind,name:entry.name,minutes:entry.minutes,media:'manga',entry},entry) :
    setSource({...base,kind:source.kind || id,name:source.name,minutes:source.minutes,episodes:read(id)},source)
  return prepareRatings(show,guides[(entry ?? source).slug],{episodes:ratings,arcs})
}
const custom = (name, list, total = 24) => prepareRatings(setSource({id:'s1',kind:'custom',name,episodes:numbers(1,total).map(n => ({n,title:'Folge '+n})),seen:seen(list),filmSeen:{},picks:{},design:[0,0,0]},{slug:'x',seasons:[total]}),undefined,{episodes:{}})
const total = id => series(id,[]).episodes.length
// Ratings that jump about, the same ones in every run
const opinions = (list, share = 3) => Object.fromEntries(list.filter(n => n%share===0).map(n => [n,[7.5,9.2,5.8,8.1,8.8,6.9,9.6,8][n*7%8]]))
const tune = song => song.notes.map(({n,pitch,at}) => [n,pitch,at])

test('every episode you have seen is one note of its song',() => {
  for (const id of names) for (const count of [1,2,3,5,9,40,total(id)]) {
    const list = numbers(1,Math.min(count,total(id))), song = compose(series(id,list,opinions(list)))
    assert.deepEqual(song.notes.map(({n}) => n),list,id)
    for (const [i,note] of song.notes.entries()) {
      assert.ok(Number.isInteger(note.pitch) && note.last>0 && note.force>0 && note.force<=1,`${id} ${note.n}`)
      assert.ok(note.time>(song.notes[i-1]?.time ?? 0),`${id} ${note.n} comes after the one before it`)
    }
    assert.ok(song.end>song.notes.at(-1).time)
    // Nobody wants to sit there for a quarter of an hour, not even with a thousand episodes.
    assert.ok(song.end<9*60,`${id} takes ${Math.round(song.end)} seconds`)
  }
})

test('a song stays the same until you watch or rate something',() => {
  const list = numbers(1,60)
  for (const id of names) assert.deepEqual(tune(compose(series(id,list,opinions(list)))),tune(compose(series(id,list,opinions(list)))))
  const before = compose(series('monster',list)), after = compose(series('monster',numbers(1,61)))
  // One more episode changes the end of the song and nothing before it.
  assert.deepEqual(tune(after).slice(0,50),tune(before).slice(0,50))
  assert.equal(after.notes.length,61)
})

test('an episode you skipped is missing, and an interrupted arc sounds twice',() => {
  const song = compose(series('naruto',[1,2,3,7,8,60,61]))
  assert.deepEqual(song.notes.map(({n}) => n),[1,2,3,7,8,60,61])
  const all = compose(series('onepiece',numbers(1,400))), told = all.sections.map(({arc}) => arc?.id)
  for (const [i,id] of told.entries()) assert.notEqual(id,told[i-1])
  assert.equal(all.sections.reduce((sum,{count}) => sum+count,0),400)
})

test('the better your rating, the higher the note',() => {
  const mean = list => list.reduce((a,b) => a+b,0)/list.length
  for (const id of names) {
    const list = numbers(1,Math.min(200,total(id))), ratings = opinions(list,1), {notes} = compose(series(id,list,ratings))
    const pitches = test => mean(notes.filter(({n}) => test(ratings[n])).map(({pitch}) => pitch))
    assert.ok(pitches(r => r>=9)>pitches(r => r<7)+1.5,id)
    for (const {n,star} of notes) if (ratings[n]>=9) assert.ok(star,`${id} ${n} is golden`)
  }
  // Your favourite arc is played by the whole band, the one you did not like by a few of them.
  const show = series('onepiece',numbers(1,130)), [,second,third,fourth] = show.arcs
  const {sections} = compose(series('onepiece',numbers(1,130),{},{[second.id]:9.8,[third.id]:5,[fourth.id]:7.5})), level = arc => sections.find(section => section.arc?.id===arc.id).level
  assert.equal(level(second),3)
  assert.equal(level(third),1)
})

test('a song stays open until the series is over',() => {
  for (const id of names) {
    const all = numbers(1,total(id)), open = compose(series(id,all.slice(0,-1))), full = compose(series(id,all)), {style} = open
    assert.equal(open.done,false,id)
    assert.equal(open.measures.at(-1).chord.name,chord(style.open).name,id)
    // A series that is still running has no last chord yet, even if you are up to date.
    const running = full.sections.some(({arc}) => arc?.ongoing)
    assert.equal(full.done,!running,id)
    assert.equal(full.measures.at(-1).chord.name,chord(running ? style.open : style.home).name,id)
  }
  assert.equal(compose(series('fmab',numbers(1,64))).done,true)
  assert.equal(compose(series('onepiece',numbers(1,total('onepiece')))).done,false)
})

test('the next episode answers the open chord',() => {
  for (const id of names) {
    const list = numbers(1,30), song = compose(series(id,list,opinions(list))), [weak,good,great] = [5,8,10].map(score => answer(song,score))
    assert.ok(weak.pitch<good.pitch && good.pitch<great.pitch,id)
    assert.deepEqual([weak,good,great].map(({star}) => star),[false,false,true])
    for (const {pitch,chord:{tones}} of [weak,good,great]) assert.ok(tones.includes(pitch%12),id)
  }
})

test('a series you add yourself gets a tune of its own, always the same one',() => {
  const added = ['Dandadan','Frieren','Vinland Saga','Mob Psycho 100','Haikyuu','Steins;Gate','Death Note','Jujutsu Kaisen','Chainsaw Man','Spy x Family','Berserk','Trigun']
  const songs = added.map(name => compose(custom(name,numbers(1,12))))
  for (const [i,song] of songs.entries()) {
    assert.equal(song.notes.length,12)
    assert.equal(song.style.kit,'evening')
    assert.deepEqual(tune(song),tune(compose(custom(added[i],numbers(1,12)))))
  }
  assert.ok(new Set(songs.map(song => JSON.stringify(tune(song)))).size>=8)
  // Without arcs a long series falls into verses by itself.
  const long = compose(custom('Detektiv Conan',numbers(1,300),300))
  assert.ok(long.sections.length>=9 && long.sections.every(({count}) => count<=32))
})

test('every band has its instruments',() => {
  for (const id of [...names,'custom']) {
    const list = numbers(1,id==='custom' ? 24 : Math.min(150,total(id)))
    const shows = id==='custom' ? ['Dandadan','Frieren','Berserk','Trigun','Haikyuu'].map(name => custom(name,list)) : [series(id,list,opinions(list)),series(id,numbers(1,total(id)))]
    for (const show of shows) {
      const song = compose(show), {style} = song, table = JSON.parse(readFileSync(`soundtrack/${style.kit}.json`)), events = perform(song)
      assert.ok(existsSync(`soundtrack/${style.kit}.mp3`))
      assert.deepEqual(Object.keys(mix[style.kit]).sort(),Object.keys(table).sort(),style.kit)
      events.push(...accompany(song,{...song.measures.at(-1),chord:answer(song,8).chord,level:3}))
      for (const [i,{voice,time,pitch,length,force}] of events.entries()) {
        assert.ok(table[voice],`${style.kit}: ${voice}`)
        assert.ok(time>=0 && length>=0 && force>0 && force<2.2,`${style.kit}: ${voice} ${i}`)
        // A recording that is stretched too far sounds like a toy.
        assert.ok(Math.abs(Math.log2(pick(table[voice],pitch).speed))*12<4.01,`${style.kit}: ${voice} ${pitch}`)
      }
    }
  }
  const kits = readdirSync('soundtrack').filter(name => name.endsWith('.mp3')).map(name => name.slice(0,-4))
  assert.deepEqual(kits.sort(),Object.keys(mix).sort())
})

// Playing along: every song that can be heard can also be played, on every level.
const playable = () => [...names,'custom'].flatMap(id => [1,3,8,25,60,400].flatMap(count => {
  const all = id==='custom' ? 60 : total(id), list = numbers(1,Math.min(count,all))
  return count>all*2 ? [] : [[`${id} ${list.length}`,compose(id==='custom' ? custom('Trigun',list,60) : series(id,list,opinions(list)))]]
}))

test('every song can be played along on three levels',() => {
  for (const [name,song] of playable()) {
    const charts = Object.keys(levels).map(level => chart(song,level)), counts = charts.map(({gems}) => gems.length), {notes} = song
    // A harder level never has less to do.
    assert.ok(counts[0]>0 && counts[0]<=counts[1] && counts[1]<=counts[2],`${name}: ${counts}`)
    if (notes.length>=8) assert.ok(counts[0]<counts[1],`${name}: ${counts}`)
    for (const {level,groups,gems,owner} of charts) {
      const where = `${name} ${level}`
      if (level==='hard') assert.equal(groups.length,notes.length,where)
      assert.equal(gems.length,groups.reduce((sum,group) => sum+group.gems.length,0),where)
      for (const [i,{note,time,star,gems:own}] of groups.entries()) {
        assert.deepEqual([time,star],[notes[note].time,notes[note].star],where)
        const next = groups[i+1]?.time ?? Infinity
        assert.ok(next-time>(level==='hard' ? .05 : .2),`${where}: ${i} leaves ${next-time} seconds`)
        // Two notes at once lie on two tracks, and before the next one you can let go of a long note.
        assert.equal(new Set(own.map(({lane}) => lane)).size,own.length,where)
        assert.ok(own.length===1 || level==='hard',where)
        for (const {lane,hold} of own) {
          assert.ok(lane>=0 && lane<lanes && Number.isInteger(lane),where)
          assert.ok(hold===0 || hold>=.5 && time+hold<next-.15,`${where}: ${i} is held too long`)
        }
      }
      // Every note of the tune belongs to the press before it.
      assert.equal(owner.length,notes.length)
      for (const [i,k] of owner.entries()) assert.equal(k,groups.findLastIndex(({note}) => note<=i),where)
    }
  }
})

test('the tracks follow the tune: up is right, down is left',() => {
  for (const [name,song] of playable().filter(([,{notes}]) => notes.length>=25)) for (const level of Object.keys(levels)) {
    const {groups} = chart(song,level), used = new Set()
    let good = 0, steps = 0
    for (const [i,{note,gems:[{lane}]}] of groups.entries()) {
      used.add(lane)
      const before = groups[i-1], step = before ? Math.sign(song.notes[note].pitch-song.notes[before.note].pitch) : 0
      if (!step) continue
      steps++
      if (Math.sign(lane-before.gems[0].lane)===step) good++
    }
    // Now and then a tune climbs further than there are tracks.
    assert.ok(good/steps>(steps<40 ? .7 : .85),`${name} ${level}: only ${good} of ${steps} steps`)
    assert.equal(used.size,lanes,`${name} ${level}`)
  }
})

test('you see every note coming, in every window',() => {
  for (const [name,song] of playable()) for (const [level,{ahead}] of Object.entries(levels)) {
    const last = [], gaps = [9]
    for (const {lane,time,hold} of chart(song,level).gems) {
      gaps.push(time-(last[lane] ?? -9))
      last[lane] = time+hold
    }
    const id = name.split(' ')[0], {kind} = sources[id] ?? books[id] ?? {kind:'custom'}
    for (const [banner] of banners[kind ?? id]) for (const [W,H] of [[1920,1080],[1440,900],[1194,834],[834,1194],[844,390],[390,844]]) {
      const view = layout(W,H,looks[banner],16/9,1), pace = speed(level,song.style.speed,view), where = `${name} ${level}, ${banner}, ${W}x${H}`
      assert.ok(view.near<view.front && view.front<view.far,where)
      // The far end of the tape lies in the dark.
      assert.ok((view.far*.85-view.front)/pace>ahead-.001,where)
      // One after the other on the same track, they do not lie on top of each other.
      assert.ok(Math.min(...gaps)*pace>.2,where)
    }
  }
})

test('you can begin with an arc',() => {
  const list = numbers(1,200), song = compose(series('onepiece',list,opinions(list)))
  for (const {time} of song.sections) {
    const {groups,owner} = chart(song,'medium',time), first = groups[0].note
    assert.ok(groups[0].time>=time-.02 && groups[0].time<time+2)
    // What lies before your first note plays by itself.
    assert.ok([...owner].every((k,i) => i<first ? k===-1 : k>=0))
  }
})

// Presses every note a little early or late. "hit" says which ones.
function play(song, level, late = () => 0, hit = () => true) {
  const map = chart(song,level), round = new Round(map), {gems} = map, lost = []
  const doing = gems.flatMap((gem,i) => hit(i) ? [[gem.time+late(i),'press',gem],[gem.time+late(i)+(gem.hold || .05)+.01,'release',gem]] : []).sort(([a],[b]) => a-b)
  for (const [time,what,{lane}] of doing) {
    lost.push(...round.pass(time))
    round[what](lane,time)
  }
  lost.push(...round.pass(song.end+5))
  return {round, gems, lost, ...round.result()}
}

test('a round counts what you hit',() => {
  for (const [name,song] of playable()) for (const level of Object.keys(levels)) {
    const best = play(song,level), {count} = best
    assert.deepEqual([best.share,best.stars,best.hits,best.exact,best.longest,best.lost.length],[1,5,count,count,count,0],`${name} ${level}`)
    const shaky = play(song,level,i => (i%2 ? 1 : -1)*(levels[level].window-.02))
    assert.equal(shaky.hits,count,`${name} ${level}`)
    assert.ok(shaky.exact===0 && shaky.points<best.points)
    const none = play(song,level,() => 0,() => false)
    assert.deepEqual([none.share,none.stars,none.points,none.lost.length],[0,0,0,count])
  }
  const list = numbers(1,60), song = compose(series('monster',list)), half = play(song,'medium',() => 0,i => i%2===0)
  assert.equal(half.longest,1)
  assert.equal(half.stars,1)
  assert.equal(half.hits+half.lost.length,half.count)
  // Ten in a row count twice, twenty three times, thirty four times.
  const {round,gems} = play(song,'hard')
  assert.equal(round.times,4)
  const fresh = new Round(chart(song,'hard'))
  for (const {lane,time} of fresh.chart.gems.slice(0,10)) fresh.press(lane,time)
  assert.equal(fresh.times,2)
  assert.ok(gems.every(({state}) => state==='hit'))
  // Pressing beside the notes ends the row. While there is nothing to play you may drum along.
  const {lane,time} = fresh.chart.gems[10]
  assert.equal(fresh.press((lane+1)%lanes,time).idle,false)
  assert.equal(fresh.times,1)
  assert.equal(new Round(chart(song,'hard')).press(0,-3).idle,true)
  // Drumming on everything all the time hits every note, but it is worth nothing.
  const wild = new Round(chart(song,'easy'))
  for (let time=0; time<song.end; time+=.1) {
    wild.pass(time)
    for (let lane=0; lane<lanes; lane++) {
      wild.press(lane,time)
      wild.release(lane,time+.05)
    }
  }
  const {hits,count,stars} = wild.result()
  assert.deepEqual([hits,stars],[count,0])
})

test('a long note counts as long as you hold it',() => {
  const list = numbers(1,60), song = compose(series('naruto',list,opinions(list))), map = chart(song,'easy'), long = map.gems.find(({hold}) => hold>.8)
  const hold = share => {
    const round = new Round(chart(song,'easy')), end = long.time+long.hold*share
    round.press(long.lane,long.time)
    round.pass(end)
    const early = round.release(long.lane,end)
    round.pass(long.time+long.hold+.1)
    return {early, points:round.points}
  }
  assert.ok(hold(.4).early)
  assert.equal(hold(1).early,null)
  assert.ok(hold(1).points>hold(.4).points+40)
})

test('the tune sounds as long as you hit it',() => {
  const list = numbers(1,40), song = compose(series('ippo',list)), events = perform(song).filter(({lead}) => lead), map = chart(song,'medium'), {groups,owner} = map
  const sounding = new Set(), clock = {currentTime:0}, band = {context:clock, hit(event, time) {
    const tone = {note:event.note,time}
    sounding.add(tone)
    return () => sounding.delete(tone)
  }}
  const voice = new Voice(map,{band}), heard = k => [...sounding].filter(({note}) => owner[note]===k).length, own = k => events.filter(({note}) => owner[note]===k).length
  // The band asks for its notes a little ahead, as player.js does.
  let next = 0
  const until = time => {
    clock.currentTime = time
    while (events[next]?.time<time+.4) voice.lead(events[next],events[next++].time)
  }
  // Without a single press the first note still begins, then it breaks off.
  until(groups[0].time)
  assert.equal(heard(0),own(0))
  const miss = k => {
    until(groups[k].time+.2)
    for (const gem of groups[k].gems) gem.state = 'missed'
    voice.lose(groups[k])
  }
  miss(0)
  miss(1)
  assert.equal(voice.flow,false)
  until(groups[3].time-.3)
  assert.equal(sounding.size,0)
  // You are a little late with the third one: it sounds at once, and the ones after it in time.
  const late = groups[2].time+.06
  until(late)
  voice.hit(groups[2])
  assert.ok([...sounding].filter(({note}) => note===groups[2].note).every(({time}) => time>=late && time<late+.02))
  until(groups[4].time+.1)
  for (const k of [3,4]) assert.equal(heard(k),own(k))
  for (const {note,time} of sounding) if (owner[note]>2) assert.ok(Math.abs(time-song.notes[note].time)<.02)
  // A long note that you let go breaks off.
  voice.hit(groups[3])
  voice.leave(groups[3])
  assert.equal(heard(3),0)
})

test('every series has a name for its song, every banner a horizon',() => {
  for (const name of Object.values(banners).flat().map(([name]) => name)) {
    const look = looks[name]
    assert.ok(look,name)
    for (const colour of ['night','note','star']) assert.match(look[colour],/^#[\da-f]{6}$/,`${name}: ${colour}`)
  }
  const show = kind => ({kind,seen:{1:1}})
  for (const english of [false,true]) {
    setEnglish(english)
    assert.equal(new Set(names.map(id => songName(show(id)))).size,names.length)
    for (const id of names) assert.notEqual(songName(show(id)),songName(show('custom')))
  }
  setEnglish(false)
  assert.equal(songName(show('onepiece')),'Seemannslied')
  // Nothing to hear before the first check mark
  assert.match(songButton({...show('monster'),seen:{}}),/ hidden>/)
  assert.doesNotMatch(songButton(show('monster')),/ hidden>/)
  assert.equal(styleOf(series('monster',[1])).kit,'monster')
})

test('the instruments come with their licence',() => {
  const text = readFileSync('soundtrack/licenses.txt','utf8')
  for (const part of ['MuseScore_General','Fluid','Frank Wen','Permission is hereby granted, free of charge']) assert.ok(text.includes(part),part)
})
