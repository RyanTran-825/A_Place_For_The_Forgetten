import Phaser from 'phaser';
import { buildCharSheet, CHARS, FW, FH } from '../art/characters';
import { buildBuildings, buildProps } from '../art/props';
import { bakeGround, waterTile } from '../art/terrain';
import { glowCanvas, hex, Pix } from '../art/pix';
import { buildWorld, World } from '../world/layout';

export let WORLD: World;
export const LIT: Record<string, { lights: { x: number; y: number }[] }> = {};

function setProgress(p: number, label?: string) {
  const b = document.querySelector('#loading .bar i') as HTMLElement | null; if (b) b.style.width = Math.round(p * 100) + '%';
  if (label) { const t = document.querySelector('#loading .s') as HTMLElement | null; if (t) t.textContent = label; }
}
const tick = () => new Promise(r => setTimeout(r, 16));

export class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  async create() {
    const add = (k: string, c: HTMLCanvasElement) => { if (this.textures.exists(k)) this.textures.remove(k); this.textures.addCanvas(k, c); };
    setProgress(0.05, 'Nhặt nhạnh những mảnh đất…'); await tick();
    WORLD = buildWorld(); (window as any).__world = WORLD;
    const { ground, foam } = bakeGround(WORLD); add('ground', ground); add('foam', foam);
    (window as any).__groundCanvas = ground;
    setProgress(0.45, 'Dựng lại những ngôi nhà…'); await tick();
    const B = buildBuildings(); for (const k in B) { add(k, B[k].c); if (B[k].lit) add(k + '_lit', B[k].lit!); LIT[k] = { lights: B[k].lights || [] }; }
    (window as any).__buildings = B;
    setProgress(0.6, 'Đặt lại đồ đạc về chỗ cũ…'); await tick();
    const P = buildProps(); for (const k in P) add(k, P[k].c);
    setProgress(0.72, 'Gọi tên từng người…'); await tick();
    for (const k in CHARS) {
      const sheet = buildCharSheet(CHARS[k]);
      if (this.textures.exists('ch_' + k)) this.textures.remove('ch_' + k);
      this.textures.addSpriteSheet('ch_' + k, sheet as any, { frameWidth: FW, frameHeight: FH });
    }
    for (let i = 0; i < 4; i++) add('water' + i, waterTile(i * Math.PI / 2));
    add('glow_warm', glowCanvas(64, hex('#ffb35c'))); add('glow_soft', glowCanvas(64, hex('#ffd9a0'), 1.6)); add('glow_cool', glowCanvas(64, hex('#9fc4ff')));
    add('glow_ff', glowCanvas(16, hex('#e9ff8a'), 0.7)); add('glow_white', glowCanvas(64, hex('#fff6dc')));
    // misc small textures
    const dot = (k: string, w: number, h: number, col: string, a = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, w, h); add(k, c); };
    dot('rain', 1, 7, '#cfe0ff', 0.55); dot('px', 2, 2, '#ffffff'); dot('ffdot', 2, 2, '#f6ff9e');
    { const c = document.createElement('canvas'); c.width = 16; c.height = 6; const x = c.getContext('2d')!; x.fillStyle = 'rgba(20,16,30,.32)'; x.beginPath(); x.ellipse(8, 3, 7, 2.6, 0, 0, 7); x.fill(); add('shadow', c); }
    { // fog texture
      const S = 256; const c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d')!;
      for (let i = 0; i < 46; i++) { const px = (i * 97) % S, py = (i * 61) % S, r = 30 + (i * 13) % 50; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, 'rgba(220,228,240,.22)'); g.addColorStop(1, 'rgba(220,228,240,0)'); x.fillStyle = g; x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2); } }
      add('fog', c);
    }
    { // lighthouse beam
      const W = 420, H = 140; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!;
      const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(255,240,190,.55)'); g.addColorStop(1, 'rgba(255,240,190,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(0, H / 2 - 3); x.lineTo(W, 0); x.lineTo(W, H); x.lineTo(0, H / 2 + 3); x.fill(); add('beam', c);
    }
    { // light shaft through a window
      const W = 44, H = 90; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!;
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,236,190,.42)'); g.addColorStop(1, 'rgba(255,236,190,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(8, 0); x.lineTo(30, 0); x.lineTo(44, H); x.lineTo(16, H); x.fill(); add('shaft', c);
    }
    { // drifting cloud shadows
      const S = 512; const c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d')!;
      for (let i = 0; i < 9; i++) { const px = (i * 173) % S, py = (i * 311) % S, r = 60 + (i * 37) % 70; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, 'rgba(24,22,48,.9)'); g.addColorStop(0.6, 'rgba(24,22,48,.5)'); g.addColorStop(1, 'rgba(24,22,48,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(px + ox, py + oy, r * 1.6, r, 0, 0, 7); x.fill(); } }
      add('cloudshadow', c);
    }
    { // film grain
      const S = 128; const c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d')!; const im = x.createImageData(S, S);
      for (let i = 0; i < S * S; i++) { const v = Math.random() < 0.5 ? 0 : 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = Math.random() < 0.35 ? 255 : 0; }
      x.putImageData(im, 0, 0); add('grain', c);
    }
    { // sparkle
      const p = new Pix(7, 7, null); const m = p.mat('#fff6d8', { flat: true }); p.px(3, 0, m); p.px(3, 1, m); p.rect(0, 3, 7, 1, m); p.px(3, 5, m); p.px(3, 6, m); p.rect(2, 2, 3, 3, m); add('sparkle', p.render());
    }
    setProgress(1, 'Hòn đảo đang chờ.'); await tick();
    const ld = document.getElementById('loading'); if (ld) { ld.style.opacity = '0'; setTimeout(() => ld.remove(), 900); }
    this.scene.start('title');
  }
}
