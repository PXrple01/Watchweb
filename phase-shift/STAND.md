# Phase Shift – Stand und ganzes Wissen

Stand: 1. Januar 2027. Hier steht, was man sonst nur aus den Gesprächen mit der Person weiß, der das Spiel gehört. Wer neu dazukommt (Codex, Claude oder ein Mensch), liest in dieser Reihenfolge:

1. `AGENTS.md` im Hauptordner: die Regeln für alles.
2. Diese Datei: wo wir stehen, was gewünscht ist, was schon schiefging.
3. `phase-shift/AGENTS.md`: wie alles gebaut ist, Punkt 1 bis 20, mit Zahlen und Stellen im Code.
4. `3d/checks/`: die Prüfungen. Was sie tun, steht oben in jeder Datei.

## Wo wir stehen

- **Der neueste Stand liegt auf dem Zweig `claude/keen-einstein-vi2tgs`** im Repo `pxrple01/Watchweb`. `main` und `gh-pages` sind bei Phase Shift mit Absicht älter.
- Ziel ist nur noch die **Windows-Version** (`3d/`, Godot 4.8). Die beiden Browser-Seiten bleiben, wie sie sind. Von Phase Shift wird nichts nach `main` oder `gh-pages` geladen. Die Person bekommt das Spiel als Zip.
- Der Code in `phase-shift/` wird trotzdem weiter geändert: Die Windows-Version führt ihn aus.
- Fertig sind alle 100 Wellen, 6 Figuren mit je 2 Ults, die Items und Kombos, Karte, Shop, Spind, Akte, Übungsplatz und 3 Schwierigkeiten. Es ist gerade keine Aufgabe halb fertig.
- Zuletzt gebaut: echter Steinboden (Punkt 20), nichts steckt mehr im Boden und weniger Ruckler (19), weiche Bewegungen (18), FPS-Anzeige (17).

## Mit wem man arbeitet

- Die Person fängt gerade mit Programmieren an. Antworten auf Deutsch, kurz, ohne Fachwörter. Erst sagen, was sich im Spiel geändert hat.
- Sie schickt oft Bildschirmfotos und schreibt mehrere Wünsche in eine Nachricht. Alles in einen Plan aufnehmen und Schritt für Schritt abarbeiten, auch wenn mittendrin etwas Neues kommt.
- Wünsche werden gebaut, eigene Ideen nur vorgeschlagen. Geht es ums Aussehen großer Teile, will sie vorher Bilder zur Auswahl sehen und erst dann ein „Los“ geben.
- Claude soll allein arbeiten, ohne viele Helfer gleichzeitig, weil das zu viel vom Nutzungslimit kostet.
- Bilder mit fal.ai und andere Dienste, die Geld kosten, nur nach ausdrücklichem Auftrag.
- Sie spielt auf einem Windows-PC im Vollbild, etwa 1783 × 868 Punkte, mit **165 Hz**. Ein Bild darf also höchstens 6 Millisekunden dauern.

## Was ihr gefällt und was nicht

**Aussehen**

- Knete: rund, leicht unperfekt, nie eckig, dazu der saubere Spielzeug-Look von Echoes of Wisdom. Dicke schwarze Linien, aber nur außen herum, nie im Körper.
- Jede Figur hat einen Schatten am Boden. Nichts schwebt, nichts steckt im Boden, nichts ragt durch etwas anderes.
- Das Feld ist sehr ruhig und schlicht. Gegner sind einfach, aber nicht kindlich.
- Der Boden ist Stein mit echten Rillen. Aufgemalte Rillen haben nicht gereicht.
- Dunkle Grundlage mit Lila in den Menüs. Fleckiges Lila im Hintergrund mag sie nicht. In den Welten dürfen die Farben bunt sein.
- Items sehen aus wie in League of Legends, die Ults haben eigene Icons.
- Qualität vor Menge: lieber 6 gute Figuren als viele.

**Menüs**

