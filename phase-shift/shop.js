// The shop after every fifth wave and the choice after every 20th, without their looks.
// A place in the bag is {id, key, ...counters of the item}.
import { formOf, offers } from './awake.js'
import { combos, inside } from './combos.js'
import { common } from './craft.js'
import { byId, items, worthOf } from './items.js'
import { shuffle } from './math.js'

export const slots = 7
// One more place for the rest of the run, as soon as one of your items has woken up, or when you carry seven items
// and all of them are at +5
export const places = g => slots+(g.wide ? 1 : 0)
export const complete = bag => bag.length>=slots && bag.every(b => b.up>=top)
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
  // A part you do not have can still be made of parts that you do have
  const find = part => {
    const at = g.bag.findIndex((b, n) => b.id===part && !b.mate && !use.includes(n))
    if (at>=0) { use.push(at); price -= byId[part].p } else byId[part].b.forEach(find)
  }
  i.b.forEach(find)
  if (g.shop?.sale===id) price = Math.round(price*(100-(worthOf(g,'stammkarte',1) || 25))/1000)*10
  if (stamped(g)) price = Math.max(0,price-byId.stempelkarte.grows[1][0])
  if (g.v.sale) price = Math.round(price*(1-g.v.sale/100)/10)*10
  if (g.shop?.perk?.off) price = Math.round(price*(1-g.shop.perk.off)/10)*10
  return {price,use}
}
// The punch card is full: the next one is cheaper
const punch = g => inside(g.bag).find(b => b.id==='stempelkarte')
export const stamped = g => punch(g)?.n>=byId.stempelkarte.grows[0][0]
// Your bag with it, and how your values would be then
export function bagWith(g, id, use = cost(g,id).use, least = 0) {
  const bag = g.bag.filter((_, n) => !use.includes(n)), b = {id,up:Math.max(least,...use.map(n => g.bag[n].up || 0))}, home = pocket(bag,id)
  return home ? bag.map(x => x===home ? {...x,up:better(x,b),mate:{...b,up:better(x,b)}} : x) : [...bag,b]
}
export const trying = (g, id, use, least) => g.values(bagWith(g,id,use,least))
// Only one pair of boots, and every key only once
const wears = (bag, i) => i.boot && inside(bag).some(b => byId[b.id].boot)
export const fits = (g, i) => !wears(g.bag,i) && !(i.key && !freeKey(g.bag))
// An empty backpack takes in the next item that is not small. It needs no place of its own then.
const pocket = (bag, id) => simple.includes(byId[id].k) ? undefined : bag.find(b => byId[b.id].holds && !b.mate)
export const full = (g, id, bag = g.bag) => bag.length>=places(g) && !pocket(bag,id)
const better = (...list) => Math.min(top,Math.max(...list.map(b => b.up || 0))+1)
// Why it can not be bought, or nothing
export function block(g, id, free) {
  const i = byId[id], {price,use} = cost(g,id,free), rest = g.bag.filter((_, n) => !use.includes(n))
  if (wears(rest,i)) return 'boot'
  if (i.key && !freeKey(rest)) return 'keys'
  if (full(g,id,rest)) return 'full'
  if (price>g.purse) return 'poor'
}
// Free rerolls come first, after that every one costs more than the last
const freeRolls = g => worthOf(g,'wuerfelbecher')+g.v.spins+(g.shop.perk?.free || 0)
export const rollPrice = g => g.shop.rolls<freeRolls(g) ? 0 : Math.round((20+20*(g.shop.rolls-freeRolls(g)))*(1-worthOf(g,'stammkarte')/100))*10
export const sellPrice = (b, g) => {
  const i = byId[b.id], part = i.k==='prisma' || i.grown ? .5 : g?.shop?.perk?.full ? 1 : .7
  return (b.mate && !b.mate.lent ? sellPrice(b.mate,g) : 0)+Math.round((i.p*part+(i.price?.(b) ?? 0))/10)*10
}
export const shardPrice = g => 750+250*g.shards

