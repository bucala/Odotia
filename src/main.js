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

/** Na webe sa hra nesmie dať vložiť do cudzej stránky, ktorá by cez ňu kradla ťuknutia. Vlastné ukážky mimo webu to neobmedzuje. */
const framed = location.protocol === 'https:' && location.hostname.endsWith('.github.io') && top !== self;
if (framed) { const a = document.createElement('a'); a.href = location.origin + location.pathname; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Otvoriť Odotiu na jej vlastnej stránke'; document.getElementById('load').replaceChildren(a); } else try {
  await loadHumans();
  const game = new Game(document.getElementById('view'));
  window.odotia = game; // ladenie z konzoly a testy v prehliadači
  game.start();
} catch (e) {
  console.error(e);
  document.getElementById('load').textContent = 'Hra potrebuje WebGL 2. Skús ju otvoriť v inom prehliadači alebo zapnúť hardvérovú akceleráciu.';
}
