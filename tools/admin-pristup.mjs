/** Prístup do administrácie: node tools/admin-pristup.mjs meno@gmail.com [--zrus]. Do repozitára sa zapíše iba odtlačok adresy. */
import { createHash } from 'node:crypto'; import { readFileSync, writeFileSync } from 'node:fs';
const [mail, zrus] = process.argv.slice(2), F = 'admin/pristup.json'; if (!/^\S+@\S+\.\S+$/.test(mail ?? '')) { console.error('Chýba e-mail.'); process.exit(1); }
const P = JSON.parse(readFileSync(F, 'utf8')), o = createHash('sha256').update(`odotia-admin:${mail.trim().toLowerCase()}`).digest('hex'); P.povolene = P.povolene.filter((x) => x !== o); if (zrus !== '--zrus') P.povolene.push(o); writeFileSync(F, `${JSON.stringify(P, null, 2)}\n`); console.log(`Povolených účtov: ${P.povolene.length}`);
