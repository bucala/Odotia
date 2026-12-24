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
* **Reakcia na udalosť:** pridaj do `triggers.json`, čo sa má stať (`do`) pri udalosti (`on`), napríklad pri vstupe do oblasti.
