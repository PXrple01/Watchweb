# Episodenkatalog

Die Watchlist verwendet die fortlaufende japanische TV-Nummer (`n`) und den Tag der japanischen Erstausstrahlung (`date`). Die Staffelgrenzen und die angezeigten Nummern bei Streamingdiensten können abweichen. Zum Beispiel überspringt ein Anbieter möglicherweise eine Crossover-Folge. Jede nummerierte Episode bleibt deshalb im Katalog, einschließlich One Piece 492, 542 und 590. Filme und separat gezählte Specials sind ausgenommen.

- **Naruto Shippuden** umfasst alle 500 Folgen der TV-Serie von 2007 bis 2017.
- **One Piece** umfasst die Folgen 1 bis 1180, zuletzt ausgestrahlt am 27. September 2026. Der Katalog ist ein lokaler Stand und wird bei neuen Folgen manuell ergänzt.

## Quellen

- [Anime-Kalender DE](https://anime-kalender.de/) von Daniel Zaiser liefert die deutschen Titel für [Naruto Shippuden](https://github.com/derNamenloseDaniel/anime-kalender-de/blob/13f87f2d5f4226ca85580c94b7aa93945b3c378d/public/data/folgen/1735.json) und [One Piece](https://github.com/derNamenloseDaniel/anime-kalender-de/blob/13f87f2d5f4226ca85580c94b7aa93945b3c378d/public/data/folgen/21.json). HTML-Sonderzeichen wurden aufgelöst und Leerzeichen vereinheitlicht. Ein deutscher Titel belegt keine deutsche Tonspur.
- [AniDB über Zenshin](https://github.com/hitarth-gg/zenshin-API/tree/b04df37275ea1816ae35a91437a50022ee36f663) liefert die Sendetermine aus dem Feld `airdate` der regulären Episoden für Naruto Shippuden (AniDB 4880) und One Piece (AniDB 69) bis Folge 1155. Für Naruto Shippuden 169 gilt der TVDB-Termin aus demselben Datensatz (22. Juli 2010), weil der AniDB-Eintrag die Folge vor ihrer Vorgängerin datiert. Für One Piece 838 wird der englische Titel verwendet, weil der deutsche Katalog den Titel von 837 wiederholt.
- [Bangumi](https://bgm.tv/subject/602059/ep) liefert die Sendetermine für One Piece 1156 bis 1180 aus dem [Archiv vom 15. Dezember 2026](https://github.com/bangumi/Archive/releases/tag/archive), Datensatz 602059. Die Sendetermine 1156 bis 1172 stimmen mit AniDB überein.
- Für One Piece 1174 bis 1180 fehlen im deutschen Katalog die Titel. Die englischen Titel stammen aus der [Anime News Network Encyclopedia](https://github.com/ToshY/anime-news-network-encyclopedia/blob/3f254be864b6a41b4530060d4ffeac24e86e0251/encyclopedia/anime/38649.json). Die Gesamtzahlen beider Serien wurden mit [Ani Dub Sub List](https://github.com/thaware12/ani-dub-sub-list/blob/839298789f0b2955f10009c765548ff3b2c2ab42/data/progress.json) abgeglichen.

## AniWorld-Zuordnung

`aniworld.json` enthält pro Serie den URL-Namen und die Anzahl der Folgen je Staffel. Beide Nummern im Pfad `/anime/{slug}/staffel-{s}/episode-{e}` beginnen bei 1. Für One Piece liegen beispielsweise 195 Folgen in den ersten sechs Staffeln. Folge 200 gehört damit zu Staffel 7, Episode 5 („Die Rettungsaktion“).

- Die [Staffelzählung von Johannes7k75](https://github.com/Johannes7k75/tampermonkey-user-scripts/blob/0239af86d5b6c377b801de8c233b3320b23b011d/Filler-Scraper/fillers.json) basiert auf der [Anzahl der bei AniWorld gelisteten Folgen je Staffel](https://github.com/Johannes7k75/tampermonkey-user-scripts/blob/0239af86d5b6c377b801de8c233b3320b23b011d/Filler-Scraper/index.ts#L178-L191). Die berechneten Staffel- und Folgenpaare stimmen für alle 500 Folgen von Naruto Shippuden und die ersten 1152 Folgen von One Piece mit diesem Stand vom 10. Dezember 2025 überein. Maßgeblich ist die fortlaufende Nummer. Sendetermine in dieser Vergleichsliste weichen bei 19 One-Piece-Folgen vom Katalog ab.
- Die archivierte [AniWorld-Startseite vom 23. Dezember 2025](https://github.com/andreeaplaton20/WorkerPool/blob/85a813cb52cdd48cf1b566d1b44771c334faf781/data/2025-12-23/de/20_aniworld.to.html#L614-L620) führt One Piece 1154 als S22E66. Die [Testdaten von AniLoader](https://github.com/WimWamWom/AniLoader/blob/685ff7c26b63bebc756c1400a78e5424e9f1101b/tests/test_episode_numbering.py#L210-L218) nennen One Piece 1176 als S23E21, dazu Naruto Shippuden [33 als S2E1](https://github.com/WimWamWom/AniLoader/blob/685ff7c26b63bebc756c1400a78e5424e9f1101b/tests/test_episode_numbering.py#L98-L107) und [180 als S9E5](https://github.com/WimWamWom/AniLoader/blob/685ff7c26b63bebc756c1400a78e5424e9f1101b/tests/test_episode_numbering.py#L149-L156). Für One Piece 1153 bis 1180 wurde die Nummerierung ab diesen Anhaltspunkten fortgeschrieben. Staffel 23 beginnt damit bei Folge 1156.
- Die Zuordnung wurde anhand archivierter Daten und Beispiele geprüft. Die aktuellen Zielseiten waren aus der Entwicklungsumgebung nicht erreichbar. Die Verfügbarkeit einzelner Folgen oder Tonspuren und die Wiedergabe sind ungeprüft.

## Vorschaubilder

Jede Folge hat eine eigene Liste von Bildadressen in `stills`. Das erste erreichbare Bild wird angezeigt. Die Dateien werden beim Ansehen vom jeweiligen Bildserver geladen. Selbst erstellte Banner und VHS-Motive werden nicht als Folgenbilder verwendet.

- Beim Öffnen einer Serie fragt Kassetto einmal pro Sitzung die von Streaminganbietern hinterlegten Episodenbilder über [AniList](https://graphql.anilist.co) ab. Die eingebauten Serien verwenden die IDs 21 und 1735. Bei eigenen Serien muss der eingegebene Titel mit einem der zurückgegebenen Titel übereinstimmen. Es werden nur Einträge mit einer regulären Episodennummer übernommen. Verfügbare Anbieterbilder stehen vor den gespeicherten Alternativen.
- 101 direkte Crunchyroll-Bildadressen stammen aus `streamingEpisodes` im [AniList-Datenarchiv](https://github.com/myzert/anidb-offline/tree/68cc78b3b73e712b3f47362b3b3013f8aed509df/data/raw/anime). Sie decken One Piece 62 bis 130 und Naruto Shippuden 1 bis 32 ab.
- Die Kataloge enthalten 1.669 Folgenbilder von TheTVDB aus dem oben genannten Zenshin-Datensatz, teilweise als zweite Quelle. Die Zuordnung berücksichtigt die in der Datenbank fehlende Crossover-Folge One Piece 590, damit die Bilder ab Folge 591 wieder zur fortlaufenden Nummer passen.
- [TMDB-Episodendaten](https://github.com/AnantPlay/android/blob/HEAD/test/fixtures/aio-meta.json) liefern zwei weitere Quellen für One Piece 1 und 2 sowie die Bilder für 1179 und 1180. Für One Piece 590 und 1171 bis 1178 wurden die Metahub-Bildadressen aus der IMDb-Serienkennung und Staffelzählung von [BOAT](https://github.com/wGodfather/BOAT/blob/HEAD/meta/series/tt0388629.json) und [Cinemeta](https://github.com/tult98/should-i-watch-for-netflix/blob/HEAD/tests/fixtures/cinemeta-meta-one-piece-anime.json) abgeleitet.
- Die Datenbankbilder sind den Folgen zugeordnete Standbilder. Ob die Rechteinhaber diese selbst als offizielle Vorschau veröffentlicht haben, ist ungeklärt. Die Entwicklungsumgebung blockierte die Live-Abfrage der Bildserver. Die Adressen und die Zuordnung wurden anhand von Daten geprüft. Erreichbarkeit und Bildinhalt ließen sich nicht einzeln prüfen.

## Lizenzhinweis zu Anime-Kalender DE

    MIT License

    Copyright (c) 2026 Daniel Zaiser

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.
