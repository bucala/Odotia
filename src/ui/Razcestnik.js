/** Výber cieľa pri rázcestníku. */
import { esc } from './Hud.js';
import { set } from './Screens.js';
import { SVET } from '../world/svet.js';

export function razcestnikScreen(g, done) {
  const R = g.ext.razcestnik, tu = g.zone.id, zname = R.ciele, kraje = Object.keys(SVET.razcestniky), ine = zname.filter((id) => id !== tu);
  set(`<div class="veil"><div class="panel shop"><h2>Rázcestník</h2><p>${ine.length ? 'Kam sa vydáme?' : 'Zatiaľ poznáš iba tento. Ďalšie rázcestníky stoja pri cestách v ostatných krajoch.'}</p>${ine.map((id) => `<div class="ware mini"><div><strong>${esc(g.data.zones[id].name)}</strong></div><button class="btn" data-k="${id}">Ísť</button></div>`).join('')}<p class="tip">Objavené rázcestníky: ${zname.length} z ${kraje.length}</p><div class="menu"><button class="btn main" data-a="ok">Ostať tu</button></div></div></div>`, { '[data-a=ok]': done, '[data-k]': (e) => { done(); R.chod(e.dataset.k); } });
}
