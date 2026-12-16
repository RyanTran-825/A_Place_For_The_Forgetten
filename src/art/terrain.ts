import { hash2, hex, RGB } from './pix';
import { MW, MH, TS, T, World, fbm, ROOMS } from '../world/layout';

const C = (h: string) => hex(h);
const P = {
  sand: [C('#d9c49b'), C('#c9b085'), C('#e8d8b3'), C('#bfa57a')],
  grass: [C('#6b8a58'), C('#78955f'), C('#5d7b4d'), C('#8aa66b'), C('#526e45')],
  meadow: [C('#7f9d65'), C('#8dab6f'), C('#718f5a')],
  woods: [C('#3b5745'), C('#34503f'), C('#2c4536'), C('#46644f')],
  path: [C('#b39c77'), C('#a58e6a'), C('#c2ab86'), C('#8f7a5b')],
  stone: [C('#a39e90'), C('#969184'), C('#aea999'), C('#7a766c'), C('#8b877b')],
  plank: [C('#8a6a4c'), C('#7b5d42'), C('#946f4f'), C('#4a3829')],
  rock: [C('#8c9485'), C('#7e8678'), C('#99a191'), C('#6b7267'), C('#7d8a6a')],
  soil: [C('#6c503b'), C('#5c4331'), C('#7a5c45')],
  rail: [C('#7c766d'), C('#6c665e'), C('#8a847a'), C('#5a4535'), C('#c3c4c8'), C('#4c4a4a')],
  floor: [C('#8c6948'), C('#7d5c3f'), C('#977352'), C('#55402e')],
  tile: [C('#dcd2bb'), C('#c3b79d'), C('#b0a489')],
  carpet: [C('#6b3a47'), C('#5d313d'), C('#8a5a48'), C('#c49b5a')],
  void: C('#0d0b12'),
};
const FLOWERS = [C('#f3efe4'), C('#efc4cf'), C('#f2d77a'), C('#b8c8ef'), C('#e8a07a')];

function pick<A>(arr: A[], h: number) { return arr[Math.min(arr.length - 1, Math.floor(h * arr.length))]; }
const CRISP = new Set<number>([T.STONE, T.PLANK, T.RAIL, T.SOIL, T.FLOOR, T.TILEF, T.WALL, T.VOID, T.CARPET]);

export function wallpaper(roomId: string): [RGB, RGB, RGB] {
  const m: Record<string, [string, string, string]> = {
    postoffice: ['#7b5a4a', '#6c4d3f', '#4b3a33'], cafe: ['#4f6e6e', '#466262', '#3b4a46'], cottage: ['#6d6a52', '#605d47', '#45402f'],
    library: ['#5a4a63', '#4f4058', '#3a3040'], bluehouse: ['#5c7a96', '#536f89', '#3c4f63'], lighthouse: ['#a7a297', '#99948a', '#6f6a62'],
  };
  const v = m[roomId] || m.postoffice; return [hex(v[0]), hex(v[1]), hex(v[2])];
}

