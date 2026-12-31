// All items: what they cost, what they add and what they do. The pictures are items/<id>.webp.
//
// One row: id, German name, English name, price, values, the two parts, German text, English text,
// what it does. In there b is the item in your bag. It keeps its own counters, mostly b.n and b.t.
//
// When game.js calls them:
// stat, more, turn: when the values are added up · tick: always · wave, clear: start and end of a wave
// shot: an attack flies off · strong: factor for it · hit: it has landed · cast: Q, W, E or R was used
// skill: such an ability has landed · flash: after D · mul: factor for all damage · after: any damage
// kill: an enemy is gone · hurt: a hit comes in, answers with what is left of it · wounded: after that
// healed: you got life back · born: an enemy appears
// low: under 30 % Health · save: at 0 life · walk: distance walked · get: just bought · use: its own key
//
// Cores make everything an item does stronger. A number such as {25+2} in the German text is 25 at first
// and 2 more with every upgrade. {} in the English text stands for the same number, {1} for the second.
// The rules read them with val(b) and val(b,1), so text and game always say the same. Damage, healing
// and shields without a number in the text take pow(b). What follows a | is only shown after an upgrade.
//
// Cursed items are the group fluch. What follows a ^ in the text is the price you pay. Every one of them has
// a combo that breaks the curse: then b.free is set and only the good half is left.
import { inside } from './combos.js'
import { TAU, ahead, angle, clamp, dist, near, wrap } from './math.js'
import { gems } from './twists.js'

const part = {ad:'kurzklinge',ap:'funkenstein',as:'flinkdolch',cr:'zielauge',ls:'blutzahn',hp:'rotglas',ar:'blechweste',rg:'moosperle',ha:'taktkugel',ms:'wanderschuhe'}

// Adds to a counter of the item. The values are added up again if it has changed.
const grow = (g, b, n = 1, max = Infinity) => {
  const now = clamp((b.n || 0)+n,0,max)
  if (now!==b.n) { b.n = now; g.dirty = true }
}
// True once every few seconds
const every = (b, dt, wait) => {
  b.t = (b.t ?? wait)-dt
  if (b.t>0) return false
  b.t += wait
  return true
}
const again = (o, name, time, wait) => { if (o[name]>time) return false; o[name] = time+wait; return true }

// What an item does grows with its upgrades
export const val = (b, k = 0) => { const [n,step] = byId[b.id].grows[k]; return n+step*(b.up || 0) }
export const pow = b => 1+.08*(b.up || 0)
export const waits = (i, b) => i.cd*(1-.05*(b.up || 0)) // seconds until an active item is ready again
const about = (g, n) => Math.floor(n)+(g.chance(n%1) ? 1 : 0) // 1.4 is one, and sometimes two

const row = (k, list) => list.map(([id,de,en,p,s,b,tde = '',ten = '',on = {},more]) => {
  const grows = [], mark = /\{([\d.]+)([+-][\d.]+)\}/g
  let at = 0
  const text = {de:tde.replace(mark,(_, n, step) => `{${grows.push([+n,+step])-1}}`),en:ten.replaceAll('{}',() => `{${at++}}`)}
  // power: there is something in it that has no number of its own in the text
  return {id,k,de,en,p,s,b:b ? b.split(' ').map(x => part[x]) : [],grows,power:Object.values(on).some(f => /\bpow\(/.test(f)),text,on,...more}
})
const none = ['','']
// What every upgrade adds on top, so that it is always worth something
export const gifts = {angriff:{ad:4},magie:{ap:7},tank:{hp:45},extra:{hp:30,ms:1},koennen:{ha:4},prisma:{dmg:.03},fluch:{dmg:.03}}

export const items = [
...row('teil',[
  ['kurzklinge','Kurzklinge','Short Blade',400,{ad:12}],
  ['funkenstein','Funkenstein','Spark Stone',400,{ap:20}],
  ['flinkdolch','Flinkdolch','Quick Dagger',400,{as:12}],
  ['zielauge','Zielauge','Aiming Eye',400,{cr:10}],
  ['blutzahn','Blutzahn','Blood Fang',400,{ls:4}],
  ['rotglas','Rotglas','Red Glass',400,{hp:150}],
  ['blechweste','Blechweste','Tin Vest',400,{ar:20}],
  ['moosperle','Moosperle','Moss Bead',400,{rg:3}],
  ['taktkugel','Taktkugel','Tempo Orb',400,{ha:10}],
  ['wanderschuhe','Wanderschuhe','Hiking Shoes',400,{ms:8}]
]),

...row('angriff',[
  ['sonnenklinge','Sonnenklinge','Sunblade',3400,{ad:45,cr:20},'ad cr',
    'Dein Crit Damage ist {250+10} % statt 200 %.','Your Crit Damage is {}% instead of 200%.',
    {stat:(v, b) => { v.cd += val(b)-200 }}],
  ['dreifachsehne','Dreifachsehne','Triple String',2700,{as:25,cr:15},'as cr',
    'Jeder Angriff schießt zwei zusätzliche Bolzen auf Gegner daneben (je {40+4} % Schaden).','Every attack fires two more bolts at enemies nearby ({}% damage each).',
    {shot:(g, o, b) => { for (const x of g.near(g.hero,g.v.range+70,o).slice(0,2)) g.bolt(x,{part:val(b)/100,first:false,r:3}) }}],
  ['donnerfeder','Donnerfeder','Thunder Feather',2800,{ad:20,as:20,ms:4},'ad as',
    'Laufen und Angreifen lädt sie auf. Voll geladen springt dein nächster Angriff als Blitz auf bis zu {5+1} Gegner.','Walking and attacking charges it. Fully charged, your next attack jumps to up to {} enemies as lightning.',
    {walk:(g, b, way) => { b.n = Math.min(100,(b.n || 0)+way/7) },
      hit:(g, o, b, n, at) => { b.n = (b.n || 0)+11; if (b.n<100) return; b.n = 0; g.chain(at,40+.7*g.v.ad+.5*g.v.ap,val(b),210,'item',.95) }}],
  ['weitblick','Weitblick','Farsight',2700,{as:20,cr:15},'as cr',
    'Du hast {30+3} % mehr Attack Range.','You have {}% more Attack Range.',
    {stat:(v, b) => { v.range *= 1+val(b)/100 }}],
  ['koenigsdorn','Königsdorn','King’s Thorn',3200,{ad:20,as:20,ls:6},'as ls',
    'Angriffe machen zusätzlich {5+0.4} % von der aktuellen Health des Gegners, bei Bossen {1+0.1} %.','Attacks also deal {}% of the enemy’s current Health, {}% against bosses.',
    {hit:(g, o, b) => { g.harm(o,o.hp*val(b,o.boss ? 1 : 0)/100,'item') }}],
  ['drittschlag','Drittschlag','Third Strike',3000,{ad:30,as:20},'ad as',
    'Jeder dritte Angriff trifft {2+0.15}-mal so hart, gegen fast besiegte Gegner {3+0.25}-mal.','Every third attack hits {} times as hard, {} times against almost defeated enemies.',
    {strong:(g, o, b) => { b.n = ((b.n || 0)+1)%3; return b.n ? 1 : val(b,o.hp<o.max*.35 ? 1 : 0) }}],
  ['glutklinge','Glutklinge','Ember Blade',3000,{ad:15,ap:25,as:15},'ap as',
    'Jeder Angriff macht den nächsten {6+0.5} % schneller, bis zu 8-mal. Drei Sekunden Pause löschen das.','Every attack makes the next one {}% faster, up to 8 times. A pause of three seconds ends it.',
    {stat:(v, b) => { v.as += val(b)*(b.n || 0) },hit:(g, o, b) => { b.t = 3; grow(g,b,1,8) },
      tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) grow(g,b,-99) }}],
  ['blutmond','Blutmond','Blood Moon',3400,{ad:40,ls:9},'ad ls',
    'Zu viel Heilung wird zum Schild, bis zu {25+2} % deiner Health.','Healing beyond full Health becomes a shield, up to {}% of your Health.',
    {stat:(v, b) => { v.over = val(b)/100 }}],
  ['kreissaege','Kreissäge','Buzz Saw',3000,{ad:35,ls:5},'ad ls',
    'Angriffe treffen auch alles direkt um das Ziel ({50+4} % Schaden).','Attacks also hit everything right around the target ({}% damage).',
    {hit:(g, o, b, n, at) => { for (const x of g.near(at,78,o)) g.harm(x,n*val(b)/100,'item') }}],
  ['schlussstrich','Schlussstrich','Final Line',3000,{ad:35,cr:15},'ad cr',
    'Gegner unter {8+0.6} % Health sterben sofort und geben {20+4} % mehr Punkte.','Enemies below {}% Health fall at once and give {}% more points.',
    {after:(g, o, b) => { if (o.hp<o.max*val(b)/(o.boss ? 200 : 100)) { o.hp = 0; o.worth = 1+val(b,1)/100 } }}],
  ['riesenfaeller','Riesenfäller','Giant Feller',3000,{ad:30,cr:15},'ad cr',
    'Bis zu {25+2} % mehr Schaden gegen Gegner mit viel Health, also Elite und Bosse.','Up to {}% more damage to enemies with a lot of Health, such as elites and bosses.',
    {mul:(g, o, b) => 1+val(b)/100*Math.min(1,o.max/(6*g.unit))}],
  ['rostbrecher','Rostbrecher','Rust Breaker',2900,{ad:25,hp:250},'ad hp',
    'Jeder Treffer nimmt dem Gegner {6+0.5} % Armor, bis zu 5-mal.','Every hit takes {}% Armor from the enemy, up to 5 times.',
    {after:(g, o, b) => { o.rust = Math.min(val(b)/20,(o.rust || 0)+val(b)/100) }}],
  ['eisfaust','Eisfaust','Ice Fist',2800,{ad:20,hp:300},'ad hp',
    'Angriffe verlangsamen Gegner um {30+3} %.','Attacks slow enemies by {}%.',
    {hit:(g, o, b) => g.chill(o,val(b)/100,1.2)}],
  ['fernrohr','Fernrohr','Spyglass',2800,{ad:35,cr:10},'ad cr',
    'Je weiter weg das Ziel, desto mehr Schaden: bis zu {25+2} %.','The further away the target, the more damage: up to {}%.',
    {mul:(g, o, b, kind) => kind==='item' ? 1 : 1+val(b)/100*clamp(dist(g.hero,o)/330,0,1)}],
  ['siegeslauf','Siegeslauf','Victory Lap',2700,{as:30,cr:10,ms:6},'as ms',
    'Jeder Kill macht dich {3+0.2} Sekunden lang {25+2} % schneller, beim Laufen und beim Angreifen.','Every kill makes you {1}% faster for {0} seconds, walking and attacking.',
    {stat:(v, b) => { if (b.n) { v.as += val(b,1); v.ms += val(b,1) } },kill:(g, o, b) => { b.t = val(b); grow(g,b,1,1) },
      tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) grow(g,b,-1) }}],
  ['ehrgeiz','Ehrgeiz','Ambition',2900,{ad:35,ha:10},'ad ha',
    'Jeder besiegte Boss gibt dir dauerhaft +{15+1.5} Attack Damage.','Every defeated boss gives you +{} Attack Damage for good.',
    {stat:(v, b) => { v.ad += val(b)*(b.n || 0) },kill:(g, o, b) => { if (o.boss) grow(g,b) }}],
  ['pendelaxt','Pendelaxt','Pendulum Axe',3000,{ad:35,hp:150},'ad hp',
    'Jeder vierte Angriff schwingt im Kreis und trifft alles um dich herum ({90+7} % Schaden).','Every fourth attack swings in a circle and hits everything around you ({}% damage).',
    {hit:(g, o, b, n) => { b.n = ((b.n || 0)+1)%4; if (!b.n) g.blast(g.hero.x,g.hero.y,155+g.hero.r,n*val(b)/100,'item','#ffd0d8') }}],
  ['bohrbolzen','Bohrbolzen','Drill Bolt',2900,{ad:28,cr:15},'ad cr',
    'Deine Angriffe bohren sich durch und treffen alles dahinter ({60+5} % Schaden).','Your attacks drill through and hit everything behind ({}% damage).',
    {hit:(g, o, b, n, at) => { const q = ahead(at,angle(g.hero,at),230); g.fx.push({kind:'streak',x:at.x,y:at.y,tx:q.x,ty:q.y,c:'#ffdc94',end:.16,left:.16}); for (const x of g.along(at,q,8,o)) g.harm(x,n*val(b)/100,'item') }}],
  ['zwillingsdolche','Zwillingsdolche','Twin Daggers',2900,{as:30,ls:4},'as ls',
    'Jeder Angriff trifft sofort ein zweites Mal für {30+3} % Schaden.','Every attack hits again at once for {}% damage.',
    {hit:(g, o, b, n) => { g.harm(o,n*val(b)/100,'item') }}],
  ['stachelkette','Stachelkette','Spiked Chain',2800,{ad:28,as:12},'ad as',
    'Angriffe lassen Gegner 3 Sekunden lang bluten: je {2+0.2} % ihrer Health.','Attacks make enemies bleed for 3 seconds: {}% of their Health each.',
    {hit:(g, o, b) => g.burn(o,val(b)/100,3)}],
  ['adlerauge','Adlerauge','Eagle Eye',2900,{ad:18,cr:25},'ad cr',
    'Jeder kritische Treffer bringt dein Q {0.4+0.04} Sekunden früher zurück.','Every critical hit brings your Q back {} seconds sooner.',
    {hit:(g, o, b, n, at, crit) => { if (crit) g.hero.cd.q -= val(b) }}],
  ['kopfgeldbrief','Kopfgeldbrief','Bounty Letter',2800,{ad:32,ms:4},'ad ms',
    'Gegner mit voller Health trifft dein Angriff {2+0.15}-mal so hart.','Your attack hits enemies with full Health {} times as hard.',
    {strong:(g, o, b) => o.hp>=o.max*.999 ? val(b) : 1}],
  ['schnellfeuergurt','Schnellfeuergurt','Rapid Fire Belt',2900,{as:40,ms:4},'as as',
    'Nach einem Flash greifst du 4 Sekunden lang {60+6} % schneller an.','After a Flash you attack {}% faster for 4 seconds.',
    {stat:(v, b) => { if (b.n) v.as += val(b) },flash:(g, b) => { b.t = 4; grow(g,b,1,1) },tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) grow(g,b,-1) }}],
  ['wuchtring','Wuchtring','Heavy Ring',3300,{ad:50},'ad ad',
    'Deine Angriffe sind etwas langsamer, treffen aber {35+3} % härter.','Your attacks are a little slower but hit {}% harder.',
    {stat:v => { v.as -= 15 },strong:(g, o, b) => 1+val(b)/100}],
  ['blutvertrag','Blutvertrag','Blood Pact',3200,{ad:40,ls:5},'ad ls',
    'Unter halber Health machst du {25+2} % mehr Schaden.','Below half of your Health you deal {}% more damage.',
    {mul:(g, o, b) => g.hero.hp<g.hero.max*.5 ? 1+val(b)/100 : 1}],
  ['splitterpfeil','Splitterpfeil','Shard Arrow',3000,{ad:22,cr:20},'ad cr',
    'Kritische Treffer zerspringen in drei Splitter (je {20+2} % Schaden).','Critical hits burst into three shards ({}% damage each).',
    {hit:(g, o, b, n, at, crit) => { if (crit) for (const x of g.near(at,220,o).slice(0,3)) g.bolt(x,{x:at.x,y:at.y,r:3,c:'#ffdc94',land:q => g.harm(q,n*val(b)/100,'item')}) }}],
  ['magnetklinge','Magnetklinge','Magnet Blade',2800,{ad:30,as:12},'ad as',
    'Jeder dritte Angriff zieht alle Gegner im Umkreis von {160+16} zum Ziel.','Every third attack pulls all enemies within {} to the target.',
    {hit:(g, o, b, n, at) => { b.n = ((b.n || 0)+1)%3; if (b.n) return; g.spark(at.x,at.y,'#ff9d9d',val(b),.3); for (const x of g.near(at,val(b),o)) if (!x.boss && !x.still && !x.dash) x.dash = {...ahead(at,angle(at,x),x.r+22),speed:420,left:.4} }}],
  ['messerfaecher','Messerfächer','Knife Fan',2700,{ad:28,ms:6},'ad ms',
    'Bei jedem Flash fliegen {10+1} Messer in alle Richtungen.','With every Flash {} knives fly in all directions.',
    {flash:(g, b) => { for (let i = 0, k = val(b); i<k; i++) g.shoot(i/k*TAU,{n:35+.8*g.v.ad,key:'item',r:6,speed:760,left:.4,c:'#e6ecff'}) }}],
  ['jagdhorn','Jagdhorn','Hunting Horn',3000,{ad:28,hp:200},'ad hp',
    'Du machst {25+2} % mehr Schaden gegen Bosse und Elite-Gegner.','You deal {}% more damage to bosses and elite enemies.',
    {mul:(g, o, b) => o.boss || o.elite ? 1+val(b)/100 : 1}]
]),

