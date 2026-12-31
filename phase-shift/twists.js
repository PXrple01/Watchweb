// Special waves: one rule is different for a single wave. Some ways use the same rules for longer.
//
// from: first wave · m: factors for the whole wave, see game.js under mod
// list(g, groups): changes who comes · on: works like the effect of an item, b keeps the counters
// dark, bounce, bare, stones: small switches that game.js and draw.js look at
import { kinds } from './foes.js'
import { TAU, ahead, angle, clamp, dist } from './math.js'

const every = (b, dt, wait) => {
  b.t = (b.t ?? wait*.7)-dt
  if (b.t>0) return false
  b.t += wait
  return true
}
const busy = g => !g.wait && g.foes.length>0
const anywhere = (g, r = 40) => g.point(r+g.random()*(g.width-2*r),r+g.random()*(g.height-2*r),r)
// Something from the sky that also hits enemies
const fall = (g, p, r, end, hit, c, look) => g.warn({x:p.x,y:p.y,tx:p.x,ty:p.y,r,end,hit,c,lob:look!=='bolt',look,done:() => { for (const o of g.near(p,r)) g.harm(o,g.unit*.35,'item') }})
export const hail = {tick:(g, b, dt) => { if (busy(g) && every(b,dt,1.15)) fall(g,(b.k = !b.k) ? ahead(g.hero,g.random()*TAU,g.random()*90) : anywhere(g),50,1.15,.75,'#ffb36b') }}
export const thunder = {tick:(g, b, dt) => { if (busy(g) && every(b,dt,2.1)) fall(g,g.point(g.hero.x,g.hero.y),62,.95,.9,'#fff06b','bolt') }}
export const slide = {tick:(g, b, dt) => { if (g.hero.gone>0 || g.hero.dash || g.hero.pull) return; b.x = (b.x || 0)+(g.hero.vx-(b.x || 0))*Math.min(1,dt*2.2); b.y = (b.y || 0)+(g.hero.vy-(b.y || 0))*Math.min(1,dt*2.2); const p = g.free(g.hero.x+clamp(b.x,-260,260)*.42*dt,g.hero.y+clamp(b.y,-260,260)*.42*dt,g.hero.r); g.hero.x = p.x; g.hero.y = p.y }}
export const gems = n => ({wave:g => { for (let i = 0; i<n; i++) { const p = g.free(anywhere(g).x,anywhere(g).y,16); g.gems.push({x:p.x,y:p.y,left:22}) } }})
export const bounty = {wave:(g, b) => { b.got = false },born:(g, o, b) => {
  if (b.got || o.helper || o.boss || o.kind.count) return
  b.got = true
  Object.assign(o,{prey:true,max:o.max*2.2,hp:o.hp*2.2,r:o.r*1.2})
},kill:(g, o) => { if (o.prey) g.core(3,o.x,o.y-16) }}

const plain = g => g.pick(Object.values(kinds).filter(k => k.from && k.from<=Math.max(3,g.wave) && !k.count && !k.still && !['thief','healer','warden','fuse','poison','digger','crow'].includes(k.id)))
const row = (id, from, de, en, tde, ten, more) => ({id,from,de,en,text:{de:tde,en:ten},m:{},on:{},...more})

