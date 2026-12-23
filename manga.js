// What a manga shows differently from a series: its words, its book and its chapters.
import { t, locale, icon, titleOf, label } from './ui.js'
import { isManga, numberOf, placeOf, setChapters, tracker } from './tracker.js'
import { motifOf } from './stickers.js'
import { continued } from './chapters.js'

// One is watched, the other is read. A manga without a known list of arcs has stages.
export function words(show) {
  const arcs = show.staged ? {arc:t('Etappe','Stage'), arcs:t('Etappen','Stages'), anArc:t('eine Etappe','a stage'), theArc:t('die Etappe','the stage'), it:t('sie','it')} :
    {arc:'Arc', arcs:'Arcs', anArc:t('einen Arc','an arc'), theArc:t('den Arc','the arc'), it:t('ihn','it')}
  return isManga(show) ? {...arcs, one:t('Kapitel','Chapter'), many:t('Kapitel','Chapters'), seen:t('Gelesen','Read'), site:'MangaKatana'} :
    {...arcs, one:t('Folge','Episode'), many:t('Folgen','Episodes'), seen:t('Gesehen','Watched'), site:'AniWorld'}
}
export const counted = (show, n) => n+' '+(n===1 ? words(show).one : words(show).many)

// Two lines for one episode or chapter. A chapter without a title names its arc instead.
export const lines = (show, ep) => ep.untitled ? [titleOf(ep.arc ?? show),titleOf(ep)] : [label(show,ep.n),titleOf(ep)]

// --- The book ------------------------------------------------------------------------

export const stampDate = time => new Date(time).toLocaleDateString(locale(),{day:'2-digit',month:'2-digit',year:'2-digit'})

// The stamps on the lending card, the oldest first. Chapters that were entered together
// have the same time and share one stamp.
export function readingLog(show, last = 4) {
  const stamps = new Map()
  for (const [n,time] of Object.entries(show.seen)) stamps.set(time,[...(stamps.get(time) ?? []),Number(n)])
  return [...stamps].sort((a,b) => a[0]-b[0]).slice(-last).map(([time,places]) => {
    const [from,to] = [Math.min(...places),Math.max(...places)].map(n => numberOf(show,n))
    return {text:from===to ? String(to) : from+'–'+to, date:stampDate(time)}
  })
}

// What stands on the paper band, on the card and on the back of the book.
export function bookState(show) {
  const {count,total,next,status} = tracker(show)
  const [line,headline] = status==='planned' ? [t('Neu im Regal','New on the shelf'),counted(show,total)] :
    status==='done' ? [t('Alles gelesen','All caught up'),label(show,total)] : [t('Weiter bei','Continue at'),label(show,next)]
  return {count,total,line,headline,stamps:readingLog(show)}
}

// The thing on the shelf: a tape for a series, a book for a manga.
export const caseOf = (show, variant = show.design[0]) => isManga(show) ? window.createBook(show.kind,bookState(show),variant) :
  window.createTape(show.kind,tracker(show).count,show.episodes.length,variant,show.name)

// --- The chapters --------------------------------------------------------------------

// The catalog knows the chapters up to the day it was written. What came out later is in
// "fresh", see chapters.js. You can also add the next ones yourself, and another device may
// have done so already. A typing mistake adds only a few.
const spare = 500
export function extend(show, length = 0) {
  const entry = continued(show.entry,show.fresh)
  setChapters(show,entry)
  if (length>show.episodes.length) setChapters(show,entry,Math.min(length,show.episodes.length+spare))
  return show
}
export const highest = (...lists) => Math.max(0,...lists.flatMap(list => Object.keys(list ?? {}).map(Number)))

// "Up to chapter 58.2" includes everything before it. A number after the last chapter asks
// for a longer list. The answer is a place in the list, which can lie behind its end.
export function upTo(show, number) {
  const last = show.episodes.at(-1)
  if (!isManga(show)) return Math.min(number,last.n)
  if (number<=0) return 0
  return placeOf(show,number) || (number<last.no ? show.episodes.findLast(({no}) => no<number)?.n ?? 0 :
    last.n+Math.min(spare,Math.floor(number)-Math.floor(last.no)))
}

// A hundred chapters each, for the choice next to the search
export const parts = show => show.source.seasons.map((length,i) => {
  const all = show.episodes.filter(({season}) => season===i+1)
  return {value:i+1, name:all.length>1 ? all[0].no+'–'+all.at(-1).no : String(all[0]?.no)}
})

// There are no pictures of the chapters here. Each one is a page of its own instead: black
// and white as long as it waits for you, in the colours of the cover once you have read it.
export const page = (show, ep) => `<span class="panel"><b>${ep.no}</b></span><span class="panel">
  <svg viewBox="0 0 24 24" aria-hidden="true">${motifOf(show,ep.arc)}</svg></span>
  <span class="date-stamp"><i>${words(show).seen}</i><b></b></span><span class="play">${icon('book-open')}</span>`
// Chapters that were entered together have no day of their own.
export const alone = (show, n) => ![-1,1].some(step => show.seen[n+step]===show.seen[n])
