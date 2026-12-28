// New episodes of a series that is still running. The catalog in data/ ends at some point.
// What came out later is asked from Animation Digital Network, which already provides the
// German titles and stills. Nothing about you or your progress is sent.
import { setSource } from './tracker.js'

const image = /^https:\/\/media\.animationdigitalnetwork\.com\/images\/video\/[\w-]+\/thumbnail/

// Specials and trailers have no plain number. Only released episodes count.
export function readEpisodes(videos, now = Date.now()) {
  const list = []
  for (const video of Array.isArray(videos) ? videos : []) {
    const {type, shortNumber, name, releaseDate, duration} = video ?? {}, n = Number(shortNumber)
    if (type!=='EPS' || !/^\d+$/.test(shortNumber) || !(Date.parse(releaseDate)<=now)) continue
    const [base] = image.exec(video.image) ?? []
    list.push({
      n, title:String(name || '').trim() || 'Folge '+n, ...(!name && {en:'Episode '+n}),
      date:new Date(releaseDate).toISOString().slice(0,10),
      stills:base ? [base+'.de.width=560,quality=85,fit=cover',base+'.fr'] : [],
      ...(duration>0 && {seconds:Math.round(duration)})
    })
  }
  return list
}

// Known and fresh ones together. The numbering must go on without a gap, because every
// checkmark belongs to a number.
export function following(length, known, fresh) {
  const found = new Map([...known,...fresh].map(ep=>[ep.n,ep])), list = []
  for (let n = length+1; found.has(n); n++) list.push(found.get(n))
  return list
}

// Adds the episodes to the newest season and to the story arc that is still open.
export function append(show, guide, list) {
  const length = show.episodes.length, added = list.filter(ep=>ep.n>length)
  for (const ep of list) if (ep.n<=length) Object.assign(show.episodes[ep.n-1],ep)
  if (!added.length) return []
  show.episodes.push(...added.map(ep=>({...ep})))
  const {slug, seasons} = show.source
  setSource(show,{slug,seasons:[...seasons.slice(0,-1),seasons.at(-1)+added.length]})
  const arc = guide?.arcs?.find(arc=>arc.ongoing)
  if (arc) arc.episodes = arc.episodes.replace(/\d+$/,show.episodes.length)
  return added
}

export async function requestEpisodes(id, request = (...args) => fetch(...args)) {
  const response = await request(`https://gw.api.animationdigitalnetwork.com/video/show/${id}?maxAgeCategory=18&limit=60&order=desc`,
    {headers:{'Accept-Language':'de'},referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(10000)})
  if (!response.ok) throw new Error('Episodes: '+response.status)
  return readEpisodes((await response.json()).videos)
}
