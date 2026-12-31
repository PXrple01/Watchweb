// All enemies and bosses: their names, the wave in which they first appear and what they do.
// Everything they can use is in game.js: warn, fire, ring, pool, mine and call.
//
// from: first wave · units: how much life and how many points one of them is worth
// range: how close it comes · shy: how far away it stays · L: its level, 1 to 3
// most: so many of them fight at the same time, the others wait
// act answers with [seconds it is busy, seconds it rests after that]. If think returns true,
// it moves and attacks on its own.
// Bosses: title stands below the name when they enter · grudge: the same once it has defeated you
// rage: a new attack from half of their life on, every second time instead of act
// brings: a prismatic item that only this boss carries
import { inside } from './combos.js'
import { TAU, ahead, angle, clamp, dist, near, shuffle, wrap } from './math.js'

// Level II comes 16 waves after the first meeting, level III after 44. So in every part of a run
// some of them get better, never all at once.
export const levelOf = (kind, wave) => kind.from ? 1+(wave>=kind.from+16)+(wave>=Math.min(94,kind.from+44)) : 1

export const marks = {
  quick:{de:'Flink',en:'Swift',c:'#9deeff'},tough:{de:'Zäh',en:'Tough',c:'#ff9d8f'},thorns:{de:'Dornig',en:'Thorny',c:'#b7e34d'},blood:{de:'Blutig',en:'Bloody',c:'#ff6b8a'},
  bomb:{de:'Sprengsatz',en:'Explosive',c:'#ff9a5c'},charged:{de:'Geladen',en:'Charged',c:'#fff06b'},guarded:{de:'Geschützt',en:'Shielded',c:'#8fb4ff'},double:{de:'Doppelt',en:'Double',c:'#d9b8ff'}
}

// --- What several of them use -----------------------------------------------------------------------

const fast = g => 205+Math.min(110,g.wave*1.5) // how fast a normal shot flies
const soon = (g, t, r = 12) => g.point(g.mark.x+(g.mark.vx || 0)*t,g.mark.y+(g.mark.vy || 0)*t,r)
const push = (g, o, speed = 520) => { g.hero.dash = {a:angle(o,g.hero),speed,left:.22}; g.goal = null }
// Where a line leaves the field
function edge(g, p, a, r = 0) {
  const x = Math.cos(a), y = Math.sin(a)
  const d = Math.max(0,Math.min(x>1e-6 ? (g.width-r-p.x)/x : x<-1e-6 ? (r-p.x)/x : 1e9,y>1e-6 ? (g.height-r-p.y)/y : y<-1e-6 ? (r-p.y)/y : 1e9))
  return {x:p.x+x*d,y:p.y+y*d,d}
}
// A blow around itself
const slam = (g, o, r, end, hit = 1, more) => g.warn({o,tx:o.x,ty:o.y,r,end,hit,...more})
// Something that comes down on a point
const drop = (g, o, p, r, end, hit = 1, more) => g.warn({o,tx:p.x,ty:p.y,r,end,hit,...more})
// A leap to where you are standing
const hop = (g, o, r, end, hit = 1, more) => drop(g,o,g.free(g.mark.x,g.mark.y,o.r),r,end,hit,{leap:true,...more})
// Shots side by side. Thin lines show their way before. from: another place where they start
function spray(g, o, {n = 5, step = .24, from, a = angle(from ?? o,g.mark), wait = .76, ...shot} = {}) {
  g.warn({o,...from && {x:from.x,y:from.y},kind:'fan',a,n,step,r:190,end:wait,hit:0,done:() => {
    const {x,y} = from ?? o
    for (let i = 0; i<n; i++) g.fire({o,x,y,a:a+(i-(n-1)/2)*step,speed:fast(g),hit:.7,c:o.c,...shot})
    g.say('foe')
  }})
}
const circle = (g, o, n, more) => spray(g,o,{n,step:TAU/n,...more})
// A charge along a marked lane
function charge(g, o, {done, ...more} = {}) {
  const a = more.a ?? angle(o,g.mark), length = Math.min(more.length ?? 430,edge(g,o,a,o.r).d+1)
  g.warn({o,kind:'line',how:'charge',r:25,end:.76,hit:1,...more,a,length,done:w => { o.dash = {x:w.tx,y:w.ty,speed:1500,left:.5}; done?.(w) }})
}
// A line that keeps turning towards you until shortly before it strikes
const turn = (g, speed, stop = .3) => (w, dt) => {
  if (w.left<stop) return
  w.a += clamp(wrap(angle(w,g.mark)-w.a),-speed*dt,speed*dt)
  g.trace(w)
}
const face = (g, o, dt, speed) => { o.face += clamp(wrap(angle(o,g.mark)-o.face),-speed*dt,speed*dt) }
const middle = g => ({x:g.width/2,y:g.height/2})
const front = (g, o, wide) => Math.abs(wrap(angle(o,g.hero)-o.face))<wide
const shotLike = kind => kind==='aa' || kind==='q'
// Hot lines that belong to its body, for example the hands of the clock. from: where a line starts if not there
function burnLines(g, o, lines, hot, hit, r = 7) {
  o.beams = lines.map(l => ({...l,hot,r}))
  if (hot && lines.some(l => near(l.from ?? o,l,g.hero,r+g.body()))) g.hurt(hit,o,{how:'line'})
}

