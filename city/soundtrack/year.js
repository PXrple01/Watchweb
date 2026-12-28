// The song of a year. Your titles play one after the other, the one with the most hours at the
// end. Every title brings its own band and the verse of the arc you liked best, and every note is
// an episode of this year. What it is made of comes from rewind/facts.js, and the tape it lies on
// from the edition of the recap, see rewind/tape.js.
import { styleOf } from './styles.js'
import { noting, room, write } from './score.js'
import { perform } from './band.js'

const sum = list => list.reduce((a,b) => a+b,0)
const mean = list => sum(list)/list.length

// Which parts of its tune a title plays, phrase after phrase. The refrain always comes last.
const orders = ['B','AB','ACB','ABCB','ABCAB','ABCACB']
const seconds = ({bar, bpm}) => bar*60/bpm/12

// The arc of a title that you liked best this year: what you gave it, otherwise what you gave its
// episodes on average. Without any ratings the longest one tells the most. An arc that has only
// just begun is no verse yet.
function favourite({episodes, arcs}) {
  const lists = arcs.map((_,i) => episodes.filter(({arc}) => arc===i)), long = Math.min(8,Math.max(...lists.map(list => list.length)))
  const all = lists.map((list,i) => {
    const scores = list.map(({score}) => score).filter(Boolean)
    return {arc:arcs[i], list, value:arcs[i].score ?? (scores.length>1 ? mean(scores) : 0)}
  }).filter(({list}) => list.length>=long).sort((a,b) => b.value-a.value || b.list.length-a.list.length)
  return all[0] ?? {arc:null, list:episodes, value:0}
}
// A short arc gets some of its neighbours, so there is enough for a tune. Other episodes may also
// lie in the middle of an arc.
function widen(list, all, wanted) {
  let from = all.indexOf(list[0]), to = all.indexOf(list.at(-1))+1
  while (to-from<wanted && (from || to<all.length)) {
    if (to<all.length) to++
    if (from && to-from<wanted) from--
  }
  return all.slice(from,to)
}
// Of a long arc you hear the stretch with your best ratings, or else its end.
function peak(list, size) {
  const scores = list.map(({score}) => score).filter(Boolean), usual = scores.length ? mean(scores) : 0, worth = list.map(({score}) => score ? score-usual : 0)
  let best = list.length-size, most = -Infinity
  for (let from=list.length-size; from>=0; from--) {
    const value = sum(worth.slice(from,from+size))
    if (value>most+1e-9) {
      most = value
      best = from
    }
  }
  return list.slice(best,best+size)
}

// The verse of one title, about as long as wanted. It has as many bars as its episodes can fill,
// and whenever possible the tune comes to its end.
function verseOf(title, style, long, loud) {
  const {arc,list} = favourite(title), all = title.episodes, phrase = style.parts.B.chords.split(' ').length, far = bars => Math.abs(Math.log(bars*seconds(style)/long))
  const bars = [4,...orders.map((_,i) => (i+1)*phrase)].filter(bars => bars<=32 && all.length>=bars*(bars>4 ? 2.6 : 2)).sort((a,b) => far(a)-far(b))[0] ?? (all.length>3 ? 2 : 1)
  const wide = widen(list,all,bars*4), have = wide.length, order = [...orders[Math.ceil(bars/phrase)-1]], levels = order.map((_,i) => i===order.length-1 ? loud : Math.max(1,loud-1))
  // How many notes every bar would like to have. In the last one the tune comes to rest.
  const wishes = Array.from({length:bars},(_,b) => {
    const at = Math.floor(b/phrase), slot = b%phrase
    return Math.min(style.plan[levels[at]][slot%4],room(style,order[at],slot),b===bars-1 && bars>1 ? 3 : Infinity)
  })
  const most = sum(wishes), episodes = have>most ? peak(wide,most) : wide
  // Fewer episodes spread over the bars in the same way.
  let wish = 0, given = 0
  const counts = have>=most ? wishes : wishes.map(count => {
    const before = given
    wish += count
    given = Math.round(wish*have/most)
    return given-before
  })
  return {arc, list:noting(episodes,title.scores,({score}) => score), level:loud, counts, order, levels}
}

// Writes the song down. The answer is a song like that of a series, see score.js, only that every
// bar and every section also knows the title it belongs to. "events" is what the bands play.
export function composeYear({year, song:titles}) {
  const styles = titles.map(styleOf), values = titles.map(title => favourite(title).value), middle = [...values].sort((a,b) => a-b)[titles.length>>1]
  // A minute and a half is long enough for a year, and the last title is the finale.
  const long = Math.max(17,Math.min(46,92/titles.length))
  const parts = titles.map((title,i) => {
    const style = styles[i], last = i===titles.length-1
    return write({id:title.id+' '+year, style, done:true, intro:i ? Math.max(1,Math.round(2.2/seconds(style))) : style.intro,
      verses:[verseOf(title,style,last && i ? long*1.5 : long,last || (values[i] ? values[i]>=middle : i%2===0) ? 3 : 2)]})
  })
  const notes = [], measures = [], sections = [], events = []
  let clock = 0
  for (const [i,part] of parts.entries()) {
    // The next band begins in the moment in which the last bar of the one before it is over.
    const shift = i ? clock-part.measures[0].time : 0, [bar,first] = [measures.length,notes.length], {arc,level} = part.sections[0]
    sections.push({title:titles[i], arc, level, part:i, time:part.measures[0].time+shift, count:part.notes.length})
    measures.push(...part.measures.map(measure => ({...measure, time:measure.time+shift, part:i, style:part.style})))
    notes.push(...part.notes.map(note => ({...note, time:note.time+shift, bar:note.bar+bar, verse:i, part:i})))
    events.push(...perform(part).map(event => ({...event, time:event.time+shift, part:i, ...(event.lead && {note:event.note+first})})))
    clock = part.end+shift
  }
  // The tape runs at one speed for everybody.
  const style = {...styles.at(-1), speed:2}
  return {id:'year '+year, style, styles, notes, measures, sections, done:true, end:clock, events:events.sort((a,b) => a.time-b.time)}
}
