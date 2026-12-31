// The practice yard: every figure, every item and every combo against dummies, as often as you like. It is
// the real game, only that no waves come and nothing you do there counts.
//
// plan: what you have put together: {hero, level, bag:[{id, up, form}], talents:[an id for every step, or nothing], ult:0 or 1, fight}
import { combos } from './combos.js'
import { newGame, tune } from './game.js'
import { need } from './levels.js'
import { angle } from './math.js'
import { put, top } from './shop.js'
import { talentOf } from './talents.js'

export const newPlan = hero => ({hero,level:11,bag:[],talents:[],ult:0,fight:false})
export function change(plan, hero) {
  if (plan.hero===hero) return
  plan.hero = hero
  plan.ult = 0
  plan.talents = plan.talents.map(id => talentOf[id]?.who ? undefined : id) // what only the other figure can do
}
// The wave in which you reach a level
export const waveOf = level => Math.max(1,Math.ceil(need(level)-1e-9))
const all = new Set(combos.map(c => c.id)) // none of them is a surprise here

// The game with everything from the plan
export function build(plan, {width = 960, height = 570, random = Math.random, mastered = false, moon = 2} = {}) {
  const g = newGame(width,height,random,{hero:plan.hero,practice:waveOf(plan.level),known:all,mastered,moon})
  for (const {id,up,form} of plan.bag) {
    const places = g.bag.length, b = put(g,id)
    if (g.bag.length>places) b.up = up // in a backpack it is as strong as the backpack
    const at = g.bag.find(x => x===b || x.mate===b)
    if (form && at.up>=top && !g.woken) { at.live = {form}; g.woken = id }
  }
  g.talents = plan.talents.filter(Boolean).map(id => ({id}))
  g.equip(plan.ult ?? 0)
  g.refresh()
  g.hero.hp = g.hero.max
  return g
}

// Where everyone stands, as a share of the field: the big dummy on one side, the small ones on the other
const post = [.8,.5], row = [[.3,.24],[.24,.44],[.36,.45],[.31,.8],[.53,.15],[.6,.84]], stones = [[.46,.76,30],[.67,.22,34]]

// The dummies. Whoever falls comes back, and when all small ones are down the next round starts like a new wave.
export function yard(g, fight = false) {
  const {harm} = g, flat = g.width>g.height, at = ([x,y]) => flat ? {x:x*g.width,y:y*g.height} : {x:(1-y)*g.width,y:(1-x)*g.height}
  let small = [], big = null, gone = 0, rest = 0, shot = 1.5, blow = 3, sum = 0, from = 0, last = -9
  g.harm = (o, n, kind, crit) => {
    const done = harm(o,n,kind,crit)
    if (done>0) {
      if (g.time-last>2.5) { sum = 0; from = g.time } // a new fight after a break
      sum += done
      last = g.time
    }
    return done
  }
  function round() {
    g.clock = 0
    g.clean = true
    for (const [b,on] of g.on) on.wave?.(g,b)
    small = row.map(p => g.call('dummy',at(p))) // with as much life as a normal enemy of this wave
  }
  g.rocks = stones.map(p => ({...at(p),r:p[2],turn:g.random()}))
  round()
  return {
    // Damage per second in this fight, or in the last one
    rate:() => sum/Math.max(1,last-from),
    step(dt) {
      if (!(big?.hp>0) && (gone -= dt)<=0) {
        // As much life as a boss of this wave. It is one for every item, only that it has no second phase.
        big = g.call('dummy',{...at(post),life:tune.boss(g.wave),extra:{boss:true,phase:1,r:38}})
        gone = 1.4
      }
      if (!small.some(o => o.hp>0)) {
        if (!rest) { rest = 1.1; for (const [b,on] of g.on) on.clear?.(g,b) }
        else if ((rest -= dt)<=0) { rest = 0; round() }
      }
      if (!fight) return
      if ((shot -= dt)<=0) {
        shot = .9
        const o = g.pick(small.filter(o => g.ready(o) && !(o.stun>0) && !o.reel))
        if (o) g.fire({o,x:o.x,y:o.y,a:angle(o,g.hero),speed:220,hit:.6})
      }
      if ((blow -= dt)<=0) {
        blow = 4
        if (big && g.ready(big)) g.warn({o:big,tx:g.hero.x,ty:g.hero.y,r:70,end:1,hit:1.1})
      }
    }
  }
}
