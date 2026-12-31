import { porucha } from '../ui/porucha.js';

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const paint = () => new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(() => requestAnimationFrame(f)); setTimeout(f, 120); });

/** Stmavne, pod oponou vymení oblasť a zasa ju odhalí. */
export async function opona(g, fn, label = '') {
  const f = document.getElementById('fade'); document.getElementById('load').textContent = label; f.classList.remove('off'); await wait(g.fast ? 0 : 560); await paint();
  try { fn(); } catch (e) {
    g.state = 'load'; g.input.setEnabled(false); // v tomto stave sa hra nekreslí ani neukladá, napoly postavená oblasť sa do postupu nedostane
    porucha('Niečo sa pokazilo a hra nemôže pokračovať. Po načítaní budeš hrať od posledného uloženia.', 'Načítať znova', () => location.reload()); throw e;
  }
  try { await g.settled(); g.warm(); } catch (e) { console.error(e); g.errors.add(e); g.renderer.setRenderTarget(null); } // oblasť už stojí, bez povrchov či predhriatych shaderov sa hrať dá
  await paint(); f.classList.add('off');
}
