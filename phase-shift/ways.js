// The ways between two shops. After every shop you choose one of three for the next five waves.
//
// m: factors for points, cores and enemies. The page turns them into a short list on its own.
// text: what else happens · on: works like the effect of an item, b is g.road
// begin: right after the choice · end: after the boss · lucky: comes less often
import { byId } from './items.js'
import { bounty, gems, hail, slide, thunder } from './twists.js'
import { shuffle } from './math.js'

const row = (id, icon, de, en, m, tde = '', ten = '', more) => ({id,icon,de,en,m,text:{de:tde,en:ten},on:{},...more})
const perk = more => g => { g.perk = {...g.perk,...more} }

export const ways = [
  row('forge','core','Kernschmiede','Core Forge',{core:2,pts:.6}),
  row('vein','coin','Goldader','Gold Vein',{pts:1.6,core:.4}),
  row('quiet','leaf','Stiller Pfad','Quiet Path',{units:.72,hit:.85,pts:.75,core:.75}),
  row('hunt','skull','Elitejagd','Elite Hunt',{elite:2.5,core:1.25,life:1.1}),
  row('maw','skull','Der Schlund','The Maw',{hit:1.3,life:1.25,pts:1.5,core:1.5}),
  row('well','drop','Heilquell','Healing Well',{pts:.8},'Nach jeder Welle heilst du 20 % deines Lebens.','After every wave you heal 20% of your life.',{on:{clear:g => g.heal(.2*g.hero.max)}}),
  row('market','shop','Händlerstraße','Merchant Road',{units:1.15},'Im nächsten Shop ist alles 25 % billiger.','Everything is 25% cheaper in the next shop.',{end:perk({off:.25})}),
  row('dice','shop','Würfelbude','Dice Booth',{core:.8},'Im nächsten Shop würfelst du dreimal umsonst neu.','You reroll three times for free in the next shop.',{end:perk({free:3})}),
  row('caravan','shop','Karawane','Caravan',{life:1.1},'Der nächste Shop hat neun Karten statt sechs.','The next shop has nine cards instead of six.',{end:perk({cards:9})}),
  row('vault','gift','Schatzkammer','Treasure Vault',{life:1.35,pts:.9},'Am Ende liegt ein fertiges Item für dich bereit.','A finished item is waiting for you at the end.',{lucky:true,end:perk({item:true})}),
  row('prism','star','Prismenpfad','Prism Path',{life:1.4,hit:1.35,speed:1.08},'Am Ende wählst du eins von drei prismatischen Items.','At the end you choose one of three prismatic items.',{lucky:true,end:perk({prize:true})}),
  row('wild','dice','Wilde Zone','Wild Zone',{core:1.4},'Jede Welle ist eine besondere Welle.','Every wave is a special wave.',{twist:1}),
  row('pass','bolt','Gewitterpass','Storm Pass',{pts:1.45},'Blitze schlagen dort ein, wo du stehst.','Lightning strikes where you stand.',{on:thunder}),
  row('comets','bolt','Kometenfeld','Comet Field',{core:1.5},'Brocken fallen vom Himmel, auch auf Gegner.','Chunks fall from the sky, on enemies too.',{on:hail}),
  row('valley','moon','Nachttal','Night Valley',{core:1.5,pts:1.15},'Du siehst nur, was in deiner Nähe ist.','You only see what is close to you.',{dark:true}),
  row('lake','drop','Eissee','Frozen Lake',{pts:1.4},'Du rutschst.','You slide.',{on:slide}),
  row('anvil','core','Amboss','Anvil',{units:1.2},'Am Ende wird ein zufälliges Item umsonst verbessert.','At the end a random item is upgraded for free.',{end:perk({anvil:true})}),
  row('arsenal','sword','Arsenal','Arsenal',{},'Du greifst 35 % schneller an. Fähigkeiten brauchen länger.','You attack 35% faster. Abilities take longer.',{on:{stat:v => { v.as += 35; v.ha -= 25 }}}),
  row('library','star','Bibliothek','Library',{},'+40 Fähigkeitstempo, aber ein Viertel weniger Angriffsschaden.','+40 ability haste, but a quarter less attack damage.',{on:{stat:v => { v.ha += 40 },turn:v => { v.ad *= .75 }}}),
  row('fortress','shield','Festung','Fortress',{},'+45 Rüstung, aber du läufst 15 % langsamer.','+45 armour, but you walk 15% slower.',{on:{stat:v => { v.ar += 45; v.ms -= 15 }}}),
  row('track','boot','Rennstrecke','Race Track',{pts:1.4},'Du läufst 20 % schneller. Die Tempo-Leiste auch.','You walk 20% faster. The pace bar does too.',{on:{stat:v => { v.ms += 20; v.tempo *= .7 }}}),
  row('giants','skull','Riesenland','Land of Giants',{units:.6,life:1.85,core:1.2}),
  row('ants','dice','Ameisenpfad','Ant Trail',{units:1.75,life:.58,hit:.8,pts:.75}),
  row('bridge','sword','Glasbrücke','Glass Bridge',{hit:1.5},'Du machst 50 % mehr Schaden.','You deal 50% more damage.',{on:{more:v => { v.dmg *= 1.5 }}}),
  row('dry','skull','Dürre','Drought',{pts:1.55,core:1.4},'Du kannst nicht heilen.','You cannot heal.',{on:{turn:v => { v.healing = 0 }}}),
  row('bound','boot','Gefesselt','Bound',{core:1.8},'Dein Flash geht nicht.','Your Flash does not work.',{on:{tick:g => { g.hero.cd.d = Math.max(g.hero.cd.d,.5) }}}),
  row('ridge','gift','Splittergrat','Shard Ridge',{hit:1.15},'Am Ende bekommst du einen Bonus für den ganzen Lauf.','At the end you get a bonus for the whole run.',{end:perk({shard:true})}),
  row('alley','coin','Diebesgasse','Thieves’ Alley',{pts:1.15},'In jeder Welle schleicht ein Dieb herum. Fang ihn.','A thief sneaks around in every wave. Catch him.',{on:{wave:g => { if (!g.bossWave) g.call('thief',{helper:true,extra:{loot:80+g.wave*7}}) }}}),
  row('poster','core','Steckbrief','Wanted Poster',{},'In jeder Welle trägt ein stärkerer Gegner drei Kerne.','In every wave a stronger enemy carries three cores.',{on:bounty}),
  row('rift','clock','Zeitriss','Time Rift',{speed:.8,quick:1.25,life:1.3}),
  row('proud','star','Makellos','Flawless',{hit:1.3},'Jede Welle ohne Treffer bringt drei Kerne.','Every wave without a hit brings three cores.',{on:{clear:g => { if (g.clean) g.core(3,g.hero.x,g.hero.y-30) }}}),
  row('gather','core','Sammlerpfad','Collector’s Path',{pts:.85},'In jeder Welle liegen zwei Kerne herum.','Two cores lie around in every wave.',{on:gems(2)}),
  row('rival','skull','Doppelte Wache','Double Guard',{boss:1.6},'Der Boss lässt zwölf Kerne mehr fallen.','The boss drops twelve more cores.',{end:g => g.core(12,g.hero.x,g.hero.y-30,true)}),
  row('short','boot','Abkürzung','Shortcut',{hit:1.12},'Du überspringst zwei Wellen.','You skip two waves.',{begin:g => { g.wave += 2 }}),
  row('yard','leaf','Übungsplatz','Training Yard',{units:.5,hit:.6,pts:.4,core:.4}),
  row('pawn','shop','Pfandhaus','Pawnshop',{pts:1.1},'Im nächsten Shop bekommst du beim Verkaufen den vollen Preis.','In the next shop you sell for the full price.',{end:perk({full:true})}),
  row('bar','drop','Saftbar','Juice Bar',{pts:.9},'Kraft-, Lebens- und Temposaft wirken die ganze Zeit.','Power, life and haste juice work all the time.',{on:{stat:v => { v.ha += 20; v.ms += 8 },more:v => { v.dmg *= 1.15; v.hp *= 1.25 }}}),
  row('echo','bolt','Echokammer','Echo Chamber',{life:1.12},'Jedes Q hallt mit halber Kraft nach.','Every Q echoes with half its power.',{on:{cast:(g, b, key) => { if (key==='q') g.echoQ(.5,.3) }}}),
  row('unknown','ask','Ungewiss','Unknown',{},'Niemand weiß, was hier wartet. Fünf Kerne vorab.','Nobody knows what waits here. Five cores in advance.',{begin:g => { g.core(5,g.hero.x,g.hero.y,true); setWay(g,g.pick(ways.filter(w => !['unknown','short'].includes(w.id) && !g.locked.has('way:'+w.id))).id) }})
]
export const wayOf = Object.fromEntries(ways.map(w => [w.id,w]))

function setWay(g, id) {
  g.way = wayOf[id]
  g.road = {id}
  g.count('ways')
  g.met.ways.add(id)
  g.way.begin?.(g)
}
export function openWays(g) {
  const open = ways.filter(w => !g.locked.has('way:'+w.id) && w.id!==g.way?.id && !(w.id==='prism' && g.wave%20===15) && !(w.lucky && g.random()<.55))
  g.offer = shuffle(open,g.random).slice(0,g.bag.some(b => byId[b.id].id==='kompass') ? 4 : 3).map(w => w.id)
  g.state = 'way'
}
export function walkWay(g, id) {
  if (!g.offer?.includes(id)) return false
  g.offer = null
  setWay(g,id)
  g.next()
  return true
}
