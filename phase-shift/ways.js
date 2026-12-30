// The rooms of the map. A fight is one wave with its own conditions, the others are stops on the way.
//
// m: factors for points, cores and enemies. The page turns them into a short list on its own.
// text: what else happens · on: works like the effect of an item, b is g.road
// end: after the wave, most of them leave something for the next shop in g.perk
// w: how often it comes, 1 is normal · from: first wave · room: no fight
import { bounty, gems, hail, slide, thunder } from './twists.js'

const row = (id, icon, de, en, m, tde = '', ten = '', more) => ({id,icon,de,en,m,text:{de:tde,en:ten},on:{},...more})
const perk = more => g => { g.perk = {...g.perk,...more} }

export const ways = [
  // --- Fights -----------------------------------------------------------------------------------------
  row('fight','sword','Kampf','Fight',{},'','',{w:7}),
  row('wild','star','Besondere Welle','Special Wave',{core:2},'','',{w:7,from:3,twist:1}),
  row('hunt','skull','Elitejagd','Elite Hunt',{elite:9,units:.85,core:1.5,life:1.05},'','',{w:3,from:6}),
  row('forge','core','Kernschmiede','Core Forge',{core:4,pts:.5}),
  row('vein','coin','Goldader','Gold Vein',{pts:1.7,core:.01},'Hier gibt es keine Kerne.','There are no cores here.'),
  row('quiet','leaf','Stiller Pfad','Quiet Path',{units:.7,hit:.8,pts:.75}),
  row('maw','skull','Der Schlund','The Maw',{hit:1.35,life:1.3,pts:1.6,core:2},'','',{from:8}),
  row('well','drop','Heilquell','Healing Well',{pts:.8},'Danach heilst du 25 % deiner Health.','Afterwards you heal 25% of your Health.',{end:g => g.heal(.25*g.hero.max)}),
  row('market','shop','Händlerstraße','Merchant Road',{units:1.2},'Im nächsten Shop ist alles 20 % billiger.','Everything is 20% cheaper in the next shop.',{end:perk({off:.2})}),
  row('dice','shop','Würfelbude','Dice Booth',{},'Im nächsten Shop würfelst du zweimal umsonst neu.','You reroll twice for free in the next shop.',{end:g => perk({free:(g.perk?.free || 0)+2})(g)}),
  row('caravan','shop','Karawane','Caravan',{life:1.1},'Der nächste Shop hat neun Karten statt sechs.','The next shop has nine cards instead of six.',{end:perk({cards:9})}),
  row('vault','gift','Schatzkammer','Treasure Vault',{life:1.5,hit:1.15},'Im nächsten Shop liegt ein Item umsonst.','One item is free in the next shop.',{w:.6,from:7,end:perk({item:true})}),
  row('prism','star','Prismenpfad','Prism Path',{life:1.6,hit:1.35,speed:1.1},'Nach dem nächsten Boss wählst du eins von drei prismatischen Items.','After the next boss you choose one of three prismatic items.',{w:.35,from:22,end:perk({prize:true})}),
  row('pass','bolt','Gewitterpass','Storm Pass',{pts:1.45},'Blitze schlagen dort ein, wo du stehst.','Lightning strikes where you stand.',{on:thunder,from:4}),
  row('comets','bolt','Kometenfeld','Comet Field',{core:3},'Brocken fallen vom Himmel, auch auf Gegner.','Chunks fall from the sky, on enemies too.',{on:hail,from:4}),
  row('valley','moon','Nachttal','Night Valley',{core:3,pts:1.15},'Du siehst nur, was in deiner Nähe ist.','You only see what is close to you.',{dark:true,from:6}),
  row('lake','drop','Eissee','Frozen Lake',{pts:1.4},'Du rutschst.','You slide.',{on:slide,from:4}),
  row('anvil','core','Amboss','Anvil',{units:1.35,life:1.1},'Im nächsten Shop wird ein zufälliges Item umsonst verbessert.','In the next shop a random item is upgraded for free.',{from:6,end:perk({anvil:true})}),
  row('arsenal','sword','Arsenal','Arsenal',{},'Du greifst 35 % schneller an. Fähigkeiten brauchen länger.','You attack 35% faster. Abilities take longer.',{on:{stat:v => { v.as += 35; v.ha -= 25 }}}),
  row('library','star','Bibliothek','Library',{},'+29 % Cooldown Reduction, aber ein Viertel weniger Attack Damage.','+29% Cooldown Reduction, but a quarter less Attack Damage.',{on:{stat:v => { v.ha += 40 },turn:v => { v.ad *= .75 }}}),
  row('fortress','shield','Festung','Fortress',{},'+45 Armor, aber du läufst 15 % langsamer.','+45 Armor, but you walk 15% slower.',{on:{stat:v => { v.ar += 45; v.ms -= 15 }}}),
  row('track','boot','Rennstrecke','Race Track',{pts:1.4},'Du läufst 20 % schneller. Die Tempo-Leiste auch.','You walk 20% faster. The pace bar does too.',{on:{stat:v => { v.ms += 20; v.tempo *= .7 }}}),
  row('giants','skull','Riesenland','Land of Giants',{units:.55,life:2,core:2},'','',{from:4}),
  row('ants','dice','Ameisenpfad','Ant Trail',{units:1.8,life:.55,hit:.8,crowd:1.25}),
  row('bridge','sword','Glasbrücke','Glass Bridge',{hit:1.5},'Du machst 50 % mehr Schaden.','You deal 50% more damage.',{on:{more:v => { v.dmg *= 1.5 }}}),
  row('dry','skull','Dürre','Drought',{pts:1.55,core:2},'Du kannst nicht heilen.','You cannot heal.',{on:{turn:v => { v.healing = 0 }}}),
  row('bound','boot','Gefesselt','Bound',{core:3},'Dein Flash geht nicht.','Your Flash does not work.',{on:{tick:g => { g.hero.cd.d = Math.max(g.hero.cd.d,.5) }}}),
  row('ridge','gift','Splittergrat','Shard Ridge',{hit:1.25,life:1.2},'Im nächsten Shop bekommst du einen Wertesplitter umsonst.','In the next shop you get a Value Shard for free.',{w:.7,from:7,end:perk({shard:true})}),
  row('alley','coin','Diebesgasse','Thieves’ Alley',{pts:1.15},'Ein Dieb mit voller Tasche schleicht herum. Fang ihn.','A thief with a full bag sneaks around. Catch him.',{on:{wave:g => { g.call('thief',{helper:true,extra:{loot:120+g.wave*9}}) }}}),
  row('poster','core','Steckbrief','Wanted Poster',{},'Ein Gegner ist stärker und trägt drei Kerne.','One enemy is stronger and carries three cores.',{on:bounty}),
  row('rift','clock','Zeitriss','Time Rift',{speed:.75,quick:1.3,life:1.35}),
  row('proud','star','Makellos','Flawless',{hit:1.4},'Ohne Treffer bekommst du 6 Kerne.','Without being hit you get 6 cores.',{end:g => { if (g.clean) g.core(6,g.hero.x,g.hero.y-30,true) }}),
  row('gather','core','Sammlerpfad','Collector’s Path',{pts:.85},'Vier Kerne liegen herum. Sammle sie ein, bevor sie verschwinden.','Four cores lie around. Collect them before they vanish.',{on:gems(4)}),
  row('rival','skull','Kampfansage','Challenge',{pts:1.2},'Der nächste Boss hält 50 % mehr aus und gibt 10 Kerne extra.','The next boss is 50% tougher and gives 10 extra cores.',{from:7,end:perk({rival:true})}),
  row('short','boot','Abkürzung','Shortcut',{units:.35,pts:.8}),
  row('pawn','shop','Pfandhaus','Pawnshop',{pts:1.1},'Im nächsten Shop bekommst du beim Verkaufen den vollen Preis.','In the next shop you sell for the full price.',{end:perk({full:true})}),
  row('bar','drop','Saftbar','Juice Bar',{pts:.9},'Kraft-, Lebens- und Temposaft wirken hier umsonst.','Power, life and haste juice work here for free.',{on:{stat:v => { v.ha += 20; v.ms += 8 },more:v => { v.dmg *= 1.15; v.hp *= 1.25 }}}),
  row('echo','bolt','Echokammer','Echo Chamber',{life:1.12},'Jedes Q hallt mit halber Kraft nach.','Every Q echoes with half its power.',{on:{cast:(g, b, key) => { if (key==='q') g.echoQ(.5,.3) }}}),
  row('hatch','leaf','Brutstätte','Hatchery',{life:1.15},'Aus jedem dritten Kill schlüpft ein Käfer, der dir hilft.','Every third kill hatches a beetle that helps you.',{on:{kill:(g, o, b) => { b.n = ((b.n || 0)+1)%3; if (!b.n) g.bug(o.x,o.y,1.6,6) }}}),
  row('duel','sword','Duell','Duel',{units:.42,elite:99,life:1.25,core:2},'','',{from:9}),

  // --- Stops, there is no wave ------------------------------------------------------------------------
  row('rest','fire','Rastplatz','Camp',{},'Heilen, stärker werden oder ein Item verbessern.','Heal, grow stronger or upgrade an item.',{w:4,room:true}),
  row('chest','gift','Schatztruhe','Treasure Chest',{},'Such dir eins von drei Dingen aus.','Choose one of three things.',{w:2.6,room:true}),
  row('trader','shop','Händler','Merchant',{},'Ein Shop mitten auf dem Weg.','A shop in the middle of the way.',{w:2,room:true}),
  row('smith','core','Schmied','Blacksmith',{},'Ein Item deiner Wahl wird umsonst verbessert.','An item of your choice is upgraded for free.',{w:2,room:true}),
  row('ask','ask','Ungewiss','Unknown',{},'Niemand weiß, was hier wartet.','Nobody knows what waits here.',{w:6,room:true})
]
export const wayOf = Object.fromEntries(ways.map(w => [w.id,w]))