export const kinds = {

// --- Enemies ----------------------------------------------------------------------------------------

brawler:{from:1,de:'Schläger',en:'Brawler',c:'#cad5ef',v:109,range:34,
  act(g, o, L) {
    const hit = () => slam(g,o,36,.53,.9,{done:() => { if (L>2) g.ring({o,x:o.x,y:o.y,to:150,speed:190,hit:.6}) }})
    hit()
    if (L<2) return [.53,.6]
    g.after(o,.64,hit)
    return [1.18,.7]
  }},

jumper:{from:1,de:'Springer',en:'Hopper',c:'#ff6174',range:260,
  act(g, o, L) {
    const jump = () => hop(g,o,86,1.04,1,{done:w => { if (L>2) g.pool({x:w.tx,y:w.ty,r:60,hit:.26,left:3,c:o.c}) }})
    jump()
    if (L<2) return [1.04,1.8]
    g.after(o,1.1,jump)
    return [2.14,1.9]
  }},

fan:{from:2,de:'Fächer',en:'Fanner',c:'#4fa3ff',range:470,shy:150,most:3,
  act(g, o, L) {
    const a = angle(o,g.mark), more = L>2 ? {back:1.15,left:3,hit:.6} : {}
    spray(g,o,{a,...more})
    if (L<2) return [.76,1.8]
    spray(g,o,{a,n:4,wait:1.14,...more})
    return [1.14,1.9]
  }},

beam:{from:3,de:'Strahler',en:'Beamer',c:'#cf86ff',range:900,shy:170,most:3,
  act(g, o, L) {
    g.warn({o,kind:'line',a:angle(o,g.mark),r:30,end:1.12,hit:1,bounce:L>2,track:L>1 && turn(g,.5)})
    return [1.12,1.8]
  }},

// Does nothing and only takes hits. It has no first wave, so it never comes in a run.
dummy:{de:'Übungspuppe',en:'Practice Dummy',c:'#d9b98c',r:18,units:1,v:120,
  start(g, o) { o.home = {x:o.x,y:o.y} },
  think(g, o, dt) { if (dist(o,o.home)>2) g.walk(o,o.home,120*dt); return true }},

swarm:{from:4,de:'Schwärmer',en:'Swarmling',c:'#a9a2e8',count:6,spread:32,r:9,v:118,range:15,
  start(g, o) { o.slot = g.random()*TAU; o.t = 2 },
  think(g, o, dt, L, speed) {
    if (L>2 && g.foes.filter(x => x.id==='swarm').length<=2) o.rush = .2
    if (L<2) return
    o.t -= dt
    if (o.t<0) { if (o.t<-3) o.t = 2; return }
    o.slot += dt*.7*o.side
    g.walk(o,g.point(g.mark.x+Math.cos(o.slot)*125,g.mark.y+Math.sin(o.slot)*125),speed*1.1*dt)
    return true
  },
  act(g, o) { slam(g,o,20,.36,.34); return [.36,.75] }},

dasher:{from:6,de:'Renner',en:'Charger',c:'#ffc15e',units:1.5,range:385,
  act(g, o, L) {
    const run = () => charge(g,o,{done:w => { if (L>2) for (let i = 1; i<6; i++) g.pool({x:w.x+(w.tx-w.x)*i/5,y:w.y+(w.ty-w.y)*i/5,r:24,hit:.24,left:2.6,c:o.c}) }})
    run()
    if (L<2) return [.76,1.7]
    g.after(o,1,run)
    return [1.78,1.9]
  }},

frost:{from:7,de:'Frostling',en:'Frostling',c:'#9deeff',range:430,shy:190,
  act(g, o, L) {
    const ice = b => { if (L>1) g.pool({x:b.x,y:b.y,r:44,slow:.42,left:4,c:o.c}) }
    const bite = (_, b) => {
      g.slowHero(.35,1.6)
      ice(b)
      if (L>2 && (g.hero.frost += 2.4)>5) { g.hero.frost = 0; g.hero.stun = .7; g.spark(g.hero.x,g.hero.y,o.c,44,.7) }
    }
    for (let i = 0; i<2+(L>2); i++) g.after(o,i*.3,() => spray(g,o,{n:1,wait:.5,r:9,hit:.55,left:1.7,on:bite,over:(_, b) => ice(b)}))
    return [.9+.3*(L>2),1.8]
  }},

fuse:{from:8,de:'Zünder',en:'Fuse',c:'#ff8a4c',v:132,range:50,
  act(g, o, L) {
    slam(g,o,o.small ? 52 : 74,.7,o.small ? .8 : 1.3,{done:() => { g.vanish(o); if (L>2) this.hatch(g,o) }})
    return [1,1]
  },
  hatch(g, o) { if (!o.small) for (const s of [-1,1]) g.call('fuse',{x:o.x+s*20,y:o.y,helper:true,life:.35,born:.3,extra:{small:true,r:11}}) },
  die(g, o, L) {
    if (L>1 && !o.small) g.warn({x:o.x,y:o.y,tx:o.x,ty:o.y,r:76,end:.8,hit:1.1,c:o.c})
    if (L>2) this.hatch(g,o)
  }},

shield:{from:9,de:'Schildträger',en:'Shieldbearer',c:'#8fb4ff',units:2,range:88,v:74,
  meet:(g, o, n, kind) => { if (!shotLike(kind) || !front(g,o,1.1)) return n; o.clang = g.time; return n*.2 },
  think(g, o, dt, L) {
    if (!(o.busy>0)) face(g,o,dt,1.5)
    if (L>2) for (const x of g.foes) if (x!==o && dist(x,o)<120) x.cover = g.time
  },
  act(g, o, L) {
    o.face = angle(o,g.mark)
    g.warn({o,kind:'cone',a:o.face,r:112,wide:.7,end:.74,hit:.95,then:() => { if (L>1) push(g,o) }})
    return [.74,1.3]
  }},

miner:{from:11,de:'Minenleger',en:'Minelayer',c:'#45d15c',units:1.5,range:480,shy:210,most:3,
  act(g, o, L) {
    const a = angle(o,g.mark), p = g.point(g.mark.x,g.mark.y)
    if (L>1 && o.step++%2) { // these wait until you step on them
      for (let i = 0; i<5; i++) g.mine({...g.free(p.x+Math.cos(i/5*TAU+a)*(80+g.random()*60),p.y+Math.sin(i/5*TAU+a)*(80+g.random()*60)),chain:L>2,c:o.c})
      return [.5,2]
    }
    for (const s of [-1,0,1]) drop(g,o,{x:p.x+s*112*Math.sin(a),y:p.y-s*112*Math.cos(a)},57,1.03)
    return [1.03,1.8]
  }},

thief:{from:12,de:'Punktedieb',en:'Point Thief',c:'#ffd68a',units:1.2,v:150,max:1,
  start(g, o, L) { if (L>2 && !o.helper) g.call('thief',{helper:true,level:L}) },
  think(g, o, dt, L, speed) {
    if (o.step===0) {
      g.walk(o,g.hero,speed*dt)
      if (dist(o,g.hero)<o.r+g.body()+8 && !(g.hero.gone>0)) {
        const n = Math.min(g.purse,Math.round(60+g.wave*8+g.purse*.04))
        g.purse -= n
        o.loot = n*2
        o.step = 1
        g.word(g.hero.x,g.hero.y-g.hero.r*3-20,'−'+n,'#ffdc94',20,1)
        g.say('steal')
        // the way out that is the farthest from you
        o.goal = [[0,.5],[1,.5],[.5,0],[.5,1]].map(([x,y]) => ({x:x*g.width,y:y*g.height})).sort((p, q) => dist(q,g.hero)-dist(q,o)*.6-dist(p,g.hero)+dist(p,o)*.6)[0]
      }
    } else {
      g.walk(o,o.goal,speed*1.08*dt)
      if (L>1 && (o.beat -= dt)<=0) { o.beat = 1.1; g.pool({x:o.x,y:o.y,r:40,slow:.4,left:3,c:'#8d88b8'}) }
      if (dist(o,o.goal)<o.r+4) g.vanish(o)
    }
    return true
  }},

whirl:{from:13,de:'Wirbler',en:'Whirler',c:'#e6e9f7',units:1.5,r:19,v:135,
  start(g, o) { o.a = angle(o,g.hero)+(g.random()-.5); o.fast = 1 },
  think(g, o, dt, L, speed) {
    let turned = false
    o.x += Math.cos(o.a)*speed*o.fast*dt
    o.y += Math.sin(o.a)*speed*o.fast*dt
    if (o.x<o.r || o.x>g.width-o.r) { o.a = Math.PI-o.a; turned = true }
    if (o.y<o.r || o.y>g.height-o.r) { o.a = -o.a; turned = true }
    const k = g.inRock(o.x,o.y,o.r)
    if (k) { const n = angle(k,o); o.a = 2*n+Math.PI-o.a; Object.assign(o,ahead(k,n,k.r+o.r+1)); turned = true }
    Object.assign(o,g.point(o.x,o.y,o.r))
    if (turned) { // turns towards you with every bounce, but not into the rock it has just hit
      if (!k) o.a += wrap(angle(o,g.mark)-o.a)*.75
      if (L>1) o.fast = Math.min(1.9,o.fast*1.1)
      if (L>2) for (let i = 0; i<4; i++) g.fire({o,x:o.x,y:o.y,a:angle(o,g.mark)+(i-1.5)*.5,speed:fast(g)*.9,r:6,hit:.5,c:o.c})
    }
    if (dist(o,g.hero)<o.r+g.body()+3) g.hurt(.85,o)
    return true
  }},

cannon:{from:14,de:'Kanonier',en:'Cannoneer',c:'#c3b39a',units:1.5,range:640,shy:230,v:56,most:3,
  act(g, o, L) {
    const n = L>1 ? 3 : 1
    for (let i = 0; i<n; i++) g.after(o,i*.36,() => drop(g,o,L>1 ? soon(g,.45+.15*i) : g.point(g.mark.x,g.mark.y),62,1.1,1.1,{lob:true,done:w => {
      if (L>2) for (let k = 0; k<4; k++) g.fire({o,x:w.tx,y:w.ty,a:(k+.5)/4*TAU,speed:210,r:6,hit:.5,left:1.1,c:o.c})
    }}))
    return [1.1+(n-1)*.36,2]
  }},

healer:{from:16,de:'Heiler',en:'Healer',c:'#ff9fce',units:1.5,range:330,shy:260,v:72,max:2,
  act(g, o, L) {
    if (L>2 && !o.spent && g.fallen.length) { // once: brings a defeated one back
      const x = g.fallen.pop()
      o.spent = true
      g.call(x.id,{x:o.x+30,y:o.y,level:x.level,helper:true,life:.6})
      return [.6,2]
    }
    const weak = g.near(o,300,o).filter(x => x.hp<x.max*.95 && !x.boss).sort((a, b) => a.hp/a.max-b.hp/b.max).slice(0,L>1 ? 3 : 1)
    if (!weak.length) { spray(g,o,{n:3,step:.3,hit:.5}); return [.76,1.9] }
    for (const x of weak) {
      x.hp = Math.min(x.max,x.hp+x.max*.25)
      g.fx.push({kind:'link',x:o.x,y:o.y,tx:x.x,ty:x.y,c:o.c,end:.4,left:.4})
      g.word(x.x,x.y-x.r-14,'+','#ff9fce',22)
    }
    return [.5,2.3]
  }},

splitter:{from:17,de:'Spalter',en:'Splitter',c:'#8fd66a',units:1.4,range:210,v:80,
  think(g, o, dt, L) { if (o.small && L>2 && o.age>6) { o.small = false; o.grown = true; o.r = 17; o.units = 1.4; o.max *= 2.6; o.hp = o.max; g.spark(o.x,o.y,o.c,50,.4) } },
  act(g, o) { hop(g,o,o.small ? 40 : 56,.9,o.small ? .6 : .95); return [.9,1.3] },
  die(g, o, L) {
    if (!o.small && !o.grown) for (let i = 0, n = L>1 ? 3 : 2; i<n; i++) g.call('splitter',{x:o.x+Math.cos(i/n*TAU)*22,y:o.y+Math.sin(i/n*TAU)*22,level:L,life:.32,born:.25,extra:{small:true,r:11,units:.25}})
  }},

boomer:{from:18,de:'Bumerangwerfer',en:'Boomeranger',c:'#e79a5b',units:1.2,range:390,shy:140,
  meet:(g, o, n) => o.spin>0 ? n*.4 : n,
  think(g, o, dt) { o.spin = Math.max(0,(o.spin || 0)-dt) },
  act(g, o, L) {
    for (const s of L>1 ? [-1,1] : [0]) spray(g,o,{n:1,a:angle(o,g.mark)+s*.42,wait:.62,speed:370,r:12,hit:.85,back:.85,left:3.4,curve:-s*.95,pass:true,stays:true,look:'boomerang'})
    if (L>2) g.after(o,2.4,() => { o.spin = 2.2 }) // back in hand it circles around its owner
    return [.62,2.4]
  }},

poison:{from:19,de:'Giftläufer',en:'Venom Snail',c:'#b7e34d',units:1.4,v:64,
  think(g, o, dt, L, speed) {
    if (!o.goal || dist(o,o.goal)<14) { const a = g.random()*TAU, d = 50+g.random()*150; o.goal = g.free(g.mark.x+Math.cos(a)*d,g.mark.y+Math.sin(a)*d,o.r) }
    g.walk(o,o.goal,speed*dt)
    if ((o.beat -= dt)<=0) { o.beat = .34; g.pool({x:o.x,y:o.y,r:21,hit:.22,left:L>1 ? 8 : 4.2,c:o.c}) }
    return true
  },
  die(g, o, L) { if (L>2) g.pool({x:o.x,y:o.y,r:88,hit:.3,left:5,c:o.c}) }},

grabber:{from:21,de:'Greifer',en:'Grappler',c:'#ff7c63',units:1.6,range:400,
  act(g, o, L) {
    const hook = () => g.warn({o,kind:'line',a:angle(o,g.mark),r:13,length:440,end:.72,hit:.5,edge:L>1,look:'hook',then:() => {
      g.hero.pull = {o,speed:640,left:.7,stop:o.r+30}
      g.goal = null
      g.after(o,.2,() => slam(g,o,66,.5,1))
    }})
    const k = L>2 && g.rocks.filter(k => dist(k,g.mark)<330 && dist(k,o)>90).sort((a, b) => dist(a,g.mark)-dist(b,g.mark))[0]
    if (!k) { hook(); return [1.4,1.8] }
    const a = angle(k,g.mark)+1.5*o.side // swings around a rock first
    o.dash = {...ahead(k,a,k.r+o.r+4),speed:520,left:.8}
    g.after(o,.6,hook)
    return [2,1.8]
  }},

drummer:{from:22,de:'Trommler',en:'Drummer',c:'#ff9d76',units:1.6,range:340,shy:120,v:60,
  act(g, o, L) {
    const beat = () => slam(g,o,38,.6,.8,{done:() => { g.ring({o,x:o.x,y:o.y,to:460,speed:165,hit:.85,gap:angle(o,g.mark)+(g.random()-.5)*1.7,wide:1.15,back:L>2}); g.say('drum') }})
    beat()
    if (L<2) return [.7,2.3]
    g.after(o,.8,beat)
    return [1.5,2.5]
  }},

seeker:{from:23,de:'Sucher',en:'Seeker',c:'#f2b45c',units:1.4,range:460,shy:220,
  think(g, o, dt, L) {
    if (L<3) return
    const own = g.shots.filter(b => b.o===o && b.turn && b.time>.6) // two of its balls become a large one
    for (let i = 0; i<own.length; i++) for (let j = i+1; j<own.length; j++) if (own[i].left>0 && own[j].left>0 && dist(own[i],own[j])<26) {
      own[j].left = 0
      Object.assign(own[i],{r:Math.min(24,own[i].r*1.45),hit:Math.min(2,own[i].hit*1.6),left:own[i].left+1})
    }
  },
  act(g, o, L) { spray(g,o,{n:L>1 ? 3 : 1,step:.6,wait:.7,speed:128,turn:1.7,r:11,hit:.85,left:6,look:'orb'}); return [.7,L>1 ? 3 : 2.4] }},

twins:{from:24,de:'Zwillinge',en:'Twins',c:'#ff9ae1',count:2,spread:46,units:2.2,r:15,v:92,range:240,
  think(g, o, dt, L, speed) {
    const m = o.mate
    if (!m || m.hp<=0) { o.laser = 0; if (L>2) o.rush = 1; return }
    o.lead ??= !m.lead
    if (!o.lead) return true
    o.t += dt
    o.a = (o.a ?? angle(o,m))+(L>1 ? .8*o.side*dt : 0)
    const k = o.t%3.6, c = {x:(o.x+m.x)/2,y:(o.y+m.y)/2}, to = ahead(c,angle(c,g.mark),k<1.5 ? Math.min(dist(c,g.mark),40) : 0)
    g.walk(o,g.point(to.x-Math.cos(o.a)*118,to.y-Math.sin(o.a)*118,o.r),speed*dt)
    g.walk(m,g.point(to.x+Math.cos(o.a)*118,to.y+Math.sin(o.a)*118,o.r),speed*dt)
    o.laser = k<1.5 ? 0 : k<2.2 ? 1 : 2
    if (o.laser===2 && near(o,m,g.hero,6+g.body())) g.hurt(.85,o,{how:'line'})
    return true
  },
  act(g, o) { hop(g,o,60,.85,.9); return [.85,1.3] }},

digger:{from:26,de:'Gräber',en:'Burrower',c:'#c99a6b',units:1.5,v:90,
  start(g, o) { o.t = 1 },
  think(g, o, dt, L, speed) {
    o.t -= dt
    if (o.step===0) {
      if (o.t<=0) { o.step = 1; o.t = 1.1; o.gone = 99; o.stabs = L>2 ? 3 : 1; g.spark(o.x,o.y,o.c,40,.3) }
    } else if (o.step===1) {
      g.walk(o,g.mark,speed*2.2*dt)
      if (o.t<=0) {
        o.step = 2
        Object.assign(o,g.free(g.mark.x,g.mark.y,o.r))
        slam(g,o,54,.92,1.1,{done:() => {
          if (L>1) g.pool({x:o.x,y:o.y,r:44,slow:.45,left:4,c:'#8a6a4c'})
          if (--o.stabs>0) { o.step = 1; o.t = .15 } else { o.step = 0; o.t = 1.9; o.gone = 0 }
        }})
      }
    }
    return true
  }},

sniper:{from:27,de:'Scharfschütze',en:'Marksman',c:'#e5566d',units:1.3,range:2000,shy:300,most:3,
  act(g, o, L) {
    g.warn({o,kind:'line',a:angle(o,g.mark),r:8,end:1.9,hit:1.8,pass:L>2,look:'aim',track:turn(g,1.7,.45),done:() => {
      g.say('snipe')
      if (L>1) { const a = g.random()*TAU; o.dash = {...g.free(g.mark.x+Math.cos(a)*380,g.mark.y+Math.sin(a)*300,o.r),speed:430,left:1.2} }
    }})
    return [1.9,1.7]
  }},

crystal:{from:28,de:'Kristall',en:'Crystal',c:'#8fd0ff',units:2,inside:true,still:true,max:2,
  start(g, o) { o.a = g.random()*TAU; o.t = 1 },
  think(g, o, dt, L) {
    const n = L>2 ? 6 : 4
    if ((o.t -= dt)<=0) { o.step = (o.step+1)%3; o.t = [1.6,.95*g.quick,2.8][o.step]; if (o.step===0 && L>1) o.side *= -1 }
    o.omega = o.step===2 ? .42*o.side : 0
    o.a += dt*o.omega
    if (o.step) burnLines(g,o,Array.from({length:n},(_, i) => g.ray(o.x,o.y,o.a+i/n*TAU,L>1 ? 290 : 235)),o.step===2,.85)
    else o.beams = null
    return true
  }},

beetle:{from:29,de:'Panzerkäfer',en:'Armoured Beetle',c:'#8391c9',units:2.2,r:20,range:300,v:62,
  meet(g, o, n, kind) {
    if (!shotLike(kind)) return n
    if (o.rolled>g.time) { o.clang = g.time; g.fire({o,x:o.x,y:o.y,a:angle(o,g.hero),speed:fast(g),r:6,hit:.4,c:o.c}); return 0 }
    if (front(g,o,1.25)) { o.clang = g.time; return n*.12 }
    return n*1.25
  },
  think(g, o, dt, L, speed) {
    if (o.busy>0) return
    face(g,o,dt,1.05)
    if (L<2 && dist(o,g.mark)>125) { g.walk(o,g.mark,speed*dt); return true } // its first blow is short
  },
  act(g, o, L) {
    if (L<2) { g.warn({o,kind:'cone',a:o.face,r:150,wide:.42,end:.78,hit:1}); return [1.5,1.4] }
    if (L>2) o.rolled = g.time+1.1*g.quick
    charge(g,o,{r:27,length:520,end:1,hit:1.2,done:w => { o.face = w.a }})
    return [1.9,1.7]
  }},

summoner:{from:31,de:'Beschwörer',en:'Summoner',c:'#b78bff',units:2,range:430,shy:300,v:60,max:2,
  act(g, o, L) {
    const own = g.foes.filter(x => x.id==='imp' && x.hp>0)
    if (L>2 && own.length>1 && o.hp<o.max*.6) { // gives one up to heal itself
      const x = own[0]
      g.fx.push({kind:'link',x:x.x,y:x.y,tx:o.x,ty:o.y,c:o.c,end:.4,left:.4})
      g.vanish(x)
      o.hp = Math.min(o.max,o.hp+o.max*.3)
      return [.6,2.4]
    }
    if (own.length<6) for (const s of [-1,1]) g.call('imp',{x:o.x+s*34,y:o.y+10,level:L>1 ? 2 : 1,helper:true})
    else spray(g,o,{n:3})
    return [.8,3.8]
  }},
imp:{de:'Helfer',en:'Imp',c:'#d9b8ff',r:10,v:112,life:.42,range:16,
  think(g, o, dt, L, speed) {
    if (L<2) return
    if (dist(o,g.mark)>230) g.walk(o,g.mark,speed*dt)
    else if ((o.beat -= dt)<=0) { o.beat = 2.4; spray(g,o,{n:1,wait:.5,r:5,hit:.4}) }
    return true
  },
  act(g, o) { slam(g,o,22,.4,.42); return [.4,.9] }},

ghost:{from:32,de:'Phasengeist',en:'Phase Ghost',c:'#978aff',units:1.4,range:420,v:82,
  meet(g, o, n, kind) {
    if (kind!=='q' || o.level<3 || o.decoy || g.time<(o.dodged || 0)) return n
    o.dodged = g.time+5
    g.spark(o.x,o.y,o.c,30,.3)
    Object.assign(o,g.free(o.x+Math.cos(angle(g.hero,o)+1.57*o.side)*95,o.y+Math.sin(angle(g.hero,o)+1.57*o.side)*95,o.r))
    return 0
  },
  think(g, o) { if (o.decoy) { if (o.age>5) g.vanish(o); return true } },
  act(g, o, L) {
    if (L>1) g.call('ghost',{x:o.x,y:o.y,helper:true,life:.12,born:0,extra:{decoy:true,worth:0}})
    o.gone = 1
    g.spark(o.x,o.y,o.c,34,.3)
    g.after(o,.82,() => { // comes out behind you
      const a = Math.hypot(g.hero.vx,g.hero.vy)>20 ? Math.atan2(g.hero.vy,g.hero.vx)+Math.PI : g.random()*TAU
      Object.assign(o,g.free(g.mark.x+Math.cos(a)*52,g.mark.y+Math.sin(a)*52,o.r))
      o.gone = 0
      slam(g,o,64,.64,1.05)
    })
    return [1.6,1.7]
  }},

hound:{from:34,de:'Hetzer',en:'Hound',c:'#d98a8a',count:3,spread:34,units:1.8,r:13,v:112,range:270,
  start(g, o) { o.cd = .5+.4*(g.foes.filter(x => x.id==='hound').length%3) }, // one after the other
  act(g, o, L) {
    charge(g,o,{r:17,length:310,end:.63,hit:.75,a:angle(o,L>1 ? soon(g,.36) : g.mark),then:() => { if (L>2) for (const x of g.foes) if (x.id==='hound') x.rush = 3 }})
    return [.6,1.6]
  }},

weaver:{from:36,de:'Weber',en:'Weaver',c:'#d4c8e8',units:1.5,range:460,shy:240,most:3,
  act(g, o, L) {
    const p = soon(g,.45)
    for (const q of L>2 ? [0,1,2].map(i => ahead(p,i/3*TAU,70)) : [p]) drop(g,o,q,58,.86,.15,{lob:true,
      then:() => { if (L>1 && Math.hypot(g.hero.x-q.x,g.hero.y-q.y)<30) g.hero.stun = .7 },
      done:() => g.pool({x:q.x,y:q.y,r:58,slow:.5,left:5,c:o.c,look:'web'})})
    g.after(o,.9,() => spray(g,o,{n:3,step:.1,wait:.45,speed:fast(g)*1.25,r:5,hit:.5}))
    return [1.4,1.9]
  }},

crow:{from:38,de:'Krähe',en:'Crow',c:'#a79fd0',units:1.4,fly:true,r:16,v:265,
  start(g, o) { o.t = .8 },
  think(g, o, dt, L, speed) {
    if (o.step===0) {
      if ((o.t -= dt)>0) return true
      const p = soon(g,.4), n = L>1 ? 6 : 4
      o.goal = edge(g,o,angle(o,p),o.r)
      o.step = 1
      o.gap = o.goal.d/speed/n
      o.t = dist(o,p)/speed%o.gap // one of them always falls where you are
      return true
    }
    g.walk(o,o.goal,speed*dt)
    if ((o.t -= dt)<=0) { o.t = o.gap; g.warn({x:o.x,y:o.y,tx:o.x,ty:o.y,r:44,end:.9,hit:.9,c:o.c}) }
    if (dist(o,o.goal)<5) { o.step = 0; o.again = !o.again; o.t = L>2 && o.again ? .15 : 1.5 }
    return true
  }},

warden:{from:41,de:'Wächter',en:'Warden',c:'#74976a',units:2.2,range:300,shy:230,v:58,max:1,
  think(g, o, dt, L) {
    o.links = g.near(o,300,o).filter(x => x.id!=='warden').sort((a, b) => b.max-a.max).slice(0,L>2 ? 9 : L>1 ? 3 : 1)
    for (const x of o.links) x.cover = g.time
  },
  act(g, o) { spray(g,o,{n:3,step:.16,hit:.55}); return [.76,2.2] }},

storm:{from:44,de:'Gewitterling',en:'Stormling',c:'#fff06b',units:1.6,range:520,shy:180,most:2,
  act(g, o, L) {
    const a = angle(o,g.mark)
    for (const k of L>1 ? [-.24,.24] : [0]) for (let i = 1; i<=5; i++) { // one strike after the other
      const p = ahead(o,a+k,20+i*86)
      if (p.x<0 || p.y<0 || p.x>g.width || p.y>g.height) break
      drop(g,o,p,42,.62+i*.13,.9,{look:'bolt',done:() => { if (L>2 && i%2===0) g.pool({x:p.x,y:p.y,r:42,hit:.26,left:2.6,c:o.c}) }})
    }
    return [1.3,2]
  }},

tower:{from:51,de:'Turm',en:'Turret',c:'#9fb0d8',units:2.4,inside:true,still:true,r:20,max:2,
  start(g, o) { o.t = 1 },
  think(g, o, dt, L) {
    const arms = L>1 ? 2 : 1
    if ((o.t -= dt)<=0) {
      o.step = (o.step+1)%3
      o.t = [1.9,.7*g.quick,3.4][o.step]
      if (o.step===1) { o.a = angle(o,g.mark)-1.2*o.side; g.warn({o,kind:'fan',a:o.a,n:arms,step:Math.PI,r:120,end:.7,hit:0}) } // turns towards you
    }
    if (o.step===2 && (o.beat -= dt)<=0) {
      o.beat = .125
      o.a += .24*o.side*(L>2 && o.t<1.7 ? -1 : 1)
      for (let i = 0; i<arms; i++) g.fire({o,x:o.x,y:o.y,a:o.a+i*Math.PI,speed:165,r:6,hit:.5,left:6,c:o.c})
    }
    return true
  }},

clocker:{from:54,de:'Taktdieb',en:'Time Thief',c:'#e7c36a',units:1.6,range:420,shy:200,
  act(g, o, L) {
    const late = s => () => { for (const k of ['q','d',...g.tools(true)]) g.hero.cd[k] += s; g.word(g.hero.x,g.hero.y-g.hero.r*3-20,'+'+s+' s','#e7c36a',18,1) }
    if (L>2 && o.step++%2) { drop(g,o,soon(g,.4),88,1.25,.4,{then:late(3)}); return [1.25,1.9] }
    spray(g,o,{n:L>1 ? 3 : 1,step:.2,r:10,hit:.6,on:late(1.5),look:'orb'})
    return [.76,1.7]
  }},

giant:{from:57,de:'Koloss',en:'Colossus',c:'#c79a86',units:4,life:4.6,r:31,range:165,v:46,max:2,
  act(g, o, L) {
    g.warn({o,kind:'cone',a:angle(o,g.mark),r:225,wide:.62,end:1.12,hit:1.6,done:() => { if (L>1) g.ring({o,x:o.x,y:o.y,to:330,speed:190,hit:.8}) }})
    if (L>2) for (let i = 0; i<4; i++) { const a = g.random()*TAU; drop(g,o,g.point(g.mark.x+Math.cos(a)*110,g.mark.y+Math.sin(a)*110),46,1+i*.18,1) }
    return [L>2 ? 1.7 : 1.2,1.6]
  }},

juggler:{from:61,de:'Gaukler',en:'Trickster',c:'#ff7ad9',units:2,range:380,shy:120,
  act(g, o, L) { // never the same trick twice in a row
    const trick = () => {
      o.trick = g.pick(['jumper','fan','beam','dasher','miner','cannon','storm','drummer','boomer'].filter(id => id!==o.trick))
      o.c = kinds[o.trick].c
      return kinds[o.trick].act(g,o,L>2 ? 3 : 1)
    }
    const [busy,rest] = trick()
    if (L<2) return [busy,rest]
    g.after(o,busy+.15,trick)
    return [busy+1.3,rest]
  }},

// --- Bosses -----------------------------------------------------------------------------------------

nova:{boss:true,de:'Nova',en:'Nova',title:['Der sterbende Stern','The Dying Star'],grudge:['Der Stern, der dich verbrannte','The Star That Burned You'],c:'#ff88bc',r:34,range:330,v:70,
  think(g, o, dt) { // with half of its life left it pulls you in, like a star
    if (o.hp>o.max*.5) return
    o.t = (o.t+dt)%9
    o.pulls = o.t>6.4
    if (!o.pulls || dist(o,g.hero)<70 || g.hero.gone>0) return
    const a = angle(g.hero,o)
    g.hero.x += Math.cos(a)*60*dt
    g.hero.y += Math.sin(a)*60*dt
  },
  act(g, o, L) {
    const k = o.step++%4, a = angle(o,g.mark), n = 12+2*L
    if (k===0) { hop(g,o,94,1.16,1.1); return [1.16,.5] }
    if (k===2) { for (const s of L>1 ? [-.45,0,.45] : [0]) g.warn({o,kind:'line',a:a+s,r:L>1 ? 27 : 42,end:1.12,hit:1.2}); return [1.12,.5] }
    circle(g,o,n,{a})
    if (L>1) circle(g,o,n,{a:a+Math.PI/n,wait:1.14})
    return [L>1 ? 1.14 : .76,.5]
  },
  rage(g, o, L) { // a supernova runs over the whole field
    slam(g,o,150,1.4,1.3,{done:() => { for (let i = 0; i<L; i++) g.after(o,i*.75,() => { g.ring({o,x:o.x,y:o.y,r:60,to:620,speed:205,hit:.9,gap:angle(o,g.mark)+(g.random()-.5)*1.8,wide:1.15}); g.say('drum') }) }})
    return [1.5+.6*L,.7]
  }},

crown:{boss:true,de:'Krone',en:'Crown',title:['Macht ohne Reich','Power Without a Realm'],grudge:['Die Macht, vor der du knietest','The Power You Knelt To'],c:'#ffd68a',r:34,range:360,v:70,
  act(g, o, L) {
    const k = o.step++%5, a = angle(o,g.mark), p = g.point(g.mark.x,g.mark.y)
    if (k===0) { for (let i = -L; i<=L; i++) drop(g,o,{x:p.x+i*118*Math.sin(a),y:p.y-i*118*Math.cos(a)},66,1.03,1.1); return [1.03,.5] }
    if (k===1) {
      const run = () => charge(g,o,{r:37,length:480,hit:1.2})
      run()
      if (L>1) g.after(o,1,run)
      return [L>1 ? 1.85 : .85,.55]
    }
    if (k===2) { g.warn({o,kind:'line',a,r:42,end:1.12,hit:1.2,track:L>1 && turn(g,.4)}); return [1.12,.5] }
    if (k===3) { circle(g,o,12); return [.76,.5] }
    // its spikes come off and hunt you
    for (let i = 0; i<2+L; i++) g.after(o,i*.36,() => { g.fire({o,x:o.x,y:o.y-26,a:-Math.PI/2+(i-1)*.7,speed:158,turn:2.3,r:11,hit:.8,left:5.5,c:o.c,look:'spike'}); g.say('foe') })
    return [.4+.36*(2+L),.9]
  },
  rage(g, o, L) { // the crown comes down around you. One side stays open, and the middle falls last.
    const p = soon(g,.2), a = g.random()*TAU, n = 8
    for (let i = 0; i<n-2; i++) drop(g,o,g.point(p.x+Math.cos(a+i/n*TAU)*106,p.y+Math.sin(a+i/n*TAU)*106),46,.72+i*.1,.95,{lob:true})
    drop(g,o,p,86,1.6-.12*L,1.2)
    return [1.6,.6]
  }},

brood:{boss:true,de:'Brutmutter',en:'Broodmother',title:['Mutter der Tausend','Mother of Thousands'],grudge:['Ihre Kinder kennen deinen Geruch','Her Brood Knows Your Scent'],c:'#c4e06a',r:36,range:300,v:62,
  act(g, o, L) {
    const k = o.step++%4
    if (k===0) { // destroy the eggs before they hatch
      for (let i = 0; i<2+L; i++) g.call('egg',{...g.free(60+g.random()*(g.width-120),60+g.random()*(g.height-120),16),helper:true,born:.4})
      return [.7,.9]
    }
    if (k===1) { spray(g,o,{n:5+2*L,step:.2}); return [.76,.6] }
    if (k===2) { hop(g,o,92,1.16,1.1); return [1.16,.6] }
    for (let i = 0; i<2+L; i++) { const p = i ? ahead(g.mark,g.random()*TAU,120) : soon(g,.4); drop(g,o,g.point(p.x,p.y),58,.95+i*.12,.8,{lob:true,done:w => g.pool({x:w.tx,y:w.ty,r:58,hit:.2,slow:.3,left:5,c:o.c})}) }
    return [1.2,.7]
  },
  rage(g, o, L) { // jumps again and again, and every time some of her young ones fall off
    const jump = () => hop(g,o,82,.95,1,{done:w => { for (let i = 0; i<L; i++) if (g.foes.length<26) g.call('swarm',{x:w.tx+(i ? -26 : 26),y:w.ty,helper:true,born:.4}) }})
    jump()
    for (let i = 1; i<=L; i++) g.after(o,i*1.08,jump)
    return [1+1.08*L,.9]
  }},
egg:{de:'Ei',en:'Egg',c:'#fff0b8',r:13,life:.8,still:true,
  think(g, o) {
    if (o.age>5.5) { g.vanish(o); for (let i = 0; i<3; i++) g.call('swarm',{x:o.x+Math.cos(i*2.1)*14,y:o.y+Math.sin(i*2.1)*14,helper:true,born:.25}) }
    return true
  }},

clock:{boss:true,de:'Uhrwerk',en:'Clockwork',title:['Die letzte Stunde','The Final Hour'],grudge:['Deine Zeit war abgelaufen','Your Time Had Run Out'],c:'#e8ad4a',r:38,still:true,
  start(g, o, L) {
    const a = angle({x:g.width/2,y:g.height/2},g.hero)
    Object.assign(o,{x:g.width/2,y:g.height/2,t:1.4,spin:1,turns:0,hands:[a+2.2,a+3.9,a+.9].slice(0,1+L)})
  },
  think(g, o, dt, L) {
    const long = Math.hypot(g.width,g.height)/2
    if ((o.t -= dt)<=0) { // rest, show the hands, turn them
      if (o.step===2) { o.spin *= -1; o.step = ++o.turns%2 ? 1 : 0; o.t = o.step ? .9 : 1.7 }
      else { o.step++; o.t = o.step===1 ? 1 : 6.5 }
    }
    // Second half: one more hand, and all of them turn back on the way
    if (o.phase && !o.step && o.hands.length<2+L) o.hands.push(o.hands[0]+Math.PI)
    if (o.phase && o.step===2 && !o.back && o.t<3.1) { o.back = true; o.spin *= -1; g.say('drum') }
    if (o.step!==2) o.back = false
    const pace = [.5,.3,.5,.3].map(k => k*o.spin)
    if (o.step===2) o.hands = o.hands.map((a, i) => a+dt*pace[i])
    if (o.step) burnLines(g,o,o.hands.map((a, i) => ({...g.ray(o.x,o.y,a,long*(i===1 ? .6 : 1),true),omega:o.step===2 ? pace[i] : 0})),o.step===2,.95,9)
    else o.beams = null
    if ((o.beat -= dt)<=0) {
      o.beat = 2.7-.4*L
      if (o.count = !o.count) circle(g,o,12,{speed:150,hit:.6})
      else for (let i = 0; i<1+L; i++) drop(g,o,i ? ahead(soon(g,.4),i*2.4,105) : soon(g,.4),54,1+i*.15)
    }
    return true
  }},

drake:{boss:true,de:'Sturmdrache',en:'Storm Drake',title:['Flügel aus Gewitter','Wings of Thunder'],grudge:['Der Donner nach deinem Fall','The Thunder After Your Fall'],c:'#6fb6ff',r:36,fly:true,range:230,v:88,
  start(g, o) { o.t = 5 },
  meet:(g, o, n) => o.high ? n*.3 : n,
  think(g, o, dt, L) {
    if (!o.high) { // on the ground
      if ((o.t -= dt)<=0 && !(o.busy>0)) { o.high = true; o.lanes = 2+L+(o.phase ? 1 : 0); o.goal = null }
      else return
    }
    if (o.wait>0) { o.wait -= dt; return true }
    if (!o.goal) {
      if (!o.lanes) { // comes down on you
        o.high = false
        o.t = 7
        hop(g,o,100,1.24,1.2)
        o.busy = 1.24
        o.cd = 1.9
        return true
      }
      o.lanes--
      const a = angle(o,g.mark)
      o.goal = edge(g,o,a,o.r)
      o.drop = 40
      o.wait = .55*g.quick
      g.warn({o,kind:'fan',a,n:1,step:0,r:Math.min(520,o.goal.d),end:.55,hit:0})
      return true
    }
    const a = angle(o,o.goal), s = 540*dt
    g.walk(o,o.goal,s)
    if ((o.drop -= s)<=0) {
      o.drop = 86
      for (const k of L>1 ? [-100,0,100] : [0]) { const p = ahead(o,a+Math.PI/2,k); if (p.x>0 && p.y>0 && p.x<g.width && p.y<g.height) drop(g,o,p,44,.78,.95,{look:'bolt'}) }
    }
    if (dist(o,o.goal)<8) o.goal = null
    return true
  },
  act(g, o, L) {
    if (o.step++%2) { spray(g,o,{n:5+2*L,step:.21}); return [.76,.6] }
    g.warn({o,kind:'cone',a:angle(o,g.mark),r:275,wide:.42,end:1.15,hit:1.25})
    return [1.15,.7]
  },
  rage(g, o, L) { // two arms of lightning turn away from it
    const a = angle(o,g.mark)
    for (let i = 0; i<13; i++) for (let j = 0; j<1+L; j++) {
      const p = ahead(o,a+j/(1+L)*TAU+i*.36,58+i*23)
      if (p.x>0 && p.y>0 && p.x<g.width && p.y<g.height) drop(g,o,p,37,.62+i*.1,.9,{look:'bolt'})
    }
    return [2,.7]
  }},

winter:{boss:true,de:'Winterkönigin',en:'Winter Queen',title:['Der endlose Frost','The Endless Frost'],grudge:['Dein Grab aus Eis','Your Grave of Ice'],c:'#a8e6ff',r:34,range:360,shy:150,v:66,
  act(g, o, L) {
    const k = o.step++%4, cold = () => g.slowHero(.35,1.6)
    if (k===0) { // a ring of ice closes in on you. There is one way out.
      const p = {x:g.mark.x,y:g.mark.y}, a = g.random()*TAU
      for (let i = 0; i<L; i++) g.after(o,i*1.2,() => { g.ring({o,...p,r:400,home:true,speed:135,hit:.85,gap:a+i*1.6,wide:1.25}); g.say('drum') })
      return [1.4+L*.8,.6]
    }
    if (k===1) { for (let i = 0; i<5+2*L; i++) g.after(o,i*.24,() => drop(g,o,soon(g,.35),46,.9,.7,{lob:true})); return [1.5+.4*L,.6] }
    if (k===2) { spray(g,o,{n:7+2*L,step:.17,r:8,hit:.6,on:cold}); return [.76,.6] }
    const a = g.random()*Math.PI // icy spikes in a star through your place
    for (let i = 0; i<2+L; i++) { const b = a+i/(2+L)*Math.PI, q = edge(g,g.mark,b+Math.PI); g.warn({o,kind:'line',x:q.x,y:q.y,a:b,r:19,end:1.15,hit:1,pass:true}) }
    return [1.15,.6]
  },
  rage(g, o, L) { // spears of ice run over the field, away from the side where you are
    const n = Math.min(6+L,Math.floor(g.width/104)), wide = g.width/n, left = g.mark.x<g.width/2
    for (let i = 0; i<n; i++) { const x = (i+.5)*wide; g.warn({o,kind:'line',x:left ? x : g.width-x,y:0,a:Math.PI/2,length:g.height,r:wide*.34,end:.85+i*.2,hit:1,pass:true}) }
    return [.9+n*.2,.6]
  }},

puppeteer:{boss:true,de:'Puppenspieler',en:'Puppeteer',title:['Hand an allen Fäden','A Hand on Every String'],grudge:['Hält noch einen Faden an dir','Still Holds One of Your Strings'],c:'#d58cff',r:34,range:420,shy:220,v:60,life:.8,
  start(g, o, L) { this.dolls(g,o,L) },
  dolls(g, o, L) {
    o.links = Array.from({length:2+L},(_, i) => g.call('doll',{...g.free(o.x+Math.cos(i*2.1)*120,o.y+Math.sin(i*2.1)*90,17),helper:true,life:.055*o.max/g.unit,level:L,born:.6,extra:{role:i%3}}))
  },
  meet:(g, o, n) => o.links.some(x => x.hp>0) ? n*.2 : n*1.5,
  think(g, o, dt, L) { // without his dolls he is helpless for a while
    if (o.links.some(x => x.hp>0)) return
    if (!o.down) { o.down = 5; o.busy = 0; g.warns = g.warns.filter(w => w.o!==o); g.spark(o.x,o.y,o.c,120,.5) }
    if ((o.down -= dt)>0) return true
    o.down = 0
    this.dolls(g,o,L)
  },
  act(g, o, L) {
    if (o.step++%2) { circle(g,o,10+2*L,{hit:.6}); return [.76,1.4] }
    for (let i = 0; i<2+L; i++) { const x = g.mark.x+(i-(1+L)/2)*96; if (x>0 && x<g.width) g.warn({o,kind:'line',x,y:0,a:Math.PI/2,length:g.height,r:17,end:.95+i*.12,hit:.9,pass:true}) }
    return [1.4,1.3]
  },
  rage(g, o, L) { // a net of strings. The second one closes the gaps of the first.
    const p = {x:g.mark.x,y:g.mark.y}, side = 112
    const net = by => { for (let i = -2; i<=2; i++) {
      const x = p.x+i*side+by, y = p.y+i*side+by
      if (x>0 && x<g.width) g.warn({o,kind:'line',x,y:0,a:Math.PI/2,length:g.height,r:14,end:.95,hit:.85,pass:true})
      if (y>0 && y<g.height) g.warn({o,kind:'line',x:0,y,a:0,length:g.width,r:14,end:.95,hit:.85,pass:true})
    } }
    net(0)
    g.after(o,.8,() => net(side/2))
    if (L>1) g.after(o,1.6,() => net(0))
    return [1+.8*L,1.1]
  }},
doll:{de:'Puppe',en:'Doll',c:'#f0c9ff',range:300,v:84,
  act(g, o) {
    if (o.role===0) { charge(g,o,{r:19,length:330,end:.8,hit:.85}); return [.85,1.9] }
    if (o.role===1) { hop(g,o,62,.95,.85); return [.95,1.9] }
    spray(g,o,{n:3,step:.22,hit:.55})
    return [.76,1.9]
  }},

kraken:{boss:true,de:'Krake',en:'Kraken',title:['Schrecken der Tiefe','Terror of the Deep'],grudge:['Zog dich schon einmal hinab','Dragged You Under Once Before'],c:'#ff8f7a',r:38,range:380,v:50,
  act(g, o, L) {
    const k = o.step++%4
    if (k===0) { // its arms come from the edge
      for (let i = 0; i<2+L; i++) {
        const a = g.random()*TAU, q = edge(g,g.mark,a), p = i ? ahead(g.mark,a+1.6,(i%2 ? 1 : -1)*52*i) : g.mark
        g.warn({o,kind:'line',x:q.x,y:q.y,a:angle(q,p),length:q.d+190,r:25,end:.95+i*.2,hit:1.1,pass:true,look:'arm'})
      }
      return [1.1+.2*L,.6]
    }
    if (k===1) { // dives and comes up below you
      o.gone = 1.1
      g.spark(o.x,o.y,o.c,70,.4)
      g.after(o,1,() => { Object.assign(o,g.free(g.mark.x,g.mark.y,o.r)); o.gone = 1.15*g.quick; drop(g,o,o,94,1.15,1.2) })
      return [2.3,.6]
    }
    if (k===2) { for (let i = 0; i<3+L; i++) { const p = i ? ahead(g.mark,g.random()*TAU,130) : soon(g,.4); drop(g,o,g.point(p.x,p.y),56,.9+i*.1,.6,{lob:true,done:w => g.pool({x:w.tx,y:w.ty,r:58,slow:.45,hit:.12,left:5,c:'#6a5aa8'})}) } return [1.3,.6] }
    for (const s of L>1 ? [-1,1] : [o.side]) circle(g,o,9+2*L,{curve:s*.55,left:4})
    o.side *= -1
    return [.76,.7]
  },
  rage(g, o, L) { // four arms lock you in, then it reaches for the middle
    const p = {x:g.mark.x,y:g.mark.y}, a = g.random()*TAU/4
    for (let i = 0; i<4; i++) { const b = a+i*TAU/4, q = ahead(p,b+TAU/4,74), s = edge(g,g.point(q.x,q.y,2),b+Math.PI); g.warn({o,kind:'line',x:s.x,y:s.y,a:b,r:21,end:1+i*.1,hit:1.1,pass:true,look:'arm'}) }
    drop(g,o,p,50,2.1-.15*L,1.2)
    return [2.1,.6]
  }},

stone:{boss:true,de:'Steinriese',en:'Stone Giant',title:['Der wandelnde Berg','The Walking Mountain'],grudge:['Der Berg, der dich begrub','The Mountain That Buried You'],c:'#d8b48a',r:38,range:300,v:46,
  act(g, o, L) {
    const k = g.rocks.length<2 ? 3 : o.step++%4
    if (k===0) { // only a rock protects you from this look
      g.warn({o,kind:'gaze',end:2.4,hit:1.4})
      g.hint = {de:'Hinter einen Felsen!',en:'Get behind a rock!',to:g.time+2.4*g.quick}
      g.say('charge')
      return [2.4,.8]
    }
    if (k===1) { spray(g,o,{n:2+L,step:.5,wait:.9,speed:175,r:19,hit:1,bounce:3,left:7,pass:true,look:'boulder'}); return [.9,.8] }
    if (k===2) { slam(g,o,92,.85,1.1,{done:() => { for (let i = 0; i<L; i++) g.after(o,i*.7,() => g.ring({o,x:o.x,y:o.y,r:60,to:520,speed:185,hit:.8,gap:angle(o,g.mark)+(g.random()-.5)*2,wide:1.15})) }}); return [1.2+.6*L,.6] }
    for (let i = 0; i<3+L; i++) { // some of the stones stay and give you cover
      const p = i ? g.point(g.mark.x+Math.cos(i*2.3)*130,g.mark.y+Math.sin(i*2.3)*130,40) : g.point(g.mark.x,g.mark.y,40)
      drop(g,o,p,50,1+i*.16,1,{lob:true,done:() => { if (i>1 && g.rocks.length<4 && g.rocks.every(q => dist(q,p)>q.r+70)) g.rocks.push({x:p.x,y:p.y,r:30,turn:g.random()}) }})
    }
    return [1.7,.6]
  },
  rage(g, o, L) { // every rock on the field answers its blow
    const near = [...g.rocks].sort((a, b) => dist(a,g.mark)-dist(b,g.mark)).slice(0,1+L)
    slam(g,o,86,.95,1.1,{done:() => near.forEach((k, i) => g.after(o,.1+i*.5,() => { g.ring({o,x:k.x,y:k.y,r:k.r,to:300,speed:165,hit:.8,gap:angle(k,g.mark)+(g.random()-.5)*1.8,wide:1.4}); g.say('thump') }))})
    return [1.3+.5*near.length,.7]
  }},

sun:{boss:true,de:'Sonne und Mond',en:'Sun and Moon',title:['Zwischen Tag und Nacht','Between Day and Night'],grudge:['Sahen dich schon einmal untergehen','Watched You Set Once Before'],tag:['Sonne','Sun'],c:'#ffc75e',r:31,range:340,shy:120,v:64,life:.55,worth:.5,
  start(g, o, L) { o.x = g.width*(o.y>g.height/2 ? .74 : .26); o.mate = g.call('moon',{x:g.width-o.x,y:g.height*(o.y>g.height/2 ? .3 : .7),level:L,born:1.1}); o.mate.mate = o },
  think(g, o) { if (o.mate.hp<=0) o.rush = 1 },
  act(g, o, L) {
    if (o.step++%2) { circle(g,o,9+2*L,{hit:.6}); return [.76,.9] }
    for (let i = 0; i<1+L; i++) drop(g,o,i ? ahead(soon(g,.3),i*2.2,100) : soon(g,.3),54,.95+i*.15,.9,{lob:true,done:w => g.pool({x:w.tx,y:w.ty,r:50,hit:.26,left:4,c:o.c})})
    return [1.2,1]
  },
  rage(g, o, L) { // its rays, and then the gaps between them
    const n = 5+L, a = angle(o,g.mark), star = by => { for (let i = 0; i<n; i++) g.warn({o,kind:'line',a:a+by+i/n*TAU,r:15,end:1,hit:1,pass:true}) }
    star(0)
    g.after(o,.8,() => star(Math.PI/n))
    return [1.8,1]
  }},
moon:{boss:true,de:'Sonne und Mond',en:'Sun and Moon',tag:['Mond','Moon'],c:'#b9c4ff',r:29,range:300,v:84,life:.55,worth:.5,
  think(g, o) { if (o.mate.hp<=0) o.rush = 1 },
  act(g, o, L) {
    if (o.step++%2) { for (const s of [-1,1]) spray(g,o,{n:1,a:angle(o,g.mark)+s*.45,wait:.62,speed:380,r:13,hit:.8,back:.85,left:3.4,curve:-s,pass:true,stays:true,look:'boomerang'}); return [.7,1.5] }
    const run = () => charge(g,o,{r:28,length:420,hit:1})
    run()
    if (L>1 || o.rush) g.after(o,1,run)
    return [L>1 || o.rush ? 1.8 : .85,.9]
  },
  rage(g, o, L) { // a tide, and it comes along right behind it
    slam(g,o,52,.6,.8,{done:() => g.ring({o,x:o.x,y:o.y,r:30,to:460,speed:215,hit:.8,gap:angle(o,g.mark)+(g.random()-.5)*2,wide:1.25})})
    g.after(o,1.1,() => charge(g,o,{r:28,length:420,hit:1}))
    return [1.95,1]
  }},

// The end: it has your Q, your Flash and three of your items.
shadow:{boss:true,de:'Dein Schatten',en:'Your Shadow',title:['Kennt jeden deiner Schritte','Knows Your Every Step'],c:'#ff6d86',r:27,range:330,shy:110,v:120,
  start(g, o) {
    o.items = shuffle(inside(g.bag).map(b => b.id),g.random).slice(0,3)
    o.kit = o.items.map(id => g.groupOf(id))
  },
  meet(g, o, n, kind) {
    if (kind!=='q' || g.time<(o.dodged || 0)) return n
    o.dodged = g.time+4.5
    this.flash(g,o,ahead(o,angle(g.hero,o)+1.57*o.side,150))
    o.side *= -1
    return 0
  },
  flash(g, o, p) {
    g.fx.push({kind:'streak',x:o.x,y:o.y,tx:p.x,ty:p.y,c:o.c,end:.25,left:.25})
    Object.assign(o,g.free(p.x,p.y,o.r))
    g.spark(o.x,o.y,o.c,60)
    g.say('flash')
  },
  think(g, o, dt) {
    o.t += dt
    if (o.kit.includes('angriff') && (o.beat -= dt)<=0) { o.beat = 1.15; g.fire({o,x:o.x,y:o.y,a:angle(o,g.mark),speed:fast(g)*1.2,r:6,hit:.4,c:o.c}) }
    if (o.kit.some(k => k==='tank' || k==='extra') && o.t>12) { o.t = 0; o.shield = o.max*.05; g.spark(o.x,o.y,'#8fb4ff',60,.5) }
    if (o.hp<o.max*.35) o.rush = 1
    for (const k of [.66,.33]) if (o.hp<o.max*k && (o.split ?? 1)>k) { // two pale copies help
      o.split = k
      for (const s of [-1,1]) g.call('echo',{...g.free(o.x+s*90,o.y,20),helper:true,born:.6})
    }
  },
  act(g, o) {
    const k = o.step++%7, wide = o.kit.includes('magie') ? 3 : 1
    if (k===0 || k===4) { // your Q, three times in a row
      for (let i = 0; i<3; i++) g.after(o,i*.42,() => { for (let j = 0; j<wide; j++) g.warn({o,kind:'line',a:angle(o,soon(g,.3))+(j-(wide-1)/2)*.3,r:15,end:.64,hit:.95}) })
      return [1.6,.5]
    }
    if (k===1) { this.flash(g,o,ahead(g.mark,g.random()*TAU,70)); slam(g,o,98,.62,1.15); return [.7,.45] }
    if (k===2) { const a = angle(o,g.mark); for (let i = 0; i<2; i++) g.after(o,i*.7,() => g.ring({o,x:o.x,y:o.y,to:560,speed:200,hit:.9,gap:a+(g.random()-.5)*2.2,wide:1})); return [1.3,.5] }
    if (k===3) { for (let i = 0; i<4; i++) g.after(o,i*.25,() => g.fire({o,x:o.x,y:o.y,a:g.random()*TAU,speed:165,turn:2,r:11,hit:.8,left:5,c:o.c,look:'orb'})); return [1.1,.5] }
    if (k===5) { circle(g,o,14); circle(g,o,14,{wait:1.1,a:angle(o,g.mark)+Math.PI/14}); return [1.1,.5] }
    for (let i = 0; i<6; i++) g.after(o,i*.22,() => drop(g,o,soon(g,.35),50,.72,.9,{look:'bolt'}))
    return [1.9,.5]
  },
  rage(g, o) { // now it also has an ultimate ability
    const turn = g.random()<.5 ? -1 : 1, a = angle(o,g.mark)-1.1*turn
    for (let i = 0; i<14; i++) g.after(o,i*.12,() => g.warn({o,kind:'line',a:a+i*.17*turn,r:13,end:.66,hit:.85}))
    return [2.3,.6]
  }},
echo:{de:'Abbild',en:'Echo',c:'#ff6d86',r:15,life:4,range:360,shy:150,v:100,
  act(g, o) { g.warn({o,kind:'line',a:angle(o,soon(g,.3)),r:14,end:.68,hit:.7}); return [.68,1.8] }},

// Nobody has invited this one, see map.js. It stands in two places at once, opposite to each other. What hits its
// reflection counts as well, but an attack that follows its target only goes to itself.
zero:{boss:true,de:'Phase Null',en:'Phase Zero',title:['Was vor der ersten Welle war','What Was Before the First Wave'],brings:'gegenbild',c:'#eceeff',r:34,fly:true,still:true,range:3000,v:0,life:1.45,worth:1.6,
  start(g, o) { o.a = .5; this.stand(g,o) },
  // Both of them float around the middle of the field
  stand(g, o) {
    const x = .34*g.width, y = .3*g.height, m = middle(g), d = x*y/Math.hypot(y*Math.cos(o.a),x*Math.sin(o.a))
    Object.assign(o,ahead(m,o.a,d),{far:d,parts:[ahead(m,o.a,-d)]})
  },
  think(g, o, dt, L) {
    const b = o.beam
    if (!b) { if (!(o.busy>0)) o.a += o.side*(o.phase ? 62 : 40)*(1-(o.slowLeft>0 ? o.slow : 0))/o.far*dt }
    else if ((b.t += dt)>b.show+b.last) o.beam = o.beams = null
    if (o.beam) { // a line runs through both of them and turns. It has a door in the middle.
      const t = b.t-b.show, omega = t>0 ? b.side*.52*Math.min(1,t/.7)*(L>1 ? Math.cos(t/b.last*Math.PI) : 1) : 0, m = middle(g)
      if (L>1 && !b.back && t>b.last/2) { b.back = true; g.say('drum') }
      o.a += omega*dt
      burnLines(g,o,[0,Math.PI].map(s => ({...edge(g,m,o.a+s),from:ahead(m,o.a+s,72),mid:m,omega})),t>0,.95,9)
    }
    this.stand(g,o)
  },
  act(g, o, L) {
    const k = o.step++%4, both = [{x:o.x,y:o.y},...o.parts], turn = g.random()*TAU
    if (k===0) { // cuts the field in two, not far from you. One side falls, then the other one.
      const p = {x:g.mark.x,y:g.mark.y}, open = a => { const q = ahead(p,a,150); return q.x>30 && q.y>30 && q.x<g.width-30 && q.y<g.height-30 && !g.inRock(q.x,q.y,16) }
      const a = Array.from({length:12},(_, i) => turn+i/12*TAU).find(open) ?? angle(p,middle(g)), cut = (q, a, end) => g.warn({o,kind:'half',...q,a,end,hit:1.2})
      cut(ahead(p,a,95),a+Math.PI,1.35)
      g.after(o,1.35,() => cut(ahead(p,a,95),a,1.05))
      if (L>1) g.after(o,2.4,() => { const q = g.mark, s = (q.x-g.width/2)*Math.sin(a)-(q.y-g.height/2)*Math.cos(a)>0 ? 1 : -1, b = a+s*TAU/4; cut(ahead(q,b,85),b+Math.PI,1.1) })
      return [L>1 ? 3.5 : 2.4,.4]
    }
    if (k===1) { // from both sides, and once more through the gaps
      for (const from of both) { const a = angle(from,g.mark); for (const i of [0,1]) spray(g,o,{from,n:4+L+i,step:.27,a,wait:.8+i*.55}) }
      return [1.35,.5]
    }
    if (k===2) { // everything comes back to where it came from
      for (const from of both) circle(g,o,8+3*L,{from,a:turn,own:true,back:1.15,left:3.4,speed:235,hit:.65,pass:true})
      return [2.2,.5]
    }
    o.beam = {t:0,show:1.15*g.quick,last:3.2+.9*L,side:turn>Math.PI ? 1 : -1}
    for (let i = 0; i<1+L; i++) g.plans.push({o,left:o.beam.show+.7+i*1.2,run:() => drop(g,o,soon(g,.3),46,.95,.8)})
    return [(o.beam.show+o.beam.last)/g.quick,.4]
  },
  rage(g, o, L) { // two waves run through each other. Each of them has its gap on your side.
    const both = [{x:o.x,y:o.y},...o.parts], wave = p => { g.ring({o,...p,r:40,to:760,speed:200,hit:.85,gap:angle(p,g.mark)+(g.random()-.5)*1.3,wide:1.2}); g.say('drum') }
    for (const p of both) drop(g,o,p,92,.95,1.1)
    for (let i = 0; i<2*L; i++) g.after(o,.95+i*.8,() => wave(both[i%2]))
    return [1.3+1.6*L,.8]
  }}
}
for (const id in kinds) kinds[id].id = id

