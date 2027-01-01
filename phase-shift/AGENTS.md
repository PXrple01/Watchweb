# Phase Shift – Übergabe

Für alle, die an Phase Shift arbeiten, auch wenn mehrere gleichzeitig dran sind (Claude und Codex). Die Regeln aus `AGENTS.md` im Hauptordner gelten weiter. **Zuerst `phase-shift/STAND.md` lesen:** wo wir stehen, was gewünscht ist und was schon schiefging.

## Zwei Fassungen

| Fassung | Wo | Stand |
| --- | --- | --- |
| Classic, im Browser | `phase-shift/` | online, bleibt wie sie ist |
| Phase Shift 3D, Godot 4.8, für Windows | `3d/` | wird weitergebaut, von **Claude**, nicht mehr von Codex. Eine ältere Fassung ist online unter `https://pxrple01.github.io/Watchweb/phase-shift-3d/` und bleibt, wie sie ist |

- Die Person, der das Spiel gehört, hat Codex am 31.12.2026 von der 3D-Fassung abbestellt. Codex ändert in `3d/` nichts, außer es wird ausdrücklich gewünscht. Seit dem 1.1.2027 soll Codex aber immer auf demselben Stand sein wie Claude. Dafür gibt es `STAND.md`, und beide halten die Datei aktuell.
- Classic gibt Regeln, Zahlen und Texte vor. Dateien der 3D-Fassung kommen nie in `phase-shift/`.

## So ist die 3D-Fassung gebaut

- **Die Regeln werden nicht nachgebaut.** Godot führt den Code aus `phase-shift/` selbst aus, auch die Menüs. `3d/rules/page.js` ist dafür eine winzige Webseite ohne Browser. Alles Neue in Classic ist nach `npm run build` von selbst auch in 3D da. Nur neue Gegner, Geschosse und Bilder brauchen dort noch ein Aussehen.
- `npm run build` im Hauptordner oder `node build.mjs` in `3d/` schreibt `rules/all.js` und die Modelle. Diese Dateien gehören mit in den Commit, `three.test.js` passt darauf auf. `items/` und `fonts/` sind nur Kopien aus `phase-shift/`, Git beachtet sie nicht.
- Im Browser teilen sich beide Fassungen denselben Spielstand. Die Windows-Version hat ihren eigenen.
- `rules/`: Regeln, Seiten und Stil. Was nur in 3D anders aussieht, steht in `rules/extra.css`. `scripts/`: was Godot zeichnet. `make/`: die Modelle, sie entstehen aus Code. `tools/`: Prüfungen und Fotos.
- **Figuren:** Knete mit dicker schwarzer Outline. Die Linie läuft nur außen herum, nie durch den Körper. Nichts ist eckig, nichts hat Knicke, alles hat einen weichen Schatten am Boden.
- **Licht:** wie ein kleines Spielzeug-Diorama, weich und sauber. Um das Feld liegt eine von fünf Welten, vorne und hinten leicht unscharf.
- **Menüs:** jede Seite ist ein Film, siehe Punkt 14. Eigene Dinge der 3D-Fassung:
  - **Spind** (`rules/locker.js`, `scripts/locker.gd`): das Menü der Figuren. Hinein kommt man mit dem Knopf „Spind“, einem Klick auf die Figur oder auf die vier Icons. Es öffnet sich immer bei der gewählten Figur, die anderen fünf kommen hinter ihr hervor. Nur hier wechselt man, und nur hier stehen die Texte zu den Fähigkeiten. Ein Klick auf eine Figur dreht den Ring den langen Weg herum, sodass die anderen vorbeifliegen. Er dreht sich langsam: höchstens 1,7 Figuren pro Sekunde, höchstens 5 Grad Schräglage. `tools/ring.tscn` misst das nach. Pfeiltasten, Wischen und die Pfeile unten drehen um eine Figur weiter. Eine gesperrte Figur kann man ansehen, beim Verlassen steht aber wieder die letzte spielbare da. Wer weniger Bewegung eingestellt hat, sieht keinen Flug.

## Wo gearbeitet wird

- **Der neueste Stand** liegt im Repo `pxrple01/Watchweb` auf dem Zweig `claude/keen-einstein-vi2tgs`, auch für `phase-shift/`. Der Projektordner unten und `main` sind älter. Wer dort weiterarbeitet, holt sich zuerst diesen Zweig.
- Claude und Codex arbeiten zusammen im Projektordner `Phase-Shift` auf dem Computer der Person, der das Spiel gehört, mit der App Orca. Er enthält nur dieses Spiel und ist ein eigenes Git-Projekt. Sein Platz auf GitHub ist `PXrple01/Phase-Shift-`.
- Online kam das Spiel bisher aus dem Repo `pxrple01/Watchweb`, inzwischen wird von Phase Shift nichts mehr veröffentlicht. Diese drei sind an beiden Orten gleich: `phase-shift/`, `phase.test.js` und `checks/phase.mjs`. Geändert wird im Projektordner, danach werden die drei nach Watchweb übertragen. Dort gilt dessen `AGENTS.md`: alle Tests, dann nur auf den Arbeitszweig.
- Hat sich in Watchweb inzwischen etwas geändert, kommt das zuerst in den Projektordner. Nichts blind überschreiben.

## Damit sich niemand in die Quere kommt

- Vor jeder Arbeit den neuesten Stand von `main` übernehmen, mit `git fetch`, sobald es das Projekt auf GitHub gibt. Kleine Commits.
- Jeder arbeitet auf seinem eigenen Zweig, in Orca in seinem eigenen Worktree. Fertig und mit grünen Tests kommt er bald nach `main`, sonst sieht der andere nichts davon. Nie mit `--force` und nie auf dem Zweig des anderen.
- Eine Aufgabe hat immer nur einer. Was der andere angefangen hat, bleibt liegen, bis es auf `main` ist.
- Alles Neue in Classic steht in der Liste unten. Wer hier etwas ändert, trägt es im selben Commit dort ein.

## Was die 3D-Fassung nachholen muss

Hier steht jede Neuerung, damit alle wissen, was dazugekommen ist und warum. Die Regeln laufen in 3D von selbst mit. Ein Haken heißt: auch das Aussehen ist in 3D fertig. Steht hier etwas anderes als im Code, gilt der Code.

