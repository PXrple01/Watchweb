// The stops on the map: camp, chest, merchant, blacksmith and everything that can wait behind a
// question mark. Each of them is a short text and a few choices.
//
// g.room: {id, more, said}. A choice is {de, en, item, off, run}. run answers with what happened,
// in both languages, or with nothing if it opens something else.
import { combos } from './combos.js'
import { common } from './craft.js'
import { byId, items, worthOf } from './items.js'
import { shuffle } from './math.js'
import { canUpgrade, fits, full, has, openShop, places, put, upgrade } from './shop.js'

const more = (g, values) => { for (const k in values) g.extra[k] = (g.extra[k] || 0)+values[k]; g.refresh() }
const pay = (g, n) => { g.purse -= n }
const lose = (g, share) => { g.hero.hp = Math.max(1,g.hero.hp-share*g.hero.max) }
const worth = g => Math.round((200+45*g.wave)/50)*50 // about the points of one wave
const best = g => g.bag.map((b, at) => ({b,at,i:byId[b.id]})).filter(q => q.i.k!=='prisma' && !q.b.mate && !q.b.live).sort((a, b) => b.i.p-a.i.p)[0]
const name = (id, lang) => byId[id][lang]
const row = (id, de, en, tde, ten, options, setup) => ({id,de,en,text:{de:tde,en:ten},options,setup})
const open = (g, test) => items.filter(i => (common(i) || i.k==='prisma' && !i.secret) && !g.locked.has('item:'+i.id) && !has(g,i.id) && !has(g,i.seed) && test(i))
const wonders = g => open(g,i => i.k==='prisma' && fits(g,i))
// Any item of about this price
export const present = (g, from, to) => g.pick(open(g,i => !['prisma','teil'].includes(i.k) && i.p>=from && i.p<=to && fits(g,i)))?.id
const got = id => [`${name(id,'de')} gehört dir.`,`${name(id,'en')} is yours.`]
const gone = ['Du gehst weiter.','You move on.']
const pass = {de:'Weitergehen',en:'Move on',run:() => gone}
// Upgrades a random item
const forge = g => { const list = g.bag.map((b, at) => at).filter(at => canUpgrade(g,at)); if (!list.length) return; const at = g.pick(list); upgrade(g,at,true); return g.bag[at].id }

export const stops = [
  row('rest','Rastplatz','Camp','Ein warmes Feuer. Du hast Zeit für eine Sache.','A warm fire. You have time for one thing.',g => [
    {de:'Ausruhen: 40 % Health heilen',en:'Rest: heal 40% Health',off:g.hero.hp>=g.hero.max,run:() => { g.heal(.4*g.hero.max,true); return ['Du fühlst dich erholt.','You feel rested.'] }},
    {de:'Trainieren: +45 Health und +3 Attack Damage für den ganzen Lauf',en:'Train: +45 Health and +3 Attack Damage for the whole run',run:() => { more(g,{hp:45,ad:3}); return ['Du bist stärker geworden.','You have grown stronger.'] }},
    {de:'Basteln: ein zufälliges Item verbessern',en:'Tinker: upgrade a random item',off:!g.bag.some((b, at) => canUpgrade(g,at)),run:() => { const id = forge(g); return [`${name(id,'de')} ist besser geworden.`,`${name(id,'en')} got better.`] }}
  ]),
  row('chest','Schatztruhe','Treasure Chest','Drei Fächer. Nur eins lässt sich öffnen.','Three drawers. Only one of them will open.',g => [
    {de:`${worth(g)} Punkte`,en:`${worth(g)} points`,run:() => { g.gain(worth(g)); return ['Das klimpert schön.','That jingles nicely.'] }},
    {de:'7 Kerne',en:'7 cores',run:() => { g.core(7,0,0,true); return ['Die Kerne leuchten warm.','The cores glow warmly.'] }},
    ...g.room.more.item ? [{de:name(g.room.more.item,'de'),en:name(g.room.more.item,'en'),item:g.room.more.item,off:full(g,g.room.more.item),run:() => { put(g,g.room.more.item); return got(g.room.more.item) }}] : []
  ],g => ({item:present(g,1500,g.wave<30 ? 2700 : 3400)})),
  row('smith','Schmied','Blacksmith','„Gib her. Eins mache ich dir umsonst.“','“Hand it over. I will do one for free.”',g => [
    ...g.bag.map((b, at) => ({b,at})).filter(q => canUpgrade(g,q.at)).map(({b,at}) => ({de:`${name(b.id,'de')} auf +${(b.up || 0)+1}`,en:`${name(b.id,'en')} to +${(b.up || 0)+1}`,item:b.id,run:() => { upgrade(g,at,true); return [`${name(b.id,'de')} ist jetzt +${b.up}.`,`${name(b.id,'en')} is now +${b.up}.`] }})),
    ...g.bag.some((b, at) => canUpgrade(g,at)) ? [] : [{de:'Nichts dabei: 4 Kerne nehmen',en:'Nothing to upgrade: take 4 cores',run:() => { g.core(4,0,0,true); return gone }}]
  ])
]

