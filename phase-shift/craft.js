// How an item is written down, and small helpers for what it does. The items are in items.js, small.js
// and large.js.
//
// One row: id, German name, English name, price, values, what it is made of (short names of parts or the
// ids of other items), German text, English text, what it does. In there b is the item in your bag. It
// keeps its own counters, mostly b.n and b.t. Everything in b is stored with the run, so never put an
// enemy in there.
//
// When game.js calls them:
// stat, more, turn: when the values are added up · tick: always · wave, clear: start and end of a wave
// aim: more chance for a crit · shot: an attack flies off · strong: factor for it · hit: it has landed
// cast: Q, W, E or R was used · skill: such an ability has landed · flash: after D · mul: factor for all damage
// round: the last word about a number · dealt: any damage · after: the same if the enemy still stands
// kill: an enemy is gone · hurt: a hit comes in, answers with what is left of it · wounded: after that
// close: a hit has just missed you · healed: you got life back · spill: more healing than you needed
// born: an enemy appears · low: under 30 % Health · save: at 0 life · walk: distance walked
// get: just bought · shop: the shop opens · sold: you sell another item · use: its own key
// copy: before everything is added up, for items that become like another one
//
// Cores make everything an item does stronger. A number such as {25+2} in the German text is 25 at first
// and 2 more with every upgrade. {} in the English text stands for the same number, {1} for the second.
// The rules read them with val(b) and val(b,1), so text and game always say the same. Damage, healing
// and shields without a number in the text take pow(b). What follows a | is only shown after an upgrade.
//
// Cursed items are the group fluch. What follows a ^ in the text is the price you pay. Every one of them has
// a combo that breaks the curse: then b.free is set and only the good half is left.
//
// What else a row can say at its end:
// key, cd, sound: it is used with a key · boot: shoes · secret: nobody sells it · trophy: only the shop
// after this boss has it · grown: something else becomes this item · count: how far it is, [now, goal]
// price: what it is worth more when you sell it · lends: another item sits in it that is not yours
import { TAU, ahead, clamp, dist } from './math.js'

export const byId = {} // every item, filled by items.js

const part = {ad:'kurzklinge',ap:'funkenstein',as:'flinkdolch',cr:'zielauge',ls:'blutzahn',hp:'rotglas',ar:'blechweste',rg:'moosperle',ha:'taktkugel',ms:'wanderschuhe'}

// Adds to a counter of the item. The values are added up again if it has changed.
export const grow = (g, b, n = 1, max = Infinity) => {
  const now = clamp((b.n || 0)+n,0,max)
  if (now!==b.n) { b.n = now; g.dirty = true }
}
// True once every few seconds
export const every = (b, dt, wait) => {
  b.t = (b.t ?? wait)-dt
  if (b.t>0) return false
  b.t += wait
  return true
}
export const cool = (b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) } // waits until it is ready again
export const again = (o, name, time, wait) => { if (o[name]>time) return false; o[name] = time+wait; return true }
// True with every nth time
export const nth = (b, n) => { b.n = ((b.n || 0)+1)%n; return !b.n }

// What an item does grows with its upgrades
export const val = (b, k = 0) => { const [n,step] = byId[b.id].grows[k]; return n+step*(b.up || 0) }
export const pow = b => 1+.08*(b.up || 0)
export const waits = (i, b) => i.cd*(1-.05*(b.up || 0)) // seconds until an active item is ready again
export const about = (g, n) => Math.floor(n)+(g.chance(n%1) ? 1 : 0) // 1.4 is one, and sometimes two

