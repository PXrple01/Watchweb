// The three levels of difficulty are phases of the moon: empty, half and full. The next one opens
// once you have cleared all waves on the one before, see unlocks.js.
//
// life, hit: how much of it enemies have and deal, compared to the full moon
// crowd: how many of them fight at the same time, the others follow · par: so much longer the pace bar lasts then
import { ink } from './ink.js'

export const moons = [
  {id:'new',de:'Neumond',en:'New Moon',life:.5,hit:.4,crowd:.67,par:1.35},
  {id:'half',de:'Halbmond',en:'Half Moon',life:.72,hit:.63,crowd:.83,par:1.15},
  {id:'full',de:'Vollmond',en:'Full Moon',life:1,hit:1,crowd:1,par:1}
]
export const moonOf = Object.fromEntries(moons.map(m => [m.id,m]))

// Its picture: always the same moon, only the light on it grows
const spots = c => `<g fill="${c}"><circle cx="8" cy="8.6" r="2"/><circle cx="8.7" cy="15.6" r="1.4"/><circle cx="15.5" cy="8.3" r="1.6"/><circle cx="16" cy="14.4" r="1.9"/></g>`
const half = 'M12 2.6a9.4 9.4 0 0 1 0 18.8z'
export const moonSign = id => `<svg class="phase-moon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="${ink}"/>
  <circle cx="12" cy="12" r="9.4" fill="${id==='full' ? '#ffe7ae' : '#7d74c4'}"/>${id==='full' ? spots('#e6bd6f') : `<circle cx="12" cy="12" r="7.6" fill="#352f68"/>${spots('#4e478d')}`}
  ${id==='half' ? `<path d="${half}" fill="#ffe7ae"/><g fill="#e6bd6f"><circle cx="15.5" cy="8.3" r="1.6"/><circle cx="16" cy="14.4" r="1.9"/></g>` : ''}</svg>`
