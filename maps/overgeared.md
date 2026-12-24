# Overgeared – der Grubenriss

Zuerst `maps/AGENTS.md` lesen. Hier steht nur, was für diese eine Karte gilt. Gezeichnet wird sie in `maps/overgeared.js`.

**Bild im Kopf:** Ein Berg, von der Seite aufgeschnitten wie eine Torte. Oben steht unter zwei Monden eine kleine Schmiede. Darunter führt ein Stollen immer tiefer, von Lampe zu Lampe. Je tiefer man kommt, desto wertvoller und seltsamer wird, was man findet.

**Blatt heute:** 1500 × 3376, sehr hoch, `folds:[2,2]`, `zoom:.56`, `tall:true`, Schrift Abril Fatface. 9 Etappen zu je 40 Kapiteln, oben Etappe 1. Der Manhwa läuft noch. Neue Etappen kommen unten dazu, dann wird das Blatt 312 Einheiten höher.

## Das ist gut und bleibt

- **Es geht nach unten.** Alle anderen Karten gehen zur Seite oder nach oben.
- Der Weg sind die Gleise der Grubenbahn. Der Blick fährt mit hinab, und Etappe für Etappe steht auf.
- Jede Etappe hat ein eigenes Thema und eigenes Licht.
- Ganz unten Spitzhacke und Fragezeichen: Hier wird noch gegraben.

## Das soll besser werden

- **Alle Höhlen haben die gleiche Form** und liegen wie Regalbretter übereinander. Die Dinge stehen darin wie Spielzeug in einem Schrank.
- **Der Fels dazwischen ist leer.** Eine einfarbige Fläche mit ein paar Steinchen.
- Rechts und links springt der Weg immer am gleichen Rand hinunter.

## Aufbau

- **Ein echtes Höhlensystem:** hohe Säle, enge Gänge, ein Schacht über drei Etappen, eine Halle, deren Boden eingebrochen ist, so dass man in die nächste hinunterschaut. Keine zwei Umrisse gleich.
- **Der Fels lebt:** Schichten, die sich biegen und an einer Verwerfung versetzt weiterlaufen. Goldadern, Wurzeln von oben, Versteinerungen, ein zugemauerter alter Gang.
- **Ein Bach** beginnt oben am Hügel, versickert, tropft durch zwei Etappen, füllt den See und fällt am Ende als Wasserfall ins Unbekannte.
- **Das Licht kommt immer aus der Höhle selbst:** Grubenlampen, Kristalle, Pilze, Esse, glühendes Metall. Der Fels daneben bekommt davon einen Rand aus Rasterpunkten.
- Die Gleise machen Kurven, haben Weichen und Prellböcke. Einmal führt eine Holzbrücke über einen Abgrund, einmal geht es mit einem Förderkorb hinab.
- Vorne ragen am Rand dunkle Stützbalken und Ketten ins Bild.

## Farben

Tusche `#1d1026` auf Papier `#f7ead0`. Himmel `#5b2f86`, Fels `#4d2c4a` bis `#33203c`, Höhle `#241631`. Das warme Orange `#ff8a2b` ist das Licht und führt das Auge. Jede Etappe hat dazu genau eine eigene Farbe, siehe Tabelle.

## Alle Etappen, von oben nach unten

Die Nummer ist die `id` der Etappe. **Höhle** liegt flach, **Figuren** stehen auf.

| id | Etappe | Licht | Höhle | Figuren |
| --- | --- | --- | --- | --- |
| 1 | 1 | Mondlicht, Esse | Hügel im Freien, zwei Monde, fernes Schloss | Schmiede mit rauchendem Schornstein, Amboss, Wasserfass, Förderturm |
| 42 | 2 | Grubenlampen, Gelb | niedriger Stollen mit Holzstützen | zwei Bergleute, Lore mit Erz |
| 82 | 3 | Kristalle, Violett und Türkis | hoher Dom, Decke voller Kristalle | Kristallgruppen, ein Bergmann, der staunt |
| 122 | 4 | leuchtende Pilze, Blau | See unter der Erde, der Bach fällt hinein | Riesenpilze, Segelboot, Steg |
| 162 | 5 | Esse, Orange | große Werkhalle, Boden voller Funken | Hochofen, Amboss, Gestell mit fertigen Stücken in eigener Form |
| 202 | 6 | Goldschimmer, Grün | runde Höhle, Boden aus Münzen | schlafender Drache, Truhe |
| 242 | 7 | Fackeln, Rot | gemauerter Saal, der älter ist als die Mine | Säulen, leerer Thron, Truhen, Banner |
| 282 | 8 | Kesselfeuer, Kupfer | senkrechter Maschinenraum über zwei Ebenen | Zahnräder, Dampfkessel, Laufsteg |
| 322 | 9 | kaltes Weißblau | stille, tiefste Halle | Schwert im Stein, Säulen, Strahlen |
| neu | 10 und mehr | aus einer Liste | Umriss im rohen Fels | leer |

Heute wiederholen sich die Höhlen nach der neunten. Besser: mindestens vier neue Themen auf Vorrat, die nacheinander drankommen: versunkene Bibliothek, Lavasee, unterirdischer Bahnhof, Garten unter der Erde.

Waffen und Rüstungen haben eigene Formen. Keine Gegenstände, Wappen oder Personen aus der Serie nachzeichnen. Das Schloss oben ist ein eigenes.

## Papier

Zuerst **geht das Licht an**: In jeder Höhle steht als Erstes eine Lampe oder Lichtquelle auf, dann mit `{late:true}` alles andere. Vor jeder Höhle steht außerdem eine **Felskante als Kulisse**, die den Boden und die Seiten der Höhle ein Stück verdeckt. So schaut man wirklich in den Berg hinein. Hängende Dinge (Lampen, Kristalle, Tropfsteine) gehören in `k.ground`, sie hängen am Fels und stehen nicht auf.

## Entdeckungen

- eine Maus mit eigenem kleinen Helm, auf jeder dritten Etappe einmal
- ein vergessenes Butterbrot auf einer Lore
- ein Versteinerter, der noch seine Spitzhacke hält: ein Fisch
- die misslungenen Stücke der Schmiede in einer dunklen Ecke
- ein Schild „Bitte nicht wecken“ und „Do not wake“ vor dem Drachen
- eine Tür im Fels, unter der Licht hervorscheint
- die Filmspule als Rad der Lore

## Fertig, wenn …

- man glaubt, dass alle Höhlen zum selben Berg gehören
- man in jeder Etappe sieht, woher das Licht kommt
- der Fels zwischen den Höhlen genauso gern angeschaut wird wie die Höhlen
- man beim Hinabfahren tiefer wirkt als auf einem Regal
