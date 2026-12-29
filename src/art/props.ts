import { Pix, hex, shade, RGB, srand, rnd } from './pix';

export interface Tex { c: HTMLCanvasElement; lit?: HTMLCanvasElement; lights?: { x: number; y: number; r?: number }[] }
const OL = hex('#1b1724');

// ---------------------------------------------------------------- buildings
interface HouseOpt {
  W: number; H: number; roofH: number; roof: string; wall: string; trim?: string; siding?: 'h' | 'brick' | 'stone' | 'none';
  windows: { x: number; y: number; w: number; h: number; arch?: boolean; round?: boolean }[]; door?: { x: number; w: number; h: number; color?: string; arch?: boolean };
  chimney?: { x: number; w: number }; inset?: number; roofStyle?: 'shingle' | 'slate' | 'tile';
}
function house(o: HouseOpt, extra?: (p: Pix, lit: Pix, lights: { x: number; y: number }[]) => void): Tex {
  const p = new Pix(o.W, o.H, OL); const lit = new Pix(o.W, o.H, null); const lights: { x: number; y: number }[] = [];
  const ins = o.inset ?? 5;
  const wall = p.mat(o.wall, { shk: -0.18, hik: 0.06 }); const wallLine = p.mat(shade(hex(o.wall), -0.14), { flat: true });
  const trim = p.mat(o.trim || '#f3ead8', { shk: -0.2 });
  const base = p.mat('#7d7468', { shk: -0.25 });
  // wall
  const wy = o.roofH - 2, wh = o.H - wy - 1;
  p.rect(ins, wy, o.W - ins * 2, wh, wall);
  if (o.siding === 'h' || o.siding === undefined) for (let y = wy + 3; y < o.H - 4; y += 4) p.rect(ins + 1, y, o.W - ins * 2 - 2, 1, wallLine);
  if (o.siding === 'brick' || o.siding === 'stone') {
    const bh = o.siding === 'stone' ? 5 : 4, bw = o.siding === 'stone' ? 10 : 8;
    for (let y = wy + 2, r = 0; y < o.H - 4; y += bh, r++) { p.rect(ins + 1, y, o.W - ins * 2 - 2, 1, wallLine); for (let x = ins + 1 + (r % 2) * (bw / 2); x < o.W - ins - 1; x += bw) p.rect(x, y, 1, bh, wallLine); }
  }
  p.rect(ins, o.H - 4, o.W - ins * 2, 3, base);
  // roof
  const roof = p.mat(o.roof, { shk: -0.25, hik: 0.12 }); const roofLine = p.mat(shade(hex(o.roof), -0.3), { flat: true }); const ridge = p.mat(shade(hex(o.roof), 0.18), { flat: true });
  p.rrect(1, 1, o.W - 2, o.roofH, 2, roof);
  const step = o.roofStyle === 'slate' ? 5 : 4;
  for (let y = 4, r = 0; y < o.roofH; y += step, r++) { p.rect(2, y, o.W - 4, 1, roofLine); for (let x = 3 + (r % 2) * 4; x < o.W - 3; x += 8) p.px(x, y + 1, roofLine), p.px(x, y + 2, roofLine); }
  p.rect(3, 2, o.W - 6, 1, ridge);
  p.rect(1, o.roofH - 1, o.W - 2, 2, p.mat(shade(hex(o.roof), -0.45), { flat: true })); // eave shadow
  if (o.chimney) { const ch = p.mat('#8a6f62', { shk: -0.3, hik: 0.1 }); p.rect(o.chimney.x, 0, o.chimney.w, 10, ch); p.rect(o.chimney.x - 1, 0, o.chimney.w + 2, 2, p.mat('#5e4b44', { flat: true })); }
  // windows
  const glass = p.mat('#34475e', { flat: true }); const glassHi = p.mat('#7d9bb5', { flat: true }); const litG = lit.mat('#ffd98f', { flat: true }); const litG2 = lit.mat('#ffc56b', { flat: true });
  for (const w of o.windows) {
    if (w.round) { p.ell(w.x + w.w / 2, w.y + w.h / 2, w.w / 2 + 1, w.h / 2 + 1, trim); p.ell(w.x + w.w / 2, w.y + w.h / 2, w.w / 2 - 0.5, w.h / 2 - 0.5, glass); lit.ell(w.x + w.w / 2, w.y + w.h / 2, w.w / 2 - 0.5, w.h / 2 - 0.5, litG); }
    else {
      p.rect(w.x - 1, w.y - 1, w.w + 2, w.h + 2, trim);
      if (w.arch) p.ell(w.x + w.w / 2, w.y, w.w / 2 + 1, 3, trim);
      p.rect(w.x, w.y, w.w, w.h, glass); lit.rect(w.x, w.y, w.w, w.h, litG);
      if (w.arch) { p.ell(w.x + w.w / 2, w.y, w.w / 2, 2.2, glass); lit.ell(w.x + w.w / 2, w.y, w.w / 2, 2.2, litG); }
      p.rect(w.x + Math.floor(w.w / 2), w.y, 1, w.h, trim); p.rect(w.x, w.y + Math.floor(w.h / 2), w.w, 1, trim);
      lit.rect(w.x + Math.floor(w.w / 2), w.y, 1, w.h, litG2);
      p.px(w.x + 1, w.y + 1, glassHi); p.rect(w.x - 2, w.y + w.h + 1, w.w + 4, 1, p.mat('#cfc3a8', { flat: true }));
    }
    lights.push({ x: w.x + w.w / 2, y: w.y + w.h / 2 });
  }
  if (o.door) {
    const d = o.door; const dx = d.x - Math.floor(d.w / 2); const dy = o.H - 4 - d.h;
    p.rect(dx - 2, dy - 2, d.w + 4, d.h + 2, trim); if (d.arch) p.ell(dx + d.w / 2, dy, d.w / 2 + 2, 3, trim);
    const door = p.mat(d.color || '#6b4a35', { shk: -0.25, hik: 0.1 }); p.rect(dx, dy, d.w, d.h + 1, door); if (d.arch) p.ell(dx + d.w / 2, dy, d.w / 2, 2, door);
    p.rect(dx + Math.floor(d.w / 2), dy, 1, d.h, p.mat(shade(hex(d.color || '#6b4a35'), -0.3), { flat: true }));
    p.px(dx + d.w - 3, dy + Math.floor(d.h / 2), p.mat('#e7c46a', { flat: true }));
    p.rect(dx - 3, o.H - 4, d.w + 6, 3, p.mat('#a29a8a', { shk: -0.2 }));
  }
  extra?.(p, lit, lights);
  return { c: p.render(), lit: lit.render(), lights };
}