// Six cards, also together with gifts and with what the last boss has left behind. What matters most comes
// first: something that fits your parts, something small for the first shops, when you can not pay for much
// else, and something for attacks, for defence and for magic.
function deal(g) {
  const cards = [], n = g.wave/5, {random} = g, small = i => i.k==='klein'
  const gifts = [...g.shop.cards.filter(c => c.free && !c.sold),...g.shop.gifts.splice(0).map(x => ({...x,free:true}))] // a gift waits until you take it
  const open = i => !g.locked.has('item:'+i.id) && common(i) && !cards.includes(i.id) && !gifts.some(x => x.id===i.id) && (i.k==='teil' || !has(g,i.id) && !has(g,i.seed)) && !['boot','keys'].includes(block(g,i.id))
  if (g.shop.perk?.item) { // a present from the way
    const gift = g.pick(items.filter(i => i.p>=1500 && i.p<=2800 && open(i)))
    if (gift) gifts.push({id:gift.id,free:true})
    g.shop.perk.item = false
  }
  const trophy = items.filter(i => i.trophy && i.trophy===g.shop.trophy && !g.locked.has('item:'+i.id) && !has(g,i.id)).map(i => ({id:i.id}))
  const size = Math.max(4,(g.shop.perk?.cards ?? 6)-gifts.length-trophy.length)
  // Now and then one of the cards makes a combo with something you carry
  const near = new Set(random()<.6 ? combos.flatMap(c => { const rest = c.need.filter(id => !has(g,id)); return rest.length===1 && c.need.length>1 ? rest : [] }) : [])
  const add = test => {
    const list = cards.length<size ? items.filter(i => open(i) && test(i)) : [], fit = cards.some(id => near.has(id)) ? [] : list.filter(i => near.has(i.id))
    if (list.length) cards.push(g.pick(fit.length ? fit : list).id)
  }
  if (g.bag.some(b => ['teil','klein','mittel'].includes(byId[b.id].k))) add(i => i.b.some(p => has(g,p)))
  if (n<=3) add(small)
  if (n<=3 && random()<(n<2 ? 1 : .6)) add(random()<.45 ? i => i.k==='mittel' : small)
  // From wave 10 on something cursed lies between them now and then
  if (g.wave>=10 && random()<.35 && cards.length<size) {
    const list = items.filter(i => i.k==='fluch' && !g.locked.has('item:'+i.id) && !has(g,i.id))
    if (list.length) cards.push(g.pick(list).id)
  }
  for (const kinds of shuffle([['angriff'],['tank'],['magie','koennen']],random)) add(i => kinds.includes(i.k))
  for (let i = 0; cards.length<size && i<60; i++) {
    const x = random(), parts = n<2 ? .45 : n<6 ? .2 : .06, little = n<6 ? .16 : .05, medium = n<6 ? .1 : .04, rest = parts+little+medium
    const k = x<parts ? 'teil' : x<parts+little ? 'klein' : x<rest ? 'mittel' : ['extra','koennen','angriff','tank','magie'][Math.floor((x-rest)/(1-rest)*5)]
    add(i => i.k===k)
  }
  g.shop.cards = [...gifts,...trophy,...shuffle(cards,random).map(id => ({id}))]
  g.shop.sale = has(g,'stammkarte') ? g.pick(cards) : ''
}
// small: a merchant on the way. There your juices keep working.
export function openShop(g, small = false) {
  if (!small) g.juice = {}
  const {prize,rival,...perk} = g.perk ?? {} // these two are for the next boss
  g.perk = prize || rival ? {prize,rival} : null
  g.shop = {rolls:0,cards:[],sale:'',past:[],swapped:0,shard:null,perk,trophy:small ? '' : g.trophy,gifts:[],news:[]}
  if (!small) g.trophy = ''
  if (perk.shard) { g.shop.shard = offer(g); perk.shard = false }
  if (perk.anvil) {
    const list = g.bag.map((b, at) => at).filter(at => canUpgrade(g,at))
    if (list.length) { const at = g.pick(list); upgrade(g,at,true); g.shop.anvil = g.bag[at].id } else g.cores += 4
  }
  if (!small && g.will && !has(g,g.will.id)) { // what your last run has left you
    g.shop.gifts.push(g.will)
    g.shop.news.push({de:'Das Geschenk stammt aus deinem letzten Lauf.',en:'The gift comes from your last run.'})
    g.will = null
    g.inherited = true
  }
  for (const b of inside(g.bag)) { byId[b.id].on.shop?.(g,b,small); b.rolled = false }
  deal(g)
  g.refresh()
}