### [x] 1. Erwachtes Item

Wunsch: Ein Item auf +5 kann erwachen, und das gibt ebenfalls den zusätzlichen Platz.

- Einmal im Lauf, für 60 Kerne, im Shop. Es geht mit jedem Item auf +5, nur nicht mit Bauteilen, kleinen Items und Tränken (`canWake` in `shop.js`).
- Man wählt eine von drei Fähigkeiten. Welche drei das sind, ist für jedes Item fest (`offers` in `awake.js`).
- Danach hat man acht Plätze. Es gibt zwei Wege zum achten Platz: ein erwachtes Item, oder alle sieben Items auf +5. Mehr als acht werden es nie (`g.wide` in `game.js`).
- Ein erwachtes Item behält alles, was es kann, und lässt sich nicht mehr tauschen. Beim Verschmelzen bleibt es erwacht. „Rückgängig“ im Shop gibt Kerne und Zustand zurück.
- Es schwebt als Aufkleber mit goldenem Ring neben der Figur. Im Beutel glimmt sein Rand golden.
- Schaden rechnet mit `pace(g)`, das ist ungefähr der Schaden der Figur in einer Sekunde. So bleibt es bis Welle 100 stark.

| `form` | Name | Was es tut |
| --- | --- | --- |
| `carousel` | Karussell | kreist um die Figur, jede Berührung 0,5 × `pace`, je Gegner alle 0,45 s |
| `boomerang` | Bumerang | alle 2 s durch die Gegner und zurück, je 0,45 × `pace` |
| `hand` | Zweite Hand | zu jedem Angriff kommt einer dazu, 0,42 × `pace` geteilt durch Angriffe pro Sekunde |
| `blade` | Fallbeil | alle 4 s auf den Gegner mit der meisten Health, 1,7 × `pace`, daneben 0,6 ×. Stirbt er, springt es gleich weiter |
| `cloud` | Wetterwolke | jede Sekunde ein Blitz auf bis zu 4 Gegner, 0,23 × `pace` |
| `meteor` | Sternschauer | jedes Q lässt 3 Abbilder fallen, je 0,25 × `pace` × Wartezeit von Q (0,5 bis 2,4 s) |
| `whirl` | Strudel | alle 7 s zusammenziehen, dann 1,45 × `pace` |
| `guard` | Leibwache | alle 5 s ein Treffer ganz abgefangen, zurück 1,1 × `pace` + 12 % Health |
| `heart` | Zweites Herz | alle 3 s heilt es 3 % Health und trifft mit 0,6 × `pace` + 6 % Health |
| `cocoon` | Schutzhülle | alle 8 s ein Schild von 18 % Health, mit Schild 25 % mehr Schaden |
| `nose` | Goldnase | 30 % mehr Punkte, 1 Kern pro Welle |
| `button` | Pausentaste | alle 12 s stehen Gegner 1,5 s still, Bosse werden nur langsamer |
| `forward` | Vorspulen | jeder Kill macht Q, Ult und Items 0,25 s früher bereit |
| `load` | Doppelt geladen | nur aktive Items: zweimal direkt nacheinander |
| `twin` | Zwilling | was das Item von selbst tut, wirkt doppelt |

Code: `awake.js` (alles über das Erwachen), `wake` in `shop.js`, `rouse` in `shop-view.js`. Tests: „wakes up“ und „ways to wake up“ in `phase.test.js`.

### [x] 2. Wucht

Wunsch: Ein viel zu starker Treffer schleudert den Gegner weg, statt ihn nur verschwinden zu lassen.

- Nur fürs Auge, an den Regeln ändert sich nichts. Der Gegner ist sofort besiegt.
- Wann: Der Schaden, der übrig bleibt, ist mindestens so groß wie die ganze Health des Gegners (`tune.fling` = 1). Nie bei Bossen, höchstens sieben gleichzeitig, nie mit „weniger Bewegung“.
- Weg von der Figur, 150 bis 430 Punkte weit, je stärker der Treffer, desto weiter: `150 + 95 × log2(1 + übrig / Health)`. Er dreht sich, hüpft, prallt am Rand ab und verblasst nach gut einer Sekunde. Am Anfang ein kurzer Comic-Stern und drei Striche dahinter.
- In 3D passt dafür eine Ragdoll oder eine einfache Flugbahn, mit denselben Grenzen.

Code: `fling` in `game.js`, `flung` in `draw.js`. Test: „sends an enemy flying“.

### [x] 3. Ult-Auftritt

Wunsch: Drückst du R, blitzt kurz ein Comic-Streifen mit den Augen deiner Figur auf, wie im Anime.

- Ein schräger Streifen quer über das Feld, in der Farbe der Figur, mit dicken schwarzen Linien, Tempostrichen von beiden Seiten und den Augen groß in der Mitte. An einem Auge blitzt kurz ein Stern.
- Eine Sekunde lang: Er kommt schnell von links, steht fast still und fährt rechts hinaus. In den ersten 0,7 s läuft der Kampf langsamer, erst mit 30 %, dann weich zurück auf 100 %.
- Er verdeckt nie die Figur: Steht sie oben, kommt er unten, sonst oben. Er ist höchstens 158 Punkte hoch.
- Nur wenn die Ult wirklich losgeht, und nie mit „weniger Bewegung“.

Code: `strip` in `cinema.js`, `.phase-strip` in `style.css`, `g.shown` in `game.js`. In 3D sind die Augen eine Nahaufnahme der Knetfigur: `_close` in `3d/scripts/portraits.gd`.

### [x] 4. Zweite Ult

Wunsch: Jede Figur bekommt eine zweite Ult. Mit Level 6 wählst du, welche du nimmst.

- Nach der Welle, in der man Level 6 erreicht, kommt die Seite „Wähle deine Ult“ (`state` = `ult`). Zwei Karten, jede mit einem kleinen Probekampf. Bis dahin ist R leer. Die Wahl gilt für den ganzen Lauf und wird gespeichert (`second`: `null`, 0 oder 1).
- Stufen bei Level 11 und 16 und die 20 % aus der Meisterprüfung gelten für beide Ults gleich.
- Alte gespeicherte Läufe über Level 6 behalten die erste Ult.
- Im Startmenü liest man beide Texte, im Shop stehen bis Level 6 die Scalings von beiden, im Übungsplatz wählt man frei.

