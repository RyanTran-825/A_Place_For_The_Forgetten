import Phaser from 'phaser';
import { WORLD, LIT } from './Boot';
import { TS, MW, MH, ROOMS, BUILDINGS, AREAS, T, inRect, WOODS } from '../world/layout';
import { S, saveGame, isNight, setState, newState } from '../systems/state';
import { audio, Theme } from '../systems/audio';
import { ui } from '../ui/ui';
import * as C from '../data/content';
import { FH } from '../art/characters';

type Dir = 'down' | 'up' | 'left' | 'right';
const hashN = (x: number, y: number, k: number) => { let h = (x * 374761393 + y * 668265263 + k * 982451653) | 0; h = (h ^ (h >>> 13)) * 1274126177; h = h ^ (h >>> 16); return ((h >>> 0) % 10000) / 10000; };
interface Ent { spr: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite; solid?: { x: number; y: number; w: number; h: number }; interact?: { id: string; label: string }; key: string; extra?: Phaser.GameObjects.GameObject[]; light?: { img: Phaser.GameObjects.Image; cond: string; base: number; flick: number } }

const DIRROW: Record<Dir, number> = { down: 0, up: 1, right: 2, left: 3 };

export class World extends Phaser.Scene {
  player!: Phaser.GameObjects.Sprite; pshadow!: Phaser.GameObjects.Image;
  keys!: Record<string, Phaser.Input.Keyboard.Key>;
  ents: Ent[] = []; npcs: Record<string, Phaser.GameObjects.Sprite> = {}; npcShadows: Record<string, Phaser.GameObjects.Image> = {};
  ghosts: Phaser.GameObjects.Sprite[] = [];
  busy = false; dir: Dir = 'up'; stepAcc = 0; animT = 0;
  ambient!: Phaser.GameObjects.Rectangle; lightsLayer: { img: Phaser.GameObjects.Image; cond: () => number; base: number; flick: number; ph: number }[] = [];
  litOverlays: { img: Phaser.GameObjects.Image; cond: () => boolean }[] = [];
  lantern!: Phaser.GameObjects.Image; beam!: Phaser.GameObjects.Image; beamGlow!: Phaser.GameObjects.Image;
  rain!: Phaser.GameObjects.Particles.ParticleEmitter; fog!: Phaser.GameObjects.TileSprite; water: Phaser.GameObjects.TileSprite[] = []; foam!: Phaser.GameObjects.Image;
  fireflies: { img: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; ph: number }[] = [];
  cm: any = null; vig: any = null; satCur = 0; satTarget = 0; sepia = 0;
  areaId = ''; areaName = ''; lastTrig = new Set<string>(); camC = { x: 0, y: 0 }; zoom = 1; camOverride: { x: number; y: number } | null = null;
  timeAcc = 0; hudAcc = 0; chimeT = 0; autosaveT = 0; touch = { x: 0, y: 0, act: false, run: false };
  flashMem = 0;
  tufts: { img: Phaser.GameObjects.Image; ph: number }[] = []; puddles: Phaser.GameObjects.Image[] = []; smokes: { em: Phaser.GameObjects.Particles.ParticleEmitter; cond: () => boolean }[] = [];
  leaves!: Phaser.GameObjects.Particles.ParticleEmitter; motes!: Phaser.GameObjects.Particles.ParticleEmitter; grain!: Phaser.GameObjects.TileSprite; clouds!: Phaser.GameObjects.TileSprite; winRain: Phaser.GameObjects.Particles.ParticleEmitter[] = [];

  constructor() { super('world'); }