const save = g => { g.shop.past.push(copy({purse:g.purse,cores:g.cores,bag:g.bag,wide:g.wide,woken:g.woken,juice:g.juice,extra:g.extra,shards:g.shards,cards:g.shop.cards,sale:g.shop.sale,swapped:g.shop.swapped})); g.shop.past.splice(0,g.shop.past.length-20) }
// least: the step it has at least · alone: not into the backpack
export function put(g, id, use = [], {least = 0, alone = false} = {}) {
  const up = Math.max(least,...use.map(n => g.bag[n].up || 0))
  g.bag = g.bag.filter((_, n) => !use.includes(n))
  const i = byId[id], b = up ? {id,up} : {id}, home = alone ? undefined : pocket(g.bag,id) // what you had improved stays improved
  if (i.key) b.key = freeKey(g.bag)
  if (home) { b.up = home.up = better(home,b); home.mate = b } else g.bag.push(b)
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
  const b = punch(g)
  if (b && !card.free) b.n = stamped(g) ? 0 : (b.n || 0)+1
  put(g,card.id,use,{least:card.up})
  card.sold = true
  return true
}
export function sell(g, at) {
  if (!g.bag[at]) return false
  save(g)
  g.purse += sellPrice(g.bag[at],g)
  g.cores += Math.floor(spent(g.bag[at])/2)
  const [gone] = g.bag.splice(at,1)
  for (const b of inside(g.bag)) byId[b.id].on.sold?.(g,b,gone)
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
export const canSwap = (g, at) => { const i = byId[g.bag[at]?.id]; return !!i && common(i) && !g.bag[at].mate && !g.bag[at].live && i.id!=='tauschmuenze' && g.shop.swapped<worthOf(g,'tauschmuenze') }
export function swap(g, at) {
  if (!canSwap(g,at)) return false
  const b = g.bag[at], i = byId[b.id]
  const list = items.filter(x => !g.locked.has('item:'+x.id) && common(x) && !has(g,x.id) && !has(g,x.seed) && Math.abs(x.p-i.p)<=200 && !x.boot===!i.boot && (!x.key || i.key || freeKey(g.bag)))
  if (!list.length) return false
  g.shop.swapped++
  g.shop.past = []
  g.bag.splice(at,1)
  const next = put(g,g.pick(list).id,[],{alone:true})
  if (b.up) next.up = b.up
  g.bag.splice(at,0,g.bag.pop())
  g.refresh()
  return next.id
}
// Cores make an item better, up to five times. Parts and small items are not worth it.
const simple = ['teil','klein','saft']
export const top = 5
const steps = [4,7,11,16,22]
export const upgradePrice = (g, b) => Math.ceil(steps[b.up || 0]*(1-worthOf(g,'werkzeugtasche')/100))
export const canUpgrade = (g, at) => !!g.bag[at] && !simple.includes(byId[g.bag[at].id].k) && (g.bag[at].up || 0)<top
const spent = b => steps.slice(0,b.up || 0).reduce((n, x) => n+x,b.live ? wakePrice : 0)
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
// Once in a run one of those at the highest step can wake up. What it can do then is in awake.js.
export const wakePrice = 60
export const canWake = (g, at) => !g.woken && !!g.bag[at] && !simple.includes(byId[g.bag[at].id].k) && g.bag[at].up>=top
export function wake(g, at, form) {
  const b = g.bag[at]
  if (!canWake(g,at) || g.cores<wakePrice || !offers(b).includes(form) || !formOf[form]) return false
  save(g)
  g.cores -= wakePrice
  b.live = {form}
  g.woken = b.id
  g.count('woken')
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
export const canMelt = b => !!b && !b.mate && !byId[b.id].holds && !byId[b.id].lends && !simple.includes(byId[b.id].k)
// What would come out
export const alloy = (a, b) => {
  const up = Math.min(top,Math.max(a.up || 0,b.up || 0)+1), {live,...mate} = b
  const did = a.did && b.did && {hit:a.did.hit+b.did.hit,held:a.did.held+b.did.held,from:a.did.from.map((n, i) => Math.min(n,b.did.from[i]))}
  return {...a,...live && {live},...did && {did},up,mate:{...mate,up}}
}
export function melt(g, one, two) {
  const a = g.bag[one], b = g.bag[two]
  if (g.state!=='melt' || one===two || !canMelt(a) || !canMelt(b)) return false
  Object.assign(a,alloy(a,b))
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

// Before the first wave three small ones are a gift: one for your attacks, one for your abilities, and one that keeps you alive or helps on the way
const use = i => ({ad:0,as:0,cr:0,ls:0,ap:1,ha:1})[Object.keys(i.s)[0]] ?? 2
export function openPrize(g) {
  if (!g.wave) {
    const all = shuffle(items.filter(i => i.k==='klein' && !g.locked.has('item:'+i.id)),g.random)
    g.prize = [0,1,2].map(n => all.find(i => use(i)===n).id)
    return
  }
  const own = g.perk?.brings, list = shuffle(items.filter(i => i.k==='prisma' && !i.secret && !has(g,i.id) && !g.locked.has('item:'+i.id) && fits(g,i)),g.random).map(i => i.id)
  if (own) delete g.perk.brings
  g.prize = own && !has(g,own) ? [list[0],own,list[1]] : list.slice(0,3) // what the boss has carried lies in the middle
}
// With a full bag one item has to go. You get its price for it.
export function take(g, id, away = -1) {
  if (!g.prize?.includes(id) || full(g,id) && !g.bag[away]) return false
  if (g.bag[away]) { g.purse += sellPrice(g.bag[away]); g.cores += Math.floor(spent(g.bag[away])/2) }
  put(g,id,away>=0 ? [away] : [])
  skip(g)
  return true
}
// Go on to the shop, also without any of them. After the gift at the beginning the run starts.
export function skip(g) {
  g.prize = null
  if (!g.wave) return g.onward()
  g.state = 'shop'
  openShop(g)
}