export function buildBuildings(): Record<string, Tex> {
  const B: Record<string, Tex> = {};
  // Post office 160x128
  B.b_postoffice = house({ W: 160, H: 128, roofH: 58, roof: '#8e463b', wall: '#e3d5b7', trim: '#f4ecdb', chimney: { x: 118, w: 10 },
    windows: [{ x: 20, y: 74, w: 14, h: 16 }, { x: 44, y: 74, w: 14, h: 16 }, { x: 110, y: 74, w: 14, h: 16 }, { x: 132, y: 74, w: 14, h: 16 }],
    door: { x: 88, w: 16, h: 26, color: '#3e5f7a', arch: true } }, (p) => {
      // sign with envelope
      const sb = p.mat('#2f3e5c', { shk: -0.3, hik: 0.15 }); p.rrect(66, 62, 44, 12, 2, sb);
      const env = p.mat('#f1e6cc', { flat: true }); p.rect(81, 64, 14, 8, env); const el = p.mat('#9a8a6a', { flat: true }); p.line(81, 64, 88, 69, el); p.line(94, 64, 88, 69, el);
      const gold = p.mat('#e7c46a', { flat: true }); p.px(70, 67, gold); p.px(106, 67, gold);
      // round clock window in roof
      p.ell(80, 30, 9, 9, p.mat('#f4ecdb', { shk: -0.2 })); p.ell(80, 30, 7, 7, p.mat('#efe4c8', { flat: true }));
      const hand = p.mat('#2a2230', { flat: true }); p.line(80, 30, 80, 25, hand); p.line(80, 30, 84, 31, hand);
      // flower boxes
      for (const x of [18, 42, 108, 130]) { p.rect(x, 92, 18, 3, p.mat('#7a5a40', { shk: -0.3 })); for (let i = 0; i < 6; i++) p.px(x + 1 + i * 3, 91, p.mat(['#e48f8f', '#f2d77a', '#f3efe4'][i % 3], { flat: true })); }
    });
  // Café 128x112
  B.b_cafe = house({ W: 128, H: 112, roofH: 46, roof: '#3d6573', wall: '#efe3cb', trim: '#fbf5e8', chimney: { x: 96, w: 8 },
    windows: [{ x: 14, y: 64, w: 30, h: 20 }, { x: 88, y: 64, w: 26, h: 20 }], door: { x: 72, w: 14, h: 24, color: '#7b4e3a' } }, (p) => {
      // striped awning
      const a1 = p.mat('#e9dcc2', { shk: -0.15 }), a2 = p.mat('#3d6573', { shk: -0.25 });
      for (let x = 8; x < 120; x++) { const m = Math.floor((x - 8) / 6) % 2 ? a1 : a2; p.rect(x, 50, 1, 9, m); if ((x - 8) % 6 === 2) p.px(x, 59, m); }
      // cup sign
      const sb = p.mat('#4a3a30', { shk: -0.3 }); p.rrect(56, 36, 30, 12, 2, sb); const cup = p.mat('#f1e6cc', { flat: true }); p.rect(65, 39, 8, 6, cup); p.rect(73, 40, 2, 3, cup);
      const st = p.mat('#c9bba0', { flat: true }); p.px(67, 37, st); p.px(70, 37, st);
    });
  // Station 176x112
  B.b_station = house({ W: 176, H: 112, roofH: 52, roof: '#525a6c', wall: '#c9b694', trim: '#efe5cf', roofStyle: 'slate', siding: 'h',
    windows: [{ x: 18, y: 70, w: 18, h: 16 }, { x: 138, y: 70, w: 18, h: 16 }], door: { x: 100, w: 22, h: 28, color: '#4c3a2e' } }, (p) => {
      // ticket window
      p.rect(52, 70, 26, 18, p.mat('#efe5cf', { shk: -0.2 })); p.rect(54, 72, 22, 12, p.mat('#2d3444', { flat: true })); p.rect(54, 84, 22, 3, p.mat('#7a5a40', { flat: true }));
      // big clock
      p.ell(88, 26, 13, 13, p.mat('#efe5cf', { shk: -0.2 })); p.ell(88, 26, 10.5, 10.5, p.mat('#f8f1dd', { flat: true }));
      const hand = p.mat('#2a2230', { flat: true }); p.line(88, 26, 88, 18, hand); p.line(88, 26, 83, 29, hand);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.px(88 + Math.cos(a) * 9, 26 + Math.sin(a) * 9, hand); }
      // name board
      p.rrect(128, 58, 38, 8, 1, p.mat('#2f3e5c', { shk: -0.3 }));
      for (let i = 0; i < 7; i++) p.rect(132 + i * 5, 61, 3, 2, p.mat('#e8dcc0', { flat: true }));
    });
  // Cottage 96x96
  B.b_cottage = house({ W: 96, H: 96, roofH: 42, roof: '#5b6e58', wall: '#d6c49f', trim: '#efe5cf', chimney: { x: 70, w: 8 },
    windows: [{ x: 16, y: 58, w: 14, h: 14 }, { x: 68, y: 58, w: 14, h: 14 }], door: { x: 56, w: 14, h: 22, color: '#5d4636' } });
  // Flower shop 112x96 open front
  B.b_flowershop = house({ W: 112, H: 96, roofH: 40, roof: '#b0643f', wall: '#ead8bd', trim: '#fbf2e2', windows: [{ x: 12, y: 54, w: 16, h: 16 }] }, (p) => {
    const a1 = p.mat('#f6e9e2', { shk: -0.15 }), a2 = p.mat('#d77f86', { shk: -0.25 });
    for (let x = 34; x < 106; x++) { const m = Math.floor((x - 34) / 6) % 2 ? a1 : a2; p.rect(x, 44, 1, 8, m); }
    p.rect(38, 54, 64, 34, p.mat('#3b2d2a', { flat: true })); // dark open interior
    const shelf = p.mat('#8a6a4c', { shk: -0.3 }); p.rect(38, 66, 64, 3, shelf); p.rect(38, 78, 64, 3, shelf);
    srand(7); const fc = ['#e48f8f', '#f2d77a', '#f3efe4', '#a9b8ea', '#e8a07a', '#c58fd1'];
    for (let i = 0; i < 26; i++) p.px(40 + rnd() * 60, 58 + Math.floor(rnd() * 2) * 12 + rnd() * 6, p.mat(fc[Math.floor(rnd() * fc.length)], { flat: true }));
    p.rect(34, 84, 72, 8, p.mat('#9c7b58', { shk: -0.3, hik: 0.1 })); // counter
  });
  // Library 192x160
  B.b_library = house({ W: 192, H: 160, roofH: 64, roof: '#5c4560', wall: '#b8b0a2', trim: '#e9e2d2', siding: 'stone', roofStyle: 'slate', chimney: { x: 30, w: 10 },
    windows: [{ x: 18, y: 88, w: 14, h: 30, arch: true }, { x: 48, y: 88, w: 14, h: 30, arch: true }, { x: 130, y: 88, w: 14, h: 30, arch: true }, { x: 160, y: 88, w: 14, h: 30, arch: true }, { x: 90, y: 26, w: 12, h: 12, round: true }],
    door: { x: 104, w: 22, h: 32, color: '#4a3446', arch: true } }, (p) => {
      // columns
      const col = p.mat('#ddd5c4', { shk: -0.22, hik: 0.1 }); for (const x of [78, 128]) p.rect(x, 74, 6, 80, col);
      p.rect(72, 68, 64, 6, p.mat('#cfc6b4', { shk: -0.3 }));
      p.rect(70, 152, 68, 5, p.mat('#a59d8f', { shk: -0.3 }));
    });
  // Blue house 112x112
  B.b_bluehouse = house({ W: 112, H: 112, roofH: 48, roof: '#3e4a5e', wall: '#6f93b3', trim: '#e9eef2', chimney: { x: 80, w: 8 },
    windows: [{ x: 16, y: 66, w: 14, h: 14 }, { x: 80, y: 66, w: 14, h: 14 }, { x: 50, y: 18, w: 10, h: 10, round: true }], door: { x: 56, w: 14, h: 22, color: '#e9eef2' } }, (p) => {
      srand(3); const v = p.mat('#4f6e45', { shk: -0.2 }); const v2 = p.mat('#6b8a58', { flat: true });
      for (let i = 0; i < 70; i++) { const x = rnd() < 0.5 ? 6 + rnd() * 10 : 96 + rnd() * 10; const y = 50 + rnd() * 50; p.px(x, y, rnd() < 0.6 ? v : v2); }
      for (let i = 0; i < 30; i++) p.px(8 + rnd() * 96, 48 + rnd() * 4, v);
    });
  // Lighthouse 64x176
  {
    const W = 64, H = 176; const p = new Pix(W, H, OL); const lit = new Pix(W, H, null);
    const white = p.mat('#ece6d8', { shk: -0.2, hik: 0.08 }), red = p.mat('#a8453c', { shk: -0.25, hik: 0.1 });
    for (let y = 40; y < H - 4; y++) { const t = (y - 40) / (H - 44); const hw = 11 + t * 9; const band = Math.floor((y - 40) / 22) % 2; p.rect(Math.round(32 - hw), y, Math.round(hw * 2), 1, band ? red : white); }
    p.rect(10, H - 6, 44, 5, p.mat('#7d7468', { shk: -0.3 }));
    const dark = p.mat('#2b2330', { flat: true }); p.rect(20, 22, 24, 4, dark); // gallery
    const glass = p.mat('#3a4a5e', { flat: true }); p.rect(22, 8, 20, 14, glass); lit.rect(22, 8, 20, 14, lit.mat('#fff0b8', { flat: true }));
    for (const x of [22, 28, 35, 41]) p.rect(x, 8, 1, 14, dark);
    p.tri(18, 9, 46, 9, 32, -1, red); p.rect(31, 0, 2, 2, dark);
    p.rect(16, 25, 32, 2, p.mat('#5e5560', { flat: true })); for (let x = 16; x < 48; x += 3) p.rect(x, 26, 1, 5, dark);
    p.rect(16, 31, 32, 1, dark);
    p.rect(35, H - 34, 10, 28, p.mat('#4a3a30', { shk: -0.3 })); p.ell(40, H - 34, 5, 3, p.mat('#4a3a30', { flat: true }));
    for (const y of [60, 100]) { p.rect(29, y, 6, 8, glass); lit.rect(29, y, 6, 8, lit.mat('#ffd98f', { flat: true })); }
    B.b_lighthouse = { c: p.render(), lit: lit.render(), lights: [{ x: 32, y: 15 }, { x: 32, y: 64 }, { x: 32, y: 104 }] };
  }
  B.b_shed = house({ W: 48, H: 48, roofH: 22, roof: '#6b5446', wall: '#9a7a58', inset: 3, windows: [], door: { x: 24, w: 10, h: 14, color: '#5b4231' } });
  return B;
}