...row('magie',[
  ['hexenspitze','Hexenspitze','Hex Point',3500,{ap:70},'ap ap',
    'Deine gesamte Ability Power steigt um {30+2.5} %.','All your Ability Power rises by {}%.',
    {turn:(v, b) => { v.ap *= 1+val(b)/100 }}],
  ['echofunken','Echofunken','Echo Sparks',2800,{ap:50,ha:10},'ap ha',
    'Trifft Q, fliegen vier Funken auf Gegner in der Nähe.','When Q hits, four sparks fly at enemies nearby.',
    {skill:(g, o, b, n, key) => {
      if (key!=='q' || b.n===g.casts) return
      b.n = g.casts
      const list = g.near(o,300)
      for (let i = 0; list.length && i<4; i++) g.bolt(list[i%list.length],{x:o.x,y:o.y,speed:520,c:'#cf9bff',land:x => g.harm(x,(15+.35*g.v.ap)*pow(b),'item')})
    }}],
  ['fiebermaske','Fiebermaske','Fever Mask',3000,{ap:40,hp:200},'ap hp',
    'Fähigkeiten setzen Gegner in Brand: 3 Sekunden lang je {3+0.25} % ihrer Health.','Abilities set enemies on fire: {}% of their Health per second for 3 seconds.',
    {skill:(g, o, b) => g.burn(o,val(b)/100,3)}],
  ['reifzepter','Reifzepter','Rime Sceptre',2600,{ap:40,hp:250},'ap hp',
    'Fähigkeiten verlangsamen Gegner 1,5 Sekunden lang um {35+3} %.','Abilities slow enemies by {}% for 1.5 seconds.',
    {skill:(g, o, b) => g.chill(o,val(b)/100,1.5)}],
  ['nachklang','Nachklang','Aftertone',2900,{ap:45,ha:10,ms:5},'ap ms',
    'Nach jeder Fähigkeit trifft dein nächster Angriff zusätzlich mit {100+8} % deiner Ability Power.','After every ability your next attack also hits with {}% of your Ability Power.',
    {cast:(g, b) => { b.n = 1 },hit:(g, o, b) => { if (b.n) { b.n = 0; g.harm(o,(20+g.v.ap)*val(b)/100,'item') } }}],
  ['taktgeber','Taktgeber','Metronome',2700,{as:25,ha:15},'as ha',
    'Jeder Angriff macht deine Fähigkeiten {0.15+0.01} Sekunden früher bereit.','Every attack readies your abilities {} seconds sooner.',
    {hit:(g, o, b) => { for (const k of ['q',...g.tools(true)]) g.hero.cd[k] -= val(b) }}],
  ['faecherlinse','Fächerlinse','Fan Lens',3000,{ap:40,ha:10},'ap ha',
    'Dein Q kommt dreifach. Die beiden äußeren machen {50+4} % Schaden.','Your Q comes three times. The two outer ones deal {}% damage.',
    {stat:(v, b) => { v.fan = val(b)/100 }}],
  ['wurfholz','Wurfholz','Throwing Wood',2600,{ap:25,ad:18},'ad ap',
    'Dein Q trifft ein zweites Mal, zum Beispiel auf dem Rückweg ({80+6} % Schaden).','Your Q hits a second time, for example on its way back ({}% damage).',
    {stat:(v, b) => { v.back = val(b)/100 }}],
  ['jahresring','Jahresring','Growth Ring',2600,{ap:30,hp:200},'ap hp',
    'Wächst mit: jede Welle +{15+1.5} Health und +{4+0.4} Ability Power, bis zu 20-mal.','Grows with you: +{} Health and +{} Ability Power per wave, up to 20 times.',
    {stat:(v, b) => { v.hp += val(b)*(b.n || 0); v.ap += val(b,1)*(b.n || 0) },clear:(g, b) => grow(g,b,1,20)}],
  ['sturmzeichen','Sturmzeichen','Storm Sign',2800,{ap:50,ms:5},'ap ms',
    'Verliert ein Gegner in 2 Sekunden ein Drittel seiner Health, schlägt ein Blitz bei ihm ein.','If an enemy loses a third of its Health within 2 seconds, lightning strikes it.',
    {after:(g, o, b, kind, n) => {
      if (!(o.sumT>g.time)) { o.sumT = g.time+2; o.sum = 0 }
      o.sum += n
      if (o.sum>o.max*(o.boss ? .12 : .33) && again(o,'struck',g.time,4)) { g.fx.push({kind:'strike',shape:'bolt',x:o.x,y:o.y,tx:o.x,ty:o.y,r:70,c:'#bfe9ff',end:.3,left:.3}); g.say('zap'); g.blast(o.x,o.y,70,(30+.7*g.v.ap)*pow(b),'item','#bfe9ff') }
    }}],
  ['restglut','Restglut','Last Embers',3200,{ap:60},'ap ap',
    '{20+2} % mehr Schaden gegen Gegner unter 40 % Health.','{}% more damage to enemies below 40% Health.',
    {mul:(g, o, b) => o.hp<o.max*.4 ? 1+val(b)/100 : 1}],
  ['nachtlaterne','Nachtlaterne','Night Lantern',2800,{ap:45,ha:15},'ap ha',
    'Fähigkeiten setzen Gegner in Brand. Jeder brennende Gegner gibt dir {5+0.4} % Ability Power.','Abilities set enemies on fire. Every burning enemy gives you {}% Ability Power.',
    {more:(v, b) => { v.ap *= 1+val(b)/100*Math.min(8,b.n || 0) },skill:(g, o) => g.burn(o,.015,3),
      tick:(g, b) => { const n = g.foes.filter(o => o.burnLeft>0).length; if (n!==(b.n || 0)) { b.n = n; g.dirty = true } }}],
  ['leerennadel','Leerennadel','Void Needle',2900,{ap:55},'ap ap',
    '{40+3} % Lethality: So viel Armor ignorieren deine Treffer.','{}% Lethality: your hits ignore that much Armor.',
    {stat:(v, b) => { v.pen = val(b)/100 }}],
  ['zauberfaust','Zauberfaust','Spell Fist',2900,{ap:45,as:20},'ap as',
    'Angriffe machen zusätzlichen Schaden: 15 + {25+2.5} % deiner Ability Power.','Attacks deal more damage: 15 + {}% of your Ability Power.',
    {hit:(g, o, b) => { g.harm(o,15+val(b)/100*g.v.ap,'item') }}],
  ['saugkerze','Saugkerze','Siphon Candle',2900,{ap:45,hp:200},'ap ls',
    'Fähigkeiten heilen dich um {8+0.7} % ihres Schadens.','Abilities heal you for {}% of their damage.',
    {skill:(g, o, b, n) => g.heal(n*val(b)/100,true)}],
  ['spiegelprisma','Spiegelprisma','Mirror Prism',3000,{ap:45,ha:10},'ap ha',
    'Jedes dritte Q kommt gleich noch einmal, umsonst und mit {100+8} % Kraft.','Every third Q comes again at once, for free and with {}% power.',
    {cast:(g, b, key) => { if (key!=='q') return; b.n = ((b.n || 0)+1)%3; if (!b.n) g.echoQ(val(b)/100,.25) }}],
  ['sonnenuhr','Sonnenuhr','Sundial',2900,{ap:40,ha:15},'ap ha',
    'Mit jeder Sekunde einer Welle triffst du 1 % härter, bis zu {30+3} %.','With every second of a wave you hit 1% harder, up to {}%.',
    {mul:(g, o, b) => 1+Math.min(val(b)/100,g.clock*.01)}],
  ['giftflasche','Giftflasche','Poison Flask',2900,{ap:42,hp:150},'ap hp',
    'Trifft eine Fähigkeit, bleibt dort 3 Sekunden lang giftiger Nebel für Gegner.','When an ability hits, poisonous mist for enemies stays there for 3 seconds.',
    {skill:(g, o, b) => {
      if (b.at>g.time) return
      b.at = g.time+.6
      let wait = 0
      g.pets.push({kind:'mist',c:'#b7e34d',x:o.x,y:o.y,r:64,left:3,tick:(g, p, dt) => { if ((wait -= dt)>0) return; wait = .5; for (const x of g.near(p,p.r)) g.harm(x,(10+.16*g.v.ap)*pow(b),'item') }})
    }}],
  ['mondscherbe','Mondscherbe','Moon Shard',2900,{ap:50,ms:4},'ap ms',
    'Nach einem Flash trifft deine nächste Fähigkeit {60+5} % härter.','After a Flash your next ability hits {}% harder.',
    {flash:(g, b) => { b.n = 1; b.c = -1 },cast:(g, b) => { if (b.n && b.c<0) b.c = g.casts; else b.n = 0 },mul:(g, o, b, kind) => b.n && b.c>=0 && kind!=='aa' && kind!=='item' ? 1+val(b)/100 : 1}],
  ['hagelkorn','Hagelkorn','Hailstone',2700,{ap:40,ar:15},'ap ar',
    'Verlangsamte Gegner nehmen {18+1.5} % mehr Schaden.','Slowed enemies take {}% more damage.',
    {mul:(g, o, b) => o.slowLeft>0 ? 1+val(b)/100 : 1}],
  ['tintenfass','Tintenfass','Inkwell',2600,{ap:30,ha:15},'ap ha',
    'Jede achte Fähigkeit gibt dir dauerhaft +{2+0.2} Ability Power, bis zu +{80+8}.','Every eighth ability gives you +{} Ability Power for good, up to +{}.',
    {stat:(v, b) => { v.ap += val(b)*(b.n || 0) },cast:(g, b) => { b.k = ((b.k || 0)+1)%8; if (!b.k) grow(g,b,1,40) }}],
  ['seelenglas','Seelenglas','Soul Jar',2800,{ap:40,rg:3},'ap rg',
    'Nach acht Kills fliegen sechs Seelen aus dem Glas auf Gegner.','After eight kills six souls fly out of the jar at enemies.',
    {kill:(g, o, b) => {
      b.n = (b.n || 0)+1
      const list = b.n>=8 ? g.near(g.hero,700,o) : []
      if (!list.length) return
      b.n = 0
      for (let i = 0; i<6; i++) g.bolt(list[i%list.length],{speed:480,r:6,c:'#bfe9ff',land:x => g.harm(x,(30+.45*g.v.ap)*pow(b),'item')})
    }}],
  ['stossstab','Stoßstab','Thrust Staff',2700,{ap:45,ar:10},'ap ar',
    'Fähigkeiten stoßen Gegner {70+9} weit von dir weg.','Abilities push enemies {} away from you.',
    {skill:(g, o, b) => { if (!o.boss && !o.still && o.hp>0 && !o.dash) o.dash = {...ahead(o,angle(g.hero,o),val(b)),speed:480,left:val(b)/350} }}],
  ['doppelkerze','Doppelkerze','Twin Candle',2800,{ap:42,ha:10},'ap ha',
    'Stirbt ein brennender Gegner, springt das Feuer auf alle in der Nähe: 3 Sekunden lang je {3.5+0.3} % ihrer Health.','When a burning enemy falls, the fire jumps to everyone nearby: {}% of their Health per second for 3 seconds.',
    {skill:(g, o) => g.burn(o,.015,3),kill:(g, o, b) => { if (o.burnLeft>0) for (const x of g.near(o,150,o)) g.burn(x,val(b)/100,3) }}],
  ['blitzableiter','Blitzableiter','Lightning Rod',2800,{ap:35,hp:220},'ap hp',
    'Wirst du getroffen, springt ein Blitz auf bis zu {5+1} Gegner.','When you are hit, lightning jumps to up to {} enemies.',
    {wounded:(g, b) => { g.chain(g.hero,60+1.1*g.v.ap,val(b),290,'item',.95) }}],
  ['runenstein','Runenstein','Rune Stone',2800,{ap:45,ha:10},'ap ha',
    'Deine Fähigkeiten hinterlassen Runen, die nach einer Sekunde explodieren.','Your abilities leave runes behind that explode after one second.',
    {skill:(g, o, b) => { if (b.at>g.time) return; b.at = g.time+.45; g.pets.push({kind:'mist',c:'#cf9bff',x:o.x,y:o.y,r:46,left:1,end:(g, p) => g.blast(p.x,p.y,84,(40+.6*g.v.ap)*pow(b),'item','#cf9bff')}) }}],
  ['klangkristall','Klangkristall','Sound Crystal',2700,{ap:35,hp:150},'ap hp',
    'Jede Fähigkeit gibt dir einen kleinen Schild. Er wächst mit deiner Ability Power.','Every ability gives you a small shield. It grows with your Ability Power.',
    {cast:(g, b) => g.guard((25+.35*g.v.ap)*pow(b),4)}],
  ['nachtfalter','Nachtfalter','Night Moth',2800,{ap:45,ms:5},'ap ms',
    'Alle zwei Sekunden fliegen drei Falter auf Gegner in der Nähe.','Every two seconds three moths fly at enemies nearby.',
    {tick:(g, b, dt) => { if (!every(b,dt,2)) return; const list = g.near(g.hero,360); for (let i = 0; i<3 && list.length; i++) g.bolt(list[i%list.length],{y:g.hero.y-20,speed:360,r:5,c:'#e79aff',land:x => g.harm(x,(16+.32*g.v.ap)*pow(b),'item')}) }}]
]),

