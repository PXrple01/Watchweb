// Words for the file in the lobby: a riddle for every item, so that you can guess what fits, and a
// line about every enemy. None of the riddles says the name.
const rows = text => Object.fromEntries(text.trim().split('\n').map(l => { const [ids,de,en] = l.split('|'); return [ids,{de,en}] }))

export const clues = rows(`
kurzklinge|Klein, scharf, der Anfang von allem|Small, sharp, the beginning of everything
funkenstein|Ein Stein, der knistert|A stone that crackles
flinkdolch|Schneller als das Auge|Faster than the eye
zielauge|Es blinzelt nie|It never blinks
blutzahn|Er beißt und trinkt|It bites and drinks
rotglas|Rot und voller Leben|Red and full of life
blechweste|Billig, aber besser als nichts am Leib|Cheap, but better than wearing nothing
moosperle|Grün und weich, sie wächst nach|Green and soft, it grows back
taktkugel|Sie tickt leise in der Hand|It ticks quietly in your hand
wanderschuhe|Damit fängt jede Reise an|Every journey starts with these
blutschwur|Ein Versprechen, das in den Adern brennt|A promise that burns in your veins
gierzahn|Er hat schon wieder Hunger|It is hungry again
bleikrone|Wer sie trägt, steht fest und kommt kaum vom Fleck|Whoever wears it stands firm and hardly moves
glassehne|Gespannt bis kurz vor dem Zerbrechen|Drawn until just before it breaks
stummbuch|Alle Seiten sind voll, aber niemand liest sie vor|Every page is full, but nobody reads it out
rastuhr|Sie tickt, als wäre sie auf der Flucht|It ticks as if it were on the run
henkersauge|Es sieht nur die eine Stelle am Hals|It only sees that one spot on the neck
ungeduld|Die Lunte brennt schon|The fuse is already lit
kernfresser|Er schnurrt nur, wenn der Napf voll ist|It only purrs when the bowl is full
koeder|Ein Licht im Dunkeln, und alle kommen|A light in the dark, and everyone comes
splitterherz|Es schlägt laut und schneidet dabei|It beats loudly and cuts as it does
einzelgaenger|Er isst immer allein|They always eat alone
sonnenklinge|Geschmiedet am hellsten Tag|Forged on the brightest day
dreifachsehne|Einmal ziehen, dreimal treffen|Draw once, hit three times
donnerfeder|Leicht wie ein Vogel, laut wie ein Gewitter|Light as a bird, loud as a storm
weitblick|Wer weit weg steht, sieht mehr|Those who stand far away see more
fernrohr|Es holt die Ferne ganz nah heran|It brings far things very close
koenigsdorn|Selbst Mächtige fürchten diesen Stich|Even the mighty fear this sting
drittschlag|Aller guten Dinge sind drei|Good things come in threes
glutklinge|Diese Schneide ist nie ganz kalt|This edge never cools down completely
blutmond|Er steht rot am Himmel|It hangs red in the sky
kreissaege|Rund, laut und nichts für Finger|Round, loud and bad for fingers
schlussstrich|Der letzte Strich unter jeder Rechnung|The last line under every bill
riesenfaeller|Je größer der Gegner, desto lieber|The bigger the enemy, the better
rostbrecher|Danach hält kein Panzer mehr|No armour holds after this
eisfaust|Ein sehr kalter Händedruck|A very cold handshake
siegeslauf|Wer gewinnt, läuft noch schneller|Winners run even faster
ehrgeiz|Es will immer noch mehr|It always wants more
pendelaxt|Sie schwingt hin und her|It swings back and forth
bohrbolzen|Er dreht sich durch alles hindurch|It spins its way through everything
zwillingsdolche|Zwei, die sich sehr ähnlich sehen|Two that look very much alike
stachelkette|Glied für Glied tut es weh|It hurts link by link
adlerauge|Von oben entgeht ihm nichts|Nothing escapes it from above
kopfgeldbrief|Ein Papier mit Siegel und einem Namen darauf|A paper with a seal and a name on it
schnellfeuergurt|Viel Nachschub, um die Hüfte getragen|Plenty of supplies, worn around the hips
wuchtring|Klein am Finger, schwer im Schlag|Small on the finger, heavy in the punch
blutvertrag|Mit der Hand unterschrieben, und nicht mit Tinte|Signed by hand, and not in ink
splitterpfeil|Er kommt an und wird zu vielen|It arrives and becomes many
magnetklinge|Eisen kommt ihr gern entgegen|Iron likes to come closer to it
messerfaecher|Er kühlt nicht, er schneidet|It does not cool you, it cuts
jagdhorn|Ein tiefer Ton, und das große Wild flieht|One deep note and the big game runs
hexenspitze|Man trägt sie auf dem Kopf und murmelt|You wear it on your head and mumble
echofunken|Was du rufst, blitzt zurück|What you call out flashes back
fiebermaske|Darunter wird es sehr heiß|It gets very hot underneath
reifzepter|Ein Stab mit weißem Hauch|A staff with a white breath
nachklang|Der Ton ist weg, und doch noch da|The sound is gone and still there
taktgeber|Er schlägt, und alle folgen|It beats and everyone follows
faecherlinse|Aus einem Strahl werden mehrere|One beam becomes several
wurfholz|Es findet immer nach Hause|It always finds its way home
jahresring|Innen erzählt er, wie alt er ist|Inside, it tells its age
sturmzeichen|Seefahrer lesen es am Himmel|Sailors read it in the sky
restglut|Das Feuer ist aus. Fast|The fire is out. Almost
nachtlaterne|Ein kleines Licht für dunkle Wege|A small light for dark paths
leerennadel|Sie näht nicht, sie bohrt Löcher ins Nichts|It does not sew, it pokes holes into nothing
zauberfaust|Zuschlagen und zaubern zugleich|Punching and casting at once
saugkerze|Ihre Flamme wärmt nur den, der sie hält|Its flame only warms the one who holds it
spiegelprisma|Licht geht weiß hinein und bunt heraus|Light goes in white and comes out colourful
sonnenuhr|Sie geht nie nach, aber nachts steht sie still|It is never slow, but it stops at night
giftflasche|Gut verkorkt und besser nicht probieren|Well corked and better left untasted
mondscherbe|Ein Stück ist nachts herabgefallen|A piece fell down one night
hagelkorn|Es fällt im Sommer und ist trotzdem kalt|It falls in summer and is cold anyway
tintenfass|Darin wohnen alle Wörter, die noch fehlen|All the words still missing live in there
seelenglas|Darin schwimmt etwas, das einmal jemand war|Something that used to be someone floats inside
stossstab|Ein Widder wohnt an seiner Spitze|A ram lives at its tip
doppelkerze|Zwei Flammen, ein Wachs|Two flames, one wax
blitzableiter|Er steht auf dem Dach und wartet|It stands on the roof and waits
runenstein|Ein altes Zeichen glimmt darin|An old sign glows in it
klangkristall|Tippe ihn an, und er singt|Tap it and it sings
nachtfalter|Er kann das Licht nicht in Ruhe lassen|It cannot leave the light alone
riesenherz|Es schlägt langsam und füllt die ganze Brust|It beats slowly and fills the whole chest
ofenpanzer|Wer ihn umarmt, verbrennt sich|Whoever hugs it gets burnt
igelpanzer|Rundherum spitz|Pointy all around
waldherz|Mitten zwischen den Bäumen klopft es|It knocks in the middle of the trees
blutharnisch|Eine rote Rüstung, die mitlebt|A red armour that lives along
letzte-linie|Bis hierher und nicht weiter|This far and no further
zweites-leben|Das Ende ist diesmal nur eine Pause|This time the end is only a break
schmerzspeicher|Er vergisst keinen einzigen Schlag|It never forgets a single blow
nebelschleier|Grau, feucht und undurchsichtig|Grey, damp and hard to see through
winteruhr|Bei Frost gehen ihre Zeiger langsamer|Its hands move slower in the frost
klangschale|Ein Schlag am Rand, dann Ruhe|One tap on the rim, then calm
seelenpumpe|Sie holt aus anderen, was dir fehlt|It takes from others what you lack
rammbock|Er klopft nicht an|It does not knock first
schuppenhaut|Früher trug sie jemand mit Flügeln|Someone with wings used to wear it
kugelfang|Geschosse enden hier|Shots end here
steinmantel|Schwerer Stoff, aus dem Berg geschnitten|Heavy cloth, cut from the mountain
ankerkette|Sie hält Schiffe und auch dich|It holds ships, and you too
turmschild|Hoch wie eine Burgmauer|High as a castle wall
blutegel|Er lebt im Teich und hat immer Durst|It lives in the pond and is always thirsty
bergkristall|Klar gewachsen, tief im Fels|Grown clear, deep in the rock
rachegeist|Er hat noch etwas zu klären|It still has something to settle
wurzelwerk|Es hält den Baum und trinkt im Dunkeln|It holds the tree and drinks in the dark
federkissen|Weich, und nachts ganz nah am Ohr|Soft, and close to your ear at night
eisenlunge|Sie atmet schwer und gibt nie auf|It breathes heavily and never gives up
schneckenhaus|Wer es trägt, ist immer daheim|Whoever wears it is always at home
gegengewicht|Es hängt auf der anderen Seite|It hangs on the other side
notanker|Der letzte Halt, wenn der Sturm gewinnt|The last hold when the storm is winning
windschuhe|Der Boden berührt sie kaum|The ground hardly touches them
klarschuhe|Durchsichtig und schnell wieder bereit|See-through and soon ready again
kampfschuhe|Geschnürt für den Ring|Laced up for the ring
eisenschuhe|Sie lassen sich von nichts bremsen|Nothing slows them down
funkenschuhe|Bei jedem Schritt knistert es|Every step crackles
goldzahn|Er glänzt, wenn jemand grinst|It shines when someone grins
sparschwein|Es frisst nur Kleingeld|It only eats small change
stammkarte|Damit kennt man dich beim Händler|The merchant knows you by it
stoppuhr|Ein Druck, und jede Sekunde zählt|One press and every second counts
weisse-weste|Noch kein einziger Fleck|Not a single stain yet
jagdguertel|Daran hängt die Beute|The prey hangs from it
thermoskanne|Hält warm bis zur nächsten Pause|Keeps warm until the next break
tauschmuenze|Hat zwei Seiten und wechselt gern den Besitzer|Has two sides and likes to change hands
lupe|Kleines wird groß|Small things become big
kernmagnet|Leuchtendes fliegt ihm zu|Glowing things fly towards it
wuerfelbecher|Schütteln, umdrehen, hoffen|Shake, turn over, hope
gluecksklee|Drei hätte jeder, dieses hat vier|Anyone has three, this one has four
kompass|Er weiß immer, wo Norden ist|It always knows where north is
siebenmeiler|Ein Schritt, und das Dorf ist weg|One step and the village is gone
notizbuch|Leere Seiten für alles, was du entdeckst|Empty pages for all you discover
feuerzeug|Klick, und es wird hell|Click and there is light
werkzeugtasche|Hammer, Zange und noch mehr|Hammer, pliers and more
startglocke|Sie läutet nur ganz am Anfang|It only rings at the very start
schatzkarte|Zehn Schritte nach links, dann graben|Ten steps to the left, then dig
schneekugel|Schütteln, und es ist Winter|Shake it and it is winter
duesenrucksack|Auf dem Rücken, und ab nach oben|On your back, and up you go
stille-sekunde|Ein Augenblick, in dem nichts geschieht|A moment in which nothing happens
eisatem|Ausatmen, und alles klirrt|Breathe out and everything clinks
prallschild|Es wirft zurück, was kommt|It throws back whatever comes
kettenblitz|Er springt vom einen zum nächsten|It jumps from one to the next
rueckspultaste|Jede Kassette kennt sie|Every tape knows it
doppelgaenger|Er sieht aus wie du, ist es aber nicht|Looks like you, but is not you
zeitlupe|Alles zieht sich wie Honig|Everything moves like honey
klingensprung|Erst fliegt der Stahl, dann du|First the steel flies, then you
windmauer|Unsichtbar, und doch kommt nichts durch|Invisible, and yet nothing gets through
fallenkiste|Vergraben und vergessen, bis es klickt|Buried and forgotten until it clicks
sternenregen|Wünsch dir schnell ganz viel|Quick, make many wishes
schwarzes-loch|Was hineinfällt, kommt nie zurück|What falls in never comes back
titanenform|Plötzlich bist du der Größte|Suddenly you are the biggest
horizontstrahl|Eine Linie aus Licht, von Rand zu Rand|A line of light from edge to edge
hakenwurf|Komm mal her|Come over here
feuerspur|Fußstapfen, die noch rauchen|Footprints that still smoke
heilkreis|Ein Fleck Boden, auf dem alles wieder gut wird|A patch of ground where all gets well
geschuetz|Drei Beine, ein Rohr, kein Schlaf|Three legs, one barrel, no sleep
schockwelle|Der Boden macht einen Satz nach außen|The ground leaps outwards
tarnkappe|Wer sie aufsetzt, ist weg|Whoever puts it on is gone
klingenwirbel|Sich drehen, bis keiner mehr steht|Spinning until nobody stands
zeitstopp|Alle Zeiger bleiben stehen|All the hands stand still
enterhaken|Seil dran, werfen, hinüberschwingen|Tie a rope, throw it, swing across
verwandlungsstab|Eben noch gefährlich, jetzt eine Kröte|Dangerous a moment ago, now a toad
meteor|Er war lange unterwegs und bremst nicht|It travelled far and does not brake
turmhoch|Von dort oben sieht alles klein aus|Everything looks small from up there
winzling|Schwer zu treffen, weil kaum zu sehen|Hard to hit because it is hardly there
krone-ohne-kratzer|Ihr Träger wurde nie berührt|Its owner was never touched
allesfresser|Er wird nie satt|It never gets enough
vier-seelen|Feuer, Wind, Fels und Wasser|Fire, wind, rock and water
sichelschnitt|Ein Bogen wie bei der Ernte|A curve like at harvest time
gewitterkrone|Ihr Träger herrscht über Wolken|Its owner rules the clouds
zeitzuender|Tick, tick, und erst dann|Tick, tick, and only then
kaefernest|Es krabbelt darin|Something is crawling inside
kreisklingen|Sie umrunden dich wie Monde|They circle you like moons
sternenspeer|Bis ans Ende des Himmels geworfen|Thrown to the end of the sky
zockerhand|Sie hält alle Karten und zittert nicht|It holds all the cards and does not shake
wundertuete|Niemand weiß, was drin ist|Nobody knows what is inside
phasenklinge|Hier, und zugleich ein Stück daneben|Here, and also a little beside it
glaskanone|Riesiger Knall, dünne Wand|Huge bang, thin wall
porzellanhaut|Vornehm blass und sehr zerbrechlich|Elegantly pale and very fragile
drachenherz|Es schlägt im Feuer weiter|It keeps beating in the fire
spiegelkoenig|Ein Herrscher, der alles zweimal tut|A ruler who does everything twice
zeitmaschine|Gestern liegt gleich um die Ecke|Yesterday is just around the corner
nachthimmel|Eine Kugel voller ferner Lichter|A ball full of distant lights
blutkelch|Ein Becher, der nie leer wird|A cup that never runs dry
goldene-hand|Was sie berührt, wird wertvoll|What it touches becomes precious
kernreaktor|In seiner Mitte leuchtet reine Kraft|Pure power glows at its centre
weltenkette|Ganze Planeten, aufgereiht wie Perlen|Whole planets threaded like beads
kriegstrommel|Ihr Dröhnen macht allen Mut|Its booming gives everyone courage
federleicht|Der Wind trägt dich fort|The wind carries you away
eiszeit|Als die Mammuts noch lebten|When mammoths still lived
phoenixfeder|Aus der Asche steht sie wieder auf|It rises again from the ashes
alchemistenkoffer|Bunte Fläschchen, sorgfältig sortiert|Colourful little bottles, carefully sorted
sammlerkrone|Nur wer alles hat, darf sie tragen|Only those who have it all may wear it
dauerfeuer|Es hört einfach nicht auf|It simply does not stop
chaoswuerfel|Jede Seite zeigt etwas anderes|Every side shows something else
gluecksrad|Es dreht sich, und alle halten den Atem an|It spins and everyone holds their breath
uhrwerkherz|Zahnräder statt Adern|Cogs instead of veins
schattenkrone|Die Besiegten gehorchen ihr|The defeated obey it
waage|Zwei Schalen, die sich einigen|Two pans that agree with each other
gegenbild|Hebst du links die Hand, hebt es sie rechts|You raise your left hand, it raises its right
kieselstein|Er passt genau in die Hand und nervt im Schuh|It fits right in your hand and annoys you in a shoe
gummiband|Zieh daran, und es will sofort zurück|Pull it and it wants to go right back
murmel|Rund, bunt und immer unterwegs|Round, colourful and always on the move
papierflieger|Ein gefaltetes Blatt mit großen Plänen|A folded sheet with big plans
briefmarke|Klein, gezackt, und Sammler werden nervös|Small, jagged, and collectors get nervous
streichholz|Einmal reiben, dann wird es hell|One strike and it gets bright
kaugummi|Süß im Mund, lästig am Schuh|Sweet in your mouth, annoying on your shoe
kreide|Weiß an den Fingern, weiß am Boden|White on your fingers, white on the ground
trillerpfeife|Ein Ton, und alle bleiben stehen|One sound and everyone stands still
regenschirm|Er mag nur schlechtes Wetter|It only likes bad weather
windrad|Ohne Brise steht es still|Without a breeze it stands still
wuerfelzucker|Weiß, eckig und macht munter|White, square and it keeps you awake
kerzenstummel|Fast heruntergebrannt, aber noch hell|Almost burned down but still bright
seifenblase|Sie schillert, schwebt und platzt|It shimmers, floats and pops
stecknadel|Ein winziger Piks an der richtigen Stelle|A tiny prick in the right place
aufziehmaus|Ein Schlüssel im Rücken, und sie flitzt los|A key in its back and off it goes
zahnrad|Eins greift ins andere|One bites into the next
gluehwuermchen|Ein kleines Licht, das im Juni tanzt|A little light that dances in June
angelhaken|Krumm und sehr geduldig|Bent and very patient
wollknaeuel|Katzen lieben es, Füße nicht|Cats love it, feet do not
pflaster|Es klebt auf jedem aufgeschürften Knie|It sticks to every scraped knee
geflecktes-ei|Warm halten und abwarten|Keep it warm and wait
kohlestueck|Schwarz und unscheinbar, aber es hält viel aus|Black and plain, but it can take a lot
raupe|Sie frisst, kriecht und träumt vom Fliegen|It eats, crawls and dreams of flying
knospe|Noch ist sie zu|It is still closed
sandkorn|Eines von unendlich vielen|One of countless many
stempelkarte|Vier Abdrücke, und der fünfte lohnt sich|Four marks, and the fifth is worth it
abholschein|Bitte vorzeigen, liegt hinten bereit|Please show this, it is ready in the back
zwiebel|Wer sie aufschneidet, weint|Whoever cuts it open cries
eieruhr|Sie klingelt, wenn das Frühstück fertig ist|It rings when breakfast is ready
sandburg|Gebaut für einen Nachmittag, bis die Flut kommt|Built for one afternoon, until the tide comes
luftballon|Bloß nicht loslassen|Just do not let go
rubbellos|Mit einer Münze findest du es heraus|A coin will tell you
wetzstein|Er macht Stumpfes wieder gefährlich|It makes blunt things dangerous again
dampfkessel|Je länger man wartet, desto mehr zischt es|The longer you wait, the more it hisses
kettenhemd|Tausend Ringe auf den Schultern|A thousand rings on your shoulders
reiseapotheke|Eine kleine Tasche für große Wehwehchen|A small bag for big aches
rennfahne|Wenn sie fällt, treten alle aufs Gas|When it drops, everyone hits the gas
zielwasser|Ein Schluck, und die Hand zittert nicht mehr|One sip and your hand no longer shakes
sternenkern|Das Herz von etwas, das am Himmel verglüht ist|The heart of something that burned out in the sky
kronzacken|Drei Spitzen, die niemandem mehr gehören|Three points that belong to nobody any more
brutei|Es pocht darin, und nicht nur einmal|Something knocks inside, and more than once
stundenzeiger|Er geht immer im Kreis und kommt nie an|It always goes in circles and never arrives
drachenfluegel|Ein einziger Schlag, und der Himmel grollt|A single beat and the sky rumbles
eisblume|Sie wächst nur an kalten Fenstern|It only grows on cold windows
marionettenkreuz|Wer daran zieht, lässt andere tanzen|Whoever pulls it makes others dance
krakenarm|Acht davon hatte er, einer reicht|There were eight of them, one is enough
steinauge|Wer hineinblickt, rührt sich nicht mehr|Whoever looks into it does not move again
sonnenfinsternis|Mittags wird es plötzlich Nacht|At noon it suddenly turns to night
jungdrache|Noch klein, aber er hustet schon Rauch|Still small, but it already coughs smoke
druckdiamant|Das Härteste, was aus Dunkelheit werden kann|The hardest thing that darkness can become
kaiserfalter|Früher konnte er nur kriechen|It used to only crawl
vollbluete|Der Frühling in seiner ganzen Pracht|Spring in all its glory
perle|Geduld, Schicht um Schicht|Patience, layer by layer
heimkehrer|Wirf ihn weg, und er steht wieder vor der Tür|Throw it away and it is back at your door
fallamboss|Wer darunter steht, sollte nicht nach oben schauen|Whoever stands below should not look up
bowlingkugel|Drei Löcher, zehn Ziele|Three holes, ten targets
fadenkreuz|Zwei Striche treffen sich genau auf dir|Two lines meet right on you
dominostein|Einer fällt, und dann fallen alle|One falls and then they all fall
zielscheibe|Bunte Ringe, und alle wollen in die Mitte|Coloured rings, and everyone wants the middle
wechselklinge|Sie bleibt keinem lange treu|It is never loyal to anyone for long
steinschleuder|Eine Astgabel, ein Band und schlechte Absichten|A forked branch, a band and bad intentions
kerbholz|Für jeden ein Schnitt, und keiner wird vergessen|A cut for each, and none is forgotten
wackelkontakt|Mal geht es, mal nicht, mal viel zu gut|Sometimes it works, sometimes not, sometimes far too well
goldene-kugel|Sie glänzt, und es gibt nur eine davon|It shines, and there is only one of it
haftladung|Sie klebt, sie blinkt, und dann ist es zu spät|It sticks, it blinks, and then it is too late
zwischenruf|Er lässt niemanden ausreden|It lets nobody finish
kurbel|Bleib stehen und dreh, dann läuft alles andere|Stand still and turn, then everything else runs
muenzwurf|Kopf oder Zahl, sie fragt nicht zweimal|Heads or tails, it never asks twice
klammeraffe|Er springt dich an und lässt nicht mehr los|It jumps at you and never lets go
mahngebuehr|Wer zu spät kommt, zahlt drauf|Whoever is late pays extra
feuerwerk|Ein Zischen, ein Knall, und alle schauen nach oben|A hiss, a bang, and everyone looks up
sollbruchstelle|Genau hier soll es knacken|This is exactly where it should crack
abrisskugel|Sie grüßt jedes Haus nur einmal|It greets every house only once
football|Ein Ei, um das sich alle streiten|An egg that everyone fights over
wanderpokal|Er gehört immer nur dem Besten, und nur bis morgen|It belongs only to the best, and only until tomorrow
kaffeekanne|Schwarz, heiß und schuld daran, dass du wach bist|Black, hot and the reason you are awake
wetterhahn|Er sitzt auf dem Dach und weiß, was kommt|It sits on the roof and knows what is coming
radiergummi|Fehler verschwinden, und es bleiben nur Krümel|Mistakes disappear and only crumbs remain
wunschbrunnen|Wirf etwas hinein und verrate es keinem|Throw something in and tell nobody
lesezeichen|Es weiß noch, wo du aufgehört hast|It still knows where you stopped
buecherwurm|Er verschlingt jede Seite, und zwar wirklich|It devours every page, quite literally
thermoschock|Erst zu heiß, dann zu kalt, dann ein Knacken|First too hot, then too cold, then a crack
lavalampe|Bunte Blasen steigen auf und haben es nicht eilig|Colourful blobs rise and are in no hurry
notenblatt|Fünf Linien und lauter schwarze Punkte|Five lines and lots of black dots
sternbild|Verbinde die Punkte, aber schau dafür nach oben|Connect the dots, but look up to do it
flaschenpost|Jahrelang unterwegs, und niemand kennt den Absender|On its way for years, and nobody knows the sender
farbkasten|Zwölf Näpfe und ein Glas mit trübem Wasser|Twelve little pans and a glass of cloudy water
schreibmaschine|Sie klappert, und am Ende der Zeile macht sie pling|It clatters, and at the end of the line it goes ding
zylinderhut|Oben feierlich, innen wohnt jemand mit langen Ohren|Solemn on top, and someone with long ears lives inside
brennglas|Es sammelt die Sonne auf einem einzigen Punkt|It gathers the sun in a single spot
brieftaube|Sie findet immer nach Hause, auch mit Gepäck|It always finds its way home, even with luggage
kettenbrief|Schick ihn weiter, sonst passiert etwas|Pass it on, or something will happen
kondensator|Er sammelt still und gibt alles auf einmal zurück|It collects quietly and gives it all back at once
zugabe|Der Vorhang ist zu, aber alle klatschen weiter|The curtain is down, but everyone keeps clapping
aufklappbuch|Dreh die Seite um, und ein Haus steht vor dir|Turn the page and a house stands before you
taschenrechner|Er irrt sich nie, aber hier rundet er großzügig|It is never wrong, but here it rounds generously
taschenlampe|Unter der Decke liest es sich damit am besten|Best for reading under the blanket
bandsalat|Einmal falsch gespult, und die Kassette ist beleidigt|Wound the wrong way once, and the cassette is offended
airbag|Er wartet jahrelang und hat dann einen einzigen Auftritt|It waits for years and then has a single performance
stoppschild|Acht Ecken und ein Wort|Eight corners and one word
versicherungspolice|Viel Kleingedrucktes, aber es zahlt, wenn es wehtut|Lots of small print, but it pays when it hurts
vogelscheuche|Stroh im Hemd, und die Krähen fallen darauf herein|Straw in the shirt, and the crows fall for it
stehaufmaennchen|Stoß es um, und es lächelt dich wieder an|Knock it over and it smiles at you again
rueckendeckung|Von hinten kommt hier niemand|Nobody gets you from behind
rettungsring|Er hängt an der Reling und hofft auf Langeweile|It hangs on the railing and hopes for boredom
mosaik|Lauter Scherben, und zusammen sind sie schön|Nothing but shards, and together they are beautiful
fanghandschuh|Viel zu groß für eine Hand, genau richtig für einen Ball|Far too big for a hand, just right for a ball
hamsterbacken|Vorräte gehören nicht in den Schrank, sondern ins Gesicht|Supplies belong not in the cupboard but in the face
haaresbreite|Knapper geht es nicht|It can not get any closer
schuldschein|Heute gerettet, morgen pleite|Saved today, broke tomorrow
kuckucksuhr|Zu jeder vollen Stunde schaut jemand aus der Tür|Every full hour somebody looks out of the door
brummkreisel|Er steht nur, solange er sich dreht|It only stands as long as it turns
rucksack|Er trägt alles, und du trägst ihn|It carries everything, and you carry it
springteufel|Deckel zu heißt nicht, dass Ruhe ist|A closed lid does not mean it is quiet
gegenpol|Je näher du kommst, desto mehr schiebt er dich weg|The closer you get, the more it pushes you away
matroschka|In ihr steckt eine, und in der steckt noch eine|Inside her is another, and inside that one yet another
spinnennetz|Acht Beine haben es gebaut, und jetzt warten sie|Eight legs built it, and now they wait
rueckfahrkarte|Wer sie hat, darf sich verlaufen|Whoever has one may get lost
fernbedienung|Sie liegt immer unter dem Sofakissen|It is always under the sofa cushion
popcornmaschine|Erst Stille, dann ein Plopp, dann überall|First silence, then a pop, then everywhere
felsenwurf|Der Berg kommt zu dir, und zwar rollend|The mountain comes to you, and it is rolling
rochade|König und Turm tauschen die Plätze|King and rook change places
staubsauger|Laut, hungrig, und Katzen hassen ihn|Loud, hungry, and cats hate it
luftpost|Es hat keine Adresse, aber einen Fallschirm|It has no address but a parachute
regieklappe|Ein Klack, und alles geht noch einmal von vorn los|One clack and everything starts again
kartentrick|Such dir eine aus und zeig sie mir nicht|Pick one and do not show me
rote-karte|Ein Pfiff, ein Fingerzeig, und einer darf duschen gehen|A whistle, a pointed finger, and someone may go and shower
geisterzug|Er steht in keinem Fahrplan|It is in no timetable
flutwelle|Das Meer zieht sich zurück, und das ist kein gutes Zeichen|The sea pulls back, and that is not a good sign
wegweiser|Er zeigt die Richtung, aber nicht die richtige|It shows a direction, but not the right one
sofortbild|Kurz warten, dann taucht dein Gesicht auf|Wait a moment and your face appears
joker|Im Kartenspiel ist er alles und nichts|In a deck of cards it is everything and nothing
leihausweis|Vier Wochen, dann muss es zurück|Four weeks, then it has to go back
verstaerker|Dreh ihn auf, und die Nachbarn sind wach|Turn it up and the neighbours are awake
chamaeleon|Du siehst es erst, wenn es blinzelt|You only see it when it blinks
schachuhr|Zwei Zifferblätter, und nur eins davon läuft|Two dials, and only one of them runs
perpetuum-mobile|Einmal angestoßen, nie wieder still|Pushed once, never still again
glueckssieben|Drei davon nebeneinander, und es regnet Münzen|Three of them in a row and it rains coins
schneeballsystem|Erst ganz klein, dann größer als du|First tiny, then bigger than you
filmrolle|Vierundzwanzig Bilder in jeder Sekunde|Twenty-four pictures in every second
roter-knopf|Bitte nicht drücken|Please do not press
wunderlampe|Reib daran und überleg dir gut, was du sagst|Rub it and think carefully about what you say
regenbogen|Am Ende soll ein Topf voll Gold stehen|They say a pot of gold waits at the end
adventskalender|Vierundzwanzig Gründe, früh aufzustehen|Twenty-four reasons to get up early
testament|Es wird erst geöffnet, wenn du nicht mehr da bist|It is only opened once you are gone
fliegender-teppich|Er liegt nicht im Wohnzimmer, er schwebt darüber|It does not lie in the living room, it floats above it
generalschluessel|Keine Tür sagt nein zu ihm|No door says no to it
dreidbrille|Ein Auge rot, ein Auge blau, und alles springt dich an|One eye red, one eye blue, and everything jumps at you
kaugummiautomat|Eine Münze, einmal drehen, und die Farbe ist Glückssache|One coin, one turn, and the colour is pure luck
andenken|Es ist nichts wert, und du gibst es nie her|It is worth nothing and you will never give it away
`)

