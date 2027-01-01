import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { alike, bossOrder, kinds, levelOf, roster } from './phase-shift/foes.js'
import { finale, newGame, rank, tiers, tune } from './phase-shift/game.js'
import { byId, items, val, values } from './phase-shift/items.js'
import { figure } from './phase-shift/figures.js'
import * as shop from './phase-shift/shop.js'
import { scoreBook } from './phase-shift/index.js'
import { formOf, forms, offers } from './phase-shift/awake.js'
import { boltsOf, bonds, tied, tints } from './phase-shift/bolts.js'
import { looks } from './3d/rules/ult-fx.js'
import { closer, film, lastHit, shift } from './phase-shift/cinema.js'
import { drawStone, placeOf, places } from './phase-shift/places.js'
import { contrast } from './colors.js'
import { chances, combos, comboOf, force, inside, linksOf, placesOf } from './phase-shift/combos.js'
import { draw } from './phase-shift/draw.js'
import { ink } from './phase-shift/ink.js'
import { bar, follow, lostPart } from './phase-shift/life.js'
import { heroes, heroOf } from './phase-shift/heroes.js'
import { deeds } from './phase-shift/ledger.js'
import { bare, between, highest, levelAt, need, share } from './phase-shift/levels.js'
import { about, clues, riddles } from './phase-shift/lore.js'
import { bossOf, choices, drawMap, lanes, rows, sight, uninvited } from './phase-shift/map.js'
import { moonSign, moons } from './phase-shift/moons.js'
import { TAU, angle, wrap } from './phase-shift/math.js'
import { casting, pose, quick, windup } from './phase-shift/pose.js'
import { build, change, newPlan, waveOf, yard } from './phase-shift/practice.js'
import { openFile } from './phase-shift/profile.js'
import * as rooms from './phase-shift/rooms.js'
import { twists } from './phase-shift/twists.js'
import { lockOf, other, task, unlocks } from './phase-shift/unlocks.js'
import { wayOf, ways } from './phase-shift/ways.js'
import { emblem } from './phase-shift/ranks.js'
import { howOf, lookBack, recap } from './phase-shift/recap.js'
import { grown, scaling } from './phase-shift/scales.js'
import { crest, ring, way } from './phase-shift/stage.js'
import { offer, stepName, talentAt, talentOf, talents } from './phase-shift/talents.js'
import { best, strength } from './phase-shift/tip.js'
import { rises, sheet, speaker, symbol } from './phase-shift/view.js'
import * as gameVolume from './phase-shift/volume.js'
import { dice, run } from './checks/phase.mjs'
import { crumbs, flower, sway } from './phase-shift/reel.js'

// The same file also lives in the project folder that only holds Phase Shift. There is no PurpleOS there.
const whole = existsSync('purpleos/volume.js'), musicVolume = whole ? await import('./purpleos/volume.js') : null

const enemies = Object.values(kinds).filter(k => k.from), bosses = Object.values(kinds).filter(k => k.boss && k.id!=='moon') // the sun brings the moon
// An empty field. No wave starts or ends on its own there.
const pass = (g, seconds) => { for (let i = 0; i<seconds*60; i++) g.tick(1/60) }
function field(wave = 10, seed = 5, width = 960, height = 570, more) {
  const g = newGame(width,height,dice(seed),more)
  g.wave = wave-1
  g.next()
  g.foes = []
  g.queue = []
  g.plans = [{waits:true,left:1e9,run() {}}]
  g.warns = []
  return g
}
// The ultimate ability needs level 6, so this wave is late enough for it
const ripe = (g, wave = 15) => { g.wave = wave; g.refresh(); g.hero.hp = g.hero.max; return g }
const play = (g, seconds, each) => { for (let i = 0; i<seconds*60 && g.state==='fight'; i++) { each?.(g,i/60); g.tick(1/60); g.sounds.length = 0 } }
const healthy = (g, name) => {
  for (const [what,list] of Object.entries({foes:g.foes,shots:g.shots,hero:[g.hero]})) for (const o of list) assert.ok(Number.isFinite(o.x+o.y) && !(o.hp!==o.hp),`${name}: ${what} got lost`)
  assert.ok(Number.isFinite(g.hero.hp+g.score+g.purse+g.v.ad+g.v.hp),name+' broke a number')
}