- Filmszene: Bild in der Mitte, schwarze Balken, Knöpfe im unteren Balken. Der Shop mit Podesten und Lichtkegel gefällt ihr besonders.
- Das Hauptmenü zeigt nur die gewählte Figur und fast keinen Text. Lange Texte stehen nur im Spind.
- In Menüs ist nie die Anzeige aus dem Kampf zu sehen.
- Scalings stehen nur in der Pause. Tränke haben im Shop höchstens zwei Wörter.
- Die Karte wird schräg von oben gezeigt, steiler als früher, aber immer mit Neigung. Die Symbole liegen auf den Münzen.
- Im Spind dreht sich der Ring langsam.
- Töne beim Auswählen sind sehr leise.

**Spiel**

- Die Figur greift nie von selbst an. Die Reichweite sieht man nur bei X.
- Steuerung wie League: Rechtsklick läuft und greift an, X ist Attack Move, dann Q, W, E, D (Flash), R (Ult ab Level 6, stärker mit 11 und 16) und 1, 2, 3.
- Stat-Namen auf Englisch wie in League, veränderte Werte grün.
- Alles wird mit der Zeit stärker. Es gibt keine sinnlosen Tode durch einen einzigen Treffer.
- Die Tempo-Leiste verzeiht viel. Im Kampf fallen fast keine Items.
- Jeder Gegner hat mindestens zwei eigene Laufbewegungen und ist am Anfang 5 % langsamer als die Figur.

**Schon abgelehnt, nicht wieder bauen**

- Aufträge (Quests), Farben als Belohnung für Ränge, eine Lichtlinie um Kombo-Items (dafür gibt es Blitze), eine ständig sichtbare Reichweite, Bewegungsunschärfe über das ganze Bild, und für das Hauptmenü die drei Vorschläge, aus denen nichts wurde.

## Ideen ohne Ja

Erst fragen, dann bauen:

- Ein Boss zerbricht am Ende in Knetstücke
- Fußspuren auf dem Boden
- Risse im Boss in der zweiten Phase
- Ein Ring beim Level-Up
- Ein Schild zerspringt sichtbar
- Eine Leiste, die zeigt, wann ein Boss taumelt
- Ein Schalter für die Grafikqualität, falls 165 Bilder pro Sekunde nicht reichen

## Was noch niemand geprüft hat

- Claude hat weder Windows noch eine Grafikkarte. Geprüft wird unter Linux mit langsamem Zeichnen ohne Grafikkarte. Wie viele FPS der echte PC schafft, kann nur die Person sagen. Die Frage danach ist offen.
- Das exklusive Vollbild (Punkt 19) ist deshalb nur gebaut, nicht ausprobiert. Macht es Ärger, in `project.godot` `window/size/mode.windows` von 4 auf 3 und in `main.gd` bei `"full"` auf `MODE_FULLSCREEN` zurückstellen.
- Mehr als die Hälfte der Dreiecke kommt aus der Landschaft um das Feld. Muss das Zeichnen schneller werden, lohnt es sich dort zuerst.
- Am Ende einer Welle kostet das Speichern einmal etwa 6 Millisekunden. Das fällt in den Übergang.

## Gemessen

| Was | Wert |
| --- | --- |
| Regeln und Seiten pro Bild im Kampf | meist 3 bis 4 ms, mit allem, was Godot im Hintergrund macht |
| Langsamstes Bild im Kampf | früher 20 bis 33 ms, jetzt 9 bis 15 ms |
| Großer Test mit echtem Bild | 1685 Fälle, 0 Fehler |
| Boden | etwa 85.000 Dreiecke je Ort, ohne eigenen Schatten in der Schattenkarte |
| Ganzes Bild im Kampf | etwa 1,1 Millionen Dreiecke mit Schatten, 120 bis 200 Zeichenaufrufe |

Die Zeiten sind auf einem schwankenden Testrechner gemessen. Vergleichen darf man nur Läufe, die direkt nacheinander auf demselben Rechner liefen, und dann den besten von mehreren.