| Figur | Ult | Wartezeit | Was sie tut |
| --- | --- | --- | --- |
| Phasenjäger | Meisterschuss | 40 s | 0,7 s zielen, dann ein riesiger Pfeil durch das ganze Feld, immer kritisch |
| Bollwerk | Vergeltung | 60 s | 2,6 bis 4,5 s prallt jeder Treffer ab, dann ein Schlag im Umkreis von 250, pro Treffer 15 % härter, höchstens 12 Treffer, betäubt 0,9 s |
| Runenweberin | Runenchor | 50 s | 6 s lang 2 bis 5 Runen, jede wirft bei jedem Q eine eigene Kugel, Q lädt doppelt so schnell |
| Klingentänzerin | Letzter Vorhang | 50 s | 4 s lang 30 % schneller, danach bekommt jeder Gegner 60 bis 100 % des Schadens aus dieser Zeit noch einmal, und pro Gegner heilt sie 3 % Health, höchstens 15 % |
| Schwarmrufer | Brutzeit | 55 s | 8 bis 12 Eier auf Gegner, nach gut einer Sekunde platzen sie, aus jedem schlüpft ein Käfer für 7 s |
| Zeitwanderer | Turmuhr | 60 s | eine Uhr auf dem Boden bremst um 40 %, 1 bis 3 Zeiger drehen sich in 4 s einmal herum und treffen, am Ende trifft sie alle doppelt so hart |

Die Formeln stehen bei jeder Ult unter `scales` in `ults.js`: Startwert, dann Anteile der Werte, dann der Zuwachs pro Welle.

Code: `ults.js` (Wirkung), die ersten Ults in `heroes.js`, `equip` und `choose` in `game.js`, `ultimate` in `talent-view.js`, Zeichnung in `props.js`. Tests: „at level 6 you choose“ und „the second ults do what they say“.

### [x] 5. Schaden pro Item

Wunsch: In der Pause und am Ende siehst du, wie viel jedes Item gemacht hat. So findest du das schwächste.

- In der Pause hängt an jedem Item im Ring ein kleines Schild mit seinem Anteil in Prozent. Am Ende steht der Anteil unter jedem Item.
- Gezeigt wird der Anteil am Schaden. Ist der Anteil am Schutz größer, steht dieser da, mit einem kleinen Schildzeichen.
- Klickt man in der Pause ein Item an, stehen beide Zahlen da: „Schaden 12.289 (8 %)  Schutz 103 (6 %)“.
- 100 % ist alles, was du gemacht hast, seit du das Item hast. So ist ein spät gekauftes Item nicht im Nachteil. Der Rest gehört der Figur.
- Schaden zählt nur so weit, wie der Gegner noch Leben hatte.
- Schaden gehört dem, der ihn gemacht hat: der Figur oder einem Item mit allem, was es losschickt (Helfer, Geschosse, Feuer, Minen). Eine Kombo teilen sich ihre Items.
- Items, die andere nur stärker machen, bekommen ihren Teil: Einmal pro Sekunde wird gerechnet, wie viel ohne sie fehlen würde. Wer den Treffer gemacht hat, zählt 1, jeder andere so viel, wie ohne ihn fehlt. Danach wird auf 100 % gerechnet.
- Schutz ist, was Armor, Schilde und Items von einem Treffer abhalten, was zusätzliches Health davon schluckt, und jede Heilung. Ein Schild zählt erst, wenn er etwas auffängt.
- Gespeichert wird es mit dem Lauf: `did` am Item (`hit`, `held`, `from`) und `did` für den ganzen Lauf. Zwei verschmolzene Items behalten ihre Summe.

Es ist eine Schätzung. Geprüft mit 135 zufälligen Ausrüstungen: Nimmt man jedes Item einzeln weg, passt die Reihenfolge fast immer (Übereinstimmung im Mittel 0,93 von 1).

Code: `ledger.js` (alles Rechnen), `book` in `game.js` (wo es mitschreibt), `part` und `done` in `index.js` (Anzeige), `.phase-part` in `style.css`. Tests: „the books say“ und „no item ever has more“.

### [x] 6. Ein Icon für jede Ult

Wunsch: Jede Ult hat ihr eigenes kleines Bild.

- Zwölf Bilder in `ults/`, 224 × 224: `<figur>.webp` ist die erste Ult, `<figur>-2.webp` die zweite. Knete, dicke Outline, ein einziges Zeichen auf einer dunklen Farbe der Figur. `ult-icons.js` macht daraus Bild und Adresse.
- Zu sehen auf der Taste R (das R steht dann klein in der Ecke), bei der Wahl mit Level 6, im Startmenü, im Shop bei den Werten, in der Pause und auf dem Übungsplatz.
- Im Startmenü stehen beide Ults nebeneinander, darunter „Eine davon ab Level 6“.

### [x] 7. Taumeln

Wunsch: Ein sehr starker Treffer bringt den Gegner kurz aus dem Gleichgewicht, mit Effekten aus Knete.

- Wann: Ein einzelner Treffer nimmt mindestens 40 % der ganzen Health, und der Gegner lebt noch (`tune.reel.share` = 0,4). Was ein Schild abfängt, zählt nicht.
- Was passiert: Er taumelt 0,75 s, verliert den Angriff, den er gerade vorbereitet, und rutscht 46 Punkte von der Figur weg. Wer fest steht, taumelt am Platz.
- Danach 3 s Pause: So lange kann derselbe Gegner nicht noch einmal taumeln. Nie bei Bossen, und nicht, solange er erstarrt ist.
- Der Test-Spieler kommt damit ungefähr so weit wie vorher. Es passiert etwa dreimal pro Minute.
- Aussehen: Der Gegner wird kurz flach gedrückt und schwankt wie weiche Knete. An der Stelle des Treffers eine helle runde Blume (0,22 s), sechs Brocken in seiner Farbe fliegen weg, hüpfen einmal, liegen flach da und werden kleiner. Drei kleine Knetsterne kreisen um seinen Kopf. Alles rund, mit dicker schwarzer Outline. Brocken von höchstens sieben Gegnern gleichzeitig.
- Mit „weniger Bewegung“ stehen nur die Sterne still da.
- Ein neuer weicher Ton: `wobble`.

