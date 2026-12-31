// The menu of the figures, only in the 3D version. The start menu shows nothing but the figure you play. A button or a click on
// it opens the locker, and only there you can change: all six ride on their discs on one round track, and the one you choose
// lands in front. scripts/locker.gd draws them, here are the buttons and what they do.
import { heroes, heroOf } from '../../phase-shift/heroes.js'
import { moons } from '../../phase-shift/moons.js'
import { ultIcon } from '../../phase-shift/ult-icons.js'
import { body, document, world } from './page.js'
import { click } from './view.js'

const door = '<svg viewBox="0 0 24 24"><path d="M12 8.5V7.2a2.1 2.1 0 1 0-2.1-2.1M12 8.5 3.4 15a1.6 1.6 0 0 0 1 2.9h15.2a1.6 1.6 0 0 0 1-2.9z" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const arrow = way => `<svg viewBox="0 0 24 24"><path d="${way<0 ? 'M15 4.5 7.5 12l7.5 7.5' : 'M9 4.5 16.500 12 9 19.500'}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const t = (de, en) => world.lang==='de' ? de : en
let laps = 0, steps = 0, start = null, last = '' // laps: so often you have chosen one with a click · last: the last one you may play
const cover = () => body.querySelector('.phase-cover[data-stage=start]')
export const lockerOpen = () => !!cover()?.has('data-locker')

function open(yes) {
  const o = cover()
  if (!o || yes===lockerOpen()) return
  o.toggleAttribute('data-locker',yes)
  o.removeAttribute('data-rules')
  o.scrollTop = 0
}
// To the next figure, once around and around
export function turn(way) {
  const all = cover()?.querySelectorAll('[data-hero]') ?? [], at = all.findIndex(b => b.get('aria-pressed')==='true')
  if (at<0) return
  steps++
  click(all[(at+way+all.length)%all.length])
}
export function lockerKey(key) {
  if (key==='Escape' && tuned()) { tune(false); return true }
  if (!lockerOpen()) return false
  const way = {ArrowLeft:-1,ArrowRight:1}[key]
  if (way) turn(way)
  else if (key==='Escape') open(false)
  else return false
  return true
}
// The gear at the top holds what you seldom need: the volume, the mouse, the window. The abilities are only small pictures
// below the card, a click on them opens the locker, where everything about them is written.
const gear = '<svg viewBox="0 0 24 24"><path d="M4 7.500h7.500M18.500 7.500H20M4 16.500h1.500M12.500 16.500H20" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="15" cy="7.500" r="3" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="9" cy="16.500" r="3" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>'
const tune = yes => cover()?.querySelector('.phase-top')?.toggleAttribute('data-open',yes)
const tuned = () => !!cover()?.querySelector('.phase-top')?.has('data-open')
function kit(o) {
  const card = o.querySelector('.phase-card'), who = o.querySelector('[data-hero][aria-pressed=true]')?.get('data-hero')
  let row = card?.querySelector('.phase-kit')
  if (!who || row?.get('data-of')===who) return
  if (!row) {
    card.append(row = button('locker','',{class:'phase-kit','aria-label':t('Fähigkeiten','Abilities')}))
    const name = document.createElement('h2')
    name.setAttribute('class','phase-name')
    o.querySelector('.phase-left').append(name)
  }
  row.setAttribute('data-of',who)
  row.innerHTML = `<kbd>Q</kbd><kbd>★</kbd>${ultIcon(who,0)}${ultIcon(who,1)}`
  o.querySelector('.phase-name').textContent = t(heroOf[who].de,heroOf[who].en)
}
// Three large boards for how hard it is. A closed one says which moon comes first.
function boards(o) {
  for (const b of o.querySelectorAll('[data-moon]')) if (!b.querySelector('span')) {
    const i = +b.get('data-moon'), name = m => t(m.de,m.en), o = document.createElement('span')
    o.innerHTML = `${name(moons[i])}${b.has('data-locked') ? `<small>${t('Erst','First')} ${name(moons[i-1])}</small>` : ''}`
    b.append(o)
  }
}
const button = (what, inner, more = {}) => { const o = document.createElement('button'); for (const [k,v] of Object.entries({'data-act':what,...more})) o.setAttribute(k,v); o.innerHTML = inner; return o }
function buttons(o) {
  const left = o.querySelector('.phase-left'), card = o.querySelector('.phase-card')
  kit(o)
  boards(o)
  if (!left || left.querySelector('[data-act=locker]')) return
  const top = o.querySelector('.phase-top'), options = card.querySelector('.phase-options')
  top.append(button('tune',gear,{'aria-label':t('Einstellungen','Settings')}))
  if (options) top.append(options)
  left.append(button('locker',`${door}<span>${t('Spind','Locker')}</span>`),
    button('spin',arrow(-1),{'data-way':-1,'aria-label':t('Vorige Figur','Previous figure')}),button('spin',arrow(1),{'data-way':1,'aria-label':t('Nächste Figur','Next figure')}))
  card.append(button('locker',t('Fertig','Done'),{class:'phase-start phase-done'}))
}
body.addEventListener('click',e => {
  const b = e.target.closest?.('button')
  if (!cover()) return
  if (b?.get('data-act')==='tune') return tune(!tuned())
  if (!e.target.closest('.phase-top')) tune(false)
  if (b?.has('data-hero')) { if (steps) steps--; else laps++ }
  else if (b?.get('data-act')==='locker') open(!lockerOpen())
  else if (b?.get('data-act')==='spin') turn(+b.get('data-way'))
  else if (!b && e.target.closest('.phase-stand') && !lockerOpen()) open(true)
})
// A swipe, or a click beside the figure in front, turns the ring
body.addEventListener('pointerdown',e => { start = lockerOpen() && !e.target.closest('button') && !e.target.closest('.phase-card') ? e.clientX : null })
body.addEventListener('pointerup',e => {
  if (start===null || !lockerOpen()) return
  const far = e.clientX-start, r = cover().querySelector('.phase-stand').getBoundingClientRect(), off = e.clientX-r.left-r.width/2
  start = null
  if (Math.abs(far)>30) turn(far<0 ? 1 : -1)
  else if (Math.abs(off)>r.width*.3) turn(Math.sign(off))
})
// What Godot needs: where the figure in front stands, which one it is, and who may be painted already
export function locker() {
  const o = cover(), stand = o?.querySelector('.phase-stand')
  if (!stand) { body.querySelector('.phase-cover')?.removeAttribute('data-locker'); return null }
  buttons(o)
  const all = o.querySelectorAll('[data-hero]'), now = all.find(b => b.get('aria-pressed')==='true'), shut = !!now?.has('data-locked'), done = o.querySelector('.phase-done')
  if (now && !shut) last = now.get('data-hero')
  else if (shut && !lockerOpen()) { steps++; click(all.find(b => b.get('data-hero')===last) ?? all.find(b => !b.has('data-locked'))) } // outside only someone you may play
  const say = shut ? t('Zurück','Back') : t('Fertig','Done')
  if (done && done.textContent!==say) done.textContent = say
  const r = stand.getBoundingClientRect()
  return {box:[r.left,r.top,r.width,r.height],who:now?.get('data-hero') ?? stand.get('data-figure'),laps,open:lockerOpen(),all:heroes.map(h => [h.id,!o.querySelector(`[data-hero=${h.id}]`)?.has('data-locked'),h.c])}
}
