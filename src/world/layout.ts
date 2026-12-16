// World layout: tile grid, regions, building placements, interiors. Shared by art baking, collision and story.
import { hash2 } from '../art/pix';

export const TS = 16;
export const MW = 160, MH = 80; // tiles (overworld 0..104, interiors 106..160)

export const T = { DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, WOODS: 4, PATH: 5, STONE: 6, PLANK: 7, ROCK: 8, SOIL: 9, FLOOR: 10, TILEF: 11, WALL: 12, VOID: 13, RAIL: 14, CARPET: 15, MEADOW: 16 } as const;

export function vnoise(x: number, y: number, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x: number, y: number, s = 0) { return vnoise(x, y, s) * 0.55 + vnoise(x * 2.1, y * 2.1, s + 7) * 0.3 + vnoise(x * 4.3, y * 4.3, s + 13) * 0.15; }

export interface Rect { x: number; y: number; w: number; h: number }
export interface Room { id: string; name: string; x: number; y: number; w: number; h: number; floor: number; exit: { x: number; y: number; to: { x: number; y: number }; dir: 'down' | 'up' } }

// Interiors (tile coords). Exit door at bottom wall center.
export const ROOMS: Record<string, Room> = {
  postoffice: { id: 'postoffice', name: 'The Old Post Office', x: 108, y: 2, w: 14, h: 10, floor: T.FLOOR, exit: { x: 114, y: 11, to: { x: 50, y: 58 }, dir: 'down' } },
  cafe: { id: 'cafe', name: 'The Quiet Café', x: 125, y: 2, w: 14, h: 10, floor: T.TILEF, exit: { x: 131, y: 11, to: { x: 62, y: 58 }, dir: 'down' } },
  cottage: { id: 'cottage', name: 'Nhà người gác ga', x: 142, y: 2, w: 10, h: 8, floor: T.FLOOR, exit: { x: 146, y: 9, to: { x: 13, y: 50 }, dir: 'down' } },
  library: { id: 'library', name: 'The Empty Library', x: 108, y: 15, w: 16, h: 12, floor: T.CARPET, exit: { x: 115, y: 26, to: { x: 49, y: 31 }, dir: 'down' } },
  bluehouse: { id: 'bluehouse', name: 'Ngôi nhà màu xanh', x: 127, y: 15, w: 12, h: 9, floor: T.FLOOR, exit: { x: 132, y: 23, to: { x: 12, y: 14 }, dir: 'down' } },
  lighthouse: { id: 'lighthouse', name: 'The Last Lighthouse', x: 142, y: 15, w: 10, h: 10, floor: T.TILEF, exit: { x: 146, y: 24, to: { x: 87, y: 16 }, dir: 'down' } },
};

// Building placements (overworld). x,y = top-left tile; w,h tiles (sprite). door = tile in front of building (entering).
export interface Building { id: string; tex: string; x: number; y: number; w: number; h: number; solid: Rect; door?: { x: number; y: number; room?: string } }
export const BUILDINGS: Building[] = [
  { id: 'postoffice', tex: 'b_postoffice', x: 45, y: 49, w: 10, h: 8, solid: { x: 45, y: 52, w: 10, h: 5 }, door: { x: 50, y: 57, room: 'postoffice' } },
  { id: 'cafe', tex: 'b_cafe', x: 58, y: 50, w: 8, h: 7, solid: { x: 58, y: 53, w: 8, h: 4 }, door: { x: 62, y: 57, room: 'cafe' } },
  { id: 'station', tex: 'b_station', x: 17, y: 31, w: 11, h: 7, solid: { x: 17, y: 34, w: 11, h: 4 } },
  { id: 'cottage', tex: 'b_cottage', x: 10, y: 43, w: 6, h: 6, solid: { x: 10, y: 45, w: 6, h: 4 }, door: { x: 13, y: 49, room: 'cottage' } },
  { id: 'flowershop', tex: 'b_flowershop', x: 71, y: 32, w: 7, h: 6, solid: { x: 71, y: 34, w: 7, h: 4 } },
  { id: 'library', tex: 'b_library', x: 43, y: 20, w: 12, h: 10, solid: { x: 43, y: 23, w: 12, h: 7 }, door: { x: 49, y: 30, room: 'library' } },
  { id: 'bluehouse', tex: 'b_bluehouse', x: 9, y: 6, w: 7, h: 7, solid: { x: 9, y: 8, w: 7, h: 5 }, door: { x: 12, y: 13, room: 'bluehouse' } },
  { id: 'lighthouse', tex: 'b_lighthouse', x: 85, y: 4, w: 4, h: 11, solid: { x: 85, y: 11, w: 4, h: 4 }, door: { x: 87, y: 15, room: 'lighthouse' } },
  { id: 'shed', tex: 'b_shed', x: 80, y: 46, w: 3, h: 3, solid: { x: 80, y: 47, w: 3, h: 2 } },
];

