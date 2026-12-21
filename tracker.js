export function tracker(series) {
  const count = Object.keys(series.seen).length
  const next = series.episodes.find(ep => !series.seen[ep.n])?.n
  return {
    count,
    total: series.episodes.length,
    next: next ?? series.episodes.length,
    status: !next ? 'done' : count ? 'watching' : 'planned'
  }
}

export function markThrough(series, n) {
  const previous = series.seen
  series.seen = {}
  const now = Date.now()
  for (let i = 1; i <= n; i++) series.seen[i] = previous[i] || now
}

export function historyRows(series) {
  return series.flatMap(show => Object.entries(show.seen).map(([number, time]) =>
    ({show, episode: show.episodes[number - 1], time})
  )).sort((a,b) => b.time - a.time || b.episode.n - a.episode.n)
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
