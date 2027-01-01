// Items that belong together. While you carry all of them they do something extra. The file in the lobby
// gives hints, and the shop marks an item that fits to what you carry.
//
// One row: the items, German name, English name, then one or more effects. An effect knows what it
// does and how to say it, so text and numbers can not drift apart. In there b is the counter of the combo.
import { byId, lean, pure, rabbit, still, thick, tower, train } from './craft.js'
import { TAU, ahead, angle, clamp, cooldown, dist } from './math.js'

// Two items that were melted together are one in the bag, but both of them count: b and b.mate.
export const inside = bag => bag.flatMap(b => b.mate ? [b,b.mate] : [b])

const num = n => String(n).replace('.',',')
const th = n => n+(n===1 ? 'st' : n===2 ? 'nd' : n===3 ? 'rd' : 'th')
const power = g => (20+1.2*g.wave+.5*g.v.ad+.6*g.v.ap)*(1+g.v.amp/100) // what one small hit of a combo does
// Every part says how strong it is: a moment how often it comes in ten seconds, an effect about how many
// percent stronger it makes you if it comes once in that time. So the lightning in the bag can show it.
const worth = (k, e) => Object.assign(e,{k})
const rested = (g, b, wait) => { if (b.rest>g.time) return false; b.rest = g.time+wait; return true }
const nth = (b, n) => { b.n = ((b.n || 0)+1)%n; return !b.n }
const spot = g => g.near(g.hero,520)[0] ?? g.hero
const one = (g, p, o) => o?.hp>0 ? o : g.near(p,420)[0] // the enemy it is about, or the closest one
const busy = (g, o) => g.warns.some(w => w.o===o) // it has just announced an attack
const secs = n => [`${num(n)} ${n===1 ? 'Sekunde' : 'Sekunden'}`,`${n} ${n===1 ? 'second' : 'seconds'}`]

// --- When it happens -----------------------------------------------------------------------------------

// Each one answers with its words and with the hook that calls run(g, b, place, enemy)
const hit = n => worth(20/n,[n===1 ? 'Bei jedem Angriff' : `Bei jedem ${n}. Angriff`,n===1 ? 'With every attack' : `With every ${th(n)} attack`,run => ({hit:(g, o, b, _, at) => { if (n===1 || nth(b,n)) run(g,b,at,o) }})])
const crit = worth(5,['Bei kritischen Treffern','On critical hits',run => ({hit:(g, o, b, _, at, crit) => { if (crit && rested(g,b,.5)) run(g,b,at,o) }})])
const skill = n => worth(12/n,[`Bei jedem ${n}. Treffer deiner Fähigkeiten`,`With every ${th(n)} hit of your abilities`,run => ({skill:(g, o, b) => { if (rested(g,b,.06) && nth(b,n)) run(g,b,{x:o.x,y:o.y},o) }})])
const cast = n => worth(5/n,[n===1 ? 'Bei jeder Fähigkeit' : `Bei jeder ${n}. Fähigkeit`,n===1 ? 'With every ability' : `With every ${th(n)} ability`,run => ({cast:(g, b) => { if (n===1 || nth(b,n)) run(g,b,spot(g)) }})])
const flash = worth(.9,['Nach jedem Flash','After every Flash',run => ({flash:(g, b) => run(g,b,g.hero)})])
const kill = n => worth(8/n,[n===1 ? 'Bei jedem Kill' : `Bei jedem ${n}. Kill`,n===1 ? 'With every kill' : `With every ${th(n)} kill`,run => ({kill:(g, o, b) => { if (n===1 || nth(b,n)) run(g,b,{x:o.x,y:o.y},o) }})])
const hurt = worth(2,['Wirst du getroffen,','When you are hit,',run => ({wounded:(g, b) => { if (rested(g,b,1)) run(g,b,g.hero) }})])
const time = n => worth(10/n,[`Alle ${n} Sekunden`,`Every ${n} seconds`,run => ({tick:(g, b, dt) => { b.t = (b.t ?? n)-dt; if (b.t>0 || g.wait) return; b.t = n; run(g,b,spot(g)) }})])
const wave = worth(.4,['Zu Beginn jeder Welle','At the start of every wave',run => ({wave:(g, b) => run(g,b,g.hero)})])
const clear = worth(.4,['Nach jeder Welle','After every wave',run => ({clear:(g, b) => run(g,b,g.hero)})])
const low = worth(.2,['Fällst du unter 30 % Health, einmal pro Welle','If you fall below 30% Health, once per wave,',run => ({wave:(g, b) => { b.used = false },low:(g, b) => { if (!b.used) { b.used = true; run(g,b,g.hero) } }})])
const first = worth(7,['Beim ersten Angriff auf jeden Gegner','With your first attack on every enemy',run => ({hit:(g, o, b, _, at) => { o.greeted ??= new Set(); if (o.greeted.has(b)) return; o.greeted.add(b); run(g,b,at,o) }})])
const swap = worth(5,['Greifst du einen anderen Gegner an als zuletzt,','When you attack another enemy than last time,',run => { const last = new WeakMap(); return {hit:(g, o, b, _, at) => { const other = o!==last.get(b); last.set(b,o); if (other && rested(g,b,.5)) run(g,b,at,o) }} }])
const poke = worth(3,['Triffst du einen Gegner, der gerade ausholt,','When you hit an enemy that is winding up,',run => { const f = (g, o, b) => { if (busy(g,o) && rested(g,b,.8)) run(g,b,{x:o.x,y:o.y},o) }; return {hit:f,skill:f} }])
const elite = worth(.8,['Fällt ein Elite-Gegner oder ein Boss,','When an elite enemy or a boss falls,',run => ({kill:(g, o, b) => { if (o.elite || o.boss) run(g,b,{x:o.x,y:o.y},o) }})])
const miss = worth(3,['Verfehlt dich etwas nur knapp,','When something only just misses you,',run => ({close:(g, b) => { if (rested(g,b,1)) run(g,b,g.hero) }})])
const stand = n => worth(5/n,[`Stehst du ${secs(n)[0]} still,`,`When you stand still for ${secs(n)[1]},`,run => ({tick:(g, b, dt) => { b.s = still(g) && !g.wait ? (b.s || 0)+dt : 0; if (b.s<n) return; b.s = 0; run(g,b,spot(g)) }})])
const calm = n => worth(7/n,[`Trifft dich ${secs(n)[0]} lang nichts,`,`When nothing hits you for ${secs(n)[1]},`,run => ({tick:(g, b, dt) => { if (g.wait) return; b.c = (b.c || 0)+dt; if (b.c<n) return; b.c = 0; run(g,b,spot(g)) },wounded:(g, b) => { b.c = 0 }})])
const ult = worth(.4,['Bei jeder Ult','With every ultimate',run => ({cast:(g, b, key) => { if (key==='r') run(g,b,spot(g)) }})])

// --- What happens ---------------------------------------------------------------------------------------

const burst = (k = 1.6, r = 95) => worth(5*k,['knallt es, und alles daneben wird verletzt','a blast hurts everything nearby',(g, b, p) => { g.blast(p.x,p.y,r,power(g)*k,'item','#ffdc94') }])
const chain = (n = 4) => worth(.7*n,[`springt ein Blitz auf bis zu ${n} Gegner`,`lightning jumps to up to ${n} enemies`,(g, b, p) => { g.chain(p,power(g)*1.25,n,240,'item',.92) }])
const stars = (n = 2) => worth(4*n,[`fallen ${n} Sterne auf Gegner`,`${n} stars fall on enemies`,g => { for (const o of g.near(g.hero,560).slice(0,n)) { g.fx.push({kind:'star',x:o.x,y:o.y,r:52,c:'#cf9bff',end:.3,left:.3}); g.blast(o.x,o.y,54,power(g)*1.5,'item','#cf9bff') } }])
const sparks = (n = 4) => worth(n,[`fliegen ${n} Funken auf Gegner`,`${n} sparks fly at enemies`,(g, b, p) => { const list = g.near(p,420); for (let i = 0; i<n && list.length; i++) g.bolt(list[i%list.length],{x:p.x,y:p.y,speed:520,r:4,c:'#ffd68a',land:x => g.harm(x,power(g)*.75,'item')}) }])
const heal = n => worth(1.2*n,[`heilst du ${n} % deiner Health`,`you heal ${n}% of your Health`,g => g.heal(n/100*g.hero.max,n<4)])
const guard = n => worth(.8*n,[`bekommst du einen Schild über ${n} % deiner Health`,`you get a shield worth ${n}% of your Health`,g => g.guard(n/100*g.hero.max,5)])
const stun = n => worth(5*n,[`erstarrt der nächste Gegner für ${num(n)} ${n===1 ? 'Sekunde' : 'Sekunden'}`,`the closest enemy freezes for ${n} ${n===1 ? 'second' : 'seconds'}`,(g, b, p, o) => { const x = o?.hp>0 ? o : g.near(p,360)[0]; if (x) { g.stun(x,n); g.spark(x.x,x.y,'#9deeff',34,.3) } }])
const chill = n => worth(n/10,[`werden alle Gegner in der Nähe ${n} % langsamer`,`all enemies nearby become ${n}% slower`,(g, b, p) => { g.spark(p.x,p.y,'#9deeff',170,.35); for (const o of g.near(p,170)) g.chill(o,n/100,2) }])
const burn = n => worth(1.5*n,[`brennt alles in der Nähe und verliert ${n} % Health pro Sekunde`,`everything nearby burns and loses ${n}% Health per second`,(g, b, p) => { g.spark(p.x,p.y,'#ff9a5c',130,.3,'burst'); for (const o of g.near(p,130)) g.burn(o,n/100,3) }])
const bugs = (n = 1) => worth(8*n,[n===1 ? 'schlüpft ein Käfer, der für dich kämpft' : `schlüpfen ${n} Käfer, die für dich kämpfen`,n===1 ? 'a beetle hatches and fights for you' : `${n} beetles hatch and fight for you`,(g, b, p) => { for (let i = 0; i<n; i++) g.bug(p.x+i*12-6,p.y,1.6,6) }])
const ready = worth(8,['ist dein Q sofort bereit','your Q is ready at once',g => { g.hero.cd.q = 0 }])
const soon = n => worth(8*n,[`sind deine Fähigkeiten ${num(n)} ${n===1 ? 'Sekunde' : 'Sekunden'} früher bereit`,`your abilities are ready ${n} ${n===1 ? 'second' : 'seconds'} sooner`,g => { for (const k of ['q','r',...g.tools(true)]) g.hero.cd[k] -= n }])
const dash = n => worth(4*n,[`ist Flash ${num(n)} Sekunden früher bereit`,`Flash is ready ${n} seconds sooner`,g => { g.hero.cd.d -= n }])
const core = (n = 1) => worth(40*n,[n===1 ? 'bekommst du einen Kern' : `bekommst du ${n} Kerne`,n===1 ? 'you get a core' : `you get ${n} cores`,(g, b, p) => g.core(n,p.x,p.y-30,true)])
const coins = n => worth((n+60)/12,[`bekommst du ${n} Punkte und dazu 2 für jede Welle`,`you get ${n} points plus 2 for every wave`,(g, b, p) => g.gain(n+2*g.wave,p.x,p.y-20)])
const rage = (n, s = 4) => worth(n*s/12,[`machst du ${s} Sekunden lang ${n} % mehr Schaden`,`you deal ${n}% more damage for ${s} seconds`,(g, b) => { b.rage = g.time+s },{mul:(g, o, b) => b.rage>g.time ? 1+n/100 : 1}])
const haste = (n, s = 4) => worth(n*s/20,[`greifst du ${s} Sekunden lang ${n} % schneller an`,`you attack ${n}% faster for ${s} seconds`,(g, b) => { b.fast = s; g.dirty = true },{stat:(v, b) => { if (b.fast>0) v.as += n },tick:(g, b, dt) => { if (b.fast>0 && (b.fast -= dt)<=0) g.dirty = true }}])
const slow = worth(7,['vergeht die Zeit dort 2 Sekunden lang nur halb so schnell','time passes only half as fast there for 2 seconds',(g, b, p) => { g.pets.push({kind:'slow',...g.point(p.x,p.y),r:105,left:2}) }])
const echo = worth(6,['kommt dein Q gleich noch einmal mit halber Kraft','your Q comes again with half its power',g => g.echoQ(.5,.2)])
const beam = worth(5,['schießt ein Strahl durch alle Gegner in einer Linie','a beam shoots through all enemies in a line',(g, b, p, o) => {
  const x = o?.hp>0 ? o : g.near(g.hero,700)[0]
  if (!x) return
  const q = ahead(g.hero,angle(g.hero,x),620)
  g.fx.push({kind:'streak',x:g.hero.x,y:g.hero.y,tx:q.x,ty:q.y,c:'#eafffb',end:.3,left:.3})
  for (const y of g.along(g.hero,q,16)) g.harm(y,power(g)*1.7,'item')
}])
const fire = c => worth(9,['bleibt dort 3 Sekunden lang eine Wolke, die Gegner verletzt','a cloud that hurts enemies stays there for 3 seconds',(g, b, p) => {
  let wait = 0
  g.pets.push({kind:'mist',c,x:p.x,y:p.y,r:70,left:3,tick:(g, z, dt) => { if ((wait -= dt)>0) return; wait = .5; for (const o of g.near(z,z.r)) g.harm(o,power(g)*.45,'item') }})
}])
const pull = worth(4,['zieht es alle Gegner in der Nähe zusammen','all enemies nearby are pulled together',(g, b, p) => { const at = {x:p.x,y:p.y}; g.spark(at.x,at.y,'#d6b8ff',180,.35); for (const o of g.near(at,190)) if (!o.boss && !o.still && !o.dash) o.dash = {...ahead(at,angle(at,o),o.r+20),speed:420,left:.4} }])
const push = worth(3,['fliegen alle Gegner in der Nähe von dir weg','all enemies nearby fly away from you',g => { g.spark(g.hero.x,g.hero.y,'#d9ecff',150,.3); for (const o of g.near(g.hero,150)) if (!o.boss && !o.still) o.dash = {...ahead(o,angle(g.hero,o),110),speed:620,left:.25} }])
const veil = worth(10,['kann dich eine Sekunde lang nichts treffen','nothing can hit you for one second',g => { g.hero.safe = Math.max(g.hero.safe,1) }])
const leaves = n => worth(.9*n,[`fliegen ${n} Klingen in alle Richtungen`,`${n} blades fly in all directions`,g => { for (let i = 0; i<n; i++) g.shoot(i/n*TAU+.3,{n:power(g)*.9,key:'item',r:6,speed:720,left:.42,c:'#e6ecff'}) }])
const wipe = worth(5,['verschwinden alle Geschosse in deiner Nähe','all shots near you disappear',g => { const near = s => dist(s,g.hero)<210; for (const s of g.shots) if (near(s)) g.spark(s.x,s.y,'#e7ddff',s.r*2.2,.25); g.shots = g.shots.filter(s => !near(s)) }])
const crack = n => worth(2.5*n,[`verliert der Gegner ${n} % seiner Health, ein Boss ein Viertel davon`,`the enemy loses ${n}% of its Health, a boss a quarter of that`,(g, b, p, o) => { const x = one(g,p,o); if (x) { g.spark(x.x,x.y,'#ffe0b8',x.r*2.2,.25,'burst'); pure(g,x,x.max*n/100*(x.boss ? .25 : 1)) } }])
let marks = 0
const mark = n => { const key = 'mark'+marks++; return worth(.15*n,[`nimmt der Gegner 4 Sekunden lang ${n} % mehr Schaden`,`the enemy takes ${n}% more damage for 4 seconds`,(g, b, p, o) => { const x = one(g,p,o); if (x) { x[key] = g.time+4; g.spark(x.x,x.y,'#ffb0b0',x.r*1.9,.25) } },{mul:(g, o) => o[key]>g.time ? 1+n/100 : 1}]) }
const tangle = n => worth(9*n,[`stehen alle Gegner in der Nähe ${secs(n)[0]} still`,`all enemies nearby stand still for ${secs(n)[1]}`,(g, b, p) => { g.spark(p.x,p.y,'#fff3dc',150,.35); for (const o of g.near(p,150)) g.stun(o,n) }])
const scare = n => worth(4*n,[`laufen alle Gegner in der Nähe ${secs(n)[0]} lang davon`,`all enemies nearby run away for ${secs(n)[1]}`,g => { g.spark(g.hero.x,g.hero.y,'#ffe0b8',190,.4); for (const o of g.near(g.hero,190)) g.scare(o,n) }])
const double = worth(6,['trifft dein nächster Angriff doppelt so hart','your next attack hits twice as hard',(g, b) => { b.big = true },{strong:(g, o, b) => { if (!b.big) return 1; b.big = false; g.spark(o.x,o.y,'#ffdc94',o.r*2.2,.25,'burst'); return 2 }}])
const letters = n => worth(2.2*n,[`fliegen ${n} Briefe zu Gegnern und explodieren`,`${n} letters fly to enemies and explode`,(g, b, p) => { const list = g.near(p,1e4); for (let i = 0; i<n && list.length; i++) g.bolt(list[i%list.length],{x:p.x,y:p.y,first:false,any:true,r:6,speed:430+i*20,c:'#fff3dc',look:'letter',land:x => g.blast(x.x,x.y,60,power(g)*.95,'item','#fff3dc')}) }])
const popcorn = n => worth(.9*n,[`fliegt Popcorn in ${n} Richtungen`,`popcorn flies in ${n} directions`,g => { g.say('pop'); for (let i = 0; i<n; i++) g.shoot(i/n*TAU+.3,{n:power(g)*.9,key:'item',r:6,speed:480,left:.6,c:'#fff3c9',look:'corn',loud:true}) }])
const boulder = worth(7,['rollt ein Felsbrocken durch alle Gegner','a boulder rolls through all enemies',(g, b, p, o) => { const x = one(g,g.hero,o); if (x) g.shoot(angle(g.hero,x),{n:power(g)*1.8,key:'item',r:12,speed:820,left:.8,c:'#c9c4dc',look:'chunk',loud:true}) }])
const anvil = worth(9,['fällt ein Amboss auf den Gegner','an anvil falls on the enemy',(g, b, p, o) => {
  const x = one(g,p,o), at = x && {x:x.x,y:x.y}
  if (!at) return
  g.fx.push({kind:'drop',id:'fallamboss',...at,end:.42,left:.42})
  g.plans.push({left:.4,run:() => { g.say('thump'); for (const o of g.near(at,72)) g.stun(o,.7); g.blast(at.x,at.y,72,power(g)*2.2,'item','#ffb87a') }})
}])
const rocket = worth(8,['steigt eine Rakete auf und explodiert über den meisten Gegnern','a rocket rises and explodes above most enemies',g => {
  g.say('rise')
  g.fx.push({kind:'rocket',x:g.hero.x,y:g.hero.y-20,end:.55,left:.55})
  g.plans.push({left:.5,run:() => {
    const o = thick(g), at = o && {x:o.x,y:o.y}
    if (!at) return
    g.fx.push({kind:'bloom',...at,r:92,c:g.pick(['#ff8fc2','#ffe07a','#8fd0ff']),end:.65,left:.65})
    g.say('boom')
    for (const x of g.near(at,92)) g.harm(x,power(g)*1.9,'item')
  }})
}])
const bunny = worth(8,['hoppelt ein Kaninchen los, und alle jagen es','a rabbit hops off and everyone hunts it',(g, b, p) => rabbit(g,p,g.random()*TAU,2,power(g)*1.8)])
const fort = worth(9,['klappt ein Turm aus Papier auf und schießt auf Gegner','a paper tower folds out and shoots at enemies',g => { const q = ahead(g.hero,(g.hero.look ?? 0)+2.6,46); tower(g,g.free(q.x,q.y,16),4,power(g)*.55) }])
const express = worth(14,['rast ein Geisterzug über das Feld','a ghost train races across the field',g => { const o = thick(g,90); if (o) train(g,clamp(o.y,40,g.height-40),g.random()<.5 ? 1 : -1,power(g)*2.6) }])
const parcel = worth(12,['fällt ein Paket vom Himmel: mit einem Herz, einem Kern oder Punkten','a parcel falls from the sky: with a heart, a core or points',g => {
  const q = ahead(g.hero,g.random()*TAU,70), p = g.free(q.x,q.y,12), x = g.random()
  g.fx.push({kind:'drop',id:'luftpost',...p,slow:true,end:.7,left:.7})
  g.plans.push({left:.68,run:() => x<.5 ? g.gems.push({kind:'heart',heal:.12,...p,left:14}) : x<.7 ? g.gems.push({...p,left:14}) : g.gain(60+4*g.wave,p.x,p.y-14)})
}])

