import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { alike, bossOrder, kinds, levelOf, roster } from './phase-shift/foes.js'
import { finale, newGame, rank, tiers, tune } from './phase-shift/game.js'
import { byId, items, values } from './phase-shift/items.js'
import { figure } from './phase-shift/figures.js'
import * as shop from './phase-shift/shop.js'
import { scoreBook } from './phase-shift/index.js'
import { dice, run } from './checks/phase.mjs'

const enemies = Object.values(kinds).filter(k => k.from), bosses = Object.values(kinds).filter(k => k.boss && k.id!=='moon') // the sun brings the moon
// An empty field. No wave starts or ends on its own there.
function field(wave = 10, seed = 5, width = 960, height = 570) {
  const g = newGame(width,height,dice(seed))
  g.wave = wave-1
  g.next()
  g.foes = []
  g.queue = []
  g.plans = [{waits:true,left:1e9,run() {}}]
  g.warns = []
  return g
}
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

test('every item is complete in both languages and has its picture', () => {
  assert.equal(new Set(items.map(i => i.id)).size,items.length)
  assert.ok(items.length>=100)
  for (const i of items) {
    assert.ok(existsSync(`phase-shift/items/${i.id}.webp`),i.id+' has no picture')
    assert.ok(i.de && i.en,i.id)
    assert.ok(i.text.de && i.text.en || !Object.keys(i.on).length && Object.keys(i.s).length,i.id+' does not say what it does')
    assert.ok(i.k==='prisma' ? i.p>0 : i.p>=300 && i.p<=3600,i.id+' costs '+i.p)
    for (const k in i.s) assert.ok(k in values && i.s[k]>0,`${i.id} has an unknown value ${k}`)
    // The same numbers in both languages
    const digits = s => (s.replace(/(\d),(\d)/g,'$1.$2').match(/\d+(\.\d+)?/g) ?? []).sort().join()
    assert.equal(digits(i.text.de),digits(i.text.en),i.id)
    const parts = i.b.map(id => byId[id])
    assert.ok(parts.every(p => p?.k==='teil') && parts.reduce((n, p) => n+p.p,0)<i.p || !parts.length,i.id+' costs less than its parts')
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
      for (const key of ['q','w','e','r']) if (t%.5<.02) g.cast(key,g.foes[0] ?? {x:500,y:200})
      if (t%3<.02) g.cast('d',{x:300+t*20,y:200})
      if (t%2<.02) g.order({x:200+t*30,y:150+t*20})
    })
    healthy(g,i.id)
  }
})

test('100 waves: a shop after every fifth, one of three prismatic items after every 20th', () => {
  const g = newGame(960,570,dice(4)), seen = {shop:[],prize:[]}
  g.calm = true
  for (let i = 0; i<99999 && g.state!=='won'; i++) {
    if (g.state==='fight') {
      g.hero.hp = g.hero.max
      g.queue = []
      for (const o of g.foes) g.vanish(o)
      g.tick(1/20)
      continue
    }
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
  // Not more than seven, one pair of boots and three keys
  g.bag = []
  const plain = items.filter(i => i.k==='tank' && !i.key && !i.boot).slice(0,8)
  deal(...plain.map(i => i.id))
  for (let i = 0; i<7; i++) assert.ok(shop.buy(g,i))
  assert.equal(shop.block(g,plain[7].id),'full')
  g.bag = []
  const boots = items.filter(i => i.boot), ults = items.filter(i => i.key==='r'), skills = items.filter(i => i.key==='we')
  deal(boots[0].id,ults[0].id,skills[0].id,skills[1].id)
  for (let i = 0; i<4; i++) assert.ok(shop.buy(g,i))
  assert.deepEqual(g.bag.map(b => b.key),[undefined,'r','w','e'])
  assert.deepEqual([boots[1],ults[1],skills[2]].map(i => shop.block(g,i.id)),['boot','r','we'])
  const price = shop.rollPrice(g)
  assert.ok(shop.roll(g))
  assert.ok(shop.rollPrice(g)>price)
  g.purse = 0
  assert.ok(!shop.roll(g) && !shop.drink(g,'heiltrank'))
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
  assert.equal(g.v.cr,10)
  const hit = cr => { const g = field(3), o = g.call('jumper',{born:0,x:g.hero.x+90,y:g.hero.y,life:1e6}); o.stun = 99; o.ar = 0; g.v.cr = cr; const {hp} = o; g.focus = o; play(g,.3); return hp-o.hp }
  assert.equal(Math.round(hit(100)/hit(0)*10)/10,2)
})

test('ranks rise with the points', () => {
  assert.equal(rank(0),'Iron')
  assert.equal(rank(1e9),'Challenger')
  tiers.forEach(([min,name], i) => { assert.equal(rank(min),name); if (i) assert.ok(min>tiers[i-1][0] && rank(min-1)===tiers[i-1][1]) })
})

test('the test player gets through the first waves on its own', () => {
  const ends = [3,11,27].map(seed => run({seed,skill:1,to:15}).g)
  for (const g of ends) { healthy(g,'run'); assert.ok(g.wave>=5 && g.score>1500,`ended in wave ${g.wave} with ${g.score} points`) }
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

test('the own page and PurpleOS use the same game', () => {
  assert.match(readFileSync('purpleos/lobby.js','utf8'),/import\('\.\.\/phase-shift\/index\.js'\)/)
  assert.match(readFileSync('purpleos/index.html','utf8'),/href="\.\.\/phase-shift\/style\.css"/)
  assert.match(readFileSync('phase-shift/index.html','utf8'),/from '\.\/index\.js'/)
  assert.ok(!existsSync('purpleos/arena.js'))
  // Nothing in the style may reach the desktop around it.
  const css = readFileSync('phase-shift/style.css','utf8').replace(/\/\*[^]*?\*\//g,'').replace(/@media[^{]+\{/g,'')
  for (const [,selector] of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const one of selector.split(/,(?![^(]*\))/)) assert.match(one.trim(),/^#phase/,one)
})
