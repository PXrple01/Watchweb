// The shop after every fifth wave and the choice after every 20th, without their looks.
// A place in the bag is {id, key, ...counters of the item}.
import { combos, inside } from './combos.js'
import { byId, items, worthOf } from './items.js'
import { shuffle } from './math.js'

export const slots = 7
export const has = (g, id) => inside(g.bag).some(b => b.id===id)
const copy = x => JSON.parse(JSON.stringify(x))
// The keys for active items, in the order they are handed out. R belongs to the ultimate ability.
export const toolKeys = ['w','e','1','2','3']
export const freeKey = bag => toolKeys.find(k => !inside(bag).some(b => b.key===k))
// A run that was stored when a large item still had R
export function sortKeys(bag) {
  for (const b of inside(bag)) if (b.key && !toolKeys.includes(b.key)) b.key = freeKey(bag)
}

// What it costs now. Parts you own lower the price and make room.
export function cost(g, id, free = false) {
  const i = byId[id], use = []
  if (free) return {price:0,use}
  let price = i.p
  for (const part of i.b) {
    const at = g.bag.findIndex((b, n) => b.id===part && !use.includes(n))
    if (at>=0) { use.push(at); price -= byId[part].p }
  }
  if (g.shop?.sale===id) price = Math.round(price*(100-(worthOf(g,'stammkarte',1) || 25))/1000)*10
  if (g.shop?.perk?.off) price = Math.round(price*(1-g.shop.perk.off)/10)*10
  return {price,use}
}
// How your values would be with it
export const trying = (g, id, use = cost(g,id).use) => g.values([...g.bag.filter((_, n) => !use.includes(n)),{id}])
// Why it can not be bought, or nothing
export function block(g, id, free) {
  const i = byId[id], {price,use} = cost(g,id,free), rest = g.bag.filter((_, n) => !use.includes(n))
  if (i.boot && inside(rest).some(b => byId[b.id].boot)) return 'boot'
  if (i.key && !freeKey(rest)) return 'keys'
  if (rest.length>=slots) return 'full'
  if (price>g.purse) return 'poor'
}
// Free rerolls come first, after that every one costs more than the last
const freeRolls = g => worthOf(g,'wuerfelbecher')+(g.shop.perk?.free || 0)
export const rollPrice = g => g.shop.rolls<freeRolls(g) ? 0 : Math.round((20+20*(g.shop.rolls-freeRolls(g)))*(1-worthOf(g,'stammkarte')/100))*10
export const sellPrice = (b, g) => (b.mate ? sellPrice(b.mate,g) : 0)+Math.round(byId[b.id].p*(byId[b.id].k==='prisma' ? .5 : g?.shop?.perk?.full ? 1 : .7)/10)*10
export const shardPrice = g => 750+250*g.shards

// Six cards: always something for attacks, for defence and for magic, and something that fits your parts
function deal(g) {
  const cards = [], n = g.wave/5, {random} = g
  const size = g.shop.perk?.cards ?? 6
  const open = i => !g.locked.has('item:'+i.id) && !['saft','prisma','fluch'].includes(i.k) && !cards.includes(i.id) && (i.k==='teil' || !has(g,i.id)) && !['boot','keys'].includes(block(g,i.id))
  const add = test => { const list = items.filter(i => open(i) && test(i)); if (list.length) cards.push(g.pick(list).id) }
  if (g.bag.some(b => byId[b.id].k==='teil')) add(i => i.b.some(p => has(g,p)))
  // Now and then a card belongs to something you carry. The shop does not say so.
  if (g.bag.length && random()<.6) {
    const near = new Set(combos.flatMap(c => { const rest = c.need.filter(id => !has(g,id)); return rest.length===1 ? rest : [] }))
    add(i => near.has(i.id))
  }
  // From wave 10 on something cursed lies between them now and then
  if (g.wave>=10 && random()<.35) {
    const list = items.filter(i => i.k==='fluch' && !g.locked.has('item:'+i.id) && !has(g,i.id))
    if (list.length) cards.push(g.pick(list).id)
  }
  add(i => i.k==='angriff')
  add(i => i.k==='tank')
  add(i => i.k==='magie' || i.k==='koennen')
  for (let i = 0; cards.length<size && i<60; i++) {
    const x = random(), parts = n<2 ? .45 : n<6 ? .2 : .06
    const k = x<parts ? 'teil' : ['extra','koennen','angriff','tank','magie'][Math.floor((x-parts)/(1-parts)*5)]
    add(i => i.k===k)
  }
  g.shop.cards = shuffle(cards,random).map(id => ({id}))
  if (g.shop.perk?.item) { // a present from the way
    const gift = g.pick(items.filter(i => i.p>=1500 && i.p<=2800 && open(i)))
    if (gift) g.shop.cards.unshift({id:gift.id,free:true})
    g.shop.perk.item = false
  }
  g.shop.sale = has(g,'stammkarte') ? g.pick(cards) : ''
}
// small: a merchant on the way. There your juices keep working.
export function openShop(g, small = false) {
  if (!small) g.juice = {}
  const {prize,rival,...perk} = g.perk ?? {} // these two are for the next boss
  g.perk = prize || rival ? {prize,rival} : null
  g.shop = {rolls:0,cards:[],sale:'',past:[],swapped:0,shard:null,perk}
  if (perk.shard) { g.shop.shard = offer(g); perk.shard = false }
  if (perk.anvil) {
    const list = g.bag.map((b, at) => at).filter(at => canUpgrade(g,at))
    if (list.length) { const at = g.pick(list); upgrade(g,at,true); g.shop.anvil = g.bag[at].id } else g.cores += 4
  }
  for (const b of inside(g.bag)) { byId[b.id].on.shop?.(g,b); b.rolled = false }
  deal(g)
  g.refresh()
}