test('many enemies come one after the other and get stronger twice', () => {
  assert.ok(enemies.length>=36 && bosses.length>=11)
  assert.equal(new Set(enemies.map(k => k.from)).size,enemies.length-1) // two of them start together
  for (const kind of enemies) {
    assert.deepEqual([kind.from,99].map(w => levelOf(kind,w)),[1,3],kind.id)
    assert.ok(kind.from%5,kind.id+' would first come in a boss wave')
    assert.ok(roster(kind.from,tune.units(kind.from),dice(3)).groups.some(g => g.id===kind.id),kind.id)
  }
  for (const {id,de,en,c} of Object.values(kinds)) {
    assert.ok(de && en && /^#[0-9a-f]{6}$/.test(c),id)
    assert.match(figure(id),/^<svg .+<\/svg>$/s)
  }
})

test('the enemies of a wave are easy to tell apart', () => {
  let same = 0
  for (let i = 0; i<900; i++) {
    const wave = 1+i%99, here = [...new Set(roster(wave,tune.units(wave),dice(i+1)).groups.map(g => kinds[g.id]))]
    same += here.some((a, n) => here.slice(n+1).some(b => alike(a,b)))
  }
  assert.ok(same<9,`${same} of 900 waves have two kinds in almost the same colour`)
  // Mint belongs to you. No enemy and no attack may use it.
  for (const kind of Object.values(kinds)) assert.ok(!alike(kind,{c:'#5af4e1'}),kind.id+' looks like you')
})

test('every boss comes once before any of them comes back', () => {
  for (let i = 1; i<9; i++) {
    const order = bossOrder(dice(i))
    assert.equal(new Set(order).size,order.length)
    assert.ok(['nova','crown'].includes(order[0]))
    for (const id of order) assert.ok(kinds[id].boss)
  }
})

for (const [part,list] of [['first enemies',enemies.slice(0,18)],['later enemies',enemies.slice(18)],['bosses',bosses]]) test(part+' work on every level and hit those who only stand there', () => {
  for (const kind of list) for (const level of kind.boss ? [1,2] : [1,2,3]) {
    const name = kind.id+' '+level
    let hits = 0
    for (let i = 0; i<3 && !hits; i++) { // some of them need a bit of luck, so they get three fields
      const g = field(kind.boss ? 50 : 40,kind.id.length+level+i*20)
      const team = Array.from({length:kind.count ?? 1},(_, n) => g.call(kind.id,{x:700,y:200+n*60,level}))
      if (kind.count===2) { team[0].mate = team[1]; team[1].mate = team[0] }
      const hurt = g.hurt
      g.hurt = (n, o, more) => { hits++; g.hero.safe = 0; return hurt(n,o,more) }
      play(g,26,() => { g.hero.hp = g.hero.max; g.hero.cd.aa = 9; if (!g.foes.length) g.call(kind.id,{level}) })
      healthy(g,name)
      for (const o of g.foes) assert.ok(o.x>=0 && o.y>=0 && o.x<=g.width && o.y<=g.height,name+' left the field')
      assert.ok(g.shots.length<200 && g.warns.length<90,name+' fills the field')
    }
    if (kind.id!=='thief') assert.ok(hits,name+' never hits')
  }
})

test('enemies also find their way on the field of a phone', () => {
  for (const kind of [...enemies,...bosses]) {
    const g = field(30,9,460,860)
    g.call(kind.id,{level:2})
    play(g,7,() => { g.hero.hp = g.hero.max })
    healthy(g,kind.id)
  }
})

test('every ultimate ability has its own picture', () => {
  for (const h of heroes) for (const end of ['','-2']) assert.ok(existsSync(`phase-shift/ults/${h.id}${end}.webp`),h.id+end+' has no picture')
})

test('every item is complete in both languages and has its picture', () => {
  assert.equal(new Set(items.map(i => i.id)).size,items.length)
  assert.ok(items.length>=100)
  for (const i of items) {
    assert.ok(existsSync(`phase-shift/items/${i.id}.webp`),i.id+' has no picture')
    assert.ok(i.de && i.en,i.id)
    assert.ok(i.text.de && i.text.en || !Object.keys(i.on).length && Object.keys(i.s).length,i.id+' does not say what it does')
    const [least,most] = {teil:[300,500],saft:[300,800],klein:[500,799],mittel:[1800,1800],extra:[300,3000],fluch:[1500,3600],trophaee:[2000,2600],prisma:[1,9999]}[i.k] ?? [2400,3600]
    assert.ok(i.p>=least && i.p<=most,i.id+' costs '+i.p)
    for (const k in i.s) assert.ok(k in values && i.s[k]>0,`${i.id} has an unknown value ${k}`)
    // The same numbers in both languages
    const digits = s => (s.replace(/(\d),(\d)/g,'$1.$2').match(/\d+(\.\d+)?/g) ?? []).sort().join()
    assert.equal(digits(i.text.de),digits(i.text.en),i.id)
    const parts = i.b.map(id => byId[id])
    assert.ok(parts.every(p => ['teil','klein','mittel'].includes(p?.k)) && parts.reduce((n, p) => n+p.p,0)<i.p || !parts.length,i.id+' costs less than its parts')
    if (i.key) assert.ok(['we','r'].includes(i.key) && i.cd>0 && i.on.use,i.id+' needs an effect for its key')
  }
})

for (const [name,test1] of [['attack and part',i => ['teil','angriff'].includes(i.k)],['magic and skill',i => ['magie','koennen'].includes(i.k)],['other',i => !['teil','angriff','magie','koennen','saft'].includes(i.k)]]) test(name+' items can be carried through a fight', () => {
  for (const i of items.filter(test1)) {
    const g = field(24,i.id.length*7+1), before = JSON.stringify(g.v)
    g.state = 'shop'
    g.purse = 1e5
    shop.openShop(g)
    g.shop.cards = [{id:i.id}]
    assert.ok(shop.buy(g,0),i.id+' can not be bought')
    for (const k in i.s) if (!i.on.turn && !i.on.more && !i.on.stat) assert.ok(g.v[k]>JSON.parse(before)[k],`${i.id} does not raise ${k}`)
    g.state = 'fight'
    for (const id of ['jumper','fan','shield','brawler']) g.call(id)
    play(g,16,(g, t) => {
      if (t%4<.02) g.hero.hp = g.hero.max*.5
      if (g.foes.length<4) g.call('jumper')
      for (const key of ['q','r',...shop.toolKeys]) if (t%.5<.02) g.cast(key,g.foes[0] ?? {x:500,y:200})
      if (t%3<.02) g.cast('d',{x:300+t*20,y:200})
      if (t%2<.02) g.order({x:200+t*30,y:150+t*20})
    })
    healthy(g,i.id)
  }
})

test('small items are cheap, six cost 1800, and the first shops always have something small', () => {
  const of = k => items.filter(i => i.k===k)
  assert.ok(of('klein').length>=30 && of('mittel').length===6 && of('trophaee').every(i => kinds[i.trophy]?.boss))
  for (let seed = 1; seed<40; seed++) {
    const g = newGame(960,570,dice(seed)), late = seed%2
    g.wave = late ? 5 : 15
    g.state = 'shop'
    shop.openShop(g)
    assert.equal(g.shop.cards.length,6)
    assert.ok(g.shop.cards.some(c => byId[c.id].k==='klein'),'nothing small in shop '+g.wave/5)
    // Together with a gift and with what the boss has left behind they are still six, and the small one stays
    const h = newGame(960,570,dice(seed)), gift = () => h.shop.cards.find(c => c.free)?.id
    h.wave = g.wave
    h.trophy = 'crown'
    h.will = {id:'donnerfeder',up:1}
    h.purse = 9000
    h.state = 'shop'
    shop.openShop(h)
    assert.ok(h.shop.cards.length===6 && h.shop.cards.some(c => byId[c.id].k==='klein') && gift()==='donnerfeder')
    assert.ok(shop.roll(h) && gift()==='donnerfeder' && h.shop.cards.length===6,'a gift waits')
    assert.ok(shop.buy(h,h.shop.cards.findIndex(c => c.free)) && shop.roll(h) && !gift() && h.shop.cards.length===6)
    assert.ok(g.shop.cards.every(c => !byId[c.id].grown && !byId[c.id].trophy),'these are not for sale')
  }
})

test('the shop after a boss has what the boss has left behind, and only that one', () => {
  for (const i of items.filter(i => i.trophy)) {
    const g = newGame(960,570,dice(4)), there = () => g.shop.cards.some(c => c.id===i.id)
    g.wave = 5
    g.bossWave = true
    g.state = 'fight'
    g.foes = []
    g.harm(g.call(i.trophy,{born:0}),1e9,'item')
    for (const o of [...g.foes]) g.harm(o,1e9,'item')
    assert.equal(g.trophy,i.trophy)
    g.state = 'shop'
    g.purse = 1e5
    shop.openShop(g)
    assert.ok(there(),i.id)
    assert.ok(shop.roll(g) && there(),i.id+' stays when the cards are new')
    shop.openShop(g)
    assert.ok(!there(),i.id+' is gone in the next shop')
  }
})

test('some small items grow into something that nobody sells', () => {
  const seeds = items.filter(i => i.seed)
  assert.equal(seeds.length,items.filter(i => i.grown).length)
  for (const i of seeds) {
    const g = field(10), b = shop.put(g,i.id), [now,goal] = i.count(b)
    assert.ok(now===0 && goal>1 && byId[i.seed].grown,i.id)
    for (let n = 0; n<goal; n++) {
      assert.equal(b.id,i.id)
      for (const [k,...rest] of [['clear'],['wounded'],['flash'],['healed',1],['core',1]]) i.on[k]?.(g,b,...rest)
    }
    assert.equal(b.id,i.seed)
    play(g,3)
    healthy(g,i.seed)
    assert.ok(g.on.some(([x]) => x===b) && !('t' in b && b.n>goal))
    assert.equal(shop.sellPrice(b),byId[i.seed].p/2)
  }
})

test('no enemy brings an item: while you fight the bag only changes through you', () => {
  for (let seed = 1; seed<7; seed++) {
    const g = newGame(960,570,dice(seed))
    for (let i = 0; i<400 && g.wave<20; i++) {
      const before = g.bag.length
      for (const o of [...g.foes]) { o.born = 0; g.harm(o,1e9,'item') }
      play(g,.5,() => { g.hero.hp = g.hero.max })
      assert.ok(g.bag.length===before && g.gems.every(p => !p.kind || p.kind==='heart'))
    }
    assert.ok(g.wave>3,'the waves in which someone used to bring something')
  }
})

test('common enemies never walk faster than 95 % of how you start', () => {
  const you = (() => { const g = field(3), {x} = g.hero; g.order({x:x+300,y:g.hero.y},0); play(g,.5); return (g.hero.x-x)/.5 })()
  assert.ok(Math.abs(you-155)<4)
  for (const id of Object.keys(kinds).filter(id => !kinds[id].boss && !kinds[id].fly)) {
    const g = field(99)
    g.wave = 99
    const o = g.call(id,{x:60,y:60,elite:'quick'})
    o.rush = 9
    play(g,.3,() => { g.hero.hp = g.hero.max })
    assert.ok(!o.speed || o.speed<=.95*155+1e-6,`${id} ${o.speed}`)
  }
})

test('with a balloon you walk over rocks, but shots still reach you there', () => {
  for (const id of ['luftballon','kieselstein']) {
    const g = field(8), {hero} = g
    shop.put(g,id)
    g.rocks = [{x:480,y:285,r:34,turn:0}]
    Object.assign(hero,{x:480,y:285})
    play(g,.2)
    const over = Math.hypot(hero.x-480,hero.y-285)<1
    assert.equal(over,id==='luftballon')
    if (!over) continue
    g.fire({x:300,y:285,a:0,hit:.2})
    play(g,1)
    assert.ok(hero.hp<hero.max,'a shot ends at the rock below you')
  }
})

test('enemies can run away from you or be gone for a moment', () => {
  const g = field(8), {hero} = g, o = g.call('brawler',{x:hero.x+80,y:hero.y,born:0}), far = () => Math.hypot(o.x-hero.x,o.y-hero.y), before = far()
  g.scare(o,1)
  play(g,.9)
  assert.ok(far()>before+20 && !g.warns.length)
  let back = 0
  g.away(o,1,x => { assert.equal(x,o); back++ })
  assert.ok(!g.ready(o) && !g.harm(o,50,'item'))
  play(g,1.2)
  assert.ok(back===1 && g.ready(o) && g.harm(o,1,'item')>0)
  g.defeat(o)
  assert.ok(o.dead)
})

test('the punch card makes the fifth purchase cheaper, also after taking one back', () => {
  const g = newGame(960,570,dice(4))
  g.state = 'shop'
  shop.openShop(g)
  g.purse = 1e5
  const card = shop.put(g,'stempelkarte'), some = items.filter(i => i.k==='teil').slice(0,4), big = items.find(i => i.p>2000 && !i.key && !i.boot && !some.some(x => i.b.includes(x.id)))
  g.shop.cards = [...some,big].map(i => ({id:i.id}))
  some.forEach((i, at) => { assert.equal(shop.cost(g,big.id).price,big.p); assert.ok(shop.buy(g,at)) })
  assert.equal(shop.cost(g,big.id).price,big.p-800)
  const {purse} = g
  assert.ok(shop.buy(g,4) && g.purse===purse-big.p+800)
  assert.equal(shop.cost(g,'rotglas').price,byId.rotglas.p)
  assert.ok(shop.undo(g) && g.purse===purse && shop.stamped(g))
  assert.ok(card)
})

test('the joker stands in for one missing item, and the amplifier makes combos work twice', () => {
  const g = field(24)
  for (const id of ['joker','donnerfeder','rammbock']) shop.put(g,id)
  assert.equal(g.pairs.length,2)
  const lack = c => c.need.filter(id => !shop.has(g,id)), near = combos.filter(c => lack(c).length===1 && !c.need.includes('joker')).sort((a, b) => b.k-a.k)
  assert.deepEqual(g.pairs.map(c => c.k),near.slice(0,2).map(c => c.k),'the strongest ones')
  for (const c of g.pairs) assert.ok(!byId[lack(c)[0]].secret && placesOf(g.bag,c).includes(0) && placesOf(g.bag,c).length===c.need.length)
  assert.deepEqual(linksOf(['donnerfeder','rammbock']),[])
  // The amplifier: what a combo gives comes twice, and what it does as well
  const h = field(24)
  for (const id of ['sonnenklinge','adlerauge']) shop.put(h,id)
  const once = h.v.cd
  shop.put(h,'verstaerker')
  assert.equal(h.v.cd-once,35)
  assert.equal(h.on.filter(([,on]) => comboOf['sonnenklinge+adlerauge'].on.isPrototypeOf(on)).length,2)
  assert.ok(h.v.amp>=10)
})

test('the backpack takes in the next large item, which needs no place then', () => {
  const g = field(10)
  for (let i = 0; i<6; i++) shop.put(g,'moosperle')
  shop.put(g,'rucksack')
  g.state = 'shop'
  shop.openShop(g)
  g.purse = 9999
  assert.equal(shop.block(g,'flinkdolch'),'full','small ones stay outside')
  const more = shop.trying(g,'donnerfeder').ad
  g.shop.cards = [{id:'donnerfeder'},{id:'blutmond'}]
  assert.ok(shop.buy(g,0))
  const pack = g.bag.find(b => b.id==='rucksack')
  assert.deepEqual([g.bag.length,pack.mate.id,pack.mate.up,pack.up],[7,'donnerfeder',1,1])
  assert.ok(shop.has(g,'donnerfeder') && Math.abs(g.v.ad-more)<1e-9)
  assert.equal(shop.block(g,'blutmond'),'full','there is only room for one')
  assert.ok(!shop.canMelt(pack),'a full backpack is not for the furnace')
  // A run that goes on still has both of them
  assert.deepEqual(newGame(960,570,dice(3),{load:g.pack()}).bag,g.bag)
})

test('borrowed items work and belong to nobody, the chameleon imitates your best one', () => {
  const g = field(24)
  shop.put(g,'leihausweis')
  const [card] = g.bag, {mate} = card
  assert.ok(mate.lent && byId[mate.id].p>=2400 && g.on.some(([b]) => b===mate))
  assert.equal(shop.sellPrice(card,g),shop.sellPrice({id:'leihausweis'},g))
  g.state = 'shop'
  const seen = new Set()
  for (let i = 0; i<4; i++) { shop.openShop(g); seen.add(card.mate.id) }
  assert.ok(seen.size>1,'every shop lends another one')
  g.bag = []
  for (const id of ['chamaeleon','rotglas','donnerfeder']) shop.put(g,id)
  const copy = g.bag[0].mate, plain = field(24)
  assert.deepEqual([copy.id,copy.lent,copy.up],['donnerfeder',true,3])
  shop.put(plain,'chamaeleon')
  assert.ok(!plain.bag[0].mate && g.v.ad>plain.v.ad)
  // When the original is gone, the copy goes too
  g.bag.pop()
  g.refresh()
  assert.ok(!g.bag[0].mate)
})

test('a last will leaves your most expensive item to the next run, but only once', () => {
  const box = memory(), file = openFile(() => box), start = () => newGame(960,570,dice(6),{map:true,will:file.file.will})
  const g = start()
  for (const id of ['testament','joker','rotglas','donnerfeder']) shop.put(g,id)
  g.bag[0].up = 2
  g.go(choices(g)[0])
  g.state = 'dead'
  file.take(g)
  assert.deepEqual(openFile(() => box).file.will,{id:'donnerfeder',up:2})
  const next = start()
  next.go(choices(next)[0])
  next.wave = 5
  next.state = 'shop'
  shop.openShop(next)
  const gift = next.shop.cards[0], {purse} = next
  assert.deepEqual([gift.id,gift.up,gift.free,next.shop.news.length],['donnerfeder',2,true,1])
  assert.ok(shop.buy(next,0) && next.purse===purse && next.bag[0].up===2)
  file.take(next)
  assert.equal(openFile(() => box).file.will,null)
  // Without the item nothing is left behind
  next.state = 'dead'
  file.take(next)
  assert.equal(file.file.will,null)
})

test('the master key allows two things in a room, the carpet flies into every room of the next row', () => {
  const g = newGame(960,570,dice(6),{map:true})
  shop.put(g,'generalschluessel')
  g.state = 'room'
  g.hero.hp *= .5
  g.room = {id:'rest',more:{},said:null}
  const first = rooms.options(g).findIndex(o => !o.off), all = rooms.options(g).length, name = rooms.options(g)[first].de
  assert.ok(rooms.pick(g,first) && g.room.did===name)
  assert.ok(rooms.options(g).length<all && !rooms.options(g).some(o => o.de===name))
  const second = rooms.options(g).findIndex(o => !o.off)
  if (second>=0) { assert.ok(rooms.pick(g,second)); assert.ok(!g.room.did) }
  assert.ok(!rooms.pick(g,0),'never three')
  const m = newGame(960,570,dice(6),{map:true})
  m.go(choices(m)[0])
  const row = m.board.nodes[m.board.at].row+1
  shop.put(m,'fliegender-teppich')
  assert.deepEqual(new Set(choices(m)),new Set(m.board.nodes.keys().filter(i => m.board.nodes[i].row===row)))
})

test('prismatic gifts can always be carried, and gifts are never dealt twice', () => {
  for (let i = 1; i<40; i++) {
    const g = field(24,i)
    for (const id of ['duesenrucksack','stille-sekunde','eisatem','prallschild','kettenblitz']) shop.put(g,id)
    assert.ok(!shop.freeKey(g.bag))
    shop.openPrize(g)
    assert.ok(g.prize.length===3 && g.prize.every(id => !byId[id].key),'no key is left for it')
    const h = field(24,i)
    shop.put(h,'wunderlampe')
    h.bag[0].up = 2
    h.state = 'shop'
    shop.openShop(h)
    const [gift] = h.shop.cards
    assert.ok(gift.free && gift.up===2 && byId[gift.id].p>=2600 && h.shop.cards.filter(c => c.id===gift.id).length===1)
  }
})

test('some combos help in the shop, and their breaks stay the same after loading', () => {
  const g = field(24)
  g.state = 'shop'
  for (const id of ['generalschluessel','stammkarte','joker','zockerhand']) shop.put(g,id)
  shop.openShop(g)
  g.shop.sale = ''
  assert.ok(g.v.sale>=6 && g.v.spins>=1)
  assert.equal(shop.cost(g,'riesenherz').price,Math.round(byId.riesenherz.p*(1-g.v.sale/100)/10)*10)
  assert.equal(shop.rollPrice(g),0)
  g.time = 512.5
  assert.equal(newGame(960,570,dice(3),{load:g.pack()}).time,512.5)
})

test('pure damage stays what it is, and an attack can be called off', () => {
  const g = field(24)
  shop.put(g,'glaskanone')
  g.call('brawler',{x:500,y:200,born:0})
  const [o] = g.foes
  o.hp = o.max = 1e4
  g.harm(o,100,'pure')
  assert.equal(Math.round(1e4-o.hp),100)
  g.harm(o,100,'item')
  assert.ok(1e4-o.hp-100>110,'everything else grows with your items')
  g.warn({kind:'circle',o,x:500,y:200,r:60,hit:.5,left:2})
  assert.ok(g.warns.some(w => w.o===o))
  g.hush(o)
  assert.ok(!g.warns.some(w => w.o===o))
})

test('100 waves: a shop after every fifth, one of three prismatic items after every 20th', () => {
  const g = newGame(960,570,dice(4)), seen = {shop:[],prize:[]}
  let melted = 0
  g.calm = true
  for (let i = 0; i<99999 && g.state!=='won'; i++) {
    if (g.state==='fight') {
      g.hero.hp = g.hero.max
      g.queue = []
      for (const o of g.foes) g.vanish(o)
      g.tick(1/20)
      continue
    }
    if (g.state==='talent') { assert.equal(new Set(g.offer).size,3); assert.ok(g.learn(g.offer[0])); continue }
    if (g.state==='melt') { assert.ok(g.wave>=shop.meltAt); shop.pass(g); melted++; continue }
    seen[g.state].push(g.wave)
    if (g.state==='prize') {
      shop.openPrize(g)
      assert.equal(new Set(g.prize).size,3)
      for (const id of g.prize) assert.equal(byId[id].k,'prisma')
      if (g.wave===60) shop.skip(g) // nobody has to take one
      else assert.ok(shop.take(g,g.prize[1],-1))
    } else shop.openShop(g)
    assert.equal(g.state,'shop')
    shop.leave(g)
  }
  assert.equal(g.wave,finale)
  assert.equal(g.state,'won')
  assert.deepEqual(seen.prize,[20,40,60,80])
  assert.deepEqual([...seen.shop,...seen.prize].sort((a, b) => a-b),Array.from({length:19},(_, i) => 5+5*i))
  assert.equal(g.bag.length,3)
  assert.equal(g.talents.length,3)
  assert.equal(melted,1)
})

test('the shop: parts lower the price, seven places, selling, taking back and rerolling', () => {
  const g = field(10,2)
  g.state = 'shop'
  g.purse = 1e6
  shop.openShop(g)
  assert.equal(g.shop.cards.length,6)
  const big = items.find(i => i.k==='angriff' && i.b.length===2 && i.b[0]!==i.b[1] && !i.key), deal = (...ids) => { g.shop.cards = ids.map(id => ({id})) }
  deal(big.b[0],big.id)
  assert.ok(shop.buy(g,0))
  assert.equal(shop.cost(g,big.id).price,big.p-byId[big.b[0]].p)
  const {purse} = g
  assert.ok(shop.buy(g,1))
  assert.deepEqual(g.bag.map(b => b.id),[big.id])
  assert.ok(!shop.buy(g,1),'every card can be bought once')
  assert.ok(shop.undo(g))
  assert.deepEqual([g.bag.map(b => b.id),g.purse],[[big.b[0]],purse])
  assert.ok(shop.sell(g,0))
  assert.equal(g.purse,purse+Math.round(byId[big.b[0]].p*.07)*10)
  // Not more than seven, one pair of boots and five keys: W and E first, then 1, 2 and 3
  g.bag = []
  const plain = items.filter(i => i.k==='tank' && !i.key && !i.boot).slice(0,8)
  deal(...plain.map(i => i.id))
  for (let i = 0; i<7; i++) assert.ok(shop.buy(g,i))
  assert.equal(shop.block(g,plain[7].id),'full')
  g.bag = []
  const boots = items.filter(i => i.boot), large = items.filter(i => i.key==='r'), skills = items.filter(i => i.key==='we')
  g.purse = 1e6
  deal(boots[0].id,large[0].id,skills[0].id,skills[1].id,large[1].id,skills[2].id)
  for (let i = 0; i<6; i++) assert.ok(shop.buy(g,i))
  assert.deepEqual(g.bag.map(b => b.key),[undefined,'w','e','1','2','3'])
  assert.deepEqual([boots[1],large[2],skills[3]].map(i => shop.block(g,i.id)),['boot','keys','keys'])
  shop.sell(g,2)
  assert.equal(shop.put(g,skills[3].id).key,'e','a free key is used again')
  g.state = 'fight'
  for (const key of shop.toolKeys) assert.ok(g.pause(key)>0)
  g.state = 'shop'
  const price = shop.rollPrice(g)
  assert.ok(shop.roll(g))
  assert.ok(shop.rollPrice(g)>price)
  g.purse = 0
  assert.ok(!shop.roll(g) && !shop.drink(g,'heiltrank'))
})

test('the furnace turns two items into one that can do what both could', () => {
  const g = newGame(960,570,dice(4)), plain = items.filter(i => ['angriff','magie'].includes(i.k) && !i.key).slice(0,6), tool = items.find(i => i.k==='koennen' && i.key==='we')
  g.wave = shop.meltAt
  for (const i of [...plain,tool]) shop.put(g,i.id)
  g.bag[1].up = 2
  assert.ok(shop.block({...g,purse:1e5},items.find(i => i.k==='tank').id)==='full')
  g.state = 'fight'
  assert.equal(shop.melt(g,1,6),false) // only at the furnace
  g.state = 'melt'
  assert.equal(shop.melt(g,1,1),false)
  const before = g.values(g.bag), {key} = g.bag[6], b = shop.melt(g,1,6)
  assert.equal(g.state,'shop')
  assert.equal(g.bag.length,6)
  assert.deepEqual([b.id,b.mate.id,b.up,b.mate.up,b.mate.key],[plain[1].id,tool.id,3,3,key])
  for (const i of [...plain,tool]) assert.ok(shop.has(g,i.id),i.id)
  for (const k in tool.s) assert.ok(g.v[k]>=before[k],k)
  assert.ok(g.tools(true).includes(key))
  assert.equal(shop.canMelt(b),false)
  assert.equal(shop.sellPrice(b),shop.sellPrice({id:b.id})+shop.sellPrice({id:tool.id}))
  g.cores = 99
  shop.openShop(g)
  assert.ok(shop.upgrade(g,1))
  assert.deepEqual([g.bag[1].up,g.bag[1].mate.up],[4,4])
  assert.ok(shop.undo(g))
  assert.deepEqual([g.bag[1].up,g.bag[1].mate.up],[3,3])
  // It is still one after a break, and both halves are written down
  const back = newGame(960,570,dice(3),{load:JSON.parse(JSON.stringify(g.pack()))})
  assert.deepEqual(back.bag,g.bag)
  assert.ok(back.melted)
  const talk = speaker(de => de,String)
  assert.ok(talk.title(b).includes(plain[1].de) && talk.title(b).includes(tool.de))
  assert.ok(talk.tale(b).includes('<br>'))
  g.state = 'fight'
  g.foes = []
  for (const id of ['jumper','fan','shield']) g.call(id)
  play(g,8,(g, t) => { g.hero.hp = g.hero.max; if (t%.5<.02) for (const k of ['q',...shop.toolKeys]) g.cast(k,g.foes[0] ?? {x:500,y:200}) })
  healthy(g,'melted')
  // Two halves of a combo work from inside one item
  const c = combos.find(c => c.need.length===2 && c.need.every(id => byId[id].k!=='teil')), h = newGame(960,570,dice(4))
  h.state = 'melt'
  for (const id of c.need) shop.put(h,id)
  assert.ok(shop.melt(h,0,1) && h.pairs.some(p => p.id===c.id))
})

test('one single hit never takes nearly everything, not even with a curse', () => {
  const g = newGame(960,570,dice(4))
  shop.put(g,'blutschwur')
  g.wave = 60
  g.power = 5*g.hero.max // far more than you have
  assert.ok(g.hurt(1,null))
  assert.equal(g.state,'dead') // five times your life is still too much
  const h = newGame(960,570,dice(4))
  shop.put(h,'blutschwur')
  h.power = 1.2*h.hero.max
  assert.ok(h.hurt(1,null))
  assert.equal(h.state,'fight')
  assert.ok(h.hero.hp>.3*h.hero.max && h.hero.hp<.4*h.hero.max)
  // A small hit is what it was
  h.hero.safe = 0
  h.power = .1*h.hero.max
  const before = h.hero.hp
  h.hurt(1,null)
  assert.ok(Math.abs(before-h.hero.hp-.1*h.hero.max)<1)
})

test('every cursed item has a price, and one other item breaks the curse', () => {
  const cursed = items.filter(i => i.k==='fluch')
  assert.ok(cursed.length>=12)
  for (const i of cursed) {
    for (const lang of ['de','en']) assert.equal(i.text[lang].split('^').length,2,i.id)
    const mine = combos.filter(c => c.need.includes(i.id))
    assert.equal(mine.length,1,i.id)
    const g = newGame(960,570,dice(4))
    shop.put(g,i.id)
    const {hp,ms,flash,bait,dmg} = g.v
    assert.equal(g.bag[0].free,false)
    const talk = speaker(de => de,String)
    assert.ok(talk.tale(g.bag[0]).includes('phase-curse') && !talk.tale(g.bag[0]).includes('data-free'))
    // Only looking at it in the shop does not break it
    g.values([...g.bag,...mine[0].need.filter(id => id!==i.id).map(id => ({id}))])
    assert.equal(g.bag[0].free,false)
    for (const id of mine[0].need) if (id!==i.id) shop.put(g,id)
    assert.equal(g.bag[0].free,true,i.id)
    assert.ok(talk.tale(g.bag[0]).includes('data-free'))
    if (i.id==='blutschwur') assert.ok(g.v.hp>hp*1.6)
    if (i.id==='bleikrone') assert.ok(g.v.ms>ms+20)
    if (i.id==='rastuhr') assert.equal(g.v.flash*2,flash)
    if (i.id==='koeder') assert.ok(g.v.bait<bait)
    if (i.id==='einzelgaenger') assert.ok(g.v.dmg>dmg-.1)
  }
  // They lie in the shop from wave 10 on, never as a present and never by chance
  let found = 0
  for (let n = 0; n<60; n++) {
    const g = newGame(960,570,dice(n+1))
    g.wave = n%2 ? 30 : 5
    shop.openShop(g)
    const some = g.shop.cards.filter(c => byId[c.id].k==='fluch').length
    assert.ok(some<=(n%2))
    found += some
  }
  assert.ok(found>=4 && found<=20,'found '+found)
})

test('juices last until the next shop, shards stay', () => {
  const g = field(10,2)
  g.state = 'shop'
  g.purse = 1e5
  shop.openShop(g)
  const life = g.hero.max
  assert.ok(shop.drink(g,'lebenssaft') && g.hero.max>life && !shop.drink(g,'lebenssaft'))
  const price = shop.shardPrice(g)
  assert.ok(shop.drink(g,'wertesplitter') && g.shop.shard.length===3)
  const [bonus] = g.shop.shard
  assert.ok(shop.choose(g,0) && shop.shardPrice(g)>price)
  shop.openShop(g)
  assert.equal(g.hero.max,life+(bonus.k==='hp' ? bonus.n : 0))
  assert.equal(g.extra[bonus.k],bonus.n)
})

test('faster kills give more points, crits hit twice as hard', () => {
  const g = field(3), kill = () => { const before = g.score, o = g.call('jumper',{born:0}); g.harm(o,1e9,'item'); return g.score-before }
  const quick = kill()
  g.clock = 1e9
  const slow = kill()
  assert.ok(Math.abs(quick/slow-2)<.05,`${quick} and ${slow}`)
  assert.equal(newGame(960,570,dice(3),{hero:'bulwark'}).v.cr,10)
  const hit = cr => { const g = field(3), o = g.call('jumper',{born:0,x:g.hero.x+90,y:g.hero.y,life:1e6}); o.stun = 99; o.ar = 0; g.v.cr = cr; const {hp} = o; g.focus = o; play(g,.3); return hp-o.hp }
  assert.equal(Math.round(hit(100)/hit(0)*10)/10,2)
})

test('everything the Phase Hunter throws can land a critical hit, the other figures only with their attacks', () => {
  const hit = (hero, cr, use, cd = 200) => {
    const g = ripe(newGame(960,570,dice(4),{hero})), o = g.call('jumper',{born:0,x:g.hero.x+90,y:g.hero.y,life:1e7}), {hp} = o
    Object.assign(o,{stun:99,ar:0})
    Object.assign(g.v,{cr,cd})
    use(g,o)
    return {lost:hp-o.hp,crits:g.tally.crits || 0,yellow:o.word.crit}
  }
  for (const key of ['q','r','item:kettenblitz']) {
    const spell = (g, o) => g.spell(o,1000,key), [never,always,harder] = [hit('hunter',0,spell),hit('hunter',100,spell),hit('hunter',100,spell,300)]
    assert.deepEqual([never.crits,!!never.yellow,always.crits,!!always.yellow],[0,false,1,true],key)
    assert.ok(Math.abs(always.lost/never.lost-1.5)<.01 && Math.abs(harder.lost/never.lost-2)<.01,`${key}: ${always.lost/never.lost} and ${harder.lost/never.lost}`)
  }
  for (const {id} of heroes) if (id!=='hunter') assert.equal(hit(id,100,(g, o) => g.spell(o,1000,'q')).crits,0,id)
  // Also what really flies: half of the hits of his Q
  const g = field(16)
  let casts = 0
  play(g,60,g => { g.hero.hp = g.hero.max; g.v.cr = 50; g.focus = null; if (!g.foes.length) g.call('jumper',{born:0,life:1e6}); if (g.hero.cd.q<=0) { casts++; g.cast('q',g.foes[0]) } })
  assert.ok(casts>20 && g.tally.crits>casts*.2,`${g.tally.crits} crits with ${casts} Qs`)
})

test('the strong Q of the Rune Weaver protects her, the Blade Dancer heals with everyone she hits', () => {
  const g = ripe(newGame(960,570,dice(4),{hero:'weaver'})), shields = []
  for (let i = 0; i<8; i++) {
    g.hero.guard = 0
    g.hero.cd.q = 0
    g.cast('q',{x:g.hero.x+200,y:g.hero.y})
    shields.push(g.hero.guard)
  }
  assert.deepEqual(shields.map(n => n>0),[false,false,false,true,false,false,false,true])
  assert.ok(Math.abs(shields[3]-g.by('q','guard'))<1)
  const healed = n => {
    const g = ripe(newGame(960,570,dice(4),{hero:'dancer'}))
    g.v.ls = 0
    g.hero.hp = 100
    for (let i = 0; i<n; i++) Object.assign(g.call('jumper',{born:0,x:g.hero.x+30+i*20,y:g.hero.y,life:1e6}),{stun:99})
    g.cast('q',{x:g.hero.x+200,y:g.hero.y})
    return (g.hero.hp-100)/g.by('q','heal')
  }
  assert.deepEqual([0,1,3,5,9].map(n => Math.round(healed(n)*10)/10),[0,1,3,5,5],'at most five of them count')
})

test('three moons: enemies are weaker and fewer at once on the first two', () => {
  assert.deepEqual(moons.map(m => m.de),['Neumond','Halbmond','Vollmond'])
  const at = (moon, wave = 41) => { const g = newGame(960,570,dice(4),{moon}); g.wave = wave-1; g.next(); return g }
  const all = [0,1,2].map(i => at(i)), rises = list => list.every((n, i) => !i || n>list[i-1])
  assert.ok(rises(all.map(g => g.unit)) && rises(all.map(g => g.power)) && rises(all.map(g => -g.par)))
  assert.equal(at(2).unit,at(undefined).unit)
  // As many come as on the hardest one, only not all at once
  const total = moon => { let n = 0; for (let i = 1; i<60; i++) { const g = newGame(960,570,dice(i),{moon}); g.wave = 40; g.next(); n += g.all } return n/59 }, [one,two,three] = [0,1,2].map(total)
  assert.ok(Math.abs(one/three-1)<.12 && Math.abs(two/three-1)<.12,`${one}, ${two} and ${three}`)
  // How many fight at the same time
  const crowd = moon => { const g = at(moon); let most = 0; g.warns = []; for (let i = 0; i<60*30; i++) { g.hero.hp = g.hero.max; g.hero.x = 480; g.tick(1/60); most = Math.max(most,g.foes.length) } return most }
  assert.ok(rises([0,1,2].map(crowd)))
  for (const {id,de,en} of moons) { assert.ok(de && en); assert.match(moonSign(id),/^<svg .+<\/svg>$/s) }
  // A stored run stays on its moon. One from before there were moons is as hard as it was.
  const run = at(0).pack(), {moon,...old} = run
  assert.deepEqual([moon,newGame(960,570,dice(4),{load:run}).moon,newGame(960,570,dice(4),{load:old,moon:0}).moon],[0,0,2])
})

test('each moon opens once you have cleared all waves on the one before', () => {
  const win = (file, moon) => { const g = newGame(960,570,dice(6),{moon,locked:file.locked()}); g.wave = finale; g.bossWave = true; g.foes = []; g.queue = []; g.plans = []; g.warns = []; for (let i = 0; i<900 && g.state!=='won'; i++) g.state==='talent' ? g.learn(g.offer[0]) : g.tick(1/60); assert.equal(g.state,'won'); return file.take(g).filter(u => u.type==='moon').map(u => u.what) }
  const box = memory(), file = openFile(() => box), open = () => ['new','half','full'].map(id => id==='new' || file.open('moon:'+id))
  assert.deepEqual([open(),file.file.moon],[[true,false,false],0])
  assert.deepEqual([win(file,0),open()],[['half'],[true,true,false]])
  assert.deepEqual([win(file,0),open()],[[],[true,true,false]])
  file.file.moon = 1
  file.write()
  assert.equal(openFile(() => box).file.moon,1)
  assert.deepEqual([win(file,1),open()],[['full'],[true,true,true]])
  const strong = openFile(memory)
  assert.deepEqual(win(strong,2),['half','full'],'a run on the hardest one counts for all of them')
  // Who had won before there were moons did it on the hardest
  const before = tally => { const box = memory(); box.setItem('phase-shift.file.v1',JSON.stringify({sum:9,tally})); const f = openFile(() => box); return ['half','full'].map(id => f.open('moon:'+id)) }
  assert.deepEqual([before({wins:1}),before({wins:0}),before({})],[[true,true],[false,false],[false,false]])
})

test('before the first wave you choose one of three small items', () => {
  const kindsOf = new Set()
  for (let i = 1; i<30; i++) {
    const g = newGame(960,570,dice(i),{map:true,gift:true,locked:new Set(['item:kieselstein'])})
    assert.deepEqual([g.state,g.wave,g.hero.hp],['prize',0,g.hero.max])
    shop.openPrize(g)
    assert.equal(new Set(g.prize).size,3)
    for (const id of g.prize) { assert.ok(byId[id].k==='klein' && id!=='kieselstein',id); kindsOf.add(id) }
    const back = newGame(960,570,dice(i),{map:true,load:g.pack()})
    assert.deepEqual([back.state,back.prize],['prize',g.prize])
    assert.ok(shop.take(back,back.prize[i%3]))
    assert.deepEqual([back.state,back.bag.length,back.prize,!!back.shop],['map',1,null,false])
    shop.skip(g)
    assert.deepEqual([g.state,g.bag.length],['map',0])
  }
  assert.ok(kindsOf.size>20)
  assert.deepEqual([newGame(960,570,dice(1),{map:true}).state,newGame(960,570,dice(1),{gift:true,practice:5}).state],['map','fight'])
})

test('the boss that has defeated you comes back stronger until you beat it', () => {
  const box = memory(), file = openFile(() => box), start = seed => newGame(960,570,dice(seed),{map:true,nemesis:file.file.nemesis})
  // Puts the figure into a room of the map
  const enter = (g, i) => { g.board.at = i; g.wave = g.board.nodes[i].row-1; g.foes = []; g.queue = []; g.next(); return g.foes.find(o => o.boss) }
  const first = start(6), i = first.board.nodes.findIndex(n => n.boss && n.row===10), {boss} = first.board.nodes[i]
  assert.ok(first.board.nodes.every(n => !n.nemesis))
  const plain = enter(first,i)
  assert.ok(!plain.nemesis)
  first.hero.hp = 0
  first.check()
  file.take(first)
  assert.deepEqual([first.state,openFile(() => box).file.nemesis],['dead',{id:boss,wave:10,times:1}])

  // From its wave on it is in one room of every row of bosses. There is a way around it, but not at the end of a map.
  for (const act of [1,2,5]) {
    const g = start(20+act)
    drawMap(g,act)
    for (const row of [5,10,15,20]) {
      const list = g.board.nodes.filter(n => n.row===row), wave = (act-1)*rows+row
      assert.equal(list.filter(n => n.nemesis).length,wave<10 || wave===finale ? 0 : 1,'wave '+wave)
      assert.equal(list.length,row===20 ? 1 : 2)
      assert.equal(new Set(list.map(n => bossOf(g,n))).size,list.length,'two different bosses')
    }
  }
  const g = start(9), o = enter(g,g.board.nodes.findIndex(n => n.nemesis))
  assert.deepEqual([o.id,o.nemesis,g.wave],[boss,true,10])
  assert.ok(Math.abs(o.max/plain.max-tune.grudge(1))<.01 && tune.grudge(9)===tune.grudge(3))
  const load = JSON.parse(JSON.stringify(g.pack ? (g.state = 'map',g.pack()) : null))
  assert.deepEqual(newGame(960,570,dice(3),{map:true,load}).nemesis,g.nemesis,'a stored run remembers it')
  g.state = 'fight'

  // It wins again and grows, then you win
  const again = start(11)
  enter(again,again.board.nodes.findIndex(n => n.nemesis))
  again.hero.hp = 0
  again.check()
  file.take(again)
  assert.deepEqual(file.file.nemesis,{id:boss,wave:10,times:2})
  play(g,1.3)
  const had = g.cores
  for (const x of [...g.foes]) if (x.boss) g.harm(x,1e9,'item')
  play(g,4)
  if (g.state==='talent') g.learn(g.offer[0])
  assert.deepEqual([g.cores-had>=12+5,g.nemesis,g.state,g.tally.revenge],[true,null,'prize',1],'cores and a prismatic item')
  const other = openFile(() => box) // open in a second tab since before the victory
  file.take(g)
  assert.equal(file.file.nemesis,null)
  other.write()
  assert.equal(openFile(() => box).file.nemesis,null,'the other tab does not bring it back')

  // Nobody else becomes one: a normal wave, the last boss, or damaged data
  const calm = start(12)
  calm.go(choices(calm)[0])
  calm.hero.hp = 0
  calm.check()
  const last = field(finale,3)
  last.foes = []
  last.bossWave = true
  last.call('shadow',{x:200,y:200})
  last.hero.hp = 0
  last.check()
  assert.deepEqual([calm.fell,last.fell],[null,null])
  for (const nemesis of [{id:'jumper',wave:5,times:1},{id:'nova',wave:7,times:1},{id:'nova',wave:100,times:1},{id:'nova',wave:5},'nova',4]) {
    const odd = memory()
    odd.setItem('phase-shift.file.v1',JSON.stringify({sum:5,nemesis}))
    assert.equal(openFile(() => odd).file.nemesis,null)
  }
  for (const kind of bosses) if (!['shadow','zero'].includes(kind.id)) {
    assert.ok(kind.grudge.length===2 && kind.grudge.every(s => s.length>8) && kind.grudge[0]!==kind.title[0],kind.en)
    assert.ok(figure('scar:'+kind.id).length>figure(kind.id).length,'the scar of '+kind.en)
  }
  assert.ok(contrast('#ff9daa','#17162a')>=6 && contrast('#ffdbe0','#3d1526')>=6)
})

test('the secret boss comes once in a run, stands in two places and leaves its own item', () => {
  const run = (called, act) => { const g = newGame(960,570,dice(7),{map:true}); g.calm = true; g.called = called; drawMap(g,act); g.board.at = g.board.nodes.findIndex(n => n.row===19); g.wave = (act-1)*rows+19; return g }
  const enter = g => { g.go(choices(g)[0]); return g.foes.find(o => o.boss) }
  // What calls it: see the riddle. Only a normal wave counts, and only in the middle of a run.
  for (const [wave,step,calls] of [[8,false,true],[8,true,false],[3,false,false],[84,false,false]]) {
    const g = newGame(960,570,dice(3),{map:true})
    g.go(choices(g)[0])
    g.wave = wave-1; g.next(); g.foes = []; g.queue = []; g.plans = []; g.twist = null
    if (step) g.order(g.hero.x+60,g.hero.y)
    g.plans.push({waits:true,left:1,run() {}})
    play(g,1.5)
    assert.equal(g.called===1,calls,`wave ${wave} ${step}`)
  }
  for (const [called,act,comes] of [[0,2,false],[1,1,false],[1,2,true],[1,4,true],[1,5,false],[2,3,false]]) {
    const g = run(called,act), end = g.board.nodes.find(n => n.row===rows)
    assert.equal(uninvited(g,end),comes)
    assert.equal(bossOf(g,end)==='zero',comes)
    assert.ok(g.board.nodes.filter(n => n.row<rows).every(n => bossOf(g,n)!=='zero'),'nowhere else')
  }
  const g = run(1,3), o = enter(g), {hero} = g
  assert.deepEqual([o.id,g.wave,g.called],['zero',60,2])
  assert.ok(!Object.values(kinds).some(k => k.from && k.brings) && !g.order1.includes('zero'))
  play(g,1.3)
  // Its reflection is always on the other side, and what hits it counts as well
  const [q] = o.parts, half = [g.width/2,g.height/2]
  assert.ok(Math.abs((o.x+q.x)/2-half[0])<1e-6 && Math.abs((o.y+q.y)/2-half[1])<1e-6)
  assert.deepEqual([g.near(q,20),g.near({x:half[0],y:half[1]},20)].map(l => l.includes(o)),[true,false])
  assert.equal(g.along({x:q.x-90,y:q.y},{x:q.x+90,y:q.y},4).filter(x => x===o).length,1)
  const {hp} = o
  Object.assign(hero,{x:q.x+(q.x<half[0] ? 150 : -150),y:q.y})
  g.cast('q',{x:q.x,y:q.y})
  play(g,.5,() => { hero.hp = hero.max })
  assert.ok(o.hp<hp,'a shot at the reflection hits')
  // The reward: always one of the three, never in a shop, an altar or a normal choice
  for (const x of [...g.foes]) if (x.boss) g.harm(x,1e9,'item')
  play(g,4)
  while (g.state==='talent') g.learn(g.offer[0])
  assert.ok(g.state==='ult' && g.choose(0))
  assert.equal(g.state,'prize')
  shop.openPrize(g)
  assert.ok(g.prize.length===3 && g.prize.includes('gegenbild') && new Set(g.prize).size===3)
  for (let i = 0; i<60; i++) { shop.openPrize(g); assert.ok(!g.prize.includes('gegenbild')) }
  assert.ok(items.filter(i => i.secret).every(i => i.k==='prisma') && riddles.zero.de && riddles.zero.en)
  assert.ok(g.board.nodes.every(n => bossOf(g,n)!=='zero'))
  assert.equal(newGame(960,570,dice(3),{map:true,load:g.pack()}).called,2,'a stored run remembers it')
})

test('the counter-image stands opposite to you, attacks along and makes everything between you weaker', () => {
  const g = field(20), {hero} = g
  shop.put(g,'gegenbild')
  Object.assign(hero,{x:200,y:285})
  play(g,.1)
  const p = g.pets.find(p => p.kind==='counter')
  assert.deepEqual([p.x,p.y],[760,285])
  const hit = at => { const o = g.call('dummy',{...at,born:0}); o.max = o.hp = 1e6; g.harm(o,100,'item'); const lost = 1e6-o.hp; g.foes = []; return lost }
  assert.ok(Math.abs(hit({x:480,y:285})/hit({x:480,y:80})-1.2)<.01)
  const o = g.call('dummy',{x:400,y:285,born:0}); o.max = o.hp = 1e6
  g.order(o)
  let from = 0
  play(g,2,() => { from += g.bolts.filter(b => Math.abs(b.x-760)<30).length })
  assert.ok(from>0,'it attacks along')
})

test('ranks rise with the points', () => {
  assert.equal(rank(0),'Iron')
  assert.equal(rank(1e9),'Challenger')
  tiers.forEach(([min,name], i) => { assert.equal(rank(min),name); if (i) assert.ok(min>tiers[i-1][0] && rank(min-1)===tiers[i-1][1]) })
})

test('every boss has a title and fights in another way once half of its life is gone', () => {
  for (const kind of bosses) {
    assert.ok(kind.title.length===2 && kind.title.every(s => s.length>5),kind.en)
    if (kind.id!=='clock') assert.equal(typeof kind.rage,'function',kind.en) // the clock gets one more hand
    for (const [w,h] of [[960,570],[460,820]]) for (const level of [1,2]) {
      const g = field(level>1 ? 70 : 20,11,w,h), {hero} = g, o = g.call(kind.id,{x:w/2,y:h*.25,level,born:0})
      let raged = 0
      const old = kind.rage
      if (old) kind.rage = (...a) => { raged++; return old.apply(kind,a) }
      hero.max = hero.hp = 1e9
      play(g,6)
      assert.ok(!o.phase,'too early')
      o.hp = o.max*.4
      play(g,26,() => { hero.hp = hero.max; o.hp = o.max*.4 })
      kind.rage = old
      healthy(g,kind.en)
      assert.equal(o.phase,2,kind.en)
      if (old) assert.ok(raged>=2,`${kind.en} used its new attack ${raged} times`)
      else assert.equal(o.hands.length,2+level)
    }
  }
})
test('every map is a place of its own with its own stones and readable text', () => {
  assert.equal(places.length,5)
  assert.deepEqual([0,1,20,21,40,41,60,61,80,81,100,140].map(w => placeOf(w).id),['dusk','dusk','dusk','frost','frost','moss','moss','ember','ember','reef','reef','reef'])
  const looks = new Set()
  for (const place of places) {
    assert.ok(place.de && place.en)
    for (const ground of [place.glow,place.edge,place.map]) for (const text of ['#ffffff','#d0cce8','#78f6df','#c6a9ff','#ffdc94']) assert.ok(contrast(ground,text)>=6,`${place.id} ${ground} ${text}`)
    for (const turn of [0,.3,.5,.99]) {
      const points = [], c = {beginPath() {},closePath() {},fill() {},stroke() {},ellipse() {},moveTo:(...p) => points.push(p),lineTo:(...p) => points.push(p)}
      drawStone(c,{x:100,y:100,r:30,turn},place)
      assert.ok(points.length>20 && points.flat().every(Number.isFinite),place.id)
      // What you see is as wide as what stops you
      const wide = points.map(p => p[0])
      assert.ok(Math.min(...wide)<78 && Math.min(...wide)>62 && Math.max(...wide)>122 && Math.max(...wide)<138,place.id+[Math.min(...wide),Math.max(...wide)])
      looks.add(points.join())
    }
  }
  assert.ok(looks.size>=10)
})
test('the camera never shows anything beside the field and comes back to where it was', () => {
  const g = {width:960,height:570}
  for (const at of [{x:0,y:0},{x:950,y:300},{x:480,y:560}]) for (const zoom of [1,1.1,1.75]) for (let p = 0; p<=1.001; p += .1) {
    const v = closer(g,at,zoom,p), w = 480/v.k, h = 285/v.k
    assert.ok(v.x-w>-.01 && v.x+w<960.01 && v.y-h>-.01 && v.y+h<570.01,JSON.stringify([at,zoom,p,v]))
  }
  assert.deepEqual(closer(g,{x:9,y:9},1.75,0),{x:480,y:285,k:1})
  // The last hit of a wave is slow at first, then time runs as before.
  const f = field(12), o = f.call('jumper',{x:300,y:300,born:0})
  f.plans = []
  f.harm(o,1e9,'item')
  assert.ok(f.final && !f.final.boss && f.stop===0)
  const step = lastHit(f,f.final)
  let last = 0, time = 0
  for (let r; (r = step(1/60)); time += 1/60) { assert.ok(r[0]>=last-1e-9 && r[0]<=1); last = r[0] }
  assert.ok(last>.95 && time<1)
})
test('the test player gets through the first waves on its own', () => {
  const ends = [3,11,27].map(seed => run({seed,skill:1,to:15}).g)
  for (const g of ends) { healthy(g,'run'); assert.ok(g.wave>=5 && g.score>1500,`ended in wave ${g.wave} with ${g.score} points`) }
})

const digits = s => (s.replace(/(\d),(\d)/g,'$1.$2').match(/\d+(\.\d+)?/g) ?? []).sort().join()
const memory = () => { const box = new Map(); return {getItem:k => box.get(k) ?? null,setItem:(k, v) => box.set(k,v),removeItem:k => box.delete(k)} }

test('every item has a combo and a hint that does not say its name', () => {
  assert.ok(combos.length>=200 && combos.filter(c => c.need.length===3).length>=20)
  assert.equal(new Set(combos.map(c => c.id)).size,combos.length)
  for (const c of combos) {
    assert.ok(c.de && c.en && c.text.de && c.text.en,c.id)
    assert.equal(digits(c.text.de),digits(c.text.en),c.id)
    for (const id of c.need) assert.ok(byId[id],c.id+' needs an unknown item')
  }
  for (const i of items.filter(i => i.k!=='saft')) {
    assert.ok(combos.some(c => c.need.includes(i.id)),i.id+' has no combo')
    assert.ok(clues[i.id]?.de && clues[i.id].en,i.id+' has no hint')
    for (const l of ['de','en']) assert.ok(!clues[i.id][l].toLowerCase().includes(i[l].toLowerCase()),i.id+' gives its name away')
  }
  for (const k of [...enemies,...bosses]) assert.ok(about[k.id]?.de && about[k.id].en,k.id+' is not in the file')
})

test('all combos work in a fight', () => {
  for (const c of combos) {
    const g = field(24,c.id.length)
    for (const id of c.need) shop.put(g,id)
    g.refresh()
    assert.ok(g.pairs.some(p => p.id===c.id),c.id+' does not start')
    for (const id of ['jumper','fan','brawler']) g.call(id)
    play(g,8,(g, t) => {
      if (t%3<.02) g.hero.hp = g.hero.max*.5
      if (g.foes.length<3) g.call('jumper')
      if (t%.5<.02) for (const key of ['q','r',...shop.toolKeys]) g.cast(key,g.foes[0] ?? {x:500,y:200})
      if (t%2<.02) g.cast('d',{x:300+t*20,y:200})
    })
    healthy(g,c.id)
  }
})

test('lightning shows which items belong together and how strong the combo is', () => {
  for (const c of combos) assert.ok(c.k>0 && [1,2,3,4].includes(force(c)),c.id)
  for (const f of [1,2,3,4]) assert.ok(combos.filter(c => force(c)===f).length>=20,'almost no combo is as strong as '+f)
  // Three items are worth more than two of them
  for (const c of combos.filter(c => c.need.length===3)) for (const d of combos) if (d!==c && d.need.every(id => c.need.includes(id))) assert.ok(force(c)>=force(d),c.id)
  const g = field(24), bolts = id => boltsOf(g,g.bag.find(b => b.id===id)), tints = id => [...new Set(bolts(id).match(/<g stroke="[^"]+/g))]
  for (const id of ['funkenstein','taktkugel','sonnenklinge','blutmond','rotglas']) shop.put(g,id)
  assert.deepEqual(tints('funkenstein'),tints('taktkugel'))
  assert.notDeepEqual(tints('funkenstein'),tints('blutmond'))
  assert.equal(bolts('rotglas'),'')
  assert.ok(bolts('blutmond').length>bolts('taktkugel').length*1.5)
  // A colour stays, also when another combo goes
  const before = tints('blutmond')
  g.bag.shift()
  g.refresh()
  assert.deepEqual(tints('blutmond'),before)
  assert.equal(bolts('taktkugel'),'')
})

