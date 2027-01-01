// How your Q grows: at the levels in talentAt you choose one of three upgrades. The first one changes
// the form of the Q, the second one what it does to enemies, the third one is a big one.
//
// row(who, step, id, name, text in both languages, {what it does})
//   who: a figure from heroes.js, or '' for everyone
//   cast(g, o, next, b): changes a Q. next(o) lets it happen, as often and with whatever o you like.
//     o: {a, part, pos, round, main, shot}. main is only true for the Q itself, not for its echoes. b keeps the counters
//   on: works like the effect of an item. land: the Q or the bite of a beetle has hit an enemy
//   hatch(g, p) changes a beetle, bubble(g, p) a time bubble
//   show: what else happens in the little preview, aa: attacks, flash
import { TAU, ahead, angle, clamp, dist } from './math.js'
import { slash } from './heroes.js'

export const talentAt = [3,9,14]
export const stepName = [['Form','Form'],['Wirkung','Effect'],['Meisterschaft','Mastery']]
// What an upgrade adds on its own. It grows with your values and with the waves.
const force = g => 20+.5*g.v.ad+.7*g.v.ap+1.4*g.wave
const isQ = (g, kind) => kind==='q' || !!g.biting
const part = (o, k, more) => ({...o,part:o.part*k,...more})
// Adds something to what flies: functions are collected, wide is multiplied, everything else is replaced
function plus(o, more) {
  const shot = {...o.shot}
  for (const k in more) shot[k] = typeof more[k]==='function' ? [...(shot[k] ?? []),more[k]] : k==='wide' ? (shot.wide ?? 1)*more.wide : more[k]
  return {...o,shot}
}
const burst = (o, fn) => ({...o,burst:[...(o.burst ?? []),fn]})
const here = g => ({x:g.hero.x,y:g.hero.y})
// Where this Q starts. One that comes back later starts where you stood at the time.
const start = (g, o) => ({x:o.shot?.x ?? g.hero.x,y:o.shot?.y ?? g.hero.y})
const later = (g, left, run) => g.plans.push({left,run})
// Enemies on foot are pulled to a place, bosses are too heavy
const pull = (g, at, r, far, speed = 620) => { for (const o of g.near(at,r)) if (!o.boss && !(o.air>0)) { const a = angle(o,at), d = Math.min(far,Math.max(0,dist(o,at)-o.r-14)); if (d>4) o.dash = {x:o.x+Math.cos(a)*d,y:o.y+Math.sin(a)*d,speed,left:.3} } }
// Something that builds up with every enemy your Q hits and is gone after a while
const stack = (most, time, stat) => ({land:(g, o, b) => { b.n = Math.min(most,(b.n || 0)+1); b.t = g.time+time; g.dirty = true },
  tick:(g, b) => { if (b.n && !(g.time<b.t)) { b.n = 0; g.dirty = true } },stat:(v, b) => stat(v,b.n || 0)})

const list = []
const row = (who, step, id, de, en, tde, ten, what) => list.push({id:(who ? who+'-' : '')+id,who,step,de,en,text:{de:tde,en:ten},on:{},...what})

// --- For everyone ------------------------------------------------------------------------------------

row('',2,'frost','Frosthauch','Breath of Frost','Q bremst Gegner 1,5 Sekunden lang um 40 %.','Q slows enemies by 40% for 1.5 seconds.',
  {on:{land:(g, o) => g.chill(o,.4,1.5)}})
row('',2,'mark','Zielmarke','Target Mark','Q markiert Gegner. Dein nächster Angriff auf sie löst die Marke aus und macht viel mehr Schaden.','Q marks enemies. Your next attack on them sets off the mark and deals a lot more damage.',
  {show:'aa',on:{land:(g, o) => { o.marked = g.time+5 },hit:(g, o) => { if (!(o.marked>g.time)) return; o.marked = 0; g.spark(o.x,o.y,'#ffdc94',o.r*2.4); g.harm(o,1.15*force(g),'item') }}})
row('',2,'chain','Kettenlicht','Chain Light','Vom ersten getroffenen Gegner springt ein Blitz auf zwei weitere.','Lightning jumps from the first enemy you hit to two others.',
  {on:{land:(g, o, b) => { if (b.t>g.time) return; b.t = g.time+.7; g.chain(o,.5*force(g),2,210,'item',.8,g.near(o,210,o)[0]) }}})
row('',2,'grip','Schneller Griff','Quick Grip','Jeder getroffene Gegner bringt Q 0,15 Sekunden früher zurück, höchstens 0,9 Sekunden pro Q.','Every enemy you hit brings Q back 0.15 seconds sooner, up to 0.9 seconds for each Q.',
  {on:{land:(g, o, b) => { if (!(g.time<b.t)) { b.t = g.time+.9*g.pause('q'); b.n = 0 } if (b.n++<6) later(g,0,() => { g.hero.cd.q -= .15 }) }}})
