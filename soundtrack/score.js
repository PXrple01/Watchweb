// Turns the progress of a series into a song. Every episode you have seen is one note, your
// rating bends it up or down, and every arc is a verse. The song stops where you stopped: on a
// chord that wants to go on.
//
// This file only writes the notes down. The tunes and the bands are in styles.js, the sound is
// made in band.js. The song of a whole year is put together in year.js.
import { tracker } from '../tracker.js'
import { styleOf } from './styles.js'
import { dice } from './dice.js'

const letters = {C:0,D:2,E:4,F:5,G:7,A:9,B:11}
const qualities = {'':[0,4,7],m:[0,3,7],7:[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],sus4:[0,5,7],sus2:[0,2,7],dim:[0,3,6],
  '7sus4':[0,5,7,10],maj9:[0,4,7,11,14],m9:[0,3,7,10,14],add9:[0,4,7,14]}
const pitchClass = name => (letters[name[0]]+(name[1]==='#' ? 1 : name[1]==='b' ? 11 : 0))%12

const known = new Map()
export function chord(name) {
  if (!known.has(name)) {
    const [,root,quality,bass] = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(name), base = pitchClass(root)
    known.set(name,{name, root:base, bass:bass ? pitchClass(bass) : base, tones:qualities[quality].map(step => (base+step)%12)})
  }
  return known.get(name)
}

const scales = {major:[0,2,4,5,7,9,11], minor:[0,2,3,5,7,8,10], dorian:[0,2,3,5,7,9,10]}

// What a step between two notes costs, in bits: learned from eleven thousand old folk songs.
// Small steps are cheap, the tritone and the sevenths are nearly never sung.
const steps = [2.7,3.9,2.5,3.8,4.7,4.9,10,6.2,7.7,7.8,8.4,12,8]
const stepCost = (from, to) => steps[Math.min(12,Math.abs(to-from))]+(Math.abs(to-from)>12 ? 6 : 0)

// Ratings are clustered, most people give between 7 and 9. That is why the place within your own
// ratings counts more than the number itself.
function heights(ratings) {
  const scores = ratings.filter(Boolean).sort((a,b) => a-b)
  return score => {
    if (!score) return null
    if (scores.length<4) return (score-1)/9
    const below = scores.findIndex(other => other>=score), through = scores.findLastIndex(other => other<=score)
    return .75*((below+through)/2/(scores.length-1))+.25*(score-1)/9
  }
}
// What a song has to know about an episode. "scoreOf" finds your rating of it.
export function noting(episodes, ratings, scoreOf) {
  const height = heights(ratings)
  return episodes.map(ep => {
    const score = scoreOf(ep), high = height(score)
    return {n:ep.n, height:high, star:score>=9 || (high!==null && high>.94), soft:ep.tag==='filler'}
  })
}

// How strongly a verse is played, 1 to 3. Your ratings decide: the arcs you liked best always get
// the whole band. Without ratings the song swells and calms down again by itself.
function strengths(show, verses) {
  const value = verses.map(({arc, list}) => {
    const own = arc && show.ratings.arcs[arc.id], scores = list.map(({height}) => height).filter(score => score!==null)
    return own ? (own-1)/9*.6+.4 : scores.length>=2 ? scores.reduce((a,b) => a+b,0)/scores.length : null
  })
  const sorted = value.filter(v => v!==null).sort((a,b) => a-b), best = sorted.at(-1), wave = [1,2,3,2,1,3,2,3]
  return verses.map((verse,i) => {
    if (value[i]===null || sorted.length<3 || sorted[0]===best) return wave[i%wave.length]
    if (value[i]===best) return 3
    // Every other song begins with a few of them. Arcs with the same rating share their place.
    const place = i ? (sorted.indexOf(value[i])+sorted.lastIndexOf(value[i]))/2/(sorted.length-1) : 0
    return place>.66 ? 3 : place>.3 ? 2 : 1
  })
}

// Spreads the episodes of a verse over bars. A leftover note joins the bar before it.
function bars(count, plan) {
  const list = []
  for (let i=0; count>0; i++) {
    const next = Math.min(count,plan[i%plan.length])
    list.push(next)
    count -= next
  }
  if (list.length>1 && list.at(-1)===1 && list.at(-2)<Math.max(...plan)) {
    list.pop()
    list[list.length-1]++
  }
  return list
}

// A bar of a tune is written as "tick/step tick/step …", the most important note first. Few
// episodes keep the bones of the tune, many bring in its runs and turns.
const readBar = text => text.split(' ').map(word => {
  const [at,step] = word.split('/').map(Number)
  return {at,step}
})

