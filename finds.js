// The hidden surprises: which ones there are and which ones you have found.
// What they do is written in secrets.js. No peeking!
// "words" work in the search, "episode" waits for that episode to be checked off.
import { fold } from './search.js'

export const secrets = [
  {id:'tangle', motif:'spiral', name:['Bandsalat','Tape tangle'], hint:['Dreh eine Kassette lieber nicht zu oft hintereinander.','Better not turn a tape too many times in a row.'], words:['bandsalat','tape tangle']},
  {id:'logo', motif:'frog', name:['Kassettensalto','Somersault'], hint:['Das Logo ist kitzelig.','The logo is ticklish.']},
  {id:'gear', motif:'cog', name:['Schraube locker','A screw loose'], hint:['Auch ein Zahnrad hält nicht alles aus.','Even a gear can only take so much.']},
  {id:'stripes', motif:'rainbow', name:['Streifenrennen','Racing stripes'], hint:['Drei Streifen stehen neben der Überschrift am Start.','Three stripes next to the headline are ready to race.']},
  {id:'flame', motif:'flame', name:['Feuer und Flamme','On fire'], hint:['Im Verlauf brennt ein kleines Feuer. Schür es!','A small fire burns in the history. Stoke it!']},
  {id:'barcode', motif:'badge', name:['An der Kasse','At the checkout'], hint:['Dein Ausweis hat einen Strichcode. Halt ihn an den Scanner.','Your card has a barcode. Hold it to the scanner.']},
  {id:'forward', motif:'train-front', name:['Schneller Vorlauf','Fast forward'], hint:['Eine lange Serie und ein schneller Finger.','A long series and a quick finger.']},
  {id:'saver', motif:'moon', name:['Bildschirmschoner','Screensaver'], hint:['Lass die Watchlist einfach mal ein paar Minuten in Ruhe.','Just leave the watchlist alone for a few minutes.'], words:['bildschirmschoner','screensaver','dvd']},
  {id:'bankai', motif:'swords', name:['Bankai','Bankai'], hint:['Ichigos Schwert hat eine zweite Stufe. Die Lupe hört zu.','Ichigo’s sword has a second stage. The search is listening.'], words:['bankai','getsuga tensho','getsuga tenshou','tensa zangetsu']},
  {id:'clones', motif:'bubbles', name:['Schattendoppelgänger','Shadow clones'], hint:['Naruto ist nie allein. Sag der Lupe sein liebstes Jutsu.','Naruto is never alone. Tell the search his favourite jutsu.'], words:['schattendoppelgänger','jutsu der schattendoppelgänger','kage bunshin','kage bunshin no jutsu','shadow clone','shadow clones','shadow clone jutsu']},
  {id:'gum', motif:'hand-fist', name:['Gum-Gum','Gum-Gum'], hint:['Aus welchem Stoff ist Ruffy? Sag es der Lupe zweimal.','What is Luffy made of? Tell the search twice.'], words:['gum gum','gummi gummi','gomu gomu','gomu gomu no mi','gum gum pistole','gum gum pistol','gomu gomu no pistol']},
  {id:'dempsey', motif:'glove', name:['Dempsey Roll','Dempsey Roll'], hint:['Ippos stärkster Angriff sieht aus wie eine liegende Acht.','Ippo’s strongest attack looks like an eight lying on its side.'], words:['dempsey roll','dempsey']},
  {id:'exchange', motif:'flask-conical', name:['Äquivalenter Tausch','Equivalent exchange'], hint:['Wer etwas bekommen will, muss etwas Gleichwertiges geben. Wie heißt dieses Gesetz?','To obtain something, you must give something of equal value. What is this law called?'], words:['äquivalenter tausch','äquivalenter austausch','equivalent exchange','alchemie','alchemy']},
  {id:'torch', motif:'eclipse', name:['Das Monster ohne Namen','The nameless monster'], hint:['Dr. Tenma sucht einen Mann. Kennst du seinen Vornamen?','Dr. Tenma is looking for a man. Do you know his first name?'], words:['johan','johan liebert','das monster ohne namen','monster ohne namen','nameless monster','the nameless monster']},
  {id:'betamax', motif:'bomb', name:['Falsches Format','Wrong format'], hint:['VHS hatte in den Achtzigern einen großen Rivalen.','VHS had a great rival in the eighties.'], words:['betamax','beta max','video 2000']},
  {id:'rewind', motif:'hourglass', name:['Bitte zurückspulen','Be kind, rewind'], hint:['Worum bat jede Videothek, bevor man die Kassette zurückgab?','What did every video store ask for before you returned a tape?'], words:['zurückspulen','bitte zurückspulen','rewind','be kind rewind','please rewind']},
  {id:'pause', motif:'lock', name:['Standbild','Freeze frame'], hint:['Jeder Rekorder hat eine Taste, die alles anhält.','Every recorder has a button that stops everything.'], words:['pause','standbild','freeze frame']},
  {id:'testcard', motif:'target', name:['Sendeschluss','End of broadcast'], hint:['Früher machte auch das Fernsehen nachts Feierabend.','Even television used to call it a night.'], words:['sendeschluss','testbild','test card','testcard','end of broadcast']},
  {id:'konami', motif:'gem', name:['Kanal AV 1','Channel AV 1'], hint:['Hoch, hoch, runter, runter … Am Handy genügt der Name der Spielefirma. Die Belohnung wartet im Zahnrad.','Up, up, down, down … On a phone, the name of the game studio will do. Your reward waits in the settings.'], words:['konami','konami code','av1','av 1']},
  {id:'april', motif:'fish', name:['Aprilscherz','April Fools'], hint:['Am 1. April stehen die falschen Kassetten im Regal. Die Lupe kann nicht so lange warten.','On April 1st the wrong tapes are on the shelf. The search cannot wait that long.'], words:['aprilscherz','april april','april','april fools','april fool']},
  {id:'snow', motif:'snowflake', name:['Weiße Weihnacht','White Christmas'], hint:['An den Weihnachtstagen lohnt sich ein Tipp auf das Logo. Sonst hilft ein Wort in der Lupe.','Tap the logo at Christmas. On other days a word in the search will help.'], words:['weihnachten','frohe weihnachten','christmas','merry christmas','schnee','snow']},
  {id:'fireworks', motif:'sparkles', name:['Prosit Neujahr','Happy New Year'], hint:['Zum Jahreswechsel knallt es auf dem Logo. Die Lupe feiert das ganze Jahr.','The logo celebrates the new year. The search celebrates all year round.'], words:['silvester','neujahr','feuerwerk','prosit neujahr','frohes neues jahr','new year','happy new year','fireworks']},
  {id:'noon', motif:'sun', name:['12:00','12:00'], hint:['Diese Uhrzeit blinkte früher auf jedem Rekorder. Leg genau dann eine Kassette ein.','Every recorder used to blink this time. Put in a tape right then.']},
  {id:'ghost', motif:'ghost', name:['Geisterstunde','Witching hour'], hint:['Nach Mitternacht dreht sich im Regal etwas ganz von allein. Warte still.','After midnight something on the shelf turns all by itself. Wait quietly.']},
  {id:'gear5', motif:'cloud', name:['Gear 5','Gear 5'], hint:['One Piece: Ruffy erreicht sein Maximum.','One Piece: Luffy reaches his peak.'], episode:['onepiece',1071]},
  {id:'merry', motif:'sailboat', name:['Danke, Flying Lamb','Thank you, Merry'], hint:['One Piece: Abschied vom großartigsten Piratenschiff aller Zeiten.','One Piece: farewell to the greatest pirate ship of all time.'], episode:['onepiece',312]},
  {id:'leaves', motif:'leaf', name:['Die Heimkehr','Homecoming'], hint:['Naruto Shippuden: Jemand kommt nach langer Zeit nach Hause.','Naruto Shippuden: someone comes home after a long time.'], episode:['naruto',1]},
  {id:'petals', motif:'sakura', name:['Tausend Kirschblüten','A thousand cherry blossoms'], hint:['Bleach: Zangetsu durchbricht den Himmel.','Bleach: Zangetsu thrusts through the sky.'], episode:['bleach',57]},
  {id:'confetti', motif:'trophy', name:['Der Sieger','The winner'], hint:['Hajime no Ippo: Wer bis zur letzten Folge durchhält, wird gefeiert.','Hajime no Ippo: those who last until the final episode are celebrated.'], episode:['ippo',126]},
  {id:'rain', motif:'cloud-rain', name:['Es fängt an zu regnen','It is starting to rain'], hint:['Fullmetal Alchemist: Zwei Freunde gehen getrennte Wege.','Fullmetal Alchemist: two friends part ways.'], episode:['fmab',10]},
  {id:'blackout', motif:'door', name:['Licht aus','Lights out'], hint:['Monster: Ganz am Ende zeigt sich, wer das wahre Monster ist.','Monster: only the very end shows who the real monster is.'], episode:['monster',74]},
  {id:'console', motif:'key-round', name:['Hinter den Kulissen','Behind the scenes'], hint:['Am Computer: Drück F12 und lies, was in der Konsole steht.','On a computer: press F12 and read what the console says.']}
]

// Only the time of each find is stored. It travels with the other progress.
const key = 'kassetto-secrets'
let found = {}
const known = id => secrets.some(secret => secret.id===id)
export function setFinds(finds) {
  found = Object.fromEntries(Object.entries(finds ?? {}).filter(([id,time]) => known(id) && time>0))
}
try { setFinds(JSON.parse(localStorage.getItem(key))) } catch {}
export const saveFinds = () => { try { localStorage.setItem(key,JSON.stringify(found)) } catch {} }
export const finds = () => ({...found})
export const isFound = id => !!found[id]
export const secretFor = query => secrets.find(({words}) => words?.some(word=>fold(word)===fold(query)))
export function discover(id, now = Date.now()) {
  if (found[id] || !known(id)) return false
  found[id] = now
  saveFinds()
  return true
}
