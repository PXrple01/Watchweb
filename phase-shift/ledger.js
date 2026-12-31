// Keeps the books: how much damage every item has done in this run, and how much it has protected you.
// So you find the weakest one. The menus show it as a share of everything since you have the item.
//
// Damage counts for whoever made it: an item with its effects, everything it sends out and its combos
// (shared by the items of the combo), otherwise your figure. Items that only make others stronger get
// their part as well: once a second we look how much weaker you would be without each of them. Whoever
// made the hit has weight 1, everyone else as much as would be missing without him.
//
// Protection is what a hit would have cost you: held back by Armor, by shields and by items, taken by
// extra Health, and everything that heals you.
//
// b.did of an item: {hit, held, from}. from: what the whole run had when the item came. g.did is that sum.
import { living } from './awake.js'
import { placesOf } from './combos.js'
import { grown } from './scales.js'

// What can do something on the field. The rest only answers with a number.
const acts = ['tick','wave','clear','shot','hit','cast','skill','land','flash','dealt','after','kill','hurt','wounded','close','healed','spill','born','low','save','walk','use','core']
const flat = ['wide','size','crit','time'] // numbers of an ability that say nothing about its damage

export function ledger(g) {
  let maker = null, mine = new Map(), cuts = {}, shields = []
  const wraps = new WeakMap()
  const book = {}

  // Everything that happens in run belongs to b, also what it sends out for later
  const as = book.as = (b, run, ...rest) => {
    const before = maker, pets = g.pets.length, bolts = g.bolts.length, plans = g.plans.length, mines = g.mines.length
    maker = b ?? null
    try { return run(...rest) } finally {
      if (maker) {
        for (let i = pets; i<g.pets.length; i++) g.pets[i].maker ??= maker
        for (let i = bolts; i<g.bolts.length; i++) g.bolts[i].maker ??= maker
        for (let i = plans; i<g.plans.length; i++) g.plans[i].maker ??= maker
        for (let i = mines; i<g.mines.length; i++) g.mines[i].maker ??= maker
      }
      maker = before
    }
  }
  book.maker = () => maker

  // The same list as before, only that everyone in it signs for what he does
  book.sign = list => list.map(([b,on,i]) => {
    let own = wraps.get(b)
    if (!own) wraps.set(b,own = new Map())
    let signed = own.get(on)
    if (!signed) {
      signed = Object.create(on)
      for (const k of acts) if (on[k]) signed[k] = (...x) => as(b,on[k],...x)
      own.set(on,signed)
    }
    return [b,signed,i]
  })

  // Whose counters are whose
  book.sort = () => {
    mine = new Map()
    for (const b of g.bag) {
      b.did ??= {hit:0,held:0,from:[g.did.hit,g.did.held]}
      for (const x of [b,b.mate,...b.live ? living(b).map(([x]) => x) : []]) if (x) mine.set(x,[b])
    }
    for (const c of g.pairs) {
      const team = placesOf(g.bag,c).map(i => g.bag[i])
      for (const k of [c.id,c.id+' 2']) if (g.links[k]) mine.set(g.links[k],team)
    }
  }

  // How strong you are with these values, in four ways to do damage
  function force(v) {
    const crit = 1+Math.min(100,v.cr)/100*(v.cd/100-1), all = v.dmg*100/(100+40*(1-v.pen)), {q,r} = g.kit.scales
    const skill = (s, k) => all*v.cool**-1*(q.crit ? 1+Math.min(100,v.cr)/100*(Math.max(100,grown(k==='q' ? s.crit : q.crit,v,g.wave))/100-1) : 1)*Object.keys(s).filter(k => !flat.includes(k)).reduce((n, k) => n*Math.max(.01,grown(s[k],v,g.wave)),1)
    return {aa:all*crit*v.ad*v.rate,q:skill(q,'q')*(1+v.fan)*(1+v.back),r:skill(r,'r'),item:all*(20+g.wave+.45*(v.ad+v.ap))}
  }
  // What would be missing without each item
  let next = 0
  book.weigh = now => {
    if (!now && g.time<next) return
    next = g.time+1
    const full = force(g.v), list = g.bag.map(b => { const v = g.values(g.bag.filter(x => x!==b)); return [b,v,force(v)] })
    cuts = {}
    for (const k in full) cuts[k] = list.map(([b,,f]) => [b,1-f[k]/full[k]]).filter(([,w]) => w>.001)
    cuts.healing = list.map(([b,v]) => [b,1-v.healing/g.v.healing]).filter(([,w]) => w>.001)
    for (const k of ['ar','hp','ls','rg']) {
      const more = list.map(([b,v]) => [b,Math.max(0,g.v[k]-v[k])]), sum = Math.max(g.v[k],more.reduce((n, [,m]) => n+m,0))
      cuts[k] = sum>0 ? more.map(([b,m]) => [b,m/sum]).filter(([,w]) => w>0) : []
    }
  }

  const give = (to, k, n) => { for (const b of to ?? []) if (b.did) b.did[k] += n/to.length }
  function split(k, n, from, others) {
    const sum = others.reduce((s, [,w]) => s+w,1)
    give(mine.get(from),k,n/sum)
    for (const [b,w] of others) give(mine.get(b),k,n*w/sum)
  }
  // Damage to an enemy. boosts: [counters, factor] of everyone who made this one hit harder
  book.hit = (n, kind, boosts) => {
    if (!(n>0) || n===Infinity) return
    g.did.hit += n
    split('hit',n,maker,[...cuts[g.biting ? 'q' : kind] ?? cuts.item ?? [],...(boosts ?? []).map(([b,f]) => [b,1-1/f])])
  }
  // Protection. by: a value that did it, otherwise it was the maker
  book.held = (n, by) => {
    if (!(n>0) || n===Infinity) return
    g.did.held += n
    if (cuts[by]) for (const [b,w] of cuts[by]) give(mine.get(b),'held',n*w)
    else split('held',n,by ?? maker,cuts.healing ?? [])
  }
  // A shield only counts once it catches something
  book.shield = n => { if (!g.hero.guard) shields = []; if (n>0) shields.push([maker,n]) }
  book.caught = (n, all) => {
    if (!(n>0)) return
    const part = n/all
    for (const s of shields) { book.held(s[1]*part,s[0]); s[1] *= 1-part }
    shields = shields.filter(([,n]) => n>.01)
  }
  return book
}

// What an item has done: damage and protection, and their shares of everything since you have it.
// guards: it is there to protect you
export function deeds(g, b) {
  const {hit,held,from} = b.did ?? {hit:0,held:0,from:[g.did.hit,g.did.held]}, part = (n, all) => all>0 ? Math.min(1,n/all) : 0
  const a = part(hit,g.did.hit-from[0]), c = part(held,g.did.held-from[1])
  return {hit,held,part:a,cover:c,guards:c>a,some:g.did.hit>from[0]}
}