row('',2,'fever','Jagdfieber','Hunting Fever','Jeder getroffene Gegner gibt dir 4 Sekunden lang 8 % Attack Speed, höchstens 80 %.','Every enemy you hit gives you 8% Attack Speed for 4 seconds, up to 80%.',
  {show:'aa',on:stack(10,4,(v, n) => { v.as += 8*n })})
row('',2,'glow','Glut','Embers','Getroffene Gegner brennen 3 Sekunden lang und verlieren einen Teil ihrer Health.','Enemies you hit burn for 3 seconds and lose a share of their Health.',
  {on:{land:(g, o) => g.burn(o,.012,3)}})
row('',2,'thread','Lebensfaden','Thread of Life','Jeder getroffene Gegner heilt dich ein wenig.','Every enemy you hit heals you a little.',
  {on:{land:(g, o, b) => { const n = Math.min(b.left ?? 3,1); b.left = (b.left ?? 3)-n; g.heal(.008*n*g.hero.max,true) },tick:(g, b, dt) => { b.left = Math.min(3,(b.left ?? 3)+2*dt) }}})
row('',2,'brittle','Mürbe','Brittle','Getroffene Gegner nehmen 4 Sekunden lang 14 % mehr Schaden von allem.','Enemies you hit take 14% more damage from everything for 4 seconds.',
  {on:{land:(g, o) => { o.brittle = g.time+4 },mul:(g, o) => o.brittle>g.time ? 1.14 : 1}})
row('',2,'vein','Goldader','Gold Vein','Gegner, die kurz nach einem Q fallen, bringen 30 % mehr Punkte.','Enemies that fall shortly after a Q bring 30% more points.',
  {on:{kill:(g, o) => { if (g.time-(o.landed ?? -9)<1.5) g.gain(.3*40*Math.min(9,o.units || 1)*g.tempo()) }}})
row('',2,'ward','Schutzfaden','Thread of Safety','Trifft dein Q, bekommst du 2 Sekunden lang einen kleinen Schild.','When your Q hits you get a small shield for 2 seconds.',
  {on:{land:(g, o, b) => { if (b.t>g.time) return; b.t = g.time+1.2; g.guard(.05*g.hero.max,2) }}})

row('',3,'echo','Nachhall','Reverberation','Jedes zweite Q kommt gleich noch einmal, mit 75 % des Schadens.','Every second Q comes again right away, with 75% of the damage.',
  {cast:(g, o, next, b) => { next(o); if (o.main && !(b.n = ((b.n || 0)+1)%2)) later(g,.3,() => next(part(o,.75,{main:false}))) }})
row('',3,'charge','Zweite Ladung','Second Charge','Nach jedem zweiten Q ist das nächste fast sofort bereit.','After every second Q the next one is ready almost at once.',
  {on:{cast:(g, b, key) => { if (key==='q' && (b.on = !b.on)) g.hero.cd.q *= .3 }}})
row('',3,'end','Schlussstrich','Final Line','Q besiegt Gegner unter 12 % Health sofort. Nur Bosse nicht.','Q defeats enemies below 12% Health at once. Only bosses withstand it.',
  {on:{land:(g, o) => { if (!o.boss && o.hp>0 && o.hp<.12*o.max) { g.spark(o.x,o.y,'#ffffff',o.r*2.6); g.harm(o,(o.hp+o.shield)*30,'item') } }}})
row('',3,'hunt','Großwildjagd','Big Game Hunt','Q trifft Bosse und Elite-Gegner 40 % härter.','Q hits bosses and elite enemies 40% harder.',
  {on:{mul:(g, o, b, kind) => isQ(g,kind) && (o.boss || o.elite) ? 1.4 : 1}})
row('',3,'flow','Fließender Schritt','Flowing Step','Nach jedem Flash ist Q sofort bereit, und dieses Q trifft 60 % härter.','After every Flash Q is ready at once, and that Q hits 60% harder.',
  {show:'flash',on:{flash:(g, b) => { g.hero.cd.q = 0; b.on = true }},cast:(g, o, next, b) => { const k = b.on && o.main ? 1.6 : 1; if (o.main) b.on = false; next(part(o,k)) }})
row('',3,'harvest','Seelenernte','Soul Harvest','Jeder Kill kurz nach einem Q macht Q für den ganzen Lauf 0,3 % stärker, höchstens 60 %.','Every kill shortly after a Q makes Q 0.3% stronger for the whole run, up to 60%.',
  {on:{kill:(g, o, b) => { if (g.time-(o.landed ?? -9)<1.5) b.n = Math.min(200,(b.n || 0)+1) },mul:(g, o, b, kind) => isQ(g,kind) ? 1+.003*(b.n || 0) : 1}})

// --- Phase Hunter: a beam through everyone -------------------------------------------------------------

const hunter = (...a) => row('hunter',...a)
hunter(1,'twin','Zwillingsstrahl','Twin Beam','Zwei Strahlen fliegen nebeneinander. Jeder macht 65 % des Schadens.','Two beams fly side by side. Each deals 65% of the damage.',
  {cast:(g, o, next) => { for (const s of [-1,1]) next(part(plus(o,{side:15*s}),.65)) }})
