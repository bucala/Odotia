import { $, h, tlacidlo } from './dom.js';
import { odid, vstup } from './prihlasenie.js';

/** Vstupná brána administrácie: nástroje sa načítajú až po overení účtu. */
if (top !== self) { document.body.replaceChildren('Administrácia sa nedá vložiť do inej stránky.'); throw new Error('rámček'); }
const vyvoj = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('zdroj'); // na vlastnom počítači pri vývoji sa neprihlasuje
const logo = h('img', { src: 'logo.webp', width: 1869, height: 684, alt: 'Odotia' }), brana = (chyba) => $('vstup').replaceChildren(logo, ...(chyba ? [h('p', { className: 'zle' }, chyba)] : []), tlacidlo(chyba ? 'Skúsiť iný účet' : 'Prihlásiť sa cez Google', odid, 'hlavne'));
/** Rozhranie vznikne až po overení, dovtedy je na stránke iba logo a prihlásenie. */
const rozhranie = () => $('vstup').replaceWith(h('header', { id: 'lista' }), h('main', {}, h('section', { id: 'panel', 'aria-label': 'Nástroje' }, h('nav', { id: 'karty', role: 'tablist', 'aria-label': 'Časti administrácie' }), h('div', { id: 'obsah', role: 'tabpanel' })), h('section', { id: 'javisko', 'aria-label': 'Skúšobná hra' }, h('div', { id: 'ram' }, h('iframe', { id: 'hra', title: 'Skúšobná hra', allow: 'autoplay; fullscreen; gamepad' }), h('canvas', { id: 'kresba', 'aria-hidden': 'true' }), h('div', { id: 'uchyty' })))), h('p', { id: 'hlaska', role: 'status' }));
$('vstup').replaceChildren(logo);
try { if (vyvoj || await vstup()) { rozhranie(); await import('./aplikacia.js'); } else brana(); } catch (e) { brana(e.message); }
