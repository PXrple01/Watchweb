// Items that belong together. While you carry all of them they do something extra. The file in the lobby
// gives hints, and the shop marks an item that fits to what you carry.
//
// One row: the items, German name, English name, then one or more effects. An effect knows what it
// does and how to say it, so text and numbers can not drift apart. In there b is the counter of the combo.
import { byId } from './craft.js'
import { TAU, ahead, angle, cooldown, dist } from './math.js'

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
  close:['Gegner direkt bei dir','enemies right next to you',(g, o) => dist(g.hero,o)<130+o.r],big:['große Gegner','big enemies',(g, o) => o.r>18],small:['kleine Gegner','small enemies',(g, o) => o.r<15]
}
const vs = (k, n) => worth(n*({boss:.35,full:.35,elite:.5}[k] ?? .6),plain(`Du machst ${n} % mehr Schaden gegen ${kinds[k][0]}`,`You deal ${n}% more damage to ${kinds[k][1]}`,{mul:(g, o) => kinds[k][2](g,o) ? 1+n/100 : 1}))
const states = {
  guard:['du einen Schild hast','you have a shield',g => g.hero.guard>0],still:['du still stehst','you stand still',g => Math.hypot(g.hero.vx,g.hero.vy)<25],run:['du läufst','you walk',g => Math.hypot(g.hero.vx,g.hero.vy)>60],
  healthy:['du über 80 % Health hast','you have more than 80% Health',g => g.hero.hp>g.hero.max*.8],hurt:['du unter halber Health bist','you are below half of your Health',g => g.hero.hp<g.hero.max*.5],clean:['dich in dieser Welle nichts getroffen hat','nothing has hit you in this wave',g => g.clean]
}
const during = (k, n) => worth(n*(k==='hurt' ? .35 : .65),plain(`Du machst ${n} % mehr Schaden, solange ${states[k][0]}`,`You deal ${n}% more damage while ${states[k][1]}`,{mul:g => states[k][2](g) ? 1+n/100 : 1}))
const tough = (k, n) => worth(n*(k==='hurt' ? .4 : .55),plain(`Du nimmst ${n} % weniger Schaden, solange ${states[k][0]}`,`You take ${n}% less damage while ${states[k][1]}`,{hurt:(g, x) => states[k][2](g) ? x*(1-n/100) : x}))
const names = {ad:['Attack Damage','Attack Damage'],as:['% Attack Speed','% Attack Speed'],cr:['% Crit Chance','% Crit Chance'],ls:['% Life Steal','% Life Steal'],ap:['Ability Power','Ability Power'],ha:['% Cooldown Reduction','% Cooldown Reduction'],hp:['Health','Health'],ar:['Armor','Armor'],rg:['Health Regen','Health Regen'],ms:['% Move Speed','% Move Speed'],cd:['% Crit Damage','% Crit Damage']}
// What one point of a value is about worth
const each = {ad:.5,as:.6,cr:.7,ls:2,ap:.35,ha:.6,hp:.05,ar:.5,rg:2,ms:1.2,cd:.35}
const shown = (k, n) => k==='ha' ? cooldown(n) : n
const gain = values => { const e = Object.entries(values); return worth(e.reduce((sum, [k,n]) => sum+n*each[k],0),plain(e.map(([k,n]) => `+${shown(k,n)} ${names[k][0]}`).join(' und '),e.map(([k,n]) => `+${shown(k,n)}${names[k][1][0]==='%' ? '' : ' '}${names[k][1]}`).join(' and '),{stat:v => { for (const [k,n] of e) v[k] += n }})) }
const part = (from, to, n) => worth(11,plain(`${n} % von ${from==='hp' ? 'deiner Health' : from==='ar' ? 'deiner Armor' : from==='ap' ? 'deiner Ability Power' : from==='ms' ? 'deinem zusätzlichen Move Speed' : 'deinem Attack Damage'} kommen als ${names[to][0].replace('% ','')} dazu`,`${n}% of your ${from==='ms' ? 'extra Move Speed' : names[from][1]} is added as ${names[to][1].replace('% ','')}`,{turn:v => { v[to] += v[from]*n/100 }}))
const grow = (w, k, n, max) => { const e = w[2]((g, b) => { if ((b.sum || 0)<max) { b.sum = (b.sum || 0)+n; g.dirty = true } }); return worth(max*each[k]*.35,{de:`${w[0]} bekommst du +${n} ${names[k][0]} für den ganzen Lauf, bis zu ${max}.`,en:`${w[1].replace(/,$/,'')}, you get +${n}${names[k][1][0]==='%' ? '' : ' '}${names[k][1]} for the whole run, up to ${max}.`,on:{...e,stat:(v, b) => { v[k] += b.sum || 0 }}}) }
const rich = n => worth(.7*n,plain(`Kills geben ${n} % mehr Punkte`,`Kills give ${n}% more points`,{stat:v => { v.pts += n/100 }}))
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
  ['reiseapotheke pflaster','Erste Hilfe','First Aid',when(low,heal(12))],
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

  ['schwarzes-loch meteor nachthimmel','Ende der Welt','End of the World',when(skill(7),stars(4)),when(cast(4),pull)]
]

export const combos = list.map(([need,de,en,...effects]) => {
  const on = {}
  // Two effects of one combo keep their own counters.
  effects.forEach((e, i) => { for (const k in e.on) { const before = on[k]
    const own = {stat:a => a[1],more:a => a[1],turn:a => a[1],hit:a => a[2],skill:a => a[2],kill:a => a[2],mul:a => a[2],hurt:a => a[2]}[k] ?? (a => a[1]), slot = {hit:2,skill:2,kill:2,mul:2,hurt:2}[k] ?? 1
    const f = (...a) => { const b = own(a), all = [...a]; if (b && i) all[slot] = b['x'+i] ??= {}; return e.on[k](...all) }
    on[k] = !before ? f : k==='mul' ? (...a) => before(...a)*f(...a) : k==='hurt' ? (g, n, ...a) => f(g,before(g,n,...a),...a) : (...a) => { before(...a); f(...a) }
  } })
  return {id:need.replaceAll(' ','+'),need:need.split(' '),de,en,text:{de:effects.map(e => e.de).join(' '),en:effects.map(e => e.en).join(' ')},k:effects.reduce((n, e) => n+e.k,0),on}
})
// How strong a combo is, from 1 to 4
export const force = c => c.k<8 ? 1 : c.k<14 ? 2 : c.k<24 ? 3 : 4
export const comboOf = Object.fromEntries(combos.map(c => [c.id,c]))
// The joker stands in for one missing item: the two strongest combos that would need only that
export const linksOf = ids => {
  const all = combos.filter(c => c.need.every(id => ids.includes(id)))
  if (!ids.includes('joker')) return all
  const lack = c => c.need.filter(id => !ids.includes(id))
  return [...all,...combos.filter(c => lack(c).length===1 && !byId[lack(c)[0]].secret).sort((a, b) => b.k-a.k).slice(0,2)]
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