export const AREAS: { id: string; name: string; r: Rect }[] = [
  { id: 'pier', name: 'Bến cũ', r: { x: 40, y: 64, w: 24, h: 16 } },
  { id: 'postoffice', name: 'The Old Post Office', r: { x: 38, y: 46, w: 19, h: 18 } },
  { id: 'cafe', name: 'The Quiet Café', r: { x: 57, y: 46, w: 12, h: 18 } },
  { id: 'station', name: 'The Silent Station', r: { x: 2, y: 30, w: 34, h: 24 } },
  { id: 'garden', name: 'The Forgotten Garden', r: { x: 64, y: 30, w: 24, h: 22 } },
  { id: 'library', name: 'The Empty Library', r: { x: 38, y: 16, w: 24, h: 30 } },
  { id: 'woods', name: 'The Whispering Woods', r: { x: 0, y: 0, w: 38, h: 30 } },
  { id: 'lighthouse', name: 'The Last Lighthouse', r: { x: 62, y: 0, w: 42, h: 30 } },
  { id: 'beach', name: 'Bờ cát phía đông', r: { x: 64, y: 52, w: 40, h: 28 } },
];

// ---- woods maze ----
export const WOODS = {
  entrance: { x: 37, y: 27 },
  junctions: [
    { c: { x: 30, y: 23 }, correct: 'W', exits: { N: { x: 30, y: 16 }, W: { x: 24, y: 23 }, S: { x: 30, y: 27 } } },
    { c: { x: 18, y: 22 }, correct: 'N', exits: { N: { x: 18, y: 16 }, W: { x: 11, y: 22 }, S: { x: 18, y: 26 } } },
    { c: { x: 20, y: 11 }, correct: 'W', exits: { W: { x: 15, y: 13 }, E: { x: 27, y: 11 }, N: { x: 20, y: 8 } } },
  ],
  clearing: { x: 29, y: 6 },
};

const blobs = [
  { x: 52, y: 46, rx: 37, ry: 23 }, { x: 21, y: 17, rx: 20, ry: 15 }, { x: 42, y: 18, rx: 14, ry: 10 },
  { x: 76, y: 23, rx: 13, ry: 10 }, { x: 86, y: 11, rx: 9, ry: 7 }, { x: 79, y: 60, rx: 16, ry: 9 }, { x: 22, y: 43, rx: 19, ry: 11 },
];
function islandField(x: number, y: number) {
  let v = -3;
  for (const b of blobs) { const dx = (x - b.x) / b.rx, dy = (y - b.y) / b.ry; v = Math.max(v, 1 - (dx * dx + dy * dy)); }
  return v + (fbm(x * 0.07, y * 0.07, 3) - 0.5) * 0.3 + (vnoise(x * 0.35, y * 0.35, 8) - 0.5) * 0.07;
}

export function inRect(x: number, y: number, r: Rect) { return x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h; }

export interface World { g: Uint8Array; solid: Uint8Array; tree: Uint8Array }