hunter(1,'splinter','Splitterstrahl','Splinter Beam','Beim ersten Treffer spalten sich zwei Splitter ab und fliegen zur Seite.','At its first hit two splinters break off and fly to the sides.',
  {cast:(g, o, next) => next(plus(o,{touch:(x, b) => { if (b.split) return; b.split = true; for (const s of [-.75,.75]) g.shoot(b.a+s,{part:.55*b.part,x:x.x,y:x.y,r:b.r*.75,met:new Set([x]),left:.36}) }}))})
hunter(1,'bounce','Querschläger','Ricochet','Der Strahl fliegt weiter und prallt zweimal vom Rand ab.','The beam flies farther and bounces off the edge twice.',
  {cast:(g, o, next) => next(plus(o,{bounce:2,left:1.25}))})
hunter(1,'lens','Fernlinse','Far Lens','Je weiter der Strahl schon geflogen ist, desto härter trifft er, bis zu doppelt so hart.','The farther the beam has flown the harder it hits, up to twice as hard.',
  {cast:(g, o, next) => next(plus(o,{far:1}))})
hunter(1,'tide','Breitwelle','Broad Wave','Statt eines Strahls rollt eine breite Welle los. Sie ist langsamer und bremst Gegner um 30 %.','A broad wave rolls out instead of a beam. It is slower and slows enemies by 30%.',
  {cast:(g, o, next) => next(plus(o,{wide:3,speed:540,left:1.5,look:'wave',touch:x => g.chill(x,.3,1.2)}))})
hunter(2,'trail','Brandspur','Burning Trail','Der Weg des Strahls brennt zwei Sekunden lang nach.','The path of the beam keeps burning for two seconds.',
  {cast:(g, o, next) => { next(o); const p = start(g,o), q = g.ahead(p,o.a,760); let wait = .2
    g.pets.push({kind:'trail',c:'#ffb36b',...p,tx:q.x,ty:q.y,r:15,left:2.2,tick:(g, p, dt) => { if ((wait -= dt)>0) return; wait = .4; for (const x of g.along(p,{x:p.tx,y:p.ty},p.r)) g.harm(x,.14*force(g)*o.part,'item') }}) }})
hunter(2,'pierce','Durchschlag','Punch Through','Mit jedem Gegner, durch den der Strahl fliegt, wird er 35 % stärker.','With every enemy the beam flies through it gets 35% stronger.',
  {cast:(g, o, next) => next(plus(o,{touch:(x, b) => { b.full ??= b.part; b.part = Math.min(b.part*1.35,b.full*3) }}))})
hunter(2,'follow','Nachschuss','Follow-up Shot','Trifft dein Q, ist dein nächster Angriff sicher ein Crit und trifft doppelt so hart.','When your Q hits, your next attack is a certain crit and hits twice as hard.',
  {show:'aa',on:{land:(g, o, b) => { g.hero.sure = b.on = true },strong:(g, o, b) => { const k = b.on ? 2 : 1; b.on = false; return k }}})
hunter(3,'cross','Kreuzfeuer','Crossfire','Q schießt auch nach hinten und zu beiden Seiten, mit 55 % des Schadens.','Q also fires backwards and to both sides, with 55% of the damage.',
  {cast:(g, o, next) => { next(o); for (const k of [.25,.5,.75]) next(part(o,.55,{a:o.a+k*TAU,main:false})) }})
hunter(3,'nova','Supernova','Supernova','Am ersten Gegner, den er trifft, explodiert der Strahl und fliegt dann weiter.','At the first enemy it hits the beam explodes and then flies on.',
  {cast:(g, o, next) => next(plus(o,{touch:(x, b) => { if (b.blown) return; b.blown = true; g.say('boom'); g.blast(x.x,x.y,125,.36*g.qDamage()*b.part,'q','#a9fff0') }}))})
hunter(3,'storm','Kleiner Sturm','Little Storm','Trifft ein Q zwei Gegner, jagen drei weitere Strahlen auf die nächsten Gegner los.','When one Q hits two enemies, three more beams rush at the closest enemies.',
  {cast:(g, o, next) => next(plus(o,{touch:() => { if ((o.round.hits = (o.round.hits || 0)+1)!==2) return
    g.near(g.hero,760).slice(0,3).forEach((x, i) => later(g,.08+i*.09,() => g.shoot(angle(g.hero,x),{part:.6*o.part,r:.8*g.by('q','wide')}))) }}))})

// --- Bulwark: a stomp around you --------------------------------------------------------------------------

const bulwark = (...a) => row('bulwark',...a)
bulwark(1,'wave','Erdwelle','Earth Wave','Der Stampfer schickt eine Welle nach vorn, die durch alle Gegner rollt.','The stomp sends a wave forward that rolls through all enemies.',
  {cast:(g, o, next) => { next(o); g.shoot(o.a,{part:1.05*o.part,r:34,speed:560,left:.85,c:'#aebcf5',look:'wave'}) }})
