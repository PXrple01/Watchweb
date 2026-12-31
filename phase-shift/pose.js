// Where your figure looks and how far it is with an attack or an ability. It only reads the rules and changes nothing
// in them. The flat drawing and the 3D version both ask here, so that a figure looks to the same side in both.
//
// As in League: it turns to what it shoots at and stays like that until it walks again, then it looks where it walks.
// All moments come from how long the rules still wait, so an attack always fits between two shots, however fast they are.
import { angle, clamp, dist, wrap } from './math.js'

export const quick = .07 // a shot out of nothing: for so long the figure still has to get ready, the shot shows itself after that
const quake = .6 // the time between two quakes of the landslide, see heroes.js
// How long before a shot it begins to get ready, how long after a cast the body belongs to it
export const windup = gap => Math.min(.26,gap*.55)
export const casting = (key, pause) => clamp(pause*.8,.16,key==='r' ? .85 : key==='d' ? .3 : .5)

const seen = new WeakMap()
const abilities = ['fury','scope','cuts','oath','fort']

export function pose(g) {
  const {hero} = g, now = g.time, cd = hero.cd ?? {}
  let s = seen.get(g)
  if (!s) seen.set(g,s = {at:now,x:hero.x,y:hero.y,cd:{...cd},aim:hero.look ?? Math.PI/2,way:0,wx:0,wy:0,left:false,shots:0,shot:-9,gap:1,late:0,ready:0,acts:0,act:'',cast:-9,long:.5,hold:'',slam:-9})
  const past = now-s.at

  // What it has just done: the rules only count down how long something takes to be ready again
  for (const [k,v] of Object.entries(cd)) {
    if (!(v>(s.cd[k] ?? 0)+.02)) continue
    if (k==='aa') Object.assign(s,{shots:s.shots+1,shot:now,gap:v,late:s.ready>.6 ? 0 : quick})
    else Object.assign(s,{acts:s.acts+1,act:'qrd'.includes(k) ? k : 'skill',cast:now,long:casting(k,v)})
  }
  s.cd = {...cd}

  // Where it walks. Only its own steps count, not when enemies push it around.
  const o = g.focus && g.ready(g.focus) ? g.focus : null, far = o ? dist(o,hero)-g.v.range-o.r : 0
  const steps = !!g.goal || !!o && far>0 && !!g.chase, free = !(hero.stun>0) && !(hero.gone>0) && !hero.pull && !hero.dash
  if (past>0) {
    const dx = (hero.x-s.x)/past, dy = (hero.y-s.y)/past, fast = Math.hypot(dx,dy), k = 1-Math.exp(-past*22)
    if (steps && free && fast>12 && fast<1200) { s.wx += (dx/fast-s.wx)*k; s.wy += (dy/fast-s.wy)*k; if (Math.hypot(s.wx,s.wy)>.3) s.way = Math.atan2(s.wy,s.wx) }
    else if (!steps) s.wx = s.wy = 0
  }
  Object.assign(s,{at:now,x:hero.x,y:hero.y})

  // How long until the next shot. Who walks up to an enemy is ready when it comes into range.
  const soon = !o || !free || g.goal && !g.v.run ? 99 : far<=0 ? 0 : g.chase && !g.goal ? far/(155*(1+g.v.ms/100)) : 99
  let left = Math.max(cd.aa ?? 0,soon), since = now-s.shot, gap = 1/g.v.rate, shots = s.shots, big = 0
  const cast = now-s.cast

  // Some ultimate abilities keep it busy for a while
  const p = g.pets.find(p => p.left>0 && abilities.includes(p.kind)), hold = p?.kind ?? ''
  if (s.hold==='scope' && hold!=='scope') Object.assign(s,{big:now,aim:s.aim}) // the great arrow has left the bow
  if (s.hold==='oath' && hold!=='oath') s.slam = now // everything he has blocked comes back
  s.hold = hold
  if (hold==='fury' || hold==='cuts') { shots = p.n ?? 0; gap = p.gap; since = now-(p.shot ?? -9); left = Math.max(0,gap-since) }
  if (hold==='scope') { left = p.left; since = 9; gap = 1 }
  if (now-(s.big ?? -9)<.5) { since = now-s.big; gap = 1.1; big = 1; left = 9 }
  let slam = now-s.slam
  if (hold==='fort') { const e = 6-p.left-.05, i = clamp(Math.round(e/quake),0,(p.n ?? 1)-1); slam = e-i*quake }

  const late = since<s.late && !hold && !big ? s.late : 0, before = hold==='scope' ? .7 : windup(gap)
  const draw = late ? since/late : clamp(1-left/before,0,1)
  s.ready = draw

  // Where it looks. Whatever came last counts: a shot, an ability, or a step.
  const fights = soon<.35, casts = cast<Math.min(.26,s.long*.6) && !(since<cast && cast>.1)
  if (p?.a!==undefined && hold!=='fort') s.aim = p.a
  else if (big) s.aim = s.aim
  else if (casts) s.aim = hero.look ?? s.aim
  else if (fights) s.aim = angle(hero,o)
  else if (since<Math.min(.17,gap*.6)) s.aim = hero.look ?? s.aim
  else if (steps && free) s.aim = s.way
  s.aim = wrap(s.aim)
  if (Math.abs(Math.cos(s.aim))>.12) s.left = Math.cos(s.aim)<0
  // on: it stands ready to attack. since: how long ago the shot has left its hands
  const on = !!hold && hold!=='fort' || !!big || fights || since<(steps ? .17 : .7)
  return {aim:s.aim,left:s.left,on,draw,since:late ? 9 : since-(since<2 && !hold && !big ? s.late : 0),gap,shots,big,late:s.late,shot:s.shot,acts:s.acts,act:s.act,cast,long:s.long,hold,slam}
}
