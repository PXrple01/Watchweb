# Kassetto

[Kassetto auf GitHub Pages öffnen](https://pxrple01.github.io/Watchweb/)

Die Watchlist umfasst 2.360 TV-Folgen. Im Zahnrad oben rechts stellst du alles ein. Dort wechselst du über DE und EN zwischen deutscher und englischer Oberfläche samt Folgentiteln, wählst eines von sechs Designs oder mischst dein eigenes.

| Serie | TV-Folgen | AniWorld-Staffeln |
| --- | ---: | ---: |
| [One Piece](https://pxrple01.github.io/Watchweb/#serie/onepiece) | 1.180 | 23 |
| [Naruto Shippuden](https://pxrple01.github.io/Watchweb/#serie/naruto) | 500 | 20 |
| [Bleach inklusive Thousand-Year Blood War](https://pxrple01.github.io/Watchweb/#serie/bleach) | 416 | 17 |
| [Hajime no Ippo](https://pxrple01.github.io/Watchweb/#serie/ippo) | 126 | 3 |
| [Monster](https://pxrple01.github.io/Watchweb/#serie/monster) | 74 | 1 |
| [Fullmetal Alchemist: Brotherhood](https://pxrple01.github.io/Watchweb/#serie/fmab) | 64 | 1 |

Klicke auf eine Kassette, um die Serie zu öffnen. Durch Ziehen, Wischen oder die Pfeiltasten lässt sich die Kassette drehen. Der Wert unter der Kassette öffnet deine Statistik.

## GitHub Pages

GitHub Pages liefert die statische Seite direkt aus dem Stammverzeichnis von `gh-pages` aus. Die Datei `.nojekyll` deaktiviert die Jekyll-Verarbeitung. Nach den Tests veröffentlicht `git push origin main:gh-pages` den lokal eingecheckten Stand von `main`.

Die Onlineversion verwendet einen eigenen lokalen Speicher im Browser. Der Sehstand aus einer heruntergeladenen HTML-Datei wird nicht automatisch übertragen.

## Lokaler Start

- `npm start` baut die Dateien und startet den Webserver unter [localhost auf Port 5173](http://localhost:5173/). Benötigt werden Node.js ab 18 und Python 3. Es gibt keine zu installierenden Laufzeitpakete.
- `npm run build` erzeugt die statische Website in `dist/`. Die portable Ausgabe `dist/Kassetto.html` enthält Schriften, Modelle, Ersatzansichten für die Modelle, Logos, Banner, Episodendaten und Lizenztexte.
- Die Episodenvorschauen werden bei Bedarf über das Internet geladen. Auch für die verlinkten Episoden bei AniWorld ist eine Internetverbindung erforderlich.

## Folgen ansehen

Ein Klick auf Bild oder Titel öffnet die passende AniWorld-Folge in einem neuen Tab. Eine Zahl springt zur Folge im durchgehenden Verzeichnis und hebt sie hervor. Die Nachbarfolgen bleiben sichtbar. Text filtert nach deutschen und englischen Titeln. Zum Beispiel führt [One Piece 200](https://aniworld.to/anime/one-piece/staffel-7/episode-5) zu Staffel 7, Episode 5. Der Staffelfilter grenzt die Auswahl ein, die Suche umfasst wieder alle Staffeln.

Der Haken pro Folge ändert den Sehstand. Gesehene Folgen haben ein scharfes Vorschaubild, ungesehene bleiben unscharf. Die Titel sind immer lesbar. Wenn keine Bildquelle lädt, erscheint ein Filmsymbol. Für die Folgenvorschauen werden keine selbst erstellten Illustrationen verwendet.

Die erste Folge ohne Haken ist die nächste Folge. Das 3D-Objekt zeigt ihre Nummer bei Mausberührung oder Tastaturfokus. Klick oder Enter öffnet die Folge. Auf Touchscreens zeigt das erste Tippen die Nummer, das zweite öffnet die Folge. Escape schließt das Objekt. Ohne WebGL 2 gibt es eine statische Ansicht mit derselben Funktion.

Über die Fortschrittsanzeige lassen sich alle Folgen bis zu einer Nummer gemeinsam markieren. Spätere Haken werden dabei entfernt. Verlauf, Sprache, Sehstände, Bewertungen, bestätigte Highlights und Gestaltung bleiben lokal im Browser. Webserver und lokale Datei haben getrennte Speicherbereiche. Kein Videoplayer.

## Suche

Die Lupe oben findet Serien, Arcs, Filme und alle Folgen. Deutsche und englische Titel gelten beide. Groß- und Kleinschreibung, Akzente und Satzzeichen sind egal.

- `die heimkehr` findet die Folge mit diesem Titel, ein Klick springt genau dorthin.
- `312` zeigt Folge 312 jeder Serie, `one piece 312` oder `op 312` nur die von One Piece.
- `naruto kakashi` sucht „Kakashi“ nur bei Naruto.

Mit den Pfeiltasten wählst du einen Treffer aus, Enter öffnet ihn.

## Als App installieren

Kassetto ist eine installierbare Web-App. In Chrome und Edge steht „Als App installieren“ im Zahnrad oben rechts. Auf iPhone und iPad geht es in Safari über Teilen und „Zum Home-Bildschirm“. Dort hat die App einen eigenen Speicher und muss einmal im Zahnrad unter „Geräte abgleichen“ verbunden werden.

`sw.js` hält eine Kopie der Seite auf dem Gerät. Kassetto öffnet sich dadurch sofort und auch ohne Internet. Eine neue Fassung wird im Hintergrund geladen, danach erscheint „Eine neue Version ist da“ mit dem Knopf „Neu laden“. Folgenbilder und AniWorld brauchen Internet.

**Wichtig nach jeder Änderung:** `npm run build` ausführen und auch `sw.js` einchecken. Der Build trägt dort von jeder Datei einen Fingerabdruck ein. Nur so merken die Geräte, dass es etwas Neues gibt. `npm test` meldet sich, wenn das vergessen wurde.

## Marathon

Hakst du mindestens fünf Folgen am Stück ab, erkennt Kassetto einen **Marathon**. Im Banner der Serie leuchtet dann „● MARATHON“ mit der Anzahl der Folgen. 45 Minuten nach dem letzten Haken ist er vorbei, und der Videorekorder druckt einen Kassenbon mit Folgen, geschätzter Laufzeit, Bewertungen und Fortschritt. War die Seite da schon zu, kommt der Bon beim nächsten Öffnen. Ein Tipp auf den Bon zeigt ihn ganz, ein Tipp daneben räumt ihn weg.

Unter „Verlauf“ liegen alle Bons zum Wiederansehen. Dort lassen sie sich auch wegwerfen. Solange es noch keinen gibt, zeigt ein Probebon, wie er aussieht.

- Gezählt werden nur Folgen, die du einzeln abhakst. Sammelmarkierungen, geladene Dateien und Haken von anderen Geräten zählen nicht. Ein Marathon gilt deshalb immer für das Gerät, auf dem du abhakst.
- Schnell hintereinander nachgetragene Folgen sind kein Marathon. Eine Folge zählt, wenn seit dem letzten Haken mindestens ein Drittel ihrer Laufzeit vergangen ist. Übersprungene Vorspänne und schnellere Wiedergabe sind also kein Problem. Übrige Zeit zählt für die nächste Folge mit.
- Ein Bon ändert sich nicht mehr. Bewertungen, die du später abgibst, stehen nicht darauf. Filme zählen nicht mit.

## Neue Folgen

Beim Öffnen fragt Kassetto höchstens alle sechs Stunden bei Animation Digital Network nach neuen Folgen von One Piece. Sie bekommen die nächste Nummer und den Hinweis „Neue Folge von One Piece“. Titel und Bild sind dabei. Der englische Titel fehlt, dann steht dort der deutsche. Die Folgen werden der neuesten Staffel und dem offenen Arc zugeordnet. Beginnt bei AniWorld eine neue Staffel oder in der Geschichte ein neuer Arc, muss das in `data/aniworld.json` und `data/guides.json` eingetragen werden.

## Regal und Animationen

- **Zufall** zieht eine noch nicht abgeschlossene Serie aus dem Regal.
- Haken lassen sich fünf Sekunden lang rückgängig machen.
- Der **Verlauf** zeigt 18 Wochen und die Tage in Folge. Viele auf einmal gesetzte Haken zählen dabei nicht.
- Geräusche lassen sich im Zahnrad pro Gerät ausschalten. `sound.js` erzeugt sie im Browser, es gibt keine Tondateien.
- Jede Serie hat beim Einlegen ihren eigenen kurzen Klang. Alle sind neu erfunden, keine Melodie stammt aus einem Anime.
- Im Zahnrad legt „Videorekorder“ fest, ob die Kassette in ein Gerät gleitet oder sich nur dreht und nach hinten verschwindet.
- Jeder abgeschlossene Arc klebt einen **Sammelsticker** auf die Rückseite der Hülle. `stickers.js` zeichnet sie, die Motive stehen in `data/stickers.json`. Neue Arcs brauchen dort einen Eintrag, ein Test prüft das.
- Beim Auswerfen geht zuerst das Bild aus. Der Rekorder gibt die Kassette auf der leeren Seite aus und verschwindet, bevor das Regal erscheint. Er liegt nie über anderen Kassetten.
- `recorder.js` zeichnet den Videorekorder. Seine Anzeige nennt beim Einlegen die nächste Folge.
- `motion.js` enthält Einlegen, Auswerfen und Ziehen der Kassetten. Ein Tipper überspringt die Animation. Bei reduzierter Bewegung entfällt sie.

## Designs

Hell, Dunkel, Glut, Röhre, Mitternacht und Neon. Jedes Design ist ein kurzer Block mit seinen Farben ganz oben in `style.css`, alles Weitere mischt die Seite daraus. Auch Gehäuse, Tasten und Anzeige des Videorekorders passen sich an.

- **Eigenes Design:** Der bunte Punkt mit dem Plus im Zahnrad öffnet den Mischer für zwei Farben. Er zeigt sofort, wie gut alles lesbar ist, und warnt unter 6,0. „Lesbar machen“ schiebt die Farben so weit auseinander, dass es wieder passt.
- **Farbe der Kassette:** Eine Serienseite nimmt die Farben ihrer Hülle an. Das lässt sich im Zahnrad ausschalten. `colors.js` rechnet die Farben so um, dass sie lesbar bleiben.

Ein weiteres Design braucht drei Einträge:

1. In `style.css` einen Block `[data-theme=name]` mit den Farben.
2. In `index.html` einen Punkt `<button data-theme="name"></button>` neben den anderen.
3. In `theme.js` den angezeigten Namen unter `designs`.

`npm test` prüft, ob nichts davon fehlt und ob sich die Schrift vom Hintergrund gut abhebt (Kontrast mindestens 6).

## Ausweis, Sticker und Easter Eggs

Die Seite **Ausweis** zählt alle Serien zusammen. Oben liegt deine Mitgliedskarte. Du kannst sie drehen und deinen Namen eintragen. Der Name steht nur in deinem Browser und, falls eingerichtet, in deinem privaten Repository. Er gehört nicht in den Code, denn der ist öffentlich.

- **Besondere Sticker:** 24 Stück, zum Beispiel für 100 Folgen, für 10 Folgen an einem Tag oder für eine Folge an Weihnachten. `badges.js` berechnet sie aus deinen Haken. Sie werden nicht gespeichert und sind deshalb auf jedem Gerät gleich.
- **Easter Eggs:** 32 Überraschungen sind auf der Seite versteckt. Tippe unten auf ein Ei, dann bekommst du einen Hinweis. Die [Lösungen](docs/easter-eggs.md) stehen in einer eigenen Datei. Bei reduzierter Bewegung entfallen die meisten Effekte, gefunden wird trotzdem alles.

## Geräte abgleichen

„Geräte abgleichen“ im Zahnrad oben rechts verbindet den Browser freiwillig mit einem **privaten** GitHub-Repository. Dort liegt die Datei `kassetto.json` mit Sehständen, Bewertungen, Highlights, Gestaltung, gefundenen Easter Eggs, Marathon-Bons und dem Namen auf dem Ausweis. Sprache, Design und Geräusche bleiben pro Gerät.

1. Ein leeres privates Repository anlegen, zum Beispiel `kassetto-stand`.
2. Einen Fine-grained Token nur für dieses Repository mit „Contents: Read and write“ erstellen.
3. Repository und Token auf jedem eigenen Gerät einmal eingeben.

Abgeglichen wird beim Öffnen, beim Zurückkehren zur Seite und kurz nach jeder Änderung. Änderungen mehrerer Geräte werden zusammengeführt. Bei einem Konflikt bleibt der Haken erhalten. Der Token liegt unverschlüsselt im Speicher des Browsers und gehört weder in den Code noch in ein Repository. Öffentliche Repositorys lehnt Kassetto ab. Im selben Dialog lässt sich der Stand als Datei sichern und laden.

## Folgen und Arcs bewerten

- Der Stern auf dem Vorschaubild öffnet den Farbregler für Werte von 1 bis 10 in Zehntelschritten. Die Bewertung ändert den Sehstand nicht. Über denselben Stern kann man die Bewertung ändern oder entfernen.
- „Filler“ kennzeichnet reine Filler-Folgen. „Kanon + Filler“ steht für Folgen mit beiden Arten von Inhalt. Neben der Staffelauswahl steht für jede Serie, was mit reinen Fillern passiert. Gemischte Folgen bleiben immer enthalten.
  - „Filler zeigen“ zählt sie normal mit.
  - „Filler überspringen“ nimmt ungesehene Filler aus der nächsten Folge, dem erforderlichen Fortschritt, den Bewertungen und der verbleibenden Laufzeit heraus. In der Liste bleiben sie sichtbar.
  - „Filler ausblenden“ nimmt sie zusätzlich aus der Liste. Über das Suchfeld und die Lupe findest du sie weiterhin.
- **Filler-Arcs** brauchen keine Bewertung. Sie stehen im Reiter „Arcs“ ganz unten unter „Extra (Filler-Arcs)“ und zeigen nur, ob du sie gesehen hast. In Durchschnitt, Rangliste und Arc-Zähler kommen sie nicht vor. Früher vergebene Werte bleiben gespeichert, zählen aber nicht. Einzelne Filler-Folgen kannst du bewerten.
- Nach dem letzten fehlenden Haken öffnet sich die Arc-Bewertung. Endet eine Sammelmarkierung genau am Ende eines Arcs, erscheint nur für diesen Abschnitt die Frage. Unter „Arcs“ lassen sich alle abgeschlossenen Abschnitte der Haupthandlung nachträglich bewerten. Die Zahl am Reiter zeigt ausstehende Bewertungen.
- Der Wert unter der Kassette ist das arithmetische Mittel aller abgegebenen Bewertungen der Serie. Jede Folge und jeder Arc hat eine Stimme. Fehlende Bewertungen bleiben unberücksichtigt. Wird ein Arc wieder unvollständig, zählt seine Wertung erst bei erneutem Abschluss. Die Farben reichen von Dunkelrot bei 1 bis Dunkelgrün bei 10.
- Die Statistik zeigt getrennte Durchschnittswerte, eine Verteilung mit gerundeten Balken und eine Rangliste. Die bestbewertete Folge und der bestbewertete Arc werden als persönliche Highlights vorgeschlagen. Bestätige den Vorschlag oder wähle unter „Andere Wahl“ einen anderen bewerteten Eintrag aus.

## Filme und Laufzeiten

Filme und ausgewählte Specials stehen nach der empfohlenen Folge sowie im Reiter „Filme“. Sie haben eigene Haken und beeinflussen die TV-Nummerierung und Arc-Bewertungen nicht. Eine eindeutige zeitliche Zuordnung ist bei manchen Filmen nicht möglich. Die Einordnung ist in [den Quellen](data/SOURCES.md) erläutert.

Auf jeder Filmkarte steht der **Film-Kompass**: Er sagt, ob der Film eine eigene Geschichte ist oder welchen Arc er nacherzählt, zum Beispiel „Erzählt nach: Alabasta“. Ein Tipp auf „INFO“ klappt die Einzelheiten auf: den Arc mit seinen Folgen, ob der Film sie ersetzt, Auftaktfolgen in der Serie und die beste Stelle zum Schauen. Dabei flackert kurz ein INFO-Schriftzug wie bei einem alten Videorekorder über der Überschrift. Der Text darunter ist sofort lesbar, bei reduzierter Bewegung entfällt der Effekt.

Gesehene und verbleibende Zeit werden aus den Laufzeiten der Episoden und Filme geschätzt. Die Markierungen in Kassetto sind maßgeblich. Automatisches Auslesen der Wiedergabe oder Berücksichtigen übersprungener Vor- und Abspänne findet nicht statt.

## Gestaltung und Katalog

Unter „Gestaltung“ stehen pro Serie drei VHS-Cover, drei Banner und drei 3D-Objekte zur freien Kombination. Der Fortschritt gilt für alle 27 Kombinationen einer Serie. Über die Suche lassen sich entfernte Serien samt Fortschritt und Bewertungen wiederherstellen.

Bestehende persönlich angelegte Serien bleiben erhalten. Über „Quelle bearbeiten“ lassen sich Link und Aufteilung dieser Serien korrigieren. Für ihre Vorschaubilder fragt der Browser den eingegebenen Titel bei AniList ab. Das funktioniert, wenn ein Titel exakt übereinstimmt und der Anbieter nummerierte Bilder liefert. Sehstand und Bewertungen werden dabei nicht übertragen.

### Weitere Serien im Projekt ergänzen

1. In `data/aniworld.json` eine feste ID mit `name`, dem AniWorld-Pfadnamen `slug`, der Folgenzahl je Staffel in `seasons` und der typischen Laufzeit in `minutes` eintragen. Das Feld `kind` wählt ein Motivset. Ohne Angabe gibt es je drei neutrale Cover, Banner und Objekte.
2. Unter `data/<id>.json` die Folgen mit fortlaufender Nummer `n`, deutschem Titel `title`, englischem Titel `en`, optionaler genauer Laufzeit `seconds`, Erstausstrahlung `date` und Vorschauadressen `stills` anlegen. Aus Staffelgrenzen und Nummer ergibt sich der direkte AniWorld-Link. Bei `[25,12]` führt Folge 26 zu Staffel 2, Episode 1.
3. Unter dem gleichen `slug` in `data/guides.json` die recherchierten Bereiche für `filler`, `mixed` und `arcs` eintragen. Für jede Folge gibt es genau einen Arc mit `name` und `episodes`. Auch getrennte Bereiche wie `"45,48-53"` sind möglich. Die erste Folge eines Arcs ist der Speicherschlüssel seiner Wertung. Laufende Arcs erhalten `"ongoing": true`. Bei Bedarf englische Arc-Bezeichnungen über `en` ergänzen. Arcs aus reinen Fillern stehen von selbst unter „Extra“, ein Filler-Arc mit gemischten Folgen braucht `"extra": true`. Unter `films` die passenden Filme mit Staffel-0-Nummer `id`, Anschlusspunkt `after`, `name`, `en`, `year` und `minutes` eintragen. Bei einer anderen Quelle sind `link` und `provider` möglich. In `story` steht die Art des Films: `original`, `retelling`, `variant`, `canon`, `sequel` oder `prequel`. Bei `retelling` und `variant` nennt `arc` die erste Folge des nacherzählten Arcs. `lead` enthält Auftaktfolgen, `note` und `noteEn` einen kurzen Hinweis. Quellen in `data/SOURCES.md` dokumentieren.
4. Mit `npm test` und `npm run build` prüfen. Beide Ausgaben laden die Katalogeinträge, Markierungen, Bewertungen und Statistiken über denselben Code.

## Gestaltung und Quellen

- Die SVG-Drucke, das Papierkorn, die lokale Typografie und die interaktiven Requisiten orientieren sich am bereitgestellten Skill. Die ersten beiden Serien verwenden generierte Panoramen. Die neuen vier Serien nutzen separat dokumentierte Banner. Die Bewegungen der 18 3D-Objekte sind frei entworfen.
- Die ersten beiden Serienwortmarken stammen aus [One Piece Cosmos](https://github.com/Punith-KK/One_Piece_Cosmos/blob/HEAD/OnePiece_Website/resources/One-Piece-Logo.svg) und [Projeto Naruto](https://github.com/juliabarone/projeto-naruto/blob/HEAD/Naruto-logo-shippuuden.png). Serien, Figuren, Standbilder und Logos gehören ihren jeweiligen Rechteinhabern. Die Nutzungsrechte für eine öffentliche Veröffentlichung wurden nicht geprüft.
- [Episodenquellen, Vorschaubilder und Staffelgrenzen](data/SOURCES.md). One Piece ist bis Folge 1180 fest eingetragen, spätere Folgen kommen von selbst dazu. Naruto Shippuden umfasst 500 Episoden.
- [Manrope](assets/manrope-license.txt), [Barlow Condensed](assets/barlowcondensed-license.txt), [Lucide](assets/lucide-license.txt).

## Welche Datei macht was?

| Datei | Aufgabe |
| --- | --- |
| `app.js` | Verbindet alles: Regal, Serienseite, Verlauf und Einstellungen |
| `ui.js` | Kleine Helfer für Texte, Dialoge und Meldungen |
| `theme.js`, `colors.js` | Designs, eigener Mischer und Farbe der Kassette |
| `motion.js`, `recorder.js` | Bewegungen der Kassetten und der Videorekorder |
| `sound.js` | Alle Geräusche |
| `search.js` | Die Suche |
| `films.js` | Film-Kompass und Einzelheiten der Filme |
| `marathon.js`, `receipt.js` | Marathon erkennen, Kassenbon drucken und aufheben |
| `tracker.js`, `ratings.js` | Rechnen mit Haken, Zeiten und Bewertungen |
| `card.js`, `badges.js`, `stickers.js` | Ausweis, besondere Sticker und Sammelsticker |
| `finds.js`, `secrets.js` | Liste der Easter Eggs und was sie tun |
| `osd.js`, `particles.js` | Alte Bildschirmschrift, Schnee, Regen, Konfetti und Feuerwerk |
| `sync.js` | Geräte abgleichen |
| `episodes.js` | Neue Folgen laufender Serien |
| `sw.js` | Kopie der Seite auf dem Gerät |
| `vhs/` | Aussehen der Kassetten und die fertigen Hüllenbilder |
| `artwork/` | Die gezeichneten Vorlagen der Hüllen. `node artwork/print.cjs` macht daraus die Bilder in `vhs/` |

## Prüfung

`npm test` prüft die Kataloge, Bildadressen, Episodenlinks, Staffelwechsel, Lücken im Sehstand, den Verlauf, die Arc-Zuordnung, Filler-Markierungen, die Bewertungslogik, die Suche, die Lesbarkeit aller Farben, die Sticker, die Easter Eggs, die Marathon-Regeln und den Abgleich.

Für die Browserprüfungen müssen Playwright und Chromium verfügbar sein. Der Standardpfad ist `/usr/bin/chromium`, konfigurierbar über `CHROMIUM`. Bei laufendem `npm start` in einem zweiten Terminal ausführen.

```sh
node checks/watchlist.cjs
node checks/watchlist.cjs Kassetto.html
```

Beide Ausgaben wurden lokal über HTTP getestet. Die Tests prüfen unter anderem die Linkziele, den Spoilerschutz, den Sehstand, die Gestaltung, das Drehen, die Bewertungsdialoge, gespeicherte Statistiken, die Touchbedienung und die Ersatzansicht ohne WebGL. Externe Aufrufe werden abgefangen und die Bildantworten simuliert. Die Tests liefen mit emuliertem Touch und SwiftShader. Für den separaten Live-Test wurden alle 65 Staffellisten bei AniWorld mit den erzeugten Links verglichen und stichprobenartig Bilddateien abgerufen. Der externe Dienst AniList für selbst hinzugefügte Serien antwortete im Cloud-Test mit HTTP 403. Die sechs mitgelieferten Serien laden ihre Bilder direkt von den Bildservern.