bulwark(1,'leap','Sprungstampfer','Leaping Stomp','Du springst erst in Richtung der Maus und stampfst dann. In der Luft trifft dich nichts.','You leap towards the mouse first and stomp then. Nothing hits you in the air.',
  {cast:(g, o, next) => { if (!o.main) return next(o); const h = g.hero, far = clamp(dist(h,o.pos),30,190); h.dash = {a:o.a,speed:far/.2,left:.2}; h.safe = Math.max(h.safe,.26); g.goal = null; later(g,.2,() => next(part(o,1.3))) }})
bulwark(1,'quake','Nachbeben','Aftershock','Eine halbe Sekunde später bebt derselbe Ort noch einmal, etwas größer.','Half a second later the same place quakes once more, a little larger.',
  {cast:(g, o, next) => { next(o); const at = o.at ?? here(g); later(g,.5,() => next(part(o,.55,{at,size:1.2*(o.size ?? 1),again:true}))) }})
bulwark(1,'tow','Sog','Undertow','Kurz vor dem Stampfer zieht es alle Gegner in der Nähe zu dir.','Just before the stomp all enemies nearby are pulled to you.',
  {cast:(g, o, next) => { pull(g,g.hero,1.8*g.by('q','size'),150); g.spark(g.hero.x,g.hero.y,'#aebcf5',1.8*g.by('q','size'),.24,'mark'); later(g,.2,() => next(o)) }})
bulwark(1,'shards','Steinkranz','Ring of Stones','Neun Felsbrocken fliegen in alle Richtungen davon.','Nine lumps of rock fly off in all directions.',
  {cast:(g, o, next) => { next(o); for (let i = 0; i<9; i++) g.shoot(o.a+i/9*TAU,{part:.55*o.part,r:8,speed:720,left:.5,c:'#b9b2d8'}) }})
bulwark(2,'daze','Erschütterung','Concussion','Getroffene Gegner sind kurz betäubt. Bosse werden nur langsamer.','Enemies you hit are stunned for a moment. Bosses only get slower.',
  {on:{land:(g, o) => { if (o.dazed>g.time) return; o.dazed = g.time+2.5; g.stun(o,.75) }}})
bulwark(2,'spikes','Stachelschild','Spiked Shield','Wirst du getroffen, solange dein Schild hält, schlägt es auf alle in der Nähe zurück.','When you are hit while your shield holds, it strikes back at everyone nearby.',
  {on:{hurt:(g, n, b) => { if (g.hero.guard>0 && !(b.t>g.time)) { b.t = g.time+.4; later(g,0,() => g.blast(g.hero.x,g.hero.y,150,1.1*force(g),'item','#d9ecff')) } return n }}})
bulwark(2,'iron','Eisenhaut','Iron Skin','Jeder getroffene Gegner gibt dir 5 Sekunden lang 5 Armor, höchstens 60.','Every enemy you hit gives you 5 Armor for 5 seconds, up to 60.',
  {on:stack(12,5,(v, n) => { v.ar += 5*n })})
bulwark(3,'shatter','Schildbruch','Shield Burst','Endet dein Schild oder bricht er, platzt er und verletzt alle um dich.','When your shield ends or breaks it bursts and hurts everyone around you.',
  {on:{tick:(g, b) => { const h = g.hero; if (h.guard>0) { b.most = Math.max(b.most || 0,h.guard); return } if (!b.most) return; const n = 1.1*force(g)+.5*b.most; b.most = 0; g.say('boom'); g.blast(h.x,h.y,175,n,'item','#d9ecff') }}})
bulwark(3,'colossus','Koloss','Colossus','Q trifft 80 % härter und viel weiter, braucht aber 25 % länger.','Q hits 80% harder and much farther, but takes 25% longer.',
  {cast:(g, o, next) => next(part(o,1.8,{size:1.35*(o.size ?? 1)})),on:{cast:(g, b, key) => { if (key==='q') g.hero.cd.q *= 1.25 }}})
bulwark(3,'stampede','Stampede','Stampede','Nach jedem Q stampfst du 3 Sekunden lang bei jedem Schritt weiter.','After every Q you keep stomping with every step for 3 seconds.',
  {show:'walk',on:{cast:(g, b, key) => { if (key==='q') { b.left = 3; b.way = 60 } },tick:(g, b, dt) => { b.left = Math.max(0,(b.left || 0)-dt) },
    walk:(g, b, gone) => { if (b.left>0 && (b.way += gone)>85) { b.way = 0; g.kit.q(g,{a:0,part:.3,size:.72,again:true,round:{}}) } }}})

// --- Rune Weaver: an orb that bursts --------------------------------------------------------------------------

