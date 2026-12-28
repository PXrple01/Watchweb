// The slip at the top of the page: something new came out since you were here last. Your
// finished year uses the same slip, see recap.js.
import { $, t, icon, escape, label, locale } from './ui.js'
import { isManga, numberOf } from './tracker.js'
import { caseOf, words } from './manga.js'
import { play } from './sound.js'

// How many episodes or chapters of each title this device has already told you about
const key = 'kassetto-news'
let told = {}
try { told = JSON.parse(localStorage.getItem(key)) || {} } catch {}
export function heard(...shows) {
  for (const {id,episodes} of shows) told[id] = episodes.length
  try { localStorage.setItem(key,JSON.stringify(told)) } catch {}
}
// The first time: everything counts as known that was on the list when it was last saved.
// A title without a saved state is new here itself and says nothing.
export const expect = (show, saved) => { told[show.id] ??= saved?.total }

// What you have already watched or read on another device is no news.
export const unannounced = (shows, known = told) => shows.flatMap(show => {
  const list = known[show.id]==null ? [] : show.episodes.slice(known[show.id]).filter(ep => !show.seen[ep.n])
  return list.length ? [{show,list}] : []
}).sort((a,b) => (b.list.at(-1).date ?? '').localeCompare(a.list.at(-1).date ?? ''))

// "heute", "gestern", "vor 4 Tagen", later the date
export function since(date, now = new Date()) {
  if (!date) return ''
  const [y,m,d] = date.split('-').map(Number), day = new Date(y,m-1,d)
  const days = Math.max(0,Math.round((new Date(now.getFullYear(),now.getMonth(),now.getDate())-day)/864e5))
  return days<7 ? new Intl.RelativeTimeFormat(locale(),{numeric:'auto'}).format(-days,'day') : day.toLocaleDateString(locale(),{day:'numeric',month:'long'})
}
function line({show, list}) {
  const [first,last] = [list[0],list.at(-1)], when = since(last.date)
  const what = list.length===1 ? label(show,first.n) : `${list.length} ${t('neue','new')} ${words(show).many} · ${numberOf(show,first.n)}–${numberOf(show,last.n)}`
  return what+(when && ' · '+when)
}

// The real tape or book in small. As a picture only, it cannot be tapped.
function cover(show) {
  const item = caseOf(show), box = document.createElement('span')
  item.tabIndex = -1
  box.className = 'news-cover'
  box.inert = true
  box.append(item)
  return box
}

const shownAtMost = 3
export function showNews(items, open) {
  const rows = items.slice(0,shownAtMost).map(item => ({picture:cover(item.show),name:item.show.name,line:line(item),go:t('Ansehen','Show'),act:() => open(item.show,item.list[0].n)}))
  showSlip(t('Neu erschienen','New release'),rows,{rest:items.length-rows.length})
}

// It stays for a while, but only the time counts in which the page can be seen and nobody
// touches the slip. Going to another page or a swipe to the top takes it away as well.
// "settled" is called when you have opened it or put it away yourself.
const patience = 14
let leave = () => {}
export const hideNews = () => leave()
export function showSlip(title, rows, {rest = 0, settled} = {}) {
  leave()
  const slip = document.createElement('aside'), decide = () => { settled?.(); leave() }
  slip.className = 'news'
  slip.setAttribute('role','status')
  slip.innerHTML = `<div class="news-top"><i></i><b>${title}</b><button class="close" aria-label="${t('Schließen','Close')}">${icon('x')}</button></div>`
  for (const {picture,name,line,go,act} of rows) {
    const row = document.createElement('div')
    row.className = 'news-row'
    row.innerHTML = `<span><b>${escape(name)}</b><small>${escape(line)}</small></span><button class="news-go">${go}${icon('chevron-right')}</button>`
    row.prepend(picture)
    const button = $('.news-go',row)
    button.setAttribute('aria-label',`${name}, ${line}: ${go}`)
    button.onclick = () => { play('toggle'); decide(); act() }
    slip.append(row)
  }
  if (rest) slip.insertAdjacentHTML('beforeend',`<p>${t(`und ${rest} weitere`,`and ${rest} more`)}</p>`)
  document.body.append(slip)
  slip.popover = 'manual'
  slip.showPopover?.()

  let left = patience, from = null
  const timer = setInterval(() => { if (!document.hidden && !slip.matches(':hover,:focus-within') && from===null && --left<=0) leave() },1000)
  leave = () => {
    leave = () => {}
    clearInterval(timer)
    slip.inert = true
    slip.classList.add('gone')
    setTimeout(() => slip.remove(),420)
  }
  $('.close',slip).onclick = () => { play('toggle'); decide() }
  slip.onpointerdown = e => { if (e.pointerType==='touch') from = e.clientY }
  slip.onpointermove = e => { if (from!==null) slip.style.translate = `0 ${Math.min(0,e.clientY-from)}px` }
  slip.onpointerup = slip.onpointercancel = e => {
    if (from!==null && from-e.clientY>28) decide()
    else slip.style.translate = ''
    from = null
  }
}
