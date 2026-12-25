# Monster – das Streckennetz

Zuerst `maps/AGENTS.md` lesen. Hier steht nur, was für diese eine Karte gilt. Gezeichnet wird sie in `maps/monster.js`.

**Bild im Kopf:** Eine alte Wandkarte aus der Schalterhalle eines Bahnhofs. Es ist später November, kurz nach vier. Über dem Land liegt Nebel, die Felder sind abgeerntet, in den Fenstern geht das Licht an. Eine einzige rote Linie führt kreuz und quer durch das Land.

**Blatt heute:** 1800 × 1800, quadratisch, `folds:[4,2]`, Schrift Jost 600. 10 Orte, alle auf dem Weg, keine Filler.

## Das ist gut und bleibt

- Ein Streckennetz mit Nummern in roten Kreisen. Die Städte liegen ungefähr dort, wo sie wirklich liegen.
- Die blaue Tafel mit dem Titel, die schwarze Anzeigetafel mit Folge, Halt und Gleis.
- Kleine Zwischenstationen und Flussnamen. Sie machen es glaubwürdig.

## Das soll besser werden

- **Das Land ist eine flache grüne Fläche.** Es braucht Relief: Mittelgebirge, Täler, die Alpen als richtiges Gebirge statt einer Reihe gleicher Zacken am unteren Rand.
- **Bäume, Dörfer und Felder sind gleichmäßig verstreut.**
- Die Stimmung ist zu fröhlich. Die Serie ist leise, kalt und beunruhigend.
- Alle Orte stehen auf dem gleichen ovalen Teller. An zwei Stellen läuft die rote Linie dicht an einem Namen vorbei.

## Aufbau

- **Relief wie auf alten Schulkarten:** Berghänge sind auf der Seite des Lichts hell und auf der anderen mit feinen Strichen schattiert. Dazu ein paar dünne Höhenlinien.
- **Wetter von Norden nach Süden:** oben an der Küste Wind und Möwen, in der Mitte Nebel in den Flusstälern, im Osten Regen, im Süden erster Schnee.
- Die Orte bekommen **Platz**. Um jeden herum liegt seine Landschaft: das Neckartal, die Hochhäuser am Main, die Moldaubrücke, ein Bergdorf im Schnee.
- Die rote Linie läuft in weiten Bögen und in geraden Stücken wie auf einem echten Netzplan. Wo sie sich selbst kreuzt, führt eine kleine Brücke darüber.
- **Große Orte:** 9, 25, 40, 68.
- Vorne unten rechts ragt dunkel eine Bahnsteiguhr ins Bild, sie zeigt vier Minuten nach vier. Links unten steht ein einzelner Koffer.

## Farben

Tusche `#1b1a22` auf Papier `#f5ecd8`. Das Land in gebrochenem Olive und Ocker, nicht in Wiesengrün. Wasser `#8bb7c6`, Nacht `#23253a`. Das Rot `#b3272d` gehört nur der Linie, den Kreisen und den Rosen vor der Villa. Fensterlicht `#f4c348` sehr sparsam: an jedem Ort genau ein Fenster.

## Alle Orte

Die Nummer ist die `id` des Arcs. **Boden** liegt flach, **Figur** steht auf.

| id | Halt | Ort | Boden | Figur |
| --- | --- | --- | --- | --- |
| 1 | 1 | Der Chirurg | nasse Auffahrt, Krankenwagen | großes Krankenhaus, Fernsehturm dahinter |
| 5 | 2 | Heidelberg | Fluss im Tal, Uferstraße | Schlossruine am Hang, alte Brücke mit Torbogen |
| 9 | 3 | Kinderheim 511 | grauer Hof mit Zaun, Schaukel | langes, graues Gebäude mit vielen gleichen Fenstern, kahle Bäume |
| 14 | 4 | Frankfurt | Flussufer, Platz mit Brunnen | Hochhäuser, davor eine Reihe Fachwerkhäuser |
| 18 | 5 | Auf der Flucht | Landstraße im Regen, Pfützen | Bauernhaus, Wegweiser, ein Auto mit eingeschaltetem Licht |
| 25 | 6 | München | Platz vor der Universität | Bibliothek mit Säulen, zwei Türme mit runden Hauben |
| 40 | 7 | Prag | Fluss mit Schwänen, Kopfsteinpflaster | Steinbrücke mit Turm, Dächer am Hang, hohe Kirche |
| 52 | 8 | Verhaftung und Flucht | Hof hinter der Mauer | Gefängnis mit Wachturm, Lichtkegel, ein offenes Fenster |
| 58 | 9 | Die Villa der roten Rosen | verwilderter Garten | verlassene Villa, eiserne Pforte, Rosenbüsche |
| 68 | 10 | Ruhenheim | Tal im ersten Schnee | Bergdorf mit Fachwerk, Kirche, steile Gipfel, dunkle Wolke |

## Papier

Hinter jedem Ort steht als zweite Figur eine **graue Silhouette der Stadt oder der Berge**, wie ein Schattenriss. Sie gehört zum selben Ort und steht zuerst auf, dann kommt der Ort davor mit `{late:true}`. So entsteht Tiefe wie im Nebel. In der Anzeigetafel ist die Zeile des aktuellen Halts gelb.

## Entdeckungen

- ein leerer Stuhl auf einem Bahnsteig
- ein Bilderbuch, aufgeschlagen auf einer Bank, die Seiten sind weiß
- ein Zug auf einer Nebenstrecke mit einem einzigen erleuchteten Fenster
- zwei gleiche Paar Fußspuren im Schnee, die sich trennen
- eine Notiz in Kinderschrift am Rand der Karte
- auf der Fahrkarte im Rahmen ist als Lochung die Filmspule gestanzt

## Fertig, wenn …

- das Blatt ruhig und kalt wirkt und nicht wie ein Kinderspiel
- man Berge und Täler sieht, ohne die Namen zu lesen
- der Weg von 1 bis 10 trotz der Kreuzungen eindeutig ist
- kein Name eine Linie berührt
