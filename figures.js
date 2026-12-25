// The rules of the capsule machine. Every day on which you check off at least one episode, movie
// or chapter gives you a token. A token buys one capsule, and in every capsule is one of the 27
// objects as a small figure: mostly in colour, sometimes only printed in black, rarely made of
// gold. No figure comes twice. The cabinet is drawn in cabinet.js, the machine in capsules/.
import { propChoices } from './props/choices.js'

export const editions = ['colour','print','gold']
export const figures = Object.entries(propChoices).filter(([kind]) => kind!=='custom')
  .flatMap(([kind,list]) => list.map(({key},variant) => ({kind,key,variant})))
export const everything = figures.length*editions.length
const known = new Map(figures.map(figure => [figure.key,figure]))
export const figureOf = key => known.get(key)

// --- Tokens ----------------------------------------------------------------------------------

// The machine was set up on this day. Older check marks give no tokens, or it would be empty on
// the first evening. One token lies there from the beginning, so you can try it.
export const opened = new Date(2026,11,25).getTime(), welcome = 'welcome'
export const dayOf = time => { const d = new Date(time); return String(d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate()) }
export const dateOf = day => new Date(+day.slice(0,4),day.slice(4,6)-1,+day.slice(6))

// Every check mark that was set by itself. Marking a whole range is bookkeeping, see moments()
// in tracker.js.
export function marks(shows) {
  return shows.flatMap(show => {
    const list = [['seen',show.seen],['film',show.filmSeen ?? {}]].flatMap(([type,times]) => Object.entries(times).map(([id,time]) => ({show,type,id,time})))
    const same = new Map()
    for (const {time} of list) same.set(time,(same.get(time) ?? 0)+1)
    return list.filter(({time}) => same.get(time)===1)
  })
}
// The days whose token is still there, the oldest one first
export function tokens(shows, pile, now = Date.now()) {
  const days = new Set(marks(shows).filter(({time}) => time>=opened && time<=now).map(({time}) => dayOf(time)))
  return [...(pile[welcome] ? [] : [welcome]),...[...days].filter(day => !pile[day]).sort()]
}
// You have earned a token, but you have never used the machine.
export const untried = (shows, pile = collection(), now = Date.now()) => !Object.keys(pile).length && tokens(shows,pile,now).length>1

// --- What is in the capsule --------------------------------------------------------------------

// The same day gives the same capsule on every device.
function dice(text) {
  let a = 2166136261
  for (const sign of text) a = Math.imul(a^sign.charCodeAt(0),16777619)
  a = a+0x6d2b79f5|0
  let b = Math.imul(a^a>>>15,1|a)
  b = b+Math.imul(b^b>>>7,61|b)^b
  return ((b^b>>>14)>>>0)/4294967296
}
// Print and gold are rare as long as there is still much in colour. What you watched on that
// day is three times as likely.
const chance = {colour:1,print:.16,gold:.055}
export function draw(day, shows, pile) {
  const owned = new Set(Object.values(pile).map(({key,edition}) => key+edition)), ticks = marks(shows)
  const mine = new Set(ticks.filter(({time}) => day===welcome || dayOf(time)===day).map(({show}) => show.kind))
  const left = figures.flatMap(({kind,key}) => editions.map(edition => ({kind,key,edition}))).filter(({key,edition}) => !owned.has(key+edition))
  if (!left.length) return null
  const weight = ({kind,edition}) => chance[edition]*(mine.has(kind) ? 3 : 1)
  const first = ticks.reduce((least,{time}) => Math.min(least,time),Infinity)
  let rest = dice(day+first)*left.reduce((sum,one) => sum+weight(one),0)
  const {key,edition} = left.find(one => (rest -= weight(one))<0) ?? left.at(-1)
  return {key,edition}
}

// --- The pile of figures. It travels with the sync, see sync.js. -------------------------------

const store = 'kassetto-figures'
// Two devices that did not know of each other can draw the same figure on different days. Then
// the later day gets its token back.
export function cleanFigures(data) {
  const got = new Set()
  return Object.fromEntries(Object.entries(data ?? {}).filter(([day,one]) => (day===welcome || /^20\d{6}$/.test(day)) &&
    known.has(one?.key) && editions.includes(one.edition) && one.time>0 && one.time<864e13)
    .sort(([a],[b]) => (b===welcome)-(a===welcome) || a-b)
    .filter(([,{key,edition}]) => !got.has(key+edition) && got.add(key+edition))
    .map(([day,{key,edition,time}]) => [day,{key,edition,time}]))
}
export const collection = () => { try { return cleanFigures(JSON.parse(localStorage.getItem(store))) } catch { return {} } }
export const setCollection = data => { try { localStorage.setItem(store,JSON.stringify(cleanFigures(data))) } catch {} }
// Takes the oldest token. The figure is yours at once, even if you close the page right after.
export function take(shows, now = Date.now()) {
  const pile = collection(), [day] = tokens(shows,pile,now), found = day && draw(day,shows,pile)
  if (!found) return null
  setCollection({...pile,[day]:{...found,time:now}})
  return {day,...found}
}
