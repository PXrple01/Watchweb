// A marathon is five or more episodes in one go, a reading night ten or more chapters.
// Both are over after 45 quiet minutes, and they are counted apart from each other.
//
// Every episode that is checked off by itself leaves a note with the time of its check mark.
// Marking a whole range, loading a file and the sync leave none, so they cannot start a
// marathon. The notes stay on this device. Only the finished receipts travel with the sync.
import { isManga, runtime, tracker } from './tracker.js'
import { completed, validScore } from './ratings.js'

export const GOAL = 5, NIGHT = 10
export const PAUSE = 45*60*1000
const day = 24*60*60*1000

// A new session starts wherever 45 minutes went by without a check mark.
export function sessions(notes) {
  const groups = []
  for (const note of [...notes].sort((a,b) => a.time-b.time)) {
    if (!groups.length || note.time-groups.at(-1).at(-1).time >= PAUSE) groups.push([])
    groups.at(-1).push(note)
  }
  return groups
}

// The same is true for chapters. Five episodes in one minute were not watched, somebody is catching up on the list. An
// episode counts if there was time for at least a third of it, which leaves room for skipped
// openings and a higher speed. Time that was left over helps the next one, so two episodes
// can be checked off together after both of them.
export function watched(notes, seconds) {
  let spare = 0
  return notes.filter((note,i) => {
    if (!i) return true
    spare += note.time-notes[i-1].time
    const length = seconds(note)*1000
    if (spare < length/3) return false
    spare = Math.max(0,spare-length)
    return true
  })
}

// "running" is the session that can still grow, "ended" are the marathons that are over and
// "rest" are the notes to keep. A note belongs to one check mark: without the mark or with a
// new time it does not count, but it is back if you undo that.
export function review(notes, shows, now = Date.now(), goal = GOAL) {
  const find = id => shows.find(show => show.id===id && !show.removed)
  // After the clock was wrong for a while, notes can lie in the future. Forget them.
  const past = notes.filter(note => note.time < now+PAUSE)
  const groups = sessions(past.filter(({id,n,time}) => find(id)?.seen[n]===time && find(id).episodes[n-1]))
  const open = groups.length && now-groups.at(-1).at(-1).time < PAUSE ? groups.pop() : []
  const over = new Set(groups.flat())
  const real = list => watched(list,({id,n}) => runtime(find(id),find(id).episodes[n-1]))
  return {
    running:real(open), ends:open.length ? open.at(-1).time+PAUSE : 0,
    ended:groups.map(real).filter(list => list.length >= goal),
    rest:past.filter(note => open.includes(note) || (!over.has(note) && now-note.time < day))
  }
}

// What is printed on the receipt. It never changes afterwards, even if you rate later. For
// chapters it keeps the time of each check mark, because every one gets a stamp.
export function receipt(list, shows) {
  const parts = new Map()
  let seconds = 0
  for (const {id,n,time} of list) {
    const show = shows.find(show => show.id===id)
    if (!parts.has(id)) parts.set(id,{show,episodes:[],times:[]})
    parts.get(id).episodes.push(n)
    parts.get(id).times.push(time)
    seconds += runtime(show,show.episodes[n-1])
  }
  const [first] = list, {show} = parts.get(first.id)
  return {
    // The first mark was set after the first episode. The evening began one episode earlier.
    start:first.time-runtime(show,show.episodes[first.n-1])*1000, end:list.at(-1).time, seconds,
    shows:[...parts.values()].map(({show,episodes,times}) => {
      const {count,total,skipped} = tracker(show), {ratings} = show
      const finished = (show.arcs ?? []).filter(arc => !arc.extra && completed(show,arc) && arc.members.some(n => episodes.includes(n)))
      return {
        id:show.id, name:show.name, episodes, ...(isManga(show) && {times}),
        ratings:Object.fromEntries(episodes.filter(n => ratings.episodes[n]).map(n => [n,ratings.episodes[n]])),
        arcs:Object.fromEntries(finished.map(({id}) => [id,ratings.arcs[id] ?? null])),
        count, total:total-skipped
      }
    })
  }
}

