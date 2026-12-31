// A test player for Phase Shift. It plays whole runs without a page and shows how hard the game is.
//   node checks/phase.mjs [runs] [skill 0 to 1] [style] [first wave] [figure] [moon 0 to 2]
// It only sees what you see: warnings, shots and enemies, and it needs a moment to react.
import { finale, newGame, tune } from '../phase-shift/game.js'
import { offers } from '../phase-shift/awake.js'
import { byId } from '../phase-shift/items.js'
import * as shop from '../phase-shift/shop.js'
import { choices } from '../phase-shift/map.js'
import { leaveRoom, options, pick } from '../phase-shift/rooms.js'
import { heroes } from '../phase-shift/heroes.js'
import { wayOf } from '../phase-shift/ways.js'
import { ahead, angle, dist, near } from '../phase-shift/math.js'
import { best as starred } from '../phase-shift/tip.js'

export const dice = seed => () => (seed = seed*16807%2147483647)/2147483647

// How much each value is worth to a style. The style star always buys the card with the star.
const styles = {
  ad:{ad:1,as:1,cr:1,ls:1.1,hp:.6,ar:.6,ap:.1,ha:.2,rg:.4,ms:.4,angriff:2.4,magie:.3,tank:.9,koennen:.9,extra:.5},
  ap:{ap:1,ha:1.1,ad:.2,as:.3,cr:.1,ls:.2,hp:.7,ar:.6,rg:.4,ms:.4,angriff:.4,magie:2.4,tank:.9,koennen:2,extra:.5},
  tank:{hp:1.1,ar:1.1,rg:1,ad:.8,as:.7,cr:.3,ls:.8,ap:.2,ha:.4,ms:.4,angriff:.9,magie:.4,tank:2.4,koennen:1,extra:.5},
  mix:{ad:.8,as:.8,cr:.7,ls:.9,hp:.8,ar:.8,ap:.6,ha:.6,rg:.6,ms:.5,angriff:1.5,magie:1.3,tank:1.5,koennen:1.5,extra:.7}
}
const plain = {teil:0,klein:.6,mittel:1.4,trophaee:2.6,prisma:6,fluch:3} // the same for every style
const unit = {ad:12,ap:20,as:12,cr:10,ls:4,hp:150,ar:20,rg:3,ha:10,ms:8}