export function bakeGround(w: World): { ground: HTMLCanvasElement; foam: HTMLCanvasElement } {
  const PW = MW * TS, PH = MH * TS;
  const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
  const ctx = cv.getContext('2d')!; const img = ctx.createImageData(PW, PH); const d = img.data;
  const fcv = document.createElement('canvas'); fcv.width = PW; fcv.height = PH;
  const fctx = fcv.getContext('2d')!; const fimg = fctx.createImageData(PW, PH); const fd = fimg.data;
  const g = w.g;
  const tileAt = (px: number, py: number) => { const tx = Math.floor(px / TS), ty = Math.floor(py / TS); if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return T.DEEP; return g[ty * MW + tx]; };
  const roomOf = (tx: number, ty: number) => { for (const r of Object.values(ROOMS)) if (tx >= r.x && ty >= r.y && tx < r.x + r.w && ty < r.y + r.h) return r; return null; };
  const isLand = (t: number) => t !== T.DEEP && t !== T.SHALLOW;

  for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
    const o = (py * PW + px) * 4; const tx = (px / TS) | 0, ty = (py / TS) | 0;
    const base = g[ty * MW + tx]; let t = base;
    if (tx < 106 && !CRISP.has(base)) {
      const jx = (fbm(px * 0.06, py * 0.06, 1) - 0.5) * 14, jy = (fbm(px * 0.06, py * 0.06, 2) - 0.5) * 14;
      const t2 = tileAt(px + jx, py + jy); if (!CRISP.has(t2)) t = t2;
    }
    const h = hash2(px, py, 11), h2 = hash2(px >> 1, py >> 1, 12), lo = fbm(px * 0.02, py * 0.02, 4);
    let c: RGB | null = null; let a = 255;
    switch (t) {
      case T.DEEP: c = null; break;
      case T.SHALLOW: {
        c = null; break;
      }
      case T.SAND: c = h < 0.06 ? P.sand[1] : h > 0.95 ? P.sand[2] : lo > 0.6 ? P.sand[2] : lo < 0.35 ? P.sand[3] : P.sand[0]; if (h < 0.004) c = C('#f2ece0'); break;
      case T.GRASS: {
        const v = lo + (h2 - 0.5) * 0.15; c = v > 0.62 ? P.grass[1] : v < 0.38 ? P.grass[2] : P.grass[0];
        const bl = hash2(px, py >> 2, 13); if (bl < 0.06) c = P.grass[4]; else if (bl > 0.97) c = P.grass[3];
        break;
      }
      case T.MEADOW: {
        const v = lo + (h2 - 0.5) * 0.15; c = v > 0.6 ? P.meadow[1] : v < 0.4 ? P.meadow[2] : P.meadow[0];
        const f = hash2(px >> 1, py >> 1, 14); if (f < 0.012) c = pick(FLOWERS, hash2(px >> 1, py >> 1, 15)); else if (hash2(px, py >> 2, 16) < 0.05) c = P.grass[4];
        break;
      }
      case T.WOODS: { const v = lo + (h2 - 0.5) * 0.2; c = v > 0.6 ? P.woods[3] : v < 0.4 ? P.woods[2] : h < 0.5 ? P.woods[0] : P.woods[1]; if (hash2(px, py >> 1, 17) < 0.04) c = C('#5c6e4a'); break; }
      case T.PATH: { c = h < 0.08 ? P.path[1] : h > 0.95 ? P.path[2] : P.path[0]; if (hash2(px >> 1, py >> 1, 18) < 0.025) c = P.path[3]; break; }
      case T.STONE: {
        const row = Math.floor(py / 6), off = (row % 2) * 5, col = Math.floor((px + off) / 10);
        const sx = (px + off) % 10, sy = py % 6;
        if (sx === 0 || sy === 0) c = P.stone[3]; else { const sv = hash2(col, row, 19); c = sv < 0.33 ? P.stone[0] : sv < 0.66 ? P.stone[1] : P.stone[4]; if (sy === 1 && sx < 9) c = P.stone[2]; }
        if (hash2(px, py, 20) < 0.02) c = C('#7f8a6a'); break;
      }
      case T.PLANK: { const sy = py % 5; const pl = Math.floor(py / 5); const sv = hash2(pl, Math.floor((px + pl * 7) / 24), 21); c = sy === 4 ? P.plank[3] : sv < 0.4 ? P.plank[0] : sv < 0.75 ? P.plank[1] : P.plank[2]; if (sy !== 4 && (px + pl * 7) % 24 === 0) c = P.plank[3]; break; }
      case T.ROCK: { const v = lo + (h2 - 0.5) * 0.25; c = v > 0.6 ? P.rock[2] : v < 0.4 ? P.rock[1] : P.rock[0]; if (hash2(px >> 2, py >> 1, 22) < 0.03) c = P.rock[3]; if (hash2(px >> 1, py >> 1, 23) < 0.03) c = P.rock[4]; break; }
      case T.SOIL: { const sy = py % 6; c = sy < 2 ? P.soil[1] : h < 0.1 ? P.soil[2] : P.soil[0]; break; }
      case T.RAIL: {
        const ly = py - 39 * TS; c = h < 0.3 ? P.rail[1] : h > 0.85 ? P.rail[2] : P.rail[0];
        if (px % 10 < 4 && ly > 3 && ly < 29) c = hash2(Math.floor(px / 10), 0, 24) < 0.5 ? P.rail[3] : C('#6a5240');
        if (ly === 8 || ly === 23) c = P.rail[4]; if (ly === 9 || ly === 24) c = P.rail[5];
        break;
      }
      case T.FLOOR: { const sy = py % 5; const pl = Math.floor(py / 5); const sv = hash2(pl, Math.floor((px + pl * 11) / 32), 25); c = sy === 4 ? P.floor[3] : sv < 0.4 ? P.floor[0] : sv < 0.75 ? P.floor[1] : P.floor[2]; break; }
      case T.TILEF: { const ch = (Math.floor(px / 8) + Math.floor(py / 8)) % 2; c = ch ? P.tile[0] : P.tile[1]; if (px % 8 === 0 || py % 8 === 0) c = P.tile[2]; break; }
      case T.CARPET: { c = P.carpet[0]; if ((px + py) % 8 === 0) c = P.carpet[1]; if (h < 0.03) c = P.carpet[1]; break; }
      case T.VOID: c = P.void; break;
      case T.WALL: {
        const r = roomOf(tx, ty); const wp = wallpaper(r ? r.id : 'postoffice');
        if (r && ty < r.y + 2 && tx > r.x && tx < r.x + r.w - 1) {
          const ly = py - r.y * TS; // 0..31
          if (ly < 2) c = wp[2]; else if (ly < 20) c = (px % 8 < 4) ? wp[0] : wp[1]; else if (ly < 22) c = C('#e3d5b6'); else if (ly < 31) c = ((px % 12) === 0) ? wp[2] : C('#6a4c38'); else c = C('#3e2d24');
        } else c = C('#2a2230');
        break;
      }
      default: c = P.grass[0];
    }
    if (c) { d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = a; }
    // foam / shallow tint for water pixels near land
    if (!c && tx < 106) {
      let near = 99;
      for (const r of [3, 6, 10, 16]) {
        if (isLand(tileAt(px + r, py)) || isLand(tileAt(px - r, py)) || isLand(tileAt(px, py + r)) || isLand(tileAt(px, py - r))) { near = r; break; }
      }
      if (near <= 16) {
        const sh = near <= 3 ? 0.55 : near <= 6 ? 0.42 : near <= 10 ? 0.28 : 0.14;
        d[o] = 120; d[o + 1] = 190; d[o + 2] = 182; d[o + 3] = Math.round(sh * 255 * (0.85 + h * 0.15));
        if (near <= 3 || (near <= 6 && hash2(px >> 1, py >> 1, 26) < 0.35)) { fd[o] = 236; fd[o + 1] = 244; fd[o + 2] = 238; fd[o + 3] = 230; }
      }
    }
    // sand wet edge
    if (t === T.SAND && tx < 106) {
      for (const r of [2, 4]) if (!isLand(tileAt(px + r, py)) || !isLand(tileAt(px - r, py)) || !isLand(tileAt(px, py + r)) || !isLand(tileAt(px, py - r))) { d[o] = Math.round(d[o] * 0.86); d[o + 1] = Math.round(d[o + 1] * 0.86); d[o + 2] = Math.round(d[o + 2] * 0.9); break; }
    }
  }
  ctx.putImageData(img, 0, 0); fctx.putImageData(fimg, 0, 0);
  return { ground: cv, foam: fcv };
}

export function waterTile(frame: number): HTMLCanvasElement {
  const S = 64; const cv = document.createElement('canvas'); cv.width = S; cv.height = S; const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(S, S); const d = img.data;
  const base = hex('#2b5a6e'), mid = hex('#336a7d'), lt = hex('#4b8696'), dk = hex('#234b5e');
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = (y * S + x) * 4;
    const wv = Math.sin((x / S) * Math.PI * 4 + (y / S) * Math.PI * 2 + frame) + Math.sin((y / S) * Math.PI * 6 - frame * 0.5);
    let c = base; if (wv > 1.3) c = lt; else if (wv > 0.6) c = mid; else if (wv < -1.4) c = dk;
    if (hash2(x, y, 30 + frame) < 0.01) c = hex('#8fc0c4');
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); return cv;
}
