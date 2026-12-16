import { Pix, hex } from './pix';
const OL = hex('#2a2230');
const cache: Record<string, string> = {};
export function icon(name: string): string {
  if (cache[name]) return cache[name];
  const p = new Pix(18, 18, OL); const m = (c: string, o = {}) => p.mat(c, o);
  switch (name) {
    case 'letter': case 'postcard': { const pa = m(name === 'postcard' ? '#efe2c2' : '#f2e9d6', { shk: -0.15 }); p.rect(2, 4, 14, 10, pa); const l = m('#a8977a', { flat: true }); p.line(2, 4, 9, 9, l); p.line(15, 4, 9, 9, l); if (name === 'postcard') p.rect(12, 5, 3, 3, m('#b23c34', { flat: true })); else p.rect(7, 9, 4, 3, m('#b23c34', { flat: true })); break; }
    case 'lantern': p.rect(5, 6, 8, 9, m('#ffd98f', { flat: true })); p.rect(4, 4, 10, 2, m('#3a3440', { flat: true })); p.rect(4, 15, 10, 2, m('#3a3440', { flat: true })); p.rect(8, 1, 2, 3, m('#3a3440', { flat: true })); p.rect(8, 8, 2, 4, m('#ff9a4a', { flat: true })); break;
    case 'tea': p.rect(4, 7, 9, 7, m('#f1e6cc', { shk: -0.2 })); p.rect(13, 8, 2, 4, m('#f1e6cc', { flat: true })); p.rect(5, 7, 7, 2, m('#c68a3a', { flat: true })); p.px(6, 4, m('#d8d0c0', { flat: true })); p.px(9, 3, m('#d8d0c0', { flat: true })); p.rect(2, 14, 14, 2, m('#e3d5b7', { flat: true })); break;
    case 'watch': p.ell(9, 10, 6, 6, m('#d9b45c', { shk: -0.3, hik: 0.2 })); p.ell(9, 10, 4.5, 4.5, m('#f8f1dd', { flat: true })); p.rect(8, 2, 2, 3, m('#d9b45c', { flat: true })); const h = m('#2a2230', { flat: true }); p.line(9, 10, 9, 7, h); p.line(9, 10, 7, 12, h); break;
    case 'key': { const k = m('#d9b45c', { shk: -0.3, hik: 0.2 }); p.ell(5, 9, 3.5, 3.5, k); p.ell(5, 9, 1.4, 1.4, -1 as any); p.rect(8, 8, 8, 2, k); p.rect(13, 10, 2, 3, k); p.rect(10, 10, 2, 2, k); p.clear(4, 8, 2, 2); break; }
    case 'ticket': p.rect(2, 5, 14, 9, m('#e9d9a8', { shk: -0.15 })); p.rect(5, 5, 1, 9, m('#b49a62', { flat: true })); p.rect(8, 7, 6, 1, m('#7a5a40', { flat: true })); p.rect(8, 10, 4, 1, m('#7a5a40', { flat: true })); break;
    case 'fuse': p.rect(4, 6, 10, 6, m('#efe9dc', { shk: -0.2 })); p.rect(2, 7, 2, 4, m('#b0b4b8', { flat: true })); p.rect(14, 7, 2, 4, m('#b0b4b8', { flat: true })); p.rect(7, 8, 4, 2, m('#c2453d', { flat: true })); break;
    case 'crayon_red': case 'crayon_yellow': case 'crayon_blue': { const c = { crayon_red: '#c2453d', crayon_yellow: '#f2cc5a', crayon_blue: '#6f93b3' }[name]!; const cm = m(c, { shk: -0.3, hik: 0.2 }); p.rect(3, 7, 10, 4, cm); p.tri(13, 7, 13, 11, 16, 9, cm); p.rect(6, 7, 4, 4, m('#efe6d2', { flat: true })); break; }
    case 'can': { const c = m('#9aa3a8', { shk: -0.3, hik: 0.25 }); p.rect(4, 7, 8, 8, c); p.line(12, 9, 16, 5, c); p.line(12, 10, 16, 6, c); p.rect(5, 4, 6, 1, m('#6a4c39', { flat: true })); p.rect(5, 4, 1, 3, m('#6a4c39', { flat: true })); p.rect(10, 4, 1, 3, m('#6a4c39', { flat: true })); break; }
    case 'page': p.rect(4, 2, 10, 14, m('#f2e9d6', { shk: -0.15 })); for (let y = 5; y < 14; y += 2) p.rect(6, y, 6, 1, m('#a8977a', { flat: true })); break;
    case 'photo': p.rect(3, 3, 12, 12, m('#f6f0e2', { shk: -0.12 })); p.rect(5, 5, 8, 6, m('#6f93b3', { flat: true })); p.rect(5, 9, 8, 2, m('#5e7f4e', { flat: true })); p.tri(14, 3, 14, 10, 9, 3, -1 as any); p.clear(12, 3, 3, 3); break;
    case 'cassette': p.rect(2, 5, 14, 9, m('#3a3440', { shk: -0.2, hik: 0.25 })); p.rect(4, 6, 10, 3, m('#e9d9a8', { flat: true })); p.ell(6.5, 11, 1.5, 1.5, m('#d8d0c0', { flat: true })); p.ell(11.5, 11, 1.5, 1.5, m('#d8d0c0', { flat: true })); break;
    case 'shell': { const s = m('#f0d2c0', { shk: -0.25, hik: 0.15 }); p.tri(9, 4, 3, 14, 15, 14, s); p.ell(9, 12, 6, 3, s); const l = m('#cf9f8a', { flat: true }); p.line(9, 5, 6, 13, l); p.line(9, 5, 12, 13, l); p.line(9, 5, 9, 14, l); break; }
    case 'bottle': { const g = m('#8fc0b0', { shk: -0.3, hik: 0.3 }); p.rrect(5, 6, 8, 10, 2, g); p.rect(7, 2, 4, 4, g); p.rect(7, 1, 4, 1, m('#8a6448', { flat: true })); p.rect(7, 9, 4, 4, m('#f2e9d6', { flat: true })); break; }
    default: p.ell(9, 9, 5, 5, m('#c9a96a'));
  }
  const url = p.render(3).toDataURL(); cache[name] = url; return url;
}