...row('tank',[
  ['riesenherz','Riesenherz','Giant Heart',3000,{hp:400},'hp hp',
    'Bleibst du 3 Sekunden nah an einem Gegner, trifft dein nächster Angriff extra hart und gibt dir dauerhaft +{12+1} Health. Du wirst dabei immer größer.','Stay close to an enemy for 3 seconds and your next attack hits extra hard and gives you +{} Health for good. You grow bigger every time.',
    {stat:(v, b) => { v.hp += val(b)*(b.n || 0); v.size *= 1+Math.min(.4,.006*(b.n || 0)) },
      tick:(g, b, dt) => { b.t = g.near(g.hero,190).length ? Math.min(3,(b.t || 0)+dt) : Math.max(0,(b.t || 0)-dt) },
      hit:(g, o, b) => { if (b.t<3) return; b.t = 0; g.harm(o,(80+.15*g.hero.max)*pow(b),'item'); g.spark(o.x,o.y,'#ff8f9c',54,.35); g.say('thump'); grow(g,b) }}],
  ['ofenpanzer','Ofenpanzer','Furnace Plate',2800,{hp:250,ar:30},'hp ar',
    'Alles in deiner Nähe brennt: jede Sekunde {30+2.5} Schaden + {5+0.4} % deiner Health.','Everything near you burns: {} damage + {}% of your Health every second.',
    {aura:g => ({r:96+g.hero.r,c:'#ff9a5c'}),tick:(g, b, dt) => { if (every(b,dt,.5)) for (const o of g.near(g.hero,96+g.hero.r)) g.harm(o,val(b)/2+val(b,1)/200*g.hero.max,'item') }}],
  ['igelpanzer','Igelpanzer','Hedgehog Mail',2500,{ar:45,hp:100},'ar ar',
    'Wer dich trifft, bekommt {200+15} % des Schadens zurück.','Whoever hits you takes {}% of the damage back.',
    {wounded:(g, b, o) => { if (o) g.harm(o,g.last*val(b)/100,'item') }}],
  ['waldherz','Waldherz','Forest Heart',3100,{hp:500},'hp rg',
    'Fünf Sekunden ohne Treffer, dann heilst du jede Sekunde {4+0.3} % deiner Health.','Five seconds without a hit, then you heal {}% of your Health every second.',
    {tick:(g, b, dt) => { if (g.time-g.hero.last>5) g.heal(val(b)/100*g.hero.max*dt,true) }}],
  ['blutharnisch','Blutharnisch','Blood Harness',3200,{hp:350,ad:15},'hp ad',
    '{5+0.4} % deiner Health zählen zusätzlich als Attack Damage.','{}% of your Health also counts as Attack Damage.',
    {turn:(v, b) => { v.ad += val(b)/100*v.hp }}],
  ['letzte-linie','Letzte Linie','Last Line',3000,{hp:300,ar:15},'hp ar',
    'Fällst du unter 30 % Health, schützt dich ein Schild, so groß wie {40+3} % deiner Health. Einmal pro Welle.','Below 30% Health a shield worth {}% of your Health protects you. Once per wave.',
    {wave:(g, b) => { b.n = 0 },low:(g, b) => { if (b.n) return; b.n = 1; g.guard(val(b)/100*g.hero.max,6); g.spark(g.hero.x,g.hero.y,'#bfe9ff',70,.5); g.say('block') }}],
  ['schmerzspeicher','Schmerzspeicher','Pain Bank',3200,{ad:25,ar:30},'ad ar',
    '{33+3} % jedes Treffers kommen erst verteilt über 3 Sekunden an. Ein Kill löscht den Rest.','{}% of every hit arrives spread over 3 seconds. A kill clears the rest.',
    {hurt:(g, n, b) => { const later = n*val(b)/100; b.n = (b.n || 0)+later; b.part = b.n/6; return n-later },kill:(g, o, b) => { b.n = 0 },
      tick:(g, b, dt) => { if (every(b,dt,.5) && b.n>1) { const n = Math.min(b.n,b.part); b.n -= n; g.hurt(n/g.power,null,{dot:true,by:b.id,how:'item'}) } }}],
  ['nebelschleier','Nebelschleier','Mist Veil',2900,{hp:250,ha:10},'hp ha',
    'Alle {12-0.6} Sekunden fängt ein Schleier den nächsten Treffer komplett ab.','Every {} seconds a veil stops the next hit completely.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) },hurt:(g, n, b) => { if (b.t>0) return n; b.t = val(b); return 0 }}],
  ['winteruhr','Winteruhr','Winter Clock',2600,{ar:40,ha:15},'ar ha',
    'Gegner in deiner Nähe werden träge: Du hast {20+2} % mehr Zeit zum Ausweichen.','Enemies near you become sluggish: you have {}% more time to dodge.',
    {aura:() => ({r:270,c:'#9deeff',faint:true}),stat:(v, b) => { v.cold = val(b)/100 }}],
  ['zweites-leben','Zweites Leben','Second Life',3200,{ad:20,ar:30},'ad ar',
    'Stirbst du, stehst du mit {50+5} % deiner Health wieder auf. Lädt sich in jedem Shop neu.','If you fall, you get up again with {}% of your Health. Recharges in every shop.',
    {shop:(g, b) => { b.n = 0 },save:(g, b) => { if (b.n) return; b.n = 1; g.hero.hp = g.hero.max*val(b)/100; g.hero.safe = 1.8; g.spark(g.hero.x,g.hero.y,'#ffdc94',150,.7); g.say('rise'); return true }}],
  ['klangschale','Klangschale','Singing Bowl',2700,{hp:250,rg:4},'hp rg',
    'Heilung und Schilde wirken bei dir {30+3} % stärker.','Healing and shields are {}% stronger on you.',
    {stat:(v, b) => { v.healing *= 1+val(b)/100 }}],
  ['seelenpumpe','Seelenpumpe','Soul Pump',2800,{hp:300,ar:25},'hp ar',
    'Alle 4 Sekunden saugst du allen Gegnern in der Nähe Health ab.','Every 4 seconds you drain Health from all enemies nearby.',
    {tick:(g, b, dt) => {
      if (!every(b,dt,4)) return
      let n = 0
      for (const o of g.near(g.hero,230)) { n += g.harm(o,(40+.08*g.hero.max)*pow(b),'item'); g.fx.push({kind:'link',x:o.x,y:o.y,tx:g.hero.x,ty:g.hero.y,c:'#ff8f9c',end:.4,left:.4}) }
      g.heal(Math.min(n*.2,.12*g.hero.max*pow(b)))
    }}],
  ['rammbock','Rammbock','Battering Ram',2800,{hp:200,ar:25,ms:6},'ar ms',
    'Laufen baut Schwung auf. Dein nächster Angriff entlädt ihn und macht bis zu {15+1.5} % deiner Health als Schaden dazu.','Walking builds up momentum. Your next attack releases it and adds up to {}% of your Health as damage.',
    {walk:(g, b, way) => { b.n = Math.min(1,(b.n || 0)+way/420) },hit:(g, o, b) => { const n = b.n || 0; b.n = 0; if (n>.9) g.say('thump'); if (n>.2) g.harm(o,(40+val(b)/100*g.hero.max)*n,'item') }}],
  ['schuppenhaut','Schuppenhaut','Scale Skin',3100,{hp:250,ar:35},'hp ar',
    'Je länger die Welle dauert, desto härter wirst du: bis zu {50+5} % mehr Armor.','The longer the wave lasts, the tougher you become: up to {}% more Armor.',
    {more:(v, b) => { v.ar *= 1+val(b)/1000*(b.n || 0) },wave:(g, b) => { b.n = 0 },tick:(g, b) => { const n = Math.min(10,Math.floor(g.clock/2)); if (n!==b.n) { b.n = n; g.dirty = true } }}],
  ['kugelfang','Kugelfang','Bullet Catcher',2700,{hp:150,ar:45},'ar ar',
    'Geschosse machen dir {30+2} % weniger Schaden.','Shots deal {}% less damage to you.',
    {hurt:(g, n, b, o, shot) => shot ? n*(1-val(b)/100) : n}],
  ['steinmantel','Steinmantel','Stone Cloak',2900,{ar:45,hp:100},'ar ar',
    'Stehst du still, nimmst du {30+2} % weniger Schaden.','While you stand still you take {}% less damage.',
    {hurt:(g, n, b) => Math.hypot(g.hero.vx,g.hero.vy)<25 ? n*(1-val(b)/100) : n}],
  ['ankerkette','Ankerkette','Anchor Chain',2900,{hp:350,ar:15},'hp ar',
    'Jeder fünfte Angriff hält das Ziel fest, {1+0.1} s lang.','Every fifth attack holds the target for {} s.',
    {hit:(g, o, b) => { b.n = ((b.n || 0)+1)%5; if (!b.n && o.hp>0) g.stun(o,val(b)) }}],
  ['turmschild','Turmschild','Tower Shield',3000,{ar:35,hp:200},'ar hp',
    'Jede Welle beginnt mit einem Schild, so groß wie {35+3} % deiner Health.','Every wave starts with a shield worth {}% of your Health.',
    {wave:(g, b) => g.guard(val(b)/100*g.hero.max,20)}],
  ['blutegel','Blutegel','Leech',2900,{hp:300,rg:4},'hp rg',
    'Jeder Kill heilt dich um {2+0.2} % deiner Health.','Every kill heals you for {}% of your Health.',
    {kill:(g, o, b) => g.heal(val(b)/100*g.hero.max,true)}],
  ['bergkristall','Bergkristall','Mountain Crystal',2900,{hp:280,ha:10},'hp ha',
    'Solange du einen Schild hast, machst du {25+2} % mehr Schaden.','While you have a shield you deal {}% more damage.',
    {mul:(g, o, b) => g.hero.guard>0 ? 1+val(b)/100 : 1}],
  ['rachegeist','Rachegeist','Spirit of Revenge',3000,{hp:250,ad:20},'hp ad',
    'Nach einem Treffer machst du 4 Sekunden lang {30+2.5} % mehr Schaden.','After you are hit you deal {}% more damage for 4 seconds.',
    {mul:(g, o, b) => g.time-g.hero.last<4 ? 1+val(b)/100 : 1}],
  ['wurzelwerk','Wurzelwerk','Rootwork',2800,{hp:300,rg:3},'hp rg',
    'Jede überstandene Welle gibt dir dauerhaft +{14+1.5} Health.','Every wave you survive gives you +{} Health for good.',
    {stat:(v, b) => { v.hp += val(b)*(b.n || 0) },clear:(g, b) => grow(g,b)}],
  ['federkissen','Federkissen','Feather Pillow',2700,{hp:280,ar:18},'hp ar',
    'Der erste Treffer jeder Welle macht {80+3} % weniger Schaden.','The first hit of every wave deals {}% less damage.',
    {ready:b => !b.n,wave:(g, b) => { b.n = 0 },hurt:(g, n, b) => { if (b.n) return n; b.n = 1; return n*(1-val(b)/100) }}],
  ['eisenlunge','Eiserne Lunge','Iron Lung',3200,{hp:450},'hp hp',
    'Kein Treffer nimmt dir mehr als {25-1} % deiner Health.','No hit takes more than {}% of your Health.',
    {hurt:(g, n, b) => Math.min(n,val(b)/100*g.hero.max*(100+g.v.ar)/100)}],
  ['schneckenhaus','Schneckenhaus','Snail Shell',3000,{hp:350},'hp hp',
    'Je 100 Health, die du zusätzlich zu deinem Level hast, bekommst du {2+0.2} Attack Damage und {4+0.4} Ability Power.','For every 100 Health on top of what your level gives you, you get {} Attack Damage and {} Ability Power.',
    {turn:(v, b, g) => { const n = Math.max(0,v.hp-g.plain.hp)/100; v.ad += val(b)*n; v.ap += val(b,1)*n }}],
  ['gegengewicht','Gegengewicht','Counterweight',2900,{ar:40,ad:12},'ar ad',
    '{40+4} % deiner Armor zählen auch als Attack Damage.','{}% of your Armor also counts as Attack Damage.',
    {turn:(v, b) => { v.ad += val(b)/100*v.ar }}],
  ['notanker','Notanker','Sheet Anchor',2800,{hp:280,ha:8},'hp ha',
    'Fällst du unter 30 % Health, wird alles um dich langsam und du heilst {20+2} %. Alle {20-1} Sekunden.','If you fall below 30% Health, everything around you slows down and you heal {}%. Every {} seconds.',
    {tick:(g, b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) },low:(g, b) => { if (b.t>0) return; b.t = val(b,1); g.pets.push({kind:'slow',x:g.hero.x,y:g.hero.y,r:190,left:4}); g.heal(val(b)/100*g.hero.max) }}]
]),