// Puts a moment and what happens then into one effect
const when = (w, ...acts) => {
  const all = w[2]((g, b, p, o) => { for (const a of acts) a[2](g,b,p,o) })
  for (const a of acts) for (const k in a[3] ?? {}) { const f = all[k]; all[k] = f ? (...x) => { f(...x); return a[3][k](...x) } : a[3][k] }
  return {de:w[0]+' '+acts.map(a => a[0]).join(', und dann ')+'.',en:(w[1]+(w[1].endsWith(',') ? ' ' : ', ')+acts.map(a => a[1]).join(', and then ')+'.'),on:all,k:w.k*acts.reduce((n, a) => n+a.k,0)}
}
// The one item that takes the curse from another one. The item itself knows what that means.
const lift = (de, en) => worth(18,plain('Der Fluch bricht: '+de,'The curse breaks: '+en,{}))
const plain = (de, en, on) => ({de:de+'.',en:en+'.',on})

// --- What is simply true ------------------------------------------------------------------------------------

const dmg = n => worth(n,plain(`Du machst ${n} % mehr Schaden`,`You deal ${n}% more damage`,{more:v => { v.dmg *= 1+n/100 }}))
const kinds = {
  burning:['brennende Gegner','burning enemies',(g, o) => o.burnLeft>0],slowed:['verlangsamte Gegner','slowed enemies',(g, o) => o.slowLeft>0],boss:['Bosse','bosses',(g, o) => o.boss],elite:['Elite-Gegner','elite enemies',(g, o) => !!o.elite],
  full:['Gegner mit voller Health','enemies with full Health',(g, o) => o.hp>=o.max*.999],weak:['Gegner unter 35 % Health','enemies below 35% Health',(g, o) => o.hp<o.max*.35],far:['weit entfernte Gegner','enemies far away',(g, o) => dist(g.hero,o)>230],
  stuck:['Gegner, die feststecken','enemies that are stuck',(g, o) => o.stun>0],busy:['Gegner, die gerade ausholen','enemies that are winding up',busy],old:['Gegner, die schon 12 Sekunden auf dem Feld sind','enemies that have been on the field for 12 seconds',(g, o) => o.age>12],
  close:['Gegner direkt bei dir','enemies right next to you',(g, o) => dist(g.hero,o)<130+o.r],big:['große Gegner','big enemies',(g, o) => o.r>18],small:['kleine Gegner','small enemies',(g, o) => o.r<15]
}
const vs = (k, n) => worth(n*({boss:.35,full:.35,elite:.5,stuck:.35,busy:.35,old:.35}[k] ?? .6),plain(`Du machst ${n} % mehr Schaden gegen ${kinds[k][0]}`,`You deal ${n}% more damage to ${kinds[k][1]}`,{mul:(g, o) => kinds[k][2](g,o) ? 1+n/100 : 1}))
const states = {
  guard:['du einen Schild hast','you have a shield',g => g.hero.guard>0],still:['du still stehst','you stand still',g => Math.hypot(g.hero.vx,g.hero.vy)<25],run:['du läufst','you walk',g => Math.hypot(g.hero.vx,g.hero.vy)>60],
  healthy:['du über 80 % Health hast','you have more than 80% Health',g => g.hero.hp>g.hero.max*.8],hurt:['du unter halber Health bist','you are below half of your Health',g => g.hero.hp<g.hero.max*.5],clean:['dich in dieser Welle nichts getroffen hat','nothing has hit you in this wave',g => g.clean],
  rock:['du neben einem Felsen stehst','you stand next to a rock',g => g.rocks.some(k => dist(k,g.hero)<k.r+g.hero.r+44),lean],crowd:['mehr als acht Gegner auf dem Feld sind','more than eight enemies are on the field',g => g.foes.length>8],
  few:['höchstens drei Gegner auf dem Feld sind','at most three enemies are on the field',g => g.foes.length<4],wealthy:['du mehr als 1.500 Punkte hast','you have more than 1,500 points',g => g.purse>1500]
}
const rare = {hurt:.35,rock:.35,few:.45,crowd:.45,wealthy:.45}
const seen = k => states[k][3] ? {tick:states[k][3]} : {} // you see it on the field
const during = (k, n) => worth(n*(rare[k] ?? .65),plain(`Du machst ${n} % mehr Schaden, solange ${states[k][0]}`,`You deal ${n}% more damage while ${states[k][1]}`,{...seen(k),mul:g => states[k][2](g) ? 1+n/100 : 1}))
const tough = (k, n) => worth(n*(rare[k] ?? .55),plain(`Du nimmst ${n} % weniger Schaden, solange ${states[k][0]}`,`You take ${n}% less damage while ${states[k][1]}`,{...seen(k),hurt:(g, x) => states[k][2](g) ? x*(1-n/100) : x}))
const names = {ad:['Attack Damage','Attack Damage'],as:['% Attack Speed','% Attack Speed'],cr:['% Crit Chance','% Crit Chance'],ls:['% Life Steal','% Life Steal'],ap:['Ability Power','Ability Power'],ha:['% Cooldown Reduction','% Cooldown Reduction'],hp:['Health','Health'],ar:['Armor','Armor'],rg:['Health Regen','Health Regen'],ms:['% Move Speed','% Move Speed'],cd:['% Crit Damage','% Crit Damage']}
// What one point of a value is about worth
const each = {ad:.5,as:.6,cr:.7,ls:2,ap:.35,ha:.6,hp:.05,ar:.5,rg:2,ms:1.2,cd:.35}
const shown = (k, n) => k==='ha' ? cooldown(n) : n
const gain = values => { const e = Object.entries(values); return worth(e.reduce((sum, [k,n]) => sum+n*each[k],0),plain(e.map(([k,n]) => `+${shown(k,n)} ${names[k][0]}`).join(' und '),e.map(([k,n]) => `+${shown(k,n)}${names[k][1][0]==='%' ? '' : ' '}${names[k][1]}`).join(' and '),{stat:v => { for (const [k,n] of e) v[k] += n }})) }
const part = (from, to, n) => worth(11,plain(`${n} % von ${from==='hp' ? 'deiner Health' : from==='ar' ? 'deiner Armor' : from==='ap' ? 'deiner Ability Power' : from==='ms' ? 'deinem zusätzlichen Move Speed' : 'deinem Attack Damage'} kommen als ${names[to][0].replace('% ','')} dazu`,`${n}% of your ${from==='ms' ? 'extra Move Speed' : names[from][1]} is added as ${names[to][1].replace('% ','')}`,{turn:v => { v[to] += v[from]*n/100 }}))
const grow = (w, k, n, max) => { const e = w[2]((g, b) => { if ((b.sum || 0)<max) { b.sum = (b.sum || 0)+n; g.dirty = true } }); return worth(max*each[k]*.35,{de:`${w[0]} bekommst du +${n} ${names[k][0]} für den ganzen Lauf, bis zu ${max}.`,en:`${w[1].replace(/,$/,'')}, you get +${n}${names[k][1][0]==='%' ? '' : ' '}${names[k][1]} for the whole run, up to ${max}.`,on:{...e,stat:(v, b) => { v[k] += b.sum || 0 }}}) }
const rich = n => worth(.7*n,plain(`Kills geben ${n} % mehr Punkte`,`Kills give ${n}% more points`,{stat:v => { v.pts += n/100 }}))
const amp = n => worth(.4*n,plain(`Was deine Kombos treffen, treffen sie ${n} % härter`,`What your combos hit they hit ${n}% harder`,{stat:v => { v.amp += n }}))
const thrift = n => worth(1.6*n,plain(`Im Shop kostet alles ${n} % weniger`,`Everything in the shop costs ${n}% less`,{stat:v => { v.sale += n }}))
const spins = n => worth(5*n,plain(`In jedem Shop würfelst du ${n===1 ? 'einmal' : n+'-mal'} gratis neu`,`In every shop you reroll ${n===1 ? 'once' : n+' times'} for free`,{stat:v => { v.spins += n }}))
const far = n => worth(.8*n,plain(`Du hast ${n} % mehr Attack Range`,`You have ${n}% more Attack Range`,{stat:v => { v.range *= 1+n/100 }}))
const cool = n => worth(.5*n,plain(`Flash ist ${n} % früher bereit`,`Flash is ready ${n}% sooner`,{stat:v => { v.flash *= 1-n/100 }}))

