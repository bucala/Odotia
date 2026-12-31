# ODOTIA - Game Design & Dev Spec

Tento súbor slúži ako hlavný kontext pre vývoj hry **Odotia** v prostredí Claude Code.

## 1. Prehľad projektu
* **Názov hry:** Odotia
* **Žáner:** Stredoveká fantasy akčná RPG / príbehovka
* **Pohľad kamery:** 3rd-person (pohľad tretej osoby)
* **Vizuálny štýl:** Realistická 3D grafika (stredoveké kráľovstvo v horách)
* **Core Loop:** Prieskum sveta -> Dialógy & Questy -> Dynamické boje s tímom -> Vylepšovanie / Postup príbehom.
* **Konce hry:** 6 možných záverov podľa rozhodnutí, zachránených ľudí a výsledku finálneho súboja (texty v `src/data/endings.json`):
  1. `WEDDING_ENDING`: Srdce hlasov padlo a Belle s Gadinom majú svadbu (iba za Belle alebo Gadina s naplnenou láskou).
  2. `GOOD_ENDING`: Výhra a oslobodenie kráľovstva.
  3. `SACRIFICE_ENDING`: Hrdina ostane dole strážiť Srdce hlasov.
  4. `SHADOW_ENDING`: Smilenus padol, ale Tmar pod podsvetím ostal.
  5. `DARK_ENDING`: Prijatie Tmarovej ponuky.
  6. `BAD_ENDING`: Podmanenie sa a krutá prehra.

---

## 2. Architektúra tímu a postáv
Hra sa sústredí na 4-člennú partiu (**Belle, Gadin, Mussuh + Pirri**). Hráč si na začiatku vyberie **1 hrateľnú postavu**. Zvyšné 2 hlavné postavy + mačka Pirri sú ovládané AI ako spoločníci (companions).

### Hrateľné postavy (Playable Characters)

#### 1. Gadin (Modrý rytier)
* **Pohlavie:** Muž
* **Zbraň:** Diamantový meč
* **Klasické útoky:**
  * `bodnutie` (rýchly priamy útok)
  * `drvivy_sek` (silný útok zhora)
  * `hodenie_meca` (útok na diaľku s návratom meča)
* **Bonusová abilita:** `superrychlost` (krátkodobý buff rýchlosti pohybu a útoku)
* **Obrana:** `stit` (blokovanie poškodenia)
* **Super útok:** `rozziarenie_meca_a_stitu` (AoE oslepenie / masívny buff poškodenia a obrany)

#### 2. Mussuh (Lesný čarodej)
* **Pohlavie:** Muž
* **Zbraň:** Kúzla (mágia)
* **Klasické útoky:**
  * `ohniva_gula` (projektil s plošným poškodením)
  * `tornado` (crowd control, odhodenie nepriateľov)
  * `bleskove_paste` (rýchle elektrické kombo na blízko)
* **Bonusová abilita:** `neviditelnost` (stealth, strata aggra nepriateľov)
* **Obrana:** `carovne_steny` (vytvorenie bariéry proti projektilom a útokom)
* **Super útok:** `hnev_lesa` (obrie kvety zo zeme chytia nepriateľov). `premena_na_draka` (lietanie a ohnivý dych) je kúzlo `m_k_drak`, na ktoré si Mussuh spomenie až po `m19` (`src/quests/Drak.js`)

#### 3. Belle (Princezná na úteku)
* **Pohlavie:** Žena
* **Zbraň:** Kuša
* **Klasické útoky:**
  * `strela` (základný rýchly projektil)
  * `dashkick` (úskok spojený s kopnutím na vytvorenie odstupu)
  * `vybusna_strela` (šíp s oneskorenou explóziou)
* **Bonusová abilita:** `neznicitelna_korunka` (dočasná imunita voči poškodeniu)
* **Obrana:** `korunka` (magický štít okolo postavy)
* **Super útok:** `dazd_sipov` (plošné ostreľovanie vybranej zóny)

---

