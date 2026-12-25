export function skipped(show, ep) {
  return !!show.skipFiller && ep.tag === 'filler' && !show.seen[ep.n]
}

// Filler episodes can also leave the list, watched or not.
export const veiled = (show, ep) => !!show.skipFiller && !!show.hideFiller && ep.tag === 'filler'

// Seconds. Services that name no exact length get an average.
export const runtime = (show, ep) => ep.seconds || (show.minutes || 24)*60

export function watchTime(show) {
  let watched = 0, remaining = 0, films = 0
  for (const ep of show.episodes) {
    const duration = runtime(show,ep)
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

// Where does the story go on in the manga? Only if you have seen everything. "after" is the
// episode for which the numbers were checked, "next" the first chapter that is not in the
// anime and "last" the end of the manga. As soon as there are newer episodes the numbers are
// wrong. Then there is no answer until somebody has looked again.
export function connection(show) {
  const {after,next,last} = show.onward ?? {}
  if (isManga(show) || after!==show.episodes.length || tracker(show).status!=='done') return null
  return {next,last,kind:!next ? 'end' : next===last ? 'epilogue' : 'change'}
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

// Every moment in which one episode or movie was checked off. "Mark everything up
// to 80" gives many episodes the same timestamp. That is bookkeeping, not eighty
// episodes in one evening, and it does not count here.
export function moments(series) {
  return series.flatMap(show => {
    const times = [...Object.values(show.seen),...Object.values(show.filmSeen ?? {})]
    const same = new Map()
    for (const time of times) same.set(time,(same.get(time) ?? 0)+1)
    return times.filter(time => same.get(time)===1).map(time => ({show,time}))
  })
}

const noon = value => { const d = new Date(value); d.setHours(12,0,0,0); return d }
const back = (date,n) => { const d = new Date(date); d.setDate(d.getDate()-n); return d }

// The most days in a row on which something was watched.
export function longestStreak(times) {
  const days = new Set(times.map(time => noon(time).getTime()))
  let best = 0
  for (const day of days) {
    if (days.has(back(day,1).getTime())) continue
    let length = 1
    while (days.has(back(day,-length).getTime())) length++
    best = Math.max(best,length)
  }
  return best
}

// Watching days for the calendar.
export function activity(series, now = Date.now(), weeks = 18) {
  const counts = new Map()
  for (const {time} of moments(series)) {
    const key = noon(time).getTime()
    counts.set(key,(counts.get(key) ?? 0)+1)
  }
  const at = date => counts.get(date.getTime()) ?? 0
  const today = noon(now)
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

// Manga chapters have a number of their own, because extras such as 58.5 stand between them.
// Check marks belong to the place in this order. That is why new chapters only ever follow
// at the end. "length" says how many chapters there are if the catalog is older than that.
// "volumes" comes from together() in chapters.js.
export const isManga = show => show.media==='manga'
export const numberOf = (show, n) => show.episodes[n-1]?.no ?? n
const ranges = list => String(list).split(',').filter(Boolean).map(range => {
  const [from,to = from] = range.split('-').map(Number)
  if (!(from>=0) || !(to>=from)) throw new Error('Ungültiger Kapitelbereich '+range)
  return {from,to}
})
const hundred = no => Math.max(1,Math.ceil(no/100))
export function setChapters(show, {slug, chapters, volumes, titles = {}, dates = {}}, length = 0) {
  const numbers = ranges(chapters).flatMap(({from,to}) => Array.from({length:Math.floor(to-from)+1},(_,i) => from+i))
  while (numbers.length<length) numbers.push(Math.floor(numbers.at(-1))+1)
  // Every printed volume is a part of the list, like the seasons of a series. After the last
  // one, and in a manga without volumes, every hundred chapters are a part. An extra such as
  // 58.5 stands in the volume of chapter 58.
  show.books = volumes
  show.volumes = ranges(volumes?.chapters ?? [])
  const printed = show.volumes.length, open = printed ? hundred(show.volumes.at(-1).to+1) : 1, parts = []
  show.episodes = numbers.map((no,i) => {
    const season = show.volumes.findIndex(({to}) => no<to+1)+1 || printed+hundred(no)-open+1
    parts[season-1] = (parts[season-1] ?? 0)+1
    return {n:i+1, no, season, url:`https://mangakatana.com/manga/${slug}/c${no}`,
      ...(titles[no] ? {title:titles[no]} : {title:'Kapitel '+no, en:'Chapter '+no, untitled:true}),
      ...(dates[no] && {date:dates[no]})}
  })
  show.source = {slug, seasons:parts}
  return show
}
// Which place has the chapter or episode with this number?
export function placeOf(show, number) {
  if (!isManga(show)) return Number.isInteger(number) && show.episodes[number-1] ? number : 0
  return show.episodes.find(({no}) => no===number)?.n ?? 0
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