const list = [
  // --- Parts, for the first shops ---------------------------------------------------------------------
  ['kurzklinge flinkdolch','Erste Schritte','First Steps',when(hit(6),sparks(2))],
  ['funkenstein taktkugel','Kleine Zauberei','Minor Magic',when(cast(3),sparks(3))],
  ['zielauge blutzahn','Blutspur','Blood Trail',when(crit,heal(1))],
  ['rotglas moosperle','Gartenkraft','Garden Strength',when(clear,heal(8))],
  ['blechweste wanderschuhe','Marschgepäck','Marching Kit',tough('run',10)],
  // --- Attack -------------------------------------------------------------------------------------------
  ['sonnenklinge blutmond','Finsternis','Eclipse',when(crit,burst(2,110))],
  ['sonnenklinge adlerauge','Mittagssonne','High Noon',gain({cd:35})],
  ['dreifachsehne splitterpfeil','Pfeilregen','Rain of Arrows',when(hit(4),sparks(5))],
  ['dreifachsehne bohrbolzen','Durchschuss','Straight Through',when(hit(5),beam)],
  ['donnerfeder blitzableiter','Gewitterfront','Storm Front',when(hit(7),chain(6))],
  ['donnerfeder windschuhe','Rückenwind','Tailwind',during('run',14)],
  ['weitblick fernrohr','Freie Sicht','Clear View',vs('far',16),far(8)],
  ['weitblick kopfgeldbrief','Der erste Schuss','The First Shot',vs('full',30)],
  ['koenigsdorn riesenfaeller','Königsmord','Regicide',vs('boss',18)],
  ['drittschlag kriegstrommel','Dreivierteltakt','Waltz Time',when(hit(9),burst(2.4,150))],
  ['drittschlag taktgeber','Im Rhythmus','In Rhythm',when(hit(3),soon(.2))],
  ['glutklinge restglut','Weißglut','White Heat',vs('weak',18)],
  ['glutklinge feuerzeug','Zündstoff','Kindling',when(hit(5),burn(2))],
  ['blutmond blutegel','Aderlass','Bloodletting',when(kill(3),heal(4))],
  ['blutmond mondscherbe','Mondphasen','Moon Phases',when(flash,rage(20))],
  ['kreissaege pendelaxt','Holzfäller','Lumberjack',vs('close',14)],
  ['kreissaege klingenwirbel','Sägewerk','Sawmill',when(kill(4),leaves(8))],
  ['schlussstrich kopfgeldbrief','Aktenzeichen','Case Closed',rich(12),vs('weak',10)],
  ['schlussstrich tintenfass','Unterschrift','Signature',when(kill(6),stars(3))],
  ['riesenfaeller jagdhorn','Großwildjagd','Big Game Hunt',vs('elite',22)],
  ['rostbrecher wuchtring','Abrissbirne','Wrecking Ball',when(hit(4),burst(1.8,80))],
  ['rostbrecher leerennadel','Loch im Panzer','Chink in the Armour',dmg(8)],
  ['eisfaust hagelkorn','Kalter Schlag','Cold Blow',vs('slowed',14)],
  ['eisfaust ankerkette','Eisgang','Ice Drift',when(hit(8),stun(1))],
  ['siegeslauf startglocke','Fliegender Start','Flying Start',when(wave,haste(45,8))],
  ['siegeslauf schnellfeuergurt','Siegesrausch','Victory Rush',when(kill(3),haste(30,3))],
  ['ehrgeiz goldzahn','Eitelkeit','Vanity',rich(10),dmg(5)],
  ['ehrgeiz startglocke','Neuer Tag','A New Day',grow(clear,'ad',1,60)],
  ['pendelaxt gegengewicht','Schwungmasse','Swinging Mass',when(hit(6),pull,burst(1.6,120))],
  ['bohrbolzen fernrohr','Tiefenbohrung','Deep Drilling',vs('far',14)],
  ['zwillingsdolche drittschlag','Eins, zwei, drei','One, Two, Three',gain({as:22})],
  ['zwillingsdolche spiegelkoenig','Doppelleben','Double Life',when(hit(5),sparks(3))],
  ['stachelkette blutzahn','Bissspur','Bite Mark',vs('burning',12)],
  ['stachelkette igelpanzer','Stacheldraht','Barbed Wire',when(hurt,leaves(8))],
  ['adlerauge lupe','Scharfblick','Keen Eye',gain({cr:12})],
  ['schnellfeuergurt geschuetz','Stellungskrieg','Dug In',during('still',16)],
  ['wuchtring rammbock','Mit Anlauf','With a Run-up',when(hit(5),stun(.7))],
  ['blutvertrag blutharnisch','Blut für Blut','Blood for Blood',during('hurt',20)],
  ['blutvertrag letzte-linie','Alles oder nichts','All or Nothing',when(low,rage(40,6))],
  ['splitterpfeil glaskanone','Scherbenhaufen','Pile of Shards',when(crit,sparks(4))],
  ['magnetklinge schwarzes-loch','Ereignishorizont','Event Horizon',when(kill(5),pull,burst(1.8,120))],
  ['magnetklinge kernmagnet','Pluspol und Minuspol','Plus and Minus',when(kill(35),core())],
  ['messerfaecher phasenklinge','Klingenschritt','Blade Step',when(flash,leaves(10))],
  ['messerfaecher faecherlinse','Fächertanz','Fan Dance',when(cast(4),leaves(8))],
  ['jagdhorn jagdguertel','Halali','Tally-ho',when(kill(8),rage(18,5))],
  // --- Magic ---------------------------------------------------------------------------------------------
  ['hexenspitze nachtlaterne','Hexenlicht','Witchlight',gain({ap:35})],
  ['hexenspitze verwandlungsstab','Froschkönig','Frog King',when(cast(6),stun(1.2))],
  ['echofunken nachklang','Widerhall','Reverberation',when(cast(4),echo)],
  ['echofunken klangkristall','Glasharfe','Glass Harp',when(skill(6),sparks(5))],
  ['fiebermaske giftflasche','Seuche','Plague',when(skill(8),fire('#b7e34d'))],
  ['fiebermaske doppelkerze','Fieberwahn','Delirium',vs('burning',16)],
  ['reifzepter hagelkorn','Tiefkühltruhe','Deep Freeze',when(skill(7),chill(45))],
  ['reifzepter eisatem','Permafrost','Permafrost',vs('slowed',14)],
  ['nachklang zauberfaust','Handauflegen','Laying on of Hands',when(hit(6),chain(3))],
  ['taktgeber stoppuhr','Auf die Sekunde','To the Second',gain({ha:18})],
  ['taktgeber uhrwerkherz','Herzschlag','Heartbeat',when(time(5),sparks(6))],
  ['faecherlinse spiegelprisma','Kaleidoskop','Kaleidoscope',when(cast(5),beam)],
  ['wurfholz siebenmeiler','Hin und zurück','There and Back',when(flash,ready)],
  ['wurfholz rueckspultaste','Und noch einmal','Once More',when(cast(5),echo)],
  ['jahresring wurzelwerk','Der alte Baum','The Old Tree',grow(clear,'hp',8,400)],
  ['jahresring waldherz','Altes Holz','Old Wood',when(time(8),heal(5))],
  ['sturmzeichen gewitterkrone','Auge des Sturms','Eye of the Storm',when(time(6),chain(6))],
  ['sturmzeichen kettenblitz','Hochspannung','High Voltage',when(skill(6),chain(4))],
  ['restglut meteor','Einschlagkrater','Impact Crater',when(skill(9),burst(2.8,130))],
  ['nachtlaterne nachtfalter','Licht und Motten','Moth to a Flame',when(time(3),sparks(3))],
  ['leerennadel seelenglas','Leere Hülle','Empty Shell',when(kill(5),sparks(5))],
  ['zauberfaust glutklinge','Funkenschlag','Striking Sparks',when(hit(4),sparks(2))],
  ['saugkerze seelenpumpe','Dochtsauger','Wick Drinker',when(skill(5),heal(2))],
  ['saugkerze doppelkerze','Kerzenschein','Candlelight',when(kill(4),burn(3))],
  ['sonnenuhr stoppuhr','Zeit ist Kraft','Time Is Power',grow(clear,'ap',2,120)],
  ['sonnenuhr winteruhr','Sommer und Winter','Summer and Winter',when(time(7),slow)],
  ['giftflasche fallenkiste','Giftmischer','Poisoner',when(kill(4),fire('#b7e34d'))],
  ['mondscherbe klarschuhe','Mondspaziergang','Moonwalk',cool(14)],
  ['tintenfass notizbuch','Tagebuch','Diary',grow(kill(15),'ap',1,100)],
  ['seelenglas schattenkrone','Flaschengeist','Bottled Ghost',when(kill(6),bugs(2))],
  ['stossstab schockwelle','Abstand, bitte','Keep Your Distance',when(hurt,push)],
  ['stossstab rammbock','Dickschädel','Thick Skull',gain({ar:20,ap:20})],
  ['runenstein tintenfass','Keilschrift','Cuneiform',when(skill(7),burst(2,95))],
  ['runenstein bergkristall','Runenader','Rune Vein',during('guard',14)],
  ['klangkristall klangschale','Stimmgabel','Tuning Fork',when(cast(4),guard(8))],
  ['nachtfalter kaefernest','Insektenkunde','Entomology',when(time(6),bugs(1))],
  // --- Defence -------------------------------------------------------------------------------------------
  ['riesenherz turmhoch','Fee-fi-fo-fum','Fee-fi-fo-fum',vs('small',18)],
  ['riesenherz titanenform','Der letzte Riese','The Last Giant',gain({hp:180})],
  ['ofenpanzer feuerspur','Brandstifter','Fire Starter',when(time(3),burn(2))],
  ['ofenpanzer drachenherz','Hochofen','Blast Furnace',vs('close',16)],
  ['igelpanzer schmerzspeicher','Rührmichnichtan','Touch-me-not',when(hurt,burst(3,130))],
  ['waldherz heilkreis','Lichtung','The Clearing',gain({rg:5})],
  ['blutharnisch riesenherz','Volles Blut','Full-blooded',part('hp','ad',1)],
  ['letzte-linie zweites-leben','Totgesagte','Reports of My Death',when(low,veil,heal(15))],
  ['schmerzspeicher rachegeist','Offene Rechnung','Unfinished Business',when(hurt,rage(20,5))],
  ['nebelschleier tarnkappe','Wie weggeblasen','Gone Like Smoke',when(time(9),veil)],
  ['winteruhr zeitlupe','Eiszapfenzeit','Icicle Time',when(cast(5),slow)],
  ['klangschale waldherz','Stille im Wald','Silence in the Woods',tough('healthy',12)],
  ['seelenpumpe blutegel','Herzpumpe','Heart Pump',when(time(6),heal(4))],
  ['rammbock siebenmeiler','Mit der Tür ins Haus','Barging In',when(flash,burst(2.6,120),stun(.8))],
  ['schuppenhaut eisenlunge','Alter Drache','Old Dragon',tough('hurt',18)],
  ['schuppenhaut gegengewicht','Schwere Schuppen','Heavy Scales',part('ar','ap',35)],
  ['kugelfang windmauer','Windschatten','Slipstream',tough('still',22)],
  ['kugelfang turmschild','Bollwerk aus Blei','Leaden Rampart',when(hurt,guard(6))],
  ['steinmantel schneckenhaus','Eingerollt','Curled Up',tough('still',20)],
  ['steinmantel dauerfeuer','Standhaft','Steadfast',during('still',18)],
  ['ankerkette hakenwurf','An der Angel','On the Hook',when(hit(7),pull)],
  ['ankerkette notanker','Vor Anker','At Anchor',gain({hp:120,ar:12})],
  ['turmschild prallschild','Zugbrücke','Drawbridge',when(wave,guard(20))],
  ['blutegel goldzahn','Beutelschneider','Cutpurse',when(kill(10),coins(40))],
  ['rachegeist zeitzuender','Späte Rache','Late Revenge',when(hurt,stars(4))],
  ['federkissen federleicht','Kissenschlacht','Pillow Fight',during('clean',18)],
  ['federkissen porzellanhaut','Bitte nicht werfen','Handle with Care',tough('clean',20)],
  ['eisenlunge drachenherz','Tiefer Atemzug','Deep Breath',when(cast(6),burn(3))],
  ['schneckenhaus wanderschuhe','Wohnmobil','Mobile Home',gain({hp:90,ms:6})],
  ['notanker thermoskanne','Seemannsgarn','Sailor’s Yarn',when(low,heal(18))],
  // --- Extras --------------------------------------------------------------------------------------------
  ['klarschuhe duesenrucksack','Raketenstart','Lift-off',when(flash,sparks(6))],
  ['kampfschuhe magnetklinge','Nahkampfschule','Melee School',vs('close',12)],
  ['kampfschuhe schnellfeuergurt','Stiefel und Kugeln','Boots and Bullets',gain({as:20})],
  ['eisenschuhe ankerkette','Kettensprenger','Chain Breaker',gain({ar:25})],
  ['funkenschuhe donnerfeder','Barfuß im Gewitter','Barefoot in a Storm',when(time(4),chain(3))],
  ['funkenschuhe blitzableiter','Statisch geladen','Static Charge',when(flash,chain(5))],
  ['sparschwein goldzahn','Zahngold','Tooth Gold',rich(14)],
  ['sparschwein goldene-hand','Notgroschen','Nest Egg',when(clear,coins(60))],
  ['stammkarte tauschmuenze','Stammkunde','Regular Customer',when(clear,coins(45))],
  ['stammkarte werkzeugtasche','Werkstattrabatt','Workshop Discount',when(clear,core())],
  ['weisse-weste porzellanhaut','Blütenweiß','Spotless White',during('clean',16)],
  ['jagdguertel lupe','Fährtenleser','Tracker',vs('elite',18)],
  ['thermoskanne heilkreis','Teepause','Tea Break',when(clear,heal(12))],
  ['tauschmuenze waage','Ausgleich','Balance',gain({ad:18,ap:30})],
  ['wuerfelbecher zockerhand','Hausbank','The House',when(crit,coins(3))],
  ['wuerfelbecher chaoswuerfel','Sechserpasch','Double Six',gain({cr:10,ha:10})],
  ['gluecksklee gluecksrad','Glückspilz','Lucky Devil',when(kill(20),core(),heal(6))],
  ['gluecksklee sparschwein','Glücksschwein','Lucky Pig',rich(12),when(clear,coins(20))],
  ['kompass schatzkarte','Das Kreuz auf der Karte','X Marks the Spot',when(clear,core())],
  ['kompass sternenspeer','Polarstern','North Star',vs('far',16)],
  ['siebenmeiler windschuhe','Über alle Berge','Over the Hills',when(flash,haste(35))],
  ['notizbuch lupe','Spurensicherung','Forensics',dmg(7)],
  ['feuerzeug doppelkerze','Geburtstag','Birthday',when(kill(5),burn(3),heal(2))],
  ['werkzeugtasche geschuetz','Heimwerker','Handyman',when(time(5),sparks(5))],
  ['startglocke kriegstrommel','Alle auf Position','Places, Everyone',when(wave,rage(25,8))],
  ['schatzkarte enterhaken','Piratenleben','A Pirate’s Life',when(kill(18),coins(80))],
  ['schneekugel eiszeit','Kleine Eiszeit','Little Ice Age',when(wave,chill(55),guard(12))],
  ['schneekugel winteruhr','Winterschlaf','Hibernation',tough('still',18)],
  // --- Abilities -----------------------------------------------------------------------------------------
  ['duesenrucksack meteor','Raumfahrt','Space Travel',when(cast(4),stars(3))],
  ['stille-sekunde zeitstopp','Atemlos','Breathless',gain({ha:22})],
  ['eisatem schockwelle','Kältewelle','Cold Wave',when(cast(4),chill(50))],
  ['prallschild bergkristall','Panzerglas','Bulletproof Glass',during('guard',16)],
  ['kettenblitz klingensprung','Blitzbesuch','Flying Visit',when(cast(4),chain(5))],
  ['rueckspultaste zeitmaschine','Gestern','Yesterday',when(cast(7),soon(1.5))],
  ['doppelgaenger spiegelkoenig','Wer ist wer','Who Is Who',when(hurt,veil)],
  ['doppelgaenger schattenkrone','Schattentheater','Shadow Theatre',when(kill(7),bugs(2))],
  ['zeitlupe zeitstopp','Zeitvertreib','Pastime',when(time(10),slow)],
  ['klingensprung phasenklinge','Zwischen den Bildern','Between the Frames',when(flash,rage(22,3))],
  ['windmauer federleicht','Aufwind','Updraught',during('run',14)],
  ['fallenkiste schatzkarte','Vergrabene Falle','Buried Trap',when(kill(9),burst(2.6,140))],
  ['sternenregen nachthimmel','Sternennacht','Starry Night',when(time(4),stars(2))],
  ['schwarzes-loch weltenkette','Schwerkraft','Gravity',when(skill(9),pull)],
  ['titanenform gegengewicht','Kolossalstatue','Colossal Statue',part('ar','hp',250)],
  ['horizontstrahl sternenspeer','Lichtjahr','Light Year',when(hit(6),beam)],
  ['hakenwurf pendelaxt','Herzlich willkommen','A Warm Welcome',when(cast(3),pull)],
  ['feuerspur funkenschuhe','Heiße Sohlen','Hot Soles',when(time(3),fire('#ff9a5c'))],
  ['heilkreis klangkristall','Kurort','Health Resort',when(cast(5),heal(4))],
  ['geschuetz uhrwerkherz','Automatik','Automatic',when(time(4),sparks(5))],
  ['schockwelle klangschale','Gong','Gong',when(cast(5),burst(2.4,150))],
  ['tarnkappe messerfaecher','Meuchelmord','Assassination',when(flash,rage(24,3))],
  ['klingenwirbel kreisklingen','Mähdrescher','Combine Harvester',vs('close',18)],
  ['enterhaken siebenmeiler','Seiltänzer','Tightrope Walker',cool(15)],
  ['verwandlungsstab tauschmuenze','Taschenspieler','Sleight of Hand',when(cast(7),stun(1.5))],
  // --- Prismatic -----------------------------------------------------------------------------------------
  ['turmhoch turmschild','Turmbau','Tower Building',gain({hp:150,ar:15})],
  ['winzling riesenfaeller','David und Goliath','David and Goliath',vs('big',18)],
  ['krone-ohne-kratzer weisse-weste','Tadellos','Immaculate',during('clean',20)],
  ['krone-ohne-kratzer sammlerkrone','Doppelte Krönung','Double Coronation',dmg(12)],
  ['allesfresser jagdguertel','Vielfraß','Glutton',grow(kill(12),'hp',6,600)],
  ['vier-seelen seelenglas','Fünfte Seele','The Fifth Soul',when(kill(5),stars(2))],
  ['sichelschnitt koenigsdorn','Erntezeit','Harvest Time',when(hit(6),burst(2.2,100))],
  ['gewitterkrone blitzableiter','Faradayscher Käfig','Faraday Cage',when(hurt,chain(6),guard(5))],
  ['zeitzuender uhrwerkherz','Countdown','Countdown',when(time(9),burst(4,160))],
  ['kaefernest wurzelwerk','Unter der Rinde','Beneath the Bark',when(kill(5),bugs(1))],
  ['kreisklingen kreissaege','Umlaufbahn','Orbit',when(time(4),leaves(6))],
  ['sternenspeer sonnenklinge','Tag und Nacht','Day and Night',gain({ad:20,cr:8})],
  ['zockerhand gluecksrad','Rien ne va plus','Rien ne va plus',when(kill(15),coins(90))],
  ['wundertuete chaoswuerfel','Überraschung','Surprise',dmg(10)],
  ['phasenklinge siebenmeiler','Phasensprung','Phase Leap',when(flash,ready,dash(.8))],
  ['glaskanone porzellanhaut','Elefant im Laden','Bull in a China Shop',during('clean',22)],
  ['drachenherz meteor','Drachenfeuer','Dragonfire',when(skill(8),burn(4))],
  ['zeitmaschine sonnenuhr','Zeitreisende','Time Travellers',gain({ha:25})],
  ['blutkelch blutmond','Festmahl','Feast',when(kill(4),heal(4))],
  ['goldene-hand stammkarte','Geldadel','Old Money',rich(15)],
  ['kernreaktor kernmagnet','Kernfusion','Nuclear Fusion',when(kill(25),core())],
  ['weltenkette kettenblitz','Kettenreaktion','Chain Reaction',when(skill(5),chain(5))],
  ['eiszeit reifzepter','Gletscher','Glacier',vs('slowed',16)],
  ['phoenixfeder zweites-leben','Neun Leben','Nine Lives',when(low,heal(25),rage(25,5))],
  ['alchemistenkoffer giftflasche','Hausapotheke','Medicine Cabinet',when(clear,heal(10)),dmg(6)],
  ['dauerfeuer kampfschuhe','Im Vorbeigehen','In Passing',during('run',16)],
  ['federleicht windschuhe','Fliegengewicht','Flyweight',gain({ms:12})],
  ['nachthimmel mondscherbe','Vollmond','Full Moon',when(cast(4),stars(2))],
  ['waage gegengewicht','Im Gleichgewicht','In Balance',part('ad','ap',25)],
  ['schattenkrone stille-sekunde','Schattenreich','Realm of Shades',when(kill(8),veil)],
  ['gegenbild doppelgaenger','Wer ist wer?','Who Is Who?',when(cast(4),echo)],

  // --- Three of a kind ------------------------------------------------------------------------------------
  ['sonnenklinge mondscherbe sternenspeer','Himmelskörper','Celestial Bodies',when(hit(8),stars(4)),dmg(10)],
  ['feuerzeug glutklinge drachenherz','Flammenmeer','Sea of Flames',vs('burning',25),when(kill(3),burn(4))],
  ['eisfaust reifzepter hagelkorn','Ewiges Eis','Eternal Ice',vs('slowed',22),when(kill(4),chill(55),burst(2,110))],
  ['donnerfeder kettenblitz blitzableiter','Dreifachblitz','Triple Lightning',when(hit(6),chain(8)),when(time(6),chain(8))],
  ['blutegel blutharnisch blutmond','Blutgericht','Blood Court',gain({ls:5,hp:200}),during('hurt',22)],
  ['rueckspultaste zeitlupe sonnenuhr','Herr der Uhren','Master of Clocks',gain({ha:30}),when(cast(6),slow)],
  ['stoppuhr winteruhr uhrwerkherz','Uhrenladen','Clock Shop',when(time(5),soon(1),sparks(6))],
  ['kompass schatzkarte enterhaken','Schatzinsel','Treasure Island',when(clear,core(2)),rich(10)],
  ['igelpanzer stachelkette schmerzspeicher','Dornröschen','Sleeping Beauty',when(hurt,leaves(12),stun(1)),gain({ar:20})],
  ['faecherlinse wurfholz spiegelprisma','Spiegelkabinett','Hall of Mirrors',when(cast(3),echo),gain({ap:30})],
  ['riesenherz waldherz drachenherz','Drei Herzen','Three Hearts',gain({hp:350}),when(time(8),heal(6))],
  ['nachtlaterne doppelkerze saugkerze','Lichterfest','Festival of Lights',when(kill(3),burn(3),sparks(4)),gain({ap:30})],
  ['wuerfelbecher gluecksklee zockerhand','Glückssträhne','Lucky Streak',gain({cr:15}),when(crit,coins(4))],
  ['sparschwein stammkarte tauschmuenze','Bankgeheimnis','Banking Secrecy',when(clear,coins(120)),rich(10)],
  ['rammbock wuchtring gegengewicht','Unaufhaltsam','Unstoppable',when(hit(4),burst(2.4,120),stun(.6)),gain({ar:20})],
  ['nebelschleier tarnkappe doppelgaenger','Nie dagewesen','Never There',when(time(7),veil),during('clean',20)],
  ['kaefernest nachtfalter schneckenhaus','Krabbelgruppe','Creepy Crawlies',when(time(4),bugs(2)),gain({hp:120})],
  ['bohrbolzen splitterpfeil dreifachsehne','Der volle Köcher','The Full Quiver',when(hit(4),beam,sparks(5))],
  ['notizbuch tintenfass runenstein','Das letzte Kapitel','The Last Chapter',grow(kill(8),'ap',1,150),dmg(8)],
  ['klangkristall klangschale startglocke','Orchester','Orchestra',when(cast(3),guard(6),sparks(4)),gain({ha:15})],
  ['federkissen porzellanhaut glaskanone','Zerbrechlich','Fragile',during('clean',30)],
  ['seelenglas seelenpumpe vier-seelen','Seelenwanderung','Migration of Souls',when(kill(4),heal(3),sparks(6))],
  ['windschuhe donnerfeder federleicht','Zugvogel','Bird of Passage',during('run',26),gain({ms:8})],
  ['blutschwur riesenherz','Versprechen gehalten','Promise Kept',lift('Deine Health schrumpft nicht mehr','your Health no longer shrinks')],
  ['gierzahn thermoskanne','Endlich satt','Full at Last',lift('Er nagt nicht mehr an dir','it no longer gnaws at you')],
  ['bleikrone duesenrucksack','Schwerelos','Weightless',lift('Du läufst so schnell wie vorher','you walk as fast as before')],
  ['glassehne porzellanhaut','Bruchsicher','Shatterproof',lift('Du nimmst nicht mehr Schaden als sonst','you take no more damage than usual')],
  ['stummbuch klangschale','Vorgelesen','Read Aloud',lift('Deine Angriffe machen wieder vollen Schaden','your attacks deal full damage again')],
  ['rastuhr schneckenhaus','Endlich Ruhe','Peace at Last',lift('Flash ist so schnell bereit wie sonst','Flash is ready as fast as usual')],
  ['henkersauge lupe','Zweiter Blick','Second Look',lift('Auch Angriffe ohne Crit machen vollen Schaden','attacks that are no crit deal full damage too')],
  ['ungeduld stoppuhr','Zeit für Tee','Time for Tea',lift('Dein Schaden sinkt nie unter den normalen Wert','your damage never drops below the normal value')],
  ['kernfresser kernmagnet','Voller Napf','Full Bowl',lift('Er frisst keine Kerne mehr und schläft nie','it eats no more cores and never sleeps')],
  ['koeder fallenkiste','In die Falle','Into the Trap',lift('Es kommen nicht mehr Gegner als sonst','no more enemies come than usual')],
  ['splitterherz waldherz','Verheilt','Healed Up',lift('Dein Q kostet keine Health mehr','your Q no longer costs Health')],
  ['einzelgaenger doppelgaenger','Zu zweit allein','Alone Together',lift('Jedes andere Item nimmt nur noch 3 % weg','every other item only takes 3% away')],
  // --- Small ones, for the first shops ---------------------------------------------------------------------
  ['kieselstein gummiband','Zwille','Catapult',when(hit(5),sparks(2))],
  ['murmel kieselstein','Schulhof','Schoolyard',when(hit(8),burst(1,70))],
  ['kreide murmel kieselstein','Hinkelkasten','Hopscotch',when(hit(6),burst(1.4,80)),gain({ms:3})],
  ['gummiband stecknadel','Bürobedarf','Office Supplies',gain({as:6,cr:4})],
  ['papierflieger windrad','Herbstwind','Autumn Breeze',during('run',9)],
  ['briefmarke papierflieger','Per Flugzeug','By Airmail',when(flash,sparks(3))],
  ['papierflieger briefmarke abholschein','Poststelle','Mail Room',when(clear,coins(45)),when(flash,sparks(4))],
  ['streichholz kerzenstummel','Stromausfall','Power Cut',vs('burning',11)],
  ['streichholz kerzenstummel gluehwuermchen','Ein Licht geht auf','Let There Be Light',when(kill(4),burn(2),sparks(2)),gain({ap:15})],
  ['streichholz kohlestueck','Grillabend','Barbecue',when(kill(6),burn(2))],
  ['kaugummi luftballon','Kaugummiblase','Bubble Gum',when(hurt,push)],
  ['kreide trillerpfeife','Sportstunde','Gym Class',when(wave,haste(22,8))],
  ['trillerpfeife eieruhr','Nachspielzeit','Extra Time',when(time(9),stun(.8))],
  ['regenschirm seifenblase','Regentag','Rainy Day',when(wave,guard(9))],
  ['sandburg regenschirm','Nordseeküste','Seaside',tough('still',12)],
  ['sandburg sandkorn','Strandurlaub','Beach Holiday',when(clear,heal(8))],
  ['sandkorn eieruhr','Sanduhr','Hourglass',gain({ha:10})],
  ['sandkorn kohlestueck','Unter Druck','Under Pressure',tough('hurt',12)],
  ['windrad luftballon','Jahrmarkt','Funfair',gain({ms:5})],
  ['seifenblase luftballon windrad','Kindergeburtstag','Children’s Party',during('run',14),when(flash,sparks(5))],
  ['luftballon stecknadel','Peng!','Pop!',when(flash,burst(1.7,100))],
  ['luftballon gluehwuermchen','Laternenumzug','Lantern Parade',when(time(6),sparks(3))],
  ['wuerfelzucker kerzenstummel','Geburtstagskuchen','Birthday Cake',when(kill(8),heal(2),sparks(2))],
  ['wuerfelzucker pflaster','Aufgeschlagenes Knie','Scraped Knee',when(hurt,heal(2))],
  ['stecknadel wollknaeuel','Nähkästchen','Sewing Box',when(crit,chill(25))],
  ['wollknaeuel aufziehmaus','Katz und Maus','Cat and Mouse',when(hit(7),stun(.4))],
  ['wollknaeuel geflecktes-ei','Nestwärme','Cosy Nest',gain({hp:60,rg:1})],
  ['eieruhr geflecktes-ei','Frühstücksei','Boiled Egg',during('healthy',8)],
  ['aufziehmaus zahnrad','Blechspielzeug','Tin Toys',gain({ha:6,ms:3})],
  ['murmel gluehwuermchen','Leuchtkugel','Glowing Marble',when(cast(4),sparks(2))],
  ['knospe gluehwuermchen','Sommernacht','Summer Night',gain({ap:12,rg:1})],
  ['raupe knospe','Frühlingserwachen','Spring Awakening',when(clear,heal(10))],
  ['raupe knospe geflecktes-ei','Werden und wachsen','Growing Up',gain({hp:100,rg:2}),dmg(5)],
  ['angelhaken raupe','Lebender Köder','Live Bait',when(kill(30),core())],
  ['zwiebel pflaster','Hausmittel','Home Remedy',tough('hurt',12)],
  ['stempelkarte abholschein','Zettelwirtschaft','Paperwork',when(clear,coins(25))],
  ['stempelkarte stammkarte','Treuepunkte','Loyalty Points',rich(8)],
  ['rubbellos briefmarke','Kleines Glück','Small Fortune',when(kill(20),coins(25))],
  ['rubbellos gluecksklee','Losbude','Raffle Booth',when(kill(18),coins(50))],
  ['kieselstein kurzklinge','Erster Schliff','First Edge',gain({ad:5})],
  ['streichholz funkenstein','Zündfunke','Tinder Spark',when(skill(6),burn(2))],
  ['wollknaeuel blechweste','Gestrickt und genietet','Knitted and Riveted',gain({ar:8})],
  ['pflaster moosperle','Naturheilkunde','Natural Remedies',when(clear,heal(6))],
  ['windrad wanderschuhe','Sonntagsspaziergang','Sunday Stroll',gain({ms:4})],
  ['stecknadel zielauge','Punktlandung','Spot On',when(crit,sparks(2))],
  ['zahnrad taktkugel','Feinmechanik','Precision Work',when(cast(6),soon(.5))],
  ['seifenblase nebelschleier','Schaumbad','Bubble Bath',when(clear,heal(8)),tough('healthy',8)],
  ['aufziehmaus uhrwerkherz','Aufgezogen','Wound Up',when(time(7),haste(30,3))],
  ['kaugummi fallenkiste','Klebrige Angelegenheit','A Sticky Business',when(kill(7),chill(45))],
  ['regenschirm windmauer','Sturmfest','Stormproof',when(hurt,guard(5))],
  ['gummiband fernrohr','Weitschuss','Long Shot',far(8)],
  ['murmel spiegelprisma','Murmelbahn','Marble Run',when(cast(5),beam)],
  // --- Medium ones -------------------------------------------------------------------------------------------
  ['wetzstein glutklinge','Frisch geschliffen','Freshly Honed',vs('full',26)],
  ['wetzstein pendelaxt','Messerschmiede','Cutlery Works',when(hit(5),burst(1.6,90))],
  ['wetzstein sichelschnitt','Der Schnitter','The Reaper',vs('weak',16)],
  ['dampfkessel ofenpanzer','Volldampf voraus','Full Steam Ahead',when(cast(4),burn(3))],
  ['dampfkessel rammbock','Dampflok','Steam Engine',when(flash,burst(2.2,110))],
  ['dampfkessel zwiebel','Zwiebelsuppe','Onion Soup',when(clear,heal(10)),gain({hp:60})],
  ['kettenhemd ankerkette','Schweres Eisen','Heavy Iron',gain({ar:18,hp:60})],
  ['kettenhemd turmschild','Ritterschlag','Knighted',tough('run',13)],
  ['reiseapotheke thermoskanne','Gut vorbereitet','Well Prepared',when(clear,heal(12))],
  ['reiseapotheke heilkreis','Erste Hilfe','First Aid',when(low,heal(16)),gain({hp:60})],
  ['rennfahne startglocke','Pole-Position','Pole Position',when(wave,haste(35,8))],
  ['rennfahne siegeslauf','Ehrenrunde','Lap of Honour',when(kill(4),haste(25,3))],
  ['zielwasser adlerauge','Ruhige Hand','Steady Hand',gain({cr:10})],
  ['zielwasser fernrohr','Aus sicherer Entfernung','From a Safe Distance',vs('far',14)],
  ['zielwasser notizbuch','Beobachterposten','Spotter’s Notes',vs('full',22)],
  ['wetzstein zielwasser rennfahne','Mehrkampf','Triathlon',dmg(8),gain({as:15})],
  ['dampfkessel kettenhemd reiseapotheke','Für alles gerüstet','Ready for Anything',gain({hp:150,ar:12}),when(cast(6),guard(6))],
  // --- What grows up ------------------------------------------------------------------------------------------
  ['jungdrache drachenherz','Familienbande','Family Ties',when(time(4),burn(3)),dmg(5)],
  ['jungdrache drachenfluegel','Erster Flug','Maiden Flight',when(flash,burst(2.6,120),burn(3))],
  ['druckdiamant bergkristall','Edelsteinader','Vein of Gems',tough('guard',15)],
  ['druckdiamant kugelfang','Unzerbrechlich','Unbreakable',tough('still',22)],
  ['kaiserfalter nachtfalter','Schmetterlinge im Bauch','Butterflies in the Stomach',when(time(5),bugs(1)),gain({ms:4})],
  ['kaiserfalter federleicht','Flügelschlag','Wingbeat',gain({ms:10}),during('run',10)],
  ['vollbluete waldherz','Blütezeit','In Full Flower',gain({rg:4,hp:120})],
  ['vollbluete wurzelwerk','Von der Wurzel bis zur Blüte','From Root to Flower',grow(clear,'hp',6,300)],
  ['perle goldzahn','Strahlendes Lächeln','Radiant Smile',rich(10),dmg(4)],
  ['perle schatzkarte','Perlentaucher','Pearl Diver',when(kill(20),core())],
  ['perle druckdiamant','Schmuckkästchen','Jewellery Box',dmg(11)],
  ['jungdrache kaiserfalter vollbluete','Alle erwachsen','All Grown Up',dmg(12),gain({hp:250})],
  // --- Trophies -------------------------------------------------------------------------------------------------
  ['sternenkern sternenregen','Supernova','Supernova',when(kill(5),stars(3))],
  ['sternenkern kernreaktor','Kernspaltung','Nuclear Fission',when(kill(10),burst(3.6,170))],
  ['kronzacken schattenkrone','Machtwechsel','Change of Power',when(kill(6),sparks(5))],
  ['kronzacken krone-ohne-kratzer','Krönungstag','Coronation Day',dmg(11)],
  ['brutei kaefernest','Volles Nest','Full Nest',when(time(5),bugs(2))],
  ['brutei geflecktes-ei','Ei neben Ei','Side by Side',when(time(8),bugs(1)),gain({hp:60})],
  ['stundenzeiger stoppuhr','Zeitnahme','Timekeeping',when(time(5),soon(.8))],
  ['stundenzeiger uhrwerkherz','Punkt zwölf','Twelve Sharp',when(time(12),burst(5,190))],
  ['drachenfluegel windschuhe','Drachenreiter','Dragon Rider',gain({ms:8}),during('run',10)],
  ['drachenfluegel blitzableiter','Himmelszorn','Wrath of the Sky',when(flash,chain(6))],
  ['drachenfluegel eisblume','Eis und Donner','Ice and Thunder',when(flash,chill(50),chain(4))],
  ['eisblume winteruhr','Frostnacht','Night of Frost',vs('slowed',15)],
  ['eisblume reifzepter','Raureif','Hoarfrost',when(skill(7),chill(50))],
  ['marionettenkreuz doppelgaenger','Puppenspiel','Puppet Show',when(kill(6),bugs(2))],
  ['marionettenkreuz schattenkrone','Strippenzieher','Pulling the Strings',dmg(11)],
  ['krakenarm hakenwurf','Fangfrisch','Fresh Catch',when(hit(6),pull)],
  ['krakenarm enterhaken','Seeungeheuer','Sea Monster',when(kill(5),chill(45),burst(1.8,110))],
  ['steinauge steinmantel','Versteinert','Petrified',tough('still',18),vs('slowed',10)],
  ['steinauge eisfaust','Kalter Blick','Cold Stare',when(hit(7),stun(1))],
  ['sonnenfinsternis sonnenklinge','Korona','Corona',when(crit,burst(2,100))],
  ['sonnenfinsternis mondscherbe','Letztes Viertel','Last Quarter',gain({ap:35})],
  ['sternenkern sonnenfinsternis nachthimmel','Sternwarte','Observatory',when(time(4),stars(3)),gain({ap:30})],
  ['kronzacken steinauge krakenarm','Trophäenwand','Trophy Wall',dmg(18)],
  // --- The large newcomers: attack ------------------------------------------------------------------------------
  ['heimkehrer siebenmeiler','Heimweh','Homesick',when(flash,leaves(10),dash(.6))],
  ['heimkehrer wurfholz','Heimspiel','Home Game',when(hit(8),echo)],
  ['fallamboss gegengewicht','Schwerer Fall','A Heavy Fall',when(hit(10),anvil)],
  ['fallamboss federleicht','Feder und Blei','Feather and Lead',gain({ad:25,ms:6})],
  ['fallamboss luftballon','Zeichentrick','Cartoon Logic',when(flash,anvil)],
  ['fallamboss eisenschuhe','Eisenwaren','Ironmongery',gain({ad:12,ar:16})],
  ['bowlingkugel dominostein','Spielzimmer','Playroom',when(kill(3),sparks(4))],
  ['bowlingkugel rammbock','Alle Neune','Strike!',when(kill(5),boulder)],
  ['bowlingkugel wuchtring','Abgeräumt','Clean Sweep',vs('close',15)],
  ['fadenkreuz fernrohr','Im Visier','In Your Sights',when(first,mark(14))],
  ['fadenkreuz adlerauge','Ein Schuss, ein Treffer','One Shot, One Hit',gain({cd:40})],
  ['fadenkreuz jagdguertel','Hochsitz','Hunting Stand',during('still',15)],
  ['dominostein kettenblitz','Einer nach dem anderen','One After Another',when(kill(3),chain(6))],
  ['dominostein schlussstrich','Der letzte Stein','The Last Tile',vs('weak',18)],
  ['zielscheibe zielwasser','Volltreffer','Direct Hit',gain({cr:12})],
  ['zielscheibe kopfgeldbrief','Vogelfrei','Outlawed',vs('elite',24)],
  ['zielscheibe sternenspeer','Ins Schwarze','Dead Centre',when(hit(6),beam)],
  ['wechselklinge zwillingsdolche','Links, rechts','Left, Right',when(swap,sparks(2))],
  ['wechselklinge tauschmuenze','Wechselgeld','Small Change',when(kill(6),coins(20))],
  ['wechselklinge klingensprung','Reihum','Taking Turns',when(flash,double),gain({as:12})],
  ['steinschleuder steinmantel','Steinzeit','Stone Age',during('rock',24)],
  ['steinschleuder winzling','Lausbub','Little Rascal',vs('big',22)],
  ['steinschleuder felsenwurf','Steinbruch','Quarry',when(hit(8),boulder)],
  ['kerbholz notizbuch','Buchführung','Bookkeeping',grow(kill(10),'ad',1,70)],
  ['kerbholz jagdguertel','Jagdsaison','Hunting Season',vs('elite',20)],
  ['kerbholz jahresring','Aus einem Holz','Of the Same Wood',when(clear,heal(10)),gain({hp:120})],
  ['wackelkontakt blitzableiter','Kurzschluss','Short Circuit',when(time(5),chain(8))],
  ['wackelkontakt wuerfelbecher','Zufallsgenerator','Random Generator',dmg(9)],
  ['wackelkontakt kondensator','Überspannung','Power Surge',when(skill(5),chain(6))],
  ['goldene-kugel goldene-hand','Goldrausch','Gold Rush',rich(18)],
  ['goldene-kugel goldzahn','Vierundzwanzig Karat','Twenty-Four Carat',when(elite,coins(60)),dmg(5)],
  ['goldene-kugel weitblick','Ein einziger Schuss','A Single Shot',vs('full',34)],
  ['haftladung zeitzuender','Zündschnur','Fuse Wire',when(hit(10),burst(2.2,110))],
  ['haftladung fallenkiste','Minenfeld','Minefield',when(kill(5),burst(2,110))],
  ['haftladung klammeraffe','Klette','Like a Burr',when(hit(8),tangle(.6))],
  ['zwischenruf trillerpfeife','Abgepfiffen','Whistled Off',when(poke,stun(.6))],
  ['zwischenruf klangschale','Ruhe bitte','Silence, Please',when(hurt,stun(1))],
  ['zwischenruf schlussstrich','Das letzte Wort','The Last Word',vs('busy',28)],
  ['kurbel geschuetz','Drehorgel','Barrel Organ',when(stand(2),leaves(6))],
  ['kurbel dauerfeuer','Warmgelaufen','Warmed Up',gain({as:24})],
  ['kurbel uhrwerkherz','Volle Umdrehung','Full Turn',when(time(5),haste(30,4))],
  ['muenzwurf tauschmuenze','Kopf an Kopf','Neck and Neck',when(kill(5),coins(12))],
  ['muenzwurf wunschbrunnen','Münzen im Brunnen','Coins in the Fountain',when(cast(3),coins(8))],
  ['muenzwurf glueckssieben','Einarmiger Bandit','One-Armed Bandit',when(kill(7),coins(40)),gain({cr:7})],
  ['klammeraffe wollknaeuel','Kuscheltier','Cuddly Toy',gain({hp:90,ad:8})],
  ['klammeraffe enterhaken','Von Ast zu Ast','From Branch to Branch',when(flash,sparks(6),dash(.8))],
  ['klammeraffe popcornmaschine','Zoobesuch','A Trip to the Zoo',when(time(5),popcorn(8))],
  ['mahngebuehr stoppuhr','Überfällig','Overdue',vs('old',28)],
  ['mahngebuehr buecherwurm','Stadtbücherei','Public Library',gain({ap:25}),vs('old',12)],
  ['mahngebuehr leihausweis','Leihfrist','Loan Period',rich(10),dmg(6)],
  ['mahngebuehr stempelkarte','Amtsgang','Red Tape',vs('old',20)],
  ['feuerwerk startglocke','Silvester','New Year’s Eve',when(kill(6),rocket)],
  ['feuerwerk sternenregen','Großes Finale','Grand Finale',when(ult,rocket,stars(6))],
  ['feuerwerk feuerzeug','Wunderkerze','Sparkler',when(hit(7),burn(3))],
  ['feuerwerk zeitzuender','Lange Lunte','Long Fuse',when(time(8),rocket)],
  ['sollbruchstelle rostbrecher','Materialermüdung','Metal Fatigue',when(hit(10),crack(3))],
  ['sollbruchstelle glaskanone','Sprung im Glas','Crack in the Glass',vs('weak',20)],
  ['abrisskugel ankerkette','Kugel am Bein','Ball and Chain',gain({hp:150,ar:12})],
  ['abrisskugel kreisklingen','Karussell','Merry-Go-Round',vs('close',20)],
  ['abrisskugel rennfahne','Abbruchunternehmen','Wrecking Crew',during('run',13)],
  ['football fanghandschuh','Zwei Sportarten','Two Kinds of Sport',when(miss,haste(25,3))],
  ['football kampfschuhe','Angriffsspiel','Attacking Play',during('run',16)],
  ['football trillerpfeife','Anpfiff','Kick-Off',when(wave,haste(30,10)),gain({ms:4})],
  ['football hakenwurf','Einwurf','Throw-In',when(cast(4),pull,stun(.6))],
  ['wanderpokal siegeslauf','Siegerehrung','Award Ceremony',when(kill(5),rage(12,4)),gain({as:10})],
  ['wanderpokal kronzacken','Titelverteidiger','Defending Champion',vs('boss',24),dmg(4)],
  ['wanderpokal rennfahne','Erster Platz','First Place',dmg(8)],
  ['wanderpokal sammlerkrone','Vitrine','Display Cabinet',dmg(11)],
  // --- The large newcomers: magic -------------------------------------------------------------------------------
  ['kaffeekanne thermoskanne','Kaffeefahrt','Coffee Run',gain({ms:8,ha:8})],
  ['kaffeekanne stille-sekunde','Kaffeepause','Coffee Break',when(cast(5),soon(1))],
  ['kaffeekanne eieruhr','Guten Morgen','Good Morning',when(wave,haste(26,10),soon(2))],
  ['kaffeekanne klarschuhe','Hellwach','Wide Awake',gain({ha:14})],
  ['wetterhahn blitzableiter','Blitzeinschlag','Lightning Strike',when(time(5),chain(7))],
  ['wetterhahn schneekugel','Wetterbericht','Weather Report',when(wave,chill(50),guard(14)),gain({ap:18})],
  ['wetterhahn sonnenuhr','Heiter bis wolkig','Sunny Spells',gain({ap:28}),during('healthy',6)],
  ['wetterhahn gewitterkrone','Unwetterwarnung','Severe Weather Warning',when(crit,chain(4))],
  ['radiergummi kreide','Tafeldienst','Blackboard Duty',when(cast(4),wipe)],
  ['radiergummi tintenfass','Tintenkiller','Ink Remover',when(cast(4),wipe),gain({ap:20})],
  ['radiergummi nebelschleier','Spurlos','Without a Trace',when(calm(6),veil)],
  ['wunschbrunnen sparschwein','Erspartes','Savings',during('wealthy',18)],
  ['wunschbrunnen goldene-hand','König Midas','King Midas',when(cast(4),coins(15)),rich(8)],
  ['wunschbrunnen wunderlampe','Vier Wünsche','Four Wishes',gain({ap:45})],
  ['lesezeichen buecherwurm','Eselsohr','Dog-Ear',gain({ap:20,ha:6})],
  ['lesezeichen notizbuch','Seite für Seite','Page by Page',grow(cast(12),'ap',1,90)],
  ['lesezeichen rueckspultaste','Wo waren wir?','Where Were We?',when(cast(6),soon(1.2))],
  ['buecherwurm sammlerkrone','Vollständige Sammlung','Complete Collection',dmg(12)],
  ['buecherwurm raupe','Nimmersatt','Never Full',grow(clear,'ap',2,80)],
  ['thermoschock eisatem','Heiß und kalt','Hot and Cold',vs('slowed',12),vs('burning',12)],
  ['thermoschock glutklinge','Abgeschreckt','Quenched',when(skill(9),crack(3))],
  ['thermoschock eisblume','Auftauen','Thawing',when(skill(7),burn(4))],
  ['thermoschock alchemistenkoffer','Chemieunterricht','Chemistry Lesson',when(skill(7),fire('#b7e34d'))],
  ['lavalampe saugkerze','Stimmungslicht','Mood Lighting',when(time(6),heal(2),burn(2))],
  ['lavalampe ofenpanzer','Magmakammer','Magma Chamber',when(time(5),fire('#ff7ac0'))],
  ['lavalampe luftballon','Die Siebziger','The Seventies',when(kill(7),fire('#ff7ac0'))],
  ['lavalampe eisblume','Gegensätze','Opposites',vs('burning',10),vs('slowed',10)],
  ['notenblatt klangkristall','Dreiklang','Triad',when(cast(3),sparks(5))],
  ['notenblatt kriegstrommel','Marschmusik','Marching Band',when(cast(4),rage(14,4)),gain({ms:5})],
  ['notenblatt kuckucksuhr','Kammermusik','Chamber Music',when(time(6),chain(5),heal(1))],
  ['sternbild sternenregen','Sternschnuppe','Shooting Star',when(cast(4),stars(3))],
  ['sternbild kompass','Nach den Sternen','By the Stars',gain({ap:22,ms:4})],
  ['flaschenpost notanker','SOS','Mayday',when(low,veil,soon(3)),gain({hp:80})],
  ['flaschenpost schatzkarte','Strandgut','Flotsam',when(clear,parcel),rich(8)],
  ['flaschenpost krakenarm','Tiefsee','Deep Sea',when(flash,tangle(1),chill(50))],
  ['farbkasten spiegelprisma','Farbenlehre','Colour Theory',when(skill(6),sparks(5))],
  ['farbkasten kreide','Kunstunterricht','Art Class',gain({ap:22})],
  ['farbkasten regenbogen','Alle Farben','Every Colour',dmg(12)],
  ['farbkasten dreidbrille','Rot und Blau','Red and Blue',gain({ad:16,ap:22})],
  ['schreibmaschine tintenfass','Großer Roman','The Great Novel',when(skill(5),letters(2))],
  ['schreibmaschine runenstein','Druckbuchstaben','Block Letters',gain({ap:32})],
  ['schreibmaschine schlussstrich','Punkt am Ende','Full Stop',when(kill(6),burst(2.2,120))],
  ['zylinderhut kartentrick','Abrakadabra','Abracadabra',when(cast(5),bunny)],
  ['zylinderhut verwandlungsstab','Zaubershow','Magic Show',when(flash,stun(1.5),sparks(4))],
  ['zylinderhut tarnkappe','Und weg!','And Gone!',when(flash,veil)],
  ['zylinderhut brutei','Osterhase','Easter Bunny',when(kill(10),bunny),gain({hp:80})],
  ['brennglas lupe','Ameisen in Gefahr','Ants Beware',vs('small',16)],
  ['brennglas sonnenklinge','Sonnenbrand','Sunburn',when(hit(6),burn(3))],
  ['brennglas sonnenfinsternis','Sonnenwende','Solstice',gain({ap:36})],
  ['brennglas horizontstrahl','Brennpunkt','Focal Point',when(skill(8),beam),gain({ap:12})],
  ['brieftaube donnerfeder','Vogelschwarm','Flock of Birds',when(hit(8),letters(2))],
  ['brieftaube abholschein','Einschreiben','Registered Mail',when(kill(9),letters(3))],
  ['brieftaube kettenbrief','Posteingang','Inbox',when(kill(5),letters(3))],
  ['kettenbrief weltenkette','Weitersagen','Pass It On',when(kill(3),chain(6))],
  ['kettenbrief giftflasche','Virus','Contagion',when(kill(5),fire('#b7e34d'))],
  ['kondensator gewitterkrone','Umspannwerk','Substation',when(ult,chain(12)),gain({ap:26})],
  ['kondensator kernreaktor','Kraftwerk','Power Plant',when(cast(5),soon(1),chain(5))],
  ['kondensator sternenkern','Sonnenkollektor','Solar Panel',gain({ap:34})],
  ['zugabe nachklang','Von vorn','Da Capo',when(cast(5),echo),gain({ha:8})],
  ['zugabe startglocke','Vorhang auf','Curtain Up',when(wave,soon(4),rage(15,8))],
  ['zugabe notenblatt','Applaus','Applause',when(ult,haste(40,8),rage(25,8))],
  ['aufklappbuch turmschild','Papierburg','Paper Castle',when(wave,fort,guard(16)),gain({ar:6})],
  ['aufklappbuch geschuetz','Verteidigungslinie','Line of Defence',when(time(8),fort)],
  ['aufklappbuch lesezeichen','Bilderbuch','Picture Book',when(cast(5),fort)],
  ['aufklappbuch turmhoch','Wolkenkratzer','Skyscraper',when(time(9),fort),gain({hp:100})],
  ['taschenrechner sparschwein','Zinseszins','Compound Interest',when(clear,coins(55)),rich(8)],
  ['taschenrechner kerbholz','Eins im Sinn','Carry the One',dmg(9)],
  ['taschenrechner glueckssieben','Rechenfehler','Miscalculation',when(skill(8),burst(2.2,100))],
  ['taschenlampe nachtlaterne','Nachtwache','Night Watch',gain({ap:30})],
  ['taschenlampe gluehwuermchen','Zeltlager','Summer Camp',when(time(5),sparks(4))],
  ['taschenlampe schattenkrone','Schattenspiel','Shadow Play',when(kill(8),bugs(2))],
  ['taschenlampe horizontstrahl','Fernlicht','Full Beam',when(cast(4),beam),far(6)],
  // --- The large newcomers: defence -----------------------------------------------------------------------------
  ['bandsalat rueckspultaste','Bleistift im Rad','Pencil in the Reel',when(hurt,soon(.6))],
  ['bandsalat filmrolle','Filmriss','Torn Film',when(time(7),tangle(.8))],
  ['bandsalat stachelkette','Verheddert','All Tangled Up',when(hurt,tangle(.6))],
  ['airbag rammbock','Aufprall','Crash Test',when(hurt,burst(1.6,130))],
  ['airbag federkissen','Weiche Landung','Soft Landing',tough('healthy',15)],
  ['airbag duesenrucksack','Schleudersitz','Ejector Seat',when(low,veil,push,heal(14)),gain({ms:5})],
  ['stoppschild kugelfang','Bis hierhin','This Far',tough('still',20)],
  ['stoppschild rote-karte','Hausverbot','Banned for Life',when(poke,stun(.8))],
  ['stoppschild wegweiser','Verkehrserziehung','Road Safety Lesson',when(time(8),scare(1.5))],
  ['versicherungspolice zweites-leben','Lebensversicherung','Life Insurance',when(low,heal(20),coins(150))],
  ['versicherungspolice porzellanhaut','Schadensfall','A Claim Is Filed',when(hurt,coins(4))],
  ['versicherungspolice airbag','Gut abgesichert','Fully Covered',gain({hp:160}),when(hurt,guard(4))],
  ['vogelscheuche windmauer','Auf freiem Feld','Out in the Fields',when(time(9),scare(1.6)),gain({hp:80})],
  ['vogelscheuche waldherz','Erntedank','Harvest Festival',when(clear,heal(14)),gain({hp:100})],
  ['vogelscheuche doppelgaenger','Strohmann','Straw Man',when(calm(7),guard(12))],
  ['vogelscheuche sichelschnitt','Kornfeld','Cornfield',when(hit(7),leaves(6))],
  ['stehaufmaennchen eisenlunge','Unverwüstlich','Indestructible',when(hurt,heal(2)),gain({hp:120})],
  ['stehaufmaennchen gegengewicht','Tiefer Schwerpunkt','Low Centre of Gravity',gain({hp:100,ar:16})],
  ['stehaufmaennchen phoenixfeder','Immer wieder','Time and Again',when(low,heal(30),rage(20,6))],
  ['rueckendeckung steinmantel','Fels in der Brandung','Rock in the Surf',tough('rock',20),gain({ar:12})],
  ['rueckendeckung tarnkappe','Versteck','Hiding Place',during('rock',26)],
  ['rueckendeckung steinschleuder','Schützengraben','Trench',during('rock',20),tough('rock',12)],
  ['rettungsring notanker','Mann über Bord','Overboard',when(low,veil,guard(25)),gain({hp:120})],
  ['rettungsring sandburg','Badewetter','Swimming Weather',when(clear,heal(10)),gain({hp:60})],
  ['rettungsring flutwelle','Land in Sicht','Land Ahoy',when(cast(6),guard(10)),gain({ms:5})],
  ['mosaik werkzeugtasche','Handarbeit','Handiwork',when(clear,core())],
  ['mosaik porzellanhaut','Scherben bringen Glück','Lucky Shards',gain({cr:12}),tough('clean',6)],
  ['mosaik sammlerkrone','Kunstsammlung','Art Collection',dmg(11)],
  ['fanghandschuh wurfholz','Fang!','Catch!',when(miss,sparks(4))],
  ['fanghandschuh staubsauger','Alles meins','All Mine',when(calm(4),wipe)],
  ['hamsterbacken thermoskanne','Vorratskammer','Larder',when(clear,heal(16)),gain({hp:60})],
  ['hamsterbacken brummkreisel','Hamsterrad','Hamster Wheel',during('run',12),gain({ms:4})],
  ['hamsterbacken blutegel','Vollgesogen','Soaked Full',gain({ls:5})],
  ['hamsterbacken allesfresser','Große Klappe','Big Mouth',grow(kill(10),'hp',5,500)],
  ['haaresbreite federleicht','Um ein Haar','By a Whisker',when(miss,rage(14,3))],
  ['haaresbreite weisse-weste','Tanz auf der Klinge','Dancing on the Blade',during('clean',18)],
  ['haaresbreite klingensprung','Nassrasur','Close Shave',when(miss,leaves(5))],
  ['schuldschein goldzahn','Pfandhaus','Pawn Shop',rich(14)],
  ['schuldschein blutvertrag','Das Kleingedruckte','The Small Print',during('hurt',26)],
  ['schuldschein sparschwein','Auf Pump','On Credit',thrift(6)],
  ['kuckucksuhr stoppuhr','Zur vollen Stunde','On the Hour',when(time(6),soon(.7))],
  ['kuckucksuhr brutei','Untergeschoben','Cuckoo in the Nest',when(time(7),bugs(1))],
  ['kuckucksuhr vogelscheuche','Vogelkunde','Birdwatching',when(time(8),scare(1.5),heal(1))],
  ['kuckucksuhr stundenzeiger','Viertel nach zwölf','Quarter Past Twelve',when(time(12),rocket,heal(3))],
  ['brummkreisel kreissaege','Drehwurm','Dizzy Spell',during('run',15)],
  ['brummkreisel aufziehmaus','Spielzeugkiste','Toy Box',gain({ms:5,ar:6})],
  ['brummkreisel windschuhe','Wirbelwind','Whirlwind',tough('run',16)],
  ['brummkreisel klingenwirbel','Pirouette','On Pointe',gain({as:14,ms:4})],
  ['rucksack kompass','Weltreise','World Tour',when(clear,coins(50)),gain({ms:5})],
  ['rucksack reiseapotheke','Wanderung','Hiking Trip',when(clear,heal(12)),gain({hp:80})],
  ['rucksack schatzkarte','Abenteuerlust','Wanderlust',when(kill(25),core())],
  ['rucksack winzling','Handgepäck','Hand Luggage',gain({hp:60,ms:6})],
  ['springteufel wuchtring','Kinnhaken','Uppercut',vs('close',16)],
  ['springteufel zauberfaust','Linke Gerade','Left Jab',when(hit(6),stun(.5))],
  ['springteufel zylinderhut','Überraschungsgast','Surprise Guest',when(flash,burst(2,110))],
  ['gegenpol magnetklinge','Magnetfeld','Magnetic Field',when(time(5),wipe)],
  ['gegenpol kernmagnet','Nordpol, Südpol','North and South',when(kill(28),core())],
  ['gegenpol schwarzes-loch','Abstoßend','Repulsive',when(hurt,push,chill(40))],
  ['matroschka winzling','Die Kleinste','The Smallest One',gain({ms:8}),tough('hurt',8)],
  ['matroschka vier-seelen','Eine in der anderen','One inside Another',when(low,heal(20),veil),gain({hp:100})],
  ['matroschka schneckenhaus','Drei Wände','Three Walls',gain({hp:120,ar:10})],
  ['spinnennetz fallenkiste','Fliegenfänger','Flytrap',vs('stuck',26)],
  ['spinnennetz kaefernest','Acht Beine mehr','Eight More Legs',when(kill(6),bugs(1))],
  ['spinnennetz stecknadel','Altweibersommer','Gossamer',when(crit,chill(28))],
  ['spinnennetz steinauge','Starr vor Schreck','Scared Stiff',vs('stuck',20),vs('slowed',8)],
  // --- The large newcomers: abilities ---------------------------------------------------------------------------
  ['rueckfahrkarte siebenmeiler','Kurztrip','Short Trip',when(flash,rage(20,3)),cool(10)],
  ['rueckfahrkarte zeitmaschine','Rückblende','Flashback',when(cast(5),soon(1.4))],
  ['rueckfahrkarte geisterzug','Fahrplan','Timetable',when(cast(6),soon(1)),gain({ms:5})],
  ['fernbedienung zeitlupe','Standbild','Still Frame',when(cast(6),slow),vs('slowed',10)],
  ['fernbedienung stille-sekunde','Stummfilm','Silent Film',when(cast(6),wipe),gain({ha:10})],
  ['popcornmaschine filmrolle','Kinoabend','A Night at the Cinema',when(kill(4),popcorn(7))],
  ['popcornmaschine feuerwerk','Volksfest','Village Fair',when(kill(5),popcorn(10))],
  ['popcornmaschine allesfresser','Der große Eimer','The Jumbo Bucket',when(kill(9),heal(4),popcorn(8))],
  ['felsenwurf schockwelle','Erdrutsch','Landslide',when(cast(4),boulder)],
  ['felsenwurf titanenform','Riesenspielzeug','Giant’s Toy',gain({hp:160}),vs('close',8)],
  ['rochade turmschild','Königsflügel','Kingside',when(flash,guard(12))],
  ['rochade schachuhr','Zugzwang','Your Move',when(stand(3),soon(1))],
  ['rochade kronzacken','Schach dem König','Check',vs('boss',28)],
  ['staubsauger hakenwurf','Großputz','Spring Cleaning',when(cast(5),pull,wipe)],
  ['staubsauger schwarzes-loch','Alles weg','All Gone',when(cast(4),pull),vs('close',8)],
  ['staubsauger fliegender-teppich','Unter den Teppich gekehrt','Swept under the Rug',when(time(6),wipe)],
  ['staubsauger weisse-weste','Porentief rein','Spick and Span',during('clean',15)],
  ['luftpost brieftaube','Expresslieferung','Express Delivery',when(clear,parcel),when(kill(10),letters(3))],
  ['luftpost duesenrucksack','Fallschirmsprung','Parachute Jump',when(flash,burst(1.8,110))],
  ['luftpost kompass','Sendung verfolgt','Parcel Tracked',when(kill(25),parcel),gain({ms:5})],
  ['regieklappe filmrolle','Zweite Einstellung','Take Two',when(skill(8),echo)],
  ['regieklappe zeitlupe','Actionszene','Action Scene',vs('slowed',16)],
  ['kartentrick gluecksklee','Vier Asse','Four Aces',gain({cr:12})],
  ['kartentrick joker','Ass im Ärmel','Ace up Your Sleeve',amp(25),dmg(6)],
  ['rote-karte football','Platzverweis','Sent Off',when(elite,rage(25,6))],
  ['rote-karte adlerauge','Videobeweis','Video Replay',when(crit,mark(12))],
  ['geisterzug dampfkessel','Nachtzug','Night Train',when(ult,express),gain({ap:20})],
  ['geisterzug schattenkrone','Geisterstunde','Witching Hour',when(kill(12),express)],
  ['flutwelle regenschirm','Hochwasser','High Water',when(ult,guard(20),wipe)],
  ['flutwelle ankerkette','Sturmflut','Storm Surge',when(time(7),chill(50),push)],
  ['flutwelle krakenarm','Meeresgrund','Sea Bed',when(skill(8),tangle(.5)),gain({hp:80})],
  ['wegweiser kompass','Verlaufen','Lost',when(time(9),scare(2))],
  ['wegweiser wanderschuhe','Rundweg','Round Trip',gain({hp:40,ms:4})],
  ['sofortbild lupe','Beweisfoto','Photographic Evidence',vs('elite',20)],
  ['sofortbild eiszeit','Eingefroren','Frozen in Time',when(cast(5),stun(1.4)),vs('stuck',12)],
  ['sofortbild andenken','Fotoalbum','Photo Album',gain({hp:90,ad:8,ap:12})],
  // --- The large newcomers: prismatic ones and extras -----------------------------------------------------------
  ['joker zockerhand','Volles Haus','Full House',amp(28),spins(1)],
  ['joker chaoswuerfel','Wilde Karte','Wild Card',dmg(12)],
  ['leihausweis notizbuch','Ausgeliehen','On Loan',gain({ad:12,ap:20})],
  ['leihausweis lesezeichen','Vorlesestunde','Story Time',when(cast(5),heal(3)),gain({ap:20})],
  ['verstaerker klangkristall','Rückkopplung','Feedback',when(cast(5),burst(1.8,120))],
  ['verstaerker kriegstrommel','Lauter!','Louder!',amp(32)],
  ['verstaerker glaskanone','Volle Lautstärke','Full Volume',dmg(12)],
  ['chamaeleon tarnkappe','Gut getarnt','Well Disguised',when(calm(8),veil)],
  ['chamaeleon spiegelkoenig','Nachahmer','Copycat',when(cast(6),bugs(2))],
  ['chamaeleon farbkasten','Farbwechsel','Change of Colour',gain({ad:18,ap:26})],
  ['schachuhr sonnenuhr','Bedenkzeit','Time to Think',during('still',18)],
  ['schachuhr steinmantel','Geduldsspiel','A Game of Patience',tough('still',20)],
  ['perpetuum-mobile gegengewicht','Energieerhaltung','Conservation of Energy',gain({ha:22})],
  ['perpetuum-mobile kurbel','Schwungrad','Flywheel',when(kill(4),haste(25,4))],
  ['glueckssieben gluecksklee','Siebter Himmel','Seventh Heaven',when(kill(7),heal(7))],
  ['schneeballsystem hagelkorn','Schneeballschlacht','Snowball Fight',when(hit(6),chill(40))],
  ['schneeballsystem schneekugel','Schneemann','Snowman',gain({hp:150}),vs('slowed',8)],
  ['roter-knopf zeitzuender','Drei, zwei, eins','Three, Two, One',when(time(10),burst(3.4,170))],
  ['roter-knopf fernbedienung','Falscher Knopf','Wrong Button',when(cast(7),burst(2.8,150))],
  ['roter-knopf notanker','Notbremse','Emergency Brake',when(low,slow,stun(2),heal(10)),dmg(6)],
  ['wunderlampe goldene-hand','Tausend Goldstücke','A Thousand Gold Coins',rich(16)],
  ['wunderlampe fliegender-teppich','Tausendundeine Nacht','A Thousand and One Nights',gain({ap:32,ms:5})],
  ['regenbogen goldzahn','Topf voll Gold','Pot of Gold',when(clear,coins(100)),rich(8)],
  ['regenbogen regenschirm','Nach dem Regen','After the Rain',when(clear,heal(10)),gain({as:12})],
  ['regenbogen spiegelprisma','Lichtbrechung','Refraction',when(hit(7),beam)],
  ['adventskalender schneekugel','Heiligabend','Christmas Eve',when(clear,parcel),gain({hp:60})],
  ['adventskalender kerzenstummel','Erster Advent','The First Candle',when(clear,heal(8)),gain({ap:12})],
  ['adventskalender stoppuhr','Vorfreude','Anticipation',grow(clear,'as',1,40)],
  ['adventskalender wundertuete','Zwei Geschenke','Two Presents',when(clear,parcel),gain({cr:6})],
  ['testament schuldschein','Erbstreit','A Disputed Will',rich(12)],
  ['testament phoenixfeder','Auferstehung','Resurrection',when(low,heal(25)),gain({hp:120})],
  ['testament tintenfass','Mit Siegel','Signed and Sealed',gain({ap:30})],
  ['testament kronzacken','Thronfolger','Heir to the Throne',dmg(10)],
  ['fliegender-teppich federleicht','Auf Wolken','On Cloud Nine',during('run',14),gain({ms:6})],
  ['fliegender-teppich drachenfluegel','Erste Klasse','First Class',during('run',8),gain({ms:8})],
  ['generalschluessel schatzkarte','Schatzkammer','Treasure Chamber',when(clear,coins(50)),when(kill(32),core())],
  ['generalschluessel stammkarte','Schlüsselkind','Latchkey Kid',thrift(6)],
  ['generalschluessel enterhaken','Einbrecher','Burglar',cool(14),rich(5)],
  ['dreidbrille filmrolle','In drei Dimensionen','In Three Dimensions',dmg(11)],
  ['dreidbrille lupe','Räumliches Sehen','Depth Perception',during('few',18)],
  ['kaugummiautomat muenzwurf','Passend zahlen','Exact Change',when(kill(7),coins(18))],
  ['kaugummiautomat luftballon','Riesenblase','A Giant Bubble',when(hurt,push,guard(3))],
  ['kaugummiautomat sparschwein','Taschengeld','Pocket Money',thrift(4),rich(4)],
  ['andenken perle','Muschelkette','Shell Necklace',gain({hp:100,ap:18})],
  ['andenken sandburg','Letzter Ferientag','Last Day of the Holidays',when(clear,heal(10)),gain({hp:50})],
  ['andenken tauschmuenze','Flohmarkt','Flea Market',thrift(5)],
  // --- Old friends, new ideas -----------------------------------------------------------------------------------
  ['blutkelch saugkerze','Nachtisch','Dessert',when(kill(5),heal(3)),gain({ls:3})],
  ['alchemistenkoffer seifenblase','Reagenzglas','Test Tube',when(cast(5),fire('#8fe0d0'))],
  ['eisenschuhe titanenform','Schwerer Schritt','Heavy Tread',when(time(6),burst(1.6,110))],
  ['angelhaken krakenarm','Der große Fang','The Big One',when(kill(9),pull,burst(1.6,110))],
  ['marionettenkreuz klammeraffe','Kasperletheater','Puppet Theatre',when(kill(8),scare(2))],
  ['kreissaege kaefernest','Sägemehl','Sawdust',during('crowd',20)],
  ['weitblick nebelschleier','Aus dem Nebel','Out of the Mist',when(calm(5),double),far(5)],
  ['koenigsdorn schachuhr','Bauernopfer','Pawn Sacrifice',vs('boss',20),vs('elite',10)],
  ['winteruhr wetterhahn','Kälteeinbruch','Cold Snap',when(calm(6),chill(55)),gain({ap:15})],
  ['bergkristall schatzkarte','Kristallhöhle','Crystal Cave',during('guard',10),when(kill(35),core())],
  ['stossstab gegenpol','Persönlicher Abstand','Personal Space',when(miss,push),gain({ar:10})],
  ['prallschild fanghandschuh','Zurück an Absender','Return to Sender',when(miss,letters(2))],
  ['jagdhorn wegweiser','Treibjagd','Driven Hunt',vs('elite',12),when(elite,haste(30,6))],
  ['sturmzeichen fliegender-teppich','Turbulenzen','Turbulence',when(miss,chain(4))],
  ['seelenglas geisterzug','Seelenzug','Train of Souls',when(kill(14),express)],
  ['nachtfalter lavalampe','Lampenfieber','Stage Fright',when(kill(6),bugs(1)),gain({ap:10})],
  ['rachegeist mahngebuehr','Letzte Mahnung','Final Notice',when(hurt,mark(20)),vs('old',14)],
  ['kugelfang vogelscheuche','Lockvogel','Decoy',when(hurt,bunny)],
  ['blutharnisch schuldschein','Blutgeld','Blood Money',when(hurt,coins(3)),gain({hp:80})],
  ['ehrgeiz wanderpokal','Immer die Nummer eins','Always Number One',grow(kill(15),'ad',1,60)],
  ['hexenspitze zylinderhut','Spitz und rund','Pointed and Round',gain({ap:26})],
  ['hexenspitze notenblatt','Zauberspruch','Incantation',when(cast(4),burst(1.6,100))],
  ['echofunken heimkehrer','Ruf ins Tal','A Call across the Valley',when(hit(6),sparks(4))],
  ['fiebermaske thermoschock','Schüttelfrost','The Shivers',when(skill(8),chill(40),burn(2))],
  ['restglut feuerwerk','Neujahrsmorgen','New Year’s Morning',vs('burning',16)],
  ['leerennadel radiergummi','Nichts bleibt','Nothing Remains',when(cast(5),wipe),vs('weak',8)],
  ['letzte-linie stoppschild','Nicht weiter','No Further',tough('hurt',20),gain({ar:8})],
  ['schuppenhaut jungdrache','Erste Häutung','First Moult',gain({hp:120,ar:8})],
  ['feuerspur lavalampe','Lavastrom','Lava Flow',when(time(6),fire('#ff7ac0'))],
  ['zeitstopp schachuhr','Die Uhr steht','Clock Stopped',when(stand(3),slow)],
  ['wundertuete kaugummiautomat','Jeden Tag etwas','Something Every Day',when(clear,parcel),gain({as:8})],
  ['blutkelch wanderpokal','Siegertrunk','Victory Drink',when(elite,heal(12),rage(20,5))],
  ['waage taschenrechner','Genau abgewogen','Weighed Exactly',gain({ad:14,ap:24})],
  ['sollbruchstelle dominostein','Dünnes Eis','Thin Ice',when(kill(6),crack(4))],
  ['kaugummi klammeraffe','Klebt wie verrückt','Sticks like Mad',when(hit(9),tangle(.4))],
  ['wuerfelzucker brummkreisel','Zuckerschock','Sugar Rush',when(kill(5),haste(20,3)),gain({ms:3})],
  ['angelhaken rettungsring','Angelurlaub','Fishing Trip',when(clear,heal(8),coins(10))],
  ['kohlestueck dampfkessel','Heizer','Stoker',when(cast(6),burn(3)),gain({ap:10})],
  ['kohlestueck geisterzug','Dampf ablassen','Letting Off Steam',when(ult,burst(3,160)),gain({ap:8})],
  ['zwiebel hamsterbacken','Vorrat für den Winter','Winter Supplies',gain({hp:80,rg:1})],
  ['rubbellos wunderlampe','Drei Wünsche frei','Three Free Wishes',spins(1),gain({cr:4})],
  ['rubbellos muenzwurf','Freigerubbelt','Scratch and Win',spins(1),rich(4)],
  ['flinkdolch zielauge','Flinke Finger','Nimble Fingers',gain({as:5,cr:2})],
  ['rotglas wanderschuhe','Frischer Mut','Fresh Courage',gain({hp:50,ms:2})],
  ['blutzahn flinkdolch','Schneller Biss','Quick Bite',when(hit(8),heal(1))],
  ['rotglas blechweste','Dicke Haut','A Thick Hide',tough('healthy',7)],
  ['kurzklinge zielauge','Gut gezielt','Well Aimed',vs('full',12)],
  ['funkenstein moosperle','Feenstaub','Fairy Dust',when(cast(3),heal(1))],
  ['kerzenstummel wuerfelzucker luftballon','Geburtstagsfeier','Birthday Party',when(kill(6),sparks(3),heal(1)),gain({as:6})],
  ['sandburg sandkorn angelhaken','Ferien am Meer','Holiday by the Sea',when(clear,heal(10)),gain({hp:70,rg:1})],
  ['aufziehmaus zahnrad eieruhr','Tick, tack','Tick, Tock',when(time(7),soon(.6)),gain({ha:6})],
  ['kieselstein gummiband papierflieger','Unfug','Mischief',when(hit(6),sparks(3)),far(4)],
  ['regenschirm luftballon windrad','Davongeflogen','Carried Away',when(flash,guard(6)),gain({ms:6})],
  ['stempelkarte abholschein rubbellos','Im Kiosk','At the Kiosk',spins(1),when(clear,coins(40))],
  // --- The newcomers in threes ----------------------------------------------------------------------------------
  ['lesezeichen buecherwurm mahngebuehr','Lesesaal','Reading Room',gain({ap:40,ha:10}),when(cast(3),soon(.6))],
  ['sternbild nachthimmel sternenkern','Milchstraße','Milky Way',when(skill(7),stars(3)),gain({ap:35})],
  ['brieftaube kettenbrief luftpost','Hauptpostamt','Main Post Office',when(kill(4),letters(4)),when(clear,parcel)],
  ['fernbedienung filmrolle bandsalat','Videoabend','Movie Night',when(time(6),slow),dmg(12)],
  ['regieklappe filmrolle popcornmaschine','Premiere','Premiere',when(kill(4),popcorn(8)),dmg(10)],
  ['rochade schachuhr turmhoch','Schachmatt','Checkmate',vs('boss',25),when(stand(3),rage(25,4))],
  ['kartentrick zockerhand wuerfelbecher','Spielkasino','Casino',when(cast(4),coins(20)),gain({cr:10}),spins(2)],
  ['geisterzug rueckfahrkarte wegweiser','Endstation','End of the Line',when(kill(10),express),gain({ms:8})],
  ['flutwelle flaschenpost rettungsring','Schiffbruch','Shipwreck',gain({hp:200,ap:30}),when(low,veil,heal(20))],
  ['verstaerker notenblatt kriegstrommel','Rockkonzert','Rock Concert',amp(35),when(cast(3),burst(1.6,130))],
  ['perpetuum-mobile uhrwerkherz zahnrad','Ewiges Uhrwerk','Endless Clockwork',gain({ha:20}),when(kill(3),soon(.4))],
  ['glueckssieben gluecksrad kaugummiautomat','Spielhalle','Arcade',spins(2),when(kill(7),coins(30)),gain({cr:7})],
  ['schneeballsystem eiszeit eisfaust','Lawine','Avalanche',vs('slowed',16),when(kill(7),chill(60),burst(2,130))],
  ['regenbogen farbkasten spiegelprisma','Kunterbunt','All the Colours',gain({ad:20,ap:30}),when(hit(8),sparks(4))],
  ['feuerwerk popcornmaschine luftballon','Rummelplatz','Fun Park',when(kill(5),rocket,popcorn(6))],
  ['stehaufmaennchen brummkreisel springteufel','Spielwarenladen','Toy Shop',gain({hp:200,ar:18}),when(hurt,push,leaves(6))],
  ['steinschleuder felsenwurf rueckendeckung','Felsenfest','Solid as a Rock',during('rock',26),tough('rock',20),when(hit(8),boulder)],
  ['goldene-kugel muenzwurf taschenrechner','Kassensturz','Counting the Cash',rich(16),when(crit,coins(1)),dmg(5)],
  ['airbag stoppschild rueckfahrkarte','Straßenverkehr','Rush Hour',gain({ar:22,ms:6}),when(hurt,push,stun(.6))],
  ['fadenkreuz zielscheibe goldene-kugel','Meisterschütze','Marksman',vs('full',30),gain({cr:12,cd:30})],
  ['wetterhahn regenbogen sonnenuhr','Aprilwetter','April Weather',when(time(6),stars(3),chill(30)),gain({ap:30})],

  ['schwarzes-loch meteor nachthimmel','Ende der Welt','End of the World',when(skill(7),stars(4)),when(cast(4),pull)]
]

