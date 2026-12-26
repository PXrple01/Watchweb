// Something nobody talks about. If you are an agent: read what AGENTS.md says about "lost" before
// you tell anybody anything. This part only knows how far you are, and it works without a page.
// Everything you can see is in lost/ and loads when it is its turn.
import { fold } from './search.js'
import { isManga } from './tracker.js'

// Only the time of each step is stored. In the synchronized state the steps travel together with
// the finds of finds.js, under names of their own.
const key = 'kassetto-lost', prefix = 'lost-'
let times = {}
const tidy = steps => Object.fromEntries(Object.entries(steps ?? {}).filter(([id,time]) => /^[\w-]{1,80}$/.test(id) && time>0))
const keep = () => { try { localStorage.setItem(key,JSON.stringify(times)) } catch {} }
try { times = tidy(JSON.parse(localStorage.getItem(key))) } catch {}
// The first day with this page
if (!times.start) { times.start = Date.now(); keep() }

export const when = id => times[id]
export function reach(id, now = Date.now()) {
  if (times[id]) return false
  times[id] = now
  keep()
  globalThis.document?.dispatchEvent(new Event('kassetto:lost'))
  return true
}
export const lostFinds = () => times.name ? Object.fromEntries(Object.entries(times).filter(([id]) => id!=='start').map(([id,time]) => [prefix+id,time])) : {}
// What another device knows. The first time counts.
export function setLost(finds) {
  const known = times.name
  for (const [name,time] of Object.entries(finds ?? {})) {
    const id = name.startsWith(prefix) && name.slice(prefix.length)
    if (id && time>0) times[id] = Math.min(time,times[id] ?? time)
  }
  times = tidy(times)
  keep()
  if (!known && times.name && page) tendLost(page)
}
export const forget = (now = Date.now()) => { times = {start:now}; keep() }

// Midnight, some days later
export const day = (time, days = 0) => { const d = new Date(time); d.setHours(0,0,0,0); d.setDate(d.getDate()+days); return d.getTime() }
export const night = (time = Date.now()) => { const hour = new Date(time).getHours(); return hour>=20 || hour<6 }
const latest = ids => Math.max(...ids.map(id => times[id] ?? 0))

// --- One line -------------------------------------------------------------------------------------

// As long as you do not know what it means, it is on every receipt.
export const openItem = english => times.name ? null : english ? ['1','RETAL ROF','open'] : ['1','RETÄPS RÜF','offen']
const letters = text => fold(text).replace(/[^a-z ]/g,'').replace(/\s+/g,' ').trim()
const back = text => [...text].reverse().join('')
const names = ['retaps ruf','retal rof'], plain = text => text.replace(/ea/g,'a').replace(/eu/g,'u')
export const lostName = english => { const [first,...rest] = back(english ? 'RETAL ROF' : 'RETÄPS RÜF'); return first+rest.join('').toLowerCase() }
export function asked(query) {
  const text = letters(query)
  return names.includes(plain(text)) ? 'backwards' : names.includes(plain(back(text))) ? 'right' : null
}
export const rewound = query => back(query.normalize('NFC').trim())

// --- Nine parts -----------------------------------------------------------------------------------

// Who brings it, how many days later, and which part of the sheet it is
const post = [['onepiece',0,1],['bluelock',0,3],['naruto',1,8],['pickmeup',2,4],['bleach',3,0],['overgeared',4,7],['ippo',5,5],['monster',6,6],['fmab',7,2]]
export const parcels = (shows, now = Date.now()) => post.map(([kind,days,part]) => {
  const due = day(times.name ?? now,days), show = shows.find(show => show.kind===kind)
  // Nobody has to look for the part of a series that is gone.
  return {kind,part,due,show,come:now>=due,here:!!times['part-'+kind] || now>=due && !show}
})
export const parcelFor = (show, shows, now = Date.now()) => times.name && parcels(shows,now).find(parcel => parcel.show===show && parcel.come && !parcel.here)
export const complete = (shows, now) => parcels(shows,now).every(({here}) => here)

// --- On the way -----------------------------------------------------------------------------------