  create(data: { fresh?: boolean }) {
    this.ents = []; this.npcs = {}; this.npcShadows = {}; this.ghosts = []; this.lightsLayer = []; this.litOverlays = []; this.fireflies = []; this.lastTrig = new Set(); this.busy = false; this.tufts = []; this.puddles = []; this.smokes = []; this.winRain = [];
    const W = MW * TS, H = MH * TS;
    for (let i = 0; i < 2; i++) { const w = this.add.tileSprite(0, 0, 106 * TS, H, 'water' + (i * 2)).setOrigin(0).setDepth(-10 + i).setAlpha(i ? 0.45 : 1); this.water.push(w); }
    this.water = this.water.slice(-2);
    this.add.image(0, 0, 'ground').setOrigin(0).setDepth(-5);
    this.foam = this.add.image(0, 0, 'foam').setOrigin(0).setDepth(-4);
    this.add.rectangle(106 * TS, 0, W - 106 * TS, H, 0x0d0b12).setOrigin(0).setDepth(-11);
    // buildings
    for (const b of BUILDINGS) {
      const img = this.add.image(b.x * TS + b.w * TS / 2, (b.y + b.h) * TS, b.tex).setOrigin(0.5, 1).setDepth((b.solid.y + b.solid.h) * TS - 1);
      if (this.textures.exists(b.tex + '_lit')) {
        const lit = this.add.image(img.x, img.y, b.tex + '_lit').setOrigin(0.5, 1).setDepth(img.depth + 0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
        this.litOverlays.push({ img: lit, cond: () => C.buildingLit(b.id) });
        for (const l of LIT[b.tex].lights) {
          const g = this.add.image(b.x * TS + l.x, b.y * TS + l.y + (b.h * TS - img.height), 'glow_warm').setBlendMode(Phaser.BlendModes.ADD).setScale(b.id === 'lighthouse' ? 0.9 : 0.55).setDepth(100001);
          this.lightsLayer.push({ img: g, cond: () => C.buildingLit(b.id) ? this.night() : 0, base: 0.55, flick: 0.05, ph: Math.random() * 6 });
        }
      }
    }
    // trees
    const tr = WORLD.tree;
    for (let y = 0; y < MH; y++) for (let x = 0; x < 106; x++) {
      const t = tr[y * MW + x]; if (!t) continue;
      const h = ((x * 7 + y * 13) % 10) / 10; const ox = (h - 0.5) * 6;
      const tex = t === 2 ? ['pine_a', 'pine_b', 'pine_c'][(x + y * 3) % 3] : t === 3 ? 'rock_big' : t === 4 ? 'rock' : ['tree_a', 'tree_b', 'tree_c', 'bush'][(x * 3 + y) % 4];
      this.add.image(x * TS + 8 + ox, y * TS + 15, tex).setOrigin(0.5, 1).setDepth(y * TS + 15).setFlipX(h > 0.5);
      if (t === 1 || t === 2) this.add.image(x * TS + 10 + ox, y * TS + 14, 'treeshadow').setDepth(-3).setScale(t === 2 ? 0.8 : 1, 1);
    }
    // ground life: tall grass, wildflowers, pebbles; puddles that only show in the rain
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < 105; x++) {
      const i = y * MW + x; const g = WORLD.g[i]; if (WORLD.solid[i] || WORLD.tree[i]) continue;
      const h = hashN(x, y, 40);
      if ((g === T.GRASS || g === T.MEADOW || g === T.WOODS) && h < (g === T.MEADOW ? 0.34 : 0.2)) {
        const k = hashN(x, y, 41); const tex = k < 0.08 ? 'flowers' : g === T.MEADOW && k < 0.4 ? (k < 0.24 ? 'tuft_c' : 'tuft_d') : ['tuft_a', 'tuft_b', 'tuft_a', 'tuft_b'][Math.floor(k * 4)];
        const img = this.add.image(x * TS + 2 + hashN(x, y, 42) * 12, y * TS + 6 + hashN(x, y, 43) * 9, tex).setOrigin(0.5, 1); img.setDepth(img.y);
        if (tex !== 'flowers') this.tufts.push({ img, ph: x * 0.37 + y * 0.11 });
      } else if (g === T.SAND && h < 0.06) this.add.image(x * TS + 8, y * TS + 10, hashN(x, y, 44) < 0.6 ? 'pebbles' : 'reed').setOrigin(0.5, 1).setDepth(y * TS + 9);
      else if ((g === T.PATH || g === T.STONE) && h < 0.025) this.puddles.push(this.add.image(x * TS + 8, y * TS + 8, 'puddle').setDepth(-2).setVisible(false));
    }
    // chimney smoke (Elian's cottage only smokes once he has gone home; the blue house once the woods are remembered)
    const smoke = (x: number, y: number, cond: () => boolean) => { const em = this.add.particles(x, y, 'puff', { lifespan: 4200, speedY: { min: -9, max: -6 }, speedX: { min: 2, max: 6 }, scale: { start: 0.5, end: 1.6 }, alpha: { start: 0.55, end: 0 }, frequency: 650, quantity: 1 }).setDepth(y + 400); this.smokes.push({ em, cond }); };
    smoke(45 * TS + 123, 49 * TS + 1, () => true); smoke(58 * TS + 100, 50 * TS + 1, () => true);
    smoke(10 * TS + 74, 43 * TS + 1, () => C.smokeOn('cottage')); smoke(43 * TS + 35, 20 * TS + 1, () => C.smokeOn('library')); smoke(9 * TS + 84, 6 * TS + 1, () => C.smokeOn('bluehouse'));
    // player
    this.pshadow = this.add.image(0, 0, 'shadow');
    this.player = this.add.sprite(0, 0, 'ch_player', 0).setOrigin(0.5, (FH - 1) / FH);
    this.makeAnims('player');
    // lighting & weather
    this.ambient = this.add.rectangle(0, 0, 480, 270, 0xffffff).setOrigin(0).setScrollFactor(0).setDepth(100000).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.lantern = this.add.image(0, 0, 'glow_soft').setBlendMode(Phaser.BlendModes.ADD).setDepth(100001).setScale(1.1).setAlpha(0);
    this.beam = this.add.image(87 * TS, 79, 'beam').setOrigin(0, 0.5).setBlendMode(Phaser.BlendModes.ADD).setDepth(100002).setAlpha(0).setScale(1.6, 1.1);
    this.beamGlow = this.add.image(87 * TS, 79, 'glow_white').setBlendMode(Phaser.BlendModes.ADD).setDepth(100002).setAlpha(0).setScale(0.6);
    this.fog = this.add.tileSprite(0, 0, 480, 270, 'fog').setOrigin(0).setScrollFactor(0).setDepth(100003).setAlpha(0).setTint(0xb8c4e8);
    this.rain = this.add.particles(0, 0, 'rain', { x: { min: -40, max: 520 }, y: -10, speedY: { min: 380, max: 460 }, speedX: { min: -70, max: -50 }, lifespan: 800, quantity: 3, frequency: 16, alpha: { start: 0.8, end: 0.3 } }).setScrollFactor(0).setDepth(100004);
    this.rain.stop();
    this.leaves = this.add.particles(0, 0, 'leaf', { x: { min: -20, max: 500 }, y: -6, speedY: { min: 10, max: 22 }, speedX: { min: 6, max: 22 }, rotate: { min: 0, max: 360 }, lifespan: 14000, frequency: 900, quantity: 1, alpha: { start: 0.9, end: 0.4 } }).setScrollFactor(0).setDepth(100004);
    this.motes = this.add.particles(0, 0, 'mote', { x: { min: 0, max: 480 }, y: { min: 0, max: 270 }, speedY: { min: -3, max: 2 }, speedX: { min: -2, max: 3 }, lifespan: 5000, frequency: 160, alpha: { onEmit: () => 0, onUpdate: (_p: any, _k: string, t: number) => Math.sin(t * Math.PI) * 0.85 } as any, blendMode: Phaser.BlendModes.ADD }).setScrollFactor(0).setDepth(100003);
    this.clouds = this.add.tileSprite(0, 0, 480, 270, 'cloudshadow').setOrigin(0).setScrollFactor(0).setDepth(99990).setAlpha(0);
    this.grain = this.add.tileSprite(0, 0, 480, 270, 'grain').setOrigin(0).setScrollFactor(0).setDepth(100010).setAlpha(0.045).setBlendMode(Phaser.BlendModes.OVERLAY);
    for (let i = 0; i < 46; i++) { const img = this.add.image(0, 0, 'glow_ff').setBlendMode(Phaser.BlendModes.ADD).setDepth(100002).setScale(0.55).setAlpha(0); this.fireflies.push({ img, x: 0, y: 0, vx: 0, vy: 0, ph: Math.random() * 6 }); }
    // camera fx
    const cam = this.cameras.main; cam.setRoundPixels(true); cam.setBackgroundColor(0x0d0b12);
    try { if ((cam as any).postFX) { this.cm = (cam as any).postFX.addColorMatrix(); this.vig = (cam as any).postFX.addVignette(0.5, 0.5, 0.92, 0.32); } } catch { this.cm = null; }
    // input
    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT,E,SPACE,ENTER,J,I,M,K,L,ESC') as any;
    kb.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.setupTouch();
    // UI bindings
    ui.goalsFn = () => C.goals();
    ui.onSave = () => saveGame();
    ui.onQuit = () => { this.scene.start('title'); };
    const mapC = document.createElement('canvas'); mapC.width = 104 * TS; mapC.height = MH * TS; const mx = mapC.getContext('2d')!; mx.drawImage((window as any).__groundCanvas, 0, 0);
    for (const b of BUILDINGS) { const B = (window as any).__buildings[b.tex].c as HTMLCanvasElement; mx.drawImage(B, b.x * TS, (b.y + b.h) * TS - B.height); }
    ui.setMap(mapC);
    // place
    C.bindScene(this);
    this.refresh();
    this.placePlayer(S.pos.x, S.pos.y, S.pos.dir as Dir);
    this.snapCamera();
    ui.showHud(true); ui.hideHintsAfter();
    cam.fadeIn(800, 5, 6, 10);
    if (data?.fresh) { this.busy = true; this.time.delayedCall(50, () => this.run('intro')); }
    else this.time.delayedCall(400, () => this.run('on_load'));
    (window as any).__scene = this;
  }