...row('extra',[
  ['windschuhe','Windschuhe','Wind Boots',1200,{ms:18},'ms',
    'Verlangsamen wirkt auf dich {50+5} % schwächer.','Slows are {}% weaker on you.',{stat:(v, b) => { v.grip = 1-val(b)/100 }},{boot:true}],
  ['klarschuhe','Klarschuhe','Clear Boots',1200,{ms:10,ha:15},'ms',
    'Flash ist {20+2} % früher wieder bereit.','Flash is ready again {}% sooner.',{stat:(v, b) => { v.flash = 1-val(b)/100 }},{boot:true}],
  ['kampfschuhe','Kampfschuhe','Battle Boots',1200,{ms:10,as:22},'ms',...none,{},{boot:true}],
  ['eisenschuhe','Eisenschuhe','Iron Boots',1200,{ms:10,ar:25},'ms',
    'Jeder Treffer macht dir {8+0.8} % weniger Schaden.','Every hit deals {}% less damage to you.',{hurt:(g, n, b) => n*(1-val(b)/100)},{boot:true}],
  ['funkenschuhe','Funkenschuhe','Spark Boots',1200,{ms:10,ap:30},'ms',...none,{},{boot:true}],
  ['goldzahn','Goldzahn','Gold Tooth',1500,{ls:3},'',
    'Jeder Kill gibt {15+2} % mehr Punkte.','Every kill gives {}% more points.',{stat:(v, b) => { v.pts *= 1+val(b)/100 }}],
  ['sparschwein','Sparschwein','Piggy Bank',1800,{},'',
    'Vor jedem Shop bekommst du {15+1.5} % Zinsen auf deine gesparten Punkte, höchstens {900+90}.','Before every shop you get {}% interest on your saved points, {} at most.',
    {shop:(g, b) => { b.n = Math.min(val(b,1),Math.round(g.purse*val(b)/100)); g.purse += b.n }}],
  ['stammkarte','Stammkarte','Regular’s Card',1600,{},'',
    'Neu würfeln kostet {50+5} % weniger. Eine Karte im Shop ist immer {25+3} % billiger.','Rerolling costs {}% less. One card in the shop is always {}% cheaper.'],
  ['stoppuhr','Stoppuhr','Stopwatch',1700,{ha:10,ms:5},'',
    'Die Tempo-Leiste leert sich {30+4} % langsamer.','The pace bar drains {}% slower.',{stat:(v, b) => { v.tempo = 1+val(b)/100 }}],
  ['weisse-weste','Weiße Weste','Clean Slate',1600,{ap:15},'ap',
    'Jeder Kill gibt +{2+0.2} Ability Power, bis +{120+12}. Wirst du getroffen, ist die Hälfte davon weg.','Every kill gives +{} Ability Power, up to +{}. If you are hit, half of it is gone.',
    {stat:(v, b) => { v.ap += val(b)*(b.n || 0) },kill:(g, o, b) => grow(g,b,1,60),wounded:(g, b) => grow(g,b,-Math.ceil((b.n || 0)/2))}],
  ['jagdguertel','Jagdgürtel','Hunting Belt',1700,{hp:150},'hp',
    'Jeder besiegte Elite-Gegner gibt dir dauerhaft +{25+2.5} Health.','Every defeated elite enemy gives you +{} Health for good.',
    {stat:(v, b) => { v.hp += val(b)*(b.n || 0) },kill:(g, o, b) => { if (o.elite) grow(g,b) }}],
  ['thermoskanne','Thermoskanne','Thermos',1500,{rg:2},'rg',
    'Nach jeder Welle heilst du {10+1} % deiner Health.','After every wave you heal {}% of your Health.',{clear:(g, b) => g.heal(val(b)/100*g.hero.max)}],
  ['tauschmuenze','Tauschmünze','Trade Coin',1400,{},'',
    '{1+1}-mal pro Shop darfst du ein Item gegen ein zufälliges gleich teures tauschen.','You may swap an item for a random one of the same price, {}× per shop.'],
  ['lupe','Lupe','Magnifier',1700,{cr:8},'cr',
    'Jeder Elite-Gegner lässt mehr Kerne fallen, im Schnitt +{1+0.2}.','Every elite enemy drops more cores, +{} on average.',{kill:(g, o, b) => { const n = o.elite && !o.helper ? about(g,val(b)) : 0; if (n) g.core(n,o.x+16,o.y-20) }}],
  ['kernmagnet','Kernmagnet','Core Magnet',1800,{ha:5},'ha',
    'Jeder Boss lässt {8+1} Kerne mehr fallen.','Every boss drops {} more cores.',{kill:(g, o, b) => { if (o.boss) g.core(val(b)*(o.kind.worth ?? 1),o.x+18,o.y-26) }}],
  ['wuerfelbecher','Würfelbecher','Dice Cup',1500,{},'',
    'In jedem Shop würfelst du {2+1}-mal umsonst neu.','You reroll for free {} times in every shop.'],
  ['gluecksklee','Glücksklee','Lucky Clover',1600,{cr:8},'cr',
    'Jeder zwanzigste Kill gibt {5+0.5}-mal so viele Punkte.','Every twentieth kill gives {} times the points.',
    {kill:(g, o, b) => { b.n = ((b.n || 0)+1)%20; if (!b.n) g.gain(40*o.units*(val(b)-1)*g.tempo(),o.x,o.y-18) }}],
  ['kompass','Kompass','Compass',1500,{ms:6},'ms',
    'Auf der Karte darfst du auch in Räume gehen, zu denen kein Weg führt, wenn sie nah genug sind (Abstand bis {1+1}).','On the map you may also enter rooms that no path leads to if they are close enough (distance up to {}).'],
  ['siebenmeiler','Siebenmeilenstiefel','Seven-League Boots',1400,{ms:14},'ms',
    'Dein Flash reicht {50+5} % weiter.','Your Flash reaches {}% further.',{stat:(v, b) => { v.leap = 1+val(b)/100 }},{boot:true}],
  ['notizbuch','Notizbuch','Notebook',1800,{ha:6},'ha',
    'Jede Kombo, die gerade wirkt, macht dich {4+0.4} % stärker.','Every combo at work makes you {}% stronger.',{more:(v, b, g) => { v.dmg *= 1+val(b)/100*g.pairs.length }}],
  ['feuerzeug','Feuerzeug','Lighter',1600,{ad:8,ap:12},'',
    'Jeder dritte Angriff setzt das Ziel in Brand: 3 Sekunden lang je {2+0.2} % Health.','Every third attack sets the target on fire: {}% Health per second for 3 seconds.',
    {hit:(g, o, b) => { b.n = ((b.n || 0)+1)%3; if (!b.n) g.burn(o,val(b)/100,3) }}],
  ['werkzeugtasche','Werkzeugtasche','Tool Bag',1700,{hp:100},'hp',
    'Verbessern kostet {25+3} % weniger Kerne.','Upgrades cost {}% fewer cores.'],
  ['startglocke','Startglocke','Opening Bell',1700,{as:10},'as',
    'In den ersten {8+0.5} Sekunden jeder Welle machst du {30+2.5} % mehr Schaden.','In the first {} seconds of every wave you deal {}% more damage.',{mul:(g, o, b) => g.clock<val(b) ? 1+val(b,1)/100 : 1}],
  ['schatzkarte','Schatzkarte','Treasure Map',1600,{ms:5},'ms',
    'In jeder Welle liegen Kerne herum, im Schnitt {1+0.2}. Sammle sie ein, bevor sie verschwinden.','Cores lie around in every wave, {} on average. Collect them before they vanish.',{wave:(g, b) => gems(about(g,val(b))).wave(g)}],
  ['schneekugel','Schneekugel','Snow Globe',1800,{ap:15},'ap',
    'Jede besondere Welle macht dich dauerhaft {3+0.3} % stärker, bis zu {45+4.5} %.','Every special wave makes you {}% stronger for good, up to {}%.',
    {more:(v, b) => { v.dmg *= 1+val(b)/100*(b.n || 0) },clear:(g, b) => { if (g.twist) grow(g,b,1,15) }}]
]),

