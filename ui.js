// Small helpers that every part of the page shares.
import { drawings } from './icons.js'
import { play } from './sound.js'
import { isManga, numberOf } from './tracker.js'

export const $ = (selector, root = document) => root.querySelector(selector)
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector))
export const asset = path => window.kassettoAssets?.[path] ?? path
export const icon = name => `<svg class="icon icon-${name}" viewBox="0 0 24 24" aria-hidden="true">${drawings[name]}</svg>`
export const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const modal = $('#modal')
export let english = false
try { english = localStorage.getItem('kassetto-language') === 'en' } catch {}
export const t = (de,en) => english ? en : de
export const locale = () => t('de-DE','en-US')
export function setEnglish(on) {
  english = on
  try { localStorage.setItem('kassetto-language',t('de','en')) } catch {}
}

// Pictures arrive one by one. They appear in small groups, so that the list is painted
// a few times and not for every single one.
let arrived = []
export function appear(el) {
  if (arrived.push(el)>1) return
  setTimeout(() => {
    for (const el of arrived) el.classList.add('loaded')
    arrived = []
  },90)
}

// Names in the chosen language
export const epLabel = n => t('Folge ','Episode ')+n
// The same for both kinds. A chapter can have a number such as 58.5.
export const label = (show,n) => isManga(show) ? t('Kapitel ','Chapter ')+numberOf(show,n) : epLabel(n)
export const titleOf = item => (english && item.en) || item.title || item.name

let noticeTimer
export function notify(message, undo, label = t('Rückgängig','Undo'), time = undo ? 5000 : 2600) {
  const notice = $('#notice')
  notice.textContent = message
  if (undo) {
    const button = document.createElement('button')
    button.textContent = label
    button.onclick = () => { notice.classList.remove('show'); undo() }
    notice.append(button)
  }
  notice.classList.add('show')
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => notice.classList.remove('show'), time)
}

// A part of the page that only loads when somebody wants it did not arrive.
export const missing = () => notify(t('Dafür brauchst du Internet','You need to be online for this'))

// A small card for rewards that leads to the member card. It waits for its turn:
// until an open dialog is closed and until the card before it has left.
const waiting = []
let shown = false
export function toast(picture, label, title, sound) {
  waiting.push({picture,label,title,sound})
  if (shown) return
  shown = true
  setTimeout(nextToast)
}
function nextToast() {
  if (modal.open) return modal.addEventListener('close',()=>setTimeout(nextToast,350),{once:true})
  const item = waiting.shift()
  shown = !!item
  if (!item) return
  const card = document.createElement('a')
  card.className = 'toast'
  card.href = '#ausweis'
  card.setAttribute('role','status')
  card.innerHTML = `<span class="toast-art">${item.picture}</span><span><small>${escape(item.label)}</small><b>${escape(item.title)}</b></span>${icon('chevron-right')}`
  document.body.append(card)
  card.popover = 'manual'
  card.showPopover?.()
  play(item.sound)
  let timer = setTimeout(leave,waiting.length ? 2800 : 4600)
  function leave() {
    clearTimeout(timer)
    timer = null
    card.classList.add('leaving')
    setTimeout(() => { card.remove(); nextToast() },260)
  }
  card.onclick = () => { if (timer) leave() }
}

export function dialog(title, html, type = '') {
  modal.className = type
  modal.innerHTML = `<div class="dialog-top"><h2 id="modal-heading">${escape(title)}</h2>
    <button class="close" aria-label="${t('Schließen','Close')}">${icon('x')}</button></div>${html}`
  $('.close', modal).onclick = () => modal.close()
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}

// A room covers the whole page. The back button of the browser only leaves the room, so you are on
// the same page as before. Call what comes back when the room closes and wait for it: then the
// browser is at the entry of that page again, and another one can open.
export function enterRoom(leave) {
  history.pushState({room:true},'')
  addEventListener('popstate',leave)
  let left
  return () => left ??= new Promise(done => {
    removeEventListener('popstate',leave)
    if (!history.state?.room) return done()
    addEventListener('popstate',done,{once:true})
    history.back()
    setTimeout(done,600)
  })
}

export function scoreText(n) {
  return n == null ? '–' : n.toLocaleString(locale(),{minimumFractionDigits:1, maximumFractionDigits:1})
}

export function scoreColor(score) {
  // Dark enough to keep the white numbers readable in every design.
  const colors = ['#7d1527','#9c2025','#b33219','#ae4a06','#955f03','#797011','#54771e','#2f7735','#137147','#065438']
  if (score == null) return '#606068'
  const low = Math.floor(score)
  const channels = hex => hex.slice(1).match(/../g).map(x=>parseInt(x,16))
  const previous = channels(colors[low-1])
  const next = channels(colors[Math.min(low,9)])
  return 'rgb('+previous.map((v,i)=>Math.round(v+(score-low)*(next[i]-v))).join(',')+')'
}

export function duration(seconds) {
  const mins = Math.round(seconds/60)
  return (mins >= 60 ? Math.floor(mins/60).toLocaleString(locale())+' '+t('Std.','h')+' ' : '') +
    (mins%60 || !mins ? mins%60+' '+t('Min.','min') : '')
}