// ---------------------------------------------------------------- props
export function buildProps(): Record<string, Tex> {
  const R: Record<string, Tex> = {};
  const mk = (name: string, w: number, h: number, f: (p: Pix) => void, outline: RGB | null = OL) => { const p = new Pix(w, h, outline); f(p); R[name] = { c: p.render() }; };
  // trees
  // trees: three-tone canopies (shadow, body, light from the upper left), lavender-tinted underside
  const roundTree = (name: string, dark: string, mid: string, light: string, s: number) => mk(name, 38, 46, p => {
    srand(s); const trunk = p.mat('#5e4536', { shk: -0.3, hik: 0.1 });
    p.rect(16, 30, 6, 13, trunk); p.px(15, 42, trunk); p.px(22, 42, trunk); p.px(14, 43, trunk); p.px(23, 43, trunk);
    const d = p.mat(dark, { flat: true }), m = p.mat(mid, { flat: true }), l = p.mat(light, { flat: true }), u = p.mat(shade(hex(dark), -0.25), { flat: true });
    const blobs: [number, number, number, number][] = [[19, 19, 15, 13], [10, 24, 8, 7], [28, 24, 8, 7], [19, 10, 11, 8], [12, 14, 7, 6], [27, 14, 7, 6]];
    for (const [x, y, rx, ry] of blobs) p.ell(x, y + 1, rx, ry, d);
    for (const [x, y, rx, ry] of blobs) p.ell(x - 1, y - 1, rx - 1.6, ry - 1.8, m);
    for (const [x, y, rx, ry] of blobs) p.ell(x - 2.5, y - 3, rx * 0.45, ry * 0.4, l);
    for (let i = 0; i < 26; i++) { const x = 6 + rnd() * 26, y = 6 + rnd() * 22; const t = p.get(x | 0, y | 0); if (t === m) p.px(x, y, rnd() < 0.5 ? d : l); }
    for (let x = 6; x < 33; x++) { for (let y = 34; y > 20; y--) if (p.get(x, y) === d) { p.px(x, y, u); break; } }
  });
  roundTree('tree_a', '#3f5a4f', '#557463', '#7c9a7c', 1); roundTree('tree_b', '#485e48', '#607a5a', '#8ea47c', 2); roundTree('tree_c', '#5a5848', '#76704f', '#a8a06c', 3);
  const pine = (name: string, dark: string, mid: string, light: string, s: number) => mk(name, 30, 50, p => {
    srand(s); const trunk = p.mat('#47362e', { shk: -0.3 }); p.rect(13, 40, 4, 9, trunk);
    const d = p.mat(dark, { flat: true }), m = p.mat(mid, { flat: true }), l = p.mat(light, { flat: true });
    const tiers: [number, number, number][] = [[2, 22, 11], [10, 32, 13], [18, 42, 14]];
    for (const [t, b, w] of tiers) p.tri(15, t, 15 - w, b, 15 + w, b, d);
    for (const [t, b, w] of tiers) p.tri(14, t + 2, 15 - w + 2, b - 2, 14 + w * 0.35, b - 2, m);
    for (const [t, b, w] of tiers) p.tri(13, t + 5, 15 - w * 0.55, b - 4, 12, b - 4, l);
    for (let i = 0; i < 12; i++) { const x = 6 + rnd() * 18, y = 8 + rnd() * 30; if (p.get(x | 0, y | 0) === m) p.px(x, y, d); }
  });
  pine('pine_a', '#223a3a', '#2f4d48', '#46685c', 4); pine('pine_b', '#1f3536', '#2a4744', '#3f5f55', 5); pine('pine_c', '#283f3b', '#36544b', '#507063', 6);
  mk('bush', 18, 14, p => { const d = p.mat('#405a4c', { flat: true }), m = p.mat('#5a7660', { flat: true }), l = p.mat('#7f9a7c', { flat: true }); p.ell(9, 8, 8, 5.5, d); p.ell(5, 9, 4, 4, d); p.ell(8, 7, 6, 4, m); p.ell(6, 5.5, 2.5, 1.6, l); p.px(7, 5, p.mat('#d9a0b4', { flat: true })); p.px(12, 7, p.mat('#f1ede4', { flat: true })); p.px(10, 9, p.mat('#c9b6e8', { flat: true })); });
  mk('rock', 18, 13, p => { const r = p.mat('#8c8f88', { shk: -0.3, hik: 0.2 }); p.ell(9, 7, 8, 5.5, r); p.px(5, 4, p.mat('#7d8a6a', { flat: true })); });
  mk('rock_big', 28, 20, p => { const r = p.mat('#7e837d', { shk: -0.32, hik: 0.2 }); p.ell(14, 11, 13, 8.5, r); p.ell(9, 8, 6, 5, r); p.line(12, 6, 16, 12, p.mat('#62665f', { flat: true })); });
  mk('lamp', 12, 34, p => {
    const iron = p.mat('#2f2b36', { shk: -0.2, hik: 0.2 }); p.rect(5, 10, 2, 22, iron); p.rect(3, 31, 6, 2, iron);
    p.rect(2, 3, 8, 8, iron); p.rect(3, 4, 6, 6, p.mat('#ffe3a3', { flat: true, noOutline: false })); p.tri(1, 3, 11, 3, 6, -1, iron);
  });
  mk('bench', 28, 16, p => { const w = p.mat('#8a6448', { shk: -0.3, hik: 0.1 }), ir = p.mat('#2f2b36', { flat: true }); p.rect(1, 1, 26, 4, w); p.rect(1, 7, 26, 4, w); p.rect(3, 11, 2, 4, ir); p.rect(23, 11, 2, 4, ir); });
  mk('mailbox', 14, 24, p => { const r = p.mat('#b23c34', { shk: -0.3, hik: 0.15 }); p.rect(6, 14, 2, 9, p.mat('#2f2b36', { flat: true })); p.rrect(1, 1, 12, 14, 4, r); p.rect(3, 5, 8, 2, p.mat('#3a1c1c', { flat: true })); p.px(10, 10, p.mat('#e7c46a', { flat: true })); });
  mk('well', 28, 30, p => { const s = p.mat('#8f8a80', { shk: -0.3, hik: 0.15 }); p.ell(14, 21, 12, 7, s); p.ell(14, 19, 8, 4, p.mat('#1d2a33', { flat: true })); const w = p.mat('#6a4c39', { shk: -0.3 }); p.rect(3, 4, 2, 16, w); p.rect(23, 4, 2, 16, w); p.rect(1, 2, 26, 3, p.mat('#8e463b', { shk: -0.3 })); p.rect(13, 5, 2, 8, p.mat('#a59d8f', { flat: true })); });
  mk('fence_h', 16, 12, p => { const w = p.mat('#a98a64', { shk: -0.3, hik: 0.1 }); p.rect(0, 3, 16, 2, w); p.rect(0, 7, 16, 2, w); p.rect(2, 1, 2, 10, w); p.rect(12, 1, 2, 10, w); }, null);
  mk('fence_v', 6, 18, p => { const w = p.mat('#a98a64', { shk: -0.3, hik: 0.1 }); p.rect(2, 0, 2, 18, w); p.rect(1, 2, 4, 2, w); p.rect(1, 12, 4, 2, w); }, null);
  mk('gate_closed', 16, 16, p => { const w = p.mat('#8a6a4c', { shk: -0.3 }); p.rect(1, 2, 14, 2, w); p.rect(1, 9, 14, 2, w); for (const x of [1, 5, 9, 13]) p.rect(x, 1, 2, 14, w); p.px(7, 7, p.mat('#e7c46a', { flat: true })); });
  mk('iron_gate', 36, 28, p => { const ir = p.mat('#2f2b36', { shk: -0.1, hik: 0.25 }); p.rect(1, 3, 34, 2, ir); p.rect(1, 24, 34, 2, ir); for (let x = 2; x < 35; x += 4) { p.rect(x, 1, 2, 26, ir); p.px(x, 0, ir); } p.rect(16, 12, 4, 4, p.mat('#9a7a3a', { flat: true })); });
  mk('signpost', 16, 22, p => { const w = p.mat('#8a6a4c', { shk: -0.3 }); p.rect(7, 6, 2, 15, w); p.rect(1, 2, 14, 6, p.mat('#b39568', { shk: -0.3 })); p.rect(3, 4, 10, 1, p.mat('#5d4636', { flat: true })); });
  mk('boat', 26, 44, p => { const h = p.mat('#7a5a42', { shk: -0.3, hik: 0.15 }); p.ell(13, 22, 11, 20, h); p.ell(13, 22, 8, 17, p.mat('#5a4231', { flat: true })); p.rect(5, 18, 16, 3, h); p.rect(5, 30, 16, 3, h); p.rect(3, 7, 2, 1, p.mat('#cfc6b4', { flat: true })); });
  mk('train', 116, 46, p => {
    const g = p.mat('#2f4a3c', { shk: -0.3, hik: 0.12 }), rust = p.mat('#8a4f34', { flat: true }), dk = p.mat('#1f2328', { shk: -0.2 });
    p.rect(2, 10, 50, 26, g); p.rect(2, 4, 18, 8, g); p.rect(26, 2, 6, 9, dk); p.rect(6, 14, 10, 8, p.mat('#ffe3a3', { flat: true }));
    p.rect(58, 8, 56, 28, p.mat('#5a3c3a', { shk: -0.3, hik: 0.12 })); for (let x = 62; x < 110; x += 12) p.rect(x, 13, 8, 8, p.mat('#34475e', { flat: true }));
    for (const x of [8, 22, 38, 66, 100]) p.ell(x + 4, 39, 5, 5, dk);
    p.rect(52, 26, 6, 3, dk); for (let i = 0; i < 12; i++) p.px(4 + (i * 37) % 48, 12 + (i * 13) % 20, rust);
  });
  mk('crate', 14, 14, p => { const w = p.mat('#9a7650', { shk: -0.3, hik: 0.1 }); p.rect(1, 1, 12, 12, w); p.line(1, 1, 12, 12, p.mat('#6a4c39', { flat: true })); p.rect(1, 6, 12, 1, p.mat('#6a4c39', { flat: true })); });
  mk('barrel', 12, 15, p => { const w = p.mat('#8a6448', { shk: -0.3, hik: 0.12 }); p.rrect(1, 1, 10, 13, 3, w); const ir = p.mat('#3a3440', { flat: true }); p.rect(1, 4, 10, 1, ir); p.rect(1, 10, 10, 1, ir); });
  mk('cafe_table', 30, 22, p => { const t = p.mat('#efe3cb', { shk: -0.2 }); p.ell(15, 8, 9, 5, t); p.rect(14, 12, 2, 8, p.mat('#2f2b36', { flat: true })); const ch = p.mat('#3d6573', { shk: -0.3 }); p.rect(1, 10, 6, 8, ch); p.rect(23, 10, 6, 8, ch); p.rect(12, 5, 4, 3, p.mat('#fbf5e8', { flat: true })); });
  mk('bucket', 12, 14, p => { const m = p.mat('#9aa3a8', { shk: -0.3, hik: 0.2 }); p.rect(2, 7, 8, 6, m); const fc = ['#e48f8f', '#f2d77a', '#a9b8ea']; for (let i = 0; i < 6; i++) p.px(2 + (i * 3) % 8, 2 + (i % 3) * 2, p.mat(fc[i % 3], { shk: -0.2 })); p.rect(5, 4, 1, 3, p.mat('#5d7d4c', { flat: true })); });
  // flowerbed plants
  const plant = (name: string, petal: string | null, wilted: boolean) => mk(name, 12, 14, p => {
    const stem = p.mat(wilted ? '#7a6f55' : '#4f7a42', { flat: true }); p.rect(5, 6, 1, 7, stem); p.px(4, 9, stem); p.px(7, 8, stem); p.rect(6, 8, 1, 1, stem);
    if (wilted) { p.px(4, 6, stem); p.px(3, 7, stem); p.px(6, 5, p.mat('#8a7a60', { flat: true })); }
    else if (petal) { const pt = p.mat(petal, { shk: -0.25, hik: 0.2 }); p.ell(5.5, 4, 3.2, 3, pt); p.px(5, 4, p.mat('#f2d77a', { flat: true })); }
  }, wilted ? null : OL);
  plant('wilt', null, true); plant('fl_blue', '#8fb0e8', false); plant('fl_white', '#f4f1e8', false); plant('fl_yellow', '#f2cc5a', false); plant('fl_red', '#d65a52', false); plant('fl_pink', '#eba5b8', false);
  // interior
  mk('counter', 66, 26, p => { const w = p.mat('#7a5640', { shk: -0.3, hik: 0.1 }); p.rect(1, 6, 64, 18, w); p.rect(0, 2, 66, 6, p.mat('#a07a58', { shk: -0.2, hik: 0.15 })); for (let x = 8; x < 60; x += 14) p.rect(x, 11, 10, 10, p.mat('#6a4a36', { flat: true })); });
  mk('mailshelf', 52, 34, p => { const w = p.mat('#6e5038', { shk: -0.3, hik: 0.1 }); p.rect(1, 1, 50, 32, w); const hole = p.mat('#2e2320', { flat: true }); const lt = p.mat('#efe3c8', { flat: true }); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { p.rect(4 + x * 8, 4 + y * 7, 6, 5, hole); if ((x * 7 + y * 3) % 4 === 0) p.rect(5 + x * 8, 6 + y * 7, 4, 3, lt); } });
  mk('bookshelf', 34, 36, p => { const w = p.mat('#5c4030', { shk: -0.3, hik: 0.1 }); p.rect(1, 1, 32, 34, w); const cols = ['#8e463b', '#3d6573', '#c9944a', '#5c4560', '#6b8250', '#e3d5b7']; srand(11); for (let s = 0; s < 4; s++) { p.rect(3, 4 + s * 8, 28, 7, p.mat('#2e2320', { flat: true })); for (let x = 3; x < 31; x += 2 + Math.floor(rnd() * 2)) { const h = 4 + Math.floor(rnd() * 3); p.rect(x, 11 + s * 8 - h, 2, h, p.mat(cols[Math.floor(rnd() * cols.length)], { flat: true })); } } });
  mk('bookshelf_empty', 34, 36, p => { const w = p.mat('#5c4030', { shk: -0.3, hik: 0.1 }); p.rect(1, 1, 32, 34, w); for (let s = 0; s < 4; s++) p.rect(3, 4 + s * 8, 28, 7, p.mat('#2e2320', { flat: true })); p.rect(5, 9, 2, 6, p.mat('#e3d5b7', { flat: true })); p.rect(25, 25, 3, 2, p.mat('#8e463b', { flat: true })); });
  mk('bed', 26, 38, p => { const w = p.mat('#6a4c39', { shk: -0.3 }); p.rect(1, 1, 24, 36, w); p.rect(3, 4, 20, 30, p.mat('#e9e2d2', { shk: -0.15 })); p.rect(3, 15, 20, 19, p.mat('#6f8fae', { shk: -0.25, hik: 0.1 })); p.rect(5, 5, 16, 7, p.mat('#f8f3e8', { shk: -0.12 })); });
  mk('table', 36, 24, p => { const w = p.mat('#8c6a4a', { shk: -0.3, hik: 0.12 }); p.rect(1, 2, 34, 14, w); p.rect(3, 16, 3, 7, w); p.rect(30, 16, 3, 7, w); });
  mk('table_cloth', 36, 24, p => { const w = p.mat('#8c6a4a', { shk: -0.3 }); p.rect(1, 2, 34, 14, p.mat('#eae2d0', { shk: -0.15 })); for (let x = 1; x < 35; x += 4) p.rect(x, 15, 2, 2, p.mat('#c2453d', { flat: true })); p.rect(3, 17, 3, 6, w); p.rect(30, 17, 3, 6, w); });
  mk('chair', 12, 18, p => { const w = p.mat('#7a5640', { shk: -0.3, hik: 0.1 }); p.rect(1, 1, 10, 8, w); p.rect(1, 9, 10, 3, p.mat('#9a7650', { shk: -0.2 })); p.rect(1, 12, 2, 5, w); p.rect(9, 12, 2, 5, w); });
  mk('radio', 18, 14, p => { const c = p.mat('#7a4a36', { shk: -0.3, hik: 0.15 }); p.rrect(1, 2, 16, 11, 2, c); p.rect(3, 4, 7, 7, p.mat('#d8c9a8', { flat: true })); for (let y = 5; y < 11; y += 2) p.rect(3, y, 7, 1, p.mat('#a8977a', { flat: true })); p.ell(13.5, 6.5, 2, 2, p.mat('#e7c46a', { flat: true })); p.line(12, 2, 16, -2, p.mat('#2f2b36', { flat: true })); });
  mk('stove', 20, 28, p => { const ir = p.mat('#3a3440', { shk: -0.2, hik: 0.2 }); p.rect(2, 8, 16, 18, ir); p.rect(8, 0, 4, 9, ir); p.rect(5, 15, 10, 7, p.mat('#ff9a4a', { flat: true })); p.rect(6, 16, 8, 5, p.mat('#ffd36b', { flat: true })); });
  mk('rug', 58, 34, p => { const r = p.mat('#8e463b', { flat: true }); p.rrect(0, 0, 58, 34, 4, r); p.rrect(3, 3, 52, 28, 3, p.mat('#c9944a', { flat: true })); p.rrect(5, 5, 48, 24, 2, p.mat('#6b3a47', { flat: true })); p.ell(29, 17, 10, 6, p.mat('#c9944a', { flat: true })); }, null);
  mk('window_in', 30, 22, p => { const f = p.mat('#e9e2d2', { shk: -0.2 }); p.rect(1, 1, 28, 20, f); p.rect(3, 3, 24, 16, p.mat('#7ea3b5', { flat: true })); p.rect(14, 3, 2, 16, f); p.rect(3, 10, 24, 1, f); p.px(5, 5, p.mat('#cfe3ea', { flat: true })); });
  mk('plant', 14, 22, p => { p.rect(4, 14, 6, 7, p.mat('#a0573f', { shk: -0.3 })); const l = p.mat('#5e7f4e', { shk: -0.3, hik: 0.15 }); p.ell(7, 8, 6, 6, l); p.ell(3, 10, 3, 3, l); p.ell(11, 10, 3, 3, l); });
  mk('lectern', 20, 26, p => { const w = p.mat('#6a4a36', { shk: -0.3, hik: 0.1 }); p.rect(7, 10, 6, 14, w); p.rect(4, 23, 12, 2, w); p.tri(1, 10, 19, 10, 10, 2, w); p.rect(3, 4, 14, 5, p.mat('#efe3c8', { flat: true })); p.rect(10, 4, 1, 5, p.mat('#b8a882', { flat: true })); });
  mk('desk', 40, 26, p => { const w = p.mat('#6e5038', { shk: -0.3, hik: 0.12 }); p.rect(1, 3, 38, 14, w); p.rect(2, 17, 4, 8, w); p.rect(34, 17, 4, 8, w); p.rect(8, 5, 10, 6, p.mat('#efe3c8', { flat: true })); p.rect(26, 1, 4, 5, p.mat('#e7c46a', { shk: -0.2 })); p.rect(25, 0, 6, 2, p.mat('#ffe9b3', { flat: true })); });
  mk('coffee', 18, 20, p => { const m = p.mat('#9aa3a8', { shk: -0.3, hik: 0.25 }); p.rect(2, 2, 14, 16, m); p.rect(4, 4, 10, 5, p.mat('#3a3440', { flat: true })); p.rect(6, 12, 6, 4, p.mat('#f1e6cc', { flat: true })); p.px(12, 5, p.mat('#ff9a4a', { flat: true })); });
  mk('lens', 36, 40, p => { const b = p.mat('#b48a3c', { shk: -0.3, hik: 0.25 }); p.rect(6, 30, 24, 8, b); const g = p.mat('#fff0b8', { shk: -0.2, hik: 0.2 }); p.ell(18, 17, 13, 15, g); for (let y = 5; y < 30; y += 4) p.rect(7, y, 22, 1, p.mat('#e2c46a', { flat: true })); });
  mk('painting', 20, 16, p => { const f = p.mat('#a07a3a', { shk: -0.3 }); p.rect(1, 1, 18, 14, f); p.rect(3, 3, 14, 10, p.mat('#7ea3b5', { flat: true })); p.rect(3, 9, 14, 4, p.mat('#5e7f4e', { flat: true })); p.rect(12, 4, 2, 6, p.mat('#ece6d8', { flat: true })); });
  mk('fireplace', 36, 30, p => { const s = p.mat('#8f8a80', { shk: -0.3, hik: 0.15 }); p.rect(1, 1, 34, 28, s); p.rect(8, 10, 20, 18, p.mat('#1d1a20', { flat: true })); p.rect(12, 20, 12, 6, p.mat('#ff9a4a', { flat: true })); p.rect(14, 22, 8, 3, p.mat('#ffd36b', { flat: true })); p.rect(0, 0, 36, 4, p.mat('#6e5038', { shk: -0.3 })); });
  mk('cupboard', 30, 34, p => { const w = p.mat('#7a5a40', { shk: -0.3, hik: 0.1 }); p.rect(1, 1, 28, 32, w); p.rect(3, 3, 11, 12, p.mat('#8fb2c0', { flat: true })); p.rect(16, 3, 11, 12, p.mat('#8fb2c0', { flat: true })); p.px(13, 22, p.mat('#e7c46a', { flat: true })); p.px(16, 22, p.mat('#e7c46a', { flat: true })); });
  mk('jar', 10, 14, p => { p.rrect(1, 3, 8, 10, 2, p.mat('#cfe3ea', { shk: -0.2, alpha: 0.85 })); p.rect(2, 1, 6, 2, p.mat('#8a6448', { flat: true })); });
  mk('drawing', 20, 16, p => { p.rect(1, 1, 18, 14, p.mat('#f6f0e2', { shk: -0.1 })); p.tri(4, 8, 16, 8, 10, 3, p.mat('#c2453d', { flat: true })); p.rect(5, 8, 10, 6, p.mat('#6f93b3', { flat: true })); }, OL);
  mk('generator', 26, 24, p => { const m = p.mat('#6b7267', { shk: -0.3, hik: 0.2 }); p.rect(1, 6, 24, 16, m); p.rect(4, 9, 8, 6, p.mat('#2a2230', { flat: true })); p.ell(18, 14, 4, 4, p.mat('#b48a3c', { flat: true })); p.rect(10, 1, 3, 6, m); });
  mk('ticketbox', 14, 18, p => { const m = p.mat('#5a5f6e', { shk: -0.3, hik: 0.15 }); p.rect(1, 1, 12, 16, m); p.rect(3, 3, 8, 3, p.mat('#2a2230', { flat: true })); p.rect(3, 9, 8, 2, p.mat('#e7c46a', { flat: true })); });
  mk('shelf_small', 30, 20, p => { const w = p.mat('#6e5038', { shk: -0.3 }); p.rect(1, 1, 28, 18, w); p.rect(3, 3, 24, 6, p.mat('#2e2320', { flat: true })); p.rect(3, 11, 24, 6, p.mat('#2e2320', { flat: true })); p.rect(5, 5, 4, 4, p.mat('#cfe3ea', { flat: true })); p.rect(12, 4, 5, 5, p.mat('#a0573f', { flat: true })); p.rect(20, 13, 6, 4, p.mat('#e3d5b7', { flat: true })); });
  // ---- ambient life
  const tuft = (name: string, n: number, h: number, col: string, tip: string, flower?: string) => mk(name, 12, 14, p => {
    const c = p.mat(col, { flat: true }), t = p.mat(tip, { flat: true });
    for (let i = 0; i < n; i++) { const x = 2 + (i * 7) % 8, top = 13 - h + ((i * 5) % 4); const lean = i % 3 - 1; p.line(x, 13, x + lean, top, c); p.px(x + lean, top, t); }
    if (flower) { const f = p.mat(flower, { flat: true }); p.px(4, 13 - h + 1, f); p.px(8, 13 - h + 3, f); }
  }, null);
  tuft('tuft_a', 5, 8, '#435e4c', '#94ae88'); tuft('tuft_b', 6, 10, '#4b6448', '#a3b88c'); tuft('tuft_c', 4, 7, '#3f5a4e', '#8fa894', '#c9b6e8'); tuft('tuft_d', 5, 9, '#51623f', '#b8ae78', '#ecd27e');
  tuft('reed', 6, 12, '#5d6b58', '#9a9a7a');
  mk('planter', 26, 16, p => { p.rect(1, 7, 24, 8, p.mat('#7a5a40', { shk: -0.3, hik: 0.12 })); p.rect(1, 7, 24, 2, p.mat('#8c6a4a', { flat: true })); const l = p.mat('#557463', { shk: -0.3, hik: 0.2 }); p.ell(6, 6, 5, 4, l); p.ell(13, 5, 6, 4.5, l); p.ell(20, 6, 5, 4, l); for (const [x, y, c] of [[5, 4, '#e6c0cf'], [12, 3, '#f1ede4'], [15, 5, '#c9b6e8'], [20, 4, '#ecd27e'], [9, 6, '#e6c0cf']] as const) p.px(x, y, p.mat(c, { flat: true })); });
  mk('flowers', 14, 8, p => { const st = p.mat('#4f6c55', { flat: true }); const cs = ['#f1ede4', '#e6c0cf', '#c9b6e8', '#ecd27e']; for (let i = 0; i < 6; i++) { const x = 1 + i * 2.2, y = 2 + (i * 3) % 4; p.line(x, 7, x, y + 1, st); p.px(x, y, p.mat(cs[i % 4], { flat: true })); } }, null);
  mk('pebbles', 12, 6, p => { const r = p.mat('#8a8a8c', { shk: -0.3, hik: 0.2 }); p.ell(3, 3, 2, 1.5, r); p.ell(8, 4, 2.5, 1.6, r); p.px(10, 1, r); }, null);
  mk('puddle', 22, 8, p => { p.ell(11, 4, 10, 3.2, p.mat('#6f8fa8', { flat: true, alpha: 0.55 })); p.ell(9, 3.4, 5, 1.2, p.mat('#b8cfe0', { flat: true, alpha: 0.55 })); }, null);
  mk('treeshadow', 34, 10, p => { p.ell(17, 5, 16, 4.5, p.mat('#1c1830', { flat: true, alpha: 0.28 })); }, null);
  mk('leaf', 3, 2, p => { p.rect(0, 0, 3, 1, p.mat('#a69a62', { flat: true })); p.px(1, 1, p.mat('#7e7a4c', { flat: true })); }, null);
  mk('petal', 2, 2, p => { p.rect(0, 0, 2, 2, p.mat('#e6c0cf', { flat: true })); }, null);
  mk('puff', 8, 8, p => { p.ell(4, 4, 3.6, 3.6, p.mat('#d9dbe4', { flat: true, alpha: 0.7 })); p.ell(3, 3, 1.6, 1.6, p.mat('#f2f2f6', { flat: true, alpha: 0.7 })); }, null);
  mk('mote', 1, 1, p => { p.px(0, 0, p.mat('#fff4d6', { flat: true })); }, null);
  // ---- interior storytelling props
  mk('wallclock', 14, 16, p => { const w = p.mat('#6b4a35', { shk: -0.3, hik: 0.15 }); p.ell(7, 7, 6, 6, w); p.ell(7, 7, 4.4, 4.4, p.mat('#efe6d0', { flat: true })); const h = p.mat('#2a2230', { flat: true }); p.line(7, 7, 7, 4, h); p.line(7, 7, 9, 8, h); p.rect(6, 12, 2, 3, w); p.px(7, 15, p.mat('#d9b45c', { flat: true })); });
  mk('letters', 16, 10, p => { const a = p.mat('#efe6d0', { shk: -0.18 }), b = p.mat('#e2d3b2', { shk: -0.18 }); p.rect(1, 5, 12, 4, a); p.rect(3, 3, 12, 3, b); p.rect(2, 1, 11, 3, a); p.px(11, 2, p.mat('#b23c34', { flat: true })); p.rect(4, 7, 6, 1, p.mat('#9a8a6a', { flat: true })); });
  mk('photoframe', 12, 12, p => { const f = p.mat('#8c6a4a', { shk: -0.3, hik: 0.15 }); p.rect(1, 1, 10, 10, f); p.rect(3, 3, 6, 6, p.mat('#c9b79a', { flat: true })); p.rect(4, 5, 1, 3, p.mat('#5a4a40', { flat: true })); p.rect(7, 5, 1, 3, p.mat('#5a4a40', { flat: true })); p.px(5, 7, p.mat('#b23c34', { flat: true })); });
  mk('noticeboard', 30, 22, p => { p.rect(1, 1, 28, 18, p.mat('#7a5a40', { shk: -0.3 })); p.rect(3, 3, 24, 14, p.mat('#b8996e', { flat: true })); const pa = p.mat('#efe6d0', { shk: -0.15 }); p.rect(5, 5, 7, 8, pa); p.rect(14, 4, 6, 6, p.mat('#e6d9a8', { shk: -0.15 })); p.rect(20, 8, 6, 7, pa); for (const [x, y] of [[8, 5], [17, 4], [23, 8]]) p.px(x, y, p.mat('#c2453d', { flat: true })); p.rect(4, 19, 2, 3, p.mat('#5a4030', { flat: true })); p.rect(24, 19, 2, 3, p.mat('#5a4030', { flat: true })); });
  // Dino: con khủng long vải của Wren, chữ ký của tác giả giấu trong ngôi nhà màu xanh
  mk('dino_toy', 18, 17, p => {
    const g = p.mat('#6f9474', { shk: -0.3, hik: 0.16 }), d = p.mat('#557463', { shk: -0.3 }), cream = p.mat('#e6dcc4', { flat: true }), am = p.mat('#c9944a', { flat: true });
    const eye = p.mat('#1b1724', { flat: true }), red = p.mat('#a8453c', { flat: true });
    p.tri(1, 9, 6, 11, 5, 14, d); p.ell(8.5, 11.5, 4, 4, g); p.rect(6, 14, 2, 2, d); p.rect(10, 14, 2, 2, d); p.rect(9, 11, 3, 3, cream);
    p.ell(11, 5, 4.5, 3.6, g); p.rect(13, 5, 3, 3, g); p.px(5, 4, am); p.px(6, 2, am); p.px(8, 1, am); p.px(4, 8, am);
    p.px(13, 4, eye); p.rect(7, 8, 6, 1, red); p.px(6, 9, red); p.px(6, 10, red);
  });
  mk('ladder', 14, 40, p => { const w = p.mat('#8a6a4c', { shk: -0.3, hik: 0.12 }); p.rect(1, 0, 2, 40, w); p.rect(11, 0, 2, 40, w); for (let y = 4; y < 40; y += 6) p.rect(3, y, 8, 2, w); });
  mk('hangplant', 14, 20, p => { p.line(7, 0, 7, 6, p.mat('#5a4a40', { flat: true })); p.rect(4, 6, 7, 5, p.mat('#a0573f', { shk: -0.3 })); const l = p.mat('#557463', { flat: true }), l2 = p.mat('#7c9a7c', { flat: true }); for (const [x, y] of [[3, 11], [5, 14], [9, 12], [11, 16], [4, 17], [7, 19]]) { p.line(7, 10, x, y, l); p.px(x, y, l2); } });
  mk('teacup', 8, 6, p => { const c = p.mat('#f1ede4', { shk: -0.2 }); p.rect(1, 1, 5, 4, c); p.px(6, 2, c); p.rect(2, 1, 3, 1, p.mat('#b5793c', { flat: true })); });
  mk('candle', 6, 10, p => { p.rect(1, 4, 4, 6, p.mat('#efe6d0', { shk: -0.2 })); p.rect(2, 1, 2, 3, p.mat('#ffd36b', { flat: true })); p.px(2, 0, p.mat('#ff9a4a', { flat: true })); });
  mk('books_pile', 16, 10, p => { const cs = ['#64394a', '#305d74', '#c09a5c', '#557463']; cs.forEach((c, i) => p.rect(1 + (i % 2), 8 - i * 2, 13 - i, 2, p.mat(c, { shk: -0.3 }))); });
  mk('umbrella', 8, 18, p => { const c = p.mat('#3a3550', { shk: -0.3, hik: 0.15 }); p.tri(4, 1, 1, 12, 7, 12, c); p.rect(3, 12, 2, 5, p.mat('#5a4030', { flat: true })); });
  mk('coatrack', 12, 30, p => { const w = p.mat('#5a4030', { shk: -0.2 }); p.rect(5, 3, 2, 25, w); p.rect(2, 27, 8, 2, w); p.line(1, 5, 6, 3, w); p.line(11, 5, 6, 3, w); p.rect(7, 6, 4, 9, p.mat('#7d8a78', { shk: -0.3 })); });
  mk('stamp_rack', 18, 10, p => { p.rect(1, 6, 16, 3, p.mat('#6b4a35', { shk: -0.3 })); for (const x of [3, 8, 13]) { p.rect(x, 2, 2, 4, p.mat('#3a3440', { flat: true })); p.rect(x - 1, 1, 4, 1, p.mat('#8c6a4a', { flat: true })); } });
  mk('globe_lamp', 10, 22, p => { p.rect(4, 8, 2, 12, p.mat('#3a3440', { flat: true })); p.rect(2, 20, 6, 2, p.mat('#3a3440', { flat: true })); p.ell(5, 5, 4, 4, p.mat('#ffe3a3', { flat: true })); });
  mk('cups', 30, 10, p => { const c = p.mat('#f4efe4', { shk: -0.2 }); for (const x of [2, 12, 22]) { p.rect(x, 3, 5, 5, c); p.px(x + 5, 4, c); } p.rect(3, 3, 3, 1, p.mat('#b5793c', { flat: true })); p.rect(13, 3, 3, 1, p.mat('#d9b48a', { flat: true })); p.rect(23, 3, 3, 1, p.mat('#7a4a36', { flat: true })); p.px(24, 2, p.mat('#ffffff', { flat: true })); });
  return R;
}