test('your combos are shown at their items, with what they do', () => {
  const g = field(24), say = s => s, talk = lang => ({t:(de, en) => lang==='de' ? de : en,say})
  for (const id of ['funkenstein','taktkugel','sonnenklinge','blutmond','rotglas']) shop.put(g,id)
  assert.ok(g.pairs.length>=2)
  for (const b of g.bag) {
    const mine = g.pairs.filter(c => c.need.includes(b.id))
    assert.deepEqual(tied(g,b),mine)
    for (const lang of ['de','en']) {
      const html = bonds(g,b,talk(lang))
      assert.equal((html.match(/phase-bond/g) ?? []).length,mine.length)
      for (const c of mine) assert.ok(html.includes(c[lang]) && html.includes(c.text[lang]) && html.includes('--tie:'+tints(g)(c)),c.id)
    }
  }
  assert.equal(bonds(g,g.bag.at(-1),talk('de')),'','this item is alone')
  // The ring in the pause: every combo is a flash from item to item in its colour, stronger ones are wider
  const show = ties => { let html = ''; ring({dataset:{figure:heroes[0].id},toggleAttribute() {},insertAdjacentHTML(_, s) { html = s }},g.bag.map(b => ({k:'',inner:b.id})),g.bag.map(b => b.id),7,ties); return html }
  const list = [{id:'a',at:[0,1],c:'#123456',k:1},{id:'b',at:[1,2,4],c:'#abcdef',k:4},{id:'c',at:[3],c:'#fedcba',k:2}], html = show(list), wide = c => +html.match(new RegExp(`stroke="${c}" stroke-width="([\\d.]+)"`))[1]
  assert.equal((html.match(/data-item=/g) ?? []).length,5)
  assert.equal((html.match(/<g data-tie=/g) ?? []).length,3)
  assert.ok(wide('#abcdef')>wide('#123456') && !/NaN|undefined/.test(html))
  assert.equal(html,show(list),'the flashes stand still')
  assert.ok(!show([]).includes('data-tie'))
  // Two items in one can hold a whole combo
  const pair = combos.find(c => c.need.length===2 && c.need.every(id => ['gold','prisma'].includes(byId[id].k) && !byId[id].key))
  if (pair) {
    g.bag = []
    shop.put(g,pair.need[0])
    g.bag[0].mate = {id:pair.need[1]}
    g.refresh()
    assert.ok(tied(g,g.bag[0]).some(c => c.id===pair.id) && bonds(g,g.bag[0],talk('en')).includes(pair.en),pair.id)
  }
})

