// The rules of Phase Shift, without picture and sound. index.js shows what happens in here.
// phase.test.js and checks/phase.mjs play it without a page.
import { living } from './awake.js'
import { inside, linksOf } from './combos.js'
import { bossOrder, kinds, levelOf, roster } from './foes.js'
import { heroOf } from './heroes.js'
import { common } from './craft.js'
import { byId, gifts, items, waits } from './items.js'
import { bare, between, gained, haste, levelAt, might, ultRank } from './levels.js'
import { howOf } from './recap.js'
import { TAU, ahead, angle, clamp, dist, near, wrap } from './math.js'
import { moons } from './moons.js'
import { ledger } from './ledger.js'
import { grown } from './scales.js'
import { pickTwist, twistOf } from './twists.js'
import { wayOf } from './ways.js'
import { bossOf, go, onward } from './map.js'
import { present } from './rooms.js'
import { canMelt, complete, freeKey, has, meltAt, sortKeys } from './shop.js'
import { offer, talentOf } from './talents.js'

export const finale = 100 // the last wave
export const rise = 48 // how fast numbers float up, in points a second
export const actOf = wave => Math.ceil(wave/5)

export const tiers = [
  [0,'Iron'],[2500,'Bronze'],[6500,'Silver'],[13000,'Gold'],[22000,'Platinum'],
  [35000,'Emerald'],[55000,'Diamond'],[80000,'Master'],[110000,'Grandmaster'],[145000,'Challenger']
]
export const rank = score => tiers.filter(([min]) => score>=min).at(-1)[1]

// All numbers that decide how hard it gets, w is the wave
export const tune = {
  life: w => 58*(1+.17*(w-1)+.01*(w-1)**2)*(1+.055*w+.0008*w*w), // one unit, a small enemy has about one
  // What a normal hit takes from you: a share of the life your level gives you, without any items.
  // It grows from a quarter to four tenths. So a mistake hurts, but nobody needs life items to survive one.
  share: w => .23+.002*w,
  hit: w => tune.share(w)*bare(start,middle,between(w-1)),
  armor: w => Math.max(0,(w-5)*.9),
  units: w => Math.round(4.5+.32*w),
  crowd: w => 5+6.5*(1-Math.exp(-w/45)), // units on the field at the same time
  quick: w => Math.max(.84,1-.0017*w), // warnings get shorter
  boss: w => w===finale ? 90 : 22+.6*w,
  par: units => 12.5+1.9*units, // seconds until the pace bar is empty. Slow enough that careful playing still pays
  bossPar: w => 60+.5*w,
  drain: p => .07*p/(p+30), // the share of your life that p percent of your damage give you back in one second, at most
  fling: 1, // a hit that did this much more than an enemy's whole life sends it flying
  // A hit that takes this share of an enemy's whole life at once, but not all of it, makes it reel for a moment.
  // push: how far back it goes · rest: seconds until the next strong hit can do that to it again
  reel: {share:.4,time:.75,push:46,rest:3},
  worth: 40, // points for one unit at normal pace
  bossWorth: w => 450+10*w,
  rage: late => 1+Math.max(0,late)*.012, // once the bar is empty every further second makes hits harder
  grudge: times => 1.25+.1*Math.min(3,times) // how much more life a boss has that has defeated you, and how often it did
}

// What a level adds to a figure that is not special in any way
const middle = {hp:104,ar:4.2}
export const start = {hp:600,ar:0,rg:0,ad:60,as:0,cr:10,cd:200,ls:0,ap:0,ha:0,ms:0,
  range:275,dmg:1,pen:0,size:1,pts:1,healing:1,over:0,grip:1,flash:1,tempo:1,cold:0,fan:0,back:0,leap:1,run:0,bait:1,float:0,dry:0,amp:0,sale:0,spins:0,grace:0}

