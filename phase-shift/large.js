// More large items. How a row is written stands in craft.js, what they look like on the field in props.js.
import { inside } from './combos.js'
import { about, again, alive, bite, byId, cool, every, follow, grow, lean, life, loan, magic, mate, nth, own, plain, pow, pure, ring, row, shove, smash, speed, still, thick, thing, val } from './craft.js'
import { TAU, ahead, angle, clamp, dist, near, wrap } from './math.js'

// --- Helpers ------------------------------------------------------------------------------------------------

// The attack that is just flying off to someone
const bolt = (g, o) => g.bolts.findLast(b => b.first && b.o===o)
// Later, and without a page that watches: the bodies of enemies keep their own counters
const later = (g, left, run) => g.plans.push({left,run})
const safe = (g, n) => { g.hero.safe = Math.max(g.hero.safe,n) }
// The place with the fewest dangers around it
function calmest(g) {
  let best = null, least = Infinity
  for (let i = 0; i<18; i++) {
    const p = g.free(40+g.random()*(g.width-80),40+g.random()*(g.height-80),g.hero.r)
    const bad = g.foes.reduce((n, o) => n+Math.max(0,1-dist(o,p)/260),0)+g.warns.filter(w => g.touches(w,p,30)).length*3+g.pools.filter(q => dist(q,p)<q.r+20).length*2+dist(p,g.hero)/900
    if (bad<least) { least = bad; best = p }
  }
  return best
}
// Is a point inside of a triangle, or right beside its edges?
function within(k, o) {
  const side = (a, b) => Math.sign((b.x-a.x)*(o.y-a.y)-(b.y-a.y)*(o.x-a.x)), [a,b,c] = k
  return side(a,b)===side(b,c) && side(b,c)===side(c,a) || [[a,b],[b,c],[c,a]].some(([p,q]) => near(p,q,o,o.r+12))
}
// Everything that sticks to someone goes off
function burstAll(g, o, b) {
  const n = g.v.ad*val(b)/100*o.charges
  o.charges = 0
  g.say('boom')
  g.blast(o.x,o.y,85,n,'item','#ff9a5c')
}
const skies = [
  {de:'Sonne: Du machst mehr Schaden',en:'Sun: you deal more damage'},{de:'Regen: Du heilst mit der Zeit',en:'Rain: you heal over time'},
  {de:'Gewitter: Blitze treffen Gegner',en:'Thunder: lightning strikes enemies'},{de:'Schnee: Gegner sind langsamer',en:'Snow: enemies are slower'},{de:'Wind: Du bist schneller',en:'Wind: you are faster'}
]
// What the days of the calendar hold
const doors = [['ad',2],['ap',3],['hp',22],['ar',3],['as',2],['ha',2],['cr',1],['ms',1]]
const word = {ad:['Attack Damage','Attack Damage'],ap:['Ability Power','Ability Power'],hp:['Health','Health'],ar:['Armor','Armor'],as:['% Attack Speed','% Attack Speed'],ha:['% Cooldown Reduction','% Cooldown Reduction'],cr:['% Crit Chance','% Crit Chance'],ms:['% Move Speed','% Move Speed']}
// Something that someone lends you
const lent = (g, b, test = () => true) => {
  const list = Object.values(byId).filter(i => loan(i) && test(i) && !g.locked.has('item:'+i.id) && !inside(g.bag).some(x => x!==b.mate && x.id===i.id))
  b.mate = list.length ? {id:g.pick(list).id,lent:true,up:b.up || 0} : undefined
  if (b.mate) byId[b.mate.id].on.get?.(g,b.mate)
  return b.mate?.id
}
const borrow = (g, b) => { lent(g,b,i => i.p>=2400) }
const rainbow = ['#ff7a7a','#ffb35c','#ffe45c','#7fe08a','#7fd6ff','#8f9bff','#d08cff']