test('a strong hit stays in the life bar for a moment and is then gone quickly', () => {
  const step = 1/60, after = (s, share, seconds) => { for (let i = 0; i<seconds*60; i++) follow(s,share,step); return s.old-s.now }
  const strong = follow({},1,step)
  assert.equal(strong.old,1)
  follow(strong,.4,step)
  assert.deepEqual([strong.now,strong.old,strong.strong,strong.flash],[.4,1,true,1])
  assert.ok(after(strong,.4,.38)>.59,'nothing has gone yet')
  assert.ok(after(strong,.4,.1)<.3 && after(strong,.4,.25)<.02 && !strong.strong,'and now it is quick')
  // A small hit does not flash and goes sooner, but many at once count as a strong one
  const small = follow(follow({},1,step),.9,step)
  assert.ok(!small.flash && !small.strong && after(small,.9,.35)<.02)
  const many = follow({},1,step)
  for (const n of [.9,.8,.7,.6]) follow(many,n,step)
  assert.equal(many.strong,true)
  const slow = follow({},1,step)
  for (let i = 1; i<=30; i++) { follow(slow,1-i*.02,step); after(slow,1-i*.02,.2) }
  assert.ok(!slow.strong && !slow.flash,'losing life slowly never flashes')
  // Bright on the left, dark on the right
  const parts = []
  follow(many,.55,step)
  lostPart(many,true,(share, colour) => parts.push([share,parseInt(colour.slice(1,3),16)+parseInt(colour.slice(3,5),16)]))
  assert.ok(parts.length>3 && parts.every(([share,bright], i) => !i || share<parts[i-1][0] && bright>parts[i-1][1]))
  // Healing glows
  const heal = follow(follow({},.3,step),.6,step)
  assert.deepEqual([heal.glow,heal.from,heal.now],[1,.3,.6])
  assert.ok(after(heal,.6,.7)===0 && !heal.glow)
})
test('the bar shows shields behind the life and a mark for every 100 and 1000 life', () => {
  const show = more => {
    const list = [], c = {fillRect(x, y, w, h) { list.push({x,y,w,h,c:c.fillStyle}) },strokeRect() {}}, s = follow({},more.hp/more.max,0)
    bar(c,s,{x:100,y:0,w:200,h:10,col:'#00ff00',marks:true,...more})
    return {life:list.find(r => r.c==='#00ff00'),guard:list.find(r => r.c==='#eef6ff'),marks:list.filter(r => r.c===ink)}
  }
  const full = show({hp:1000,max:1000})
  assert.deepEqual([full.life.x,full.life.w,full.guard,full.marks.length],[0,200,undefined,9])
  const half = show({hp:500,max:1000,guard:200})
  assert.deepEqual([half.life.w,half.guard.x,half.guard.w],[100,100,40])
  // More than the bar holds: everything moves closer together
  const much = show({hp:1000,max:1000,guard:1000})
  assert.deepEqual([much.life.w,much.guard.w],[100,100])
  // With much life only the thick marks are left
  const big = show({hp:9500,max:9500})
  assert.ok(big.marks.length===9 && big.marks.every(m => m.h===10))
})

test('everything solid has the same thick black outline', () => {
  // It is the first thing that is drawn, below everything else
  const first = new RegExp(`^<svg [^>]+>(<defs>.*?</defs>)?<g fill="${ink}" stroke="${ink}" stroke-width="[1-9]`)
  for (const id of [...Object.keys(kinds),...heroes.map(h => 'hero:'+h.id)]) assert.match(figure(id),first,id)
  for (const [,name] of tiers) assert.match(emblem(name),first,name)
  for (const place of places) {
    const lines = []
    drawStone(new Proxy({stroke() { lines.push([this.strokeStyle,this.lineWidth]) }},{get:(o, k) => o[k] ?? (() => {}),set(o, k, v) { o[k] = v; return true }}),{x:50,y:50,r:26,turn:.3},place)
    assert.ok(lines.every(([c]) => c===ink) && lines[0][1]>4,place.id)
  }
})

globalThis.Image ??= class {} // pictures only exist in the browser
// A pen that only remembers: every text, and every circle around the hero with its colour
function pen(g) {
  const rings = new Map(), texts = [], soft = () => ({addColorStop() {}})
  let ring = null, figures = 0 // figures: what has been drawn on top so far
  const c = new Proxy({createLinearGradient:soft,createRadialGradient:soft,measureText:() => ({width:1}),fillText:(text, x, y) => texts.push({text,x,y,after:figures}),drawImage() { figures++ },fillRect() { figures++ },
    beginPath() { ring = null },arc(x, y, r) { if (x===g.hero.x && y===g.hero.y) ring = Math.round(r) },stroke() { if (ring!==null) rings.set(ring,o.strokeStyle) }},{get:(at, k) => at[k] ?? (() => {}),set(at, k, n) { o[k] = n; return true }}), o = {}
  return {c,rings,texts}
}
test('the attack range is only there while you hold the attack move', () => {
  const ring = (g, own) => { const p = pen(g); draw(p.c,g,{calm:true,own}); return p.rings.has(Math.round(g.v.range)) }
  for (const {id} of heroes) {
    const g = newGame(960,570,dice(4),{hero:id}), own = {}
    g.warns = []
    for (const change of [() => {},() => shop.put(g,'weitblick'),() => { g.bag = []; g.twist = twists.find(w => w.id==='close') }]) {
      change()
      g.refresh()
      assert.ok(!ring(g,own),id+' shows its range without a reason')
      own.aims = true
      assert.ok(ring(g,own),id+' does not show its range')
      own.aims = false
      own.glow = g.time+.4
      assert.ok(ring(g,own),'a short tap is enough')
      own.glow = 0
    }
  }
})

test('the life of a boss lies on the ground with its name and hides nothing', () => {
  for (const {id,de,tag} of bosses.map(k => ({...k,id:Object.keys(kinds).find(i => kinds[i]===k)}))) {
    const g = field(10,3), o = g.call(id,{x:480,y:g.height-20,born:0}), name = o => (kinds[o.id].tag ?? [kinds[o.id].de])[0]
    for (let i = 0; i<90; i++) { for (const x of g.foes) { x.busy = x.stun = 0; x.cd = x.t = 99 } g.tick(1/60) }
    assert.ok(o.y<g.height-o.r*1.8-20,id+' hides its ring at the lower edge')
    g.foes = [o]
    g.fx = []
    const p = pen(g)
    draw(p.c,g,{calm:true,name})
    const words = p.texts.filter(t => t.text!==g.hero.level) // the level next to your own life
    assert.equal(words.map(t => t.text).join(''),tag?.[0] ?? de)
    assert.ok(words.every(t => t.after===0),id+' is written over something')
  }
})

test('every item can be drawn while it works, also the ones you press', t => {
  const before = globalThis.document
  globalThis.document = {createElement:() => ({getContext:() => pen({hero:{}}).c})} // a sheet for the stickers
  t.after(() => { globalThis.document = before })
  for (const i of items) {
    const g = field(12), o = g.call('dummy',{x:560,y:300,born:0})
    shop.put(g,i.id)
    g.refresh()
    for (let n = 0; n<90; n++) {
      if (n===5) for (const k of ['q',...shop.toolKeys]) g.cast(k,o)
      g.tick(1/60)
      if (n%6===0) { const p = pen(g); assert.doesNotThrow(() => draw(p.c,g,{calm:true}),undefined,i.id+' breaks the picture') }
    }
  }
})

test('nobody is attacked without an order', () => {
  const start = () => { const g = field(3); g.rocks = []; const foe = x => { const o = g.call('jumper',{born:0,x:g.hero.x+x,y:g.hero.y,life:1e6}); o.stun = 99; return o }; return {g,foe} }
  const shots = (g, seconds, each) => { let n = 0; for (let i = 0; i<seconds*60; i++) { each?.(); g.tick(1/60); n += g.sounds.filter(s => s==='shoot').length; g.sounds.length = 0 } return n }
  {
    const {g,foe} = start(), o = foe(90), other = foe(-90)
    assert.equal(shots(g,2),0,'standing still is no order')
    assert.equal(shots(g,1,() => g.stroll(o)),0,'walking over an enemy is no order')
    assert.equal(g.focus,null)
    assert.ok(g.order(o) && shots(g,1)>0 && g.focus===o)
    o.hp = 0
    assert.equal(shots(g,2),0,'the next one waits for an order')
    assert.ok(other.hp===other.max)
    g.order(other)
    assert.ok(!g.order({x:other.x,y:other.y+200}) && !g.focus,'walking away ends the attack')
  }
  const {g,foe} = start(), o = foe(90)
  shop.put(g,'dauerfeuer')
  g.refresh()
  assert.equal(shots(g,1,() => g.stroll({x:g.hero.x-9,y:g.hero.y})),0)
  g.order(o)
  assert.ok(shots(g,1,() => g.stroll({x:g.hero.x-9,y:g.hero.y}))>0 && g.focus===o,'this item attacks on the way')
  g.stroll({x:80,y:g.hero.y})
  shots(g,6)
  assert.ok(Math.abs(g.hero.x-80)<30,'nobody walks back on their own')
})

