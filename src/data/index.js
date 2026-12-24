import characters from './characters.json' with { type: 'json' };
import enemies from './enemies.json' with { type: 'json' };
import upgrades from './upgrades.json' with { type: 'json' };
import zones from './zones.json' with { type: 'json' };
import quests from './quests.json' with { type: 'json' };
import dialogues from './dialogues.json' with { type: 'json' };
import triggers from './triggers.json' with { type: 'json' };
import endings from './endings.json' with { type: 'json' };

export const PLAYABLE = ['gadin', 'mussuh', 'belle'];
export const SLOTS = ['a1', 'a2', 'a3', 'bonus', 'defense', 'super'];
export { characters, enemies, upgrades, zones, quests, dialogues, triggers, endings };
