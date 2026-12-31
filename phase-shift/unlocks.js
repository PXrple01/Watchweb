// What has to be earned first: figures, stronger ultimate abilities, items and rooms.
//
// One row: what opens, which number counts, how high it has to be, and for trials how many points in
// total count as well. The numbers come from profile.js.
// trial: the task of a figure, only what you do with this figure counts
// sum: all points ever, whoever you played · best: most points in one run · wave: furthest wave
import { heroOf } from './heroes.js'
import { byId } from './items.js'
import { mastery } from './levels.js'
import { moonOf } from './moons.js'
import { wayOf } from './ways.js'

// How to say each condition. n is already written like a number.
const words = {
  sum:n => [`Sammle insgesamt ${n} Punkte`,`Collect ${n} points in total`],
  best:n => [`Hole ${n} Punkte in einem Lauf`,`Get ${n} points in one run`],
  wave:n => [`Erreiche Welle ${n}`,`Reach wave ${n}`],
  kills:n => [`Besiege ${n} Gegner`,`Defeat ${n} enemies`],
  bosses:n => [`Besiege ${n} Bosse`,`Defeat ${n} bosses`],
  elites:n => [`Besiege ${n} Elite-Gegner`,`Defeat ${n} elite enemies`],
  casts:n => [`Setze ${n} Fähigkeiten ein`,`Use ${n} abilities`],
  flashes:n => [`Benutze ${n}-mal Flash`,`Use Flash ${n} times`],
  ults:n => [`Setze ${n}-mal eine Ult ein`,`Use an ultimate ${n} times`],
  crits:n => [`Lande ${n} kritische Treffer`,`Land ${n} critical hits`],
  clean:n => [`Schaffe ${n} Wellen ohne Treffer`,`Clear ${n} waves without being hit`],
  unhurt:n => [`Schaffe ${n} Wellen am Stück ohne Treffer`,`Clear ${n} waves in a row without being hit`],
  brink:n => [`Überstehe ${n}-mal eine Welle mit fast keinem Leben`,`Survive a wave with almost no life ${n} times`],
  cores:n => [`Sammle ${n} Kerne`,`Collect ${n} cores`],
  upgrades:n => [`Verbessere ${n}-mal ein Item`,`Upgrade an item ${n} times`],
  perfect:n => [`Bringe ${n} Items auf die höchste Stufe`,`Raise ${n} items to the highest step`],
  twists:n => [`Schaffe ${n} besondere Wellen`,`Clear ${n} special waves`],
  ways:n => [`Betritt ${n} Räume`,`Enter ${n} rooms`],
  events:n => [`Geh in ${n} ungewisse Räume`,`Enter ${n} unknown rooms`],
  thieves:n => [`Fange ${n} Punktediebe`,`Catch ${n} point thieves`],
  purse:n => [`Hab nach einem Boss ${n} Punkte in der Tasche`,`Have ${n} points in your pocket after a boss`],
  streak:n => [`Besiege ${n} Gegner schnell nacheinander`,`Defeat ${n} enemies in quick succession`],
  comboCount:n => [`Finde ${n} Kombos`,`Find ${n} combos`],
  itemCount:n => [`Trage ${n} verschiedene Items`,`Carry ${n} different items`],
  foeCount:n => [`Begegne ${n} Arten von Gegnern`,`Meet ${n} kinds of enemies`],
  'trial:hunter':n => [`Triff ${n}-mal mit einem Q mindestens 3 Gegner`,`Hit at least 3 enemies with one Q ${n} times`],
  'trial:bulwark':n => [`Fall in ${n} Wellen unter halbe Health und überstehe sie`,`Drop below half Health in ${n} waves and survive them`],
  'trial:weaver':n => [`Besiege ${n} Gegner mit dem starken vierten Q`,`Defeat ${n} enemies with the strong fourth Q`],
  'trial:dancer':n => [`Besiege ${n}-mal mit einem Q mindestens 2 Gegner`,`Defeat at least 2 enemies with one Q ${n} times`],
  'trial:swarm':n => [`Lass deine Käfer ${n} Gegner besiegen`,`Let your beetles defeat ${n} enemies`],
  'trial:time':n => [`Besiege ${n} verlangsamte Gegner`,`Defeat ${n} slowed enemies`],
  'moon:new':() => ['Schaffe alle 100 Wellen auf Neumond','Clear all 100 waves on the New Moon'],
  'moon:half':() => ['Schaffe alle 100 Wellen auf Halbmond','Clear all 100 waves on the Half Moon'],
  wins:n => n==='1' ? ['Schaffe alle 100 Wellen','Clear all 100 waves'] : [`Schaffe ${n}-mal alle 100 Wellen`,`Clear all 100 waves ${n} times`]
}