test('the menu shows the rank, the points and the way to the next rank', () => {
  const plain = html => html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' '), show = (n, lang) => crest(n,{t:(de, en) => lang==='de' ? de : en,number:x => String(x)})
  assert.match(plain(show(7817,'de')),/Silver 7817 noch 5183 bis Gold/)
  assert.match(plain(show(0,'en')),/Iron 0 2500 to Bronze/)
  assert.match(plain(show(200000,'de')),/Challenger 200000 Höchster Rang/)
  for (const h of heroes) assert.match(h.c,/^#[0-9a-f]{6}$/)
})

test('the pause shows the run as a line with a mark after every tenth wave', () => {
  const line = (wave, lang) => way(wave,100,(de, en) => lang==='de' ? de : en), passed = wave => (line(wave,'de').match(/data-on/g) ?? []).length
  assert.match(line(37,'de'),/aria-label="Welle 37 von 100"/)
  assert.match(line(37,'en'),/aria-label="Wave 37 of 100"/)
  assert.deepEqual([1,9,10,37,90,100].map(passed),[0,0,1,3,9,9])
  assert.match(line(37,'de'),/scaleX\(0\.370\)/)
  // The words stay inside the page at both ends
  for (const wave of [1,100]) assert.ok(+line(wave,'de').match(/<b style="left:([\d.]+)%/)[1]>=8 && +line(wave,'de').match(/<b style="left:([\d.]+)%/)[1]<=92)
})

test('every figure grows in several ways, and the shop shows them', () => {
  const plain = html => html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' '), values = {ad:300,ap:400,as:180,cr:90,cd:400,hp:4000,ar:240,ms:60,ha:120}
  for (const h of heroes) {
    const g = ripe(newGame(960,570,dice(6),{hero:h.id})), all = [...Object.values(h.scales.q),...Object.values(h.scales.r)], by = new Set(all.flatMap(s => Object.keys(s.by)))
    assert.ok(by.size>=3,h.id+' has only one way')
    for (const s of all) for (const k in s.by) {
      const more = {...g.plain,[k==='cdr' ? 'ha' : k]:values[k==='cdr' ? 'ha' : k]}
      assert.ok(grown(s,more,5)>grown(s,g.plain,5),`${h.id} ${s.en} does not grow with ${k}`)
      assert.ok(grown(s,more,5)<=s.max)
    }
    for (const lang of ['de','en']) {
      const t = (de, en) => lang==='de' ? de : en, text = plain(scaling(g,t,n => n.toLocaleString(lang)))
      for (const s of all) assert.ok(text.includes(t(s.de,s.en)),`${h.id}: ${s.en} is missing`)
      assert.ok(!/undefined|NaN|Infinity/.test(text),text)
      assert.ok(text.includes(t('Stufe 1','Rank 1')) && plain(scaling({...g,ult:0},t,String)).includes(t('ab Level 6','from Level 6')))
    }
    // The strongest values still run without trouble
    Object.assign(g.extra,values)
    g.refresh()
    play(g,6,(g, t) => { g.hero.hp = g.hero.max; if (t%.5<.02) { g.hero.cd.q = 0; g.cast('q',g.foes[0] ?? {x:500,y:200}) } if (t<.02) g.cast('r',g.foes[0] ?? {x:500,y:200}) })
    healthy(g,h.id+' with a lot of everything')
  }
  // The Phase Hunter: more Attack Speed, more beams
  const beams = as => {
    const g = ripe(newGame(960,570,dice(6)))
    g.extra.as = as
    g.refresh()
    g.foes = []
    g.queue = []
    g.plans = [{left:99,waits:true,run() {}}]
    g.cast('r',{x:500,y:200})
    const met = new Set()
    for (let i = 0; i<60*5; i++) { g.tick(1/60); for (const b of g.bolts) if (b.key==='r') met.add(b) }
    return met.size
  }
  assert.ok(beams(0)>=25 && Math.abs(beams(120)-beams(0)-20)<2,`${beams(0)} and ${beams(120)} beams`)
})

test('an attack move goes to the enemy closest to the mouse', () => {
  const g = field(3)
  g.rocks = []
  const foe = (x, y) => { const o = g.call('jumper',{born:0,x,y,life:1e6}); o.stun = 99; return o }, near = foe(g.hero.x+60,g.hero.y), far = foe(60,60)
  let shots = 0
  const run = seconds => { shots = 0; for (let i = 0; i<seconds*60; i++) { g.tick(1/60); shots += g.sounds.filter(s => s==='shoot').length; g.sounds.length = 0 } }
  assert.ok(g.hunt({x:120,y:90}) && g.focus===far,'the mouse decides, not the hero')
  run(6)
  const d = Math.hypot(g.hero.x-far.x,g.hero.y-far.y)
  assert.ok(shots>0 && d<=g.v.range+far.r && d>g.v.range*.8,'it walks only until the enemy is in range: '+d)
  g.stroll({x:g.hero.x+30,y:g.hero.y})
  run(2)
  assert.ok(shots===0 && !g.focus,'a right click ends it')
  assert.ok(near.hp===near.max)
  g.foes = []
  assert.ok(!g.hunt({x:300,y:300}) && Math.round(g.goal.x)===300,'without enemies it only walks')
})

test('every rank has a sign of its own', () => {
  const all = tiers.map(([,name]) => emblem(name))
  assert.equal(new Set(all).size,tiers.length)
  for (const s of all) assert.ok(s.startsWith('<svg') && !/NaN|undefined/.test(s))
})

test('the pause shows all values and marks only the changed ones', () => {
  const show = (g, l = 'de') => sheet(g,(de, en) => l==='de' ? de : en,n => String(Math.round(n)),true)
  const on = g => [...show(g).matchAll(/data-on><dt>([^<]+)/g)].map(m => m[1])
  for (const {id} of heroes) {
    const g = newGame(960,570,dice(4),{hero:id})
    g.twist = g.way = null
    g.refresh()
    assert.deepEqual(on(g),[],id)
    assert.equal(show(g).split('<dt>').length,show(g,'en').split('<dt>').length)
    assert.ok(!/NaN|undefined/.test(show(g)+show(g,'en')))
    shop.put(g,'weitblick')
    assert.ok(on(g).includes('Attack Range') && !on(g).includes('Armor'),id)
  }
})

test('values have their League names in both languages', () => {
  const old = /Fähigkeitsstärke|Fähigkeitstempo|Angriffsschaden|Angriffstempo|Lebensraub|Lauftempo|Rüstung|Krit-|Reichweite|\bLebens?\b(?!- und)|ability haste|armour|lifesteal|walking speed|your life\b/
  for (const o of [...items,...combos,...twists,...ways]) assert.ok(!old.test(`${o.text?.de} ${o.text?.en}`),o.id)
  for (const h of heroes) assert.ok(!old.test([h.pde,h.pen,h.qde,h.qen,h.ult.tde,h.ult.ten,h.other.tde,h.other.ten].join()),h.id)
  assert.ok(!old.test(readFileSync('phase-shift/rooms.js','utf8')))
  const plus = speaker(de => de,String).plus
  assert.deepEqual([plus({ha:20}),plus({ap:40,ar:20})].map(s => s.replaceAll('\u00a0',' ')),['+17 % Cooldown Reduction','+40 Ability Power, +20 Armor'])
})

test('all six figures can use their Q and both ults', () => {
  assert.equal(heroes.length,6)
  for (const h of heroes) for (const second of [0,1]) {
    const g = ripe(newGame(960,570,dice(8),{hero:h.id}))
    g.equip(second)
    g.refresh()
    assert.equal(g.kit.ult,second ? h.other : h.ult)
    assert.match(figure('hero:'+h.id),/^<svg .+<\/svg>$/s)
    for (const id of ['jumper','fan','shield']) g.call(id,{x:g.hero.x+120,y:g.hero.y,born:0})
    play(g,1)
    g.hero.hp = g.hero.max
    g.cast('r',g.foes[0] ?? {x:500,y:200})
    assert.ok(g.hero.cd.r>0,h.id+' has no ult')
    play(g,12,(g, t) => { g.hero.hp = g.hero.max; if (t%.5<.02) g.cast('q',g.foes[0] ?? {x:500,y:200}) })
    healthy(g,h.id)
    const locked = newGame(960,570,dice(8),{hero:h.id,mastered:true})
    locked.cast('r',{x:500,y:200})
    assert.ok(!(locked.hero.cd.r>0),h.id+' uses its ult before level 6')
  }
})

test('the ult comes at level 6 and is stronger at 11 and 16, and after the trial', () => {
  for (const h of heroes) for (const second of [0,1]) {
    const u = second ? h.other : h.ult, list = second ? u.scales : h.scales.r, key = Object.keys(list).find(k => list[k].ult), at = (level, mastered) => {
      const g = ripe(newGame(960,570,dice(8),{hero:h.id,mastered}),1+need(level))
      g.equip(second)
      g.refresh()
      const one = grown({...list[key],ult:false},g.v,g.wave)
      assert.equal(g.hero.level,level)
      return [g.ult,Math.round(g.by('r',key)/one*100)/100,Math.round(g.pause('r')/u.cd/g.v.cool*100)/100]
    }
    assert.deepEqual([5,6,10,11,15,16,18].map(n => at(n)[0]),[0,1,1,2,2,3,3],h.id)
    assert.deepEqual([at(6),at(11),at(16)],[[1,1,1],[2,1.25,.9],[3,1.5,.8]],h.id)
    assert.deepEqual([at(6,true),at(16,true)],[[1,1.2,1],[3,1.8,.8]],h.id)
  }
})

test('the books say how much damage every item has done and how much it has protected', () => {
  const dummy = (g, x = 560, life = 1e7) => { const o = g.call('dummy',{x,y:285,born:0}); o.max = o.hp = life; return o }
  const did = (g, id) => g.bag.find(b => b.id===id).did
  // Attacks: a part for the figure, a part for everyone who makes them stronger, nothing for the rest
  const g = field(20), o = dummy(g)
  for (const id of ['kurzklinge','flinkdolch','blechweste']) shop.put(g,id)
  Object.assign(g.hero,{x:480,y:285})
  g.order(o)
  play(g,4)
  assert.ok(Math.abs(g.did.hit-(1e7-o.hp))<1,'every number is in the books once')
  assert.ok(did(g,'kurzklinge').hit>0 && did(g,'flinkdolch').hit>0 && did(g,'blechweste').hit===0)
  assert.ok(did(g,'kurzklinge').hit+did(g,'flinkdolch').hit<g.did.hit*.5)
  // More than an enemy has left does not count
  const before = g.did.hit
  g.harm(dummy(g,700,50),1e6,'item')
  assert.ok(Math.abs(g.did.hit-before-50)<1e-6)
  // What an item sends out is its own, also much later, and so is fire
  const h = field(20), away = dummy(h,900)
  shop.put(h,'brutei')
  Object.assign(h.hero,{x:100,y:100})
  play(h,1)
  h.bag[0].did.hit = h.did.hit = 0
  h.pets.push({kind:'egg',x:0,y:0,left:.5,maker:h.bag[0],end:g => g.burn(away,.01,2)})
  play(h,1.2)
  assert.ok(h.did.hit>0 && did(h,'brutei').hit>h.did.hit*.7)
  // Protection: Armor holds back, extra Health takes, a shield only counts for what it catches
  const p = field(20)
  for (const id of ['blechweste','rotglas']) shop.put(p,id)
  p.refresh()
  play(p,.1)
  p.hurt(1,null)
  assert.ok(did(p,'blechweste').held>0 && did(p,'rotglas').held>0 && did(p,'blechweste').hit===0)
  const held = p.did.held
  p.guard(100,9)
  assert.equal(p.did.held,held)
  p.hero.safe = 0
  p.hurt(.5,null)
  assert.ok(p.did.held>held && p.hero.guard<100)
  // The share counts from the moment you have it, is stored, and two items that melt keep theirs together
  shop.put(g,'donnerfeder')
  g.refresh()
  const late = g.bag.at(-1)
  assert.deepEqual([deeds(g,late).part,late.did.from[0]],[0,g.did.hit])
  const d = deeds(g,g.bag[0])
  assert.ok(d.part>0 && d.part<1 && !d.guards && deeds(p,p.bag[0]).guards)
  const back = newGame(960,570,dice(3),{load:JSON.parse(JSON.stringify(g.pack()))})
  assert.deepEqual([back.did,back.bag[0].did],[g.did,g.bag[0].did])
  const one = {id:'a',up:1,did:{hit:5,held:1,from:[10,3]}}, two = {id:'b',up:0,did:{hit:7,held:2,from:[4,9]}}
  assert.deepEqual(shop.alloy(one,two).did,{hit:12,held:3,from:[4,3]})
  // An older run without books starts them now
  const {did:_,...old} = g.pack()
  for (const b of old.bag) delete b.did
  const older = newGame(960,570,dice(3),{load:old})
  assert.deepEqual([older.did,older.bag[0].did.from],[{hit:0,held:0},[0,0]])
})
test('no item ever has more than the whole run, whatever you carry', () => {
  for (const [i,h] of heroes.entries()) {
    const g = run({seed:i*7919+13,skill:.7,hero:h.id,style:['ad','ap','tank','mix'][i%4],moon:0,watch:g => { if (g.wave>=16) g.state = 'dead' }}).g
    const sum = k => g.bag.reduce((n, b) => n+b.did[k],0)
    assert.ok(g.did.hit>0 && sum('hit')<=g.did.hit*1.0001 && sum('held')<=g.did.held*1.0001,h.id)
    for (const b of g.bag) for (const x of [deeds(g,b).part,deeds(g,b).cover]) assert.ok(x>=0 && x<=1,b.id)
  }
})
test('at level 6 you choose one of two ults, and the run remembers it', () => {
  const names = heroes.flatMap(h => [h.ult,h.other])
  for (const lang of ['de','en']) assert.equal(new Set(names.map(u => u[lang])).size,12,lang)
  const numbers = s => (s.match(/\d+/g) ?? []).join()
  for (const u of names) { assert.ok(u.cd>=30 && u.tde && u.ten); assert.equal(numbers(u.tde),numbers(u.ten),u.en) }
  const g = newGame(960,570,dice(4),{map:true,hero:'weaver'})
  assert.equal(g.second,null)
  g.wave = 13
  g.refresh()
  assert.ok(g.hero.level>=6 && g.ult===0,'nothing on R before you have chosen')
  assert.equal(g.choose(1),false,'only on its page')
  g.state = 'talent'
  g.offer = [talents.find(i => i.step===1 && i.who==='weaver').id]
  g.learn(g.offer[0])
  assert.equal(g.state,'ult')
  const waiting = newGame(960,570,dice(4),{map:true,load:g.pack()})
  assert.ok(waiting.state==='ult' && waiting.choose(0) && waiting.ult===1 && waiting.kit.ult===heroOf.weaver.ult)
  assert.ok(g.choose(1))
  assert.ok(g.ult===1 && g.kit.ult===heroOf.weaver.other && g.state!=='ult')
  assert.equal(newGame(960,570,dice(4),{map:true,load:g.pack()}).kit.ult,heroOf.weaver.other)
  const old = g.pack()
  delete old.second // a run from before there was a choice keeps what it had
  const back = newGame(960,570,dice(4),{map:true,load:old})
  assert.ok(back.second===0 && back.ult===1)
})

test('the second ults do what they say', () => {
  const at = (hero, crowd = 1) => {
    const g = ripe(newGame(960,570,dice(8),{hero}))
    g.equip(1)
    g.refresh()
    g.foes = []
    g.queue = []
    const list = Array.from({length:crowd},(_, i) => { const o = g.call('dummy',{x:g.hero.x+90,y:g.hero.y+(i-(crowd-1)/2)*60,born:0,elite:''}); o.hp = o.max = 1e6; return o })
    return [g,list,() => list.map(o => Math.round(1e6-o.hp))]
  }
  let [g,list,lost] = at('hunter')
  g.v.cr = 0
  g.cast('r',list[0])
  play(g,.5)
  assert.equal(lost()[0],0,'you aim first')
  play(g,.6)
  assert.ok(lost()[0]>1.8*g.by('r','dmg')*100/(100+list[0].ar),'always a critical hit')
  ;[g,list,lost] = at('bulwark')
  g.cast('r',list[0])
  const life = g.hero.hp, one = at('bulwark')
  for (let i = 0; i<4; i++) { g.hero.safe = 0; g.hurt(.3,null); play(g,.35) }
  assert.equal(g.hero.hp,life,'nothing gets through')
  play(g,4)
  one[0].cast('r',one[1][0])
  play(one[0],5)
  assert.ok(lost()[0]>1.4*one[2]()[0],'and every hit makes the answer harder')
  ;[g,list,lost] = at('weaver')
  g.cast('r',list[0])
  g.hero.cd.q = 99
  play(g,.5)
  assert.equal(lost()[0],0,'the runes wait for your Q')
  g.hero.cd.q = 0
  g.cast('q',{x:g.hero.x-200,y:g.hero.y})
  play(g,1)
  assert.ok(lost()[0]>0,'and find the enemies on their own')
  ;[g,list,lost] = at('dancer',2)
  g.cast('r',list[0])
  g.harm(list[0],1000,'item')
  const first = lost()[0]
  g.hero.cd.q = 99
  g.chase = false
  play(g,4.2)
  assert.ok(lost()[0]>first*1.6 && lost()[1]===0,'only who has been hit gets it again')
  ;[g,list,lost] = at('swarm',3)
  g.cast('r',list[0])
  play(g,2.4)
  assert.ok(lost().every(n => n>0) && g.pets.filter(p => p.kind==='bug').length>=8,'an egg for everyone, a beetle from each')
  ;[g,list,lost] = at('time',2)
  g.cast('r',list[0])
  play(g,3.6)
  const hands = lost()
  assert.ok(hands.every(n => n>0) && list.every(o => o.slowLeft>0),'the hand has met everyone')
  play(g,.8)
  assert.ok(lost().every((n, i) => n>2.5*hands[i]),'and at twelve it hits twice as hard')
})