...row('koennen',[
  ['duesenrucksack','Düsenrucksack','Jetpack',2600,{ap:30,hp:150},'ap hp',
    'Sprung nach vorn, dabei fliegen {5+1} Raketen los.','A leap forward that sends off {} rockets.',
    {use:(g, b, pos, a) => {
      g.hero.dash = {a,speed:820,left:.24}
      g.hero.safe = Math.max(g.hero.safe,.26)
      g.goal = null
      for (let i = 0, k = val(b); i<k; i++) g.shoot(a+(i-(k-1)/2)*.15,{n:30+.35*g.v.ad+.5*g.v.ap,key:b.key,single:true,speed:760,r:7,c:'#ffb36b'})
    }},{key:'we',cd:9,sound:'flash'}],
  ['stille-sekunde','Stille Sekunde','Silent Second',2800,{ap:35,ar:20},'ap ar',
    '{2+0.1} Sekunden unverwundbar. Solange kannst du nichts tun.','Untouchable for {} seconds. You can do nothing during that time.',
    {use:(g, b) => { g.hero.gone = val(b); g.hero.dash = g.hero.pull = null; g.spark(g.hero.x,g.hero.y,'#ffdc94',50,.6) }},{key:'we',cd:35,sound:'freeze'}],
  ['eisatem','Eisatem','Ice Breath',2600,{ap:40},'ap ha',
    'Eiskegel. Wer in der Mitte steht, friert {1.5+0.15} Sekunden fest.','A cone of ice. Whoever stands in its middle is frozen for {} seconds.',
    {use:(g, b, pos, a) => {
      g.fx.push({kind:'strike',shape:'cone',x:g.hero.x,y:g.hero.y,a,r:270,wide:.55,c:'#9deeff',end:.35,left:.35})
      for (const o of g.near(g.hero,270)) {
        const off = Math.abs(wrap(angle(g.hero,o)-a)), side = o.r/Math.max(30,dist(g.hero,o))
        if (off>.55+side) continue
        g.spell(o,(50+.4*g.v.ad+.8*g.v.ap)*pow(b),b.key)
        off<.2+side ? g.stun(o,val(b)) : g.chill(o,.4,2)
      }
    }},{key:'we',cd:12,sound:'freeze'}],
  ['prallschild','Prallschild','Bounce Shield',2500,{hp:250},'hp ar',
    'Schild, so groß wie {25+2} % deiner Health. Am Ende stößt er alle Gegner weg.','A shield worth {}% of your Health. At its end it pushes all enemies away.',
    {use:(g, b) => {
      g.guard(val(b)/100*g.hero.max,4)
      g.pets.push({kind:'bubble',left:4,x:0,y:0,end:() => {
        g.spark(g.hero.x,g.hero.y,'#bfe9ff',170,.4)
        g.say('thump')
        for (const o of g.near(g.hero,170)) {
          g.spell(o,(40+.05*g.hero.max+.5*g.v.ap)*pow(b),b.key)
          if (!o.boss && !o.still && o.hp>0) { g.stun(o,.35); o.dash = {...ahead(o,angle(g.hero,o),150),speed:620,left:.3} }
        }
      }})
    }},{key:'we',cd:14,sound:'block'}],
  ['kettenblitz','Kettenblitz','Chain Lightning',2600,{ad:15,ap:25},'ad ap',
    'Blitz auf ein Ziel. Er springt auf {3+1} weitere und heilt dich.','Lightning on one target. It jumps to {} more and heals you.',
    {use:(g, b, pos) => {
      const first = g.near(pos,150).find(o => dist(o,g.hero)<430) ?? g.near(g.hero,400)[0]
      if (!first) return false
      g.heal(.15*g.chain(g.hero,60+.8*g.v.ad+.8*g.v.ap,1+val(b),230,b.key,.9,first))
    }},{key:'we',cd:10,sound:'zap'}],
  ['rueckspultaste','Rückspultaste','Rewind Button',2700,{ha:15,hp:100},'ha hp',
    'Spult dich {3+0.3} Sekunden zurück: gleicher Ort und gleiche Health wie damals.','Rewinds you by {} seconds: the same place and the same Health as then.',
    {use:(g, b) => {
      const h = g.hero, p = h.trail.find(p => g.time-p.t<=val(b)+.05)
      if (!p) return false
      g.fx.push({kind:'streak',x:h.x,y:h.y,tx:p.x,ty:p.y,c:'#d9b8ff',end:.4,left:.4})
      Object.assign(h,g.free(p.x,p.y,h.r),{hp:Math.min(h.max,Math.max(h.hp,p.hp)),safe:.3,trail:[],dash:null,pull:null})
      g.goal = null
      g.spark(h.x,h.y,'#d9b8ff',60,.4)
    }},{key:'we',cd:20,sound:'rewind'}],
  ['doppelgaenger','Doppelgänger','Doppelganger',2400,{ms:6,ad:12},'ms ad',
    'Lässt ein Abbild stehen. {3+0.3} Sekunden lang greifen alle das Abbild an.','Leaves an image behind. For {} seconds everyone attacks the image.',
    {use:(g, b) => { g.pets.push({kind:'double',x:g.hero.x,y:g.hero.y,left:val(b)}); g.spark(g.hero.x,g.hero.y,'#eafffb',44,.4) }},{key:'we',cd:16,sound:'skill'}],
  ['zeitlupe','Zeitlupe','Slow Motion',2700,{ap:30,ha:5},'ap ha',
    'Kreis, in dem Gegner und Geschosse {4+0.3} Sekunden lang nur halb so schnell sind.','A circle in which enemies and shots are only half as fast for {} seconds.',
    {use:(g, b, pos, a) => { g.pets.push({kind:'slow',...ahead(g.hero,a,Math.min(330,dist(g.hero,pos))),r:150,left:val(b)}) }},{key:'we',cd:16,sound:'freeze'}],
  ['klingensprung','Klingensprung','Blade Dance',2800,{ad:30},'ad as',
    'Du springst {5+1}-mal zwischen Gegnern hin und her und bist dabei unverwundbar.','You leap {} times between enemies and cannot be hurt.',
    {use:(g, b) => {
      if (!g.near(g.hero,340).length) return false
      let last, wait = 0
      g.pets.push({kind:'dance',x:0,y:0,left:val(b)*.14+.02,tick:(g, p, dt) => {
        g.hero.safe = Math.max(g.hero.safe,.3)
        if ((wait -= dt)>0) return
        wait = .14
        const list = g.near(g.hero,340), o = list.find(x => x!==last) ?? list[0]
        if (!o) return
        last = o
        const from = {x:g.hero.x,y:g.hero.y}, q = ahead(o,angle(from,o)+.5,o.r+16)
        Object.assign(g.hero,g.free(q.x,q.y,g.hero.r))
        g.fx.push({kind:'streak',x:from.x,y:from.y,tx:g.hero.x,ty:g.hero.y,c:'#ffd0d8',end:.22,left:.22})
        g.spell(o,45+1.1*g.v.ad+.4*g.v.ap,b.key)
        g.say('hit')
      }})
      g.goal = null
    }},{key:'we',cd:18,sound:'flash'}],
  ['windmauer','Windmauer','Wall of Air',2400,{ar:20,ha:5},'ar ha',
    'Eine Mauer, die {4+0.4} Sekunden lang alle Geschosse schluckt.','A wall that swallows all shots for {} seconds.',
    {use:(g, b, pos, a) => { const p = ahead(g.hero,a,62), q = ahead(p,a+Math.PI/2,125), r = ahead(p,a-Math.PI/2,125); g.pets.push({kind:'wall',x:q.x,y:q.y,tx:r.x,ty:r.y,left:val(b)}) }},{key:'we',cd:15,sound:'block'}],
  ['fallenkiste','Fallenkiste','Trap Box',2400,{ap:20,ad:10},'ap ad',
    'Legt eine Falle. Wer hineintritt, hängt {2+0.2} Sekunden fest.','Places a trap. Whoever steps into it is stuck for {} seconds.',
    {use:(g, b, pos, a) => {
      g.pets.push({kind:'trap',...g.free(...Object.values(ahead(g.hero,a,Math.min(170,dist(g.hero,pos))))),left:20,tick:(g, p) => {
        const o = p.left<19.6 && g.foes.find(o => g.ready(o) && !o.fly && dist(o,p)<o.r+20)
        if (!o) return
        p.left = 0
        g.spark(p.x,p.y,'#ffdc94',44,.35)
        g.spell(o,(70+.7*g.v.ad+.9*g.v.ap)*pow(b),b.key)
        if (o.hp>0) g.stun(o,val(b))
      }})
    }},{key:'we',cd:8,sound:'skill'}],
  ['sternenregen','Sternenregen','Star Shower',3600,{ap:50},'ap ap',
    'Vier Sekunden lang schlagen Sterne bei den Gegnern ein.','For four seconds stars crash down on the enemies.',
    {use:(g, b) => {
      let wait = 0
      g.pets.push({kind:'stars',x:0,y:0,left:4,tick:(g, p, dt) => {
        if ((wait -= dt)>0) return
        wait = .15
        const o = g.pick(g.foes.filter(g.ready))
        if (!o) return
        const x = o.x+(g.random()-.5)*30, y = o.y+(g.random()-.5)*30
        g.fx.push({kind:'star',x,y,r:58,c:'#cf9bff',end:.3,left:.3})
        g.blast(x,y,60,(45+.3*g.v.ad+.45*g.v.ap)*pow(b),b.key,'#cf9bff')
      }})
    }},{key:'r',cd:50,sound:'ult'}],
  ['schwarzes-loch','Schwarzes Loch','Black Hole',3600,{hp:300},'hp ap',
    'Zieht 3 Sekunden lang alles zusammen und macht Schaden. Je größer du bist, desto größer das Loch.','Pulls everything together for 3 seconds and deals damage. The bigger you are, the bigger the hole.',
    {use:(g, b, pos, a) => {
      let wait = 0
      g.pets.push({kind:'hole',...ahead(g.hero,a,Math.min(330,dist(g.hero,pos))),r:140*g.v.size,left:3,tick:(g, p, dt) => {
        const now = (wait -= dt)<=0
        if (now) wait = .3
        for (const o of g.near(p,p.r)) {
          if (!o.boss && !o.still) { const s = Math.min(dist(o,p),170*dt), t = angle(o,p); o.x += Math.cos(t)*s; o.y += Math.sin(t)*s }
          if (now) g.spell(o,(25+.025*g.hero.max+.3*g.v.ap)*pow(b),b.key)
        }
      }})
    }},{key:'r',cd:50,sound:'ult'}],
  ['titanenform','Titanenform','Titan Form',3600,{hp:350},'hp hp',
    '{8+0.6} Sekunden riesig: doppelte Health, Angriffe treffen im Umkreis. Solange kein Flash.','Gigantic for {} seconds: twice the Health, attacks hit an area. No Flash during that time.',
    {use:(g, b) => { g.pets.push({kind:'titan',x:0,y:0,left:val(b)}); g.dirty = true; g.spark(g.hero.x,g.hero.y,'#ffdc94',130,.5) },
      hit:(g, o, b, n, at) => { if (g.pets.some(p => p.kind==='titan')) { g.spark(at.x,at.y,'#ffdc94',105,.25); for (const x of g.near(at,105,o)) g.harm(x,n*.7,'item') } }},{key:'r',cd:60,sound:'ult'}],
  ['horizontstrahl','Horizontstrahl','Horizon Beam',3600,{ad:20,ap:30},'ad ap',
    'Ein Strahl quer über das ganze Feld.','A beam across the whole field.',
    {use:(g, b, pos, a) => {
      const p = {x:g.hero.x,y:g.hero.y}, q = ahead(p,a,1600)
      g.fx.push({kind:'aim',x:p.x,y:p.y,tx:q.x,ty:q.y,c:'#ffdc94',end:.4,left:.4})
      g.plans.push({left:.4,run:() => {
        g.fx.push({kind:'strike',shape:'line',x:p.x,y:p.y,tx:q.x,ty:q.y,r:46,c:'#ffdc94',end:.45,left:.45})
        g.say('laser')
        for (const o of g.along(p,q,46)) g.spell(o,(180+1.8*g.v.ad+1.8*g.v.ap)*pow(b),b.key)
      }})
    }},{key:'r',cd:40,sound:'ult'}],
  ['hakenwurf','Hakenwurf','Hook Throw',2500,{hp:200,ad:12},'hp ad',
    'Ein Haken zieht den ersten Gegner zu dir und hält ihn {1+0.1} s lang fest.','A hook pulls the first enemy to you and holds it for {} s.',
    {use:(g, b, pos, a) => g.shoot(a,{n:(60+.8*g.v.ad+.6*g.v.ap)*pow(b),key:b.key,single:true,speed:900,left:.5,r:11,c:'#ffdc94',touch:o => {
      if (o.boss || o.still || o.hp<=0) return
      g.stun(o,val(b))
      o.dash = {...ahead(g.hero,angle(g.hero,o),g.hero.r+o.r+16),speed:1000,left:.5}
      Object.assign(o,g.free(o.dash.x,o.dash.y,o.r))
      o.dash = null
    }})},{key:'we',cd:9,sound:'skill'}],
  ['feuerspur','Feuerspur','Trail of Fire',2600,{ap:30,ms:6},'ap ms',
    'Fünf Sekunden lang brennt der Boden, auf dem du läufst. Für Gegner.','For five seconds the ground you walk on burns. For enemies.',
    {use:(g, b) => {
      let wait = 0
      g.pets.push({kind:'trail',x:0,y:0,left:5,tick:(g, p, dt) => {
        if ((wait -= dt)>0) return
        wait = .18
        let rest = 0
        g.pets.push({kind:'mist',c:'#ff9a5c',x:g.hero.x,y:g.hero.y,r:34,left:2.6,tick:(g, q, dt) => { if ((rest -= dt)>0) return; rest = .5; for (const o of g.near(q,q.r)) if (again(o,'singed',g.time,.3)) g.spell(o,(16+.14*g.v.ad+.22*g.v.ap)*pow(b),b.key) }})
      }})
    }},{key:'we',cd:14,sound:'skill'}],
  ['heilkreis','Heilkreis','Healing Circle',2600,{hp:250,rg:3},'hp rg',
    'Ein Kreis, in dem du 5 Sekunden lang je {5+0.4} % deiner Health heilst.','A circle in which you heal {}% of your Health per second for 5 seconds.',
    {use:(g, b) => { g.pets.push({kind:'mist',c:'#5af4e1',x:g.hero.x,y:g.hero.y,r:84,left:5,tick:(g, p, dt) => { if (dist(p,g.hero)<p.r) g.heal(val(b)/100*g.hero.max*dt,true) }}) }},{key:'we',cd:22,sound:'block'}],
  ['geschuetz','Geschütz','Sentry',2600,{ad:18,as:10},'ad as',
    'Stellt ein Geschütz auf, das {8+0.8} Sekunden lang für dich schießt.','Sets up a sentry that shoots for you for {} seconds.',
    {use:(g, b) => {
      let wait = .3
      g.pets.push({kind:'gun',x:g.hero.x,y:g.hero.y,left:val(b),tick:(g, p, dt) => {
        if ((wait -= dt)>0) return
        const o = g.near(p,340)[0]
        if (!o) return
        wait = .38
        p.a = angle(p,o)
        g.bolt(o,{x:p.x,y:p.y-8,r:4,c:'#ffdc94',land:x => g.harm(x,14+.42*g.v.ad+.3*g.v.ap,'item')})
      }})
    }},{key:'we',cd:18,sound:'skill'}],
  ['schockwelle','Schockwelle','Shockwave',2500,{ar:20,ap:20},'ar ap',
    'Eine Welle stößt alle Gegner um dich weg und verletzt sie.','A wave pushes all enemies around you away and hurts them.',
    {use:(g, b) => { g.blast(g.hero.x,g.hero.y,190,(55+.5*g.v.ad+.9*g.v.ap)*pow(b),b.key,'#bfe9ff'); for (const o of g.near(g.hero,190)) if (!o.boss && !o.still) { g.stun(o,.3); o.dash = {...ahead(o,angle(g.hero,o),130),speed:620,left:.25} } }},{key:'we',cd:10,sound:'thump'}],
  ['tarnkappe','Tarnkappe','Hood of Hiding',2700,{ms:8,cr:12},'ms cr',
    '{3+0.3} Sekunden lang findet dich niemand. Dein nächster Angriff trifft kritisch.','For {} seconds nobody can find you. Your next attack crits.',
    {use:(g, b) => { g.pets = g.pets.filter(p => p.kind!=='double'); g.pets.push({kind:'double',hide:true,x:g.hero.x,y:g.hero.y,left:val(b)}); g.hero.sure = true; g.spark(g.hero.x,g.hero.y,'#b9a4ff',50,.5) }},{key:'we',cd:20,sound:'flash'}],
  ['klingenwirbel','Klingenwirbel','Blade Storm',3600,{ad:40},'ad ad',
    'Sechs Sekunden lang wirbeln Klingen um dich und zerschneiden alles.','For six seconds blades whirl around you and cut everything.',
    {use:(g, b) => {
      let wait = 0
      g.pets.push({kind:'storm',x:0,y:0,r:135,left:6,tick:(g, p, dt) => {
        p.x = g.hero.x; p.y = g.hero.y
        if ((wait -= dt)>0) return
        wait = .25
        for (const o of g.near(g.hero,p.r)) g.spell(o,(18+.38*g.v.ad+.2*g.v.ap)*pow(b),b.key)
      }})
    }},{key:'r',cd:45,sound:'ult'}],
  ['zeitstopp','Zeitstopp','Time Stop',3600,{ha:20,ap:20},'ha ap',
    '{3+0.25} Sekunden lang bleibt alles stehen, nur du nicht.','For {} seconds everything stands still except you.',
    {use:(g, b) => { g.pets.push({kind:'stop',x:0,y:0,left:val(b)}); g.spark(g.hero.x,g.hero.y,'#d9b8ff',420,.6) }},{key:'r',cd:65,sound:'freeze'}],
  ['enterhaken','Enterhaken','Grappling Hook',2500,{ad:15,hp:150},'ad hp',
    'Du ziehst dich blitzschnell zum Ziel und bekommst einen Schild über {10+1.5} % deiner Health.','You pull yourself to the target in a flash and get a shield worth {}% of your Health.',
    {use:(g, b, pos, a) => { const d = Math.min(290,Math.hypot(pos.x-g.hero.x,pos.y-g.hero.y)); g.hero.dash = {a,speed:980,left:d/980}; g.hero.safe = Math.max(g.hero.safe,.35); g.goal = null; g.guard(val(b)/100*g.hero.max,3) }},{key:'we',cd:8,sound:'skill'}],
  ['verwandlungsstab','Verwandlungsstab','Wand of Change',2600,{ap:35,ha:5},'ap ha',
    'Macht den nächsten Gegner 2 Sekunden lang wehrlos. 4 Sekunden lang nimmt er {40+4} % mehr Schaden.','Leaves the closest enemy helpless for 2 seconds. For 4 seconds it takes {}% more damage.',
    {use:(g, b, pos) => { const o = g.near(pos,170)[0] ?? g.near(g.hero,420)[0]; if (!o) return false; g.stun(o,2); o.frail = g.time+4; g.spark(o.x,o.y,'#ff9ae1',60,.4,'burst') },mul:(g, o, b) => o.frail>g.time ? 1+val(b)/100 : 1},{key:'we',cd:11,sound:'skill'}],
  ['meteor','Meteor','Meteor',3600,{ap:50},'ap ap',
    'Nach einer Sekunde schlägt ein riesiger Brocken ein und lässt alles brennen.','After one second a giant chunk crashes down and sets everything on fire.',
    {use:(g, b, pos) => { const o = g.near(pos,150)[0] ?? pos; g.pets.push({kind:'mist',c:'#ff9a5c',...g.point(o.x,o.y),r:165,left:1,end:(g, p) => { g.say('boom'); g.fx.push({kind:'star',x:p.x,y:p.y,r:120,c:'#ff9a5c',end:.35,left:.35}); g.blast(p.x,p.y,170,(260+2.6*g.v.ap+1.8*g.v.ad)*pow(b),b.key,'#ff9a5c'); for (const x of g.near(p,170)) g.burn(x,.03,4) }}) }},{key:'r',cd:38,sound:'ult'}]
]),

