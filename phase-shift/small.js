// Small items for the first shops, medium ones in between, what grows out of a small one, and the
// trophies of the bosses. How a row is written stands in craft.js.
//
// A number with +0 stays the same: small items can not be upgraded.
import { inside } from './combos.js'
import { again, alive, bite, byId, every, follow, grow, life, mate, nth, pow, ring, row, shove, smash, speed, still, thing, val } from './craft.js'
import { TAU, ahead, angle, clamp, dist } from './math.js'

const cool = (b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) } // waits until it is ready again
// Nobody stands in for a boss, an elite enemy or something that never moves
const plain = o => !o.boss && !o.elite && !o.helper && !o.still && !o.kind.count

export const small = [
...row('klein',[
  ['kieselstein','Kieselstein','Pebble',550,{ad:9},'',
    'Jeder fünfte Angriff stoppt den Gegner für {0.3+0} Sekunden.','Every fifth attack stops the enemy for {} seconds.',
    {hit:(g, o, b) => { if (nth(b,5)) { g.stun(o,val(b)); g.spark(o.x,o.y,'#d8d6ea',o.r*2,.25) } }}],
  ['gummiband','Gummiband','Rubber Band',600,{as:8},'',
    'Greifst du {1.2+0} Sekunden lang nicht an, trifft der nächste Angriff {45+0} % härter.','If you do not attack for {} seconds, the next attack hits {}% harder.',
    {tick:(g, b, dt) => cool(b,dt),strong:(g, o, b) => { const tight = !(b.t>0); b.t = val(b); return tight ? 1+val(b,1)/100 : 1 }}],
  ['murmel','Murmel','Marble',600,{ap:15},'',
    'Mit deinem Q rollt eine Murmel los. Sie prallt vom Rand ab und macht {30+0} % Schaden.','A marble rolls along with your Q. It bounces off the edge and deals {}% damage.',
    {cast:(g, b, key) => { if (key==='q') g.shoot(g.hero.look,{n:g.qDamage()*val(b)/100,key:'item',r:7,speed:430,left:2.4,bounce:3,c:'#8fd0ff',look:'marble'}) }}],
  ['papierflieger','Papierflieger','Paper Plane',500,{ms:5},'',
    'Nach jedem Flash fliegt ein Papierflieger zum nächsten Gegner.','After every Flash a paper plane flies to the closest enemy.',
    {flash:g => { const o = g.near(g.hero,900)[0]; if (o) g.bolt(o,{first:false,r:6,speed:430,c:'#f4f1ff',look:'plane',land:x => g.harm(x,bite(g)*2.4,'item')}) }}],
  ['briefmarke','Briefmarke','Postage Stamp',500,{},'',
    'Sie wird wertvoller: Beim Verkauf bekommst du {40+0} Punkte mehr für jede Welle, die du sie hattest.','It gains value: when you sell it, you get {} more points for every wave you have had it.',
    {clear:(g, b) => { b.n = (b.n || 0)+1 }},{price:b => val(b)*(b.n || 0)}],
  ['streichholz','Streichholz','Match',500,{ap:12},'',
    'Dein erster Treffer zündet jeden Gegner an: {3+0} Sekunden lang verliert er je {2+0} % Health.','Your first hit sets every enemy on fire: for {} seconds it loses {}% Health each.',
    {after:(g, o, b) => { if (!o.struck) { o.struck = true; g.burn(o,val(b,1)/100,val(b)) } }}],
  ['kaugummi','Kaugummi','Chewing Gum',550,{ms:4},'',
    'Wo du mit Flash losspringst, bleibt ein Kaugummi liegen. Wer hineintritt, klebt {1+0} Sekunde fest.','Where you jump off with Flash, some gum stays behind. Whoever steps into it is stuck for {} second.',
    {flash:(g, b) => { thing(g,'kaugummi',g.hero.from,9,{r:14,flat:true,tick:(g, p) => {
      const o = p.left<8.8 && g.foes.find(o => g.ready(o) && !o.fly && dist(o,p)<o.r+p.r)
      if (!o) return
      p.left = 0
      g.stun(o,val(b))
      g.spark(p.x,p.y,'#ff8fc2',34,.3)
    }}) }}],
  ['kreide','Kreide','Chalk',600,{ar:8},'',
    'Stehst du {1+0} Sekunde still, malst du einen Kreis. Solange du darin bleibst, machst du {10+0} % mehr Schaden.','Stand still for {} second and you draw a circle. While you stay in it, you deal {}% more damage.',
    {tick:(g, b, dt) => {
      const p = g.pets.find(p => p.of===b)
      if (p) { if (dist(p,g.hero)<p.r) p.left = .5; return }
      b.t = still(g) ? (b.t || 0)+dt : 0
      if (b.t>=val(b)) { b.t = 0; g.pets.push({kind:'chalk',of:b,x:g.hero.x,y:g.hero.y+g.hero.r*.6,r:62,left:.5,at:g.time}) }
    },mul:(g, o, b) => g.pets.some(p => p.of===b) ? 1+val(b,1)/100 : 1}],
  ['trillerpfeife','Trillerpfeife','Whistle',600,{ha:6},'',
    'Die ersten {3+0} Gegner jeder Welle bleiben {1.5+0} Sekunden lang stehen.','The first {} enemies of every wave stand still for {} seconds.',
    {wave:(g, b) => { b.n = val(b) },born:(g, o, b) => { if (b.n>0 && !o.boss && !o.helper) { b.n--; o.stun = val(b,1) } }}],
  ['regenschirm','Regenschirm','Umbrella',650,{ar:10},'',
    'Das erste Geschoss jeder Welle prallt an dir ab.','The first shot of every wave bounces off you.',
    {ready:b => !b.used,wave:(g, b) => { b.used = false },hurt:(g, n, b, o, shot) => { if (!shot || b.used) return n; b.used = true; g.show('regenschirm'); return 0 }}],
  ['windrad','Windrad','Pinwheel',600,{ms:4},'',
    'Beim Laufen dreht es sich auf: bis zu {12+0} % mehr Attack Speed. Im Stehen wird es wieder langsamer.','It spins up while you walk: up to {}% more Attack Speed. When you stand it slows down again.',
    {tick:(g, b, dt) => { b.w = clamp((b.w || 0)+(speed(g)>60 ? dt/1.2 : -dt/3),0,1); const n = Math.round(b.w*6); if (n!==(b.n || 0)) { b.n = n; g.dirty = true } },
      stat:(v, b) => { v.as += val(b)*(b.n || 0)/6 }}],
  ['wuerfelzucker','Würfelzucker','Sugar Cube',500,{as:6},'',
    'Jeder Kill macht dich {2+0} Sekunden lang {10+0} % schneller, beim Laufen und beim Angreifen.','Every kill makes you {1}% faster for {0} seconds, walking and attacking.',
    {stat:(v, b) => { if (b.n) { v.as += val(b,1); v.ms += val(b,1) } },kill:(g, o, b) => { b.t = val(b); grow(g,b,1,1) },tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) grow(g,b,-1) }}],
  ['kerzenstummel','Kerzenstummel','Candle Stub',550,{ap:12},'',
    'Je weniger Health du hast, desto mehr Schaden machst du: bis zu {15+0} %.','The less Health you have, the more damage you deal: up to {}%.',
    {mul:(g, o, b) => 1+val(b)/100*(1-life(g))}],
  ['seifenblase','Seifenblase','Soap Bubble',600,{hp:70},'',
    'Alle {15+0} Sekunden umgibt dich eine Blase. Der nächste Treffer macht dann nur halben Schaden.','Every {} seconds a bubble surrounds you. The next hit then deals only half damage.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => cool(b,dt),hurt:(g, n, b) => { if (b.t>0) return n; b.t = val(b); return n/2 }}],
  ['stecknadel','Stecknadel','Pin',550,{cr:6},'',
    'Dein erster Angriff auf jeden Gegner hat {25+0} % mehr Crit Chance.','Your first attack on every enemy has {}% more Crit Chance.',
    {aim:(g, o, b) => o.pinned ? 0 : val(b),shot:(g, o) => { o.pinned = true }}],
  ['aufziehmaus','Aufziehmaus','Wind-Up Mouse',650,{ms:4},'',
    'Zu Beginn jeder Welle saust eine Maus los. {3+0} Sekunden lang jagen alle sie statt dich.','At the start of every wave a mouse dashes off. For {} seconds everyone hunts it instead of you.',
    {wave:(g, b) => { b.go = true },tick:(g, b, dt) => {
      if (!b.go || !alive(g).length) return
      b.go = false
      thing(g,'aufziehmaus',g.hero,val(b),{r:13,bait:true,a:g.random()*TAU,tick:(g, p, dt) => {
        p.a += (g.random()-.5)*dt*9
        const q = ahead(p,p.a,205*dt), at = g.free(q.x,q.y,16)
        if (dist(q,at)>.5) p.a += 1.9
        p.x = at.x; p.y = at.y
      }})
    }}],
  ['zahnrad','Zahnrad','Cogwheel',650,{ha:6},'',
    'Jede {6+0}. Fähigkeit ist sofort wieder bereit, nur die großen nicht.','Every {}th ability is ready again at once, except the large ones.',
    {cast:(g, b, key) => { if ((key==='q' || g.tools().includes(key)) && nth(b,val(b))) { g.hero.cd[key] = 0; g.spark(g.hero.x,g.hero.y,'#ffdc94',40,.3) } }},{count:b => [b.n || 0,val(b)]}],
  ['gluehwuermchen','Glühwürmchen','Firefly',650,{ap:12},'',
    'Es kreist um dich und sticht jeden Gegner, den es berührt.','It circles you and stings every enemy it touches.',
    {tick:(g, b) => mate(g,b,{kind:'firefly',tick:(g, p, dt) => {
      p.a = ((p.a || 0)+dt*2.3)%TAU
      Object.assign(p,ahead(g.hero,p.a,60+g.hero.r))
      for (const o of g.near(p,10)) if (again(o,'stungAt',g.time,.45)) g.harm(o,bite(g)*.7,'item')
    }})}],
  ['angelhaken','Angelhaken','Fishing Hook',600,{ls:2},'',
    'Kerne und Herzen am Boden kommen von selbst zu dir. Jeder Kill hat {3+0} % Chance auf einen Kern.','Cores and hearts on the ground come to you on their own. Every kill has a {}% chance of a core.',
    {tick:(g, b, dt) => { for (const p of g.gems) Object.assign(p,ahead(p,angle(p,g.hero),Math.min(dist(p,g.hero),240*dt))) },
      kill:(g, o, b) => { if (!o.helper && g.chance(val(b)/100)) g.core(1,o.x,o.y-18,true) }}],
  ['wollknaeuel','Wollknäuel','Ball of Wool',600,{hp:80},'',
    'Gegner direkt bei dir verheddern sich und sind {15+0} % langsamer.','Enemies right next to you get tangled up and are {}% slower.',
    {tick:(g, b, dt) => { if (every(b,dt,.3)) for (const o of g.near(g.hero,105)) g.chill(o,val(b)/100,.5) }}],
  ['pflaster','Pflaster','Plaster',500,{hp:70},'',
    '{2+0} Sekunden nach einem Treffer heilen {15+0} % davon wieder.','{} seconds after a hit, {}% of it heals again.',
    {wounded:(g, b) => { b.heal = (b.heal || 0)+g.blows.at(-1).n*val(b,1)/100; b.t = val(b) },tick:(g, b, dt) => { if (b.heal && (b.t -= dt)<=0) { g.heal(b.heal); b.heal = 0 } }}],
  ['geflecktes-ei','Geflecktes Ei','Speckled Egg',700,{hp:80},'',
    'Etwas bewegt sich darin. Nach {6+0} Wellen schlüpft es.','Something moves inside. After {} waves it hatches.',
    {clear:(g, b) => { b.n = (b.n || 0)+1; if (b.n>=val(b)) g.become(b,'jungdrache') }},{seed:'jungdrache',count:b => [b.n || 0,val(b)]}],
  ['kohlestueck','Kohlestück','Lump of Coal',650,{ar:10},'',
    'Druck tut ihm gut: Nach {20+0} Treffern, die du abbekommst, wird etwas Wertvolles daraus.','Pressure is good for it: after {} hits that you take, it turns into something precious.',
    {wounded:(g, b) => { b.n = (b.n || 0)+1; if (b.n>=val(b)) g.become(b,'druckdiamant') }},{seed:'druckdiamant',count:b => [b.n || 0,val(b)]}],
  ['raupe','Raupe','Caterpillar',650,{ms:5},'',
    'Benutze {20+0}-mal Flash, dann verpuppt sie sich und wird etwas Neues.','Use Flash {} times. Then it spins a cocoon and becomes something new.',
    {flash:(g, b) => { b.n = (b.n || 0)+1; if (b.n>=val(b)) g.become(b,'kaiserfalter') }},{seed:'kaiserfalter',count:b => [b.n || 0,val(b)]}],
  ['knospe','Knospe','Bud',650,{rg:2},'',
    'Sie trinkt mit, wenn du heilst. Nach {3000+0} Health blüht sie auf.','It drinks along when you heal. After {} Health it blooms.',
    {healed:(g, b, n) => { b.n = (b.n || 0)+n; if (b.n>=val(b)) g.become(b,'vollbluete') }},{seed:'vollbluete',count:b => [Math.floor(b.n || 0),val(b)]}],
  ['sandkorn','Sandkorn','Grain of Sand',600,{ha:5},'',
    'Sammle {30+0} Kerne, dann ist aus ihm etwas Kostbares geworden.','Collect {} cores, and it will have become something precious.',
    {core:(g, b, n) => { b.n = (b.n || 0)+n; if (b.n>=val(b)) g.become(b,'perle') }},{seed:'perle',count:b => [b.n || 0,val(b)]}],
  ['stempelkarte','Stempelkarte','Punch Card',600,{},'',
    'Nach {4+0} Käufen ist der nächste bis zu {800+0} Punkte billiger.','After {} purchases the next one is up to {} points cheaper.',{},{count:b => [b.n || 0,val(b)]}],
  ['abholschein','Abholschein','Pickup Slip',600,{},'',
    'Im nächsten Shop liegt dafür ein geschenktes Item, {900+0} bis {1800+0} Punkte wert. Der Schein ist dann weg.','The next shop has a free item for it, worth {} to {} points. The slip is gone then.',
    {shop:(g, b) => { const id = g.present(val(b),val(b,1)); if (!id) return; g.shop.gifts.push(id); g.bag = g.bag.filter(x => x!==b) }}],
  ['zwiebel','Zwiebel','Onion',600,{hp:70},'',
    'Sie hat {4+0} Schalen. Jeder Treffer nimmt eine ab und macht {25+0} % weniger Schaden. Nach jeder Welle wachsen sie nach.','It has {} layers. Every hit takes one off and deals {}% less damage. They grow back after every wave.',
    {wave:(g, b) => { b.n = val(b) },hurt:(g, n, b) => { const left = b.n ?? val(b); if (left<1) return n; b.n = left-1; return n*(1-val(b,1)/100) }},{count:b => [b.n ?? val(b),val(b)]}],
  ['eieruhr','Eieruhr','Egg Timer',550,{as:5},'',
    'Die Tempo-Leiste läuft in jeder Welle erst nach {6+0} Sekunden los.','The pace bar only starts after {} seconds in every wave.',
    {stat:(v, b) => { v.grace += val(b) }}],
  ['sandburg','Sandburg','Sandcastle',600,{ar:8},'',
    'Zu Beginn jeder Welle steht eine Sandburg neben dir. Sie fängt {6+0} Geschosse ab, dann zerfällt sie.','A sandcastle stands next to you at the start of every wave. It catches {} shots, then it crumbles.',
    {wave:(g, b) => { const q = ahead(g.hero,g.random()*TAU,58); thing(g,'sandburg',g.free(q.x,q.y,20),99,{r:21,n:val(b),tick:(g, p) => {
      for (const s of g.shots) if (p.n>0 && s.left>0 && dist(s,p)<s.r+p.r) {
        s.left = 0
        p.n--
        p.r -= .8
        g.spark(s.x,s.y,'#f2d49a',18,.24)
        if (!p.n) { p.left = 0; g.spark(p.x,p.y,'#f2d49a',46,.4,'burst') }
      }
    }}) }}],
  ['luftballon','Luftballon','Balloon',500,{ms:6},'',
    'Er trägt dich ein Stück über dem Boden: Du kannst über Felsen laufen.','It carries you a little above the ground: you can walk over rocks.',
    {stat:v => { v.float = Math.max(v.float,1) },tick:(g, b) => mate(g,b,{kind:'thing',id:'luftballon',r:14,string:true,high:1,tick:(g, p, dt) => {
      const k = Math.min(1,dt*4)
      p.x += (g.hero.x+17-p.x)*k
      p.y += (g.hero.y-g.hero.r*3-44+Math.sin(g.time*1.6)*3-p.y)*k
    }})}],
  ['rubbellos','Rubbellos','Scratch Ticket',500,{},'',
    'Nach jedem Boss rubbelst du: Punkte, Kerne oder, ganz selten, ein prismatisches Item.','After every boss you scratch it: points, cores or, very rarely, a prismatic item.',
    {shop:(g, b, aside) => { if (!aside) scratch(g,b) }}]
]),

