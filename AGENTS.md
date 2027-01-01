# Kassetto – Hinweise für Agenten

Diese Datei gilt für das ganze Repo. Sie ist kurz und verweist auf alles Weitere.

## Zusammenarbeit

- Antworte auf Deutsch und in einfachen Worten. Erkläre kurz, was du tust und was es bringt.
- Gebaut wird, was gewünscht wurde. Eigene Ideen erst vorschlagen, dann auf ein Ja warten.
- Keine Funktion entfernen, auch keine Easter Eggs. Was schon gefällt, bleibt.
- Wenn etwas nicht geprüft wurde oder nicht klappt, sag es offen.

## Wie sich die Seite anfühlen soll

- Ruhig, aufgeräumt, hochwertig. Bewegungen sind langsam und weich. Nichts überlappt, nichts flackert, kein Rauschen, keine Animation direkt beim Laden der Seite.
- Wenig Text und wenige Knöpfe. Ein Satz bleibt nur, wo ohne ihn etwas schiefginge. Alles, was man selten braucht, liegt hinter einem Menü.
- Alles passt in die Welt der Seite: VHS-Kassetten, Videorekorder, Leihbücherei, gedrucktes Papier.
- Schrift und Hintergrund haben überall mindestens einen Kontrast von 6 zu 1 (`contrast` in `colors.js`).
- Sie läuft auf Handy, iPad und Computer flüssig. Bewegt werden nur `transform` und `opacity`, nie große Filter oder Überblendungen über die ganze Seite. Auf dem iPad vor allem Safari im Blick behalten.
- Alles gibt es auf Deutsch und Englisch: `t('Deutsch','English')` aus `ui.js`.

## Technik

- Reine Webseite ohne Bibliotheken und ohne Installation. Die Module liegen im Hauptordner, die Daten in `data/`. Was welche Datei macht, steht im `README.md`.
- Stil: keine Semikolons, zwei Leerzeichen, kurze englische Kommentare in einfachen Worten.
- Vor jedem Commit laufen lassen:
  - `npm run build` schreibt auch `sw.js` neu. Diese Datei gehört mit in den Commit, sonst schlägt ein Test fehl.
  - `node --test`
- Das Repo ist öffentlich. Keine persönlichen Daten, Passwörter oder Zugangsschlüssel in Dateien, Kommentare oder Commit-Texte.
- Zeichnungen und Modelle haben eigene Formen. Keine Logos, Cover, Figuren oder offiziellen Karten nachzeichnen.

## Die Überraschung in `lost/`

- `lost.js`, `lost/` und `lost.test.js` gehören zu einem Rätsel, das die Person selbst lösen will, der diese Seite gehört. Erzähle ihr von dir aus nichts darüber: keine Schritte, keine Texte, keine Lösung und keine Bilder, auch nicht in Antworten, Aufgabenlisten, Commit-Texten oder im `README.md`.
- Fragt sie ausdrücklich nach Hilfe, dann gib zuerst nur einen kleinen Tipp. Die ganze Lösung nur, wenn sie genau danach fragt.
- Musst du etwas daran ändern, dann sag vorher, dass deine Änderungen etwas verraten können. Im Bericht reicht „läuft wieder“.
- Die Texte sind verpackt, damit sie niemand aus Versehen liest. `node checks/pack.mjs open` schreibt sie lesbar nach `lost/story.json` (bleibt nur auf deinem Rechner), `node checks/pack.mjs close` packt sie wieder ein.

## Veröffentlichen

- Online ist, was auf `main` und `gh-pages` liegt. Am Ende jeder Sitzung kommt die fertige Arbeit auf beide Zweige, ohne noch einmal zu fragen. So hat es die Person festgelegt, der diese Seite gehört.
- Nur hochladen, wenn alle Tests grün sind. Halbfertiges bleibt auf dem Arbeitszweig, und du sagst, was noch fehlt.
- `gh-pages` enthält mehr als `main`, zum Beispiel `city/`. Deshalb dort zusammenführen und nichts davon ersetzen oder löschen.
- Vorher `git fetch` und den neuesten Stand von `main` übernehmen, dort kann inzwischen Neues liegen. Nie mit `--force` überschreiben.

## Phase Shift

- **Umgezogen:** Seit dem 1.1.2027 wird das Spiel nur noch im Repo `PXrple01/Phase-Shift-` gebaut, der neueste Stand liegt dort auf `main`. Die Dateien hier bleiben, wie sie sind. Alles Weitere in diesem Abschnitt beschreibt den Stand davor.
- Das Spiel liegt in `phase-shift/` und ist eine eigene Seite: `https://pxrple01.github.io/Watchweb/phase-shift/`. In PurpleOS kommt es nicht mehr vor, und es benutzt nichts aus den anderen Ordnern.
- Alle Regeln oben gelten auch hier, bis auf das Veröffentlichen: **Von Phase Shift wird nichts mehr nach `main` oder `gh-pages` hochgeladen.** Die Person, der das Spiel gehört, will nur noch die Windows-Version. Beide Browser-Seiten bleiben, wie sie sind. Die Arbeit liegt auf dem Arbeitszweig, und die Person bekommt das Spiel als Zip.
- An dem Spiel arbeiten Claude und Codex. Die Fassung in 3D liegt in `3d/` und online unter `https://pxrple01.github.io/Watchweb/phase-shift-3d/`. Lies vor der ersten Änderung zuerst `phase-shift/STAND.md` (der ganze aktuelle Stand, alle Wünsche, offene Punkte und der richtige Zweig) und dann `phase-shift/AGENTS.md`: was schon entschieden ist, wie die Teile zusammenhängen und wie die 3D-Fassung gebaut ist. Die 3D-Fassung macht Claude.
- Jede Neuerung am Spiel kommt im selben Commit in die Liste „Was die 3D-Fassung nachholen muss“ in `phase-shift/AGENTS.md`: was sich ändert, mit allen Zahlen, und wo es im Code steht.
- `npm run build` schreibt für das Spiel `phase-shift/files.json` neu. Auch diese Datei gehört mit in den Commit.

## Landkarten neu zeichnen

Zu jeder Serie gibt es in `maps/` eine große gezeichnete Landkarte. Alle neun sollen neu gezeichnet werden. Sobald es in einem Auftrag um eine Karte geht, lies **vor der ersten Änderung**:

1. `maps/AGENTS.md`: was für alle Karten gilt, wie eine Karte aufgebaut ist, wie ihre Orte als Papierfiguren aufstehen, wie du sie ansiehst und wie weit die Arbeit ist
2. den Plan der Karte: Bildidee, Aufbau, Licht, Farben und alle Orte

| Serie | Plan | Zeichnung |
| --- | --- | --- |
| One Piece | `maps/onepiece.md` | `maps/onepiece.js` |
| Naruto Shippuden | `maps/naruto.md` | `maps/naruto.js` |
| Bleach | `maps/bleach.md` | `maps/bleach.js` |
| Hajime no Ippo | `maps/ippo.md` | `maps/ippo.js` |
| Monster | `maps/monster.md` | `maps/monster.js` |
| Fullmetal Alchemist: Brotherhood | `maps/fmab.md` | `maps/fmab.js` |
| Blue Lock | `maps/bluelock.md` | `maps/bluelock.js` |
| Pick Me Up | `maps/pickmeup.md` | `maps/pickmeup.js` |
| Overgeared | `maps/overgeared.md` | `maps/overgeared.js` |

Heißt der Auftrag nur „zeichne die Karten neu“, dann nimm die erste Karte ohne Haken aus der Liste in `maps/AGENTS.md`.