### Vedľajšie postavy (Companions & NPC)
* **Pirri:** Nesmrteľná hovoriaca mačka. Slúži ako in-game tutorial, dáva hráčovi rady, komentuje situácie a pomáha v boji (nemôže zomrieť).
* **Zvyšné 2 hlavné postavy:** Tie, ktoré si hráč nevybral. AI by mala podporovať hráča (agresívny tank Gadin, podpora/ranged Mussuh a Belle).

---

### Záporné postavy (Bossovia a frakcia)
* **Tmar, Čierny hlas (Hlavný protivník):** Prastarý hlas zo Siene šepotu pod podsvetím. Ľuďom šepká to, čo chceli alebo sa báli počuť, a tak roky ovládal Smilenusa, Bistuska aj ďalších. Finálny boss a Srdce hlasov.
* **Kráľ Smilenus (Uzurpátor na tróne):** Krutý uzurpátor, ktorý zvrhol pôvodného kráľa (otca Belle). Disponuje vlastnou armádou (vojaci, stráže, lukostrelci).
* **Bistusk (Spojenec / Druhý boss):** Pekelný mág ovládajúci temnú mágiu a kúzla.

---

## 3. Svet a rozdelenie levelov (World Structure)
Prostredie je stredoveké kráľovstvo zasadené v horách. Rozdelenie herného času/mapy:

1. **Kráľovstvo (70 % hry)**
   * Mesto pod hradom (50 % z oblasti)
   * Hrad nad mestom (50 % z oblasti)
2. **Čarovný les okolo hradu (20 % hry)**
   * Zakliate jazero (43 % z lesa)
   * Zasnežená hora obrov (33 % z lesa)
   * Povstalecká osada (24 % z lesa)
3. **Podsvetie hradu (10 % hry)**
   * Finálna/tajná oblasť, dungeony, stretnutie s Bistuskom a Smilenusom.