// You do not buy these. After every 20th wave you choose one of three.
...row('prisma',[
  ['turmhoch','Turmhoch','Towering',4500,{hp:600},'',
    '{35+3} % mehr Health, aber 30 % größer. Deine Angriffe schlagen Wellen rund um das Ziel.','{}% more Health, but 30% bigger. Your attacks send waves around the target.',
    {more:(v, b) => { v.hp *= 1+val(b)/100; v.size *= 1.3 },hit:(g, o, b, n, at) => { g.spark(at.x,at.y,'#ffd68a',98,.25); for (const x of g.near(at,98,o)) g.harm(x,(n*.4+.01*g.hero.max)*pow(b),'item') }}],
  ['winzling','Winzling','Tiny One',4500,{as:30,ms:12},'',
    'Du bist 35 % kleiner und schwerer zu treffen. {25+2.5} % mehr Schaden gegen alles, was größer ist als du.','You are 35% smaller and harder to hit. {}% more damage to everything bigger than you.',
    {stat:v => { v.size *= .65 },mul:(g, o, b) => o.r>g.hero.r ? 1+val(b)/100 : 1}],
  ['krone-ohne-kratzer','Krone ohne Kratzer','Unscratched Crown',4500,{},'',
    'Alle Werte +{20+2} %. Jede Welle ohne Treffer legt {2+0.2} % drauf.','All values +{}%. Every wave without a hit adds {}%.',
    {more:(v, b) => { const k = 1+val(b)/100+val(b,1)/100*(b.n || 0); for (const x of ['hp','ar','rg','ad','as','cr','ls','ap','ha','ms']) v[x] *= k },clear:(g, b) => { if (g.clean) grow(g,b) }}],
  ['allesfresser','Allesfresser','Omnivore',4500,{ad:30,ap:40,hp:250},'',
    'Jeder besiegte Elite-Gegner und Boss macht dich dauerhaft größer und {1+0.1} % stärker.','Every defeated elite enemy and boss makes you bigger and {}% stronger for good.',
    {more:(v, b) => { v.dmg *= 1+val(b)/100*(b.n || 0); v.size *= 1+Math.min(.45,.004*(b.n || 0)) },kill:(g, o, b) => { if (o.elite || o.boss) grow(g,b) }}],
  ['vier-seelen','Vier Seelen','Four Souls',4500,{},'',
    'Du bekommst sofort eine Seele und nach jedem Boss eine neue: Feuer (Kills explodieren), Wind (Tempo), Fels (Schild), Wasser (Heilung).','You get a soul at once and a new one after every boss: fire (kills explode), wind (speed), rock (shield), water (healing).',
    {get:(g, b) => { b.souls = [g.pick(['fire','wind','rock','water'])] },
      stat:(v, b) => { if (b.souls?.includes('wind')) { v.as += 30*pow(b); v.ms += 15*pow(b) } },
      kill:(g, o, b) => {
        const rest = ['fire','wind','rock','water'].filter(x => !b.souls.includes(x))
        if (o.boss && rest.length) { b.souls.push(g.pick(rest)); g.dirty = true }
        if (b.souls.includes('fire') && !o.boss) g.blast(o.x,o.y,86,o.max*.35*pow(b),'item','#ff9a5c')
      },
      tick:(g, b, dt) => {
        if (b.souls.includes('water')) g.heal(.012*g.hero.max*pow(b)*dt,true)
        if (b.souls.includes('rock') && every(b,dt,8)) g.guard(.14*g.hero.max*pow(b),7)
      }}],
  ['sichelschnitt','Sichelschnitt','Scythe Cut',4500,{as:40,ad:20},'',
    'Jeder Angriff nimmt dem Gegner {1+0.1} % seiner vollen Health, jeder weitere {0.2+0.02} % mehr. Bei Bossen ein Viertel davon.','Every attack takes {}% of the enemy’s full Health, every further one {}% more. A quarter of that against bosses.',
    {hit:(g, o, b) => { o.cut = (o.cut || 0)+1; const n = val(b)+val(b,1)*(o.cut-1); g.harm(o,o.max/100*(o.boss ? .25*Math.min(3*val(b),n) : n),'item') }}],
  ['gewitterkrone','Gewitterkrone','Storm Crown',4500,{hp:300,ar:20,ha:15},'',
    'Alle 10 Sekunden schlägt ein Blitz genau bei dir ein: großer Schaden rundum und ein Schild für dich.','Every 10 seconds lightning strikes right where you stand: heavy damage all around and a shield for you.',
    {tick:(g, b, dt) => {
      if (g.wait || !every(b,dt,10)) return
      const h = g.hero
      g.fx.push({kind:'strike',shape:'bolt',x:h.x,y:h.y,tx:h.x,ty:h.y,r:190,c:'#fff3a8',end:.4,left:.4})
      g.say('zap')
      g.guard(.15*h.max*pow(b),6)
      g.blast(h.x,h.y,190,(100+.12*h.max+1.2*g.v.ad+1.2*g.v.ap)*pow(b),'item','#fff3a8')
    }}],
  ['zeitzuender','Zeitzünder','Time Fuse',4500,{ap:70,ha:15},'',
    'Speichert {25+2} % deines Schadens im Gegner. Drei Sekunden später explodiert er.','Stores {}% of your damage in the enemy. Three seconds later it explodes.',
    {after:(g, o, b, kind, n) => {
      if (kind==='item') return
      if (o.fuse) { o.fuse += n*val(b)/100; return }
      o.fuse = n*val(b)/100
      g.plans.push({left:3,run:() => { const k = o.fuse; o.fuse = 0; g.say('kill'); g.blast(o.x,o.y,84,k,'item','#ff9a5c') }})
    }}],
  ['kaefernest','Käfernest','Beetle Nest',4500,{ap:45,as:25},'',
    'Deine Treffer rufen kleine Käfer, die {4+0.4} Sekunden lang für dich kämpfen.','Your hits call little beetles that fight for you for {} seconds.',
    {hit:(g, o, b) => { if (g.chance(.3)) g.bug(o.x,o.y,1,val(b)) },skill:(g, o, b) => { if (g.chance(.5)) g.bug(o.x,o.y,1,val(b)) }}],
  ['kreisklingen','Kreisklingen','Orbit Blades',4500,{ad:30,ap:50},'',
    'Drei Klingen kreisen ständig um dich und treffen alles, was sie berühren.','Three blades circle you all the time and hit everything they touch.',
    {tick:(g, b, dt) => {
      b.a = ((b.a || 0)+dt*2.9)%TAU
      b.r = 78+g.hero.r
      for (const o of g.near(g.hero,b.r+16)) for (let i = 0; i<3; i++) if (dist(ahead(g.hero,b.a+i*TAU/3,b.r),o)<o.r+13 && again(o,'cutAt',g.time,.3)) g.harm(o,(25+.35*g.v.ad+.4*g.v.ap)*pow(b),'item')
    }}],
  ['sternenspeer','Sternenspeer','Star Spear',4500,{ad:45,as:25},'',
    '{25+2} % mehr Attack Range. Bis zu {40+3} % mehr Schaden, je weiter weg das Ziel ist.','{}% more Attack Range. Up to {}% more damage the further away the target is.',
    {stat:(v, b) => { v.range *= 1+val(b)/100 },mul:(g, o, b, kind) => kind==='item' ? 1 : 1+val(b,1)/100*clamp(dist(g.hero,o)/380,0,1)}],
  ['zockerhand','Zockerhand','Gambler’s Hand',4500,{as:35,ha:20,ad:20,ap:30},'',
    'Treffer legen Punkte in einen Topf. Kommst du ohne Treffer durch die Welle, gehört er dir. Sonst ist die Hälfte weg.','Your hits put points into a pot. Get through the wave without being hit and it is yours. Otherwise half of it is gone.',
    {hit:(g, o, b) => { b.n = (b.n || 0)+(1+g.wave*.08)*pow(b) },skill:(g, o, b) => { b.n = (b.n || 0)+(2+g.wave*.12)*pow(b) },
      clear:(g, b) => { if (!g.clean) b.n /= 2; else if (b.n>=1) { g.gain(b.n,g.hero.x,g.hero.y-20); b.n = 0 } }}],
  ['wundertuete','Wundertüte','Grab Bag',4500,{},'',
    'Völlig zufällige Werte. In jedem Shop darfst du sie einmal neu würfeln, und jedes Mal werden sie besser.','Completely random values. You may reroll them once in every shop, and they get better every time.',
    {get:(g, b) => { b.n = 0; b.s = luck(g,0) },again:(g, b) => { b.n++; b.s = luck(g,b.n) }}],
  ['phasenklinge','Phasenklinge','Phase Blade',4500,{ad:35,as:30,ms:6},'',
    'Jeder Angriff holt den Flash {0.3+0.03} Sekunden früher zurück. Nach einem Flash trifft dein nächster Angriff immer kritisch.','Every attack brings Flash back {} seconds sooner. After a Flash your next attack always crits.',
    {hit:(g, o, b) => { g.hero.cd.d -= val(b) },flash:g => { g.hero.sure = true }}],
  ['glaskanone','Glaskanone','Glass Cannon',4500,{ad:30,ap:45},'',
    'Du machst {100+8} % mehr Schaden. Deine Health halbiert sich.','You deal {}% more damage. Your Health is halved.',
    {more:(v, b) => { v.dmg *= 1+val(b)/100; v.hp *= .5 }}],
  ['porzellanhaut','Porzellanhaut','Porcelain Skin',4500,{hp:250,ap:60},'',
    'Alle {8-0.4} Sekunden macht der nächste Treffer 90 % weniger Schaden.','Every {} seconds the next hit deals 90% less damage.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) },hurt:(g, n, b) => { if (b.t>0) return n; b.t = val(b); return n*.1 }}],
  ['drachenherz','Drachenherz','Dragon Heart',4500,{hp:350,ad:25},'',
    'Alle 5 Sekunden speit dein nächster Angriff Feuer über alles vor dir.','Every 5 seconds your next attack breathes fire over everything ahead.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) },hit:(g, o, b, n, at) => {
      if (b.t>0) return
      b.t = 5
      const a = angle(g.hero,at)
      g.fx.push({kind:'strike',shape:'cone',x:g.hero.x,y:g.hero.y,a,r:300,wide:.5,c:'#ff9a5c',end:.35,left:.35})
      for (const x of g.near(g.hero,300)) if (Math.abs(wrap(angle(g.hero,x)-a))<.5+x.r/Math.max(30,dist(g.hero,x))) { g.harm(x,(60+.9*g.v.ad+.07*g.hero.max)*pow(b),'item'); g.burn(x,.03,3) }
    }}],
  ['spiegelkoenig','Spiegelkönig','Mirror King',4500,{ad:25,ap:35},'',
    'Ein Ebenbild folgt dir und schießt bei jedem Angriff mit ({40+4} % Schaden).','A likeness follows you and shoots with every attack ({}% damage).',
    {tick:(g, b, dt) => {
      let p = g.pets.find(p => p.kind==='mirror')
      if (!p) g.pets.push(p = {kind:'mirror',x:g.hero.x-40,y:g.hero.y,left:9,stays:true})
      p.left = 9
      const to = ahead(g.hero,(g.hero.look ?? 0)+2.5,46), k = Math.min(1,dt*6)
      p.x += (to.x-p.x)*k; p.y += (to.y-p.y)*k
    },shot:(g, o, b) => { const p = g.pets.find(p => p.kind==='mirror'); if (p) g.bolt(o,{x:p.x,y:p.y,part:val(b)/100,first:false,r:3,c:'#d9b8ff'}) }}],
  ['zeitmaschine','Zeitmaschine','Time Machine',4500,{ha:30,ap:40},'',
    'Jede Fähigkeit lädt sie um {25+2.5} % auf. Ist sie voll, ist deine Fähigkeit sofort wieder bereit.','Every ability charges it by {}%. Once it is full, your ability is ready again at once.',
    {cast:(g, b, key) => { b.c = (b.c || 0)+val(b); if (b.c<100) return; b.c -= 100; if (['q','r',...g.tools()].includes(key)) g.hero.cd[key] = .15 }}],
  ['nachthimmel','Nachthimmel','Night Sky',4500,{ap:80},'',
    'Alle 1,5 Sekunden fällt ein Stern auf einen Gegner.','Every 1.5 seconds a star falls on an enemy.',
    {tick:(g, b, dt) => {
      if (g.wait || !every(b,dt,1.5)) return
      const o = g.pick(g.foes.filter(g.ready))
      if (!o) return
      g.fx.push({kind:'star',x:o.x,y:o.y,r:62,c:'#cf9bff',end:.3,left:.3})
      g.blast(o.x,o.y,64,(35+.5*g.v.ap+.3*g.v.ad)*pow(b),'item','#cf9bff')
    }}],
  ['blutkelch','Blutkelch','Blood Chalice',4500,{ls:8,hp:250,ad:20},'',
    'Jede Heilung verletzt den nächsten Gegner mit {150+12} % davon.','All healing hurts the closest enemy for {}% of it.',
    {healed:(g, b, n) => { b.n = (b.n || 0)+n*val(b)/100 },tick:(g, b, dt) => { if (!every(b,dt,.5) || !(b.n>1)) return; const o = g.near(g.hero,420)[0]; if (!o) return; g.fx.push({kind:'link',x:g.hero.x,y:g.hero.y,tx:o.x,ty:o.y,c:'#ff8fa8',end:.25,left:.25}); g.harm(o,b.n,'item'); b.n = 0 }}],
  ['goldene-hand','Goldene Hand','Golden Hand',4500,{ad:25,ap:30},'',
    'Je 1000 gesparte Punkte machst du {5+0.4} % mehr Schaden, bis zu {40+4} %.','For every 1000 saved points you deal {}% more damage, up to {}%.',
    {mul:(g, o, b) => 1+Math.min(val(b,1),g.purse/1000*val(b))/100}],
  ['kernreaktor','Kernreaktor','Core Reactor',4500,{ad:20,ap:45},'',
    'Jeder Kern, den du aufhebst, macht dich {1+0.1} % stärker, bis zu {40+4} %.','Every core you keep makes you {}% stronger, up to {}%.',
    {mul:(g, o, b) => 1+Math.min(val(b,1),g.cores*val(b))/100}],
  ['weltenkette','Weltenkette','World Chain',4500,{hp:300,ap:35},'',
    '{25+2} % deines Schadens treffen auch alle Gegner daneben.','{}% of your damage also hits all enemies next to the target.',
    {after:(g, o, b, kind, n) => { if (b.busy) return; b.busy = true; for (const x of g.near(o,130,o).slice(0,5)) g.harm(x,n*val(b)/100/g.v.dmg,'item'); b.busy = false }}],
  ['kriegstrommel','Kriegstrommel','War Drum',4500,{as:35,hp:200},'',
    'Jeder achte Angriff schickt eine Welle über das ganze Feld.','Every eighth attack sends a wave across the whole field.',
    {hit:(g, o, b) => { b.n = ((b.n || 0)+1)%8; if (b.n) return; g.say('drum'); g.spark(g.hero.x,g.hero.y,'#ffd68a',620,.5); for (const x of g.near(g.hero,1400)) g.harm(x,(30+.6*g.v.ad+.4*g.v.ap+.03*g.hero.max)*pow(b),'item') }}],
  ['federleicht','Federleicht','Featherlight',4500,{ms:18,as:20},'',
    'Je 1 % mehr Move Speed machst du auch {1+0.1} % mehr Schaden.','For every 1% more Move Speed you also deal {}% more damage.',
    {turn:(v, b) => { v.dmg *= 1+Math.max(0,v.ms)*val(b)/100 }}],
  ['eiszeit','Eiszeit','Ice Age',4500,{ap:55,ar:20},'',
    'Alle Gegner sind immer {25+2} % langsamer. Kills zerspringen in Eis.','All enemies are always {}% slower. Kills burst into ice.',
    {tick:(g, b, dt) => { if (every(b,dt,.4)) for (const o of g.foes) if (!(o.slowLeft>.3)) g.chill(o,val(b)/100,.6) },kill:(g, o, b) => { if (!o.boss) for (const x of g.near(o,95,o)) { g.harm(x,(15+.35*g.v.ap)*pow(b),'item'); g.chill(x,.4,1.5) } }}],
  ['phoenixfeder','Phönixfeder','Phoenix Feather',4500,{hp:300,ap:35},'',
    'Stirbst du, stehst du einmal pro Shop mit {80+4} % deiner Health in Flammen wieder auf.','If you fall, you rise again in flames with {}% of your Health, once per shop.',
    {shop:(g, b) => { b.n = 0 },save:(g, b) => { if (b.n) return; b.n = 1; g.hero.hp = g.hero.max*val(b)/100; g.hero.safe = 2; g.say('rise'); g.blast(g.hero.x,g.hero.y,260,(300+3*g.v.ad+3*g.v.ap)*pow(b),'item','#ff9a5c'); return true }}],
  ['alchemistenkoffer','Alchemistenkoffer','Alchemist’s Case',4500,{},'',
    'Kraft-, Lebens- und Temposaft wirken bei dir immer.','Power, life and haste juice always work on you.',
    {stat:(v, b) => { v.ha += 20*pow(b); v.ms += 8*pow(b) },more:(v, b) => { v.dmg *= 1+.15*pow(b); v.hp *= 1+.25*pow(b) }}],
  ['sammlerkrone','Sammlerkrone','Collector’s Crown',4500,{hp:200},'',
    'Jede Kombo, die gerade wirkt, hebt deinen Schaden und deine Health um {8+0.8} %.','Every combo at work raises your damage and your Health by {}%.',
    {more:(v, b, g) => { v.dmg *= 1+val(b)/100*g.pairs.length; v.hp *= 1+val(b)/100*g.pairs.length }}],
  ['dauerfeuer','Dauerfeuer','Nonstop Fire',4500,{as:40,ad:15},'',
    'Du kannst im Laufen angreifen. Dein Ziel bleibt dabei gewählt.| Im Laufen triffst du {0+4} % härter.','You can attack while walking. Your target stays chosen.| While walking you hit {}% harder.',{stat:v => { v.run = 1 },strong:(g, o, b) => g.goal ? 1+val(b)/100 : 1}],
  ['chaoswuerfel','Chaoswürfel','Chaos Die',4500,{ad:20,ap:30},'',
    'Jede Welle würfelt einen von sechs starken Boni für dich aus.','Every wave rolls one of six strong bonuses for you.',
    {wave:(g, b) => { b.n = Math.floor(g.random()*6); g.dirty = true; g.word(g.hero.x,g.hero.y-60,['⚀','⚁','⚂','⚃','⚄','⚅'][b.n],'#ffdc94',30,1.6) },
      stat:(v, b) => { if (b.n===0) v.as += 60*pow(b); if (b.n===1) v.ha += 60*pow(b); if (b.n===2) v.ar += 60*pow(b); if (b.n===3) v.cr += 40*pow(b) },more:(v, b) => { if (b.n===4) v.dmg *= 1+.35*pow(b); if (b.n===5) v.hp *= 1+.5*pow(b) }}],
  ['gluecksrad','Glücksrad','Wheel of Fortune',4500,{cr:20,ls:4,ad:20},'',
    'Jeder Kill hat {4+0.4} % Chance auf einen Kern und {6+0.6} % Chance auf 10 % Health.','Every kill has a {}% chance of a core and a {}% chance of 10% Health.',
    {kill:(g, o, b) => { if (g.chance(val(b)/100)) g.core(1,o.x,o.y-18,true); if (g.chance(val(b,1)/100)) g.heal(.1*g.hero.max) }}],
  ['uhrwerkherz','Uhrwerkherz','Clockwork Heart',4500,{hp:250,ha:20,ad:20},'',
    'Alle 7 Sekunden fliegen {12+1} Zahnräder auf die Gegner.','Every 7 seconds {} cogs fly at the enemies.',
    {tick:(g, b, dt) => { if (g.wait || !every(b,dt,7)) return; const list = g.near(g.hero,620); g.spark(g.hero.x,g.hero.y,'#ffdc94',70,.35); for (let i = 0; i<val(b) && list.length; i++) g.bolt(list[i%list.length],{speed:520,r:5,c:'#ffdc94',land:x => g.harm(x,28+.45*g.v.ad+.45*g.v.ap,'item')}) }}],
  ['schattenkrone','Schattenkrone','Crown of Shades',4500,{ad:25,ap:30,hp:150},'',
    'Jeder vierte besiegte Gegner kämpft {8+0.8} Sekunden lang als Schatten für dich.','Every fourth defeated enemy fights for you as a shade for {} seconds.',
    {kill:(g, o, b) => { b.n = ((b.n || 0)+1)%4; if (!b.n) g.bug(o.x,o.y,3.4,val(b)) }}],
  ['waage','Waage der Gegensätze','Scales of Opposites',4500,{ad:25,ap:35},'',
    '{40+3.5} % vom höheren deiner beiden Werte, Attack Damage oder Ability Power, kommen zum anderen dazu.','{}% of the higher of your two values, Attack Damage or Ability Power, is added to the other one.',
    {turn:(v, b) => { const k = val(b)/100; if (v.ad>v.ap) v.ap += k*v.ad; else v.ad += k*v.ap }}],
  // secret: nobody sells it and it is never one of the three. Someone carries it, see brings in foes.js.
  ['gegenbild','Gegenbild','Counter-Image',4500,{ad:35,ap:50},'',
    'Am anderen Ende des Feldes steht dir ein Gegenbild gegenüber. Es greift mit {50+4} % Schaden mit an. Gegner zwischen euch nehmen {20+2} % mehr Schaden.','A counter-image stands opposite to you at the other end of the field. It attacks along with {}% damage. Enemies between the two of you take {}% more damage.',
    {tick:g => {
      let p = g.pets.find(p => p.kind==='counter')
      if (!p) g.pets.push(p = {kind:'counter',stays:true})
      Object.assign(p,{x:g.width-g.hero.x,y:g.height-g.hero.y,left:.5})
    },shot:(g, o, b) => { const p = g.pets.find(p => p.kind==='counter'); if (p) g.bolt(o,{x:p.x,y:p.y,part:val(b)/100,first:false,r:3,c:'#eceeff'}) },
      mul:(g, o, b) => { const p = g.pets.find(p => p.kind==='counter'); return p && near(g.hero,p,o,o.r+12) ? 1+val(b,1)/100 : 1 }},{secret:true}]
]),