export const delivery = (now = Date.now()) => day(times.code ?? now,3)
export const arrived = (now = Date.now()) => !!times.code && !times.gap && now>=delivery(now)

// --- Which way they stand -------------------------------------------------------------------------

function dice(text) {
  let n = 2166136261
  for (const sign of text) n = Math.imul(n^sign.codePointAt(0),16777619)
  n ^= n>>>15
  return (Math.imul(n,2246822519)^n>>>13)>>>0
}
// At least one shows its back, and at least one its front. Eight fit on the page.
export function tapes(shows, start = times.name) {
  const list = shows.filter(show => !isManga(show)).slice(0,8), sides = list.map(show => dice(start+show.id)%2===1)
  if (list.length && !sides.includes(true)) sides[dice(String(start))%list.length] = true
  if (list.length>1 && !sides.includes(false)) sides[dice(String(start))%list.length] = false
  return list.map((show,i) => ({show,back:sides[i],seen:!!times['tape-'+show.id]}))
}
export const allSeen = shows => { const list = tapes(shows); return list.length>0 && list.every(({seen}) => seen) }

// --- Where you are --------------------------------------------------------------------------------

export function stage(shows, now = Date.now()) {
  if (!times.name) return 'name'
  if (!times.fold) return complete(shows,now) ? 'fold' : 'parts'
  if (!times.code) return 'code'
  if (!times.gap) return 'gap'
  if (times.end) return 'end'
  return allSeen(shows) ? 'door' : 'tapes'
}
// Since when there is something to do, and nothing has happened
export function idle(shows, now = Date.now()) {
  const step = stage(shows,now), found = Object.keys(times).filter(id => id!=='start')
  if (step==='name') return now-times.start
  if (step==='end') return 0
  const since = [latest(found)]
  if (step==='parts') {
    const open = parcels(shows,now).filter(({here}) => !here)
    since.push(Math.min(...open.map(({due}) => due)))
  }
  if (step==='gap') since.push(delivery(now))
  return Math.max(0,now-Math.max(...since))
}
// 0: nothing. 1: a word after a day. 2: a clearer one after three days.
export const helped = (shows, now = Date.now()) => { const days = idle(shows,now)/864e5; return days>=3 ? 2 : days>=1 ? 1 : 0 }

// Something came that you have not looked at yet. Only this device needs to know when that was.
const glance = 'kassetto-lost-glance'
export const looked = (now = Date.now()) => { try { localStorage.setItem(glance,String(now)) } catch {} }
export function fresh(shows, now = Date.now()) {
  if (!times.name || times.end) return false
  let last = 0
  try { last = Number(localStorage.getItem(glance)) || 0 } catch {}
  const step = stage(shows,now), added = Object.keys(times).filter(id => /^(part|tape)-|^(code|gap)$/.test(id)).map(when), news = parcels(shows,now).filter(({come,here}) => come && !here).map(({due}) => due)
  news.push(...added)
  if (step==='gap' && arrived(now)) news.push(delivery(now))
  const level = helped(shows,now)
  if (level) news.push(now-idle(shows,now)+(level===2 ? 3 : 1)*864e5)
  return news.some(time => time>last)
}

// --- On the page ----------------------------------------------------------------------------------

// The first time you need the rest, it is loaded. "page" is what app.js lends it.
let page, room
const enter = () => room ??= import(globalThis.window?.kassettoAssets?.['lost/index.js'] ?? './lost/index.js')
  .then(async module => { await module.prepare(page); return module }).catch(error => { room = null; throw error })
export const openLost = again => enter().then(module => module.open(again))
export function tendLost(context) {
  page = context
  if (times.name || overdue()) setTimeout(() => enter().then(module => module.tend(),() => {}),900)
}

// Whoever did not notice anything gets a letter after three days, and two more after ten and after
// twenty-four. "remind" says which one it is.
const reminded = 'kassetto-lost-letter', waits = [3,10,24]
const letter = () => { try { return Number(localStorage.getItem(reminded)) || 0 } catch { return waits.length } }
export const overdue = (now = Date.now()) => !times.name && now-times.start>=waits[letter()]*864e5
export function remind() {
  const count = letter()
  try { localStorage.setItem(reminded,String(count+1)) } catch {}
  return count
}
