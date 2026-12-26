# Landkarten – was für alle neun gilt

**Auftrag:** Jede Karte wird neu gezeichnet, so hochwertig und kreativ wie möglich. Es soll ein Bild sein, das man sich an die Wand hängen würde, und zugleich eine Karte, auf der man sofort sieht, wo man gerade ist. Und es ist ein **Pop-up-Buch**: Liegt das Papier flach, stehen die Orte auf wie Papierfiguren.

„Neu zeichnen“ heißt: neue Komposition, neue Landschaft, neue Orte. Die heutige Fassung ist die erste. Ihr Plan sagt ehrlich, was daran schon gut ist und was besser werden soll. Teile daraus darfst du übernehmen. Die Technik in `index.js`, `press.js`, `figures.js` und `kit.js` funktioniert und bleibt.

Eine Karte nach der anderen. Jede ist erst fertig, wenn sie auf der Liste ganz unten angenommen ist.

## Das ist abgemacht und bleibt so

- **Ein Ort für jeden Arc.** Die Reihenfolge stimmt, die Lage ist erfunden. Es wird keine Kopie einer offiziellen Weltkarte.
- **Eigene Formen.** Keine Logos, Cover, Figuren, Wappen, bekannten Schiffe oder Denkmäler der Serie. Das eigene Zeichen der Karten ist die **Filmspule** mit drei Löchern.
- **Der weiße Fleck.** Was man noch nicht kennt, ist weißes Papier mit blassen Linien und liegt flach. Farbe bekommt ein Ort erst, wenn man dort war. Während man dort ist, ist er halb gedruckt.
- **Der Weg** verbindet die Orte in der Reihenfolge der Geschichte. Gegangen ist er farbig, danach nur gepunktet.
- **Filler-Arcs** sind kleine Nebenorte abseits des Wegs. Sie bekommen Farbe, bleiben aber immer flach.
- **Keine Spoiler im Bild.** Auch weiße Orte sieht man schon als Umriss. Ein Motiv zeigt den Ort, nie, was dort passiert oder wer es überlebt.
- **Druck-Look wie bei den Bannern:** schwarze Tusche mit lebendiger Linie, wenige satte Druckfarben, Rasterpunkte statt weicher Verläufe. Vorbild sind `assets/pickmeup3.webp`, `assets/bluelock3.webp` und `assets/overgeared3.webp`.
- **Lebendige Landschaft.** Auf dem geöffneten Blatt bewegen sich kleine Details. Beim Schieben und Zoomen ruhen sie. Bei „Bewegung reduzieren“ bleiben sie aus.
- **Pick Me Up ist ein Turm** wie auf dem Banner, **Blue Lock ein Turnierbaum**, **Naruto eine Bildrolle**.
- **Namen sind echter Text** auf Deutsch und Englisch und haben mindestens einen Kontrast von 6,0. Die Karte bleibt scharf beim Hineinzoomen.
- **Alle Funktionen bleiben:** Antippen, Bewerten, Sprung zu den Folgen, Zoomen, Schieben, Schließen.

## Was eine richtig gute Karte ausmacht

1. **Erst die Welt, dann die Orte.** Die Landschaft ist aus einem Stück: Berge haben Ausläufer, Flüsse eine Quelle, Straßen ein Ziel. Ein Ort wächst aus seinem Boden heraus und steht nicht auf einem Teller.
2. **Drei Ebenen.** Vorne etwas Großes und Dunkles, das am Rand ins Bild ragt. In der Mitte die Orte. Hinten blasse, einfache Formen. Je weiter weg, desto weniger Linien.
3. **Ein Licht.** Es kommt von links oben, wie bei der Feder in `kit.js`. Alle Schatten fallen nach rechts unten, auch die auf Wasser und Schnee. Jede Karte hat eine Tageszeit.
4. **Rhythmus.** Wenige große Orte, einige mittlere, viele kleine. Dazwischen ruhige Flächen. Bäume und Häuser stehen in Gruppen, nie gleichmäßig verstreut wie ein Muster.
5. **Jeder Ort hat eine eigene Silhouette.** Man erkennt ihn auch, wenn er nur 40 Pixel groß ist. Kein Umriss kommt zweimal vor.
6. **Wenige Farben mit Auftrag.** Eine Farbe beherrscht das Blatt, eine zweite führt das Auge, eine dritte kommt nur an zwei oder drei Stellen vor.
7. **Entdeckungen.** Fünf bis acht kleine Dinge, die man erst beim Hineinzoomen findet. Sie erzählen etwas und stören nie den Weg.
8. **Auch weiß schon schön.** Ganz am Anfang ist fast alles weiß. Dieses Blatt muss für sich allein ein gutes Bild sein.
9. **Eine eigene Papier-Idee.** Jede Karte hat etwas, das nur bei ihr so aufsteht. Sie steht im Plan unter „Papier“.

