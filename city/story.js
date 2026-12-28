// The first gap is a hard cut. A later check mark must never unlock earlier scenes.
import { isManga, skipped, veiled } from './tracker.js'

export function reel(show, now = Date.now()) {
  const past = []
  let latest = 0, continueAt = null
  for (const ep of show.episodes) {
    if (skipped(show,ep)) continue
    const time = show.seen[ep.n]
    if (!time) {
      continueAt = ep
      break
    }
    if (veiled(show,ep)) continue
    past.push(ep)
    if (Number.isFinite(time) && time>latest && time<=now) latest = time
  }
  // Old backups sometimes store a flag instead of a date.
  const days = latest>=1e12 ? Math.floor((now-latest)/86400000) : 0
  const limit = days>=90 ? 15 : days>=30 ? 10 : days>=7 ? 5 : 3
  return {past,latest,days,limit,continueAt}
}

// Short breaks keep the last few scenes. Long breaks leave room for earlier turning points.
// Chapter keys are printed numbers, including chapter zero and decimal extras.
export function cut(show, history, book) {
  const {past,limit} = history
  const manga = isManga(show)
  const scenes = [], anchors = []
  let place
  for (const ep of past) {
    const key = ep.no ?? ep.n
    const lines = book?.events[key]
    if (book?.context[key]) place = {ep,details:book.context[key]}
    if (lines || !manga || !book) {
      scenes.push({ep,lines})
      if (book?.context[key] || ep.arc?.id===ep.n) anchors.push(scenes.length-1)
    }
  }
  const last = past.at(-1)
  // Manga scenes cover several chapters. The precise bookmark belongs on the final card.
  if (last && !scenes.length) scenes.push({ep:last})
  if (scenes.length<=limit) return {scenes,place}
  const picked = new Set()
  const keep = limit===3 ? 3 : limit===5 ? 4 : 5
  for (let i=1;i<=keep;i++) picked.add(scenes.length-i)
  const earlier = anchors.filter(i=>!picked.has(i))
  // Space the landmarks over the whole story and retain the current arc's start.
  const take = Math.min(earlier.length,limit-keep)
  for (let i=1;i<=take;i++) picked.add(earlier[Math.ceil(i*earlier.length/take)-1])
  for (let i=scenes.length-keep-1;picked.size<limit;i--) picked.add(i)
  return {scenes:scenes.filter((_,i)=>picked.has(i)),place}
}