Code: `reel` und `sways` in `game.js`, wie es aussieht für beide Fassungen in `reel.js`, gezeichnet in `draw.js` und in 3D in `scene.js`, die Knetstücke in `3d/make/bits.mjs`. Tests: „makes an enemy reel“ und „how it looks to reel“.

### [x] 8. Waffen, Blickrichtung und Angriffe

Wunsch: Jede Figur hält ihre Waffe richtig und schaut dorthin, wohin sie schießt, bis sie läuft, wie in League. Bogen spannen, zaubern und zuschlagen sind richtige Bewegungen, und sie gehen auch bei sehr viel Attack Speed oder Cooldown Reduction nicht kaputt.

- An den Regeln ändert sich nichts: Schüsse und Fähigkeiten kommen genauso sofort wie vorher.
- Ausholen: 55 % der Zeit zwischen zwei Schüssen, höchstens 0,26 s. Es liegt immer vor dem Schuss, darum passt es bei jedem Tempo. Je schneller, desto kleiner werden die Bewegungen.
- Erster Schuss aus dem Stand: 0,07 s, in denen die Figur noch schnell ausholt. Der Schaden zählt schon ab dem Befehl.
- Fähigkeiten: 80 % der Zeit, bis sie wieder bereit sind, mindestens 0,16 s, höchstens 0,5 s (Ult 0,85 s, Flash 0,3 s).
- Blick: zuerst eine laufende Ult, dann eine Fähigkeit, dann das Ziel in Reichweite, dann die Laufrichtung. Nur eigene Schritte zählen, nicht wenn Gegner sie schieben. Beim Stehen bleibt der Blick, wo er war.
- In 3D laufen die Beine in die Laufrichtung, während der Oberkörper zielt. Waffen sind im Kampf 1,28-mal so groß wie in den Menüs. Der Jäger schießt Pfeile aus Knete (Krits golden), wer nah kämpft, zeigt nur den Bogen seines Schlags, die anderen werfen das Licht aus ihrer Hand. Schüsse und Strahlen beginnen an der Waffe.
- In der flachen Fassung dreht sich die Figur nach derselben Blickrichtung um.

Code: `pose(g)`, `windup` und `casting` in `pose.js` für beide Fassungen, `draw.js`, in 3D `scene.js`, `3d/scripts/actor.gd` (Bewegungen) und `3d/make/heroes.mjs` (Waffen als eigene Teile). `fury`, `cuts` und `fort` in `heroes.js` merken sich dafür, wann sie zuletzt zugeschlagen haben. Tests: „looks to what it shoots at“ und „a stroke always fits“, dazu die Gruppe `moves` in `3d/rules/check.js`.

### [x] 9. Ton für große Explosionen

Fehler behoben: Fünfzehn Stellen im Code rufen den Ton `boom`, zum Beispiel bei Knall-Items und bei zwei Ults, aber es gab ihn nicht. Diese Explosionen waren deshalb stumm. Jetzt gibt es einen weichen, tiefen Knall von 0,34 s.

Code: `boom` in `sounds.js`, die Aufnahme für 3D in `3d/sounds/boom.wav`. Zwei Tests passen auf, dass es jeden gerufenen Ton gibt und dass jeder eine Aufnahme hat.

### [x] 10. Boss-Auftritt in 3D

- Ein einzelner Boss wird von vorne und von tief unten gezeigt und schaut dabei in die Kamera. Die eigene Figur steht sichtbar daneben. Zwei Bosse zeigt die Kamera weiter von oben.
- Solange der Auftritt läuft, blendet die Anzeige aus dem Kampf aus, danach kommt sie weich zurück. Ablauf und Dauer sind in beiden Fassungen gleich.

Code: `entrance` in `cinema.js` sagt mit `who`, wo der Boss steht und wie groß er ist. In 3D `_film` und `_beside` in `3d/scripts/rig.gd`, `field.gd`, `main.gd`, dazu `data-film` in `3d/rules/main.js`.

### [x] 11. Kontaktschatten, Boden und Waffen in 3D

Wunsch: Kontaktschatten, Shader und alle Figuren noch einmal kontrollieren. Betrifft nur 3D, an den Regeln ändert sich nichts.

- Der Schatten kommt aus der Fläche, mit der eine Figur wirklich auf dem Boden steht (die untersten 25 % und 5 % des Modells), nicht mehr aus ihrem Trefferkreis. Bei den eigenen Figuren liegt ein weicher Fleck unter der Kleidung und ein dunkler unter jedem Fuß, der gerade steht. Wer fliegt, hat einen kleinen, blassen Schatten.
- Eine geneigte Figur wird so weit abgesenkt, dass sie den Boden berührt. Körper und Outline legen sich am Boden an, statt darin abgeschnitten zu werden. Nach unten hin wird die Knete auf den letzten 15 Punkten dunkler.
- Keine Waffe geht mehr durch Kopf, Körper oder Boden, in keiner Bewegung: Die Hand weicht so weit aus, wie es nötig ist. Der Haken am Stab der Schwarmkönigin zeigt jetzt nach außen.
- Im Hauptmenü und im Spind stehen die Figuren genauso fest auf ihrem Podest.

Code: `foot` in `3d/make/models.mjs`, `3d/scripts/contact.gd`, `on_ground` und `sunk` in `field.gd`, `touches`, `_free` und `_hold` in `actor.gd`, `resting` in `3d/shaders/flow.gdshaderinc`. `3d/tools/pierce.tscn` prüft alle Waffen in allen Bewegungen.

### [x] 12. Effekte in 3D

Wunsch: alle Effekte noch einmal kontrollieren. Angesehen wurden alle Arten von Effekten und die zwölf Ults. Betrifft nur 3D, an den Regeln ändert sich nichts, der Look „Classic“ bleibt.