export const large = [
// --- Attack ---------------------------------------------------------------------------------------------------
...row('angriff',[
  ['heimkehrer','Heimkehrer','Homecomer',2900,{ad:30,as:15},'ad as',
    'Deine Angriffe fliegen zu dir zurück und treffen unterwegs alle: {40+4} % Schaden.','Your attacks fly back to you and hit everyone on the way: {}% damage.',
    {hit:(g, o, b, n, at) => g.shoot(angle(at,g.hero),{x:at.x,y:at.y,n:g.v.ad*val(b)/100,key:'item',r:8,speed:760,left:1.2,home:true,loud:true,c:'#ffb87a',met:new Set([o])})}],
  ['fallamboss','Fallamboss','Falling Anvil',3000,{ad:40},'ad ad',
    'Bei jedem 8. Angriff fällt ein Amboss auf das Ziel: {220+15} % Schaden für alle dort, und sie stehen {0.8+0.05} Sekunden still.','With every 8th attack an anvil falls on the target: {}% damage to everyone there, and they stand still for {} seconds.',
    {hit:(g, o, b, n, at) => {
      if (!nth(b,8)) return
      const p = {x:at.x,y:at.y}
      g.fx.push({kind:'drop',id:'fallamboss',...p,end:.42,left:.42})
      later(g,.4,() => { g.say('thump'); for (const x of g.near(p,75)) g.stun(x,val(b,1)); g.blast(p.x,p.y,75,g.v.ad*val(b)/100,'item','#ffb87a') })
    }}],
  ['bowlingkugel','Bowlingkugel','Bowling Ball',2800,{ad:35,hp:100},'murmel ad',
    'Wen dein Angriff besiegt, der fliegt weiter wie ein Kegel: {90+8} % Schaden für alle im Weg, und sie stehen kurz still.','Whoever your attack defeats flies on like a pin: {}% damage to everyone in the way, and they stand still for a moment.',
    {hit:(g, o, b, n, at) => {
      if (o.hp>0) return
      g.say('thump')
      g.shoot(angle(g.hero,at),{x:at.x,y:at.y,n:g.v.ad*val(b)/100,key:'item',r:Math.max(12,o.r*.8),speed:640,left:.6,c:o.c,look:'pin',id:o.id,loud:true,touch:x => g.stun(x,.5)})
    }}],
  ['fadenkreuz','Fadenkreuz','Crosshair',3200,{ad:30,cr:20},'zielwasser ad',
    'Zielst du {1.5-0.1} Sekunden auf denselben Gegner, wird der nächste Angriff sicher ein Crit und trifft {40+4} % härter.','Aim at the same enemy for {} seconds and the next attack is sure to be a crit and hits {}% harder.',
    {aim:(g, o, b) => b.hot && g.scope===o ? 999 : 0,shot:(g, o, b) => { if (!b.hot || g.scope!==o) return; b.hot = false; b.t = val(b); o.scoped = true },
      strong:(g, o, b) => { if (!o.scoped) return 1; o.scoped = false; return 1+val(b,1)/100 },
      tick:(g, b, dt) => {
        const o = g.focus && g.ready(g.focus) ? g.focus : null
        if (o!==g.scope) { g.scope = o; b.t = val(b); b.hot = false }
        if (o && !b.hot && (b.t = (b.t ?? val(b))-dt)<=0) b.hot = true
        mate(g,b,{kind:'cross',tick:(g, p) => { p.o = g.scope; p.k = b.hot ? 1 : clamp(1-(b.t ?? 1)/val(b),0,1) }})
      }}],
  ['dominostein','Dominostein','Domino',2900,{ad:38,as:8},'ad as',
    'Mehr Schaden als nötig geht nicht verloren: {100+10} % davon springen auf den nächsten Gegner.','More damage than needed is not lost: {}% of it jumps to the next enemy.',
    {dealt:(g, o, b) => {
      const n = o.hp>0 ? 0 : (o.over || 0)*val(b)/100, x = n>1 && g.near(o,320,o)[0]
      if (x) g.bolts.push({x:o.x,y:o.y,o:x,speed:700,r:5,c:'#f4f1ff',look:'domino',land:x => pure(g,x,n)})
    }}],
  ['zielscheibe','Zielscheibe','Bullseye',3000,{ad:28,cr:15},'ad cr',
    'Ein Gegner trägt die Zielscheibe und nimmt {30+2.5} % mehr Schaden, ein Boss die Hälfte davon. Fällt er, ist dein Q sofort bereit.','One enemy wears the bullseye and takes {}% more damage, a boss half of that. When it falls, your Q is ready at once.',
    {tick:(g, b, dt) => {
      cool(b,dt)
      if (g.bull && !(g.bull.hp>0 && g.foes.includes(g.bull))) g.bull = null
      if (!g.bull && !(b.t>0)) g.bull = g.pick(alive(g).filter(o => !o.helper)) ?? null
      mate(g,b,{kind:'bull',tick:(g, p) => { p.o = g.bull }})
    },mul:(g, o, b) => o===g.bull ? 1+val(b)/100*(o.boss ? .5 : 1) : 1,
      kill:(g, o, b) => { if (o!==g.bull) return; g.bull = null; b.t = .4; g.hero.cd.q = 0; g.spark(o.x,o.y,'#ff8a8a',o.r*3,.35) }}],
  ['wechselklinge','Wechselklinge','Switchblade',2800,{ad:25,as:18},'ad as',
    'Greifst du einen anderen Gegner an als zuletzt, trifft es {60+5} % härter.','If you attack another enemy than last time, it hits {}% harder.',
    {strong:(g, o, b) => { const other = g.cutAt!==o; g.cutAt = o; return other ? 1+val(b)/100 : 1 }}],
  ['steinschleuder','Steinschleuder','Slingshot',2700,{ad:30,as:12},'kieselstein gummiband',
    'Stehst du neben einem Felsen, schleudert jeder 3. Angriff einen Brocken durch alle Gegner: {120+9} % Schaden.','Next to a rock, every 3rd attack hurls a chunk through all enemies: {}% damage.',
    {tick:lean,shot:(g, o, b) => { if (g.lean && nth(b,3)) g.shoot(angle(g.hero,o),{n:g.v.ad*val(b)/100,key:'item',r:12,speed:840,left:.75,c:'#c9c4dc',look:'chunk',loud:true}) }}],
  ['kerbholz','Kerbholz','Tally Stick',3000,{ad:35,hp:100},'wetzstein ad',
    'Jeder besiegte Gegner ist eine Kerbe: 1 % mehr Schaden gegen alle seiner Art, bis zu {40+4} %.','Every defeated enemy is a notch: 1% more damage to all of its kind, up to {}%.',
    {kill:(g, o, b) => { if (o.helper) return; b.kinds ??= {}; b.kinds[o.id] = (b.kinds[o.id] || 0)+1 },mul:(g, o, b) => 1+Math.min(val(b),b.kinds?.[o.id] || 0)/100}],
  ['wackelkontakt','Wackelkontakt','Loose Contact',2600,{ad:25,ap:25},'ad ap',
    'Jeder deiner Treffer macht zufällig zwischen {50+6} und {180+8} % Schaden.','Every one of your hits deals between {} and {}% damage at random.',
    {mul:(g, o, b) => (val(b)+g.random()*(val(b,1)-val(b)))/100}],
  ['goldene-kugel','Goldene Kugel','Golden Bullet',3100,{ad:35,cr:10},'ad cr',
    'Alle {10-0.5} Sekunden lädst du sie. Dein nächster Angriff nimmt dann {10+1} % der vollen Health, einem Boss {2.5+0.2} %.','You load it every {} seconds. Your next attack then takes {}% of full Health, {}% from a boss.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => cool(b,dt),shot:(g, o, b) => { if (b.t>0) return; b.t = val(b); o.gilded = true; Object.assign(bolt(g,o) ?? {},{c:'#ffd75a',r:7}) },
      hit:(g, o, b) => { if (!o.gilded) return; o.gilded = false; g.spark(o.x,o.y,'#ffd75a',o.r*2.4,.3,'burst'); pure(g,o,o.max*val(b,o.boss ? 2 : 1)/100) }}],
  ['haftladung','Haftladung','Sticky Charge',2900,{ad:28,ap:30},'kaugummi streichholz',
    'Jeder Angriff klebt eine Ladung an den Gegner. Fällt er oder kleben 8 an ihm, gehen sie hoch: je {35+3} % Schaden für alle daneben.','Every attack sticks a charge to the enemy. When it falls or carries 8 of them, they go off: {}% damage each to everyone nearby.',
    {hit:(g, o, b) => { if (o.hp<=0) return; o.charges = (o.charges || 0)+1; if (o.charges>7) burstAll(g,o,b) },kill:(g, o, b) => { if (o.charges) burstAll(g,o,b) }}],
  ['zwischenruf','Zwischenruf','Interjection',2800,{cr:20,as:15},'cr as',
    'Deine Crits brechen angekündigte Angriffe ab, bei einem Boss alle {8-0.5} Sekunden.','Your crits stop announced attacks, those of a boss every {} seconds.',
    {hit:(g, o, b, n, at, crit) => {
      if (!crit || o.hp<=0 || !g.warns.some(w => w.o===o && !w.leap) || o.boss && !again(o,'hushed',g.time,val(b))) return
      g.hush(o)
      g.word(o.x,o.y-o.r*1.6,'!','#ffdc94',26,.6)
    }}],
  ['kurbel','Kurbel','Crank',2900,{as:30,ad:12},'zahnrad as',
    'Im Stehen kurbelst du dich hoch: jede Sekunde {8+0.7} % mehr Attack Speed, bis zu 6-mal. Beim Laufen lässt es wieder nach.','Standing still you crank yourself up: {}% more Attack Speed every second, up to 6 times. It winds down while you walk.',
    {tick:(g, b, dt) => { b.w = clamp((b.w || 0)+(still(g) ? dt : -dt*2),0,6); const n = Math.floor(b.w); if (n!==(b.n || 0)) { b.n = n; g.dirty = true } },stat:(v, b) => { v.as += val(b)*(b.n || 0) }}],
  ['muenzwurf','Münzwurf','Coin Toss',2800,{ad:22,cr:15},'zielwasser cr',
    'Jeder Crit wirft eine Münze. Kopf: {50+4} % mehr Schaden. Zahl: etwa {4+0.4} Punkte für dich.','Every crit tosses a coin. Heads: {}% more damage. Tails: about {} points for you.',
    {dealt:(g, o, b, kind, n, crit) => {
      if (!crit || kind!=='aa') return
      if (g.chance(.5)) { if (o.hp>0) pure(g,o,n*val(b)/100) } else { g.gain(about(g,val(b,1))); g.spark(o.x,o.y-o.r,'#ffdc94',12,.25) }
    }}],
  ['klammeraffe','Klammeraffe','Clinging Monkey',2700,{ad:22,as:18},'ad as',
    'Ein Äffchen springt auf den Gegner, den du angreifst, und haut zweimal pro Sekunde zu: {30+3} % Schaden.','A little monkey jumps onto the enemy you attack and hits it twice a second: {}% damage.',
    {hit:(g, o, b) => { const p = own(g,b); if (p && o.hp>0) p.o = o },tick:(g, b) => mate(g,b,{kind:'thing',id:'klammeraffe',r:13,high:10,o:null,wait:0,tick:(g, p, dt) => {
      if (p.o && !g.ready(p.o)) p.o = g.near(p,170)[0] ?? null
      if (!p.o) return follow(g,p,dt,2.9,34)
      const {o} = p, k = Math.min(1,dt*9)
      p.x += (o.x+o.r*.5-p.x)*k
      p.y += (o.y-o.r*.5-p.y)*k
      if ((p.wait -= dt)>0 || dist(p,o)>o.r+24) return
      p.wait = .5
      g.harm(o,g.v.ad*val(b)/100,'item')
    }})}],
  ['mahngebuehr','Mahngebühr','Late Fee',2800,{ad:30,ha:10},'ad ha',
    'Wer nicht pünktlich fällt, zahlt drauf: Mit jeder Sekunde auf dem Feld nimmt ein Gegner {3+0.2} % mehr Schaden, bis zu {45+3} %, ein Boss die Hälfte davon.','Whoever does not fall on time pays extra: with every second on the field an enemy takes {}% more damage, up to {}%, a boss half of that.',
    {mul:(g, o, b) => 1+Math.min(val(b,1),o.age*val(b))/100*(o.boss ? .5 : 1)}],
  ['feuerwerk','Feuerwerk','Fireworks',2900,{ad:25,ap:25},'streichholz ad',
    'Jeder 10. Kill zündet eine Rakete. Sie explodiert dreimal dort, wo die meisten Gegner stehen.','Every 10th kill lights a rocket. It explodes three times where most enemies stand.',
    {kill:(g, o, b) => {
      if (!nth(b,10)) return
      g.say('rise')
      g.fx.push({kind:'rocket',x:g.hero.x,y:g.hero.y-20,end:.55,left:.55})
      ;['#ff8fc2','#ffe07a','#8fd0ff'].forEach((c, i) => later(g,.5+i*.32,() => {
        const x = thick(g)
        if (!x) return
        const p = g.point(x.x+(g.random()-.5)*50,x.y+(g.random()-.5)*50)
        g.fx.push({kind:'bloom',...p,r:88,c,end:.65,left:.65})
        g.say('boom')
        for (const o of g.near(p,88)) g.harm(o,smash(g)*.8*pow(b),'item')
      }))
    }},{count:b => [b.n || 0,10]}],
  ['sollbruchstelle','Sollbruchstelle','Breaking Point',3000,{ad:32,ha:10},'ad ha',
    'Bei 75, 50 und 25 % Health bricht ein Gegner an und verliert {5+0.5} % davon extra, ein Boss {1.8+0.2} %.','At 75, 50 and 25% Health an enemy cracks and loses another {}% of it, a boss {}%.',
    {after:(g, o, b) => {
      const n = o.cracks || 0
      if (n>2 || o.hp>o.max*(.75-n*.25)) return
      o.cracks = n+1
      g.spark(o.x,o.y,'#ffe0b8',o.r*2.2,.25,'burst')
      pure(g,o,o.max*val(b,o.boss ? 1 : 0)/100)
    }}],
  ['abrisskugel','Abrisskugel','Demolition Ball',3000,{ad:30,hp:200},'ad hp',
    'Eine schwere Kugel hängt an deiner Kette. Je schneller sie schwingt, desto härter trifft sie: bis zu {140+12} % Schaden.','A heavy ball hangs on your chain. The faster it swings, the harder it hits: up to {}% damage.',
    {tick:(g, b) => mate(g,b,{kind:'wreck',r:17,vx:0,vy:0,tick:(g, p, dt) => {
      const {hero} = g, d = dist(p,hero), a = angle(p,hero), reach = 76+hero.r, slow = Math.exp(-dt*.9)
      if (d>reach) { p.vx += Math.cos(a)*(d-reach)*36*dt; p.vy += Math.sin(a)*(d-reach)*36*dt }
      p.vx *= slow
      p.vy *= slow
      Object.assign(p,g.point(p.x+p.vx*dt,p.y+p.vy*dt,p.r))
      const v = Math.hypot(p.vx,p.vy)
      if (v<90) return
      for (const o of g.near(p,p.r)) if (again(o,'swung',g.time,.45)) { g.harm(o,g.v.ad*val(b)/100*Math.min(1,v/280),'item'); shove(g,o,Math.atan2(p.vy,p.vx),46); g.say('thump') }
    }})}],
  ['football','Football','Football',2800,{ad:28,ms:6},'ad ms',
    'Läufst du in den Ball, schießt du ihn. Er prallt unberechenbar ab und reißt alle um: {130+10} % Schaden.','Run into the ball and you kick it. It bounces off unpredictably and knocks everyone over: {}% damage.',
    {tick:(g, b) => mate(g,b,{kind:'thing',id:'football',r:14,x:g.hero.x+60,y:g.hero.y,vx:0,vy:0,tick:(g, p, dt) => {
      const {hero} = g, v = Math.hypot(p.vx,p.vy), d = dist(p,hero), send = (a, n) => { p.vx = Math.cos(a)*n; p.vy = Math.sin(a)*n }
      if (d<p.r+hero.r+6 && v<330 && speed(g)>40) { send(Math.atan2(hero.vy,hero.vx)+(g.random()-.5)*.2,660); g.say('thump') }
      else if (v<70 && d>150) send(angle(p,hero),130) // it rolls back to you
      const to = {x:p.x+p.vx*dt,y:p.y+p.vy*dt}, q = g.free(to.x,to.y,p.r), slow = Math.exp(-dt*.7)
      if (dist(to,q)>.5) send(angle(to,q)+(g.random()-.5)*1.6,Math.hypot(p.vx,p.vy)*.88) // nobody knows where to
      Object.assign(p,q)
      p.vx *= slow
      p.vy *= slow
      if (v>170) for (const o of g.near(p,p.r)) if (again(o,'tackled',g.time,.5)) { g.harm(o,g.v.ad*val(b)/100,'item'); g.stun(o,.6); g.say('thump') }
    }})}],
  ['wanderpokal','Wanderpokal','Challenge Cup',2800,{ad:30,cr:10},'ad cr',
    'Jeder neue Rekordtreffer gibt dir {1+0.1} % mehr Schaden für den ganzen Lauf, bis zu {30+3} %.','Every new record hit gives you {}% more damage for the whole run, up to {}%.',
    {dealt:(g, o, b, kind, n) => { if (n<(b.best || 0)*1.05) return; if (b.best) grow(g,b,1,30); b.best = Math.round(n) },more:(v, b) => { v.dmg *= 1+val(b)*(b.n || 0)/100 }},{count:b => [b.n || 0,30]}]
]),

