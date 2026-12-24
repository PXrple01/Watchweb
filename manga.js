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
  return {count,total,line,headline,stamps:readingLog(show),due:leaflet(show)}
}

// Most manga have their day of the week. The last releases tell when the next chapter will
// probably come. Nobody promises it, and a break may come in between. Days are counted
// since 1970, which began with a Thursday.
const weekday = day => (day+4)%7
export function delivery(show, now = new Date()) {
  const dated = show.episodes.filter(({date}) => date)
  const days = [...new Set(dated.map(({date}) => Date.parse(date)/864e5))].slice(-10), last = days.at(-1)
  if (days.length<4) return null
  const gap = days.slice(1).map((day,i) => day-days[i]).sort((a,b) => a-b)[(days.length-1)>>1], weeks = Math.max(1,Math.round(gap/7))
  const often = one => days.filter(day => weekday(day)===weekday(one)).length, usual = days.reduceRight((best,day) => often(day)>often(best) ? day : best)
  const regular = often(usual)*2>=days.length, step = regular ? weeks*7 : Math.max(1,gap)
  // A chapter that came late does not move the next one.
  let day = regular ? last+step-5 : last+step
  while (regular && weekday(day)!==weekday(usual)) day++
  // Chapters that you added yourself have no date yet.
  day += step*(show.episodes.length-dated.at(-1).n)
  const today = Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/864e5
  const no = Math.floor(show.episodes.at(-1).no)+1, date = () => new Date(day*864e5)
  if (day>=today) return {no,date:date(),state:day>today ? 'soon' : 'today'}
  // The day is over. Without a fresh look nobody knows whether the chapter came.
  if (!(now-show.looked<2*864e5)) return null
  if (today-day<=3) return {no,date:date(),state:'late'}
  if (today-last>Math.max(35,step*3)) return {no,state:'break'}
  while (day<today) day += step
  return {no,date:date(),state:day>today ? 'soon' : 'today'}
}

// The leaf of a tear-off calendar beside the lending card
export function leaflet(show, now) {
  const {no,date,state} = delivery(show,now) ?? {}
  if (!state) return null
  const say = options => date.toLocaleDateString(locale(),{timeZone:'UTC',...options}), chapter = t('Kapitel ','Chapter ')+no
  if (!date) return {state,chapter,word:t('Pause','On break'),note:t('noch kein Termin','no date yet'),
    text:t('Das nächste Kapitel hat noch keinen Termin','The next chapter has no date yet')}
  const day = say({weekday:'long',day:'numeric',month:'long'})
  return {state,chapter,month:say({month:'long'}),day:say({day:'numeric'}),word:say({weekday:'long'}),sunday:!date.getUTCDay(),
    note:{soon:t('voraussichtlich','expected'),today:t('heute erwartet','expected today'),late:t('überfällig','overdue')}[state],
    text:state==='late' ? t(chapter+' war für '+day+' erwartet',chapter+' was expected on '+day) :
      t(chapter+' kommt voraussichtlich am '+day,chapter+' is expected on '+day)}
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