export const events = [
  row('well','Der alte Brunnen','The Old Well','Tief unten schimmert etwas. Das Wasser riecht nach Metall.','Something shimmers deep below. The water smells of metal.',g => [
    {de:'Trinken: ganz geheilt werden, aber −40 Health für den ganzen Lauf',en:'Drink: heal completely, but −40 Health for the whole run',run:() => { more(g,{hp:-40}); g.hero.hp = g.hero.max; return ['Kalt, bitter, gut.','Cold, bitter, good.'] }},
    {de:'300 Punkte hineinwerfen',en:'Throw in 300 points',off:g.purse<300,run:() => { pay(g,300); if (g.chance(.5)) { g.core(9,0,0,true); return ['Der Brunnen spuckt 9 Kerne aus.','The well spits out 9 cores.'] } more(g,{ha:6}); return ['Ein leises Summen. +6 % Cooldown Reduction.','A quiet hum. +6% Cooldown Reduction.'] }},pass]),
  row('dicer','Der Würfelspieler','The Dice Player','„Doppelt oder nichts?“ Er grinst, ohne aufzusehen.','“Double or nothing?” They grin without looking up.',g => [
    {de:'Die Hälfte deiner Punkte setzen',en:'Bet half of your points',off:g.purse<200,run:() => { const n = Math.floor(g.purse/2); if (g.chance(.5)) { g.purse += n; return [`Gewonnen! +${n} Punkte.`,`You win! +${n} points.`] } pay(g,n); return [`Verloren. −${n} Punkte.`,`You lose. −${n} points.`] }},
    {de:'Die Hälfte deiner Kerne setzen',en:'Bet half of your cores',off:g.cores<4,run:() => { const n = Math.floor(g.cores/2); if (g.chance(.5)) { g.cores += n; return [`Gewonnen! +${n} Kerne.`,`You win! +${n} cores.`] } g.cores -= n; return [`Verloren. −${n} Kerne.`,`You lose. −${n} cores.`] }},pass]),
  row('altar','Der hungrige Altar','The Hungry Altar','Auf dem Stein liegt nichts als Staub. Er wartet auf etwas Wertvolles.','Nothing but dust lies on the stone. It waits for something precious.',g => { const q = best(g), can = q && q.i.p>=2500 && wonders(g).length; return [
    {de:can ? `${q.i.de} opfern und ein prismatisches Item bekommen` : 'Dir fehlt ein wertvolles Item',en:can ? `Sacrifice ${q.i.en} and get a prismatic item` : 'You lack a precious item',item:can && q.b.id,off:!can,run:() => { const {id} = g.pick(wonders(g)); g.bag.splice(q.at,1); put(g,id); return got(id) }},
    {de:'Eigenes Blut geben: −30 % Health jetzt, +5 % Schaden für den ganzen Lauf',en:'Give your own blood: −30% Health now, +5% damage for the whole run',run:() => { lose(g,.3); more(g,{dmg:.05}); return ['Der Stein wird warm.','The stone grows warm.'] }},pass] }),
  row('bagman','Der Sackhändler','The Sack Merchant','„Kauf den Sack, nicht den Inhalt.“','“Buy the sack, not what is in it.”',g => [
    {de:'1000 Punkte für ein unbekanntes Item',en:'1000 points for an unknown item',off:g.purse<1000 || g.bag.length>=places(g),run:() => { const id = present(g,1200,3600); pay(g,1000); if (!id) { g.core(10,0,0,true); return ['Im Sack sind 10 Kerne.','There are 10 cores in the sack.'] } put(g,id); return got(id) }},
    {de:'400 Punkte für 5 Kerne',en:'400 points for 5 cores',off:g.purse<400,run:() => { pay(g,400); g.core(5,0,0,true); return ['Abgemacht.','Deal.'] }},pass]),
  row('mirror','Der blinde Spiegel','The Blind Mirror','Dein Spiegelbild bewegt sich ein wenig zu spät.','Your reflection moves a little too late.',g => [
    {de:'Hineingreifen: +8 % Schaden, aber −70 Health für den ganzen Lauf',en:'Reach in: +8% damage, but −70 Health for the whole run',run:() => { more(g,{dmg:.08,hp:-70}); return ['Etwas von dir bleibt drüben.','A part of you stays over there.'] }},
    {de:'Zerschlagen: +110 Health, aber −18 % Cooldown Reduction',en:'Smash it: +110 Health, but −18% Cooldown Reduction',run:() => { more(g,{hp:110,ha:-15}); return ['Sieben Jahre Pech? Mal sehen.','Seven years of bad luck? We will see.'] }},pass]),
  row('sleeper','Der schlafende Dieb','The Sleeping Thief','Er schnarcht. Neben ihm liegt eine volle Tasche.','A snoring thief. A full bag lies beside them.',g => [
    {de:'Die Tasche nehmen: meistens geht es gut',en:'Take the bag: it mostly works',run:() => { if (g.chance(.7)) { const n = Math.round(worth(g)*1.2); g.gain(n); return [`Geschafft. +${n} Punkte.`,`Done. +${n} points.`] } lose(g,.2); return ['Er wacht auf! Du verlierst 20 % Health.','They wake up! You lose 20% Health.'] }},
    {de:'Zudecken',en:'Tuck them in',run:() => { more(g,{ms:3}); return ['Er lächelt im Schlaf. Du gehst leichter weiter: +3 % Move Speed.','A smile in their sleep. You walk on more lightly: +3% Move Speed.'] }}]),
  row('forge','Die verlassene Schmiede','The Abandoned Forge','Die Glut ist noch heiß, aber niemand ist da.','The embers are still hot, but nobody is here.',g => { const off = !g.bag.some((b, at) => canUpgrade(g,at)); return [
    {de:'Zwei zufällige Items verbessern, dabei 25 % Health verlieren',en:'Upgrade two random items and lose 25% Health',off,run:() => { lose(g,.25); const a = forge(g), b = forge(g) ?? a; return [`${name(a,'de')} und ${name(b,'de')} glühen.`,`${name(a,'en')} and ${name(b,'en')} glow.`] }},
    {de:'Die Glut einpacken: 4 Kerne',en:'Pack up the embers: 4 cores',run:() => { g.core(4,0,0,true); return ['Vorsicht, heiß.','Careful, hot.'] }}] }),
  row('library','Die stille Bibliothek','The Silent Library','Ein Buch liegt offen da, als hätte es auf dich gewartet.','A book lies open as if it had waited for you.',g => [
    {de:'Lesen: eine unbekannte Kombo kommt in deine Akte',en:'Read: an unknown combo goes into your file',off:!combos.some(c => !g.known.has(c.id)),run:() => { const c = g.pick(combos.filter(c => !g.known.has(c.id))); g.known.add(c.id); g.met.combos.add(c.id); for (const id of c.need) g.met.items.add(id); g.count('combos'); return [`${c.de}: ${c.need.map(id => name(id,'de')).join(' + ')}`,`${c.en}: ${c.need.map(id => name(id,'en')).join(' + ')}`] }},
    {de:'Studieren: +18 Ability Power für den ganzen Lauf',en:'Study: +18 Ability Power for the whole run',run:() => { more(g,{ap:18}); return ['Dein Kopf summt.','Your head is buzzing.'] }}]),
  row('tree','Der Baum mit drei Früchten','The Tree with Three Fruits','Rot, blau und grün. Nur eine löst sich vom Ast.','Red, blue and green. Only one comes off the branch.',g => [
    {de:'Die rote: +10 Attack Damage',en:'The red one: +10 Attack Damage',run:() => { more(g,{ad:10}); return ['Scharf wie Feuer.','Hot as fire.'] }},
    {de:'Die blaue: +20 Ability Power',en:'The blue one: +20 Ability Power',run:() => { more(g,{ap:20}); return ['Es knistert auf der Zunge.','It crackles on your tongue.'] }},
    {de:'Die grüne: +2 Health Regen',en:'The green one: +2 Health Regen',run:() => { more(g,{rg:2}); return ['Süß und frisch.','Sweet and fresh.'] }}]),
  row('river','Der reißende Fluss','The Raging River','Die Brücke ist weg. Drüben glitzert etwas.','The bridge is gone. Something glitters on the other side.',g => [
    {de:'Schwimmen: −20 % Health jetzt, 8 Kerne',en:'Swim: −20% Health now, 8 cores',run:() => { lose(g,.2); g.core(8,0,0,true); return ['Nass, aber reicher.','Wet but richer.'] }},
    {de:'Am Ufer entlanggehen: 15 % Health heilen',en:'Walk along the bank: heal 15% Health',run:() => { g.heal(.15*g.hero.max,true); return ['Das Rauschen tut gut.','The sound of water does you good.'] }}]),
  row('shrooms','Die bunten Pilze','The Colourful Mushrooms','Einer macht groß, einer macht klein. Sagt man.','One makes you big, one makes you small. So they say.',g => [
    {de:'Den roten: 15 % größer, +140 Health',en:'The red one: 15% bigger, +140 Health',run:() => { more(g,{size:.15,hp:140}); return ['Du wächst!','You grow!'] }},
    {de:'Den weißen: 12 % kleiner, +6 % Move Speed',en:'The white one: 12% smaller, +6% Move Speed',run:() => { more(g,{size:-.12,ms:6}); return ['Alles wirkt plötzlich riesig.','Everything suddenly looks huge.'] }},pass]),
  row('scale','Die Wechselstube','The Exchange','Zwei Schalen, ein Zeiger und ein sehr müder Wechsler.','Two pans, a pointer and a very tired money changer.',g => [
    {de:'900 Punkte gegen 10 Kerne',en:'900 points for 10 cores',off:g.purse<900,run:() => { pay(g,900); g.core(10,0,0,true); return ['Der Zeiger pendelt sich ein.','The pointer settles.'] }},
    {de:'10 Kerne gegen 900 Punkte',en:'10 cores for 900 points',off:g.cores<10,run:() => { g.cores -= 10; g.purse += 900; return ['Der Zeiger pendelt sich ein.','The pointer settles.'] }},pass]),
  row('grave','Das namenlose Grab','The Nameless Grave','Ein Ring steckt halb in der Erde.','A ring is half buried in the soil.',g => [
    {de:'Den Ring nehmen: +12 % Schaden, aber −20 Armor',en:'Take the ring: +12% damage, but −20 Armor',run:() => { more(g,{dmg:.12,ar:-20}); return ['Er sitzt, als wäre er deiner.','It fits as if it were yours.'] }},
    {de:'Den Ring begraben: +18 Armor',en:'Bury the ring: +18 Armor',run:() => { more(g,{ar:18}); return ['Der Wind legt sich.','The wind calms down.'] }}]),
  row('watch','Der Uhrmacher','The Watchmaker','„Zeit ist das Einzige, was ich verkaufe.“','“Time is the only thing I sell.”',g => [
    {de:'600 Punkte: +12 % Cooldown Reduction',en:'600 points: +12% Cooldown Reduction',off:g.purse<600,run:() => { pay(g,600); more(g,{ha:14}); return ['Tick, tick, tick.','Tick, tick, tick.'] }},
    {de:'600 Punkte: +14 % Attack Speed',en:'600 points: +14% Attack Speed',off:g.purse<600,run:() => { pay(g,600); more(g,{as:14}); return ['Tack, tack, tack.','Tock, tock, tock.'] }},pass]),
  row('jester','Der Gaukler','The Trickster','Er wirft deine Sachen in die Luft. „Alle? Oder keins?“','They juggle your things. “All of them? Or none?”',g => { const n = g.bag.filter(b => !b.mate && !b.live && ['angriff','magie','tank'].includes(byId[b.id].k)).length; return [
    {de:'Alle: jedes Angriffs-, Magie- und Schutz-Item wird ein zufälliges anderes',en:'All: every attack, magic and defence item becomes a random other one',off:n<1,run:() => {
      g.bag = g.bag.map(b => { const i = byId[b.id]; if (b.mate || b.live || !['angriff','magie','tank'].includes(i.k)) return b; const x = g.pick(open(g,x => ['angriff','magie','tank'].includes(x.k) && Math.abs(x.p-i.p)<=500)); return x ? {id:x.id,up:(b.up || 0)+(b.up<5 || !b.up ? 1 : 0)} : b })
      const seen = new Set(); g.bag = g.bag.filter(b => byId[b.id].k==='teil' || !seen.has(b.id) && seen.add(b.id))
      g.refresh()
      return ['Hoppla. Alles neu, und jedes eine Stufe besser.','Whoops. All new, and each one step better.'] }},pass] }),
  row('lock','Die Kiste ohne Schlüssel','The Chest without a Key','Kein Schloss, nur eine kleine Mulde. Ein Kern passt genau hinein.','No lock, only a small hollow. A core fits perfectly.',g => [
    {de:'6 Kerne einsetzen: ein Item',en:'Insert 6 cores: an item',item:g.room.more.item,off:g.cores<6 || !g.room.more.item || full(g,g.room.more.item),run:() => { g.cores -= 6; put(g,g.room.more.item); return got(g.room.more.item) }},
    {de:'Aufbrechen: −10 % Health, 400 Punkte',en:'Break it open: −10% Health, 400 points',run:() => { lose(g,.1); g.gain(400); return ['Das Holz splittert. Du dich auch ein bisschen.','The wood splinters. So do you, a little.'] }}],g => ({item:present(g,2400,3400)})),
  row('star','Die Sternschnuppe','The Shooting Star','Schnell, wünsch dir was!','Quick, make a wish!',g => [
    {de:'Reichtum: 600 Punkte',en:'Wealth: 600 points',run:() => { g.gain(600); return ['Wunsch erfüllt.','Wish granted.'] }},
    {de:'Kraft: 6 Kerne',en:'Power: 6 cores',run:() => { g.core(6,0,0,true); return ['Wunsch erfüllt.','Wish granted.'] }},
    {de:'Gesundheit: 50 % Health heilen',en:'Health: heal 50% Health',run:() => { g.heal(.5*g.hero.max,true); return ['Wunsch erfüllt.','Wish granted.'] }}]),
  row('gambler','Das Orakel','The Oracle','„Eine Karte zeigt Glück. Zwei zeigen das Gegenteil.“','“One card shows luck. Two show the opposite.”',g => [
    {de:'Ziehen: vielleicht ein prismatisches Item, sonst −25 % Health',en:'Draw: perhaps a prismatic item, otherwise −25% Health',off:g.bag.length>=places(g) || !wonders(g).length,run:() => { if (g.chance(1/3)) { const {id} = g.pick(wonders(g)); put(g,id); return got(id) } lose(g,.25); return ['Die falsche Karte.','The wrong card.'] }},
    {de:'Nur zuhören: +5 % Crit Chance',en:'Only listen: +5% Crit Chance',run:() => { more(g,{cr:5}); return ['Du siehst jetzt genauer hin.','You look more closely now.'] }}]),
  row('garden','Der verlassene Garten','The Deserted Garden','Alles blüht, obwohl hier seit Jahren niemand war.','Everything blooms though nobody has been here for years.',g => [
    {de:'Blumen pflücken: 25 % Health heilen und 3 Kerne',en:'Pick flowers: heal 25% Health and get 3 cores',run:() => { g.heal(.25*g.hero.max,true); g.core(3,0,0,true); return ['Unter den Wurzeln liegen Kerne.','There are cores under the roots.'] }},
    {de:'Einen Samen pflanzen: +80 Health für den ganzen Lauf',en:'Plant a seed: +80 Health for the whole run',run:() => { more(g,{hp:80}); return ['Er schlägt sofort Wurzeln.','It takes root at once.'] }}]),
  row('statue','Die steinerne Wächterin','The Stone Guardian','Ihre Hand ist offen, als wollte sie etwas geben oder nehmen.','Her hand is open as if to give or to take.',g => [
    {de:'5 Kerne hineinlegen: +25 Armor',en:'Put in 5 cores: +25 Armor',off:g.cores<5,run:() => { g.cores -= 5; more(g,{ar:25}); return ['Deine Haut fühlt sich härter an.','Your skin feels harder.'] }},
    {de:'500 Punkte hineinlegen: +4 % Life Steal',en:'Put in 500 points: +4% Life Steal',off:g.purse<500,run:() => { pay(g,500); more(g,{ls:4}); return ['Ihre Augen glimmen kurz rot.','Her eyes glow red for a moment.'] }},pass])
]
const all = Object.fromEntries([...stops,...events].map(r => [r.id,r]))
export const roomOf = id => all[id]