## Die Figuren aus Papier

So läuft es ab, und so soll es bleiben:

1. Das Papier faltet sich ruhig auf. Erst wenn es flach liegt, stehen die Figuren nacheinander auf, in der Reihenfolge der Geschichte. Der Ort, an dem man gerade ist, kommt zuletzt, zusammen mit der Spule.
2. Nur bereiste Orte der Geschichte stehen auf. Unbekannte und Filler bleiben flach.
3. Jede Figur schaut gerade nach vorn und steht genau auf ihrem Fuß. Weißer Schnittrand, dunkle Papierkante und Schatten kommen von allein aus `figures.js`.
4. Beim Schließen legen sich erst die Figuren hin, dann faltet sich das Papier.
5. Ein Tippen beendet die Bewegung. Bei „Bewegung reduzieren“ steht alles sofort.

**Boden und Figur werden getrennt gezeichnet:**

```js
// Zuerst der Boden. Er liegt immer flach auf der Karte.
k.form(insel,'leaf')
// Dann, was aufsteht. Ist der Ort unbekannt oder ein Filler, wird es einfach flach gezeichnet.
k.stand(p.id,() => {
  haus(k)
  k.ground(() => teich(k))   // liegt auf dem Boden und bleibt auf der Karte
  k.loose(() => regen(k))    // sehr dünne Dinge ohne weißen Rand
})
```

- Die Funktion in `k.stand` läuft mehrmals (weißer Umriss, Scherenschnitt, fertige Figur). Sie darf nur benutzen, was `k` ihr gibt, und nichts nebenbei verändern.
- Ein Ort darf mehrere Figuren haben: eine hintere und eine vordere, oder viele kleine. `{late:true}` steht einen Moment später auf, weil es auf der ersten steht. `{on:figur}` ist eine zweite Schicht derselben Figur und bewegt sich mit ihr. `k.stand` gibt die Figur dafür zurück.
- `tall:true` in `plan()` ist für sehr hohe Blätter: Der Blick fährt mit, während die Orte aufstehen.
- **Eine Figur braucht einen Fuß.** Sie steht auf ihrer untersten Kante. Darunter darf nichts mehr kommen.
- **Größe:** große Orte 170 bis 230 Einheiten hoch, mittlere 110 bis 160, kleine 60 bis 100. Dünner als 3 Einheiten wird keine Form, sonst frisst der weiße Rand sie auf.
- **Nichts verdecken.** Eine Figur steht nie vor einem Namen, einer Nummer, dem Weg oder dem Ort dahinter. Über ihr bleibt Platz für die Spule, ungefähr 60 × 70 Einheiten.
- Höchstens etwa 40 Figuren je Karte.

## So ist die Datei einer Karte aufgebaut

`maps/<serie>.js` ist ein Modul. Es zeichnet das Blatt. Falten, Körnung, Schnittkanten, Schatten, Namen, Spule, Tippen, Schieben und Zoomen macht die Seite.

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
    size:[breite, höhe],                    // höchstens etwa 5 Millionen Einheiten zusammen
    folds:[6,2],                            // Falten quer und hoch, oder scroll:true für eine Bildrolle
    zoom:.6,                                // Größe auf dem Handy beim Öffnen
    tall:true,                              // nur bei Türmen und Schächten: der Blick fährt mit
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
- **Der Zufall ist gewürfelt, aber fest.** `k.seed(n)` startet ihn neu. Die Zahl der Würfe darf nie davon abhängen, was schon bekannt ist, sonst springen Bäume und Sterne nach der nächsten Folge. Dinge, deren Zahl mit dem Fortschritt wächst, bekommen eigene Würfel: `const eigene = dice(27)`. Der Test prüft das.
- **Platz für Namen.** Unter jedem Ort bleiben ungefähr 230 × 60 Einheiten frei von wichtigen Dingen.
- **Schrift im Bild** nur mit `k.write` und immer mit `t('Deutsch','English')`.
- Der Umschlag der gefalteten Karte (Name, Farben, Zeichen) steht in `sheets` in `atlas.js`. Er soll zur neuen Karte passen.

