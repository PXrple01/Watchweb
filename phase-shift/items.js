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

const row = (k, list) => list.map(([id,de,en,p,s,b,tde,ten,on = {},more]) => ({id,k,de,en,p,s,b:b ? b.split(' ').map(x => part[x]) : [],text:{de:tde || '',en:ten || ''},on,...more}))
const none = ['','']
// What every upgrade adds on top, so that it is always worth something
export const gifts = {angriff:{ad:4},magie:{ap:7},tank:{hp:45},extra:{hp:30,ms:1},koennen:{ha:4},prisma:{dmg:.03}}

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
    'Dein Crit Damage ist 250 % statt 200 %.','Your Crit Damage is 250% instead of 200%.',
    {stat:v => { v.cd += 50 }}],
  ['dreifachsehne','Dreifachsehne','Triple String',2700,{as:25,cr:15},'as cr',
    'Jeder Angriff schießt zwei zusätzliche Bolzen auf Gegner daneben (je 40 % Schaden).','Every attack fires two more bolts at enemies nearby (40% damage each).',
    {shot:(g, o) => { for (const x of g.near(g.hero,g.v.range+70,o).slice(0,2)) g.bolt(x,{part:.4,first:false,r:3}) }}],
  ['donnerfeder','Donnerfeder','Thunder Feather',2800,{ad:20,as:20,ms:4},'ad as',
    'Laufen und Angreifen lädt sie auf. Voll geladen springt dein nächster Angriff als Blitz auf bis zu 5 Gegner.','Walking and attacking charges it. Fully charged, your next attack jumps to up to 5 enemies as lightning.',
    {walk:(g, b, way) => { b.n = Math.min(100,(b.n || 0)+way/7) },
      hit:(g, o, b, n, at) => { b.n = (b.n || 0)+11; if (b.n<100) return; b.n = 0; g.chain(at,40+.7*g.v.ad+.5*g.v.ap,5,210,'item',.95) }}],
  ['weitblick','Weitblick','Farsight',2700,{as:20,cr:15},'as cr',
    'Du hast 30 % mehr Attack Range.','You have 30% more Attack Range.',
    {stat:v => { v.range *= 1.3 }}],
  ['koenigsdorn','Königsdorn','King’s Thorn',3200,{ad:20,as:20,ls:6},'as ls',
    'Angriffe machen zusätzlich 5 % von der aktuellen Health des Gegners, bei Bossen 1 %.','Attacks also deal 5% of the enemy’s current Health, 1% against bosses.',
    {hit:(g, o) => { g.harm(o,o.hp*(o.boss ? .01 : .05),'item') }}],
  ['drittschlag','Drittschlag','Third Strike',3000,{ad:30,as:20},'ad as',
    'Jeder dritte Angriff trifft doppelt so hart, gegen fast besiegte Gegner dreifach.','Every third attack hits twice as hard, three times against almost defeated enemies.',
    {strong:(g, o, b) => { b.n = ((b.n || 0)+1)%3; return b.n ? 1 : o.hp<o.max*.35 ? 3 : 2 }}],
  ['glutklinge','Glutklinge','Ember Blade',3000,{ad:15,ap:25,as:15},'ap as',
    'Jeder Angriff macht den nächsten 6 % schneller, bis zu 8-mal. Drei Sekunden Pause löschen das.','Every attack makes the next one 6% faster, up to 8 times. A pause of three seconds ends it.',
    {stat:(v, b) => { v.as += 6*(b.n || 0) },hit:(g, o, b) => { b.t = 3; grow(g,b,1,8) },
      tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) grow(g,b,-99) }}],
  ['blutmond','Blutmond','Blood Moon',3400,{ad:40,ls:9},'ad ls',
    'Zu viel Heilung wird zum Schild, bis zu 25 % deiner Health.','Healing beyond full Health becomes a shield, up to 25% of your Health.',
    {stat:v => { v.over = .25 }}],
  ['kreissaege','Kreissäge','Buzz Saw',3000,{ad:35,ls:5},'ad ls',
    'Angriffe treffen auch alles direkt um das Ziel (50 % Schaden).','Attacks also hit everything right around the target (50% damage).',
    {hit:(g, o, b, n, at) => { for (const x of g.near(at,78,o)) g.harm(x,n*.5,'item') }}],
  ['schlussstrich','Schlussstrich','Final Line',3000,{ad:35,cr:15},'ad cr',
    'Gegner unter 8 % Health sterben sofort und geben 20 % mehr Punkte.','Enemies below 8% Health fall at once and give 20% more points.',
    {after:(g, o) => { if (o.hp<o.max*(o.boss ? .04 : .08)) { o.hp = 0; o.worth = 1.2 } }}],
  ['riesenfaeller','Riesenfäller','Giant Feller',3000,{ad:30,cr:15},'ad cr',
    'Bis zu 25 % mehr Schaden gegen Gegner mit viel Health, also Elite und Bosse.','Up to 25% more damage to enemies with a lot of Health, such as elites and bosses.',
    {mul:(g, o) => 1+.25*Math.min(1,o.max/(6*g.unit))}],
  ['rostbrecher','Rostbrecher','Rust Breaker',2900,{ad:25,hp:250},'ad hp',
    'Jeder Treffer nimmt dem Gegner 6 % Armor, bis zu 5-mal.','Every hit takes 6% Armor from the enemy, up to 5 times.',
    {after:(g, o) => { o.rust = Math.min(5,(o.rust || 0)+1) }}],
  ['eisfaust','Eisfaust','Ice Fist',2800,{ad:20,hp:300},'ad hp',
    'Angriffe verlangsamen Gegner um 30 %.','Attacks slow enemies by 30%.',
    {hit:(g, o) => g.chill(o,.3,1.2)}],
  ['fernrohr','Fernrohr','Spyglass',2800,{ad:35,cr:10},'ad cr',
    'Je weiter weg das Ziel, desto mehr Schaden: bis zu 25 %.','The further away the target, the more damage: up to 25%.',
    {mul:(g, o, b, kind) => kind==='item' ? 1 : 1+.25*clamp(dist(g.hero,o)/330,0,1)}],
  ['siegeslauf','Siegeslauf','Victory Lap',2700,{as:30,cr:10,ms:6},'as ms',
    'Jeder Kill macht dich 3 Sekunden lang 25 % schneller, beim Laufen und beim Angreifen.','Every kill makes you 25% faster for 3 seconds, walking and attacking.',
    {stat:(v, b) => { if (b.n) { v.as += 25; v.ms += 25 } },kill:(g, o, b) => { b.t = 3; grow(g,b,1,1) },
      tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) grow(g,b,-1) }}],
  ['ehrgeiz','Ehrgeiz','Ambition',2900,{ad:35,ha:10},'ad ha',
    'Jeder besiegte Boss gibt dir dauerhaft +15 Attack Damage.','Every defeated boss gives you +15 Attack Damage for good.',
    {stat:(v, b) => { v.ad += 15*(b.n || 0) },kill:(g, o, b) => { if (o.boss) grow(g,b) }}],
  ['pendelaxt','Pendelaxt','Pendulum Axe',3000,{ad:35,hp:150},'ad hp',
    'Jeder vierte Angriff schwingt im Kreis und trifft alles um dich herum.','Every fourth attack swings in a circle and hits everything around you.',
    {hit:(g, o, b, n) => { b.n = ((b.n || 0)+1)%4; if (!b.n) g.blast(g.hero.x,g.hero.y,155+g.hero.r,n*.9,'item','#ffd0d8') }}],
  ['bohrbolzen','Bohrbolzen','Drill Bolt',2900,{ad:28,cr:15},'ad cr',
    'Deine Angriffe bohren sich durch und treffen alles dahinter (60 % Schaden).','Your attacks drill through and hit everything behind (60% damage).',
    {hit:(g, o, b, n, at) => { const q = ahead(at,angle(g.hero,at),230); g.fx.push({kind:'streak',x:at.x,y:at.y,tx:q.x,ty:q.y,c:'#ffdc94',end:.16,left:.16}); for (const x of g.foes) if (x!==o && g.ready(x) && near(at,q,x,x.r+8)) g.harm(x,n*.6,'item') }}],
  ['zwillingsdolche','Zwillingsdolche','Twin Daggers',2900,{as:30,ls:4},'as ls',
    'Jeder Angriff trifft sofort ein zweites Mal für 30 % Schaden.','Every attack hits again at once for 30% damage.',
    {hit:(g, o, b, n) => { g.harm(o,n*.3,'item') }}],
  ['stachelkette','Stachelkette','Spiked Chain',2800,{ad:28,as:12},'ad as',
    'Angriffe lassen Gegner 3 Sekunden lang bluten: je 2 % ihrer Health.','Attacks make enemies bleed for 3 seconds: 2% of their Health each.',
    {hit:(g, o) => g.burn(o,.02,3)}],
  ['adlerauge','Adlerauge','Eagle Eye',2900,{ad:18,cr:25},'ad cr',
    'Jeder kritische Treffer bringt dein Q 0,4 Sekunden früher zurück.','Every critical hit brings your Q back 0.4 seconds sooner.',
    {hit:(g, o, b, n, at, crit) => { if (crit) g.hero.cd.q -= .4 }}],
  ['kopfgeldbrief','Kopfgeldbrief','Bounty Letter',2800,{ad:32,ms:4},'ad ms',
    'Gegner mit voller Health trifft dein Angriff doppelt so hart.','Your attack hits enemies with full Health twice as hard.',
    {strong:(g, o) => o.hp>=o.max*.999 ? 2 : 1}],
  ['schnellfeuergurt','Schnellfeuergurt','Rapid Fire Belt',2900,{as:40,ms:4},'as as',
    'Nach einem Flash greifst du 4 Sekunden lang 60 % schneller an.','After a Flash you attack 60% faster for 4 seconds.',
    {stat:(v, b) => { if (b.n) v.as += 60 },flash:(g, b) => { b.t = 4; grow(g,b,1,1) },tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) grow(g,b,-1) }}],
  ['wuchtring','Wuchtring','Heavy Ring',3300,{ad:50},'ad ad',
    'Deine Angriffe sind etwas langsamer, treffen aber 35 % härter.','Your attacks are a little slower but hit 35% harder.',
    {stat:v => { v.as -= 15 },strong:() => 1.35}],
  ['blutvertrag','Blutvertrag','Blood Pact',3200,{ad:40,ls:5},'ad ls',
    'Unter halber Health machst du 25 % mehr Schaden.','Below half of your Health you deal 25% more damage.',
    {mul:g => g.hero.hp<g.hero.max*.5 ? 1.25 : 1}],
  ['splitterpfeil','Splitterpfeil','Shard Arrow',3000,{ad:22,cr:20},'ad cr',
    'Kritische Treffer zerspringen in drei Splitter (je 20 % Schaden).','Critical hits burst into three shards (20% damage each).',
    {hit:(g, o, b, n, at, crit) => { if (crit) for (const x of g.near(at,220,o).slice(0,3)) g.bolt(x,{x:at.x,y:at.y,r:3,c:'#ffdc94',land:q => g.harm(q,n*.2,'item')}) }}],
  ['magnetklinge','Magnetklinge','Magnet Blade',2800,{ad:30,as:12},'ad as',
    'Jeder dritte Angriff zieht alle Gegner in der Nähe zum Ziel.','Every third attack pulls all nearby enemies to the target.',
    {hit:(g, o, b, n, at) => { b.n = ((b.n || 0)+1)%3; if (b.n) return; g.spark(at.x,at.y,'#ff9d9d',150,.3); for (const x of g.near(at,160,o)) if (!x.boss && !x.still && !x.dash) x.dash = {...ahead(at,angle(at,x),x.r+22),speed:420,left:.4} }}],
  ['messerfaecher','Messerfächer','Knife Fan',2700,{ad:28,ms:6},'ad ms',
    'Bei jedem Flash fliegen zehn Messer in alle Richtungen.','With every Flash ten knives fly in all directions.',
    {flash:g => { for (let i = 0; i<10; i++) g.shoot(i/10*TAU,{n:35+.8*g.v.ad,key:'item',r:6,speed:760,left:.4,c:'#e6ecff'}) }}],
  ['jagdhorn','Jagdhorn','Hunting Horn',3000,{ad:28,hp:200},'ad hp',
    'Du machst 25 % mehr Schaden gegen Bosse und Elite-Gegner.','You deal 25% more damage to bosses and elite enemies.',
    {mul:(g, o) => o.boss || o.elite ? 1.25 : 1}]
]),

