import { clamp } from '../core/math.js';

/** Výraz tváre podľa toho, čo postava hovorí. Prvé pravidlo, ktoré sedí, vyhráva; otáznik a výkričník sa pridajú navyše. */
const RULES = [
  [/(^|[^\p{L}])(ha(-?ha)+|he(-?he)+|hi(-?hi)+|cha(-?cha)+)/iu, { smile: 0.85, brow: 0.25 }],
  [/zradc|zradil|nenávid|pomst|prekliat|zabij|zomri|hlupá|zbabel|dosť!|nikdy!|bodaj|krvi/iu, { smile: -0.2, angry: 0.75 }],
  [/bojím|strach|mŕtv|zomrel|umrel|plač|plak|slz|smut|smút|bohužiaľ|prepáč|odpusť|strati|chýba|bolí|sám ostal/iu, { smile: -0.26, brow: 0.8 }],
  [/ďakuj|vďak|lásk|milujem|ľúbim|vitaj|(^|[^e])priate|(^|[^e])šťast|výborn|gratul|nádher|krásn|som rád|teší|sláv|hurá|smej|žart|koláč/iu, { smile: 0.55, brow: 0.2 }],
];
const CALM = { smile: 0.06 };
export function tone(text = '') { const f = { smile: 0, angry: 0, brow: 0, loud: 1, ...(RULES.find(([re]) => re.test(text))?.[1] ?? CALM) }; if (text.includes('?')) f.brow = Math.min(1, f.brow + 0.4); if (text.includes('!')) { f.loud = 1.25; f.brow = Math.min(1, f.brow + 0.12); } return f; }

/** Ústa sa hýbu podľa skutočnej hlasitosti nahrávky, ostré hlásky ich roztiahnu a tmavé zaokrúhlia. Bez zvuku sa použije pokojný výpočet v anim.js. */
export class Mimika {
  constructor(audio) { this.audio = audio; this.face = tone(); this.open = 0; this.wide = 0; this.beat = 0; this.peak = 0.05; this.at = -1; this.live = false; this.buf = new Uint8Array(512); }
  line(text) { this.face = tone(text); this.peak = 0.05; }
  tick(time) {
    const dt = clamp(time - this.at, 0, 0.1); this.at = time; const A = this.audio; this.live = !!A.talk && A.ctx?.state === 'running'; if (!this.live) { this.open = this.wide = this.beat = 0; return; }
    if (this.bus !== A.voice) { this.bus = A.voice; this.ear = A.ctx.createAnalyser(); this.ear.fftSize = 512; A.voice.connect(this.ear); }
    const b = this.buf; this.ear.getByteTimeDomainData(b); let e = 0, z = 0; for (let i = 0; i < b.length; i++) { const v = (b[i] - 128) / 128; e += v * v; if (i && b[i] >= 128 !== b[i - 1] >= 128) z++; }
    e = Math.sqrt(e / b.length); this.peak = Math.max(0.03, e, this.peak * Math.exp(-0.5 * dt)); const l = clamp((e / this.peak - 0.08) * 1.25, 0, 1), q = l > 0.1 ? clamp((z / b.length - 0.055) * 7, -0.28, 0.4) : 0, k = 1 - Math.exp(-(l > this.open ? 32 : 17) * dt);
    this.open += (l - this.open) * k; this.wide += (q - this.wide) * (1 - Math.exp(-14 * dt)); this.beat += (l - this.beat) * (1 - Math.exp(-3.5 * dt));
  }
  /** Doplní pokyny pre tvár hovoriaceho aj toho, kto počúva. `i` rozhodí poslucháčov, aby neprikyvovali naraz. */
  dress(o, time, i = 0) {
    if (time !== this.at) this.tick(time); const f = this.face; o.face = f;
    if (o.talk) { if (this.live) { o.open = this.open * 0.78 * f.loud; o.wide = this.wide; } o.part = 1; const nod = this.live ? this.beat : 0.4 + 0.4 * Math.sin(time * 2.3); o.lookP = (o.lookP ?? 0) + (nod - 0.35) * 0.3 - f.brow * 0.05; o.look = (o.look ?? 0) + Math.sin(time * 0.9 + i) * 0.09; } else { o.part = 0.5; const w = (time * 0.31 + i * 0.37) % 1; o.lookP = (o.lookP ?? 0) + (w < 0.16 ? Math.sin((w / 0.16) * 12.57) * 0.09 : 0) + (f.brow > 0.6 ? 0.05 : 0); }
  }
}
