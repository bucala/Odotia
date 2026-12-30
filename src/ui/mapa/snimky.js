/** Zábery krajov zhora, odfotené v hre (`npm run mapa`). Sťahujú sa, až keď ich mapa alebo minimapa potrebuje. */
import MIERA from '../../data/mapa/snimky.json' with { type: 'json' };

const URL = import.meta.glob('../../assets/mapa/*.webp', { eager: true, query: '?url', import: 'default' }), mam = new Map();
/** Rozmery záberu: [stred x, stred z, šírka, výška, bodov na meter]. */
export const miera = (id) => MIERA[id];
/** Obrázok pripravený na kreslenie, alebo null, ak sa nepodaril stiahnuť (nabudúce sa skúsi znova). */
export function snimka(id) {
  if (!mam.has(id)) { const u = URL[`../../assets/mapa/${id}.webp`]; if (!u) return Promise.resolve(null); const i = new Image(); i.src = u; mam.set(id, i.decode().then(() => createImageBitmap(i)).catch(() => { mam.delete(id); return null; })); }
  return mam.get(id);
}
/** Uvoľní zábery, ktoré už nikto nekreslí. */
export function uprac(...nechaj) { for (const [id, p] of mam) if (!nechaj.includes(id)) { mam.delete(id); p.then((b) => b?.close()); } }
