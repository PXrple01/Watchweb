import { skipped } from './tracker.js'

export function validScore(value) {
  return typeof value === 'number' && value >= 1 && value <= 10 && Number.isInteger(value*10)
}

// The same absolute episode numbers drive the guide, history and ratings.
// Ranges can be interrupted by a side story with its own rating.
function numbers(ranges) {
  if (!ranges) return []
  return ranges.split(',').flatMap(range => {
    const [start, end = start] = range.split('-').map(Number)
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || start > end) {
      throw new Error('Ungültiger Folgenbereich ' + range)
    }
    return Array.from({length:end-start+1}, (_,i) => start+i)
  })
}

// The chapters of a manga count by their own numbers, "39-86" includes 58.5. An open range
// such as "303-" goes to the newest chapter.
function chapters(episodes, range) {
  const [start,end] = range.split('-').map(Number), last = range.endsWith('-') ? Infinity : (end ?? start)+1
  return episodes.filter(({n,no = n}) => no>=start && no<last).map(ep => ep.n)
}
// Without a known list of arcs, a manga is divided into stages of the same length.
function stages(episodes, size) {
  const stage = ({n,no = n}) => Math.max(0,Math.ceil(no/size)-1), last = episodes.at(-1)
  return Array.from({length:stage(last)+1},(_,i) => ({name:'Etappe '+(i+1), en:'Stage '+(i+1),
    chapters:`${i ? i*size+1 : episodes[0].no ?? 1}-${(i+1)*size}`, ongoing:i===stage(last) && (last.no ?? last.n)<(i+1)*size}))
}

export function prepareRatings(show, guide, saved = {}) {
  const {episodes} = show
  for (const tag of ['filler','mixed']) {
    for (const n of numbers(guide?.[tag])) {
      if (episodes[n-1]) episodes[n-1].tag = tag
    }
  }
  show.filmSeen ??= {}
  show.picks ??= {}
  show.films = (guide?.films ?? []).filter(f=>episodes[f.after-1]).map(film=>({
    ...film, url:film.link || 'https://aniworld.to/anime/'+show.source.slug+'/staffel-0/episode-'+film.id
  }))
  // Where the story goes on after the last episode, see onward.js
  show.onward = guide?.manga
  show.arcs = []
  show.staged = !!guide?.stages
  for (const entry of guide?.stages ? stages(episodes,guide.stages) : guide?.arcs ?? []) {
    const members = entry.chapters ? chapters(episodes,entry.chapters) : numbers(entry.episodes)
    if (!members.length || members.some(n => !episodes[n-1])) continue
    const number = n => episodes[n-1].no ?? n
    const arc = {
      id:members[0], name:entry.name, en:entry.en, filler:members.every(n=>episodes[n-1].tag==='filler'),
      ongoing:!!entry.ongoing, members, first:number(members[0]),
      range:entry.chapters ? number(members[0])+'–'+number(members.at(-1)) : entry.episodes.replaceAll('-', '–').replaceAll(',', ', ')
    }
    // Side stories that only the anime tells. They need no rating. A few of them share
    // an episode with the main story, so the guide has to name those.
    arc.extra = arc.filler || !!entry.extra
    show.arcs.push(arc)
    for (const n of members) episodes[n-1].arc = arc
  }
  // Old saves only contain progress. Don't derive a score from a checkmark.
  show.ratings = {episodes:{}, arcs:{}}
  for (const [group,keys] of [['episodes',episodes.map(e=>e.n)],['arcs',show.arcs.map(a=>a.id)]]) {
    for (const key of keys) {
      const score = saved?.[group]?.[key]
      if (validScore(score)) show.ratings[group][key] = score
    }
  }
  return show
}

export const storyArcs = show => show.arcs.filter(arc => !arc.extra)

export function completed(show, arc) {
  if (arc.ongoing) return false
  return arc.members.every(n=>show.seen[n] || (!arc.filler && skipped(show,show.episodes[n-1])))
}

export function skippedArc(show, arc) {
  return arc.filler && arc.members.some(n=>skipped(show,show.episodes[n-1]))
}

export function rate(show, group, id, score) {
  if (group === 'arcs') {
    const arc = show.arcs.find(a => a.id === id)
    if (!arc || arc.extra || !completed(show,arc)) return false
  } else if (group !== 'episodes' || !show.episodes[id-1] || skipped(show,show.episodes[id-1])) return false
  if (score === null) delete show.ratings[group][id]
  else if (validScore(score)) show.ratings[group][id] = score
  else return false
  return true
}

export function stats(show) {
  const episodes = Object.entries(show.ratings.episodes).filter(([id])=>!skipped(show,show.episodes[id-1])).map(([id,score]) =>
    ({score, id:Number(id), name:show.episodes[id-1].title, group:'episodes'}))
  // Keep the rating if progress is undone, but omit it until this arc is complete again.
  const arcs = storyArcs(show).filter(a => show.ratings.arcs[a.id] && completed(show,a))
    .map(a => ({score:show.ratings.arcs[a.id], id:a.id, name:a.name, group:'arcs'}))
  function summarize(items) {
    const counts = Array(10).fill(0)
    let sum = 0
    for (const {score} of items) {
      counts[Math.round(score)-1]++
      sum += Math.round(score*10)
    }
    items.sort((a,b)=>b.score-a.score || a.id-b.id)
    return {items, counts, average:items.length ? sum / (10*items.length) : null}
  }
  return {all:summarize([...episodes,...arcs]), episodes:summarize(episodes), arcs:summarize(arcs)}
}

// A confirmed choice survives subsequent score changes. Inactive items cannot win.
export function highlight(show, group, summary) {
  const rows = summary[group].items
  const selected = rows.find(row=>row.id === show.picks[group])
  return {row:selected || rows[0], confirmed:!!selected}
}