test('every upgrade for Q is complete in both languages and has a name of its own', () => {
  for (const lang of ['de','en']) assert.equal(new Set(talents.map(i => i[lang])).size,talents.length,lang)
  assert.equal(new Set(talents.map(i => i.id)).size,talents.length)
  assert.equal(stepName.length,talentAt.length)
  for (const i of talents) {
    assert.ok(i.text.de.length>15 && i.text.en.length>15,i.id)
    assert.ok(!/undefined|NaN/.test(i.text.de+i.text.en),i.id)
    assert.ok(i.cast || i.hatch || i.bubble || Object.keys(i.on).length || readFileSync('phase-shift/heroes.js','utf8').includes(`'${i.id}'`),i.id+' does nothing')
    assert.ok(!i.who || heroes.some(h => h.id===i.who),i.id)
  }
  for (const h of heroes) for (const step of [1,2,3]) assert.ok(talents.filter(i => i.step===step && (!i.who || i.who===h.id)).length>=5,h.id+' '+step)
})

test('every upgrade works in a fight, for every figure and together with others', () => {
  for (const h of heroes) {
    const mine = talents.filter(i => !i.who || i.who===h.id)
    mine.forEach((i, at) => {
      const g = newGame(960,570,dice(at+5),{hero:h.id,practice:30}), one = g.hero
      // Together with one upgrade of each of the other steps
      g.talents = [1,2,3].map(s => s===i.step ? i : mine.filter(o => o.step===s)[at%mine.filter(o => o.step===s).length]).map(o => ({id:o.id}))
      g.refresh()
      for (let n = 0; n<6*60; n++) {
        while (g.foes.filter(o => o.hp>0).length<5) g.call('dummy',{x:one.x-120+g.random()*240,y:one.y-100+g.random()*200,born:0,life:.3})
        one.hp = one.max
        if (n%30===0) g.cast('q',g.foes[0])
        if (n%130===60) g.cast('d',{x:300+g.random()*300,y:285})
        if (n%50===0) { g.focus = g.foes[0]; g.chase = false }
        g.tick(1/60)
      }
      healthy(g,h.id+' '+i.id)
      assert.equal(g.state,'fight')
      assert.ok(g.pets.length<40 && g.bolts.length<=170,i.id+' leaves too much on the field')
      JSON.stringify(g.talents)
    })
  }
})

// One Q towards a, with enemies ahead, beside and behind: how much damage each of them takes
function aimed(hero, ids, a, more = {}) {
  const g = build({...newPlan(hero),hero,level:14,talents:ids},{random:dice(7)}), h = g.hero, sum = {}, {harm} = g
  Object.assign(g,{foes:[],queue:[],warns:[],rocks:[],plans:[{waits:true,left:1e9,run() {}}],twist:null})
  Object.assign(h,{x:480,y:285,hp:h.max,goal:null,vx:0,vy:0})
  for (const [tag,d,k] of [['near',110,0],['mid',170,0],['far',230,0],['left',150,-TAU/4],['right',150,TAU/4],['back',150,TAU/2]]) Object.assign(g.call('dummy',{x:480+Math.cos(a+k)*d,y:285+Math.sin(a+k)*d,born:0}),{tag,hp:1e7,max:1e7})
  g.harm = (o, ...rest) => { const d = harm(o,...rest); if (d>0) sum[o.tag] = (sum[o.tag] || 0)+d; return d }
  g.refresh()
  Object.assign(g.v,{cr:0},more)
  h.cd.q = 0
  g.cast('q',{x:480+Math.cos(a)*200,y:285+Math.sin(a)*200})
  for (let i = 0; i<180; i++) { g.focus = null; g.chase = false; h.cd.aa = 99; h.hp = h.max; g.tick(1/60); g.sounds.length = 0 }
  return sum
}

test('an upgrade does the same whichever way you aim', () => {
  // These two look for somebody by themselves or bounce off the edge
  const free = ['hunter-bounce','hunter-storm']
  for (const h of heroes) for (const t of [null,...talents.filter(t => t.who===h.id && !free.includes(t.id))]) {
    const rows = [0,1,3,5,6].map(i => aimed(h.id,t ? [t.id] : [],i*TAU/8)), who = r => Object.keys(r).sort().join(' ')
    for (const r of rows) assert.ok(who(r)===who(rows[0]),`${h.id} ${t?.id ?? 'Q'}: ${who(r)}, not ${who(rows[0])}`)
    assert.ok(rows[0].near>0 || rows[0].mid>0 || rows[0].far>0,`${h.id} ${t?.id ?? 'Q'} hits nobody ahead`)
  }
})

test('a second orb of the Rune Weaver does not get her upgrades twice', () => {
  const g = build({...newPlan('weaver'),hero:'weaver',level:14,talents:['weaver-third']},{random:dice(7)}), seen = [], {q} = g
  g.q = o => { seen.push(o); return q(o) }
  g.by = (by => (key, name) => name==='twin' ? 100 : by(key,name))(g.by)
  Object.assign(g,{foes:[],queue:[],rocks:[],plans:[{waits:true,left:1e9,run() {}}],twist:null})
  g.cast('q',{x:g.hero.x+200,y:g.hero.y})
  play(g,.4)
  const twin = seen.find(o => o.again)
  assert.ok(twin && !twin.shot && Math.abs(twin.part-.8*seen[0].part)<1e-9)
})

test('at levels 3, 9 and 14 you choose one of three upgrades, also after a break', () => {
  for (const h of heroes) {
    const g = newGame(960,570,dice(9),{hero:h.id})
    g.hero.level = 2
    assert.equal(offer(g),false)
    talentAt.forEach((level, step) => {
      g.hero.level = level
      assert.ok(offer(g))
      assert.equal(new Set(g.offer).size,3)
      for (const id of g.offer) assert.ok(talentOf[id].step===step+1 && ['',h.id].includes(talentOf[id].who),id)
      assert.ok(g.offer.some(id => talentOf[id].who===h.id))
      g.state = 'talent'
      const back = newGame(960,570,dice(3),{load:JSON.parse(JSON.stringify(g.pack()))})
      assert.equal(back.state,'talent')
      assert.deepEqual(back.offer,g.offer)
      assert.deepEqual(back.talents,g.talents)
      assert.equal(g.learn('nothing'),false)
      assert.ok(g.learn(g.offer[step]))
      assert.equal(g.talents.length,step+1)
      assert.equal(g.offer,null)
    })
    assert.equal(offer(g),false)
  }
  // A run from before there were upgrades
  const old = newGame().pack()
  delete old.talents
  delete old.offer
  const g = newGame(960,570,dice(1),{load:JSON.parse(JSON.stringify(old))})
  assert.deepEqual(g.talents,[])
  healthy(g,'old run')
})

test('every map can be walked to its end on every way', () => {
  for (let i = 1; i<60; i++) {
    const g = newGame(960,570,dice(i),{map:true}), {nodes} = g.board, reached = new Set(nodes.filter(n => n.row===1))
    assert.ok(choices(g).length>1)
    for (let row = 1; row<=rows; row++) assert.ok(nodes.some(n => n.row===row),'row '+row+' is empty')
    for (const n of [...nodes].sort((a, b) => a.row-b.row)) {
      assert.ok(reached.has(n),'a room without a way to it')
      assert.ok(n.lane>=0 && n.lane<lanes && (n.boss || wayOf[n.kind]))
      assert.equal(!!n.boss,n.row%5===0)
      if (n.row<rows) assert.ok(n.to.length,'a dead end')
      for (const at of n.to) { assert.equal(nodes[at].row,n.row+1); reached.add(nodes[at]) }
    }
  }
})

test('rooms, events and special waves are complete in both languages', () => {
  assert.ok(ways.length>=40 && twists.length>=30 && rooms.events.length>=15)
  for (const w of [...ways,...twists]) {
    assert.ok(w.de && w.en,w.id)
    if (w.text) assert.equal(digits(w.text.de),digits(w.text.en),w.id)
  }
  for (const w of ways) assert.match(symbol(w.icon ?? w.id),/^<svg/)
})

test('goals are reachable and what is locked stays out of the shop', () => {
  assert.ok(unlocks.length>=60)
  for (const u of unlocks) { assert.ok(u.n>0 && task(u,'de') && task(u,'en'),u.id); if (u.type==='item') assert.ok(byId[u.what],u.id) }
  for (const h of heroes) { const u = lockOf['ult:'+h.id]; assert.ok(u.key==='trial:'+h.id && u.sum>=30000 && other(u,'de') && other(u,'en')) }
  const locked = new Set(unlocks.map(u => u.id)), g = newGame(960,570,dice(3),{locked})
  g.wave = 60
  for (let i = 0; i<60; i++) {
    g.state = 'shop'
    shop.openShop(g)
    for (const c of g.shop.cards) assert.ok(!locked.has('item:'+c.id),c.id+' is still locked')
    shop.openPrize(g)
    for (const id of g.prize) assert.ok(!locked.has('item:'+id),id+' is still locked')
  }
})

test('a trial makes the ult of its own figure stronger in the middle of a run', () => {
  const count = (hero, act) => {
    const g = newGame(960,570,dice(5),{hero})
    g.queue = []; g.foes = []; g.rocks = []
    for (const [x,hp] of [[60,1],[95,1],[130,1]]) Object.assign(g.call('jumper',{x:g.hero.x+x,y:g.hero.y,born:0}),{hp,ar:0,cd:99})
    act(g)
    return g.tally['trial:'+hero] || 0
  }
  const q = g => { g.cast('q',{x:g.hero.x+200,y:g.hero.y}); for (let i = 0; i<60; i++) g.tick(1/120) }
  assert.equal(count('hunter',q),1,'three hits with one Q count once')
  assert.equal(count('dancer',q),1)
  assert.equal(count('weaver',q),0,'only the fourth Q counts')
  assert.ok(count('weaver',g => { g.self.n = 4; q(g) })>=2)
  assert.ok(count('time',g => { for (const o of g.foes) g.chill(o,.3,2); q(g) })===3)
  assert.ok(count('swarm',g => { g.v.ad = 60; q(g); for (let i = 0; i<200; i++) g.tick(1/120) })>=1)
  assert.equal(count('bulwark',g => { g.hero.hp = g.hero.max*.4; g.tick(1/120); for (const o of g.foes) g.harm(o,99,'q'); for (let i = 0; i<20; i++) g.tick(1/120) }),1)

  const file = openFile(() => memory()), g = newGame(960,570,dice(6))
  g.tally['trial:time'] = 999
  assert.ok(!file.earned(g),'another figure does not help')
  g.tally['trial:hunter'] = lockOf['ult:hunter'].n
  assert.ok(file.earned(g))
  assert.ok(file.take(g).some(u => u.id==='ult:hunter') && g.mastered && !file.earned(g))
  assert.ok(!file.open('ult:bulwark'))
})

test('the map only shows the way to the next bosses', () => {
  const g = newGame(960,570,dice(4),{map:true}), {board} = g
  assert.deepEqual(sight(board),{row:0,from:0,to:5})
  for (const [i,n] of board.nodes.entries()) {
    const {row,from,to} = sight({...board,at:i})
    assert.ok(row===n.row && from<=row && row<to && to%5===0 && to-from===5)
    if (n.row<rows) assert.ok(n.to.every(k => board.nodes[k].row<=to))
  }
})

test('the file adds up all points and keeps the run', () => {
  const box = memory(), file = openFile(() => box)
  const g = newGame(960,570,dice(6),{map:true,locked:file.locked()})
  g.go(choices(g)[0])
  g.score = 31000
  const news = file.take(g)
  assert.ok(news.some(u => u.id==='ult:hunter') && news.some(u => u.id==='hero:time'))
  assert.equal(file.take(g).length,0,'news come once')
  assert.equal(file.value('sum'),31000)
  const again = openFile(() => box)
  assert.equal(again.value('sum'),31000)
  assert.ok(again.open('ult:hunter') && again.file.run)
  // A stored run goes on where it was, with everything you carry
  shop.put(g,'donnerfeder')
  g.refresh()
  g.wave = 5
  g.state = 'shop'
  shop.openShop(g)
  file.take(g)
  const run = openFile(() => box).file.run, back = newGame(960,570,dice(9),{map:true,load:run})
  assert.deepEqual([back.state,back.wave,back.score,back.bag.map(b => b.id),back.board.nodes.length],['shop',5,31000,['donnerfeder'],g.board.nodes.length])
  // A large item had R before the ultimate ability got it.
  const past = newGame(960,570,dice(9),{map:true,load:{...run,bag:[{id:'zeitstopp',key:'r'},{id:'donnerfeder'},{id:'prallschild',key:'w'}]}})
  assert.deepEqual(past.bag.map(b => b.key),['e',undefined,'w'])
  const other = openFile(() => box)
  other.take(back)
  assert.equal(other.value('sum'),31000,'points of a loaded run count once')
  g.state = 'dead'
  file.take(g)
  assert.ok(!openFile(() => box).file.run,'a finished run is gone')
  assert.ok(openFile(() => { throw new Error('blocked') }).open('hero:hunter'))
})

test('progress is never lost: in the middle of a wave, with two tabs, without space', () => {
  const box = memory(), one = openFile(() => box), two = openFile(() => box), game = () => newGame(960,570,dice(6),{map:true})
  const a = game(), b = game()
  a.go(choices(a)[0])
  assert.equal(a.state,'fight')
  a.score = 5000
  a.tally['trial:hunter'] = 12
  one.take(a) // a pause in the wave
  assert.deepEqual([openFile(() => box).value('sum'),openFile(() => box).value('trial:hunter')],[5000,12])
  b.score = 300
  b.tally['trial:hunter'] = 2
  two.take(b) // the other tab has been open for longer
  assert.deepEqual([two.value('sum'),two.value('trial:hunter')],[5300,14])
  assert.ok(one.sync() && !one.sync())
  assert.deepEqual([one.value('sum'),one.value('trial:hunter')],[5300,14])
  one.write()
  two.write()
  assert.equal(openFile(() => box).value('sum'),5300,'nothing counts twice')
  assert.match(other(lockOf['ult:hunter'],'de',5300.4),/^oder 5\.300\u00a0\/\u00a030\.000 Punkte/)

  // Too little space for the run: the progress is stored without it.
  const small = {getItem:k => box.getItem(k),setItem:(k, v) => { if (v.includes('"board"')) throw new Error('full'); box.setItem(k,v) }}, tight = openFile(() => small), c = game()
  c.go(choices(c)[0])
  c.score = 700
  tight.take(c)
  assert.ok(tight.file.kept && openFile(() => box).value('sum')===6000)
  assert.equal(openFile(() => { throw new Error('blocked') }).write(),false)
})

test('cores make an item stronger, at most five times', () => {
  const g = field(10,2)
  shop.put(g,'donnerfeder')
  g.refresh()
  g.state = 'shop'
  g.cores = 1000
  shop.openShop(g)
  let last = g.v.ad
  for (let i = 1; i<=shop.top; i++) { assert.ok(shop.upgrade(g,0)); assert.equal(g.bag[0].up,i); assert.ok(g.v.ad>last); last = g.v.ad }
  assert.ok(!shop.upgrade(g,0) && g.cores<1000)
})

test('cores also make the ability of every item stronger, and the text says so', () => {
  const fixed = []
  for (const lang of ['de','en']) {
    const talk = speaker((de, en) => lang==='de' ? de : en,String)
    for (const i of items.filter(i => i.de && !['saft','teil','klein'].includes(i.k))) {
      const now = talk.about(i,{id:i.id}), best = talk.about(i,{id:i.id,up:shop.top})
      assert.doesNotMatch(now+best,/[{}]|NaN|undefined/,i.id)
      if (now===best) fixed.push(i.id)
    }
  }
  // Two pairs of shoes only have values. What the calendar and the grab bag do is to give you values. Those grow.
  assert.deepEqual([...new Set(fixed)].sort(),['adventskalender','funkenschuhe','kampfschuhe','wundertuete'])
  assert.deepEqual([0,1,5].map(up => val({id:'blutmond',up})),[25,27,35])
})

test('every figure gets stronger with its level, also without items', () => {
  for (let n = 2; n<=highest; n++) assert.ok(need(n)>need(n-1) && levelAt(need(n))===n && levelAt(need(n)-.01)===n-1,'level '+n)
  assert.ok(need(highest)<finale)
  for (const waves of [0,3.3,20,60,99]) assert.ok(share(waves)>=0 && share(waves)<=1 && Math.floor(between(waves)+1e-9)===levelAt(waves))
  for (const h of heroes) {
    const at = wave => { const g = newGame(960,570,dice(4),{hero:h.id}); g.wave = wave-1; g.next(); g.refresh(); return g }
    const early = at(1), late = at(80)
    assert.equal(early.hero.level,1)
    assert.ok(late.hero.level>10 && late.v.hp>early.v.hp*2 && late.v.ad>early.v.ad && late.v.ar>early.v.ar,h.id)
  }
  // The hits grow with it. Without Health and Armor a normal one is a mistake, not the end.
  for (const w of [1,10,20,40,60,80,100]) assert.ok(tune.hit(w)<=.5*bare({hp:600},{hp:104,ar:4.2},between(w-1))+1e-9,'wave '+w)
})

test('all shields together are never bigger than your life', () => {
  const g = field(20)
  for (let i = 0; i<30; i++) g.guard(.2*g.hero.max,5)
  assert.equal(g.hero.guard,g.hero.max)
})