Fertige Helfer: `kit.js` (Feder: Form, Linie, Rasterpunkte, Schatten, Zufall, Figuren), `motifs.js` (Bäume, Häuser, Türme, Berge, Wolken, Schiffe), `paper.js` (Rahmen, Titelband, Kompass, Weg, Farbe am Rand des Bekannten), `press.js` (druckt das Blatt), `figures.js` (schneidet die Figuren aus). Neue Helfer nur dann in diese Dateien, wenn mehrere Karten sie brauchen.

**Wer an der Ansicht `index.js` etwas ändert:** nur `transform` und `opacity` bewegen, kein `filter`, kein WebGL. `perspective` gehört auf ein Elternelement ohne eigenes `transform`, sonst verliert Safari die Tiefe. Ein Canvas hat höchstens 16 Millionen Pixel.

## Ansehen und prüfen

```bash
node checks/map.cjs onepiece
```
zeichnet das Blatt mit allen Figuren am Anfang, in der Mitte und am Ende nach `dist/karten/`. Mit `--names` stehen die Namen dabei, mit `--flat` fehlen die Figuren. So siehst du den Boden allein.

```bash
node checks/map.cjs onepiece 322
```
zeigt den Stand nach 322 Folgen und dazu die echte Ansicht auf Handy, iPad und Computer. `--en` ist Englisch, `--crop=x,y,breite,höhe --fine=2` vergrößert einen Ausschnitt.

```bash
node --test maps.test.js
```
prüft, dass jeder Arc genau einen Ort hat, alles auf dem Blatt liegt, die richtigen Orte aufstehen und die Karte in jedem Zustand gezeichnet wird.

Die Bewegung selbst sieht man nur auf der Seite: `npm start`, eine Serie öffnen, „Arcs“, dann die gefaltete Karte antippen.

## Ablauf für eine Karte

1. Plan der Serie lesen, die heutige Karte in allen drei Zuständen ansehen und einmal auf der Seite auffalten.
2. Zuerst nur die großen Formen: Landschaft, Lage der Orte, Weg, Licht. Als Bild ansehen und so lange schieben, bis das Blatt auch ohne Einzelheiten gut aussieht.
3. Dann die drei wichtigsten Orte ganz fertig zeichnen, Boden und Figur. Sie geben den Maßstab für alle anderen vor. Diesen Stand als Bild zeigen und fragen, ob die Richtung gefällt.
4. Alle übrigen Orte, danach Vordergrund, Entdeckungen, Rahmen und Titel.
5. Ansehen: leer, ein Ort, halb, ganz. Handy, iPad, Computer. Deutsch und Englisch. Jeden Ort einmal groß. Einmal mit `--flat`: Auch ohne Figuren muss der Boden ein gutes Bild sein.
6. `npm run build`, `node --test`, ein eigener Commit für diese eine Karte.
7. Alt und neu nebeneinander zeigen. **Welche bleibt, entscheidet nicht der Agent.** Bis dahin die alte Datei nicht wegwerfen, sie steht in der Git-Geschichte.
8. In der Liste abhaken und erst danach mit der nächsten Karte anfangen.

## Liste

Sobald alle neun Karten fertig sind, an die **lebendigen Kassetten** erinnern. Die beiden Bandspulen sollen später den Sehfortschritt zeigen. Erst auf einen neuen Auftrag hin umsetzen.

| Reihenfolge | Karte | Plan | neu gezeichnet | angenommen |
| --- | --- | --- | --- | --- |
| 1 | One Piece | `onepiece.md` | [x] | [x] |
| 2 | Bleach | `bleach.md` | [x] | [ ] |
| 3 | Pick Me Up | `pickmeup.md` | [x] | [ ] |
| 4 | Naruto Shippuden | `naruto.md` | [ ] | [ ] |
| 5 | Overgeared | `overgeared.md` | [ ] | [ ] |
| 6 | Blue Lock | `bluelock.md` | [ ] | [ ] |
| 7 | Hajime no Ippo | `ippo.md` | [ ] | [ ] |
| 8 | Monster | `monster.md` | [ ] | [ ] |
| 9 | Fullmetal Alchemist: Brotherhood | `fmab.md` | [ ] | [ ] |
