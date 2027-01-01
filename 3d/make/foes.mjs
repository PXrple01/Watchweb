// All enemies and bosses: the drawings of figures.js as bodies, with a few hints where that is not enough.
import { kinds } from '../../phase-shift/foes.js'
import { drawn, front } from './drawn.mjs'
import { pair, plate, shift } from './kit.mjs'

// For a part by its number, see drawn.mjs. spin: these parts turn on their own
const ahead = ([x,y,z]) => [-z,y,x] // drawn from the side, but it looks to the front
const hints = {
  jumper:{0:{curl:3},1:{curl:3},2:{oval:true}},
  whirl:{4:{as:'round',deep:.7,at:2.6,grow:1.15},5:{as:'round',deep:.7,at:7,glow:.85}},
  cannon:{1:{as:'thick',deep:15,curl:1.6,grow:1.14}},
  clocker:{0:{curl:2},1:{curl:2.4}},
  moon:{0:{curl:2}},
  shield:{2:{as:'flat',deep:6,at:11}},
  dummy:{5:{even:1,at:.4},6:{even:1,at:.8},7:{even:1,at:1.2}},
  dasher:{all:{way:p => ahead([p[0],p[1],p[2]*1.5])},2:{as:'none'}},
  sniper:{3:{way:([x,y,z]) => [11-z*.7,y,x*.9+6]}},
  hound:{0:{as:'thick',deep:26,top:.55}},
  weaver:{0:{z:-3},1:{z:-3}},
  healer:{0:{oval:true}},
  nova:{1:{as:'thick',deep:13,at:2}}
}
const spins = {whirl:[0,1,2,3],nova:[0],clock:[0,1,2,3,4,5,6,7],sun:[0,1,2,3,4,5,6,7,8,9,10,11]}
export const foes = Object.fromEntries(Object.keys(kinds).map(id => {
  const all = drawn(id,hints[id]), wheel = spins[id]
  if (id==='dasher') { const flat = [[2.2,24],[7,27.4],[7,24.4],[2.6,21.4]], z = (x, y) => (front(all,x,y) ?? 12)+.5; all.push(...pair({...plate(flat,3,'#fff1d6',{cut:.3,line:0,rim:0,at:z}),glow:.9})) }
  if (!wheel) return [id,{body:all}]
  // It turns around its own middle, not around the ground below it
  const own = all.filter((_, i) => wheel.includes(i)), high = own.flat(9).flatMap(b => b.sides.flat().map(p => p[1])), low = high.reduce((a, b) => Math.min(a,b)), y = (low+high.reduce((a, b) => Math.max(a,b)))/2
  return [id,{hold:{wheel:[0,y,0]},body:all.filter((_, i) => !wheel.includes(i)),wheel:shift(own,0,-y,0)}]
}))
