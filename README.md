# Kassetto

Deutschsprachige Anime-Watchlist mit One Piece und Naruto Shippuden. Auf der Startseite stehen die VHS-Kassetten. Durch horizontales Ziehen, Wischen oder die Drehtaste lässt sich die Rückseite mit dem Sehstand ansehen. Ein Klick öffnet die Serie mit ihrem Banner, der nächsten Folge und der durchsuchbaren Folgenliste. Das helle und das dunkle Design lassen sich in der Kopfzeile umschalten.

## GitHub Pages

[Watchlist öffnen](https://pxrple01.github.io/Watchweb/) · [One Piece](https://pxrple01.github.io/Watchweb/#serie/onepiece) · [Naruto Shippuden](https://pxrple01.github.io/Watchweb/#serie/naruto)

GitHub Pages liefert die statische Seite direkt aus dem Stammverzeichnis von `gh-pages` aus. Die Datei `.nojekyll` deaktiviert die Jekyll-Verarbeitung. Nach den Tests veröffentlicht `git push origin main:gh-pages` den lokal eingecheckten Stand von `main`.

Die Onlineversion verwendet einen eigenen lokalen Speicher im Browser. Der Sehstand aus einer heruntergeladenen HTML-Datei wird nicht automatisch übertragen.

## Lokaler Start

- `npm start` baut die Dateien und startet den Webserver unter [localhost auf Port 5173](http://localhost:5173/). Benötigt werden Node.js ab 18 und Python 3. Es gibt keine zu installierenden Laufzeitpakete.
- `npm run build` erzeugt die statische Website in `dist/`. Die portable Ausgabe `dist/Kassetto.html` enthält Schriften, Modelle, Ersatzansichten für die Modelle, Logos, Banner, Episodendaten und Lizenztexte.
- Die Episodenvorschauen werden bei Bedarf über das Internet geladen. Auch für die verlinkten Episoden bei AniWorld ist eine Internetverbindung erforderlich.

## Folgen ansehen

Ein Klick auf Bild oder Titel öffnet die passende AniWorld-Folge in einem neuen Tab. Mit der Suche lässt sich die fortlaufende Nummer oder ein Teil des Titels finden. Zum Beispiel führt [One Piece 200](https://aniworld.to/anime/one-piece/staffel-7/episode-5) zu Staffel 7, Episode 5. Der Staffelfilter grenzt die Auswahl ein, die Suche umfasst wieder alle Staffeln.

Der Haken pro Folge ändert den Sehstand. Gesehene Folgen haben ein scharfes Vorschaubild, ungesehene bleiben unscharf. Wenn keine Bildquelle lädt, erscheint ein Filmsymbol. Für die Folgenvorschauen werden keine selbst erstellten Illustrationen verwendet.

Die erste Folge ohne Haken ist die nächste Folge. Das 3D-Objekt zeigt ihre Nummer bei Mausberührung oder Tastaturfokus. Klick oder Enter öffnet die Folge. Auf Touchscreens zeigt das erste Tippen die Nummer, das zweite öffnet die Folge. Escape schließt das Objekt. Ohne WebGL 2 gibt es eine statische Ansicht mit derselben Funktion.

Über die Fortschrittsanzeige lassen sich alle Folgen bis zu einer Nummer gemeinsam markieren. Spätere Haken werden dabei entfernt. Favoriten, Verlauf, Sehstände, Bewertungen und Gestaltung bleiben lokal im Browser. Webserver und lokale Datei haben getrennte Speicherbereiche. Kein Konto, keine Synchronisierung und kein Videoplayer.

## Folgen und Arcs bewerten

- Der Stern auf dem Vorschaubild öffnet die Skala von 1 bis 10. Die Bewertung ändert den Sehstand nicht. Über denselben Stern kann man die Bewertung ändern oder entfernen.
- „Filler“ kennzeichnet reine Filler-Folgen. „Kanon + Filler“ steht für Folgen mit beiden Arten von Inhalt. Beide zählen beim Abhaken für den jeweiligen Arc.
- Nach dem letzten fehlenden Haken öffnet sich die Arc-Bewertung. Endet eine Sammelmarkierung genau am Ende eines Arcs, erscheint nur für diesen Abschnitt die Frage. Unter „Arcs“ lassen sich alle abgeschlossenen Abschnitte nachträglich bewerten. Die Zahl am Reiter zeigt ausstehende Bewertungen.
- Der Wert unter der Kassette ist das arithmetische Mittel aller abgegebenen Bewertungen der Serie. Jede Folge und jeder Arc hat eine Stimme. Fehlende Bewertungen bleiben unberücksichtigt. Wird ein Arc wieder unvollständig, zählt seine Wertung erst bei erneutem Abschluss. Die Farben reichen von Dunkelrot bei 1 bis Dunkelgrün bei 10.
- Ein Klick auf den Wert oder das Diagrammsymbol öffnet die Verteilung und die Rangliste für alle Bewertungen, einzelne Folgen oder Arcs.

## Gestaltung und Katalog

Unter „Gestaltung“ stehen pro Serie drei VHS-Cover, drei Banner und drei 3D-Objekte zur freien Kombination. Der Fortschritt gilt für alle 27 Kombinationen einer Serie. Über die Suche lassen sich entfernte Serien samt Fortschritt und Bewertungen wiederherstellen.

Bestehende persönlich angelegte Serien bleiben erhalten. Über „Quelle bearbeiten“ lassen sich Link und Aufteilung dieser Serien korrigieren. Für ihre Vorschaubilder fragt der Browser den eingegebenen Titel bei AniList ab. Das funktioniert, wenn ein Titel exakt übereinstimmt und der Anbieter nummerierte Bilder liefert. Sehstand, Bewertungen und Favoriten werden dabei nicht übertragen.

### Weitere Serien im Projekt ergänzen

1. In `data/aniworld.json` eine feste ID mit `name`, dem AniWorld-Pfadnamen `slug` und der Folgenzahl je Staffel in `seasons` eintragen. Das Feld `kind` wählt ein Motivset. Ohne Angabe gibt es je drei neutrale Cover, Banner und Objekte.
2. Unter `data/<id>.json` die Folgen mit fortlaufender Nummer `n`, Titel `title`, Erstausstrahlung `date` und Vorschauadressen `stills` anlegen. Aus Staffelgrenzen und Nummer ergibt sich der direkte AniWorld-Link. Bei `[25,12]` führt Folge 26 zu Staffel 2, Episode 1.
3. Unter dem gleichen `slug` in `data/guides.json` die recherchierten Bereiche für `filler`, `mixed` und `arcs` eintragen. Für jede Folge gibt es genau einen Arc mit `name` und `episodes`. Auch getrennte Bereiche wie `"45,48-53"` sind möglich. Die erste Folge eines Arcs ist der Speicherschlüssel seiner Wertung. Laufende Arcs erhalten `"ongoing": true`. Quellen in `data/SOURCES.md` dokumentieren.
4. Mit `npm test` und `npm run build` prüfen. Beide Ausgaben laden die Katalogeinträge, Markierungen, Bewertungen und Statistiken über denselben Code.

## Gestaltung und Quellen

- Die SVG-Drucke, das Papierkorn, die lokale Typografie und die interaktiven Requisiten orientieren sich am bereitgestellten Skill. Die Panoramen für die Banner wurden mit Bildgenerierung erstellt. Die Bewegungen der sechs 3D-Objekte sind frei entworfen.
- Die Serienwortmarken stammen aus [One Piece Cosmos](https://github.com/Punith-KK/One_Piece_Cosmos/blob/HEAD/OnePiece_Website/resources/One-Piece-Logo.svg) und [Projeto Naruto](https://github.com/juliabarone/projeto-naruto/blob/HEAD/Naruto-logo-shippuuden.png). Serien, Figuren, Standbilder und Logos gehören ihren jeweiligen Rechteinhabern. Die Nutzungsrechte für eine öffentliche Veröffentlichung wurden nicht geprüft.
- [Episodenquellen, Vorschaubilder und Staffelgrenzen](data/SOURCES.md). One Piece ist ein manueller Stand bis Folge 1180. Naruto Shippuden umfasst 500 Episoden.
- [Manrope](assets/manrope-license.txt), [Barlow Condensed](assets/barlowcondensed-license.txt), [Lucide](assets/lucide-license.txt).

## Prüfung

`npm test` prüft die Kataloge, Bildadressen, Episodenlinks, Staffelwechsel, Lücken im Sehstand, den Verlauf, die Arc-Zuordnung, Filler-Markierungen und die Bewertungslogik.

Für die Browserprüfungen müssen Playwright und Chromium verfügbar sein. Der Standardpfad ist `/usr/bin/chromium`, konfigurierbar über `CHROMIUM`. Bei laufendem `npm start` in einem zweiten Terminal ausführen.

```sh
node checks/watchlist.cjs
node checks/watchlist.cjs Kassetto.html
```

Beide Ausgaben wurden lokal über HTTP getestet. Die Tests prüfen unter anderem die Linkziele, den Spoilerschutz, den Sehstand, die Gestaltung, das Drehen, die Bewertungsdialoge, gespeicherte Statistiken, die Touchbedienung und die Ersatzansicht ohne WebGL. Externe Aufrufe werden abgefangen und die Bildantworten simuliert. Die Tests liefen mit emuliertem Touch und SwiftShader. Für den separaten Live-Test wurden alle 43 Staffellisten bei AniWorld mit den erzeugten Links verglichen und stichprobenartig Bilddateien abgerufen. Der externe Dienst AniList für selbst hinzugefügte Serien antwortete im Cloud-Test mit HTTP 403. Die beiden mitgelieferten Serien laden ihre Bilder direkt von den Bildservern.