const save = g => { g.shop.past.push(copy({purse:g.purse,cores:g.cores,bag:g.bag,juice:g.juice,extra:g.extra,shards:g.shards,cards:g.shop.cards,sale:g.shop.sale,swapped:g.shop.swapped})); g.shop.past.splice(0,g.shop.past.length-20) }
export function put(g, id, use = []) {
  g.bag = g.bag.filter((_, n) => !use.includes(n))
  const i = byId[id], b = {id}
  if (i.key) b.key = freeKey(g.bag)
  g.bag.push(b)
  i.on.get?.(g,b)
  if (b.key) g.hero.cd[b.key] = 0
  g.refresh()
  return b
}
export function buy(g, at) {
  const card = g.shop.cards[at]
  if (!card || card.sold || block(g,card.id,card.free)) return false
  save(g)
  const {price,use} = cost(g,card.id,card.free)
  g.purse -= price
  put(g,card.id,use)
  card.sold = true
  return true
}
export function sell(g, at) {
  if (!g.bag[at]) return false
  save(g)
  g.purse += sellPrice(g.bag[at],g)
  g.cores += Math.floor(spent(g.bag[at])/2)
  g.bag.splice(at,1)
  g.refresh()
  return true
}
export function undo(g) {
  const old = g.shop.past.pop()
  if (!old) return false
  const {cards,sale,swapped,...rest} = old
  Object.assign(g,rest)
  Object.assign(g.shop,{cards,sale,swapped,shard:null})
  g.refresh()
  return true
}
export function roll(g) {
  const price = rollPrice(g)
  if (price>g.purse) return false
  g.purse -= price
  g.shop.rolls++
  g.shop.past = [] // new cards can not be taken back
  deal(g)
  return true
}
// Potion and juices. The shard first shows three bonuses to choose from.
export function drink(g, id) {
  const i = byId[id], price = id==='wertesplitter' ? shardPrice(g) : i.p
  if (price>g.purse || drunk(g,id)) return false
  if (id==='wertesplitter') { g.shop.shard ??= offer(g); return true }
  save(g)
  g.purse -= price
  i.on.drink(g)
  if (id==='heiltrank') g.shop.past = []
  g.refresh()
  return true
}
export const drunk = (g, id) => !!g.juice[{heiltrank:'heal',kraftsaft:'power',lebenssaft:'life',temposaft:'tempo'}[id]]
const small = {ad:12,ap:20,as:8,cr:5,hp:130,ar:12,ha:7,rg:3,ms:2}
function offer(g) {
  const size = shardPrice(g)/400*.25
  return shuffle(Object.keys(small),g.random).slice(0,3).map(k => ({k,n:Math.max(1,Math.round(small[k]*size))}))
}
export function choose(g, at) {
  const bonus = g.shop.shard?.[at]
  if (!bonus) return false
  save(g)
  if (g.shop.perk?.shard) g.shop.perk.shard = false
  else { g.purse -= shardPrice(g); g.shards++ }
  g.extra[bonus.k] = (g.extra[bonus.k] || 0)+bonus.n
  g.shop.shard = null
  g.shop.past = []
  g.refresh()
  return true
}
// Trade coin: another item of about the same price
export const canSwap = (g, at) => { const i = byId[g.bag[at]?.id]; return !!i && !['prisma','fluch'].includes(i.k) && !g.bag[at].mate && i.id!=='tauschmuenze' && g.shop.swapped<worthOf(g,'tauschmuenze') }
export function swap(g, at) {
  if (!canSwap(g,at)) return false
  const b = g.bag[at], i = byId[b.id]
  const list = items.filter(x => !g.locked.has('item:'+x.id) && !['saft','prisma','fluch'].includes(x.k) && !has(g,x.id) && Math.abs(x.p-i.p)<=200 && !x.boot===!i.boot && (!x.key || i.key || freeKey(g.bag)))
  if (!list.length) return false
  g.shop.swapped++
  g.shop.past = []
  g.bag.splice(at,1)
  const next = put(g,g.pick(list).id)
  if (b.up) next.up = b.up
  g.bag.splice(at,0,g.bag.pop())
  g.refresh()
  return next.id
}
// Cores make an item better, up to five times. Parts are not worth it.
export const top = 5
const steps = [4,7,11,16,22]
export const upgradePrice = (g, b) => Math.ceil(steps[b.up || 0]*(1-worthOf(g,'werkzeugtasche')/100))
export const canUpgrade = (g, at) => !!g.bag[at] && !['teil','saft'].includes(byId[g.bag[at].id].k) && (g.bag[at].up || 0)<top
const spent = b => steps.slice(0,b.up || 0).reduce((n, x) => n+x,0)
export function upgrade(g, at, free = false) {
  const b = g.bag[at], price = canUpgrade(g,at) && upgradePrice(g,b)
  if (!price || !free && price>g.cores) return false
  if (!free) { save(g); g.cores -= price }
  b.up = (b.up || 0)+1
  if (b.mate) b.mate.up = b.up
  g.count('upgrades')
  if (b.up===top) g.count('perfect')
  g.refresh()
  return true
}
// Grab bag: new values once per shop
export function again(g, at) {
  const b = inside(g.bag.slice(at,at+1)).find(b => byId[b.id].on.again), on = b && byId[b.id].on
  if (!b || b.rolled) return false
  b.rolled = true
  g.shop.past = []
  on.again(g,b)
  g.refresh()
  return true
}
// --- The furnace ----------------------------------------------------------------------------------------