...row('magie',[
  ['hexenspitze','Hexenspitze','Hex Point',3500,{ap:70},'ap ap',
    'Deine gesamte Ability Power steigt um 30 %.','All your Ability Power rises by 30%.',
    {turn:v => { v.ap *= 1.3 }}],
  ['echofunken','Echofunken','Echo Sparks',2800,{ap:50,ha:10},'ap ha',
    'Trifft Q, fliegen vier Funken auf Gegner in der Nähe.','When Q hits, four sparks fly at enemies nearby.',
    {skill:(g, o, b, n, key) => {
      if (key!=='q' || b.n===g.casts) return
      b.n = g.casts
      const list = g.near(o,300)
      for (let i = 0; list.length && i<4; i++) g.bolt(list[i%list.length],{x:o.x,y:o.y,speed:520,c:'#cf9bff',land:x => g.harm(x,15+.35*g.v.ap,'item')})
    }}],
  ['fiebermaske','Fiebermaske','Fever Mask',3000,{ap:40,hp:200},'ap hp',
    'Fähigkeiten setzen Gegner in Brand: 3 Sekunden lang je 3 % ihrer Health.','Abilities set enemies on fire: 3% of their Health per second for 3 seconds.',
    {skill:(g, o) => g.burn(o,.03,3)}],
  ['reifzepter','Reifzepter','Rime Sceptre',2600,{ap:40,hp:250},'ap hp',
    'Fähigkeiten verlangsamen Gegner 1,5 Sekunden lang um 35 %.','Abilities slow enemies by 35% for 1.5 seconds.',
    {skill:(g, o) => g.chill(o,.35,1.5)}],
  ['nachklang','Nachklang','Aftertone',2900,{ap:45,ha:10,ms:5},'ap ms',
    'Nach jeder Fähigkeit trifft dein nächster Angriff zusätzlich mit deiner vollen Ability Power.','After every ability your next attack also hits with your full Ability Power.',
    {cast:(g, b) => { b.n = 1 },hit:(g, o, b) => { if (b.n) { b.n = 0; g.harm(o,20+g.v.ap,'item') } }}],
  ['taktgeber','Taktgeber','Metronome',2700,{as:25,ha:15},'as ha',
    'Jeder Angriff macht deine Fähigkeiten 0,15 Sekunden früher bereit.','Every attack readies your abilities 0.15 seconds sooner.',
    {hit:g => { for (const k of ['q',...g.tools(true)]) g.hero.cd[k] -= .15 }}],
  ['faecherlinse','Fächerlinse','Fan Lens',3000,{ap:40,ha:10},'ap ha',
    'Dein Q kommt dreifach. Die beiden äußeren machen halben Schaden.','Your Q comes three times. The two outer ones deal half damage.',
    {stat:v => { v.fan = 1 }}],
  ['wurfholz','Wurfholz','Throwing Wood',2600,{ap:25,ad:18},'ad ap',
    'Dein Q trifft ein zweites Mal, zum Beispiel auf dem Rückweg.','Your Q hits a second time, for example on its way back.',
    {stat:v => { v.back = 1 }}],
  ['jahresring','Jahresring','Growth Ring',2600,{ap:30,hp:200},'ap hp',
    'Wächst mit: jede Welle +15 Health und +4 Ability Power, bis zu 20-mal.','Grows with you: +15 Health and +4 Ability Power per wave, up to 20 times.',
    {stat:(v, b) => { v.hp += 15*(b.n || 0); v.ap += 4*(b.n || 0) },clear:(g, b) => grow(g,b,1,20)}],
  ['sturmzeichen','Sturmzeichen','Storm Sign',2800,{ap:50,ms:5},'ap ms',
    'Verliert ein Gegner in 2 Sekunden ein Drittel seiner Health, schlägt ein Blitz bei ihm ein.','If an enemy loses a third of its Health within 2 seconds, lightning strikes it.',
    {after:(g, o, b, kind, n) => {
      if (!(o.sumT>g.time)) { o.sumT = g.time+2; o.sum = 0 }
      o.sum += n
      if (o.sum>o.max*(o.boss ? .12 : .33) && again(o,'struck',g.time,4)) { g.fx.push({kind:'strike',shape:'bolt',x:o.x,y:o.y,tx:o.x,ty:o.y,r:70,c:'#bfe9ff',end:.3,left:.3}); g.say('zap'); g.blast(o.x,o.y,70,30+.7*g.v.ap,'item','#bfe9ff') }
    }}],
  ['restglut','Restglut','Last Embers',3200,{ap:60},'ap ap',
    '20 % mehr Schaden gegen Gegner unter 40 % Health.','20% more damage to enemies below 40% Health.',
    {mul:(g, o) => o.hp<o.max*.4 ? 1.2 : 1}],
  ['nachtlaterne','Nachtlaterne','Night Lantern',2800,{ap:45,ha:15},'ap ha',
    'Fähigkeiten setzen Gegner in Brand. Jeder brennende Gegner gibt dir 5 % Ability Power.','Abilities set enemies on fire. Every burning enemy gives you 5% Ability Power.',
    {more:(v, b) => { v.ap *= 1+.05*Math.min(8,b.n || 0) },skill:(g, o) => g.burn(o,.015,3),
      tick:(g, b) => { const n = g.foes.filter(o => o.burnLeft>0).length; if (n!==(b.n || 0)) { b.n = n; g.dirty = true } }}],
  ['leerennadel','Leerennadel','Void Needle',2900,{ap:55},'ap ap',
    '40 % Lethality: So viel Armor ignorieren deine Treffer.','40% Lethality: your hits ignore that much Armor.',
    {stat:v => { v.pen = .4 }}],
  ['zauberfaust','Zauberfaust','Spell Fist',2900,{ap:45,as:20},'ap as',
    'Angriffe machen zusätzlichen Schaden: 15 + 25 % deiner Ability Power.','Attacks deal more damage: 15 + 25% of your Ability Power.',
    {hit:(g, o) => { g.harm(o,15+.25*g.v.ap,'item') }}],
  ['saugkerze','Saugkerze','Siphon Candle',2900,{ap:45,hp:200},'ap ls',
    'Fähigkeiten heilen dich um 8 % ihres Schadens.','Abilities heal you for 8% of their damage.',
    {skill:(g, o, b, n) => g.heal(n*.08,true)}],
  ['spiegelprisma','Spiegelprisma','Mirror Prism',3000,{ap:45,ha:10},'ap ha',
    'Jedes dritte Q kommt gleich noch einmal, umsonst.','Every third Q comes again at once, for free.',
    {cast:(g, b, key) => { if (key!=='q') return; b.n = ((b.n || 0)+1)%3; if (!b.n) g.echoQ(1,.25) }}],
  ['sonnenuhr','Sonnenuhr','Sundial',2900,{ap:40,ha:15},'ap ha',
    'Mit jeder Sekunde einer Welle triffst du 1 % härter, bis zu 30 %.','With every second of a wave you hit 1% harder, up to 30%.',
    {mul:g => 1+Math.min(.3,g.clock*.01)}],
  ['giftflasche','Giftflasche','Poison Flask',2900,{ap:42,hp:150},'ap hp',
    'Trifft eine Fähigkeit, bleibt dort 3 Sekunden lang giftiger Nebel für Gegner.','When an ability hits, poisonous mist for enemies stays there for 3 seconds.',
    {skill:(g, o, b) => {
      if (b.at>g.time) return
      b.at = g.time+.6
      let wait = 0
      g.pets.push({kind:'mist',c:'#b7e34d',x:o.x,y:o.y,r:64,left:3,tick:(g, p, dt) => { if ((wait -= dt)>0) return; wait = .5; for (const x of g.near(p,p.r)) g.harm(x,10+.16*g.v.ap,'item') }})
    }}],
  ['mondscherbe','Mondscherbe','Moon Shard',2900,{ap:50,ms:4},'ap ms',
    'Nach einem Flash trifft deine nächste Fähigkeit 60 % härter.','After a Flash your next ability hits 60% harder.',
    {flash:(g, b) => { b.n = 1; b.c = -1 },cast:(g, b) => { if (b.n && b.c<0) b.c = g.casts; else b.n = 0 },mul:(g, o, b, kind) => b.n && b.c>=0 && kind!=='aa' && kind!=='item' ? 1.6 : 1}],
  ['hagelkorn','Hagelkorn','Hailstone',2700,{ap:40,ar:15},'ap ar',
    'Verlangsamte Gegner nehmen 18 % mehr Schaden.','Slowed enemies take 18% more damage.',
    {mul:(g, o) => o.slowLeft>0 ? 1.18 : 1}],
  ['tintenfass','Tintenfass','Inkwell',2600,{ap:30,ha:15},'ap ha',
    'Jede achte Fähigkeit gibt dir dauerhaft +2 Ability Power, bis zu +80.','Every eighth ability gives you +2 Ability Power for good, up to +80.',
    {stat:(v, b) => { v.ap += 2*(b.n || 0) },cast:(g, b) => { b.k = ((b.k || 0)+1)%8; if (!b.k) grow(g,b,1,40) }}],
  ['seelenglas','Seelenglas','Soul Jar',2800,{ap:40,rg:3},'ap rg',
    'Nach acht Kills fliegen sechs Seelen aus dem Glas auf Gegner.','After eight kills six souls fly out of the jar at enemies.',
    {kill:(g, o, b) => {
      b.n = (b.n || 0)+1
      const list = b.n>=8 ? g.near(g.hero,700,o) : []
      if (!list.length) return
      b.n = 0
      for (let i = 0; i<6; i++) g.bolt(list[i%list.length],{speed:480,r:6,c:'#bfe9ff',land:x => g.harm(x,30+.45*g.v.ap,'item')})
    }}],
  ['stossstab','Stoßstab','Thrust Staff',2700,{ap:45,ar:10},'ap ar',
    'Fähigkeiten stoßen Gegner von dir weg.','Abilities push enemies away from you.',
    {skill:(g, o) => { if (!o.boss && !o.still && o.hp>0 && !o.dash) o.dash = {...ahead(o,angle(g.hero,o),70),speed:480,left:.2} }}],
  ['doppelkerze','Doppelkerze','Twin Candle',2800,{ap:42,ha:10},'ap ha',
    'Stirbt ein brennender Gegner, springt das Feuer auf alle in der Nähe.','When a burning enemy falls, the fire jumps to everyone nearby.',
    {skill:(g, o) => g.burn(o,.015,3),kill:(g, o) => { if (o.burnLeft>0) for (const x of g.near(o,150,o)) g.burn(x,.035,3) }}],
  ['blitzableiter','Blitzableiter','Lightning Rod',2800,{ap:35,hp:220},'ap hp',
    'Wirst du getroffen, springt ein Blitz auf bis zu 5 Gegner.','When you are hit, lightning jumps to up to 5 enemies.',
    {wounded:g => { g.chain(g.hero,60+1.1*g.v.ap,5,290,'item',.95) }}],
  ['runenstein','Runenstein','Rune Stone',2800,{ap:45,ha:10},'ap ha',
    'Deine Fähigkeiten hinterlassen Runen, die nach einer Sekunde explodieren.','Your abilities leave runes behind that explode after one second.',
    {skill:(g, o, b) => { if (b.at>g.time) return; b.at = g.time+.45; g.pets.push({kind:'mist',c:'#cf9bff',x:o.x,y:o.y,r:46,left:1,end:(g, p) => g.blast(p.x,p.y,84,40+.6*g.v.ap,'item','#cf9bff')}) }}],
  ['klangkristall','Klangkristall','Sound Crystal',2700,{ap:35,hp:150},'ap hp',
    'Jede Fähigkeit gibt dir einen kleinen Schild. Er wächst mit deiner Ability Power.','Every ability gives you a small shield. It grows with your Ability Power.',
    {cast:g => g.guard(25+.35*g.v.ap,4)}],
  ['nachtfalter','Nachtfalter','Night Moth',2800,{ap:45,ms:5},'ap ms',
    'Alle zwei Sekunden fliegen drei Falter auf Gegner in der Nähe.','Every two seconds three moths fly at enemies nearby.',
    {tick:(g, b, dt) => { if (!every(b,dt,2)) return; const list = g.near(g.hero,360); for (let i = 0; i<3 && list.length; i++) g.bolt(list[i%list.length],{y:g.hero.y-20,speed:360,r:5,c:'#e79aff',land:x => g.harm(x,16+.32*g.v.ap,'item')}) }}]
]),

