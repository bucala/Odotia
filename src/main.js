import '@fontsource/cinzel/latin-700.css';
import '@fontsource/cinzel/latin-ext-700.css';
import '@fontsource/cinzel/latin-900.css';
import '@fontsource/cinzel/latin-ext-900.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-ext-400.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-ext-700.css';
import './ui/style.css';
import { Game } from './Game.js';
import { loadHumans } from './render/humans.js';
import { porucha, pricina } from './ui/porucha.js';

/** Na webe sa hra nesmie dať vložiť do cudzej stránky, ktorá by cez ňu kradla ťuknutia. Vlastné ukážky mimo webu to neobmedzuje. */
const framed = location.protocol === 'https:' && location.hostname.endsWith('.github.io') && top !== self;
if (framed) { const a = document.createElement('a'); a.href = location.origin + location.pathname; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Otvoriť Odotiu na jej vlastnej stránke'; document.getElementById('load').replaceChildren(a); } else await spusti();

async function spusti() {
  try {
    await loadHumans();
    const game = new Game(document.getElementById('view'));
    window.odotia = game; // ladenie z konzoly a testy v prehliadači
    await game.start();
  } catch (e) {
    console.error(e); const znova = () => location.reload();
    ({
      siet: () => porucha('Nepodarilo sa stiahnuť časť hry. Skontroluj pripojenie na internet a skús to znova.', 'Skúsiť znova', () => { if (window.odotia) return znova(); document.getElementById('load').textContent = 'Otváram kráľovstvo…'; spusti(); }),
      webgl: () => porucha('Hra potrebuje WebGL 2. Skús ju otvoriť v inom prehliadači alebo zapnúť hardvérovú akceleráciu.', 'Skúsiť znova', znova),
      ina: () => porucha('Hru sa nepodarilo spustiť. Skús to znova. Ak to nepomôže, otvor ju v inom alebo novšom prehliadači.', 'Skúsiť znova', znova),
    })[pricina(e, !!document.createElement('canvas').getContext('webgl2'))]();
  }
}