export function shopper(g, style) {
  const like = styles[style] ?? styles.mix
  const worth = id => { const i = byId[id]; return Object.entries(i.s).reduce((n, [k,v]) => n+v/unit[k]*like[k],0)+(plain[i.k] ?? like[i.k]*(i.p>2000 ? 1.6 : 1)) }
  if (g.state==='melt') { // the two weakest ones make room together
    const list = g.bag.map((b, at) => at).filter(at => shop.canMelt(g.bag[at])).sort((a, b) => worth(g.bag[a].id)-worth(g.bag[b].id))
    if (!shop.melt(g,list[0],list[1])) throw new Error('Could not melt')
  }
  if (g.state==='prize') {
    if (!g.prize) shop.openPrize(g)
    const id = [...g.prize].sort((a, b) => worth(b)-worth(a))[0]
    const weak = g.bag.map((b, n) => [byId[b.id].k==='prisma' ? 99 : worth(b.id),n]).sort((a, b) => a[0]-b[0])[0]
    if (!shop.take(g,id,g.bag.length>=shop.places(g) ? weak[1] : -1)) throw new Error('Could not take '+id)
    if (g.state!=='shop') return // the gift before the first wave
  }
  if (!g.shop) shop.openShop(g)
  for (let n = 0; n<14; n++) {
    const cards = g.shop.cards.map((c, at) => ({...c,at})).filter(c => !c.sold)
    const best = cards.map(c => ({...c,why:shop.block(g,c.id,c.free),w:c.free ? 99 : worth(c.id)/Math.sqrt(shop.cost(g,c.id).price)})).sort((a, b) => b.w-a.w)
    const star = style==='star' ? starred(g) : -1, now = star>=0 ? {at:star} : best.find(c => !c.why && (byId[c.id].k!=='teil' || g.wave<35))
    if (now) { shop.buy(g,now.at); continue }
    // Full bag: change the weakest item if a clearly better one is there
    const weak = g.bag.map((b, at) => [byId[b.id].k==='prisma' ? 99 : worth(b.id),at]).sort((a, b) => a[0]-b[0])[0]
    const better = best.find(c => c.why==='full' && worth(c.id)>weak?.[0]*1.35 && byId[c.id].p-shop.sellPrice(g.bag[weak[1]])<g.purse)
    if (better) { shop.sell(g,weak[1]); continue }
    if (g.hero.hp<g.hero.max*.75 && g.purse>300 && shop.drink(g,'heiltrank')) continue
    if (g.wave>=15 && ['kraftsaft','lebenssaft'].some(id => !shop.drunk(g,id) && g.purse>1300 && shop.drink(g,id))) continue
    if (g.bag.length<shop.places(g) && g.shop.rolls<3 && g.purse>2600+shop.rollPrice(g)) { shop.roll(g); continue }
    if (g.bag.length>=shop.places(g)-1 && g.purse>shop.shardPrice(g)+300) {
      if (!shop.drink(g,'wertesplitter')) break
      const list = g.shop.shard.map((s, at) => [like[s.k]*s.n/({ad:12,ap:20,as:8,cr:5,hp:130,ar:12,ha:7,rg:3,ms:2})[s.k],at]).sort((a, b) => b[0]-a[0])
      shop.choose(g,list[0][1])
      continue
    }
    break
  }
  if (g.shop.shard) shop.choose(g,0)
  // Cores go into one item until it wakes up, then into the best ones first
  if (!g.woken) {
    const at = g.bag.map((b, at) => at).filter(at => shop.canUpgrade(g,at) || shop.canWake(g,at)).sort((a, b) => (g.bag[b].up || 0)-(g.bag[a].up || 0) || worth(g.bag[b].id)-worth(g.bag[a].id))[0]
    while (at!==undefined && shop.upgrade(g,at));
    if (at!==undefined && shop.canWake(g,at)) shop.wake(g,at,offers(g.bag[at])[1+Math.floor(g.random()*2)])
  }
  if (g.woken || g.wave>60)
  for (let n = 0; n<20; n++) {
    const at = g.bag.map((b, at) => at).filter(at => shop.canUpgrade(g,at)).sort((a, b) => worth(g.bag[b].id)-(g.bag[b].up || 0)*2-worth(g.bag[a].id)+(g.bag[a].up || 0)*2)[0]
    if (at===undefined || !shop.upgrade(g,at)) break
  }
  shop.leave(g)
}
// Chooses the way and what to do in the rooms, like someone who looks at the map for a moment
export function walker(g, random = g.random) {
  if (g.state==='ult') return void g.choose(Math.floor(random()*2))
  if (g.state==='talent') return void g.learn(g.offer[Math.floor(random()*3)])
  if (g.state==='map') {
    const tired = g.hero.hp<g.hero.max*.55
    const like = i => { const n = g.board.nodes[i], w = wayOf[n.kind]; return random()*2+(n.kind==='rest' ? tired ? 6 : 1 : w?.room ? 2 : 0)-(w ? ((w.m.hit ?? 1)-1)*(tired ? 9 : 4)+((w.m.life ?? 1)-1)*2 : 0)+(w?.m.core ?? 1)*.3+(w?.m.pts ?? 1) }
    g.go(choices(g).map(i => [like(i),i]).sort((a, b) => b[0]-a[0])[0][1])
    return
  }
  const open = options(g).map((o, i) => [o,i]).filter(([o]) => !o.off)
  if (open.length) pick(g,(g.hero.hp<g.hero.max*.6 && open.find(([o]) => o.en.includes('heal') || o.en.startsWith('Rest')) || open[Math.floor(random()*open.length)])[1])
  leaveRoom(g)
}

