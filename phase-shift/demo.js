// A small stage that shows what a Q does: the real game on a little field with practice dummies.
// The page where you choose an upgrade puts one on every card.
import { formOf } from './awake.js'
import { draw } from './draw.js'
import { newGame } from './game.js'
import { talentOf } from './talents.js'
import { ahead, angle, dist } from './math.js'

const wide = 400, high = 225
// Where your figure stands, where it aims in turn, and where the dummies are
const middle = [[190,74],[212,150],[272,108],[322,166],[338,62]]
const stages = {
  bulwark:{at:[200,116],aims:[[285,116],[115,116]],dummies:[[118,74],[106,150],[200,40],[284,74],[300,152],[200,192]]},
  dancer:{at:[62,116],aims:[[300,112],[40,116]],dummies:[[128,100],[176,134],[222,98],[262,150],[330,80]]},
  time:{at:[52,116],aims:[[330,116]],dummies:[[150,84],[180,140],[292,88],[330,130],[352,168]]}
}

// awake: [an item, what it can do when it has woken up]. Then it is all about that, and your figure only does what it needs.
// ult: 0 or 1, shows this ultimate ability again and again
export function stage(canvas, {hero, wave, talents = [], awake, ult, calm = false}) {
  const {at,aims,dummies} = (awake && !formOf[awake[1]].show ? stages.bulwark : stages[hero]) ?? {at:[58,116],aims:[[300,112]],dummies:middle}
  const g = newGame(wide,high,Math.random,{hero,practice:ult===undefined ? wave : Math.max(12,wave)}), c = canvas.getContext('2d'), own = {pain:0}, h = g.hero, slots = dummies.map(() => ({wait:0}))
  const show = ult!==undefined ? 'r' : awake ? formOf[awake[1]].show ?? 'rest' : talentOf[talents.at(-1)]?.show, home = {x:at[0],y:at[1]}
  g.talents = talents.map(id => ({id}))
  if (show==='r') g.equip(ult)
  if (awake) { g.bag = [{id:awake[0],up:5,live:{form:awake[1]}}]; g.woken = awake[0] }
  g.refresh()
  Object.assign(h,home)
  let blow = .8, turn = 0, pause = .35, second = 0, blink = 1.2, side = 1
  function act(dt) {
    dummies.forEach(([x,y], i) => { // whoever is defeated comes back a moment later
      const s = slots[i]
      if (s.o?.hp>0 || (s.wait -= dt)>0) return
      if (s.o) { s.o = null; s.wait = .8; return }
      s.o = g.call('dummy',{x,y,born:.25,elite:''})
      s.o.hp = s.o.max = Math.max(2.4*g.qDamage(),110)*(show==='r' ? 9 : awake ? 3 : 1)
    })
    if ((show==='hurt' || show==='r' && hero==='bulwark') && (blow -= dt)<=0) { // someone has to hit you
      const o = g.near(h,400).at(-1)
      if (o) g.fire({o,x:o.x,y:o.y,a:angle(o,h),speed:230,hit:.4})
      blow = show==='r' ? .5 : 1.7
      h.hp = h.max
    }
    if (show==='r') { // the ability, a short break, and once more
      if ((pause -= dt)<=0) { Object.assign(h,home); h.cd.r = 0; if (g.cast('r',{x:aims[0][0],y:aims[0][1]})) pause = 1.6+Math.max(1.2,...g.pets.map(p => p.left)); for (const p of g.pets) if (p.kind==='bigclock') Object.assign(p,{x:252,y:115,r:100}) }
      if (g.pets.some(p => p.kind==='choir' || p.kind==='curtain') && h.cd.q<=0) { const [x,y] = aims[turn++%aims.length]; g.cast('q',{x,y}); h.cd.q = Math.min(h.cd.q,1.5) }
      if (g.pets.some(p => p.loop)) g.focus = g.near(h,400)[0]
      return
    }
    if (show==='rest' || show==='hurt') return
    if ((blink -= dt)<=0 && show==='flash') { blink = 2.6; side *= -1; g.cast('d',{x:home.x,y:home.y+side*52}); pause = .22 }
    if (show==='walk' && h.cd.q>0 && !g.goal) { side *= -1; g.goal = g.point(home.x+side*62,home.y+10*side) }
    if ((pause -= dt)<=0 && h.cd.q<=0) {
      if (hero!=='dancer' && hero!=='bulwark' && !['flash','walk'].includes(show)) Object.assign(h,home)
      const [x,y] = aims[turn++%aims.length]
      g.cast('q',{x,y})
      h.cd.q = Math.min(h.cd.q,2.1)
      second = .5
      pause = show==='again' && turn%2 ? .34 : show ? .3 : .12
    }
    if (second>0 && (second -= dt)<=0 && show==='aa') { g.focus = g.near(h,g.v.range)[0]; g.chase = false }
    if (show!=='aa') g.focus = null
    else if (h.cd.q>0 && h.cd.q<.5) g.focus = null
    if (dist(h,home)>260) Object.assign(h,home)
  }
  let left = 0
  return {
    // Answers false when nobody can see it any more
    step(dt) {
      if (!canvas.isConnected) return false
      left = Math.min(.05,left+dt)
      while (left>=1/90) { left -= 1/90; act(1/90); g.tick(1/90) }
      g.sounds.length = 0
      const w = canvas.clientWidth, scale = w*Math.min(2,devicePixelRatio || 1)/wide
      if (!w) return true
      if (canvas.width!==Math.round(wide*scale)) { canvas.width = Math.round(wide*scale); canvas.height = Math.round(high*scale) }
      c.setTransform(scale,0,0,scale,0,0)
      draw(c,g,{scale,zoom:w/wide,calm,own,bare:true})
      return true
    }
  }
}
// Runs all stages of a page together. Without motion it only shows one moment.
export function play(root, stages, still) {
  if (still) return void stages.forEach(s => { for (let i = 0; i<50; i++) s.step(1/90) })
  let last = performance.now()
  requestAnimationFrame(function run(now) {
    const dt = Math.min(.05,(now-last)/1000)
    last = now
    if (!stages.map(s => root.inert || s.step(dt)).some(Boolean)) return
    requestAnimationFrame(run)
  })
}