// hero: who you play · locked: items and ways that are not open yet · known: combos you have already found
// practice: no waves come, nothing counts and nobody loses. The number says how strong you are: as in this wave
// load: a run that was saved with g.pack · map: choose your way, otherwise one wave follows the other
// nemesis: the boss that has defeated you, {id, wave, times}. It waits on the map from that wave on.
// will: an item from your last run that waits for you in the first shop · moon: how hard it is, 0 to 2, see moons.js
// gift: before the first wave you choose one of three small items
export function newGame(width = 960, height = 570, random = Math.random, {hero:who = 'hunter', locked = new Set(), known = new Set(), load = null, map = false, mastered = false, practice = 0, nemesis = null, will = null, moon = 2, gift = false} = {}) {
  const figure = heroOf[load?.kit ?? who] ?? heroOf.hunter
  let kit = figure // the same, but with the ultimate ability you have chosen
  const hero = {x:width/2,y:height/2,vx:0,vy:0,r:11,hp:600,max:600,level:1,guard:0,guardLeft:0,safe:0,gone:0,stun:0,
    slow:0,slowLeft:0,frost:0,floor:0,last:-9,cd:{aa:0,q:0,d:0,r:0,w:0,e:0,1:0,2:0,3:0},trail:[]}
  // wide: an eighth place for items. 0: not yet, 1: brand-new, 2: the shop has told you
  const g = {width,height,random,hero,v:{...start},time:0,clock:0,par:8,wave:0,state:'fight',wait:0,stop:0,part:0,all:1,
    score:0,purse:0,kills:0,casts:0,clean:true,calm:false,focus:null,chase:true,goal:null,
    bag:[],wide:practice ? 2 : 0,woken:'',juice:{},extra:{},shards:0,talents:[],offer:null,melted:false,on:[],fresh:'',kit,self:{},links:{},locked,known,counted:0,
    cores:0,way:null,road:{},twist:null,rule:{},told:[],asked:[],perk:null,found:[],board:null,room:null,beaten:[],ult:0,second:map ? null : 0,mastered,gems:[],zone:null,
    moon,trophy:'',will, // the last boss that fell, what your last run has left you
    drag:1,lean:null,chord:{now:'',last:'',n:0}, // how slow everyone else is, the rock next to you, the ability you have just used and the one before
    nemesis,fell:null,avenged:'',hint:null,called:0, // who has just defeated you, who you got back at, words for a moment (loud: also at the end of a wave), see uninvited() in map.js
    tally:{},peak:{},met:{items:new Set(),combos:new Set(),foes:new Set(),twists:new Set(),ways:new Set(),events:new Set()},
    did:{hit:0,held:0}, // all damage and protection of this run, see ledger.js
    foes:[],shots:[],bolts:[],warns:[],pools:[],mines:[],rings:[],pets:[],fx:[],rocks:[],queue:[],plans:[],fallen:[],sounds:[],blows:[],sips:{},final:null}
  g.mark = hero // who the enemies aim at
  const book = ledger(g) // who has done what
  g.order1 = bossOrder(random)

  // --- Small helpers ----------------------------------------------------------------------------

  // For the file with everything you have found: sums, best values, and what you have met
  g.count = (name, n = 1) => { g.tally[name] = (g.tally[name] || 0)+n }
  g.trial = () => g.count('trial:'+kit.id) // one step of the trial of this figure
  g.might = () => might(g.ult,g.mastered)
  // Your ultimate ability: 0 the first one, 1 the second one, null as long as you have not chosen
  g.equip = n => { g.second = n; kit = g.kit = n ? {...figure,ult:figure.other,scales:{...figure.scales,r:figure.other.scales}} : figure }
  g.top = (name, n) => { g.peak[name] = Math.max(g.peak[name] || 0,n) }
  // A factor from the way and the special wave: pts, core, life, hit, units, elite, speed, quick, crowd, boss
  g.mod = name => (g.way?.m[name] ?? 1)*(g.twist?.m[name] ?? 1)*(name==='boss' && g.perk?.rival ? 1.5 : 1)

  const sky = () => moons[g.moon]

  g.pick = list => list[Math.floor(random()*list.length)]
  g.chance = p => random()<p
  g.point = (x, y, r = 12) => ({x:clamp(x,r,g.width-r),y:clamp(y,r,g.height-r)})
  // Straight ahead as far as it goes, but not over the edge. g.point would change the direction there.
  g.ahead = (p, a, far, r = 0) => {
    const room = (at, way, size) => way>1e-6 ? (size-r-at)/way : way<-1e-6 ? (r-at)/way : far
    return ahead(p,a,Math.max(1,Math.min(far,room(p.x,Math.cos(a),g.width),room(p.y,Math.sin(a),g.height))))
  }
  g.say = name => { if (g.sounds.length<12) g.sounds.push(name) }
  g.spark = (x, y, c, r = 34, end = .28, kind = 'ring') => g.fx.push({x,y,c,r,end,left:end,kind})
  // An ultimate ability strikes: only how it looks, never what it does. The 3D version paints it, see 3d/rules/ult-fx.js.
  // The plain ring that the strike has drawn a moment ago stays away there.
  let flairs = 0
  g.flair = (look, {x, y}, more) => {
    for (const f of g.fx) if (f.kind==='burst' && f.left===f.end && Math.hypot(f.x-x,f.y-y)<1) f.plain = true
    g.fx.push({kind:'ult',look,x,y,seed:flairs++*.377%1,end:1.2,left:1.2,...more})
  }
  g.word = (x, y, text, c = '#fff', size = 17, end = .8) => write({x,y,c,text,size,end,left:end,kind:'word',first:true})
  // Every number looks for a free place and all of them rise at the same speed. So none ever covers
  // another one. Without a free place a small number stays away, a big one takes the place.
  function write(f) {
    const up = w => g.calm ? 0 : (w.end-w.left)*rise, wide = w => (w.text.length+(w.n ? 1 : 0))*w.size*.31+2
    const words = g.fx.filter(w => w.kind==='word')
    const hits = (x, y) => words.filter(w => Math.abs(w.x-x)<wide(w)+wide(f) && Math.abs(w.y-up(w)-y)<(w.size+f.size)*.46)
    f.x = clamp(f.x,wide(f),g.width-wide(f))
    f.y = Math.max(f.y,14+(g.calm ? 0 : f.end*rise))
    const there = hits(f.x,f.y), step = wide(f)+Math.max(0,...there.map(wide))+2
    for (const [side,row] of [[0,0],[1,0],[-1,0],[0,1],[1,1],[-1,1]]) {
      const x = f.x+side*step, y = f.y+row*f.size
      if (x<wide(f) || x>g.width-wide(f) || hits(x,y).length) continue
      g.fx.push(Object.assign(f,{x,y}))
      return f
    }
    if (!f.first) return
    g.fx = g.fx.filter(w => !there.includes(w))
    g.fx.push(f)
    return f
  }
  g.groupOf = id => byId[id].k
  g.near = (p, r, not) => g.foes.filter(o => o!==not && ready(o) && (dist(p,o)<r+o.r || o.parts?.some(q => dist(p,q)<r+o.r*.8))).sort((a, b) => dist(p,a)-dist(p,b))
  // Everyone a line from a to b goes through, w is half of its width. parts: other places where someone can be hit
  g.along = (a, b, w, not) => g.foes.filter(o => o!==not && ready(o) && (near(a,b,o,w+o.r) || o.parts?.some(q => near(a,b,q,w+o.r*.8))))
  const ready = o => o.hp>0 && !(o.gone>0) && !(o.born>0)
  g.ready = ready
  // Calls something later. It never happens if the one who wanted it is gone by then.
  g.after = (o, wait, run) => g.plans.push({o,left:wait*g.quick,run})

  // Rocks: everyone on foot walks around them, enemy shots end there. Who floats over one can still be hit.
  const over = k => hero.fly && dist(k,hero)<k.r+hero.r
  g.inRock = (x, y, r = 0) => g.rocks.find(k => Math.hypot(k.x-x,k.y-y)<k.r+r)
  g.free = (x, y, r = 12) => { const p = g.point(x,y,r); settle(p,r); return p }
  function settle(p, r) {
    if (!p.fly) for (const k of g.rocks) {
      const d = Math.hypot(p.x-k.x,p.y-k.y), need = k.r+r
      if (d>=need) continue
      const a = d ? angle(k,p) : 0
      p.x = k.x+Math.cos(a)*need
      p.y = k.y+Math.sin(a)*need
    }
    Object.assign(p,g.point(p.x,p.y,r))
  }
  function walk(o, to, step) {
    const d = dist(o,to)
    let a = angle(o,to)
    if (!o.fly) for (const k of g.rocks) {
      const kd = dist(o,k), need = k.r+o.r+3
      if (kd>need+60 || d<kd-k.r) continue
      const ka = angle(o,k), off = wrap(a-ka), half = Math.asin(Math.min(1,need/Math.max(kd,need)))
      if (Math.abs(off)<half) a = ka+(off<0 ? -half : half)
    }
    const s = Math.min(step,d)
    o.x += Math.cos(a)*s
    o.y += Math.sin(a)*s
    if (!o.fly) settle(o,o.r)
  }
  g.walk = walk
  // How far a line gets: up to a rock, or its full length
  g.ray = (x, y, a, length, pass) => {
    let d = length, rock = null
    if (!pass) for (const k of g.rocks) {
      if (over(k)) continue
      const along = (k.x-x)*Math.cos(a)+(k.y-y)*Math.sin(a), off = Math.abs((k.x-x)*Math.sin(a)-(k.y-y)*Math.cos(a))
      if (along<0 || off>=k.r) continue
      const hit = along-Math.sqrt(k.r*k.r-off*off)
      if (hit>0 && hit<d) { d = hit; rock = k }
    }
    return {x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,d,rock}
  }

  // Keep the run and its warnings in place when the window changes shape.
  g.resize = (w, h) => {
    const sx = w/g.width, sy = h/g.height
    if (sx===1 && sy===1) return
    g.width = w
    g.height = h
    const fit = p => {
      p.x *= sx; p.y *= sy
      if (p.tx!==undefined) { p.tx *= sx; p.ty *= sy; if (p.kind==='line') p.a = Math.atan2(p.ty-p.y,p.tx-p.x) }
      for (const q of [p.from,p.home,p.goal,p.dash,...p.trail ?? [],...p.parts ?? []]) if (q?.x!==undefined && q!==p) { q.x *= sx; q.y *= sy }
    }
    for (const p of [hero,g.goal,...g.foes,...g.shots,...g.bolts,...g.warns,...g.pools,...g.mines,...g.rings,...g.pets,...g.fx,...g.rocks,...g.gems,g.zone,g.rule?.at]) if (p) fit(p)
    for (const o of [hero,...g.foes]) o.fly ? Object.assign(o,g.point(o.x,o.y,o.r)) : settle(o,o.r)
  }

  // --- Values of the hero -------------------------------------------------------------------------

  // Items add their plain values first, then they multiply, then some turn one value into another.
  g.refresh = () => {
    hero.level = levelAt(g.xp())
    g.ult = g.second===null ? 0 : ultRank(hero.level) // 0: not yet, then its step
    g.plain = own() // the values of your figure without any help
    g.reach = g.plain.range // how far it attacks then
    kit.on.stat?.(g.plain,g.self,g)
    if (!g.wide && (g.woken || complete(g.bag))) g.wide = 1
    copies()
    const ids = inside(g.bag).map(b => b.id), now = ids.join()
    if (now!==g.packed) { // two items that fit together
      g.packed = now
      g.pairs = linksOf(ids)
      for (const c of g.pairs) {
        g.met.combos.add(c.id)
        if (known.has(c.id)) continue
        known.add(c.id)
        g.found.push(c)
        g.count('combos')
      }
    }
    for (const c of g.pairs) g.links[c.id] ??= {}
    g.on = book.sign(working(g.pairs))
    book.sort()
    const v = values(g.on)
    if (v.hp!==hero.max) { // the bar keeps its share
      hero.hp = hero.hp>0 ? Math.max(1,hero.hp/hero.max*v.hp) : 0
      hero.max = v.hp
    }
    hero.r = 11*v.size
    hero.fly = v.float>0
    g.v = v
    g.dirty = false
    if (g.state!=='fight') book.weigh(true)
  }
  // An item that imitates another one looks again who that is
  const copies = () => { for (const b of g.bag) byId[b.id].on.copy?.(g,b) }
  function own() { // what your figure brings along at this level
    const v = {...start,...kit.s}
    for (const k in kit.up) v[k] += gained(kit.up[k],hero.level)
    if (kit.s.size) v.size = kit.s.size
    return v
  }
  // Everything that has an effect right now: [its counters, what it does, its plain values]
  function working(pairs) {
    const bag = inside(g.bag)
    for (const b of bag) if (byId[b.id].k==='fluch') b.free = pairs.some(c => c.need.includes(b.id)) // the curse is broken
    const list = [[g.self,kit.on,{s:{}}],...kit.ult.on ? [[{},kit.ult.on,{s:{}}]] : [],...g.talents.map(b => [b,talentOf[b.id].on,{s:{}}]),...bag.map(b => [b,byId[b.id].on,byId[b.id]]),...g.bag.filter(b => b.live).flatMap(living),...pairs.map(c => [g.links[c.id] ?? {},c.on,{s:{}}])]
    if (bag.some(b => b.id==='verstaerker')) for (const c of pairs) list.push([g.links[c.id+' 2'] ??= {},c.on,{s:{}}]) // every combo once more
    if (g.way) list.push([g.road,g.way.on,{s:{}}])
    if (g.twist) list.push([g.rule,g.twist.on,{s:{}}])
    return list
  }
  function values(list) {
    const v = own()
    for (const [b,on,i] of list) {
      for (const k in i.s) v[k] += i.s[k]*(1+.1*(b.up || 0))
      if (b.up) for (const k in gifts[i.k]) v[k] += gifts[i.k][k]*b.up
      if (b.s) for (const k in b.s) v[k] += b.s[k]*(1+.1*(b.up || 0))
      on.stat?.(v,b,g)
    }
    for (const k in g.extra) v[k] += g.extra[k]
    if (g.juice.tempo) { v.ha += 20; v.ms += 8 }
    if (g.juice.power) v.dmg *= 1.15
    for (const [b,on] of list) on.more?.(v,b,g)
    if (g.juice.life) v.hp *= 1.25
    for (const p of g.pets) if (p.kind==='titan') { v.hp *= 2; v.size *= 1.6 }
    for (const [b,on] of list) on.turn?.(v,b,g)
    v.cr = Math.min(100,v.cr)
    v.hp = Math.max(1,Math.round(v.hp))
    v.rate = Math.min(7,2.4*(1+v.as/100))
    v.cool = 100/(100+v.ha)
    return v
  }
  // How your values would be with another bag. Nothing changes and nothing counts as found.
  g.values = bag => {
    const now = g.bag
    g.bag = bag
    copies()
    try { return values(working(linksOf(inside(bag).map(b => b.id)))) } finally { g.bag = now; copies(); working(g.pairs) }
  }

  // Counted in waves: those that are done and the part of this one that you have defeated
  g.xp = () => g.wave ? g.wave-1+Math.min(1,g.part) : 0
  function learn(part) {
    g.part += part
    const before = hero.level
    if (levelAt(g.xp())===before) return
    g.refresh()
    g.top('level',hero.level)
    g.risen = g.time
    g.say('level')
    g.spark(hero.x,hero.y,'#ffdc94',hero.r*6,.9)
    g.word(hero.x,hero.y-hero.r*3-34,'Level '+hero.level,'#ffdc94',21,1.4)
  }

  // by: the value it comes from, if it is no item
  g.heal = (n, quiet, by) => {
    if (hero.hp<=0 || n<=0) return
    n *= g.v.healing
    const got = Math.min(n,hero.max-hero.hp)
    hero.hp += got
    book.held(got,by)
    if (g.v.over && n>got) g.guard(Math.min(n-got,g.v.over*hero.max-hero.guard),8,true)
    if (n>got) for (const [b,on] of g.on) on.spill?.(g,b,n-got)
    if (got>0) for (const [b,on] of g.on) on.healed?.(g,b,got)
    if (!quiet && got>hero.max*.02) g.word(hero.x,hero.y-hero.r*3-20,'+'+Math.round(got),'#78f6df',16)
  }
  // Life out of damage: p percent of it. Late in a run the damage is so huge that every percent would fill
  // you up, so there is a limit for one second. It grows with the percent: 4 % is a help, 20 % a way to live.
  // What you do not use is kept for two seconds. Every source has a limit of its own.
  g.drain = (n, p, key, by) => {
    const most = tune.drain(p)*hero.max, {left,t} = g.sips[key] ?? {left:2*most,t:g.time}
    const can = Math.min(2*most,left+most*(g.time-t)), got = Math.min(n*p/100,can)
    g.sips[key] = {left:can-got,t:g.time}
    g.heal(got,true,by)
  }
  g.guard = (n, time, plain) => {
    if (n<=0) return
    // Every new shield also keeps the old ones. Without a limit they grew until nothing could hurt you.
    const now = Math.max(hero.guard,Math.min(hero.max,hero.guard+(plain ? n : n*g.v.healing)))
    book.shield(now-hero.guard)
    hero.guard = now
    hero.guardLeft = Math.max(hero.guardLeft,time)
  }
  g.gain = (n, x, y) => {
    n = Math.round(n*g.v.pts)
    g.score += n
    g.purse += n
    if (x!==undefined && g.state==='fight') g.word(x,y+4,'+'+n,'#ffdc94',n>=300 ? 24 : 16,1)
    return n
  }

  // Cores pay for upgrades. The way decides how many of them you get.
  g.core = (n, x, y, plain) => {
    g.rest = (g.rest || 0)+n*(plain ? 1 : g.way?.m.core ?? 1)
    const got = Math.floor(g.rest+1e-9)
    if (got<1) return
    g.rest -= got
    g.cores += got
    g.count('cores',got)
    for (const [b,on] of g.on) on.core?.(g,b,got)
    if (g.state==='fight') g.word(x,y,'+'+got+' ◆','#d9b8ff',19,1)
  }

  // n is a share of what a normal hit takes in this wave.
  // by: who or what it was if there is no enemy · how: the kind of attack, for the look back at the end
  g.hurt = (n, o, {shot = false, dot = false, by = '', how = ''} = {}) => {
    if (hero.hp<=0 || hero.gone>0 || !dot && hero.safe>0) return false
    let left = n*g.power*tune.rage(g.clock-g.v.grace-g.par*Math.max(1,g.v.tempo))*(o?.elite ? 1.2 : o?.nemesis ? 1.15 : 1)
    g.last = left // what the hit was worth before any protection
    if (!dot) for (const [b,on] of g.on) if (on.hurt && left>0) { const full = left; left = on.hurt(g,left,b,o,shot); book.held(full-Math.max(0,left),b) }
    if (left<=0) {
      hero.safe = .3
      g.word(hero.x,hero.y-hero.r*3-20,'0','#bfe9ff',18)
      g.say('block')
      return false
    }
    book.held(left*g.v.ar/(100+g.v.ar),'ar')
    left *= 100/(100+g.v.ar)
    // One hit alone never takes nearly everything, not even with a curse: above half of your life only a quarter counts
    const half = hero.max/2
    if (!dot && left>half) left = half+(left-half)/4
    const held = Math.min(hero.guard,left)
    book.caught(held,hero.guard)
    hero.guard -= held
    left -= held
    book.held(Math.min(left,hero.hp),'hp')
    hero.hp -= left
    hero.last = g.time
    g.blows.push({t:g.time,id:o?.id ?? by,how:how || (shot ? 'shot' : 'touch'),n:left+held,left:Math.max(0,hero.hp)})
    if (g.blows.length>80) g.blows.splice(0,40)
    if (!dot) {
      hero.safe = .3
      g.clean = false
      g.unhurt = 0
      g.spark(hero.x,hero.y,'#ff6174',60,.34)
      g.say('hurt')
      g.pain = 1
      if (o?.elite==='blood') o.hp = Math.min(o.max,o.hp+o.max*.18)
      if (left>=1) g.word(hero.x,hero.y-hero.r*3-20,'−'+Math.round(left),'#ff8f9c',19)
      for (const [b,on] of g.on) on.wounded?.(g,b,o)
    }
    check()
    return true
  }
  // Life can also run out later, from fire or poison.
  function check() {
    if (hero.hp>0) {
      if (hero.hp<hero.max*.3) for (const [b,on] of g.on) on.low?.(g,b)
      return
    }
    for (const [b,on] of g.on) if (on.save?.(g,b)) return book.held(hero.hp,b)
    if (practice) { hero.hp = hero.max; return }
    hero.hp = 0
    g.state = 'dead'
    g.say('dead')
    const o = g.bossWave && g.foes.find(o => o.kind.grudge && o.hp>0)
    if (o) g.fell = {id:o.id,wave:g.wave,times:g.nemesis?.id===o.id ? g.nemesis.times+1 : 1}
  }
  g.check = check

  // --- Damage to enemies --------------------------------------------------------------------------

  g.chill = (o, k, time) => { o.slow = Math.max(o.slowLeft>0 ? o.slow : 0,k); o.slowLeft = Math.max(o.slowLeft,time*(o.boss ? .5 : 1)) }
  // Stopped enemies also lose the attack they were preparing. Bosses only become slow.
  g.stun = (o, time) => {
    if (o.boss) return g.chill(o,.35,time)
    o.stun = Math.max(o.stun,time)
    halt(o)
  }
  // Knocked off balance by a very strong hit: it loses its attack, goes back a bit and needs a moment. Never a boss.
  function reel(o) {
    const {time,push,rest} = tune.reel
    if (o.boss || o.decoy || o.stun>0 || g.time-o.reeled<rest) return
    halt(o)
    o.reeled = g.time
    o.reel = {a:angle(hero,o),far:o.still ? 0 : push,left:time,end:time,seed:random()}
    if (g.fx.filter(f => f.kind==='crumbs').length<7) g.fx.push({kind:'crumbs',x:o.x,y:o.y,a:o.reel.a,up:o.fly ? o.high ? 34 : 16 : 0,r:o.r,c:o.c,seed:o.reel.seed,end:1.15,left:1.15})
    g.say('wobble')
  }
  function sways(o, dt) {
    const r = o.reel, way = () => { const s = Math.min(1,(r.end-r.left)/.32); return r.far*(1-(1-s)**2) }, was = way()
    r.left -= dt
    if (r.far) { const to = ahead(o,r.a,way()-was); Object.assign(o,to); settle(o,o.r) }
    if (r.left<=0) o.reel = null
  }
  // Runs away from you, or to a place, and does nothing else
  g.scare = (o, time, to = null) => {
    if (o.boss || o.still) return g.stun(o,time)
    halt(o)
    o.scared = {left:time,to}
  }
  // Leaves the field for a moment. Then end is called and everything goes on.
  g.away = (o, time, end) => {
    halt(o)
    o.away = {left:time,end,maker:book.maker()}
    o.gone = 1
  }
  function halt(o) {
    o.busy = o.air = o.laser = 0
    o.dash = o.beams = null
    g.warns = g.warns.filter(w => w.o!==o)
    g.plans = g.plans.filter(p => p.o!==o)
  }
  // Someone loses the attack that was announced. A boss that is on its way through the air still lands.
  g.hush = o => { if (o.boss) g.warns = g.warns.filter(w => w.o!==o || w.leap); else halt(o) }
  g.burn = (o, share, time) => { if (!(o.burnLeft>0 && o.burn>share)) o.burnt = book.maker(); o.burn = Math.max(o.burnLeft>0 ? o.burn : 0,share*(o.boss ? .25 : 1)); o.burnLeft = Math.max(o.burnLeft,time) }

  let strong = null // who has made the attack that lands now stronger
  // kind: aa an attack, q w e r an ability, item everything that items do on their own.
  // pure: the same, but exactly this much: nothing makes it bigger or smaller
  g.harm = (o, n, kind, crit) => {
    if (!ready(o) || n<=0) return 0
    const pure = kind==='pure'
    let boosts = strong
    strong = null
    if (pure) kind = 'item'
    if (o.kind.meet) { n = o.kind.meet(g,o,n,kind); if (n<=0) return 0 }
    if (g.time-o.cover<.1) n *= .5
    if (!pure) {
      n *= g.v.dmg
      for (const [b,on] of g.on) if (on.mul) { const f = on.mul(g,o,b,kind,crit); n *= f; if (f>1) (boosts ??= []).push([b,f]) }
      n *= 100/(100+o.ar*(1-g.v.pen)*(1-(o.rust || 0)))
      for (const [b,on] of g.on) if (on.round) n = on.round(g,o,n,b,kind)
    }
    const full = n, there = o.hp+Math.max(0,o.shield || 0)
    if (o.shield>0) {
      const held = Math.min(o.shield,n)
      o.shield -= held
      n -= held
    }
    o.hp -= n
    o.hit = .09
    if (o.hp>0 && n>=o.max*tune.reel.share) reel(o)
    book.hit(Math.min(full,there),kind,boosts)
    number(o,full,crit,kind==='aa')
    if (kind==='aa' && g.v.ls) g.drain(full,g.v.ls,'aa','ls')
    if (o.elite==='thorns' && kind!=='item' && !(o.prick>g.time)) { o.prick = g.time+.5; g.hurt(.07,null,{dot:true,by:o.id,how:'thorns'}) }
    if (o.hp>0) for (const [b,on] of g.on) on.after?.(g,o,b,kind,full)
    else o.over = -o.hp // more than it needed
    for (const [b,on] of g.on) on.dealt?.(g,o,b,kind,full,crit)
    if (o.hp<=0) die(o)
    return full
  }
  // Many small hits at once become one number, also many crits of the same ability.
  function number(o, n, crit, big) {
    const f = o.word, size = crit ? big ? 27 : 22 : 17, end = crit ? .85 : .6
    if (f && f.left>f.end-.12 && (!crit || f.crit && !big)) { f.n += n; f.text = String(Math.round(f.n)); return }
    if (g.fx.length>150 && !crit) return
    const top = o.y-(o.air || 0)-(o.fly ? 16 : 0)-o.r*1.7-(o.boss ? 0 : 16) // above its life bar
    o.word = write({kind:'word',x:o.x,y:top-size/2,n,text:String(Math.round(n)),c:crit ? '#ffdc94' : '#fff',size,crit,first:crit,end,left:end}) ?? o.word
  }
  // An ability that landed. Some items add something to it. The Phase Hunter can also land a critical hit with it.
  // sure: it always is one, and as hard as that of an attack
  g.spell = (o, n, key, sure) => {
    const fresh = key==='q' && landed(o), crit = !!kit.scales.q.crit && (sure || g.chance(g.v.cr/100))
    if (crit) { n *= g.by(sure ? 'r' : 'q','crit')/100; g.count('crits'); if (fresh) g.say('crit') }
    const done = g.harm(o,n,key,crit)
    if (done) for (const [b,on] of g.on) { on.skill?.(g,o,b,done,key); if (fresh) on.land?.(g,o,b) }
    return done
  }
  // Your Q or a beetle meets an enemy. What upgrades do then happens once for hits that come together.
  function landed(o) {
    const fresh = !(g.time-o.landed<.25)
    if (fresh) o.landed = g.time
    return fresh
  }
  // Lightning that jumps from one to the next
  g.chain = (from, n, count, reach, kind, less = 1, first = null) => {
    let at = from, total = 0
    const met = new Set()
    for (let i = 0; i<count; i++) {
      const o = i===0 && first ? first : g.near(at,reach).find(x => !met.has(x))
      if (!o) break
      met.add(o)
      g.fx.push({kind:'bolt',x:at.x,y:at.y,tx:o.x,ty:o.y,c:'#bfe9ff',end:.22,left:.22,seed:random()})
      total += kind==='item' ? g.harm(o,n,kind) : g.spell(o,n,kind)
      n *= less
      at = {x:o.x,y:o.y}
    }
    if (met.size) g.say('zap')
    return total
  }
  // Everyone in a circle
  g.blast = (x, y, r, n, kind, c = '#fff') => {
    g.spark(x,y,c,r,.3,'burst')
    let total = 0
    for (const o of g.near({x,y},r)) total += kind==='item' ? g.harm(o,n,kind) : g.spell(o,n,kind)
    return total
  }

  g.defeat = o => { if (ready(o)) { book.hit(o.hp,'item'); o.hp = 0; die(o) } } // at once, whatever protects it
  function die(o) {
    if (o.dead) return
    o.dead = true
    o.hp = 0
    if (g.focus===o) g.focus = null
    g.warns = g.warns.filter(w => w.o!==o)
    const tempo = g.tempo()
    if (practice) { if (!o.silent) for (const [b,on] of g.on) on.kill?.(g,o,b) }
    else if (!o.silent) {
      g.kills++
      if (!o.helper) learn((o.boss ? 1 : o.units)/g.all)
      g.count('kills')
      if (o.elite) g.count('elites')
      if (o.boss) g.count('bosses')
      if (o.id==='thief') g.count('thieves')
      g.met.foes.add(o.id==='moon' ? 'sun' : o.id)
      g.recent = [...(g.recent || []).filter(t => g.time-t<3),g.time]
      g.top('streak',g.recent.length)
      if (o.elite && !o.helper) g.core(1,o.x,o.y-20)
      if (o.boss) { g.beaten = [...new Set([...g.beaten,o.id==='moon' ? 'sun' : o.id])]; if (g.bossWave && g.perk?.rival) { g.core(10,o.x,o.y-50,true); g.perk.rival = false } }
      if (o.boss) g.core((5+g.wave*.05)*(o.kind.worth ?? 1)*(g.bossWave ? 1 : .5),o.x,o.y-26)
      if (o.nemesis && !g.foes.some(x => x.nemesis && x.hp>0)) revenge(o)
      if (o.boss && g.bossWave) g.trophy = o.id==='moon' ? 'sun' : o.id
      if (o.kind.brings && g.bossWave) g.perk = {...g.perk,prize:true,brings:o.kind.brings}
      const worth = o.boss ? tune.bossWorth(g.wave)*(o.kind.worth ?? 1) : tune.worth*o.units*(o.elite ? 2 : 1)*(o.helper ? .2 : 1)
      g.gain((worth*tempo*(o.worth ?? 1)+(o.loot || 0))*g.mod('pts'),o.x,o.y)
      for (const [b,on] of g.on) on.kill?.(g,o,b)
    }
    g.spark(o.x,o.y,o.c,o.r*2.7,.32)
    if (!fling(o)) g.fx.push({kind:'bits',x:o.x,y:o.y,c:o.c,r:o.r,n:o.boss ? 34 : o.units>=1 ? 12 : 6,end:.55,left:.55,seed:random()})
    g.say(o.boss ? 'bossdown' : o.units>=.6 ? 'kill' : 'pop')
    if (!g.calm && (o.boss || o.elite || o.units>=2) && g.time-(g.stopped || -9)>.5) { g.stop = o.boss ? .14 : .045; g.stopped = g.time }
    if (o.elite==='bomb') g.warn({from:o.id,how:'burst',x:o.x,y:o.y,tx:o.x,ty:o.y,r:92,end:.75,hit:1.1,c:'#ff8a4c'})
    acting(o,() => o.kind.die?.(g,o,o.level))
    if (!o.boss && !o.helper) { g.fallen.push(o); if (g.fallen.length>6) g.fallen.shift() }
    if (o.boss && !g.foes.some(x => x.boss && x.hp>0)) { // the helpers leave with the boss
      for (const x of g.foes) if (x!==o && x.hp>0) { x.hp = 0; x.dead = true; g.spark(x.x,x.y,x.c,30,.3) }
      g.shots = []; g.pools = []; g.mines = []; g.rings = []; g.plans = []
      g.warns = []
    }
    // The last one of the wave: the page shows this moment slowly.
    if (!practice && !o.silent && !g.queue.length && !g.foes.some(x => x.hp>0) && !g.plans.some(p => p.waits)) { g.final = {x:o.x,y:o.y-o.r,boss:!!o.boss}; g.stop = 0 }
  }
  // A hit that was far too strong sends them flying. Only for the eyes, and only a few at once.
  function fling(o) {
    const k = (o.over || 0)/o.max
    if (g.calm || o.boss || !(k>=tune.fling) || g.fx.filter(f => f.kind==='flung').length>=7) return false
    const a = angle(hero,o)+(random()-.5)*.5
    return g.fx.push({kind:'flung',id:o.id,x:o.x,y:o.y,a,r:o.r,c:o.c,far:Math.min(430,150+95*Math.log2(1+k)),turn:(Math.cos(a)<0 ? -1 : 1)*(1.25+Math.round(1+random()))*TAU,flip:hero.x<o.x,end:1.05,left:1.05,seed:random()})
  }
  // You got back at the boss that had defeated you: many cores, and a prismatic item if the next wave brings none anyway
  function revenge(o) {
    const extra = g.wave%20!==0
    g.core(extra ? 12 : 30,o.x,o.y-74,true)
    if (extra) g.perk = {...g.perk,prize:true}
    g.avenged = g.nemesis?.id ?? ''
    g.nemesis = null
    g.hint = {de:'Erzfeind besiegt',en:'Nemesis defeated',to:g.time+2,loud:true}
    g.count('revenge')
  }
  // Leaves the field without being defeated: no points for that.
  g.vanish = o => { o.hp = 0; o.dead = true; if (g.focus===o) g.focus = null; g.warns = g.warns.filter(w => w.o!==o) }

  // --- What enemies can do ------------------------------------------------------------------------

  // Puddles, mines and warnings without an enemy remember who left them there.
  let actor = ''
  function acting(o, run) {
    const before = actor
    actor = o?.id ?? ''
    try { return run() } finally { actor = before }
  }

  // A warning on the ground. When its time is up it hits you if you are still in it.
  // kind: circle at tx/ty, line from x/y to tx/ty, cone from x/y, half: all of the field on the side a of a
  // line through x/y. A fan only shows where shots will go, and a gaze hits everywhere except behind a rock. One without o stays when its enemy is gone.
  g.warn = w => {
    const o = w.o, end = (w.end ?? .8)*g.quick*(o?.elite==='quick' ? .85 : 1)
    const full = {kind:'circle',from:o?.id ?? actor,x:o?.x,y:o?.y,a:0,r:40,hit:1,c:o?.c ?? '#ff6174',length:1400,...w,end,left:end,time:0}
    if (full.kind==='line') trace(full)
    if (full.leap) full.from = {x:o.x,y:o.y}
    g.warns.push(full)
    return full
  }
  function trace(w) {
    const p = g.ray(w.x,w.y,w.a,w.length,w.pass)
    w.more = null
    let a
    if (w.edge && !p.rock) { // thrown back by the edge of the field
      const x = Math.cos(w.a), y = Math.sin(w.a)
      const dx = (x>0 ? g.width-w.x : -w.x)/(x || 1e-9), dy = (y>0 ? g.height-w.y : -w.y)/(y || 1e-9), d = Math.min(dx,dy)
      if (d<w.length) { Object.assign(p,{x:w.x+x*d,y:w.y+y*d,d}); a = dx<dy ? Math.PI-w.a : -w.a }
    } else if (w.bounce && p.rock) a = angle(p.rock,p)*2+Math.PI-w.a
    w.tx = p.x; w.ty = p.y
    if (a===undefined) return
    const q = g.ray(p.x+Math.cos(a)*3,p.y+Math.sin(a)*3,a,w.edge ? w.length-p.d+120 : 700)
    w.more = {x:p.x,y:p.y,tx:q.x,ty:q.y}
  }
  g.trace = trace
  g.touches = (w, p, r) => {
    if (w.kind==='fan') return false
    if (w.kind==='gaze') return !g.rocks.some(k => !over(k) && near(w,p,k,k.r*.95))
    if (w.kind==='line') return near(w,{x:w.tx,y:w.ty},p,w.r+r) || !!w.more && near(w.more,{x:w.more.tx,y:w.more.ty},p,w.r+r)
    if (w.kind==='half') return (p.x-w.x)*Math.cos(w.a)+(p.y-w.y)*Math.sin(w.a)>-r*.5
    if (w.kind==='cone') return dist(w,p)<w.r+r && Math.abs(wrap(angle(w,p)-w.a))<w.wide+r/Math.max(20,dist(w,p))
    return Math.hypot(p.x-w.tx,p.y-w.ty)<w.r+r
  }
  // The body forgives a little, otherwise warnings feel unfair.
  const body = () => hero.r*.82
  g.body = body

  // on is called when a shot hits you, over when it ends without that
  g.fire = s => {
    const full = {r:7,hit:.8,left:5,speed:240,turn:0,c:s.o?.c ?? '#ff6174',time:0,home:{x:s.x,y:s.y},...s}
    full.vx = Math.cos(full.a)*full.speed
    full.vy = Math.sin(full.a)*full.speed
    if (g.twist?.bounce && !full.back) full.bounce = (full.bounce || 0)+1
    if (g.shots.length<260) g.shots.push(full)
  }
  g.pool = p => { if (g.pools.length>60) g.pools.shift(); g.pools.push({r:40,hit:0,slow:0,left:3,c:'#b7e34d',end:p.left ?? 3,from:actor,...p}) }
  g.mine = m => { if (g.mines.length<24) g.mines.push({r:12,blast:62,arm:.7,left:9,hit:1,c:'#45d15c',from:actor,...m}) }
  g.ring = r => g.rings.push({r:12,w:10,to:240,speed:200,hit:.8,c:r.o?.c ?? '#ffd68a',done:false,...r})

  // Puts someone on the field. level, elite and place are chosen if they are missing.
  g.call = (id, {x, y, level, elite = '', helper = false, life = 1, born = .5, extra} = {}) => {
    const kind = kinds[id]
    if (x===undefined) ({x,y} = place(kind.r ?? 17,kind.inside))
    const small = 1/(kind.count ?? 1), r = (kind.r ?? 17)*(elite ? 1.22 : 1), units = (kind.units ?? 1)*small
    const max = g.unit*(kind.boss ? tune.boss(g.wave)*(kind.life ?? 1)*g.mod('boss') : (kind.life ?? kind.units ?? 1)*small)*(elite ? 2.1 : 1)*(elite==='tough' ? 2 : 1)*life
    const p = g.point(x,y,r)
    const o = {id,kind,...p,r,c:kind.c,units,hp:max,max,ar:tune.armor(g.wave)*(kind.armor ?? 1),level:level ?? levelOf(kind,g.wave),
      elite,helper,boss:!!kind.boss,fly:!!kind.fly,still:!!kind.still,cd:.6+random()*.5,busy:0,born,hit:0,slow:0,slowLeft:0,stun:0,burn:0,burnLeft:0,cover:-9,
      shield:elite==='guarded' ? max*.6 : 0,face:Math.PI/2,side:random()<.5 ? -1 : 1,rush:0,beat:random()*3,t:0,step:0,age:0,...extra}
    for (const [b,on] of g.on) on.born?.(g,o,b)
    if (!o.fly) settle(o,o.r)
    g.foes.push(o)
    if (born) g.spark(o.x,o.y,o.c,o.boss ? 110 : 44,.54)
    kind.start?.(g,o,o.level)
    return o
  }
  function place(r, inside) {
    for (let i = 0; i<14; i++) {
      if (inside) { // for those that never move
        const p = g.free(g.width*(.18+random()*.64),g.height*(.2+random()*.6),r+8)
        if (dist(p,hero)>170 && g.foes.every(o => !o.still || dist(o,p)>150)) return p
        continue
      }
      const a = random()*TAU, p = g.free(g.width/2+Math.cos(a)*(g.width/2-34),g.height/2+Math.sin(a)*(g.height/2-34),r+8)
      if (dist(p,hero)>200) return p
    }
    return g.free(hero.x<g.width/2 ? g.width-50 : 50,hero.y<g.height/2 ? g.height-50 : 50,r+8)
  }

  // --- What you can do ----------------------------------------------------------------------------

  g.select = (pos, pad = 8) => g.foes.filter(o => ready(o) && Math.hypot(pos.x-o.x,pos.y-o.y)<=o.r*1.35+pad).sort((a, b) => dist(pos,a)-dist(pos,b))[0]
  // An order on an enemy attacks it, everywhere else you walk. Says if it was an attack.
  g.order = (target, pad) => {
    const o = g.select(target,pad)
    return o ? strikeAt(o) : g.stroll(target)
  }
  // Attack move: the enemy closest to the mouse, wherever it is. You walk to it until it is in range.
  g.hunt = target => {
    const o = g.near(target,1e4)[0]
    return o ? strikeAt(o) : g.stroll(target)
  }
  function strikeAt(o) {
    g.focus = o
    g.chase = true
    g.goal = null
    return true
  }
  // Only walks, also over enemies. With one item the enemy you have chosen stays chosen on the way.
  g.stroll = target => {
    if (!g.v.run) g.focus = null
    g.chase = false
    g.goal = land(target.x,target.y)
    g.spark(g.goal.x,g.goal.y,'#5af4e1',15,.34,'mark')
    return false
  }
  const land = (x, y) => (hero.fly ? g.point : g.free)(x,y,hero.r) // where you can stand
  // A shot that always finds its target. part: how much of an attack it does
  g.bolt = (o, more) => g.bolts.push({x:hero.x,y:hero.y,o,speed:825,r:4,c:'#f8f6ff',part:1,first:true,...more})
  function attack(o) {
    hero.cd.aa = 1/g.v.rate
    hero.look = angle(hero,o)
    const more = g.on.reduce((n, [b,on]) => n+(on.aim?.(g,o,b) || 0),0), crit = hero.sure || g.chance((g.v.cr+more)/100)
    hero.sure = false
    g.bolt(o,{crit,c:crit ? '#ffdc94' : '#f8f6ff',r:crit ? 6 : 4})
    g.say('shoot')
    if (crit) g.count('crits')
    for (const [b,on] of g.on) on.shot?.(g,o,b,crit)
  }
  // The bolt has arrived.
  function strike(b) {
    const {o} = b
    let n = g.v.ad*b.part
    if (b.first) for (const [s,on] of g.on) if (on.strong) { const f = on.strong(g,o,s); n *= f; if (f>1) (strong ??= []).push([s,f]) }
    if (b.crit) n *= g.v.cd/100
    const at = {x:o.x,y:o.y}, done = g.harm(o,n,'aa',b.crit)
    strong = null
    if (!b.first) return
    g.say(b.crit ? 'crit' : 'hit')
    if (done || o.dead) for (const [s,on] of g.on) on.hit?.(g,o,s,n,at,b.crit)
  }
  // A number of Q or of the ultimate ability, for example g.by('q','dmg'). How it grows is in heroes.js.
  g.by = (key, what) => grown(kit.scales[key][what],g.v,g.wave,key==='r' ? g.might() : 1)
  g.qDamage = () => g.by('q','dmg')
  // Flies straight ahead and through everyone, or only to the first one with single.
  g.shoot = (a, more) => {
    const b = {q:true,x:hero.x,y:hero.y,a,speed:1030,r:10,c:'#5af4e1',left:.82,part:1,met:new Set(),...more}
    if (g.bolts.length<160) g.bolts.push({...b,way:0,vx:Math.cos(a)*b.speed,vy:Math.sin(a)*b.speed})
  }
  // Q belongs to the figure. Two items change it for everyone: three at once, and a second strike.
  const round = () => ({met:new Set(),dead:new Set()})
  function useQ(a, pos) {
    const once = round()
    for (const k of g.v.fan ? [0,-.2,.2] : [0]) g.q({a:a+k,part:k ? g.v.fan : 1,pos,round:once,main:!k})
    if (g.v.back && !kit.shoots) g.plans.push({left:.45,run:() => g.q({a,part:g.v.back,pos,round:once})})
  }
  // Q with everything your upgrades make of it: the first one you have chosen is closest to the Q itself.
  // raw is the Q without them. Who casts a second one starts from there, or the upgrades would count twice.
  g.q = o => g.talents.reduce((next, b) => { const {cast} = talentOf[b.id]; return cast ? o => cast(g,o,next,b) : next },o => kit.q(g,o))({...o,raw:o})
  g.has = id => g.talents.some(b => b.id===id)
  const shape = (name, p) => { for (const b of g.talents) talentOf[b.id][name]?.(g,p,b); return p }
  g.echoQ = (part, wait, from = null) => g.plans.push({left:wait,run:() => {
    const a = hero.look ?? 0, {x,y} = hero
    if (from) Object.assign(hero,from())
    g.q({a,part,pos:ahead(hero,a,200),round:round()})
    if (from) Object.assign(hero,{x,y})
  }})
  // Time passes half as fast in there. Belongs to the Time Walker.
  g.bubble = (at, size = 1) => { const p = {kind:'slow',...g.point(at.x,at.y),r:g.by('q','size')*size,left:2.2}; g.pets.push(p); shape('bubble',p) }
  // A little helper that runs to the closest enemy. k: how hard it bites · mine: it belongs to the Swarm Caller
  g.bug = (x, y, k = 1, life = 4, mine = false) => {
    if (g.pets.filter(p => p.kind==='bug').length>(mine ? 17 : 9)) return
    let wait = .3
    const p = {kind:'bug',x,y,a:0,left:life,k}
    if (mine) shape('hatch',p)
    function bite(o, n, first) {
      if (!ready(o)) return
      const fresh = mine && landed(o)
      g.biting = mine // upgrades of your Q count for the bite as well
      const done = g.harm(o,n,'item')
      g.biting = false
      if (fresh && done) for (const [b,on] of g.on) on.land?.(g,o,b)
      if (first) for (const x of g.near(o,54,o)) bite(x,n*.6)
      if (kit.id==='swarm' && o.dead && !o.silent) g.trial()
    }
    p.tick = (g, p, dt) => {
      const to = g.near(p,900)[0]
      wait -= dt
      if (p.shell) { // it catches one shot
        const s = g.shots.find(s => s.left>0 && dist(s,p)<s.r+13)
        if (s) { s.left = 0; p.shell = false; g.spark(p.x,p.y,'#d9ecff',17,.24) }
      }
      if (!to) return
      p.a = angle(p,to)
      const d = dist(p,to), keep = p.shoots ? 128 : 4, s = Math.min(Math.max(0,d-to.r-keep),(p.leaps && d<230 ? 620 : 240)*dt)
      p.x += Math.cos(p.a)*s
      p.y += Math.sin(p.a)*s
      // They stand around an enemy next to each other, as close to it as before
      if (d<to.r+keep+30) {
        const own = angle(to,p), i = g.pets.indexOf(p), need = 17*(p.big ?? 1)/Math.max(20,d)
        let push = 0
        g.pets.forEach((q, j) => { if (q.kind!=='bug' || j===i || dist(q,to)>to.r+keep+30) return; const gap = wrap(own-angle(to,q)); if (Math.abs(gap)<need) push += (Math.abs(gap)<.01 ? Math.sign(i-j) : Math.sign(gap))*(need-Math.abs(gap)) })
        if (push) Object.assign(p,ahead(to,own+clamp(push,-1,1)*Math.min(1,7*dt),dist(p,to)))
      }
      if (d>=to.r+keep+(p.shoots ? 40 : 8+4*(p.big ?? 1)) || wait>0) return
      wait = mine ? 1/g.by('q','rate') : .4
      const n = (mine ? g.by('q','dmg') : 12+.22*g.v.ad+.28*g.v.ap)*p.k
      if (p.shoots) return void g.bolts.push({x:p.x,y:p.y,o:to,speed:620,r:3,c:p.c,land:o => bite(o,n)})
      bite(to,p.leaps ? n*3.5 : n,p.leaps)
      p.leaps = false
    }
    g.pets.push(p)
    return p
  }
  const tool = key => g.on.find(([b]) => b.key===key)
  // The keys of the active items you carry. all: also of the large ones, which nothing makes ready at once
  g.tools = all => inside(g.bag).filter(b => b.key && (all || byId[b.id].key!=='r')).map(b => b.key)
  g.tool = tool
  // How long until a key can be used again in full
  g.pause = key => key==='q' ? kit.cd*g.v.cool : key==='r' ? kit.ult.cd*haste(g.ult)*g.v.cool : key==='d' ? 6*g.v.flash*(1+g.v.cool)/2 : (tool(key) ? waits(tool(key)[2],tool(key)[0]) : 0)*g.v.cool
  g.cast = (key, pos) => {
    if (g.state!=='fight' || hero.hp<=0 || hero.cd[key]>0 || hero.stun>0 || hero.gone>0) return false
    const a = Math.hypot(pos.x-hero.x,pos.y-hero.y)>1 ? angle(hero,pos) : hero.look ?? 0, before = g.chord
    g.chord = {now:key,last:before.now,n:before.n+(key==='d' ? 0 : 1)}
    if (!act(key,pos,a)) { g.chord = before; return false }
    hero.look = a
    hero.cd[key] = g.pause(key)
    g.casts++
    g.count(key==='d' ? 'flashes' : 'casts')
    if (key!=='d') for (const [b,on] of g.on) on.cast?.(g,b,key)
    return true
  }
  // Answers if it worked
  function act(key, pos, a) {
    if (key==='d') {
      if (g.pets.some(p => p.kind==='titan')) return false
      g.spark(hero.x,hero.y,'#ffe897',48)
      const from = {x:hero.x,y:hero.y}
      const way = Math.min(192*g.v.leap,dist(pos,hero))
      Object.assign(hero,land(hero.x+Math.cos(a)*way,hero.y+Math.sin(a)*way),{from})
      g.fx.push({kind:'streak',x:from.x,y:from.y,tx:hero.x,ty:hero.y,c:'#ffe897',run:true,end:.25,left:.25})
      hero.safe = Math.max(hero.safe,.16)
      hero.pull = null
      g.goal = null
      g.spark(hero.x,hero.y,'#ffe897',64)
      g.say('flash')
      for (const [b,on] of g.on) on.flash?.(g,b)
    } else if (key==='q') {
      useQ(a,pos)
      g.say('q')
    } else if (key==='r') {
      if (!g.ult || kit.ult.use(g,pos,a)===false) return false
      g.shown = g.time // the page shows a strip with your eyes
      g.say(kit.ult.sound)
      g.spark(hero.x,hero.y,'#ffffff',150,.45)
      g.count('ults')
    } else {
      const own = tool(key)
      if (!own) return false
      if (own[1].use(g,own[0],pos,a)===false) return false
      g.say(own[2].sound || 'skill')
    }
    return true
  }

  // --- Waves --------------------------------------------------------------------------------------

  // 1 at the start of a wave, 0 when the bar is empty
  g.pace = () => clamp(1-(g.clock-g.v.grace)/(g.par*g.v.tempo),0,1)
  g.tempo = () => 1+g.pace()
  g.units = () => g.foes.reduce((n, o) => n+(o.hp>0 && !o.helper ? o.boss ? 9 : Math.max(.3,o.units) : 0),0)

  function rocks() {
    const count = g.twist?.bare ? 0 : clamp(Math.round(g.width*g.height/140000),2,5)*(g.twist?.stones ? 2 : 1)
    g.rocks = []
    g.odd = !!(g.twist?.bare || g.twist?.stones)
    for (let i = 0; i<60 && g.rocks.length<count; i++) {
      const r = 26+random()*13, k = {x:70+random()*(g.width-140),y:70+random()*(g.height-140),r,turn:random()}
      if (Math.hypot(k.x-g.width/2,k.y-g.height/2)<118 || g.rocks.some(o => dist(o,k)<o.r+r+(g.twist?.stones ? 58 : 84))) continue
      g.rocks.push(k)
    }
    settle(hero,hero.r)
  }
  g.next = () => {
    g.start = g.pack(true)
    g.wave++
    g.state = 'fight'
    g.wait = 0
    g.clock = 0
    g.clean = true
    g.hint = null
    g.walked = false
    g.part = 0
    g.all = 1
    g.bossWave = g.wave%5===0
    const node = g.board?.nodes[g.board.at]
    for (const b of inside(g.bag)) g.met.items.add(b.id)
    g.lastTwist = g.twist?.id ?? ''
    g.twist = node?.twist ? twistOf[node.twist] : pickTwist(g,g.board ? .1 : .3)
    g.rule = {}
    g.zone = null
    g.gems = []
    if (g.twist) g.met.twists.add(g.twist.id)
    g.quick = tune.quick(g.wave)*g.mod('quick')
    g.power = tune.hit(g.wave)*g.mod('hit')*sky().hit
    g.unit = tune.life(g.wave)*g.mod('life')*sky().life
    g.queue = []
    g.fallen = []
    if (g.wave%5===1 || g.odd || g.twist?.bare || g.twist?.stones || !g.rocks.length) rocks()
    g.fresh = ''
    g.refresh()
    for (const [b,on] of g.on) on.wave?.(g,b)
    if (g.bossWave) {
      const id = node ? bossOf(g,node) : g.wave===finale ? 'shadow' : g.order1[(g.wave/5-1)%g.order1.length]
      const old = node?.nemesis && g.nemesis?.id===id && g.nemesis, life = old ? tune.grudge(old.times) : 1
      if (kinds[id].brings) g.called = 2 // only once in a run
      const boss = g.call(id,{x:g.width/2,y:g.height*(hero.y>g.height/2 ? .22 : .78),level:g.wave>50 ? 2 : 1,born:1.1,life})
      if (old) for (const o of g.foes) if (o.boss) { o.nemesis = true; if (o!==boss) o.max = o.hp *= life } // the sun brings the moon
      g.par = tune.bossPar(g.wave)
      g.say('boss')
    } else {
      const units = Math.max(3,tune.units(g.wave)*g.mod('units')*g.v.bait), wave = roster(g.wave,units,random,g.mod('elite'))
      g.queue = g.twist?.list?.(g,wave.groups) ?? wave.groups
      g.fresh = g.queue.some(q => q.id===wave.fresh) ? wave.fresh : ''
      g.par = tune.par(units)*sky().par
      g.all = g.queue.reduce((n, q) => n+q.units,0) || 1
      reinforce()
      g.say('wave')
    }
    g.refresh()
  }
  g.onward = () => map ? onward(g) : g.next()
  // Takes one of the three upgrades. After that everything goes on as after any other wave.
  g.learn = id => {
    if (g.state!=='talent' || !g.offer?.includes(id)) return false
    g.talents.push({id})
    g.offer = null
    g.refresh()
    g.count('talents')
    finish()
    return true
  }
  // With level 6 you choose one of the two ultimate abilities of your figure.
  g.choose = n => {
    if (g.state!=='ult' || ![0,1].includes(n)) return false
    g.equip(n)
    g.refresh()
    finish()
    return true
  }
  g.go = i => { g.led = false; return go(g,i) }
  // More enemies follow as soon as there is room for them.
  function reinforce() {
    const room = tune.crowd(g.wave)*g.mod('crowd')*sky().crowd*clamp(g.width*g.height/547200,.65,1.1)
    const crowded = q => !q.free && g.foes.filter(o => o.id===q.id && !o.helper).length>=(kinds[q.id].most ?? 4)*(kinds[q.id].count ?? 1)
    while (g.queue.length) {
      const free = g.units()<.01, at = free ? 0 : g.queue.findIndex(q => !crowded(q))
      if (at<0 || !free && g.units()+g.queue[at].units>room) break
      const [{id,elite,life = 1,big}] = g.queue.splice(at,1), kind = kinds[id], p = place((kind.r ?? 17)+(kind.count>2 ? 20 : 0),kind.inside), team = []
      for (let i = 0; i<(kind.count ?? 1); i++) {
        const a = i/(kind.count ?? 1)*TAU, spread = kind.count ? kind.spread ?? 30 : 0
        team.push(g.call(id,{x:p.x+Math.cos(a)*spread,y:p.y+Math.sin(a)*spread,elite,life,born:.5+random()*.25,extra:big && {r:(kind.r ?? 17)*big,units:life}}))
      }
      if (kind.count===2) { team[0].mate = team[1]; team[1].mate = team[0] }
      if (elite==='double') g.call(id,{elite,helper:true})
    }
  }
  function cleared() {
    learn(1) // also what has left the field without a fight
    g.score += 50
    g.purse += 50
    if (g.clean) { g.count('clean'); g.unhurt = (g.unhurt || 0)+1; g.top('unhurt',g.unhurt) }
    if (hero.hp<hero.max*.15) g.count('brink')
    if (g.twist) g.count('twists')
    const calls = g.board && !g.called && !g.walked && !g.bossWave && g.wave>5 && g.wave<80
    if (!g.bossWave) g.core(1,hero.x,hero.y-hero.r*3-20)
    g.way?.end?.(g)
    g.top('wave',g.wave)
    g.zone = null
    g.shots = []; g.warns = []; g.pools = []; g.mines = []; g.rings = []; g.plans = []; g.focus = null
    g.wait = calls ? 2.4 : g.bossWave ? 1.48 : 1.25
    if (calls) { g.called = 1; g.hint = {de:'Etwas hat dich bemerkt',en:'Something has noticed you',to:g.time+g.wait,loud:true}; g.say('drum') }
    if (g.wave%2===0) g.heal(hero.max/6)
    for (const [b,on] of g.on) on.clear?.(g,b)
    g.say('clear')
  }
  // After a boss: after every 20th wave one of three prismatic items, then the shop
  function finish() {
    g.wait = 0
    g.pets = g.pets.filter(p => p.stays)
    g.goal = null
    g.gems = []
    if (offer(g)) { g.state = 'talent'; return } // first an upgrade for your Q
    if (g.second===null && ultRank(hero.level)) { g.state = 'ult'; return }
    if (!g.bossWave) return g.onward()
    g.top('purse',g.purse)
    g.state = g.wave===finale ? 'won' : g.wave%20===0 || g.perk?.prize ? 'prize' : 'shop'
    if (g.perk) g.perk.prize = false
    // Once in a run there is a furnace on the way to the shop: as soon as you have wave 30 behind you and two items for it
    if (g.state==='shop' && !g.melted && g.wave>=meltAt && g.bag.filter(canMelt).length>1) g.state = 'melt'
    if (g.state==='won') { g.count('wins'); g.count('wins:'+kit.id); for (const m of moons.slice(0,g.moon+1)) g.count('moon:'+m.id) } // who can do it on a harder one can also do it on those before
    g.refresh()
  }

  // --- Time -----------------------------------------------------------------------------------------

  // Slow motion fields slow down enemies, their shots and their warnings.
  const pace = p => { let k = g.drag; for (const z of g.pets) { if (z.kind==='stop') return .03; if (z.kind==='slow' && dist(z,p)<z.r) k = Math.min(k,.5) } return k }

  const stride = 155 // how fast you walk at the start
  function moveHero(dt) {
    const {x,y} = hero, slow = hero.slowLeft>0 ? hero.slow*g.v.grip : 0
    const speed = stride*(1+g.v.ms/100)*(1-slow)*(g.time<hero.fast ? 1.3 : 1)
    if (hero.pull) {
      const p = hero.pull, d = dist(hero,p.o ?? p)
      p.left -= dt
      if (p.left<=0 || d<(p.stop ?? 50)) hero.pull = null
      else { const a = angle(hero,p.o ?? p), s = Math.min(d,p.speed*dt); hero.x += Math.cos(a)*s; hero.y += Math.sin(a)*s }
    } else if (hero.dash) {
      const d = hero.dash
      d.left -= dt
      hero.x += Math.cos(d.a)*d.speed*dt
      hero.y += Math.sin(d.a)*d.speed*dt
      if (d.left<=0) hero.dash = null
    } else if (!(hero.stun>0) && !(hero.gone>0)) {
      if (g.focus && !ready(g.focus)) g.focus = null
      const o = g.focus, far = o && dist(o,hero)>g.v.range+o.r, stands = !g.goal
      if (g.goal || far && g.chase) g.walked = true
      if (g.goal) {
        walk(hero,g.goal,speed*dt)
        if (dist(hero,g.goal)<2 || dist(hero,{x,y})<speed*dt*.12) g.goal = null
      } else if (far && g.chase) walk(hero,o,speed*dt)
      // You never attack on your own: only the enemy you have chosen, and only that one.
      if (o && !far && (stands || g.v.run) && hero.cd.aa<=0) attack(o)
    }
    settle(hero,hero.r)
    const gone = dist(hero,{x,y})
    hero.vx += ((hero.x-x)/dt-hero.vx)*Math.min(1,dt*9)
    hero.vy += ((hero.y-y)/dt-hero.vy)*Math.min(1,dt*9)
    if (gone && gone<60) { hero.steps = (hero.steps || 0)+gone; for (const [b,on] of g.on) on.walk?.(g,b,gone) }
  }

  function moveFoe(o, dt) {
    const kind = o.kind, L = o.level
    o.hit = Math.max(0,o.hit-dt)
    o.age += dt
    if (o.born>0) { o.born -= dt; return }
    if (o.away) {
      if ((o.away.left -= dt)>0) return
      const {end,maker} = o.away
      o.away = null
      o.gone = 0
      return book.as(maker,() => end?.(o))
    }
    if (o.burnLeft>0) {
      o.burnLeft -= dt
      o.singe = (o.singe || 0)+dt
      if (o.singe>=.5) { o.singe -= .5; book.as(o.burnt,g.harm,o,o.max*o.burn*.5,'item'); if (o.hp<=0) return }
    }
    o.slowLeft = Math.max(0,o.slowLeft-dt)
    o.rush = Math.max(0,o.rush-dt)
    dt *= pace(o)
    if (o.stun>0) { o.stun -= dt; return }
    if (o.reel) return sways(o,dt)
    if (o.gone>0) o.gone -= dt
    const p = g.mark, most = o.boss || kind.fly ? Infinity : .95*stride // no common enemy ever walks faster than you did at the start
    const speed = Math.min(most,(kind.v ?? 67)*(1+Math.min(.45,g.wave*.006))*(o.elite==='quick' ? 1.4 : 1)*(o.rush>0 ? 1.35 : 1)*g.mod('speed'))*(1-(o.slowLeft>0 ? o.slow : 0))
    o.speed = speed
    if (o.scared) {
      const a = o.scared.to ? angle(o,o.scared.to) : angle(hero,o)
      if ((o.scared.left -= dt)<=0) o.scared = null
      return walk(o,g.point(o.x+Math.cos(a)*60,o.y+Math.sin(a)*60,o.r),speed*1.15*dt)
    }
    if (o.dash) { // fast way to a point, for example after a charge
      const d = o.dash
      walk(o,d,d.speed*dt)
      if (dist(o,d)<3 || (d.left -= dt)<=0) o.dash = null
    }
    if (o.elite==='charged' && (o.volt = (o.volt ?? 3)-dt)<=0) { o.volt = 4; for (let i = 0; i<6; i++) g.fire({o,x:o.x,y:o.y,a:i/6*TAU+o.age,speed:190,r:6,hit:.5,c:'#fff06b',left:3}) }
    if (o.boss && !o.phase && o.hp<o.max*.5 && !(o.busy>0) && !(o.gone>0) && !(o.air>0) && !o.high) half(o)
    if (acting(o,() => kind.think?.(g,o,dt,L,speed))===true || o.hp<=0) return
    o.cd -= dt*(o.rush>0 ? 1.35 : 1)
    if (o.busy>0) { o.busy -= dt; return }
    if (kind.act) {
      const d = dist(o,p), range = kind.range ?? 330
      if (d>range) walk(o,p,speed*dt)
      else if (kind.shy && d<kind.shy) { const a = angle(p,o); walk(o,g.point(o.x+Math.cos(a)*60,o.y+Math.sin(a)*60,o.r),speed*.8*dt) }
      else if (o.cd>0 && range>120) { const a = angle(p,o)+o.side*.5; walk(o,ahead(p,a,d),speed*.4*dt) } // walks around you while it waits
      if (d<=range && o.cd<=0) {
        const angry = o.phase && kind.rage && o.turn++%2===0
        const [busy,rest] = acting(o,() => angry ? kind.rage(g,o,L) : kind.act(g,o,L))
        o.busy = busy*g.quick
        o.cd = o.busy+rest*Math.max(.55,1-g.wave*.005)*(o.elite==='quick' ? .75 : o.nemesis ? .85 : 1)*(.9+random()*.2)
      }
    }
  }
  // Half of its life is gone: a boss takes a breath and starts to fight in another way.
  function half(o) {
    o.phase = 2
    o.turn = 0
    o.cd = 1.1
    o.flare = g.time
    g.spark(o.x,o.y,o.c,250,.9)
    g.spark(o.x,o.y,'#ffffff',120,.5)
    g.hint = {de:'Zweite Phase',en:'Second phase',to:g.time+2}
    g.turned = o // whoever shows the game makes a short film of it, see second() in cinema.js
    g.say('phase')
  }
  function spread(dt) {
    const list = g.foes, free = o => !o.still && !o.dash && !o.high && !(o.gone>0) && !(o.air>0) && !(o.busy>0)
    // Two bosses drift apart until the rings with their life no longer cross.
    const [one,two] = list.filter(o => o.boss && o.hp>0)
    if (two && free(one) && free(two)) {
      const x = (two.x-one.x)/1.7 || .1, y = two.y-one.y, d = Math.hypot(x,y), need = one.r+two.r+30
      if (d<need) for (const [o,s] of [[one,-1],[two,1]]) { o.x += s*x/d*110*dt; o.y += s*y/d*110*dt }
    }
    for (let i = 0; i<list.length; i++) for (let j = i+1; j<list.length; j++) {
      const a = list[i], b = list[j]
      if (a.still || b.still || a.gone>0 || b.gone>0 || a.boss || b.boss) continue
      const x = b.x-a.x, y = b.y-a.y, need = a.r+b.r+6
      if (x>=need || -x>=need || y>=need || -y>=need) continue // most are far apart
      const d = Math.hypot(x,y)
      if (d>=need || !d) continue
      const s = Math.min(need-d,65*dt)/d/2
      a.x -= x*s; a.y -= y*s; b.x += x*s; b.y += y*s
    }
    for (const o of list) {
      // A boss comes back up from the lower edge, so that the ring with its life and its name stays on the field.
      const low = g.height-o.r*1.8-30
      if (o.boss && o.y>low && free(o)) o.y = Math.max(low,o.y-130*dt)
      o.fly ? Object.assign(o,g.point(o.x,o.y,o.r)) : settle(o,o.r)
    }
  }

  function moveBolts(dt) {
    for (const b of g.bolts) book.as(b.maker,moveBolt,b,dt)
    for (const b of g.bolts) if (b.left<=0) book.as(b.maker,() => b.over?.(b))
    g.bolts = g.bolts.filter(b => b.left>0)
  }
  function moveBolt(b, dt) {
    const from = {x:b.x,y:b.y}
    if (b.q) {
      b.left -= dt
      if (b.home) { // on its way back to you
        const a = angle(b,hero)
        b.vx = Math.cos(a)*b.speed; b.vy = Math.sin(a)*b.speed; b.a = a
        if (dist(b,hero)<24) b.left = 0
      } else if (b.seek) { // steers to the closest one
        const o = g.near(b,340).find(o => !b.met.has(o))
        if (o) { b.a += clamp(wrap(angle(b,o)-b.a),-b.seek*dt,b.seek*dt); b.vx = Math.cos(b.a)*b.speed; b.vy = Math.sin(b.a)*b.speed }
      }
      b.way += b.speed*dt
      b.x += b.vx*dt
      b.y += b.vy*dt
      const out = b.x<0 || b.y<0 || b.x>g.width || b.y>g.height
      if (out && b.bounce>0) {
        b.bounce--
        if (b.x<0 || b.x>g.width) b.vx *= -1
        if (b.y<0 || b.y>g.height) b.vy *= -1
        Object.assign(b,g.point(b.x,b.y,1),{a:Math.atan2(b.vy,b.vx),met:new Set()})
        g.spark(b.x,b.y,b.c,20,.22)
      } else if (b.back && !b.home && (b.left<(b.turnAt ?? .42) || out)) { b.turned?.(b); b.home = true; b.left = 1.4; b.met = new Set(); b.part *= b.back }
      else if (out && !b.home) b.left = 0
      for (const o of g.along(from,b,b.r)) {
        if (b.met.has(o)) continue
        b.met.add(o)
        const n = (b.n ?? g.qDamage())*b.part*(b.far ? 1+b.far*Math.min(1,b.way/520) : 1)
        b.key==='item' ? g.harm(o,n,'item') : g.spell(o,n,b.key ?? 'q',b.sure)
        b.touch?.(o,b)
        if (b.single) { b.left = 0; break }
        if (!b.loud) { b.loud = true; g.say('hit') }
      }
    } else {
      if (!ready(b.o)) { // a letter looks for someone else
        const next = b.any && g.near(b,700)[0]
        if (!next) { b.left = 0; return }
        b.o = next
      }
      b.left = 1
      const a = angle(b,b.o), s = b.speed*dt
      if (dist(b,b.o)<=s+b.o.r) { b.left = 0; b.land ? b.land(b.o) : strike(b); return }
      b.x += Math.cos(a)*s
      b.y += Math.sin(a)*s
    }
  }

  function moveShots(dt) {
    const wall = g.pets.filter(p => p.kind==='wall'), feels = g.on.some(([,on]) => on.close)
    for (const b of g.shots) {
      const t = dt*pace(b), from = {x:b.x,y:b.y}
      b.left -= t
      b.time += t
      if (b.turn) { // follows you
        const a = Math.atan2(b.vy,b.vx), want = wrap(angle(b,g.mark)-a), n = a+clamp(want,-b.turn*t,b.turn*t)
        b.vx = Math.cos(n)*b.speed; b.vy = Math.sin(n)*b.speed
      }
      if (b.curve && !(b.time>b.back)) { const a = Math.atan2(b.vy,b.vx)+b.curve*t; b.vx = Math.cos(a)*b.speed; b.vy = Math.sin(a)*b.speed }
      if (b.back && b.time>b.back) { // a boomerang returns to where it came from
        const home = b.o?.hp>0 && !b.own ? b.o : b.home, a = angle(b,home)
        const s = Math.min(b.speed,b.speed*(b.time-b.back)*2.4)
        b.vx += (Math.cos(a)*s-b.vx)*Math.min(1,t*5); b.vy += (Math.sin(a)*s-b.vy)*Math.min(1,t*5)
        if (b.time>b.back+.4 && dist(b,home)<20) b.left = 0
      }
      b.x += b.vx*t
      b.y += b.vy*t
      const out = b.x<b.r*.5 || b.y<b.r*.5 || b.x>g.width-b.r*.5 || b.y>g.height-b.r*.5
      if (out && b.bounce>0) {
        b.bounce--
        if (b.x<b.r || b.x>g.width-b.r) b.vx *= -1
        if (b.y<b.r || b.y>g.height-b.r) b.vy *= -1
        Object.assign(b,g.point(b.x,b.y,b.r))
      } else if (out && !b.back) b.left = 0
      const rock = !b.pass && g.inRock(b.x,b.y,b.r*.4)
      if (rock && !over(rock)) { b.left = 0; g.spark(b.x,b.y,b.c,14,.2) }
      if (wall.length && b.left>0 && wall.some(p => near(p,{x:p.tx,y:p.ty},b,b.r+7))) { b.left = 0; g.spark(b.x,b.y,'#d9fffb',16,.2) }
      if (b.left>0 && near(from,b,hero,b.r+body()) && g.hurt(b.hit,b.o,{shot:true})) {
        b.on?.(g,b)
        if (!b.stays) b.left = 0
      } else if (b.left<=0) acting(b.o,() => b.over?.(g,b))
      else if (feels && !(b.felt<0)) { // so close that you feel it
        if (b.felt===undefined) { if (near(from,b,hero,b.r+body()+16)) b.felt = .14 }
        else if ((b.felt -= dt)<=0) { b.felt = -1; close() }
      }
    }
    g.shots = g.shots.filter(b => b.left>0)
  }

  const close = () => { for (const [b,on] of g.on) on.close?.(g,b) }

  function moveGround(dt) {
    let worst = 0, by = '' // several puddles on top of each other do not hurt more
    for (const p of g.pools) {
      p.left -= dt*pace(p)
      if (hero.gone>0 || p.end-p.left<.2 || dist(p,hero)>p.r+hero.r*.3) continue
      if (p.slow && !g.v.dry) g.slowHero(p.slow,.25)
      if (p.hit>worst) { worst = p.hit; by = p.from }
    }
    g.pools = g.pools.filter(p => p.left>0)
    if (worst && !g.v.dry && !hero.floor) { hero.floor = .5; g.hurt(worst,null,{dot:true,by,how:'pool'}) }
    for (const m of g.mines) {
      m.left -= dt
      m.arm -= dt
      if (m.arm<0 && !m.lit && dist(m,hero)<m.r+hero.r+8 || m.arm<0 && m.foes && g.foes.some(o => ready(o) && !o.fly && dist(o,m)<m.r+o.r)) m.lit = true
      if (m.lit && !m.gone) {
        m.gone = true
        m.left = 0
        g.warn({from:m.from,how:'mine',x:m.x,y:m.y,tx:m.x,ty:m.y,r:m.blast,end:.42,hit:m.hit,c:m.c,done:() => {
          if (m.foes) for (const o of g.near(m,m.blast)) book.as(m.maker,g.harm,o,g.unit*.5,'item')
          if (m.chain) for (const x of g.mines) if (dist(x,m)<150) x.lit = true
        }})
      }
    }
    g.mines = g.mines.filter(m => m.left>0)
    for (const r of g.rings) {
      const old = r.r
      r.r += r.speed*dt*pace(r)*(r.home ? -1 : 1)
      const d = dist(r,hero), far = Math.abs(d-r.r)
      if (!r.done && (far<r.w+body()*.6 || (old<d)!==(r.r<d))) {
        const gap = r.gap!==undefined && Math.abs(wrap(angle(r,hero)-r.gap))<r.wide/2
        if (!gap && g.hurt(r.hit,r.o,{how:'ring'})) r.done = true
      }
      if (r.back && !r.home && r.r>=r.to) { r.home = true; r.done = false }
    }
    g.rings = g.rings.filter(r => r.home ? r.r>8 : r.r<r.to)
  }
  // Things that lie around: a core or a heart
  function collect(dt) {
    for (const p of g.gems) {
      p.left -= dt
      if (p.left>0 && dist(p,hero)<hero.r+22) take(p)
    }
    g.gems = g.gems.filter(p => p.left>0)
  }
  function take(p) {
    p.left = 0
    g.say('buy')
    if (p.kind==='heart') return g.heal(p.heal*hero.max)
    g.core(1,p.x,p.y-14,true)
  }

  // --- Items that come from somewhere else than the shop ----------------------------------------------

  const open = i => common(i) && !locked.has('item:'+i.id) && !has(g,i.id) && !has(g,i.seed)
  g.present = (from, to) => present(g,from,to)
  // The prismatic items you could still get
  g.prisms = () => items.filter(i => i.k==='prisma' && !i.secret && !locked.has('item:'+i.id) && !has(g,i.id) && (!i.key || freeKey(g.bag))).map(i => i.id)
  // An item turns into another one and stays where it is
  g.become = (b, id) => {
    const {key,mate} = b, i = byId[id]
    for (const k in b) delete b[k]
    Object.assign(b,{id},mate && {mate},i.key && {key:key ?? freeKey(g.bag)})
    i.on.get?.(g,b)
    g.met.items.add(id)
    g.dirty = true
    if (g.state!=='fight') return g.refresh()
    g.show(id)
    g.say('prize')
    g.hint = {de:`Dein Item ist jetzt: ${i.de}`,en:`Your item is now: ${i.en}`,to:g.time+3,loud:true}
  }
  // Its picture comes up above you for a moment
  g.show = id => { g.fx = g.fx.filter(f => f.kind!=='pic'); g.fx.push({kind:'pic',id,end:1.5,left:1.5}) }
  g.slowHero = (k, time) => { hero.slow = Math.max(hero.slowLeft>0 ? hero.slow : 0,k); hero.slowLeft = Math.max(hero.slowLeft,time) }

  function moveWarns(dt) {
    const done = []
    for (const w of g.warns) {
      const o = w.o
      if (o && o.hp<=0) { w.left = -1; w.off = true; continue }
      const t = dt*(o ? pace(o) : 1)*(g.v.cold && dist(o ?? {x:w.tx,y:w.ty},hero)<270 ? 1-g.v.cold : 1)
      w.left -= t
      w.time += t
      if (w.track) w.track(w,t)
      if (w.leap) {
        const k = clamp((1-w.left/w.end-.14)/.86,0,1), s = k*k*(3-2*k)
        o.x = w.from.x+(w.tx-w.from.x)*s
        o.y = w.from.y+(w.ty-w.from.y)*s
        o.air = Math.sin(clamp(w.left/w.end,0,1)*Math.PI)*46
      }
      if (w.left<=0) done.push(w)
    }
    g.warns = g.warns.filter(w => w.left>0)
    for (const w of done) {
      if (w.off) continue
      if (w.leap) { w.o.air = 0; if (!w.o.fly) settle(w.o,w.o.r) }
      if (w.kind!=='fan') g.fx.push({...w,kind:'strike',shape:w.kind,end:.23,left:.23})
      const met = w.hit && g.touches(w,hero,body())
      if (met && g.hurt(w.hit,w.o,{by:w.from,how:howOf(w)})) w.then?.(w)
      if (w.hit && !met && w.kind!=='gaze' && g.touches(w,hero,body()+30)) close()
      acting(w.o ?? {id:w.from},() => w.done?.(w))
      if (g.state!=='fight') return
    }
  }

  g.tick = dt => {
    if (g.state!=='fight') return
    if (g.stop>0) { g.stop -= dt; return }
    g.time += dt
    if (!g.wait) g.clock += dt
    for (const k in hero.cd) hero.cd[k] = Math.max(0,hero.cd[k]-dt)
    for (const k of ['safe','gone','stun','slowLeft','guardLeft','frost','floor']) hero[k] = Math.max(0,hero[k]-dt)
    if (!hero.guardLeft) hero.guard = 0
    book.weigh()
    if (g.v.rg) g.heal(g.v.rg*dt,true,'rg')
    // The last three seconds, for the rewind button
    if (!hero.trail.length || g.time-hero.trail.at(-1).t>.1) { hero.trail.push({t:g.time,x:hero.x,y:hero.y,hp:hero.hp}); if (hero.trail.length>46) hero.trail.shift() }
    moveHero(dt)
    g.drag = 1
    g.lean = null
    for (const [b,on] of g.on) { on.tick?.(g,b,dt); if (g.state!=='fight') return }
    g.mark = g.pets.find(p => p.kind==='double' || p.bait) ?? hero
    for (const p of g.pets) { p.left -= dt; if (p.tick) book.as(p.maker,p.tick,g,p,dt); if (p.left<=0 && p.end) book.as(p.maker,p.end,g,p) }
    if (g.pets.some(p => p.left<=0)) { g.pets = g.pets.filter(p => p.left>0); g.dirty = true }
    for (const o of [...g.foes]) if (o.hp>0) { moveFoe(o,dt); if (g.state!=='fight') return }
    spread(dt)
    moveBolts(dt)
    moveShots(dt)
    moveGround(dt)
    if (g.gems.length) collect(dt)
    moveWarns(dt)
    for (const p of g.plans) if ((p.left -= dt*(p.o ? pace(p.o) : 1))<=0 && (!p.o || p.o.hp>0)) acting(p.o,() => book.as(p.maker,p.run))
    g.plans = g.plans.filter(p => p.left>0)
    g.foes = g.foes.filter(o => o.hp>0)
    g.fx = g.fx.filter(f => (f.left -= dt)>0)
    if (g.dirty) g.refresh()
    if (g.state!=='fight' || practice) return
    if (g.wait) { if ((g.wait -= dt)<=0) finish() }
    else if (g.queue.length) reinforce()
    else if (!g.foes.length && !g.plans.some(p => p.waits)) cleared()
  }

  // --- Saving ---------------------------------------------------------------------------------------

  // Everything a run needs to go on later. In a fight that is how things were when the wave started.
  g.pack = fight => {
    const plain = {kit:kit.id,state:fight ? 'next' : g.state,hp:hero.hp/hero.max,way:g.way?.id,twist:g.twist?.id}
    for (const k of ['time','wave','score','purse','kills','cores','rest','bag','wide','woken','juice','extra','shards','talents','offer','second','did','melted','self','links','road','told','asked','perk','prize','order1','beaten','unhurt','board','room','counted','nemesis','called','trophy','will','moon']) plain[k] = g[k]
    if (g.shop) plain.shop = {...g.shop,past:[]}
    return JSON.parse(JSON.stringify(plain))
  }
  if (load) {
    const {kit:_,hp,way,twist,state,...rest} = JSON.parse(JSON.stringify(load))
    Object.assign(g,{moon:2},rest,{way:wayOf[way] ?? null,bossWave:rest.wave%5===0})
    g.talents = (g.talents ?? []).filter(b => talentOf[b.id])
    g.equip('second' in rest ? rest.second : ultRank(levelAt(g.xp())) ? 0 : null) // an older run already had its first one
    g.lastTwist = twist ?? ''
    sortKeys(g.bag)
    g.refresh()
    hero.hp = Math.max(1,hp*hero.max)
    g.part = 1
    if (state==='next') { g.twist = twistOf[twist] ?? null; g.next() } else g.state = state
  } else if (practice) {
    g.wave = practice
    g.part = 1
    g.unit = tune.life(practice)*sky().life
    g.power = tune.hit(practice)*sky().hit
    g.quick = tune.quick(practice)
    g.pairs = []
    g.refresh()
    hero.hp = hero.max
  } else { g.refresh(); hero.hp = hero.max; if (gift) g.state = 'prize'; else g.onward() }
  return g
}
