# Landkarten – was für alle neun gilt

**Auftrag:** Jede Karte wird neu gezeichnet, so hochwertig und kreativ wie möglich. Es soll ein Bild sein, das man sich an die Wand hängen würde, und zugleich eine Karte, auf der man sofort sieht, wo man gerade ist.

„Neu zeichnen“ heißt: neue Komposition, neue Landschaft, neue Orte. Die heutige Fassung ist die erste. Ihr Plan sagt ehrlich, was daran schon gut ist und was besser werden soll. Teile daraus darfst du übernehmen.

Eine Karte nach der anderen. Jede ist erst fertig, wenn sie auf der Liste ganz unten angenommen ist.

## Das ist abgemacht und bleibt so

- **Ein Ort für jeden Arc.** Die Reihenfolge stimmt, die Lage ist erfunden. Es wird keine Kopie einer offiziellen Weltkarte.
- **Eigene Formen.** Keine Logos, Cover, Figuren, Wappen, bekannten Schiffe oder Denkmäler der Serie. Das eigene Zeichen der Karten ist die **Filmspule** mit drei Löchern.
- **Der weiße Fleck.** Was man noch nicht kennt, ist weißes Papier mit blassen Linien. Farbe bekommt ein Ort erst, wenn man dort war. Während man dort ist, ist er halb gedruckt.
- **Der Weg** verbindet die Orte in der Reihenfolge der Geschichte. Gegangen ist er farbig, danach nur gepunktet.
- **Filler-Arcs** sind kleine Nebenorte abseits des Wegs.
- **Keine Spoiler im Bild.** Auch weiße Orte sieht man schon als Umriss. Ein Motiv zeigt den Ort, nie, was dort passiert oder wer es überlebt.
- **Druck-Look wie bei den Bannern:** schwarze Tusche mit lebendiger Linie, wenige satte Druckfarben, Rasterpunkte statt weicher Verläufe. Vorbild sind `assets/pickmeup3.webp`, `assets/bluelock3.webp` und `assets/overgeared3.webp`.
- **Die Landschaft steht still.** Bewegt werden nur das Papier beim Auffalten und die Spule. So bleibt es auf dem iPad flüssig und auf der Seite ruhig.
- **Pick Me Up ist ein Turm** wie auf dem Banner, **Blue Lock ein Turnierbaum**. Das ist ausdrücklich so gewünscht.
- **Scharf beim Hineinzoomen**, Namen auf Deutsch und Englisch.

## Was eine richtig gute Karte ausmacht

1. **Erst die Welt, dann die Orte.** Die Landschaft ist aus einem Stück: Berge haben Ausläufer, Flüsse eine Quelle, Straßen ein Ziel. Ein Ort wächst aus seinem Boden heraus und steht nicht auf einem Teller.
2. **Drei Ebenen.** Vorne etwas Großes und Dunkles, das am Rand ins Bild ragt. In der Mitte die Orte. Hinten blasse, einfache Formen. Je weiter weg, desto weniger Linien.
3. **Ein Licht.** Es kommt von links oben, wie bei der Feder in `kit.js`. Alle Schatten fallen nach rechts unten, auch die auf Wasser und Schnee. Jede Karte hat eine Tageszeit.
4. **Rhythmus.** Wenige große Orte, einige mittlere, viele kleine. Dazwischen ruhige Flächen. Bäume und Häuser stehen in Gruppen, nie gleichmäßig verstreut wie ein Muster.
5. **Jeder Ort hat eine eigene Silhouette.** Man erkennt ihn auch, wenn er nur 40 Pixel groß ist. Kein Umriss kommt zweimal vor.
6. **Wenige Farben mit Auftrag.** Eine Farbe beherrscht das Blatt, eine zweite führt das Auge, eine dritte kommt nur an zwei oder drei Stellen vor.
7. **Entdeckungen.** Fünf bis acht kleine Dinge, die man erst beim Hineinzoomen findet. Sie erzählen etwas und stören nie den Weg.
8. **Auch weiß schon schön.** Ganz am Anfang ist fast alles weiß. Dieses Blatt muss für sich allein ein gutes Bild sein.

## So ist die Datei einer Karte aufgebaut

`maps/<serie>.js` ist ein Modul. Es zeichnet das Blatt. Falten, Körnung, Namen, Spule, Tippen, Schieben und Zoomen macht die Seite.