Percentá sú pôvodný zámer. Hotová hra má navyše ďalšie oblasti; presný zoznam je v `src/data/zones.json`:
* **Bažiny** (`baziny`) a **Mrazivý kraj** (`mraz`): kraje za lesom so svojou zverou a úlohami.
* **Ríša faraóna Laftu** (`pust`): púšť za Mustangovou pláňou, otvorí sa po `z_ozveny`. Svet `src/world/pust.js`, `zahar.js`, `risa.js`; príbeh `src/quests/Pust.js`, `Karavana.js`, `Zrkadla.js`; čísla v `src/data/pust.json`. Ľudia zo Záharu volajú Tmara „hosť bez tieňa“, jeho meno vyslovia iba hrdinovia. Riešenie hodín nikde neprezrádzaj.
* **Vnútro pyramídy** (`pyramida`): vchod v púšti po `u_lafta`, `src/world/pyramida.js`, `src/quests/Pyramida.js`; nie je hlavná úloha. Meno Laftovho otca ani Tmara tam nestojí. **Maják** v zátoke je veža ako v kostole (`src/world/majak.js`, `Veza.js`, pole `veza.majak`).
* **Skalisté mesto Gladiotia** (`gladiotia`): sivé hory na severozápade, vstup z hradu po `h_zahrady` a z Mrazivého kraja po `z_ozveny`. Svet `src/world/gladiotia.js` a `gladiotske.js`, postavy `src/render/gladioti.js`, príbeh `src/quests/Gladiotia.js`, čísla a texty `src/data/gladiotia.json`. **Tajná chodba** (`chodba`, `src/world/chodba.js`, `src/quests/Chodba.js`) vedie z trónnej siene do Kamennej siene. Riešenie Dvora kráľov ani chodby nikde neprezrádzaj.
* **Mesto za púšťou** (`bezmena`): červené hory na sever od púšte, dva priechody po `u_lafta`. Mesto nemá meno a nikde ho nesmie dostať. Svet `src/world/bezmena.js`, `cina.js`, `cinske.js`, postavy `src/render/tongovi.js`, drak `celong.js` a `celongLeti.js`, príbeh `src/quests/Bezmena.js`, údaje `src/data/bezmena.json`. **Hlinený tunel** (`tunel`, `src/world/tunel.js`, `src/quests/Tunel.js`) vedie z pyramídy do paláca. Riešenie záhrady ani tunela nikde neprezrádzaj.
* **Opičí ostrov** (`ostrov`): v mori na juhovýchode, z bažín po `b_krystaly`, má iba tri vedľajšie úlohy. Svet `src/world/ostrov.js`, `dzungla.js`, `ostrovne.js`, postavy `src/render/opice.js` a `opicky.js`, príbeh `src/quests/Ostrov.js`, čísla a texty `src/data/ostrov.json`. **Opičia jaskyňa** (`jaskyna`) je za kruhom štyroch ciest a obrázkovými dverami. Riešenie nikde neprezrádzaj a Tmarovo meno opice nepoznajú.
* **Pivnica Katovho domu** (`pivnica`, dom stojí na dolnom nádvorí hradu), **Komnata zabudnutej prísahy** (`komnata`), **Ohnivá priepasť** (`priepast`): vedľajšie a tajné miesta.
* **Hviezdna komora** (`hviezdy`), **Utopená kaplnka** (`kaplnka`), **Vyhňa prvého kráľa** (`vyhna`): supertajné miesta za hádankami (`src/data/tajomstva.json`). Riešenia hráčom nikde v hre ani v README neprezrádzaj.
* **Aréna pamäti** (`arena`): vlny súperov z mesta. **Prístav Tichá zátoka** (`pristav`): iba po konci príbehu (`src/core/epilog.js`), z hlavných úloh je tam iba posledná `p_slub` (čaká na `p_vrak`) a `life.epilog` nesie id konca.
* **Fusalov hrbol** (`hrbol`): domček škriatkov v lese, vojde sa doň až po ich záchrane (`src/quests/Hrbol.js`). **Sieň Najvyššieho rádu** (`rad`): scéna po konci príbehu, iba za Mussuha a iba pri `GOOD_ENDING` a `SHADOW_ENDING` (`src/quests/Rad.js`); nie je to hlavná úloha a neukladá sa.
* **Sieň šepotu** (`ticho`): súboj s Tmarom. **Kráľovská svadba** (`svadba`): záver príbehu.

---

## 4. Požiadavky na UI / HUD
* **Vľavo hore:** Portrét aktívnej postavy, HP bar (zdravie), Mana/Stamina bar, ikona aktívnej bonusovej ability.
* **Vľavo dole:** Stav tímu (mená, malé portréty a HP bary pre zvyšné 2 postavy + Pirri).
* **Vpravo hore:** Minimapa zo skutočných záberov hry zhora (rovnaký štýl a farby má veľká mapa, žiadna kreslená mapa) s označením aktuálnej lokácie + panel aktívneho hlavného/vedľajšieho questu.
* **Vpravo dole:** Action bar so slotmi pre: 3 klasické útoky, 1 bonusovú abilitu, 1 obranu a 1 Super útok (s indikátormi cooldownu).
* **Spodný stred:** Titulky pre dialógy (najmä rady od mačky Pirri počas hrania).

---

## 5. Príbehový kontext
* **Backstory:** Pred rokmi krutý kráľ Smilenus zvrhol spravodlivého kráľa (otca Belle) a nastolil absolutistickú vládu.
* **Cieľ:** Štvorica hrdinov (Belle, Gadin, Mussuh a Pirri) sa vydáva na cestu cez kráľovstvo, čarovný les a podsvetie, aby zvrhla Smilenusa a porazila pekelného mága Bistuska a napokon odhalila a umlčala Tmara, ktorý stál za nimi.

---