// Once in a run two items become one. It can do what both could, needs one place, and cores make both better.
export const meltAt = 30
export const canMelt = b => !!b && !b.mate && !['teil','saft'].includes(byId[b.id].k)
// What would come out
export const alloy = (a, b) => ({...a,up:Math.min(top,Math.max(a.up || 0,b.up || 0)+1),mate:{...b,up:Math.min(top,Math.max(a.up || 0,b.up || 0)+1)}})
export function melt(g, one, two) {
  const a = g.bag[one], b = g.bag[two]
  if (g.state!=='melt' || one===two || !canMelt(a) || !canMelt(b)) return false
  const {up,mate} = alloy(a,b)
  a.up = up
  a.mate = mate
  g.bag.splice(two,1)
  g.count('melts')
  g.refresh()
  pass(g)
  return a
}
export function pass(g) {
  g.melted = true
  g.state = 'shop'
}

export function leave(g) {
  g.shop = null
  g.onward()
}

// --- One of three prismatic items ---------------------------------------------------------------------

export function openPrize(g) {
  const own = g.perk?.brings, list = shuffle(items.filter(i => i.k==='prisma' && !i.secret && !has(g,i.id) && !g.locked.has('item:'+i.id)),g.random).map(i => i.id)
  if (own) delete g.perk.brings
  g.prize = own && !has(g,own) ? [list[0],own,list[1]] : list.slice(0,3) // what the boss has carried lies in the middle
}
// With a full bag one item has to go. You get its price for it.
export function take(g, id, away = -1) {
  if (!g.prize?.includes(id) || g.bag.length>=slots && !g.bag[away]) return false
  if (g.bag[away]) { g.purse += sellPrice(g.bag[away]); g.cores += Math.floor(spent(g.bag[away])/2) }
  put(g,id,away>=0 ? [away] : [])
  skip(g)
  return true
}
// Go on to the shop, also without any of them
export function skip(g) {
  g.prize = null
  g.state = 'shop'
  openShop(g)
}