```js
export const fonts = {'League Gothic':'../rewind/league-gothic.woff2'}  // Name der Schrift → Datei, {} wenn die Seite sie schon hat
export const look = {
  face:'"League Gothic", sans-serif',       // Schrift der Ortsnamen
  style:'',                                 // zum Beispiel '800' oder 'italic 900'
  names:{ink, paper, accent, pale, desk, lit, dark}, // Farben der Namen: bekannt, Rand, hier bist du, unbekannt, Tisch, und für dunkle Karten hell auf dunkel
  hand:{paper, ink},                        // Papier und Tusche der Zeichnung
  grain:.1                                  // Körnung des Papiers
}
export const colors = {wall:'#…', gold:'#…', …}  // alle Druckfarben mit Namen. "wall" und "gold" braucht der Kompass.

export function plan(arcs) {
  return {
    size:[breite, höhe],                    // höchstens etwa 4,4 Millionen Einheiten zusammen
    folds:[6,2],                            // Falten quer und hoch, oder scroll:true für eine Bildrolle
    zoom:.6,                                // Größe auf dem Handy beim Öffnen
    places:[{id, x, y, r, foot, …}],        // genau ein Ort je Arc aus "arcs", id ist arc.id
    via:{[id]:[[x,y],…]}                    // Kurven des Wegs vor diesem Ort, oder way:stops => [Punkte je Ort]
  }
}

export async function draw(k, {size, places, tone, way, count, pause, t, words, arcs, state}) {
  // k ist die Feder aus kit.js.
  // tone(id): 0 unbekannt, .5 gerade dort, 1 fertig. Vor jedem Teil k.tone setzen, dann stimmt die Farbe von allein.
  // way[i] führt zum Ort i. way.slice(0,count) ist schon gegangen.
  // words[0] ist die Zeile "12 von 59 Orten bereist" für den Titel.
  // Nach jedem größeren Teil: await pause(). Dann bleibt das Handy bedienbar.
  // Zu jedem Ort gehört ein Kasten, darunter schreibt die Seite den Namen, darüber steht die Spule:
  k.boxes.set(id,[links, oben, rechts, unten])
}
```

Wichtig dabei:

- **Neue Arcs kommen von allein.** One Piece, Blue Lock, Pick Me Up und Overgeared laufen noch. `plan` muss auch für Arcs einen Platz haben, die es heute noch nicht gibt.
- **Der Zufall ist gewürfelt, aber fest.** `k.seed(n)` startet ihn neu. Die Zahl der Würfe darf nie davon abhängen, was schon bekannt ist, sonst springen Bäume und Sterne nach der nächsten Folge.
- **Platz für Namen.** Unter jedem Ort bleiben ungefähr 230 × 60 Einheiten frei von wichtigen Dingen.
- **Schrift im Bild** nur mit `k.write` und immer mit `t('Deutsch','English')`.
- Der Umschlag der gefalteten Karte (Name, Farben, Zeichen) steht in `sheets` in `atlas.js`. Er soll zur neuen Karte passen.

Fertige Helfer: `kit.js` (Feder: Form, Linie, Rasterpunkte, Schatten, Zufall), `motifs.js` (Bäume, Häuser, Türme, Berge, Wolken, Schiffe), `paper.js` (Rahmen, Titelband, Kompass, Weg, Farbe am Rand des Bekannten), `press.js` (druckt das Blatt). Neue Helfer nur dann in diese Dateien, wenn mehrere Karten sie brauchen.

## Ansehen und prüfen

```bash
node checks/map.cjs onepiece
```
zeichnet das Blatt am Anfang, in der Mitte und am Ende nach `dist/karten/`. Mit `--names` stehen die Namen dabei.

```bash
node checks/map.cjs onepiece 322
```
zeigt den Stand nach 322 Folgen und dazu die echte Ansicht auf Handy, iPad und Computer. `--en` ist Englisch, `--crop=x,y,breite,höhe --fine=2` vergrößert einen Ausschnitt.

```bash
node --test maps.test.js
```
prüft, dass jeder Arc genau einen Ort hat, alles auf dem Blatt liegt und die Karte in jedem Zustand gezeichnet wird.

## Ablauf für eine Karte

1. Plan der Serie lesen, die heutige Karte in allen drei Zuständen ansehen.
2. Zuerst nur die großen Formen: Landschaft, Lage der Orte, Weg, Licht. Als Bild ansehen und so lange schieben, bis das Blatt auch ohne Einzelheiten gut aussieht.
3. Dann die drei wichtigsten Orte ganz fertig zeichnen. Sie geben den Maßstab für alle anderen vor. Diesen Stand als Bild zeigen und fragen, ob die Richtung gefällt.
4. Alle übrigen Orte, danach Vordergrund, Entdeckungen, Rahmen und Titel.
5. Ansehen: leer, ein Ort, halb, ganz. Handy, iPad, Computer. Deutsch und Englisch. Jeden Ort einmal groß.
6. `npm run build`, `node --test`, ein eigener Commit für diese eine Karte.
7. Alt und neu nebeneinander zeigen. **Welche bleibt, entscheidet nicht der Agent.** Bis dahin die alte Datei nicht wegwerfen, sie steht in der Git-Geschichte.
8. In der Liste abhaken und erst danach mit der nächsten Karte anfangen.

## Liste

| Reihenfolge | Karte | Plan | neu gezeichnet | angenommen |
| --- | --- | --- | --- | --- |
| 1 | One Piece | `onepiece.md` | [ ] | [ ] |
| 2 | Bleach | `bleach.md` | [ ] | [ ] |
| 3 | Pick Me Up | `pickmeup.md` | [ ] | [ ] |
| 4 | Naruto Shippuden | `naruto.md` | [ ] | [ ] |
| 5 | Overgeared | `overgeared.md` | [ ] | [ ] |
| 6 | Blue Lock | `bluelock.md` | [ ] | [ ] |
| 7 | Hajime no Ippo | `ippo.md` | [ ] | [ ] |
| 8 | Monster | `monster.md` | [ ] | [ ] |
| 9 | Fullmetal Alchemist: Brotherhood | `fmab.md` | [ ] | [ ] |
