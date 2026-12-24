# Pick Me Up, Infinite Gacha – der Turmriss

Zuerst `maps/AGENTS.md` lesen. Hier steht nur, was für diese eine Karte gilt. Gezeichnet wird sie in `maps/pickmeup.js`.

**Bild im Kopf:** Der Turm vom Banner (`assets/pickmeup3.webp`), aber jetzt sieht man ihn ganz: vom Tor unten bis dorthin, wo er in den Wolken verschwindet. Jedes Stockwerk ist eine eigene kleine Welt. Ein Trupp winziger Leute läuft außen die Rampe hinauf.

**Blatt heute:** 1300 × 3070, sehr hoch, `folds:[2,2]`, `zoom:.56`, `tall:true`, Schrift Kaisei Decol. 6 Etappen zu je 40 Kapiteln, unten Etappe 1. Der Manhwa läuft noch. Für jede neue Etappe wächst ein Stockwerk dazu, 330 Einheiten hoch.

## Das ist gut und bleibt

- **Der Turm.** Er ist ausdrücklich so gewünscht, wie auf dem Banner: rosa Stein, roter Himmel, großer heller Kreis dahinter.
- Er wächst beim Öffnen **Stockwerk für Stockwerk**, und der Blick fährt mit nach oben.
- Die Rampe mit dem Weg, die sich außen herumwindet, die Bögen, das hängende Grün, die kleinen Erkertürme.
- Unten Wolken, oben Wolken mit Fragezeichen. Links die Messleiste mit den Kapiteln.

## Das soll besser werden

- **Alle Stockwerke sind gleiche Zylinder**, nur etwas schmaler. Ein so alter Turm wurde über Jahrhunderte gebaut: Jede Zeit hat anders gebaut.
- Man sieht jedes Stockwerk von derselben Höhe. Dabei schaut man unten hinauf und oben hinab.
- Um den Turm herum passiert fast nichts.

## Aufbau

- **Der Umriss lebt.** Stockwerke springen vor und zurück, mal rund, mal eckig, mal halb eingestürzt. Es gibt Anbauten, Stützpfeiler, Brücken, die ins Leere führen, Hängegärten, einen Riss über zwei Etagen, geflickt mit Holz.
- **Der Blickwinkel wandert.** Ganz unten sieht man die Unterseiten der Bögen. Auf halber Höhe schaut man gerade darauf. Oben sieht man auf die Terrassen hinab.
- **Der Himmel wandert mit:** unten dunkles Weinrot und dichte Wolken, in der Mitte das kräftige Rot des Banners, oben heller, bis zum großen Kreis.
- Der Weg bleibt außen am Turm. Hinter dem Turm verschwindet er durch ein Tor und kommt am nächsten wieder heraus.
- Vorne unten ragen dunkle Felsspitzen und ein altes Schild ins Bild.

## Farben

Himmel `#bd1631`, Stein `#eda28d` mit `#c96f64`, helle Wolken `#fff4da`. Türkis `#4aa99d` nur für Pflanzen und Kupferdächer, Gold `#ffd35c` für Licht aus Fenstern und Toren. Sonst nichts.

## Alle Etappen, von unten nach oben

Die Nummer ist die `id` der Etappe. Die Terrasse ist **Boden** und liegt flach, das Stockwerk ist eine **Figur** aus mehreren Schichten.

| id | Etappe | Bauart | Stockwerk | davor auf der Terrasse |
| --- | --- | --- | --- | --- |
| 1 | 1 | Burgfuß, dick und schwer | großes Tor mit Licht, Freitreppe, Pfeiler | Wartende mit Gepäck, Laterne, Kapselbrunnen in eigener Form |
| 41 | 2 | rund, offene Bögen | dunkle Gänge hinter hohen Bögen | Pavillon mit Kuppel, Zypressen, Übungsplatz |
| 81 | 3 | eckig, Festung | zweites Tor, einen Spalt offen, Schießscharten | der Trupp mit Fahne, ein Lagerfeuer |
| 121 | 4 | halb eingestürzt | Wasserfall aus den Bögen, Risse mit Holz geflickt | Hängebrücke zwischen zwei Mauerresten |
| 161 | 5 | schlank, Sternwarte | rundes Fenster mit Planeten | Kuppel mit Fernrohr, Garten |
| 201 | 6 | Stadt auf dem Turm | leuchtende Bogenhalle, Banner | Häuser, Wäscheleine, Markt |
| neu | 7 bis 12 | jedes Mal anders, siehe unten | erst nur ein Umriss in Wolken | leer |

Für neue Etappen liegen heute schon sechs weitere Bauarten bereit (`storeys`), danach geht es von vorne los. So viele sollen es mindestens bleiben, zum Beispiel Glockenturm, Gewächshaus, Bibliothek, Hafen für Luftschiffe, Uhrwerk und Leuchtturm.

## Papier

Jedes Stockwerk besteht aus Schichten: Wand, Rampe, Dinge auf der Terrasse, Geländer mit Pflanzen. Sie bewegen sich zusammen (`on`) oder kurz danach (`late`). Das funktioniert schon und bleibt so. Neu dazu: Die **Anbauten rechts und links** stehen als eigene Figuren mit `{late:true}` auf, und bei jeder neuen Etappe rücken zwei Wolken als flache Schichten zur Seite, weil dort der Boden weiß wird.

## Entdeckungen

- in einem Fenster schläft jemand
- ein Drache aus Papier, dessen Schnur drei Stockwerke tiefer endet
- ein Aufzugkorb an einem viel zu langen Seil
- ein Schild mit der Aufschrift „Noch weit“ und „Still far“
- ein Vogelnest auf einer Kanone
- die Filmspule als Fensterrose

## Fertig, wenn …

- man jedes Stockwerk einzeln wiedererkennt, auch als Schatten
- der Turm trotzdem wie ein einziges Bauwerk aussieht
- man beim Hochfahren neugierig auf das nächste Stockwerk ist
- der Trupp auf jeder Etappe einmal zu finden ist
