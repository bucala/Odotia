import characters from './characters.json' with { type: 'json' };
import enemies from './enemies.json' with { type: 'json' };
import upgrades from './upgrades.json' with { type: 'json' };
import zones from './zones.json' with { type: 'json' };
import quests from './quests.json' with { type: 'json' };
import dialogues from './dialogues.json' with { type: 'json' };
import triggers from './triggers.json' with { type: 'json' };
import endings from './endings.json' with { type: 'json' };
import allies from './allies.json' with { type: 'json' };
import secrets from './secrets.json' with { type: 'json' };
import items from './items.json' with { type: 'json' };
import romance from './romance.json' with { type: 'json' };
import life from './life.json' with { type: 'json' };
import cloud from './cloud.json' with { type: 'json' };
import shadow from './shadow.json' with { type: 'json' };
import tajomstva from './tajomstva.json' with { type: 'json' };
import rad from './rad.json' with { type: 'json' };
import zivot from './zivot.json' with { type: 'json' };
import zmeny from './zmeny.json' with { type: 'json' };
import difficulty from './difficulty.json' with { type: 'json' };

export const PLAYABLE = ['gadin', 'mussuh', 'belle'];
export const SLOTS = ['a1', 'a2', 'a3', 'bonus', 'defense', 'super'];
export { characters, enemies, upgrades, zones, quests, dialogues, triggers, endings, difficulty, allies, items, secrets, romance, life, shadow, tajomstva, cloud, zmeny, rad, zivot };
/** Poradie hlavnej úlohy podľa id. `after` v zónach znamená „po jej splnení“. */
export const stepOf = (id) => { const i = quests.main.findIndex((q) => q.id === id); if (i < 0) throw new Error(`Neznáma úloha: ${id}`); return i; };
/** Koľko úloh má príbeh po svoj koniec. Úlohy, ktoré čakajú na vedľajšiu, patria až za neho. */
export const PRIBEH = quests.main.filter((q) => !q.needs).length;
export const reached = (step, after) => !after || step > stepOf(after);
