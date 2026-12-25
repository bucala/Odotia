// Vypíše všetky repliky hry s kľúčmi nahrávok: node tools/dabing/repliky.mjs > repliky.json
import { allLines } from '../../src/data/lines.js';
process.stdout.write(JSON.stringify([...allLines()].map(([k, v]) => ({ k, ...v })), null, 0));