// --- Magic ------------------------------------------------------------------------------------------------------
...row('magie',[
  ['kaffeekanne','Kaffeekanne','Coffee Pot',2700,{ap:40,ha:8},'wuerfelzucker ap',
    'Jede Fähigkeit macht dich 6 Sekunden lang wacher: {4+0.4} % mehr Move Speed, und Fähigkeiten laden {6+0.5} % schneller. Bis zu 5-mal.','Every ability wakes you up for 6 seconds: {}% more Move Speed, and abilities reload {}% faster. Up to 5 times.',
    {cast:(g, b) => { b.t = 6; grow(g,b,1,5) },tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) { b.n = 0; g.dirty = true } },stat:(v, b) => { v.ms += val(b)*(b.n || 0); v.ha += val(b,1)*(b.n || 0) }}],
  ['wetterhahn','Wetterhahn','Weathercock',2800,{ap:45,ar:10},'windrad regenschirm',
    'Jede Welle hat ihr eigenes Wetter, und es hilft nur dir: Sonne, Regen, Gewitter, Schnee oder Wind.','Every wave has its own weather, and it only helps you: sun, rain, thunder, snow or wind.',
    {wave:(g, b) => { b.n = Math.floor(g.random()*5); b.t = 1; g.hint = {...skies[b.n],to:g.time+2.6} },stat:(v, b) => { if (b.n===4) { v.ms += 14*pow(b); v.as += 14*pow(b) } },mul:(g, o, b) => b.n===0 ? 1+.16*pow(b) : 1,
      tick:(g, b, dt) => {
        if (g.wait || !(b.n>0 && b.n<4)) return
        if (b.n===1) return g.heal(.011*pow(b)*g.hero.max*dt,true)
        if (!every(b,dt,b.n===2 ? 2.2 : 1)) return
        if (b.n===3) { for (const o of alive(g)) g.chill(o,Math.min(.5,.2*pow(b)),1.2); return }
        const o = g.pick(alive(g))
        if (!o) return
        g.fx.push({kind:'bolt',x:o.x-18,y:o.y-150,tx:o.x,ty:o.y,c:'#bfe9ff',end:.28,left:.28,seed:g.random()})
        g.say('zap')
        g.blast(o.x,o.y,62,smash(g)*.8*pow(b),'item','#bfe9ff')
      }}],
  ['radiergummi','Radiergummi','Eraser',2600,{ap:45,ar:10},'ap ar',
    'Dein Q radiert die Geschosse in seiner Richtung weg. Für jedes ist es {0.2+0.02} Sekunden früher wieder bereit.','Your Q erases the shots in its direction. For each of them it is ready again {} seconds sooner.',
    {cast:(g, b, key) => {
      const {hero} = g, to = ahead(hero,hero.look,430), gone = key==='q' ? g.shots.filter(s => near(hero,to,s,s.r+44)) : []
      if (!gone.length) return
      g.shots = g.shots.filter(s => !gone.includes(s))
      for (const s of gone) g.spark(s.x,s.y,'#ffb9d2',s.r*2.4,.25)
      g.fx.push({kind:'streak',x:hero.x,y:hero.y,tx:to.x,ty:to.y,c:'#ffb9d2',wide:5,end:.25,left:.25})
      hero.cd.q -= gone.length*val(b)
    }}],
  ['wunschbrunnen','Wunschbrunnen','Wishing Well',2700,{ap:50},'ap ap',
    'Deine Fähigkeiten machen {22+2} % mehr Schaden. Jede wirft dafür 6 deiner Punkte in den Brunnen.','Your abilities deal {}% more damage. Each of them throws 6 of your points into the well for that.',
    {mul:(g, o, b, kind) => magic(kind) && g.purse>5 ? 1+val(b)/100 : 1,cast:g => { if (g.purse>5) g.purse -= 6 }}],
  ['lesezeichen','Lesezeichen','Bookmark',2700,{ap:42,ha:10},'ap ha',
    'Dein Q merkt sich, wen es zuletzt getroffen hat. Das nächste trifft diesen Gegner auch aus der Ferne: {60+5} % Schaden.','Your Q remembers whom it has hit last. The next one also hits that enemy from afar: {}% damage.',
    {skill:(g, o, b, n, key) => { if (key!=='q') return; if (g.page?.n!==g.chord.n) g.leaf = g.page; g.page = {o,n:g.chord.n} },
      cast:(g, b, key) => {
        const p = g.page?.n===g.chord.n ? g.leaf : g.page
        if (key==='q' && p && g.ready(p.o)) g.bolt(p.o,{first:false,r:6,speed:640,c:'#ff6fae',look:'ribbon',land:x => g.harm(x,g.qDamage()*val(b)/100,'item')})
      }}],
  ['buecherwurm','Bücherwurm','Bookworm',2600,{ap:30,ha:8},'ap ha',
    'Er frisst sich durch deine Akte: {1+0.1} Ability Power für jede Kombo, die du je gefunden hast, bis zu {90+8}.','It eats its way through your file: {} Ability Power for every combo you have ever found, up to {}.',
    {stat:(v, b, g) => { v.ap += Math.min(val(b,1),g.known.size*val(b)) }}],
  ['thermoschock','Thermoschock','Thermal Shock',3000,{ap:50},'ap ap',
    'Deine Fähigkeiten brennen und frieren abwechselnd. Wer beides abbekommt, verliert {9+0.8} % Health, ein Boss {2.5+0.2} %.','Your abilities burn and freeze in turn. Whoever gets both loses {}% Health, a boss {}%.',
    {cast:(g, b) => { b.k = !b.k },skill:(g, o, b) => {
      if (b.k) { o.iced = g.time+4; g.chill(o,.3,1.5) } else { o.lit = g.time+4; g.burn(o,.015,2) }
      if (!(o.iced>g.time && o.lit>g.time) || o.hp<=0) return
      o.iced = o.lit = 0
      g.spark(o.x,o.y,'#ffffff',o.r*2.6,.3,'burst')
      g.say('freeze')
      pure(g,o,o.max*val(b,o.boss ? 1 : 0)/100)
    }}],
  ['lavalampe','Lavalampe','Lava Lamp',2800,{ap:45,hp:100},'kerzenstummel seifenblase',
    'Alle {4-0.2} Sekunden steigt ein zäher Tropfen auf, treibt zum nächsten Gegner und platzt.','Every {} seconds a thick drop rises, drifts to the closest enemy and bursts.',
    {tick:(g, b, dt) => {
      if (g.wait || !alive(g).length || !every(b,dt,val(b))) return
      g.pets.push({kind:'lava',x:g.hero.x,y:g.hero.y-g.hero.r,r:13,left:7,life:7,tick:(g, p, dt) => {
        const o = g.near(p,1e4)[0]
        if (!o) return
        Object.assign(p,ahead(p,angle(p,o),Math.min(dist(p,o),110*dt)))
        if (dist(p,o)<o.r+p.r) p.left = 0
      },end:(g, p) => { g.say('pop'); g.blast(p.x,p.y,82,smash(g)*.85*pow(b),'item','#ff7ac0') }})
    }}],
  ['notenblatt','Notenblatt','Sheet Music',2700,{ap:42,as:12},'ap as',
    'Zwei verschiedene Fähigkeiten nacheinander klingen zusammen: Die zweite macht {30+2.5} % mehr Schaden. Auch Flash zählt.','Two different abilities in a row sound together: the second one deals {}% more damage. Flash counts too.',
    {mul:(g, o, b, kind) => magic(kind) && g.chord.last && g.chord.now!==g.chord.last ? 1+val(b)/100 : 1}],
  ['sternbild','Sternbild','Constellation',3000,{ap:50,ha:8},'gluehwuermchen kreide',
    'Bei jedem Q bleibt dort, wo du stehst, ein Stern zurück. Der dritte verbindet sie: {150+12} % deiner Ability Power für alle dazwischen.','With every Q a star stays behind where you stand. The third one connects them: {}% of your Ability Power to everyone in between.',
    {cast:(g, b, key) => {
      if (key!=='q') return
      const {x,y} = g.hero, stars = g.pets.filter(p => p.kind==='starlet' && p.left>0)
      if (stars.length<2) return void g.pets.push({kind:'starlet',x,y,r:9,left:10,life:10})
      const k = [...stars.slice(-2),{x,y}].map(({x,y}) => ({x,y}))
      for (const p of stars) p.left = 0
      g.fx.push({kind:'sky',x,y,k,c:'#cfe0ff',end:.55,left:.55})
      g.say('zap')
      for (const o of alive(g)) if (within(k,o)) g.harm(o,val(b)/100*g.v.ap,'item')
    }}],
  ['flaschenpost','Flaschenpost','Message in a Bottle',2700,{ap:40,ms:6},'angelhaken ap',
    'Alle {12-0.6} Sekunden wird eine Flasche angespült. Hebst du sie auf, sind Q und Flash sofort bereit.','Every {} seconds a bottle washes up. Pick it up and Q and Flash are ready at once.',
    {tick:(g, b, dt) => {
      if (g.wait || g.pets.some(p => p.id==='flaschenpost') || !every(b,dt,val(b))) return
      const q = ahead(g.hero,g.random()*TAU,140+g.random()*110)
      thing(g,'flaschenpost',g.free(q.x,q.y,16),12,{r:14,tick:(g, p) => {
        if (dist(p,g.hero)>g.hero.r+p.r+8) return
        p.left = 0
        g.hero.cd.q = g.hero.cd.d = 0
        g.spark(p.x,p.y,'#7ff0d6',44,.4)
        g.say('buy')
      }})
    }}],
  ['farbkasten','Farbkasten','Paint Box',2800,{ap:45,ha:8},'ap ha',
    'Dein Q wechselt die Farbe: Rot brennt, Blau bremst, Gelb springt weiter, Grün heilt dich.','Your Q changes its colour: red burns, blue slows, yellow jumps on, green heals you.',
    {skill:(g, o, b, n, key) => {
      if (key!=='q') return
      if (b.c!==g.chord.n) { b.c = g.chord.n; b.n = ((b.n ?? 3)+1)%4 }
      g.spark(o.x,o.y,['#ff7a7a','#7fb8ff','#ffe45c','#7fe08a'][b.n],o.r*2.1,.3,'burst')
      if (b.n===0) g.burn(o,.02*pow(b),3)
      else if (b.n===1) g.chill(o,Math.min(.6,.4*pow(b)),1.8)
      else if (b.n===2) { const x = g.near(o,220,o)[0]; if (x) g.chain(o,g.qDamage()*.4*pow(b),2,220,'item',.8,x) }
      else g.heal(.008*pow(b)*g.hero.max,true)
    }}],
  ['schreibmaschine','Schreibmaschine','Typewriter',2900,{ap:45,ha:10},'zahnrad ap',
    'Treffer deiner Fähigkeiten tippen Buchstaben. Steht das Wort da, schlagen alle fünf auf Gegner ein.','Hits of your abilities type letters. When the word is complete, all five of them strike enemies.',
    {skill:(g, o, b) => {
      if (g.typed>g.time) return
      const text = 'PHASE', n = b.n || 0
      g.typed = g.time+.25
      g.word(o.x,o.y-o.r-22,text[n],'#e7ddff',21,.7)
      b.n = (n+1)%5
      if (b.n) return
      for (let i = 0; i<5; i++) later(g,.15+i*.11,() => {
        const list = g.near(g.hero,560), x = list[i%(list.length || 1)]
        if (!x) return
        g.fx.push({kind:'type',x:x.x,y:x.y,text:text[i],end:.45,left:.45})
        g.blast(x.x,x.y,58,smash(g)*.55*pow(b),'item','#cbb8ff')
        g.say('hit')
      })
    }}],
  ['zylinderhut','Zylinderhut','Top Hat',2700,{ap:40,ms:6},'ap ms',
    'Wo du mit Flash losspringst, hoppelt ein Kaninchen davon. {2+0.15} Sekunden lang jagen es alle, dann knallt es.','Where you jump off with Flash, a rabbit hops away. Everyone hunts it for {} seconds, then it goes bang.',
    {flash:(g, b) => { const {from} = g.hero; g.pets.push({kind:'rabbit',bait:true,x:from.x,y:from.y,a:angle(g.hero,from),r:11,left:val(b),life:val(b),tick:(g, p, dt) => {
      const hop = Math.abs(Math.sin((p.life-p.left)*7)), q = ahead(p,p.a,(50+190*hop)*dt), at = g.free(q.x,q.y,14)
      if (dist(q,at)>.5) p.a += 2.1
      Object.assign(p,at,{hop})
    },end:(g, p) => { g.say('boom'); g.blast(p.x,p.y,102,smash(g)*.95*pow(b),'item','#ff8fc2') }}) }}],
  ['brennglas','Brennglas','Burning Glass',2900,{ap:48,ha:6},'ap ha',
    'Ein Lichtstrahl liegt auf dem stärksten Gegner in deiner Nähe und wird mit jeder Sekunde heißer.','A ray of light rests on the strongest enemy near you and gets hotter with every second.',
    {tick:(g, b) => mate(g,b,{kind:'lens',id:'brennglas',o:null,k:0,wait:0,tick:(g, p, dt) => {
      follow(g,p,dt,-2.3,42)
      if (!p.o || !g.ready(p.o) || dist(p.o,g.hero)>400) { p.o = g.near(g.hero,340).sort((a, c) => c.hp-a.hp)[0] ?? null; p.k = 0 }
      if (!p.o) return
      p.k = Math.min(1,p.k+dt/5)
      if ((p.wait -= dt)>0) return
      p.wait = .25
      g.harm(p.o,(3+.13*g.wave+.05*g.v.ad+.06*g.v.ap)*(1+3*p.k)*pow(b),'item')
    }})}],
  ['brieftaube','Brieftaube','Carrier Pigeon',2700,{ap:42,ms:4},'papierflieger briefmarke',
    'Alle {5-0.25} Sekunden bringt eine Taube dem entferntesten Gegner einen Brief. Er explodiert.','Every {} seconds a pigeon takes a letter to the enemy furthest away. It explodes.',
    {tick:(g, b, dt) => {
      if (g.wait || !alive(g).length || !every(b,dt,val(b))) return
      g.bolt(alive(g).sort((a, c) => dist(c,g.hero)-dist(a,g.hero))[0],{first:false,any:true,r:7,speed:390,c:'#ffffff',look:'dove',land:x => { g.say('boom'); g.blast(x.x,x.y,76,smash(g)*.9*pow(b),'item','#e8f0ff') }})
    }}],
  ['kettenbrief','Kettenbrief','Chain Letter',2900,{ap:48,ha:6},'briefmarke ap',
    'Wen dein Q trifft, der bekommt einen Brief. Fällt er in den nächsten 6 Sekunden, gehen zwei an andere Gegner, jedes Mal {20+2} % stärker.','Whoever your Q hits gets a letter. If that enemy falls within 6 seconds, two go to other enemies, {}% stronger every time.',
    {skill:(g, o, b, n, key) => { if (key==='q' && !(o.letter?.to>g.time)) o.letter = {to:g.time+6,n:0} },kill:(g, o, b) => {
      if (!(o.letter?.to>g.time)) return
      const n = Math.min(9,o.letter.n+1)
      for (const x of g.near(o,420,o).filter(x => !(x.letter?.to>g.time)).slice(0,2)) {
        x.letter = {to:g.time+6,n}
        g.bolt(x,{x:o.x,y:o.y,first:false,any:true,r:6,speed:460,c:'#fff3dc',look:'letter',land:x => g.harm(x,bite(g)*1.8*(1+val(b)/100)**n,'item')})
      }
    }}],
  ['kondensator','Kondensator','Capacitor',3000,{ap:50,ha:8},'dampfkessel ha',
    'Er speichert {10+1} % vom Schaden deiner Fähigkeiten. Deine Ult entlädt alles auf die Gegner in deiner Nähe.','It stores {}% of the damage of your abilities. Your ultimate releases all of it on the enemies near you.',
    {dealt:(g, o, b, kind, n) => { if (magic(kind)) b.n = Math.min(smash(g)*18,(b.n || 0)+n*val(b)/100) },cast:(g, b, key) => {
      if (key!=='r' || !(b.n>1)) return
      const {n} = b
      b.n = 0
      later(g,.35,() => {
        g.say('zap')
        for (const o of g.near(g.hero,290)) { g.fx.push({kind:'bolt',x:g.hero.x,y:g.hero.y,tx:o.x,ty:o.y,c:'#c9a6ff',end:.35,left:.35,seed:g.random()}); pure(g,o,n) }
      })
    }}],
  ['zugabe','Zugabe','Encore',2800,{ap:42,ha:10},'ap ha',
    'Nach deiner Ult lädt dein Q {8+0.6} Sekunden lang dreimal so schnell. Jeder Kill verlängert das um eine halbe Sekunde.','After your ultimate your Q reloads three times as fast for {} seconds. Every kill adds half a second.',
    {ready:b => b.t>0,cast:(g, b, key) => { if (key==='r') b.t = val(b) },kill:(g, o, b) => { if (b.t>0) b.t = Math.min(15,b.t+.5) },tick:(g, b, dt) => { if (!(b.t>0)) return; cool(b,dt); g.hero.cd.q -= 2*dt }}],
  ['aufklappbuch','Aufklappbuch','Pop-Up Book',2800,{ap:45,hp:100},'ap hp',
    'Jedes dritte Q klappt einen Turm aus Papier auf. Er schießt {4+0.3} Sekunden lang auf Gegner.','Every third Q folds out a paper tower. It shoots at enemies for {} seconds.',
    {cast:(g, b, key) => {
      if (key!=='q' || !nth(b,3)) return
      const q = ahead(g.hero,g.hero.look+2.6,46), at = g.free(q.x,q.y,16)
      g.pets.push({kind:'tower',...at,r:16,left:val(b),life:val(b),wait:.35,tick:(g, p, dt) => {
        const o = g.near(p,380)[0]
        if ((p.wait -= dt)>0 || !o) return
        p.wait = .38
        g.bolt(o,{x:p.x,y:p.y-30,first:false,r:4,speed:640,c:'#fff3dc',land:x => g.harm(x,bite(g)*1.15*pow(b),'item')})
      }})
    }}],
  ['taschenrechner','Taschenrechner','Pocket Calculator',3000,{ap:45,ha:10},'ap ha',
    'Er rundet jeden Treffer deiner Fähigkeiten auf: Aus 41 werden 50, aus 412 werden 500.|Dazu kommen {0+2} %.','It rounds up every hit of your abilities: 41 becomes 50, 412 becomes 500.|And {}% on top.',
    {round:(g, o, n, b, kind) => { if (!magic(kind) || n<1) return n; const k = 10**Math.floor(Math.log10(n)); return Math.ceil(n/k-1e-9)*k*(1+val(b)/100) }}],
  ['taschenlampe','Taschenlampe','Flashlight',2700,{ap:40,hp:100},'ap hp',
    'Du leuchtest dorthin, wohin du schaust. Wer im Licht steht, nimmt {15+1.5} % mehr Schaden.','You shine a light where you look. Whoever stands in it takes {}% more damage.',
    {mul:(g, o, b) => dist(o,g.hero)<330+o.r && Math.abs(wrap(angle(g.hero,o)-(g.hero.look ?? 0)))<.42+o.r/Math.max(40,dist(o,g.hero)) ? 1+val(b)/100 : 1,
      tick:(g, b) => mate(g,b,{kind:'torch',a:g.hero.look ?? 0,tick:(g, p, dt) => { Object.assign(p,{x:g.hero.x,y:g.hero.y}); p.a += wrap((g.hero.look ?? 0)-p.a)*Math.min(1,dt*10) }})}]
]),