...row('tank',[
  ['riesenherz','Riesenherz','Giant Heart',3000,{hp:400},'hp hp',
    'Bleibst du 3 Sekunden nah an einem Gegner, trifft dein nächster Angriff extra hart und gibt dir dauerhaft Health. Du wirst dabei immer größer.','Stay close to an enemy for 3 seconds and your next attack hits extra hard and gives you Health for good. You grow bigger every time.',
    {stat:(v, b) => { v.hp += 12*(b.n || 0); v.size *= 1+Math.min(.4,.006*(b.n || 0)) },
      tick:(g, b, dt) => { b.t = g.near(g.hero,190).length ? Math.min(3,(b.t || 0)+dt) : Math.max(0,(b.t || 0)-dt) },
      hit:(g, o, b) => { if (b.t<3) return; b.t = 0; g.harm(o,80+.15*g.hero.max,'item'); g.spark(o.x,o.y,'#ff8f9c',54,.35); g.say('thump'); grow(g,b) }}],
  ['ofenpanzer','Ofenpanzer','Furnace Plate',2800,{hp:250,ar:30},'hp ar',
    'Alles in deiner Nähe brennt: jede Sekunde 30 Schaden + 5 % deiner Health.','Everything near you burns: 30 damage + 5% of your Health every second.',
    {aura:g => ({r:96+g.hero.r,c:'#ff9a5c'}),tick:(g, b, dt) => { if (every(b,dt,.5)) for (const o of g.near(g.hero,96+g.hero.r)) g.harm(o,15+.025*g.hero.max,'item') }}],
  ['igelpanzer','Igelpanzer','Hedgehog Mail',2500,{ar:45,hp:100},'ar ar',
    'Wer dich trifft, bekommt den doppelten Schaden zurück.','Whoever hits you takes twice the damage back.',
    {wounded:(g, b, o) => { if (o) g.harm(o,g.last*2,'item') }}],
  ['waldherz','Waldherz','Forest Heart',3100,{hp:500},'hp rg',
    'Fünf Sekunden ohne Treffer, dann heilst du jede Sekunde 4 % deiner Health.','Five seconds without a hit, then you heal 4% of your Health every second.',
    {tick:(g, b, dt) => { if (g.time-g.hero.last>5) g.heal(.04*g.hero.max*dt,true) }}],
  ['blutharnisch','Blutharnisch','Blood Harness',3200,{hp:350,ad:15},'hp ad',
    '5 % deiner Health zählen zusätzlich als Attack Damage.','5% of your Health also counts as Attack Damage.',
    {turn:v => { v.ad += .05*v.hp }}],
  ['letzte-linie','Letzte Linie','Last Line',3000,{hp:300,ar:15},'hp ar',
    'Fällst du unter 30 % Health, schützt dich ein Schild, so groß wie 40 % deiner Health. Einmal pro Welle.','Below 30% Health a shield worth 40% of your Health protects you. Once per wave.',
    {wave:(g, b) => { b.n = 0 },low:(g, b) => { if (b.n) return; b.n = 1; g.guard(.4*g.hero.max,6); g.spark(g.hero.x,g.hero.y,'#bfe9ff',70,.5); g.say('block') }}],
  ['schmerzspeicher','Schmerzspeicher','Pain Bank',3200,{ad:25,ar:30},'ad ar',
    'Ein Drittel jedes Treffers kommt erst verteilt über 3 Sekunden an. Ein Kill löscht den Rest.','A third of every hit arrives spread over 3 seconds. A kill clears the rest.',
    {hurt:(g, n, b) => { b.n = (b.n || 0)+n/3; b.part = b.n/6; return n*2/3 },kill:(g, o, b) => { b.n = 0 },
      tick:(g, b, dt) => { if (every(b,dt,.5) && b.n>1) { const n = Math.min(b.n,b.part); b.n -= n; g.hurt(n/g.power,null,{dot:true}) } }}],
  ['nebelschleier','Nebelschleier','Mist Veil',2900,{hp:250,ha:10},'hp ha',
    'Alle 12 Sekunden fängt ein Schleier den nächsten Treffer komplett ab.','Every 12 seconds a veil stops the next hit completely.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) },hurt:(g, n, b) => { if (b.t>0) return n; b.t = 12; return 0 }}],
  ['winteruhr','Winteruhr','Winter Clock',2600,{ar:40,ha:15},'ar ha',
    'Gegner in deiner Nähe werden träge: Du hast 20 % mehr Zeit zum Ausweichen.','Enemies near you become sluggish: you have 20% more time to dodge.',
    {aura:() => ({r:270,c:'#9deeff',faint:true}),stat:v => { v.cold = 1 }}],
  ['zweites-leben','Zweites Leben','Second Life',3200,{ad:20,ar:30},'ad ar',
    'Stirbst du, stehst du mit halber Health wieder auf. Lädt sich in jedem Shop neu.','If you fall, you get up again with half of your Health. Recharges in every shop.',
    {shop:(g, b) => { b.n = 0 },save:(g, b) => { if (b.n) return; b.n = 1; g.hero.hp = g.hero.max/2; g.hero.safe = 1.8; g.spark(g.hero.x,g.hero.y,'#ffdc94',150,.7); g.say('rise'); return true }}],
  ['klangschale','Klangschale','Singing Bowl',2700,{hp:250,rg:4},'hp rg',
    'Heilung und Schilde wirken bei dir 30 % stärker.','Healing and shields are 30% stronger on you.',
    {stat:v => { v.healing *= 1.3 }}],
  ['seelenpumpe','Seelenpumpe','Soul Pump',2800,{hp:300,ar:25},'hp ar',
    'Alle 4 Sekunden saugst du allen Gegnern in der Nähe Health ab.','Every 4 seconds you drain Health from all enemies nearby.',
    {tick:(g, b, dt) => {
      if (!every(b,dt,4)) return
      let n = 0
      for (const o of g.near(g.hero,230)) { n += g.harm(o,40+.08*g.hero.max,'item'); g.fx.push({kind:'link',x:o.x,y:o.y,tx:g.hero.x,ty:g.hero.y,c:'#ff8f9c',end:.4,left:.4}) }
      g.heal(Math.min(n*.2,.12*g.hero.max))
    }}],
  ['rammbock','Rammbock','Battering Ram',2800,{hp:200,ar:25,ms:6},'ar ms',
    'Laufen baut Schwung auf. Dein nächster Angriff entlädt ihn und macht bis zu 15 % deiner Health als Schaden dazu.','Walking builds up momentum. Your next attack releases it and adds up to 15% of your Health as damage.',
    {walk:(g, b, way) => { b.n = Math.min(1,(b.n || 0)+way/420) },hit:(g, o, b) => { const n = b.n || 0; b.n = 0; if (n>.9) g.say('thump'); if (n>.2) g.harm(o,(40+.15*g.hero.max)*n,'item') }}],
  ['schuppenhaut','Schuppenhaut','Scale Skin',3100,{hp:250,ar:35},'hp ar',
    'Je länger die Welle dauert, desto härter wirst du: bis zu 50 % mehr Armor.','The longer the wave lasts, the tougher you become: up to 50% more Armor.',
    {more:(v, b) => { v.ar *= 1+.05*(b.n || 0) },wave:(g, b) => { b.n = 0 },tick:(g, b) => { const n = Math.min(10,Math.floor(g.clock/2)); if (n!==b.n) { b.n = n; g.dirty = true } }}],
  ['kugelfang','Kugelfang','Bullet Catcher',2700,{hp:150,ar:45},'ar ar',
    'Geschosse machen dir 30 % weniger Schaden.','Shots deal 30% less damage to you.',
    {hurt:(g, n, b, o, shot) => shot ? n*.7 : n}],
  ['steinmantel','Steinmantel','Stone Cloak',2900,{ar:45,hp:100},'ar ar',
    'Stehst du still, nimmst du 30 % weniger Schaden.','While you stand still you take 30% less damage.',
    {hurt:(g, n) => Math.hypot(g.hero.vx,g.hero.vy)<25 ? n*.7 : n}],
  ['ankerkette','Ankerkette','Anchor Chain',2900,{hp:350,ar:15},'hp ar',
    'Jeder fünfte Angriff hält das Ziel eine Sekunde lang fest.','Every fifth attack holds the target for one second.',
    {hit:(g, o, b) => { b.n = ((b.n || 0)+1)%5; if (!b.n && o.hp>0) g.stun(o,1) }}],
  ['turmschild','Turmschild','Tower Shield',3000,{ar:35,hp:200},'ar hp',
    'Jede Welle beginnt mit einem Schild, so groß wie 35 % deiner Health.','Every wave starts with a shield worth 35% of your Health.',
    {wave:g => g.guard(.35*g.hero.max,20)}],
  ['blutegel','Blutegel','Leech',2900,{hp:300,rg:4},'hp rg',
    'Jeder Kill heilt dich um 2 % deiner Health.','Every kill heals you for 2% of your Health.',
    {kill:g => g.heal(.02*g.hero.max,true)}],
  ['bergkristall','Bergkristall','Mountain Crystal',2900,{hp:280,ha:10},'hp ha',
    'Solange du einen Schild hast, machst du 25 % mehr Schaden.','While you have a shield you deal 25% more damage.',
    {mul:g => g.hero.guard>0 ? 1.25 : 1}],
  ['rachegeist','Rachegeist','Spirit of Revenge',3000,{hp:250,ad:20},'hp ad',
    'Nach einem Treffer machst du 4 Sekunden lang 30 % mehr Schaden.','After you are hit you deal 30% more damage for 4 seconds.',
    {mul:g => g.time-g.hero.last<4 ? 1.3 : 1}],
  ['wurzelwerk','Wurzelwerk','Rootwork',2800,{hp:300,rg:3},'hp rg',
    'Jede überstandene Welle gibt dir dauerhaft +14 Health.','Every wave you survive gives you +14 Health for good.',
    {stat:(v, b) => { v.hp += 14*(b.n || 0) },clear:(g, b) => grow(g,b)}],
  ['federkissen','Federkissen','Feather Pillow',2700,{hp:280,ar:18},'hp ar',
    'Der erste Treffer jeder Welle macht 80 % weniger Schaden.','The first hit of every wave deals 80% less damage.',
    {ready:b => !b.n,wave:(g, b) => { b.n = 0 },hurt:(g, n, b) => { if (b.n) return n; b.n = 1; return n*.2 }}],
  ['eisenlunge','Eiserne Lunge','Iron Lung',3200,{hp:450},'hp hp',
    'Kein Treffer nimmt dir mehr als ein Viertel deiner Health.','No hit takes more than a quarter of your Health.',
    {hurt:(g, n) => Math.min(n,.25*g.hero.max*(100+g.v.ar)/100)}],
  ['schneckenhaus','Schneckenhaus','Snail Shell',3000,{hp:350},'hp hp',
    'Je 100 Health über 600 bekommst du 2 Attack Damage und 4 Ability Power.','For every 100 Health above 600 you get 2 Attack Damage and 4 Ability Power.',
    {turn:v => { const n = Math.max(0,v.hp-600)/100; v.ad += 2*n; v.ap += 4*n }}],
  ['gegengewicht','Gegengewicht','Counterweight',2900,{ar:40,ad:12},'ar ad',
    '40 % deiner Armor zählen auch als Attack Damage.','40% of your Armor also counts as Attack Damage.',
    {turn:v => { v.ad += .4*v.ar }}],
  ['notanker','Notanker','Sheet Anchor',2800,{hp:280,ha:8},'hp ha',
    'Fällst du unter 30 % Health, wird alles um dich langsam und du heilst 20 %. Alle 20 Sekunden.','If you fall below 30% Health, everything around you slows down and you heal 20%. Every 20 seconds.',
    {tick:(g, b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) },low:(g, b) => { if (b.t>0) return; b.t = 20; g.pets.push({kind:'slow',x:g.hero.x,y:g.hero.y,r:190,left:4}); g.heal(.2*g.hero.max) }}]
]),

