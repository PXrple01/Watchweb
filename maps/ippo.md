# Hajime no Ippo – die Laufstrecke

Zuerst `maps/AGENTS.md` lesen. Hier steht nur, was für diese eine Karte gilt. Gezeichnet wird sie in `maps/ippo.js`.

**Bild im Kopf:** Ein Trainingslauf durch die ganze Stadt, von der Morgendämmerung bis in die Nacht. Unten links ist es noch fast dunkel, nur im Boxstudio brennt Licht. Mit jeder Kurve wird es später. Oben rechts leuchtet die Stadt, und in der letzten Halle warten alle.

**Blatt heute:** 2200 × 1420, quer, `folds:[6,2]`, Schrift League Gothic. 18 Orte, alle auf dem Weg, keine Filler.

## Das ist gut und bleibt

- Der Weg ist eine rote Laufbahn mit weißen Linien und Kilometerschildern. Das ist sofort klar und passt.
- Startlinie unten links, Ziel oben rechts, drei große Kurven.
- Jeder Ort zeigt etwas anderes: Halle, Flughafen, Tempel, Imbiss, Achterbahn.

## Das soll besser werden

- **Der Boden ist eine leere, hautfarbene Fläche.** Häuser stehen in kleinen Grüppchen auf Papierfetzen, als wären sie aufgeklebt.
- **Es gibt keine Stadt.** Straßen sind blasse Linien ohne Häuser daran.
- Himmel, Berge und Sonne sind ein Streifen am oberen Rand, der mit dem Rest nichts zu tun hat.
- Alle Orte sind gleich groß, obwohl manche viel wichtiger sind.

## Aufbau

- **Eine zusammenhängende Stadt, schräg von oben gesehen.** Straßenzüge mit Häuserreihen, Dächer mit Wassertanks und Wäscheleinen, Hinterhöfe, Bahnlinie mit Bögen, Park, Fluss mit Uferweg, Hafen, Strand.
- **Der Tag läuft mit dem Weg:**
  1. untere Reihe, km 1 bis 6: Dämmerung bis Vormittag. Kühles Blau links, dann goldenes Morgenlicht. Lange Schatten nach rechts.
  2. mittlere Reihe, km 7 bis 12: Mittag und Nachmittag. Kurze Schatten, volle Farben, Menschen auf der Straße.
  3. obere Reihe, km 13 bis 18: Abendrot, dann Nacht. Fenster, Leuchtschilder und Laternen gehen an.
- Der Übergang geschieht in den beiden großen Kurven. Es gibt keine Kante im Bild, die Dächer wechseln nach und nach die Farbe.
- **Große Orte:** 1 (Anfang), 29, 51, 69, 91, 116. Dazwischen kleinere.
- Vorne unten ragt dunkel eine Brücke mit Geländer ins Bild, darauf ein Fahrrad.

## Farben

Tusche `#24141a` auf Papier `#fbeed6`. Die Laufbahn `#c8482f` ist die Hauptfarbe. Morgen `#7db4d3` und `#f8b57e`, Mittag `#ffdc82`, Nacht `#3b3560`. Fensterlicht `#f7bf3f` nur dort, wo es schon dunkel ist.

## Alle Orte

Die Nummer ist die `id` des Arcs. **Boden** liegt flach, **Figur** steht auf.

| id | km | Ort | Boden | Figur |
| --- | --- | --- | --- | --- |
| 1 | 1 | Der erste Schritt | Flussufer im Morgengrauen, Angelboot | kleines Boxstudio, Handschuhe über der Tür, Licht im Fenster |
| 9 | 2 | Der Profidebütkampf | Straßenecke mit Plakaten | erste kleine Halle, Vordach, Schlange vor der Kasse |
| 13 | 3 | Nachwuchsturnier von Ostjapan | Platz mit Fahnenmasten | Halle mit großer Tafel, darauf ein Turnierplan |
| 29 | 4 | Das japanische Nachwuchsfinale | Konfetti auf dem Pflaster | Halle mit Pokal auf dem Dach, Scheinwerfer |
| 35 | 5 | Neue Ziele | Strand und Kiefernwald | Trainingslager: Hütte, Klimmzugstange, Boot mit Seil |
| 43 | 6 | Das Klasse-A-Turnier | Freitreppe | Säulenhalle mit großem A |
| 51 | 7 | Der japanische Titel | runder Vorplatz | große runde Arena, über dem Eingang ein Gürtel |
| 59 | 8 | Das Comeback | Park mit Bank | Krankenhaus, davor läuft schon wieder jemand |
| 69 | 9 | Lollapalooza | Festplatz | offene Arena mit Ring, darüber Feuerwerk |
| 76 | 10 | Miyatas Rückkehr | Rollfeld | Flugzeug im Landeanflug, Kontrollturm, Terminal |
| 80 | 11 | Die Titelverteidigung | Kreuzung | Boxring auf einem Dach, dahinter ein Schild mit Stern |
| 87 | 12 | Itagakis Debüt | Sportplatz mit Aschenbahn | Schule mit Uhr, Kirschbaum |
| 91 | 13 | Takamura gegen Hawk | Parkplatz voller Autos im Abendlicht | große Kuppelhalle, davor die Umrisse eines Falken vor der Sonne |
| 102 | 14 | Der stärkste Herausforderer | Bergdorf, Treppenweg | Schrein auf dem Berg, viele Stufen, Nebel |
| 105 | 15 | Aokis Titelkampf | Seitengasse mit Pfützen | Nudelstand mit roten Laternen, auf dem Dach ein Frosch |
| 109 | 16 | Gegen den Dempsey Roll | Jahrmarkt | Achterbahn, deren Schienen eine liegende Acht bilden |
| 116 | 17 | Falke gegen Adler | Straßenschlucht bei Nacht | zwei Hochhäuser, auf jedem ein Vogel aus Stein |
| 123 | 18 | Die eiserne Faust | Hafen mit Kränen | Gießerei mit Schornsteinen, davor ein Amboss |

## Papier

Rechts und links des Wegs stehen **Zuschauer als kleine Papierreihen** auf, wie die ausgeschnittenen Menschenketten, die man als Kind bastelt. Zu jedem Ort gehört eine Reihe mit `{late:true}`. Je weiter der Lauf kommt, desto mehr Leute sind es: bei km 1 zwei, bei km 18 eine ganze Menge.

## Entdeckungen

- ein Hund, der an fünf Stellen neben der Bahn mitläuft
- eine Möwe mit einem gestohlenen Fisch
- ein Seil zum Springen, das jemand am Geländer vergessen hat
- eine Katze auf einem Sandsack im Hinterhof
- eine Uhr an der Bahnstation, die zur Tageszeit an dieser Stelle passt
- ein kleines Kino, über dem Eingang die Filmspule

## Fertig, wenn …

- man an der Farbe der Dächer sieht, wie spät es gerade ist
- zwischen den Orten eine Stadt liegt und keine leere Fläche
- die rote Bahn trotzdem das Erste ist, was man sieht
- man bei jedem Ort sofort weiß, was für ein Gebäude es ist