const weaver = (...a) => row('weaver',...a), rune = '#cf9bff'
weaver(1,'triple','Dreifachrune','Triple Rune','Drei Kugeln fliegen auseinander. Jede macht 60 % des Schadens.','Three orbs fly apart. Each deals 60% of the damage.',
  {cast:(g, o, next) => { for (const k of [0,-.27,.27]) next(part(o,.6,{a:o.a+k,again:o.again || !!k})) }})
weaver(1,'ghost','Geisterkugel','Ghost Orb','Die Kugel fliegt durch alle Gegner hindurch und platzt an jedem mit 75 % des Schadens.','The orb flies through all enemies and bursts at each with 75% of the damage.',
  {cast:(g, o, next) => next(part(plus(o,{single:false}),.75))})
weaver(1,'trap','Runenfalle','Rune Trap','Wo die Kugel platzt, bleibt eine Rune liegen. Sie platzt, sobald ein Gegner darauf tritt.','Where the orb bursts a rune stays behind. It bursts as soon as an enemy steps on it.',
  {cast:(g, o, next) => next(burst(o,(at, r, n) => { if (g.pets.filter(p => p.kind==='rune').length>7) return
    let arm = .55
    g.pets.push({kind:'rune',c:rune,x:at.x,y:at.y,r:.7*r,left:5,tick:(g, p, dt) => { if ((arm -= dt)<=0 && g.near(p,.45*p.r).length) p.left = 0 },end:(g, p) => g.blast(p.x,p.y,1.15*r,.75*n*g.qDamage(),'q',rune)}) }))})
weaver(1,'seeker','Suchkugel','Seeking Orb','Die Kugel fliegt weiter und lenkt von selbst zum nächsten Gegner. Sie trifft 35 % härter.','The orb flies farther and steers to the closest enemy on its own. It hits 35% harder.',
  {cast:(g, o, next) => next(part(plus(o,{seek:7,left:1.5,speed:720}),1.35))})
weaver(1,'heavy','Schwere Kugel','Heavy Orb','Die Kugel ist langsam, platzt aber riesig und zieht alle zur Mitte.','The orb is slow, but it bursts in a huge circle and pulls everyone to the middle.',
  {cast:(g, o, next) => next(burst({...plus(o,{speed:600,left:1.4,wide:1.5}),size:1.55*(o.size ?? 1)},(at, r) => pull(g,at,1.2*r,90)))})
weaver(2,'flow','Runenfluss','Rune Flow','Trifft eine Kugel mindestens drei Gegner, ist Q 40 % früher wieder bereit.','When an orb hits at least three enemies, Q is ready again 40% sooner.',
  {cast:(g, o, next) => next(burst(o,(at, r, n, strong, all) => { if (all.size>2 && !o.round.flown) { o.round.flown = true; g.hero.cd.q *= .6 } }))})
weaver(2,'hex','Fluchmal','Hex','Getroffene Gegner explodieren, wenn sie in den nächsten 3 Sekunden fallen.','Enemies you hit explode when they fall within the next 3 seconds.',
  {on:{land:(g, o) => { o.hex = g.time+3 },kill:(g, o) => { if (o.hex>g.time || o.landed===g.time) later(g,.06,() => g.blast(o.x,o.y,84,.9*force(g),'item',rune)) }}})
weaver(2,'word','Machtwort','Word of Power','Jeder getroffene Gegner gibt dir bis zum Ende der Welle 2 Ability Power, höchstens 80.','Every enemy you hit gives you 2 Ability Power until the wave ends, up to 80.',
  {on:{land:(g, o, b) => { if ((b.n || 0)<40) { b.n = (b.n || 0)+1; g.dirty = true } },wave:(g, b) => { b.n = 0; g.dirty = true },stat:(v, b) => { v.ap += 2*(b.n || 0) }}})
weaver(3,'third','Dritter Schlag','Third Stroke','Schon jedes dritte Q ist stark, und dann dreimal so stark statt doppelt.','Every third Q is already a strong one, and three times as strong instead of twice.',{})
weaver(3,'rain','Runenregen','Rune Rain','Deine starken Kugeln lassen sechs Runen vom Himmel regnen.','Your strong orbs make six runes rain from the sky.',
  {cast:(g, o, next) => next(burst(o,(at, r, n, strong) => { if (strong) for (let i = 0; i<6; i++) { const p = i ? g.point(at.x+Math.cos(i*1.26)*95,at.y+Math.sin(i*1.26)*95) : {x:at.x,y:at.y}; later(g,.18+i*.1,() => { g.spark(p.x,p.y,rune,58,.3,'star'); g.blast(p.x,p.y,62,.32*n*g.qDamage(),'q',rune) }) } }))})
weaver(3,'fission','Zellteilung','Fission','Beim Platzen fliegen fünf kleine Kugeln weiter.','When it bursts five small orbs fly on.',
  {cast:(g, o, next) => next(burst(o,(at, r, n, strong, all) => { for (let i = 0; i<5; i++) g.shoot(o.a+i/5*TAU,{part:.45*n,single:true,x:at.x,y:at.y,r:6,c:rune,speed:720,left:.4,met:new Set(at.id ? [at] : [])}) }))})

