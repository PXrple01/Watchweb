// The six figures you can play. Each has its own Q, its own strength, its own ultimate ability and
// other values to start with. What opens a figure and what its trial is, is in unlocks.js.
//
// c: its colour in the menu
// s: values that differ from the normal start · up: what every level adds, as in League · cd: seconds until Q is ready again
// q(g, {a, part, pos, round}): a is the direction, part how much of the damage it does. round keeps who
//   this one Q has met and defeated, also when it strikes several times
// shoots: its Q can fly back to you. Every other Q strikes a second time instead.
// scales: what the numbers of Q and of the ultimate ability grow with, always in more than one way.
//   g.by('q','dmg') reads one of them, scales.js explains how they are written
//   ult: this number gets bigger with the steps of the ultimate ability and with the trial
// on: works like the effect of an item, b is g.self and keeps the counters
// ult: its name, what it does, seconds until it is ready again
import { ahead, angle, dist, near } from './math.js'
import { grow } from './scales.js'

const pale = '#5af4e1'
// The trial of a figure makes its ultimate ability stronger. Something counts once when a Q has reached n enemies.
const reach = (g, set, o, n) => { if (!o.silent && !set.has(o)) { set.add(o); if (set.size===n) g.trial() } }

export const heroes = [
  {id:'hunter',c:'#5af4e1',de:'Phasenjäger',en:'Phase Hunter',s:{},up:{hp:104,ar:4.2,ad:3,as:2.5,rg:.12},cd:1.65,shoots:true,
    qde:'Ein Strahl fliegt durch alle Gegner.',qen:'A beam flies through all enemies.',
    pde:'Ausgewogen, mit großer Attack Range.',pen:'Balanced, with a long Attack Range.',
    scales:{ // arrows for Attack Damage and Attack Speed, one wide beam for Ability Power
      q:{dmg:grow('Schaden','Damage',25,{ad:.75,ap:.9},{wave:1.5}),wide:grow('Breite','Width',10,{ap:[1,25]},{max:30})},
      r:{dmg:grow('Schaden pro Strahl','Damage per beam',10,{ad:.4,ap:.45},{wave:.75,ult:true}),count:grow('Strahlen','Beams',25,{as:[1,6]},{max:60})}},
    q:(g, {a,part,round}) => g.shoot(a,{part,r:g.by('q','wide'),back:g.v.back,touch:o => reach(g,round.met,o,3)}),on:{},
    ult:{de:'Phasensturm',en:'Phase Storm',cd:45,sound:'ult',
      tde:'Vier Sekunden lang schießt du ohne Pause Strahlen auf die nächsten Gegner.',ten:'For four seconds you fire beams at the closest enemies without a break.',
      use:g => {
        const pause = 4/Math.floor(g.by('r','count'))
        let wait = 0
        g.pets.push({kind:'fury',c:pale,x:0,y:0,left:4,tick:(g, p, dt) => {
          p.x = g.hero.x; p.y = g.hero.y
          if ((wait -= dt)>0) return
          wait += pause
          const o = g.pick(g.near(g.hero,760).slice(0,4)), a = o ? angle(g.hero,o) : g.random()*6.28
          g.shoot(a+(g.random()-.5)*.08,{n:g.by('r','dmg'),key:'r',r:.8*g.by('q','wide')})
        }})
      }}},

  {id:'bulwark',c:'#aebcf5',de:'Bollwerk',en:'Bulwark',s:{hp:730,ar:12,ad:56,range:125,ms:-3},up:{hp:122,ar:5,ad:2.6,as:1.5,rg:.2},cd:2.8,
    qde:'Ein Stampfer trifft alles um dich und gibt dir einen Schild.',qen:'A stomp hits everything around you and gives you a shield.',
    pde:'Je weniger Health du hast, desto weniger Schaden nimmst du.',pen:'The less Health you have, the less damage you take.',
    scales:{ // Health hits, Armor brings more quakes, Ability Power makes a shield mage
      q:{dmg:grow('Schaden','Damage',48,{hp:.05,ar:.5,ap:.4},{wave:1.5}),guard:grow('Schild','Shield',0,{hp:.04,ap:.25}),size:grow('Radius','Radius',150,{ap:[1,8]},{max:220})},
      r:{dmg:grow('Schaden pro Beben','Damage per quake',50,{hp:.07,ar:1},{wave:2.2,ult:true}),count:grow('Beben','Quakes',3,{ar:[1,80]},{max:7})}},
    q:(g, {part}) => { g.blast(g.hero.x,g.hero.y,g.by('q','size')+g.hero.r,g.qDamage()*part,'q',pale); g.guard(g.by('q','guard')*part,3); g.say('thump') },
    on:{hurt:(g, n) => n*(.8+.2*g.hero.hp/g.hero.max)*(g.pets.some(p => p.kind==='fort') ? .5 : 1),
      wave:(g, b) => { b.low = false },tick:(g, b) => { if (g.hero.hp<g.hero.max*.5) b.low = true },clear:(g, b) => { if (b.low) g.trial(); b.low = false }},
    ult:{de:'Bergsturz',en:'Landslide',cd:55,sound:'ult',
      tde:'Mindestens drei Beben betäuben alles um dich. Sechs Sekunden lang nimmst du nur halben Schaden.',ten:'At least three quakes stun everything around you. For six seconds you take only half the damage.',
      use:g => {
        g.guard(.25*g.might()*g.hero.max,6)
        g.pets.push({kind:'fort',c:'#ffd68a',x:0,y:0,left:6,tick:(g, p) => { p.x = g.hero.x; p.y = g.hero.y }})
        for (let i = 0; i<Math.floor(g.by('r','count')); i++) g.plans.push({left:.05+i*.6,run:() => { const r = 170+Math.min(i,3)*65; g.say('thump'); g.blast(g.hero.x,g.hero.y,r,g.by('r','dmg'),'r','#ffd68a'); for (const o of g.near(g.hero,r)) g.stun(o,1.1) }})
      }}},

  {id:'weaver',c:'#cf9bff',de:'Runenweberin',en:'Rune Weaver',s:{hp:540,ad:45,ap:30,range:290},up:{hp:102,ar:4.4,ad:2.2,ap:3,as:1.5,rg:.12},cd:2,
    qde:'Eine Kugel, die beim ersten Gegner platzt.',qen:'An orb that bursts at the first enemy.',
    pde:'Jedes vierte Q ist doppelt so stark.',pen:'Every fourth Q is twice as strong.',
    scales:{ // Ability Power for the bang, Crit Chance for two orbs, Health for a huge seal
      q:{dmg:grow('Schaden','Damage',32,{ap:.9,ad:.5},{wave:1.3}),twin:grow('Chance auf eine zweite Kugel','Chance of a second orb',0,{cr:[1,1]},{max:100,unit:'%'})},
      r:{dmg:grow('Schaden am Ende','Damage at the end',120,{ap:3.6,hp:.15},{wave:5.4,ult:true}),size:grow('Größe','Size',165,{hp:.025},{max:300})}},
    q:(g, {a,part,again}) => {
      const strong = g.self.n===4, n = part*(strong ? 2 : 1)
      g.shoot(a,{part:.35*n,single:true,r:strong ? 15 : 11,c:'#cf9bff',touch:o => {
        const r = strong ? 104 : 80, all = [o,...g.near(o,r)]
        g.blast(o.x,o.y,r,g.qDamage()*n,'q','#cf9bff')
        if (strong) for (const x of new Set(all)) if (x.dead && !x.silent) g.trial()
      }})
      if (!again && g.chance(g.by('q','twin')/100)) g.plans.push({left:.14,run:() => g.kit.q(g,{a,part:.8*part,again:true})})
    },on:{cast:(g, b, key) => { if (key==='q') b.n = b.n===4 ? 1 : (b.n || 1)+1 }},
    ult:{de:'Großes Siegel',en:'Grand Seal',cd:50,sound:'ult',
      tde:'Ein Siegel auf dem Boden bremst und verletzt alle darin. Nach drei Sekunden bricht es auf.',ten:'A seal on the ground slows and hurts everyone inside. After three seconds it breaks open.',
      use:(g, pos) => {
        const o = g.near(pos,260)[0] ?? pos, at = g.point(o.x,o.y)
        let wait = 0
        g.pets.push({kind:'seal',c:'#cf9bff',...at,r:g.by('r','size'),left:3,tick:(g, p, dt) => {
          if ((wait -= dt)>0) return
          wait = .5
          for (const x of g.near(p,p.r)) { g.chill(x,.45,.8); g.spell(x,.18*g.by('r','dmg'),'r') }
        },end:(g, p) => { g.say('boom'); g.blast(p.x,p.y,p.r*1.25,g.by('r','dmg'),'r','#e6ccff') }})
      }}},

  {id:'dancer',c:'#ff8fa6',de:'Klingentänzerin',en:'Blade Dancer',s:{hp:640,ad:70,as:25,ls:3,range:110,ms:8},up:{hp:112,ar:4.8,ad:3.2,as:2.5,rg:.16},cd:2.3,
    qde:'Du saust durch Gegner hindurch und bist dabei unverwundbar.',qen:'You dash through enemies and cannot be hurt.',
    pde:'Jeder Kill bringt Q eine Sekunde früher zurück.',pen:'Every kill brings Q back one second sooner.',
    scales:{ // the faster you walk the harder the dash, the faster you attack the more cuts
      q:{dmg:grow('Schaden','Damage',5,{ad:.75,ms:[4,1]},{wave:1.9}),far:grow('Weite','Distance',167,{ms:[1,1]},{max:240})},
      r:{dmg:grow('Schaden pro Schnitt','Damage per cut',22,{ad:.9,ap:.9},{wave:2,ult:true}),count:grow('Schnitte','Cuts',10,{as:[1,12]},{max:30})}},
    q:(g, {a,part,round}) => {
      const h = g.hero, far = g.by('q','far'), to = ahead(h,a,far)
      g.fx.push({kind:'streak',x:h.x,y:h.y,tx:to.x,ty:to.y,c:'#eafffb',end:.24,left:.24})
      for (const o of g.foes) if (g.ready(o) && near(h,to,o,30+o.r)) { g.spell(o,g.qDamage()*part,'q'); if (o.dead) reach(g,round.dead,o,2) }
      if (part<1) return
      h.dash = {a,speed:far*5,left:.2}
      h.safe = Math.max(h.safe,.32)
      g.goal = null
    },on:{kill:g => { g.hero.cd.q -= 1 }},
    ult:{de:'Zwölf Schnitte',en:'Twelve Cuts',cd:50,sound:'ult',
      tde:'Du springst mindestens zwölfmal von Gegner zu Gegner. So lange kann dich nichts treffen.',ten:'You leap from enemy to enemy at least twelve times. Nothing can hit you meanwhile.',
      use:g => {
        if (!g.near(g.hero,620).length) return false
        const count = Math.floor(g.by('r','count')), pause = 1.56/count
        let wait = 0, n = 0
        g.pets.push({kind:'cuts',x:0,y:0,left:1.7,tick:(g, p, dt) => {
          g.hero.safe = Math.max(g.hero.safe,.35)
          if ((wait -= dt)>0) return
          wait += pause
          const list = g.near(g.hero,620), o = list[n%Math.min(3,list.length || 1)]
          if (!o || n++>=count) { p.left = 0; return }
          const from = {x:g.hero.x,y:g.hero.y}, q = ahead(o,g.random()*6.28,o.r+g.hero.r+6)
          Object.assign(g.hero,g.free(q.x,q.y,g.hero.r))
          g.fx.push({kind:'streak',...from,tx:g.hero.x,ty:g.hero.y,c:'#eafffb',end:.24,left:.24})
          g.say('hit')
          g.spell(o,g.by('r','dmg'),'r')
        }})
      }}},

  {id:'swarm',c:'#b4e08c',de:'Schwarmrufer',en:'Swarm Caller',s:{ad:48,ap:15,hp:560},up:{hp:104,ar:4.2,ad:2.2,ap:3,as:1.5,rg:.12},cd:3,
    qde:'Mindestens drei Käfer schlüpfen und kämpfen für dich.',qen:'At least three beetles hatch and fight for you.',
    pde:'Aus jedem vierten Kill schlüpft noch ein Käfer.',pen:'Every fourth kill hatches another beetle.',
    scales:{ // Ability Power for more beetles, Attack Speed for faster ones, Health for a mighty queen
      q:{dmg:grow('Schaden pro Biss','Damage per bite',16,{ap:.35,ad:.27}),rate:grow('Bisse pro Sekunde','Bites per second',2.5,{as:[1,60]},{max:6,fine:true}),count:grow('Käfer','Beetles',3,{ap:[1,120]},{max:7})},
      r:{dmg:grow('Biss der Königin','Bite of the queen',55,{hp:.05,ap:.7},{wave:1.6,ult:true}),count:grow('Käfer der Königin','Beetles of the queen',13,{cdr:[1,6]},{max:22})}},
    q:(g, {a,part}) => { const n = Math.round(Math.floor(g.by('q','count'))*part); for (let i = 0; i<n; i++) { const p = ahead(g.hero,a+(i-(n-1)/2)*.6,34); g.bug(p.x,p.y,1,6,true) } },
    on:{kill:(g, o, b) => { b.n = ((b.n || 0)+1)%4; if (!b.n) g.bug(o.x,o.y,1,6,true) }},
    ult:{de:'Die Königin',en:'The Queen',cd:60,sound:'ult',
      tde:'Eine riesige Käferkönigin kämpft zwölf Sekunden lang für dich und brütet ständig Käfer aus.',ten:'A giant beetle queen fights for you for twelve seconds and keeps hatching beetles.',
      use:(g, pos, a) => {
        const pause = 12/Math.floor(g.by('r','count'))
        let bite = 0, egg = .5
        g.pets.push({kind:'queen',...g.free(g.hero.x+Math.cos(a)*50,g.hero.y+Math.sin(a)*50,20),a,left:12,tick:(g, p, dt) => {
          bite -= dt
          if ((egg -= dt)<=0) { egg += pause; g.bug(p.x,p.y,1.2*g.might(),6,true) }
          const o = g.near(p,1200)[0]
          if (!o) return
          p.a = angle(p,o)
          const s = Math.min(Math.max(0,dist(p,o)-o.r-16),190*dt)
          p.x += Math.cos(p.a)*s; p.y += Math.sin(p.a)*s
          if (bite<=0 && dist(p,o)<o.r+34) { bite = .55; g.say('thump'); g.blast(o.x,o.y,70,g.by('r','dmg'),'item','#cdb3ff') }
        }})
      }}},

  {id:'time',c:'#ffd98a',de:'Zeitwanderer',en:'Time Walker',s:{hp:570,ha:15,ap:10},up:{hp:104,ar:4.2,ad:2.4,ap:2.5,as:1.5,rg:.12},cd:2.1,
    qde:'Ein Strahl. Wo er endet, vergeht die Zeit nur halb so schnell.',qen:'A beam. Where it ends, time passes half as fast.',
    pde:'Flash ist 30 % früher wieder bereit.',pen:'Flash is ready again 30% sooner.',
    scales:{ // Cooldown Reduction for the beam and a long loop, Crit Chance for a hard one, Ability Power for wide bubbles
      q:{dmg:grow('Schaden','Damage',14,{ad:.4,ap:.8,cdr:[3,1]},{wave:1.5}),size:grow('Zeitblase','Time bubble',90,{ap:[1,5]},{max:190})},
      r:{time:grow('Dauer','Duration',3.1,{cdr:[.1,3]},{max:6,unit:'s'}),lift:grow('Mehr Schaden','More damage',45,{cr:[1,2]},{unit:'%',ult:true})}},
    q:(g, {a,part}) => g.shoot(a,{part,c:'#d9b8ff',left:.36,over:b => { if (part===1) g.pets.push({kind:'slow',...g.point(b.x,b.y),r:g.by('q','size'),left:2.2}) }}),
    on:{kill:(g, o) => { if (o.slowLeft>0 || g.pets.some(p => p.kind==='stop' || p.kind==='slow' && dist(p,o)<p.r)) g.trial() },
      stat:v => { v.flash *= .7 },mul:g => g.pets.some(p => p.loop) ? 1+g.by('r','lift')/100 : 1,tick:(g, b, dt) => { if (g.pets.some(p => p.loop)) for (const k of ['aa','q','d',...g.tools()]) g.hero.cd[k] -= 2*dt }},
    ult:{de:'Zeitschleife',en:'Time Loop',cd:70,sound:'freeze',
      tde:'Mindestens dreieinhalb Sekunden lang steht alles still, nur du nicht. Alles ist sofort bereit, lädt dreimal so schnell und trifft mindestens 50 % härter.',ten:'For at least three and a half seconds everything stands still except you. All is ready at once, recharges three times as fast and hits at least 50% harder.',
      use:g => { g.pets.push({kind:'stop',loop:true,x:0,y:0,left:g.by('r','time')}); for (const k of ['aa','q','d',...g.tools()]) g.hero.cd[k] = 0; g.spark(g.hero.x,g.hero.y,'#d9b8ff',420,.6) }}}
]
export const heroOf = Object.fromEntries(heroes.map(h => [h.id,h]))
