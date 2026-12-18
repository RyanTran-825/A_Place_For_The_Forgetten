// Pixel-art 9-slice frames and small icons for the DOM UI, drawn at runtime (no image files).
import { Pix, hex } from '../art/pix';

function frame(kind: 'night' | 'paper' | 'wood' | 'slip' | 'key'): string {
  const S = 12; const p = new Pix(S, S, null);
  const set = (x: number, y: number, c: string) => p.px(x, y, p.mat(c, { flat: true }));
  const ring = (i: number, c: string, chamfer: number) => { for (let k = i; k < S - i; k++) { for (const [x, y] of [[k, i], [k, S - 1 - i], [i, k], [S - 1 - i, k]]) { const dx = Math.min(x, S - 1 - x), dy = Math.min(y, S - 1 - y); if (dx + dy >= chamfer + i) set(x, y, c); } } };
  const fill = (from: number, c: string, c2?: string) => { for (let y = from; y < S - from; y++) for (let x = from; x < S - from; x++) { const dx = Math.min(x, S - 1 - x), dy = Math.min(y, S - 1 - y); if (dx + dy >= from + 1) set(x, y, c2 && (x + y) % 5 === 0 ? c2 : c); } };
  if (kind === 'night') { fill(1, '#151a2c'); ring(0, '#0b0d18', 2); ring(1, '#c9a96a', 2); ring(2, '#2a3150', 2); set(1, 1, '#0b0d18'); set(3, 3, '#e8cf8f'); set(S - 4, 3, '#e8cf8f'); set(3, S - 4, '#e8cf8f'); set(S - 4, S - 4, '#e8cf8f'); }
  if (kind === 'paper') { fill(1, '#efe5cf'); ring(0, '#5a4030', 1); ring(1, '#c8b08a', 1); }
  if (kind === 'slip') { fill(1, '#e9dec5'); ring(0, '#2a2230', 1); ring(1, '#fbf5e6', 1); for (let x = 2; x < S - 2; x++) set(x, S - 2, '#c8b08a'); }
  if (kind === 'wood') { fill(1, '#6b4a35'); for (let y = 2; y < S - 2; y += 3) for (let x = 2; x < S - 2; x++) if ((x + y) % 4) set(x, y, '#5e4030'); ring(0, '#241a18', 1); ring(1, '#8c6a4a', 1); }
  if (kind === 'key') { fill(1, '#efe5cf'); ring(0, '#241a18', 1); for (let x = 1; x < S - 1; x++) { set(x, S - 2, '#a8916c'); set(x, S - 3, '#cdb994'); } }
  return p.render().toDataURL();
}

function iconSun(night: boolean): string {
  const p = new Pix(11, 11, hex('#1b1724'));
  if (night) { const m = p.mat('#e8ecf6', { shk: -0.2 }); p.ell(5.5, 5.5, 4.2, 4.2, m); p.ell(7.3, 4.2, 3.4, 3.4, -1 as any); p.px(2, 1, p.mat('#c9b6e8', { flat: true })); }
  else { const s = p.mat('#f2cc5a', { shk: -0.2, hik: 0.2 }); p.ell(5.5, 5.5, 3, 3, s); const r = p.mat('#e8a64a', { flat: true }); for (const [x, y] of [[5, 0], [5, 10], [0, 5], [10, 5], [2, 2], [8, 2], [2, 8], [8, 8]]) p.px(x, y, r); }
  return p.render(3).toDataURL();
}
function postmark(): string {
  const c = document.createElement('canvas'); c.width = 120; c.height = 120; const x = c.getContext('2d')!;
  x.strokeStyle = 'rgba(86,48,63,.55)'; x.lineWidth = 3; x.beginPath(); x.arc(60, 60, 44, 0, 7); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(60, 60, 36, 0, 7); x.stroke();
  for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(108, 34 + i * 12); x.bezierCurveTo(140, 28 + i * 12, 160, 40 + i * 12, 200, 34 + i * 12); x.stroke(); }
  x.fillStyle = 'rgba(86,48,63,.6)'; x.font = 'bold 13px VT323, monospace'; x.textAlign = 'center'; x.fillText('ĐẢO LẶNG', 60, 52); x.fillText('· · ·', 60, 68); x.font = '11px VT323, monospace'; x.fillText('BƯU ĐIỆN', 60, 82);
  return c.toDataURL();
}
function stamp(): string {
  const p = new Pix(22, 26, null); const m = (c: string) => p.mat(c, { flat: true });
  p.rect(0, 0, 22, 26, m('#f7f0de')); for (let i = 0; i < 22; i += 2) { p.px(i, 0, -1 as any); p.px(i, 25, -1 as any); } for (let i = 0; i < 26; i += 2) { p.px(0, i, -1 as any); p.px(21, i, -1 as any); }
  p.rect(2, 2, 18, 22, m('#7ea3b5')); p.rect(2, 16, 18, 8, m('#305d74')); p.rect(9, 6, 4, 12, m('#ece6d8')); p.rect(9, 9, 4, 2, m('#a8453c')); p.rect(9, 13, 4, 2, m('#a8453c')); p.rect(8, 4, 6, 2, m('#3a3440')); p.px(10, 3, m('#ffd98f')); p.px(11, 3, m('#ffd98f'));
  return p.render(3).toDataURL();
}
function seal(): string {
  const p = new Pix(14, 14, hex('#4a1c1c')); p.ell(7, 7, 6, 6, p.mat('#a8343a', { shk: -0.3, hik: 0.2 })); p.ell(7, 7, 3.4, 3.4, p.mat('#8a2a30', { flat: true })); p.px(6, 6, p.mat('#d9686c', { flat: true }));
  return p.render(3).toDataURL();
}

export function installFrames() {
  const r = document.documentElement.style;
  for (const k of ['night', 'paper', 'wood', 'slip', 'key'] as const) r.setProperty(`--f-${k}`, `url(${frame(k)})`);
  r.setProperty('--i-sun', `url(${iconSun(false)})`); r.setProperty('--i-moon', `url(${iconSun(true)})`);
  r.setProperty('--i-postmark', `url(${postmark()})`); r.setProperty('--i-stamp', `url(${stamp()})`); r.setProperty('--i-seal', `url(${seal()})`);
}
