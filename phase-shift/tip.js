// The star in the shop: which card makes you strongest right now?
//
// The numbers alone do not tell, so every card has to fight. A copy of your figure with your items, your
// upgrades and this card stands between practice dummies for a few seconds, out of sight. What counts is
// how much damage it does and how long it would last, and a little what the card costs.
import { inside } from './combos.js'
import { newGame } from './game.js'
import { byId } from './items.js'
import { angle, dist } from './math.js'
import { bagWith, block, cost, freeKey } from './shop.js'

const seconds = 12, step = 1/40
// Where the dummies stand around you: some close, some further away
const places = [[72,-28],[-84,46],[26,98],[186,-64],[-168,-96],[226,112],[-52,-186]]
const dice = n => () => (n = n*16807%2147483647)/2147483647

// How strong you are with this bag. fresh: the item you have just got · once: use it once, if it is an active one
export function strength(g, bag, fresh, once) {
  const t = newGame(960,570,dice(11),{hero:g.kit.id,mastered:g.mastered,practice:g.wave+1}), h = t.hero, slots = places.map(() => ({wait:0}))
  Object.assign(t,JSON.parse(JSON.stringify({bag,talents:g.talents,extra:g.extra,juice:g.juice,self:g.self})),{rocks:[],par:1e9})
  const own = fresh && inside(t.bag).find(b => b.id===fresh)
  if (own) { if (byId[fresh].key) own.key = freeKey(t.bag); byId[fresh].on.get?.(t,own) }
  t.refresh()
  let key = once && own?.key, dealt = 0, lost = 0, hits = 0, walk = 0, side = 1
  const harm = t.harm, use = (key, o) => t.cast(key,o)
  t.harm = (o, n, kind, crit) => { const done = harm(o,n,kind,crit); dealt += done; return done }
  for (const [b,on] of t.on) on.wave?.(t,b)
  h.hp = h.max
  for (let time = 0; time<seconds; time += step) {
    slots.forEach((s, i) => { // whoever falls is replaced a moment later
      if (s.o?.hp>0 || (s.wait -= step)>0) return
      if (s.o) { s.o = null; s.wait = .3; return }
      s.o = t.call('dummy',{x:480+places[i][0],y:285+places[i][1],born:0})
    })
    h.hp = h.max*.7
    if (time>hits*.5+.8) { hits++; t.hurt(.5,slots[hits%places.length].o,{shot:hits%2>0,how:hits%2 ? 'shot' : 'touch'}) }
    const close = t.near(h,1e3), [o] = close
    if (o) {
      if (key && time>1) { use(key,o); key = undefined }
      if (h.cd.q<=0) use('q',close[Math.min(1,close.length-1)])
      if (h.cd.d<=0 && time>2) use('d',{x:480-(h.x-480)*.6,y:285-(h.y-285)*.6})
      // Attack, then a step to the side until the next attack is ready
      const far = dist(h,o)>t.v.range+o.r
      if (h.cd.aa<=.02 || far) { t.focus = o; t.chase = true; t.goal = null }
      else if ((walk -= step)<=0) { walk = .3; side *= -1; const a = angle(h,o)+Math.PI/2*side; t.goal = t.point(h.x+Math.cos(a)*40+(480-h.x)*.1,h.y+Math.sin(a)*40+(285-h.y)*.1) }
    }
    t.tick(step)
    t.sounds.length = t.fx.length = 0
    if (t.state!=='fight') break
    lost += h.max*.7-h.hp
  }
  // Twice the damage counts as much as half of the life lost
  return Math.log(1+dealt)-Math.log(.02+Math.max(0,lost)/h.max/seconds)
}

// The strength with every card you could buy now, one after the other, so that nothing stands still meanwhile
export function* think(g) {
  const now = strength(g,g.bag)
  let best = -1, most = .02
  yield
  for (const [at,c] of g.shop.cards.entries()) {
    if (c.sold || block(g,c.id,c.free)) continue
    const {price,use} = cost(g,c.id,c.free), bag = bagWith(g,c.id,use,c.up), i = byId[c.id]
    let n = strength(g,bag,c.id)
    // An active item helps you only now and then
    if (i.key) { yield; n += (strength(g,bag,c.id,true)-n)*Math.min(1,seconds/i.cd) }
    // For the same help a cheap one is better: there is more left for the next one
    const gain = (n-now)/Math.sqrt(Math.max(200,price)/1000)
    if (gain>most) { most = gain; best = at }
    yield
  }
  return best
}
export function best(g) { const run = think(g); for (;;) { const {done,value} = run.next(); if (done) return value } }