export const twists = [
  row('one',7,'Einer für alle','One for All','Ein einziger, riesiger Gegner.','A single, gigantic enemy.',{list:(g, list) => [{id:plain(g).id,elite:'',units:1,life:Math.max(5,list.reduce((n, q) => n+q.units,0)*.62),big:2.1}]}),
  row('crowd',4,'Gewimmel','Teeming','Doppelt so viele Gegner mit halber Health.','Twice as many enemies with half the Health.',{m:{units:2,life:.5,hit:.75,pts:.6,crowd:1.35}}),
  row('rush',4,'Eilige Welle','Hurry','Alle Gegner sind viel schneller.','All enemies are much faster.',{m:{speed:1.5,pts:1.25}}),
  row('night',8,'Nacht','Night','Du siehst nur, was in deiner Nähe ist.','You only see what is close to you.',{dark:true,m:{pts:1.3}}),
  row('hail',6,'Hagel','Hail','Brocken fallen vom Himmel, auch auf Gegner.','Chunks fall from the sky, on enemies too.',{on:hail,m:{units:.85}}),
  row('ice',5,'Glatteis','Black Ice','Du rutschst.','You slide.',{on:slide,m:{pts:1.2}}),
  row('thunder',9,'Gewitter','Thunderstorm','Blitze schlagen dort ein, wo du stehst.','Lightning strikes where you stand.',{on:thunder,m:{units:.85}}),
  row('parade',11,'Eliteparade','Elite Parade','Nur Elite-Gegner, dafür weniger.','Only elite enemies, but fewer of them.',{m:{elite:99,units:.62}}),
  row('gang',13,'Diebesbande','Gang of Thieves','Fünf Diebe mit gut gefüllten Taschen.','Five thieves with full pockets.',{list:(g, list) => [...Array(5).fill({id:'thief',elite:'',units:.5,free:true}),...list.slice(0,Math.ceil(list.length*.6))],on:{born:(g, o) => { if (o.id==='thief') o.loot = 60+g.wave*6 }}}),
  row('gold',5,'Goldrausch','Gold Rush','Doppelte Punkte. Die Tempo-Leiste läuft doppelt so schnell.','Double points. The pace bar runs twice as fast.',{m:{pts:2},on:{stat:v => { v.tempo *= .5 }}}),
  row('stuck',12,'Kein Flash','No Flash','In dieser Welle geht dein Flash nicht.','Your Flash does not work in this wave.',{m:{pts:1.35},on:{tick:g => { g.hero.cd.d = Math.max(g.hero.cd.d,.5) }}}),
  row('small',6,'Winzig','Tiny','Du bist klein und schnell, hast aber weniger Health.','You are small and fast, but have less Health.',{on:{more:v => { v.size *= .6; v.hp *= .75; v.ms += 25 }}}),
  row('large',6,'Riesig','Huge','Du bist groß und stark.','You are big and strong.',{m:{units:1.25},on:{more:v => { v.size *= 1.5; v.hp *= 1.4; v.dmg *= 1.25 }}}),
  row('slow',7,'Zeitlupe','Slow Motion','Gegner sind träge, halten aber viel mehr aus.','Enemies are sluggish but far tougher.',{m:{speed:.6,quick:1.35,life:1.45}}),
  row('glass',10,'Glaswelle','Glass Wave','Du triffst doppelt so hart, die Gegner auch fast.','You hit twice as hard, and enemies almost do too.',{m:{hit:1.6},on:{more:v => { v.dmg *= 2 }}}),
  row('magic',9,'Zauberstunde','Witching Hour','Fähigkeiten sind viel schneller bereit, Angriffe schwächer.','Abilities are ready much sooner, attacks are weaker.',{on:{stat:v => { v.ha += 130 },strong:() => .5}}),
  row('close',10,'Tuchfühlung','Close Quarters','Kurze Attack Range, aber viel mehr Schaden.','Short Attack Range, but far more damage.',{on:{turn:v => { v.range = Math.max(90,v.range*.55); v.dmg *= 1.6 }}}),
  row('ring',14,'Engpass','Closing In','Der sichere Kreis wird kleiner.','The safe circle gets smaller.',{m:{units:.8,pts:1.2},on:{wave:g => { g.zone = {x:g.width/2,y:g.height/2,r:Math.hypot(g.width,g.height)/2,to:Math.min(g.width,g.height)*.4} },tick:(g, b, dt) => {
    const z = g.zone
    if (!z || !busy(g)) return
    z.r = Math.max(z.to,z.r-dt*14)
    if (dist(z,g.hero)>z.r && every(b,dt,.5)) g.hurt(.14,null,{dot:true,by:'storm',how:'twist'})
  }}}),
  row('mines',12,'Minenfeld','Minefield','Überall liegen Minen, auch für Gegner.','Mines everywhere, for enemies too.',{on:{wave:g => { for (let i = 0; i<13; i++) { const p = anywhere(g); if (dist(p,g.hero)>110) g.mine({...p,left:60,foes:true}) } }}}),
  row('fog',15,'Giftnebel','Poison Fog','Giftige Schwaden ziehen auf.','Poisonous clouds are rising.',{m:{units:.9,pts:1.2},on:{tick:(g, b, dt) => { if (busy(g) && every(b,dt,.85)) g.pool({...anywhere(g),r:48,hit:.2,left:6.5,c:'#b7e34d'}) }}}),
  row('again',16,'Wiederkehrer','Revenants','Jeder Gegner steht noch einmal auf.','Every enemy gets up once more.',{m:{units:.72},on:{kill:(g, o) => { if (!o.helper && !o.back && !o.small) g.plans.push({left:.7,waits:true,run:() => g.call(o.id,{x:o.x,y:o.y,level:o.level,helper:true,life:.45,extra:{back:true}})}) }}}),
  row('bombs',9,'Bombenstimmung','Going Off','Gegner explodieren und reißen andere mit.','Enemies explode and take others with them.',{on:{kill:(g, o) => fall(g,o,72,.8,.9,'#ff8a4c','burst')}}),
  row('bounty',8,'Kopfgeld','Bounty','Ein Gegner trägt Kerne bei sich.','One enemy carries cores.',{on:bounty}),
  row('spring',6,'Heilquelle','Healing Spring','Im hellen Kreis heilst du.','You heal in the bright circle.',{m:{units:1.2},on:{tick:(g, b, dt) => {
    if (!b.at || (b.left -= dt)<0) { b.at = g.free(anywhere(g,80).x,anywhere(g,80).y,20); b.left = 7 }
    b.at.r = 66
    if (dist(b.at,g.hero)<b.at.r && !g.wait) g.heal(.045*g.hero.max*dt,true)
  }}}),
  row('gems',4,'Kernregen','Core Rain','Sammle die Kerne ein, bevor sie verschwinden.','Collect the cores before they vanish.',{on:gems(5)}),
  row('wind',7,'Sturmwind','Gale','Der Wind schiebt dich vor sich her.','The wind pushes you along.',{m:{pts:1.2},on:{wave:(g, b) => { b.a = g.random()*TAU },tick:(g, b, dt) => {
    if (!busy(g) || g.hero.gone>0) return
    b.a += dt*.09
    const p = g.free(g.hero.x+Math.cos(b.a)*46*dt,g.hero.y+Math.sin(b.a)*46*dt,g.hero.r)
    g.hero.x = p.x; g.hero.y = p.y
  }}}),
  row('ripe',11,'Reifezeit','Ripening','Gegner werden mit der Zeit stärker. Beeil dich.','Enemies grow stronger over time. Be quick.',{m:{life:.85},on:{tick:(g, b, dt) => { if (busy(g) && every(b,dt,1)) for (const o of g.foes) if (!o.boss && o.age<30) { const k = o.hp/o.max; o.max *= 1.045; o.hp = o.max*k; o.r = Math.min(o.r*1.008,40) } },mul:(g, o) => 1/(1+Math.min(1,o.age*.012))}}),
  row('friend',26,'Alter Bekannter','Old Acquaintance','Ein früherer Boss kommt noch einmal, etwas müder.','An earlier boss comes back, a little more tired.',{list:g => [{id:g.pick(g.beaten.filter(id => id!=='sun')) ?? 'nova',elite:'',units:9,life:.42,free:true}],m:{pts:.6}}),
  row('bare',5,'Kahlschlag','Bare Ground','Kein Felsen weit und breit.','Not a rock in sight.',{bare:true,m:{pts:1.2}}),
  row('stones',5,'Steingarten','Rock Garden','Felsen über Felsen.','Rocks upon rocks.',{stones:true}),
  row('bounce',10,'Querschläger','Ricochet','Geschosse prallen vom Rand ab.','Shots bounce off the edge.',{bounce:true,m:{pts:1.25}}),
  row('drums',18,'Trommelwirbel','Drumroll','Ringe mit einer Lücke laufen über das Feld.','Rings with a gap run across the field.',{m:{units:.8},on:{tick:(g, b, dt) => { if (busy(g) && every(b,dt,3.6)) { const p = anywhere(g,60); g.ring({x:p.x,y:p.y,to:760,speed:150,hit:.7,c:'#ff9d76',gap:angle(p,g.hero)+(g.random()-.5)*1.6,wide:1.25}); g.say('drum') } }}}),
  row('fence',20,'Laserzaun','Laser Fence','Strahlen schneiden quer über das Feld.','Beams cut across the field.',{m:{units:.85},on:{tick:(g, b, dt) => {
    if (!busy(g) || !every(b,dt,2.3)) return
    const up = b.up = !b.up, w = up ? {x:g.hero.x,y:0,a:Math.PI/2} : {x:0,y:g.hero.y,a:0}
    g.warn({kind:'line',...w,r:20,end:1.15,hit:.85,c:'#cf86ff',pass:true})
  }}}),
  row('thirst',17,'Blutdurst','Bloodthirst','Du verlierst ständig Health. Jeder Kill bringt sie zurück.','You keep losing Health. Every kill brings it back.',{m:{pts:1.35},on:{tick:(g, b, dt) => { if (busy(g)) g.hero.hp = Math.max(1,g.hero.hp-.018*g.hero.max*dt) },kill:(g, o) => { if (o.units>=.1) g.heal(.055*g.hero.max*Math.min(1,o.units)) }}}),
  row('shields',19,'Schildwall','Shield Wall','Jeder Gegner bringt einen Schild mit.','Every enemy brings a shield.',{m:{pts:1.3},on:{born:(g, o) => { o.shield = Math.max(o.shield,o.max*.45) }}})
]
export const twistOf = Object.fromEntries(twists.map(t => [t.id,t]))

// The room of the map can already say which wave is special. In other rooms it is rare, never two in a row.
export function pickTwist(g, chance) {
  if (g.wave<4 || g.wave%5===0 || g.lastTwist && chance<1 || g.random()>chance) return null
  return newTwist(g,g.wave)
}
export function newTwist(g, wave) {
  const t = g.pick(twists.filter(t => t.from<=wave && !g.told.includes(t.id)))
  if (!t) return null
  g.told = [...g.told,t.id].slice(-12) // the last twelve do not come again
  return t
}
