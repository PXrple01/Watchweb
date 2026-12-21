# Episodenkatalog

Die Watchlist verwendet die fortlaufende japanische TV-Nummer (`n`) und den Tag der japanischen Erstausstrahlung (`date`). Die Staffelgrenzen und die angezeigten Nummern bei Streamingdiensten können abweichen. Zum Beispiel überspringt ein Anbieter möglicherweise eine Crossover-Folge. Jede nummerierte Episode bleibt deshalb im Katalog, einschließlich One Piece 492, 542 und 590. Filme und separat gezählte Specials sind ausgenommen.

- **Naruto Shippuden** umfasst alle 500 Folgen der TV-Serie von 2007 bis 2017.
- **One Piece** umfasst die Folgen 1 bis 1180, zuletzt ausgestrahlt am 27. September 2026. Der Katalog ist ein lokaler Stand und wird bei neuen Folgen manuell ergänzt.

## Quellen

- [Anime-Kalender DE](https://anime-kalender.de/) von Daniel Zaiser liefert die deutschen Titel für [Naruto Shippuden](https://github.com/derNamenloseDaniel/anime-kalender-de/blob/13f87f2d5f4226ca85580c94b7aa93945b3c378d/public/data/folgen/1735.json) und [One Piece](https://github.com/derNamenloseDaniel/anime-kalender-de/blob/13f87f2d5f4226ca85580c94b7aa93945b3c378d/public/data/folgen/21.json). HTML-Sonderzeichen wurden aufgelöst und Leerzeichen vereinheitlicht. Ein deutscher Titel belegt keine deutsche Tonspur.
- [AniDB über Zenshin](https://github.com/hitarth-gg/zenshin-API/tree/b04df37275ea1816ae35a91437a50022ee36f663) liefert die Sendetermine aus dem Feld `airdate` der regulären Episoden für Naruto Shippuden (AniDB 4880) und One Piece (AniDB 69) bis Folge 1155. Für Naruto Shippuden 169 gilt der TVDB-Termin aus demselben Datensatz (22. Juli 2010), weil der AniDB-Eintrag die Folge vor ihrer Vorgängerin datiert. Der deutsche Katalog wiederholt bei One Piece 838 den Titel von 837.
- [Bangumi](https://bgm.tv/subject/602059/ep) liefert die Sendetermine für One Piece 1156 bis 1180 aus dem [Archiv vom 15. Dezember 2026](https://github.com/bangumi/Archive/releases/tag/archive), Datensatz 602059. Die Sendetermine 1156 bis 1172 stimmen mit AniDB überein.
- Die deutschen Titel von One Piece 838 und 1174 bis 1180 stammen von [Animation Digital Network](https://animationdigitalnetwork.com/de/video/561-one-piece). Die Gesamtzahlen beider Serien wurden mit [Ani Dub Sub List](https://github.com/thaware12/ani-dub-sub-list/blob/839298789f0b2955f10009c765548ff3b2c2ab42/data/progress.json) abgeglichen.

## AniWorld-Zuordnung

`aniworld.json` enthält pro Serie den URL-Namen und die Anzahl der Folgen je Staffel. Beide Nummern im Pfad `/anime/{slug}/staffel-{s}/episode-{e}` beginnen bei 1. Für One Piece liegen beispielsweise 195 Folgen in den ersten sechs Staffeln. Folge 200 gehört damit zu Staffel 7, Episode 5 („Die Rettungsaktion“).

- Die [Staffelzählung von Johannes7k75](https://github.com/Johannes7k75/tampermonkey-user-scripts/blob/0239af86d5b6c377b801de8c233b3320b23b011d/Filler-Scraper/fillers.json) basiert auf der [Anzahl der bei AniWorld gelisteten Folgen je Staffel](https://github.com/Johannes7k75/tampermonkey-user-scripts/blob/0239af86d5b6c377b801de8c233b3320b23b011d/Filler-Scraper/index.ts#L178-L191). Die berechneten Staffel- und Folgenpaare stimmen für alle 500 Folgen von Naruto Shippuden und die ersten 1152 Folgen von One Piece mit diesem Stand vom 10. Dezember 2025 überein. Maßgeblich ist die fortlaufende Nummer. Sendetermine in dieser Vergleichsliste weichen bei 19 One-Piece-Folgen vom Katalog ab.
- Die archivierte [AniWorld-Startseite vom 23. Dezember 2025](https://github.com/andreeaplaton20/WorkerPool/blob/85a813cb52cdd48cf1b566d1b44771c334faf781/data/2025-12-23/de/20_aniworld.to.html#L614-L620) führt One Piece 1154 als S22E66. Die [Testdaten von AniLoader](https://github.com/WimWamWom/AniLoader/blob/685ff7c26b63bebc756c1400a78e5424e9f1101b/tests/test_episode_numbering.py#L210-L218) nennen One Piece 1176 als S23E21, dazu Naruto Shippuden [33 als S2E1](https://github.com/WimWamWom/AniLoader/blob/685ff7c26b63bebc756c1400a78e5424e9f1101b/tests/test_episode_numbering.py#L98-L107) und [180 als S9E5](https://github.com/WimWamWom/AniLoader/blob/685ff7c26b63bebc756c1400a78e5424e9f1101b/tests/test_episode_numbering.py#L149-L156). Für One Piece 1153 bis 1180 wurde die Nummerierung ab diesen Anhaltspunkten fortgeschrieben. Staffel 23 beginnt damit bei Folge 1156.
- Die 1.680 erzeugten Folgenpfade wurden mit den Links in allen 43 Staffellisten von [One Piece](https://aniworld.to/anime/one-piece) und [Naruto Shippuden](https://aniworld.to/anime/naruto-shippuden) abgeglichen. Die einzelnen Zielseiten wurden stichprobenartig geprüft, darunter [One Piece 200](https://aniworld.to/anime/one-piece/staffel-7/episode-5) und [Naruto Shippuden 500](https://aniworld.to/anime/naruto-shippuden/staffel-20/episode-87). Die Wiedergabe und die verfügbaren Tonspuren wurden nicht geprüft.

## Arcs und Filler

Die Daten in `guides.json` verwenden dieselben fortlaufenden Folgenzahlen wie der Episodenkatalog. Die Einteilung in Filler und gemischte Folgen stammt aus redaktionellen und gemeinschaftlich gepflegten Listen. Andere Listen können einzelne Folgen anders einordnen.

- Bei **Naruto Shippuden** entsprechen die 29 Abschnitte der [deutschen Episodenübersicht von Naruto Official](https://naruto-official.com/de/anime/naruto2/list). Wie bei den Bildern wird die offizielle Folgenzahl um 220 verringert. [Anime Filler List](https://www.animefillerlist.com/shows/naruto-shippuden) kennzeichnet 203 Folgen als „Filler“ und 64 als „Mixed Canon/Filler“.
- Bei **One Piece** orientieren sich die 59 Abschnitte an der [Arc-Übersicht von Beebom](https://beebom.com/one-piece-arcs-in-order/). Eigene Nebenhandlungen und Crossover sind teilweise separat bewertbar. Einzelne Rückblicke und Filler zählen sonst zum umgebenden Arc. Unterbrochene Arcs führen alle zugehörigen Bereiche zusammen, sodass jede Folge genau einmal vorkommt. Elbaph ab Folge 1156 ist noch offen.
- [Anime Filler List für One Piece](https://www.animefillerlist.com/shows/one-piece) weist bis Folge 1168 insgesamt 94 Filler und 43 gemischte Folgen aus. Für Folgen 1169 bis 1180 wurde der [Anime Filler Guide](https://www.animefillerguide.com/2019/06/one-piece-filler-list.html) herangezogen. Dort waren für diesen Bereich keine zusätzlichen Filler ausgewiesen.

## Vorschaubilder

Jede Folge hat eine eigene Liste von Bildadressen in `stills`. Das erste erreichbare Bild wird angezeigt. Die Dateien werden beim Ansehen vom jeweiligen Bildserver geladen. Selbst erstellte Banner und VHS-Motive werden nicht als Folgenbilder verwendet.

- **Naruto Shippuden** verwendet alle 500 Bilder der [offiziellen Episodenliste](https://naruto-official.com/en/anime/naruto2/list). Die offizielle Seite zählt ab Episode 221 bis 720. Kassetto zieht 220 ab, damit „Homecoming“ als erste Folge von Shippuden erscheint.
- **One Piece** verwendet 898 Vorschaubilder der deutschen [ADN-Episodenliste](https://animationdigitalnetwork.com/de/video/561-one-piece) und 279 von [BBC iPlayer](https://www.bbc.co.uk/iplayer/episodes/m0021y5y/one-piece). Die Nummer der Folge ist für die Zuordnung entscheidend, da sich Staffelgrenzen und die Verfügbarkeit einzelner Folgen unterscheiden.
- Bei den drei Crossover-Folgen [492](https://www.tvmaze.com/episodes/256616/one-piece-2011-04-03-the-strongest-tag-team-luffy-and-torikos-hard-struggle), [542](https://www.tvmaze.com/episodes/256666/one-piece-2012-04-08-toriko-x-one-piece-special-team-formation-save-chopper) und [590](https://www.tvmaze.com/episodes/297502/one-piece-2013-04-07-historys-strongest-collaboration-vs-glutton-of-the-sea) stammen die Szenenbilder aus der Episodendatenbank [TVmaze](https://www.tvmaze.com/api#licensing). Für sie ließ sich keine offizielle Anbietervorschau bestätigen.
- Als Ersatzquellen dienen Crunchyroll-Bildadressen aus dem [AniList-Archiv](https://github.com/myzert/anidb-offline/tree/68cc78b3b73e712b3f47362b3b3013f8aed509df/data/raw/anime), TheTVDB über Zenshin, [TheTVDB für Folge 590](https://thetvdb.com/series/one-piece/episodes/4543896) und [Staffel 23](https://thetvdb.com/series/one-piece/seasons/official/23) sowie [TMDB-Episodendaten](https://github.com/AnantPlay/android/blob/HEAD/test/fixtures/aio-meta.json).
- Bei eigenen Serien fragt der Browser [AniList](https://graphql.anilist.co) nach nummerierten Bildern der Streaminganbieter. Ist die Abfrage nicht erreichbar, fehlen Vorschaubilder oder stimmt der Titel nicht überein, bleibt das Filmsymbol sichtbar.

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