## Was schiefging und was daraus wurde

- **Seiten wurden in jedem Bild neu berechnet.** `world.looked` zählte zu oft hoch. Jede Änderung an einem Attribut betraf die ganze Seite. Lösung: `differ` und `matters` in `3d/rules/page.js`.
- **Zähler als exportierte `let`** kommen in `all.js` nur einmal als Kopie an. Solche Werte gehören in `world`.
- **Linien zwischen gleichen Dingen fehlen**, wenn sie dieselbe `stamp`-Nummer haben.
- **Weiße Punkte an steilen Kanten:** Mit Kantenglättung rechnet die Grafikkarte Werte über den Rand eines Dreiecks hinaus. Solche Werte im Shader immer begrenzen (`clamp`), siehe `floor.gdshader`.
- **Nadeldünne Dreiecke** entstehen, wenn man sehr knapp neben einer Ecke schneidet, und danach lässt sich nichts mehr vereinfachen. `slabs.mjs` schiebt solche Ecken auf die Kante.
- **Ein eigens getrimmter Bau der Rechenbibliothek** (PGO) brachte nur 5 bis 8 %. Nicht weiterverfolgt.
- **Wine** startet das Spiel hier nicht. Der Windows-Bau lässt sich unter Linux also herstellen, aber nicht starten.
- **Prüfen ohne Grafikkarte** ist langsam. `tools/shot.gd` zeichnet deshalb nur die letzten Bilder vor einem Foto.

## So wird gearbeitet

Immer im Hauptordner, mit Node und für 3D mit Godot 4.8 samt Export-Vorlagen:

```sh
git fetch origin claude/keen-einstein-vi2tgs
git switch claude/keen-einstein-vi2tgs
npm run build
node --test
```

Prüfen, in `3d/` (`GODOT` ist der Pfad zu Godot):

| Befehl | Wofür |
| --- | --- |
| `node make/check.mjs` | jedes Item, jede Kombo, jeder Gegner und jeder Raum in den Regeln, ohne Bild |
| `GODOT=… checks/all.sh ordner 4 sink=1` | dasselbe mit echtem Bild, dazu: steckt etwas im Boden? |
| `node checks/same.mjs alt.js rules/all.js` | Ist nach einer Beschleunigung wirklich alles gleich? |
| `node --jitless checks/slow.mjs rules/all.js` | Welche Bilder im Kampf sind langsam? |
| `node checks/save.mjs datei.json weaver 24` | ein Spielstand, mit dem man an jeder Stelle einsteigt |
| `GODOT=… checks/godot.sh 1783x868 --fixed-fps 60 res://tools/shot.tscn -- out=/ordner place=frost at=7 fight=1` | ein Foto aus dem Kampf |

Die alte Fassung für `same.mjs` holt `git show HEAD:3d/rules/all.js > alt.js`.

Vor jedem Abgeben:

1. `npm run build` und `node --test`, alles grün
2. Bei Änderungen in 3D der große Test und Fotos bei 1783 × 868 von jeder Seite, die betroffen ist, selbst ansehen
3. Die Neuerung in `phase-shift/AGENTS.md` als neuen Punkt eintragen und diese Datei anpassen
4. Alles auf den Arbeitszweig, dann Windows bauen (Befehle am Ende von `phase-shift/AGENTS.md`) und `Phase Shift.exe` zusammen mit der `.dll` als Zip übergeben

## Was nicht im Repo steht

- Der wörtliche Chat fehlt mit Absicht: Das Repo ist öffentlich, und darin stehen private Dinge.
- Auch Godot, die Export-Vorlagen und das fertige Spiel fehlen, sie sind zu groß.
- In der Akte steckt ein Rätsel. Die Lösung steht nur im Code. Erzähl der Person nichts davon, auch nicht in Berichten, Bildern oder Commit-Texten.