// --- Blade Dancer: a dash through everyone ------------------------------------------------------------------------

const dancer = (...a) => row('dancer',...a)
const goal = (g, o) => g.ahead(g.hero,o.a,g.by('q','far')*(o.far ?? (g.has('dancer-long') ? 1.4 : 1)),g.hero.r)
dancer(1,'double','Doppelsprung','Double Dash','Nach einem Q kannst du gleich noch einmal springen. Jeder Sprung macht 85 % des Schadens.','After a Q you can dash once more right away. Each dash deals 85% of the damage.',
  {show:'again',cast:(g, o, next) => next(part(o,.85)),on:{cast:(g, b, key) => { if (key!=='q') return; const h = g.hero
    if (b.left>0) { h.cd.q = Math.max(.2,b.rest-1.2+b.left); b.left = 0 } else { b.rest = h.cd.q; b.left = 1.2; h.cd.q = .24 } },
    tick:(g, b, dt) => { if (b.left>0 && (b.left -= dt)<=0) g.hero.cd.q = Math.max(g.hero.cd.q,b.rest-1.2) }}})
dancer(1,'whirl','Wirbelschritt','Whirling Step','Am Ende drehst du dich und triffst alles um dich herum.','At the end you spin and hit everything around you.',
  {cast:(g, o, next) => { next(o); if (o.main) later(g,.21,() => { g.say('q'); g.blast(g.hero.x,g.hero.y,96,.6*o.part*g.qDamage(),'q','#ffc2cf') }) }})
dancer(1,'fan','Klingenfächer','Fan of Blades','Beim Absprung fliegen fünf Klingen nach vorn.','As you take off five blades fly ahead.',
  {cast:(g, o, next) => { for (let i = -2; i<3; i++) g.shoot(o.a+i*.2,{part:.28*o.part,r:6,speed:860,left:.5,c:'#ffc2cf'}); next(o) }})
dancer(1,'shadow','Schattenklinge','Shadow Blade','Ein Schatten wiederholt deinen Schnitt kurz darauf mit 75 % des Schadens.','A shadow repeats your cut a moment later with 75% of the damage.',
  {cast:(g, o, next) => { const from = here(g), to = goal(g,o); next(o); later(g,.5,() => { g.say('hit'); slash(g,from,to,.75*o.part,o.round,o.wide,'#c9a2ff') }) }})
dancer(1,'long','Weiter Schnitt','Long Cut','Du springst 40 % weiter, und der Schnitt ist viel breiter.','You dash 40% farther, and the cut is much wider.',
  {cast:(g, o, next) => next(part(o,1.15,{far:1.4,wide:56}))})
dancer(2,'bleed','Blutung','Bleeding','Getroffene Gegner bluten zwei Sekunden lang nach.','Enemies you cut keep bleeding for two seconds.',
  {on:{land:(g, o) => { if (o.bled>g.time) return; o.bled = g.time+2; for (let i = 1; i<6; i++) g.plans.push({o,left:.4*i,run:() => g.harm(o,.18*force(g),'item')}) }}})
dancer(2,'rhythm','Im Takt','In Rhythm','Nach jedem Q sind deine nächsten zwei Angriffe schneller und treffen 60 % härter.','After every Q your next two attacks are faster and hit 60% harder.',
  {show:'aa',on:{cast:(g, b, key) => { if (key==='q') { b.n = 2; g.hero.cd.aa = 0 } },shot:(g, o, b) => { if (b.n>0) { b.n--; b.hot = (b.hot || 0)+1; g.hero.cd.aa *= .4 } },strong:(g, o, b) => b.hot>0 ? (b.hot--,1.6) : 1}})
dancer(2,'wind','Rückenwind','Tailwind','Jeder getroffene Gegner macht dich 4 Sekunden lang 5 % schneller, höchstens 40 %. Das macht auch Q stärker.','Every enemy you cut makes you 5% faster for 4 seconds, up to 40%. That makes Q stronger as well.',
  {on:stack(8,4,(v, n) => { v.ms += 5*n })})
dancer(3,'reset','Kein Halten','No Stopping','Besiegt dein Q einen Gegner, ist es sofort wieder bereit.','When your Q defeats an enemy it is ready again at once.',
  {on:{kill:(g, o, b) => { if (g.time-(o.landed ?? -9)>.45 || b.t>g.time) return; b.t = g.time+.5; later(g,.02,() => { g.hero.cd.q = Math.min(g.hero.cd.q,.2) }) }}})
dancer(3,'mirror','Spiegeltanz','Mirror Dance','Am Ziel ziehen zwei Spiegelbilder ein Kreuz aus Schnitten.','Where you land two reflections cut a cross.',
  {cast:(g, o, next) => { const end = goal(g,o); next(o); later(g,.21,() => { const to = o.main ? here(g) : end; for (const s of [-1,1]) slash(g,ahead(to,o.a+s*.8,-120),ahead(to,o.a+s*.8,120),.5*o.part,o.round,30,'#ffd0da') }) }})