export const about = rows(`
brawler|Kommt langsam auf dich zu und schlägt auf den Boden.|Walks up to you slowly and hits the ground.
jumper|Springt dorthin, wo du gerade stehst.|Jumps to where you are standing.
fan|Hält Abstand und schießt einen Fächer aus Kugeln.|Keeps away and shoots a fan of bullets.
beam|Lädt kurz auf und schießt dann quer über das Feld.|Charges for a moment, then shoots across the field.
swarm|Allein harmlos, aber nie allein.|Harmless alone, but never alone.
dasher|Zielt und rennt los. Tritt zur Seite.|Takes aim and charges. Step aside.
frost|Seine Eiskugeln machen dich langsam.|Its ice balls slow you down.
fuse|Rennt auf dich zu und explodiert.|Runs at you and explodes.
shield|Sein Schild fängt fast alles ab. Triff ihn von hinten.|Its shield stops almost everything. Hit it from behind.
miner|Wirft Bomben dorthin, wohin du ausweichen willst.|Drops bombs where you want to go.
thief|Stiehlt Punkte und flieht. Erwischst du ihn, bekommst du das Doppelte.|Steals points and runs. Catch it and you get twice as much.
whirl|Prallt von den Wänden ab und wird dabei schneller.|Bounces off the walls and gets faster.
cannon|Schießt über Felsen hinweg.|Shoots over rocks.
healer|Heilt die anderen. Besiege ihn zuerst.|Heals the others. Defeat it first.
splitter|Zerfällt in kleinere, wenn du ihn besiegst.|Falls apart into smaller ones when defeated.
boomer|Seine Bumerangs kommen zurück.|Its boomerangs come back.
poison|Hinterlässt eine giftige Spur.|Leaves a poisonous trail.
grabber|Zieht dich mit einem Haken zu sich.|Pulls you in with a hook.
drummer|Seine Schallringe haben eine Lücke. Geh hindurch.|Its rings of sound have a gap. Walk through it.
seeker|Seine Kugeln verfolgen dich eine Weile.|Its orbs follow you for a while.
twins|Zwischen den beiden brennt ein Strahl.|A beam burns between the two.
digger|Gräbt sich unter dir durch und sticht nach oben.|Digs below you and stabs upwards.
sniper|Zielt lange und trifft sehr hart.|Aims for a long time and hits very hard.
crystal|Dreht seine Strahlen wie ein Leuchtturm.|Turns its beams like a lighthouse.
beetle|Vorn gepanzert, hinten weich.|Armoured in front, soft at the back.
summoner|Ruft ständig neue Helfer.|Keeps calling new helpers.
imp|Klein, frech und immer zu mehreren.|Small, cheeky and always in groups.
ghost|Verschwindet und taucht hinter dir auf.|Vanishes and appears behind you.
hound|Jagt zu dritt, einer nach dem anderen.|Hunts in packs of three, one after the other.
weaver|Wirft Netze, in denen du kleben bleibst.|Throws webs that you get stuck in.
crow|Fliegt über dich hinweg und wirft Bomben ab.|Flies over you and drops bombs.
warden|Schützt andere, solange er lebt.|Protects others as long as it lives.
storm|Lässt Blitze in einer Reihe einschlagen.|Makes lightning strike in a row.
tower|Bewegt sich nie, schießt aber im Kreis.|Never moves but shoots in circles.
clocker|Seine Treffer kosten dich Abklingzeit.|Its hits cost you time on your abilities.
giant|Riesig und langsam. Bleib nicht vor ihm stehen.|Huge and slow. Do not stay in front of it.
juggler|Macht die Tricks aller anderen nach.|Copies the tricks of all the others.
nova|Ein Stern, der dich am Ende zu sich zieht.|A star that pulls you in at the end.
crown|Ihre Zacken lösen sich und jagen dich.|Its spikes come off and hunt you.
brood|Zerstöre die Eier, bevor sie schlüpfen.|Destroy the eggs before they hatch.
egg|Noch ist es ruhig darin.|It is still quiet inside.
clock|Lauf mit den Zeigern mit, nicht dagegen.|Walk with the hands, not against them.
drake|Kommt er herunter, ist deine Zeit gekommen.|When it comes down, your moment has come.
winter|In ihrem Ring aus Eis gibt es einen Ausgang.|There is one way out of her ring of ice.
puppeteer|Ohne seine Puppen ist er hilflos.|Helpless without the dolls.
doll|Tanzt, wie die Fäden es wollen.|Dances as the strings want it to.
kraken|Taucht ab und kommt unter dir hoch.|Dives and comes up below you.
stone|Vor seinem Blick schützt dich nur ein Felsen.|Only a rock protects you from its gaze.
sun|Fällt einer von beiden, wird der andere wütend.|If one of them falls, the other gets angry.
shadow|Kennt deine Q, deinen Flash und drei deiner Items.|Knows your Q, your Flash and three of your items.
echo|Eine blasse Kopie deines Schattens.|A pale copy of your shadow.
zero|Steht an zwei Orten zugleich. Auch sein Spiegelbild lässt sich treffen.|Stands in two places at once. You can hit its reflection as well.
`)

// What the file says about someone you have not met and can not simply meet
export const riddles = rows(`
zero|Wellen kommen zu jedem, der läuft. Es kommt zu dem, der bleibt.|Waves come to everyone who runs. It comes to the one who stays.
`)