export const unlocks = [
  // Moons: the first one is always there, each opens the next one
  ['moon:half','moon:new',1],['moon:full','moon:half',1],
  // Figures: the hunter is always there
  ['hero:bulwark','wave',10],['hero:weaver','casts',300],['hero:dancer','clean',30],['hero:swarm','kills',1500],['hero:time','best',30000],
  // Trials: every figure has one, it makes its ultimate ability stronger. The sum of all points counts too.
  ['ult:hunter','trial:hunter',20,30000],['ult:bulwark','trial:bulwark',5,70000],['ult:weaver','trial:weaver',60,130000],
  ['ult:dancer','trial:dancer',25,220000],['ult:swarm','trial:swarm',500,360000],['ult:time','trial:time',150,600000],
  // Prismatic items. Eleven of them are there from the beginning.
  ['item:winzling','flashes',150],['item:vier-seelen','twists',10],['item:allesfresser','kills',800],['item:glaskanone','crits',400],['item:krone-ohne-kratzer','unhurt',5],
  ['item:sternenspeer','best',12000],['item:zockerhand','purse',4000],['item:wundertuete','itemCount',30],['item:zweites-leben','brink',3],['item:zeitzuender','wave',25],
  ['item:drachenherz','bosses',12],['item:spiegelkoenig','comboCount',10],['item:zeitmaschine','casts',1500],['item:nachthimmel','sum',60000],['item:blutkelch','elites',60],
  ['item:goldene-hand','thieves',10],['item:kernreaktor','cores',250],['item:weltenkette','wave',40],['item:kriegstrommel','streak',12],['item:federleicht','flashes',500],
  ['item:eiszeit','sum',100000],['item:phoenixfeder','brink',8],['item:alchemistenkoffer','events',20],['item:sammlerkrone','comboCount',25],['item:dauerfeuer','kills',3500],
  ['item:chaoswuerfel','ways',120],['item:schattenkrone','elites',200],['item:waage','itemCount',90],['item:gluecksrad','perfect',3],['item:uhrwerkherz','upgrades',40],
  ['item:joker','comboCount',15],['item:leihausweis','itemCount',45],['item:verstaerker','comboCount',35],['item:chamaeleon','foeCount',35],['item:schachuhr','bosses',20],
  ['item:schneeballsystem','kills',2000],['item:filmrolle','sum',40000],['item:wunderlampe','events',12],
  // Other items
  ['item:doppelgaenger','comboCount',5],['item:schwarzes-loch','bosses',5],['item:titanenform','wave',20],['item:zeitstopp','ults',10],['item:meteor','best',20000],
  ['item:tarnkappe','clean',15],['item:verwandlungsstab','foeCount',30],['item:enterhaken','ways',40],['item:werkzeugtasche','upgrades',10],['item:kompass','events',8],
  ['item:schatzkarte','cores',80],['item:schneekugel','twists',5],['item:notizbuch','comboCount',3],['item:kopfgeldbrief','elites',20],['item:blutvertrag','brink',1],['item:gluecksklee','thieves',3],
  ['item:testament','brink',2],['item:generalschluessel','ways',25],['item:schuldschein','purse',2500],['item:geisterzug','ults',5],['item:flutwelle','wave',18],['item:buecherwurm','comboCount',8],
  ['item:wanderpokal','best',8000],['item:adventskalender','twists',3],['item:rucksack','itemCount',15],['item:goldene-kugel','crits',100],['item:rote-karte','clean',5],['item:matroschka','brink',5],
  // Rooms of the map
  ['way:vault','bosses',3],['way:prism','wave',30],['way:anvil','upgrades',5],['way:duel','elites',30],['way:rift','ways',60],['way:hatch','kills',400],
  ['way:echo','casts',600],['way:arsenal','crits',150],['way:maw','wave',15],['way:poster','cores',40],['way:pawn','itemCount',20],['way:bridge','clean',8]
].map(([id,key,n,sum]) => ({id,key,n,sum,type:id.split(':')[0],what:id.slice(id.indexOf(':')+1)}))
export const lockOf = Object.fromEntries(unlocks.map(u => [u.id,u]))

const plain = (n, lang) => n.toLocaleString(lang==='en' ? 'en-GB' : 'de-DE')
export const task = (u, lang) => words[u.key](u.n>=1000 ? plain(u.n,lang) : String(u.n))[lang==='en' ? 1 : 0]
export const other = (u, lang, now) => u.sum ? `${lang==='en' ? 'or' : 'oder'} ${plain(Math.min(Math.floor(now),u.sum),lang)}\u00a0/\u00a0${plain(u.sum,lang)} ${lang==='en' ? 'points in total' : 'Punkte insgesamt'}` : ''
// The name of the thing that opens
export function title(u, lang) {
  const x = {hero:heroOf,ult:heroOf,item:byId,way:wayOf,moon:moonOf}[u.type][u.what]
  return u.type==='ult' ? `${lang==='en' ? 'Ultimate' : 'Ult'} +${mastery}${lang==='en' ? '' : '\u00a0'}% (${x[lang]})` : x[lang]
}