- Die Helfer der Items sind jetzt Körper aus Knete statt flacher Bilder: Hase, Käfer, Käferkönigin, Turm aus dem Buch, Lok und Wagen, Schneeball, Abrisskugel, Geschütz, Eier, Taube, Popcorn, Boxhandschuh, Lava-Tropfen, Runen, Felsbrocken.
- Ringe um eine Figur (Schild, Festung, Eid, Unsichtbarkeit, Zeitring eines Gegners) liegen wie ein Reifen um sie herum. Vorher standen sie aufrecht, und die untere Hälfte steckte im Boden.
- Schüsse haben einen Schweif, der spitz ausläuft, vorher war es ein Balken. Sehr kleine Schüsse werden mindestens 3,4 Punkte groß gezeichnet, sonst wären sie fast nur Outline. Der Trefferkreis bleibt gleich.
- Pfützen unter 64 Punkten fließen zu einem Fleck zusammen: erst alle Ränder, dann alle Füllungen.
- Die Flutwelle bleibt im Spielfeld und hat Schaum aus runden Knetkugeln. Der Zug kommt am Rand des Feldes heraus und verschwindet am anderen.
- Das Flügelrad des Wirblers, der Stern der Nova und die Zacken von Uhr und Sonne drehen sich um ihre eigene Mitte. Vorher kreisten sie um den Fußpunkt und lösten sich vom Körper.
- Splitter sind runde Krümel. Unter 1,5 Punkten verschwinden sie, vorher blieb ein schwarzer Punkt. Die Tasten der Schreibmaschine stehen vor dem Gegner.

Code: Modelle in `3d/make/pets.mjs`, Achse der Räder (`hold`) in `3d/make/foes.mjs`, wo sie stehen in `3d/rules/pets.js`, Ringe `around`, Schweif `tail` und Pfützen `wet` in `3d/rules/scene.js`, Licht auf Kugeln in `3d/shaders/strokes.gdshader`.

### [x] 13. Upgrades in alle Richtungen, keine Items im Kampf, Tempo der Gegner

Wunsch: „Breitwelle“ flog seitlich, darum alle Upgrades prüfen. Gegner sollen nichts mehr fallen lassen und immer etwas langsamer sein als die Figur am Anfang.

- 3D: Alle Bögen, die kein ganzer Kreis sind, waren oben und unten vertauscht (Wellen, Ringe mit Lücke, Seite eines Schilds, Zeitringe). Behoben in `arc` in `3d/rules/brush.js`. Der Look „Classic“ war immer richtig.
- Jedes Upgrade wurde in acht Richtungen geworfen. Jetzt trifft jedes überall dasselbe. Ausnahmen mit Absicht: „Querschläger“ prallt vom Rand ab, „Kleiner Sturm“ sucht sich die nächsten Gegner.
- „Brandspur“ und der Schnitt der Klingentänzerin enden gerade am Rand, vorher knickten sie schräg ab. Dafür gibt es `g.ahead(von, Richtung, Weite, Rand)` in `game.js`.
- „Zeitschere“: Die zwei Strahlen starten links und rechts neben der Figur und kreuzen sich am Ziel (Abstand 90 bis 210). Vorher flogen sie ab etwa 110 Punkten am Ziel vorbei. Neuer Text.
- „Spiegeltanz“: Das Kreuz entsteht dort, wo man wirklich landet, auch mit „Weiter Schnitt“.
- Runenweberin: Die zweite Kugel bekam ihre Upgrades doppelt. Sie startet jetzt vom Q ohne Upgrades (`raw` in `g.q`) und macht 80 % davon. Ob eine Kugel stark ist, gilt für den ganzen Wurf (`round.strong`).
- „Zeitstraße“ und „Zeitsprung“ merken sich bei „Déjà-vu“, wo der erste Strahl gestartet ist.
- Käfer stehen nebeneinander um ihr Ziel statt genau aufeinander. Abstand und Schaden bleiben gleich.
- Kein Gegner trägt mehr ein Item, und im Kampf liegen keine Items mehr herum (`carry`, `parcel` und Fundstücke `kind:'item'` sind weg). Herzen, Kerne, Items von Bossen und Räumen und alles, was eigene Items oder Kombos bringen, bleiben.
- Normale Gegner laufen höchstens 95 % von 155, also 147 (`most` in `moveFoe` in `game.js`). Ausnahmen: Bosse und die fliegende Krähe. Bremsen wirkt erst danach.

Tests: „an upgrade does the same whichever way you aim“, „a second orb of the Rune Weaver …“, „no enemy brings an item …“, „common enemies never walk faster …“.

### [x] 14. Filmszene: alle Seiten, Karte in 3D, Boss-Auftritt, neuer Raum, Ults

**Gearbeitet wird nur noch an der Windows-Version (`3d/`).** So will es die Person, der das Spiel gehört. Die Dateien in `phase-shift/` ändern sich nur, wenn die Windows-Version es braucht, denn sie benutzt dieselben Regeln und Seiten. Nichts eigens für den Browser bauen, und Handy- und Tablet-Größen nicht mehr prüfen. **Nichts davon nach `main` oder `gh-pages` hochladen**, sonst ändert sich das Browser-Spiel mit.

**Die Seiten.** Das Bild ist die 3D-Welt. Oben und unten liegen schwarze Filmbalken, darin stehen Knöpfe und Text. Schrift Jost, alles kleiner und schärfer als vorher. Lila `#b794ff` nur für den wichtigsten Knopf und die Auswahl, die Welt dahinter bleibt bunt.

- Bausteine in `style.css` unter „The frame of a film“: `.phase-upper`, `.phase-lower`, `.phase-go` (wichtigster Knopf), `.phase-edge` (Knopf daneben), `.phase-word` (Wort mit Zeichen), `.phase-flip` (an/aus), Farben `--film`, `--pick`, `--quiet`, `--good`.
- Die Welt hinter einer Seite wählt `stage()` in `3d/rules/main.js`: `menu` (Hauptmenü), `still` (Pause und Ende, unscharfer Kampf), `soft` (Land in der Ferne), `shop`, `map`.
- Hauptmenü: Figur links, Titel in der Mitte, Rang rechts, alle Knöpfe unten, die drei Monde als kleine Filmbilder. Gewechselt wird nur im Spind.
- Pause und Ende: Figur im Item-Ring und Rang frei vor dem unscharfen Spiel, Werte auf dunklem Glas. Scalings stehen nur in der Pause.
- Shop (`shop-view.js`, `3d/scripts/shelf.gd`): Items auf Podesten, Lichtkegel auf dem gewählten. Die Erklärung lässt sich ausschalten. Oben rechts klappen die Tränke aus, darunter liegt der Splitter für sich. Die Punkte stehen groß und gelb über der Figur, „Neu würfeln“ unter ihr. Ein zweiter Klick auf das gewählte Item kauft es.
- Karte (`map-view.js`, `board.js`, `3d/scripts/table.gd`, `3d/shaders/way.gdshader`): ein Spielbrett mit echten Platten, Wegen und Bossen. `board.js` rechnet aus, wo ein Raum liegt und wohin die Kamera schaut, für die Seite und für Godot gleich. Der Text zum Raum steht unten im Balken. Ein zweiter Klick auf den gewählten Raum betritt ihn.

