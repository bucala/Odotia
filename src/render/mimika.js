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

/** Ako ktorá hláska otvorí a roztiahne ústa: [otvorenie, šírka, dôraz]. Pery sa zatvoria pri m, b, p a zaokrúhlia pri o, u. */
const TVAR = { a: [1, 0.05], á: [1, 0.05], ä: [0.85, 0.12], e: [0.68, 0.16], é: [0.7, 0.18], i: [0.36, 0.28], í: [0.38, 0.3], y: [0.36, 0.26], ý: [0.38, 0.28], o: [0.72, -0.3], ó: [0.74, -0.32], ô: [0.62, -0.32], u: [0.34, -0.4], ú: [0.36, -0.42], m: [0, 0], b: [0, 0], p: [0, 0], f: [0.12, 0.05], v: [0.14, 0.04], l: [0.35, 0.06], ľ: [0.35, 0.1], r: [0.32, 0], s: [0.16, 0.2], z: [0.16, 0.2], š: [0.22, -0.18], ž: [0.22, -0.18], č: [0.2, -0.14], c: [0.16, 0.16] };
export function hlasky(text = '') { const out = [], slova = text.toLowerCase().split(/\s+/); for (const [i, w] of slova.entries()) { const d = /[!?]/.test(w) || (w.length > 6 && i % 3 === 0); for (const ch of w) { if (/[.,!?…:;]/.test(ch)) { for (let k = 0; k < 4; k++) out.push([0, 0, false]); continue; } if (!/\p{L}/u.test(ch)) continue; const t = TVAR[ch] ?? [0.24, 0.03]; out.push([t[0], t[1], d]); if (t[0] > 0.6) out.push([t[0], t[1], d]); } out.push([0.12, 0, d]); } return out; }

/** Ústa sa hýbu podľa skutočnej hlasitosti nahrávky, ostré hlásky ich roztiahnu a tmavé zaokrúhlia. Bez zvuku sa použije pokojný výpočet v anim.js. */
export class Mimika {
  constructor(audio) { this.audio = audio; this.face = tone(); this.open = 0; this.wide = 0; this.beat = 0; this.peak = 0.05; this.at = -1; this.live = false; this.buf = new Uint8Array(512); }
  line(text) { this.face = tone(text); this.peak = 0.05; this.rec = hlasky(text); this.slovo = this.zac = 0; this.dur = 0; this.vo = this.vw = this.zivo = 0; }
  /** Ako dlho replika trvá; podľa toho sa hlásky rozložia v čase. */
  dlzka(s) { this.dur = Math.max(0.4, s); this.zac = this.at; }
  /** Tvar úst práve vyslovenej hlásky a dôraz slova. */
  hlaska(time, dt) { const L = this.rec; if (!L?.length || !this.dur) return; if (this.zac < 0 || this.zac === undefined) this.zac = time; const u = clamp((time - this.zac) / this.dur, 0, 0.999), h = L[Math.floor(u * L.length)], k = 1 - Math.exp(-26 * dt); this.vo += (h[0] - this.vo) * k; this.vw += (h[1] - this.vw) * k; this.zivo += ((h[2] ? 1 : 0) - this.zivo) * (1 - Math.exp(-7 * dt)); }
  tick(time) {
    const dt = clamp(time - this.at, 0, 0.1); this.at = time; this.hlaska(time, dt); const A = this.audio; this.live = !!A.talk && A.ctx?.state === 'running'; if (!this.live) { this.open = this.wide = this.beat = 0; return; }
    if (this.bus !== A.voice) { this.bus = A.voice; this.ear = A.ctx.createAnalyser(); this.ear.fftSize = 512; A.voice.connect(this.ear); }
    const b = this.buf; this.ear.getByteTimeDomainData(b); let e = 0, z = 0; for (let i = 0; i < b.length; i++) { const v = (b[i] - 128) / 128; e += v * v; if (i && b[i] >= 128 !== b[i - 1] >= 128) z++; }
    e = Math.sqrt(e / b.length); this.peak = Math.max(0.03, e, this.peak * Math.exp(-0.5 * dt)); const l = clamp((e / this.peak - 0.08) * 1.25, 0, 1), q = l > 0.1 ? clamp((z / b.length - 0.055) * 7, -0.28, 0.4) : 0, k = 1 - Math.exp(-(l > this.open ? 32 : 17) * dt);
    this.open += (l - this.open) * k; this.wide += (q - this.wide) * (1 - Math.exp(-14 * dt)); this.beat += (l - this.beat) * (1 - Math.exp(-3.5 * dt));
  }
  /** Doplní pokyny pre tvár hovoriaceho aj toho, kto počúva. `i` rozhodí poslucháčov, aby neprikyvovali naraz. */
  dress(o, time, i = 0) {
    if (time !== this.at) this.tick(time); const f = this.face; o.face = f;
    if (o.talk) { if (this.live) { o.open = this.open * (this.dur ? 0.34 + 0.72 * this.vo : 0.78) * f.loud; o.wide = this.wide * (this.dur ? 0.5 : 1) + this.vw * Math.min(1, this.open * 2.2); } else if (this.dur) { o.open = this.vo * 0.6 * f.loud; o.wide = this.vw; } o.zdvih = this.zivo; o.part = 1; const nod = this.live ? this.beat : 0.4 + 0.4 * Math.sin(time * 2.3); o.lookP = (o.lookP ?? 0) + (nod - 0.35) * 0.3 - f.brow * 0.05 - this.zivo * 0.05; o.look = (o.look ?? 0) + Math.sin(time * 0.9 + i) * 0.09; } else { o.part = 0.5; const w = (time * 0.31 + i * 0.37) % 1; o.lookP = (o.lookP ?? 0) + (w < 0.16 ? Math.sin((w / 0.16) * 12.57) * 0.09 : 0) + (f.brow > 0.6 ? 0.05 : 0); }
  }
}
