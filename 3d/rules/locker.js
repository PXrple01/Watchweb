// The locker, only in the 3D version: all six figures ride on their discs on one round track, and the one you choose lands in
// front. The page belongs to index.js, scripts/locker.gd draws the figures, and here is what both have to know.
import { heroes } from '../../phase-shift/heroes.js'
import { body } from './page.js'
import { click } from './view.js'

let laps = 0, start = null // laps: so often you have chosen one with a click on its picture, then the whole ring goes around
const cover = () => body.querySelector('.phase-cover[data-stage=start]')
export const lockerOpen = () => !!cover()?.has('data-locker')
const press = s => { const o = cover()?.querySelector(s); if (o) click(o) }
const turn = way => press(`[data-act=spin][data-way="${way}"]`)

export function lockerKey(key) {
  const way = {ArrowLeft:-1,ArrowRight:1}[key], pane = cover()?.querySelector('[aria-expanded=true]')
  if (key==='Escape' && pane) { click(pane); return true }
  if (!lockerOpen() || !way && key!=='Escape') return false
  way ? turn(way) : press('.phase-go[data-act=locker]')
  return true
}
body.addEventListener('click',e => { if (cover() && e.target.closest?.('button')?.has('data-hero')) laps++ })
// A swipe, or a click beside the figure in front, turns the ring
body.addEventListener('pointerdown',e => { start = lockerOpen() && !e.target.closest('button') && e.target.closest('.phase-view') && !e.target.closest('.phase-glass') ? e.clientX : null })
body.addEventListener('pointerup',e => {
  if (start===null || !lockerOpen()) return
  const far = e.clientX-start, r = cover().querySelector('.phase-stand').getBoundingClientRect(), off = e.clientX-r.left-r.width/2
  start = null
  if (Math.abs(far)>30) turn(far<0 ? 1 : -1)
  else if (Math.abs(off)>r.width*.4) turn(Math.sign(off))
})
// What Godot needs: where the figure in front stands (the box ends at its feet), which one it is, and who may be painted already
export function locker() {
  const o = cover(), stand = o?.querySelector('.phase-stand')
  if (!stand) return null
  const r = stand.getBoundingClientRect()
  return {box:[r.left,r.top,r.width,r.height],who:stand.get('data-figure'),laps,open:lockerOpen(),all:heroes.map(h => [h.id,!o.querySelector(`[data-hero=${h.id}]`)?.has('data-locked'),h.c])}
}
