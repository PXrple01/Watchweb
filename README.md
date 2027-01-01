# Kassetto

[Kassetto auf GitHub Pages öffnen](https://pxrple01.github.io/Watchweb/)

Zwei Regale in einer Seite: 2.478 TV-Folgen als VHS-Kassetten und 964 Manga-Kapitel als Bücher. Mit „Anime“ und „Manga“ wechselst du oben zwischen beiden. Im Zahnrad oben rechts stellst du alles ein. Dort wechselst du über DE und EN zwischen deutscher und englischer Oberfläche samt Folgentiteln, wählst eines von sechs Designs oder mischst dein eigenes.

| Serie | TV-Folgen | AniWorld-Staffeln |
| --- | ---: | ---: |
| [One Piece](https://pxrple01.github.io/Watchweb/#serie/onepiece) | 1.180 | 23 |
| [Naruto Shippuden](https://pxrple01.github.io/Watchweb/#serie/naruto) | 500 | 20 |
| [Bleach inklusive Thousand-Year Blood War](https://pxrple01.github.io/Watchweb/#serie/bleach) | 416 | 17 |
| [Hajime no Ippo](https://pxrple01.github.io/Watchweb/#serie/ippo) | 126 | 3 |
| [Monster](https://pxrple01.github.io/Watchweb/#serie/monster) | 74 | 1 |
| [Fullmetal Alchemist: Brotherhood](https://pxrple01.github.io/Watchweb/#serie/fmab) | 64 | 1 |
| [Shangri-La Frontier](https://pxrple01.github.io/Watchweb/#serie/shangrila) | 50 + Rückblick nach Folge 14 | 2 |
| [Ao Ashi](https://pxrple01.github.io/Watchweb/#serie/aoashi) | 36 | 2 |
| [The Eminence in Shadow](https://pxrple01.github.io/Watchweb/#serie/shadow) | 32 | 2 |

| Manga | Kapitel | Quelle |
| --- | ---: | --- |
| [Blue Lock](https://pxrple01.github.io/Watchweb/#serie/bluelock) | 379 (1 bis 371 mit Zwischenkapiteln) | [MangaKatana](https://mangakatana.com/manga/blue-lock.22750) |
| [Pick Me Up, Infinite Gacha](https://pxrple01.github.io/Watchweb/#serie/pickmeup) | 232 (1 bis 232) | [MangaKatana](https://mangakatana.com/manga/pick-me-up.26669) |
| [Overgeared](https://pxrple01.github.io/Watchweb/#serie/overgeared) | 353 (0 bis 352) | [MangaKatana](https://mangakatana.com/manga/overgeared-team-argo.24404) |

Klicke auf eine Kassette oder ein Buch, um die Seite dazu zu öffnen. Durch Ziehen, Wischen oder die Pfeiltasten lassen sich beide drehen. Der Wert darunter öffnet deine Statistik.

## GitHub Pages

GitHub Pages liefert die statische Seite direkt aus dem Stammverzeichnis von `gh-pages` aus. Die Datei `.nojekyll` deaktiviert die Jekyll-Verarbeitung. Nach den Tests veröffentlicht `git push origin main:gh-pages` den lokal eingecheckten Stand von `main`.

Die Onlineversion verwendet einen eigenen lokalen Speicher im Browser. Der Sehstand aus einer heruntergeladenen HTML-Datei wird nicht automatisch übertragen.

## Lokaler Start

- `npm start` baut die Dateien und startet den Webserver unter [localhost auf Port 5173](http://localhost:5173/). Benötigt werden Node.js ab 18 und Python 3. Es gibt keine zu installierenden Laufzeitpakete.
- `npm run build` erzeugt die statische Website in `dist/`. Die portable Ausgabe `dist/Kassetto.html` enthält Schriften, Modelle, Ersatzansichten für die Modelle, Logos, Banner, Sammelfiguren, Episodendaten und Lizenztexte. Sie ist deshalb fast 60 MB groß.
- Die Episodenvorschauen werden bei Bedarf über das Internet geladen. Auch für die verlinkten Episoden bei AniWorld ist eine Internetverbindung erforderlich.

## Folgen ansehen

Auf dem Banner steht nur ein Knopf: die nächste Folge. Alles andere wartet hinter den **drei Punkten** oben rechts: Stand eintragen, Statistiken, Lied, Gestaltung, Panorama und Entfernen.

Ein Klick auf Bild oder Titel öffnet die passende AniWorld-Folge in einem neuen Tab. Die **Lupe** neben den Reitern öffnet das Suchfeld, die Wahl der Staffel und die Einstellung für Filler, das Kreuz schließt alles wieder. Eine Zahl springt zur Folge im durchgehenden Verzeichnis und hebt sie hervor. Die Nachbarfolgen bleiben sichtbar, auch wenn du die Suche danach schließt. Text filtert nach deutschen und englischen Titeln. Zum Beispiel führt [One Piece 200](https://aniworld.to/anime/one-piece/staffel-7/episode-5) zu Staffel 7, Episode 5. Die Staffelwahl grenzt die Liste ein, die Suche umfasst wieder alle Staffeln.

Der Haken pro Folge ändert den Sehstand. Gesehene Folgen haben ein scharfes Vorschaubild, ungesehene bleiben unscharf. Die Titel sind immer lesbar. Wenn keine Bildquelle lädt, erscheint ein Filmsymbol. Für die Folgenvorschauen werden keine selbst erstellten Illustrationen verwendet.

Die erste Folge ohne Haken ist die nächste Folge. Das 3D-Objekt zeigt ihre Nummer bei Mausberührung oder Tastaturfokus. Klick oder Enter springt zu dieser Folge in der Liste. Auf Touchscreens zeigt das erste Tippen die Nummer, das zweite springt zur Folge. Escape schließt das Objekt. Ohne WebGL 2 gibt es eine statische Ansicht mit derselben Funktion.

Bist du schon weiter? Ein Tipp auf den Fortschritt im Banner oder **Stand eintragen** hinter den drei Punkten hakt alles bis zu einer Nummer ab. Du musst dafür nichts bewerten. Spätere Haken werden dabei entfernt, mit „Rückgängig“ kommt der alte Stand zurück. Das gilt für Anime und Manga. Verlauf, Sprache, Sehstände, Bewertungen, gewählte Highlights und Gestaltung bleiben lokal im Browser. Webserver und lokale Datei haben getrennte Speicherbereiche. Kein Videoplayer.

## Manga-Regal

Ein Klick auf ein Buch öffnet es wie in einer Leihbücherei: Es legt sich auf den Tisch, der Deckel klappt auf, und ein Nummernstempel dreht seine Rädchen auf das nächste Kapitel und drückt es mit dem heutigen Datum auf die Leihkarte. Dann blättern zwei Seiten um, das Buch kommt dir entgegen, und das Banner faltet sich auf wie die Farbseiten eines Magazins.

Auf dem Banner geht es weiter wie in einem Aufklappbuch: Der Titel stellt sich auf, daneben steht das 3D-Objekt zuerst als gedruckte Papierfigur in Schwarz-Weiß. Von unten steigt die Farbe hinein, es bekommt Tiefe und dreht sich einmal aus der Seite heraus. Dazu rollt die Spule bis zu deinem Kapitel, die Zahlen zählen mit, und der Knopf klappt auf. Beim Schließen legt sich alles wieder flach hin.

Buch und Stempel stehen im selben Raum vor demselben Auge. Der Stempel ist ein 3D-Modell wie die Objekte in den Bannern, wirft seinen Schatten auf das Papier und nimmt die Farben deines Designs an. Die Menüleiste bleibt immer frei, und nichts bewegt sich, solange etwas anderes noch an derselben Stelle unterwegs ist. Ein Tipp irgendwohin überspringt den Rest. Beim Zurückgehen wird das Buch als „Zurück“ gestempelt und ins Regal gestellt. Ohne WebGL 2 öffnet es sich ohne Stempel. Japanische Bücher öffnen sich nach rechts, koreanische nach links. Im Zahnrad lässt sich der Stempel unter „Rekorder & Stempel“ ausschalten.

- Auf der Rückseite des Buchs steckt die **Leihkarte** mit deinen letzten Einträgen. Sie füllt sich von selbst, wenn du Kapitel abhakst.
- Kapitel haben keine Vorschaubilder. Jedes ist eine kleine Comicseite: schwarz-weiß, solange es auf dich wartet, und bunt mit Datumsstempel, sobald du es gelesen hast.
- Ein Klick auf ein Kapitel öffnet es bei MangaKatana in einem neuen Tab. Hier liegen nur Nummern, Titel und Links, keine Seiten aus den Manga.
- **Neue Kapitel** kommen von selbst dazu, siehe [Neue Folgen und Kapitel](#neue-folgen-und-kapitel). Wer schneller ist: Am Ende der Liste steht ein Plus mit der nächsten Nummer. Ein Tipp hängt das Kapitel an. Auch „Stand eintragen“ mit einer höheren Nummer verlängert die Liste. Andere Geräte übernehmen das beim Abgleichen.
- **Bände:** Über den Kapiteln steht eine Reihe mit den gedruckten Bänden. Unter jedem steht, welche Kapitel darin sind. Ein Tipp zeigt nur diese Kapitel, ein zweiter wieder alle. „Alle“ breitet die ganze Reihe aus. Aus dem Band, in dem du gerade bist, hängt ein Lesebändchen, gelesene Bände haben einen Haken. Weiß noch niemand, welche Kapitel in einem Band sind, steht „Kapitel offen“ darunter. In der Liste hat jeder andere Band eine eigene Überschrift mit deinem Stand. Was nach dem letzten Band kam, liegt am Ende der Reihe als lose Seiten. Ganz zum Schluss steht der **nächste Band** als Umriss mit seinem Erscheinungstag. An diesem Tag wird daraus von selbst ein Buch.
- Die **Cover der Bände** sind die echten. Sie kommen direkt von [Google Books](https://books.google.com) und liegen nicht in diesem Projekt. Bei neuen Manga und neuen Bänden kommen sie [von selbst dazu](#neue-folgen-und-kapitel). Ohne Internet, und wenn es kein Cover gibt wie bei Pick Me Up, trägt ein Band einen eigenen Entwurf.
- Zwischenkapitel wie 58.5 stehen an ihrer Stelle und zählen mit. Deshalb ist die Gesamtzahl höher als die letzte Kapitelnummer.
- Blue Lock hat Arcs zum Bewerten. Für Pick Me Up und Overgeared gibt es keine verlässliche Liste, dort sind es **Etappen** mit je 40 Kapiteln.
- **Liefertag:** Auf der Rückseite steckt neben der Leihkarte ein Kalenderblatt mit dem Tag, an dem das nächste Kapitel voraussichtlich kommt. Kassetto rechnet ihn aus den letzten Erscheinungstagen aus. Bei einer Pause kann er falsch sein. Bis zu drei Tage danach steht dort „überfällig“, dann der nächste mögliche Tag. Nach etwa fünf Wochen ohne neues Kapitel steht dort „Pause“.
- Bewertungen, Sticker, Suche, Verlauf, Statistik, Gestaltung und Abgleich funktionieren wie bei den Serien. Statt des Marathons gibt es die [Lesenacht](#lesenacht).

## Suche

Die Lupe oben findet Serien, Manga, Arcs, Filme und alle Folgen und Kapitel. Deutsche und englische Titel gelten beide. Groß- und Kleinschreibung, Akzente und Satzzeichen sind egal.

- `die heimkehr` findet die Folge mit diesem Titel, ein Klick springt genau dorthin.
- `312` zeigt Folge 312 jeder Serie, `one piece 312` oder `op 312` nur die von One Piece.
- `naruto kakashi` sucht „Kakashi“ nur bei Naruto.
- `blue lock 58.5` findet das Zwischenkapitel.

Mit den Pfeiltasten wählst du einen Treffer aus, Enter öffnet ihn.

## Als App installieren

Kassetto ist eine installierbare Web-App. In Chrome und Edge steht „Als App installieren“ im Zahnrad oben rechts. Auf iPhone und iPad geht es in Safari über Teilen und „Zum Home-Bildschirm“. Dort hat die App einen eigenen Speicher und muss einmal im Zahnrad unter „Geräte abgleichen“ verbunden werden.

`sw.js` hält eine Kopie der Seite auf dem Gerät. Kassetto öffnet sich dadurch sofort und auch ohne Internet. Eine neue Fassung wird im Hintergrund geladen, danach erscheint „Eine neue Version ist da“ mit dem Knopf „Neu laden“. Folgenbilder, Bandcover, AniWorld und MangaKatana brauchen Internet.

**Wichtig nach jeder Änderung:** `npm run build` ausführen und auch `sw.js` einchecken. Der Build trägt dort von jeder Datei einen Fingerabdruck ein. Nur so merken die Geräte, dass es etwas Neues gibt. `npm test` meldet sich, wenn das vergessen wurde.

## Marathon

Hakst du mindestens fünf Folgen am Stück ab, erkennt Kassetto einen **Marathon**. Im Banner der Serie leuchtet dann „● MARATHON“ mit der Anzahl der Folgen. 45 Minuten nach dem letzten Haken ist er vorbei, und der Videorekorder druckt einen Kassenbon mit Folgen, geschätzter Laufzeit, Bewertungen und Fortschritt. War die Seite da schon zu, kommt der Bon beim nächsten Öffnen. Ein Tipp auf den Bon zeigt ihn ganz, ein Tipp daneben räumt ihn weg.

Unter „Verlauf“ liegen alle Bons zum Wiederansehen. Dort lassen sie sich auch wegwerfen. Solange es noch keinen gibt, liegt dort ein leerer Zettel mit dem Ziel. Ein Tipp darauf druckt ein Muster.

- Gezählt werden nur Folgen, die du einzeln abhakst. Sammelmarkierungen, geladene Dateien und Haken von anderen Geräten zählen nicht. Ein Marathon gilt deshalb immer für das Gerät, auf dem du abhakst.
- Schnell hintereinander nachgetragene Folgen sind kein Marathon. Eine Folge zählt, wenn seit dem letzten Haken mindestens ein Drittel ihrer Laufzeit vergangen ist. Übersprungene Vorspänne und schnellere Wiedergabe sind also kein Problem. Übrige Zeit zählt für die nächste Folge mit.
- Ein Bon ändert sich nicht mehr. Bewertungen, die du später abgibst, stehen nicht darauf. Filme zählen nicht mit.

## Lesenacht

Liest du mindestens **zehn Kapitel am Stück** und hakst jedes einzeln ab, ist das eine Lesenacht. Im Banner des Manga hängt dann ein Lesebändchen mit der Anzahl der Kapitel. 45 Minuten nach dem letzten Haken legt die Leihbücherei ihren Zettel auf den Tisch: Jedes Kapitel hat einen Stempel mit seiner Uhrzeit, und der Zahlenstempel druckt auf, wie viele es waren.

- Oben steht eine Stadt aus Büchern. Für jedes gelesene Kapitel brennt ein Licht, und der Mond sieht so aus wie in dieser Nacht.
- Die Zettel liegen mit den Kassenbons unter „Verlauf“. Dort lassen sie sich ansehen und wegwerfen. Solange es noch keinen gibt, liegt dort ein leerer Zettel, und ein Tipp darauf stempelt ein Muster.
- Es gelten die gleichen Regeln wie beim Marathon: „Stand eintragen“, Importe und der Abgleich lösen nichts aus, und schnell nachgetragene Kapitel zählen nicht mit. Folgen und Kapitel werden getrennt gezählt.

## Anschlusskarte

Hakst du die letzte Folge eines Anime ab, schiebt der Videorekorder eine Fahrkarte heraus. Darauf steht, wo die Geschichte im Manga weitergeht:

| Anime | Karte |
| --- | --- |
| One Piece | nach Folge 1180 weiter ab Kapitel 1151 |
| Hajime no Ippo | nach Folge 126 weiter ab Kapitel 558 |
| Naruto Shippuden | nur Kapitel 700 fehlt noch, der Epilog |
| Shangri-La Frontier | Weiter ab Kapitel 127 |
| Ao Ashi | Weiter ab Kapitel 170, Seite 10 |
| The Eminence in Shadow | Weiter ab Kapitel 46 |
| Bleach, Monster, Fullmetal Alchemist: Brotherhood | Endstation, der ganze Manga ist erzählt |

- Auf der Linie ist jeder Arc ein Halt. Hinter dem Ring wird sie schwarz-weiß wie ein Manga.
- Im Banner bleibt danach ein Knopf mit einer Fahrkarte. Er holt die Karte jederzeit wieder heraus, auch wenn du deinen Stand auf einmal eingetragen hast.
- Die Nummern gelten nur für die Folge, nach der sie geprüft wurden. Kommen neue Folgen dazu, gibt es keine Karte, bis jemand die neue Nummer in `data/guides.json` einträgt. Woher sie stammen, steht in [data/SOURCES.md](data/SOURCES.md#anschluss-im-manga).

## Banner mit Tiefe

Die Figur steht vor ihrem Hintergrund, als wäre sie ausgeschnitten. Wischst du über das Banner, scrollst du oder bewegst du die Maus darüber, verschieben sich beide ein wenig gegeneinander und kommen ruhig wieder zurück. Das gibt es bei allen 45 Bannern der zwölf Serien. Öffnet sich ein Manga, stehen die Figuren aus der Seite auf.

Die Ebenen sind Bilder in `depth/`. Es werden immer nur die des Banners geladen, das du gerade siehst. Bis sie da sind, ohne Internet und bei reduzierter Bewegung bleibt das ganze Bild stehen. Wie ein neues Banner Tiefe bekommt, steht in [artwork/tiefe.md](artwork/tiefe.md).

## Landkarten

Zu jeder Serie und jedem Manga gibt es eine gezeichnete Landkarte. Sie liegt zusammengefaltet auf der Serienseite unter „Arcs“. Ein Tipp faltet sie auf. Liegt das Papier flach, stehen die Orte auf wie in einem Pop-up-Buch. Jede Karte ist anders gebaut: One Piece ist eine Seekarte, Naruto eine Bildrolle, Blue Lock ein Turnierbaum, Pick Me Up ein Turm und Overgeared ein Bergwerk.

- **Jeder Arc ist ein Ort.** Was du noch nicht kennst, ist weißes Papier. Farbe bekommt ein Ort erst, wenn du dort warst. Während du dort bist, ist er halb gedruckt.
- Die **Filmspule** steht an deinem Ort. Bist du seit dem letzten Mal weitergekommen, läuft sie beim Öffnen den Weg entlang, und die neuen Orte bekommen vor deinen Augen Farbe.
- Ein Tipp auf einen Ort zeigt seine Folgen, deine Bewertung und den Sprung zu den Folgen. Mit zwei Fingern, dem Mausrad oder + und − wird die Karte größer, der runde Knopf führt zurück zu deinem Ort.
- Filler-Arcs sind kleine Orte abseits des Wegs. Sie bekommen Farbe, stehen aber nicht auf.
- Die Reihenfolge stimmt, die Lage ist erfunden. Es sind eigene Zeichnungen und keine Kopien offizieller Karten.
- Ein Tipp während der Bewegung beendet sie. Bei reduzierter Bewegung steht alles sofort.

Die Karten werden im Browser gezeichnet, es gibt keine Bilddateien. Wie eine Karte aufgebaut ist und wie man sie neu zeichnet, steht in `maps/AGENTS.md`.

## Rückspulen

Ab dem 27. Dezember kannst du dein Jahr **zurückspulen**. Dann schiebt sich oben ein Zettel herein, und „Abspielen“ öffnet den Rückblick im ganzen Fenster: deine Stunden, deine Serien, die beste Folge, eine Ratefrage, welcher Zuschauertyp du bist und [das Lied deines Jahres](#das-lied-deines-jahres). Auf der letzten Seite wartet ein Andenken. „Ins Regal stellen“ legt es unter „Verlauf“ ab, und von dort lässt sich jedes Jahr wieder abspielen.

Es gibt **15 Ausgaben**. Jedes Jahr kommt von selbst die nächste, dafür muss nichts umgebaut werden:

| Jahr | Ausgabe | Jahr | Ausgabe | Jahr | Ausgabe |
| ---: | --- | ---: | --- | ---: | --- |
| 2026 | Videokassette | 2031 | Schallplatte | 2036 | Mangaheft |
| 2027 | Mixtape | 2032 | Videotext | 2037 | Fahrstuhl |
| 2028 | Filmrolle | 2033 | Pixelspiel | 2038 | Kapselautomat |
| 2029 | Abreißkalender | 2034 | Sternenhimmel | 2039 | Papiertheater |
| 2030 | Fallblatt | 2035 | Extrablatt | 2040 | Feuerwerk |

2041 geht es wieder mit der Videokassette los, natürlich mit den neuen Zahlen.

- Du blätterst mit den Pfeiltasten, dem Mausrad, einem Wisch oder der Leiste unten. Esc oder das Kreuz schließt den Rückblick.
- **Andere Ausgabe** auf der letzten Seite zeigt alle 15. Stellst du eine davon ins Regal, gehört sie ab dann zu diesem Jahr. Das merkt sich nur das Gerät, auf dem du es tust.
- Der Zettel kommt bis Ende Januar an höchstens drei Tagen. Hast du ihn geöffnet oder weggeräumt, bleibt er weg. Unter „Verlauf“ liegt das Jahr trotzdem bereit, sobald mindestens zehn Haken darin sind.
- Im ersten Jahr zählt alles mit, was du beim Start schon eingetragen hast. Danach zählt eine Serie nicht zum Jahr, wenn du mehr als 60 Folgen auf einmal abhakst: Die hast du ja früher gesehen.
- Seiten zu Monaten, Wochentagen und Uhrzeiten erscheinen erst, wenn du in mindestens drei Monaten einzeln abgehakt hast. Bis dahin stehen andere Seiten an ihrer Stelle.
- **Neue Anime** sind automatisch dabei, auch die, die du selbst über einen AniWorld-Link hinzufügst. Weil diese keine Folgentitel haben, steht bei der besten Folge der Name der Serie. Ihr Bild sucht die Seite wie in der Folgenliste bei AniList.
- Alle Zahlen rechnet dein Browser aus deinen Haken und Bewertungen. Sie werden nirgendwohin geschickt. Nur das Bild deiner besten Folge kommt von denselben Servern wie in der Folgenliste, dort aber in der größten Fassung.
- Der Rückblick lädt erst, wenn du ihn öffnest. Danach funktioniert er auch ohne Internet. Bei reduzierter Bewegung steht alles still, und nichts fehlt.

### Das Lied deines Jahres

Vor der letzten Seite spielt jede Ausgabe **dein Jahr als Lied**. Bis zu fünf Titel kommen nacheinander dran, jeder mit seiner eigenen Band und der Strophe, die dir am besten gefallen hat. Deine Nummer eins spielt das Finale. Ein ganzes Lied dauert etwa eineinhalb Minuten.

- **Jede Folge aus diesem Jahr kann ein Ton sein:** je besser deine Bewertung, desto höher. Oben steht, welche Folge gerade klingt. Ab 9,0 leuchtet sie auf, und ihr Titel wird eingeblendet.
- **Das Band gehört zur Ausgabe.** Es läuft aus der Kassette, als Rille über die Schallplatte, als Pixelspur durch ein Bonuslevel oder als Fließband voller Kapseln. Am Anfang des Bandes stehen die Gegenstände deiner Serien, und wer gerade spielt, tritt nach vorn.
- „Abspielen“ startet das Lied und stellt den Ton an. Die Leertaste oder der runde Knopf hält es an. Zieh am Band, um mit der Hand zu spulen, oder tipp unten in der Leiste auf einen Titel.
- **„Mitspielen“** gibt es hier auch, mit denselben Regeln wie [bei der Tonspur](#mitspielen). Solange eine Runde läuft, blättert der Rückblick nicht weiter.
- Beim Weiterblättern hört das Lied auf. Der Lautsprecher in der Leiste stellt es ebenfalls still.
- Neue Anime, eigene Serien und Manga spielen von selbst mit. In einem Jahr mit nur einem Titel ist es ein kurzes Lied.
- Die Instrumente lädt die Seite erst, wenn du dort ankommst. Danach spielt das Lied auch ohne Internet.

### Weitere Ausgabe ergänzen

1. `rewind/<id>.js` anlegen. Darin steht eine Liste von Seiten, jede mit `id`, `name`, `html` und bei Bedarf `start` für die Bewegung. Zahlen, Sätze, Bilder und Geräusche liefert der Baukasten `rewind/kit.js`. Am besten eine vorhandene Ausgabe als Vorlage nehmen.
2. `rewind/<id>.css` mit dem Aussehen anlegen. Die Regeln gelten nur im Fenster des Rückblicks, sie können die übrige Seite nicht verändern.
3. Für die Seite mit dem Lied das Band zeichnen: `kit.tape({ … })` bekommt den Namen der Seite, die Farben und kleine Funktionen für alles, was darauf liegt. `rewind/road.js` kümmert sich um die Perspektive und erklärt vor `plain`, was man zeichnen kann.
4. In `rewind/souvenirs.js` das Andenken unter der gleichen ID zeichnen.
5. Die ID mit ihrem Namen in `rewind/editions.js` am Ende anhängen. Der Platz in der Liste bestimmt das Jahr.
6. Mit `npm run build` und `npm test` prüfen. Die Tests schreiben jede Ausgabe mit vielen, wenigen und ganz ohne Zeiten in beiden Sprachen, lassen ihr Band in sieben Fenstergrößen laufen und melden sich, wenn etwas fehlt.

## Tonspur

Aus dem, was du geschaut hast, wird **Musik**. Hinter den drei Punkten jeder Serie steht **Lied**, sobald du den ersten Haken gesetzt hast. Ein Tipp darauf öffnet das Lied der Serie im ganzen Fenster, bei One Piece zum Beispiel das „Seemannslied“: Das Banner hängt am Horizont, und auf einem Tonband kommen dir die Töne entgegen.

- **Jede Folge ist ein Ton.** Je besser deine Bewertung, desto höher klingt er. Ab 9,0 leuchtet er golden, und ihr Titel wird eingeblendet. Filler klingen leiser. Beim Manga ist jedes Kapitel ein Ton.
- **Jeder Arc ist eine Strophe.** Bei deinen liebsten Arcs spielt die ganze Band, bei den anderen nur ein Teil davon.
- **Das Lied hört auf, wo du gerade bist,** und zwar mitten im Satz. Erst die nächste Folge bringt den nächsten Ton. Am Ende kannst du ausprobieren, wie er mit einer 5, einer 8 oder einer 10 klingen würde. Dabei wird nichts eingetragen.
- Unten siehst du das ganze Lied als Leiste, ein Block für jeden Arc. Die Punkte dahinter sind der Teil, der noch leer ist. Ein Tipp springt zu einem Arc.
- Zieh am Band, dann spulst du mit der Hand. Am PC geht das auch mit dem Mausrad. Die Leertaste hält an, die Pfeiltasten springen von Arc zu Arc, Esc schließt das Fenster.
- Sind seit dem letzten Hören Folgen dazugekommen, kannst du nur die neuen Töne hören. Das merkt sich nur das Gerät, auf dem du zugehört hast.
- **Neue Anime** bekommen automatisch ein Lied. Welche Melodie, welche Tonart und welches Instrument, bestimmt der Name der Serie. So bleibt es immer dasselbe.
- Das Lied entsteht in deinem Browser aus deinen Haken und Bewertungen. Nichts davon wird verschickt. Die Instrumente lädt die Seite erst, wenn du ein Lied öffnest, für jede Serie etwa ein halbes Megabyte. Danach spielt es auch ohne Internet.

| Serie | Lied | Klang |
| --- | --- | --- |
| One Piece | Seemannslied | Pfiff, Akkordeon, Ukulele und eine singende Mannschaft |
| Naruto Shippuden | Blätterwind | Bambusflöte, Koto und Festtrommeln |
| Bleach | Klingentanz | Zwei Gitarren und klatschende Hände |
| Hajime no Ippo | Noch eine Runde | Springseil, Marimba, Trompete und Ringglocke |
| Monster | Spieluhr | Eine Spieluhr, die langsam abläuft |
| Fullmetal Alchemist: Brotherhood | Uhrwerk | Harfe, Celesta, Chor und eine tickende Taschenuhr |
| Blue Lock | Flutlicht | Elektronische Musik und ein Stadion bei Nacht |
| Pick Me Up, Infinite Gacha | Highscore | Der Klang einer alten Spielkonsole |
| Overgeared | Schmiedelied | Laute, Flöte und ein Hammer auf dem Amboss |
| Alle anderen | Abendrunde | Ein ruhiger Abend mit Kalimba oder Vibrafon |

Alle Melodien sind neu erfunden, keine stammt aus einem Anime.

### Mitspielen

Der Knopf **„Mitspielen“** macht aus jedem Lied ein Spiel. Das Band bekommt vier Spuren, und auf ihnen kommen dir die Töne der Melodie entgegen. Liegt einer in seinem Rahmen, drückst du die passende Taste: **D, F, J und K** oder die vier Pfeiltasten. Auf dem iPad tippst du auf die Spur, auch mit zwei Fingern zugleich.

- **Solange du triffst, spielt die Melodie.** Verpasst du einen Ton, verstummt sie, und das Bild wird unruhig wie eine abgenutzte Kassette. Der nächste Treffer holt sie zurück. Die Band spielt immer weiter.
- **Drei Stufen:** Leicht nimmt nur die wichtigsten Töne. Mittel nimmt fast alle, aber nie mehr, als man gut schafft. Schwer ist die ganze Melodie auf einem schnelleren Band, und bei den Höhepunkten brauchst du beide Hände.
- Lange Töne hältst du gedrückt. Goldene Töne sind deine Lieblingsfolgen und zählen doppelt. Nach zehn Treffern am Stück ist jeder weitere doppelt so viel wert, nach dreißig viermal so viel.
- Am Ende gibt es bis zu fünf Sterne. Dein bestes Ergebnis merkt sich das Gerät, auf dem du gespielt hast.
- Tippst du vorher unten in der Leiste auf einen Arc, beginnt die Runde dort. Als Rekord zählt nur das ganze Lied.
- Drückst du immer ein wenig zu früh oder zu spät, gewöhnt sich das Spiel daran. Das gleicht auch Kopfhörer aus, die etwas hinterherhinken.
- Esc oder der Knopf oben rechts macht eine Pause. Danach geht es ein kleines Stück früher weiter.
- **Jeder neue Anime** hat sofort sein Spiel. Geht die Melodie nach oben, liegt der nächste Ton weiter rechts, geht sie nach unten, weiter links.

### Eigenes Lied für eine weitere Serie ergänzen

1. In `soundtrack/styles.js` einen Stil unter der ID der Serie anlegen: Tempo, Tonart, die Melodie in drei Teilen und was die Band dazu spielt. Am besten einen vorhandenen als Vorlage nehmen.
2. Bei `kit` die Instrumente eines vorhandenen Stils eintragen. In `soundtrack/` liegen sie als eine Tondatei mit einer Tabelle, die sagt, wo welcher Ton steht. `soundtrack/mix.js` regelt, wie laut jedes ist.
3. Den Namen des Liedes auf Deutsch und Englisch in `song.js` eintragen.
4. Für jedes Banner der Serie in `soundtrack/looks.js` festlegen, wo der Horizont liegt und welche Farben die Töne haben.
5. Mit `npm run build` und `npm test` prüfen. Die Tests schreiben jedes Lied mit wenigen und vielen Folgen und melden sich, wenn ein Instrument, ein Name oder ein Banner fehlt.

## Neue Folgen und Kapitel

Ist seit deinem letzten Besuch etwas erschienen, schiebt sich oben der Zettel **„Neu erschienen“** herein. „Ansehen“ springt direkt zur neuen Folge oder zum neuen Kapitel. Jede Veröffentlichung wird auf jedem Gerät nur einmal gemeldet. Was du schon auf einem anderen Gerät abgehakt hast, steht nicht darauf. Der Zettel verschwindet nach 14 Sekunden, mit dem Kreuz oder mit einem Wisch nach oben.

**Folgen:** Beim Öffnen fragt Kassetto höchstens alle sechs Stunden bei Animation Digital Network nach neuen Folgen von One Piece. Titel und Bild sind dabei. Der englische Titel fehlt, dann steht dort der deutsche. Die Folgen werden der neuesten Staffel und dem offenen Arc zugeordnet. Beginnt bei AniWorld eine neue Staffel oder in der Geschichte ein neuer Arc, muss das in `data/aniworld.json` und `data/guides.json` eingetragen werden.

**Kapitel:** MangaKatana lässt sich nicht direkt aus einer anderen Webseite abfragen. Deshalb sieht ein kleiner Helfer auf GitHub mehrmals am Tag dort nach (`robot/chapters.js`, gestartet von `.github/workflows/chapters.yml`). Eingeplant ist er alle drei Stunden. GitHub lässt einige dieser Termine aus, in den ersten Tagen lagen meist sechs bis sieben Stunden dazwischen. Er notiert nur Nummer, Titel und Datum in einem eigenen Zweig namens `chapters`. Kassetto liest diese Liste beim Öffnen, höchstens alle 15 Minuten. Dein Stand wird dabei nirgendwohin geschickt, und die Seite selbst muss nicht neu veröffentlicht werden.

- Der Helfer kennt jeden Manga aus `data/manga.json`. Ein neuer Manga braucht hier keinen weiteren Eintrag.
- Die Liste wächst nur am Ende, damit kein Haken verrutscht. Ein Zwischenkapitel, das erst nach dem nächsten Kapitel hochgeladen wird, fehlt deshalb.
- Auch das Widget für iPhone und iPad liest diese Liste. Adresse und Aufbau der `chapters.json` sollen deshalb so bleiben.
- Nachsehen, ob er arbeitet: im Repository unter **Actions** → **New chapters**. Mit **Run workflow** sieht er sofort nach. Erreicht er MangaKatana drei Tage lang nicht, schickt GitHub eine E-Mail.

**Bände und Cover:** Derselbe Helfer sucht auch die gedruckten Bände (`robot/volumes.js`), für jeden Manga etwa alle zwei Tage. Eintragen muss man dafür nichts.

1. Welche Bände gibt es, und welche Kapitel sind darin? Das steht meistens in einer Tabelle bei [Wikipedia](https://en.wikipedia.org). Fehlt sie, nimmt er die Seite der Serie beim Verlag [Yen Press](https://yenpress.com), der viele Serien aus Korea druckt. Kapitel stehen dort keine.
2. Beide nennen zu jedem Band die ISBN und den Tag, an dem er erscheint. Mit der ISBN findet er das Buch bei [Google Books](https://books.google.com) und notiert dessen Kennung. Das Bild selbst lädt erst dein Browser.

- Er rät nie. Ein Band muss genau dort weitergehen, wo der letzte aufhört. Sonst bleiben seine Kapitel offen.
- Was in `data/manga.json` steht, wurde von Hand geprüft und geht vor.
- Von den Bänden, die noch nicht erschienen sind, notiert er nur den nächsten mit seinem Tag. Verschiebt der Verlag ihn, ändert sich auch der Tag auf der Seite. Hat ein Buch noch kein Cover, fragt er nach sechs Tagen wieder.
- Nicht jeder Manga ist an einem dieser Orte zu finden, und zu Büchern, die es nur auf Koreanisch gibt, hat Google fast nie ein Cover. Dann zeichnet Kassetto eigene Cover, oder die Reihe der Bände fehlt.
- Klappt die Suche einmal nicht, kommen die neuen Kapitel trotzdem an.

## Regal und Animationen

- Auf dem Anime-Regal bewegt sich nach einer kurzen Pause jeweils eine sichtbare **Kassettenhülle**. Zum Beispiel schaukelt der Strohhut auf den Wellen. Maus und Tastatur können eine Hülle vorziehen. Auf der Rückseite drehen sich die Spulen passend zur Bandmenge. Dein Sehstand bleibt dabei gleich. Bei reduzierter Bewegung bleiben die Bilder still.
- Beide Regale stehen Rücken an Rücken wie ein **Drehregal**. Wechselst du zwischen „Anime“ und „Manga“, dreht sich jedes Fach langsam um, und hinter der Kassette steht ein Buch. Ein Tipper beendet die Drehung, bei reduzierter Bewegung entfällt sie. Das macht `rack.js`.
- Haken lassen sich fünf Sekunden lang rückgängig machen.
- Der **Verlauf** zeigt 18 Wochen und die Tage in Folge. Viele auf einmal gesetzte Haken zählen dabei nicht.
- Geräusche lassen sich im Zahnrad pro Gerät ausschalten. `sound.js` erzeugt sie im Browser, es gibt keine Tondateien.
- Jede Serie hat beim Einlegen ihren eigenen kurzen Klang. Alle sind neu erfunden, keine Melodie stammt aus einem Anime.
- Im Zahnrad legt „Rekorder & Stempel“ fest, ob die Kassette in ein Gerät gleitet oder sich nur dreht und nach hinten verschwindet. Bei den Büchern schaltet derselbe Schalter den Stempel.
- Jeder abgeschlossene Arc klebt einen **Sammelsticker** auf die Rückseite der Hülle. `stickers.js` zeichnet sie, die Motive stehen in `data/stickers.json`. Neue Arcs brauchen dort einen Eintrag, ein Test prüft das.
- In den Rekorder fährt nur die schwarze Kassette. Sie gleitet aus ihrer Hülle, legt sich vor den Schlitz und zeigt dabei ihr Etikett und die Spulen mit deinem Fortschritt. `cassette.js` zeichnet sie.
- Beim Auswerfen geht zuerst das Bild aus. Der Rekorder gibt die Kassette auf der leeren Seite aus und verschwindet. Die Kassette gleitet zurück in ihre Hülle, dann erscheint das Regal. Nichts liegt über anderen Kassetten.
- `recorder.js` zeichnet den Videorekorder. Seine Anzeige nennt beim Einlegen die nächste Folge.
- `motion.js` enthält Einlegen, Auswerfen und Ziehen der Kassetten, `reading.js` das Öffnen und Zurückgeben der Bücher, `popup.js` das Aufstellen auf dem Banner. Ein Tipper überspringt die Animation, bei den Büchern auch ihre restlichen Töne. Ein Knopf, der noch nicht zu sehen war, reagiert darauf nicht. Bei reduzierter Bewegung entfällt sie.

## Designs

Hell, Dunkel, Glut, Röhre, Mitternacht und Neon. Jedes Design ist ein kurzer Block mit seinen Farben ganz oben in `style.css`, alles Weitere mischt die Seite daraus. Auch Gehäuse, Tasten und Anzeige des Videorekorders passen sich an.

- **Eigenes Design:** Der bunte Punkt mit dem Plus im Zahnrad öffnet den Mischer für zwei Farben. Er zeigt sofort, wie gut alles lesbar ist, und warnt unter 6,0. „Lesbar machen“ schiebt die Farben so weit auseinander, dass es wieder passt.
- **Farbe der Kassette:** Eine Serienseite nimmt die Farben ihrer Hülle an. Das lässt sich im Zahnrad ausschalten. `colors.js` rechnet die Farben so um, dass sie lesbar bleiben.

Ein weiteres Design braucht drei Einträge:

1. In `style.css` einen Block `[data-theme=name]` mit den Farben.
2. In `index.html` einen Punkt `<button data-theme="name"></button>` neben den anderen.
3. In `theme.js` den angezeigten Namen unter `designs`.

`npm test` prüft, ob nichts davon fehlt und ob sich die Schrift vom Hintergrund gut abhebt (Kontrast mindestens 6).

## Ausweis, Vitrine, Sticker und Easter Eggs

In beiden Regalen steckt unten rechts deine **Mitgliedskarte** in einer kleinen Tasche. Ein Tipp zieht sie heraus: Sie fliegt auf ihre eigene Seite und wird groß. Der Pfeil oben links steckt sie zurück. Ein goldener Punkt an der Karte heißt, dass eine neue Figur in der Vitrine steht.

Die Karte zählt alle Serien zusammen. Ein Tipp oder ein Wisch dreht sie um, darunter trägst du deinen Namen ein. Der Name steht nur in deinem Browser und, falls eingerichtet, in deinem privaten Repository. Er gehört nicht in den Code, denn der ist öffentlich.

- **Standbild-Quiz:** Unter der Karte schaut ein Sofortbild hervor, siehe unten.
- **Vitrine:** Hier stehen kleine Figuren der 3D-Objekte, siehe unten.
- **Besondere Sticker:** 28 Stück, zum Beispiel für 100 Folgen, für 10 Folgen an einem Tag oder für eine Folge an Weihnachten. `badges.js` berechnet sie aus deinen Haken. Der Rand eines leeren Platzes füllt sich, je näher du kommst. Ein Tipp sagt, wofür es den Sticker gibt. Sie werden nicht gespeichert und sind deshalb auf jedem Gerät gleich.
- **Easter Eggs:** 31 Überraschungen sind auf der Seite versteckt. Tippe unten auf ein Ei, dann bekommst du einen Hinweis. Die [Lösungen](docs/easter-eggs.md) stehen in einer eigenen Datei. Bei reduzierter Bewegung entfallen die meisten Effekte, gefunden wird trotzdem alles.

### Standbild-Quiz

„Welche Folge war das?“ steht auf dem Sofortbild unter der Karte. Ein Tipp zieht es heraus, und in einem dunklen Raum wird darauf langsam ein Bild aus einer Folge scharf. Vier Folgen stehen zur Wahl. Danach zeigt „Zur Folge“ die Stelle auf der Seite der Serie, und „Nächstes Bild“ dreht das Foto um.

- Gefragt wird nur nach Folgen, die du abgehakt hast. Keine kommt zweimal, bevor nicht alle dran waren. Das Sofortbild liegt dort, sobald du vier Folgen gesehen hast.
- Die falschen Antworten kommen aus derselben Serie und möglichst aus anderen Arcs. So verrät der Zeichenstil nichts.
- Es gibt keine Punkte und keine Liste, und nichts wird gespeichert.
- Die Bilder sind dieselben wie in der Folgenliste und kommen direkt von ihren Seiten. Dafür braucht das Quiz Internet. Lädt ein Bild nicht, nimmt es ein anderes.

### Vitrine

Jeder Tag, an dem du mindestens eine Folge, einen Film oder ein Kapitel einzeln abhakst, bringt eine neue Figur. Sie steht in der Vitrine, sobald du deinen Ausweis öffnest, und trägt dann ein kleines „Neu“.

- Jede Figur gibt es dreimal: in Farbe, seltener als **Druck in Schwarz-Weiß** und ganz selten in **Gold**. Zusammen sind das 135. Keine kommt doppelt.
- Figuren aus Serien, die du an diesem Tag geschaut oder gelesen hast, kommen dreimal so oft.
- Ein Tipp auf eine Figur holt sie groß hervor, und du kannst sie drehen. Darunter steht, von welchem Tag sie ist und was du da geschaut hast, auf ihrer Rückseite, wie weit du warst.
- Eine Figur ist von Anfang an da, gezählt wird ab dem 25. Dezember 2026. „Stand eintragen“ und andere Sammelmarkierungen bringen keine.

Die Bilder in der Vitrine macht `node artwork/figures.cjs` aus den 3D-Objekten. Ändert sich ein Objekt in `props/`, muss es danach noch einmal laufen, zum Beispiel mit `node artwork/figures.cjs hat` nur für den Strohhut.

## Geräte abgleichen

„Geräte abgleichen“ im Zahnrad oben rechts verbindet den Browser freiwillig mit einem **privaten** GitHub-Repository. Dort liegt die Datei `kassetto.json` mit Sehständen, Bewertungen, Highlights, Gestaltung, gefundenen Easter Eggs, Marathon-Bons, Zetteln der Lesenächte, Figuren aus der Vitrine und dem Namen auf dem Ausweis. Sprache, Design und Geräusche bleiben pro Gerät.

1. Ein leeres privates Repository anlegen, zum Beispiel `kassetto-stand`.
2. Einen Fine-grained Token nur für dieses Repository mit „Contents: Read and write“ erstellen.
3. Repository und Token auf jedem eigenen Gerät einmal eingeben.

Abgeglichen wird beim Öffnen, beim Zurückkehren zur Seite und kurz nach jeder Änderung. Änderungen mehrerer Geräte werden zusammengeführt. Bei einem Konflikt bleibt der Haken erhalten. Der Token liegt unverschlüsselt im Speicher des Browsers und gehört weder in den Code noch in ein Repository. Öffentliche Repositorys lehnt Kassetto ab. Im selben Dialog lässt sich der Stand als Datei sichern und laden.

## Folgen und Arcs bewerten

- Der Stern auf dem Vorschaubild öffnet den Farbregler für Werte von 1 bis 10 in Zehntelschritten. Die Bewertung ändert den Sehstand nicht. Über denselben Stern kann man die Bewertung ändern oder entfernen.
- „Filler“ kennzeichnet reine Filler-Folgen. „Kanon + Filler“ steht für Folgen mit beiden Arten von Inhalt. Hinter der Lupe legst du für jede Serie fest, was mit reinen Fillern passiert. Gemischte Folgen bleiben immer enthalten.
  - „Filler zeigen“ zählt sie normal mit.
  - „Filler überspringen“ nimmt ungesehene Filler aus der nächsten Folge, dem erforderlichen Fortschritt, den Bewertungen und der verbleibenden Laufzeit heraus. In der Liste bleiben sie sichtbar.
  - „Filler ausblenden“ nimmt sie zusätzlich aus der Liste. Über das Suchfeld und die Lupe findest du sie weiterhin.
- **Filler-Arcs** brauchen keine Bewertung. Sie stehen im Reiter „Arcs“ ganz unten unter „Extra (Filler-Arcs)“ und zeigen nur, ob du sie gesehen hast. In Durchschnitt, Rangliste und Arc-Zähler kommen sie nicht vor. Früher vergebene Werte bleiben gespeichert, zählen aber nicht. Einzelne Filler-Folgen kannst du bewerten.
- Nach dem letzten fehlenden Haken öffnet sich die Arc-Bewertung. Endet eine Sammelmarkierung genau am Ende eines Arcs, erscheint nur für diesen Abschnitt die Frage. Unter „Arcs“ lassen sich alle abgeschlossenen Abschnitte der Haupthandlung nachträglich bewerten. Der Punkt am Reiter zeigt, dass noch Bewertungen offen sind.
- Der Wert unter der Kassette ist das arithmetische Mittel aller abgegebenen Bewertungen der Serie. Jede Folge und jeder Arc hat eine Stimme. Fehlende Bewertungen bleiben unberücksichtigt. Wird ein Arc wieder unvollständig, zählt seine Wertung erst bei erneutem Abschluss. Die Farben reichen von Dunkelrot bei 1 bis Dunkelgrün bei 10.
- Die Statistik zeigt getrennte Durchschnittswerte, eine Verteilung mit gerundeten Balken und eine Rangliste. Die bestbewertete Folge und der bestbewertete Arc sind deine Highlights. Ein Tipp auf die Zeile wählt einen anderen bewerteten Eintrag aus, „Automatisch“ nimmt wieder die beste Bewertung.

## Filme und Laufzeiten

Filme und ausgewählte Specials stehen nach der empfohlenen Folge sowie im Reiter „Filme“. Bei Shangri-La Frontier heißt er „Specials“ und enthält nur den Rückblick 14,5. Sie haben eigene Haken und beeinflussen die TV-Nummerierung und Arc-Bewertungen nicht. Eine eindeutige zeitliche Zuordnung ist bei manchen Filmen nicht möglich. Die Einordnung ist in [den Quellen](data/SOURCES.md) erläutert.

Auf jeder Filmkarte steht der **Film-Kompass**: Er sagt, ob der Film eine eigene Geschichte ist oder welchen Arc er nacherzählt, zum Beispiel „Erzählt nach: Alabasta“. Ein Tipp auf „INFO“ klappt die Einzelheiten auf: den Arc mit seinen Folgen, ob der Film sie ersetzt, Auftaktfolgen in der Serie und die beste Stelle zum Schauen. Dabei flackert kurz ein INFO-Schriftzug wie bei einem alten Videorekorder über der Überschrift. Der Text darunter ist sofort lesbar, bei reduzierter Bewegung entfällt der Effekt.

Gesehene und verbleibende Zeit werden aus den Laufzeiten der Episoden und Filme geschätzt. Die Markierungen in Kassetto sind maßgeblich. Automatisches Auslesen der Wiedergabe oder Berücksichtigen übersprungener Vor- und Abspänne findet nicht statt.

## Gestaltung und Katalog

Unter „Gestaltung“ lassen sich Cover, Banner und 3D-Objekt frei kombinieren. Die drei Manga haben je sechs Motive pro Kategorie, die Anime je drei. Alle Kombinationen einer Serie teilen sich denselben Fortschritt. Über die Suche lassen sich entfernte Serien samt Fortschritt und Bewertungen wiederherstellen.

Bestehende persönlich angelegte Serien bleiben erhalten. Über „Quelle bearbeiten“ lassen sich Link und Aufteilung dieser Serien korrigieren. Für ihre Vorschaubilder fragt der Browser den eingegebenen Titel bei AniList ab. Das funktioniert, wenn ein Titel exakt übereinstimmt und der Anbieter nummerierte Bilder liefert. Sehstand und Bewertungen werden dabei nicht übertragen.

### Weitere Serien im Projekt ergänzen

1. In `data/aniworld.json` eine feste ID mit `name`, dem AniWorld-Pfadnamen `slug`, der Folgenzahl je Staffel in `seasons` und der typischen Laufzeit in `minutes` eintragen. Das Feld `kind` wählt ein Motivset. Ohne Angabe gibt es je drei neutrale Cover, Banner und Objekte.
2. In `index.html` den Preload für `data/<id>.json` ergänzen. In dieser Datei die Folgen mit fortlaufender Nummer `n`, deutschem Titel `title`, englischem Titel `en`, optionaler genauer Laufzeit `seconds`, Erstausstrahlung `date` und Vorschauadressen `stills` anlegen. Aus Staffelgrenzen und Nummer ergibt sich der direkte AniWorld-Link. Bei `[25,12]` führt Folge 26 zu Staffel 2, Episode 1.
3. Unter dem gleichen `slug` in `data/guides.json` die recherchierten Bereiche für `filler`, `mixed` und `arcs` eintragen. Für jede Folge gibt es genau einen Arc mit `name` und `episodes`. Auch getrennte Bereiche wie `"45,48-53"` sind möglich. Die erste Folge eines Arcs ist der Speicherschlüssel seiner Wertung. Laufende Arcs erhalten `"ongoing": true`. Bei Bedarf englische Arc-Bezeichnungen über `en` ergänzen. Arcs aus reinen Fillern stehen von selbst unter „Extra“, ein Filler-Arc mit gemischten Folgen braucht `"extra": true`. Unter `films` die passenden Filme mit Staffel-0-Nummer `id`, Anschlusspunkt `after`, `name`, `en`, `year` und `minutes` eintragen. Bei einer anderen Quelle sind `link` und `provider` möglich. Für einen Rückblick gibt es `type: "Special"` mit `story: "recap"`. Die übrigen Werte für `story` sind `original`, `retelling`, `variant`, `canon`, `sequel` oder `prequel`. Bei `retelling` und `variant` nennt `arc` die erste Folge des nacherzählten Arcs. `lead` enthält Auftaktfolgen, `note` und `noteEn` einen kurzen Hinweis. Für die Anschlusskarte nennt `manga` die geprüfte letzte Folge `after`, das Einstiegskapitel `next`, wahlweise die genaue Seite `page` und bei einem beendeten Manga das letzte Kapitel `last`. Ohne verlässliche Zahl bleibt `manga` weg. Quellen in `data/SOURCES.md` dokumentieren.
4. Mit `npm run build` und danach `npm test` prüfen. Beide Ausgaben laden die Katalogeinträge, Markierungen, Bewertungen und Statistiken über denselben Code.

### Weitere Manga im Projekt ergänzen

1. In `data/manga.json` eine feste ID mit `name`, `kind` (gleich der ID), dem MangaKatana-Pfadnamen `slug`, dem Land `origin`, dem Jahr `year`, der Lesezeit pro Kapitel in `minutes` und den Kapiteln in `chapters` eintragen, zum Beispiel `"1-58,58.5,59-71"`. In `titles` stehen die Titel der Kapitel, die einen haben, in `dates` die Erscheinungstage der letzten Kapitel. Daraus entsteht der Liefertag. Ab vier Tagen zeigt ihn das Buch, spätere Tage liefert der Helfer.
2. Die gedruckten Bände und ihre Cover sucht der [Helfer](#neue-folgen-und-kapitel) von selbst, sobald der Manga auf `main` liegt. `node robot/volumes.js "Name" JP` zeigt schon vorher, was er findet, bei einem Manga aus Korea mit `KR`. Findet er nichts, heißt die Seite bei Wikipedia vielleicht anders. Dann kommt ihr genauer Name in das Feld `wiki`. Von Hand geht es auch, siehe [Bände und Cover eintragen](#bände-und-cover-eintragen).
3. Unter dem gleichen `slug` in `data/guides.json` die `arcs` mit `chapters`, `name` und `en` eintragen. Der letzte Arc endet offen wie `"303-"` und erhält `"ongoing": true`. Ohne verlässliche Quelle genügt `"stages": 40` für Etappen mit 40 Kapiteln. In `data/stickers.json` stehen die Motive dazu.
4. In `books/books.js` das Buch anmelden: Leserichtung `bind`, Schriftstreifen `kana` und drei Cover. Seine Farben stehen oben in `books/books.css`. In `style.css` bekommt die ID eine dunkle Farbe `--shade` für den Rand des Banners und einen Platz in den zwei Regeln darunter.
5. Bilder ablegen: drei Cover in `books/`, drei Banner und das Logo in `assets/`. Die Namen der Banner stehen in `banners.js` unter `banners`, daneben sagt `bannerFocus`, welche Höhe des Bildes auf schmalen Bildschirmen sichtbar bleibt. Jedes Banner braucht dazu seine Ebenen in `depth/`, siehe [artwork/tiefe.md](artwork/tiefe.md). `artwork/lettering.py` zeichnet Logo und Schriftstreifen, [das Bildrezept](artwork/manga-bilder.md) beschreibt Cover und Banner.
6. Drei 3D-Objekte bauen: das Modell in `props/library.js`, die Bewegung in `props/motion.js`, den Aufdruck in `props/pages.js` und den Namen in `props/choices.js`. `node artwork/figures.cjs` macht daraus die Figuren für die Vitrine. In `sound.js` bekommt der Manga unter `tunes` seine kleine Melodie.
7. Die ID und die Zahl der Kapitel in `manga.test.js` ergänzen, dann mit `npm run build` und `npm test` prüfen.

**Wichtig:** Neue Kapitel immer nur am Ende anhängen, nie dazwischen. Die Haken gehören zum Platz in der Liste und würden sonst verrutschen. Ein Test wacht darüber. Von Hand ist das kaum noch nötig, der [Helfer](#neue-folgen-und-kapitel) übernimmt es. Wer den Katalog trotzdem verlängert, nimmt genau die Nummern aus der `chapters.json` im Zweig `chapters`.

### Bände und Cover eintragen

Neue Bände findet der [Helfer](#neue-folgen-und-kapitel) von selbst. Von Hand ist nur etwas zu tun, wenn er falsch liegt oder eine andere Quelle mehr weiß. Dafür gibt es in `data/manga.json` das Feld `volumes`:

1. In `edition` das Land der Ausgabe: `JP`, `KR` oder `EN`.
2. In `chapters` die Kapitel jedes Bandes der Reihe nach, zum Beispiel `"1-4,5-13"`. Nur eintragen, was eine verlässliche Quelle nennt. Welche das bisher sind, steht in [data/SOURCES.md](data/SOURCES.md#manga).
3. In `covers` die Kennungen bei Google Books, in derselben Reihenfolge. Such das Buch auf [books.google.com](https://books.google.com) mit seiner ISBN und öffne es. Die Kennung sind die zwölf Zeichen hinter `id=` in der Adresse. Sieh nach, ob dort wirklich das richtige Cover steht. Es dürfen mehr Cover sein als Bände mit bekannten Kapiteln.
4. In `next` der nächste Band mit seinem Tag, zum Beispiel `{"no": 42, "date": "2027-01-15"}`. Kennt der Helfer einen neueren Stand, gilt seiner.

Der Helfer setzt dahinter fort. `npm test` prüft, ob die Bände lückenlos sind und jeder ein Cover hat, wenn es überhaupt welche gibt.

## Gestaltung und Quellen

- Die SVG-Drucke, das Papierkorn, die lokale Typografie und die interaktiven Requisiten orientieren sich am bereitgestellten Skill. Die ersten beiden Serien verwenden generierte Panoramen. Die Quellen und die Entstehung der weiteren Panoramen stehen in [data/SOURCES.md](data/SOURCES.md). Die Bewegungen der 45 3D-Objekte sind frei entworfen.
- Cover, Banner, Schriftzüge und 3D-Objekte der Manga sind eigene Entwürfe mit eigenen Motiven. Die Bilder wurden mit Bildmodellen erzeugt, siehe [Bildrezept](artwork/manga-bilder.md). Nur die Cover der gedruckten Bände sind die echten, sie kommen direkt von Google Books. Namen und Figuren gehören ihren jeweiligen Rechteinhabern.
- Die ersten beiden Serienwortmarken stammen aus [One Piece Cosmos](https://github.com/Punith-KK/One_Piece_Cosmos/blob/HEAD/OnePiece_Website/resources/One-Piece-Logo.svg) und [Projeto Naruto](https://github.com/juliabarone/projeto-naruto/blob/HEAD/Naruto-logo-shippuuden.png). Serien, Figuren, Standbilder und Logos gehören ihren jeweiligen Rechteinhabern. Die Nutzungsrechte für eine öffentliche Veröffentlichung wurden nicht geprüft.
- [Episodenquellen, Vorschaubilder und Staffelgrenzen](data/SOURCES.md). One Piece ist bis Folge 1180 fest eingetragen, spätere Folgen kommen von selbst dazu. Naruto Shippuden umfasst 500 Episoden.
- [Manrope](assets/manrope-license.txt), [Barlow Condensed](assets/barlowcondensed-license.txt), [Lucide](assets/lucide-license.txt). Die Schriftzüge der Manga sind aus Anton, Lilita One, Kanit, Grenze Gotisch, Dela Gothic One und Black Han Sans gezeichnet, alle unter der SIL Open Font License 1.1. Die [Schriften des Rückblicks](rewind/licenses.txt) stehen unter derselben Lizenz.
- Die Instrumente der Tonspur stammen aus den freien Sammlungen MuseScore General und Fluid R3 GM, beide unter der [MIT-Lizenz](soundtrack/licenses.txt). Melodien und Geräusche sind für diese Seite gemacht.

## Welche Datei macht was?

| Datei | Aufgabe |
| --- | --- |
| `app.js` | Verbindet alles: Regale, Serienseite, Verlauf und Einstellungen |
| `manga.js` | Was bei Manga anders ist: Wörter, Kapitel und die Leihkarte |
| `volumes.js` | Die Reihe der gedruckten Bände und ihre Überschriften in der Kapitelliste |
| `ui.js`, `icons.js` | Kleine Helfer für Texte, Dialoge und Meldungen, und die Symbole auf den Knöpfen |
| `theme.js`, `colors.js` | Designs, eigener Mischer und Farbe der Kassette |
| `banners.js`, `depth.js` | Die Banner und ihre Ebenen, die sich beim Wischen und Scrollen verschieben |
| `sleeves.js` | Bewegungen der Hüllen und Spulen im Anime-Regal. Die Bildebenen werden beim ersten Abspielen geladen. |
| `motion.js`, `recorder.js`, `cassette.js` | Bewegungen der Kassetten, der Videorekorder und die Kassette ohne Hülle |
| `rack.js` | Das Drehregal: Beim Wechsel der Regale dreht sich jedes Fach um |
| `idle.js` | Arbeiten, die warten können: Sie laufen in kleinen Stücken, solange du die Seite nicht berührst |
| `reading.js`, `stamp.js`, `space.js` | Öffnen und Zurückgeben der Bücher, der Stempel und der Raum, in dem beide stehen |
| `popup.js` | Das Banner als Aufklappbuch: Titel, 3D-Objekt, Fortschritt und Knöpfe stellen sich auf |
| `sound.js` | Alle Geräusche |
| `search.js` | Die Suche |
| `films.js` | Film-Kompass und Einzelheiten der Filme |
| `marathon.js`, `receipt.js`, `night.js`, `slip.js` | Marathon und Lesenacht erkennen, Kassenbon drucken, Leihzettel stempeln und beide aufheben |
| `onward.js` | Anschlusskarte nach der letzten Folge |
| `tracker.js`, `ratings.js` | Rechnen mit Haken, Zeiten und Bewertungen |
| `card.js`, `badges.js`, `stickers.js` | Ausweis, besondere Sticker und Sammelsticker |
| `pocket.js` | Die Tasche unten rechts in beiden Regalen, aus der die Mitgliedskarte fliegt |
| `quiz.js` | Das Sofortbild unter dem Ausweis und die Regeln des Standbild-Quiz |
| `quiz/` | Der dunkle Raum, in dem das Bild scharf wird |
| `figures.js`, `cabinet.js` | Wann welche Figur kommt, und die Vitrine auf dem Ausweis |
| `cabinet/` | Der Raum, in dem du eine Figur groß ansiehst und drehst. Dazu die 135 Bilder der Figuren |
| `finds.js`, `secrets.js` | Liste der Easter Eggs und was sie tun |
| `lost.js`, `lost/` | Eine Überraschung. Bitte nicht nachlesen, sonst ist sie weg |
| `atlas.js` | Die gefaltete Landkarte über den Arcs und welche Orte du schon kennst |
| `maps/` | Die Landkarten: `index.js` faltet auf, zoomt und stellt die Orte auf, `press.js` druckt, `figures.js` schneidet die Papierfiguren aus, `kit.js`, `motifs.js` und `paper.js` sind Feder und Papier. Dazu eine Zeichnung und ein Plan je Serie |
| `osd.js`, `particles.js` | Alte Bildschirmschrift, Schnee, Regen, Konfetti und Feuerwerk |
| `sync.js` | Geräte abgleichen |
| `episodes.js`, `chapters.js` | Neue Folgen, Kapitel und Bände laufender Serien und Manga |
| `news.js` | Der Zettel „Neu erschienen“ |
| `story.js`, `previously.js`, `data/previously.json` | „Was bisher geschah“ im Serienmenü. Die erste offene Folge begrenzt den Rückblick. Die Texte unter `events` und die Einordnung unter `context` beziehen sich auf die Folge oder gedruckte Kapitelnummer, jeweils auf Deutsch und Englisch. |
| `recap.js` | Rückspulen auf der Seite: der Zettel zum Jahresende und das Regal mit den Andenken |
| `rewind/` | Der Rückblick selbst: `index.js` blättert, `facts.js` rechnet, `words.js` und `kit.js` helfen, dazu 15 Ausgaben mit ihren Schriften. `tape.js` spielt das Lied des Jahres, `road.js` und `ink.js` zeichnen das Band |
| `song.js` | Die Tonspur auf der Seite: der Knopf mit der Note und die Namen der Lieder |
| `soundtrack/` | Die Tonspur selbst: `score.js` macht aus Haken und Bewertungen Noten, `styles.js` und `band.js` spielen sie, `scene.js` zeichnet das Band, `player.js` hält die Zeit. `rules.js`, `voice.js` und `game.js` sind das Mitspielen. `year.js` setzt das Lied des Jahres zusammen. Dazu die Instrumente |
| `purpleos/` | Raum 01: das Zimmer mit dem Computer, sein Desktop PurpleOS und die Programme darauf. Der Lautsprecher rechts unten regelt die Musik, auf dem Handy geht das in den Einstellungen |
| `phase-shift/` | Das Spiel Phase Shift mit seiner [eigenen Seite](https://pxrple01.github.io/Watchweb/phase-shift/). Es braucht nichts aus den anderen Ordnern. `game.js` kennt die Regeln, `levels.js` die Level-Ups und die Stufen der Ult, `talents.js` alle Verbesserungen für Q, die man mit Level 3, 9 und 14 wählt, `foes.js` die Gegner und Bosse, `heroes.js` die sechs Figuren, `ults.js` die zweite Ult jeder Figur, zwischen beiden wählt man mit Level 6, `scales.js` womit ihre Fähigkeiten stärker werden, `stage.js` die große Figur, den Rang und die Pause mit Item-Ring, Kombos und Kassette, `items.js`, `small.js` und `large.js` die Items, `combos.js` ihre Kombos und `shop.js` den Shop. `moons.js` enthält die drei Stufen Neumond, Halbmond und Vollmond: Wie viel Leben und Schaden die Gegner haben, und wie viele gleichzeitig kämpfen. Die nächste geht auf, wenn man auf der vorigen alle Wellen geschafft hat. `tip.js` entscheidet, welche Karte im Shop den Stern bekommt: Jede kämpft dafür ein paar Sekunden lang unsichtbar mit deinen Items gegen Übungspuppen. Wie man ein Item schreibt, steht oben in `craft.js`, `props.js` zeichnet alles, was Items aufs Feld stellen. Einige kleine Items wachsen im Lauf zu etwas, das es nirgends zu kaufen gibt, jeder Boss lässt im Shop danach ein eigenes Item liegen, und ab und zu trägt ein Gegner eins bei sich. Bei verfluchten Items steht der Nachteil im Text hinter `^`, ein passendes zweites Item bricht den Fluch. Einmal im Lauf kann ein Item auf +5 erwachen: `awake.js` kennt die neuen Fähigkeiten, was davon zu einem Item passt, und lässt es neben der Figur mitkämpfen. Im Beutel steht das unter `live`. Nach dem Boss von Welle 30 macht der Schmelzofen (`melt-view.js`) aus zwei Items eins, die zweite Hälfte steckt dann als `mate` im ersten. In den Texten der Items steht jede Zahl, die mit Kernen wächst, als `{25+2}`: erst der Anfangswert, dann wie viel jede Stufe dazu gibt. `map.js` zeichnet die Wege, `ways.js`, `rooms.js` und `twists.js` kennen die Räume und die besonderen Wellen. `unlocks.js` sagt, was man wofür freischaltet, auch die Meisterprüfung jeder Figur, die ihre Ult stärker macht. `profile.js` speichert Akte und Lauf im Browser, auch mitten in einer Welle und ohne dass sich zwei offene Tabs in die Quere kommen, `lore.js` hat die Hinweise der Akte. `volume.js` ist der Lautstärkeregler. `bolts.js` zeichnet die Blitze um Items, die zusammen eine Kombo ergeben, `ranks.js` die Zeichen der Ränge. `index.js`, `draw.js`, `figures.js`, `view.js`, `map-view.js`, `book-view.js`, `shop-view.js`, `talent-view.js` und `sounds.js` machen daraus Bild, Bedienung und Ton, `map-view.js` führt auch die Kamera über die Karte. `places.js` enthält die fünf Orte mit ihren Farben und Steinen. `cinema.js` führt die Kamera im Kampf: Auftritt der Bosse und Zeitlupe beim letzten Treffer. `ink.js` gibt allem seine dicken schwarzen Outlines. `life.js` zeichnet die Lebensleisten wie in League: Verlorenes Leben bleibt kurz stehen und ist dann schnell weg, ein starker Treffer blitzt auf. `reel.js` lässt Gegner nach einem sehr starken Treffer wie weiche Knete taumeln. `pose.js` sagt für beide Fassungen, wohin die eigene Figur schaut und wie weit sie mit einem Angriff oder einer Fähigkeit ist. `demo.js` zeigt auf jeder Karte einer Q-Verbesserung einen kleinen Kampf mit Übungspuppen. `practice.js` und `practice-view.js` sind der Übungsplatz: Dort stellt man sich Figur, Level, Items und Q-Verbesserungen frei zusammen und probiert sie an Puppen aus. Es ist das echte Spiel, nur kommen keine Wellen, und nichts davon zählt. `ledger.js` schreibt mit, wie viel Schaden und Schutz von jedem Item kommt, `recap.js` rechnet nach einer Niederlage aus, wer dich womit getroffen hat. Besiegt dich ein Boss, wird er dein Erzfeind: `profile.js` merkt ihn sich, und auf der Karte wartet er ab dieser Welle stärker in einem der Boss-Räume, bis du ihn besiegst. Ein Boss ist geheim, in der Akte steht nur ein Rätsel über ihn. `fresh.js` holt nach einem Update alle geänderten Dateien, bevor das Spiel startet. Dafür schreibt `npm run build` die Liste `files.json` neu. In `items/` liegen die Bilder der Items, in `icons/` das App-Zeichen |
| `3d/` | Phase Shift in 3D, gebaut mit Godot, für den [Browser](https://pxrple01.github.io/Watchweb/phase-shift-3d/) und für Windows. Es rechnet mit denselben Dateien aus `phase-shift/`, darum sind Regeln, Zahlen und Texte immer gleich. `rules/` enthält die Regeln, die Seiten und ihren Stil, `scripts/` zeichnet alles, `make/` formt die Figuren, Gegner und Welten aus Code, `sounds/` hat die Töne. `npm run build` bringt auch diesen Ordner auf den neuesten Stand. Wie man die fertigen Versionen baut, steht in `phase-shift/AGENTS.md` |
| `robot/`, `.github/workflows/` | Der Helfer auf GitHub: `chapters.js` sieht nach neuen Kapiteln, `volumes.js` nach Bänden und Covern |
| `sw.js` | Kopie der Seite auf dem Gerät |
| `vhs/` | Aussehen der Kassetten und die fertigen Hüllenbilder |
| `books/` | Aussehen der Bücher und ihre Cover |
| `props/` | Die 3D-Objekte: Formen, Bewegungen, Aufdrucke und Farben. Ihre Namen stehen in `choices.js`. `programs.js` startet die Programme für den Grafikchip |
| `depth/` | Die ausgeschnittenen Figuren der Banner und die Stellen dahinter |
| `AGENTS.md` | Kurze Regeln für Programmierhelfer, die an diesem Projekt arbeiten |
| `artwork/` | Die gezeichneten Vorlagen der Hüllen. `node artwork/print.cjs` macht daraus die Bilder in `vhs/`. Für die bewegten Hüllen die Gruppen der Zeichnung in `artwork/plates.cjs` prüfen und `node artwork/plates.cjs` mit Playwright ausführen. Dazu die Skripte für die Manga-Schriftzüge, die Schrift des Videotexts, die Ebenen der Banner und die Figuren der Vitrine und zwei Anleitungen für die Bilder |

## Prüfung

`npm test` prüft die Kataloge, Bildadressen, Episodenlinks, Staffelwechsel, Lücken im Sehstand, den Verlauf, die Arc-Zuordnung, Filler-Markierungen, die Bewertungslogik, die Suche, die Lesbarkeit aller Farben, die Sticker, die Easter Eggs, die Marathon-Regeln, die Plätze der Manga-Kapitel, die Aufteilung der Bände, die Suche des Helfers, den Abgleich, die zwölf Landkarten in jedem Zustand, die Ebenen aller Banner, die Regeln der Vitrine und des Standbild-Quiz, den Jahresrückblick mit allen 15 Ausgaben, das Lied des Jahres mit seinen 15 Bändern, die Tonspur mit allen Liedern, auch zum Mitspielen, und Phase Shift mit allen Gegnern, Bossen und Items.

Für die Browserprüfungen müssen Playwright und Chromium verfügbar sein. Der Standardpfad ist `/usr/bin/chromium`, konfigurierbar über `CHROMIUM`. Bei laufendem `npm start` in einem zweiten Terminal ausführen.

```sh
node checks/watchlist.cjs
node checks/watchlist.cjs Kassetto.html
node checks/sleeves.cjs
node checks/sleeves.cjs Kassetto.html
```

`node checks/phase.mjs 8 0.7` lässt einen Test-Spieler acht Runden Phase Shift spielen und zeigt, wie weit er kommt. Die zweite Zahl ist sein Können von 0 bis 1. Dahinter passen noch Stil, erste Welle, Figur und Mond, zum Beispiel `mix 0 weaver 0` für die Runenweberin auf Neumond. Mit dem Stil `star` kauft er immer die Karte mit dem Stern. Damit lässt sich prüfen, ob das Spiel nach einer Änderung noch fair ist. Alle Zahlen zur Schwierigkeit stehen oben in `phase-shift/game.js` unter `tune`.

`node checks/map.cjs onepiece` macht Bilder einer Landkarte am Anfang, in der Mitte und am Ende. Mit einer Zahl dahinter, zum Beispiel `322`, zeigt es den Stand nach so vielen Folgen auf Handy, iPad und Computer. Die Bilder liegen in `dist/karten/`.

Beide Ausgaben wurden lokal über HTTP getestet. Die Tests prüfen unter anderem die Linkziele, den Spoilerschutz, den Sehstand, die Gestaltung, das Drehen, die Bewertungsdialoge, gespeicherte Statistiken, die Touchbedienung und die Ersatzansicht ohne WebGL. Externe Aufrufe werden abgefangen und die Bildantworten simuliert. Die Tests liefen mit emuliertem Touch und SwiftShader. Für den separaten Live-Test wurden alle 65 Staffellisten bei AniWorld mit den erzeugten Links verglichen und stichprobenartig Bilddateien abgerufen. Der externe Dienst AniList für selbst hinzugefügte Serien antwortete im Cloud-Test mit HTTP 403. Die sechs mitgelieferten Serien laden ihre Bilder direkt von den Bildservern.
