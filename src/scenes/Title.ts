import Phaser from 'phaser';
import { ui } from '../ui/ui';
import { audio } from '../systems/audio';
import { loadGame, newState, setState, hasSave } from '../systems/state';

export function drawSeascape(scene: Phaser.Scene, opts: { dawn?: boolean } = {}) {
  const W = 480, H = 270; const dawn = !!opts.dawn;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, 150);
  if (dawn) { g.addColorStop(0, '#2c3a5e'); g.addColorStop(0.6, '#c98a8a'); g.addColorStop(1, '#f2c99a'); }
  else { g.addColorStop(0, '#0b1022'); g.addColorStop(0.7, '#1c2744'); g.addColorStop(1, '#34405e'); }
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (!dawn) for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,250,235,${0.2 + ((i * 37) % 10) / 14})`; x.fillRect((i * 173) % W, (i * 71) % 120, 1, 1); }
  // island silhouette
  x.fillStyle = dawn ? '#3d4660' : '#121a2e'; x.beginPath(); x.moveTo(250, 150); x.quadraticCurveTo(300, 118, 350, 126); x.quadraticCurveTo(380, 108, 410, 112); x.lineTo(430, 104); x.lineTo(470, 150); x.fill();
  for (let i = 0; i < 30; i++) { const tx = 262 + i * 5.5, ty = 140 - Math.sin(i * 0.4) * 10 - 6; x.beginPath(); x.moveTo(tx, ty - 7 - (i % 3) * 2); x.lineTo(tx - 4, ty + 2); x.lineTo(tx + 4, ty + 2); x.fill(); }
  const key = dawn ? 'sky_dawn' : 'sky_night'; if (scene.textures.exists(key)) scene.textures.remove(key); scene.textures.addCanvas(key, c);
  scene.add.image(0, 0, key).setOrigin(0);
  const lh = scene.add.image(428, 106, 'b_lighthouse').setOrigin(0.5, 1).setScale(0.32).setTint(dawn ? 0x9aa0b8 : 0x6a7290);
  const water = scene.add.tileSprite(0, 150, W, 120, 'water0').setOrigin(0).setTint(dawn ? 0xc8b0bc : 0x56638a);
  { const g2 = document.createElement('canvas'); g2.width = 4; g2.height = 120; const gx = g2.getContext('2d')!; const gr = gx.createLinearGradient(0, 0, 0, 120);
    gr.addColorStop(0, dawn ? 'rgba(240,190,170,.35)' : 'rgba(120,135,175,.35)'); gr.addColorStop(0.25, 'rgba(10,14,30,0)'); gr.addColorStop(1, dawn ? 'rgba(20,20,40,.45)' : 'rgba(4,6,16,.7)');
    gx.fillStyle = gr; gx.fillRect(0, 0, 4, 120); const k2 = 'seashade' + (dawn ? 'd' : 'n'); if (scene.textures.exists(k2)) scene.textures.remove(k2); scene.textures.addCanvas(k2, g2); scene.add.image(0, 150, k2).setOrigin(0).setDisplaySize(W, 120); }
  const refl = scene.add.image(428, 190, 'glow_warm').setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(26, 110).setAlpha(dawn ? 0.1 : 0.35);
  const glow = scene.add.image(0, 150, 'glow_soft').setOrigin(0, 0.5).setDisplaySize(W, 50).setBlendMode(Phaser.BlendModes.ADD).setAlpha(dawn ? 0.4 : 0.12);
  const beam = scene.add.image(428, 70, 'beam').setOrigin(0, 0.5).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9, 0.7).setAlpha(dawn ? 0.15 : 0.8);
  const lamp = scene.add.image(428, 72, 'glow_white').setScale(0.25).setBlendMode(Phaser.BlendModes.ADD);
  const fog = scene.add.tileSprite(0, 0, W, H, 'fog').setOrigin(0).setAlpha(dawn ? 0.5 : 0.35);
  let t = 0;
  scene.events.on('update', (_: number, dt: number) => {
    t += dt / 1000; water.tilePositionX = t * 6; water.tilePositionY = Math.sin(t * 0.5) * 3;
    beam.rotation = t * 0.6; beam.setAlpha((dawn ? 0.12 : 0.55) + 0.3 * Math.max(0, Math.cos(t * 0.6)));
    lamp.setAlpha(0.7 + 0.3 * Math.sin(t * 3)); refl.setAlpha((dawn ? 0.1 : 0.3) + 0.15 * Math.max(0, Math.cos(t * 0.6)));
    fog.tilePositionX = t * 8; glow.setAlpha((dawn ? 0.4 : 0.12) + Math.sin(t) * 0.03);
  });
  void lh;
}

export class Title extends Phaser.Scene {
  constructor() { super('title'); }
  async create() {
    drawSeascape(this);
    this.cameras.main.fadeIn(1200, 5, 6, 10);
    ui.showHud(false);
    audio.setTheme('title'); audio.setAmb(0.8, 0, 0.2);
    const can = await hasSave();
    const choice = await ui.title(can);
    audio.resume();
    if (choice === 'continue') { const s = await loadGame(); setState(s || newState()); } else setState(newState());
    this.cameras.main.fadeOut(900, 5, 6, 10);
    this.time.delayedCall(950, () => this.scene.start('world', { fresh: choice === 'new' }));
  }
}
