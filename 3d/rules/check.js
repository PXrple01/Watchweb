// The big test: every item, combo, upgrade, ult, enemy and special wave once, played by itself. Not part of the game.
// tools/all.gd plays it in Godot and make/check.mjs in node, so you can see that both come to the same end.
import './main.js'
import { forms, offers } from '../../phase-shift/awake.js'
import { combos, inside } from '../../phase-shift/combos.js'
import { kinds } from '../../phase-shift/foes.js'
import { newGame } from '../../phase-shift/game.js'
import { heroes } from '../../phase-shift/heroes.js'
import { byId, items } from '../../phase-shift/items.js'
import { build, newPlan, yard } from '../../phase-shift/practice.js'
import { places } from '../../phase-shift/places.js'
import { toolKeys, top } from '../../phase-shift/shop.js'
import { talents } from '../../phase-shift/talents.js'
import { twists } from '../../phase-shift/twists.js'
import { ways } from '../../phase-shift/ways.js'
import { angle, wrap } from '../../phase-shift/math.js'
import { pose } from '../../phase-shift/pose.js'
import { main, shown } from './picture.js'

const dice = seed => () => { seed = seed*16807%2147483647; return (seed-1)/2147483646 }
const who = i => heroes[i%heroes.length].id, large = i => !['teil','klein','saft'].includes(i.k)
const cases = [], add = (group, id, name, seconds, start) => cases.push({group,id,name,seconds,start})
const drill = plan => { const g = build({...newPlan(plan.hero),level:14,...plan},{random:dice(7)}), y = yard(g,true); g.step2 = y.step; return g }