test('the last enemy of a level brings the next one at once', () => {
  const g = field(2)
  g.part = .1
  g.refresh()
  assert.equal(g.hero.level,1)
  const life = g.v.hp
  g.plans = []
  for (let i = 0; i<60 && g.state==='fight'; i++) g.tick(1/60)
  assert.equal(g.hero.level,2)
  assert.ok(g.v.hp>life && g.hero.hp<=g.v.hp)
})

test('life out of damage has a limit that grows with the percent', () => {
  // Someone whose hits are huge, for twenty seconds. How much of the whole life comes back in one second?
  const rate = (ls, hit = 5e4) => {
    const g = field(60,3), o = g.call('dummy',{x:300,y:300,born:0,life:1e9})
    let sum = 0
    g.heal = n => { sum += n }
    g.v.ls = ls
    for (let i = 0; i<20*60; i++) { g.time += 1/60; if (i%15===0) { o.hp = 1e9; o.ar = 0; g.harm(o,hit,'aa',false) } }
    return sum/20/g.hero.max
  }
  const list = [4,10,20,40].map(ls => rate(ls))
  for (let i = 1; i<4; i++) assert.ok(list[i]>list[i-1]*1.15,'more Life Steal has to be worth it: '+list)
  assert.ok(list[0]<.011 && list[3]<.05,'nobody stands still and lives for ever: '+list)
  assert.ok(Math.abs(rate(10,20)-20*.1*4/field(60,3).hero.max)<.0005,'small hits give back exactly what the item says')
  // Abilities have their own limit
  const g = field(60,3), o = g.call('dummy',{x:300,y:300,born:0,life:1e9})
  shop.put(g,'saugkerze')
  g.hero.hp = 1
  g.spell(o,1e6,'q')
  assert.ok(g.hero.hp>1 && g.hero.hp<g.hero.max*.1)
})

test('seven items at +5 open an eighth place, for the rest of the run', () => {
  const g = field(45,2), plain = items.filter(i => i.k==='tank' && !i.key && !i.boot).slice(0,9)
  g.state = 'shop'
  g.purse = g.cores = 1e6
  shop.openShop(g)
  for (const i of plain.slice(0,7)) shop.put(g,i.id).up = shop.top
  g.bag[6].up = shop.top-1
  g.refresh()
  assert.equal(shop.places(g),7)
  assert.equal(shop.block(g,plain[7].id),'full')
  assert.ok(shop.upgrade(g,6))
  assert.equal(shop.places(g),8)
  assert.ok(shop.undo(g))
  assert.equal(shop.places(g),7,'taking the last step back closes it again')
  assert.ok(shop.upgrade(g,6))
  g.shop.cards = [{id:plain[7].id},{id:plain[8].id}]
  assert.ok(shop.buy(g,0))
  assert.equal(g.bag.length,8)
  assert.equal(shop.block(g,plain[8].id),'full','there is only one more')
  shop.sell(g,0)
  assert.equal(shop.places(g),8,'it stays open')
  assert.equal(shop.places(newGame(960,570,dice(1),{load:g.pack()})),8,'also after loading')
  // An item that can not reach +5 does not count, and a run from before gets its place right away
  const h = field(45,2)
  for (const i of [...plain.slice(0,6),items.find(i => i.k==='klein')]) shop.put(h,i.id).up = shop.top
  delete h.bag[6].up
  h.refresh()
  assert.equal(shop.places(h),7)
  const old = g.pack()
  delete old.wide
  old.bag = plain.slice(0,7).map(i => ({id:i.id,up:shop.top}))
  assert.equal(shop.places(newGame(960,570,dice(1),{load:old})),8)
})

test('once in a run an item at +5 wakes up, and that opens the eighth place as well', () => {
  const g = field(45,2), ids = ['sonnenklinge','wechselklinge']
  g.state = 'shop'
  g.purse = 1e6
  g.cores = shop.wakePrice+30
  shop.openShop(g)
  for (const id of ids) shop.put(g,id).up = shop.top-1
  const [form] = offers(g.bag[0]).slice(-1)
  assert.ok(!shop.canWake(g,0) && !shop.wake(g,0,form),'only at the highest step')
  assert.ok(shop.upgrade(g,0))
  assert.equal(shop.places(g),7)
  const {cores} = g
  assert.ok(!shop.wake(g,0,'nothing'))
  assert.ok(shop.wake(g,0,form))
  assert.equal(g.cores,cores-shop.wakePrice)
  assert.equal(shop.places(g),8)
  assert.ok(shop.undo(g))
  assert.deepEqual([shop.places(g),g.cores,g.bag[0].live,g.woken],[7,cores,undefined,''])
  g.cores = shop.wakePrice-1
  assert.ok(!shop.wake(g,0,form),'it has its price')
  g.cores = 500
  assert.ok(shop.wake(g,0,form))
  assert.ok(shop.upgrade(g,1))
  assert.ok(!shop.canWake(g,1),'only once')
  // Later on seven items at +5 do not open another one, and the run remembers
  for (const i of items.filter(i => i.k==='tank' && !i.key && !i.boot).slice(0,5)) shop.put(g,i.id).up = shop.top
  g.refresh()
  assert.equal(shop.places(g),8)
  const next = newGame(960,570,dice(1),{load:g.pack()})
  assert.equal(next.bag[0].live.form,form)
  assert.ok(next.on.some(([b,on]) => b===next.bag[0].live && formOf[form].on.isPrototypeOf(on)))
  assert.ok(shop.places(next)===8 && !shop.canWake(next,1))
  // In the furnace it stays awake, whichever side it is on
  assert.equal(shop.alloy(g.bag[0],g.bag[1]).live.form,form)
  const other = shop.alloy(g.bag[1],g.bag[0])
  assert.ok(other.live.form===form && !other.mate.live)
  assert.ok(shop.sell(g,0))
  assert.ok(!shop.canWake(g,0) && shop.places(g)===8,'sold is sold')
})

test('every item has three ways to wake up, and all of them work in a fight', () => {
  const digits = s => (s.replace(/(\d),(\d)/g,'$1.$2').match(/\d+(\.\d+)?/g) ?? []).sort().join(), taken = new Set(), hits = new Set()
  for (const f of forms) assert.ok(f.de && f.en && f.text.de && digits(f.text.de)===digits(f.text.en),f.id)
  assert.equal(new Set(forms.map(f => f.de)).size,forms.length)
  for (const i of items.filter(i => !['teil','klein','saft'].includes(i.k))) {
    const list = offers({id:i.id})
    assert.ok(list.length===3 && new Set(list).size===3 && list.every(id => formOf[id]),i.id)
    assert.equal(list.includes('load'),!!i.key,i.id)
    const id = list.find(id => !taken.has(id))
    if (!id) continue
    taken.add(id)
    const g = build({hero:'hunter',level:14,bag:[{id:i.id,up:5,form:id}],talents:[]},{random:dice(3)}), hall = yard(g,true), {harm} = g, own = g.bag[0]
    g.harm = (o, n, kind, ...x) => { if (kind==='item') hits.add(id); return harm(o,n,kind,...x) }
    assert.equal(own.live.form,id)
    for (let t = 0; t<9*60; t++) {
      hall.step(1/60)
      const o = g.near(g.hero,900)[0]
      if (o) { g.focus = o; g.cast('q',o); if (own.key) g.cast(own.key,o) }
      g.tick(1/60)
      g.hero.hp = Math.max(g.hero.hp,g.hero.max/2)
    }
    assert.ok(g.pets.some(p => p.awake && p.of===own.live),id+' is there')
    assert.ok(Number.isFinite(g.hero.hp) && g.foes.every(o => Number.isFinite(o.hp)),id)
  }
  assert.equal(taken.size,forms.length)
  for (const id of ['carousel','boomerang','hand','blade','cloud','meteor','whirl','heart']) assert.ok(hits.has(id),id+' hits')
  // The twin of an item counts twice, a curse only once
  const v = form => build({hero:'hunter',level:11,bag:[{id:'sonnenklinge',up:5,form}],talents:[]}).v.cd
  assert.equal(v('twin')-200,2*(v()-200))
  // Two uses in a row
  const k = items.find(i => i.k==='koennen'), g = build({hero:'hunter',level:11,bag:[{id:k.id,up:5,form:'load'}],talents:[]}), b = g.bag[0]
  g.call('dummy',{x:g.hero.x+90,y:g.hero.y,born:0})
  assert.ok(g.cast(b.key,g.foes[0]))
  assert.ok(g.hero.cd[b.key]<.5)
  g.hero.cd[b.key] = 0
  assert.ok(g.cast(b.key,g.foes[0]))
  assert.ok(g.hero.cd[b.key]>2)
})

test('the strip with your eyes only comes when the ultimate ability really starts', () => {
  const g = field(5,4), at = {x:g.hero.x+100,y:g.hero.y}
  g.ult = 0
  g.cast('r',at)
  assert.equal(g.shown,undefined,'not before level 6')
  g.ult = 1
  assert.ok(g.cast('r',at))
  const first = g.shown
  assert.equal(first,g.time)
  pass(g,.5)
  assert.equal(g.cast('r',at),false)
  assert.equal(g.shown,first,'and not while it has to wait')
})

test('a hit that is far too strong sends an enemy flying, but only for the eyes', () => {
  const g = field(5,4), hit = (much, more = {}) => {
    g.fx = []
    const o = Object.assign(g.call('dummy',{x:g.hero.x+120,y:g.hero.y,born:0}),{hp:100,max:100},more)
    g.harm(o,much,'pure')
    return [o,g.fx.filter(f => f.kind==='flung')]
  }
  const [weak,none] = hit(130), [o,[f]] = hit(100*(1+tune.fling)+5), [,[far]] = hit(4000)
  assert.ok(weak.dead && !none.length,'a normal defeat stays as it is')
  assert.ok(o.dead && f.id==='dummy' && Math.cos(f.a)>.8,'away from you')
  assert.ok(far.far>f.far)
  assert.equal(hit(4000,{boss:true})[1].length,0,'nobody throws a boss')
  for (let i = 0; i<20; i++) g.harm(Object.assign(g.call('dummy',{x:300,y:200,born:0}),{hp:100,max:100}),4000,'pure')
  assert.equal(g.fx.filter(f => f.kind==='flung').length,7,'never too many at once')
  g.calm = true
  assert.equal(hit(4000)[1].length,0,'and none without motion')
})

test('a very strong hit makes an enemy reel, but not a boss and not again and again', () => {
  const g = field(5,4), foe = (more = {}) => Object.assign(g.call('hound',{x:g.hero.x+150,y:g.hero.y,born:0}),{hp:1000,max:1000,ar:0},more)
  const o = foe(), x = o.x, enough = 1000*tune.reel.share
  g.harm(o,enough-10,'pure')
  assert.ok(!o.reel,'a normal hit is not enough')
  o.hp = 1000; o.busy = 1; g.warns.push({o,left:1})
  g.harm(o,enough+10,'pure')
  assert.ok(o.reel && !o.busy && !g.warns.some(w => w.o===o),'and the attack is gone')
  assert.equal(g.fx.filter(f => f.kind==='crumbs').length,1)
  assert.ok(g.sounds.includes('wobble'))
  g.hero.cd.aa = 99; g.focus = null
  pass(g,tune.reel.time+.05)
  assert.ok(!o.reel && o.x>x+tune.reel.push*.6,'it stands again, further back')
  o.hp = 1000
  g.harm(o,enough+10,'pure')
  assert.ok(!o.reel,'it has to rest first')
  o.hp = 1000; o.reeled -= tune.reel.rest
  g.harm(o,enough+10,'pure')
  assert.ok(o.reel)
  const post = foe({still:true}), there = post.x, boss = foe({boss:true}), dead = foe()
  for (const q of [post,boss]) g.harm(q,enough+10,'pure')
  g.harm(dead,1010,'pure')
  assert.ok(post.reel && !boss.reel && !dead.reel)
  pass(g,.3)
  assert.ok(Math.abs(post.x-there)<1,'what stands fast is not pushed')
})

test('your figure looks to what it shoots at until it walks, however fast it attacks', () => {
  for (const {id} of heroes) for (const rate of [.8,2.4,7]) {
    const g = field(5,4,960,570,{hero:id}), {hero} = g, o = Object.assign(g.call('dummy',{x:hero.x-60,y:hero.y-70,born:0}),{hp:1e9,max:1e9}), off = a => Math.abs(wrap(pose(g).aim-a))
    const step = () => { g.v.rate = rate; o.x = Math.min(o.x,hero.x-40); g.tick(1/60); return pose(g) }
    g.focus = o; g.chase = true; g.goal = null
    let last = step(), shots = 0, jumps = 0
    assert.ok(last.on && last.left,id+' turns to the enemy at once')
    for (let i = 0; i<240; i++) {
      const p = step()
      assert.ok(off(angle(hero,o))<.05,id+' keeps looking at it')
      for (const k of ['draw','since','gap','cast']) assert.ok(Number.isFinite(p[k]),k)
      assert.ok(p.draw>=0 && p.draw<=1)
      if (p.shots>last.shots) { shots++; if (shots>1 && last.draw<.75) jumps++; assert.ok(p.since<.03 || p.late) }
      else assert.ok(p.draw>=last.draw-1e-6 || p.late || last.late,'it never lets go halfway')
      last = p
    }
    assert.ok(Math.abs(shots-4*rate)<=2,`${id}: one stroke for every shot, ${shots}`)
    assert.equal(jumps,0,'it is ready before every shot')
    // Then it walks away: it looks where it walks and no longer stands as if it attacks
    g.focus = null; g.goal = {x:hero.x+150,y:hero.y}
    for (let i = 0; i<20; i++) last = step()
    assert.ok(off(0)<.3 && !last.on && !last.left && last.draw===0,id+' looks where it walks')
  }
})

test('a stroke always fits between two shots, a cast into its cooldown', () => {
  for (const gap of [1.5,.42,.2,1/7,.05]) assert.ok(windup(gap)<gap*.6 && windup(gap)<=.26)
  for (const key of ['q','r','d','w']) for (const pause of [60,2,.5,.25]) assert.ok(casting(key,pause)<=pause && casting(key,pause)>=.16)
  // The first shot comes out of nothing. It waits a moment on the picture, the rules do not.
  const g = field(5,4), o = Object.assign(g.call('dummy',{x:g.hero.x+90,y:g.hero.y,born:0}),{hp:1e9,max:1e9})
  g.hero.cd.aa = 0; pose(g)
  g.focus = o; g.tick(1/60)
  const p = pose(g)
  assert.ok(g.bolts.length && p.late===quick && p.shot===g.time && p.draw<1)
  assert.ok(Math.abs(wrap(p.aim))<.2)
  // While it walks and attacks at the same time it looks at the enemy, its steps go somewhere else
  g.v.run = true; g.goal = {x:g.hero.x,y:g.hero.y+200}
  for (let i = 0; i<20; i++) { g.v.run = true; g.focus = o; g.tick(1/60); pose(g) }
  assert.ok(Math.abs(wrap(pose(g).aim-angle(g.hero,o)))<.05 && g.hero.vy>40)
  // Nobody turns around because enemies push them
  g.focus = null; g.goal = null; g.v.run = false; pass(g,1)
  const {aim} = pose(g); g.hero.x -= 3; g.tick(1/60)
  assert.equal(pose(g).aim,aim)
})

test('how it looks to reel: round, soft and gone at the end', () => {
  const still = {a:0,seed:.4,end:.75,left:.75}, at = left => sway({...still,left})
  assert.deepEqual(sway(null),{lean:0,tall:1,wide:1})
  assert.deepEqual(sway(still,true),{lean:0,tall:1,wide:1},'and nothing moves without motion')
  assert.ok(Math.abs(at(.001).lean)<.01 && at(.001).tall>.98,'it ends upright, without a jump')
  let last = at(.75)
  for (let left = .75; left>0; left -= 1/60) { const n = at(left); assert.ok(Math.abs(n.lean-last.lean)<.13 && n.tall>.65 && n.tall<1.15); last = n }
  const f = {x:0,y:0,a:0,r:17,up:0,seed:.4,end:1.15}
  assert.ok(crumbs({...f,left:.2}).every(p => p.up<.01 && p.flat<.7),'they lie flat on the ground')
  assert.ok(crumbs({...f,left:0}).every(p => p.r<.01) && !flower({...f,left:.5}))
})

test('the shop knows which item makes a combo with yours', () => {
  const two = combos.find(c => c.need.length===2), three = combos.find(c => c.need.length===3), bag = (...ids) => ids.map(id => ({id}))
  assert.ok(chances(bag(two.need[0]),two.need[1]).full.includes(two))
  assert.ok(chances(bag(three.need[0]),three.need[1]).part.includes(three))
  assert.ok(chances(bag(three.need[0],three.need[1]),three.need[2]).full.includes(three))
  for (const none of [chances([],two.need[0]),chances(bag(...two.need),two.need[1])]) assert.deepEqual(none,{full:[],part:[]})
})

test('the star lies on the card that makes you strongest, and only on one you can buy', () => {
  const at = (hero, bag, cards, purse = 9000, wave = 15) => {
    const g = ripe(newGame(960,570,dice(5),{hero}),wave)
    for (const id of bag) shop.put(g,id)
    Object.assign(g,{purse,state:'shop'})
    shop.openShop(g)
    g.shop.cards = cards.map(c => typeof c==='string' ? {id:c} : c)
    return g
  }
  const pick = g => g.shop.cards[best(g)]?.id
  // Something big helps more than something small, as long as you can pay for it
  assert.equal(pick(at('hunter',[],['kieselstein','sonnenklinge','briefmarke'])),'sonnenklinge')
  assert.equal(pick(at('hunter',[],['kieselstein','sonnenklinge','briefmarke'],700)),'kieselstein')
  assert.equal(pick(at('hunter',[],['kieselstein',{id:'sonnenklinge',sold:true},'briefmarke'])),'kieselstein')
  assert.equal(pick(at('hunter',[],['kieselstein',{id:'sonnenklinge',free:true}],0)),'sonnenklinge','a gift costs nothing')
  assert.deepEqual([best(at('hunter',[],['sonnenklinge'],100)),best(at('hunter',[],['stempelkarte','briefmarke']))],[-1,-1],'nothing you could buy, or nothing that makes you stronger')
  // It depends on who you are: magic is worth more to the Rune Weaver than to the Blade Dancer
  const gain = (hero, id) => { const g = at(hero,[],[]); return strength(g,[{id}],id)-strength(g,[]) }
  assert.ok(gain('weaver','funkenstein')-gain('weaver','kurzklinge')>gain('dancer','funkenstein')-gain('dancer','kurzklinge'))
  // Nothing in your run changes while it thinks
  const g = at('hunter',['donnerfeder','lupe'],['sonnenklinge','kettenblitz','prallschild','blutschwur']), before = JSON.stringify([g.pack(),g.v,g.hero.hp])
  let rolls = 0
  g.random = () => { rolls++; return .5 }
  const first = best(g)
  assert.deepEqual([JSON.stringify([g.pack(),g.v,g.hero.hp]),rolls,best(g)],[before,0,first])
  // Every item can be tried out, for every figure
  for (const [n,i] of items.entries()) if (i.k!=='saft') { const h = at(heroes[n%6].id,[],[]), x = strength(h,[{id:i.id}],i.id,true); assert.ok(Number.isFinite(x),i.id) }
})

