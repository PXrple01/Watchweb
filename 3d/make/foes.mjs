// All enemies and bosses: the drawings of figures.js as bodies, with a few hints where that is not enough.
import { kinds } from '../../phase-shift/foes.js'
import { drawn } from './drawn.mjs'
import { pair, plate, shift, turnZ } from './kit.mjs'

// For a part by its number, see drawn.mjs. spin: these parts turn on their own
const ahead = ([x,y,z]) => [z,y,x] // drawn from the side, but it looks to the front
const hints = {
  shield:{2:{as:'flat',deep:6,at:11}},
  dasher:{all:{way:p => ahead([p[0],p[1],p[2]*1.5])},2:{as:'none'}},
  sniper:{3:{way:([x,y,z]) => [11+z*.7,y,x*.9+6]}},
  hound:{0:{as:'thick',deep:26,top:.55}},
  weaver:{0:{z:-3},1:{z:-3}}
}
const spins = {whirl:[0,1,2,3],nova:[0],clock:[0,1,2,3,4,5,6,7],sun:[0,1,2,3,4,5,6,7,8,9,10,11]}
export const foes = Object.fromEntries(Object.keys(kinds).map(id => {
  const all = drawn(id,hints[id]), wheel = spins[id]
  if (id==='dasher') all.push(...pair({...shift(turnZ(plate([[1.5,-1],[8,2],[7.6,-1.4],[2,-3]],2,'#fff1d6',{line:0,rim:0}),0),0,24,11.5),glow:.9}))
  return [id,wheel ? {body:all.filter((_, i) => !wheel.includes(i)),wheel:all.filter((_, i) => wheel.includes(i))} : {body:all}]
}))