**Boss-Auftritt** (`scene` in `cinema.js`, 4,2 Sekunden, Klick überspringt): Erst sieht man nur den Schatten, dann fällt der Boss vom Himmel und schlägt nach 1,15 Sekunden auf. Alles wackelt, zwei Ringe laufen über das Feld, Knete fliegt, sein Name kracht ins Bild. Die Kamera fährt langsam um ihn herum und näher heran.

**Zweite Phase** (`second`, 2,3 Sekunden, das Spiel steht still): Er kauert, zittert und zieht Licht an. Nach 0,8 Sekunden platzt er auf. Die Regeln merken sich dafür nur `g.turned`. Wechseln zwei Bosse kurz hintereinander, gibt es nur einen Film (Abstand 6 Sekunden). In 3D: `_act` in `field.gd`, `_film` in `rig.gd`, `drama` in `scene.js`.

**Neuer Raum ohne Auswahl** (`arrive` in `index.js`): Name 74 px groß oben, ein Satz darunter mit 27 px, Balken 44 px. Nach 3 Sekunden blendet alles weich aus, der Kampf läuft weiter. `g.led` sagt, ob man ohne Wahl hineingekommen ist.

**Alle zwölf Ults** (`3d/rules/ult-fx.js`, nur in 3D): Licht und Knetkrümel ziehen sich zusammen, dann kommt ein klarer Schlag, dann hüpfen Krümel weg. Wer getroffen wird, wackelt wie weiche Knete, und die Kamera lehnt sich höchstens 3 % vor. Die Regeln rufen dafür nur `g.flair(Aussehen, Ort, mehr)` auf. Das ändert nichts am Kampf, ein Test passt darauf auf. Neue Striche in `strokes.gdshader`: Welle, Klinge, Blatt.

Tests: „the film of a boss stays short …“, „the game remembers whether you chose the next room yourself“, „every ultimate ability shows when it strikes …“.

### [x] 15. Nach dem ersten Spielen auf dem Windows-PC

- **Karte nach einem Boss:** Die Räume standen neben dem Brett, man kam nicht weiter. `board.js` zählt die Reihen ab dem letzten Boss (`n.row-view.from` in `map-view.js`). Der Test „the map leads through all 100 waves …“ geht an jeder Stelle bis Welle 100 einen Schritt weiter.
- **Zeichen auf der Karte:** echte Knetstücke, die flach auf ihren Platten liegen (`sign:…` in `3d/make/menus.mjs`, `_sign` in `table.gd`). Die Formen stehen in `phase-shift/signs.js`. Der Raum unter der Maus hebt sich 0,14, der gewählte 0,3. Die Kamera schaut jetzt mit 0,93 (vorher 0,74) auf das Brett, aber immer schräg.
- **Shop mit mehr als sechs Items:** zwei Reihen, kleinere Bilder, rechts bleiben 190 px für die Potions frei, aufgeklappt 420 px (`data-many`, `data-sips` in `style.css`). `shelf.gd` rückt die Kamera so nah heran, dass der Rand des Feldes unter der letzten Reihe liegt.
- **Spind:** Eine Scheibe wächst beim Öffnen in alle Richtungen gleich. Nur in die Breite machte aus ihrer Kontur einen hohen schwarzen Balken. Die hinteren Figuren stehen in den Lücken, der Mond gleitet neben die Tafel, die kleinen Bilder sind vorher fertig.
- **Töne:** In Menüs ist alles 11 dB leiser als im Kampf (`SOFT` in `sounds.gd`). Die Figurenwahl hat eigene, sehr leise Töne: `tick` und `settle`.
- **Vollbild:** Die Windows-Version geht im Vollbild auf (`window/size/mode.windows` in `project.godot`). Seit 19 im exklusiven.
- **Gang der Gegner** (`3d/scripts/gait.gd`): 26 Gangarten, jeder Gegner und Boss hat zwei eigene. Wer nacheinander kommt, wechselt sich ab, und jeder geht in leicht anderem Takt. Der erste Gang des Schlägers ist der alte, der gefallen hat. Wer einen neuen Gegner baut, trägt ihn dort ein, ein Test passt darauf auf. Ansehen: `godot --path 3d res://tools/gaits.tscn -- bild.png ghost,hound`.

### [x] 16. Steinboden, Licht und schnelleres Zeichnen

**Aussehen (nur 3D)**

- **Boden:** gehauene Steinplatten mit tiefen Fugen, abgenutzten Kanten, einem Rahmen aus langen Steinen und einem gemeißelten Zeichen für jeden der fünf Orte. Seit Punkt 20 sind die Fugen und Zeichen echt und nicht mehr gezeichnet.
- **Licht:** überall eine Richtung, von links oben (Sonne `(-50, -50, 0)` in `land.gd`, Lampe in `toy.gdshaderinc`). Knete ist matt, ihre Schattenseite bleibt farbig, und die Grenze zum Schatten ist etwas wärmer (`comic.gdshader`). Wer Licht dazubaut, nimmt dieselbe Richtung.

**Schneller, ohne dass sich etwas ändert**

Für alles hier gilt: Bilder und Antworten der Regeln sind vorher und nachher gleich. Bitte nicht aus Versehen zurückbauen.