function strokePath(g: Uint8Array, pts: number[][], w: number, t: number, only?: number[]) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 3;
    for (let k = 0; k <= n; k++) {
      const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n;
      for (let dy = -w; dy <= w; dy++) for (let dx = -w; dx <= w; dx++) {
        if (dx * dx + dy * dy > w * w + 0.5) continue; const tx = Math.round(x + dx), ty = Math.round(y + dy);
        if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) continue; const i2 = ty * MW + tx;
        if (only && !only.includes(g[i2])) continue; g[i2] = t;
      }
    }
  }
}

export const PATHS: number[][][] = [
  [[51, 66], [51, 61]], // pier -> plaza
  [[41, 57], [34, 53], [26, 47], [22, 41]], // plaza -> station
  [[26, 47], [15, 50]], // to cottage
  [[56, 51], [55, 44], [50, 38], [49, 31]], // plaza -> library
  [[66, 57], [66, 50], [66, 40], [70, 38], [74, 38]], // cafe -> garden -> flower shop
  [[66, 45], [68, 45]], // garden gate
  [[55, 27], [64, 25], [72, 23], [78, 19], [84, 17], [87, 16]], // library -> lighthouse
  [[49, 31], [42, 30], [38, 27]], // library -> woods entrance
  [[60, 60], [70, 63], [80, 64]], // to beach
];

