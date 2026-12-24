# Odotia

Stredoveká fantasy akčná RPG v 3D, ktorá beží priamo v prehliadači. Belle, Gadin, Mussuh a hovoriaca mačka Pirri idú zvrhnúť kráľa Smilenusa. Zadanie hry je v [CLAUDE.md](CLAUDE.md).

## Spustenie

```bash
npm install
npm run dev      # vývoj na http://localhost:5173
npm test         # testy dát, boja a príbehu
npm run build    # celá hra v jednom súbore dist/index.html
```

Potrebuješ Node.js 22 a prehliadač s WebGL 2.

## Ovládanie

| Kláves | Akcia |
| --- | --- |
| W A S D, myš | pohyb, kamera |
| 1 alebo ľavé tlačidlo, 2, 3 | klasické útoky |
| Q | bonusová abilita |
| F alebo pravé tlačidlo | obrana |
| R | super útok |
| Medzerník, Shift | úskok, šprint |
| E | rozhovor, zobrať, použiť |
| U, P | vylepšenia, pauza |

Na mobile sa ľavou polovicou displeja chodí, pravou otáča kamera a schopnosti majú vlastné tlačidlá.

## Kde čo je

| Priečinok | Obsah |
| --- | --- |
| `src/data/` | všetko, čo sa ladí: postavy, nepriatelia, zóny, úlohy, dialógy, spúšťače, vylepšenia, konce |
| `src/combat/` | spoločná trieda `Character`, typy schopností, AI spoločníkov a nepriateľov |
| `src/quests/` | úlohy, dialógy a spúšťače napojené na udalosti |
| `src/world/` | stavba zón, kolízie, predmety a brány |
| `src/render/` | modely postáv, animácie, efekty, obloha a svetlo |
| `src/ui/` | HUD a obrazovky |
| `src/Game.js` | spojenie všetkého dohromady |
| `dev/viewer.html` | prehliadač modelov, napr. `/dev/viewer.html?m=gadin,belle&a=slash&t=0.4` |

Boj, úlohy ani dialógy nepoznajú grafiku. Komunikujú cez `EventBus`, preto sa dajú testovať bez prehliadača.

### Ako pridať obsah

* **Schopnosť:** uprav záznam v `characters.json`. Pole `type` vyberá správanie z `src/combat/abilities.js`.
* **Úloha:** pridaj ju do `quests.json`. Cieľ je `reach`, `talk`, `kill`, `collect` alebo `interact`.
* **Brána, portál alebo postava viazaná na príbeh:** v `zones.json` jej daj `after` s id úlohy, po ktorej sa má otvoriť alebo objaviť.
* **Obtiažnosť:** krivky zdravia, poškodenia, rýchlosti a šikovnosti nepriateľov aj veteráni sú v `difficulty.json`. Neskorú schopnosť odomkne pole `from` v `enemies.json`.
* **Reakcia na udalosť:** pridaj do `triggers.json`, čo sa má stať (`do`) pri udalosti (`on`), napríklad pri vstupe do oblasti.

## Grafické podklady

Všetko, čo sa sťahuje z iných zdrojov, je pod licenciou CC0. Pripravené dáta sú v `src/assets/`, na spustenie hry netreba nič ďalšie.

| Dáta | Pôvod | Ako vznikli |
| --- | --- | --- |
| telá, tváre, pokožka, vlasy (`src/assets/humans/`) | MakeHuman (Data Collection AB, Joel Palmius, Jonas Hauquier; vlasy Elvaerwyn, culturalibre a ďalší), z balíka `ara3d-data` | `python3 -I tools/bake_humans.py <priečinok assets> src/assets/humans` |
| pohyby (`clips.json`) | Quaternius, z balíka `@netforge/asset-library-files` | `node tools/bake_clips.mjs <priečinok lowpoly>` |
| logo a diely rozhrania (`src/assets/ui/`) | vlastné, podľa loga na obálke | `python3 tools/bake_ui.py src/assets/ui` (numpy, scipy, pillow) |

Zbroj, odevy, zbrane, mačka Pirri, prostredie a efekty sa modelujú priamo v kóde (`gear.js`, `models.js`, `sculpt.js`, `world/`, `fx.js`).