- **Regeln, auch im Browser:** `linksOf` in `combos.js` merkt sich seine Antworten. `spread` in `game.js` rechnet die Entfernung erst aus, wenn zwei Gegner nah genug sind.
- **Seiten:** `world.looked` (`3d/rules/page.js`) zählt hoch, sobald sich etwas ändert, das eine CSS-Regel sehen kann. Solange die Zahl gleich bleibt, nehmen `place.js` und `paint.js` ihre fertigen Ergebnisse. Solche Zähler gehören in `world`: `make/bundle.mjs` kopiert eine exportierte `let`-Variable nur einmal.
- **Speicher der Regeln** (`3d/native/src/rules.cpp`): eigene Verwaltung für kleine Stücke (16 bis 512 Bytes). Aufgeräumt wird nie im Kampf, sondern nur beim Wechsel der Seite und erst ab 96 MB (`Rules.tidy`). Deshalb keine Listen bauen, die sich selbst enthalten. Nach einer Änderung beide Bibliotheken mit `3d/native/build.sh` neu bauen.
- **Shader:** `3d/scripts/warm.gd` zeichnet beim Start alles einmal unsichtbar klein, was sonst erst später auftaucht. Sonst steht das Bild mitten im Kampf kurz still. Wer einen neuen Shader baut, trägt ihn dort ein.
- **Landschaft:** `look` in `land.gd` zeichnet nur, was die Kamera sieht oder was seinen Schatten ins Bild wirft, mit 1,6 Metern Rand. Teile der Landschaft lassen Wehen und Aufliegen im Shader weg (`STILL`).
- **Ringe:** In `layer.gd` und `strokes.gdshader` haben sie ein echtes Loch, damit ihre leere Mitte nichts kostet.
- **Modelle:** `3d/make/order.mjs` sortiert die Dreiecke so, dass die Grafikkarte 30 bis 43 % weniger Ecken rechnet.
- **Nebenher:** Speichern (`Store.keep`) und das Verkleinern der kleinen Bilder (`portraits.gd`) laufen im Hintergrund. Beim Schließen schreibt `Store.write` sofort.
- **Messen:** `godot --headless --path 3d --fixed-fps 60 res://tools/bench.tscn -- frames=900` sagt, wie lange ein Bild braucht. Mit Fenster und `cost=1` zeigt es, was jeder Teil kostet, mit `draw=1` die langsamsten Bilder. Dafür muss ein Lauf gespeichert sein.

### [x] 17. FPS-Anzeige

Nur in 3D. Oben im Kampf steht neben dem Tempo, wie viele Bilder pro Sekunde es wirklich sind, zweimal pro Sekunde neu. Am Anfang an, abschaltbar mit „FPS anzeigen“ in den Einstellungen (gespeichert als `phase-shift.fps`). In Menüs ist sie nicht zu sehen. Gezählt wird in `_count` in `3d/main.gd`, gezeigt in `counter` in `3d/rules/main.js`.

### [x] 18. Flüssige Bewegungen

- **Glätten** (`phase-shift/glide.js`, gilt für beide Fassungen): Die Regeln laufen mit 120 Schritten pro Sekunde, der Bildschirm zeigt seine Bilder, wann er will. Bei 144 Hz bewegte sich sonst in jedem fünften bis sechsten Bild nichts. `note` merkt sich vor dem letzten Schritt alle Orte, Winkel und Zeiten, `show` stellt für das Bild alles dazwischen und danach wieder zurück. Die Regeln merken davon nichts. Mehr als 40 Punkte in einem Schritt sind ein Sprung (Flash) und werden sofort gezeigt. Wer den Regeln eine neue Liste mit bewegten Dingen gibt, trägt sie in `lists` ein.
- **Gleichmäßiger Takt** (nur 3D): `frame` bekommt von Godot in `by`, wie lange das letzte Bild gedauert hat, schon an den Bildschirm angeglichen. Danach läuft die Uhr der Regeln und Seiten (`pass` in `3d/rules/main.js`), nicht mehr nach der Uhr des Computers.
- **Weiche Spuren** (nur 3D, `3d/rules/scene.js`): hinter Schüssen ab 480 Punkten pro Sekunde (`swift`), hinter dir und Gegnern ab 700 (`trail`) und nach einem Flash oder Sprung (`run:true` an einem `streak`). Gezeichnet mit `leaf`, `drop` 2: ohne Linie, läuft nach hinten und an den Seiten aus. Mit weniger Bewegung gibt es keine. Unschärfe über das ganze Bild gibt es mit Absicht nicht.

### [x] 19. Nichts steckt im Boden, und weniger Ruckler

Alles nur 3D. Ziel: 165 Hz, also höchstens 6 ms für ein Bild.

- **Lose Dinge liegen auf:** `make/models.mjs` schreibt zu jeder Figur und jedem losen Ding die äußersten Punkte mit (`hulls`), `Bodies.low` sagt daraus, wie tief es gerade reicht. `_show_loose` in `field.gd` hebt alles so weit an, dass es auf dem Boden liegt: rollende Steine, Brocken, Krümel, weggeschleuderte Gegner. `y` in `scene.js` muss das nicht mehr ausrechnen.
- Die Krümel (`crumb0` bis `crumb2` in `make/bits.mjs`) haben ihre Mitte bei 0 und drehen sich darum. Felsen rollen in die Richtung, in die sie fliegen, so schnell wie ihr Umfang es verlangt (höchstens 14 pro Sekunde).
- Mehrere gleiche Dinge haben verschiedene Nummern (`stamp`), damit auch zwischen ihnen eine schwarze Linie ist. Nur solange sie wirklich ineinander stecken, fehlt sie an der Naht.
- Prüfen: `tools/all.tscn` mit `sink=1` schreibt am Ende für alles auf, wie tief es höchstens im Boden war. `loose:` muss 0 sein, Figuren mit eigener Haltung ausgenommen.
- **Seiten:** Ändert sich ein Attribut, wird nur neu gefragt, was neben dem Element oder darin steht (`differ` in `rules/page.js`), und gar nichts, wenn kein Selektor an dieser Stelle danach fragt (`matters`). Ausnahmen: `class`, `id`, `hidden`, `disabled` und alles, was in `:has()` vorkommt. Nach `:empty` darf weiter oben nur ein `button` fragen.
- Der Spind wird nur noch auf der Startseite gesucht, nicht mehr in jedem Bild des Kampfes.
- Die Leisten im Kampf werden auf zwei Bilder verteilt: erst die Plätze, dann die Farben (`half` in `rules/view.js`).
- **Exklusives Vollbild** unter Windows (`project.godot` und `"full"` in `main.gd`).