export function buildWorld(): World {
  const g = new Uint8Array(MW * MH), solid = new Uint8Array(MW * MH), tree = new Uint8Array(MW * MH);
  for (let y = 0; y < MH; y++) for (let x = 0; x < 106; x++) {
    const f = islandField(x, y); const i = y * MW + x;
    if (f < 0) g[i] = T.DEEP; else if (f < 0.13) g[i] = T.SAND; else g[i] = T.GRASS;
    if (g[i] === T.GRASS) {
      const wn = Math.max(0, (fbm(x * 0.15, y * 0.15, 9) - 0.35) * 14), wn2 = Math.max(0, (fbm(x * 0.15, y * 0.15, 19) - 0.35) * 10);
      if (x < 37 + Math.min(wn, 3) && y < 31 + wn2) g[i] = T.WOODS;
      const rx = (x - 86) / 15, ry = (y - 11) / 11; if (rx * rx + ry * ry < 0.8 + (fbm(x * 0.2, y * 0.2, 29) - 0.5) * 0.8) g[i] = T.ROCK;
      if (fbm(x * 0.15, y * 0.15, 21) > 0.62 && g[i] === T.GRASS) g[i] = T.MEADOW;
    }
  }
  for (let y = 66; y < 80; y++) for (let x = 50; x < 53; x++) g[y * MW + x] = T.PLANK; // pier
  for (let y = 51; y < 63; y++) for (let x = 39; x < 67; x++) if (g[y * MW + x] !== T.DEEP) g[y * MW + x] = T.STONE; // plaza
  for (const p of PATHS) strokePath(g, p, 1, T.PATH, [T.GRASS, T.SAND, T.WOODS, T.ROCK, T.MEADOW]);
  // station: platform + rails
  for (let x = 3; x < 37; x++) { g[39 * MW + x] = T.RAIL; g[40 * MW + x] = T.RAIL; }
  for (let x = 16; x < 30; x++) g[38 * MW + x] = T.PLANK;
  // garden
  for (let y = 40; y < 51; y++) for (let x = 68; x < 83; x++) g[y * MW + x] = T.MEADOW;
  for (const r of GARDEN_BEDS) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) g[y * MW + x] = T.SOIL;
  // woods corridors
  const W = WOODS; const wpath: number[][][] = [
    [[38, 27], [W.entrance.x, W.entrance.y], [33, 25], [W.junctions[0].c.x, W.junctions[0].c.y]],
    [[30, 23], [30, 15]], [[30, 23], [23, 23]], [[30, 23], [30, 28]],
    [[23, 23], [18, 22]], [[18, 22], [18, 15]], [[18, 22], [10, 22]], [[18, 22], [18, 27]],
    [[18, 15], [20, 11]], [[20, 11], [14, 13]], [[20, 11], [28, 11]], [[20, 11], [20, 6], [25, 6], [29, 6]],
    [[12, 13], [12, 12]],
  ];
  for (const p of wpath) strokePath(g, p, 1.2, T.PATH, [T.WOODS, T.GRASS, T.MEADOW, T.SAND]);
  for (let y = 3; y < 10; y++) for (let x = 25; x < 34; x++) if ((x - 29) ** 2 / 20 + (y - 6) ** 2 / 9 < 1) g[y * MW + x] = T.MEADOW;
  for (let y = 12; y < 16; y++) for (let x = 7; x < 18; x++) if (g[y * MW + x] === T.WOODS) g[y * MW + x] = T.GRASS;
  // interiors
  for (let y = 0; y < MH; y++) for (let x = 106; x < MW; x++) g[y * MW + x] = T.VOID;
  for (const r of Object.values(ROOMS)) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      const wall = y < r.y + 2 || x === r.x || x === r.x + r.w - 1 || y === r.y + r.h - 1;
      g[y * MW + x] = wall ? T.WALL : r.floor;
    }
    g[r.exit.y * MW + r.exit.x] = r.floor;
  }
  // solidity
  for (let i = 0; i < MW * MH; i++) { const t = g[i]; if (t === T.DEEP || t === T.SHALLOW || t === T.WALL || t === T.VOID) solid[i] = 1; }
  for (let y = 66; y < 79; y++) for (let x = 50; x < 53; x++) solid[y * MW + x] = 0;
  for (const b of BUILDINGS) for (let y = b.solid.y; y < b.solid.y + b.solid.h; y++) for (let x = b.solid.x; x < b.solid.x + b.solid.w; x++) solid[y * MW + x] = 1;
  // trees
  for (let y = 0; y < MH; y++) for (let x = 0; x < 106; x++) {
    const i = y * MW + x; const t = g[i];
    if (t === T.WOODS && hash2(x, y, 5) < 0.62) { tree[i] = 2; solid[i] = 1; }
    else if ((t === T.GRASS || t === T.MEADOW) && hash2(x, y, 6) < 0.035 && !nearStuff(x, y)) { tree[i] = 1; solid[i] = 1; }
    else if (t === T.ROCK && hash2(x, y, 7) < 0.05 && !nearStuff(x, y)) { tree[i] = 3; solid[i] = 1; }
  }
  // woods: ring of trees around corridors closes gaps; ensure border is wall of trees
  for (let y = 0; y < 34; y++) for (let x = 0; x < 40; x++) { const i = y * MW + x; if (g[i] === T.WOODS && !tree[i]) { tree[i] = 2; solid[i] = 1; } }
  // rocky shore around the woods: no way around the maze
  for (let y = 0; y < 34; y++) for (let x = 0; x < 38; x++) { const i = y * MW + x; if (g[i] === T.SAND && !(y > 28 && x > 30)) { solid[i] = 1; tree[i] = hash2(x, y, 31) < 0.55 ? 3 : 4; } }
  return { g, solid, tree };
}

export const GARDEN_BEDS: Rect[] = [{ x: 70, y: 42, w: 4, h: 2 }, { x: 77, y: 42, w: 4, h: 2 }, { x: 72, y: 47, w: 6, h: 2 }];
export const GARDEN = { x: 68, y: 40, w: 15, h: 11, gate: { x: 68, y: 45 } };

const keepClear: Rect[] = [
  { x: 38, y: 46, w: 32, h: 20 }, { x: 14, y: 30, w: 18, h: 12 }, { x: 8, y: 41, w: 10, h: 10 }, { x: 66, y: 30, w: 18, h: 22 },
  { x: 41, y: 18, w: 18, h: 14 }, { x: 82, y: 2, w: 12, h: 18 }, { x: 48, y: 63, w: 8, h: 17 }, { x: 62, y: 36, w: 8, h: 22 }, { x: 36, y: 25, w: 8, h: 8 },
];
function nearStuff(x: number, y: number) { return keepClear.some(r => inRect(x, y, r)); }