...row('fluch',[
  ['blutschwur','Blutschwur','Blood Oath',2800,{ad:20,ap:30},'',
    'Du machst {45+4} % mehr Schaden.^Deine Health ist 40 % kleiner.','You deal {}% more damage.^Your Health is 40% lower.',
    {more:(v, b) => { v.dmg *= 1+val(b)/100; if (!b.free) v.hp *= .6 }}],
  ['gierzahn','Gieriger Zahn','Greedy Fang',2600,{ad:25},'',
    'Du bekommst {18+2} % Life Steal dazu.^Solange Gegner da sind, verlierst du jede Sekunde 1 % deiner Health.','You get another {}% Life Steal.^While there are enemies you lose 1% of your Health every second.',
    {stat:(v, b) => { v.ls += val(b) },tick:(g, b, dt) => { if (!b.free && !g.wait && g.foes.length) g.hero.hp = Math.max(1,g.hero.hp-.01*g.hero.max*dt) }}],
  ['bleikrone','Bleierne Krone','Leaden Crown',2700,{ar:60,hp:350},'',
    'Du nimmst {20+2} % weniger Schaden.^Du läufst 25 % langsamer.','You take {}% less damage.^You walk 25% slower.',
    {more:(v, b) => { if (!b.free) v.ms = .75*(100+v.ms)-100 },hurt:(g, n, b) => n*(1-val(b)/100)}],
  ['glassehne','Gläserne Sehne','String of Glass',2800,{as:35,ad:15},'',
    'Deine Angriffe treffen {40+4} % härter.^Du nimmst 30 % mehr Schaden.','Your attacks hit {}% harder.^You take 30% more damage.',
    {mul:(g, o, b, kind) => kind==='aa' ? 1+val(b)/100 : 1,hurt:(g, n, b) => b.free ? n : 1.3*n}],
  ['stummbuch','Stummes Buch','Silent Tome',2800,{ap:90},'',
    'Deine Fähigkeiten treffen {40+4} % härter.^Deine Angriffe machen 75 % weniger Schaden.','Your abilities hit {}% harder.^Your attacks deal 75% less damage.',
    {mul:(g, o, b, kind) => kind==='aa' ? b.free ? 1 : .25 : kind!=='item' || g.biting ? 1+val(b)/100 : 1}],
  ['rastuhr','Rastlose Uhr','Restless Clock',2600,{ha:12,ms:5},'',
    'Dein Q ist {40+3} % früher bereit.^Flash braucht doppelt so lange.','Your Q is ready {}% sooner.^Flash takes twice as long.',
    {more:(v, b) => { if (!b.free) v.flash *= 2 },cast:(g, b, key) => { if (key==='q') g.hero.cd.q *= 1-val(b)/100 }}],
  ['henkersauge','Auge des Henkers',"Executioner's Eye",2800,{cr:25,ad:10},'',
    'Deine Crits treffen {50+5} % härter.^Angriffe ohne Crit machen 40 % weniger Schaden.','Your crits hit {}% harder.^Attacks that are no crit deal 40% less damage.',
    {mul:(g, o, b, kind, crit) => kind!=='aa' ? 1 : crit ? 1+val(b)/100 : b.free ? 1 : .6}],
  ['ungeduld','Ungeduld','Impatience',2600,{as:20,ms:5},'',
    'Jede Welle beginnst du mit {80+7} % mehr Schaden.^Jede Sekunde sind es 4 % weniger, bis du sogar 20 % weniger Schaden machst.','You start every wave with {}% more damage.^Every second it is 4% less, until you even deal 20% less damage.',
    {mul:(g, o, b) => 1+Math.max(b.free ? 0 : -20,val(b)-4*g.clock)/100}],
  ['kernfresser','Kernfresser','Core Eater',2700,{},'',
    'Alle Werte +{28+3} %.^Jede Welle frisst er 1 Kern. Ohne Kerne schläft er.','All values +{}%.^Every wave it eats 1 core. Without cores it sleeps.',
    {wave:(g, b) => { b.off = !b.free && g.cores<1; if (!b.free && !b.off) g.cores--; g.dirty = true },
      more:(v, b) => { if (!b.off) for (const x of ['hp','ar','rg','ad','as','cr','ls','ap','ha','ms']) v[x] *= 1+val(b)/100 }}],
  ['koeder','Köder','Bait',2500,{hp:150,ad:15,ap:20},'',
    'Alles bringt dir {35+3} % mehr Punkte.^In jeder Welle kommen 35 % mehr Gegner.','Everything gives you {}% more points.^35% more enemies come in every wave.',
    {stat:(v, b) => { v.pts += val(b)/100; if (!b.free) v.bait += .35 }}],
  ['splitterherz','Splitterherz','Heart of Shards',2800,{ap:50,ad:20},'',
    'Dein Q trifft {60+6} % härter.^Jedes Q kostet 5 % deiner aktuellen Health.','Your Q hits {}% harder.^Every Q costs 5% of your current Health.',
    {mul:(g, o, b, kind) => kind==='q' || g.biting ? 1+val(b)/100 : 1,cast:(g, b, key) => { if (key==='q' && !b.free) g.hero.hp = Math.max(1,.95*g.hero.hp) }}],
  ['einzelgaenger','Einzelgänger','Loner',2600,{ad:20,ap:30,hp:150},'',
    'Du machst {75+6} % mehr Schaden.^Jedes andere Item nimmt 8 % davon weg.','You deal {}% more damage.^Every other item takes 8% of it away.',
    {more:(v, b, g) => { v.dmg *= 1+Math.max(0,val(b)-(b.free ? 3 : 8)*(g.bag.length-1))/100 }}]
]),