// skill 1 is a very good player, 0 a beginner. Like a person it reacts late, keeps only the most
// urgent things in mind, misjudges distances a little and can not change its mind all the time.
export function player(g, skill = .7, random = g.random) {
  const react = .42-.24*skill, slip = .16*(1-skill), aim = .12*(1-skill), mind = 3+Math.round(6*skill), beat = .1+.14*(1-skill), blur = 13*(1-skill), wrong = new WeakMap()
  let next = 0, blind = 0, threats = []
  const see = (o, p) => { // where p seems to be, seen from this threat
    if (!wrong.has(o)) wrong.set(o,[(random()*2-1)*blur,(random()*2-1)*blur])
    const [x,y] = wrong.get(o)
    return {x:p.x+x,y:p.y+y}
  }
  function look() {
    const h = g.hero, list = []
    for (const w of g.warns) if (w.time>=react) list.push(['warn',w,w.kind==='fan' ? w.left+.3 : w.left+(g.touches(w,h,30) ? 0 : .5)])
    for (const b of g.shots) {
      if (b.time<react*.6) continue
      const x = h.x-b.x, y = h.y-b.y, d = Math.hypot(x,y), to = (x*b.vx+y*b.vy)/(d || 1)
      if (to>20 || d<60 || b.turn) list.push(['shot',b,d/Math.max(60,to)])
    }
    for (const q of g.rings) list.push(['ring',q,Math.abs(dist(q,h)-q.r)/q.speed])
    for (const o of g.foes) {
      if (o.hp<=0 || o.gone>0) continue
      if (o.beams) list.push(['beams',o,o.beams[0]?.hot ? .2 : .6])
      if (o.laser && o.mate) list.push(['laser',o,.3])
      if (o.id==='whirl') list.push(['whirl',o,dist(o,h)/160])
    }
    threats = list.sort((a, b) => a[2]-b[2]).slice(0,mind)
  }
  function danger(at, t, r) { // how bad it is to be there in t seconds
    let bad = 0
    for (const [kind,o] of threats) {
      const p = see(o,at)
      if (kind==='warn') {
        if (o.kind==='fan') { for (let i = 0; i<o.n; i++) if (dist(o,p)<420 && Math.abs(Math.sin(angle(o,p)-o.a-(i-(o.n-1)/2)*o.step))*dist(o,p)<15 && Math.cos(angle(o,p)-o.a-(i-(o.n-1)/2)*o.step)>0) bad += .5 }
        else if (o.hit) {
          if (t>=o.left-.06 && t<o.left+.12 && g.touches(o,p,r+7)) bad += o.hit*10
          else if (t<o.left && g.touches(o,p,r)) bad += .4
        }
      } else if (kind==='shot') {
        const d = Math.hypot(o.x+o.vx*t-p.x,o.y+o.vy*t-p.y)
        if (d<o.r+r+9) bad += o.hit*9
        else if (d<o.r+r+26) bad += .5
      } else if (kind==='ring') {
        const d = dist(o,p), edge = o.r+o.speed*t*(o.home ? -1 : 1)
        if (Math.abs(d-edge)>o.w+r+6 || o.done || !o.home && edge>o.to) continue
        if (o.gap!==undefined && Math.abs(Math.atan2(Math.sin(angle(o,p)-o.gap),Math.cos(angle(o,p)-o.gap)))<o.wide/2-.1) continue
        bad += o.hit*9
      } else if (kind==='beams') {
        for (const l of o.beams ?? []) { const m = l.mid ?? o, a = angle(m,p)-(l.omega ?? o.omega ?? 0)*t; if (near(l.from ?? o,l,ahead(m,a,dist(m,p)),l.r+r+8)) bad += l.hot ? 9 : 5 }
      } else if (kind==='laser') {
        if (o.laser && near(o,o.mate,p,r+16)) bad += o.laser>1 ? 9 : 4
      } else if (Math.hypot(o.x+Math.cos(o.a)*o.speed*t*(o.fast || 1)-p.x,o.y+Math.sin(o.a)*o.speed*t*(o.fast || 1)-p.y)<o.r+r+12) bad += 8
    }
    for (const q of g.pools) if (dist(q,at)<q.r+r*.3 && t<q.left) bad += q.hit*3+q.slow
    for (const q of g.mines) if (dist(q,at)<q.r+r+14) bad += 5
    return bad
  }
  return function step() {
    const h = g.hero
    if (g.time<next || h.hp<=0) return
    next = g.time+beat
    if (g.time<blind) return
    look()
    if (random()<slip*.09) { blind = g.time+.5; return } // does not pay attention for a moment
    const speed = 155*(1+g.v.ms/100)*(h.slowLeft>0 ? 1-h.slow*g.v.grip : 1), r = g.body()
    const foes = g.foes.filter(o => g.ready(o)), target = foes.filter(o => o.kind.meet===undefined || o.boss).sort((a, b) => worth(b)-worth(a))[0] ?? foes.sort((a, b) => dist(h,a)-dist(h,b))[0]
    function worth(o) { return (o.id==='healer' || o.id==='warden' ? 90 : 0)+(o.id==='egg' ? 60 : 0)-dist(h,o)*.6-(o.high ? 100 : 0)+(o.hp<g.v.ad*2 ? 50 : 0) }
    const want = target ? Math.min(g.v.range-20,235) : 0
    let best, hold
    for (let i = -1; i<16; i++) for (const far of i<0 ? [0] : [1]) {
      const a = i/16*Math.PI*2, v = i<0 ? 0 : speed
      let bad = 0
      for (const t of [.12,.28,.45,.65,.9,1.2]) {
        const p = g.point(h.x+Math.cos(a)*v*t,h.y+Math.sin(a)*v*t,h.r)
        if (g.inRock(p.x,p.y,h.r*.6)) bad += .5
        bad += danger(p,t,r)*(t>.8 ? .6 : 1)
      }
      const end = g.point(h.x+Math.cos(a)*v*.7,h.y+Math.sin(a)*v*.7,h.r)
      let cost = bad*20
      if (target) cost += Math.abs(dist(end,target)-want)*.09
      for (const o of foes) { const d = dist(end,o)-o.r; if (d<95) cost += (95-d)*.12 }
      cost += Math.max(0,90-Math.min(end.x,end.y,g.width-end.x,g.height-end.y))*.08
      if (i<0) hold = {bad,cost}
      if (!best || cost<best.cost) best = {a,cost,bad,i}
    }
    // Flash if walking does not help any more
    if (best.bad>7.5 && h.cd.d<=0 && random()<.35+.6*skill) {
      let out
      for (let i = 0; i<16; i++) { const p = ahead(h,i/16*Math.PI*2,190), q = g.free(p.x,p.y,h.r), bad = [.05,.2,.4,.7].reduce((n, t) => n+danger(q,t,r),0); if (!out || bad<out.bad) out = {q,bad} }
      if (out.bad<best.bad-4) { g.cast('d',out.q); return }
    }
    for (const [b,,i] of g.on) if (b.key && h.cd[b.key]<=0 && target) {
      const close = foes.filter(o => dist(o,h)<300).length
      const guard = ['stille-sekunde','prallschild','rueckspultaste','doppelgaenger','windmauer'].includes(i.id)
      if (guard ? best.bad>7 || h.hp<h.max*.4 && hold.bad>3 : close>=Math.min(2,foes.length)) g.cast(b.key,target)
    }
    if (target && g.ult && h.cd.r<=0 && (target.boss || foes.filter(o => dist(o,h)<320).length>3)) g.cast('r',target)
    if (target && h.cd.q<=0 && dist(h,target)<700) {
      const t = dist(h,target)/1030, a = angle(h,target)+(random()-.5)*aim*2
      g.cast('q',ahead(h,a,300))
    }
    const canHit = target && dist(h,target)<=g.v.range+target.r
    if (canHit && h.cd.aa<=.04 && hold.bad<=best.bad+1.5) { g.focus = target; g.goal = null; return }
    if (best.i<0) { if (canHit) { g.focus = target; g.goal = null } else { g.focus = null; g.goal = null } return }
    g.focus = g.v.run && canHit ? target : null
    g.goal = g.point(h.x+Math.cos(best.a)*60,h.y+Math.sin(best.a)*60,h.r)
  }
}