// Receipts also come from files and other devices. Take only what can be printed.
const whole = n => Number.isSafeInteger(n) && n>0
const pick = (values, fits) => Object.fromEntries(Object.entries(values ?? {}).filter(([key,value]) => whole(Number(key)) && fits(value)))
export function cleanReceipts(data) {
  const result = {}
  for (const [id,bon] of Object.entries(data ?? {})) {
    if (!whole(Number(id)) || ![bon?.start,bon?.end].every(time => time>0 && time<864e13) || !(bon.seconds>0) || !Array.isArray(bon.shows)) continue
    const shows = bon.shows.filter(part => typeof part?.id==='string' && typeof part.name==='string' && whole(part.count) && whole(part.total) &&
      Array.isArray(part.episodes) && part.episodes.length && part.episodes.every(whole))
      .map(({id,name,episodes,times,ratings,arcs,count,total}) => ({id, name:name.slice(0,80), episodes,
        ...(Array.isArray(times) && times.length===episodes.length && times.every(time => time>0 && time<864e13) && {times}),
        ratings:pick(ratings,validScore), arcs:pick(arcs,score => score===null || validScore(score)), count, total}))
    if (shows.length) result[id] = {start:bon.start, end:bon.end, seconds:bon.seconds, shows}
  }
  return result
}

// Every step reads the storage again, because the page can be open in several tabs.
const notesKey = 'kassetto-marathon', receiptsKey = 'kassetto-receipts', nightsKey = 'kassetto-nights'
function read(key) { try { return JSON.parse(localStorage.getItem(key)) ?? {} } catch { return {} } }
function write(key, value) { try { localStorage.setItem(key,JSON.stringify(value)) } catch {} }

export const receipts = () => cleanReceipts(read(receiptsKey))
export const setReceipts = data => write(receiptsKey,cleanReceipts(data))
export const nights = () => cleanReceipts(read(nightsKey))
export const setNights = data => write(nightsKey,cleanReceipts(data))
function open() {
  const {notes,fresh} = read(notesKey)
  return {
    notes:Array.isArray(notes) ? notes.filter(note => typeof note?.id==='string' && whole(note.n) && note.time>0) : [],
    // Receipts that nobody has seen yet, because the page was closed when the marathon ended
    fresh:Array.isArray(fresh) ? fresh.map(String) : []
  }
}

export function note(id, n, time) {
  const {notes,fresh} = open()
  write(notesKey,{notes:[...notes,{id,n,time}],fresh})
}

// Writes the receipts of all evenings that are over. "count" is the number of episodes in
// the running marathon and "chapters" the one in the running reading night, "ends" the
// moment in which the next one will be over if nothing else happens and "finished" says
// whether there is a new receipt.
export function settle(shows, now = Date.now()) {
  const {notes,fresh} = open(), read = ({id}) => isManga(shows.find(show => show.id===id) ?? {})
  const all = [[notes.filter(note => !read(note)),GOAL,receipts,setReceipts],[notes.filter(read),NIGHT,nights,setNights]].map(([list,goal,old,set]) => {
    const {running,ends,ended,rest} = review(list,shows,now,goal)
    const added = ended.map(list => [String(list[0].time),receipt(list,shows)])
    if (added.length) set({...old(),...Object.fromEntries(added)})
    fresh.push(...added.map(([id]) => id))
    return {count:running.length>=goal ? running.length : 0, ends, rest, finished:added.length>0}
  })
  const rest = all.flatMap(one => one.rest), ends = all.map(one => one.ends).filter(Boolean)
  if (rest.length!==notes.length) write(notesKey,{notes:rest,fresh})
  return {count:all[0].count, chapters:all[1].count, ends:ends.length ? Math.min(...ends) : 0, finished:all.some(one => one.finished)}
}

// The newest receipt that still waits to be printed
export const unprinted = () => open().fresh.filter(id => receipts()[id] ?? nights()[id]).sort((a,b) => b-a)[0]
export const printed = () => write(notesKey,{...open(),fresh:[]})