// Always in the shop. They need no place in the bag.
...row('saft',[
  ['heiltrank','Heiltrank','Healing Potion',300,{},'','Heilt 40 % deiner Health','Heals 40% of your Health',{drink:g => { g.juice.heal = true; g.heal(.4*g.hero.max,true) }}],
  ['kraftsaft','Kraftsaft','Power Juice',500,{},'','+15 % Schaden für 5 Wellen','+15% damage for 5 waves',{drink:g => { g.juice.power = true }}],
  ['lebenssaft','Lebenssaft','Life Juice',500,{},'','+25 % Health für 5 Wellen','+25% Health for 5 waves',{drink:g => { g.juice.life = true }}],
  ['temposaft','Temposaft','Haste Juice',500,{},'','Mehr Tempo für 5 Wellen','More speed for 5 waves',{drink:g => { g.juice.tempo = true }}],
  ['wertesplitter','Wertesplitter','Stat Shard',750,{},'','Ein Bonus für den ganzen Lauf','A bonus for the whole run']
])
]
export const byId = Object.fromEntries(items.map(i => [i.id,i]))
// The same for the shop and the map: 0 if you do not own the item
export const worthOf = (g, id, k = 0) => { const b = inside(g.bag).find(b => b.id===id); return b ? val(b,k) : 0 }

// The random values of the grab bag, better with every level
export const values = {ad:[15,45],ap:[20,75],as:[12,40],cr:[8,25],hp:[120,480],ar:[12,45],ha:[8,28],ms:[4,12],ls:[3,9],rg:[2,7]}
function luck(g, level) {
  const s = {}
  for (const k of Object.keys(values).sort(() => g.random()-.5).slice(0,5)) s[k] = Math.round((values[k][0]+g.random()*(values[k][1]-values[k][0]))*(1.15+.13*level))
  return s
}