// --- Defence ------------------------------------------------------------------------------------------------------
...row('tank',[
  ['bandsalat','Bandsalat','Tape Tangle',2700,{hp:250,ar:20},'wollknaeuel ar',
    'Wer dich trifft, verheddert sich im Band und hängt {1+0.1} Sekunden fest.','Whoever hits you gets tangled up in the tape and is stuck for {} seconds.',
    {wounded:(g, b, o) => { if (o && g.ready(o) && again(o,'taped',g.time,3)) { g.stun(o,val(b)); o.tape = g.time+val(b) } }}],
  ['airbag','Airbag','Airbag',2900,{hp:300,ar:15},'seifenblase ar',
    'Nimmt dir ein Treffer mehr als 18 % Health, geht er auf: Alle fliegen weg, und {1+0.1} Sekunden lang trifft dich nichts. Alle 12 Sekunden.','If a hit takes more than 18% Health, it goes off: everyone flies away and nothing hits you for {} seconds. Every 12 seconds.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => cool(b,dt),wounded:(g, b) => {
      if (b.t>0 || g.blows.at(-1).n<.18*g.hero.max) return
      b.t = 12
      safe(g,val(b))
      g.say('thump')
      g.spark(g.hero.x,g.hero.y,'#f4f1ff',190,.4,'burst')
      for (const o of g.near(g.hero,200)) shove(g,o,angle(g.hero,o),160,720)
    }}],
  ['stoppschild','Stoppschild','Stop Sign',2800,{ar:40,hp:100},'ar ar',
    'Angriffe aus nächster Nähe machen {35+2} % weniger Schaden, und der Gegner steht {1+0.1} Sekunden still.','Attacks from close by deal {}% less damage, and the enemy stands still for {} seconds.',
    {hurt:(g, n, b, o, shot) => {
      if (!o || shot || dist(o,g.hero)>o.r+g.hero.r+75) return n
      if (again(o,'halted',g.time,4)) g.stun(o,val(b,1))
      return n*(1-val(b)/100)
    }}],
  ['versicherungspolice','Versicherungspolice','Insurance Policy',2500,{hp:200,rg:2},'pflaster briefmarke',
    'Jeder Treffer, den du einsteckst, bringt dir {20+2} Punkte und 2 mehr für jede Welle.','Every hit you take brings you {} points, and 2 more for every wave.',
    {wounded:(g, b) => { g.gain(val(b)+2*g.wave,g.hero.x,g.hero.y-g.hero.r*4) }}],
  ['vogelscheuche','Vogelscheuche','Scarecrow',2800,{hp:300,ar:12},'wollknaeuel hp',
    'Trifft dich etwas unter halber Health, steht eine Vogelscheuche für dich ein. {3+0.2} Sekunden lang greifen alle sie an. Alle 14 Sekunden.','If something hits you below half Health, a scarecrow stands in for you. Everyone attacks it for {} seconds. Every 14 seconds.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => cool(b,dt),wounded:(g, b) => {
      if (b.t>0 || life(g)>.5) return
      b.t = 14
      thing(g,'vogelscheuche',g.hero,val(b),{r:19,bait:true})
      safe(g,.6)
      g.say('rise')
    }}],
  ['stehaufmaennchen','Stehaufmännchen','Roly-Poly Toy',2900,{hp:350},'pflaster hp',
    'Trifft dich danach {3-0.15} Sekunden lang nichts, bekommst du {50+4} % vom letzten Treffer zurück.','If nothing else hits you for {} seconds, you get back {}% of the last hit.',
    {wounded:(g, b) => { b.n = Math.round(g.blows.at(-1).n); b.t = val(b) },tick:(g, b, dt) => { if (!b.n || (b.t -= dt)>0) return; g.heal(b.n*val(b,1)/100); b.n = 0 }}],
  ['rueckendeckung','Rückendeckung','Safe Cover',2700,{hp:200,ar:25},'hp ar',
    'Neben einem Felsen nimmst du {35+2} % weniger Schaden.','Next to a rock you take {}% less damage.',
    {tick:lean,hurt:(g, n, b) => g.lean ? n*(1-val(b)/100) : n}],
  ['rettungsring','Rettungsring','Life Ring',2800,{hp:300,ms:4},'seifenblase hp',
    'Fällst du unter 30 % Health, zieht er dich an den sichersten Platz und heilt {15+1.5} %. Alle 25 Sekunden.','If you fall below 30% Health, it pulls you to the safest place and heals {}%. Every 25 seconds.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => cool(b,dt),low:(g, b) => {
      if (b.t>0) return
      b.t = 25
      const p = calmest(g)
      g.goal = null
      g.hero.dash = null
      g.hero.pull = {...p,speed:950,left:.7,stop:8}
      safe(g,.9)
      g.fx.push({kind:'streak',x:g.hero.x,y:g.hero.y,tx:p.x,ty:p.y,c:'#ffb0b0',end:.4,left:.4})
      g.say('charge')
      g.heal(val(b)/100*g.hero.max)
    }}],
  ['mosaik','Mosaik','Mosaic',2700,{hp:150,ad:8,ap:12},'hp ad',
    'Für jede Art von Item, die du trägst, machst du {3+0.3} % mehr Schaden und hast {4+0.4} % mehr Health.','For every kind of item you carry, you deal {}% more damage and have {}% more Health.',
    {more:(v, b, g) => { const n = new Set(inside(g.bag).map(x => byId[x.id].k)).size; v.dmg *= 1+val(b)*n/100; v.hp *= 1+val(b,1)*n/100 }}],
  ['fanghandschuh','Fanghandschuh','Catcher’s Mitt',2800,{ar:30,hp:150},'regenschirm ar',
    'Alle {6-0.3} Sekunden fängst du ein Geschoss und wirfst es zurück.','Every {} seconds you catch a shot and throw it back.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => cool(b,dt),hurt:(g, n, b, o, shot) => {
      if (!shot || b.t>0) return n
      b.t = val(b)
      const x = o && g.ready(o) ? o : g.near(g.hero,700)[0]
      if (x) g.bolt(x,{first:false,r:7,speed:800,c:'#ffe0b8',land:x => { g.say('hit'); g.harm(x,smash(g)*1.2*pow(b),'item') }})
      return 0
    }}],
  ['hamsterbacken','Hamsterbacken','Hamster Cheeks',2800,{hp:250,rg:3},'wuerfelzucker hp',
    'Heilung, die du nicht brauchst, wandert in die Backen, bis zu {60+5} % deiner Health. Unter halber Health bekommst du sie zurück.','Healing that you do not need goes into the cheeks, up to {}% of your Health. Below half Health you get it back.',
    {spill:(g, b, n) => { b.n = Math.min(g.hero.max*val(b)/100,(b.n || 0)+n) },tick:(g, b, dt) => {
      if (!(b.n>1) || life(g)>=.5 && !b.on) { b.on = false; return }
      b.on = life(g)<.75
      const n = Math.min(b.n,g.hero.max*.22*dt)
      b.n -= n
      g.heal(n,true)
    }}],
  ['haaresbreite','Haaresbreite','Hair’s Breadth',2700,{hp:150,ms:8},'rennfahne hp',
    'Verfehlt dich etwas nur knapp, heilst du {3+0.3} % und machst 3 Sekunden lang {20+2} % mehr Schaden.','When something barely misses you, you heal {}% and deal {}% more damage for 3 seconds.',
    {close:(g, b) => { if (b.t>2.5) return; b.t = 3; g.heal(val(b)/100*g.hero.max); g.spark(g.hero.x,g.hero.y,'#ffe07a',40,.3) },tick:(g, b, dt) => cool(b,dt),mul:(g, o, b) => b.t>0 ? 1+val(b,1)/100 : 1}],
  ['schuldschein','Schuldschein','IOU',2700,{hp:300},'hp hp',
    'Statt zu fallen zahlst du 1500 Punkte und stehst mit {40+4} % Health wieder auf. Jedes Mal kostet es 1500 mehr.','Instead of falling you pay 1500 points and stand up again with {}% Health. Every time it costs 1500 more.',
    {save:(g, b) => {
      const price = 1500*((b.n || 0)+1)
      if (g.purse<price) return false
      g.purse -= price
      b.n = (b.n || 0)+1
      g.hero.hp = g.hero.max*val(b)/100
      safe(g,2)
      g.show('schuldschein')
      g.say('sell')
      g.spark(g.hero.x,g.hero.y,'#ffdc94',200,.5)
      return true
    }}],
  ['kuckucksuhr','Kuckucksuhr','Cuckoo Clock',2900,{hp:250,ha:10},'zahnrad aufziehmaus',
    'Alle {15-0.7} Sekunden ruft der Kuckuck: Du heilst {10+1} %, und Gegner in der Nähe laufen davon.','Every {} seconds the cuckoo calls: you heal {}%, and enemies nearby run away.',
    {tick:(g, b, dt) => {
      if (g.wait || !alive(g).length || !every(b,dt,val(b))) return
      g.show('kuckucksuhr')
      g.say('phase')
      g.heal(val(b,1)/100*g.hero.max)
      for (const o of g.near(g.hero,260)) g.scare(o,1.5)
    }}],
  ['brummkreisel','Brummkreisel','Spinning Top',2800,{ar:25,ms:8},'windrad zahnrad',
    'Solange du läufst, prallen {25+2} % aller Geschosse an dir ab.','While you walk, {}% of all shots bounce off you.',
    {hurt:(g, n, b, o, shot) => { if (!shot || speed(g)<60 || !g.chance(val(b)/100)) return n; g.spark(g.hero.x,g.hero.y,'#7fe0d0',46,.3); return 0 }}],
  ['rucksack','Rucksack','Backpack',2400,{hp:200,ms:4},'hp ms',
    'Das nächste große Item, das du bekommst, kommt hinein. Es braucht keinen eigenen Platz, ist eine Stufe besser und gibt dir {6+1} % mehr Health.','The next large item you get goes inside. It needs no place of its own, is one step better and gives you {}% more Health.',
    {more:(v, b) => { if (b.mate) v.hp *= 1+val(b)/100 }},{holds:true}],
  ['springteufel','Springteufel','Jack-in-the-Box',2700,{hp:250,as:12},'gummiband zahnrad',
    'Kommt dir ein Gegner zu nahe, springt er heraus und boxt ihn weg. Alle {3-0.15} Sekunden.','If an enemy gets too close, it pops out and punches the enemy away. Every {} seconds.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => {
      cool(b,dt)
      const o = !(b.t>0) && g.near(g.hero,56)[0]
      if (!o) return
      b.t = val(b)
      const a = angle(g.hero,o)
      g.fx.push({kind:'spring',x:g.hero.x,y:g.hero.y,a,d:dist(g.hero,o),end:.4,left:.4})
      g.say('thump')
      g.harm(o,bite(g)*1.8*pow(b),'item')
      g.stun(o,.35)
      shove(g,o,a,190,760)
    }}],
  ['gegenpol','Gegenpol','Opposite Pole',2800,{ar:30,hp:150},'ar hp',
    'Geschosse machen einen Bogen um dich.','Shots curve around you.',
    {tick:(g, b, dt) => {
      for (const s of g.shots) {
        const d = dist(s,g.hero)
        if (d>130) continue
        const a = Math.atan2(s.vy,s.vx), off = wrap(angle(s,g.hero)-a), v = Math.hypot(s.vx,s.vy)
        if (Math.abs(off)>1.3) continue
        const n = a-(Math.sign(off) || 1)*1.9*pow(b)*(1.15-d/130)*dt
        s.vx = Math.cos(n)*v
        s.vy = Math.sin(n)*v
      }
    },aura:g => ({r:100,c:'#8fc8ff',faint:true})}],
  ['matroschka','Matroschka','Matryoshka',3200,{hp:350},'hp hp',
    'Du steckst in drei Schalen. Unter 30 % Health platzt eine: Du heilst {12+1} %, eine Sekunde lang trifft dich nichts, und du wirst kleiner und schneller. Im Shop sind alle wieder da.','You are inside three shells. Below 30% Health one of them breaks: you heal {}%, nothing hits you for one second, and you get smaller and faster. In the shop all of them are back.',
    {tick:(g, b, dt) => cool(b,dt),low:(g, b) => {
      if (b.n>2 || b.t>0) return
      b.n = (b.n || 0)+1
      b.t = 3
      safe(g,1)
      g.heal(val(b)/100*g.hero.max)
      g.fx.push({kind:'bits',x:g.hero.x,y:g.hero.y,c:'#e0524f',r:20,n:12,end:.55,left:.55,seed:g.random()})
      g.say('pop')
      g.dirty = true
    },more:(v, b) => { v.size *= .87**(b.n || 0); v.ms += 6*(b.n || 0) },shop:(g, b, aside) => { if (!aside) b.n = 0 }},{count:b => [3-(b.n || 0),3]}],
  ['spinnennetz','Spinnennetz','Spider Web',2700,{hp:250,ar:18},'hp ar',
    'Zwischen den nächsten Felsen spannen sich Netze. Wer hindurchläuft, hängt {1.2+0.1} Sekunden fest.','Webs stretch between the closest rocks. Whoever runs through them is stuck for {} seconds.',
    {tick:(g, b) => mate(g,b,{kind:'webs',k:[],tick:(g, p) => {
      if (p.of1!==g.rocks) { // new rocks, new webs
        p.of1 = g.rocks
        const pairs = g.rocks.flatMap((a, i) => g.rocks.slice(i+1).map(c => [a,c])).sort((x, y) => dist(...x)-dist(...y))
        p.k = pairs.filter((q, i) => !i || i<3 && dist(...q)<310)
      }
      for (const [a,c] of p.k) for (const o of g.foes) if (g.ready(o) && !o.fly && !o.boss && !(o.air>0) && near(a,c,o,o.r*.6) && again(o,'webbed',g.time,6)) { g.stun(o,val(b)); g.spark(o.x,o.y,'#f4f1ff',o.r*2,.25) }
    }})}]
]),