...row('extra',[
  ['windschuhe','Windschuhe','Wind Boots',1200,{ms:18},'ms',
    'Verlangsamen wirkt auf dich nur halb so stark.','Slows are only half as strong on you.',{stat:v => { v.grip = .5 }},{boot:true}],
  ['klarschuhe','Klarschuhe','Clear Boots',1200,{ms:10,ha:15},'ms',
    'Flash ist 20 % früher wieder bereit.','Flash is ready again 20% sooner.',{stat:v => { v.flash = .8 }},{boot:true}],
  ['kampfschuhe','Kampfschuhe','Battle Boots',1200,{ms:10,as:22},'ms',...none,{},{boot:true}],
  ['eisenschuhe','Eisenschuhe','Iron Boots',1200,{ms:10,ar:25},'ms',
    'Jeder Treffer macht dir 8 % weniger Schaden.','Every hit deals 8% less damage to you.',{hurt:(g, n) => n*.92},{boot:true}],
  ['funkenschuhe','Funkenschuhe','Spark Boots',1200,{ms:10,ap:30},'ms',...none,{},{boot:true}],
  ['goldzahn','Goldzahn','Gold Tooth',1500,{ls:3},'',
    'Jeder Kill gibt 15 % mehr Punkte.','Every kill gives 15% more points.',{stat:v => { v.pts *= 1.15 }}],
  ['sparschwein','Sparschwein','Piggy Bank',1800,{},'',
    'Vor jedem Shop bekommst du 15 % Zinsen auf deine gesparten Punkte, höchstens 900.','Before every shop you get 15% interest on your saved points, 900 at most.',
    {shop:(g, b) => { b.n = Math.min(900,Math.round(g.purse*.15)); g.purse += b.n }}],
  ['stammkarte','Stammkarte','Regular’s Card',1600,{},'',
    'Neu würfeln kostet die Hälfte. Eine Karte im Shop ist immer ein Viertel billiger.','Rerolling costs half. One card in the shop is always a quarter cheaper.'],
  ['stoppuhr','Stoppuhr','Stopwatch',1700,{ha:10,ms:5},'',
    'Die Tempo-Leiste leert sich 30 % langsamer.','The pace bar drains 30% slower.',{stat:v => { v.tempo = 1.3 }}],
  ['weisse-weste','Weiße Weste','Clean Slate',1600,{ap:15},'ap',
    'Jeder Kill gibt +2 Ability Power, bis +120. Wirst du getroffen, ist die Hälfte davon weg.','Every kill gives +2 Ability Power, up to +120. If you are hit, half of it is gone.',
    {stat:(v, b) => { v.ap += 2*(b.n || 0) },kill:(g, o, b) => grow(g,b,1,60),wounded:(g, b) => grow(g,b,-Math.ceil((b.n || 0)/2))}],
  ['jagdguertel','Jagdgürtel','Hunting Belt',1700,{hp:150},'hp',
    'Jeder besiegte Elite-Gegner gibt dir dauerhaft +25 Health.','Every defeated elite enemy gives you +25 Health for good.',
    {stat:(v, b) => { v.hp += 25*(b.n || 0) },kill:(g, o, b) => { if (o.elite) grow(g,b) }}],
  ['thermoskanne','Thermoskanne','Thermos',1500,{rg:2},'rg',
    'Nach jeder Welle heilst du 10 % deiner Health.','After every wave you heal 10% of your Health.',{clear:g => g.heal(.1*g.hero.max)}],
  ['tauschmuenze','Tauschmünze','Trade Coin',1400,{},'',
    'Einmal pro Shop darfst du ein Item gegen ein zufälliges gleich teures tauschen.','Once per shop you may swap an item for a random one of the same price.'],
  ['lupe','Lupe','Magnifier',1700,{cr:8},'cr',
    'Elite-Gegner lassen einen Kern mehr fallen.','Elite enemies drop one more core.',{kill:(g, o) => { if (o.elite && !o.helper) g.core(1,o.x+16,o.y-20) }}],
  ['kernmagnet','Kernmagnet','Core Magnet',1800,{ha:5},'ha',
    'Jeder Boss lässt 8 Kerne mehr fallen.','Every boss drops 8 more cores.',{kill:(g, o) => { if (o.boss) g.core(8*(o.kind.worth ?? 1),o.x+18,o.y-26) }}],
  ['wuerfelbecher','Würfelbecher','Dice Cup',1500,{},'',
    'In jedem Shop würfelst du zweimal umsonst neu.','You reroll twice for free in every shop.'],
  ['gluecksklee','Glücksklee','Lucky Clover',1600,{cr:8},'cr',
    'Jeder zwanzigste Kill gibt fünfmal so viele Punkte.','Every twentieth kill gives five times the points.',
    {kill:(g, o, b) => { b.n = ((b.n || 0)+1)%20; if (!b.n) g.gain(40*o.units*4*g.tempo(),o.x,o.y-18) }}],
  ['kompass','Kompass','Compass',1500,{ms:6},'ms',
    'Auf der Karte darfst du auch in Räume gehen, zu denen kein Weg führt, wenn sie direkt daneben liegen.','On the map you may also enter rooms right beside you that no path leads to.'],
  ['siebenmeiler','Siebenmeilenstiefel','Seven-League Boots',1400,{ms:14},'ms',
    'Dein Flash reicht 50 % weiter.','Your Flash reaches 50% further.',{stat:v => { v.leap = 1.5 }},{boot:true}],
  ['notizbuch','Notizbuch','Notebook',1800,{ha:6},'ha',
    'Jede Kombo, die gerade wirkt, macht dich 4 % stärker.','Every combo at work makes you 4% stronger.',{more:(v, b, g) => { v.dmg *= 1+.04*g.pairs.length }}],
  ['feuerzeug','Feuerzeug','Lighter',1600,{ad:8,ap:12},'',
    'Jeder dritte Angriff setzt das Ziel in Brand: 3 Sekunden lang je 2 % Health.','Every third attack sets the target on fire: 2% Health per second for 3 seconds.',
    {hit:(g, o, b) => { b.n = ((b.n || 0)+1)%3; if (!b.n) g.burn(o,.02,3) }}],
  ['werkzeugtasche','Werkzeugtasche','Tool Bag',1700,{hp:100},'hp',
    'Verbessern kostet ein Viertel weniger Kerne.','Upgrades cost a quarter fewer cores.'],
  ['startglocke','Startglocke','Opening Bell',1700,{as:10},'as',
    'In den ersten 8 Sekunden jeder Welle machst du 30 % mehr Schaden.','In the first 8 seconds of every wave you deal 30% more damage.',{mul:g => g.clock<8 ? 1.3 : 1}],
  ['schatzkarte','Schatzkarte','Treasure Map',1600,{ms:5},'ms',
    'In jeder Welle liegt ein Kern herum. Sammle ihn ein, bevor er verschwindet.','One core lies around in every wave. Collect it before it vanishes.',gems(1)],
  ['schneekugel','Schneekugel','Snow Globe',1800,{ap:15},'ap',
    'Jede besondere Welle macht dich dauerhaft 3 % stärker, bis zu 45 %.','Every special wave makes you 3% stronger for good, up to 45%.',
    {more:(v, b) => { v.dmg *= 1+.03*(b.n || 0) },clear:(g, b) => { if (g.twist) grow(g,b,1,15) }}]
]),

