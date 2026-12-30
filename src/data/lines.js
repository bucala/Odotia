import pust from './pust.json' with { type: 'json' };
import dama from './dama.json' with { type: 'json' };
import gladiotia from './gladiotia.json' with { type: 'json' };
import bezmena from './bezmena.json' with { type: 'json' };
import ostrov from './ostrov.json' with { type: 'json' };
import dalej from './dalej.json' with { type: 'json' };
import dielna from './dielna.json' with { type: 'json' };
import spolu from './spolu.json' with { type: 'json' };
import { PLAYABLE, characters, dialogues, enemies, life, quests, romance, secrets, shadow, tajomstva, triggers, zivot, zones } from './index.js';

/** Kľúč nahrávky: krátky otlačok hovoriaceho a textu. Po zmene textu sa stará nahrávka prestane používať. */
export function voiceKey(who, text) { let h = 0x811c9dc5, g = 5381; for (const c of `${who}|${text}`) { const n = c.codePointAt(0); h = Math.imul(h ^ n, 0x01000193); g = (Math.imul(g, 33) + n) | 0; } return (h >>> 0).toString(36) + (g >>> 0).toString(36); }

/** Všetko, čo v hre niekto nahlas povie: dialógy, hlášky aj výkriky v boji. Repliky s menom hrdinu sú trikrát. */
export function allLines() {
  let heroes = PLAYABLE; const out = new Map(), add = (who, text) => { if (!who || !text) return; for (const t of text.includes('{hero}') ? heroes.map((p) => text.replaceAll('{hero}', characters[p].name)) : [text]) out.set(voiceKey(who, t), { who, text: t }); };
  const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (typeof o.who === 'string' && typeof o.text === 'string') add(o.who, o.text); Object.values(o).forEach(walk); } };
  for (const [id, d] of Object.entries(dialogues)) { heroes = id.startsWith('svadba_') ? PLAYABLE.filter((p) => p !== 'mussuh') : id.startsWith('rad_') ? ['mussuh'] : PLAYABLE; walk(d); } heroes = PLAYABLE; // svadba je iba pre Belle a Gadina
  walk(triggers); walk(quests); walk(secrets); walk(tajomstva); walk(dielna); walk(spolu); walk(dalej); walk(dama); walk(pust); walk(gladiotia); walk(bezmena); walk(ostrov); walk(zivot); walk(romance); walk(life); for (const t of life.tavern.say) add(life.tavern.npc, t);
  for (const z of Object.values(zones)) { for (const n of z.npcs) add(n.id, dialogues.idle[n.idle ?? n.id]); walk(z.props); for (const b of z.barriers ?? []) add('pirri', b.hint); }
  for (const s of quests.side) { for (const [who, text] of Object.entries(s.objective.lines ?? {})) add(who, text); for (const t of s.objective.warn ?? []) add('pirri', t); }
  for (const [id, e] of Object.entries(enemies)) { const who = e.model === 'smilenus' ? 'smilenus' : id; for (const p of e.phases ?? []) add(who, p.bark); for (const l of [...(e.premena?.repliky ?? []), ...(e.premena?.spat ?? [])]) add(l.who, l.text); for (const a of Object.values(e.abilities)) add(who, a.bark); }
  for (const s of shadow.sightings) add('sepot', s.text); for (const v of shadow.voices) add(v.who, v.text); for (const l of shadow.lost) add('tmar', l.text);
  return out;
}