// In the practice yard for some seconds, always with an order to attack and every key that is ready
function drill(plan, seconds, seed = 7) {
  const g = build(plan,{random:dice(seed)}), y = yard(g,plan.fight), met = new Set()
  for (let i = 0; i<seconds*60; i++) {
    const o = g.near(g.hero,900).sort((a, b) => !!a.boss-!!b.boss)[0]
    met.add(o)
    if (o) { g.focus = o; for (const k of ['q','r',...shop.toolKeys]) if (i%20===0 && !(g.hero.cd[k]>0)) g.cast(k,o) }
    g.tick(1/60)
    y.step(1/60)
    g.sounds.length = 0
  }
  return {g,y,met}
}
test('in the practice yard every level and every figure is as strong as in a run', () => {
  for (let level = 1; level<=highest; level++) {
    const g = build({...newPlan('hunter'),level})
    assert.equal(g.hero.level,level,'level '+level)
    assert.equal(g.wave,waveOf(level))
    assert.ok(level<2 || levelAt(waveOf(level)-1)<level,'the first wave with level '+level)
  }
  for (const {id} of heroes) {
    const plan = {...newPlan(id),level:18}, real = newGame(960,570,dice(3),{hero:id})
    real.wave = waveOf(18)
    real.part = 1 // the level comes at the end of this wave
    real.refresh()
    assert.deepEqual(build(plan).v,real.v,id)
    const {g,y} = drill({...plan,fight:true},12)
    healthy(g,id)
    assert.ok(y.rate()>50,`${id} makes ${y.rate()} damage per second`)
    assert.equal(g.state,'fight')
    assert.equal(g.wave,waveOf(18))
  }
})
test('every item, every combo and every upgrade can be tried out on dummies', () => {
  for (const c of combos) {
    const g = build({...newPlan('hunter'),bag:c.need.map(id => ({id,up:0}))}), y = yard(g)
    assert.ok(g.pairs.includes(c),c.id+' is not on')
    for (let i = 0; i<40; i++) { g.focus = g.near(g.hero,900)[0]; g.tick(1/30); y.step(1/30); g.sounds.length = 0 }
    healthy(g,c.id)
  }
  for (const {id} of items) {
    const g = build({...newPlan('weaver'),bag:[{id,up:shop.top}]}), b = inside(g.bag).find(b => b.id===id)
    assert.ok(b,id+' is missing')
    healthy(g,id)
  }
  for (const {id} of heroes) for (let n = 0; n<10; n++) {
    const steps = stepName.map((_, step) => { const list = talents.filter(x => x.step===step+1 && (!x.who || x.who===id)); return list[n%list.length].id })
    const {g} = drill({...newPlan(id),talents:steps},2,n+1)
    assert.deepEqual(g.talents.map(x => x.id),steps)
    healthy(g,id+' '+steps)
  }
})
test('dummies come back, and with another figure only its own upgrades are gone', () => {
  const plan = {...newPlan('hunter'),level:8,bag:['sonnenklinge','blutmond','donnerfeder'].map(id => ({id,up:shop.top}))}, {g,met} = drill(plan,40), dummies = g.foes.filter(o => o.id==='dummy' && o.hp>0)
  assert.ok(met.size>14,`only ${met.size} came`)
  assert.ok(dummies.length>1 && dummies.some(o => o.boss))
  const own = talents.find(x => x.step===1 && x.who==='hunter').id, common = talents.find(x => x.step===2 && !x.who).id
  plan.talents = [own,common]
  change(plan,'dancer')
  assert.deepEqual(plan.talents,[undefined,common])
  assert.equal(plan.bag.length,3,'the items stay')
})
test('after a defeat you see who hit you, with what and how hard', () => {
  const g = field(20), {hero} = g, o = g.call('brawler',{x:hero.x+30,y:hero.y,born:0})
  assert.equal(recap(g),null,'nobody has been defeated yet')
  const blow = (...a) => { hero.safe = 0; return g.hurt(...a) }
  blow(.2,null,{dot:true,by:'spider',how:'pool'})
  for (let i = 0; i<3 && hero.hp>0; i++) blow(.3,o,{how:'circle'})
  play(g,.5)
  hero.hp = 5
  blow(1,o,{shot:true})
  const r = recap(g)
  assert.equal(g.state,'dead')
  assert.ok(r.list.length<=3 && r.list.some(x => x.last && x.id==='brawler' && x.how==='shot') && r.flash)
  assert.ok(Math.abs(r.sum-g.blows.reduce((n, b) => n+b.n,0))<1e-6)
  for (const lang of ['de','en']) {
    const html = lookBack(g,{t:(de, en) => lang==='de' ? de : en,number:n => String(Math.round(n)),figure,picture:String,symbol})
    assert.ok(html.includes(lang==='de' ? 'Schläger' : 'Brawler') && html.includes(lang==='de' ? 'Letzter Treffer' : 'Last hit') && !/undefined|NaN/.test(html),html)
  }
  assert.deepEqual([{kind:'line'},{kind:'circle',lob:true},{kind:'circle',leap:true},{kind:'line',how:'charge'}].map(howOf),['line','lob','leap','charge'])
})
test('every enemy is named when it hits, also by what it left on the ground', () => {
  for (const kind of [...enemies,...bosses]) {
    const g = field(60,9)
    g.hurt = ((hurt) => (...a) => { g.hero.hp = g.hero.max; return hurt(...a) })(g.hurt)
    g.call(kind.id ?? Object.keys(kinds).find(k => kinds[k]===kind),{x:g.hero.x+90,y:g.hero.y,born:0,level:3})
    play(g,14)
    assert.ok(g.blows.every(b => b.id),`${kind.en} hit without a name: ${JSON.stringify(g.blows.find(b => !b.id))}`)
  }
})

test('the shop shows what an item would change without changing anything', () => {
  const g = field(10), t = de => de, number = n => Math.round(n).toLocaleString('de-DE')
  shop.put(g,'riesenherz')
  g.purse = 1e5
  g.state = 'shop'
  const before = JSON.stringify([g.bag,g.v,g.hero.hp,g.links,g.met.combos.size,g.tally])
  for (const i of items.filter(i => i.k!=='saft')) {
    const next = shop.trying(g,i.id), html = sheet(g,t,number,true,next)+scaling(g,t,number,next)
    assert.ok(!/undefined|NaN/.test(html),i.id)
    assert.equal(JSON.stringify([g.bag,g.v,g.hero.hp,g.links,g.met.combos.size,g.tally]),before,i.id+' left a trace')
  }
  // What it promises is what you get
  for (const id of ['rotglas','adlerauge','turmhoch'].filter(id => byId[id])) {
    const next = shop.trying(g,id,[]), h = {...g,bag:[...g.bag]}
    shop.put(g,id)
    for (const k in next) assert.equal(g.v[k],next[k],id+' '+k)
    g.bag = h.bag
    g.refresh()
  }
  assert.match(sheet(g,t,number,true,{...g.v,hp:g.v.hp+500,ar:g.v.ar-5}),/data-better><dt>Health<.*data-worse><dt>Armor</s)
  assert.deepEqual([rises('1.571','921'),rises('9 %','17 %'),rises('1,5 s','1,4 s'),rises('+5 %','\u22123 %'),rises('1,571','1,821')],[-1,1,-1,-1,1])
})

test('the best score stays, also without a working memory', () => {
  const box = new Map([['phase-shift.scores.v1','{"last":9,"best":99}']]), storage = {getItem:k => box.get(k) ?? null,setItem:(k, v) => box.set(k,v)}
  const book = scoreBook(() => storage)
  assert.deepEqual(book.read(),{last:null,best:0,wave:0})
  book.save(500,12)
  book.save(200,7)
  assert.deepEqual(scoreBook(() => storage).read(),{last:200,best:500,wave:12})
  book.save(NaN)
  assert.equal(box.get('phase-shift.scores.v1'),'{"last":9,"best":99}')
  const closed = scoreBook(() => { throw new Error('blocked') })
  closed.save(70,3)
  assert.equal(closed.read().best,70)
})

test('the game is a page of its own and needs nothing from the rest of the site', () => {
  const page = readFileSync('phase-shift/index.html','utf8')
  assert.match(page,/import\('\.\/index\.js'\)/)
  for (const name of readdirSync('phase-shift').filter(n => /\.(js|css|html|webmanifest)$/.test(n))) assert.doesNotMatch(readFileSync('phase-shift/'+name,'utf8'),/['"(]\.\.\//,name)
  if (whole) for (const name of readdirSync('purpleos').filter(n => /\.(js|css|html)$/.test(n))) assert.doesNotMatch(readFileSync('purpleos/'+name,'utf8'),/phase-shift/,name)
  // Every rule is only for the game.
  const css = readFileSync('phase-shift/style.css','utf8').replace(/\/\*[^]*?\*\//g,'').replace(/@keyframes phase-[^]*?\}\}/g,'').replace(/@media[^{]+\{/g,'')
  for (const [,selector] of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const one of selector.split(/,(?![^(]*\))/)) assert.match(one.trim(),/^#phase/,one)
})

test('the pace bar forgives: it falls slowly, and hits only get harder once it is empty', () => {
  const g = newGame(960,570,dice(5))
  assert.equal(g.tempo(),2)
  g.clock = 10
  assert.ok(g.tempo()>1.5,'after ten seconds in the first wave')
  for (const [w,time] of [[15,15],[35,30]]) assert.ok(1-time/tune.par(tune.units(w))>.25,'wave '+w)
  assert.ok(tune.bossPar(5)>=60)
  const hit = clock => { Object.assign(g.hero,{hp:g.hero.max,safe:0,gone:0,guard:0}); g.clock = clock; g.hurt(.3,null); return g.hero.max-g.hero.hp }
  assert.equal(hit(g.par),hit(0))
  assert.ok(hit(g.par+10)>hit(0))
})

test('the list of files is up to date, so nobody plays an old version', () => {
  const list = JSON.parse(readFileSync('phase-shift/files.json','utf8')), print = name => createHash('sha256').update(readFileSync('phase-shift/'+name)).digest('hex').slice(0,10)
  assert.deepEqual(list,Object.fromEntries(readdirSync('phase-shift').filter(name => /\.(js|css)$/.test(name)).sort().map(name => [name,print(name)])),'run npm run build')
})

test('the own page can be put on the home screen', () => {
  const app = JSON.parse(readFileSync('phase-shift/manifest.webmanifest','utf8')), page = readFileSync('phase-shift/index.html','utf8')
  assert.equal(app.start_url,'./')
  for (const path of [...app.icons.map(i => i.src),...[...page.matchAll(/href="(icons\/[^"]+)"/g)].map(m => m[1])]) assert.ok(existsSync('phase-shift/'+path),path)
  assert.match(page,/rel="manifest" href="manifest\.webmanifest"/)
})

test('the sliders of the game and of PurpleOS work on their own and come back after mute', () => {
  for (const [v,words] of [[gameVolume,['Lautstärke: Spiel','Volume: Game']],[musicVolume,['Lautstärke: Musik','Volume: Music']]].filter(([v]) => v)) {
    assert.equal(v.level(),100)
    let told = 0
    const stop = new AbortController()
    v.hear(() => told++,stop.signal)
    v.setLevel(50)
    assert.deepEqual([v.level(),v.strength()],[50,.25])
    v.toggle()
    assert.deepEqual([v.level(),v.strength()],[0,0])
    v.toggle()
    assert.equal(v.level(),50)
    v.setLevel(5)
    v.setLevel(-20)
    assert.equal(v.level(),0)
    v.toggle()
    assert.equal(v.level(),25,'comes back so loud that you hear it')
    v.setLevel(400)
    assert.equal(v.level(),100)
    v.setLevel(100)
    assert.equal(told,7,'only tells when something changed')
    stop.abort()
    v.setLevel(50)
    assert.equal(told,7)
    for (const [i,lang] of ['de','en'].entries()) {
      const html = v.slider(lang)
      assert.ok(html.includes(`aria-label="${words[i]}"`))
      assert.equal(html.match(/data-on/g).length,10,'half of the bars')
    }
    v.setLevel(100)
  }
})
test('the sliders remember, also what was set before there were two, and survive damaged data', () => {
  const from = (v, box) => v.load(() => ({getItem:k => box[k] ?? null})), full = {n:100,off:false}, old = '{"music":{"n":35,"off":true},"game":{"n":60,"off":false}}'
  for (const v of [gameVolume,musicVolume].filter(Boolean)) {
    assert.deepEqual(from(v,{}),full)
    assert.deepEqual(v.load(() => { throw new Error('blocked') }),full)
    for (const bad of ['oops','[]','7','{"music":null,"game":{"n":"9e9","off":1}}']) assert.deepEqual(from(v,{'purpleos.volume':bad}),full,bad)
  }
  if (whole) assert.deepEqual(from(musicVolume,{'purpleos.volume':old}),{n:35,off:true})
  assert.deepEqual(from(gameVolume,{'phase-shift.sound':'off'}),{n:100,off:true})
  assert.deepEqual(from(gameVolume,{'phase-shift.sound':'off','purpleos.volume':old}),{n:60,off:false})
  assert.deepEqual(from(gameVolume,{'phase-shift.volume':'{"n":20,"off":false}','purpleos.volume':old}),{n:20,off:false})
})
test('every sound the game asks for is there', () => {
  const text = readFileSync('phase-shift/sounds.js','utf8'), there = new Set([...text.matchAll(/^  (\w+):\(\) =>/gm)].map(m => m[1]))
  for (const file of readdirSync('phase-shift').filter(f => f.endsWith('.js'))) {
    for (const [,name] of readFileSync('phase-shift/'+file,'utf8').matchAll(/(?:\bsay|\bsound|\bsample)\('(\w+)'\)/g)) assert.ok(there.has(name),file+' '+name)
  }
})

test('the film of a boss stays short, and a second phase is told once', () => {
  for (const f of [film,shift]) assert.ok(f.go<f.there && f.there<f.back && f.land<f.back && f.back<f.end && f.end<=4.5)
  const g = newGame(1560,760,dice(3),{hero:'hunter'})
  g.wave = 4
  g.next()
  const o = g.foes.find(f => f.boss)
  for (let i = 0; i<200 && !g.turned; i++) { g.hero.hp = g.hero.max; o.hp = Math.min(o.hp,o.max*.49); g.tick(.05) }
  assert.equal(g.turned,o)
  assert.equal(o.phase,2)
})

test('the game remembers whether you chose the next room yourself', () => {
  for (let s = 1; s<6; s++) {
    const g = newGame(1560,760,dice(s),{hero:'hunter',map:true})
    g.state = 'map'
    const list = choices(g)
    g.led = true
    g.go(list[0])
    assert.ok(!g.led)
    g.onward()
    assert.equal(!!g.led,g.state!=='map')
  }
})

test('every ultimate ability shows when it strikes, and that changes nothing in the fight', () => {
  const play = (id, n, loud) => {
    const g = newGame(1560,760,dice(9),{hero:id}), seen = new Set(), old = g.flair
    g.second = n
    g.wave = 23
    g.next()
    g.hero.level = 11
    g.refresh()
    g.flair = (look, ...more) => { assert.ok(looks[look],look+' is unknown'); seen.add(look); if (loud) old(look,...more) }
    for (let i = 0; i<900; i++) { g.hero.hp = g.hero.max; if (i===60) g.cast('r',{x:780,y:200}); g.tick(1/60) }
    return {seen,end:JSON.stringify([g.score,g.hero.x,g.hero.y,g.foes.map(o => [o.id,o.x,o.y,o.hp])])}
  }
  for (const id of ['hunter','bulwark','weaver','dancer','swarm','time']) for (const n of [0,1]) {
    const loud = play(id,n,true)
    assert.ok(loud.seen.size,`${id} ${n} shows nothing`)
    assert.equal(loud.end,play(id,n,false).end)
  }
})

test('a picture between two steps shows everything in between, and the rules keep their true places', async () => {
  const {glide} = await import('./phase-shift/glide.js')
  const list = {shots:[],warns:[],rings:[],pets:[],pools:[],mines:[],fx:[],on:[]}
  const foe = {x:100,y:50}, bolt = {x:0,y:0}, hero = {x:10,y:10,cd:{q:1}}, g = {time:5,hero,foes:[foe],bolts:[bolt],...list}, smooth = glide()
  smooth.note(g)
  Object.assign(foe,{x:102}); Object.assign(bolt,{x:8}); Object.assign(hero,{x:190}) // the hero has jumped
  g.time += 1/120
  const now = JSON.stringify(g)
  const seen = [0,.25,1].map(k => smooth.show(g,k,() => [foe.x,bolt.x,hero.x]))
  assert.deepEqual(seen,[[100,0,190],[100.5,2,190],[102,8,190]])
  assert.equal(JSON.stringify(g),now)
  assert.throws(() => smooth.show(g,.5,() => { throw new Error('no') }))
  assert.equal(JSON.stringify(g),now)
})