items.forEach((i, n) => {
  const form = large(i) ? offers({id:i.id})[n%3] : undefined
  add('items',i.id,i.de,5,() => drill({hero:who(n),bag:[{id:i.id,up:top}]}))
  if (form) add('awake',i.id+'+'+form,i.de,4,() => drill({hero:who(n+1),bag:[{id:i.id,up:top,form}]}))
})
combos.forEach((c, n) => add('combos',c.id,c.de,3,() => drill({hero:who(n),bag:c.need.map(id => ({id,up:0}))})))
for (const x of talents) for (const h of heroes) if (!x.who && h.id===who(talents.indexOf(x)) || x.who===h.id) add('upgrades',x.id,x.de,4,() => drill({hero:h.id,talents:[x.id]}))
for (const h of heroes) for (const ult of [0,1]) for (const level of [6,11,16]) add('ults',`${h.id}:${ult}:${level}`,[h.ult,h.other][ult].de,8,() => drill({hero:h.id,ult,level}))
// A run in a certain wave
function fight(wave, change) { const g = newGame(960,570,dice(wave*31+5),{hero:who(wave)}); g.second = 0; g.wave = wave-1; change?.(g); g.next(); return g }
function duel(id, level) {
  const kind = kinds[id], g = fight(Math.max(kind.from ?? 40,[12,30,60][level-1]))
  g.bossWave = !!kind.boss
  Object.assign(g,{foes:[],queue:[],plans:[{waits:true,left:1e9,run() {}}],warns:[],twist:null})
  g.refresh()
  if (id==='moon') { g.seen = g.call('sun',{level,extra:{boss:true,phase:1}}).mate; return g } // they always come together
  g.seen = g.call(id,{level,extra:kind.boss ? {boss:true,phase:1} : undefined})
  return g
}
for (const k of Object.values(kinds)) for (const level of k.from ? [1,2,3] : [1]) add(k.from || k.id==='dummy' ? 'enemies' : 'bosses',`${k.id}:${level}`,k.de,k.from ? 6 : 16,() => duel(k.id,level))
for (const x of twists) add('waves',x.id,x.de,8,() => fight(Math.max(x.from+(x.from%5===4 ? 2 : 1),12),g => { g.told = twists.filter(y => y!==x).map(y => y.id); g.way = {...ways[1]}; const {random} = g; g.random = () => { g.random = random; return 0 } }))
for (const w of ways.filter(w => !w.room)) add('rooms',w.id,w.de,6,() => fight(23,g => { g.way = w }))
// Very strong hits: whoever survives them reels. Here some different ones do it again and again.
add('hits','reel','Taumeln',6,() => {
  const g = fight(24,g => { g.way = {...ways[1]} })
  Object.assign(g,{foes:[],queue:[],plans:[{waits:true,left:1e9,run() {}}],warns:[],twist:null})
  g.hero.x = 480; g.hero.y = 300
  const list = ['hound','cannon','crystal','sniper','healer','swarm'].filter(id => kinds[id]).map((id, i) => g.call(id,{x:480+Math.cos(i)*(150+i*8),y:290+Math.sin(i)*(120+i*6),born:0}))
  // One after the other. The next round only comes when all of them have rested.
  g.step2 = () => { g.focus = null; list.forEach((o, i) => { if (g.at60%220!==12+i*22) return; o.hp = o.max; g.harm(o,o.max*.5,'pure'); if (!o.reel) faults.add(o.id+' does not reel') }) }
  return g
})
// Every figure stands, attacks, walks and casts, slow and as fast as it can. tools/all.gd makes a film of it.
for (const h of heroes) add('moves','moves-'+h.id,h.de,13,() => {
  const g = drill({hero:h.id,ult:0}), o = (g.foes = [],g.call('dummy',{x:480,y:290,born:0})), {hero} = g, far = Math.min(230,g.v.range*.8), at = (a, d = far) => ({x:o.x+Math.cos(a)*d,y:o.y+Math.sin(a)*d})
  g.step2 = null
  Object.assign(hero,at(2.6))
  g.alone = t => {
    const s = t/60, walk = a => { g.focus = null; g.goal = at(a) }, hit = () => { g.focus = o; g.chase = true; g.goal = null }
    o.hp = o.max; hero.hp = hero.max; o.x = 480; o.y = 290
    g.v.rate = s<4.6 ? 2.4 : 7; g.v.run = s>7 // twice as fast as it is in League, and after that also while it walks
    if (s<1.5 || s>=4.6 && s<5.8) hit()
    else if (s<3.4) t%34<18 ? walk(2.6+s*1.3) : hit() // walks, shoots, walks
    else if (s<4.6) { hit(); if (t%40===10) { hero.cd.q = 0; g.cast('q',o) } }
    else if (s<7) { hit(); if (t%16===10) { hero.cd.q = 0; g.cast('q',o) } } // almost no cooldown
    else if (s<9) { g.goal = at(.6+(s-7)*2.4); g.focus = o }
    else if (hero.cd.r<=0) { hit(); g.cast('r',o) }
    const p = pose(g), off = Math.abs(wrap(p.aim-angle(hero,o)))
    if (t>6 && s<9 && now.shot!==p.shot && p.shot>0) { now.shot = p.shot; if (off>.2 && !(p.cast<.3)) faults.add('looks away while it shoots') }
    if (s>2.5 && s<3.4 && t%34===12 && Math.abs(wrap(p.aim-Math.atan2(hero.vy,hero.vx)))>.8) faults.add('does not look where it walks')
  }
  return g
})
places.forEach((p, i) => add('places',p.id,p.de,2,() => fight(i*20+3)))