dancer(3,'death','Hauch des Todes','Breath of Death','Je weniger Health ein Gegner hat, desto härter trifft Q, bis zu doppelt so hart.','The less Health an enemy has the harder Q hits, up to twice as hard.',
  {on:{mul:(g, o, b, kind) => isQ(g,kind) ? 2-Math.max(0,o.hp)/o.max : 1}})

// --- Swarm Caller: beetles --------------------------------------------------------------------------------------------

const swarm = (...a) => row('swarm',...a)
swarm(1,'stag','Hirschkäfer','Stag Beetles','Halb so viele Käfer, aber sie sind groß und beißen mehr als doppelt so hart.','Half as many beetles, but they are large and bite more than twice as hard.',
  {cast:(g, o, next) => next({...o,many:.5}),hatch:(g, p) => { p.k *= 2.3; p.big = 1.7 }})
swarm(1,'brood','Große Brut','Large Brood','Drei Käfer mehr. Jeder beißt etwas schwächer.','Three more beetles. Each bites a little weaker.',
  {cast:(g, o, next) => next({...o,more:3}),hatch:(g, p) => { p.k *= .8; p.big = .85 }})
swarm(1,'fireflies','Glühwürmchen','Fireflies','Deine Käfer schießen aus der Ferne, statt zu beißen.','Your beetles shoot from afar instead of biting.',
  {hatch:(g, p) => { p.shoots = true; p.k *= 1.15; p.c = '#e9ff9a' }})
swarm(1,'leapers','Sprungkäfer','Leaping Beetles','Deine Käfer springen Gegner an. Der erste Biss ist viel stärker und trifft auch alle daneben.','Your beetles leap at enemies. The first bite is much stronger and also hits everyone beside them.',
  {hatch:(g, p) => { p.leaps = true }})
swarm(1,'shell','Panzerkäfer','Armoured Beetles','Jeder Käfer fängt einen Schuss ab und beißt 20 % härter.','Every beetle catches one shot and bites 20% harder.',
  {hatch:(g, p) => { p.shell = true; p.k *= 1.2 }})
swarm(2,'acid','Säure','Acid','Jeder Biss frisst sich durch die Armor von Gegnern, bis die Hälfte weg ist.','Every bite eats through the Armor of enemies until half of it is gone.',
  {on:{land:(g, o) => { o.rust = Math.max(o.rust || 0,Math.min(.5,(o.rust || 0)+.09)) }}})
swarm(2,'eggs','Eiablage','Egg Laying','Aus der Hälfte der Gegner, die ein Käfer besiegt, schlüpft ein neuer.','Half of the enemies a beetle defeats hatch a new one.',
  {on:{kill:(g, o) => { if (g.biting && g.chance(.5)) g.bug(o.x,o.y,1,6,true) }}})
swarm(2,'tough','Zähe Käfer','Tough Beetles','Deine Käfer leben 2,5 Sekunden länger.','Your beetles live 2.5 seconds longer.',
  {hatch:(g, p) => { p.left += 2.5 }})
swarm(3,'pop','Platzkäfer','Bursting Beetles','Am Ende seines Lebens platzt jeder Käfer.','At the end of its life every beetle bursts.',
  {hatch:(g, p) => { p.end = (g, p) => g.blast(p.x,p.y,66,1.1*force(g)*Math.min(2,p.k),'item','#b4e08c') }})
swarm(3,'frenzy','Raserei','Frenzy','Mit jedem lebenden Käfer beißen alle 5 % härter.','With every living beetle all of them bite 5% harder.',
  {on:{mul:g => g.biting ? 1+.05*g.pets.filter(p => p.kind==='bug').length : 1}})
swarm(3,'princess','Kleine Königin','Little Queen','Mit jedem Q schlüpft auch eine kleine Königin, die dreimal so hart beißt. Höchstens zwei leben zugleich.','Every Q also hatches a little queen that bites three times as hard. At most two live at once.',
  {cast:(g, o, next) => { next(o); if (!o.main || g.pets.filter(p => p.queen).length>1) return; const at = ahead(g.hero,o.a,40), p = g.bug(at.x,at.y,3,9,true); if (p) { p.queen = true; p.big = 2.3 } }})

// --- Time Walker: a beam with a time bubble at its end ------------------------------------------------------------------------

const time = (...a) => row('time',...a), hour = '#d9b8ff'
time(1,'road','Zeitstraße','Time Road','Der Strahl lässt auf seinem Weg zwei kleinere Zeitblasen zurück und trifft 20 % härter.','The beam leaves two smaller time bubbles along its way and hits 20% harder.',
  {cast:(g, o, next) => { const from = start(g,o); next(part(plus(o,{over:b => { if (o.main) for (const k of [.36,.68]) g.bubble({x:from.x+(b.x-from.x)*k,y:from.y+(b.y-from.y)*k},.62) }}),1.2)) }})