// Finds the most singable line through all wishes: near the wanted height, chord tones where the
// weight is, small steps, no note stuck in place. (A shortest path, note by note.)
function sing(wishes, poolOf) {
  let costs = null
  const trail = []
  wishes.forEach((wish,i) => {
    const pool = poolOf(wish.chord), earlier = i ? poolOf(wishes[i-1].chord) : null
    const now = new Float64Array(pool.length).fill(Infinity), from = new Int16Array(pool.length)
    pool.forEach((pitch,p) => {
      const inside = wish.chord.tones.includes(pitch%12), clash = wish.chord.tones.some(tone => (pitch-tone+120)%12===1)
      let own = Math.abs(p-wish.height)**1.3*wish.pull
      if (!inside && Math.abs(p-wish.height)>=.01) own += wish.weight*(clash ? 10 : 6)+(wish.long ? 6 : 0)+(clash ? 2 : .5)
      if (!costs) {
        now[p] = own
        return
      }
      earlier.forEach((before,b) => {
        // Repeated notes and jumps are allowed, but they have to be worth it.
        const move = stepCost(before,pitch)+(p===b ? (trail[i-1]?.[b]===b && i>1 ? 3.8 : .8) : Math.abs(p-b)>=4 ? 1.2 : 0), total = costs[b]+own+move*1.15
        if (total<now[p]) {
          now[p] = total
          from[p] = b
        }
      })
    })
    costs = now
    trail.push(from)
  })
  const line = []
  let p = costs.indexOf(Math.min(...costs))
  for (let i=wishes.length-1; i>=0; i--) {
    line[i] = p
    p = trail[i][p]
  }
  return line
}

const orders = {1:['A','C'], 2:['A','B'], 3:['B','A']}, breath = {1:[1,1,2], 2:[2,2,1], 3:[3,3,2]}

export function compose(show) {
  const style = styleOf(show), seen = show.episodes.filter(ep => show.seen[ep.n]), scoreOf = ({n}) => show.ratings.episodes[n]
  // As long as a series is running, its last chord stays open, even if you are up to date.
  const done = tracker(show).status==='done' && !show.arcs.some(arc => arc.ongoing)
  // Verses in the order in which they were told. An arc that is interrupted sounds twice.
  const verses = []
  for (const [i,note] of noting(seen,seen.map(scoreOf),scoreOf).entries()) {
    const arc = seen[i].arc ?? null, last = verses.at(-1)
    if (last && last.arc===arc && (arc || last.list.length<32)) last.list.push(note)
    else verses.push({arc,list:[note]})
  }
  for (const [i,level] of strengths(show,verses).entries()) Object.assign(verses[i],{level, counts:bars(verses[i].list.length,style.plan[level])})
  return write({id:show.id, style, verses, done})
}