// --- With a key -----------------------------------------------------------------------------------------------------
...row('koennen',[
  ['rueckfahrkarte','Rückfahrkarte','Return Ticket',2600,{ap:25,ms:8},'ap ms',
    'Setzt eine Marke. Drückst du in den nächsten 6 Sekunden noch einmal, bist du wieder dort und verletzt alle auf dem Weg.','Sets a mark. Press again within 6 seconds and you are back there and hurt everyone on the way.',
    {use:(g, b) => {
      const p = g.pets.find(p => p.id==='rueckfahrkarte')
      if (!p) { thing(g,'rueckfahrkarte',g.hero,6,{r:14,flat:true}); g.say('q'); return false }
      const from = {x:g.hero.x,y:g.hero.y}
      for (const o of g.along(from,p,26)) g.harm(o,smash(g)*1.25*pow(b),'item')
      Object.assign(g.hero,g.free(p.x,p.y,g.hero.r))
      g.fx.push({kind:'streak',...from,tx:g.hero.x,ty:g.hero.y,c:'#ffdc94',wide:1.8,end:.3,left:.3})
      g.goal = null
      safe(g,.4)
      p.left = 0
    }},{key:'we',cd:12,sound:'rewind'}],
  ['fernbedienung','Fernbedienung','Remote Control',2800,{ap:30,ha:10},'ap ha',
    'Wechselt bei jedem Drücken: Pause hält alle {1.5+0.1} Sekunden an, Stumm löscht alle Geschosse, Vorspulen macht dich {3+0.2} Sekunden lang viel schneller.','Changes with every press: Pause stops everyone for {} seconds, Mute deletes all shots, Fast Forward makes you much faster for {} seconds.',
    {use:(g, b) => {
      const n = b.n || 0
      b.n = (n+1)%3
      g.hint = {...[{de:'Pause',en:'Pause'},{de:'Stumm',en:'Mute'},{de:'Vorspulen',en:'Fast Forward'}][n],to:g.time+1}
      if (n===0) g.pets.push({kind:'stop',x:0,y:0,left:val(b)})
      else if (n===1) { for (const s of g.shots) g.spark(s.x,s.y,'#e7ddff',s.r*2,.25); g.shots = [] }
      else { b.t = val(b,1); g.dirty = true }
    },tick:(g, b, dt) => { if (b.t>0 && (b.t -= dt)<=0) g.dirty = true },stat:(v, b) => { if (b.t>0) { v.ms += 60; v.as += 60 } }},{key:'we',cd:18,sound:'rewind'}],
  ['popcornmaschine','Popcornmaschine','Popcorn Machine',2600,{ap:25,ad:12},'streichholz wuerfelzucker',
    '{4+0.3} Sekunden lang springt Popcorn aus dir in alle Richtungen.','For {} seconds popcorn jumps out of you in all directions.',
    {use:(g, b) => { let wait = 0; g.pets.push({kind:'corn',x:0,y:0,left:val(b),tick:(g, p, dt) => {
      if ((wait -= dt)>0) return
      wait = .11
      g.shoot(g.random()*TAU,{n:bite(g)*1.1*pow(b),key:'item',r:6,speed:470,left:.55,c:'#fff3c9',look:'corn',loud:true})
      if (g.chance(.4)) g.say('pop')
    }}) }},{key:'we',cd:14,sound:'pop'}],
  ['felsenwurf','Felsenwurf','Rock Throw',2600,{ad:20,hp:150},'ad hp',
    'Der nächste Felsen rollt in deine Richtung und überrollt alle im Weg.','The closest rock rolls in your direction and runs over everyone in the way.',
    {use:(g, b, pos) => {
      const k = [...g.rocks].sort((x, y) => dist(x,g.hero)-dist(y,g.hero))[0]
      if (!k) return false
      const a = dist(k,pos)>1 ? angle(k,pos) : 0, met = new Set()
      let way = 0
      g.pets.push({kind:'roll',x:k.x,y:k.y,left:1.3,tick:(g, p, dt) => {
        const q = g.point(k.x+Math.cos(a)*440*dt,k.y+Math.sin(a)*440*dt,k.r+4), step = dist(q,k)
        if (!g.rocks.includes(k) || step<100*dt || (way += step)>430 || g.rocks.some(x => x!==k && dist(x,q)<x.r+k.r+24)) { p.left = 0; return }
        Object.assign(k,q)
        for (const o of g.near(k,k.r+4)) if (!met.has(o)) { met.add(o); g.harm(o,smash(g)*1.6*pow(b),'item'); shove(g,o,a+(g.random()<.5 ? .9 : -.9),70) }
      }})
    }},{key:'we',cd:10,sound:'thump'}],
  ['rochade','Rochade','Castling',2500,{ar:20,ms:6},'ar ms',
    'Du tauschst den Platz mit einem Gegner. Was dort gleich einschlägt, trifft jetzt ihn.','You swap places with an enemy. Whatever is about to strike there now hits that enemy.',
    {use:(g, b, pos) => {
      const o = g.near(pos,320).find(o => !o.boss && !o.still && !o.parts), {hero} = g
      if (!o) return false
      const from = {x:hero.x,y:hero.y}
      for (const w of g.warns) if (w.hit && w.kind!=='fan' && g.touches(w,from,hero.r)) later(g,w.left,() => { if (g.ready(o)) g.harm(o,smash(g)*1.8*pow(b),'item') })
      Object.assign(hero,g.free(o.x,o.y,hero.r))
      Object.assign(o,g.free(from.x,from.y,o.r))
      g.goal = null
      g.stun(o,1)
      safe(g,.3)
      g.fx.push({kind:'streak',...from,tx:hero.x,ty:hero.y,c:'#cfe0ff',end:.3,left:.3})
      g.harm(o,smash(g)*.8*pow(b),'item')
    }},{key:'we',cd:10,sound:'flash'}],
  ['staubsauger','Staubsauger','Vacuum Cleaner',2600,{ap:25,ar:20},'ap ar',
    'Saugt {2+0.15} Sekunden lang alle Geschosse in deiner Nähe auf und spuckt sie danach auf die Gegner.','Sucks up all shots near you for {} seconds, then spits them at the enemies.',
    {use:(g, b) => { let n = 0; g.pets.push({kind:'suck',x:g.hero.x,y:g.hero.y,r:230,left:val(b),tick:(g, p, dt) => {
      Object.assign(p,{x:g.hero.x,y:g.hero.y})
      g.shots = g.shots.filter(s => {
        const d = dist(s,p)
        if (d>p.r) return true
        if (d<44) { n++; g.spark(s.x,s.y,s.c,12,.18); return false }
        const a = angle(s,p), v = Math.max(300,s.speed || 0)
        s.vx += (Math.cos(a)*v-s.vx)*Math.min(1,dt*7)
        s.vy += (Math.sin(a)*v-s.vy)*Math.min(1,dt*7)
        return true
      })
    },end:g => {
      const list = g.near(g.hero,700)
      for (let i = 0; i<Math.min(24,n)+4 && list.length; i++) g.bolt(list[i%list.length],{first:false,any:true,r:5,speed:560+i*14,c:'#bfe9ff',land:x => g.harm(x,bite(g)*1.1*pow(b),'item')})
      g.say('shoot')
    }}) }},{key:'we',cd:14,sound:'charge'}],
  ['luftpost','Luftpost','Air Mail',2500,{hp:100,ms:6},'papierflieger briefmarke',
    'Ein Paket fällt vom Himmel. Darin ist ein Herz, ein Kern, Punkte oder eine Bombe für die Gegner.','A parcel falls from the sky. It holds a heart, a core, points or a bomb for the enemies.',
    {use:(g, b, pos, a) => {
      const x = g.random(), o = x>=.72 && thick(g), q = ahead(g.hero,a,70), p = o ? {x:o.x,y:o.y} : g.free(q.x,q.y,12)
      g.fx.push({kind:'drop',id:'luftpost',...p,slow:true,end:.7,left:.7})
      later(g,.68,() => {
        if (x<.36) g.gems.push({kind:'heart',heal:.13*pow(b),...p,left:12})
        else if (x<.48) g.gems.push({...p,left:12})
        else if (x<.72 || !o) g.gain((40+5*g.wave)*pow(b),p.x,p.y-14)
        else { g.say('boom'); g.blast(p.x,p.y,120,smash(g)*1.9*pow(b),'item','#ffb36b') }
      })
    }},{key:'we',cd:16,sound:'rise'}],
  ['regieklappe','Regieklappe','Clapperboard',2800,{ad:20,ap:30},'ad ap',
    'Wiederholt die letzten 4 Sekunden: Alle bekommen {50+4} % vom Schaden aus dieser Zeit noch einmal ab.','Repeats the last 4 seconds: everyone takes {}% of the damage from that time once more.',
    {dealt:(g, o, b, kind, n) => { o.takes = [...(o.takes ?? []).filter(x => g.time-x.t<4),{t:g.time,n}].slice(-60) },use:(g, b) => {
      const list = alive(g).map(o => [o,(o.takes ?? []).filter(x => g.time-x.t<4).reduce((n, x) => n+x.n,0)]).filter(([,n]) => n>1)
      if (!list.length) return false
      for (const [o,n] of list) { o.takes = []; g.spark(o.x,o.y,'#ffffff',o.r*2.4,.3,'burst'); pure(g,o,n*val(b)/100) }
    }},{key:'we',cd:16,sound:'drum'}],
  ['kartentrick','Kartentrick','Card Trick',2500,{ad:12,ap:20},'ad ap',
    'Zieht eine Karte: Herz heilt dich, Pik trifft alle in der Nähe, Karo bringt Punkte, Kreuz hält alle kurz fest.','Draws a card: hearts heal you, spades hit everyone nearby, diamonds bring points, clubs hold everyone for a moment.',
    {use:(g, b) => {
      const {hero} = g, n = Math.floor(g.random()*4)
      g.fx.push({kind:'card',x:hero.x,y:hero.y,n,end:1,left:1})
      if (n===0) g.heal(.12*pow(b)*hero.max)
      else if (n===1) g.blast(hero.x,hero.y,230,smash(g)*1.15*pow(b),'item','#d8d6ea')
      else if (n===2) g.gain((35+4*g.wave)*pow(b),hero.x,hero.y-30)
      else for (const o of g.near(hero,280)) g.stun(o,1.2*pow(b))
    }},{key:'we',cd:9,sound:'roll'}],
  ['rote-karte','Rote Karte','Red Card',2700,{ad:15,ha:10},'trillerpfeife kreide',
    'Stellt einen Gegner vom Platz, aber ohne Punkte für dich. Elite-Gegner verlieren ein Drittel ihrer Health, Bosse {8+0.8} %.','Sends an enemy off the field, but without points for you. Elite enemies lose a third of their Health, bosses {}%.',
    {use:(g, b, pos) => {
      const o = g.near(pos,420)[0]
      if (!o) return false
      g.fx.push({kind:'card',x:o.x,y:o.y,n:4,end:1,left:1})
      if (o.boss) pure(g,o,o.max*val(b)/100)
      else if (o.elite) pure(g,o,o.max/3)
      else { g.spark(o.x,o.y,'#ff5f6f',o.r*2.6,.35); g.vanish(o) }
    }},{key:'we',cd:25,sound:'block'}],
  ['geisterzug','Geisterzug','Ghost Train',3600,{ad:20,ap:30},'ad ap',
    'Ein Zug rast dreimal über das Feld und überfährt alle Gegner auf den Schienen.','A train races across the field three times and runs over all enemies on the rails.',
    {use:(g, b) => { const rails = []; for (let i = 0; i<3; i++) later(g,i*.75,() => {
      // Every time on other rails, first where most of them stand
      const free = y => rails.every(r => Math.abs(r-y)>64), spots = [thick(g,90),...alive(g)].filter(Boolean).map(o => clamp(o.y,40,g.height-40))
      const y = spots.find(free) ?? [.5,.25,.75,.1,.9].map(k => k*g.height).find(free) ?? 60, way = i%2 ? -1 : 1, met = new Set()
      rails.push(y)
      g.say('charge')
      g.pets.push({kind:'train',x:way>0 ? -260 : g.width+260,y,way,r:32,left:(g.width+620)/1000,life:(g.width+620)/1000,tick:(g, p, dt) => {
        const from = {x:p.x-way*170,y}
        p.x += way*1000*dt
        for (const o of g.along(from,p,p.r)) if (!met.has(o)) { met.add(o); g.harm(o,smash(g)*2.1*pow(b),'item'); g.stun(o,.5); g.say('thump') }
      }})
    }) }},{key:'r',cd:45,sound:'ult'}],
  ['flutwelle','Flutwelle','Tidal Wave',3600,{ap:50},'ap ap',
    'Eine Welle rollt vom Rand über das ganze Feld, löscht alle Geschosse und reißt die Gegner mit.','A wave rolls from the edge across the whole field, wipes out all shots and sweeps the enemies along.',
    {use:(g, b, pos) => {
      const way = pos.x>=g.hero.x ? 1 : -1, met = new Set()
      g.pets.push({kind:'flood',x:way>0 ? -40 : g.width+40,y:0,way,left:(g.width+120)/430,tick:(g, p, dt) => {
        p.x += way*430*dt
        g.shots = g.shots.filter(s => Math.abs(s.x-p.x)>34)
        for (const o of alive(g)) {
          if ((o.x-p.x)*way>o.r+20 || (o.x-p.x)*way<-70) continue
          if (!met.has(o)) { met.add(o); g.harm(o,smash(g)*1.9*pow(b),'item'); g.chill(o,.4,2) }
          if (!o.boss && !o.still && o.hp>0) Object.assign(o,g.free(o.x+way*260*dt,o.y,o.r))
        }
      }})
    }},{key:'r',cd:45,sound:'ult'}],
  ['wegweiser','Wegweiser','Signpost',2500,{hp:150,ha:8},'hp ha',
    'Stellt 10 Sekunden lang ein Schild auf. Wer daran vorbeikommt, läuft {3+0.2} Sekunden in die falsche Richtung.','Puts up a sign for 10 seconds. Whoever passes it walks the wrong way for {} seconds.',
    {use:(g, b, pos, a) => {
      const q = ahead(g.hero,a,Math.min(220,dist(g.hero,pos)))
      thing(g,'wegweiser',g.free(q.x,q.y,18),10,{r:18,tick:(g, p) => { for (const o of g.near(p,64)) if (!o.boss && again(o,'misled',g.time,7)) { g.scare(o,val(b)); g.word(o.x,o.y-o.r*1.7,'?','#ffe0b8',22,.7) } }})
    }},{key:'we',cd:14,sound:'thump'}],
  ['sofortbild','Sofortbild','Instant Photo',2600,{ap:30,cr:8},'ap cr',
    'Wer vor dir steht, landet für {3+0.2} Sekunden auf dem Foto. Danach fehlen ihm {14+1.5} % Health. Ein Boss wird nur geblendet.','Whoever stands in front of you is caught in the photo for {} seconds. After that {}% of its Health is missing. A boss is only dazzled.',
    {use:(g, b, pos, a) => {
      const list = g.near(g.hero,320).filter(o => Math.abs(wrap(angle(g.hero,o)-a))<.55)
      if (!list.length) return false
      g.fx.push({kind:'flash',x:g.hero.x,y:g.hero.y,a,r:320,end:.35,left:.35})
      for (const o of list) o.boss || o.still || o.kind.count===2 ? g.stun(o,1.5) : g.away(o,val(b),o => { g.spark(o.x,o.y,'#ffffff',o.r*2.4,.3); pure(g,o,o.max*val(b,1)/100) })
      if (list.some(o => o.away)) g.show('sofortbild')
    }},{key:'we',cd:15,sound:'snipe'}]
]),

