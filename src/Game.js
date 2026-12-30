import { Mimika } from './render/mimika.js';
import { RICH } from './render/humans.js';
import { RIGS, outfit } from './render/rig.js';
import * as THREE from 'three';
import { Skins, bitmap } from './render/skins.js';
import { Meshes } from './render/meshes.js';
import { RELIEF } from './world/kit.js';
import { Bag } from './quests/Bag.js';
import { Rozsirenia } from './quests/Rozsirenia.js';
import { Treasure } from './quests/Treasure.js';
import { Homes } from './quests/Homes.js';
import { Abyss } from './quests/Abyss.js';
import { Yeti } from './quests/Yeti.js';
import { Witch } from './quests/Witch.js';
import { Traders } from './quests/Traders.js';
import { Band } from './quests/Band.js';
import { Beggar } from './quests/Beggar.js';
import { Tajnosti } from './quests/Tajnosti.js';
import { Church } from './quests/Church.js';
import { Kat } from './quests/Kat.js';
import { Veza } from './quests/Veza.js';
import { LIST } from './ui/list.js';
import { Quirks } from './quests/Quirks.js';
import { Road } from './quests/Road.js';
import { Unicorn } from './quests/Unicorn.js';
import { Farm } from './quests/Farm.js';
import { Wild } from './quests/Wild.js';
import { Horse } from './quests/Horse.js';
import { Thief } from './quests/Thief.js';
import { Jester } from './quests/Jester.js';
import { Romance } from './quests/Romance.js';
import { Shadow } from './quests/Shadow.js';
import { Wedding } from './quests/Wedding.js';
import { KEY, Saves } from './core/saves.js';
import { Errors } from './core/chyby.js';
import { transfer } from './core/prenos.js';
import { Update } from './core/update.js';
import { Cloud } from './core/cloud.js';
import { GFX, LAMPS, SHADOW } from './render/gfx.js';
import { mapaScreen } from './ui/mapa/VelkaMapa.js';
import { bagScreen, lockScreen, lootScreen, shopScreen, tavernScreen, traderScreen } from './ui/Chest.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import * as data from './data/index.js';
import { EventBus } from './core/EventBus.js';
import { Input } from './core/Input.js';
import { Pad } from './core/Pad.js';
import { Gate, Tempo, PROBE } from './core/tempo.js';
import { Meter } from './core/meranie.js';
import { FINE, cullRigs, prepare, setLod } from './render/lod.js';
import { castTogether } from './render/tienpostav.js';
import { isFull, setFull } from './core/fullscreen.js';
import { Audio } from './core/Audio.js';
import { levelsFrom } from './core/sounds.js';
import { Combat } from './combat/Combat.js';
import { Character } from './combat/Character.js';
import { Hrac, UHOL } from './combat/Hrac.js';
import { DialogueSystem } from './quests/Dialogue.js';
import { QuestSystem, resolveEnding, storyFlag } from './quests/Quests.js';
import { druhUlohy } from './quests/Dennik.js';
import { Escort } from './quests/Escort.js';
import { Triggers } from './quests/Triggers.js';
import { FX } from './render/fx.js';
import { Environment } from './render/environment.js';
import { AtmosPass } from './render/atmos.js';
import { makeRig } from './render/models.js';
import { animateBeast, animateDragon, animateHuman } from './render/anim.js';
import { buildZone } from './world/zones.js';
import { makeBarrier, makeProp, makeThing } from './world/props.js';
import { ziara } from './render/Znacky.js';
import { Birds } from './world/birds.js';
import { tickWind } from './world/kit.js';
import { POOLS } from './world/paths.js';
import { surfaceAt, waterNear } from './world/surface.js';
import { nextPortal, waypoint } from './world/route.js';
import { elite, scaling, tuned } from './combat/difficulty.js';
import { angDiff, clamp, damp, dist2, yawTo } from './core/math.js';
import { Hud } from './ui/Hud.js';
import * as Screens from './ui/Screens.js';
import gadin from './assets/gadin.jpg';
import mussuh from './assets/mussuh.jpg';
import belle from './assets/belle.jpg';
import pirri from './assets/pirri.jpg';

const LAKE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><radialGradient id="a" cy=".35"><stop stop-color="#8fe0f0"/><stop offset=".6" stop-color="#1f6f95"/><stop offset="1" stop-color="#0a2238"/></radialGradient><rect width="160" height="160" fill="url(#a)"/><g fill="none" stroke="#d8f8ff" stroke-width="3"><ellipse cx="80" cy="98" rx="18" ry="6"/><ellipse cx="80" cy="98" rx="40" ry="14" opacity=".7"/><ellipse cx="80" cy="98" rx="64" ry="24" opacity=".4"/></g><path d="M80 34c12 20 18 28 18 38a18 18 0 0 1-36 0c0-10 6-18 18-38z" fill="#e8fcff"/></svg>')}`;
const SLAB = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><radialGradient id="a" cy=".9"><stop stop-color="#a02c0c"/><stop offset="1" stop-color="#160a0c"/></radialGradient><rect width="160" height="160" fill="url(#a)"/><path d="M34 160 40 34 78 20l42 12 8 128z" fill="#3a2e32" stroke="#1a1216" stroke-width="4"/><g stroke="#ff7a2c" stroke-width="6" stroke-linecap="round"><path d="M56 56h14m10 0h26M54 76h30m10 0h12M54 96h10m10 0h32M52 116h24m10 0h22M52 136h16m10 0h30"/></g></svg>')}`;
const ART = { gadin, mussuh, belle, pirri, jazero: LAKE, napis: SLAB, list: LIST }, { reached, stepOf } = data;
const PREFS = 'odotia-nastavenia', loadPrefs = () => { try { return JSON.parse(localStorage.getItem(PREFS)) ?? {}; } catch { return {}; } };
const MODEL_OF = { radim: 'kovac', mestan1: 'mestan', mestan2: 'mestanka', povstalec1: 'povstalec', povstalec2: 'povstalkyna', povstalec3: 'povstalec', povstalec4: 'povstalkyna', smilenus1: 'smilenus', yetoslav: 'yeti', sepot: 'tmar', klon: 'bosorka_klon', zlodej: 'upir', rohan: 'chrabros', pasak: 'povstalec', pasak_kusa: 'povstalkyna' };
/** Kam sa vracia hráč, ktorý si chce vybrať iný koniec: úloha a miesto. */
const BACK = { m20: [0, -26, 180], f_tmar: [0, 14, 180] }, CHOICES = ['final', 'za_tmarom', 'domov', 'srdce_spolu', 'svadba', 'stavba', 'straz', 'hlas', 'ano', 'ano_torta'];
const storage = () => { try { return localStorage; } catch { return null; } };
/** Kraje mimo hlavnej trasy, kde lúč ukazuje aj na vedľajšie úlohy. */
const ASIDE = new Set(['baziny', 'mraz', 'pust', 'pristav']);
/** Kto pri činnosti sedí, ten sa za hrdinom neotáča ani nevstane. */
const SEATED = new Set(['sit', 'toast', 'play', 'knit', 'weep', 'sleep', 'turecky']);
/** Farebné doladenie a tmavšie okraje: robí ich rovno posledný krok, ktorý prevádza farby pre obrazovku. */
const GRADE = 'vec3 c=gl_FragColor.rgb; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.06); c+=vec3(-.012,.0,.022)*(1.-l)+vec3(.018,.006,-.012)*l; float d=length((vUv-.5)*vec2(1.05,1.)); c*=1.-.32*smoothstep(.32,.8,d); gl_FragColor=vec4(c,1.); }';
const finish = () => { const p = new OutputPass(), m = p.material, i = m.fragmentShader.lastIndexOf('}'); m.fragmentShader = m.fragmentShader.slice(0, i) + GRADE; return p; };