export const row = (k, list) => list.map(([id,de,en,p,s,b,tde = '',ten = '',on = {},more]) => {
  const grows = [], mark = /\{([\d.]+)([+-][\d.]+)\}/g
  let at = 0
  const text = {de:tde.replace(mark,(_, n, step) => `{${grows.push([+n,+step])-1}}`),en:ten.replaceAll('{}',() => `{${at++}}`)}
  // power: there is something in it that has no number of its own in the text
  return {id,k,de,en,p,s,b:b ? b.split(' ').map(x => part[x] ?? x) : [],grows,power:Object.values(on).some(f => /\bpow\(/.test(f)),text,on,...more}
})
export const none = ['','']
// What every upgrade adds on top, so that it is always worth something
export const gifts = {mittel:{ad:2,ap:3,hp:15},angriff:{ad:4},magie:{ap:7},tank:{hp:45},extra:{hp:30,ms:1},koennen:{ha:4},trophaee:{dmg:.02},prisma:{dmg:.03},fluch:{dmg:.03}}

// --- Things on the field ----------------------------------------------------------------------------------

// Something that is with you as long as you carry the item. It is there again when it is missing.
export function mate(g, b, make) {
  if (g.pets.some(p => p.of===b)) return
  g.pets.push({of:b,stays:true,x:g.hero.x,y:g.hero.y,left:9,...make,tick:(g, p, dt) => { if (g.on.some(([x]) => x===b)) { p.left = 9; make.tick(g,p,dt) } else p.left = 0 }})
}
// A thing with the picture of an item: a round sticker with a thick outline
export const thing = (g, id, at, left, more) => { const p = {kind:'thing',id,x:at.x,y:at.y,r:15,left,life:left,...more}; g.pets.push(p); return p }
// Follows you a little behind
export function follow(g, p, dt, way = 2.6, far = 44, pull = 5) {
  const to = ahead(g.hero,(g.hero.look ?? 0)+way,far+g.hero.r), k = Math.min(1,dt*pull)
  p.x += (to.x-p.x)*k
  p.y += (to.y-p.y)*k
}
export const speed = g => Math.hypot(g.hero.vx,g.hero.vy)
export const still = g => speed(g)<25
// Pushes someone away from a place, or pulls towards it
export const shove = (g, o, a, way, fast = 560) => { if (!o.boss && !o.still && o.hp>0 && !o.dash) o.dash = {...ahead(o,a,way),speed:fast,left:way/fast+.1} }
// Nobody stands in for a boss, an elite enemy or something that never moves
export const plain = o => !o.boss && !o.elite && !o.helper && !o.still && !o.kind.count
export const magic = kind => kind!=='aa' && kind!=='item' // Q, the ultimate ability and active items
export const pure = (g, o, n) => g.harm(o,n,'pure') // exactly this much
export const own = (g, b) => g.pets.find(p => p.of===b) // the companion that belongs to an item
// A rabbit that everyone hunts until it goes off with a bang
export const rabbit = (g, from, a, left, n) => g.pets.push({kind:'rabbit',bait:true,x:from.x,y:from.y,a,r:11,left,life:left,tick:(g, p, dt) => {
  const hop = Math.abs(Math.sin((p.life-p.left)*7)), q = ahead(p,p.a,(50+190*hop)*dt), at = g.free(q.x,q.y,14)
  if (dist(q,at)>.5) p.a += 2.1
  Object.assign(p,at,{hop})
},end:(g, p) => { g.say('boom'); g.blast(p.x,p.y,102,n,'item','#ff8fc2') }})
// A paper tower that shoots at enemies
export const tower = (g, at, left, n) => g.pets.push({kind:'tower',...at,r:16,left,life:left,wait:.35,tick:(g, p, dt) => {
  const o = g.near(p,380)[0]
  if ((p.wait -= dt)>0 || !o) return
  p.wait = .38
  g.bolt(o,{x:p.x,y:p.y-30,first:false,r:4,speed:640,c:'#fff3dc',land:x => g.harm(x,n,'item')})
}})
// A train that races across the field on rails at this height. way: 1 to the right, -1 to the left
export function train(g, y, way, n) {
  const met = new Set(), life = (g.width+620)/1000
  g.say('charge')
  g.pets.push({kind:'train',x:way>0 ? -260 : g.width+260,y,way,r:32,left:life,life,tick:(g, p, dt) => {
    const from = {x:p.x-way*170,y}
    p.x += way*1000*dt
    for (const o of g.along(from,p,p.r)) if (!met.has(o)) { met.add(o); g.harm(o,n,'item'); g.stun(o,.5); g.say('thump') }
  }})
}
// The rock right next to you, or nothing. It gets a ring on the ground.
export const lean = g => g.lean = g.rocks.find(k => dist(k,g.hero)<k.r+g.hero.r+44) ?? null
// Who stands in the thickest crowd
export const thick = (g, r = 110) => alive(g).map(o => [g.near(o,r).length,o]).sort((a, b) => b[0]-a[0])[0]?.[1]
// What a small thing does, and what a big one does
export const bite = g => 12+.7*g.wave+.28*g.v.ad+.32*g.v.ap
export const smash = g => 55+2.2*g.wave+1*g.v.ad+1.05*g.v.ap
export const life = g => g.hero.hp/g.hero.max
// What may turn up anywhere: in every shop, in chests and as a present
export const common = i => !['saft','prisma','fluch'].includes(i.k) && !i.secret && !i.grown && !i.trophy
// What you can borrow: it needs no key and does not grow
export const loan = i => common(i) && !i.key && !i.boot && !i.seed && !i.lends && !i.holds && !i.count
// Enemies that are really there, without those that stand by for a moment
export const alive = g => g.foes.filter(g.ready)
export const ring = (n, run) => { for (let i = 0; i<n; i++) run(i/n*TAU,i) }