// --- Prismatic ----------------------------------------------------------------------------------------------------------
...row('prisma',[
  ['joker','Joker','Joker',4500,{ad:20,ap:30,hp:150},'',
    'Er springt für ein fehlendes Item ein: Zwei Kombos, denen nur noch eins fehlt, wirken schon, und zwar die stärksten. Jede deiner Kombos gibt dir {1+0.5} % mehr Schaden.','It stands in for a missing item: two combos that lack only one already work, the strongest ones. Each of your combos gives you {}% more damage.',
    {more:(v, b, g) => { v.dmg *= 1+val(b)*g.pairs.length/100 }}],
  ['leihausweis','Leihausweis','Library Card',4500,{ad:15,ap:25,hp:150},'',
    'In jedem Shop leihst du ein anderes großes Item aus. Es wirkt bis zum nächsten Shop und zählt auch für Kombos.| Es ist dann auf +{0+1}.','In every shop you borrow another large item. It works until the next shop and also counts for combos.| It is at +{} then.',
    {get:borrow,shop:(g, b, aside) => { if (!aside) borrow(g,b) }},{lends:true}],
  ['verstaerker','Verstärker','Amplifier',4500,{ad:20,ap:30},'',
    'Alle deine Kombos wirken doppelt, und was sie treffen, treffen sie {10+5} % härter.','All of your combos work twice, and what they hit they hit {}% harder.',{stat:(v, b) => { v.amp += val(b) }}],
  ['chamaeleon','Chamäleon','Chameleon',4500,{hp:100},'',
    'Es ahmt dein teuerstes Item nach, und zwar auf +{3+1}. Prismatische Items, Schuhe und Items mit Taste mag es nicht.','It imitates your most expensive item, at +{}. It does not like prismatic items, boots and items with a key.',
    {copy:(g, b) => {
      const best = inside(g.bag).filter(x => { const i = byId[x.id]; return !x.lent && !['prisma','teil','klein'].includes(i.k) && !i.key && !i.boot && !i.holds && !i.on.get }).sort((x, y) => byId[y.id].p-byId[x.id].p)[0]
      if (best?.id!==b.mate?.id) b.mate = best && {id:best.id,lent:true}
      if (b.mate) b.mate.up = val(b)
    }},{lends:true}],
  ['schachuhr','Schachuhr','Chess Clock',4500,{ap:40,ha:20,ad:20},'',
    'Stehst du still, läuft die Zeit für alle anderen {35+2} % langsamer.','While you stand still, time runs {}% slower for everyone else.',
    {tick:(g, b) => { if (still(g)) g.drag *= 1-val(b)/100 },aura:g => still(g) ? {r:g.hero.r*3.2,c:'#cfe0ff'} : null}],
  ['perpetuum-mobile','Perpetuum Mobile','Perpetual Motion',4500,{ha:20,ad:25,ap:30},'',
    'Mit jedem Kill sind alle deine Fähigkeiten {0.5+0.05} Sekunden früher bereit, auch Flash und die Ult.','With every kill all of your abilities are ready {} seconds sooner, Flash and the ultimate too.',
    {kill:(g, o, b) => { for (const k in g.hero.cd) if (k!=='aa') g.hero.cd[k] -= val(b) }}],
  ['glueckssieben','Glückssieben','Lucky Seven',4500,{ad:27,ap:37},'',
    'Dein 7. Angriff trifft sieben Gegner. Deine 7. Fähigkeit macht doppelten Schaden. Der 7. Kill heilt dich um 7 %. Der 7. Treffer auf dich macht nichts.','Your 7th attack hits seven enemies. Your 7th ability deals double damage. The 7th kill heals you by 7%. The 7th hit on you does nothing.',
    {hit:(g, o, b, n, at) => { b.a = ((b.a || 0)+1)%7; if (!b.a) for (const x of g.near(at,480,o).slice(0,6)) g.bolt(x,{x:at.x,y:at.y,first:false,r:5,c:'#ffd75a'}) },
      mul:(g, o, b, kind) => magic(kind) && g.chord.n && g.chord.n%7===0 ? 1+pow(b) : 1,
      kill:(g, o, b) => { b.k = ((b.k || 0)+1)%7; if (!b.k) g.heal(.07*pow(b)*g.hero.max) },
      hurt:(g, n, b) => { b.h = ((b.h || 0)+1)%7; return b.h ? n : 0 }}],
  ['schneeballsystem','Schneeballsystem','Snowball System',4500,{ap:35,hp:250},'',
    'Eine Schneekugel rollt hinter dir her und wächst mit jedem Kill. Nach {15+0} überrollt sie alle auf dem Feld.','A snowball rolls along behind you and grows with every kill. After {} it rolls over everyone on the field.',
    {kill:(g, o, b) => { const p = own(g,b); if (!p?.met) grow(g,b,1,val(b)) },tick:(g, b) => mate(g,b,{kind:'snow',r:9,a:0,met:null,tick:(g, p, dt) => {
      const x = p.x, y = p.y
      p.r += (9+(b.n || 0)*1.25-p.r)*Math.min(1,dt*5)
      if (!p.met && b.n>=val(b) && alive(g).length) { p.met = new Set(); p.go = 5; g.say('charge') }
      if (p.met) {
        const o = g.near(p,1e4).find(o => !p.met.has(o))
        if (!o || (p.go -= dt)<0) { p.met = null; b.n = 0; return }
        Object.assign(p,ahead(p,angle(p,o),Math.min(dist(p,o),640*dt)))
        for (const x of g.near(p,p.r)) if (!p.met.has(x)) { p.met.add(x); g.harm(x,smash(g)*2.5*pow(b),'item'); g.stun(x,.6); g.say('thump') }
      } else follow(g,p,dt,2.8,30+p.r,4)
      p.a += Math.hypot(p.x-x,p.y-y)/p.r
    }})},{count:b => [b.n || 0,val(b)]}],
  ['filmrolle','Filmrolle','Film Reel',4500,{ad:30,ap:40},'',
    'Ein Schatten läuft deinen Weg 3 Sekunden später nach. Er wiederholt jeden Angriff und jedes Q mit {40+3} % Schaden.','A shadow walks your way 3 seconds later. It repeats every attack and every Q with {}% damage.',
    {tick:(g, b) => mate(g,b,{kind:'shade',tick:(g, p) => {
      const t = g.hero.trail.find(t => t.t>=g.time-3)
      if (!t) return
      p.a = angle(p,t)
      p.x += (t.x-p.x)*.12
      p.y += (t.y-p.y)*.12
    }}),shot:(g, o, b) => later(g,3,() => { const p = own(g,b), x = p && (g.ready(o) ? o : g.near(p,400)[0]); if (x) g.bolt(x,{x:p.x,y:p.y-8,part:val(b)/100,first:false,r:3,c:'#cfc6ff'}) }),
      cast:(g, b, key) => { if (key==='q') g.echoQ(val(b)/100,3,() => { const p = own(g,b) ?? g.hero; return {x:p.x,y:p.y} }) }}],
  ['roter-knopf','Roter Knopf','Red Button',4500,{ad:30,ap:45},'',
    'Alle Gegner auf dem Feld verlieren {35+3} % ihrer Health, Bosse {9+1} %. Dich kostet es 15 %.','All enemies on the field lose {}% of their Health, bosses {}%. It costs you 15%.',
    {use:(g, b) => {
      if (!alive(g).length) return false
      g.hero.hp = Math.max(1,g.hero.hp-.15*g.hero.max)
      g.spark(g.hero.x,g.hero.y,'#ff5f6f',560,.7)
      g.spark(g.hero.x,g.hero.y,'#ffffff',300,.5)
      for (const o of alive(g)) pure(g,o,o.max*val(b,o.boss ? 1 : 0)/100)
    }},{key:'we',cd:60,sound:'ult'}],
  ['wunderlampe','Wunderlampe','Magic Lamp',4500,{ap:40,ad:25},'',
    'Drei Wünsche: In deinen nächsten drei Shops liegt ein großes Item als Geschenk für dich bereit.| Es ist schon auf +{0+1}.','Three wishes: in your next three shops a large item is waiting for you as a gift.| It is already at +{}.',
    {shop:(g, b, aside) => {
      if (aside || (b.n || 0)>2) return
      const id = g.present(2600,3600)
      if (id) { b.n = (b.n || 0)+1; g.shop.gifts.push({id,up:b.up || 0}) }
    }},{count:b => [b.n || 0,3]}],
  ['regenbogen','Regenbogen','Rainbow',4500,{as:30,ap:40},'',
    'Jeder Angriff hat eine andere von sieben Wirkungen: Feuer, Eis, Blitz, Gift, Heilung, Stoß oder ein Stern vom Himmel.','Every attack has another of seven effects: fire, ice, lightning, poison, healing, a push or a star from the sky.',
    {shot:(g, o, b) => { b.n = ((b.n ?? 6)+1)%7; (o.tints ??= []).push(b.n); Object.assign(bolt(g,o) ?? {},{c:rainbow[b.n],r:6}) },
      hit:(g, o, b, n, at) => {
        const k = o.tints?.shift() ?? 0, s = bite(g)*pow(b)
        if (k===0) g.burn(o,.025*pow(b),3)
        if (k===1) g.chill(o,Math.min(.6,.45*pow(b)),1.6)
        if (k===2) { const x = g.near(at,240,o)[0]; if (x) g.chain(at,s*1.2,3,240,'item',.9,x) }
        if (k===3) { let wait = 0; g.pets.push({kind:'mist',c:'#7fe08a',x:at.x,y:at.y,r:62,left:2.5,tick:(g, z, dt) => { if ((wait -= dt)>0) return; wait = .5; for (const x of g.near(z,z.r)) g.harm(x,s*.45,'item') }}) }
        if (k===4) g.heal(.015*pow(b)*g.hero.max,true)
        if (k===5) { g.harm(o,s,'item'); shove(g,o,angle(g.hero,at),95) }
        if (k===6) { g.fx.push({kind:'star',x:at.x,y:at.y,r:58,c:'#d08cff',end:.3,left:.3}); g.blast(at.x,at.y,58,s*1.8,'item','#d08cff') }
      }}]
]),

