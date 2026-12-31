import { createHash } from 'node:crypto';
import { defineConfig } from 'vite';

/** Bezpečnostné pravidlá hotovej hry. Spustí sa iba kód zo súborov hry (nič vložené do stránky, žiadny `eval` ani `onclick`), sťahuje sa iba z jej vlastnej adresy a spojiť sa dá navyše len s Diskom Google. Úvodný súbor má aj odtlačok: podvrhnutý prehliadač odmietne. */
const guard = () => ({ name: 'odotia-ochrana', apply: 'build', enforce: 'post', generateBundle: { order: 'post', handler(_, bundle) {
  const page = Object.values(bundle).find((f) => f.fileName.endsWith('.html')); let s = String(page.source); if (/<script(?![^>]*\ssrc=)[^>]*>/.test(s) || !s.includes('<meta charset="utf-8">')) throw new Error('Čakal som iba skripty v samostatných súboroch.');
  const sri = (tag, name) => { const f = bundle[name.replace(/^\.\//, '')]; if (!f) throw new Error(`Chýba súbor ${name}`); return tag.replace(/>$/, ` integrity="sha384-${createHash('sha384').update(f.code ?? f.source).digest('base64')}">`); };
  s = s.replace(/<script[^>]*\ssrc="([^"]+)"[^>]*>/g, sri).replace(/<link[^>]*rel="(?:modulepreload|stylesheet)"[^>]*href="([^"]+)"[^>]*>/g, sri);
  const rules = ["default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self'", "media-src 'self' data: blob:", "connect-src 'self' https://www.googleapis.com data: blob:", "base-uri 'none'", "form-action 'none'"].join('; ');
  page.source = s.replace('<meta charset="utf-8">', () => `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${rules}">\n<meta name="referrer" content="no-referrer">`);
} } });
/** Všetky prehliadače s WebGL 2 poznajú woff2, starší formát písma je navyše. */
const woff2 = () => ({ name: 'odotia-pismo', enforce: 'pre', transform(code, id) { if (/@fontsource.*\.css/.test(id)) return code.replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, ''); } });
/** Presmerovanie pre GitHub Pages patrí iba do zdrojového index.html, v hre by sa točilo dokola. */
const noRedirect = () => ({ name: 'odotia-presmerovanie', transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/<!--pages[^]*?<!--\/pages-->\r?\n/, '') } });
/** Kód sa delí na knižnicu 3D, údaje hry a hru samotnú: po úprave hry si prehliadač sťahuje iba to, čo sa zmenilo. */
const part = (id) => (id.includes('node_modules/three') ? 'three' : id.includes('/src/data/') ? 'data' : undefined);

export default defineConfig({ base: './', assetsInclude: ['**/*.bin'], plugins: [noRedirect(), woff2(), guard()], build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: (f) => (/\.(bin|webp|jpg|woff2)$/.test(f) ? false : undefined), rollupOptions: { output: { manualChunks: part, entryFileNames: 'assets/[name]-[hash].js', chunkFileNames: 'assets/[name]-[hash].js' } } } });
