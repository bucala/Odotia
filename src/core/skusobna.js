import * as L from './ladenie.js';

/** Skúšobný režim administrácie (`admin/`): hra beží v jej rámčeku a s vlastným ukladaním, takže skutočných hráčov, nastavení ani prihlásenia sa nedotkne.
    Zapne sa iba vtedy, keď je rodičovská stránka z tej istej adresy a je to naozaj administrácia. */
export function vAdministracii(env = globalThis) { try { const p = env.parent; return p !== env.self && p === env.top && p.location.origin === env.location.origin && /\/admin\/(index\.html)?$/.test(p.location.pathname); } catch { return false; } }

/** Testovacia verzia na vlastnej adrese (`docs/?skuska`): hra s ladením zo súboru `ladenie-skuska.json`, ktoré ešte nie je v živej hre. Aj ona ukladá oddelene a na Disk Google sa nepripája, aby sa skúšobný postup nezmiešal so skutočným. */
export const testovacia = (env = globalThis) => { try { return env.top === env.self && new URLSearchParams(env.location.search).has('skuska'); } catch { return false; } };
export function oznac(d = document) { const e = d.createElement('div'); e.id = 'skuska'; e.textContent = 'Testovacia verzia'; e.style.cssText = 'position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:50;padding:1px 10px;font:700 12px/1.5 sans-serif;color:#1a1408;background:#e2b877;border-radius:0 0 6px 6px;pointer-events:none'; d.body.append(e); }
/** Úložisko pod vlastnou predponou v dočasnej pamäti karty: prežije obnovenie, po zavretí karty zmizne a miesto hráčov nezaberá. */
export function sklad(store, znak) {
  const mapa = new Map(), citaj = (k) => { try { return store.getItem(znak + k); } catch { return mapa.get(k) ?? null; } };
  return { getItem: (k) => mapa.get(String(k)) ?? citaj(String(k)), setItem(k, v) { try { store.setItem(znak + k, String(v)); mapa.delete(String(k)); } catch { mapa.set(String(k), String(v)); } }, removeItem(k) { mapa.delete(String(k)); try { store.removeItem(znak + k); } catch { /* stačí pamäť */ } } };
}
export function oddel(znak = 'admin', env = globalThis) {
  const s = env.sessionStorage, a = sklad(s, `odotia-${znak}-l:`), b = sklad(s, `odotia-${znak}-s:`); env.odotiaSkuska = true;
  for (const [k, v] of [['localStorage', a], ['sessionStorage', b]]) { Object.defineProperty(env, k, { value: v, configurable: true }); if (env[k] !== v) throw new Error('Skúšobné ukladanie sa nepodarilo oddeliť.'); }
}
export const nastroje = () => L;