// --- Extras ----------------------------------------------------------------------------------------------------------------
...row('extra',[
  ['adventskalender','Adventskalender','Advent Calendar',2600,{},'',
    'Nach jeder Welle öffnet sich ein Türchen mit einem kleinen Bonus für den ganzen Lauf. Beim 24. ist es ein großer.','After every wave a little door opens with a small bonus for the whole run. The 24th holds a big one.',
    {clear:(g, b) => {
      if (b.n>=24) return
      b.n = (b.n || 0)+1
      b.s ??= {}
      const last = b.n===24, [k,n] = last ? ['dmg',.2] : g.pick(doors)
      b.s[k] = (b.s[k] || 0)+n
      g.dirty = true
      const say = l => last ? ['+20 % Schaden','+20% damage'][l] : l ? `+${n}${word[k][1][0]==='%' ? '' : ' '}${word[k][1]}` : `+${n} ${word[k][0]}`
      g.hint = {de:`Türchen ${b.n}: ${say(0)}`,en:`Door ${b.n}: ${say(1)}`,to:g.time+2,loud:true}
    }},{count:b => [b.n || 0,24]}],
  ['testament','Testament','Last Will',2400,{hp:150},'hp hp',
    'Fällst du, liegt dein teuerstes Item im ersten Shop deines nächsten Laufs als Geschenk bereit. Prismatische vererbt es nicht.| Das Geschenk ist schon auf +{0+1}.','If you fall, your most expensive item lies in the first shop of your next run as a gift. It does not pass on prismatic ones.| The gift is already at +{}.',{}],
  ['fliegender-teppich','Fliegender Teppich','Flying Carpet',2800,{ms:14,ap:20},'luftballon ms',
    'Du schwebst über Pfützen und Felsen, und über einem Felsen nimmst du {20+4} % weniger Schaden. Auf der Karte kommst du in jeden Raum der nächsten Reihe.','You float over puddles and rocks, and above a rock you take {}% less damage. On the map you can reach any room of the next row.',
    {hurt:(g, n, b) => g.rocks.some(k => dist(k,g.hero)<k.r+4) ? n*(1-val(b)/100) : n,stat:v => { v.float = Math.max(v.float,1); v.dry = 1 },tick:(g, b) => mate(g,b,{kind:'rug',tick:(g, p) => { p.x = g.hero.x; p.y = g.hero.y }})}],
  ['generalschluessel','Generalschlüssel','Master Key',2500,{ha:10,ms:6},'ha ms',
    'In jedem Raum auf der Karte darfst du zwei Dinge wählen.| Dazu bekommst du dort {0+1} Kerne.','In every room on the map you may choose two things.| You also get {} cores there.',{}],
  ['dreidbrille','3-D-Brille','3D Glasses',2800,{ad:20,ap:30},'ad ap',
    'Du siehst jeden Gegner rot oder blau. Rote nehmen {35+3} % mehr Schaden von Angriffen, blaue von Fähigkeiten.','You see every enemy in red or blue. Red ones take {}% more damage from attacks, blue ones from abilities.',
    {tick:g => { for (const o of g.foes) o.hue ??= g.random()<.5 ? 'red' : 'blue' },mul:(g, o, b, kind) => o.hue==='red' && kind==='aa' || o.hue==='blue' && magic(kind) ? 1+val(b)/100 : 1}],
  ['kaugummiautomat','Kaugummiautomat','Gumball Machine',2400,{hp:100,as:10},'kaugummi hp',
    'In jeder Welle wirft er dir ein anderes kleines Item aus und heilt dich um {5+1} %. Das Item wirkt bis zur nächsten Welle.','In every wave it drops another small item for you and heals you by {}%. The item works until the next wave.',
    {wave:(g, b) => {
      const id = lent(g,b,i => i.k==='klein' && !['stempelkarte','abholschein','briefmarke','rubbellos'].includes(i.id))
      g.heal(val(b)/100*g.hero.max,true)
      if (!id) return
      byId[id].on.wave?.(g,b.mate)
      g.show(id)
      if (!(g.hint?.to>g.time)) g.hint = {de:byId[id].de,en:byId[id].en,to:g.time+2}
    }},{lends:true}],
  ['andenken','Andenken','Keepsake',2400,{hp:60},'',
    'Verkaufst du ein Item, bleiben {25+2} % seiner Werte für immer bei dir. Bis zu {8+0}-mal.','When you sell an item, {}% of its values stay with you for good. Up to {} times.',
    {sold:(g, b, x) => {
      if (b.n>=val(b,1)) return
      b.n = (b.n || 0)+1
      b.s ??= {}
      for (const [k,n] of Object.entries(byId[x.id].s)) b.s[k] = Math.round(((b.s[k] || 0)+n*val(b)/100)*10)/10
    }},{count:b => [b.n || 0,val(b,1)]}]
])
]
