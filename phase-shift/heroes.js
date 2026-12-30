// The figures you can play. Each has its own Q, its own strength and other values to start with.
//
// s: values that differ from the normal start · cd: seconds until Q is ready again
// q(g, {a, part, pos}): a is the direction, part how much of the damage it does
// shoots: its Q can fly back to you. Every other Q strikes a second time instead.
// on: works like the effect of an item, b is g.self and keeps the counters
import { ahead, angle, dist, near, wrap } from './math.js'

const pale = '#5af4e1'
const cone = (g, a, r, wide, c) => {
  g.fx.push({kind:'strike',shape:'cone',x:g.hero.x,y:g.hero.y,a,r,wide,c,end:.28,left:.28})
  return g.near(g.hero,r).filter(o => Math.abs(wrap(angle(g.hero,o)-a))<wide+o.r/Math.max(30,dist(g.hero,o)))
}

export const heroes = [
  {id:'hunter',de:'Phasenjäger',en:'Phase Hunter',s:{},cd:1.65,shoots:true,
    qde:'Ein Strahl fliegt durch alle Gegner.',qen:'A beam flies through all enemies.',
    pde:'Ausgewogen, mit großer Reichweite.',pen:'Balanced, with a long range.',
    q:(g, {a,part}) => g.shoot(a,{part,back:g.v.back}),on:{}},

  {id:'weaver',de:'Runenweberin',en:'Rune Weaver',s:{hp:540,ad:45,ap:30,range:290},cd:2,
    qde:'Eine Kugel, die beim ersten Gegner platzt.',qen:'An orb that bursts at the first enemy.',
    pde:'Jedes vierte Q ist doppelt so stark.',pen:'Every fourth Q is twice as strong.',
    q:(g, {a,part}) => {
      const strong = g.self.n===4, n = part*(strong ? 2 : 1)
      if (strong) g.self.used = true
      g.shoot(a,{part:.35*n,single:true,r:strong ? 15 : 11,c:'#cf9bff',touch:o => { g.blast(o.x,o.y,strong ? 104 : 80,g.qDamage()*.85*n,'q','#cf9bff') }})
    },on:{cast:(g, b, key) => { if (key==='q') b.n = b.n===4 ? 1 : (b.n || 1)+1 }}},

  {id:'bulwark',de:'Bollwerk',en:'Bulwark',s:{hp:820,ar:20,ad:58,range:125,ms:-3},cd:2.8,
    qde:'Ein Stampfer trifft alles um dich und gibt dir einen Schild.',qen:'A stomp hits everything around you and gives you a shield.',
    pde:'Je weniger Leben du hast, desto weniger Schaden nimmst du.',pen:'The less life you have, the less damage you take.',
    q:(g, {part}) => { g.blast(g.hero.x,g.hero.y,150+g.hero.r,(g.qDamage()+.05*g.hero.max)*part,'q',pale); g.guard(.07*g.hero.max*part,3); g.say('thump') },
    on:{hurt:(g, n) => n*(.7+.3*g.hero.hp/g.hero.max)}},

  {id:'dancer',de:'Klingentänzerin',en:'Blade Dancer',s:{hp:640,ad:70,as:25,ls:3,range:110,ms:8},cd:2.3,
    qde:'Du saust durch Gegner hindurch und bist dabei unverwundbar.',qen:'You dash through enemies and cannot be hurt.',
    pde:'Jeder Kill bringt Q eine Sekunde früher zurück.',pen:'Every kill brings Q back one second sooner.',
    q:(g, {a,part}) => {
      const h = g.hero, to = ahead(h,a,175)
      g.fx.push({kind:'streak',x:h.x,y:h.y,tx:to.x,ty:to.y,c:'#eafffb',end:.24,left:.24})
      for (const o of g.foes) if (g.ready(o) && near(h,to,o,30+o.r)) g.spell(o,1.25*g.qDamage()*part,'q')
      if (part<1) return
      h.dash = {a,speed:875,left:.2}
      h.safe = Math.max(h.safe,.32)
      g.goal = null
    },on:{kill:g => { g.hero.cd.q -= 1 }}},

  {id:'frost',de:'Frostwächter',en:'Frost Warden',s:{ap:15,hp:620,range:255},cd:1.9,
    qde:'Ein Eisstreif trifft und verlangsamt alle Gegner darin.',qen:'A streak of ice hits and slows all enemies in it.',
    pde:'25 % mehr Schaden gegen verlangsamte Gegner.',pen:'25% more damage to slowed enemies.',
    q:(g, {a,part}) => {
      const p = {x:g.hero.x,y:g.hero.y}, to = ahead(p,a,380)
      g.fx.push({kind:'strike',shape:'line',x:p.x,y:p.y,tx:to.x,ty:to.y,r:30,c:'#9deeff',end:.3,left:.3})
      for (const o of g.foes) if (g.ready(o) && near(p,to,o,30+o.r)) { g.spell(o,g.qDamage()*part,'q'); g.chill(o,.4,1.8) }
    },on:{mul:(g, o) => o.slowLeft>0 ? 1.25 : 1}},

  {id:'blood',de:'Blutmagierin',en:'Blood Mage',s:{hp:720,ap:20,ls:3,ad:52},cd:1.2,shoots:true,
    qde:'Kostet 2 % Leben. Jeder Treffer holt etwas davon zurück.',qen:'Costs 2% life. Every hit brings some of it back.',
    pde:'Fehlendes Leben macht dich bis zu 35 % stärker.',pen:'Missing life makes you up to 35% stronger.',
    q:(g, {a,part}) => { if (part===1) g.hero.hp = Math.max(1,g.hero.hp-.02*g.hero.max); g.shoot(a,{part,r:14,c:'#ff8fa8',back:g.v.back,touch:() => g.heal(.013*g.hero.max,true)}) },
    on:{mul:g => 1+.35*(1-g.hero.hp/g.hero.max)}},

  {id:'swarm',de:'Schwarmrufer',en:'Swarm Caller',s:{ad:48,ap:15,hp:590},cd:3,
    qde:'Drei Käfer schlüpfen und kämpfen für dich.',qen:'Three beetles hatch and fight for you.',
    pde:'Aus jedem vierten Kill schlüpft noch ein Käfer.',pen:'Every fourth kill hatches another beetle.',
    q:(g, {a,part}) => { for (let i = 0; i<Math.round(3*part); i++) { const p = ahead(g.hero,a+(i-1)*.6,34); g.bug(p.x,p.y,1.5,6) } },
    on:{kill:(g, o, b) => { b.n = ((b.n || 0)+1)%4; if (!b.n) g.bug(o.x,o.y,1.5,6) }}},

  {id:'time',de:'Zeitwanderer',en:'Time Walker',s:{hp:570,ha:15,ap:10},cd:2.1,
    qde:'Ein Strahl. Wo er endet, vergeht die Zeit nur halb so schnell.',qen:'A beam. Where it ends, time passes half as fast.',
    pde:'Flash ist 30 % früher wieder bereit.',pen:'Flash is ready again 30% sooner.',
    q:(g, {a,part}) => g.shoot(a,{part,c:'#d9b8ff',left:.36,over:b => { if (part===1) g.pets.push({kind:'slow',...g.point(b.x,b.y),r:92,left:2.2}) }}),
    on:{stat:v => { v.flash *= .7 }}},

  {id:'cards',de:'Falschspieler',en:'Card Sharp',s:{hp:560,cr:20},cd:1.8,shoots:true,
    qde:'Drei Karten: Rot brennt, Blau bremst, Gold bringt Punkte.',qen:'Three cards: red burns, blue slows, gold brings points.',
    pde:'Das erste Neuwürfeln in jedem Shop ist umsonst.',pen:'The first reroll in every shop is free.',free:1,
    q:(g, {a,part}) => { for (const k of [-.17,0,.17]) {
      const kind = g.pick(['red','blue','gold']), c = {red:'#ff8a4c',blue:'#8fb4ff',gold:'#ffdc94'}[kind]
      g.shoot(a+k,{part:.55*part,r:8,c,back:g.v.back,touch:o => { if (kind==='red') g.burn(o,.03,2.5); else if (kind==='blue') g.chill(o,.35,1.6); else g.gain(2+g.wave*.12) }})
    } },on:{}},

  {id:'storm',de:'Sturmrufer',en:'Stormcaller',s:{hp:570,ap:22,ad:52},cd:2,
    qde:'Ein Blitz springt von Gegner zu Gegner, bis zu fünfmal.',qen:'Lightning jumps from enemy to enemy, up to five times.',
    pde:'Jeder sechste Angriff ruft einen weiteren Blitz.',pen:'Every sixth attack calls another bolt.',
    q:(g, {a,part}) => {
      const first = g.near(g.hero,390).filter(o => Math.abs(wrap(angle(g.hero,o)-a))<.55)[0]
      if (first) return g.chain(g.hero,g.qDamage()*.95*part,5,210,'q',.88,first)
      const q = ahead(g.hero,a,240)
      g.fx.push({kind:'bolt',x:g.hero.x,y:g.hero.y,tx:q.x,ty:q.y,c:'#bfe9ff',end:.2,left:.2,seed:g.random()})
    },on:{hit:(g, o, b, n, at) => { b.n = ((b.n || 0)+1)%6; if (!b.n) g.chain(at,20+.4*g.v.ad+.4*g.v.ap,3,200,'item',.9) }}},

  {id:'shade',de:'Schattenläufer',en:'Shade Runner',s:{hp:530,ad:66,cr:15,ms:4},cd:1.6,shoots:true,
    qde:'Ein Strahl. Dein Schatten schießt ihn mit.',qen:'A beam. Your shade fires it too.',
    pde:'Flash lässt 7 Sekunden lang deinen Schatten zurück.',pen:'Flash leaves your shade behind for 7 seconds.',
    q:(g, {a,part,pos}) => {
      g.shoot(a,{part,back:g.v.back})
      for (const p of g.pets) if (p.kind==='shade') g.shoot(angle(p,pos)+wrap(a-angle(g.hero,pos)),{part:part*.75,x:p.x,y:p.y,c:'#b9a4ff'})
    },on:{flash:g => { const p = g.hero.from; g.pets = g.pets.filter(x => x.kind!=='shade'); g.pets.push({kind:'shade',x:p.x,y:p.y,left:7}) }}},

  {id:'colossus',de:'Wanderberg',en:'Walking Hill',s:{hp:900,ad:78,as:-20,size:1.35,range:150,ms:-6},cd:3,
    qde:'Ein schwerer Hieb nach vorn, der Gegner kurz betäubt.',qen:'A heavy blow ahead that stuns enemies for a moment.',
    pde:'Jeder besiegte Boss gibt dir +60 Leben für den ganzen Lauf.',pen:'Every defeated boss gives you +60 life for the whole run.',
    q:(g, {a,part}) => { for (const o of cone(g,a,205,.75,'#ffdc94')) { g.spell(o,(1.4*g.qDamage()+.04*g.hero.max)*part,'q'); if (o.hp>0) g.stun(o,.5) } g.say('thump') },
    on:{stat:(v, b) => { v.hp += 60*(b.n || 0) },kill:(g, o, b) => { if (o.boss) { b.n = (b.n || 0)+1; g.dirty = true } }}}
]
export const heroOf = Object.fromEntries(heroes.map(h => [h.id,h]))