  makeAnims(name: string) {
    const k = 'ch_' + name;
    for (const d of ['down', 'up', 'right', 'left'] as Dir[]) {
      const key = `${name}_${d}`; if (this.anims.exists(key)) continue;
      const r = DIRROW[d]; this.anims.create({ key, frames: this.anims.generateFrameNumbers(k, { frames: [r * 4 + 1, r * 4 + 2, r * 4 + 3, r * 4 + 0] }), frameRate: 7, repeat: -1 });
    }
  }

  // ---------------------------------------------------------------- world content
  refresh() {
    for (const e of this.ents) { e.spr.destroy(); e.extra?.forEach(o => o.destroy()); e.light?.img.destroy(); }
    this.ents = []; this.winRain = [];
    for (const d of C.decor()) {
      const spr = this.add.image(d.x * TS, d.y * TS, d.tex).setOrigin(0.5, 1).setDepth(d.depth ?? d.y * TS + (d.dz || 0));
      if (d.flipX) spr.setFlipX(true); if (d.alpha !== undefined) spr.setAlpha(d.alpha); if (d.tint) spr.setTint(d.tint); if (d.scale) spr.setScale(d.scale); if (d.angle) spr.setAngle(d.angle);
      if (d.tex === 'px') spr.setVisible(false);
      const e: Ent = { spr, key: d.key || d.tex, interact: d.interact };
      if (d.solid) e.solid = { x: d.x * TS - d.solid[0] / 2, y: d.y * TS - d.solid[1], w: d.solid[0], h: d.solid[1] };
      if (d.sparkle) { const sp = this.add.image(d.x * TS, d.y * TS - 6, 'sparkle').setDepth(d.y * TS + 1).setBlendMode(Phaser.BlendModes.ADD); this.tweens.add({ targets: sp, alpha: { from: 0.1, to: 1 }, scale: { from: 0.6, to: 1.1 }, duration: 700, yoyo: true, repeat: -1, delay: Math.random() * 800 }); e.extra = [sp]; }
      if (d.tex === 'window_in') { const wr = this.add.particles(d.x * TS, d.y * TS - 18, 'rain', { x: { min: -11, max: 11 }, y: { min: 0, max: 2 }, speedY: { min: 30, max: 60 }, lifespan: 260, frequency: 70, alpha: { start: 0.7, end: 0 }, scaleY: { min: 0.5, max: 1 } }).setDepth(spr.depth + 1); wr.stop(); this.winRain.push(wr); e.extra = [...(e.extra || []), wr]; }
      if (d.light) { const g = this.add.image(d.x * TS + (d.light.ox || 0), d.y * TS + (d.light.oy || 0), d.light.tex || 'glow_warm').setBlendMode(Phaser.BlendModes.ADD).setDepth(d.light.tex === 'shaft' ? 3 : 100001).setScale(d.light.r || 0.6); if (d.light.tex === 'shaft') g.setOrigin(0.5, 0); e.light = { img: g, cond: d.light.cond || 'night', base: d.light.base ?? 0.6, flick: d.light.flick ?? 0.06 }; }
      this.ents.push(e);
    }
    // npcs
    const want = C.npcs();
    for (const id of Object.keys(this.npcs)) if (!want[id]) { this.npcs[id].destroy(); this.npcShadows[id].destroy(); delete this.npcs[id]; delete this.npcShadows[id]; }
    for (const [id, n] of Object.entries(want)) {
      let s = this.npcs[id];
      if (!s) { this.makeAnims(id); s = this.add.sprite(0, 0, 'ch_' + id, 0).setOrigin(0.5, (FH - 1) / FH); this.npcs[id] = s; this.npcShadows[id] = this.add.image(0, 0, 'shadow'); this.tweens.add({ targets: s, scaleY: { from: 1, to: 1.025 }, duration: 1400 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); }
      s.setPosition(n.x * TS, n.y * TS).setDepth(n.y * TS).setFrame(DIRROW[n.dir as Dir] * 4); s.setAlpha(n.alpha ?? 1);
      this.npcShadows[id].setPosition(n.x * TS, n.y * TS - 1).setDepth(n.y * TS - 2);
    }
  }
  night() { // 0..1
    if (S.room) return 0; const h = S.time / 60;
    if (h >= 20 || h < 4.5) return 1; if (h >= 18) return (h - 18) / 2; if (h < 6.5) return 1 - (h - 4.5) / 2; return 0;
  }

  // ---------------------------------------------------------------- player & movement
  placePlayer(tx: number, ty: number, dir: Dir = 'down') {
    this.player.setPosition(tx * TS + 8, ty * TS + 14); this.dir = dir; this.player.setFrame(DIRROW[dir] * 4); this.player.anims.stop();
    const room = this.roomAt(tx, ty); S.room = room; this.zoom = room ? 2 : 1; this.cameras.main.setZoom(this.zoom);
  }
  roomAt(tx: number, ty: number) { for (const r of Object.values(ROOMS)) if (tx >= r.x && ty >= r.y && tx < r.x + r.w && ty < r.y + r.h) return r.id; return null; }
  blocked(px: number, py: number) {
    const hw = 4, hh = 3;
    for (const [cx, cy] of [[px - hw, py - hh], [px + hw, py - hh], [px - hw, py], [px + hw, py]]) {
      const tx = Math.floor(cx / TS), ty = Math.floor(cy / TS); if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true;
      if (WORLD.solid[ty * MW + tx]) return true;
    }
    for (const e of this.ents) if (e.solid && px + hw > e.solid.x && px - hw < e.solid.x + e.solid.w && py > e.solid.y && py - hh < e.solid.y + e.solid.h) return true;
    for (const s of Object.values(this.npcs)) if (Math.abs(px - s.x) < 8 && Math.abs(py - s.y) < 5) return true;
    return false;
  }
  tileAtPlayer() { return { x: Math.floor(this.player.x / TS), y: Math.floor((this.player.y - 2) / TS) }; }

  update(_t: number, dtMs: number) {
    const dt = Math.min(dtMs, 50) / 1000; this.animT += dt;
    for (const [i, w] of this.water.entries()) { w.tilePositionX = this.animT * (i ? -5 : 3); w.tilePositionY = this.animT * (i ? 2 : -1.5); }
    this.foam.setAlpha(0.55 + Math.sin(this.animT * 1.4) * 0.3);
    const blocked = this.busy || ui.blocking();
    // movement
    let vx = 0, vy = 0;
    if (!blocked) {
      const k = this.keys;
      if (k.A.isDown || k.LEFT.isDown) vx -= 1; if (k.D.isDown || k.RIGHT.isDown) vx += 1;
      if (k.W.isDown || k.UP.isDown) vy -= 1; if (k.S.isDown || k.DOWN.isDown) vy += 1;
      if (this.touch.act) { vx = this.touch.x; vy = this.touch.y; }
    }
    if (vx || vy) {
      const run = this.keys.SHIFT.isDown || this.touch.run; const sp = (run ? 92 : 58) * dt; const len = Math.hypot(vx, vy); vx = vx / len * sp; vy = vy / len * sp;
      const nd: Dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up'); this.dir = nd;
      if (!this.blocked(this.player.x + vx, this.player.y)) this.player.x += vx;
      if (!this.blocked(this.player.x, this.player.y + vy)) this.player.y += vy;
      this.player.anims.play('player_' + nd, true); this.player.anims.timeScale = run ? 1.5 : 1;
      this.stepAcc += sp; if (this.stepAcc > 13) { this.stepAcc = 0; this.footstep(); }
      this.checkDoors();
    } else if (this.player.anims.isPlaying) { this.player.anims.stop(); this.player.setFrame(DIRROW[this.dir] * 4); }
    this.player.setDepth(this.player.y); this.pshadow.setPosition(this.player.x, this.player.y - 1).setDepth(this.player.y - 2);
    // time
    if (!blocked) { this.timeAcc += dt; while (this.timeAcc > 0.75) { this.timeAcc -= 0.75; S.time = (S.time + 1) % 1440; if (S.time === 0) S.day += 0; } S.playMs += dtMs; }
    const pt = this.tileAtPlayer(); S.pos = { x: pt.x, y: pt.y, dir: this.dir };
    // interaction prompt & triggers
    const near = blocked ? null : this.nearest();
    ui.prompt(near ? near.label : null);
    if (!blocked) this.checkTriggers(pt.x, pt.y);
    // area / hud
    this.hudAcc += dt; if (this.hudAcc > 0.25) { this.hudAcc = 0; this.updateArea(); ui.setHud(this.areaName, S.day, S.time, isNight() && !S.room); ui.setGoal(C.mainGoal()); }
    this.updateLights(dt); this.updateCamera(dt); this.updateWoods(dt);
    this.autosaveT += dt; if (this.autosaveT > 60 && !blocked) { this.autosaveT = 0; saveGame(); }
  }
  footstep() {
    const t = this.tileAtPlayer(); const g = WORLD.g[t.y * MW + t.x];
    audio.sfxPlay(g === T.PLANK || g === T.FLOOR ? 'step_wood' : g === T.STONE || g === T.TILEF || g === T.ROCK || g === T.RAIL ? 'step_stone' : g === T.SAND ? 'step_sand' : 'step_grass', { vol: 0.8 });
  }
  facePoint() { const d = { down: [0, 10], up: [0, -14], left: [-12, -4], right: [12, -4] }[this.dir]; return { x: this.player.x + d[0], y: this.player.y + d[1] }; }
  nearest(): { id: string; label: string } | null {
    const fp = this.facePoint(); let best: { id: string; label: string } | null = null; let bd = 1e9;
    const consider = (x: number, y: number, id: string, label: string, r = 18) => { const d = Math.hypot(fp.x - x, fp.y - y); const d2 = Math.hypot(this.player.x - x, this.player.y - y); const dd = Math.min(d, d2 + 4); if (dd < r && dd < bd) { bd = dd; best = { id, label }; } };
    for (const [id, s] of Object.entries(this.npcs)) { if (s.alpha < 0.5) continue; consider(s.x, s.y - 6, 'npc_' + id, C.npcLabel(id), 26); }
    for (const e of this.ents) if (e.interact) consider(e.spr.x, e.spr.y - Math.min(10, e.spr.height / 3), e.interact.id, e.interact.label, 22);
    for (const z of C.zones()) consider(z.x * TS, z.y * TS, z.id, z.label, z.r || 20);
    return best;
  }
  onKey(e: KeyboardEvent) {
    if (this.busy || ui.blocking()) return; audio.resume();
    const k = e.key.toLowerCase();
    if (k === 'e' || k === ' ' || k === 'enter') { const n = this.nearest(); if (n) this.run(n.id); }
    else if (k === 'j') ui.openMenu('journal'); else if (k === 'i') ui.openMenu('items'); else if (k === 'm') ui.openMenu('map'); else if (k === 'k') ui.openMenu('memories'); else if (k === 'l') ui.openMenu('letters');
    else if (k === 'escape') ui.pauseMenu();
  }
  checkDoors() {
    const t = this.tileAtPlayer();
    if (this.dir === 'up') for (const b of BUILDINGS) if (b.door?.room && t.x === b.door.x && t.y === b.door.y) {
      const lock = C.doorLocked(b.door.room); if (lock) { this.run(lock); this.player.y += 4; return; }
      const r = ROOMS[b.door.room]; this.transition(r.exit.x, r.exit.y - 1, 'up'); audio.sfxPlay('door'); return;
    }
    if (this.dir === 'down' && S.room) { const r = ROOMS[S.room]; if (t.x === r.exit.x && t.y === r.exit.y) { this.transition(r.exit.to.x, r.exit.to.y, 'down'); audio.sfxPlay('door'); } }
  }
  async transition(tx: number, ty: number, dir: Dir) {
    if (this.busy) return; this.busy = true; await ui.fade(true, 300);
    this.placePlayer(tx, ty, dir); this.snapCamera(); this.refresh(); this.updateArea(true);
    await ui.fade(false, 300); this.busy = false; saveGame();
    const ev = C.onEnter(S.room); if (ev) this.run(ev);
  }
  checkTriggers(tx: number, ty: number) {
    const now = new Set<string>();
    for (const tr of C.triggers()) if (inRect(tx, ty, tr)) { now.add(tr.id); if (!this.lastTrig.has(tr.id)) this.run(tr.id); }
    this.lastTrig = now;
  }
  async run(id: string) {
    const fn = C.scripts[id]; if (!fn || (this.busy && id !== 'intro')) return;
    this.busy = true; this.player.anims.stop(); this.player.setFrame(DIRROW[this.dir] * 4); ui.prompt(null);
    try { await fn(C.ctx); } catch (e) { console.error('script error', id, e); }
    ui.closeDialogue(); this.busy = false; this.refresh(); this.lastTrig = new Set(C.triggers().filter(tr => inRect(this.tileAtPlayer().x, this.tileAtPlayer().y, tr)).map(t => t.id));
  }

  // ---------------------------------------------------------------- area, lights, camera
  updateArea(force = false) {
    let id = '', name = '';
    if (S.room) { id = S.room; name = ROOMS[S.room].name; }
    else { const t = this.tileAtPlayer(); const a = AREAS.find(a => inRect(t.x, t.y, a.r)); id = a ? a.id : 'island'; name = a ? a.name : 'Hòn đảo'; }
    if (id !== this.areaId || force) {
      const prev = this.areaId; this.areaId = id; this.areaName = name; if (prev && !force && !S.room) ui.toast(name);
    }
    const ar = S.areas[id] || 'remembered';
    this.satTarget = ar === 'forgotten' ? -0.34 : ar === 'remembered' ? -0.06 : 0.08;
    // music + ambience
    const th: Record<string, Theme> = { postoffice: 'hub', cafe: 'hub', pier: 'hub', beach: 'hub', island: 'hub', station: 'station', cottage: 'station', garden: 'garden', library: 'library', woods: 'woods', bluehouse: 'woods', lighthouse: 'lighthouse' };
    let theme = th[id] || 'hub'; if (theme === 'hub' && isNight() && !S.room) theme = 'night'; if (this.flashMem > 0) theme = 'memory';
    if (C.musicOverride()) theme = C.musicOverride() as Theme;
    audio.setTheme(theme);
    const raining = C.raining();
    audio.setAmb(S.room ? 0.15 : ['pier', 'beach'].includes(id) ? 1 : 0.55, raining ? (S.room ? 0.35 : 1) : 0, id === 'woods' ? 0.9 : id === 'lighthouse' ? 0.7 : 0.15);
  }
  updateLights(dt: number) {
    const n = this.night(); const raining = C.raining(); const cam = this.cameras.main;
    // ambient color
    let col: [number, number, number];
    if (S.room) { const nightIn = (S.time / 60 >= 19.5 || S.time / 60 < 5) ? 1 : 0; col = nightIn ? [196, 178, 190] : [246, 236, 224]; if (S.room === 'library' && !C.buildingLit('library')) col = [92, 92, 128]; if (S.room === 'bluehouse') col = [150, 160, 200]; }
    else {
      const h = S.time / 60; const day: [number, number, number] = [252, 248, 240], gold: [number, number, number] = [255, 208, 168], dusk: [number, number, number] = [184, 150, 196], nite: [number, number, number] = [66, 78, 138], dawn: [number, number, number] = [206, 184, 214];
      const L = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t))) as [number, number, number];
      if (h >= 6.5 && h < 16) col = day; else if (h >= 16 && h < 18) col = L(day, gold, (h - 16) / 2); else if (h >= 18 && h < 19) col = L(gold, dusk, h - 18); else if (h >= 19 && h < 20.5) col = L(dusk, nite, (h - 19) / 1.5);
      else if (h >= 20.5 || h < 4.5) col = nite; else if (h < 5.5) col = L(nite, dawn, h - 4.5); else col = L(dawn, day, h - 5.5);
      if (this.areaId === 'woods' && n > 0.5) col = col.map(v => v * 0.78) as any;
      if (raining) col = col.map((v, i) => v * [0.8, 0.84, 0.92][i]) as any;
    }
    if (this.sepia > 0) col = col.map((v, i) => v * (1 - this.sepia * 0.25) + [60, 40, 10][i] * this.sepia * 0.3) as any;
    this.ambient.setFillStyle(Phaser.Display.Color.GetColor(col[0] | 0, col[1] | 0, col[2] | 0));
    this.ambient.setSize(480 / 1, 270 / 1);
    const nightLike = S.room ? ((S.time / 60 >= 19.5 || S.time / 60 < 5) ? 0.8 : 0.25) : n;
    for (const L of this.lightsLayer) L.img.setAlpha(Math.max(0, L.cond() * (L.base + Math.sin(this.animT * 7 + L.ph) * L.flick)));
    for (const o of this.litOverlays) o.img.setAlpha(o.cond() ? n * 0.85 : 0);
    for (const e of this.ents) if (e.light) { const dayIn = S.room ? (S.time / 60 >= 7 && S.time / 60 < 17.5 ? (raining ? 0.35 : 1) : 0) : 0; const on = e.light.cond === 'always' ? Math.max(0.35, nightLike) : e.light.cond === 'night' ? nightLike : e.light.cond === 'day' ? dayIn : 0; e.light.img.setAlpha(on * (e.light.base + Math.sin(this.animT * 6 + e.spr.x) * e.light.flick)); }
    this.lantern.setPosition(this.player.x, this.player.y - 10).setAlpha(S.items.includes('lantern') && !S.room ? n * (0.55 + Math.sin(this.animT * 9) * 0.03) : 0);
    // lighthouse beam
    const beamOn = C.beamOn() ? n : 0; this.beam.rotation = this.animT * 0.5; this.beam.setAlpha(beamOn * (0.35 + 0.35 * Math.max(0, Math.cos(this.animT * 0.5 + 1)))); this.beamGlow.setAlpha(beamOn * (0.8 + Math.sin(this.animT * 2) * 0.1));
    // weather
    if (raining && !S.room) { if (!this.rain.emitting) this.rain.start(); } else if (this.rain.emitting) this.rain.stop();
    const fogA = (this.areaId === 'woods' ? 0.36 : this.areaId === 'lighthouse' ? 0.3 : 0.12) * (S.room ? 0 : 1) + (raining ? 0.12 : 0);
    this.fog.setAlpha(this.fog.alpha + (fogA - this.fog.alpha) * Math.min(1, dt * 1.5));
    this.fog.tilePositionX = this.cameras.main.scrollX * 0.9 + this.animT * 7; this.fog.tilePositionY = this.cameras.main.scrollY * 0.9 + this.animT * 2;
    // saturation
    this.satCur += (this.satTarget - this.satCur) * Math.min(1, dt * 1.2);
    if (this.cm) { this.cm.reset(); this.cm.saturate(this.satCur); if (this.sepia > 0) this.cm.sepia(true); }
    // ambient life
    const wind = Math.sin(this.animT * 0.4) * 0.6 + 0.6; const view = cam.worldView;
    for (const t of this.tufts) { const im = t.img; if (im.x < view.x - 20 || im.x > view.right + 20 || im.y < view.y - 10 || im.y > view.bottom + 20) continue; im.setAngle(Math.sin(this.animT * 2.2 + t.ph) * 5 * wind + wind * 3); }
    for (const pd of this.puddles) pd.setVisible(raining && !S.room);
    for (const sm of this.smokes) { const on = !S.room && sm.cond() && !raining; if (on && !sm.em.emitting) sm.em.start(); else if (!on && sm.em.emitting) sm.em.stop(); }
    const outdoorsDay = !S.room && n < 0.5 && !raining;
    if (outdoorsDay && !this.leaves.emitting) this.leaves.start(); else if (!outdoorsDay && this.leaves.emitting) this.leaves.stop();
    this.leaves.setTexture(this.areaId === 'garden' ? 'petal' : 'leaf');
    const motesOn = !!S.room && S.room !== 'bluehouse' || (this.areaId === 'woods' && n < 0.5);
    if (motesOn && !this.motes.emitting) this.motes.start(); else if (!motesOn && this.motes.emitting) this.motes.stop();
    this.clouds.setAlpha(!S.room && n < 0.6 ? 0.22 * (1 - n) * (raining ? 0.3 : 1) : 0); this.clouds.tilePositionX = cam.scrollX - this.animT * 6; this.clouds.tilePositionY = cam.scrollY - this.animT * 2.5;
    this.grain.tilePositionX = (this.animT * 977) % 128; this.grain.tilePositionY = (this.animT * 613) % 128;
    for (const wr of this.winRain) { if (raining && !wr.emitting) wr.start(); else if (!raining && wr.emitting) wr.stop(); }
    // fireflies
    const ffOn = !S.room && n > 0.6 && C.firefliesAt(this.areaId);
    for (const f of this.fireflies) {
      if (!ffOn) { f.img.setAlpha(Math.max(0, f.img.alpha - dt)); continue; }
      if (f.x === 0 || Math.abs(f.x - cam.midPoint.x) > 260 || Math.abs(f.y - cam.midPoint.y) > 160) { f.x = cam.midPoint.x + (Math.random() - 0.5) * 480; f.y = cam.midPoint.y + (Math.random() - 0.5) * 270; }
      const tgt = C.fireflyBias(this.player.x, this.player.y);
      f.vx += (Math.random() - 0.5) * 30 * dt + (tgt ? (tgt.x - f.x) * 0.02 * dt : 0); f.vy += (Math.random() - 0.5) * 30 * dt + (tgt ? (tgt.y - f.y) * 0.02 * dt : 0);
      f.vx *= 0.98; f.vy *= 0.98; f.x += f.vx * dt; f.y += f.vy * dt; f.ph += dt * 2;
      f.img.setPosition(f.x, f.y).setAlpha(Math.max(0, Math.sin(f.ph) * 0.9));
    }
  }
  snapCamera() { const c = this.camTarget(); this.camC = c; this.cameras.main.centerOn(Math.round(c.x), Math.round(c.y)); }
  camTarget() {
    const vw = 480 / this.zoom, vh = 270 / this.zoom; let x = this.camOverride ? this.camOverride.x : this.player.x, y = this.camOverride ? this.camOverride.y : this.player.y - 8;
    let bx = 0, by = 0, bw = 104 * TS, bh = MH * TS;
    if (S.room) { const r = ROOMS[S.room]; bx = r.x * TS; by = r.y * TS; bw = r.w * TS; bh = r.h * TS; }
    x = bw <= vw ? bx + bw / 2 : Math.max(bx + vw / 2, Math.min(bx + bw - vw / 2, x));
    y = bh <= vh ? by + bh / 2 : Math.max(by + vh / 2, Math.min(by + bh - vh / 2, y));
    return { x, y };
  }
  updateCamera(dt: number) {
    const t = this.camTarget(); const k = 1 - Math.pow(0.002, dt);
    this.camC.x += (t.x - this.camC.x) * k; this.camC.y += (t.y - this.camC.y) * k;
    this.cameras.main.centerOn(Math.round(this.camC.x), Math.round(this.camC.y));
  }
  updateWoods(dt: number) {
    this.chimeT -= dt; if (this.chimeT > 0) return; this.chimeT = 2.4;
    const tgt = C.chimeTarget(this.player.x / TS, this.player.y / TS); if (!tgt) return;
    const dx = tgt.x - this.player.x / TS, dy = tgt.y - this.player.y / TS; const d = Math.hypot(dx, dy);
    audio.sfxPlay('chime', { pan: Math.max(-1, Math.min(1, dx / 6)), vol: Math.max(0.25, Math.min(1, 6 / (d + 1))) });
  }

  // ---------------------------------------------------------------- helpers for scripts
  ghost(who: string, x: number, y: number, dir: Dir = 'down') { this.makeAnims(who); const g = this.add.sprite(x * TS, y * TS, 'ch_' + who, DIRROW[dir] * 4).setOrigin(0.5, (FH - 1) / FH).setDepth(y * TS).setAlpha(0).setTint(0xffe2b8).setBlendMode(Phaser.BlendModes.SCREEN); this.tweens.add({ targets: g, alpha: 0.85, duration: 900 }); this.tweens.add({ targets: g, y: g.y - 2, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); this.ghosts.push(g); return g; }
  clearGhosts() { for (const g of this.ghosts) this.tweens.add({ targets: g, alpha: 0, duration: 800, onComplete: () => g.destroy() }); this.ghosts = []; }
  npcSprite(id: string) { return this.npcs[id]; }
  pan(x: number | null, y?: number) { this.camOverride = x === null ? null : { x: x * TS, y: y! * TS }; }
  setupTouch() {
    if (!('ontouchstart' in window) && !navigator.maxTouchPoints) return;
    const root = document.getElementById('ui')!; if (document.getElementById('touch')) return;
    const t = document.createElement('div'); t.id = 'touch'; t.innerHTML = `<div class="pad"><i></i></div><div class="tb" data-b="e" style="bottom:calc(var(--u)*34)">E</div><div class="tb" data-b="run" style="bottom:calc(var(--u)*6);right:calc(var(--u)*40)">≫</div><div class="tb" data-b="j" style="top:calc(var(--u)*40);bottom:auto">J</div>`;
    root.appendChild(t);
    const pad = t.querySelector('.pad') as HTMLElement, knob = pad.querySelector('i') as HTMLElement;
    const mv = (e: PointerEvent) => { const r = pad.getBoundingClientRect(); let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } this.touch.x = Math.abs(dx) > 0.25 ? dx : 0; this.touch.y = Math.abs(dy) > 0.25 ? dy : 0; this.touch.act = !!(this.touch.x || this.touch.y); knob.style.transform = `translate(${dx * 60}%, ${dy * 60}%)`; };
    pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); mv(e); audio.resume(); }); pad.addEventListener('pointermove', e => { if (e.buttons) mv(e); });
    const up = () => { this.touch.act = false; this.touch.x = this.touch.y = 0; knob.style.transform = ''; }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    t.querySelectorAll('.tb').forEach(b => b.addEventListener('pointerdown', (e) => { e.preventDefault(); audio.resume(); const k = (b as HTMLElement).dataset.b; if (k === 'run') { this.touch.run = !this.touch.run; (b as HTMLElement).style.background = this.touch.run ? 'rgba(215,184,116,.4)' : ''; return; } window.dispatchEvent(new KeyboardEvent('keydown', { key: k === 'e' ? 'e' : 'j' })); }));
  }
  newGameReset() { setState(newState()); }
  woodsInfo() { return WOODS; }
}
