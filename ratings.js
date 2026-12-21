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

export function prepareRatings(show, guide, saved = {}) {
  const {episodes} = show
  for (const tag of ['filler','mixed']) {
    for (const n of numbers(guide?.[tag])) {
      if (episodes[n-1]) episodes[n-1].tag = tag
    }
  }
  show.arcs = []
  for (const entry of guide?.arcs ?? []) {
    const members = numbers(entry.episodes)
    if (members.some(n => !episodes[n-1])) continue
    const arc = {
      id:members[0], name:entry.name, ongoing:!!entry.ongoing, members,
      range:entry.episodes.replaceAll('-', '–').replaceAll(',', ', ')
    }
    show.arcs.push(arc)
    for (const n of members) episodes[n-1].arc = arc
  }
  // Old saves only contain progress. Don't derive a score from a checkmark.
  show.ratings = {episodes:{}, arcs:{}}
  for (const [group,keys] of [['episodes',episodes.map(e=>e.n)],['arcs',show.arcs.map(a=>a.id)]]) {
    for (const key of keys) {
      const score = saved?.[group]?.[key]
      if (Number.isInteger(score) && score >= 1 && score <= 10) show.ratings[group][key] = score
    }
  }
  return show
}

export function completed(show, arc) {
  return !arc.ongoing && arc.members.every(n => show.seen[n])
}

export function rate(show, group, id, score) {
  if (group === 'arcs') {
    const arc = show.arcs.find(a => a.id === id)
    if (!arc || !completed(show,arc)) return false
  } else if (group !== 'episodes' || !show.episodes[id-1]) return false
  if (score === null) delete show.ratings[group][id]
  else if (Number.isInteger(score) && score >= 1 && score <= 10) show.ratings[group][id] = score
  else return false
  return true
}

export function stats(show) {
  const episodes = Object.entries(show.ratings.episodes).map(([id,score]) =>
    ({score, id:Number(id), name:show.episodes[id-1].title, group:'episodes'}))
  // Keep the rating if progress is undone, but omit it until this arc is complete again.
  const arcs = show.arcs.filter(a => show.ratings.arcs[a.id] && completed(show,a))
    .map(a => ({score:show.ratings.arcs[a.id], id:a.id, name:a.name, group:'arcs'}))
  function summarize(items) {
    const counts = Array(10).fill(0)
    let sum = 0
    for (const {score} of items) {
      counts[score-1]++
      sum += score
    }
    return {items, counts, average:items.length ? sum / items.length : null}
  }
  return {all:summarize([...episodes,...arcs]), episodes:summarize(episodes), arcs:summarize(arcs)}
}