let g, now, own, faults, bag, result
// Writes the picture down, or says what went wrong with it
const seen = g => { try { const s = main.show(g,{own,name:o => String(o.kind.tag?.[0] ?? o.kind.de)}); JSON.stringify(s); return s } catch (e) { faults.add('no picture: '+e.message.split('\n')[0]+' '+(e.stack?.split('\n').filter(l => /at |@/.test(l)).slice(0,3).map(l => l.trim().split(' ')[1]).join('<') ?? '')); return null } }
const wrong = (g, s) => {
  for (const [what,list] of [['enemy',g.foes],['shot',g.shots],['hero',[g.hero]]]) for (const o of list) if (!Number.isFinite(o.x+o.y) || o.hp!==o.hp) faults.add(what+' has no place')
  if (!Number.isFinite(g.hero.hp+g.score+g.purse+g.v.ad+g.v.hp)) faults.add('a value is no number')
  for (const k of ['ground','air']) { const {row,n} = main[k]; if (n*20>row.length) faults.add('too many strokes'); for (let i = 0; i<Math.min(n*20,row.length); i++) if (row[i]!==row[i]) { faults.add('a stroke has no place'); break } result.strokes = Math.max(result.strokes,n) }
  const text = JSON.stringify(s); if (/null,null|NaN|undefined/.test(text)) faults.add('undefined in the picture: '+/.{30}(null,null|NaN|undefined)/.exec(text)[0])
}
const acts = {
  cases:() => cases.map(({group,id,name,seconds}) => ({group,id,name,seconds})),
  // Starts a case
  begin({n}) {
    now = cases[n]; own = {}; faults = new Set(); result = {strokes:0,hurts:0,pressed:new Set(),sounds:new Set(),bodies:new Set()}
    g = now.start()
    bag = inside(g.bag)
    const {hurt} = g
    g.hurt = (...a) => { result.hurts++; return hurt(...a) }
    g.at60 = 0
    return null
  },
  // Plays it for some steps and answers with the last picture
  go({steps}) {
    let s
    for (let i = 0; i<steps; i++) {
      const t = g.at60++, o = g.near(g.hero,900).sort((a, b) => !!a.boss-!!b.boss)[0]
      if (g.alone) g.alone(t)
      if (g.hero.hp<g.hero.max*.35) g.hero.hp = g.hero.max*.5
      if (!g.alone) {
        if (o && t%4===0) g.focus = o
        if (o && t%15===0) for (const k of ['q','r',...toolKeys]) if (!(g.hero.cd[k]>0)) { g.cast(k,o); if (g.hero.cd[k]>0) result.pressed.add(k) }
        if (t%130===60) g.cast('d',{x:300+t%400,y:150+t%250})
        if (t%90===30) { g.focus = null; g.goal = {x:200+(t*37)%560,y:120+(t*53)%330} }
        if (g.seen?.boss && t===300) g.seen.hp = Math.min(g.seen.hp,g.seen.max*.49)
        if (g.seen && !g.seen.boss && t===280) g.harm(g.seen,g.seen.max*2,'item')
      }
      g.tick(1/60)
      g.step2?.(1/60)
      for (const x of g.sounds) result.sounds.add(x)
      g.sounds.length = 0
      if (i===steps-1 || i%3===2) { shown.g = g; s = seen(g); if (!s) break; for (const b of [...s.foes,...s.bodies,s.me]) result.bodies.add(b.id); wrong(g,s) }
    }
    if (!s) return {done:g.at60>=now.seconds*60 || faults.size>0}
    for (const k of ['ground','air']) phase3d.numbers[k] = main[k].row.subarray(0,Math.min(main[k].n*20,main[k].row.length))
    return {...s,ground:main.ground.n,air:main.air.n,size:main.size,done:g.at60>=now.seconds*60}
  },
  // How it went
  end() {
    const {group,id,name} = now, item = byId[id.split('+')[0]], out = {group,id,name,faults:[...faults],strokes:result.strokes,hurts:result.hurts,pressed:[...result.pressed],sounds:[...result.sounds],bodies:[...result.bodies]}
    g.refresh()
    out.score = Math.round(g.did.hit)
    if (item) {
      const b = bag.find(b => b.id===item.id), top = g.bag.find(x => x===b || x.mate===b), less = g.values(g.bag.filter(x => x!==top))
      out.hit = Math.round(top?.did?.hit ?? 0); out.held = Math.round(top?.did?.held ?? 0)
      out.values = Object.keys(g.v).filter(k => typeof g.v[k]==='number' && Math.abs(g.v[k]-less[k])>1e-6)
      out.kind = item.k
    }
    if (group==='combos') out.on = g.pairs.some(c => c.id===id)
    if (g.seen) { out.fell = !(g.seen.hp>0); out.phase = g.seen.phase ?? 1 }
    if (group==='waves') { out.on = g.twist?.id===id; if (!out.on) out.faults.push('the wave did not come') }
    if (group==='combos' && !out.on) out.faults.push('the combo is not there')
    return out
  }
}
const {ask} = phase3d
phase3d.ask = (name, values) => acts[name] ? JSON.stringify(acts[name](JSON.parse(values || '{}')) ?? null) : ask(name,values)
