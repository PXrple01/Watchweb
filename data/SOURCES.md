# Episodenkatalog

Die Watchlist verwendet die fortlaufende japanische TV-Nummer (`n`) und den Tag der japanischen Erstausstrahlung (`date`). Die Staffelgrenzen und die angezeigten Nummern bei Streamingdiensten können abweichen. Zum Beispiel überspringt ein Anbieter möglicherweise eine Crossover-Folge. Jede nummerierte Episode bleibt deshalb im Katalog, einschließlich One Piece 492, 542 und 590. Filme und ausgewählte Specials werden getrennt von der TV-Zählung geführt.

- **Naruto Shippuden** umfasst alle 500 Folgen der TV-Serie von 2007 bis 2017.
- **One Piece** umfasst die Folgen 1 bis 1180, zuletzt ausgestrahlt am 27. September 2026. Spätere Folgen fragt die Seite selbst bei [Animation Digital Network](https://animationdigitalnetwork.com/de/video/561-one-piece) ab, siehe `episodes.js`.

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

- Ein Arc gilt als **Filler-Arc**, wenn er nur aus reinen Fillern besteht. Acht weitere sind in `guides.json` mit `"extra": true` markiert, weil sie laut Fan-Wiki nur im Anime vorkommen, aber einzelne gemischte Folgen enthalten. One Piece: 54–61, 225–226 und 626–628 nach der Liste der [Handlungsbögen](https://onepiece.fandom.com/wiki/Story_Arcs) und der Seite über den [Kanon](https://onepiece.fandom.com/wiki/Canon). Naruto Shippuden: [54–71](https://naruto.fandom.com/wiki/Twelve_Guardian_Ninja_(Arc)), [89–112](https://naruto.fandom.com/wiki/Three-Tails%27_Appearance) und [222–242](https://naruto.fandom.com/wiki/Paradise_Life_on_a_Boat). Bleach: 92–109 und 317–342 nach der [Episodenliste](https://bleach.fandom.com/wiki/Episodes).

## Vorschaubilder

Jede Folge hat eine eigene Liste von Bildadressen in `stills`. Das erste erreichbare Bild wird angezeigt. Die Dateien werden beim Ansehen vom jeweiligen Bildserver geladen. Selbst erstellte Banner und VHS-Motive werden nicht als Folgenbilder verwendet.

- **Naruto Shippuden** verwendet alle 500 Bilder der [offiziellen Episodenliste](https://naruto-official.com/en/anime/naruto2/list). Die offizielle Seite zählt ab Episode 221 bis 720. Kassetto zieht 220 ab, damit „Homecoming“ als erste Folge von Shippuden erscheint.
- **One Piece** verwendet 898 Vorschaubilder der deutschen [ADN-Episodenliste](https://animationdigitalnetwork.com/de/video/561-one-piece) und 279 von [BBC iPlayer](https://www.bbc.co.uk/iplayer/episodes/m0021y5y/one-piece). Die Nummer der Folge ist für die Zuordnung entscheidend, da sich Staffelgrenzen und die Verfügbarkeit einzelner Folgen unterscheiden.
- Bei den drei Crossover-Folgen [492](https://www.tvmaze.com/episodes/256616/one-piece-2011-04-03-the-strongest-tag-team-luffy-and-torikos-hard-struggle), [542](https://www.tvmaze.com/episodes/256666/one-piece-2012-04-08-toriko-x-one-piece-special-team-formation-save-chopper) und [590](https://www.tvmaze.com/episodes/297502/one-piece-2013-04-07-historys-strongest-collaboration-vs-glutton-of-the-sea) stammen die Szenenbilder aus der Episodendatenbank [TVmaze](https://www.tvmaze.com/api#licensing). Für sie ließ sich keine offizielle Anbietervorschau bestätigen.
- Als Ersatzquellen dienen Crunchyroll-Bildadressen aus dem [AniList-Archiv](https://github.com/myzert/anidb-offline/tree/68cc78b3b73e712b3f47362b3b3013f8aed509df/data/raw/anime), TheTVDB über Zenshin, [TheTVDB für Folge 590](https://thetvdb.com/series/one-piece/episodes/4543896) und [Staffel 23](https://thetvdb.com/series/one-piece/seasons/official/23) sowie [TMDB-Episodendaten](https://github.com/AnantPlay/android/blob/HEAD/test/fixtures/aio-meta.json).
- Bei eigenen Serien fragt der Browser [AniList](https://graphql.anilist.co) nach nummerierten Bildern der Streaminganbieter. Ist die Abfrage nicht erreichbar, fehlen Vorschaubilder oder stimmt der Titel nicht überein, bleibt das Filmsymbol sichtbar.

## Weitere Serien, Filme und Sprachen

Die Watchlist umfasst 2.478 reguläre Episoden. Alle englischen Titel von One Piece und Naruto Shippuden kommen aus den zuvor verifizierten AniWorld-Staffellisten. Die Inhaltsangaben der Anbieter werden nicht übernommen.

### Bleach

- [AniWorld](https://aniworld.to/anime/bleach) listet 416 reguläre Folgen. Alle Folgenlinks wurden mit den 17 Staffellisten verglichen. [Staffel 17](https://aniworld.to/anime/bleach/staffel-17) umfasst die 50 Folgen von *Thousand-Year Blood War* und beginnt damit in der Watchlist bei Folge 367.
- Deutsche Folgentitel 1–366 stammen aus [Anime-Kalender DE](https://github.com/derNamenloseDaniel/anime-kalender-de/blob/13f87f2d5f4226ca85580c94b7aa93945b3c378d/public/data/folgen/269.json), englische Titel 1–366 und deutsche Titel 367–416 aus den AniWorld-Staffellisten. Englische Titel 367–416 sind mit [TVmaze](https://www.tvmaze.com/shows/80375/bleach-thousand-year-blood-war/episodes) und der [offiziellen Episodenliste](https://bleach-anime.com/story/) abgeglichen.
- Die japanischen Sendetermine 1–366 nennt [TV Tokyo](https://www.tv-tokyo.co.jp/anime/bleach_2012/episodes/episodes30/index.html). Ab 367 gelten die [japanischen Kalendertage](https://en.wikipedia.org/wiki/Bleach:_Thousand-Year_Blood_War#Episodes). [24:00 Uhr](https://bleach-anime.com/onair/) entspricht 00:00 Uhr am nächsten Tag, etwa beim Finale am 27. Oktober 2026.
- Die Laufzeiten folgen Apples US-Katalog für die englische Fassung. Für die [13 Teile von Bleach](https://itunes.apple.com/lookup?id=1512006856&entity=tvSeason) und die [50 Folgen von Thousand-Year Blood War](https://itunes.apple.com/lookup?id=6836924758&entity=tvEpisode&limit=200) wurde jeweils das Feld `trackTimeMillis` pro Folge auf ganze Sekunden gerundet. Andere Schnittfassungen können abweichen.
- Szenenbilder kommen bei 1–20 von Crunchyroll über das [AniList-Archiv](https://github.com/myzert/anidb-offline/blob/68cc78b3b73e712b3f47362b3b3013f8aed509df/data/raw/anime/anime_0-999.json), bei 21–366 von NTT docomo d Anime Store und ab 367 aus den [Folgenvorschauen der offiziellen Website](https://bleach-anime.com/story/). Als weitere Bildquellen dienen [TV Tokyo](https://www.tv-tokyo.co.jp/anime/bleach_2012/episodes/episodes01/index.html) und dieselben d-Anime-Store-Kataloge für [1–316](https://animestore.docomo.ne.jp/animestore/ci_pc?workId=22051), [317–342](https://animestore.docomo.ne.jp/animestore/ci_pc?workId=25670), [343–366](https://animestore.docomo.ne.jp/animestore/ci_pc?workId=25671) und [367–416](https://animestore.docomo.ne.jp/animestore/ci_pc?workId=25851).

Die Arc-Grenzen folgen [Beebom](https://beebom.com/bleach-arcs-in-order/), ergänzt um den vierten Teil von *Thousand-Year Blood War*. Filler und Mischfolgen entsprechen den Listen für [Bleach](https://www.animefillerlist.com/shows/bleach) und [Thousand-Year Blood War](https://www.animefillerlist.com/shows/bleach-thousand-year-blood-war).

### Hajime no Ippo

- [AniWorld](https://aniworld.to/anime/fighting-spirit) führt die Serie als *Fighting Spirit* mit 75, 26 und 25 TV-Folgen. *Boxer’s Fist* ist dort ein Extra. Die Einordnung als TV-Folge 76 in [Anime Filler List](https://www.animefillerlist.com/shows/fighting-spirit) würde alle folgenden Links verschieben. In der Watchlist ist Nummer 76 der Auftakt von *New Challenger*.
- Englische Titel und Sendedaten kommen aus dem bereits genannten Zenshin-Datensatz, die deutschen Folgenbezeichnungen sind redaktionelle Übersetzungen. Die Primärbilder stammen für Staffel 1 und 3 vom Anbieter Crunchyroll über das AniList-Archiv und für Staffel 2 von [d Anime Store](https://animestore.docomo.ne.jp/animestore/ci_pc?workId=10803). Dessen Kataloge für [Staffel 1](https://animestore.docomo.ne.jp/animestore/ci_pc?workId=20709) und [Staffel 3](https://animestore.docomo.ne.jp/animestore/ci_pc?workId=20859) sowie TheTVDB dienen als Reserve.

### Monster und Fullmetal Alchemist: Brotherhood

- Die deutschen Titel folgen Anime-Kalender DE für [Monster](https://github.com/derNamenloseDaniel/anime-kalender-de/blob/13f87f2d5f4226ca85580c94b7aa93945b3c378d/public/data/folgen/19.json) und [Brotherhood](https://github.com/derNamenloseDaniel/anime-kalender-de/blob/13f87f2d5f4226ca85580c94b7aa93945b3c378d/public/data/folgen/5114.json). Anime Filler List liefert die englischen Namen, Sendetermine und Einstufungen für [Monster](https://www.animefillerlist.com/shows/monster) und [Brotherhood](https://www.animefillerlist.com/shows/fullmetal-alchemist-brotherhood).
- Monster umfasst [74 Folgen](https://aniworld.to/anime/monster) ohne ausgewiesene Filler. Vorschaubilder und Laufzeiten kommen aus den sechs Abschnitten bei [Prime Video](https://www.primevideo.com/region/eu/detail/0P91D7OLMALYW1JQBTNJUCVD42). Für die [64 Folgen von Brotherhood](https://aniworld.to/anime/fullmetal-alchemist-brotherhood) sind die Bilder von Crunchyroll über das [AniList-Archiv](https://github.com/myzert/anidb-offline/blob/68cc78b3b73e712b3f47362b3b3013f8aed509df/data/raw/anime/anime_5000-5999.json) und vom [japanischen Episodenführer](https://www.hagaren.jp/fa/about/) hinterlegt.
- Für Monster, Brotherhood und Hajime no Ippo sind die Abschnitte redaktionell nach Handlungsorten, Ereignissen und Kämpfen gruppiert. Die angezeigten Arc-Namen können je nach Quelle abweichen.

### Shangri-La Frontier, Ao Ashi und The Eminence in Shadow

Die sechs Staffellisten bei AniWorld liefern deutsche und englische Titel und die Zuordnung aller 118 regulären Folgen. Der Abgleich betrifft die Links in den Listen. Die Wiedergabe und die verfügbaren Tonspuren wurden nicht geprüft. Die Arc-Grenzen sind redaktionell nach den offiziellen Episodenbeschreibungen gesetzt. Für jede Folge wurden zwei unterschiedliche Szenenbilder von den offiziellen Serienseiten abgerufen und geprüft. Die Dateien bleiben beim Anbieter. Für die Statistik rechnen wir mit etwa 24 Minuten je Folge.

- [**Shangri-La Frontier**](https://aniworld.to/anime/shangri-la-frontier) hat zweimal 25 Folgen. Die Bilder stammen aus der [offiziellen Episodenliste](https://anime.shangrilafrontier.com/1st2nd/story/). Die [Sendetermine](https://en.wikipedia.org/wiki/List_of_Shangri-La_Frontier_episodes) berücksichtigen die Pause zum Jahreswechsel und den [Rückblick 14,5](https://aniworld.to/anime/shangri-la-frontier/staffel-0/episode-1) vom 14. Januar 2024. Dieser hat einen eigenen Eintrag mit einem übersetzten deutschen Titel. Ctarnidd bleibt als laufender Arc offen. Die [dritte Staffel](https://anime.shangrilafrontier.com/) ist für Januar 2027 angekündigt.
- [**Ao Ashi**](https://aniworld.to/anime/aoashi) hat 24 Folgen in [Staffel 1](https://aoashi-pr.com/season1/story/) und bisher 12 in [Staffel 2](https://aoashi-pr.com/story/). Die Sendetermine stammen aus der [Folgenliste der ersten Staffel](https://www.animefillerlist.com/shows/aoashi) und dem [Sendeplan der zweiten Staffel](https://aoashi-pr.com/onair/). Für die fehlenden deutschen Titel der Folgen 18 und 34–36 stehen eigene Übersetzungen. Die [übrigen zwölf Folgen](https://aoashi-pr.com/news/642/) sind für April 2027 angekündigt.
- [**The Eminence in Shadow**](https://aniworld.to/anime/the-eminence-in-shadow) hat 20 Folgen in [Staffel 1](https://shadow-garden.jp/1st/story/) und 12 in [Staffel 2](https://shadow-garden.jp/story/). Die [Episodenliste](https://en.wikipedia.org/wiki/List_of_The_Eminence_in_Shadow_episodes) liefert die Sendetermine und den korrigierten englischen Titel von Folge 14. Folge 28 (S2E8) ist eine abgeschlossene Zusatzgeschichte nach einer Idee von Daisuke Aizawa. Die Watchlist ordnet sie als überspringbaren Filler-Arc ein. Der [Kinofilm](https://shadow-garden.jp/news/?p=463) ist für Mai 2027 angekündigt.

### Empfohlene Filmreihenfolge und Laufzeiten

Die Filmeinträge in `guides.json` verwenden die tatsächlichen Nummern aus der AniWorld-Filmliste, darunter [One Piece Film Red](https://aniworld.to/anime/one-piece/staffel-0/episode-34) als Eintrag 34. Das Feld `after` bezeichnet einen empfohlenen Anschlusspunkt. Bei alternativen Handlungen und Rückblicken ist eine exakte chronologische Position oft nicht möglich.

- Die Reihenfolge für [One Piece](https://beebom.com/one-piece-movies-in-order/) und [Naruto Shippuden](https://beebom.com/naruto-movies-in-order/) orientiert sich an Beebom. *Stampede* folgt den beiden Brückenfolgen bis 896, *Red* dem Ende von Wano bei 1085 und *The Last* steht direkt vor dem Hochzeits-Arc nach 493. Die vier Bleach-Filme sind nach dem [Anime Filler Guide](https://www.animefillerguide.com/anime/bleach/) einsortiert. Die [drei Ippo-Extras](https://aniworld.to/anime/fighting-spirit/staffel-0) folgen der ersten Staffel.
- [The Sacred Star of Milos](https://www.primevideo.com/region/eu/detail/0FJY5N1623WHV0FG9HJ9XLFCJ0) steht als Empfehlung nach Brotherhood 21. Beim Abgleich enthielten der [AniWorld-Katalog](https://aniworld.to/animes), die [Brotherhood-Specials](https://aniworld.to/anime/fullmetal-alchemist-brotherhood/staffel-0) und die [ältere Serie](https://aniworld.to/anime/fullmetal-alchemist/staffel-0) keinen Milos-Eintrag. *Der Eroberer von Shamballa* ist ein anderer Film. Die Verfügbarkeit bei Prime Video kann je nach Region, Abonnement oder Kauf variieren.
- Die Statistik addiert pro Folge die Anbieterzeit, falls vorhanden. Bei One Piece sind 898 Werte sekundengenau von ADN und 279 minutengenau von BBC iPlayer. Die drei übrigen Folgen sind mit 24 Minuten angesetzt. Die Schätzwerte betragen bei Shippuden 23 Minuten, bei Ippo 24 Minuten in der ersten und 23 in den späteren Staffeln sowie bei Brotherhood 25 Minuten. Die Minutenangaben der Filme sind Richtwerte. Die Watchlist speichert keine gemessenen Wiedergabezeiten.

### Film-Kompass

Die Felder `story`, `arc`, `lead` und `note` beschreiben, was ein Film erzählt. Die Hinweise sind selbst formuliert und verraten keine Handlung.

- **One Piece:** *Abenteuer in Alabasta* fasst den Alabasta-Arc (Folgen 92–130) zusammen. Die [offizielle Seite](https://one-piece.com/news/o20190101_8461/index.html) stellt die „Episode of“-Reihe als Zusammenfassungen in einem Werk vor. Das [Fan-Wiki](https://onepiece.fandom.com/wiki/Episode_of_Arabasta:_The_Desert_Princess_and_the_Pirates) nennt die gestrichenen Figuren und gekürzten Kämpfe. [*Chopper und das Wunder der Winterkirschblüte*](https://onepiece.fandom.com/wiki/Episode_of_Chopper_Plus:_Bloom_in_Winter,_Miracle_Sakura) erzählt den Drumm-Arc (78–91) mit anderer Besetzung neu. Alle übrigen Filme erzählen laut [Kanon-Übersicht](https://onepiece.fandom.com/wiki/Canon) eine eigene Geschichte.
- **Auftaktfolgen** haben [Strong World](https://onepiece.fandom.com/wiki/Little_East_Blue_Arc) (426–429), [Z](https://onepiece.fandom.com/wiki/Z%27s_Ambition_Arc) (575–578), [Gold](https://onepiece.fandom.com/wiki/Silver_Mine_Arc) (747–750), [Stampede](https://onepiece.fandom.com/wiki/Cidre_Guild_Arc) (895–896) und [Red](https://onepiece.fandom.com/wiki/Uta%27s_Past_Arc) (1029–1030). Zu [Hell Verse](https://bleach.fandom.com/wiki/Bleach:_The_Hell_Verse) gehört Bleach 299.
- **Naruto Shippuden:** [*The Last*](https://naruto.fandom.com/wiki/The_Last:_Naruto_the_Movie) gehört zur Haupthandlung und spielt zwischen den Manga-Kapiteln 699 und 700. Die anderen sechs Filme sind eigene Geschichten.
- **Hajime no Ippo:** [*Champion Road*](https://ippo.fandom.com/wiki/Hajime_no_Ippo:_Champion_Road) und *Mashiba vs. Kimura* setzen die erste Staffel fort. [*Boxer’s Fist*](https://aniworld.to/anime/fighting-spirit/staffel-0/episode-3) erzählt, wie Takamura zum Boxen kam.
- **Fullmetal Alchemist: Brotherhood:** [*Der heilige Stern von Milos*](https://fma.fandom.com/wiki/The_Sacred_Star_of_Milos) ist eine eigene Geschichte.

### Anschluss im Manga

Das Feld `manga` in `guides.json` sagt der Anschlusskarte, wo die Geschichte nach der letzten Folge weitergeht. Eingetragen ist nur, was zwei Quellen gleich angeben oder was sich aus einer Kapitelliste ergibt.

- **One Piece:** Folge 1180 entspricht Kapitel 1150, weiter geht es mit 1151. Belegt durch [Dexerto](https://www.dexerto.fr/anime/one-piece-episode-1180-final-elbaph-saison-1-informations-1659498/) und das Fan-Wiki zu [Folge 1180](https://onepiece.fandom.com/wiki/Episode_1180) und [Kapitel 1150](https://onepiece.fandom.com/wiki/Chapter_1150).
- **Hajime no Ippo:** Die dritte Staffel endet vor Kapitel 558, siehe [Anime Filler Guide](https://www.animefillerguide.com/anime/hajime-no-ippo/) und [MangaShed](https://mangashed.com/where-does-the-hajime-no-ippo-anime-end-in-the-manga/).
- **Naruto Shippuden:** Folge 500 endet mit Kapitel 699. Kapitel 700, der Epilog, kommt laut [Fan-Wiki](https://naruto.fandom.com/wiki/Naruto_Uzumaki!!_(episode)) nur mit seiner letzten Seite vor, ebenso [My Anime Pulse](https://myanimepulse.com/manga-after-anime/naruto-shippuden).
- **Bleach:** Der vierte Teil von *Thousand-Year Blood War* erzählt den Manga bis zum letzten [Kapitel 686](https://sportskeeda.com/anime/how-many-manga-chapters-bleach-tybw-part-4-need-cover-explained), siehe auch [VIZ](https://www.viz.com/blog/posts/where-to-watch-bleach-thousand-year-blood-war-part-4). Einzelne Szenen sind im Anime anders oder neu.
- **Monster:** Die 74 Folgen erzählen alle [162 Kapitel](https://obluda.fandom.com/wiki/Monster_(Anime)).
- **Fullmetal Alchemist: Brotherhood:** Folge 64 erzählt das letzte [Kapitel 108](https://fma.fandom.com/wiki/Chapter_108:_Journey%27s_End).
- **Shangri-La Frontier** endet vorerst bei Kapitel 126. Der [Anime Filler Guide](https://www.animefillerguide.com/anime/shangri-la-frontier/) ordnet allen 50 Folgen Manga-Kapitel zu und empfiehlt den Einstieg bei Kapitel 127.
- **Ao Ashi** adaptiert laut [Kapitelliste](https://www.animefillerguide.com/anime/ao-ashi/) in Folge 36 die ersten neun Seiten von Kapitel 170. Weiter geht es auf Seite 10. Der Manga endet mit Kapitel 410.
- **The Eminence in Shadow** hat neben der Romanvorlage eine Manga-Fassung. Im Anschluss an Staffel 2 empfiehlt sich der Anfang von [Band 12 bei Yen Press](https://yenpress.com/titles/9798855408256-the-eminence-in-shadow-vol-12-manga). Die Leseprobe nennt Kapitel 46 als erstes Kapitel.

### Gestaltung von Shangri-La Frontier, Ao Ashi und The Eminence in Shadow

Die neun Panoramen entstanden mit einem Bildmodell. Für die Bewegung liegen Vorder- und Hintergrund getrennt unter `depth/`. Die Kassetten, Schriftzüge, 3D-Objekte und Karten sind eigene Entwürfe. Die Karten ordnen die Orte nach dem Verlauf der Arcs an. Die offiziellen Episodenbilder stammen von den oben genannten Serienseiten.

### Banner und Wortmarken von Bleach, Hajime no Ippo, Monster und Fullmetal Alchemist: Brotherhood

Die Motive sind getrennt von Episodenbildern gespeichert. Quellen sind Netflix, TheTVDB und TMDB. Die Verfügbarkeit eines Bildes belegt keine Veröffentlichungslizenz.

- bleach · [Logo](https://occ-0-4249-2774.1.nflxso.net/dnm/api/v6/S4oi7EPZbv2UEPaukW54OORa0S8/AAAABQQR11Vk2AAz6PXwMft-d3972c2hiaua-lJc4tfkoLAqvmzkVlhMKEv0BxKFHqdP-HT4YXlSCzL7-JdU6Xl13gAQwfvgjnRtwA.png?r=2c6) · [Banner 1](https://occ-0-4249-2774.1.nflxso.net/dnm/api/v6/MgXQGyNr1xbI8tJSYiMWv5kXg5g/AAAABWuAEQn0_jFaugN8GKE3lAukpgrBfA9SIr7jjVjqCPQM2rcoS3cgIiiLddW1K19Lz-qQtOyx2XgYSuxqKCDyiGp5zfFQvlTespAPoHlP4t0C2jsNTqQw_aXLNA.jpg?r=6e6) · [Banner 2](https://artworks.thetvdb.com/banners/fanart/original/74796-1.jpg) · [Banner 3](https://artworks.thetvdb.com/banners/fanart/original/74796-3.jpg)
- ippo · [Logo](https://occ-0-4249-2774.1.nflxso.net/dnm/api/v6/S4oi7EPZbv2UEPaukW54OORa0S8/AAAABZKGZkdH2eTQCYU0d267z56YZ2nob9v6A4t-q4jvwe0GhGKFDd5V_Dx8NDQs0x6FhsOMwtjxyGeniyAquwXSpYx8XVNwcQKUC4I.png?r=7a5) · [Banner 1](https://occ-0-4249-2774.1.nflxso.net/dnm/api/v6/MgXQGyNr1xbI8tJSYiMWv5kXg5g/AAAABTQ7XGZR4l83UHpH_rVBNan4a4EOi_ZnstvKnIyiFjRctAAh4tACBfVrQpaA7YSXE0iQ863J5IzU8dwBvGDiMiqo6k6YPgu-PNM0WHUWiWDLUbAfHOpwlzD6bQ.jpg?r=fb3) · [Banner 2](https://artworks.thetvdb.com/banners/fanart/original/79685-2.jpg) · [Banner 3](https://artworks.thetvdb.com/banners/v4/series/79685/backgrounds/63b5c52fc6f7a.jpg)
- monster · [Logo](https://occ-0-4249-2774.1.nflxso.net/dnm/api/v6/S4oi7EPZbv2UEPaukW54OORa0S8/AAAABZOfPZ0ncXWneghdsheRGR-Tg9K8zRi9mHv-Yco-caaX2S2QIyNYsC_CpDlbOemEsRIDWfgaUqanAT3kUpYVAKQYB-6yaGx7Q8M.png?r=42a) · [Banner 1](https://artworks.thetvdb.com/banners/fanart/original/74599-3.jpg) · [Banner 2](https://image.tmdb.org/t/p/original/rpcxkpawHOWo8390zurKjOcqaGM.jpg) · [Banner 3](https://artworks.thetvdb.com/banners/v4/series/74599/backgrounds/67e9b90406ab1.jpg)
- fmab · [Logo](https://occ-0-4249-2774.1.nflxso.net/dnm/api/v6/S4oi7EPZbv2UEPaukW54OORa0S8/AAAABbjJN4sNEYXoPbhoDbnxLIfR8LVL11Fn7DuWzS0h6zHHYy6mVV_fUGUtkzqqW2bFkwIG4rz9pKYg2yaw-QuO2dDR26k20jxGT0Q.png?r=72e) · [Banner 1](https://artworks.thetvdb.com/banners/fanart/original/85249-11.jpg) · [Banner 2](https://occ-0-4249-2774.1.nflxso.net/dnm/api/v6/MgXQGyNr1xbI8tJSYiMWv5kXg5g/AAAABd_xxaznuKdE_cRkPeoxg7ATAN3rmaub2Au7y9alI4dWWk7AItv9KRDdivfeJ10aSogLmZZ7qJ_xheIBQ8_2ew74wvr9O2N-scWEBTh3AtkR6ncclaLs73JF_A.jpg?r=603) · [Banner 3](https://artworks.thetvdb.com/banners/fanart/original/85249-15.jpg)

## Manga

`manga.json` enthält je Manga den Pfadnamen bei MangaKatana, das Land, das Erscheinungsjahr, die Kapitelnummern, die Titel der Kapitel, die dort einen haben, die Erscheinungstage der letzten Kapitel und die gedruckten Bände. Der Link zu einem Kapitel lautet `/manga/{slug}/c{nummer}`. Es werden keine Seiten, Cover oder Vorschaubilder von dort übernommen.

- Die Kapitelnummern und Titel stammen aus den Verzeichnissen von [Blue Lock](https://mangakatana.com/manga/blue-lock.22750), [Pick Me Up](https://mangakatana.com/manga/pick-me-up.26669) und [Overgeared](https://mangakatana.com/manga/overgeared-team-argo.24404), Stand 23. Dezember 2026. Zwischenkapitel wie 58.5 stehen an ihrer Stelle. Blue Lock 288 gibt es nur geteilt als 288.1 und 288.2.
- Spätere Kapitel findet ein kleiner Helfer auf GitHub. Er öffnet alle drei Stunden die drei Verzeichnisse und notiert Nummer, Titel und Datum im Zweig `chapters`, siehe [README](../README.md#neue-folgen-und-kapitel). Die [Regeln für Programme](https://mangakatana.com/robots.txt) der Seite erlauben das (Stand 23. Dezember 2026).
- Bände und Cover, die noch nicht im Katalog stehen, sucht derselbe Helfer: Bände, Kapitel, Erscheinungstag und ISBN in den Artikeln der englischen [Wikipedia](https://en.wikipedia.org), sonst Bände, ISBN und Erscheinungstag beim Verlag [Yen Press](https://yenpress.com), die Kennung des Covers bei [Google Books](https://books.google.com). Er liest langsam, eine Seite nach der anderen, und stellt sich mit einem allgemeinen Namen vor. Das passt zu den Regeln für Programme von [Wikipedia](https://wikitech.wikimedia.org/wiki/Robot_policy), [Yen Press](https://yenpress.com/robots.txt) und [Google Books](https://books.google.com/robots.txt) (Stand 25. Dezember 2026). Was er findet, sieht vorher niemand an. Er nimmt nur Bücher mit der ISBN aus der Quelle und nur Bilder in der Form eines Buchdeckels.
- Die sieben Arcs von **Blue Lock** folgen dem [Reading Guide von Chapterbrief](https://www.chapterbrief.net/blog/blue-lock-reading-guide) und der [Arc-Liste von Beebom](https://beebom.com/blue-lock-arcs-list/amp/). Die deutschen Namen sind eigene Übersetzungen. Die U-20-Weltmeisterschaft ab Kapitel 303 ist noch offen.
- Für **Pick Me Up** und **Overgeared** nennt keine der gefundenen Quellen verlässliche Kapitelgrenzen. Deshalb stehen dort neutrale Etappen mit je 40 Kapiteln.
- Welche Kapitel in welchem **Band** sind, Stand 25. Dezember 2026:
  - **Blue Lock:** japanische Ausgabe, 41 Bände, nach der [Kapitelliste bei Wikipedia](https://en.wikipedia.org/wiki/List_of_Blue_Lock_chapters). Band 41 nennt auch [Hello Minju](https://www.hellominju.com/2026/08/BlueLock-Vol41.html).
  - **Pick Me Up:** koreanische Ausgabe, 6 Bände, nach den Inhaltsverzeichnissen beim Buchhändler Yes24: Band [1](https://www.yes24.com/product/goods/163132956), [2](https://www.yes24.com/product/goods/169621572), [3](https://www.yes24.com/product/goods/177860272), [4](https://www.yes24.com/product/goods/189653300), [5](https://www.yes24.com/product/goods/196013514) und [6](https://www.yes24.com/product/goods/199205339). Eine andere Ausgabe wurde nicht gefunden.
  - **Overgeared:** nur die Bände 1 bis 3. Ihre Kapitel nennt das [französische Fan-Wiki](https://overgeared.fandom.com/fr/wiki/Overgeared_(Manhwa_2020)), gelesen in der Zusammenfassung einer Suchmaschine. Nach den Beschreibungen der Verlage erzählen die Bände der [französischen](https://www.pika.fr/livre/overgeared-t01-9782811699543/), der [deutschen](https://www.manga-passion.de/editions/4549/overgeared) und der [englischen Ausgabe](https://yenpress.com/series/overgeared) dieselben Teile der Geschichte. Für die Bände ab 4 fand sich keine Quelle. Sie stehen mit ihrem Cover in der Reihe, und darunter steht „Kapitel offen“.
- Den **nächsten Band** nennen dieselben Quellen, Stand 25. Dezember 2026: Blue Lock 42 am 15. Januar 2027 nach der [Kapitelliste bei Wikipedia](https://en.wikipedia.org/wiki/List_of_Blue_Lock_chapters), Overgeared 13 am 9. März 2027 nach der [Seite des Verlags](https://yenpress.com/titles/9798400905490-overgeared-vol-13). Overgeared 12 ist dort seit dem 24. November 2026 [erschienen](https://yenpress.com/titles/9798400905476-overgeared-vol-12), bei Google Books hat er noch kein Cover.
- Die **Cover der Bände** zeigt [Google Books](https://books.google.com). Im Katalog stehen in `covers` nur die Kennungen der Bücher dort, jede davon wurde mit dem Bild verglichen. Der Browser lädt die Bilder direkt von Google, sie werden weder verändert noch hier gespeichert, und die Seite nennt und verlinkt die Quelle, wie es die [Regeln von Google Books](https://developers.google.com/books/branding) verlangen. Die Cover gehören den Verlagen und Zeichnern. Wer ein Cover entfernt haben möchte, kann sich über die [Issues dieses Projekts](https://github.com/PXrple01/Watchweb/issues) melden. Zu Pick Me Up hat Google Books keine Cover.
- Land und Erscheinungsjahr stammen von [AniList](https://anilist.co). Die Lesezeit von fünf Minuten pro Kapitel ist eine Schätzung.
- Alle anderen Cover, die Banner, Schriftzüge, Kapitelseiten und 3D-Objekte sind eigene Entwürfe, siehe [Bildrezept](../artwork/manga-bilder.md).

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

## Was bisher geschah

Die Rückblicke verwenden die vorhandenen Szenenbilder der jeweiligen Episode. Die Manga zeigen typografische Kapitelkarten. Ihre Texte beziehen sich auf den Verlauf bis zur gedruckten Kapitelnummer und können mehrere Kapitel zusammenfassen.

In `previously.json` trägt jeder aus der englischsprachigen Wikipedia abgeleitete Eintrag als dritten Wert die Versionsnummer seines Artikels. Die Rechte an diesen Texten liegen bei den jeweiligen Autorinnen und Autoren der Wikipedia. Die Auszüge wurden ausgewählt, gekürzt, teils umformuliert und ins Deutsche übersetzt, unter anderem mit Argos Translate und OPUS-MT. Die bearbeiteten Passagen stehen ebenfalls unter [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Die Links führen zur verwendeten Fassung und zur Versionsgeschichte.

- [Bleach season 1](https://en.wikipedia.org/wiki/Special:PermanentLink/1383636314) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_1&action=history))
- [Bleach season 2](https://en.wikipedia.org/wiki/Special:PermanentLink/1374151530) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_2&action=history))
- [Bleach season 3](https://en.wikipedia.org/wiki/Special:PermanentLink/1373568897) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_3&action=history))
- [Bleach season 4](https://en.wikipedia.org/wiki/Special:PermanentLink/1340342924) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_4&action=history))
- [Bleach season 5](https://en.wikipedia.org/wiki/Special:PermanentLink/1342183266) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_5&action=history))
- [Bleach season 6](https://en.wikipedia.org/wiki/Special:PermanentLink/1381426700) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_6&action=history))
- [Bleach season 7](https://en.wikipedia.org/wiki/Special:PermanentLink/1370952219) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_7&action=history))
- [Bleach season 8](https://en.wikipedia.org/wiki/Special:PermanentLink/1372035980) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_8&action=history))
- [Bleach season 9](https://en.wikipedia.org/wiki/Special:PermanentLink/1340342997) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_9&action=history))
- [Bleach season 10](https://en.wikipedia.org/wiki/Special:PermanentLink/1373435343) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_10&action=history))
- [Bleach season 11](https://en.wikipedia.org/wiki/Special:PermanentLink/1373435350) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_11&action=history))
- [Bleach season 12](https://en.wikipedia.org/wiki/Special:PermanentLink/1320566633) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_12&action=history))
- [Bleach season 13](https://en.wikipedia.org/wiki/Special:PermanentLink/1372075085) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_13&action=history))
- [Bleach season 14](https://en.wikipedia.org/wiki/Special:PermanentLink/1373117203) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_14&action=history))
- [Bleach season 15](https://en.wikipedia.org/wiki/Special:PermanentLink/1372075103) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_15&action=history))
- [Bleach season 16](https://en.wikipedia.org/wiki/Special:PermanentLink/1377415717) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_16&action=history))
- [Bleach season 17](https://en.wikipedia.org/wiki/Special:PermanentLink/1393547287) ([Autoren](https://en.wikipedia.org/w/index.php?title=Bleach_season_17&action=history))
- [List of Fullmetal Alchemist: Brotherhood episodes](https://en.wikipedia.org/wiki/Special:PermanentLink/1393258625) ([Autoren](https://en.wikipedia.org/w/index.php?title=List_of_Fullmetal_Alchemist:_Brotherhood_episodes&action=history))
- [List of Monster episodes](https://en.wikipedia.org/wiki/Special:PermanentLink/1388333247) ([Autoren](https://en.wikipedia.org/w/index.php?title=List_of_Monster_episodes&action=history))
- [List of Shangri-La Frontier episodes](https://en.wikipedia.org/wiki/Special:PermanentLink/1379400444) ([Autoren](https://en.wikipedia.org/w/index.php?title=List_of_Shangri-La_Frontier_episodes&action=history))
- [Naruto: Shippuden season 1](https://en.wikipedia.org/wiki/Special:PermanentLink/1380265567) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_1&action=history))
- [Naruto: Shippuden season 2](https://en.wikipedia.org/wiki/Special:PermanentLink/1380266073) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_2&action=history))
- [Naruto: Shippuden season 3](https://en.wikipedia.org/wiki/Special:PermanentLink/1380266092) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_3&action=history))
- [Naruto: Shippuden season 4](https://en.wikipedia.org/wiki/Special:PermanentLink/1380266102) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_4&action=history))
- [Naruto: Shippuden season 5](https://en.wikipedia.org/wiki/Special:PermanentLink/1380266126) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_5&action=history))
- [Naruto: Shippuden season 6](https://en.wikipedia.org/wiki/Special:PermanentLink/1380155553) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_6&action=history))
- [Naruto: Shippuden season 7](https://en.wikipedia.org/wiki/Special:PermanentLink/1380155797) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_7&action=history))
- [Naruto: Shippuden season 8](https://en.wikipedia.org/wiki/Special:PermanentLink/1380156076) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_8&action=history))
- [Naruto: Shippuden season 9](https://en.wikipedia.org/wiki/Special:PermanentLink/1380156504) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_9&action=history))
- [Naruto: Shippuden season 10](https://en.wikipedia.org/wiki/Special:PermanentLink/1380156685) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_10&action=history))
- [Naruto: Shippuden season 11](https://en.wikipedia.org/wiki/Special:PermanentLink/1380157022) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_11&action=history))
- [Naruto: Shippuden season 12](https://en.wikipedia.org/wiki/Special:PermanentLink/1380264906) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_12&action=history))
- [Naruto: Shippuden season 13](https://en.wikipedia.org/wiki/Special:PermanentLink/1380157266) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_13&action=history))
- [Naruto: Shippuden season 14](https://en.wikipedia.org/wiki/Special:PermanentLink/1380264919) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_14&action=history))
- [Naruto: Shippuden season 15](https://en.wikipedia.org/wiki/Special:PermanentLink/1380157881) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_15&action=history))
- [Naruto: Shippuden season 16](https://en.wikipedia.org/wiki/Special:PermanentLink/1372251297) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_16&action=history))
- [Naruto: Shippuden season 17](https://en.wikipedia.org/wiki/Special:PermanentLink/1372251305) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_17&action=history))
- [Naruto: Shippuden season 18](https://en.wikipedia.org/wiki/Special:PermanentLink/1372251314) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_18&action=history))
- [Naruto: Shippuden season 19](https://en.wikipedia.org/wiki/Special:PermanentLink/1379268473) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_19&action=history))
- [Naruto: Shippuden season 20](https://en.wikipedia.org/wiki/Special:PermanentLink/1373501631) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_20&action=history))
- [Naruto: Shippuden season 21](https://en.wikipedia.org/wiki/Special:PermanentLink/1379269036) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_21&action=history))
- [Naruto: Shippuden season 22](https://en.wikipedia.org/wiki/Special:PermanentLink/1365469345) ([Autoren](https://en.wikipedia.org/w/index.php?title=Naruto:_Shippuden_season_22&action=history))
- [One Piece season 1](https://en.wikipedia.org/wiki/Special:PermanentLink/1392915844) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_1&action=history))
- [One Piece season 2](https://en.wikipedia.org/wiki/Special:PermanentLink/1379271254) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_2&action=history))
- [One Piece season 3](https://en.wikipedia.org/wiki/Special:PermanentLink/1379271268) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_3&action=history))
- [One Piece season 4](https://en.wikipedia.org/wiki/Special:PermanentLink/1381362038) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_4&action=history))
- [One Piece season 5](https://en.wikipedia.org/wiki/Special:PermanentLink/1383937205) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_5&action=history))
- [One Piece season 6](https://en.wikipedia.org/wiki/Special:PermanentLink/1386450757) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_6&action=history))
- [One Piece season 7](https://en.wikipedia.org/wiki/Special:PermanentLink/1373082816) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_7&action=history))
- [One Piece season 8](https://en.wikipedia.org/wiki/Special:PermanentLink/1379271323) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_8&action=history))
- [One Piece season 9](https://en.wikipedia.org/wiki/Special:PermanentLink/1383346349) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_9&action=history))
- [One Piece season 10](https://en.wikipedia.org/wiki/Special:PermanentLink/1373828057) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_10&action=history))
- [One Piece season 11](https://en.wikipedia.org/wiki/Special:PermanentLink/1379271191) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_11&action=history))
- [One Piece season 12](https://en.wikipedia.org/wiki/Special:PermanentLink/1388361246) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_12&action=history))
- [One Piece season 13](https://en.wikipedia.org/wiki/Special:PermanentLink/1373741418) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_13&action=history))
- [One Piece season 14](https://en.wikipedia.org/wiki/Special:PermanentLink/1386316334) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_14&action=history))
- [One Piece season 15](https://en.wikipedia.org/wiki/Special:PermanentLink/1382420591) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_15&action=history))
- [One Piece season 16](https://en.wikipedia.org/wiki/Special:PermanentLink/1382420631) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_16&action=history))
- [One Piece season 17](https://en.wikipedia.org/wiki/Special:PermanentLink/1374705858) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_17&action=history))
- [One Piece season 18](https://en.wikipedia.org/wiki/Special:PermanentLink/1379271242) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_18&action=history))
- [One Piece season 19](https://en.wikipedia.org/wiki/Special:PermanentLink/1392351311) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_19&action=history))
- [One Piece season 20](https://en.wikipedia.org/wiki/Special:PermanentLink/1392955057) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_20&action=history))
- [One Piece season 21](https://en.wikipedia.org/wiki/Special:PermanentLink/1387794333) ([Autoren](https://en.wikipedia.org/w/index.php?title=One_Piece_season_21&action=history))
- [List of The Eminence in Shadow episodes](https://en.wikipedia.org/wiki/Special:PermanentLink/1374413485) ([Autoren](https://en.wikipedia.org/w/index.php?title=List_of_The_Eminence_in_Shadow_episodes&action=history))