// --- Who comes when ---------------------------------------------------------------------------------

// Every boss once before any of them comes a second time. The two from the old game start.
export const bossOrder = random => [['nova','crown'],['brood','winter','drake','stone'],['clock','kraken','puppeteer','sun']].flatMap(list => shuffle(list,random))

// Two kinds whose colours are too close to tell them apart at a glance
const rgb = c => [1,3,5].map(i => parseInt(c.slice(i,i+2),16))
export const alike = (a, b) => { const x = rgb(a.c), y = rgb(b.c); return Math.hypot(...x.map((n, i) => n-y[i]))<62 }

// The enemies of one wave. A new kind is always there and comes first, newer kinds are more frequent.
export function roster(wave, units, random = Math.random, more = 1) {
  const open = Object.values(kinds).filter(k => k.from && k.from<=wave), fresh = open.find(k => k.from===wave)
  const chosen = fresh ? [fresh] : [], want = Math.min(open.length,2+Math.round(Math.min(5,wave/9)+random()))
  while (chosen.length<want) {
    const left = open.filter(k => !chosen.includes(k)), clear = left.filter(k => !chosen.some(o => alike(o,k)))
    const rest = clear.length ? clear : left, weight = k => k.from>wave-18 ? 2.2 : 1
    let x = random()*rest.reduce((n, k) => n+weight(k),0)
    chosen.push(rest.find(k => (x -= weight(k))<=0) ?? rest[0])
  }
  const groups = [], count = {}
  let sum = 0
  for (let i = 0; sum<units && i<200; i++) {
    const kind = i<chosen.length ? chosen[i] : chosen[Math.floor(random()*chosen.length)], own = kind.units ?? 1
    if (count[kind.id]>=(kind.max ?? 99) || i>=chosen.length && sum+own>units+1) continue
    const elite = !(kind.count) && (wave>5 || more>5) && random()<Math.min(.34,.02+(Math.max(0,wave-5))*.0075)*more ? Object.keys(marks)[Math.floor(random()*8)] : ''
    count[kind.id] = (count[kind.id] || 0)+1
    sum += own*(elite ? 1.7 : 1)
    groups.push({id:kind.id,elite,units:own})
  }
  return {groups:fresh ? [groups[0],...shuffle(groups.slice(1),random)] : shuffle(groups,random),fresh:fresh?.id ?? ''}
}
