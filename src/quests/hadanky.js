// Pravidlá troch tajných hádaniek bez grafiky, aby sa dali skúšať samostatne.
/** Dotyk ďalšieho kameňa. Vráti nový rad, alebo null pri chybe. */
export const dalsi = (rad, id, poradie) => (poradie[rad.length] === id ? [...rad, id] : null);
/** Hľadí každá socha správnym smerom? */
export const smery = (now, want) => Object.keys(want).every((k) => now[k] === want[k]);
/** Časy úderov rozdelí podľa prestávok na skupiny a vráti ich počty. */
export const skupiny = (casy, pauza) => casy.reduce((o, t, i) => { if (!i || t - casy[i - 1] > pauza) o.push(1); else o[o.length - 1]++; return o; }, []);