## 6. Pokyny pre vývoj (Pre Claude Code)
Pri generovaní kódu alebo prototypov hry Odotia sa drž nasledujúcich princípov:
1. Oddeluj dáta postáv (stats, abilities, cooldowns) do konfiguračných súborov (napr. JSON alebo dátové štruktúry), aby sa dali ľahko ladiť.
2. Vytvor spoločné rozhranie (interface/base class) pre `Character`, kde bude implementovaný systém 3 klasických útokov, 1 bonusovej ability, 1 obrany a 1 super útoku.
3. Implementuj systém dialógov a questov tak, aby sa dal ľahko napojiť na udalosti (triggers) v jednotlivých zónach mapy.
4. Texty hry, komentáre a commity sú po slovensky.
5. **Zmena textu príbehu = zmena dabingu.** Nahrávka patrí ku konkrétnemu zneniu repliky. Postup je v `README.md` (časť Dabing), hlasy v `tools/dabing/obsadenie.json`. `npm test` upozorní na repliku bez nahrávky.

---

## 7. Štruktúra kódu
* `src/Game.js` spája všetko dokopy: krok hry, kreslenie, prechody medzi oblasťami, ukladanie.
* `src/data/` údaje (postavy, úlohy, dialógy, oblasti, konce), `src/quests/` príbeh a jednotlivé príhody, `src/combat/` boj, `src/world/` oblasti a kolízie, `src/render/` postavy a grafika, `src/ui/` obrazovky, `src/core/` zvuk, ovládanie, ukladanie, prihlásenie a aktualizácie.
* Boj, úlohy a dialógy nepoznajú grafiku, komunikujú cez `EventBus`. Nové veci píš do vlastného súboru, `Game.js` už nezväčšuj. Doplnky hrania sa pripájajú v `src/quests/Rozsirenia.js`.
* Obtiažnosť: údaje `src/data/obtiaznost.json`, kód `src/combat/obtiaznost.js`, voľba v `life.obtiaznost` (chýbajúca = `hrdina`, tá musí ostať na jednotkách). Obrana v pravej chvíli je `src/combat/odraz.js`. Prístupnosť `src/ui/pristupnost.js` je v nastaveniach zariadenia (`look`); nové záblesky násob `fx.jas` a nové farebné značky daj rozoznať aj tvarom.
* Úlohy vložené do príbehu berie `prenos.js` starým hrám ako splnené. Či ich hrdina naozaj prežil, treba zistiť podľa vlastného príznaku (napríklad `lafta_poznany`), nie podľa kroku.
* Nový súbor údajov s replikami pridaj do `src/data/lines.js`, inak ich kontrola dabingu nenájde.
* Hlboká voda a let nad morom: čísla a hlášky `src/data/voda.json`, pravidlá `src/combat/voda.js`, `src/quests/Voda.js`. Kraj povie výšku hladiny cez `map.hladina(x, z)` a vzdialenosť od brehu cez `map.odBrehu`; kolízia s `voda: true` neplatí pre hrdinu bez koňa. Cesta z bažín k moru je pole `more` vo `svet.json` (poloha ostrova musí sedieť s `mapa.json`). Na ostrov sa smie iba Kvakovou loďkou (`src/quests/Plavba.js`, prechod s `lod: true`).
* Počas pretekov a plavby je `g.preteky`; čo spúšťa rozhovory samo, má vtedy počkať (`pokoj.js`).
* Údaje doplnkov: `dalej.json` (aréna, Nová hra+, po príbehu, následky volieb), `cesty.json`, `spolu.json`, `dielna.json`, `dennik.json`, `pocasie.json`.
* Živý svet má všetky texty a čísla v `src/data/zivot.json`: `Sepot.js` (`life.sepot`), `Ohen.js`, `Udalosti.js` (`life.cesta`), `Mesto.js`, `Bossovia.js` (lustre, ohnivý kruh), `Pestre.js`, `Sireny.js` (`life.sireny`, aj Oliver s prútom), `Pyramida.js`, `Ciny.js` (`life.ciny`, `life.farba`) a `src/ui/Foto.js`. Spoločné podmienky pokojnej chvíle sú v `src/quests/pokoj.js`.
* Osobná úloha má v `quests.json` pole `hero` a všade sa počíta zvlášť od vedľajších (`osobna` v `src/quests/Dennik.js`). Spev Ray má časy veršov v `src/data/spev.json`; pri výmene skladby ich treba prepísať. Kto má v Ráde palicu, určuje `src/world/palice.js`.
* Úloha môže mať `needs` (jedno id alebo zoznam); hlavná úloha s `needs` sa ukáže až po nich. Miesto v príbehu sa vždy hľadá podľa id, nikdy podľa čísla kroku. Cieľ `bring` hlási súbor úlohy cez `quest:bring` s tagom, svoje miesta na mapu dáva cez `kamUlohy(q)` a text kroku cez `popis(id)`.
* Dáma pána Gelerta: pravidlá a súper `src/quests/dama.js`, stávky `src/quests/stavky.js`, obrazovka `src/ui/Dama.js`, sumy, úrovne a hlášky `src/data/dama.json`. Rozohraná partia je v `life.dama`. Lávka v bažinách `src/world/lavka.js`, úlohy bažín `src/quests/Baziny.js`, obri a roh `src/quests/Obri.js`.
* Ballrok nikdy nezomrie. Bez draka porazí každého, s drakom (príznak `drak`) sa dá zahnať pod lávu (`ballrok_zahnany`, čísla v `secrets.json` → `abyss.drak`). Holubia línia (`src/quests/Veza.js`): uzol → nôž od pytliaka → zvon → holuby v lese → píšťalka po troch hlavných úlohách → zbroj.
* Kód volaný v každej snímke nemá vytvárať polia ani objekty (`CollisionMap`, `solid`, `cull`).
* Pamäť pri dlhom hraní: každý `makeRig` musí mať svoje `rig.dispose()`. Tvary postáv sú po zložení v úspornom zápise (`src/render/husto.js`), preto ich čítaj cez `getX` alebo s ohľadom na `normalized`, nie priamo z `array`. Modely dávno opustených krajov zahadzuje `upracModely`; únik postáv a tvarov stráži skúška `svet`.