// Writes the verses down. Each of them knows its episodes, how loud it is and how many episodes
// go into each of its bars. "order" and "levels" are for somebody who wants to say which parts of
// the tune come one after the other, and how loud each of them is.
export function write({id, style, verses, done, intro = style.intro}) {
  const {bar:length, beat, parts, root, reach} = style, roll = dice(id)
  const notes = [], measures = [], wishes = [], sections = []
  for (let i=0; i<intro; i++) measures.push({at:i*length, chord:chord(parts.A.chords.split(' ')[0]), level:0, verse:-1, slot:i, intro:true, lead:i===intro-1})

  let time = intro*length, name = '', chords = [], slot = 0, partVerse = -1
  verses.forEach((verse,v) => {
    const {counts, level:loud} = verse, final = v===verses.length-1
    let index = 0, phrase = 0
    sections.push({at:time, arc:verse.arc, level:loud, from:verse.list[0].n, count:verse.list.length})
    counts.forEach((count,b) => {
      // Parts only change where a phrase of four bars is over, however short an arc is.
      if (slot>=chords.length || (slot%4===0 && partVerse!==v)) {
        if (partVerse===v) phrase++
        name = verse.order?.[phrase] ?? orders[loud].find(other => other!==name && parts[other]) ?? 'A'
        chords = parts[name].chords.split(' ')
        slot = 0
        partVerse = v
      }
      const last = final && b===counts.length-1, before = final && b===counts.length-2
      const harmony = chord(last && time>intro*length ? (done ? style.home : style.open) : before && done ? style.turn : chords[slot])
      const level = verse.levels?.[phrase] ?? breath[loud][phrase%3]
      measures.push({at:time, chord:harmony, level, verse:v, slot, part:name, count, fresh:b===0, fill:slot%4===3 || last, last})
      const tune = readBar(parts[name].tune[slot]).slice(0,count).sort((a,b) => a.at-b.at)
      if (tune.length<count) throw new Error(`${id}: ${name}${slot} has only ${tune.length} notes, ${count} wanted`)
      tune.forEach(({at,step},i) => {
        const {n,height,star,soft} = verse.list[index++], until = i<count-1 ? tune[i+1].at : length
        notes.push({n, at:time+at, length:until-at, height, star, soft, verse:v, bar:measures.length-1})
        // A little variation when a tune returns, more of it the more you have rated.
        const drift = phrase || v>8 ? (roll()<.12 ? (roll()<.5 ? -1 : 1) : 0) : 0
        wishes.push({chord:harmony, long:until-at>=beat*1.4, weight:at===0 ? 1 : at%beat===0 ? .7 : .25,
          height:step-reach[0]+drift, bend:height===null ? null : (height-.42)*6.4, star})
      })
      time += length
      slot++
    })
  })
  measures.forEach((bar,i) => Object.assign(bar,{next:measures[i+1]?.level ?? 0, before:measures[i-1]?.level ?? 0, length, beat}))

  // The pitches the voice may use. Around a foreign chord a note of the scale moves over to its
  // tone: in A minor, E7 turns G into G sharp.
  const scale = scales[style.scale], pool = []
  for (let step=reach[0]; step<=reach[1]; step++) pool.push(root+Math.floor(step/scale.length)*12+scale[(step%scale.length+scale.length)%scale.length])
  const curved = new Map(), poolOf = harmony => {
    if (!curved.has(harmony.name)) curved.set(harmony.name,pool.map(pitch => harmony.tones.includes(pitch%12) ? pitch :
      [1,-1].map(bend => pitch+bend).find(other => harmony.tones.includes(other%12) && !scale.includes((other-root+120)%12)) ?? pitch))
    return curved.get(harmony.name)
  }
  // A rating never lifts a note alone, its neighbours come along a little. That is what makes a
  // line out of single notes.
  const bends = wishes.map(({bend},i) => {
    let sum = 0, weight = 0
    for (const [way,share] of [[-2,.25],[-1,.6],[1,.6],[2,.25]]) {
      const other = wishes[i+way]?.bend ?? null
      if (other===null) continue
      sum += other*share
      weight += share
    }
    const around = weight ? sum/weight : 0
    return bend===null ? around*.55*Math.min(1,weight) : bend*.68+around*.32
  })
  wishes.forEach((wish,i) => {
    wish.height += bends[i]+(wish.star ? 1 : 0)
    wish.pull = wish.star ? 1.9 : wish.bend===null ? 2.2 : 1.35
  })
  const line = notes.length ? sing(wishes,poolOf) : []
  line.forEach((p,i) => {
    const note = notes[i]
    note.pitch = poolOf(wishes[i].chord)[p]
    note.force = Math.min(1,.74+(note.height===null ? 0 : (note.height-.5)*.3)+wishes[i].weight*.1-(note.soft ? .2 : 0)+(roll()-.5)*.07)
  })

  // Where every tick lies in seconds. Most bands keep their time, a music box runs down.
  const second = 60/style.bpm/12
  let clock = .35
  for (const bar of measures) {
    bar.time = clock
    bar.pace = second*(style.pace?.(bar) ?? 1)
    clock += length*bar.pace
  }
  const end = {at:time, time:clock, pace:measures.at(-1).pace}
  const when = at => {
    const bar = at>=time ? end : measures[Math.floor(at/length)]
    return bar.time+(at-bar.at)*bar.pace
  }
  for (const note of notes) {
    note.time = when(note.at)
    note.last = when(note.at+note.length)-note.time
  }
  for (const section of sections) section.time = when(section.at)
  return {id, style, notes, measures, sections, done, when, end:clock}
}

// How many notes a bar of a tune has at most
export const room = ({parts}, name, slot) => parts[name].tune[slot].split(' ').length

// What the next episode would bring. It answers the open chord, and a good rating lies high in
// the voice, a weak one low.
export function answer({style, notes}, score) {
  const harmony = chord(style.home), pitches = notes.map(({pitch}) => pitch), low = Math.min(...pitches), high = Math.max(low+7,...pitches)
  const want = Math.round(low+(high-low)*(score>=9.5 ? 1 : score>=7 ? .55 : .1))
  const pitch = Array.from({length:12},(_,away) => [want-away,want+away]).flat().find(pitch => harmony.tones.includes(pitch%12))
  return {chord:harmony, pitch, star:score>=9}
}
