# Kassetto

Deutschsprachige Anime-Watchlist mit One Piece und Naruto Shippuden. Auf der Startseite stehen die VHS-Kassetten. Ein Klick öffnet die Serie mit ihrem Banner, der nächsten Folge und der durchsuchbaren Folgenliste. Das helle und das dunkle Design lassen sich in der Kopfzeile umschalten.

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

Über die Fortschrittsanzeige lassen sich alle Folgen bis zu einer Nummer gemeinsam markieren. Spätere Haken werden dabei entfernt. Favoriten, Verlauf, Sehstände, ergänzte Serien und Gestaltung bleiben lokal im Browser. Webserver und lokale Datei haben getrennte Speicherbereiche. Kein Konto, keine Synchronisierung und kein Videoplayer.

## Serien und Gestaltung

Unter „Gestaltung“ stehen pro Serie drei VHS-Cover, drei Banner und drei 3D-Objekte zur freien Kombination. „Umdrehen“ zeigt die Rückseiten der Kassetten. Der Fortschritt gilt für alle 27 Kombinationen einer Serie.

„Serie hinzufügen“ schlägt aus dem Titel einen AniWorld-Link vor. Überprüfe den Link anhand der Serienseite und trage die Folgenzahl jeder Staffel in der richtigen Reihenfolge ein. Bei `25, 12` öffnet Folge 26 automatisch Staffel 2, Episode 1. Über „Quelle bearbeiten“ lassen sich Link und Aufteilung eigener Serien korrigieren. Über „Serie hinzufügen“ lassen sich auch entfernte Serien samt Fortschritt wiederherstellen.

Eigene Serien bekommen nummerierte Folgen und drei neutrale Motive je Kategorie. Für Vorschaubilder fragt der Browser den eingegebenen Titel bei AniList ab. Das funktioniert, wenn ein Titel exakt übereinstimmt und der Anbieter nummerierte Bilder liefert. Sehstand und Favoriten werden dabei nicht übertragen.

## Gestaltung und Quellen

- Die SVG-Drucke, das Papierkorn, die lokale Typografie und die interaktiven Requisiten orientieren sich am bereitgestellten Skill. Die Panoramen für die Banner wurden mit Bildgenerierung erstellt. Die Bewegungen der sechs 3D-Objekte sind frei entworfen.
- Die Serienwortmarken stammen aus [One Piece Cosmos](https://github.com/Punith-KK/One_Piece_Cosmos/blob/HEAD/OnePiece_Website/resources/One-Piece-Logo.svg) und [Projeto Naruto](https://github.com/juliabarone/projeto-naruto/blob/HEAD/Naruto-logo-shippuuden.png). Serien, Figuren, Standbilder und Logos gehören ihren jeweiligen Rechteinhabern. Die Nutzungsrechte für eine öffentliche Veröffentlichung wurden nicht geprüft.
- [Episodenquellen, Vorschaubilder und Staffelgrenzen](data/SOURCES.md). One Piece ist ein manueller Stand bis Folge 1180. Naruto Shippuden umfasst 500 Episoden.
- [Manrope](assets/manrope-license.txt), [Barlow Condensed](assets/barlowcondensed-license.txt), [Lucide](assets/lucide-license.txt).

## Prüfung

`npm test` prüft die Kataloge, Bildadressen, Episodenlinks, Staffelwechsel, Lücken im Sehstand und den Verlauf.

Für die Browserprüfungen müssen Playwright und Chromium verfügbar sein. Der Standardpfad ist `/usr/bin/chromium`, konfigurierbar über `CHROMIUM`. Bei laufendem `npm start` in einem zweiten Terminal ausführen.

```sh
node checks/watchlist.cjs
node checks/watchlist.cjs Kassetto.html
```

Beide Ausgaben wurden lokal über HTTP getestet. Die Tests prüfen unter anderem die Linkziele, den Spoilerschutz, den Sehstand, die Gestaltung, die Touchbedienung und die Ersatzansicht ohne WebGL. Externe Aufrufe werden abgefangen und die Bildantworten simuliert. Die Tests liefen mit emuliertem Touch und SwiftShader. Für den separaten Live-Test wurden alle 43 Staffellisten bei AniWorld mit den erzeugten Links verglichen und stichprobenartig Bilddateien abgerufen. Der externe Dienst AniList für selbst hinzugefügte Serien antwortete im Cloud-Test mit HTTP 403. Die beiden mitgelieferten Serien laden ihre Bilder direkt von den Bildservern.
