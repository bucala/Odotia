/** Vstup do administrácie cez účet Google. Google pošle podpísaný doklad totožnosti (ID token); nepýta sa pri ňom prístup na Disk ani k iným údajom. Overí sa podpis, určenie, platnosť aj jednorazové číslo a až potom e-mail.
    Stránka je statická, takže táto kontrola chráni nástroje pred bežným návštevníkom, nie živú hru. Tú chráni kľúč GitHubu, bez ktorého sa vydať nedá. */
const LOGIN = 'https://accounts.google.com/o/oauth2/v2/auth', KLUCE = 'https://www.googleapis.com/oauth2/v3/certs', DOKLAD = 'odotia-admin-doklad', CESTA = 'odotia-admin-cesta';
const bajty = (s) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)), json = (s) => JSON.parse(new TextDecoder().decode(bajty(s)));
const citaj = (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, zmaz = (k) => { try { sessionStorage.removeItem(k); } catch { /* nie je čo */ } };
export const odtlacok = async (mail) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`odotia-admin:${String(mail).trim().toLowerCase()}`)))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Vráti e-mail z platného dokladu, inak vyhodí chybu. `nonce` je jednorazové číslo, s ktorým prihlásenie odišlo. */
export async function over(doklad, { clientId, povolene }, nonce, kluce, teraz = Date.now()) {
  const zle = (t) => { throw new Error(t); }, D = String(doklad).split('.'); if (D.length !== 3) zle('Google neposlal platný doklad. Skús to znova.'); let H, T; try { H = json(D[0]); T = json(D[1]); } catch { zle('Google neposlal platný doklad. Skús to znova.'); }
  const jwk = kluce.find((k) => k.kid === H.kid && k.kty === 'RSA'); if (H.alg !== 'RS256' || !jwk) zle('Podpis dokladu sa nepodarilo overiť. Skús to znova.');
  const k = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, bajty(D[2]), new TextEncoder().encode(`${D[0]}.${D[1]}`))) zle('Podpis dokladu nesedí.');
  if (!['https://accounts.google.com', 'accounts.google.com'].includes(T.iss) || T.aud !== clientId || !nonce || T.nonce !== nonce) zle('Doklad nepatrí tejto stránke. Prihlás sa znova.'); if (!(T.exp * 1000 > teraz)) zle('Prihlásenie vypršalo. Prihlás sa znova.');
  if (T.email_verified !== true || !povolene.includes(await odtlacok(T.email))) zle('Tento účet nemá do administrácie prístup.'); return T.email;
}
async function nacitaj() { const [P, K] = await Promise.all(['pristup.json', KLUCE].map((u) => fetch(u, { cache: u === KLUCE ? 'default' : 'no-store', credentials: 'omit' }).then((r) => { if (!r.ok) throw new Error(); return r.json(); }))).catch(() => { throw new Error('Prihlásenie sa nedá overiť. Skontroluj pripojenie a skús to znova.'); }); return [P, K.keys]; }

export async function odid() {
  const P = await (await fetch('pristup.json', { cache: 'no-store' })).json(), cesta = { state: `admin.${crypto.randomUUID()}`, nonce: crypto.randomUUID() }; sessionStorage.setItem(CESTA, JSON.stringify(cesta));
  location.assign(`${LOGIN}?${new URLSearchParams({ client_id: P.clientId, redirect_uri: new URL('../docs/', location.href).href, response_type: 'id_token', scope: 'openid email', prompt: 'select_account', ...cesta })}`);
}
export const odhlas = () => zmaz(DOKLAD);
/** Po návrate z Googlu alebo obnovení stránky zistí, či je niekto prihlásený. Vráti e-mail, alebo null, keď sa ešte nikto neprihlásil. */
export async function vstup() {
  let d = citaj(DOKLAD); const q = new URLSearchParams(location.hash.slice(1));
  if (q.has('state')) {
    history.replaceState(null, '', location.pathname + location.search); const c = citaj(CESTA); zmaz(CESTA); if (!c || q.get('state') !== c.state) throw new Error('Prihlásenie sa nepodarilo overiť. Skús to znova.');
    if (q.has('error')) throw new Error(q.get('error') === 'access_denied' ? 'Prihlásenie bolo zrušené.' : 'Google prihlásenie odmietol. Skús to znova.'); d = { doklad: q.get('id_token') ?? '', nonce: c.nonce };
  }
  if (!d) return null; try { const [P, K] = await nacitaj(), mail = await over(d.doklad, P, d.nonce, K); sessionStorage.setItem(DOKLAD, JSON.stringify(d)); return mail; } catch (e) { odhlas(); throw e; }
}