export function run({seed = 1, skill = .7, style = 'mix', to = finale, first = 0, hero = 'hunter', map = true, mastered = false, moon, known, watch} = {}) {
  const random = dice(seed), g = newGame(960,570,random,{hero,map,mastered,known,moon,gift:map}), step = player(g,skill,dice(seed+77)), log = []
  g.calm = true
  let start = 0
  while (first && !map && g.wave<first) { g.foes = []; g.queue = []; g.wave = first-1; g.next() }
  for (let i = 0; i<60*60*150; i++) {
    if (g.state==='fight') {
      const {wave} = g
      step()
      g.tick(1/60)
      g.sounds.length = 0
      watch?.(g)
      if (g.wave!==wave) { log.push([wave,g.time-start]); start = g.time }
      continue
    }
    if (g.state==='dead' || g.state==='won' || g.wave>=to) break
    log.push([g.wave,g.time-start])
    start = g.time
    if (['map','room','talent','ult'].includes(g.state)) walker(g,dice(seed+g.wave)); else shopper(g,style)
  }
  return {g,log}
}

if (globalThis.process?.argv[1]?.endsWith('phase.mjs')) {
  const [runs = 8,skill = .7,style = '',first = 0,who = '',moon = 2] = process.argv.slice(2), ends = []
  for (let i = 0; i<+runs; i++) {
    const s = style || Object.keys(styles)[i%4], t = Date.now(), {g} = run({seed:i*7919+13,skill:+skill,style:s,first:+first,map:!+first,hero:who || heroes[i%6].id,moon:+moon})
    ends.push(g.wave)
    console.log(`${g.kit.id.padEnd(7)} ${s.padEnd(5)} wave ${String(g.wave).padStart(3)} ${g.state.padEnd(5)} ${String(g.score).padStart(7)} points, ${(g.time/60).toFixed(1)} min | life ${g.hero.max}, armour ${Math.round(g.v.ar)}, attack ${Math.round(g.v.ad)} x${g.v.rate.toFixed(1)}, crit ${Math.round(g.v.cr)}%, power ${Math.round(g.v.ap)}, damage x${g.v.dmg.toFixed(1)}, shards ${g.shards}, cores ${g.tally.cores}, up ${g.bag.map(b => b.up || 0).join('')}, combos ${g.tally.combos || 0} | ${g.bag.map(b => b.id).join(' ')} (${Date.now()-t} ms)`)
  }
  ends.sort((a, b) => a-b)
  console.log('waves reached:',ends.join(' '),'| middle',ends[ends.length>>1])
}