export const combos = list.map(([need,de,en,...effects]) => {
  const on = {}
  // Two effects of one combo keep their own counters.
  effects.forEach((e, i) => { for (const k in e.on) { const before = on[k]
    const own = {stat:a => a[1],more:a => a[1],turn:a => a[1],hit:a => a[2],skill:a => a[2],kill:a => a[2],mul:a => a[2],hurt:a => a[2],strong:a => a[2]}[k] ?? (a => a[1]), slot = {hit:2,skill:2,kill:2,mul:2,hurt:2,strong:2}[k] ?? 1
    const f = (...a) => { const b = own(a), all = [...a]; if (b && i) all[slot] = b['x'+i] ??= {}; return e.on[k](...all) }
    on[k] = !before ? f : k==='mul' || k==='strong' ? (...a) => before(...a)*f(...a) : k==='hurt' ? (g, n, ...a) => f(g,before(g,n,...a),...a) : (...a) => { before(...a); f(...a) }
  } })
  return {id:need.replaceAll(' ','+'),need:need.split(' '),de,en,text:{de:effects.map(e => e.de).join(' '),en:effects.map(e => e.en).join(' ')},k:effects.reduce((n, e) => n+e.k,0),on}
})
// How strong a combo is, from 1 to 4
export const force = c => c.k<8 ? 1 : c.k<14 ? 2 : c.k<24 ? 3 : 4
export const comboOf = Object.fromEntries(combos.map(c => [c.id,c]))
// The joker stands in for one missing item: the two strongest combos that would need only that. It can not be itself and someone else.
// The same items always belong to the same combos, so the last answers stay.
const links = new Map()
export const linksOf = ids => {
  const key = ids.join()
  let out = links.get(key)
  if (!out) { if (links.size>200) links.clear(); links.set(key,out = search(ids)) }
  return [...out]
}
const search = ids => {
  const all = combos.filter(c => c.need.every(id => ids.includes(id)))
  if (!ids.includes('joker')) return all
  const lack = c => c.need.filter(id => !ids.includes(id))
  return [...all,...combos.filter(c => lack(c).length===1 && !c.need.includes('joker') && !byId[lack(c)[0]].secret).sort((a, b) => b.k-a.k).slice(0,2)]
}
// The places in a bag that belong to a combo. The joker takes the place of what is missing.
export const placesOf = (bag, c) => {
  const at = id => bag.findIndex(b => b.id===id || b.mate?.id===id)
  return [...new Set(c.need.map(id => at(id)<0 ? at('joker') : at(id)))].filter(n => n>=0).sort((a, b) => a-b)
}
export const fitting = id => combos.filter(c => c.need.includes(id))
// What this item would do for you: the combos it completes, and sets of three that it brings to two
export function chances(bag, id) {
  const own = inside(bag).map(b => b.id), list = own.includes(id) ? [] : fitting(id), missing = c => c.need.filter(x => x!==id && !own.includes(x)).length
  return {full:list.filter(c => !missing(c)),part:list.filter(c => c.need.length===3 && missing(c)===1)}
}
