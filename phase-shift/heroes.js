// The six figures you can play. Each has its own Q, its own strength, its own ultimate ability and
// other values to start with. What opens a figure and its ultimate is in unlocks.js.
//
// s: values that differ from the normal start · cd: seconds until Q is ready again
// q(g, {a, part, pos, round}): a is the direction, part how much of the damage it does. round keeps who
//   this one Q has met and defeated, also when it strikes several times
// shoots: its Q can fly back to you. Every other Q strikes a second time instead.
// on: works like the effect of an item, b is g.self and keeps the counters
// ult: its name, what it does, seconds until it is ready again
import { ahead, angle, dist, near } from './math.js'

const pale = '#5af4e1'
// The trial of a figure opens its ultimate ability. Something counts once when a Q has reached n enemies.
const reach = (g, set, o, n) => { if (!o.silent && !set.has(o)) { set.add(o); if (set.size===n) g.trial() } }

export const heroes = [
  {id:'hunter',de:'Phasenjäger',en:'Phase Hunter',s:{},cd:1.65,shoots:true,
    qde:'Ein Strahl fliegt durch alle Gegner.',qen:'A beam flies through all enemies.',
    pde:'Ausgewogen, mit großer Attack Range.',pen:'Balanced, with a long Attack Range.',
    q:(g, {a,part,round}) => g.shoot(a,{part,back:g.v.back,touch:o => reach(g,round.met,o,3)}),on:{},
    ult:{de:'Phasensturm',en:'Phase Storm',cd:45,sound:'ult',
      tde:'Vier Sekunden lang schießt du ohne Pause Strahlen auf die nächsten Gegner.',ten:'For four seconds you fire beams at the closest enemies without a break.',
      use:g => {
        let wait = 0
        g.pets.push({kind:'fury',c:pale,x:0,y:0,left:4,tick:(g, p, dt) => {
          p.x = g.hero.x; p.y = g.hero.y
          if ((wait -= dt)>0) return
          wait = .16
          const o = g.pick(g.near(g.hero,760).slice(0,4)), a = o ? angle(g.hero,o) : g.random()*6.28
          g.shoot(a+(g.random()-.5)*.08,{part:.5,key:'r',r:8})
        }})
      }}},

  {id:'bulwark',de:'Bollwerk',en:'Bulwark',s:{hp:730,ar:12,ad:56,range:125,ms:-3},cd:2.8,
    qde:'Ein Stampfer trifft alles um dich und gibt dir einen Schild.',qen:'A stomp hits everything around you and gives you a shield.',
    pde:'Je weniger Health du hast, desto weniger Schaden nimmst du.',pen:'The less Health you have, the less damage you take.',
    q:(g, {part}) => { g.blast(g.hero.x,g.hero.y,150+g.hero.r,(g.qDamage()+.05*g.hero.max)*part,'q',pale); g.guard(.05*g.hero.max*part,3); g.say('thump') },
    on:{hurt:(g, n) => n*(.8+.2*g.hero.hp/g.hero.max)*(g.pets.some(p => p.kind==='fort') ? .5 : 1),
      wave:(g, b) => { b.low = false },tick:(g, b) => { if (g.hero.hp<g.hero.max*.5) b.low = true },clear:(g, b) => { if (b.low) g.trial(); b.low = false }},
    ult:{de:'Bergsturz',en:'Landslide',cd:55,sound:'ult',
      tde:'Drei Beben betäuben alles um dich. Sechs Sekunden lang nimmst du nur halben Schaden.',ten:'Three quakes stun everything around you. For six seconds you take only half the damage.',
      use:g => {
        g.guard(.25*g.hero.max,6)
        g.pets.push({kind:'fort',c:'#ffd68a',x:0,y:0,left:6,tick:(g, p) => { p.x = g.hero.x; p.y = g.hero.y }})
        for (let i = 0; i<3; i++) g.plans.push({left:.05+i*.6,run:() => { const r = 170+i*65; g.say('thump'); g.blast(g.hero.x,g.hero.y,r,1.5*g.qDamage()+.07*g.hero.max,'r','#ffd68a'); for (const o of g.near(g.hero,r)) g.stun(o,1.1) }})
      }}},

  {id:'weaver',de:'Runenweberin',en:'Rune Weaver',s:{hp:540,ad:45,ap:30,range:290},cd:2,
    qde:'Eine Kugel, die beim ersten Gegner platzt.',qen:'An orb that bursts at the first enemy.',
    pde:'Jedes vierte Q ist doppelt so stark.',pen:'Every fourth Q is twice as strong.',
    q:(g, {a,part}) => {
      const strong = g.self.n===4, n = part*(strong ? 2 : 1)
      g.shoot(a,{part:.35*n,single:true,r:strong ? 15 : 11,c:'#cf9bff',touch:o => {
        const r = strong ? 104 : 80, all = [o,...g.near(o,r)]
        g.blast(o.x,o.y,r,g.qDamage()*.85*n,'q','#cf9bff')
        if (strong) for (const x of new Set(all)) if (x.dead && !x.silent) g.trial()
      }})
    },on:{cast:(g, b, key) => { if (key==='q') b.n = b.n===4 ? 1 : (b.n || 1)+1 }},
    ult:{de:'Großes Siegel',en:'Grand Seal',cd:50,sound:'ult',
      tde:'Ein Siegel auf dem Boden bremst und verletzt alle darin. Nach drei Sekunden bricht es auf.',ten:'A seal on the ground slows and hurts everyone inside. After three seconds it breaks open.',
      use:(g, pos) => {
        const o = g.near(pos,260)[0] ?? pos, at = g.point(o.x,o.y)
        let wait = 0
        g.pets.push({kind:'seal',c:'#cf9bff',...at,r:180,left:3,tick:(g, p, dt) => {
          if ((wait -= dt)>0) return
          wait = .5
          for (const x of g.near(p,p.r)) { g.chill(x,.45,.8); g.spell(x,.65*g.qDamage(),'r') }
        },end:(g, p) => { g.say('boom'); g.blast(p.x,p.y,225,3.6*g.qDamage(),'r','#e6ccff') }})
      }}},

  {id:'dancer',de:'Klingentänzerin',en:'Blade Dancer',s:{hp:640,ad:70,as:25,ls:3,range:110,ms:8},cd:2.3,
    qde:'Du saust durch Gegner hindurch und bist dabei unverwundbar.',qen:'You dash through enemies and cannot be hurt.',
    pde:'Jeder Kill bringt Q eine Sekunde früher zurück.',pen:'Every kill brings Q back one second sooner.',
    q:(g, {a,part,round}) => {
      const h = g.hero, to = ahead(h,a,175)
      g.fx.push({kind:'streak',x:h.x,y:h.y,tx:to.x,ty:to.y,c:'#eafffb',end:.24,left:.24})
      for (const o of g.foes) if (g.ready(o) && near(h,to,o,30+o.r)) { g.spell(o,1.25*g.qDamage()*part,'q'); if (o.dead) reach(g,round.dead,o,2) }
      if (part<1) return
      h.dash = {a,speed:875,left:.2}
      h.safe = Math.max(h.safe,.32)
      g.goal = null
    },on:{kill:g => { g.hero.cd.q -= 1 }},
    ult:{de:'Zwölf Schnitte',en:'Twelve Cuts',cd:50,sound:'ult',
      tde:'Du springst zwölfmal von Gegner zu Gegner. So lange kann dich nichts treffen.',ten:'You leap from enemy to enemy twelve times. Nothing can hit you meanwhile.',
      use:g => {
        if (!g.near(g.hero,620).length) return false
        let wait = 0, n = 0
        g.pets.push({kind:'cuts',x:0,y:0,left:1.7,tick:(g, p, dt) => {
          g.hero.safe = Math.max(g.hero.safe,.35)
          if ((wait -= dt)>0) return
          wait = .13
          const list = g.near(g.hero,620), o = list[n%Math.min(3,list.length || 1)]
          if (!o || n++>=12) { p.left = 0; return }
          const from = {x:g.hero.x,y:g.hero.y}, q = ahead(o,g.random()*6.28,o.r+g.hero.r+6)
          Object.assign(g.hero,g.free(q.x,q.y,g.hero.r))
          g.fx.push({kind:'streak',...from,tx:g.hero.x,ty:g.hero.y,c:'#eafffb',end:.24,left:.24})
          g.say('hit')
          g.spell(o,1.35*g.qDamage(),'r')
        }})
      }}},

  {id:'swarm',de:'Schwarmrufer',en:'Swarm Caller',s:{ad:48,ap:15,hp:560},cd:3,
    qde:'Drei Käfer schlüpfen und kämpfen für dich.',qen:'Three beetles hatch and fight for you.',
    pde:'Aus jedem vierten Kill schlüpft noch ein Käfer.',pen:'Every fourth kill hatches another beetle.',
    q:(g, {a,part}) => { for (let i = 0; i<Math.round(3*part); i++) { const p = ahead(g.hero,a+(i-1)*.6,34); g.bug(p.x,p.y,1.25,6) } },
    on:{kill:(g, o, b) => { b.n = ((b.n || 0)+1)%4; if (!b.n) g.bug(o.x,o.y,1.25,6) }},
    ult:{de:'Die Königin',en:'The Queen',cd:60,sound:'ult',
      tde:'Eine riesige Käferkönigin kämpft zwölf Sekunden lang für dich und brütet ständig Käfer aus.',ten:'A giant beetle queen fights for you for twelve seconds and keeps hatching beetles.',
      use:(g, pos, a) => {
        let bite = 0, egg = .5
        g.pets.push({kind:'queen',...g.free(g.hero.x+Math.cos(a)*50,g.hero.y+Math.sin(a)*50,20),a,left:12,tick:(g, p, dt) => {
          bite -= dt
          if ((egg -= dt)<=0) { egg = .9; g.bug(p.x,p.y,1.5,6) }
          const o = g.near(p,1200)[0]
          if (!o) return
          p.a = angle(p,o)
          const s = Math.min(Math.max(0,dist(p,o)-o.r-16),190*dt)
          p.x += Math.cos(p.a)*s; p.y += Math.sin(p.a)*s
          if (bite<=0 && dist(p,o)<o.r+34) { bite = .55; g.say('thump'); g.blast(o.x,o.y,70,1.1*g.qDamage(),'item','#cdb3ff') }
        }})
      }}},

  {id:'time',de:'Zeitwanderer',en:'Time Walker',s:{hp:570,ha:15,ap:10},cd:2.1,
    qde:'Ein Strahl. Wo er endet, vergeht die Zeit nur halb so schnell.',qen:'A beam. Where it ends, time passes half as fast.',
    pde:'Flash ist 30 % früher wieder bereit.',pen:'Flash is ready again 30% sooner.',
    q:(g, {a,part}) => g.shoot(a,{part,c:'#d9b8ff',left:.36,over:b => { if (part===1) g.pets.push({kind:'slow',...g.point(b.x,b.y),r:92,left:2.2}) }}),
    on:{kill:(g, o) => { if (o.slowLeft>0 || g.pets.some(p => p.kind==='stop' || p.kind==='slow' && dist(p,o)<p.r)) g.trial() },
      stat:v => { v.flash *= .7 },mul:g => g.pets.some(p => p.loop) ? 1.5 : 1,tick:(g, b, dt) => { if (g.pets.some(p => p.loop)) for (const k of ['aa','q','d',...g.tools()]) g.hero.cd[k] -= 2*dt }},
    ult:{de:'Zeitschleife',en:'Time Loop',cd:70,sound:'freeze',
      tde:'Dreieinhalb Sekunden lang steht alles still, nur du nicht. Alles ist sofort bereit, lädt dreimal so schnell und trifft 50 % härter.',ten:'For three and a half seconds everything stands still except you. All is ready at once, recharges three times as fast and hits 50% harder.',
      use:g => { g.pets.push({kind:'stop',loop:true,x:0,y:0,left:3.5}); for (const k of ['aa','q','d',...g.tools()]) g.hero.cd[k] = 0; g.spark(g.hero.x,g.hero.y,'#d9b8ff',420,.6) }}}
]
export const heroOf = Object.fromEntries(heroes.map(h => [h.id,h]))