...row('mittel',[
  ['wetzstein','Wetzstein','Whetstone',1800,{ad:20,as:8},'kieselstein ad',
    'Jeder Angriff auf dasselbe Ziel trifft {5+0.4} % härter als der davor, bis zu {6+0}-mal.','Every attack on the same target hits {}% harder than the one before, up to {} times.',
    {strong:(g, o, b) => { if (g.honed!==o) { g.honed = o; b.n = 0 } const n = b.n || 0; b.n = Math.min(val(b,1),n+1); return 1+val(b)/100*n }}],
  ['dampfkessel','Dampfkessel','Steam Boiler',1800,{ap:35},'streichholz ap',
    'Wartet dein Q {4+0} Sekunden lang, obwohl es bereit ist, trifft das nächste {45+4} % härter.','If your Q waits for {} seconds although it is ready, the next one hits {}% harder.',
    {ready:b => b.t>=val(b),tick:(g, b, dt) => { b.t = g.hero.cd.q>0 ? 0 : (b.t || 0)+dt; b.hot = Math.max(0,(b.hot || 0)-dt) },
      cast:(g, b, key) => { if (key==='q' && b.t>=val(b)) b.hot = 1.5 },mul:(g, o, b, kind) => kind==='q' && (b.t>=val(b) || b.hot>0) ? 1+val(b,1)/100 : 1}],
  ['kettenhemd','Kettenhemd','Chain Mail',1800,{ar:25,hp:100},'wollknaeuel ar',
    'Nach einem Treffer nimmst du {5+0} Sekunden lang {20+1.5} % weniger Schaden.','After a hit you take {1}% less damage for {0} seconds.',
    {tick:(g, b, dt) => cool(b,dt),hurt:(g, n, b) => b.t>0 ? n*(1-val(b,1)/100) : n,wounded:(g, b) => { b.t = val(b) }}],
  ['reiseapotheke','Reiseapotheke','First-Aid Kit',1800,{hp:180,rg:2},'pflaster rg',
    'Jeder {8+0}. Kill lässt ein Herz fallen. Es heilt {6+0.6} % deiner Health.','Every {}th kill drops a heart. It heals {}% of your Health.',
    {kill:(g, o, b) => { if (nth(b,val(b))) g.gems.push({kind:'heart',heal:val(b,1)/100,x:o.x,y:o.y,left:15}) }},{count:b => [b.n || 0,val(b)]}],
  ['rennfahne','Rennfahne','Racing Flag',1800,{as:12,ms:6},'windrad ms',
    'Solange die Tempo-Leiste noch über der Hälfte steht, machst du {12+1} % mehr Schaden und greifst {12+1} % schneller an.','While the pace bar is still above half, you deal {}% more damage and attack {}% faster.',
    {tick:(g, b) => { const n = !g.wait && g.pace()>.5 ? 1 : 0; if (n!==b.n) { b.n = n; g.dirty = true } },stat:(v, b) => { if (b.n) v.as += val(b,1) },mul:(g, o, b) => b.n ? 1+val(b)/100 : 1}],
  ['zielwasser','Zielwasser','Aiming Tonic',1800,{ad:10,cr:12},'stecknadel cr',
    'Jeder Angriff ohne Crit macht den nächsten um {6+0.5} % wahrscheinlicher zum Crit.','Every attack that is no crit makes the next one {}% more likely to be one.',
    {aim:(g, o, b) => val(b)*(b.n || 0),shot:(g, o, b, crit) => { b.n = crit ? 0 : (b.n || 0)+1 }}]
]),