/** Plynulé sledovanie pohybujúceho sa cieľa. Odstup závisí iba od rýchlosti, nie od dĺžky snímky, takže nerovnaké snímky obrazom nemyknú. */
function follow(v, from, to, k, dt) { if (dt <= 0) return; const e = Math.exp(-k * dt), q = 1 / (k * dt); for (const a of ['x', 'y', 'z']) { const lag = (to[a] - from[a]) * q; v[a] = to[a] - lag + (v[a] - from[a] + lag) * e; } }
export class Game {
  constructor(canvas) {
    this.data = data; this.errors = new Errors(); this.canvas = canvas; canvas.tabIndex = 0;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; castTogether(r);
    this.skins = new Skins(r); this.meshes = new Meshes(); this.scene = new THREE.Scene(); this.scene.addEventListener('pribudlo', (e) => this.adopt(e.root)); this.camera = new THREE.PerspectiveCamera(58, 1, 0.1, 2200); this.input = new Input(canvas); this.env = new Environment(this.scene, r, { shadow: this.input.touch ? 1024 : 2048 }); this.audio = new Audio(); this.mimika = new Mimika(this.audio); this.bus = new EventBus();
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.input.touch ? 2 : 4 })); const [flat, world] = [this.composer.renderTarget1, this.composer.renderTarget2]; world.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); flat.samples = 0; flat.depthBuffer = false; /* hrany sa vyhladzujú iba tam, kam sa kreslí svet; efekty už hrany nemajú */ this.composer.addPass(new RenderPass(this.scene, this.camera)); this.composer.addPass((this.atmos = new AtmosPass(this.camera))); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.55, 0.92); this.composer.addPass(this.bloom); this.composer.addPass(finish());
    this.fx = new FX(this.scene, { sound: (n, p) => this.audio.play(n, p), text: (c, t, k) => this.hud.text(c, t, k) });
    this.fx.camera = this.camera; if (this.input.touch) this.fx.density = 0.55; this.lamps = Array.from({ length: this.input.touch ? 3 : 5 }, () => { const l = new THREE.PointLight('#ff9a4a', 0, 17, 1.7); this.scene.add(l); return l; });
    this.prefs = loadPrefs(); this.quality = this.prefs.quality ?? 'auto'; this.audio.levels = levelsFrom(this.prefs.levels); this.look = { speed: 1, shake: 1, flip: false, subs: true, ...this.prefs.play }; this.gfx = { ...GFX.high }; this.gate = new Gate(r.getContext()); this.meter = new Meter(r.getContext()); this.tempo = new Tempo(this.prefs.fps ?? 'auto', this.prefs.auto?.cap ?? 120); this.portraits = {}; this.npcs = []; this.props = []; this.barriers = []; this.portals = []; this.dying = []; this.state = 'boot'; this.camYaw = Math.PI; this.camPitch = 0.22; this.camDist = 5; this.zoom = 5.4; this.camPos = new THREE.Vector3(); this.time = 0; this.shot = 0; this.menuRigs = []; this.menuFocus = null; this.treasure = new Treasure(this); this.witch = new Witch(this); this.traders = new Traders(this); this.quirks = new Quirks(this); this.road = new Road(this); this.unicorn = new Unicorn(this); this.farm = new Farm(this); this.wild = new Wild(this); this.horse = new Horse(this); this.thief = new Thief(this); this.homes = new Homes(this); this.abyss = new Abyss(this); this.yeti = new Yeti(this); this.jester = new Jester(this); this.hrac = new Hrac(this); this.romance = new Romance(this); this.shadow = new Shadow(this); this.wedding = new Wedding(this); this.band = new Band(this); this.church = new Church(this); this.kat = new Kat(this); this.veza = new Veza(this); this.beggar = new Beggar(this); this.taj = new Tajnosti(this); this.ext = new Rozsirenia(this); this.saves = new Saves(storage(), { heroes: data.PLAYABLE, zones: Object.keys(data.zones), quests: data.quests.main.map((q) => q.id), version: data.zmeny.verzia, transfer: (s) => transfer(s, data) }); this.cloud = new Cloud(data.cloud, this.saves); this.saves.onWrite = () => this.cloud.nudge();
    this.beam = ziara(); this.beam.visible = false; this.scene.add(this.beam);
    this.reset(); this.pad = new Pad(this); this.hud = new Hud(this); this.bindInput(); addEventListener('resize', () => this.resize()); this.setQuality(this.quality); addEventListener('pointerdown', (e) => this.menuPoke(e)); document.addEventListener('visibilitychange', () => { if (!document.hidden) return; this.keep(); if (this.state === 'play') this.pause(); }, true); addEventListener('pagehide', () => this.keep()); setInterval(() => { if (this.state === 'play') this.keep(); }, 60000);
    addEventListener('storage', (e) => { if (e.key !== KEY) return; if (this.saves.refresh() && document.querySelector('.titlepage')) Screens.title(this); });
    this.update = new Update({ prepare: () => this.beforeUpdate(), show: () => Screens.updateReady(this) });
    this.renderer.domElement.addEventListener('webglcontextlost', () => { const lower = { ultra: 'high', high: 'medium', custom: 'medium', medium: 'low' }[this.quality]; if (document.hidden) return; if (this.bench) this.savePrefs(this.bench.fallback()); else if (lower) this.savePrefs({ quality: lower }); else if (this.quality === 'auto') this.savePrefs({ auto: { cap: 60, ...this.prefs.auto, level: 'low', scale: 0.6 } }); }); // grafická karta to neuniesla: po obnovení začne hra na nižšej úrovni
    this.renderer.domElement.addEventListener('webglcontextrestored', () => location.reload()); // telefón po uspaní zahodí grafickú pamäť; postup je uložený
  }

  // ---- stav hry -------------------------------------------------------------
  reset() {
    this.combat = new Combat({ bus: (this.bus = new EventBus()), fx: this.fx, map: null }); this.prog = { level: 1, xp: 0, need: data.upgrades.xpCurve.base, points: 0, up: {} }; this.hope = 0; this.flags = {}; this.perks = {}; this.usedProps = {}; this.life = {}; this.recruits = 0; this.escort = new Escort(this);
    this.quests = new QuestSystem({ data: data.quests, zones: data.zones, bus: this.bus, run: (a, d) => this.run(a, d) }); this.dialogue = new DialogueSystem({ data: data.dialogues, bus: this.bus, format: (s) => s.replaceAll('{hero}', this.hero?.name ?? ''), run: (a) => this.run(a), flag: (f) => this.flag(f), can: (n) => (this.bag?.coins ?? 0) >= (n.coins ?? 0) }); this.triggers = new Triggers({ data: data.triggers, bus: this.bus, game: this }); this.bindEvents(); this.boss = null; this.target = null;
  }
  bindEvents() {
    const b = this.bus, h = () => this.hud; this.ext.bind(b);
    b.on('dialogue:line', (l) => { h().line(l); this.speaker = l.who; this.mimika.line(l.text); this.talkEnd = this.time + (this.audio.say(l.who, l.text) || Math.min(5, (l.text?.length ?? 40) / 17)); this.mimika.dlzka(this.talkEnd - this.time); const D = this.dialogue, nx = D.lines?.[D.i + 1]; if (nx) this.audio.expect(nx.who, D.format(nx.text)); }); b.on('dialogue:start', () => { this.horse.off(); this.input.setEnabled(false); this.inTalk = 0; }); b.on('dialogue:end', () => { this.audio.hush(); h().endDialogue(); this.speaker = null; if (this.state === 'play') this.input.setEnabled(true); }); b.on('bark', ({ who, text, now }) => h().bark(who, text.replaceAll('{hero}', this.hero?.name ?? ''), now));
    b.on('quest:update', () => h().quest()); b.on('quest:start', ({ quest }) => { this.areaNow = new Set(); if (this.hero) this.checkpoint = this.hero.pos.clone(); h().toast('Nová úloha', quest.title); this.save(); if (BACK[quest.id]) this.back = { ...this.snapshot(), pos: BACK[quest.id], back: undefined }; }); b.on('quest:complete', ({ quest }) => { this.audio.play('quest'); this.gainXp(quest.reward?.xp ?? 40 + this.quests.step * 6); if (quest.reward?.points) { this.prog.points += quest.reward.points; h().toast(quest.reward.points > 1 ? `Splnené, body vylepšenia: ${quest.reward.points}` : 'Splnené, bod vylepšenia navyše', quest.title); } for (const c of this.barriers) if (reached(this.quests.step, c.after) && c.opening === undefined) { c.open(); this.audio.play(c.kind === 'gate' ? 'gate' : 'vanish', { x: c.pos[0], z: c.pos[1] }); } this.addNpcs(); });
    b.on('side:start', ({ quest }) => h().toast(druhUlohy(quest), quest.title)); b.on('side:ready', () => this.audio.play('pickup')); b.on('side:done', ({ quest }) => { this.audio.play('quest'); this.prog.points += quest.reward.points; this.gainXp(quest.reward.xp); const { coins, flag, points } = quest.reward; if (coins) { this.bag.coins += coins; this.coins(coins, this.hero); } if (flag) this.raise(flag); h().toast(points > 1 ? `Splnené, body vylepšenia: ${points}` : points ? 'Splnené, bod vylepšenia navyše' : 'Splnené', quest.title); this.save(); });
    b.on('enemy:killed', ({ char }) => { if (char.def.boss) { this.slow = 1.1; if (this.boss === char) this.boss = null; } this.gainXp(char.def.xp * (char.group === 'ochranka' || char.group === 'arena' ? 0.3 : 1)); if (char.id === 'bazo') this.raise('bazo_hotovo'); if (!char.master) this.coins(this.bag.drop(char.def), char); this.fx.burst(char.pos, '#ffcf80', 10, { up: 4 }); }); b.on('enemy:summon', (ev) => { const { type, pos } = ev, e = (ev.char = this.spawnEnemy(type, pos.x, pos.z)); e.ai.awake = true; this.fx.burst(pos, '#ff7040', 26, { up: 5 }); }); b.on('boss:engaged', ({ char }) => { this.boss = char; h().toast(char.def.title ?? '', char.name); this.audio.play(char.def.model === 'hrungar' ? 'roar' : 'horn'); });
    b.on('chest:opened', ({ chest }) => this.witch.opened(chest)); b.on('char:removed', ({ char }) => { this.fx.burst(char.pos, '#c8b8a8', 14, { up: 2 }); this.dropView(char); }); b.on('char:damaged', ({ char, source }) => { if (source === this.hero && char.team === 'enemy') this.combat.focus = char; this.cry(char); if (char === this.hero) { this.pad.buzz(140, 0.6); if (char.hp > 0 && char.hp < char.maxHp * 0.3) b.emit('hero:low'); } });
    b.on('form:start', ({ char }) => { if (char === this.hero) this.horse.off(); char.formColor = char.form.color ?? '#ff9a50'; this.formRig(char, char.form.model, char.form.scale); this.fx.vanish(char.pos.clone(), char.formColor); }); b.on('form:end', ({ char }) => { this.formRig(char, null); this.fx.burst(char.pos, char.formColor, 40, { up: 6 }); }); b.on('hero:dead', () => this.onDeath()); b.on('ability:used', ({ char, slot }) => { const n = CAST[char.ability(slot)?.id]; if (n) this.audio.play(n, char.pos); if (char === this.hero) { this.yeti.struck(slot); if (slot === 'super') this.pad.buzz(420, 0.9); } if (char === this.hero && slot === 'defense') this.treasure.guard(); });
  }
  bindInput() {
    const i = this.input; i.on('ability', (s) => { this.queued = { s, t: 0.28 }; }); i.on('unlock', () => { if (this.state === 'play' && i.enabled) this.pause(); });
    i.on('key', (k) => { if (this.dialogue.active) { if (['KeyE', 'Enter', 'Space'].includes(k) && document.activeElement?.closest?.('#s-choices') == null) this.advanceDialogue(); const n = +k.replace('Digit', ''); if (n) this.choose(n - 1); return; } if (this.state !== 'play') { if (['KeyU', 'KeyI', 'KeyM', 'KeyJ', 'KeyP', 'Escape'].includes(k) && this.state === 'pause' && this.resumable) this.resume(); return; } if (k === 'KeyE') this.interact(); if (k === 'KeyU') this.openUpgrades(); if (k === 'KeyI') this.openBag(); if (k === 'KeyM') this.openMap(); if (k === 'KeyJ') this.ext.dennik(); if (k === 'KeyT') this.ext.rozkaz(); if (k === 'KeyG') this.ext.vypi(); if (k === 'KeyH' && !this.hero.air) this.horse.toggle(); if (k === 'KeyP' || k === 'Escape') this.pause(); if (k === 'Space') this.dodge(); if (Hrac.skok(k)) this.hrac.skoc(); });
  }

  mods() { const u = this.prog.up, t = Object.fromEntries(data.upgrades.tree.map((x) => [x.stat, 1 + (u[x.id] ?? 0) * x.per])), L = this.prog.level - 1, lb = data.upgrades.levelBonus, dmg = (1 + L * lb.damage), B = (k) => (this.bag?.mod(k) ?? 1) * this.ext.nasob(k), hp = (1 + L * lb.hp) * (this.perks.alwin ? 1.1 : 1) * (this.perks.rany ? 1.15 : 1); return { hero: { speed: B('speed'), hp: hp * t.hp * B('hp'), damage: dmg * t.damage * B('damage') * (this.perks.ukradnuta_sila ? 1.2 : 1) * (this.perks.cepele ? 1.15 : 1), manaRegen: t.manaRegen * B('manaRegen'), cooldown: (2 - t.cooldown) * B('cooldown') * (this.perks.striebro ? 0.92 : 1), cost: this.bag?.cost ?? 1 }, party: { hp: hp * 1.35 * t.party * this.ext.nasob('party'), damage: dmg * 0.42 * t.party * this.ext.nasob('party'), manaRegen: 1, cooldown: 1.35 } }; }
  applyMods() { const m = this.mods(); if (this.hero) this.hero.wings = !!this.bag?.wings; for (const c of this.party) { const k = c.hp / c.maxHp; c.mods = { ...c.mods, ...(c === this.hero ? m.hero : m.party) }; if (!c.immortal) { c.maxHp = Math.round(c.def.stats.hp * c.mods.hp); c.hp = c.maxHp * k; } } }
  gainXp(n) { const p = this.prog; p.xp += n; let up = false; while (p.xp >= p.need) { p.xp -= p.need; p.level++; p.points++; p.need = Math.round(p.need * data.upgrades.xpCurve.growth); up = true; } if (up) { this.applyMods(); if (this.hero.active) this.hero.hp = this.hero.maxHp; this.fx.ring(this.hero.pos, 4, '#ffe08a', 0.9); this.fx.burst(this.hero.pos, '#ffe08a', 50, { up: 8 }); this.audio.play('levelup'); this.hud.toast('Nová úroveň', `${p.level}. úroveň`); this.bus.emit('level:up', {}); } }
  buyUpgrade(id) { const u = data.upgrades.tree.find((x) => x.id === id), n = this.prog.up[id] ?? 0; if (!this.prog.points || n >= u.max) return false; this.prog.points--; this.prog.up[id] = n + 1; this.applyMods(); this.audio.play('forge'); this.save(); return true; }

  /** Vykoná akcie z JSON-u po poradí; dialóg pozdrží pokračovanie. */
  run(actions, done) {
    const list = [...actions]; const next = () => { const a = list.shift(); if (!a) return done?.(); switch (a.do) {
      case 'bark': this.bus.emit('bark', a); break; case 'dialogue': if (!this.retrying && !(a.raz && this.flags[a.raz])) { if (a.raz) this.flags[a.raz] = true; return this.dialogue.play(a.id, next); } break; case 'spawn': this.spawnGroup(a.group); break;
      case 'hope': this.hope += a.n; break; case 'xp': this.gainXp(a.n); break; case 'flag': if (a.off) delete this.flags[a.id]; else this.raise(a.id); break; case 'pay': this.bag.coins = Math.max(0, this.bag.coins - a.n); this.audio.play('coin'); break; case 'kiss': this.romance.kiss(); break; case 'roh': this.unicorn.sell(); break; case 'party': this.wedding.party(); break; case 'perk': this.perks[a.id] = true; this.applyMods(); break;
      case 'heal': for (const c of this.party) if (c.active) c.hp = c.maxHp; break; case 'ending': this.finish(a); break; case 'travel': this.travel(a.to); break; default: throw new Error(`Neznáma akcia: ${a.do}`); } next(); }; next();
  }

  /** Podmienka repliky: príznak, jeho opak (!) alebo stav lásky. */
  flag(f) { if (f[0] === '!') return !this.flag(f.slice(1)); const L = this.romance; return f === 'laska' ? !!L.partner : f === 'par_gadin' ? L.on : f === 'arena_tri' ? (this.life.arena?.rekord ?? 0) >= 3 : f === 'hrdina_mussuh' ? this.hero?.id === 'mussuh' : storyFlag(f, this.quests) ?? !!this.flags[f]; }
  /** Príznak príbehu. Kto má po ňom zmiznúť, zmizne hneď, a uzavretý mier rozoženie ropušiakov. */
  raise(id) {
    if (this.flags[id]) return; this.flags[id] = true; for (const n of [...this.npcs]) if (n.gone === id) this.dropNpc(n);
    if (id === 'bazo_hotovo' && this.zone?.id === 'baziny') for (const c of [...this.combat.chars]) if (c.id === 'ropusiak' && c.active) { this.fx.vanish(c.pos.clone(), '#b0e050'); this.combat.chars.splice(this.combat.chars.indexOf(c), 1); this.dropView(c); }
    this.bus.emit('flag:set', { flag: id });
  }

  // ---- postavy --------------------------------------------------------------
  /** Podoba hrdinu podľa nasadenej výbavy; spoločníci nosia svoju základnú. */
  lookOf(c, model) { const b = this.bag, gala = model === c.def.model && this.wedding.look(c); if (gala) return gala; if (!b || c !== this.hero || model !== c.def.model) return undefined; const { weapon, outfit } = b.look; return { key: `${weapon}+${outfit}`, weapon: b.get(weapon).look, outfit: b.get(outfit).look }; }
  /** Nasadí výbavu: zmení vzhľad, útoky aj bonusy. */
  redress() { const h = this.hero; this.dress2(h); if (!h.form) { this.scene.remove(h.view.group); h.view.dispose(); this.view(h, h.def.model); this.syncViews(0.001); } this.applyMods(); this.hud.buildActions(); }
  equip(id) { if (!this.bag.equip(id)) return false; this.redress(); this.audio.play({ weapon: 'clang', outfit: 'clank', spell: 'buff' }[this.bag.get(id).slot]); this.tell('item:equipped', { item: id }); this.save(); return true; }
  /** Udalosť počas otvorenej obrazovky počká na jej zatvorenie, aby sa hlášky neprekrývali. */
  tell(name, d) { if (this.state === 'pause') (this.held ??= []).push([name, d]); else this.bus.emit(name, d); }
  dress2(h) { h.abilities = this.ext.schopnosti(h, { ...h.def.abilities, ...this.bag.abilities }); for (const s of ['a1', 'a2', 'a3']) delete h.cooldowns[s]; h.queue = []; h.lockT = 0; }
  coins(n, at) { if (!n) return; this.audio.play('coin', at?.pos ?? null, 0.7); this.fx.burst(at?.pos ?? this.hero.pos, '#ffd25e', 5 + n, { up: 5 }); if (at) this.fx.text(at, `+${n}`, 'coin'); }

  view(c, model) { const r = makeRig(model, this.lookOf(c, model)); r.group.scale.setScalar(c.scale); this.scene.add(r.group); c.view = r; return r; }
  dropView(c) { for (const r of [c.view, c.baseView]) if (r) { this.scene.remove(r.group); r.dispose(); } if (c.dome) { this.scene.remove(c.dome); this.fx.drop(c.dome); } c.view = c.baseView = c.dome = null; }
  formRig(c, model, scale = 1) { if (model) { c.baseView = c.view; c.baseView.group.visible = false; this.view(c, model).group.scale.multiplyScalar(scale); } else if (c.baseView) { this.scene.remove(c.view.group); c.view.dispose(); c.view = c.baseView; c.view.group.visible = true; c.baseView = null; } }
  makeParty(heroId) {
    this.quests.hero = heroId; this.quests.hotova = (q) => q.id === 'a_skuska' && this.flag('arena_tri');
    this.party = []; for (const id of [heroId, ...data.PLAYABLE.filter((p) => p !== heroId), 'pirri']) { const c = new Character(id, data.characters[id], { team: 'hero', control: id === heroId ? 'player' : 'ai' }); if (id === heroId) { this.hero = c; this.dress2(c); } this.view(c, c.def.model); this.party.push(c); this.combat.chars.push(c); }
    this.hero = this.combat.hero = this.party[0]; this.hero.cooldowns.super = { t: 20, max: this.hero.abilities.super.cooldown }; this.applyMods(); for (const c of this.party) c.hp = c.maxHp; this.hud.setParty(this.hero, this.party.slice(1));
  }
  spawnEnemy(type, x, z, group) {
    const step = this.ext.krok(this.quests.step), cfg = data.difficulty, m = this.ext.sila(scaling(cfg, step, data.PRIBEH, data.enemies[type].boss), data.enemies[type].boss); let def = tuned(data.enemies[type], step, stepOf), scale; if (type === 'smilenus2') m.hp *= clamp(1 - this.hope * 0.04, 0.72, 1.08); if (type === 'tmar') m.hp *= clamp(1 - this.hope * 0.02, 0.8, 1);
    const vet = cfg.elite.types.includes(type) && step >= stepOf(cfg.elite.from) && ++this.recruits % cfg.elite.every === 0; if (vet) { def = elite(def, cfg); m.hp *= cfg.elite.hp; m.damage *= cfg.elite.damage; scale = (def.scale ?? 1) * cfg.elite.scale; }
    const c = new Character(type, def, { team: 'enemy', mods: m, scale }); c.group = group; c.pos.set(x, 0, z); this.zoneMap.resolve(c.pos, c.radius, 'enemy'); c.yaw = yawTo(c.pos, this.hero.pos); this.view(c, def.model); this.combat.add(c); if (vet) { c.addBuff('elite', {}, 1e9, '#ffb030'); this.bus.emit('elite:spawned', { char: c }); } return c;
  }
  spawnGroup(g) { for (const [t, x, z] of this.zone.def.groups[g]) this.spawnEnemy(t, x, z, g); }
  nameOf(who) { return data.characters[who]?.name ?? data.enemies[who]?.name ?? { smilenus: 'Kráľ Smilenus', napis: 'Nápis v kameni', list: 'List', sasko: 'Šašo Rolnička', yetoslav: 'Yetoslav', sepot: 'Neznámy šepot', zlodej: 'Zlodej v maske', stol1: 'Zápisný stôl', stol2: 'Tichý stôl', stol3: 'Podpisový stôl' }[who] ?? data.life.traders[who]?.name ?? data.life.kapela.clenovia[who]?.name ?? this.npcDef(who)?.name ?? who; }
  npcDef(who) { return who === 'tomas' ? data.life.polovnik.npc : Object.values(data.zones).flatMap((z) => z.npcs).concat(data.rad.clenovia).find((n) => n.id === who); }
  /** Hrdinovia majú portrét z obálky, ostatným sa odfotí 3D model. */
  portrait(who) {
    if (ART[who]) return ART[who]; if (this.portraits[who]) return this.portraits[who]; const N = 160, desk = who.startsWith('stol'), rig = desk ? makeThing('desk') : makeRig(MODEL_OF[who] ?? data.life.kapela.clenovia[who]?.model ?? this.npcDef(who)?.model ?? who), s = new THREE.Scene(), t = new THREE.WebGLRenderTarget(N, N, { samples: 4 }); if (who === 'upir') rig.mask(false); const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 10); t.texture.colorSpace = THREE.SRGBColorSpace;
    const beast = rig.kind === 'wolf', horned = who === 'ballrok'; animateHuman.length; if (!desk) (beast ? animateBeast : animateHuman)(rig, { scale: 1, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true }, 1, { speed: 0, idle: 0 }); s.background = new THREE.Color('#39435a'); s.environment = this.scene.environment; s.environmentIntensity = 0.6; const k = new THREE.DirectionalLight('#ffd8b0', 3); k.position.set(1.5, 2.5, 3); s.add(k, new THREE.HemisphereLight('#a0b0d8', '#403028', 1.5), rig.group); rig.group.updateMatrixWorld(true); cam.position.set(0.32, horned ? 1.78 : 1.7, horned ? 2.3 : 1.55); cam.lookAt(0, horned ? 1.75 : 1.62, 0); if (desk) { cam.position.set(0.35, 1.15, 2.6); cam.lookAt(0, 0.82, 0); }
    const R = this.renderer, tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(t); R.render(s, cam); const px = new Uint8Array(N * N * 4); R.readRenderTargetPixels(t, 0, 0, N, N, px); R.setRenderTarget(null); R.toneMapping = tm; const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0); t.dispose(); rig.dispose(); return (this.portraits[who] = c.toDataURL('image/jpeg', 0.9));
  }

  // ---- zóny -----------------------------------------------------------------
  clearZone() { this.horse.clear(); this.band.clear(); this.church.clear(); this.kat.clear(); this.beggar.clear(); this.taj.clear(); this.ext.clear(); this.farm.clear(); this.wild.clear(); this.treasure.clear(); this.witch.clear(); this.traders.clear(); this.unicorn.clear(); this.thief.clear(); this.yeti.clear(); this.jester.clear(); this.romance.clear(); this.shadow.clear(); this.wedding.clear(); this.homes.clear(); this.veza.clear(); this.abyss.clear(); this.escort.clear(); this.birds?.dispose(); this.birds = null; for (const c of this.combat.chars) if (c.team === 'enemy') this.dropView(c); this.combat.clear(); for (const n of this.npcs) { this.scene.remove(n.rig.group); n.rig.dispose(); } for (const p of [...this.props, ...this.barriers]) p.remove(); for (const p of this.portals) this.scene.remove(p.mesh); this.npcs = []; this.props = []; this.barriers = []; this.portals = []; this.zone?.dispose(); this.zone = null; this.boss = null; this.target = null; this.lit = null; this.lampT = 0; }
  async fade(fn, label = '') { const f = document.getElementById('fade'); document.getElementById('load').textContent = label; f.classList.remove('off'); await wait(this.fast ? 0 : 560); await paint(); fn(); await this.settled(); this.warm(); await paint(); f.classList.add('off'); }
  /** Počká na povrchy a modely oblasti. Na pomalom pripojení hra začne s jednoduchými a zvyšok sa doplní za behu. */
  async settled(max = 7000, pack = 2000, off) { this.waiting = true; try { await Promise.race([this.ready, wait(max)]); if (!this.fast) await this.skins.packer.drain(pack, this.gate, off); } finally { this.waiting = false; this.last = undefined; } }
  /** Preloží shadery pre výstup, do ktorého sa bude naozaj kresliť, vrátane efektov, ktoré ešte nikto nevyvolal. */
  warm() {
    prepare(RIGS);
    const R = this.renderer; if (this.usePost) R.setRenderTarget(this.composer.renderTarget2); const go = () => R.compile(this.scene, this.camera); if (this.hero) { this.fx.rehearse(go); /* spoločník pred kamerou spriehľadnie: aj táto podoba sa preloží vopred */ for (const c of this.party) c.view.ghost(true); go(); for (const c of this.party) c.view.ghost(false); } else go();
    const D = this.hero?.def; for (const f of new Set([D?.forms?.[D.abilities.super?.form]?.model, ...Object.values(this.zone?.def?.groups ?? {}).flat().flatMap(([t]) => Object.values(data.enemies[t]?.forms ?? {}).map((x) => x.model))])) if (f) { const d = makeRig(f), S = this.camera; this.scene.add(d.group); d.group.position.copy(this.hero.pos); d.group.updateMatrixWorld(true); R.compile(d.group, S, this.scene); const rt = (this.tiny ??= new THREE.WebGLRenderTarget(8, 8)); R.setRenderTarget(rt); R.render(this.scene, S); this.scene.remove(d.group); d.dispose(); } R.setRenderTarget(null); this.last = performance.now();
  }
  setZone(id, pos) {
    this.remeter(); this.clearZone(); this.tempo.hold = 0; this.floor = false; this.tempo.clear(1500); const def = data.zones[id]; const z = (this.zone = buildZone(id, def, this.scene)); z.id = id; z.def = def; this.zoneMap = this.combat.map = z.map; this.fx.heightAt = z.map.heightAt; this.setMood(def.environment); this.audio.setZone(id); this.combat.enemyDamage = 1;
    const [sx, sz, sy = def.spawn[2]] = pos ?? def.spawn; this.party.forEach((c, i) => { c.pos.set(sx + [0, 1.6, -1.6, 0.8][i], 0, sz + [0, 1.4, 1.6, 0.8][i]); z.map.resolve(c.pos, c.radius); z.map.ground(c.pos); c.yaw = c.vy = sy * Math.PI / 180; c.knock.set(0, 0, 0); c.move.set(0, 0, 0); if (c.downT > 0) { c.downT = 0; c.anim = null; } c.hp = c.maxHp; c.mana = c.maxMana; }); this.camYaw = sy * Math.PI / 180; this.camPitch = 0.12; this.snapCam = true; this.checkpoint = this.hero.pos.clone();
    if (!this.flags.bazo_hotovo) delete this.flags.bazo_boj; this.escort.prepare(); this.addNpcs(); this.wedding.enter(); this.treasure.enter(id); this.homes.enter(); this.hrac.enter(); this.veza.enter(); this.yeti.enter(id); this.witch.enter(id); this.thief.gather(id); this.traders.enter(id); this.band.enter(id); this.beggar.enter(id); this.taj.enter(id); this.ext.enter(id); this.thief.enter(id); this.unicorn.enter(id); this.farm.enter(id); this.wild.enter(id); this.horse.enter(id);
    for (const [i, d] of def.props.entries()) { const p = makeProp(d, z.map, this.scene, z.lights); p.key = `${id}:${i}`; if (this.propDone(d.tag, d.who) || (this.usedProps[p.key] && !this.pending(d.tag))) p.use(true); this.props.push(p); } for (const d of def.barriers ?? []) if (!reached(this.quests.step, d.after)) this.barriers.push(makeBarrier(d, z.map, this.scene));
    for (const d of def.portals) { const m = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40).scale(1, 1.35, 1).translate(0, 2.2, 0), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uT: { value: 0 }, uF: { value: 1 }, uA: { value: new THREE.Color(...(d.hell ? [1.1, 0.09, 0.01] : [0.12, 0.35, 0.9])) }, uB: { value: new THREE.Color(...(d.hell ? [2.2, 0.85, 0.16] : [0.75, 0.92, 1])) } }, vertexShader: 'varying vec2 vU; void main(){vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU; uniform float uT,uF; uniform vec3 uA,uB; void main(){ float r=length(vU),a=atan(vU.y,vU.x); float s=sin(a*3.+r*9.-uT*2.6)*.5+.5; float e=smoothstep(1.,.75,r); vec3 c=mix(uA,uB,s*r); gl_FragColor=vec4(c*1.4,e*uF*(.35+s*.5));}' })); m.position.set(d.pos[0], z.map.heightAt(...d.pos), d.pos[1]); m.visible = false; if (d.yaw) m.rotation.y = d.yaw * Math.PI / 180; if (d.hell) m.scale.set(1.45, 1.15, 1); this.scene.add(m); this.portals.push({ ...d, mesh: m, x: d.pos[0], z: d.pos[1] }); }
    this.hud.bakeMap(id); this.hud.area(def.name); this.areaNow = new Set(); for (const [t, x, zz] of def.ambient) if (t !== 'ropusiak' || !this.flags.bazo_hotovo) this.spawnEnemy(t, x, zz); for (const q of this.quests.data.side) { const s = this.quests.side[q.id]; if (q.zone === id && s?.state === 'active') { s.n = 0; if (q.objective.guards) q.objective.groups.forEach((g) => this.spawnGroup(g)); if (q.objective.type === 'kill' || q.objective.clear) q.objective.groups.forEach((g) => this.spawnGroup(g)); } }
    this.escort.enter(); if (Birds.at(id)) this.birds = new Birds(this.scene, this, id); this.dress();
  }
  /** Postavy s `after` prídu do zóny až po splnení danej úlohy. */
  addNpcs() {
    for (const n of this.zone.def.npcs) { const sd = n.out && this.quests.side[n.out]; if (!reached(this.quests.step, n.after) || (n.out && !(sd?.state === 'done' || sd?.state === 'return' || sd?.out?.includes(n.id))) || (n.gone && this.flags[n.gone]) || (n.when && !this.flag(n.when)) || this.npcs.some((x) => x.id === n.id)) continue; this.addNpc(n, { x: n.pos[0], z: n.pos[1] }); }
  }
  addNpc(n, at) {
    const rig = n.thing ? makeThing(n.thing, this.scene) : makeRig(n.model), p = new THREE.Vector3(at.x, 0, at.z), yaw = n.pos[2] * Math.PI / 180, map = this.zoneMap, e = { ...n, pos: p, yaw0: yaw, yaw, rig }; map.ground(p); rig.group.position.copy(p); rig.group.rotation.y = yaw; rig.group.scale.setScalar(n.scale ?? 1); this.scene.add(rig.group);
    if (n.thing) map.add((e.col = { x: p.x, z: p.z, hx: 0.85, hz: 0.46, rot: yaw, h: 1.1 })); else if (!n.path) map.add((e.col = { x: p.x, z: p.z, r: 0.45 * (n.scale ?? 1), h: 1.8 })); this.npcs.push(e); return e;
  }
  dropNpc(n) { this.scene.remove(n.rig.group); n.rig.dispose(); if (n.col) this.zoneMap.removeStatic(n.col); this.npcs = this.npcs.filter((x) => x !== n); if (this.near?.at === n) this.near = null; }
  /** Predmety už splnených úloh sa po načítaní nevracajú. */
  /** Rozrobená zbieracia úloha začína po návrate odznova, jej predmety sa preto vrátia tiež. */
  pending(tag) { return this.quests.current?.objective.tag === tag || data.quests.side.some((q) => q.objective.tag === tag && this.quests.side[q.id]?.state === 'active'); }
  propDone(tag, who) { if (who) { const s = this.quests.side[data.quests.side.find((q) => q.objective.tag === tag)?.id]; if (s?.state === 'active') return !!(s.free?.includes(who) || s.out?.includes(who)); } const i = data.quests.main.findIndex((q) => q.objective.tag === tag); if (i >= 0) return i < this.quests.step; const s = data.quests.side.find((q) => q.objective.tag === tag); return ['done', 'return'].includes(this.quests.side[s?.id]?.state); }
  /** Skupina nepriateľov je porazená (alebo tu žiadna nie je). */
  cleared(group) { return !this.combat.chars.some((c) => c.group === group && c.active); }
  propNeeded(tag) { const o = this.quests.here?.objective; return (this.quests.started && o?.tag === tag) || data.quests.side.some((q) => (q.objective.zone ?? q.zone) === this.zone.id && q.objective.tag === tag && this.quests.side[q.id]?.state === 'active'); }
  travel(id, pos) { if (this.moving) return; this.horse.keep = this.horse.on; this.audio.play('portal'); this.moving = true; this.input.setEnabled(false); this.fade(() => { this.setZone(id, pos); this.moving = false; this.input.setEnabled(true); this.bus.emit('zone:enter', { zone: id }); this.hud.toast({ podsvetie: 'Pod trónnou sieňou', priepast: 'Odtiaľto niet cesty späť', komnata: 'Tristo rokov sem nikto nevošiel', hviezdy: 'Obloha pod zemou', kaplnka: 'Čo jazero nechcelo vydať', vyhna: 'Oheň, ktorý nikdy nezhasol', baziny: 'Pozor, kam stúpiš', mraz: 'Tichšie, niekto tu počíta vločky', ticho: 'Miesto, odkiaľ šepkal', pivnica: 'Niekto tu dýcha veľmi potichu', hrbol: 'Tri poschodia pod trávou', svadba: 'O tri mesiace neskôr', arena: 'Piesok, ktorý si pamätá mená', pristav: 'Kde sa končí kraj a začína more', pust: 'Piesok, slnko a ticho' }[id] ?? 'Vstupuješ do oblasti', data.zones[id].name); this.quests.enterZone(id); this.save(); }, data.zones[id].name); }

  // ---- priebeh --------------------------------------------------------------
  async toMenu() { this.state = 'menu'; this.saves.lock = false; this.input.setEnabled(false); this.hud.show(false); document.getElementById('sub').hidden = true; await this.fade(() => { if (this.party) { for (const c of this.party) this.dropView(c); } this.clearZone(); this.party = null; this.hero = null; this.bag = null; this.reset(); this.loadMenu(); }, 'Odotia'); Screens.title(this); }
  setMood(m) { this.env.set(m); const e = this.env; this.atmos.mood(e.disc, e.mood.sunColor, e.mood.rays ?? 0, e.mood.mist); }
  loadMenu() { this.zone = buildZone('menu', {}, this.scene); this.fx.heightAt = this.zone.map.heightAt; this.setMood('menu'); this.audio.setZone('menu'); this.dress(); this.menuFocus = null; this.menuRigs = [['mussuh', -1.55, 0.1, 0.22], ['gadin', 0, 0.55, 0], ['belle', 1.5, 0.15, -0.25], ['pirri', 0.72, 1.35, -0.2]].map(([m, x, z, y]) => { const r = makeRig(m); r.group.position.set(x, 0, z); r.group.rotation.y = y; this.scene.add(r.group); r.id = m; r.mask(false); return r; }); this.snapCam = true; this.beam.visible = false; }
  dropMenu() { for (const r of this.menuRigs) { this.scene.remove(r.group); r.dispose(); } this.menuRigs = []; }
  newGame(hero) { this.immerse(); this.saves.wipe(); this.begin({ hero, step: 0 }); } continueGame() { this.immerse(); const { save, note } = transfer(this.saves.read(), data); this.begin(save).then?.(() => { if (note) this.hud.toast('Hra bola aktualizovaná', note); }); }
  /** Na dotyku celá obrazovka na šírku a displej, ktorý nezhasne. Kto celú obrazovku vypol tlačidlom, ostane v okne. */
  immerse() {
    if (this.prefs.full ?? this.input.touch) setFull(true, this.input.touch); if (!this.input.touch || this.wakeOn) return;
    const wake = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); }; wake(); this.wakeOn = true; document.addEventListener('visibilitychange', wake);
  }
  toggleFull() { const on = !isFull(); this.savePrefs({ full: on }); return setFull(on, this.input.touch); }
  begin(s) {
    this.audio.start(); this.audio.play('quest'); Screens.closeScreen(); this.state = 'load'; this.saves.lock = true;
    return this.fade(() => { this.dropMenu(); if (this.party) for (const c of this.party) this.dropView(c); this.clearZone(); this.reset(); Object.assign(this.prog, s.prog ?? {}); this.hope = s.hope ?? 0; this.flags = s.flags ?? {}; for (const f of CHOICES) delete this.flags[f]; this.back = s.back ?? null; this.perks = s.perks ?? {}; this.usedProps = s.usedProps ?? {}; this.life = s.life ?? {}; this.triggers.done = s.triggers ?? {}; this.quests.step = s.step ?? 0; this.quests.side = s.side ?? {}; this.bag = new Bag(data.items, data.zones, s.hero, s.bag); this.makeParty(s.hero); const zone = s.zone ?? this.quests.current.zone; this.setZone(zone, s.pos); this.state = 'play'; this.hud.show(true); this.input.setEnabled(true); this.bus.emit('zone:enter', { zone }); this.quests.enterZone(zone); this.askAgain(); }, data.zones[s.zone ?? 'mesto'].name);
  }
  /** Kto hru zavrel počas veľkej voľby, dostane ju po načítaní znova. Inak by nemal ako pokračovať. */
  askAgain() { const id = data.quests.main[this.quests.step - 1]?.onComplete?.find((a) => a.do === 'dialogue')?.id; if (id && this.zone.id !== this.quests.current?.zone && /"do":"(travel|ending)"/.test(JSON.stringify(data.dialogues[id]))) this.dialogue.play(id); }
  snapshot(zone = this.zone?.id) { return structuredClone({ v: data.zmeny.verzia, done: data.quests.main.slice(0, this.quests.step).map((q) => q.id), hero: this.hero.id, zone, step: this.quests.step, quest: this.quests.current?.id, side: this.quests.side, prog: this.prog, hope: this.hope, flags: this.flags, perks: this.perks, usedProps: this.usedProps, life: this.life, triggers: this.triggers.done, bag: this.bag.save(), level: this.prog.level }); }
  /** Po poslednom súboji sa k uloženej hre pribalí aj stav pred ním, aby sa dal vybrať iný koniec. */
  save(zone = this.zone?.id) { if (!this.hero || !zone || this.state === 'end' || this.bench || this.ext.rad.tu) return; const s = this.snapshot(zone); if (this.back && this.quests.step > data.stepOf('f_tmar')) s.back = this.back; if (this.saves.write(s)) { this.unsaved = null; return; } this.warnSave(); }
  /** Postup sa nezapísal. Hráč to musí vedieť hneď, nie až po zatvorení hry; v pauze nájde, čo s tým. */
  warnSave() { const why = this.saves.clash ? 'clash' : 'full'; if (this.unsaved === why) return; this.unsaved = why; this.hud.toast(why === 'clash' ? 'Otvor pauzu a vyber si' : 'Otvor pauzu a hru si exportuj', why === 'clash' ? 'Tohto hráča si hral aj v inej karte' : 'Postup sa nedá uložiť'); }
  /** Smie sa hra uložiť práve teraz? Uprostred rozhovoru, odmeny za úlohu, presunu, finále ani v priepasti nie: uložila by sa len polovica udalosti. */
  get calm() { return !!this.hero && ['play', 'pause'].includes(this.state) && !this.dialogue.active && !this.quests.busy && !this.moving && !this.flags.final && !this.abyss.here; }
  /** Tiché uloženie pri odchode z karty a raz za minútu: telefón môže hru na pozadí kedykoľvek zavrieť. */
  keep() { if (this.calm && this.unsaved !== 'clash') this.save(); }
  /** Uložená hra daného hráča pripravená na spustenie v tejto verzii. Poradie úloh sa medzi verziami mení, rozhoduje preto ich id. */
  savedGame(s = this.saves.read()) { return transfer(s, data)?.save ?? null; }
  /** Vybraný hráč má postup z novšej verzie, než je táto otvorená stránka. */
  get outdated() { return !!transfer(this.saves.read(), data)?.newer; }
  /** Pred aktualizáciou uloží postup a pošle ho na Disk. Rozbehnuté finále a priepasť sa ukladajú iba na svojich miestach. */
  async beforeUpdate() { this.keep(); if (this.cloud.on && this.cloud.dirty) await this.cloud.sync(); }
  pause() { if (this.state !== 'play' || this.dialogue.active) return; this.halt(); Screens.settings(this, () => this.resume(), true); } openUpgrades() { if (this.state !== 'play' || this.dialogue.active) return; this.halt(); Screens.upgradesScreen(this, () => this.resume()); }
  openBag() { if (this.state !== 'play' || this.dialogue.active) return; this.halt(); bagScreen(this, () => this.resume()); }
  openTrader(who) { if (this.state !== 'play' || this.dialogue.active) return; this.halt(); traderScreen(this, who, () => this.resume()); }
  /** Mapa kraja; bez kúpenej mapy iba pripomenie, kde sa dá zohnať. */
  openMap() { if (this.state !== 'play' || this.dialogue.active) return; this.halt(); mapaScreen(this, () => this.resume()); }
  openShop() { if (this.state !== 'play' || this.dialogue.active) return; this.halt(); shopScreen(this, () => this.resume()); }
  openTavern() { if (this.state !== 'play' || this.dialogue.active) return; this.halt(); tavernScreen(this, () => this.resume()); }
  openLock(v) { if (this.state !== 'play') return; this.halt(); lockScreen(this, v, () => this.resume()); }
  foundLoot(c, title) { this.halt(); lootScreen(this, c, () => this.resume(), title); }
  halt() { this.audio.play('page'); this.audio.hush(); this.state = 'pause'; this.resumable = true; this.input.setEnabled(false); } resume() { this.shut?.(); this.shut = null; Screens.closeScreen(); this.state = 'play'; this.resumable = false; this.input.setEnabled(true); this.last = performance.now(); const l = this.held ?? []; this.held = null; for (const [n, d] of new Map(l)) this.bus.emit(n, d); }
  onDeath() {
    this.horse.off();     if (this.abyss.here) return this.abyss.defeat(); if (this.ext.smrt()) return;
    if (this.perks.pozehnanie && !this.perks.pozehnanieUsed) { this.perks.pozehnanieUsed = true; const h = this.hero; h.dead = false; h.anim = null; h.hp = h.maxHp * 0.6; h.addBuff('pozehnanie', { invulnerable: 1 }, 3, '#a0f0ff'); this.fx.ring(h.pos, 9, '#a0f0ff', 1); this.combat.area(h, h.pos, 9, 40, { knock: 10 }); this.bus.emit('bark', { ...data.dialogues.pozehnanie[0], now: true }); return; }
    this.state = 'dead'; this.input.setEnabled(false); this.slow = 1.6; setTimeout(() => { if (this.state !== 'dead') return; if (this.flags.final) this.finish({ won: false }); else Screens.fallen(this); }, this.fast ? 0 : 2300);
  }
  respawn() { const old = this.checkpoint.clone(); this.rise(() => { delete this.flags.final; this.setZone(this.zone.id, [old.x, old.z]); this.checkpoint = old; }, this.zone.id, 'Pirri ťa vracia späť…', old); }
  /** Postaví partiu na nohy; `place` určí kde. Úvodné rozhovory úlohy sa neopakujú. */
  rise(place, zone, label, back) {
    Screens.closeScreen(); return this.fade(() => { for (const c of this.party) { c.dead = false; c.anim = null; c.downT = 0; c.buffs = []; c.stunT = c.lockT = 0; } place(); this.state = 'play'; this.hud.show(true); this.input.setEnabled(true); this.retrying = true; this.quests.enterZone(zone); this.retrying = false; if (back) this.checkpoint = back; }, label);
  }
  /** Záver príbehu. Uložená hra sa vráti pred finále, takže sa dá hneď skúsiť iná cesta. */
  finish({ won = false, knelt = false, path }) {
    if (this.state === 'end' || this.ext.rad.vezmi({ won, knelt, path })) return; const last = this.zone.id === 'ticho', e = resolveEnding({ won, knelt, path, last, hope: this.hope, flags: this.flags, partner: this.romance.partner, hero: this.hero.name }, data.endings), good = ['GOOD_ENDING', 'SHADOW_ENDING'].includes(e.id); this.state = 'end'; this.lastEnding = e.id; this.audio.setMood({ end: e.id }); this.input.setEnabled(false);
    if (this.back) this.saves.write(this.back); this.saves.unlock(e.id); this.bus.emit('game:end', e); setTimeout(() => { this.hud.show(false); document.getElementById('sub').hidden = true; if (good) this.setMood('menu'); Screens.ending(this, e); }, this.fast ? 0 : won ? 2600 : 700);
  }

  // ---- interakcie -----------------------------------------------------------
  nearest() { const b = this.closest(); return this.horse.on || this.horse.rodeo ? this.horse.wrap(b) : b; }
  closest() {
    const h = this.hero.pos; let best = null, bd = 3.1; const t = (d, o) => { if (d < bd) { bd = d; best = o; } }; if (this.veza.in) { this.veza.near(t); return best; }
    for (const p of this.props) if (!p.used && this.propNeeded(p.tag) && (!p.clear || this.cleared(p.clear))) t(dist2(h, p) - (p.kind === 'cage' ? 0.8 : 0), { label: p.label, go: () => this.useProp(p) }); if (best) return best; // okoloidúci nesmie zakryť predmet úlohy
    const o = this.quests.here?.objective; // kto má pre hrdinu úlohu, má prednosť pred okoloidúcimi
    for (const n of this.npcs) { if (n.silent || !this.homes.reach(n)) continue; const d = dist2(h, n.pos), vip = (this.quests.started && o?.type === 'talk' && o.npc === n.id) || this.quests.sideFor(n.id); if (d < 3.1) t(vip ? d * 0.2 : d, { at: n, label: `Porozprávať sa: ${n.name}`, go: n.go ?? (() => this.talk(n)) }); }
    this.yeti.near(t); this.treasure.near(t); this.traders.near(t); this.unicorn.near(t); this.farm.near(t); this.horse.near(t); this.thief.near(t); this.homes.near(t); this.veza.near(t); this.abyss.near(t); this.kat.near(t); this.beggar.near(t); this.taj.near(t); this.ext.near(t); for (const p of this.portals) if (p.mesh.visible) t(dist2(h, p) - 0.6, { ride: !p.guard, label: p.label, go: () => (p.guard ? this.abyss.ask() : this.travel(p.to, p.arrive)) }); for (const b of this.barriers) if (b.opening === undefined) t(dist2(h, { x: b.pos[0], z: b.pos[1] }) - 0.5, { label: 'Preskúmať bránu', go: () => this.bus.emit('bark', { who: 'pirri', text: b.hint, now: true }) }); if (!best) { this.quirks.near(t); this.romance.near(t); } return best;
  }
  interact() { if (this.state === 'play' && !this.dialogue.active && this.near) { this.audio.play('ui'); this.near.go(); } } dodge() { const h = this.hero; if (this.horse.rodeo) return; if (this.horse.on && this.state === 'play') { this.horse.off(); return; } if (this.state !== 'play' || this.dialogue.active || !h.active || h.dash || h.stunT > 0 || (h.dodgeCd ?? 0) > 0 || h.form || h.fly) return; const a = this.moveDir(), d = a.lengthSq() > 0.01 ? a.normalize() : new THREE.Vector3(-Math.sin(h.yaw), 0, -Math.cos(h.yaw)); h.dash = { dir: d, speed: 13, t: 0.3 }; if (a.lengthSq() > 0.01) h.yaw = Math.atan2(d.x, d.z); h.queue = []; h.lockT = 0; h.anim = null; h.dodgeT = 0.42; h.dodgeCd = 0.85; this.audio.play('dodge'); }
  useProp(p) { p.use(); if (p.who) { this.audio.play('chain'); this.checkpoint = this.hero.pos.clone(); this.escort.free(p.who, p); } this.usedProps[p.key] = true; this.audio.play({ brazier: 'ignite', lantern: 'ignite', cage: 'break', slave: 'break', whisper: 'break', bell: 'bell', desk: 'creak', millwheel: 'gate', letter: 'page', echo: 'crystal' }[p.kind] ?? 'pickup'); for (const l of p.say ?? []) this.bus.emit('bark', l); this.fx.burst(new THREE.Vector3(p.x, this.zoneMap.heightAt(p.x, p.z) + 1, p.z), p.kind === 'brazier' || p.kind === 'lantern' ? '#ff8a40' : p.kind === 'whisper' ? '#a060ff' : '#ffe6a0', 30, { up: 5 }); this.bus.emit('prop:used', { prop: p }); }
  talk(n) {
    if (n.id === data.secrets.abyss.guard) { this.abyss.ask(); return; }
    const q = this.quests, o = q.here?.objective; n.talking = true; const end = () => { n.talking = false; }; if (q.started && o?.type === 'talk' && o.npc === n.id) { this.dialogue.play(o.dialogue, () => { end(); this.bus.emit('npc:talked', { npc: n.id }); }); return; }
    const s = q.sideFor(n.id); if (s && q.side[s.id]?.state === 'return') { this.dialogue.play(s.doneDialogue, () => { end(); q.finishSide(s); }); return; } if (s) { this.dialogue.play(s.dialogue, () => { end(); q.startSide(s); if (s.objective.groups) s.objective.groups.forEach((g) => this.spawnGroup(g)); this.escort.enter(); if (s.objective.type === 'flag' && this.flags[s.objective.flag]) this.bus.emit('flag:set', { flag: s.objective.flag }); this.save(); }); return; }
    if (this.unicorn.offer(n) || this.veza.offer(n)) return;
    if (n.talk && !this.flags[n.until]) { this.dialogue.play(n.talk, () => { end(); if (n.raise) this.raise(n.raise); this.save(); }); return; }
    const L = data.life, on = data.quests.side.find((x) => x.giver === n.id && q.side[x.id]?.state === 'active'), busy = on && (L.wait[on.id] ?? L.wait[n.id]);
    const chat = !busy && !n.idle && L.chat[n.id]?.filter((v) => reached(q.step, v.after) && !(v.till && reached(q.step, v.till))), C = (this.life.reci ??= {}), said = chat?.length ? chat[(C[n.id] = (C[n.id] ?? -1) + 1) % chat.length].lines : null;
    this.dialogue.play(`idle_${n.id}`, () => { end(); if (n.id === data.items.shop.npc) this.openShop(); if (n.id === L.tavern.npc) this.openTavern(); if (L.gifts[n.id]) this.gift(L.gifts[n.id]); this.ext.poReci(n); }, said ?? [busy ? busy : { who: n.id, text: data.dialogues.idle[n.idle ?? n.id] }]);
  }
  /** Dobrí obyvatelia bažín pomôžu zakaždým, keď sa pri nich hrdina zastaví. */
  gift(e) { const H = this.hero; if (e.do === 'heal') { for (const c of this.party) if (c.active) { c.hp = c.maxHp; c.mana = c.maxMana; } this.fx.healing(H.pos.clone(), '#8affc0'); } else { H.addBuff('bahno', { block: 0.25 }, 180, '#a88850'); this.fx.burst(H.pos.clone().setY(H.pos.y + 1), '#a88850', 26, { up: 4 }); } this.audio.play('buff'); this.hud.toast(e.title ?? (e.do === 'heal' ? 'Živá voda' : 'Bahenný obklad'), e.text); }
  advanceDialogue() { this.audio.play('ui'); this.dialogue.advance(); } choose(i) { this.audio.play('ui'); this.dialogue.choose(i); }

  findTarget() {
    const q = this.quests, c = q.current; if (!this.hero) return null; if (!c) return this.thief.target() ?? this.witch.target() ?? this.escort.target() ?? this.ext.ciel(); const e = this.thief.target() ?? this.witch.target() ?? this.escort.target() ?? (c.zone === this.zone.id ? null : this.asideTarget()); if (e) return e; const near = (l) => l.reduce((b, p) => (!b || dist2(this.hero.pos, p) < dist2(this.hero.pos, b) ? p : b), null); if (c.zone !== this.zone.id) { const p = nextPortal(data.zones, this.zone.id, c.zone, (x) => this.isOpen(x)); return p ? { x: p.pos[0], z: p.pos[1], h: 4.5, beam: 1 } : null; } const o = c.objective, miesto = this.ext.kam(c); if (miesto) return miesto;
    if (o.type === 'reach') { const a = this.zone.def.areas[o.area]; return { x: a.pos[0], z: a.pos[1], beam: 1 }; } if (o.type === 'talk') { const n = this.npcs.find((x) => x.id === o.npc); return n && { x: n.pos.x, z: n.pos.z, h: 2.5, beam: 1 }; } if (o.type === 'kill') { const e = near(this.combat.chars.filter((x) => x.active && o.groups.includes(x.group)).map((x) => ({ x: x.pos.x, z: x.pos.z, h: x.height * 1.6 + 0.5 }))); if (e) return e; if (o.area) { const a = this.zone.def.areas[o.area]; return { x: a.pos[0], z: a.pos[1], beam: 1 }; } return null; }
    const p = near(this.props.filter((x) => x.tag === o.tag && !x.used)); return p && { x: p.x, z: p.z, h: p.h, beam: 1 };
  }
  /** V kraji mimo hlavnej trasy ukazuje lúč na rozrobenú vedľajšiu úlohu, inak na cestu späť. */
  asideTarget() {
    if (!ASIDE.has(this.zone.id)) return null; const q = this.quests.activeSide[0]; if (!q) return null; const o = q.objective, at = (n) => n && { x: n.pos.x, z: n.pos.z, h: 2.5, beam: 1 }; if (this.quests.side[q.id].state === 'return') return at(this.npcs.find((n) => n.id === q.giver));
    if (o.type === 'flag') return this.ext.kam(q) ?? at(this.combat.chars.find((c) => c.id === 'bazo' && c.active) ?? this.npcs.find((n) => n.until === o.flag)); const p = this.props.filter((x) => x.tag === o.tag && !x.used).sort((a, b) => dist2(this.hero.pos, a) - dist2(this.hero.pos, b))[0]; return p ? { x: p.x, z: p.z, h: p.h, beam: 1 } : null;
  }
  isOpen(p) { return !(this.life.epilog && p.to === 'ticho') && reached(this.quests.step, p.after) && (!p.flag || !!this.flags[p.flag]); }
  /** Ak medzi hrdinom a cieľom stojí múr s bránou, ukazovateľ najprv vedie k bráne. */
  route(t) { return t && waypoint(this.zone.def, this.hero.pos, t); }
  checkAreas() { const def = this.zone.def, h = this.hero.pos, now = new Set(); let name = def.name; if (def.sectors) { const a = Math.atan2(h.z, h.x) * 180 / Math.PI; for (const s of def.sectors) if ([a, a + 360].some((v) => v >= s.from && v < s.to)) { now.add(s.id); name = s.name; } } for (const [id, a] of Object.entries(def.areas)) if (Math.hypot(h.x - a.pos[0], h.z - a.pos[1]) < a.r) { now.add(id); name = a.name; } this.hud.area(name); const prev = this.areaNow; this.areaNow = now; for (const a of now) if (!prev.has(a)) this.bus.emit('area:enter', { area: a }); }

  // ---- krok hry -------------------------------------------------------------
  moveDir() { const a = this.input.axis(), s = Math.sin(this.camYaw), c = Math.cos(this.camYaw); return new THREE.Vector3(s * a.y - c * a.x, 0, c * a.y + s * a.x); }
  step(dt) {
    this.time += dt; const h = this.hero; if (this.slow > 0) { this.slow -= dt; dt *= 0.3; } else if (this.fx.stop > 0) { this.fx.stop -= dt; dt *= 0.12; } const talk = this.dialogue.active; if (talk) { this.inTalk += dt; h.move.set(0, 0, 0); for (const c of this.combat.chars) if (c.team === 'hero' && c !== h && !c.busy) c.move.set(0, 0, 0); } else { this.hrac.control(dt); this.combat.tick(dt); this.escort.tick(dt); this.walkNpcs(dt); this.checkAreas(); if (this.homes.now) this.hud.area(this.homes.now.c.name); this.triggers.tick(dt); this.treasure.tick(dt); this.taj.tick(dt); this.ext.tick(dt); this.homes.tick(dt); this.abyss.tick(dt); this.yeti.tick(dt); this.witch.tick(dt); this.traders.tick(dt); this.quirks.tick(dt); this.road.tick(dt); this.unicorn.tick(dt); this.farm.tick(dt); this.wild.tick(dt); this.horse.tick(dt); this.thief.tick(dt); this.jester.tick(dt); this.romance.tick(dt); this.shadow.tick(dt); this.wedding.tick(dt); this.band.tick(dt); this.church.tick(dt); this.veza.tick(dt); this.kat.tick(); this.near = this.state === 'play' && !this.hrac.vysoko ? this.nearest() : null; this.audio.combat = this.fighting ? 1 : 0; }
    this.hud.prompt(!talk && this.near ? this.near.label : ''); this.target = this.route(this.ukaz.ciel()); const b = this.beam; b.visible = !!this.target?.beam && !talk && dist2(h.pos, this.target) > 5; if (b.visible) b.position.set(this.target.x, this.zoneMap.heightAt(this.target.x, this.target.z), this.target.z);
    for (const p of this.portals) { p.mesh.visible = this.isOpen(p); { const k = this.camera.position, ax = this.hero.pos.x - k.x, az = this.hero.pos.z - k.z, u = clamp(((p.x - k.x) * ax + (p.z - k.z) * az) / (ax * ax + az * az || 1), 0, 1), f = p.mesh.material.uniforms.uF; f.value = damp(f.value, u < 0.85 && Math.hypot(k.x + ax * u - p.x, k.z + az * u - p.z) < 2.6 ? 0.1 : 1, 7, dt); } p.mesh.material.uniforms.uT.value += dt; } for (const p of this.props) p.update(dt, this.time); for (const g of this.barriers) { if (g.group.pulse) g.group.pulse.material.uniforms.uT.value = this.time; if (g.opening !== undefined && g.opening < 1) { g.opening += dt * 0.4; g.group.position.y += dt * (g.kind === 'gate' ? 2.4 : 0); if (g.kind === 'magic') g.group.scale.y = Math.max(0.001, 1 - g.opening); if (g.opening >= 1) g.group.visible = false; } }
  }

  /** Mešťania chodia po svojej trase; pred hrdinom zastanú, aby sa dalo porozprávať. */
  walkNpcs(dt) {
    for (const n of this.npcs) {
      if (!n.path) continue; n.leg ??= 0; n.rest = (n.rest ?? 0) - dt; const [x, z] = n.path[n.leg], dx = x - n.pos.x, dz = z - n.pos.z, d = Math.hypot(dx, dz), near = dist2(n.pos, this.hero.pos); let v = 0;
      if (d < 0.3) { n.leg = (n.leg + 1) % n.path.length; n.rest = n.beh || n.leg % 2 ? 0 : 2 + Math.random() * 3; } else if (n.rest <= 0 && !n.talking && near > 2.4) { v = n.speed ?? 1.2; n.pos.x += (dx / d) * v * dt; n.pos.z += (dz / d) * v * dt; this.zoneMap.ground(n.pos); n.yaw0 = Math.atan2(dx, dz); }
      for (const m of this.npcs) { const ax = n.pos.x - m.pos.x, az = n.pos.z - m.pos.z; if (m === n || ax > 0.9 || ax < -0.9 || az > 0.9 || az < -0.9) continue; const q = Math.hypot(ax, az); if (q < 0.9 && q > 1e-3) { n.pos.x += (ax / q) * (0.9 - q) * 0.5; n.pos.z += (az / q) * (0.9 - q) * 0.5; this.zoneMap.resolve(n.pos, 0.3); this.zoneMap.ground(n.pos); } }
      const h = this.hero.pos, hx = h.x - n.pos.x, hz = h.z - n.pos.z, hd = Math.hypot(hx, hz); if (hd < 0.75 && hd > 1e-3) { h.x += (hx / hd) * (0.75 - hd); h.z += (hz / hd) * (0.75 - hd); this.zoneMap.resolve(h, this.hero.radius); }
      n.v = damp(n.v ?? 0, v, 8, dt); n.rig.group.position.copy(n.pos);
    }
  }

  /** Čas pre animáciu postavy: čím ďalej, tým menej póz za sekundu. Obrov vidno z väčšej diaľky. */
  beat(c, dt) { c.poseT = (c.poseT ?? Math.random() * 0.03) + dt; const d = dist2(c.pos, this.hero.pos) / Math.max(1, c.scale ?? 1), rig = c.view ?? c.rig; if (rig) rig.rests = c.poseT < (d < 14 ? 0 : d < 24 ? 0.0125 : d < 40 ? 0.03 : 0.045); if (rig?.rests) return 0; const t = c.poseT; c.poseT = 0; return t; }
  syncViews(dt) {
    for (const c of this.combat.chars) { const r = c.view; if (!r) continue; const g = r.group; g.position.copy(c.pos); if (c.form?.hover) g.position.y -= 0.6; if (c.def.lift) { c.liftK = damp(c.liftK ?? 0, 0, 1.6, dt); g.position.y += c.active ? c.def.lift + c.liftK + Math.sin(this.time * 2.1 + c.uid) * 0.16 : 0; } { const tiny = c.stat('tiny', 0) ? 0.42 : 1; if ((c.tinyK ?? 1) !== tiny) { c.tinyK = Math.abs(tiny - (c.tinyK ?? 1)) < 0.004 ? tiny : damp(c.tinyK ?? 1, tiny, 9, dt); r.group.scale.setScalar(c.scale * (c.form?.scale ?? 1) * c.tinyK); } } if (c.riseT > 0) { c.riseT -= dt; g.position.y -= Math.max(0, c.riseT / 1.1) * 1.9; } c.vy = c.vy === undefined ? c.yaw : c.vy + angDiff(c.vy, c.yaw) * (1 - Math.exp(-16 * dt)); g.rotation.y = c.vy; const sp = c.dash ? 2 : Math.min(c.speedNow ?? 0, 12); c.idleT = sp > 0.3 ? 0 : (c.idleT ?? 0) + dt; const o = { speed: this.dialogue.active ? 0 : sp, guard: c.team === 'enemy' ? !!c.ai.awake : this.fighting, idle: c.idleT }; if (c.poseT2 > 0) { c.poseT2 -= dt; o.pose = c.pose2 ?? 'hug'; if (c.poseT2 <= 0) c.pose2 = null; } else if (this.wedding.on) o.pose = this.wedding.pose(c); if (c.def.lift) { o.speed = 0; o.ride = true; } if (c.ride || c.pillion) this.horse.sit(c, o); if (c.id === 'gadin') this.quirks.helm(c, r, dt); this.face(c, o, c.vy); if (c === this.hero) this.hrac.view(o, r, dt); const bt = g.visible || c === this.hero ? this.beat(c, dt) : 0; if (bt) (r.kind === 'dragon' ? animateDragon : r.kind === 'cat' || r.kind === 'wolf' ? animateBeast : animateHuman)(r, c, bt, o); if (r.b.weapon) { r.b.weapon.scale.setScalar(this.wedding.here ? 0.001 : c.swordOut || o.pose === 'hug' ? 0.001 : 1); this.weaponTrail(c, r); }
      if (c.corpseT > 2.6) g.position.y -= (c.corpseT - 2.6) * 0.9; const u = r.material.userData.u, f = c.hitT > 0 ? Math.min(0.32, c.hitT * 1.8) : 0; u.uFlash.value.setRGB(f, f * 0.55, f * 0.4); const buff = c.buffs.find((b) => b.color && !b.mods.invisible); if (buff && f <= 0) u.uFlash.value.set(buff.color).multiplyScalar(0.05 + Math.sin(this.time * 9) * 0.02 + (buff.mods.invulnerable ? 0.16 : 0)); u.uGlow.value = c.stat('glow', 0) ? 3.2 : 1; if (u.uRana) u.uRana.value = c.form ? 0 : damp(u.uRana.value, clamp(1.08 - c.hp / c.maxHp, 0, 1), 2, dt); const ghost = c.invisible || this.hides(c); r.ghost(ghost); u.uFade.value = ghost ? 0.18 : 1;
      if (c.shield > 0 && !c.dome) { c.dome = this.fx.dome(); this.scene.add(c.dome); } if (c.dome) { c.dome.visible = c.shield > 0; c.dome.position.copy(c.pos).setY(c.pos.y + 1); } }
    const h = this.hero; for (const n of this.npcs) { const d = dist2(n.pos, h.pos), sits = SEATED.has(n.pose), w = !sits && !n.thing && (n.talking || !n.pose) && d < (n.path ? 2.8 : 5) ? yawTo(n.pos, h.pos) : n.yaw0; n.yaw += angDiff(n.yaw, w) * (1 - Math.exp(-4 * dt)); n.rig.group.rotation.y = n.yaw; if (n.thing || n.drunk) n.rig.group.rotation.z = n.thing ? (n.talking && this.speaker === n.id && this.time < this.talkEnd ? Math.sin(this.time * 19) * 0.022 : 0) : Math.sin(this.time * 1.7) * 0.1 + Math.sin(this.time * 2.9) * 0.05; if (n.drunk) n.rig.group.rotation.x = Math.sin(this.time * 1.25) * 0.06; if (!n.thing && d < 45 && n.rig.group.visible) { const o = { speed: this.dialogue.active ? 0 : n.v ?? 0, idle: 0 }; if (n.pose && !(o.speed > 0.2) && (sits || !n.talking)) o.pose = n.pose; if (n.pose !== 'sleep') this.face(n, o, n.yaw); else { o.look = 0; o.talk = n.talking && this.speaker === n.id && this.time < this.talkEnd; } if (o.look === undefined && d < 7) { o.look = angDiff(n.yaw, yawTo(n.pos, h.pos)); if (Math.abs(o.look) > 1.5) o.look = undefined; } const bt = this.beat(n, dt); if (bt) animateHuman(n.rig, STILL, bt, o); } n.offer = !!this.quests.sideFor(n.id) || this.thief.offers(n.id); } for (const p of this.props) if (p.rig && p.group.visible) animateHuman(p.rig, p.still ?? STILL, dt, { speed: p.t > 0 ? 3 : 0, idle: 0 }); this.birds?.update(dt, this.time); this.yeti.view(dt); this.traders.view(dt); this.unicorn.view(dt); this.farm.view(dt); this.wild.view(dt); this.horse.view(dt); this.thief.view(dt);
  }
  weaponTrail(c, r) {
    const a = c.anim, on = !!a && SWING.has(a.name) && r.blade && a.t / a.dur > a.windup * 0.8 && a.t / a.dur < a.windup + 0.34; if (!on && !this.fx.trails.has(c.uid)) return;
    r.b.weapon.updateWorldMatrix(true, false); this.fx.trail(c.uid, TB.set(0, 0, r.blade * 0.3).applyMatrix4(r.b.weapon.matrixWorld), TT.set(0, 0, r.blade).applyMatrix4(r.b.weapon.matrixWorld), r.trail ?? (c.id === 'gadin' ? '#6fc4ff' : null) ?? (c.def.boss ? '#ff7a40' : '#dfe6f0'), on);
  }
  /** Kam sa postava pozerá, či práve hovorí a ako sa tvári. */
  face(c, o, yaw) {
    const h = this.hero, id = c.id ?? c.def?.id, mine = c.def?.model; if (this.dialogue.active) { o.talk = this.time < this.talkEnd && (this.speaker === id || (mine && this.speaker === mine)); const other = this.speaker === id || c !== h ? h : this.npcs.find((n) => n.id === this.speaker) ?? this.combat.chars.find((x) => x.id === this.speaker || x.def.model === this.speaker); if (other && other !== c) o.look = angDiff(yaw, yawTo(c.pos, other.pos)); if (c.team === 'enemy') o.mood = 'angry'; this.mimika.dress(o, this.time, c.pos.x); }
    else { const t = c.target ?? c.ai?.target ?? (c === h ? this.near?.at : null); if (t?.pos && t !== c && !t.dead) o.look = angDiff(yaw, yawTo(c.pos, t.pos)); }
    if (c.spev && !o.talk) { o.talk = true; o.open = c.spev[0] * 0.8; o.wide = c.spev[1]; }
    if (o.look !== undefined && Math.abs(o.look) > 1.9) o.look = undefined;
  }
  /** Zástonanie pri zásahu a posledný výkrik; zviera vrčí, obor je hlbší, škriatok vyšší. */
  cry(c) {
    if (c.immortal || c.form || (c.cryT ?? 0) > this.time) return; const m = c.def.model ?? c.id, dead = c.hp <= 0, beast = m === 'vlk', big = c.scale ?? 1; if (!dead && c.shield > 0) { this.audio.play('clang', c.pos, 0.7); return; }
    if (!dead && Math.random() > 0.4) return; c.cryT = this.time + 0.7; const rate = c.team === 'skret' || m === 'skret' ? 1.6 : clamp(1.12 - (big - 1) * 0.35, 0.55, 1.1); this.audio.play(beast ? (dead ? 'growl' : 'bite') : FEMALE.has(c.id) ? 'gruntf' : dead ? 'die' : 'grunt', c.pos, dead ? 0.8 : 0.55, 0, rate);
  }
  brnenie(c) { return ARMOR.has(c.def.model); }
  /** Povrch pod nohami rozhoduje o zvuku kroku. */
  surface(p) { const height = this.zoneMap.heightAt(p.x, p.z); return `step_${surfaceAt(this.zone.id, p.x, p.z, { height, areas: this.areaNow, home: this.homes.now })}`; }
  /** Odkiaľ sa ozve zvuk prírody: od vtáka, ktorý naozaj sedí nablízku, alebo od najbližšej kaluže. */
  perch(n) {
    const h = this.hero.pos, near = (l, r) => l.map((b) => [Math.hypot(b.x - h.x, b.z - h.z), b]).filter((x) => x[0] < r).sort(() => Math.random() - 0.5)[0]?.[1] ?? null, birds = (k) => near((this.birds?.list ?? []).filter((b) => b.kind === k && (k === 'crow' || b.mode === 'sit')).map((b) => b.pos), 34);
    if (['sykorka', 'drozd', 'pinka', 'cervienka'].includes(n)) return birds('song'); if (n === 'vrana') return birds('crow'); if (n === 'coo') return birds('pigeon'); return n === 'kvak' && this.zone.id === 'baziny' ? near(POOLS.map(([x, z]) => ({ x, z })), 30) : null;
  }
  /** Kroky postáv, hlasitosť slučiek prostredia a zvuky viazané na miesto. */
  soundscape(dt) {
    const a = this.audio, h = this.hero.pos; a.ear = h; a.yaw = this.camYaw; if (!a.ctx || a.ctx.state !== 'running') return; const talk = this.dialogue.active;
    if (!talk) this.hrac.kroky(dt);
    if ((this.scapeT = (this.scapeT ?? 0) - dt) > 0) return; this.scapeT = 0.4; const z = this.zone, near = (x, zz, r) => clamp(1 - Math.hypot(h.x - x, h.z - zz) / r, 0, 1), at = (id, k = 2.6) => { const q = z.def.areas[id]; return q ? near(q.pos[0], q.pos[1], q.r * k) : 0; }, f = this.lit?.find((l) => l.flame), fire = f ? clamp(1 - f.pos.distanceTo(h) / 11, 0, 1) : 0;
    const inside = z.id === 'hrad' && ['siena', 'hrobka', 'kniznica', 'temnica'].some((k) => this.areaNow?.has(k)), calm = this.fighting ? 0.4 : 1;
    const hora = this.areaNow?.has('hora') && h.y > 5, home = this.homes.now, water = waterNear(z.id, h.x, h.z), wind = 0.35 + a.nature.gust() * 1.1; a.scene = { speed: this.hero.speedNow ?? 0, fight: this.fighting, water, zvony: this.flag('zvony_zvonia') }; a.perch = (n) => this.perch(n); a.setMood({ zone: z.id === 'pust' && this.ext.pocasie.noc > 0.5 ? 'pust_noc' : z.id, fight: !!this.fighting, boss: !!(this.boss?.active && this.boss.ai?.awake !== false), home: home?.c.kind ?? null, band: this.band.heard }); a.place(home ? 'dom' : inside ? 'sien' : hora ? 'hora' : z.id);
    const mix = { mesto: { vietor: 0.2 * wind, listie: 0.12 * wind, dav: (0.1 + at('namestie', 3) * 0.6) * calm, voda: water }, les: hora ? { fujavica: 0.75 * wind } : { vietor: 0.2 * wind, listie: 0.65 * wind, voda: water * 0.8 }, hrad: { vietor: (inside ? 0.1 : 0.5) * wind, hlbina: inside ? 0.4 : 0 }, podsvetie: { hlbina: 0.85, lava: 0.6 }, priepast: { hlbina: 1, lava: 0.9, ohen: 0.4 }, komnata: { hlbina: 0.5, vietor: 0.05 }, baziny: { mociar: 0.5 * calm, vietor: 0.15 * wind, voda: water * 0.3 }, mraz: { fujavica: 0.7 * wind }, ticho: { hlbina: 0.6 }, svadba: { listie: 0.35 * wind, dav: 0.35 * calm }, pust: { vietor: 0.28 * wind * calm, voda: this.flag('studna_volna') ? near(36, 3, 14) * 0.6 : 0 }, pristav: { more: 0.25 + 0.5 * water, vietor: 0.2 * wind }, arena: { vietor: 0.25 * wind, dav: (this.ext.arena.bezi ? 0.55 : 0.12) * calm } }[z.id] ?? {}; if (home) { for (const q in mix) mix[q] *= 0.25; if (home.c.kind === 'krcma') mix.krcma = 0.8 * calm; } this.ext.pocasie.zvuk(mix);
    a.setBeds({ ...mix, ohen: Math.max(mix.ohen ?? 0, fire * 0.75) });
    if (z.id === 'mesto' && calm === 1 && (this.anvilT = (this.anvilT ?? 6) - 0.4) <= 0) { const q = z.def.areas.kovacna.pos, n = (this.anvilN = (this.anvilN || 4 + Math.floor(Math.random() * 4)) - 1); this.anvilT = n ? 0.6 + Math.random() * 0.45 : 22 + Math.random() * 30; a.play('hammer', { x: q[0], z: q[1] }, 0.6 + Math.random() * 0.25); }
    if (this.hero.active && this.hero.hp < this.hero.maxHp * 0.25 && (this.beatT = (this.beatT ?? 0) - 0.4) <= 0) { this.beatT = 1; a.play('low', null, 0.8); }
  }
  updateLights(dt, at) {
    this.lampT = (this.lampT ?? 0) - dt; if (this.lampT <= 0) { this.lampT = 0.25; this.lit = this.zone.lights.filter((l) => !l.off).map((l) => [l, l.pos.distanceTo(at)]).filter((x) => x[1] < 46).sort((a, b) => a[1] - b[1]).map((x) => x[0]); } this.lamps.forEach((l, i) => { const s = this.lit?.[i]; if (!s) { l.intensity = 0; return; } l.position.copy(s.pos).y += 0.25; l.color.set(s.color); l.intensity = s.power * 26 * (s.flame ? 0.88 + Math.sin(this.time * 11 + i * 3) * 0.07 + Math.sin(this.time * 23 + i) * 0.05 : 1); });
    this.flameT = (this.flameT ?? 0) - dt; if (this.flameT <= 0 && this.lit) { this.flameT = 0.05; for (const l of this.lit.slice(0, 14)) if (l.flame) this.fx.flame(l.pos, l.color, l.big ?? (l.power > 2 ? 2 : 1)); const z = this.zone; if (z.fireflies || z.embers) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, d = 3 + Math.random() * 18, x = at.x + Math.cos(a) * d, y = at.y + (z.embers ? -3 + Math.random() * 5 : 0.4 + Math.random() * 2.4), q = at.z + Math.sin(a) * d; this.fx.particle(x, y, q, (Math.random() - 0.5), z.embers ? 1.2 : 0.2, (Math.random() - 0.5), z.embers ?? z.fireflies, 0.13, 2.2, 0.3); } if (z.snowfall) for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, d = Math.random() * 16; this.fx.particle(at.x + Math.cos(a) * d, at.y + 4 + Math.random() * 3, at.z + Math.sin(a) * d, 0.5 + Math.random() * 0.5, -1.6, 0.3, '#ffffff', 0.075, 3.6, 0, 0, 0, 0.8); } }
  }

  /** Pohyb prsta prichádza po skokoch, záber ho preto rozloží do niekoľkých snímok. */
  easeLook(L, dt) { const q = (this.lookQ ??= { x: 0, y: 0 }), k = 1 - Math.exp(-(this.input.touch ? 26 : 45) * dt); q.x += L.x; q.y += L.y; const o = { x: q.x * k, y: q.y * k, zoom: L.zoom }; q.x -= o.x; q.y -= o.y; return o; }
  /** Je bod záberu `t` metrov od hrdinu v stene alebo pod zemou? */
  camHit(look, f, t) { const p = PC.copy(look).addScaledVector(f, t), z = this.zoneMap, g = z.heightAt(p.x, p.z); if (p.y < g + 0.25 || this.homes.solid(p)) return true; const up = this.veza.in; const N = z.near(p.x, p.z), O = z.over; for (let i = 0; i < N.length; i++) { const c = N[i]; if (c.h > 1.5 && !(up && c.veza) && !(c.r < 0.6) && p.y - g < c.h && inBox(p, c)) return true; } if (O) for (let i = 0; i < O.length; i++) { const c = O[i]; if (p.y - g > c.y0 - 0.2 && p.y - g < c.h && inBox(p, c)) return true; } return false; }
  updateCamera(dt) {
    const cam = this.camera, h = this.hero, L = this.easeLook(this.input.takeLook(dt), dt); const dragon = !!h.form; const ls = this.look.speed; this.camYaw -= L.x * 0.0026 * ls; this.camPitch = clamp(this.camPitch + L.y * 0.0022 * ls * (this.look.flip ? -1 : 1), -UHOL, UHOL); this.zoom = clamp(this.zoom + L.zoom * 0.5, 3.2, 9);
    let pos, look; const eye = this.ext.oko, who = this.dialogue.active && this.speaker && !eye && (this.npcs.find((n) => n.id === this.speaker) ?? this.combat.chars.find((c) => c.id === this.speaker || c.def.model === this.speaker));
    if (this.dialogue.active && who) { const s = who.scale ?? 1, cat = who.id === 'pirri', y = who.pos.y + (cat ? 0.42 : 1.55 * s); let d = who === h ? h.yaw : yawTo(who.pos, h.pos); if (dist2(who.pos, h.pos) < 0.5) d = h.yaw; const R = cat ? 1.35 : 1.75 * s + 0.35; if (SEATED.has(who.pose)) d = who.yaw; else if (this.lastWho !== who && who !== h && who.yaw !== undefined) who.yaw = who.vy = d; if (this.lastWho !== who) this.talkAng = this.freeAngle(who, d, R); const a = d + this.talkAng; pos = new THREE.Vector3(who.pos.x + Math.sin(a) * R, y + 0.12, who.pos.z + Math.cos(a) * R); look = new THREE.Vector3(who.pos.x + Math.cos(a) * -0.22, y - 0.12 * s, who.pos.z + Math.sin(a) * 0.22); if (this.lastWho !== who) { this.lastWho = who; this.snapCam = true; } who.vy = who.vy ?? 0; if (who.yaw !== undefined && who !== h && who.active !== false && !SEATED.has(who.pose)) who.yaw += angDiff(who.yaw, yawTo(who.pos, h.pos)) * Math.min(1, dt * 5); }
    else if (this.wedding.eye || eye) { const e = this.wedding.eye ?? eye; pos = e.pos.clone(); look = e.look.clone(); }
    else {
      if (this.lastWho) { this.lastWho = null; this.snapCam = true; } const room = (this.roomK = damp(this.roomK ?? 0, this.homes.now && !this.homes.now.mould.tall ? 1 : 0, 5, dt)), CP = Math.max(this.camPitch, dragon || h.fly ? -0.5 : -0.24), P = CP + Math.max(0, 0.78 - CP) * room, rk = (this.rideK = damp(this.rideK ?? 0, h.ride ? 1 : 0, 3.5, dt)), D = (dragon ? this.zoom + 5.5 : this.zoom + rk * (1.2 + Math.max(0, (h.speedNow ?? 0) - 8) * 0.12)) * (1 - room) + Math.min(this.zoom, 4.7) * room, cp = Math.cos(P), f = new THREE.Vector3(-Math.sin(this.camYaw) * cp, Math.sin(P), -Math.cos(this.camYaw) * cp); look = h.pos.clone(); look.y += dragon ? 5 : 1.72 + rk * 0.75; { const o = (dragon ? 1.7 : 0.6) * clamp(this.camDist / 3, 0, 1); look.x -= Math.cos(this.camYaw) * o; look.z += Math.sin(this.camYaw) * o; } // pri stene sa kamera vycentruje, inak by hrdina uskočil do strany
      let d = D; for (let t = 0.5; t <= D; t += 0.25) if (this.camHit(look, f, t)) { let a = t - 0.25, b = t; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (this.camHit(look, f, m)) b = m; else a = m; } d = Math.max(0.7, a - 0.3); break; } this.camDist = damp(this.camDist, d, d < this.camDist ? 26 : 4, dt); pos = look.clone().addScaledVector(f, this.camDist); const g = this.zoneMap.heightAt(pos.x, pos.z) + 0.25; if (pos.y < g) pos.y = g; if (this.camPitch < CP) look = pos.clone().addScaledVector(this.hrac.smer(PV), this.camDist); // pohľad k oblohe: kamera ostane za hrdinom a dvihne sa iba záber
    }
    if (this.snapCam) { this.camPos.copy(pos); this.camLook = look.clone(); this.snapCam = false; } else { const k = this.dialogue.active ? 6 : 22 + 30 * clamp(1 - this.camDist / 3, 0, 1); follow(this.camPos, this.toPos, pos, k, dt); follow(this.camLook, this.toLook, look, k, dt); } (this.toPos ??= new THREE.Vector3()).copy(pos); (this.toLook ??= new THREE.Vector3()).copy(look); cam.position.copy(this.camPos); this.atmos.shock(this.fx.wave); const s = this.fx.shakeAmt * this.look.shake; if (s > 0) { cam.position.x += (Math.random() - 0.5) * s * 0.35; cam.position.y += (Math.random() - 0.5) * s * 0.35; } cam.lookAt(this.camLook); if (this.tipsy > 0) { this.tipsy -= dt; cam.rotateZ(Math.sin(this.tipsy * 1.7) * 0.035 * Math.min(1, this.tipsy / 4) * this.look.shake); } const F = this.dialogue.active ? 40 : (h.dash || h.stat('speed') > 1.3 || (h.ride && h.speedNow > 11.5) ? 64 : 58) + (cam.aspect < 0.8 ? 12 : 0) - this.fx.kick * 5; if (Math.abs(cam.fov - F) > 0.1) { cam.fov = this.dialogue.active ? F : damp(cam.fov, F, 8, dt); cam.updateProjectionMatrix(); }
    this.cull(who);
  }
  /** Hrdina na obdiv vo výbave: kamera ho postaví do voľnej časti obrazovky a pomaly otáča. */
  showcase(on) {
    if (!on) { this.show = null; for (const c of this.combat.chars) if (c.view) c.view.group.visible = true; this.snapCam = true; this.resize(); return; } if (this.show) return;
    const h = this.hero; this.show = { yaw: h.yaw + this.freeAngle(h, h.yaw, 3.6), turn: 0, idle: 0 }; this.beam.visible = false;
  }
  pose(dt) {
    const h = this.hero, r = h.view, s = this.show, cam = this.camera, W = innerWidth, H = innerHeight, tall = W / H < 0.95; this.time += dt; if ((s.idle += dt) > 0) s.turn += dt * 0.35; for (const c of this.combat.chars) if (c.view && c !== h) c.view.group.visible = false; r.group.visible = true; r.group.position.copy(h.pos); r.group.rotation.y = s.yaw + s.turn; const u = r.material.userData.u; u.uFade.value = 1; u.uFlash.value.setRGB(0, 0, 0);
    setLod(r, 1e4); (r.kind === 'dragon' ? animateDragon : r.kind === 'wolf' ? animateBeast : animateHuman)(r, STILL, dt, { speed: 0, guard: false, idle: 0 }); const D = (h.form ? 12 : tall ? 5.6 : 3.7), y = h.pos.y + (h.form ? 2 : 0.98); cam.position.set(h.pos.x + Math.sin(s.yaw) * D, y + 0.35, h.pos.z + Math.cos(s.yaw) * D); cam.lookAt(h.pos.x, y, h.pos.z); cam.fov = 40; cam.aspect = W / H; if (tall) cam.setViewOffset(W, H, 0, H * 0.27, W, H); else cam.setViewOffset(W, H, W * 0.25, 0, W, H); cam.updateProjectionMatrix(); this.fx.update(dt); this.updateLights(dt, h.pos);
  }
  /** Spoločník medzi kamerou a hrdinom spriehľadnie, aby nezakrýval výhľad. */
  hides(c) { const h = this.hero; if (c === h || c.team !== 'hero' || c.id === 'pirri' || this.dialogue.active) return false; const k = this.camera.position, dx = h.pos.x - k.x, dz = h.pos.z - k.z, D = Math.hypot(dx, dz), x = c.pos.x - k.x, z = c.pos.z - k.z, t = (x * dx + z * dz) / (D || 1); return t > 0 && t < D - 0.3 && Math.abs(x * dz - z * dx) / (D || 1) < 0.55; }
  /** Skryje postavy nalepené na kamere, ďaleko za ňou alebo za hranicou dohľadu. */
  cull(who) {
    const cam = this.camera, f = PV.set(0, 0, -1).applyQuaternion(cam.quaternion), fx = f.x, fz = f.z, talk = this.dialogue.active, near = talk ? 1.35 : 0.85; let far = this.gfx.dist;
    const ppm = innerHeight * this.scale / (2 * Math.tan(cam.fov * Math.PI / 360)); const test = (c, g, rig) => { rig.own = true; const x = c.pos.x - cam.position.x, z = c.pos.z - cam.position.z, d = Math.hypot(x, z), s = c.scale ?? 1; g.visible = c === who || !((d < near * s && cam.position.y - c.pos.y < 2.4 * s && !c.form && (talk || c !== this.hero || d < 0.6)) || (d > 9 * s && x * fx + z * fz < -4 * s) || d > far); if (g.visible) setLod(rig, talk && d < 5 ? 1e4 : ppm * s / Math.max(0.5, d)); };
    for (const c of this.combat.chars) if (c.view) { test(c, c.view.group, c.view); if (c.view.kind === 'cat') { const d = c.pos.distanceTo(cam.position), top = this.input.touch && this.quality !== 'custom' ? Math.min(7, this.gfx.fur) : this.gfx.fur; if (!c.view.furs) { c.view.furs = []; c.view.group.traverse((m) => { if (m.geometry?.userData.shells) c.view.furs.push(m.geometry); }); } const n = Math.min(top, d < 2.5 ? 14 : d < 4 ? 8 : d < 7 ? 5 : 3), l = Math.min(3, (d < 2.5 ? 0 : d < 4 ? 1 : d < 7 ? 2 : 3) + (this.gfx.detail ? 0 : 1)), key = n * 4 + l; if (c.view.furN !== key) { c.view.furN = key; for (const g of c.view.furs) { const [N, L] = g.userData.shells; g.setIndex(L[l][0]); g.setDrawRange(0, Math.min(N, n) * L[l][1]); } } } } far = this.gfx.dist * 0.75; for (const n of this.npcs) { test(n, n.rig.group, n.rig); if (!this.homes.sees(n)) n.rig.group.visible = false; } if (this.yeti.on) test(this.yeti.body, this.yeti.rig.group, this.yeti.rig); cullRigs(RIGS, cam.position, fx, fz, ppm, this.gfx.dist, talk);
  }
  /** Uhol záberu na hovoriaceho, z ktorého nestojí v ceste iná postava ani stena. */
  freeAngle(who, yaw, R) {
    const others = [...this.combat.chars, ...this.npcs].filter((c) => c !== who && c.id !== 'pirri'), score = (o) => { const a = yaw + o, dx = Math.sin(a), dz = Math.cos(a); let bad = Math.abs(o) * 0.4; for (const c of others) { const x = c.pos.x - who.pos.x, z = c.pos.z - who.pos.z, t = clamp(x * dx + z * dz, 0, R + 0.7); if (Math.hypot(x - dx * t, z - dz * t) < 0.75) bad += 5; } if (this.zoneMap.solidAt({ x: who.pos.x + dx * R, y: who.pos.y + 1, z: who.pos.z + dz * R })) bad += 6; return bad; };
    return [0.5, -0.5, 0.85, -0.85, 0.15, 1.25, -1.25, 1.7, -1.7].reduce((b, o) => (score(o) < score(b) ? o : b));
  }
  menuEmbers(dt) { // iskry a čarovný dym ako okolo loga
    this.emberT = (this.emberT ?? 0) - dt; if (this.emberT > 0) return; this.emberT = 0.07; const r = Math.random; const s = r() < 0.5 ? -1 : 1; this.fx.particle(s * (1.5 + r() * 5), 0.1 + r() * 1.5, -1 + r() * 4, (r() - 0.5) * 0.7 - s * 0.2, 0.35 + r() * 0.7, (r() - 0.5) * 0.4, s < 0 ? '#ff9a3c' : r() < 0.6 ? '#a06aff' : '#5ab8ff', 0.035 + r() * 0.045, 3 + r() * 2.5, 0.05, 0, 0.1);
  }
  /** Kto v menu mačku pohladká päťkrát, uvidí, čo má v očiach. */
  menuPoke(e) {
    if (this.state !== 'menu') return; const r = this.menuRigs.find((q) => q.id === 'pirri'); if (!r) return; const s = this.project(r.group.position.clone().setY(r.group.position.y + 0.3)); if (Math.hypot(s.x - e.clientX, s.y - e.clientY) > Math.max(46, innerHeight * 0.075) || e.target.closest?.('button')) return;
    this.pokes = (this.pokes ?? 0) + 1; this.audio.start(); this.audio.play(this.pokes % 5 ? 'purr' : 'meow'); if (this.pokes % 5) return; this.eyesT = 4; this.audio.play('low'); const p = r.group.position; this.fx.rune(p.clone(), 1.3, '#7dff9a', 4, { spin: 2 }); this.fx.pillar(p.clone(), 0.5, '#7dff9a', 1.8, 6); this.hud.toast('Pirri sa na teba pozrela', 'Stačilo.');
  }
  menuCamera(dt) {
    if (this.eyesT > 0) { this.eyesT -= dt; const u = this.menuRigs.find((r) => r.id === 'pirri')?.material.userData.u; if (u) u.uGlow.value = this.eyesT > 0 ? 7 + Math.sin(this.time * 14) * 3 : 1; }
    this.menuEmbers(dt);
    this.time += dt; const c = this.camera, f = this.menuRigs.find((r) => r.id === this.menuFocus), tall = c.aspect < 0.85, sw = Math.sin(this.time * 0.13) * 0.35; let pos, look; if (f) { const p = f.group.position; pos = new THREE.Vector3(p.x + 0.7 + sw * 0.3, tall ? 1.35 : 1.45, p.z + (tall ? 4.6 : 3.5)); look = new THREE.Vector3(p.x + (tall ? 0 : 0.75), tall ? 0.45 : 1.02, p.z); } else { pos = new THREE.Vector3(0.2 + sw, tall ? 1.6 : 1.25, tall ? 8.4 : 6.9); look = new THREE.Vector3(0.05, tall ? 1.9 : 1.5, 0); }
    if (this.snapCam) { this.camPos.copy(pos); this.camLook = look; this.snapCam = false; } else { this.camPos.lerp(pos, 1 - Math.exp(-3 * dt)); this.camLook.lerp(look, 1 - Math.exp(-3 * dt)); } c.position.copy(this.camPos); c.lookAt(this.camLook); const F = 44; if (c.fov !== F) { c.fov = F; c.updateProjectionMatrix(); } for (const r of this.menuRigs) (r.kind === 'cat' ? animateBeast : animateHuman)(r, STILL, dt, { speed: 0, guard: r.id !== 'pirri', idle: 0 }); this.env.update(dt, CENTER); this.fx.update(dt); this.updateLights(dt, CENTER);
  }

  project(p) { const v = PV.copy(p).project(this.camera); const behind = v.z > 1; return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, behind, hidden: behind || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1 }; }
  /** Na výšku posunie záber nahor, aby hrdina stál nad titulkami a tlačidlami. */
  resize() { const w = innerWidth, h = innerHeight, s = (this.sized = this.scale); this.camera.aspect = w / h; if (w / h < 0.8) this.camera.setViewOffset(w, h, 0, h * 0.13, w, h); else this.camera.clearViewOffset(); this.camera.updateProjectionMatrix(); this.renderer.setPixelRatio(s); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(s); this.composer.setSize(w, h); this.fx.pm.uniforms.uK.value = h * s * 0.9; }
  savePrefs(p) { Object.assign(this.prefs, p); try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch { /* bez úložiska platí nastavenie do zatvorenia hry */ } }
  /** Predvoľby sú v render/gfx.js. Automaticky ide od vysokej nadol podľa plynulosti, vlastná berie hodnoty hráča. */
  /** Kvalita podľa voľby hráča. Automatika s výsledkom testu výkonu (`auto.test`) použije presne to, čo test odmeral. */
  setQuality(want) {
    this.remeter(); const dpr = devicePixelRatio || 1, A = this.prefs.auto, tested = want === 'auto' && A?.test && !!GFX[A.level], q = tested ? A.level : want, own = q === 'custom'; this.quality = want; this.level = own || q === 'auto' ? (navigator.deviceMemory <= 3 && !own ? 'medium' : 'high') : q; const G = { ...GFX[this.level], ...(own ? this.prefs.gfx : null) };
    this.scale = own ? G.scale : q === 'ultra' ? Math.min(Math.max(dpr, this.input.touch ? 1 : 1.5), 2) : q === 'high' ? Math.min(dpr, this.input.touch ? 1.5 : 2) : q === 'auto' ? Math.min(dpr, this.input.touch ? 1.25 : 1.5) : Math.min(dpr, G.scale); if (this.input.touch && !own && q !== 'ultra') { G.particles *= 0.55; if (G.shadows) G.shadows = 1; { G.relief = 0; if (q === 'auto') G.detail = Math.min(G.detail, 1); } } this.setGfx(G); this.floor = false; this.tempo.hold = 0; this.tempo.cap = this.bench ? 120 : A?.cap ?? 120; this.tempo.clear(600); if (want === 'auto' && GFX[A?.level]) { if (!tested && A.level !== 'high') this.setLevel(A.level); this.scale = Math.min(this.scale, A.scale); } this.resize();
  }
  setLevel(l) { this.level = l; this.setGfx({ ...GFX[l], particles: GFX[l].particles * (this.input.touch ? 0.55 : 1), ...(this.input.touch ? { relief: 0, detail: Math.min(1, GFX[l].detail) } : null) }); }
  setGfx(G) {
    this.gfx = G; FINE.k = [0.45, 0.8, 1, 2][G.detail]; FINE.fur = this.input.touch && G.detail < 3 ? Math.min(5, G.fur) : G.fur; outfit(G.detail > 1, bitmap); RICH.value = +(G.detail > 0); this.usePost = G.ao > 0 || G.bloom > 0 || G.mist > 0; this.atmos.level = { ao: Math.min(1, G.ao), mist: G.mist }; this.atmos.enabled = G.ao > 0 || G.mist > 0; this.bloom.enabled = G.bloom > 0; this.bloom.strength = 0.42 * G.bloom;
    this.env.shade(Math.min(SHADOW[G.shadows], this.renderer.capabilities.maxTextureSize, this.input.touch ? 4096 : 8192), G.shadows > 3); this.atmos.fine(G.ao > 1); this.fx.density = G.particles; this.lamps.forEach((x, i) => { x.visible = i < LAMPS[G.lamps]; }); this.dress();
  }
  /** Oblečie oblasť podľa kvality: textúry, podrobné modely a hustota trávy. */
  dress() {
    const z = this.zone; if (!z) return; const G = this.gfx, mats = new Set(); RELIEF.on = !!G.relief; RELIEF.msaa = !!this.usePost; const models = this.meshes.dress(this.scene, G.detail);
    this.scene.traverse((o) => { if (o.userData.grass) { const n = (o.userData.all ??= o.count); o.count = Math.floor(n * G.grass); } for (const m of [o.material].flat()) if (m?.userData.skin?.put) mats.add(m); }); for (const h of z.def?.homes ? this.homes.list ?? [] : []) for (const k of ['shell', 'room', 'hat', 'door']) h.mould[k].traverse((o) => { if (o.material?.userData.skin?.put) mats.add(o.material); if (G.detail && o.userData.model) { this.meshes.load(o.userData.model); mats.add(this.meshes.material(o.userData.model)); } });
    if (G.detail) for (const m of this.meshes.names()) mats.add(m); this.dressed = mats; this.ready = Promise.all([models, this.skins.dress(mats, G.detail, G.detail > 1 ? 8 : 4)]);
  }
  /** Dom alebo predmet, ktorý v oblasti pribudol neskôr. */
  adopt(root) { const more = this.meshes.adopt(root); root.traverse((o) => { if (o.material?.userData?.skin?.put) more.push(o.material); }); const n = this.dressed?.size; if (!n) return; for (const m of more) this.dressed.add(m); if (this.dressed.size > n) this.skins.dress(this.dressed, this.gfx.detail, this.skins.anis); }
  adapt(ms) { if (this.state !== 'play' || this.floor) return; const avg = this.tempo.judge(ms); if (avg) this.ease(avg); }
  /** Preťažený telefón: najprv rozlíšenie (pri každej predvoľbe), pri automatike aj tempo a úroveň grafiky, nakoniec rovnomerné nižšie tempo. Vlastné rozlíšenie hráča sa nemení. */
  ease(avg) {
    const T = this.tempo, l = this.level, auto = this.quality === 'auto', own = this.quality === 'custom', min = own ? 9 : l === 'high' || l === 'ultra' ? 0.8 : l === 'medium' ? 0.7 : 0.5, k = clamp(Math.sqrt(1000 / T.goal / avg), 0.72, 0.9); T.clear(500);
    if (T.want === 'auto' && T.goal > 60 && (avg > 14 || this.scale <= 1)) T.cap = 60; else if (this.scale > min + 0.02) this.scale = Math.max(min, this.scale * k); else if (auto && l === 'ultra') { this.setLevel('high'); this.scale = Math.min(this.scale, 1.25); } else if (auto && l === 'high') { this.setLevel('medium'); this.scale = Math.min(this.scale, 0.85); } else if (auto && l === 'medium') { this.setLevel('low'); this.scale = 0.6; } else if (!T.settle(avg)) { this.floor = true; return; } else return;
    if (this.sized !== this.scale) this.resize(); if (auto) this.savePrefs({ auto: { level: this.level, scale: this.scale, cap: T.cap, ...(this.prefs.auto?.test && this.prefs.auto.level === this.level && { test: true }) } }); // nabudúce už začne tu
  }
  /** Meranie plynulosti začne odznova a doterajšie si zapamätá pre hlásenie. */
  remeter() { if (!this.bench) this.meter.store(this.zone?.id, this.tempo, this.sharp); this.meter.clear(); }
  get sharp() { return `${this.level}, ${Math.round(this.scale * 100)} %`; }
  setFps(want) { this.remeter(); this.tempo.want = want; this.savePrefs({ fps: want, auto: null }); this.setQuality(this.quality); }
  frame(now) {
    const ms = clamp(now - (this.last ?? now), 0, 200); this.last = now; const dt = this.tempo.pace(ms) / 1000; if (!this.zone || this.state === 'load') return; const M = this.meter, t0 = performance.now();
    if (this.hero && this.state !== 'menu') { if (this.state !== 'pause') this.advance(dt); else if (this.show) this.pose(dt); } else this.menuCamera(dt); tickWind(this.time); if (this.noRender) return; const t1 = performance.now(); M.gpu.begin();
    const sh = this.renderer.shadowMap; sh.autoUpdate = ms > 12 || (this.odd = !this.odd); // nad 80 snímok stačí tiene prekresliť každú druhú
    if (this.usePost === false) this.renderer.render(this.scene, this.camera); else this.compose(dt); sh.autoUpdate = true; M.gpu.end(); if (++this.shot % 3 === 0) this.skins.packer.tick(); this.gate.mark(); M.frame(ms, t1 - t0, performance.now() - t1, this.state === 'play' || !!this.bench); if (this.bench) this.bench.tick(ms); else if (!document.hidden) this.adapt(ms);
  }
  /** Dlhšia snímka sa dopočíta po menších krokoch, aby hra nestrácala čas a nikto nepreskočil stenu. */
  advance(dt) { const n = this.ext.film.obraz(dt) ? 0 : Math.ceil(dt / 0.034 - 0.01); for (let i = 0; i < n; i++) { this.step(dt / n); if (!this.hero || !this.zone) return; } this.syncViews(dt); this.ext.view(dt); this.updateCamera(dt); this.hrac.znacka(); this.meshes.update(this.camera.position); this.soundscape(dt); this.fx.listener.copy(this.hero.pos); this.fx.update(dt); this.updateLights(dt, this.hero.pos); this.env.update(dt, this.hero.pos); this.hud.update(dt); }
  /** Svet sa vždy kreslí do cieľa s vyhladzovaním, preto sa poradie cieľov každú snímku začína odznova. */
  compose(dt) { const c = this.composer; c.readBuffer = c.renderTarget2; c.writeBuffer = c.renderTarget1; c.render(dt); }
  loop(t) {
    requestAnimationFrame((q) => this.loop(q)); this.pad.poll(Math.min(0.1, (t - (this.lastRaw ?? t)) / 1000)); const T = this.tempo; T.raw(t - (this.lastRaw ?? t)); this.lastRaw = t; if (this.waiting) return;
    if (T.due(t - (this.last ?? 0))) { if (this.gate.open()) this.frame(t); else this.meter.blocked(); }
  }
  /** Frekvencia displeja sa meria pred načítaním, kým je grafická karta voľná. */
  measure() { return new Promise((ok) => { const l = []; let a; const f = (t) => { if (a !== undefined) l.push(t - a); a = t; if (l.length < PROBE) requestAnimationFrame(f); else ok(this.tempo.probed(l)); }; requestAnimationFrame(f); setTimeout(ok, 600); }); }
  async start() { await Promise.all([document.fonts?.ready, this.measure()]); this.loadMenu(); await this.settled(5000, 0); this.warm(); this.state = 'menu'; Screens.first(this); requestAnimationFrame((t) => this.loop(t)); await paint(); document.getElementById('fade').classList.add('off'); addEventListener('pointerdown', () => this.audio.start(), { once: true }); }
}
/** Zvuk pri začatí schopnosti; samotný zásah si pridá svoj. */
const CAST = { bodnutie: 'thrust', drvivy_sek: 'heavy', hodenie_meca: 'throw', superrychlost: 'haste', stit: 'shieldup', rozziarenie_meca_a_stitu: 'crown', neviditelnost: 'vanish', carovne_steny: 'crystal', dashkick: 'kick', vybusna_strela: 'fuse', neznicitelna_korunka: 'crown', korunka: 'crown', dazd_sipov: 'volley', premena_na_draka: 'magic', premena_na_temneho_vlka: 'howl', zemetrasenie: 'heavy', rev_leva: 'roar' };
const FEMALE = new Set(['belle', 'vespera', 'tukta', 'klon']), ARMOR = new Set(['gadin', 'straz', 'vojak', 'vargo', 'morvan', 'smilenus', 'smilenus2', 'padly']);
const SWING = new Set(['slash', 'overhead', 'charge']), TB = new THREE.Vector3(), TT = new THREE.Vector3();
const PV = new THREE.Vector3(), PC = new THREE.Vector3(), CENTER = new THREE.Vector3(), STILL = { scale: 1, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), paint = () => new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(() => requestAnimationFrame(f)); setTimeout(f, 120); });
function inBox(p, c) { if (c.r !== undefined) return Math.hypot(p.x - c.x, p.z - c.z) < c.r + 0.2; const s = Math.sin(c.rot ?? 0), k = Math.cos(c.rot ?? 0), dx = p.x - c.x, dz = p.z - c.z; return Math.abs(dx * k - dz * s) < c.hx + 0.2 && Math.abs(dx * s + dz * k) < c.hz + 0.2; }
