# Phase Shift – Übergabe

Für alle, die an Phase Shift arbeiten, auch wenn mehrere gleichzeitig dran sind (Claude und Codex). Die Regeln aus `AGENTS.md` im Hauptordner gelten weiter.

## Zwei Fassungen

| Fassung | Wo | Stand |
| --- | --- | --- |
| Classic, im Browser | dieser Ordner | online, wird weiter ausgebaut |
| Phase Shift 3D, Godot 4, zuerst für Windows | eigenes Repo `Phase-Shift-` | geplant, am 31.12.2026 noch leer |

- Vor der 3D-Fassung kommt ein kleiner Prototyp: Phasenjäger, eine Arena, einige Gegner. Erst danach wird entschieden, ob das ganze Spiel umzieht.
- Classic bleibt spielbar und gibt Regeln, Zahlen und Texte vor.
- Dateien der 3D-Fassung kommen nur in ihr eigenes Repo, nie in diesen Ordner.

## Damit sich niemand in die Quere kommt

- Vor jeder Arbeit `git fetch` und den neuesten Stand von `main` übernehmen. Kleine Commits, bald hochladen.
- Jeder arbeitet auf seinem eigenen Zweig. Nie mit `--force` und nie auf dem Zweig des anderen.
- Eine Aufgabe hat immer nur einer. Was der andere angefangen hat, bleibt liegen, bis es hochgeladen ist.
- Ändert sich hier eine Regel, zeigt `git log -- phase-shift` der 3D-Fassung, was sie nachziehen muss.

## Regeln und Zeichnung sind getrennt

Die Regeln brauchen keinen Browser und laufen auch in Node. Wer sie übertragen will, fängt damit an:

- `game.js`: der ganze Ablauf. `newGame(breite, höhe, zufall, {hero})` macht einen Lauf, `g.tick(1/120)` ist ein Schritt, `g.sounds` und `g.fx` sagen, was zu hören und zu sehen ist.
- `craft.js` erklärt, wie eine Item-Zeile gebaut ist und wann ihre Wirkung gerufen wird. Die Items selbst: `items.js`, `small.js`, `large.js`, `twists.js`. Kombos: `combos.js`.
- `heroes.js` (Figuren, Q und Ult mit ihren Scalings), `talents.js` (Q-Upgrades), `foes.js` (Gegner und Bosse), `map.js`, `rooms.js`, `shop.js`, `levels.js`, `moons.js`, `places.js`.
- Namen, Preise, Werte, Texte und Bauteile sind reine Daten. Die Wirkungen sind kleine Funktionen und müssen von Hand übertragen werden.
- Bilder der Items: `items/<id>.webp`, 224 × 224.

Zeichnung und Seiten: `draw.js`, `figures.js`, `ink.js`, `stage.js`, `style.css` und alles, was auf `-view.js` endet.

## Schon entschieden

- Sechs Figuren, lieber wenige und gute. Gegner schlicht, nicht kindlich.
- Dicke schwarze Comic-Outlines, ein sehr ruhiges Feld, wenig Text.
- Stat-Namen auf Englisch wie in League. Veränderte Stats sind grün.
- Die Figur greift nie ohne Befehl an. X ist Attack Move und zeigt dabei die Reichweite. Q, W, E, D (Flash) und R (Ult, ab Level 6), weitere aktive Items auf 1, 2, 3.
- 100 Wellen, alle 5 ein Shop, alle 20 ein prismatisches Item. Drei Schwierigkeiten: Neumond, Halbmond, Vollmond.
- Keine Quests und keine Farben als Belohnung für Ränge. In Menüs ist nichts von der Anzeige aus dem Kampf zu sehen.
- In der Akte steht ein Rätsel über einen geheimen Boss. Verrate der Person, der das Spiel gehört, nichts darüber.

## Prüfen

- `npm run build`, dann `node --test` im Hauptordner.
- `node checks/phase.mjs 8 0.7` lässt einen Test-Spieler spielen und zeigt, ob das Spiel zu leicht oder zu schwer geworden ist.
- Ansehen bei 1783 × 868, auf dem iPad und auf dem Handy, auf Deutsch und auf Englisch.
