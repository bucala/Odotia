import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** Nahrávky hlasov tvoria polovicu súboru. V zostavení preto nie sú v kóde, ale až za ním ako komentár (v značke script by ich prehliadač pri čítaní stále dokola kontroloval): hra sa spustí skôr, než sa dočítajú, a prehliadač ich nespracúva ako program. */
const voices = () => {
  const cut = /hlasy\.bin\?inline$/; let path;
  return [{ name: 'odotia-hlasy', apply: 'build', enforce: 'pre', load(id) { if (cut.test(id)) { path = id.replace(/\?.*$/, ''); return 'export default null'; } } },
    { name: 'odotia-hlasy-za-kod', apply: 'build', enforce: 'post',
    generateBundle: { order: 'post', handler(_, bundle) {
      const page = Object.values(bundle).find((f) => f.fileName.endsWith('.html')), s = String(page.source), a = s.search(/<script type="module"/), b = s.indexOf('</script>', a) + 9; if (a < 0 || b - a < 1e5 || !path) throw new Error('V zostavení chýba kód alebo hlasy.');
      const code = s.slice(a, b).replace(/^<script type="module"[^>]*>/, '<script type="module" async>'), rest = s.slice(0, a) + s.slice(b), end = rest.lastIndexOf('</body>');
      page.source = `${rest.slice(0, end)}${code}\n<div id="hlasy" hidden><!--${readFileSync(path).toString('base64')}--></div>\n${rest.slice(end)}`;
    } } }];
};
/** Všetky prehliadače s WebGL 2 poznajú woff2, starší formát písma je navyše. */
const woff2 = () => ({ name: 'odotia-pismo', enforce: 'pre', transform(code, id) { if (/@fontsource.*\.css/.test(id)) return code.replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, ''); } });
/** Presmerovanie pre GitHub Pages patrí iba do zdrojového index.html, v hre by sa točilo dokola. */
const noRedirect = () => ({ name: 'odotia-presmerovanie', transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/<!--pages[^]*?<!--\/pages-->\n/, '') } });

const [split, pack] = voices();
// Výsledkom je jediný dist/index.html, ktorý sa dá otvoriť alebo nahrať kamkoľvek.
export default defineConfig({ base: './', assetsInclude: ['**/*.bin'], plugins: [noRedirect(), split, woff2(), viteSingleFile(), pack], build: { target: 'es2022', chunkSizeWarningLimit: 4000 } });