* **Otvorený svet** (mesto, les, hrad, bažiny, mráz, púšť, zátoka, Gladiotia, Mesto za púšťou): poloha a otočenie krajov v `src/data/svet.json`, prevod súradníc iba v `src/world/svet.js`. Hrdina je vždy v súradniciach kraja, v ktorom stojí; sused stojí vedľa ako otočená skupina a na hranici ich vymení `src/world/Otvoreny.js`. Stavba kraja (`postav`) aj jeho obyvatelia (`src/quests/Obsah.js`) sú generátory: po každom väčšom kuse patrí `yield`, pri prechode nesmie hra stáť nad 50 ms. Čo má `enter` drahý, dostane aj `*po(id)`. Modely postáv a zvierat, ktoré v kraji stoja hneď po vstupe, musia byť aj v `predstav` (prvé vyrobenie zvieraťa trvá stovky ms). Výšky celého sveta sú v `src/world/krajina.js`, bod patrí najbližšiemu kraju. Nízka kvalita a telefón prechádzajú krátkou hmlou. Medzikraje `medzikraje.js`, siluety a more `pozadie.js`, Skalný veniec `veniec.js`; brány (mreža po `a_skuska`, balvany po `l_cesta`, búrka po `z_ozveny`, pečať po konci príbehu) `brany.js` a pole `spoje` vo `svet.json`; rázcestníky `src/quests/Razcestnik.js`. Uložené je iba `life.svet` (objavené značky a odznené hlášky).
* **Kronika sveta** (`src/ui/Kronika.js`, údaje `src/quests/Kronika.js`) spája denník a veľkú mapu na jednej obrazovke: karty troch skupín úloh, zošity Indície, Útoky, Legenda (`src/ui/Dennik.js`) a mapu (`src/ui/mapa/VelkaMapa.js`). Neobjavená úloha je rubom a jej názov sa nesmie nikde ukázať. Mussuh má na miestach svadby zasadnutie Rádu, v údajoch sa poradie nemení.
* **Portály**: vír má tvar a farbu podľa cieľa, iskry, kruhy na zemi a kamenný oblúk podľa miesta, z ktorého vedie. Údaje `src/data/portaly.json` (nová oblasť tam potrebuje podobu), kreslenie `src/render/portaly.js`. `yaw` prechodu je v stupňoch; `plain` sú obyčajné dvere bez kúzla.
* **Mapa** (kláves M aj minimapa) sa skladá z údajov: rozloženie v `src/data/mapa/mapa.json`, úlohy a oblasti si berie sama z `quests.json` a `zones.json`. Po pridaní alebo prestavbe oblasti spusti `npm run mapa` (odfotí oblasti v hre do `src/assets/mapa/`, obnoví `snimky.json` a `plany.json`; iba niektoré: `node tools/mapa/foto.mjs les krajina`) a pozri mapu. `npm test` upozorní na úlohu bez miesta, chýbajúcu oblasť aj prekryté kraje. Prieskum je v `life.mapa`, pripnutá úloha v `life.sleduj`.