...row('koennen',[
  ['duesenrucksack','Düsenrucksack','Jetpack',2600,{ap:30,hp:150},'ap hp',
    'Sprung nach vorn, dabei fliegen 5 Raketen los.','A leap forward that sends off 5 rockets.',
    {use:(g, b, pos, a) => {
      g.hero.dash = {a,speed:820,left:.24}
      g.hero.safe = Math.max(g.hero.safe,.26)
      g.goal = null
      for (let i = -2; i<=2; i++) g.shoot(a+i*.15,{n:30+.35*g.v.ad+.5*g.v.ap,key:b.key,single:true,speed:760,r:7,c:'#ffb36b'})
    }},{key:'we',cd:9,sound:'flash'}],
  ['stille-sekunde','Stille Sekunde','Silent Second',2800,{ap:35,ar:20},'ap ar',
    'Zwei Sekunden unverwundbar. Solange kannst du nichts tun.','Untouchable for two seconds. You can do nothing during that time.',
    {use:g => { g.hero.gone = 2; g.hero.dash = g.hero.pull = null; g.spark(g.hero.x,g.hero.y,'#ffdc94',50,.6) }},{key:'we',cd:35,sound:'freeze'}],
  ['eisatem','Eisatem','Ice Breath',2600,{ap:40},'ap ha',
    'Eiskegel. Wer in der Mitte steht, friert 1,5 Sekunden fest.','A cone of ice. Whoever stands in its middle is frozen for 1.5 seconds.',
    {use:(g, b, pos, a) => {
      g.fx.push({kind:'strike',shape:'cone',x:g.hero.x,y:g.hero.y,a,r:270,wide:.55,c:'#9deeff',end:.35,left:.35})
      for (const o of g.near(g.hero,270)) {
        const off = Math.abs(wrap(angle(g.hero,o)-a)), side = o.r/Math.max(30,dist(g.hero,o))
        if (off>.55+side) continue
        g.spell(o,50+.4*g.v.ad+.8*g.v.ap,b.key)
        off<.2+side ? g.stun(o,1.5) : g.chill(o,.4,2)
      }
    }},{key:'we',cd:12,sound:'freeze'}],
  ['prallschild','Prallschild','Bounce Shield',2500,{hp:250},'hp ar',
    'Schild, so groß wie 25 % deiner Health. Am Ende stößt er alle Gegner weg.','A shield worth 25% of your Health. At its end it pushes all enemies away.',
    {use:(g, b) => {
      g.guard(.25*g.hero.max,4)
      g.pets.push({kind:'bubble',left:4,x:0,y:0,end:() => {
        g.spark(g.hero.x,g.hero.y,'#bfe9ff',170,.4)
        g.say('thump')
        for (const o of g.near(g.hero,170)) {
          g.spell(o,40+.05*g.hero.max+.5*g.v.ap,b.key)
          if (!o.boss && !o.still && o.hp>0) { g.stun(o,.35); o.dash = {...ahead(o,angle(g.hero,o),150),speed:620,left:.3} }
        }
      }})
    }},{key:'we',cd:14,sound:'block'}],
  ['kettenblitz','Kettenblitz','Chain Lightning',2600,{ad:15,ap:25},'ad ap',
    'Blitz auf ein Ziel. Er springt auf 3 weitere und heilt dich.','Lightning on one target. It jumps to 3 more and heals you.',
    {use:(g, b, pos) => {
      const first = g.near(pos,150).find(o => dist(o,g.hero)<430) ?? g.near(g.hero,400)[0]
      if (!first) return false
      g.heal(.15*g.chain(g.hero,60+.8*g.v.ad+.8*g.v.ap,4,230,b.key,.9,first))
    }},{key:'we',cd:10,sound:'zap'}],
  ['rueckspultaste','Rückspultaste','Rewind Button',2700,{ha:15,hp:100},'ha hp',
    'Spult dich 3 Sekunden zurück: gleicher Ort und gleiche Health wie damals.','Rewinds you by 3 seconds: the same place and the same Health as then.',
    {use:g => {
      const h = g.hero, p = h.trail[0]
      if (!p) return false
      g.fx.push({kind:'streak',x:h.x,y:h.y,tx:p.x,ty:p.y,c:'#d9b8ff',end:.4,left:.4})
      Object.assign(h,g.free(p.x,p.y,h.r),{hp:Math.min(h.max,Math.max(h.hp,p.hp)),safe:.3,trail:[],dash:null,pull:null})
      g.goal = null
      g.spark(h.x,h.y,'#d9b8ff',60,.4)
    }},{key:'we',cd:20,sound:'rewind'}],
  ['doppelgaenger','Doppelgänger','Doppelganger',2400,{ms:6,ad:12},'ms ad',
    'Lässt ein Abbild stehen. Drei Sekunden lang greifen alle das Abbild an.','Leaves an image behind. For three seconds everyone attacks the image.',
    {use:g => { g.pets.push({kind:'double',x:g.hero.x,y:g.hero.y,left:3}); g.spark(g.hero.x,g.hero.y,'#eafffb',44,.4) }},{key:'we',cd:16,sound:'skill'}],
  ['zeitlupe','Zeitlupe','Slow Motion',2700,{ap:30,ha:5},'ap ha',
    'Kreis, in dem Gegner und Geschosse 4 Sekunden lang nur halb so schnell sind.','A circle in which enemies and shots are only half as fast for 4 seconds.',
    {use:(g, b, pos, a) => { g.pets.push({kind:'slow',...ahead(g.hero,a,Math.min(330,dist(g.hero,pos))),r:150,left:4}) }},{key:'we',cd:16,sound:'freeze'}],
  ['klingensprung','Klingensprung','Blade Dance',2800,{ad:30},'ad as',
    'Du springst 5-mal zwischen Gegnern hin und her und bist dabei unverwundbar.','You leap 5 times between enemies and cannot be hurt.',
    {use:(g, b) => {
      if (!g.near(g.hero,340).length) return false
      let last, wait = 0
      g.pets.push({kind:'dance',x:0,y:0,left:.72,tick:(g, p, dt) => {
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
    'Eine Mauer, die 4 Sekunden lang alle Geschosse schluckt.','A wall that swallows all shots for 4 seconds.',
    {use:(g, b, pos, a) => { const p = ahead(g.hero,a,62), q = ahead(p,a+Math.PI/2,125), r = ahead(p,a-Math.PI/2,125); g.pets.push({kind:'wall',x:q.x,y:q.y,tx:r.x,ty:r.y,left:4}) }},{key:'we',cd:15,sound:'block'}],
  ['fallenkiste','Fallenkiste','Trap Box',2400,{ap:20,ad:10},'ap ad',
    'Legt eine Falle. Wer hineintritt, hängt 2 Sekunden fest.','Places a trap. Whoever steps into it is stuck for 2 seconds.',
    {use:(g, b, pos, a) => {
      g.pets.push({kind:'trap',...g.free(...Object.values(ahead(g.hero,a,Math.min(170,dist(g.hero,pos))))),left:20,tick:(g, p) => {
        const o = p.left<19.6 && g.foes.find(o => g.ready(o) && !o.fly && dist(o,p)<o.r+20)
        if (!o) return
        p.left = 0
        g.spark(p.x,p.y,'#ffdc94',44,.35)
        g.spell(o,70+.7*g.v.ad+.9*g.v.ap,b.key)
        if (o.hp>0) g.stun(o,2)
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
        g.blast(x,y,60,45+.3*g.v.ad+.45*g.v.ap,b.key,'#cf9bff')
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
          if (now) g.spell(o,25+.025*g.hero.max+.3*g.v.ap,b.key)
        }
      }})
    }},{key:'r',cd:50,sound:'ult'}],
  ['titanenform','Titanenform','Titan Form',3600,{hp:350},'hp hp',
    'Acht Sekunden riesig: doppelte Health, Angriffe treffen im Umkreis. Solange kein Flash.','Gigantic for eight seconds: twice the Health, attacks hit an area. No Flash during that time.',
    {use:g => { g.pets.push({kind:'titan',x:0,y:0,left:8}); g.dirty = true; g.spark(g.hero.x,g.hero.y,'#ffdc94',130,.5) },
      hit:(g, o, b, n, at) => { if (g.pets.some(p => p.kind==='titan')) { g.spark(at.x,at.y,'#ffdc94',105,.25); for (const x of g.near(at,105,o)) g.harm(x,n*.7,'item') } }},{key:'r',cd:60,sound:'ult'}],
  ['horizontstrahl','Horizontstrahl','Horizon Beam',3600,{ad:20,ap:30},'ad ap',
    'Ein Strahl quer über das ganze Feld.','A beam across the whole field.',
    {use:(g, b, pos, a) => {
      const p = {x:g.hero.x,y:g.hero.y}, q = ahead(p,a,1600)
      g.fx.push({kind:'aim',x:p.x,y:p.y,tx:q.x,ty:q.y,c:'#ffdc94',end:.4,left:.4})
      g.plans.push({left:.4,run:() => {
        g.fx.push({kind:'strike',shape:'line',x:p.x,y:p.y,tx:q.x,ty:q.y,r:46,c:'#ffdc94',end:.45,left:.45})
        g.say('laser')
        for (const o of g.foes) if (g.ready(o) && near(p,q,o,46+o.r)) g.spell(o,180+1.8*g.v.ad+1.8*g.v.ap,b.key)
      }})
    }},{key:'r',cd:40,sound:'ult'}],
  ['hakenwurf','Hakenwurf','Hook Throw',2500,{hp:200,ad:12},'hp ad',
    'Ein Haken zieht den ersten Gegner zu dir und hält ihn eine Sekunde fest.','A hook pulls the first enemy to you and holds it for one second.',
    {use:(g, b, pos, a) => g.shoot(a,{n:60+.8*g.v.ad+.6*g.v.ap,key:b.key,single:true,speed:900,left:.5,r:11,c:'#ffdc94',touch:o => {
      if (o.boss || o.still || o.hp<=0) return
      g.stun(o,1)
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
        g.pets.push({kind:'mist',c:'#ff9a5c',x:g.hero.x,y:g.hero.y,r:34,left:2.6,lift:p.lift,tick:(g, q, dt) => { if ((rest -= dt)>0) return; rest = .5; for (const o of g.near(q,q.r)) if (again(o,'singed',g.time,.3)) g.spell(o,16+.14*g.v.ad+.22*g.v.ap,b.key) }})
      }})
    }},{key:'we',cd:14,sound:'skill'}],
  ['heilkreis','Heilkreis','Healing Circle',2600,{hp:250,rg:3},'hp rg',
    'Ein Kreis, in dem du 5 Sekunden lang je 5 % deiner Health heilst.','A circle in which you heal 5% of your Health per second for 5 seconds.',
    {use:g => { g.pets.push({kind:'mist',c:'#5af4e1',x:g.hero.x,y:g.hero.y,r:84,left:5,tick:(g, p, dt) => { if (dist(p,g.hero)<p.r) g.heal(.05*g.hero.max*dt,true) }}) }},{key:'we',cd:22,sound:'block'}],
  ['geschuetz','Geschütz','Sentry',2600,{ad:18,as:10},'ad as',
    'Stellt ein Geschütz auf, das 8 Sekunden lang für dich schießt.','Sets up a sentry that shoots for you for 8 seconds.',
    {use:g => {
      let wait = .3
      g.pets.push({kind:'gun',x:g.hero.x,y:g.hero.y,left:8,tick:(g, p, dt) => {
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
    {use:(g, b) => { g.blast(g.hero.x,g.hero.y,190,55+.5*g.v.ad+.9*g.v.ap,b.key,'#bfe9ff'); for (const o of g.near(g.hero,190)) if (!o.boss && !o.still) { g.stun(o,.3); o.dash = {...ahead(o,angle(g.hero,o),130),speed:620,left:.25} } }},{key:'we',cd:10,sound:'thump'}],
  ['tarnkappe','Tarnkappe','Hood of Hiding',2700,{ms:8,cr:12},'ms cr',
    'Drei Sekunden lang findet dich niemand. Dein nächster Angriff trifft kritisch.','For three seconds nobody can find you. Your next attack crits.',
    {use:g => { g.pets = g.pets.filter(p => p.kind!=='double'); g.pets.push({kind:'double',hide:true,x:g.hero.x,y:g.hero.y,left:3}); g.hero.sure = true; g.spark(g.hero.x,g.hero.y,'#b9a4ff',50,.5) }},{key:'we',cd:20,sound:'flash'}],
  ['klingenwirbel','Klingenwirbel','Blade Storm',3600,{ad:40},'ad ad',
    'Sechs Sekunden lang wirbeln Klingen um dich und zerschneiden alles.','For six seconds blades whirl around you and cut everything.',
    {use:(g, b) => {
      let wait = 0
      g.pets.push({kind:'storm',x:0,y:0,r:135,left:6,tick:(g, p, dt) => {
        p.x = g.hero.x; p.y = g.hero.y
        if ((wait -= dt)>0) return
        wait = .25
        for (const o of g.near(g.hero,p.r)) g.spell(o,18+.38*g.v.ad+.2*g.v.ap,b.key)
      }})
    }},{key:'r',cd:45,sound:'ult'}],
  ['zeitstopp','Zeitstopp','Time Stop',3600,{ha:20,ap:20},'ha ap',
    'Drei Sekunden lang bleibt alles stehen, nur du nicht.','For three seconds everything stands still except you.',
    {use:g => { g.pets.push({kind:'stop',x:0,y:0,left:3}); g.spark(g.hero.x,g.hero.y,'#d9b8ff',420,.6) }},{key:'r',cd:65,sound:'freeze'}],
  ['enterhaken','Enterhaken','Grappling Hook',2500,{ad:15,hp:150},'ad hp',
    'Du ziehst dich blitzschnell zum Ziel und bekommst einen Schild.','You pull yourself to the target in a flash and get a shield.',
    {use:(g, b, pos, a) => { const d = Math.min(290,Math.hypot(pos.x-g.hero.x,pos.y-g.hero.y)); g.hero.dash = {a,speed:980,left:d/980}; g.hero.safe = Math.max(g.hero.safe,.35); g.goal = null; g.guard(.1*g.hero.max,3) }},{key:'we',cd:8,sound:'skill'}],
  ['verwandlungsstab','Verwandlungsstab','Wand of Change',2600,{ap:35,ha:5},'ap ha',
    'Macht den nächsten Gegner 2 Sekunden lang wehrlos. 4 Sekunden lang nimmt er 40 % mehr Schaden.','Leaves the closest enemy helpless for 2 seconds. For 4 seconds it takes 40% more damage.',
    {use:(g, b, pos) => { const o = g.near(pos,170)[0] ?? g.near(g.hero,420)[0]; if (!o) return false; g.stun(o,2); o.frail = g.time+4; g.spark(o.x,o.y,'#ff9ae1',60,.4,'burst') },mul:(g, o) => o.frail>g.time ? 1.4 : 1},{key:'we',cd:11,sound:'skill'}],
  ['meteor','Meteor','Meteor',3600,{ap:50},'ap ap',
    'Nach einer Sekunde schlägt ein riesiger Brocken ein und lässt alles brennen.','After one second a giant chunk crashes down and sets everything on fire.',
    {use:(g, b, pos) => { const o = g.near(pos,150)[0] ?? pos; g.pets.push({kind:'mist',c:'#ff9a5c',...g.point(o.x,o.y),r:165,left:1,end:(g, p) => { g.say('boom'); g.fx.push({kind:'star',x:p.x,y:p.y,r:120,c:'#ff9a5c',end:.35,left:.35}); g.blast(p.x,p.y,170,260+2.6*g.v.ap+1.8*g.v.ad,b.key,'#ff9a5c'); for (const x of g.near(p,170)) g.burn(x,.03,4) }}) }},{key:'r',cd:38,sound:'ult'}]
]),

// You do not buy these. After every 20th wave you choose one of three.
...row('prisma',[
  ['turmhoch','Turmhoch','Towering',4500,{hp:600},'',
    '35 % mehr Health, aber 30 % größer. Deine Angriffe schlagen Wellen rund um das Ziel.','35% more Health, but 30% bigger. Your attacks send waves around the target.',
    {more:v => { v.hp *= 1.35; v.size *= 1.3 },hit:(g, o, b, n, at) => { g.spark(at.x,at.y,'#ffd68a',98,.25); for (const x of g.near(at,98,o)) g.harm(x,n*.4+.01*g.hero.max,'item') }}],
  ['winzling','Winzling','Tiny One',4500,{as:30,ms:12},'',
    'Du bist 35 % kleiner und schwerer zu treffen. 25 % mehr Schaden gegen alles, was größer ist als du.','You are 35% smaller and harder to hit. 25% more damage to everything bigger than you.',
    {stat:v => { v.size *= .65 },mul:(g, o) => o.r>g.hero.r ? 1.25 : 1}],
  ['krone-ohne-kratzer','Krone ohne Kratzer','Unscratched Crown',4500,{},'',
    'Alle Werte +20 %. Jede Welle ohne Treffer legt 2 % drauf.','All values +20%. Every wave without a hit adds 2%.',
    {more:(v, b) => { const k = 1.2+.02*(b.n || 0); for (const x of ['hp','ar','rg','ad','as','cr','ls','ap','ha','ms']) v[x] *= k },clear:(g, b) => { if (g.clean) grow(g,b) }}],
  ['allesfresser','Allesfresser','Omnivore',4500,{ad:30,ap:40,hp:250},'',
    'Jeder besiegte Elite-Gegner und Boss macht dich dauerhaft größer und 1 % stärker.','Every defeated elite enemy and boss makes you bigger and 1% stronger for good.',
    {more:(v, b) => { v.dmg *= 1+.01*(b.n || 0); v.size *= 1+Math.min(.45,.004*(b.n || 0)) },kill:(g, o, b) => { if (o.elite || o.boss) grow(g,b) }}],
  ['vier-seelen','Vier Seelen','Four Souls',4500,{},'',
    'Du bekommst sofort eine Seele und nach jedem Boss eine neue: Feuer (Kills explodieren), Wind (Tempo), Fels (Schild), Wasser (Heilung).','You get a soul at once and a new one after every boss: fire (kills explode), wind (speed), rock (shield), water (healing).',
    {get:(g, b) => { b.souls = [g.pick(['fire','wind','rock','water'])] },
      stat:(v, b) => { if (b.souls.includes('wind')) { v.as += 30; v.ms += 15 } },
      kill:(g, o, b) => {
        const rest = ['fire','wind','rock','water'].filter(x => !b.souls.includes(x))
        if (o.boss && rest.length) { b.souls.push(g.pick(rest)); g.dirty = true }
        if (b.souls.includes('fire') && !o.boss) g.blast(o.x,o.y,86,o.max*.35,'item','#ff9a5c')
      },
      tick:(g, b, dt) => {
        if (b.souls.includes('water')) g.heal(.012*g.hero.max*dt,true)
        if (b.souls.includes('rock') && every(b,dt,8)) g.guard(.14*g.hero.max,7)
      }}],
  ['sichelschnitt','Sichelschnitt','Scythe Cut',4500,{as:40,ad:20},'',
    'Jeder Angriff nimmt dem Gegner 1 % seiner vollen Health, jeder weitere 0,2 % mehr. Bei Bossen ein Viertel davon.','Every attack takes 1% of the enemy’s full Health, every further one 0.2% more. A quarter of that against bosses.',
    {hit:(g, o) => { o.cut = (o.cut || 0)+1; g.harm(o,o.max*(o.boss ? .25*Math.min(.03,.01+.002*(o.cut-1)) : .01+.002*(o.cut-1)),'item') }}],
  ['gewitterkrone','Gewitterkrone','Storm Crown',4500,{hp:300,ar:20,ha:15},'',
    'Alle 10 Sekunden schlägt ein Blitz genau bei dir ein: großer Schaden rundum und ein Schild für dich.','Every 10 seconds lightning strikes right where you stand: heavy damage all around and a shield for you.',
    {tick:(g, b, dt) => {
      if (g.wait || !every(b,dt,10)) return
      const h = g.hero
      g.fx.push({kind:'strike',shape:'bolt',x:h.x,y:h.y,tx:h.x,ty:h.y,r:190,c:'#fff3a8',end:.4,left:.4})
      g.say('zap')
      g.guard(.15*h.max,6)
      g.blast(h.x,h.y,190,100+.12*h.max+1.2*g.v.ad+1.2*g.v.ap,'item','#fff3a8')
    }}],
  ['zeitzuender','Zeitzünder','Time Fuse',4500,{ap:70,ha:15},'',
    'Speichert ein Viertel deines Schadens im Gegner. Drei Sekunden später explodiert er.','Stores a quarter of your damage in the enemy. Three seconds later it explodes.',
    {after:(g, o, b, kind, n) => {
      if (kind==='item') return
      if (o.fuse) { o.fuse += n*.25; return }
      o.fuse = n*.25
      g.plans.push({left:3,run:() => { const k = o.fuse; o.fuse = 0; g.say('kill'); g.blast(o.x,o.y,84,k,'item','#ff9a5c') }})
    }}],
  ['kaefernest','Käfernest','Beetle Nest',4500,{ap:45,as:25},'',
    'Deine Treffer rufen kleine Käfer, die 4 Sekunden lang für dich kämpfen.','Your hits call little beetles that fight for you for 4 seconds.',
    {hit:(g, o) => { if (g.chance(.3)) g.bug(o.x,o.y) },skill:(g, o) => { if (g.chance(.5)) g.bug(o.x,o.y) }}],
  ['kreisklingen','Kreisklingen','Orbit Blades',4500,{ad:30,ap:50},'',
    'Drei Klingen kreisen ständig um dich und treffen alles, was sie berühren.','Three blades circle you all the time and hit everything they touch.',
    {tick:(g, b, dt) => {
      b.a = ((b.a || 0)+dt*2.9)%TAU
      b.r = 78+g.hero.r
      for (const o of g.near(g.hero,b.r+16)) for (let i = 0; i<3; i++) if (dist(ahead(g.hero,b.a+i*TAU/3,b.r),o)<o.r+13 && again(o,'cutAt',g.time,.3)) g.harm(o,25+.35*g.v.ad+.4*g.v.ap,'item')
    }}],
  ['sternenspeer','Sternenspeer','Star Spear',4500,{ad:45,as:25},'',
    '25 % mehr Attack Range. Bis zu 40 % mehr Schaden, je weiter weg das Ziel ist.','25% more Attack Range. Up to 40% more damage the further away the target is.',
    {stat:v => { v.range *= 1.25 },mul:(g, o, b, kind) => kind==='item' ? 1 : 1+.4*clamp(dist(g.hero,o)/380,0,1)}],
  ['zockerhand','Zockerhand','Gambler’s Hand',4500,{as:35,ha:20,ad:20,ap:30},'',
    'Treffer legen Punkte in einen Topf. Kommst du ohne Treffer durch die Welle, gehört er dir. Sonst ist die Hälfte weg.','Your hits put points into a pot. Get through the wave without being hit and it is yours. Otherwise half of it is gone.',
    {hit:(g, o, b) => { b.n = (b.n || 0)+1+g.wave*.08 },skill:(g, o, b) => { b.n = (b.n || 0)+2+g.wave*.12 },
      clear:(g, b) => { if (!g.clean) b.n /= 2; else if (b.n>=1) { g.gain(b.n,g.hero.x,g.hero.y-20); b.n = 0 } }}],
  ['wundertuete','Wundertüte','Grab Bag',4500,{},'',
    'Völlig zufällige Werte. In jedem Shop darfst du sie einmal neu würfeln, und jedes Mal werden sie besser.','Completely random values. You may reroll them once in every shop, and they get better every time.',
    {get:(g, b) => { b.n = 0; b.s = luck(g,0) },again:(g, b) => { b.n++; b.s = luck(g,b.n) }}],
  ['phasenklinge','Phasenklinge','Phase Blade',4500,{ad:35,as:30,ms:6},'',
    'Jeder Angriff holt den Flash 0,3 Sekunden früher zurück. Nach einem Flash trifft dein nächster Angriff immer kritisch.','Every attack brings Flash back 0.3 seconds sooner. After a Flash your next attack always crits.',
    {hit:g => { g.hero.cd.d -= .3 },flash:g => { g.hero.sure = true }}],
  ['glaskanone','Glaskanone','Glass Cannon',4500,{ad:30,ap:45},'',
    'Dein Schaden verdoppelt sich. Deine Health halbiert sich.','Your damage doubles. Your Health is halved.',
    {more:v => { v.dmg *= 2; v.hp *= .5 }}],
  ['porzellanhaut','Porzellanhaut','Porcelain Skin',4500,{hp:250,ap:60},'',
    'Alle 8 Sekunden macht der nächste Treffer 90 % weniger Schaden.','Every 8 seconds the next hit deals 90% less damage.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) },hurt:(g, n, b) => { if (b.t>0) return n; b.t = 8; return n*.1 }}],
  ['drachenherz','Drachenherz','Dragon Heart',4500,{hp:350,ad:25},'',
    'Alle 5 Sekunden speit dein nächster Angriff Feuer über alles vor dir.','Every 5 seconds your next attack breathes fire over everything ahead.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) },hit:(g, o, b, n, at) => {
      if (b.t>0) return
      b.t = 5
      const a = angle(g.hero,at)
      g.fx.push({kind:'strike',shape:'cone',x:g.hero.x,y:g.hero.y,a,r:300,wide:.5,c:'#ff9a5c',end:.35,left:.35})
      for (const x of g.near(g.hero,300)) if (Math.abs(wrap(angle(g.hero,x)-a))<.5+x.r/Math.max(30,dist(g.hero,x))) { g.harm(x,60+.9*g.v.ad+.07*g.hero.max,'item'); g.burn(x,.03,3) }
    }}],
  ['spiegelkoenig','Spiegelkönig','Mirror King',4500,{ad:25,ap:35},'',
    'Ein Ebenbild folgt dir und schießt bei jedem Angriff mit (40 % Schaden).','A likeness follows you and shoots with every attack (40% damage).',
    {tick:(g, b, dt) => {
      let p = g.pets.find(p => p.kind==='mirror')
      if (!p) g.pets.push(p = {kind:'mirror',x:g.hero.x-40,y:g.hero.y,left:9,stays:true})
      p.left = 9
      const to = ahead(g.hero,(g.hero.look ?? 0)+2.5,46), k = Math.min(1,dt*6)
      p.x += (to.x-p.x)*k; p.y += (to.y-p.y)*k
    },shot:(g, o) => { const p = g.pets.find(p => p.kind==='mirror'); if (p) g.bolt(o,{x:p.x,y:p.y,part:.4,first:false,r:3,c:'#d9b8ff'}) }}],
  ['zeitmaschine','Zeitmaschine','Time Machine',4500,{ha:30,ap:40},'',
    'Jede vierte Fähigkeit ist sofort wieder bereit.','Every fourth ability is ready again at once.',
    {cast:(g, b, key) => { b.n = ((b.n || 0)+1)%4; if (!b.n && ['q','r',...g.tools()].includes(key)) g.hero.cd[key] = .15 }}],
  ['nachthimmel','Nachthimmel','Night Sky',4500,{ap:80},'',
    'Alle 1,5 Sekunden fällt ein Stern auf einen Gegner.','Every 1.5 seconds a star falls on an enemy.',
    {tick:(g, b, dt) => {
      if (g.wait || !every(b,dt,1.5)) return
      const o = g.pick(g.foes.filter(g.ready))
      if (!o) return
      g.fx.push({kind:'star',x:o.x,y:o.y,r:62,c:'#cf9bff',end:.3,left:.3})
      g.blast(o.x,o.y,64,35+.5*g.v.ap+.3*g.v.ad,'item','#cf9bff')
    }}],
  ['blutkelch','Blutkelch','Blood Chalice',4500,{ls:8,hp:250,ad:20},'',
    'Jede Heilung verletzt den nächsten Gegner anderthalbmal so stark.','All healing hurts the closest enemy one and a half times as much.',
    {healed:(g, b, n) => { b.n = (b.n || 0)+n*1.5 },tick:(g, b, dt) => { if (!every(b,dt,.5) || !(b.n>1)) return; const o = g.near(g.hero,420)[0]; if (!o) return; g.fx.push({kind:'link',x:g.hero.x,y:g.hero.y,tx:o.x,ty:o.y,c:'#ff8fa8',end:.25,left:.25}); g.harm(o,b.n,'item'); b.n = 0 }}],
  ['goldene-hand','Goldene Hand','Golden Hand',4500,{ad:25,ap:30},'',
    'Je 1000 gesparte Punkte machst du 5 % mehr Schaden, bis zu 40 %.','For every 1000 saved points you deal 5% more damage, up to 40%.',
    {mul:g => 1+Math.min(.4,g.purse*.00005)}],
  ['kernreaktor','Kernreaktor','Core Reactor',4500,{ad:20,ap:45},'',
    'Jeder Kern, den du aufhebst, macht dich 1 % stärker, bis zu 40 %.','Every core you keep makes you 1% stronger, up to 40%.',
    {mul:g => 1+Math.min(.4,g.cores*.01)}],
  ['weltenkette','Weltenkette','World Chain',4500,{hp:300,ap:35},'',
    'Dein Schaden trifft zu einem Viertel auch alle Gegner daneben.','A quarter of your damage also hits all enemies next to the target.',
    {after:(g, o, b, kind, n) => { if (b.busy) return; b.busy = true; for (const x of g.near(o,130,o).slice(0,5)) g.harm(x,n*.25/g.v.dmg,'item'); b.busy = false }}],
  ['kriegstrommel','Kriegstrommel','War Drum',4500,{as:35,hp:200},'',
    'Jeder achte Angriff schickt eine Welle über das ganze Feld.','Every eighth attack sends a wave across the whole field.',
    {hit:(g, o, b) => { b.n = ((b.n || 0)+1)%8; if (b.n) return; g.say('drum'); g.spark(g.hero.x,g.hero.y,'#ffd68a',620,.5); for (const x of g.near(g.hero,1400)) g.harm(x,30+.6*g.v.ad+.4*g.v.ap+.03*g.hero.max,'item') }}],
  ['federleicht','Federleicht','Featherlight',4500,{ms:18,as:20},'',
    'Je 1 % mehr Move Speed machst du auch 1 % mehr Schaden.','For every 1% more Move Speed you also deal 1% more damage.',
    {turn:v => { v.dmg *= 1+Math.max(0,v.ms)*.01 }}],
  ['eiszeit','Eiszeit','Ice Age',4500,{ap:55,ar:20},'',
    'Alle Gegner sind immer ein Viertel langsamer. Kills zerspringen in Eis.','All enemies are always a quarter slower. Kills burst into ice.',
    {tick:(g, b, dt) => { if (every(b,dt,.4)) for (const o of g.foes) if (!(o.slowLeft>.3)) g.chill(o,.25,.6) },kill:(g, o) => { if (!o.boss) for (const x of g.near(o,95,o)) { g.harm(x,15+.35*g.v.ap,'item'); g.chill(x,.4,1.5) } }}],
  ['phoenixfeder','Phönixfeder','Phoenix Feather',4500,{hp:300,ap:35},'',
    'Stirbst du, stehst du einmal pro Shop in Flammen wieder auf.','If you fall, you rise again in flames, once per shop.',
    {shop:(g, b) => { b.n = 0 },save:(g, b) => { if (b.n) return; b.n = 1; g.hero.hp = g.hero.max*.8; g.hero.safe = 2; g.say('rise'); g.blast(g.hero.x,g.hero.y,260,300+3*g.v.ad+3*g.v.ap,'item','#ff9a5c'); return true }}],
  ['alchemistenkoffer','Alchemistenkoffer','Alchemist’s Case',4500,{},'',
    'Kraft-, Lebens- und Temposaft wirken bei dir immer.','Power, life and haste juice always work on you.',
    {stat:v => { v.ha += 20; v.ms += 8 },more:v => { v.dmg *= 1.15; v.hp *= 1.25 }}],
  ['sammlerkrone','Sammlerkrone','Collector’s Crown',4500,{hp:200},'',
    'Jede Kombo, die gerade wirkt, hebt deinen Schaden und deine Health um 8 %.','Every combo at work raises your damage and your Health by 8%.',
    {more:(v, b, g) => { v.dmg *= 1+.08*g.pairs.length; v.hp *= 1+.08*g.pairs.length }}],
  ['dauerfeuer','Dauerfeuer','Nonstop Fire',4500,{as:40,ad:15},'',
    'Du kannst im Laufen angreifen. Dein Ziel bleibt dabei gewählt.','You can attack while walking. Your target stays chosen.',{stat:v => { v.run = 1 }}],
  ['chaoswuerfel','Chaoswürfel','Chaos Die',4500,{ad:20,ap:30},'',
    'Jede Welle würfelt einen von sechs starken Boni für dich aus.','Every wave rolls one of six strong bonuses for you.',
    {wave:(g, b) => { b.n = Math.floor(g.random()*6); g.dirty = true; g.word(g.hero.x,g.hero.y-60,['⚀','⚁','⚂','⚃','⚄','⚅'][b.n],'#ffdc94',30,1.6) },
      stat:(v, b) => { if (b.n===0) v.as += 60; if (b.n===1) v.ha += 60; if (b.n===2) v.ar += 60; if (b.n===3) v.cr += 40 },more:(v, b) => { if (b.n===4) v.dmg *= 1.35; if (b.n===5) v.hp *= 1.5 }}],
  ['gluecksrad','Glücksrad','Wheel of Fortune',4500,{cr:20,ls:4,ad:20},'',
    'Jeder Kill hat 4 % Chance auf einen Kern und 6 % Chance auf 10 % Health.','Every kill has a 4% chance of a core and a 6% chance of 10% Health.',
    {kill:(g, o) => { if (g.chance(.04)) g.core(1,o.x,o.y-18,true); if (g.chance(.06)) g.heal(.1*g.hero.max) }}],
  ['uhrwerkherz','Uhrwerkherz','Clockwork Heart',4500,{hp:250,ha:20,ad:20},'',
    'Alle 7 Sekunden fliegen 12 Zahnräder auf die Gegner.','Every 7 seconds 12 cogs fly at the enemies.',
    {tick:(g, b, dt) => { if (g.wait || !every(b,dt,7)) return; const list = g.near(g.hero,620); g.spark(g.hero.x,g.hero.y,'#ffdc94',70,.35); for (let i = 0; i<12 && list.length; i++) g.bolt(list[i%list.length],{speed:520,r:5,c:'#ffdc94',land:x => g.harm(x,28+.45*g.v.ad+.45*g.v.ap,'item')}) }}],
  ['schattenkrone','Schattenkrone','Crown of Shades',4500,{ad:25,ap:30,hp:150},'',
    'Jeder vierte besiegte Gegner kämpft 8 Sekunden lang als Schatten für dich.','Every fourth defeated enemy fights for you as a shade for 8 seconds.',
    {kill:(g, o, b) => { b.n = ((b.n || 0)+1)%4; if (!b.n) g.bug(o.x,o.y,3.4,8) }}],
  ['waage','Waage der Gegensätze','Scales of Opposites',4500,{ad:25,ap:35},'',
    '40 % vom höheren deiner beiden Werte, Attack Damage oder Ability Power, kommen zum anderen dazu.','40% of the higher of your two values, Attack Damage or Ability Power, is added to the other one.',
    {turn:v => { if (v.ad>v.ap) v.ap += .4*v.ad; else v.ad += .4*v.ap }}]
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

// The random values of the grab bag, better with every level
export const values = {ad:[15,45],ap:[20,75],as:[12,40],cr:[8,25],hp:[120,480],ar:[12,45],ha:[8,28],ms:[4,12],ls:[3,9],rg:[2,7]}
function luck(g, level) {
  const s = {}
  for (const k of Object.keys(values).sort(() => g.random()-.5).slice(0,5)) s[k] = Math.round((values[k][0]+g.random()*(values[k][1]-values[k][0]))*(1.15+.13*level))
  return s
}
