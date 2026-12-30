import spev from '../data/spev.json' with { type: 'json' };
import { hlasky } from '../render/mimika.js';

const TVARY = new Map();
/** Tvar úst v danej chvíli skladby: [otvorenie, šírka], medzi veršami null. */
export function spieva(piesen, t) {
  const L = spev[piesen]; if (!L) return null; for (let i = 0; i < L.length; i++) { const [od, po, text] = L[i]; if (t < od || t > po) continue; let H = TVARY.get(text); if (!H) TVARY.set(text, (H = hlasky(text.replace(/[.,!?]/g, '')))); return H[Math.min(H.length - 1, Math.floor((t - od) / (po - od) * H.length))]; } return null;
}
/** Kde je práve nahrávka. Bez zvuku sa berie čas, ktorý kapela odohrala. */
export const casSkladby = (audio, id, odohrane) => { const d = audio?.score?.now; return d?.track === id && d.ready && !d.el.paused ? d.el.currentTime : odohrane; };
export { spev };