### [x] 20. Echte Rillen im Steinboden

Nur 3D. Vorher waren Fugen und Zeichen nur mit Licht und Schatten aufgemalt, das sah man im Startmenü.

- **Modell:** `3d/make/slabs.mjs` baut für jeden Ort einen Boden aus einzelnen Steinen: runde Kanten, Fugen 0,2 Meter tief, eingeschnittene Zeichen und Muster bis 0,135 Meter tief, in einigen Steinen ein Riss. Jeder Stein liegt ein klein wenig anders. Wie eine Kante von der Seite aussieht, steht in `JOINT` und `CUT`: Abstand und Höhe.
- Nichts ragt über 0 hinaus. Darauf verlassen sich Figuren, Schatten und Warnkreise.
- Die Formen der fünf Zeichen stehen in `signs` in `3d/make/floors.mjs`. Dort entsteht auch die raue Oberfläche (`models/floors.bin`).
- **Dateien:** `models/floor-<ort>-wide.bin` und `-tall.bin`, etwa 85.000 Dreiecke und 0,9 MB. `npm run build` schreibt sie nur neu, wenn sich `floors.mjs` oder `slabs.mjs` ändert, das dauert dann etwa eine Minute. `_floor` in `land.gd` lädt den Boden eines Ortes erst, wenn er gebraucht wird (etwa 17 ms, beim Wechsel des Ortes).
- **Licht:** Wie viel Himmel und Sonne in eine Rille kommt, ist für jede Ecke schon ausgerechnet. Der Boden braucht deshalb keinen eigenen Schatten. Die Richtung der Sonne steht als `SUN` in `slabs.mjs` und muss zu `land.gd` passen.
- `shaders/floor.gdshader` gibt nur noch Farbe, raue Oberfläche und Licht und liest weniger aus Bildern als vorher. Wer flach über den Boden schaut, sieht dunklere Rillen (`v.y`), sonst wirkt das Startmenü unruhig.

## Regeln und Zeichnung sind getrennt

Die Regeln brauchen keinen Browser und laufen auch in Node. Wer sie verstehen will, fängt damit an:

- `game.js`: der ganze Ablauf. `newGame(breite, höhe, zufall, {hero})` macht einen Lauf, `g.tick(1/120)` ist ein Schritt, `g.sounds` und `g.fx` sagen, was zu hören und zu sehen ist.
- `craft.js` erklärt, wie eine Item-Zeile gebaut ist und wann ihre Wirkung gerufen wird. Die Items selbst: `items.js`, `small.js`, `large.js`, `twists.js`. Kombos: `combos.js`.
- `heroes.js` (Figuren, Q und erste Ult mit ihren Scalings), `ults.js` (zweite Ult), `talents.js` (Q-Upgrades), `foes.js` (Gegner und Bosse), `map.js`, `rooms.js`, `shop.js`, `levels.js`, `moons.js`, `places.js`.
- Namen, Preise, Werte, Texte und Bauteile sind reine Daten. Die Wirkungen sind kleine Funktionen.
- Bilder der Items: `items/<id>.webp`, 224 × 224.

Zeichnung und Seiten: `draw.js`, `figures.js`, `ink.js`, `stage.js`, `style.css` und alles, was auf `-view.js` endet.

## Schon entschieden

- Sechs Figuren, lieber wenige und gute. Gegner schlicht, nicht kindlich.
- Dicke schwarze Comic-Outlines, ein sehr ruhiges Feld, wenig Text.
- Stat-Namen auf Englisch wie in League. Veränderte Stats sind grün.
- Die Figur greift nie ohne Befehl an. X ist Attack Move und zeigt dabei die Reichweite. Q, W, E, D (Flash) und R (Ult, ab Level 6), weitere aktive Items auf 1, 2, 3.
- 100 Wellen, alle 5 ein Shop, alle 20 ein prismatisches Item. Drei Schwierigkeiten: Neumond, Halbmond, Vollmond.
- Keine Quests und keine Farben als Belohnung für Ränge. In Menüs ist nichts von der Anzeige aus dem Kampf zu sehen.
- In der Akte steht ein Rätsel über einen geheimen Boss. Verrate der Person, der das Spiel gehört, nichts darüber.

## Prüfen

- Alle Prüfungen mit fertigen Befehlen: Tabelle in `STAND.md`, Programme in `3d/checks/`.
- `npm run build`, dann `node --test` im Hauptordner.
- `node checks/phase.mjs 8 0.7` lässt einen Test-Spieler spielen und zeigt, ob das Spiel zu leicht oder zu schwer geworden ist.
- `node 3d/make/check.mjs` probiert in den Regeln der 3D-Fassung jedes Item, jede Kombo, jede Fähigkeit, jeden Gegner, jeden Raum und jede besondere Welle aus. Mit einem Namen dahinter nur eine Gruppe, zum Beispiel `combos`. Dasselbe mit echtem Bild macht `3d/tools/all.tscn`.
- `GODOT=/pfad/zu/godot node make/clean.mjs` in `3d/` sucht schwarze Punkte und Löcher in Figuren. `godot --headless --path . res://tools/pierce.tscn` sucht Waffen, die in Kopf oder Körper stecken.
- Ansehen bei 1783 × 868, auf Deutsch und auf Englisch.

## Die Windows-Version bauen

Dafür braucht es Godot 4.8 mit den Export-Vorlagen. In `3d/`:

```sh
node build.mjs
godot --headless --path . --import
godot --headless --path . --export-release Windows
```

- `export/windows/` enthält `Phase Shift.exe` und eine kleine Datei mit den Regeln, beide müssen im selben Ordner liegen. Mit 118 MB ist das Spiel zu groß für GitHub, darum bekommt die Person, der es gehört, es als Zip.
- Das Rechenwerk für die Regeln (`native/`, fertig in `bin/`) wird nur neu gebaut, wenn sich darin etwas ändert.