time(1,'rewind','Rückspulen','Rewind','Am Ende dreht der Strahl um und trifft auf dem Rückweg noch einmal.','At its end the beam turns around and hits again on its way back.',
  {cast:(g, o, next) => next(plus(o,{back:.8,turnAt:.02}))})
time(1,'still','Stillstand','Standstill','Wo die Zeitblase entsteht, stehen alle Gegner kurz still. Bosse werden nur langsamer.','Where the time bubble appears all enemies stand still for a moment. Bosses only get slower.',
  {bubble:(g, p) => { for (const o of g.near(p,p.r)) g.stun(o,1) }})
time(1,'aim','Zeitsprung','Time Skip','Der Strahl endet genau dort, wo deine Maus ist. Er trifft 40 % härter, und die Zeitblase ist 35 % größer.','The beam ends exactly where your mouse is. It hits 40% harder, and the time bubble is 35% larger.',
  {cast:(g, o, next) => next(part(plus(o,{left:clamp(dist(start(g,o),o.pos)/1030,.07,.75)}),1.4,{size:1.35*(o.size ?? 1)}))})
time(1,'scissors','Zeitschere','Time Scissors','Zwei Strahlen kreuzen sich dort, wo du hinzielst, jeder mit eigener Zeitblase. Jeder macht 80 % des Schadens.','Two beams cross where you aim, each with a time bubble of its own. Each deals 80% of the damage.',
  {cast:(g, o, next) => { const far = clamp(dist(start(g,o),o.pos),90,210); for (const s of [-1,1]) next(part(plus(o,{side:-s*far*Math.sin(.24)}),.8,{a:o.a+s*.24,size:.85*(o.size ?? 1)})) }})
time(2,'decay','Zerfall','Decay','Zeitblasen verletzen alle, die darin stehen.','Time bubbles hurt everyone who stands in them.',
  {bubble:(g, p) => { let wait = .2; p.tick = (g, p, dt) => { if ((wait -= dt)>0) return; wait = .4; for (const o of g.near(p,p.r)) g.harm(o,.28*force(g),'item') } }})
time(2,'thief','Zeitdieb','Time Thief','Jeder getroffene Gegner bringt Flash und deine Items 0,3 Sekunden früher zurück.','Every enemy you hit brings Flash and your items back 0.3 seconds sooner.',
  {on:{land:g => { for (const k of ['d',...g.tools()]) g.hero.cd[k] -= .3 }}})
time(2,'age','Alterung','Ageing','Gegner in Zeitblasen nehmen 22 % mehr Schaden.','Enemies in time bubbles take 22% more damage.',
  {on:{mul:(g, o) => g.pets.some(p => p.kind==='slow' && dist(p,o)<p.r) ? 1.22 : 1}})
time(3,'own','Eigenzeit','Time of Your Own','In deinen Zeitblasen läufst du 30 % schneller und greifst 50 % schneller an.','Inside your time bubbles you walk 30% faster and attack 50% faster.',
  {on:{tick:(g, b) => { const on = g.pets.some(p => p.kind==='slow' && dist(p,g.hero)<p.r+g.hero.r); if (on!==!!b.on) { b.on = on; g.dirty = true } },stat:(v, b) => { if (b.on) { v.ms += 30; v.as += 50 } }}})
time(3,'collapse','Kollaps','Collapse','Am Ende fällt jede Zeitblase in sich zusammen, zieht alle zur Mitte und trifft sie hart.','At its end every time bubble collapses, pulls everyone to the middle and hits them hard.',
  {bubble:(g, p) => { p.end = (g, p) => { pull(g,p,p.r,60); g.say('boom'); g.blast(p.x,p.y,1.1*p.r,1.4*g.qDamage(),'q',hour) } }})
time(3,'deja','Déjà-vu','Déjà Vu','Eineinhalb Sekunden später passiert dein Q an derselben Stelle noch einmal, mit 80 % des Schadens.','One and a half seconds later your Q happens again at the same place, with 80% of the damage.',
  {cast:(g, o, next) => { const at = here(g); next(o); if (o.main) later(g,1.5,() => next(part(plus(o,at),.8))) }})

export const talents = list
export const talentOf = Object.fromEntries(list.map(i => [i.id,i]))

// --- Choosing ---------------------------------------------------------------------------------------------------------------

// Three to choose from, if your level allows a new one. At least one belongs to your figure alone.
export function offer(g) {
  const step = g.talents.length
  if (step>=talentAt.length || g.hero.level<talentAt[step]) return false
  if (g.offer) return true
  const open = list.filter(i => i.step===step+1 && (!i.who || i.who===g.kit.id)), out = []
  const draw = from => { const i = g.pick(from.filter(i => !out.includes(i))); out.push(i) }
  draw(open.filter(i => i.who))
  while (out.length<3) draw(open)
  g.offer = out.map(i => i.id).sort(() => g.random()-.5)
  return true
}