// What becomes of an egg, a lump of coal, a caterpillar, a bud and a grain of sand
...row('angriff',[
  ['jungdrache','Jungdrache','Young Dragon',2400,{ad:25,ap:25},'',
    'Er fliegt neben dir her und spuckt alle {1.6-0.08} Sekunden Feuer auf den nächsten Gegner.','It flies beside you and breathes fire at the closest enemy every {} seconds.',
    {tick:(g, b) => mate(g,b,{kind:'thing',id:'jungdrache',r:18,high:12,tick:(g, p, dt) => {
      follow(g,p,dt,2.4,38)
      const o = g.near(p,430)[0]
      if ((p.wait = (p.wait ?? 1)-dt)>0 || !o) return
      p.wait = val(b)
      g.bolt(o,{x:p.x,y:p.y-12,first:false,r:6,speed:560,c:'#ff9a5c',land:x => { g.harm(x,(20+g.wave+.4*g.v.ad+.45*g.v.ap)*pow(b),'item'); g.burn(x,.015,2) }})
    }})}]
]).map(i => ({...i,grown:true})),
...row('tank',[
  ['druckdiamant','Druckdiamant','Pressure Diamond',2400,{ar:40,hp:200},'',
    'Geschosse zerspringen an dir: Sie machen nur halben Schaden, und {6+1} Splitter fliegen auf Gegner.','Shots shatter on you: they deal only half damage, and {} splinters fly at enemies.',
    {hurt:(g, n, b, o, shot) => {
      if (!shot) return n
      const list = g.near(g.hero,520)
      for (let i = 0; i<val(b) && list.length; i++) g.bolt(list[i%list.length],{first:false,r:3,speed:760,c:'#dff6ff',land:x => g.harm(x,bite(g)*1.1,'item')})
      return n/2
    }}],
  ['vollbluete','Vollblüte','Full Bloom',2400,{hp:250,rg:4},'',
    'Alle {3-0.15} Sekunden wächst eine Blume neben dir. Gegner hält sie kurz fest, dich heilt sie um {3+0.3} %, wenn du hindurchläufst.','Every {} seconds a flower grows next to you. It holds enemies for a moment and heals you by {}% when you walk through it.',
    {tick:(g, b, dt) => {
      if (g.wait || !every(b,dt,val(b)) || g.pets.filter(p => p.id==='vollbluete').length>5) return
      const q = ahead(g.hero,g.random()*TAU,75+g.random()*75)
      thing(g,'vollbluete',g.free(q.x,q.y,14),14,{r:12,flat:true,tick:(g, p) => {
        if (p.left>13.4) return
        const o = g.foes.find(o => g.ready(o) && !o.fly && dist(o,p)<o.r+p.r)
        if (o) g.stun(o,.7)
        else if (dist(p,g.hero)<g.hero.r+p.r+4) g.heal(val(b,1)/100*g.hero.max)
        else return
        p.left = 0
        g.spark(p.x,p.y,'#ffb3d9',34,.35)
      }})
    }}]
]).map(i => ({...i,grown:true})),
...row('extra',[
  ['kaiserfalter','Kaiserfalter','Emperor Butterfly',2400,{ms:14,as:15},'',
    'Nach einem Flash kannst du gleich noch einmal springen. Danach machst du {3+0} Sekunden lang {20+2} % mehr Schaden.','After a Flash you can jump once more right away. After that you deal {1}% more damage for {0} seconds.',
    {flash:(g, b) => { b.t = val(b); if (b.two>0) { b.two = 0; return } b.two = 2.5; b.skip = true },
      tick:(g, b, dt) => {
        cool(b,dt)
        if (b.skip) { b.skip = false; b.rest = g.hero.cd.d; g.hero.cd.d = .15 }
        else if (b.two>0 && (b.two -= dt)<=0) g.hero.cd.d = Math.max(g.hero.cd.d,b.rest-2.5)
      },mul:(g, o, b) => b.t>0 ? 1+val(b,1)/100 : 1}],
  ['perle','Perle','Pearl',2400,{ha:15,ap:20},'',
    'Alle Werte deiner anderen Items sind {8+0.8} % höher.','All values of your other items are {}% higher.',
    {stat:(v, b, g) => { for (const x of inside(g.bag)) if (x!==b) for (const [k,n] of Object.entries(byId[x.id].s)) v[k] += n*(1+.1*(x.up || 0))*val(b)/100 }}]
]).map(i => ({...i,grown:true})),