* **Administrácia** (`admin/`, na webe `/Odotia/admin/`) je samostatná stránka bez zostavovania. Pred prihlásením je na nej iba logo a tlačidlo; prihlásenie Google (`prihlasenie.js`) overí podpísaný doklad a odtlačok e-mailu v `pristup.json` (pridáva `node tools/admin-pristup.mjs`, e-mail do repozitára nepíš). Google sa vracia na adresu hry a `main.js` odpoveď odovzdá. Hra beží v rámčeku s oddeleným ukladaním (`src/core/skusobna.js`), skutočných hráčov sa nesmie dotknúť. Konzola nemá `eval`, príkazy číta `prikazy.js`.
* **Ladenie bez kódu**: `public/ladenie.json` (živá hra) a `public/ladenie-skuska.json` (testovacia verzia `docs/?skuska`). Povolené polia, medze a použitie sú v `src/core/ladenie.js`; nový prvok HUD pridaj do `PRVKY`, nové herné číslo do `POLIA`. Súbory môže meniť administrácia priamo v `main`, preto ich pri spájaní vetiev ber z `main` a v `docs/` musia byť rovnaké.

## 8. Testy a vydanie
* `npm test` skúša údaje, boj, príbeh a ukladanie. `tests/hra-5c68e54.json` je zoznam úloh staršej hry, z každého jej kroku sa musí dať pokračovať. `npm run test:hra` spustí hru v prehliadači (asi desať minút, časti s meraním snímok bežia samy; potrebuje Playwright). Na GitHube ich spúšťa `.github/workflows/testy.yml` pri každom pull requeste.
* Web beží z priečinka `docs/` vo vetve `main`. Pred odoslaním spusti `npm run release`; `docs/` ručne neupravuj a `docs/obrazky` nemaž.
* Kvalitu grafiky (ultra, vysoká, stredná, nízka) určuje `src/render/gfx.js`. Každú zmenu vzhľadu pozri aj na nízkej a na šírke telefónu.

## 9. Pravidlá aktualizácií (rozohratá hra je svätá)
* Aktualizácia nesmie hráča odhlásiť ani prerušiť. Ohlási sa iba malým tlačidlom.
* Nemeň kľúče v `localStorage` a `sessionStorage` ani Client ID.
* Pri zmene zoznamu úloh alebo oblastí zvýš `verzia` v `src/data/zmeny.json` a obnov `tests/stav.json`. Zmena tvaru uloženej hry patrí do `STEPS` v `src/core/prenos.js`.
* Ukladanie počíta s viacerými otvorenými kartami a plným úložiskom (`src/core/saves.js`). Novšieho postupu z inej karty sa hra bez súhlasu hráča nedotkne.
* Neoslabuj ochranu stránky (CSP v `index.html`): žiadne cudzie skripty, wasm ani tajné údaje v repozitári.