export function openRoom(g) {
  if (g.way.id==='trader') { g.state = 'shop'; openShop(g,true); return }
  let id = g.way.id
  if (id==='ask') { // the same thing does not come back soon
    id = g.pick(events.filter(e => !g.told.includes('ask:'+e.id))).id
    g.asked = [...(g.asked || []),'ask:'+id].slice(-12)
    g.told = [...g.told.filter(t => !t.startsWith('ask:')),...g.asked]
    g.met.events.add(id)
    g.count('events')
  }
  g.state = 'room'
  g.room = {id,more:all[id].setup?.(g) ?? {},said:null}
}
// more: the master key is in the lock, you may choose something else as well
export const options = g => all[g.room.id].options(g).filter(o => !g.room.did || o.run!==pass.run && o.de!==g.room.did)
export function pick(g, at) {
  const o = options(g)[at], {said,did} = g.room, first = !said
  if (!first && !did || !o || o.off) return false
  g.room.said = o.run()
  g.room.did = first && o.run!==pass.run && has(g,'generalschluessel') ? o.de : ''
  if (g.room.did) g.core(worthOf(g,'generalschluessel'),0,0,true)
  g.refresh()
  if (g.room.did && options(g).every(o => o.off)) g.room.did = ''
  return true
}
export function leaveRoom(g) {
  g.room = null
  g.onward()
}