// The shop only has them right after the boss that left them behind.
...row('trophaee',[
  ['sternenkern','Sternenkern','Star Core',2200,{ad:20,ap:30},'',
    'Nach {25-1} Kills wirst du zur Nova: Alles in deiner Nähe wird herangezogen und explodiert.','After {} kills you become a nova: everything near you is pulled in and explodes.',
    {kill:(g, o, b) => {
      b.n = (b.n || 0)+1
      if (b.n<val(b)) return
      b.n = 0
      const {hero} = g
      hero.safe = Math.max(hero.safe,.75)
      g.spark(hero.x,hero.y,'#ffdc94',330,.45)
      for (const o of g.near(hero,330)) if (!o.boss && !o.still) o.dash = {...ahead(hero,angle(hero,o),o.r+hero.r+18),speed:640,left:.45}
      g.plans.push({left:.5,run:() => { g.say('boom'); g.blast(hero.x,hero.y,235,smash(g)*2*pow(b),'item','#ffdc94') }})
    }},{trophy:'nova',count:b => [b.n || 0,val(b)]}],
  ['kronzacken','Kronzacken','Crown Spikes',2200,{ad:28,ar:15},'',
    'Drei Zacken schweben um dich. Kommt ein Gegner nah, schießt eine auf ihn zu. Nach {4-0.3} Sekunden ist sie wieder da.','Three spikes float around you. When an enemy comes close, one shoots at it. After {} seconds it is back.',
    {tick:(g, b) => mate(g,b,{kind:'spikes',a:0,k:[0,0,0],tick:(g, p, dt) => {
      Object.assign(p,{x:g.hero.x,y:g.hero.y,a:(p.a+dt*1.3)%TAU,r:42+g.hero.r})
      const list = g.near(g.hero,205)
      p.k.forEach((t, i) => {
        p.k[i] = t-dt
        const o = list[i%(list.length || 1)]
        if (p.k[i]>0 || !o || p.k.some(x => x>val(b)-.16)) return // one after the other
        p.k[i] = val(b)
        g.bolt(o,{...ahead(p,p.a+i*TAU/3,p.r),first:false,r:5,speed:760,c:'#ffdc94',look:'spike',land:x => g.harm(x,bite(g)*1.7*pow(b),'item')})
      })
    }})},{trophy:'crown'}],
  ['brutei','Brut-Ei','Brood Egg',2200,{ap:30,hp:150},'',
    'Alle {8-0.4} Sekunden legst du ein Ei. Nach {2+0} Sekunden schlüpfen zwei Käfer, die für dich kämpfen.','Every {} seconds you lay an egg. After {} seconds two beetles hatch and fight for you.',
    {tick:(g, b, dt) => {
      if (g.wait || !alive(g).length || !every(b,dt,val(b))) return
      thing(g,'brutei',g.free(g.hero.x-20,g.hero.y+14,12),val(b,1),{r:14,flat:true,end:(g, p) => { g.spark(p.x,p.y,'#c6a9ff',40,.35,'burst'); for (const s of [-8,8]) g.bug(p.x+s,p.y,1.8*pow(b),7) }})
    }},{trophy:'brood'}],
  ['stundenzeiger','Stundenzeiger','Hour Hand',2200,{ha:12,ap:28},'',
    'Ein langer Zeiger dreht sich um dich. Er schneidet und bremst alles, was er streift.','A long hand turns around you. It cuts and slows everything it touches.',
    {tick:(g, b) => mate(g,b,{kind:'hand',a:-Math.PI/2,tick:(g, p, dt) => {
      Object.assign(p,{x:g.hero.x,y:g.hero.y,a:(p.a+dt*1.7)%TAU,r:160+g.hero.r})
      for (const o of g.along(p,ahead(p,p.a,p.r),5)) if (again(o,'handAt',g.time,.7)) { g.harm(o,bite(g)*1.5*pow(b),'item'); g.chill(o,.3,.8) }
    }})},{trophy:'clock'}],
  ['drachenfluegel','Drachenflügel','Drake Wing',2200,{ad:22,ms:6},'',
    'Dein Flash reicht {30+4} % weiter. Wen du dabei überfliegst, den trifft der Blitz.','Your Flash reaches {}% further. Lightning strikes everyone you fly over.',
    {stat:(v, b) => { v.leap *= 1+val(b)/100 },flash:(g, b) => {
      for (const o of g.along(g.hero.from,g.hero,34)) {
        g.fx.push({kind:'bolt',x:o.x-14,y:o.y-130,tx:o.x,ty:o.y,c:'#bfe9ff',end:.28,left:.28,seed:g.random()})
        g.harm(o,smash(g)*1.1*pow(b),'item')
        g.stun(o,.4)
        g.say('zap')
      }
    }},{trophy:'drake'}],
  ['eisblume','Eisblume','Frost Flower',2200,{ap:32,ar:15},'',
    'Alle {7-0.3} Sekunden friert alles direkt um dich herum {1+0} Sekunde lang ein.','Every {} seconds everything right around you freezes for {} second.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => {
      cool(b,dt)
      if (b.t>0 || g.wait || !g.near(g.hero,125).length) return
      b.t = val(b)
      g.spark(g.hero.x,g.hero.y,'#9deeff',165,.45)
      g.say('freeze')
      for (const o of g.near(g.hero,160)) { g.stun(o,val(b,1)); g.harm(o,bite(g)*1.3*pow(b),'item') }
    }},{trophy:'winter'}],
  ['marionettenkreuz','Marionettenkreuz','Puppet Cross',2200,{ap:28,ha:10},'',
    'Alle {10-0.5} Sekunden hängt ein Gegner an deinen Fäden. Er kämpft {6+0} Sekunden lang für dich, dann fällt er um.','Every {} seconds an enemy hangs on your strings. It fights for you for {} seconds, then it falls.',
    {tick:(g, b, dt) => {
      cool(b,dt)
      if (b.t>0 || g.wait) return
      const list = g.near(g.hero,420).filter(plain), o = list.sort((a, b) => b.hp-a.hp)[0]
      if (!o || alive(g).length<2) return
      b.t = val(b)
      g.spark(o.x,o.y,'#ffdc94',50,.4)
      g.away(o,val(b,1),o => { g.spark(o.x,o.y,'#ffdc94',44,.3); g.defeat(o) })
      g.pets.push({kind:'puppet',id:o.id,x:o.x,y:o.y,r:o.r,left:val(b,1),wait:.4,tick:(g, p, dt) => {
        const to = g.near(p,700)[0]
        if (!to && !g.queue.length || !o.away || o.hp<=0) { p.left = 0; if (o.away) o.away.left = 0; return }
        Object.assign(o,{x:p.x,y:p.y})
        p.wait -= dt
        if (!to) return
        p.a = angle(p,to)
        const d = dist(p,to)-to.r-p.r
        if (d>4) return void Object.assign(p,g.point(p.x+Math.cos(p.a)*Math.min(d,190*dt),p.y+Math.sin(p.a)*Math.min(d,190*dt)))
        if (p.wait>0) return
        p.wait = .45
        p.hit = g.time
        g.harm(to,bite(g)*1.8*pow(b),'item')
      }})
    }},{trophy:'puppeteer'}],
  ['krakenarm','Krakenarm','Kraken Arm',2200,{hp:220,ap:22},'',
    'Wo jeder dritte Gegner fällt, wächst {5+0.4} Sekunden lang ein Fangarm, der um sich schlägt.','Where every third enemy falls, a tentacle grows for {} seconds and lashes out.',
    {kill:(g, o, b) => {
      if (!nth(b,3)) return
      g.pets.push({kind:'arm',x:o.x,y:o.y,r:128,left:val(b),life:val(b),wait:.35,hit:-9,to:null,tick:(g, p, dt) => {
        if ((p.wait -= dt)>0) return
        const x = g.near(p,p.r)[0]
        if (!x) return
        p.wait = .8
        p.hit = g.time
        p.to = {x:x.x,y:x.y}
        g.harm(x,bite(g)*1.6*pow(b),'item')
        g.chill(x,.3,.8)
      }})
    }},{trophy:'kraken'}],
  ['steinauge','Steinauge','Stone Eye',2200,{ap:26,hp:180},'',
    'Nach {8+0} Treffern wird ein Gegner {1.6+0.15} Sekunden lang zu Stein und nimmt so lange {25+2} % mehr Schaden.','After {} hits an enemy turns to stone for {} seconds and takes {}% more damage meanwhile.',
    {after:(g, o, b, kind) => {
      if (kind==='item' || o.stone>g.time) return
      o.gazed = (o.gazed || 0)+1
      if (o.gazed<val(b)) return
      o.gazed = 0
      o.stone = g.time+val(b,1)
      g.stun(o,val(b,1))
      g.spark(o.x,o.y,'#c9c4d8',o.r*2.4,.35)
    },mul:(g, o, b) => o.stone>g.time ? 1+val(b,2)/100 : 1},{trophy:'stone'}],
  ['sonnenfinsternis','Sonnenfinsternis','Solar Eclipse',2200,{ad:20,ap:30},'',
    'Sonne und Mond wechseln sich alle {6+0} Sekunden ab. Unter der Sonne treffen deine Angriffe {30+2.5} % härter, unter dem Mond deine Fähigkeiten.','Sun and moon take turns every {} seconds. Under the sun your attacks hit {}% harder, under the moon your abilities do.',
    {aura:g => ({r:34+g.hero.r,c:day(g) ? '#ffdc94' : '#a9b9ff'}),mul:(g, o, b, kind) => (day(g) ? kind==='aa' : kind!=='aa' && kind!=='item') ? 1+val(b,1)/100 : 1},{trophy:'sun'}]
])
]
const day = g => Math.floor(g.time/6)%2===0

// What is under the silver of the ticket
function scratch(g, b) {
  const x = g.random(), prize = x<.03 && g.pick([...g.prisms()])
  if (prize) { g.become(b,prize); g.shop.news.push({de:`Rubbellos: Hauptgewinn! ${byId[prize].de}.`,en:`Scratch ticket: jackpot! ${byId[prize].en}.`}) }
  else if (x<.4) { const n = 2+Math.floor(g.random()*3); g.core(n,0,0,true); g.shop.news.push({de:`Rubbellos: ${n} Kerne.`,en:`Scratch ticket: ${n} cores.`}) }
  else if (x<.82) { const n = Math.round((120+10*g.wave)*(.6+g.random())/10)*10; g.purse += n; g.shop.news.push({de:`Rubbellos: ${n} Punkte.`,en:`Scratch ticket: ${n} points.`}) }
  else g.shop.news.push({de:'Rubbellos: leider eine Niete.',en:'Scratch ticket: no luck this time.'})
}
