# Banner mit Tiefe

Jedes Banner besteht aus zwei oder drei Ebenen, die übereinanderliegen wie Pappe in einem Papiertheater. Beim Wischen, Scrollen und mit der Maus verschieben sie sich ein wenig gegeneinander. Dadurch sieht es aus, als stünde die Figur vor dem Hintergrund.

| Datei | Was darauf ist |
| --- | --- |
| `assets/<name>.webp` | das ganze Bild, so wie es immer war |
| `depth/<name>.webp` | nur die Stelle hinter den Figuren, neu ausgemalt |
| `depth/<name>-1.webp` | die ausgeschnittene Figur mit einem weichen Schatten |
| `depth/<name>-2.webp` | eine weitere Figur, die noch näher steht |

Alle Dateien eines Banners sind genau gleich groß. Fehlt das Internet oder ist reduzierte Bewegung eingestellt, bleibt einfach das ganze Bild stehen.

## Ein neues Banner

1. **Maske malen.** In einem beliebigen Malprogramm ein Bild in der Größe des Banners anlegen: weiß, wo die Figur ist, sonst schwarz. Auf ein paar Bildpunkte kommt es nicht an, die genaue Kante sucht das Skript selbst. Für eine zweite Ebene gibt es eine zweite Maske.
2. **Auseinandernehmen.** Das Skript schneidet die Figuren aus und malt dahinter weiter:

   ```sh
   python3 artwork/planes.py lama_fp32.onnx bluelock ball.png spieler.png
   ```

   Zuerst kommt die Maske der hinteren Figur, zuletzt die der vordersten. Was dafür installiert sein muss, steht oben im Skript.
3. **Eintragen** in `depth.js`: Unter `planes` steht für jede Ebene, wie weit sie sich im Vergleich zur vordersten bewegt. Die letzte Zahl ist immer 1. Bei einem Manga nennt `feet`, auf welcher Höhe des Bildes die Figur steht, in Hundertsteln. Dort klappt sie hoch, wenn sich das Buch öffnet. Eine Null heißt: Diese Ebene liegt flach auf der Seite.
4. `npm run build` und `npm test`. Ein Test meldet sich, wenn eine Datei fehlt, übrig ist oder nicht zum Bild passt.

## Worauf es ankommt

- **Die Ebene endet am Bildrand oder an einer Kante, die es im Bild gibt.** Eine Figur, die mitten im Boden aufhört, sieht beim Bewegen abgeschnitten aus. Dann gehört der Boden davor mit auf die Ebene.
- **Haare, Funken und Gras** brauchen weiche Kanten. Lieber etwas mehr ausschneiden als zu wenig: Ein Rest der Figur im Hintergrund fällt sofort auf.
- Der gemalte Hintergrund ist nur am Rand der Figur zu sehen, höchstens so breit wie die Verschiebung. Weiter innen muss er nicht stimmen.
- Danach das Banner im Browser ansehen und die Maus ganz nach links und ganz nach rechts bewegen. Dort zeigt sich jeder Fehler.

## Manga-Ausgaben 4 bis 6

Jedes dieser neun Panoramen hat zwei Ebenen mit je 1254 × 418 Pixeln. Für den Hintergrund wurde im Bildwerkzeug die Szene ohne ihr Hauptmotiv ausgemalt. Die Vorderfigur folgt einem von Hand gesetzten Umriss. Das vollständige Banner zeigt dieselben beiden Ebenen in Ruheposition. So bleibt der Bildausschnitt beim Wechsel zur bewegten Ansicht gleich.

## Werkzeuge für die ersten 27 Banner

Alle Programme sind frei und laufen auf einem gewöhnlichen Rechner ohne Grafikkarte. Kein Bild muss dafür an einen Dienst geschickt werden.

| Schritt | Werkzeug | Lizenz |
| --- | --- | --- |
| Große Figuren finden | [BiRefNet](https://huggingface.co/onnx-community/BiRefNet-ONNX) | MIT |
| Einzelne Dinge auswählen | [SAM 2.1](https://huggingface.co/facebook/sam2.1-hiera-large) | Apache 2.0 |
| Genaue Kanten | [PyMatting](https://pymatting.github.io) | MIT |
| Hintergrund weitermalen | [LaMa](https://huggingface.co/Carve/LaMa-ONNX) | Apache 2.0 |

Wo die Programme danebenlagen, sind die Umrisse von Hand nachgezogen.
