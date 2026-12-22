# Lösungen zu den Easter Eggs

**Achtung, hier steht alles verraten!** Hinweise ohne Lösung gibt es auf der Seite unter „Ausweis“ ganz unten. Tippe dort auf ein Ei. Die Nummern sind dieselben wie hier.

- **Geheimwort eingeben:** Oben auf die Lupe tippen, das Wort schreiben und Enter drücken. Groß- und Kleinschreibung ist egal.
- **Folge abhaken:** Setze den Haken bei genau dieser Folge. Mehrere Folgen auf einmal zu markieren zählt nicht. Hast du sie schon gesehen, nimm den Haken weg und setze ihn neu.
- **Noch mal ansehen:** Gefundene Easter Eggs startest du auf dem Ausweis mit „Noch mal“.
- **Beenden:** Wenn etwas den ganzen Bildschirm füllt, reicht ein Tipp oder eine Taste.

| Nr. | Name | So findest du es |
| ---: | --- | --- |
| 1 | Bandsalat | Eine Kassette im Regal sechsmal schnell hintereinander drehen. Oder Geheimwort: Bandsalat |
| 2 | Kassettensalto | Fünfmal schnell auf das Logo oben links tippen |
| 3 | Schraube locker | Das Zahnrad achtmal schnell auf- und zumachen |
| 4 | Streifenrennen | Auf einen der drei Streifen links neben der großen Überschrift tippen. Das ist dann dein Tipp für das Rennen |
| 5 | Feuer und Flamme | Im Verlauf dreimal auf die Zahl mit der Flamme tippen |
| 6 | An der Kasse | Den Ausweis umdrehen und auf den Strichcode tippen |
| 7 | Schneller Vorlauf | In einer langen Serie sehr schnell nach oben oder unten scrollen |
| 8 | Bildschirmschoner | Die Watchlist vier Minuten lang nicht berühren. Oder Geheimwort: Bildschirmschoner, DVD |
| 9 | Bankai | Geheimwort: Bankai, Getsuga Tensho oder Tensa Zangetsu |
| 10 | Schattendoppelgänger | Geheimwort: Schattendoppelgänger, Kage Bunshin oder Shadow Clone Jutsu |
| 11 | Gum-Gum | Geheimwort: Gum Gum, Gummi Gummi oder Gomu Gomu |
| 12 | Dempsey Roll | Geheimwort: Dempsey Roll |
| 13 | Äquivalenter Tausch | Geheimwort: Äquivalenter Tausch oder Alchemie |
| 14 | Das Monster ohne Namen | Geheimwort: Johan. Danach mit der Taschenlampe den Lichtschalter suchen |
| 15 | Falsches Format | Geheimwort: Betamax oder Video 2000 |
| 16 | Bitte zurückspulen | Geheimwort: Zurückspulen oder Rewind |
| 17 | Standbild | Geheimwort: Pause oder Standbild |
| 18 | Sendeschluss | Auf einer leeren Seite auf das kleine Testbild tippen. Oder Geheimwort: Sendeschluss, Testbild |
| 19 | Kanal AV 1 | Am Computer die Tasten ↑ ↑ ↓ ↓ ← → ← → B A drücken. Oder Geheimwort: Konami. Zur Belohnung liegt das Design „AV 1“ im Zahnrad |
| 20 | Aprilscherz | Am 1. April eine Kassette im Regal antippen. Oder Geheimwort: Aprilscherz |
| 21 | Weiße Weihnacht | Vom 24. bis 26. Dezember auf der Watchlist auf das Logo tippen. Oder Geheimwort: Weihnachten, Schnee |
| 22 | Prosit Neujahr | Am 31. Dezember oder 1. Januar auf der Watchlist auf das Logo tippen. Oder Geheimwort: Silvester, Neujahr, Feuerwerk |
| 23 | 12:00 | Mittags oder nachts zwischen 12:00 und 12:04 Uhr eine Kassette einlegen, also eine Serie im Regal öffnen |
| 24 | Geisterstunde | Zwischen 0 und 1 Uhr nachts die Watchlist etwa eine halbe Minute lang nicht berühren |
| 25 | Gear 5 | One Piece, Folge 1071 abhaken |
| 26 | Danke, Flying Lamb | One Piece, Folge 312 abhaken |
| 27 | Die Heimkehr | Naruto Shippuden, Folge 1 abhaken |
| 28 | Tausend Kirschblüten | Bleach, Folge 57 abhaken |
| 29 | Der Sieger | Hajime no Ippo, Folge 126 abhaken |
| 30 | Es fängt an zu regnen | Fullmetal Alchemist: Brotherhood, Folge 10 abhaken |
| 31 | Licht aus | Monster, Folge 74 abhaken |
| 32 | Hinter den Kulissen | Am Computer F12 drücken, oben „Konsole“ wählen, `kassetto.hallo()` eintippen und Enter drücken |

## Kleinigkeiten ohne Ei

- Die Anzeige am Videorekorder sagt an manchen Tagen und spät in der Nacht etwas anderes als „EJECT“.
- Der Strichcode auf dem Ausweis ist echt. Eine Scanner-App liest daraus ein Geheimwort.
- In der Konsole gibt es nach `kassetto.hallo()` noch drei weitere Befehle.

## Ein eigenes Easter Egg bauen

1. In `finds.js` eine Zeile mit `id`, `motif`, `name` und `hint` ergänzen. Mit `words` bekommt es Geheimwörter, mit `episode` wartet es auf eine Folge.
2. In `secrets.js` unter `effects` eine Funktion mit derselben `id` schreiben. Dort steht, was passiert.
3. Hier in der Tabelle eine Zeile ergänzen.
4. `npm test` prüft, ob alles zusammenpasst.
