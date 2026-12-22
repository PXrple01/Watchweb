export function skipped(show, ep) {
  return !!show.skipFiller && ep.tag === 'filler' && !show.seen[ep.n]
}

export function watchTime(show) {
  let watched = 0, remaining = 0, films = 0
  for (const ep of show.episodes) {
    const duration = ep.seconds || (show.minutes || 24)*60
    if (show.seen[ep.n]) watched += duration
    else if (!skipped(show,ep)) remaining += duration
  }
  for (const film of show.films ?? []) {
    if (show.filmSeen[film.id]) {
      watched += film.minutes*60
      films++
    } else remaining += film.minutes*60
  }
  return {watched,remaining,films}
}

export function tracker(series) {
  const count = Object.keys(series.seen).length
  const queue = series.skipFiller ? series.episodes.filter(ep=>!skipped(series,ep)) : series.episodes
  const next = queue.find(ep=>!series.seen[ep.n])?.n
  return {
    count, total:series.episodes.length, skipped:series.episodes.length-queue.length,
    next:next ?? queue.at(-1)?.n ?? series.episodes.length,
    status: !next ? 'done' : count ? 'watching' : 'planned'
  }
}

export function markThrough(series, n) {
  const previous = series.seen
  series.seen = {}
  const now = Date.now()
  for (let i = 1; i <= n; i++) {
    if (previous[i] || !skipped(series,series.episodes[i-1])) series.seen[i] = previous[i] || now
  }
}

export function historyRows(series) {
  return series.flatMap(show => Object.entries(show.seen).map(([number, time]) =>
    ({show, episode: show.episodes[number - 1], time})
  )).sort((a,b) => b.time - a.time || b.episode.n - a.episode.n)
}

// Watching days for the calendar. "Mark everything up to 80" gives many episodes
// the same timestamp. That is bookkeeping, not eighty episodes in one evening.
export function activity(series, now = Date.now(), weeks = 18) {
  const day = value => { const d = new Date(value); d.setHours(12,0,0,0); return d }
  const back = (date,n) => { const d = new Date(date); d.setDate(d.getDate()-n); return d }
  const counts = new Map()
  for (const show of series) {
    const times = [...Object.values(show.seen),...Object.values(show.filmSeen ?? {})]
    const same = new Map()
    for (const time of times) same.set(time,(same.get(time) ?? 0)+1)
    for (const time of times) {
      if (same.get(time)>1) continue
      const key = day(time).getTime()
      counts.set(key,(counts.get(key) ?? 0)+1)
    }
  }
  const at = date => counts.get(date.getTime()) ?? 0
  const today = day(now)
  let streak = 0
  // Today still has time. An empty today does not end the streak.
  for (let d = at(today) ? today : back(today,1); at(d); d = back(d,1)) streak++
  const weekday = (today.getDay()+6)%7
  const days = Array.from({length:(weeks-1)*7+weekday+1},(_,i,all) => {
    const date = back(today,(weeks-1)*7+weekday-i)
    return {date,count:at(date)}
  })
  return {days, streak, week:days.slice(-weekday-1).reduce((sum,d)=>sum+d.count,0)}
}

// Series in progress, the most recently watched one first.
export function unfinished(series) {
  const last = show => Math.max(...Object.values(show.seen))
  return series.filter(show=>tracker(show).status==='watching').sort((a,b)=>last(b)-last(a))
}

// AniWorld numbers episodes within each season. Watch history uses global numbers.
export function setSource(show, {slug, seasons}) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
      !seasons.every(n => Number.isSafeInteger(n) && n > 0) ||
      seasons.reduce((sum,n) => sum+n,0) !== show.episodes.length) {
    throw new Error('Ungültige Serienadresse oder Staffelaufteilung')
  }
  show.source = {slug, seasons}
  let index = 0
  seasons.forEach((length, i) => {
    for (let number=1; number<=length; number++) {
      const ep = show.episodes[index++]
      ep.season = i+1
      ep.number = number
      ep.url = `https://aniworld.to/anime/${slug}/staffel-${ep.season}/episode-${number}`
    }
  })
  return show
}

export function slugFor(title) {
  return title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
    .replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'serie'
}

export function parseSource(value, counts) {
  const match = /^https:\/\/aniworld\.to\/anime\/(?:stream\/)?([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/staffel-\d+(?:\/episode-\d+)?)?\/?(?:[?#].*)?$/i.exec(value.trim())
  const seasons = counts.trim().split(/\s*[,;+]\s*|\s+/).map(Number)
  if (!match || seasons.some(n => !Number.isSafeInteger(n) || n < 1) ||
      seasons.reduce((sum,n) => sum+n,0) > 9999) return null
  return {slug:match[1].toLowerCase(), seasons}
}

// A special such as "Episode 12.5" must never overwrite a regular episode.
export function addProviderStills(episodes, rows) {
  for (const {title, thumbnail, site} of rows ?? []) {
    const n = /^Episode (\d+)(?:\s|$)/i.exec(title)?.[1]
    const episode = episodes[Number(n) - 1]
    if (!episode || !site || !thumbnail?.startsWith('https://')) continue
    const saved = episode.stills ?? []
    episode.stills = [thumbnail, ...saved.filter(src => src !== thumbnail)]
  }
}
