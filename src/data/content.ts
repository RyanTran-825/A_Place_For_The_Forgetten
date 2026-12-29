// World content + all interaction scripts.
import { S, f, setF, has, give as giveItem, take as takeItem, saveGame, AreaState, isNight } from '../systems/state';
import { audio } from '../systems/audio';
import { ui } from '../ui/ui';
import { icon } from '../art/icons';
import { ITEMS, MEMORIES, LETTERS, CASSETTES, QUIET, BOOKS, ENDINGS } from './story';
import * as PZ from '../ui/puzzles';
import { WORLD } from '../scenes/Boot';
import { T, MW, WOODS, GARDEN, GARDEN_BEDS, Rect } from '../world/layout';
import type { World } from '../scenes/World';

let W: World;
export function bindScene(s: World) { W = s; }

// ------------------------------------------------------------ helpers
const day = () => S.day;
const hr = () => S.time / 60;
const absMin = () => S.day * 1440 + S.time;
function nearestTile(x: number, y: number, types: number[]): { x: number; y: number } {
  for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const tx = x + dx, ty = y + dy; const i = ty * MW + tx;
    if (types.includes(WORLD.g[i]) && !WORLD.solid[i] && !WORLD.tree[i]) return { x: tx, y: ty };
  }
  return { x, y };
}
let spotCache: Record<string, { x: number; y: number }> | null = null;
function spots() {
  if (spotCache) return spotCache;
  const sand = [T.SAND];
  spotCache = {
    watch: nearestTile(46, 67, sand), shell1: nearestTile(58, 70, sand), shell2: nearestTile(74, 68, sand), shell3: nearestTile(88, 60, sand),
    shell4: nearestTile(28, 56, sand), shell5: nearestTile(8, 36, sand), shell6: nearestTile(94, 20, sand), beachBench: nearestTile(76, 66, sand),
  };
  return spotCache;
}

export interface Decor { key?: string; tex: string; x: number; y: number; solid?: [number, number]; depth?: number; dz?: number; flipX?: boolean; alpha?: number; tint?: number; scale?: number; angle?: number; sparkle?: boolean; light?: { tex?: string; r?: number; ox?: number; oy?: number; cond?: 'night' | 'always' | 'day'; base?: number; flick?: number }; interact?: { id: string; label: string } }

// ------------------------------------------------------------ state predicates
const ch = () => S.chapter;
export function buildingLit(id: string): boolean {
  if (id === 'library') return !!f('library_power');
  if (id === 'bluehouse') return !!f('woods_solved');
  if (id === 'station') return !!f('timetable_done');
  if (id === 'cottage') return !!f('elian_released') || !!f('watch_returned');
  if (id === 'flowershop') return !!f('mira_met');
  if (id === 'shed') return false;
  return true;
}
export function beamOn() { return true; }
export function smokeOn(id: string) { if (id === 'cottage') return !!f('elian_released'); if (id === 'library') return !!f('library_power'); if (id === 'bluehouse') return !!f('woods_solved'); return true; }
export function raining() { const h = hr(); return S.day === 0 || (S.day >= 2 && (S.day * 7) % 5 === 1 && h >= 8 && h < 14) || !!f('rain_now'); }
export function firefliesAt(area: string) { return area === 'woods' ? ch() >= 4 : area === 'garden' ? !!f('garden_bloom_any') : area === 'pier' && !!f('woods_solved'); }
let musicOv: string | null = null;
export function musicOverride() { return musicOv; }

function junctionProgress() { return (f('wj') as number) || 0; }
export function chimeTarget(px: number, py: number): { x: number; y: number } | null {
  if (S.room || ch() < 4 || f('woods_solved') || !isNight() || px > 39 || py > 31) return null;
  const j = junctionProgress();
  if (j < 3) { const J = WOODS.junctions[j]; const e = (J.exits as any)[J.correct]; return e; }
  if (!f('bluehouse_done')) return { x: 12, y: 13 };
  return WOODS.clearing;
}
export function fireflyBias(px: number, py: number) { const t = chimeTarget(px / 16, py / 16); return t ? { x: t.x * 16, y: t.y * 16 } : null; }

// ------------------------------------------------------------ decor
export function decor(): Decor[] {
  const D: Decor[] = []; const sp = spots();
  const lamp = (x: number, y: number) => D.push({ tex: 'lamp', x, y, solid: [6, 4], light: { r: 0.85, oy: -27, base: 0.75 } });
  // plaza
  lamp(42.5, 58.5); lamp(57.5, 59); lamp(46.5, 63.5); lamp(55.5, 63.5); lamp(51.5, 66);
  D.push({ tex: 'mailbox', x: 53.5, y: 58.4, solid: [10, 4], interact: { id: 'mailbox', label: f('mail_waiting') ? 'Hòm thư · có thư mới' : 'Xem hòm thư' } });
  if (f('mail_waiting')) D.push({ tex: 'px', x: 53.5, y: 57.6, sparkle: true });
  D.push({ tex: 'bench', x: 44.5, y: 60.6, solid: [26, 6], interact: { id: 'bench_plaza', label: 'Ngồi nghỉ' } });
  D.push({ tex: 'signpost', x: 48, y: 63.2, solid: [4, 3], interact: { id: 'sign_plaza', label: 'Đọc biển chỉ đường' } });
  D.push({ tex: 'cafe_table', x: 64.2, y: 60.2, solid: [24, 6] }); D.push({ tex: 'plant', x: 59.5, y: 57.6 }); D.push({ tex: 'plant', x: 64.6, y: 57.6 });
  for (const [x, y] of [[43.2, 57.9], [56.9, 57.9], [40.6, 62.2], [60.4, 62.2]]) D.push({ tex: 'planter', x, y, solid: [24, 6] });
  D.push({ tex: 'crate', x: 40.5, y: 54.5, solid: [12, 5] }); D.push({ tex: 'barrel', x: 41.4, y: 55.2, solid: [10, 4] });
  // pier
  D.push({ tex: 'boat', x: 54.4, y: 77.5, angle: 8 }); D.push({ tex: 'bench', x: 49.0, y: 69.6, angle: 0, interact: { id: 'bench_pier', label: 'Ngồi ngắm biển' }, solid: [8, 6], scale: 0.9 });
  D.push({ tex: 'px', x: 51.5, y: 79.2, interact: { id: 'fish', label: 'Câu cá' } });
  if (S.chapter === 0 && !f('met_keeper')) D.push({ tex: 'px', x: 51.5, y: 69.4, light: { r: 0.8, oy: -10, base: 0.8, cond: 'always' } });
  // beach
  D.push({ tex: 'bench', x: sp.beachBench.x + 0.5, y: sp.beachBench.y + 0.8, solid: [26, 6], interact: { id: 'bench_beach', label: 'Ngồi ngắm biển' } });
  for (let i = 1; i <= 6; i++) if (!has('shell_' + i) && !f('shells_given')) { const s = (sp as any)['shell' + i]; D.push({ tex: 'px', x: s.x + 0.5, y: s.y + 0.6, sparkle: true, interact: { id: 'shell_' + i, label: 'Nhặt vỏ sò' } }); }
  if (f('elian_met') && !has('watch') && !f('watch_returned')) D.push({ tex: 'px', x: sp.watch.x + 0.5, y: sp.watch.y + 0.6, sparkle: true, interact: { id: 'watch_spot', label: 'Có gì lấp lánh' } });
  // station
  D.push({ tex: 'train', x: 9.5, y: 40.9, solid: [112, 16], tint: f('timetable_done') ? 0xffffff : 0xb8b8c0 });
  D.push({ tex: 'bench', x: 24.6, y: 38.7, solid: [26, 5] });
  D.push({ tex: 'ticketbox', x: 18.6, y: 38.5, solid: [12, 4], interact: { id: 'lostfound', label: 'Hộp đồ thất lạc' } });
  lamp(16.5, 38.6); lamp(29.5, 38.6);
  if (f('watch_returned') && !has('ticket1') && !f('timetable_done')) D.push({ tex: 'px', x: 32.5, y: 40.4, sparkle: true, interact: { id: 'ticket_rail', label: 'Nhặt tấm vé' } });
  D.push({ tex: 'noticeboard', x: 27.6, y: 38.2, solid: [26, 4], interact: { id: 'station_notice', label: 'Bảng thông báo' } });
  D.push({ tex: 'crate', x: 30.6, y: 37.8, solid: [12, 4] }); D.push({ tex: 'crate', x: 31.4, y: 37.2 });
  // cottage
  D.push({ tex: 'fence_h', x: 10.5, y: 49.7, solid: [16, 3] }); D.push({ tex: 'fence_h', x: 15.5, y: 49.7, solid: [16, 3] });
  if (f('elian_released')) D.push({ tex: 'bench', x: 16.6, y: 48.7, solid: [26, 5] });
  // garden
  const gx0 = GARDEN.x, gy0 = GARDEN.y, gx1 = GARDEN.x + GARDEN.w - 1, gy1 = GARDEN.y + GARDEN.h - 1;
  for (let x = gx0; x <= gx1; x++) { D.push({ tex: 'fence_h', x: x + 0.5, y: gy0 + 0.7, solid: [16, 4] }); D.push({ tex: 'fence_h', x: x + 0.5, y: gy1 + 0.7, solid: [16, 4] }); }
  for (let y = gy0 + 1; y < gy1; y++) { if (y !== GARDEN.gate.y) D.push({ tex: 'fence_v', x: gx0 + 0.5, y: y + 1, solid: [6, 16] }); if (y < 46 || y > 48) D.push({ tex: 'fence_v', x: gx1 + 0.5, y: y + 1, solid: [6, 16] }); }
  if (!f('garden_open')) D.push({ tex: 'gate_closed', x: gx0 + 0.5, y: GARDEN.gate.y + 1, solid: [10, 16], interact: { id: 'garden_gate', label: 'Cổng vườn' } });
  D.push({ tex: 'well', x: 64.5, y: 43.2, solid: [22, 8], interact: { id: 'well', label: 'Giếng nước' } });
  D.push({ tex: 'px', x: 81.5, y: 49.4, interact: { id: 'shed', label: 'Nhà kho' } });
  const bedFl = ['fl_blue', 'fl_white', 'fl_yellow'];
  GARDEN_BEDS.forEach((b, i) => {
    const st = bedState(i);
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const tex = st === 'bloom' ? (i === 2 ? ['fl_yellow', 'fl_white', 'fl_blue', 'fl_yellow'][(x + y) % 4] : bedFl[i]) : 'wilt';
      D.push({ tex, x: b.x + x + 0.5, y: b.y + y + 0.95, tint: st === 'watered' ? 0x9fd08a : undefined, scale: st === 'watered' ? 0.8 : 1 });
    }
    D.push({ tex: 'px', x: b.x + b.w / 2, y: b.y + b.h + 0.2, interact: { id: 'bed_' + i, label: st === 'bloom' ? (f('bedtaken_' + i) ? 'Ngắm hoa' : 'Xem luống hoa') : st === 'watered' ? 'Luống hoa đang lên mầm' : 'Luống hoa khô héo' } });
  });
  D.push({ tex: 'bucket', x: 72.2, y: 38.6 }); D.push({ tex: 'bucket', x: 77.2, y: 38.6 });
  lamp(70.4, 38.8);
  // library
  D.push({ tex: 'generator', x: 56.5, y: 28.2, solid: [22, 6], interact: { id: 'generator', label: 'Máy phát điện' } });
  lamp(46.2, 31); lamp(52.8, 31);
  // woods
  D.push({ tex: 'signpost', x: 40, y: 29, solid: [4, 3], interact: { id: 'sign_woods', label: 'Đọc biển' } });
  if (f('woods_solved') || f('bluehouse_done')) D.push({ tex: 'jar', x: 29.5, y: 6.8, light: { tex: 'glow_ff', r: 2, oy: -6, base: 0.9 } });
  // lighthouse enclosure
  for (const x of [84.5, 85.5, 89.5, 90.5]) D.push({ tex: 'fence_h', x, y: 17.7, solid: [16, 4], tint: 0x8a8a96 });
  for (let y = 14; y <= 17; y++) { D.push({ tex: 'fence_v', x: 84, y: y + 0.9, solid: [6, 16], tint: 0x8a8a96 }); D.push({ tex: 'fence_v', x: 91, y: y + 0.9, solid: [6, 16], tint: 0x8a8a96 }); }
  if (!f('gate_open')) D.push({ tex: 'iron_gate', x: 87.5, y: 18.2, solid: [36, 8], interact: { id: 'iron_gate', label: 'Cổng sắt' } });
  // ----- interiors
  const shaft = (x: number, y: number) => D.push({ tex: 'px', x, y, light: { tex: 'shaft', r: 1, oy: -2, cond: 'day', base: 0.85, flick: 0.04 } });
  for (const [x, y] of [[110.5, 3.9], [118.5, 3.9], [133.5, 3.9], [136.6, 3.9], [146.5, 3.9], [129.6, 16.9], [143.8, 16.9], [149.4, 16.9]]) shaft(x, y);
  if (f('library_power')) shaft(115.5, 16.9);
  // post office: a place that keeps things
  D.push({ tex: 'wallclock', x: 112.6, y: 3.4, depth: 12 }); D.push({ tex: 'hangplant', x: 120.6, y: 3.6, depth: 13 });
  D.push({ tex: 'letters', x: 113.0, y: 6.0, dz: 30 }); D.push({ tex: 'stamp_rack', x: 116.0, y: 6.0, dz: 30 }); D.push({ tex: 'teacup', x: 114.6, y: 5.9, dz: 30 });
  D.push({ tex: 'coatrack', x: 109.4, y: 6.6, solid: [8, 4] }); D.push({ tex: 'umbrella', x: 112.4, y: 10.8 });
  D.push({ tex: 'photoframe', x: 111.8, y: 9.6, dz: 30 }); D.push({ tex: 'letters', x: 109.9, y: 9.7, dz: 30 }); D.push({ tex: 'books_pile', x: 121.0, y: 8.0 });
  // café
  D.push({ tex: 'wallclock', x: 130.6, y: 3.4, depth: 12 }); D.push({ tex: 'hangplant', x: 138.0, y: 3.6, depth: 13 }); D.push({ tex: 'hangplant', x: 125.8, y: 3.8, depth: 13 });
  D.push({ tex: 'candle', x: 136.4, y: 5.5, dz: 25, light: { r: 0.45, oy: -9, cond: 'always', base: 0.5, flick: 0.18 } });
  D.push({ tex: 'teacup', x: 133.9, y: 9.0, dz: 25 }); D.push({ tex: 'teacup', x: 130.4, y: 6.0, dz: 30 }); D.push({ tex: 'globe_lamp', x: 138.0, y: 9.4, light: { r: 0.55, oy: -16, cond: 'always', base: 0.45 } });
  // cottage: everything waiting
  D.push({ tex: 'wallclock', x: 148.6, y: 3.4, depth: 12 }); D.push({ tex: 'coatrack', x: 143.1, y: 8.8, solid: [8, 4], tint: 0x9fc0a8 });
  D.push({ tex: 'photoframe', x: 145.6, y: 5.9, dz: 30 }); D.push({ tex: 'letters', x: 147.6, y: 6.0, dz: 30 }); D.push({ tex: 'umbrella', x: 145.0, y: 8.9 });
  // library
  D.push({ tex: 'window_in', x: 115.5, y: 16.9, depth: 10 }); D.push({ tex: 'ladder', x: 114.0, y: 18.3, depth: 18.3 * 16 + 2 });
  D.push({ tex: 'books_pile', x: 118.3, y: 24.4 }); D.push({ tex: 'books_pile', x: 113.0, y: 24.0, flipX: true }); D.push({ tex: 'books_pile', x: 122.0, y: 22.4 });
  if (!f('library_power')) D.push({ tex: 'candle', x: 113.8, y: 18.9, dz: 30, light: { r: 0.7, oy: -9, cond: 'always', base: 0.8, flick: 0.2 } });
  // blue house
  D.push({ tex: 'photoframe', x: 131.4, y: 16.6, depth: 13 }); D.push({ tex: 'hangplant', x: 137.8, y: 16.6, depth: 13, tint: 0xa49a80 });
  D.push({ tex: 'books_pile', x: 135.4, y: 21.6 }); D.push({ tex: 'teacup', x: 128.6, y: 21.3, dz: 30 });
  // lighthouse: nineteen years of letters
  D.push({ tex: 'letters', x: 148.4, y: 21.9, dz: 30 }); D.push({ tex: 'letters', x: 150.4, y: 21.8, dz: 30, flipX: true }); D.push({ tex: 'letters', x: 150.6, y: 24.0 }); D.push({ tex: 'letters', x: 143.0, y: 24.1, flipX: true });
  D.push({ tex: 'candle', x: 149.4, y: 21.4, dz: 30, light: { r: 0.45, oy: -9, cond: 'always', base: 0.5, flick: 0.18 } }); D.push({ tex: 'wallclock', x: 146.5, y: 16.4, depth: 12 });
  // post office
  D.push({ tex: 'window_in', x: 110.5, y: 3.9, depth: 10 }); D.push({ tex: 'window_in', x: 118.5, y: 3.9, depth: 10 });
  D.push({ tex: 'mailshelf', x: 114.5, y: 4.4, depth: 11, interact: { id: 'po_shelf', label: 'Kệ thư' } });
  D.push({ tex: 'counter', x: 114.5, y: 6.6, solid: [66, 12] });
  D.push({ tex: 'shelf_small', x: 110.2, y: 5.1, solid: [28, 6] }); D.push({ tex: 'radio', x: 110.2, y: 4.6, dz: 4, interact: { id: 'radio', label: 'Nghe radio' } });
  D.push({ tex: 'stove', x: 120.2, y: 5.4, solid: [16, 6], light: { r: 0.7, oy: -8, cond: 'always', base: 0.5, flick: 0.12 } });
  D.push({ tex: 'rug', x: 114.5, y: 9.6, depth: 1 });
  D.push({ tex: 'bed', x: 120.0, y: 10.6, solid: [24, 30], interact: { id: 'bed', label: 'Giường' } });
  D.push({ tex: 'desk', x: 110.6, y: 10.4, solid: [38, 10], light: { r: 0.6, ox: 6, oy: -24, cond: 'always', base: 0.5 }, interact: { id: 'desk', label: 'Bàn viết' } });
  D.push({ tex: 'plant', x: 109.4, y: 8.2, solid: [10, 4] });
  if (f('ending_seen') || f('noah_me')) D.push({ tex: 'drawing', x: 116.8, y: 3.4, depth: 12 });
  // café
  D.push({ tex: 'window_in', x: 133.5, y: 3.9, depth: 10 }); D.push({ tex: 'window_in', x: 136.6, y: 3.9, depth: 10 }); D.push({ tex: 'painting', x: 127.5, y: 3.5, depth: 10 });
  D.push({ tex: 'coffee', x: 126.6, y: 4.9, depth: 40, interact: { id: 'coffee', label: 'Pha cà phê' } });
  D.push({ tex: 'counter', x: 129.0, y: 6.6, solid: [66, 12] });
  D.push({ tex: 'table_cloth', x: 135, y: 6.1, solid: [34, 8], interact: { id: 'sunday_table', label: 'Bàn cạnh cửa sổ' } });
  if (f('cafe_done')) D.push({ tex: 'cups', x: 135, y: 5.2, dz: 20 });
  D.push({ tex: 'chair', x: 133.0, y: 6.0, solid: [10, 4] }); D.push({ tex: 'chair', x: 137.0, y: 6.0, solid: [10, 4], flipX: true }); D.push({ tex: 'chair', x: 135, y: 7.0, scale: 0.8 });
  D.push({ tex: 'rug', x: 134.6, y: 10.8, depth: 1, scale: 0.75, tint: 0x9fb0c8 }); D.push({ tex: 'rug', x: 129.0, y: 9.9, depth: 1, scale: 0.6 });
  D.push({ tex: 'table', x: 134.6, y: 9.6, solid: [34, 8] }); D.push({ tex: 'plant', x: 137.7, y: 10.6 }); D.push({ tex: 'shelf_small', x: 126.4, y: 9.4, solid: [28, 6] });
  D.push({ tex: 'px', x: 130, y: 9, light: { r: 1.1, cond: 'always', base: 0.35, flick: 0.02 } });
  // cottage
  D.push({ tex: 'window_in', x: 146.5, y: 3.9, depth: 10 }); D.push({ tex: 'stove', x: 143.4, y: 4.9, solid: [16, 6], light: { r: 0.6, oy: -8, cond: 'always', base: 0.4, flick: 0.1 } });
  D.push({ tex: 'table', x: 146.5, y: 6.4, solid: [34, 8], interact: { id: 'cottage_photo', label: 'Bức ảnh trên bàn' } });
  D.push({ tex: 'cupboard', x: 149.8, y: 4.9, solid: [28, 8], interact: { id: 'cottage_drawer', label: 'Ngăn kéo' } });
  D.push({ tex: 'bed', x: 150.0, y: 8.8, solid: [24, 28], interact: { id: 'cottage_bed', label: 'Giường' } });
  // library
  const lit = !!f('library_power');
  for (const [x, y] of [[110, 17.9], [112.3, 17.9], [118.7, 17.9], [121, 17.9]]) D.push({ tex: f('rowan_choice') === 'burn' && x > 118 ? 'bookshelf_empty' : 'bookshelf', x, y, solid: [32, 10], depth: y * 16 });
  const shelfI: [number, number, string][] = [[110.3, 21.2, 'lib_shelf_1'], [112.6, 21.2, 'lib_shelf_2'], [118.4, 21.2, 'lib_shelf_3'], [120.7, 21.2, 'lib_shelf_4']];
  for (const [x, y, id] of shelfI) D.push({ tex: 'bookshelf', x, y, solid: [32, 10], interact: { id, label: lit ? 'Lục giá sách' : 'Giá sách (tối)' } });
  D.push({ tex: 'px', x: 110.8, y: 18.4, interact: { id: 'lib_book_a', label: lit ? 'Đọc sách' : 'Giá sách (tối)' } });
  D.push({ tex: 'px', x: 120.0, y: 18.4, interact: { id: 'lib_book_b', label: lit ? 'Đọc sách' : 'Giá sách (tối)' } });
  D.push({ tex: 'desk', x: 115.5, y: 19.6, solid: [38, 10], light: { r: 0.5, ox: 6, oy: -24, cond: 'always', base: lit ? 0.5 : 0.75, flick: lit ? 0.02 : 0.15 } });
  D.push({ tex: 'lectern', x: 115.5, y: 23.2, solid: [16, 6], interact: { id: 'lectern', label: 'Sổ đăng bạ' } });
  D.push({ tex: 'rug', x: 110.8, y: 25.2, depth: 1, scale: 0.55, tint: 0x8fb0c0 }); D.push({ tex: 'shelf_small', x: 110.6, y: 24.2, solid: [28, 6], interact: { id: 'lib_kids', label: 'Góc thiếu nhi' } });
  D.push({ tex: 'plant', x: 122.3, y: 25.6 }); D.push({ tex: 'chair', x: 120.2, y: 24.6 });
  if (lit) for (const x of [110.5, 115.5, 120.5]) D.push({ tex: 'px', x, y: 22, light: { r: 1.2, cond: 'always', base: 0.3, flick: 0.01 } });
  // blue house
  D.push({ tex: 'window_in', x: 129.6, y: 16.9, depth: 10 }); D.push({ tex: 'fireplace', x: 132.6, y: 17.9, solid: [34, 8], light: f('woods_solved') ? { r: 0.8, oy: -6, cond: 'always', base: 0.5, flick: 0.15 } : undefined });
  D.push({ tex: 'drawing', x: 136.2, y: 17.2, depth: 12, interact: { id: 'bh_drawing', label: 'Bức tranh trên tường' } });
  D.push({ tex: 'table', x: 129.6, y: 19.2, solid: [34, 8] }); D.push({ tex: 'jar', x: 129.6, y: 18.5, dz: 3, interact: { id: 'bh_jar', label: 'Chiếc lọ thủy tinh' }, light: { tex: 'glow_cool', r: 0.4, oy: -6, cond: 'always', base: 0.35 } });
  D.push({ tex: 'table', x: 129.2, y: 22.2, solid: [34, 8], interact: { id: 'bh_letter', label: 'Lá thư trên bàn' } });
  D.push({ tex: 'bed', x: 137.2, y: 22.6, solid: [24, 28], tint: 0xb8d0f0, interact: { id: 'bh_bed', label: 'Giường nhỏ' } });
  D.push({ tex: 'dino_toy', x: 135.2, y: 22.9, interact: { id: 'bh_dino', label: 'Con thú vải cũ' } });
  // lighthouse
  D.push({ tex: 'window_in', x: 143.8, y: 16.9, depth: 10 }); D.push({ tex: 'window_in', x: 149.4, y: 16.9, depth: 10 });
  D.push({ tex: 'lens', x: 146.5, y: 19.4, solid: [30, 10], light: { tex: 'glow_white', r: 1.3, oy: -18, cond: 'always', base: 0.75, flick: 0.05 } });
  D.push({ tex: 'desk', x: 149.4, y: 22.4, solid: [38, 10], interact: { id: 'lh_desk', label: 'Chồng thư cũ' } });
  D.push({ tex: 'chair', x: 143.6, y: 22.6 });
  return D;
}

// ------------------------------------------------------------ npcs
export function npcs(): Record<string, { x: number; y: number; dir: string; alpha?: number }> {
  const N: Record<string, { x: number; y: number; dir: string; alpha?: number }> = {}; const h = hr(); const night = h >= 21 || h < 6;
  // Keeper
  if (S.chapter === 0 && !f('met_keeper')) N.keeper = { x: 51.5, y: 70.4, dir: 'down' };
  else if (f('final_started')) N.keeper = { x: 146.5, y: 21.6, dir: 'up' };
  else if (!night || !f('slept_once')) N.keeper = { x: 114.5, y: 5.4, dir: 'down' };
  // Odette
  N.odette = { x: 129.0, y: 5.4, dir: 'down' };
  // Elian
  if (f('elian_released')) { if (h >= 7 && h < 20) N.elian = { x: 15.5, y: 50.4, dir: 'down' }; else N.elian = { x: 148.5, y: 7.4, dir: 'left' }; }
  else N.elian = { x: 22.6, y: 38.9, dir: 'down' };
  // Mira
  if (f('mira_face') && f('elian_released') && h >= 17 && h < 20) N.mira = { x: 17.4, y: 50.4, dir: 'left' };
  else if (f('mira_face') && !f('elian_released') && h >= 17 && h < 19) N.mira = { x: 21.4, y: 38.9, dir: 'right' };
  else if (night && f('garden_open')) N.mira = { x: 75.5, y: 46.0, dir: 'down' };
  else N.mira = { x: 74.5, y: 38.9, dir: 'down' };
  // Noah
  if (f('woods_solved')) N.noah = night ? { x: 52.6, y: 71, dir: 'down' } : { x: 133.2, y: 9.9, dir: 'right' };
  else if (f('noah_in_woods')) N.noah = { x: 30.5, y: 7.2, dir: 'down' };
  else if (night) N.noah = { x: 45.5, y: 62.0, dir: 'up' };
  else N.noah = { x: 133.2, y: 9.9, dir: 'right' };
  // Rowan
  N.rowan = { x: 115.5, y: 18.6, dir: 'down' };
  return N;
}
export function npcLabel(id: string) { return id === 'noah' && !f('noah_met') ? 'Đứa trẻ đang vẽ' : 'Nói chuyện với ' + ({ keeper: 'The Keeper', elian: 'Elian', mira: 'Mira', noah: 'Noah', rowan: 'Rowan', odette: 'Odette' } as any)[id]; }

export function zones(): { id: string; x: number; y: number; label: string; r?: number }[] {
  return [
    { id: 'timetable', x: 21.0, y: 37.9, label: 'Bảng giờ tàu' },
    { id: 'station_clock', x: 22.5, y: 34.6, label: 'Đồng hồ ga', r: 10 },
  ];
}
export function triggers(): (Rect & { id: string })[] {
  const t: (Rect & { id: string })[] = [];
  if (S.chapter === 0 && !f('met_keeper')) t.push({ id: 'meet_keeper', x: 49, y: 71, w: 5, h: 3 });
  t.push({ id: 'woods_gate', x: 36, y: 25, w: 3, h: 5 });
  if (S.chapter >= 4 && !f('woods_solved')) {
    WOODS.junctions.forEach((J, j) => { for (const [d, e] of Object.entries(J.exits)) t.push({ id: `wj_${j}_${d}`, x: e.x - 1, y: e.y - 1, w: 3, h: 3 }); });
    if (f('bluehouse_done')) t.push({ id: 'clearing', x: 26, y: 4, w: 7, h: 5 });
  }
  return t;
}
export function doorLocked(room: string): string | null {
  if (room === 'bluehouse' && S.chapter < 4) return 'locked_bluehouse';
  if (room === 'lighthouse' && !f('gate_open')) return 'locked_lighthouse';
  if (room === 'cottage' && !has('cottage_key') && !f('watch_returned')) return 'locked_cottage';
  return null;
}
export function onEnter(room: string | null): string | null {
  if (room === 'library' && f('library_power') && !f('rowan_lit_talk')) return 'npc_rowan';
  if (room === 'lighthouse' && !f('final_talk')) return 'npc_keeper';
  if (room === 'postoffice' && f('slept_once') && !f('morning_keeper_' + S.day) && hr() < 11 && S.day >= 1) return null;
  return null;
}

// ------------------------------------------------------------ goals
export function goals(): { text: string; done: boolean; ch: string }[] {
  const G: { text: string; done: boolean; ch: string }[] = []; const add = (text: string, done: boolean, c = '') => G.push({ text, done, ch: c });
  if (S.chapter === 0) {
    add('Gặp người đang đứng chờ ở cuối bến', !!f('met_keeper'));
    add('Ngủ một giấc ở bưu điện', !!f('slept_once'));
    add('Kiểm tra hòm thư trước bưu điện', !!f('got_L1'));
    add('Mang lá thư đến Quán Lặng', !!f('cafe_letter_given'));
    add('Giúp Odette dọn lại chiếc bàn cạnh cửa sổ', !!f('cafe_done'));
  } else if (S.chapter === 1) {
    add('Mang tách trà gừng cho người lái tàu ở nhà ga', !!f('elian_met'));
    add('Tìm chiếc đồng hồ bỏ túi trên bãi cát gần bến', has('watch') || !!f('watch_returned'));
    add('Trả đồng hồ cho Elian', !!f('watch_returned'));
    add('Thu thập ba tấm vé cũ (phòng chờ, đường ray, nhà Elian)', (has('ticket1') && has('ticket2') && has('ticket3')) || !!f('timetable_done'));
    add('Khôi phục bảng giờ tàu', !!f('timetable_done'));
    if (f('timetable_done')) add('Ngủ một đêm — hòm thư có thể có gì đó', !!f('got_L2'));
    if (f('got_L2')) add('Mang lá thư "Gửi bố" đến cho Elian', !!f('ch1_done'));
  } else if (S.chapter === 2) {
    add('Nói chuyện với Mira ở tiệm hoa phía đông', !!f('mira_met'));
    add('Mở cổng khu vườn bằng chìa khóa của Elian', !!f('garden_open'));
    add('Lấy bình tưới ở nhà kho, múc nước giếng', has('can') || has('can_full') || !!f('beds_all_watered'));
    add('Tưới ba luống hoa và chờ chúng nở', [0, 1, 2].every(i => bedState(i) === 'bloom'));
    add('Tìm đủ ba trang nhật ký của Mira', has('diary1') && has('diary2') && has('diary3'));
    add('Giúp Mira chọn lại bó hoa', !!f('bouquet_done'));
    add('Ghép lại tấm ảnh bị xé', !!f('ch2_done'));
  } else if (S.chapter === 3) {
    add('Khôi phục nguồn điện cho thư viện (cầu chì?)', !!f('library_power'));
    add('Tìm bốn trang bị xé khỏi Sổ đăng bạ', ['page1', 'page2', 'page3', 'page4'].every(has) || !!f('register_done'));
    add('Sắp xếp lại Sổ đăng bạ trên giá đọc', !!f('register_done'));
    add('Tìm bằng chứng mâu thuẫn với lời kể của Rowan', !!f('rowan_done'));
    add('Tìm đủ ba cây bút sáp cho Noah', !!f('noah_blue') && !!f('noah_red') && !!f('noah_yellow'));
  } else if (S.chapter === 4) {
    add('Đợi trời tối, vào Whispering Woods', !!f('woods_entered'));
    add('Lắng nghe tiếng chuông gió, đi theo đom đóm', junctionProgress() >= 3);
    add('Vào ngôi nhà màu xanh', !!f('bluehouse_done'));
    add('Tìm khoảng rừng đom đóm', !!f('woods_solved'));
  } else if (S.chapter >= 5) {
    add('Mở cổng sắt ngọn hải đăng', !!f('gate_open'));
    add('Lên ngọn hải đăng gặp The Keeper', !!f('final_talk'));
  }
  return G;
}
export function mainGoal(): string | null { const g = goals().find(x => !x.done); return g ? g.text : null; }

// ------------------------------------------------------------ garden beds
function bedState(i: number): 'dry' | 'watered' | 'bloom' {
  const w = f('bedw_' + i) as number | undefined; if (w === undefined) return 'dry';
  return absMin() - w >= 45 ? 'bloom' : 'watered';
}

// ------------------------------------------------------------ ctx for scripts
type Mood = 'neutral' | 'sad' | 'smile';
export const ctx = {
  say: (who: string, text: string, mood: Mood = 'neutral') => ui.say(who, text, mood),
  me: (text: string) => ui.say('player', text, 'neutral', 'think'),
  n: (text: string) => ui.say(null, text),
  choose: (opts: (string | { text: string; disabled?: boolean; hint?: string })[]) => ui.choose(opts.map(o => typeof o === 'string' ? { text: o } : o)),
  give(id: string, silent = false) { giveItem(id); const it = ITEMS[id] || ITEMS[id.split('_')[0]]; if (!silent && it) { ui.toast('Nhận được · ' + it.name, 'item', icon(it.icon)); audio.sfxPlay('item'); } },
  take: (id: string) => takeItem(id), has, f, set: setF,
  async mem(id: string) { if (S.memories.includes(id)) return; S.memories.push(id); await ui.memoryCard(id); ui.toast(`Mảnh ký ức · ${MEMORIES[id].title} (${S.memories.length}/17)`, 'mem'); saveGame(); },
  async letter(id: string) { if (!S.letters.includes(id)) S.letters.push(id); await ui.letter(id); },
  journal(text: string) { S.journal.push({ day: S.day, text }); ui.toast('Nhật ký vừa được viết thêm · J', 'info'); },
  area(id: string, st: AreaState) { const order = { forgotten: 0, remembered: 1, restored: 2 }; if (order[st] > order[S.areas[id]] || st === 'forgotten') S.areas[id] = st; },
  score(k: 'face' | 'release' | 'hold' | 'avoid', n = 1) { S.score[k] += n; },
  wait: (ms: number) => new Promise(r => setTimeout(r, ms)),
  async fade(fn?: () => void | Promise<void>, ms = 500) { await ui.fade(true, ms); if (fn) await fn(); W.refresh(); W.snapCamera(); W.updateArea(true); await ui.fade(false, ms); },
  warp(x: number, y: number, dir: 'down' | 'up' | 'left' | 'right' = 'down') { W.placePlayer(x, y, dir); W.refresh(); W.snapCamera(); W.updateArea(true); },
  ghost: (who: string, x: number, y: number, dir: any = 'down') => W.ghost(who, x, y, dir),
  clearGhosts: () => W.clearGhosts(),
  sfx: (n: string) => audio.sfxPlay(n),
  pan: (x: number | null, y?: number) => W.pan(x, y),
  card: (a: string, b: string, c = '') => ui.card(a, b, c),
  memMode(on: boolean) { W.sepia = on ? 1 : 0; W.flashMem = on ? 1 : 0; musicOv = on ? 'memory' : null; W.updateArea(true); },
  chapter(n: number) { S.chapter = Math.max(S.chapter, n); },
};
type Ctx = typeof ctx;
const C = ctx;

async function chapterCard(n: number, a: string, b: string, c = '') { C.chapter(n); await ui.fade(true, 500); await ui.card(a, b, c, 2400); await ui.fade(false, 600); saveGame(); }

function nextLetter(): string | null {
  const got = (k: string) => !!f('got_' + k);
  if (!got('L1')) return 'L1';
  if (!got('L2') && f('timetable_done')) return 'L2';
  if (!got('L3') && (f('garden_open') || S.chapter >= 3)) return 'L3';
  if (!got('L4') && f('library_power')) return 'L4';
  if (!got('L5') && S.chapter >= 4) return 'L5';
  return null;
}

async function sleep(c: Ctx) {
  await ui.fade(true, 900);
  const dreams: Record<number, string> = { 0: 'Bạn mơ thấy một căn phòng có mùi gỗ cũ, và tiếng chuông treo trên cửa.', 1: 'Bạn mơ thấy tiếng còi tàu. Ai đó gọi một cái tên, nhưng gió cuốn mất.', 2: 'Bạn mơ thấy một khu vườn. Hoa nở theo thứ tự, như đang đếm.', 3: 'Bạn mơ thấy một trang giấy trắng. Bạn cố viết một câu, nhưng mực cứ trôi đi.', 4: 'Bạn mơ thấy hàng nghìn đốm sáng nhỏ bay lên từ cỏ ướt.', 5: 'Bạn mơ thấy một ngọn đèn quay chậm, rất chậm, như đang chờ.' };
  await ui.narrate([dreams[Math.min(S.chapter, 5)]], 2000);
  S.day += 1; S.time = 7 * 60; setF('slept_once'); setF('rain_now', false);
  const L = nextLetter(); if (L) setF('mail_waiting', L);
  c.warp(118, 9, 'left'); await ui.fade(false, 900);
  if (L) await c.n('Ngoài cửa sổ, chiếc hòm thư đỏ hơi nghiêng đi, như vừa có ai ghé qua trong đêm.');
  if (S.day === 1) c.journal('Ngày đầu tiên. Tôi ngủ say như chưa từng được ngủ. Có ai đó đã đặt một tách trà bên giường — vẫn còn ấm.');
  saveGame();
}

// ------------------------------------------------------------ scripts
export const scripts: Record<string, (c: Ctx) => Promise<void>> = {
  async intro(c) {
    await ui.fade(true, 0);
    await ui.narrate(['Tấm bưu thiếp đến vào một ngày thứ Ba. Không tem, không người gửi.', '"There is a place where everything you lost still exists."', 'Bạn không nhớ mình đã quyết định đi như thế nào. Chỉ nhớ một chuyến phà chẳng có trên lịch, và một người lái im lặng suốt hành trình.'], 2600);
    await ui.card('Prologue', 'The Arrival', 'Some things are forgotten. Some things are waiting to be remembered.', 2600);
    c.warp(51, 77, 'up'); await ui.fade(false, 1400);
    await c.me('…Mưa.');
    await c.me('Chiếc phà đã đi mất. Không tiếng máy, không cả vệt nước.');
    await c.n('Ở cuối bến, một ngọn đèn bão đang đung đưa. Có ai đó đứng chờ.');
    saveGame();
  },
  async on_load(c) { void c; if (S.chapter >= 0) ui.toast(S.day === 0 ? 'Đêm đầu tiên' : 'Ngày ' + S.day + ' · tiếp tục hành trình'); },
  async meet_keeper(c) {
    if (f('met_keeper')) return;
    await c.say('keeper', 'Cháu đến rồi.', 'smile');
    const a = await c.choose(['Ông biết cháu sao?', 'Đây là đâu ạ?']);
    if (a === 0) await c.say('keeper', 'Ông biết rất nhiều người đến đây. Ai cũng mang theo một thứ họ không muốn nhớ, và một thứ họ không nỡ quên.');
    else await c.say('keeper', 'Một hòn đảo nhỏ. Không có trên bản đồ — nên cũng chẳng ai tìm được nó bằng bản đồ.');
    await c.say('keeper', 'Mưa to rồi. Bưu điện ở ngay trên kia, có lò sưởi. Đi theo ông.');
    c.set('met_keeper');
    await c.fade(() => { c.warp(114, 9, 'up'); });
    await c.say('keeper', 'Bưu điện này cần người trông. Ông thì già rồi, chân không còn đi nổi những đêm mưa.');
    await c.say('keeper', 'Việc không nhiều đâu. Mỗi đêm, hòm thư ngoài cửa sẽ có thư. Cháu đọc, rồi mang chúng đến đúng nơi.');
    await c.me('Thư của ai ạ?');
    await c.say('keeper', 'Của những người đã rời khỏi đây. Những lá thư họ viết mà chưa bao giờ gửi.', 'sad');
    await c.say('keeper', 'Cầm lấy cái này. Đêm ở đảo tối lắm.'); c.give('lantern');
    await c.say('keeper', 'Còn đây là một lá thư cũ cho quán Lặng, ngay bên phải quảng trường. Sáng mai cháu mang giúp ông nhé.'); c.give('cafe_letter');
    await c.say('keeper', 'Giường ở góc kia. Ngủ đi. Sáng mai sẽ có thư.', 'smile');
    c.journal('Một hòn đảo không có trên bản đồ. Một ông già biết tôi sẽ đến. Tôi nên thấy sợ, nhưng tôi chỉ thấy mệt — như người đi rất xa vừa được ngồi xuống.');
    saveGame();
  },

  // ---------------- post office
  async npc_keeper(c) {
    if (S.room === 'lighthouse') return scripts.final(c);
    if (S.day === 0) { await c.say('keeper', 'Ngủ đi cháu. Mai rồi hẵng hỏi.', 'smile'); return; }
    if (f('mail_waiting')) { await c.say('keeper', 'Hòm thư có thư mới đấy. Ông nghe tiếng nắp hòm kêu từ lúc trời chưa sáng.'); return; }
    if (f('got_L1') && !f('keeper_L1')) {
      c.set('keeper_L1');
      await c.say('keeper', 'Cháu đọc lá thư rồi à?');
      await c.me('Nét chữ trong thư… giống chữ của cháu. Giống đến kỳ lạ.');
      await c.say('keeper', 'Con chim nhỏ ở cuối thư…', 'sad');
      await c.say('keeper', 'Có những câu hỏi mà câu trả lời phải tự tìm đến. Ông hỏi trước thì nó sẽ không đến nữa.');
      if (!f('cafe_letter_given')) await c.say('keeper', 'Giờ thì mang lá thư sang quán Lặng giúp ông nhé. Odette dậy sớm lắm.');
      return;
    }
    const lines: Record<number, [string, Mood][]> = {
      0: [['Quán Lặng ở ngay bên phải quảng trường. Odette sẽ pha cho cháu thứ gì đó ấm.', 'smile']],
      1: [['Ga Lặng ở phía tây. Elian ngồi đó từ trước khi ông nhớ được.', 'neutral'], ['Có những người chờ lâu đến mức quên mất mình đang chờ ai.', 'sad']],
      2: [['Tiệm hoa của Mira ở phía đông, cạnh khu vườn bỏ hoang.', 'neutral'], ['Hoa thì không quên. Hoa chỉ ngủ.', 'smile']],
      3: [['Thư viện trên đồi tối om lâu rồi. Cầu chì cũ… Elian hay cất mấy thứ linh tinh trong nhà.', 'neutral'], ['Rowan không xấu đâu. Ông ấy chỉ đang làm điều người ta nhờ.', 'sad']],
      4: [['Rừng chỉ mở khi đom đóm ra. Đợi trời tối đã, cháu.', 'neutral'], ['Nếu lạc, hãy đứng yên mà nghe. Tiếng chuông gió không bao giờ nói dối.', 'smile']],
      5: [['Ông sẽ ở trên ngọn hải đăng. Ông để đèn sáng.', 'smile']],
    };
    const L = lines[Math.min(S.chapter, 5)]; const k = 'kline_' + S.chapter; const i = ((f(k) as number) || 0) % L.length; c.set(k, i + 1);
    await c.say('keeper', L[i][0], L[i][1]);
    if (S.chapter >= 1 && hr() < 10 && !f('keeper_night_' + S.day)) { c.set('keeper_night_' + S.day); await c.me('Mắt ông đỏ, như người thức trắng.'); await c.say('keeper', 'Đêm qua ông lên ngọn hải đăng. Thói quen cũ thôi.', 'smile'); }
  },
  async mailbox(c) {
    const L = f('mail_waiting') as string;
    if (!L) { if (S.day === 0) await c.n('Hòm thư trống. Ông bảo sáng mai sẽ có thư.'); else await c.n('Hòm thư trống. Chỉ có mùi giấy cũ.'); return; }
    c.sfx('page'); await c.n('Trong hòm có một phong bì. Nét chữ ngoài bìa khiến tay bạn khựng lại.');
    await c.letter(L); c.set('got_' + L); c.set('mail_waiting', false);
    if (L === 'L1') { await c.me('…Đây là chữ của mình.'); await c.me('Mình chắc chắn. Cái cách mình viết chữ "g" có đuôi cong, không ai viết như vậy.'); c.journal('Lá thư đầu tiên mang nét chữ của tôi, đóng dấu mười một năm trước. Tôi không nhớ đã viết nó. Tôi cũng không nhớ mười một năm trước mình ở đâu — và chính điều đó làm tôi sợ hơn cả.'); }
    if (L === 'L2') { await c.me('"Bố ơi." Mình viết thư này khi nào? Mình gọi ai là bố?'); await c.me('Người lái tàu ở nhà ga… ông đang chờ một đứa con.'); c.journal('Lá thư thứ hai là của một đứa trẻ gửi bố nó. Nét chữ non hơn, nhưng vẫn là chữ của tôi. Tôi biết mình phải mang nó đến đâu, dù không biết vì sao.'); }
    if (L === 'L3') { await c.me('Cái lọ thủy tinh. Mùi hoa ở cửa hàng. Mình vẫn luôn đi đường vòng mỗi khi qua tiệm hoa. Mình chưa bao giờ tự hỏi tại sao.'); c.journal('Tôi luôn tránh những tiệm hoa. Tôi từng nghĩ mình bị dị ứng phấn hoa. Giờ thì tôi không chắc nữa.'); }
    if (L === 'L4') { await c.me('"Lỗi là của mình."'); await c.me('Mình đã viết câu đó rồi xóa đi bao nhiêu lần? Lỗi gì?'); }
    if (L === 'L5') { await c.me('Một ngọn đèn quay chậm trên biển. Mình đã thấy nó — đêm đầu tiên, từ cuối bến.'); }
    saveGame();
  },
  async bed(c) {
    if (S.day === 0 && !f('met_keeper')) return;
    if (!f('slept_once')) { await c.n('Chăn gối thơm mùi nắng, dù trời đang mưa.'); await sleep(c); return; }
    const h = hr(); const canSleep = h >= 17 || h < 5;
    const r = await c.choose([{ text: 'Ngủ đến sáng', disabled: !canSleep, hint: canSleep ? '' : 'Trời còn sáng quá' }, { text: 'Nghỉ đến chiều tối (18:00)', disabled: h >= 17 || h < 5 }, { text: 'Nghỉ đến khi trời tối hẳn (20:30)', disabled: h >= 20.5 || h < 5 }, 'Thôi']);
    if (r === 0) await sleep(c);
    else if (r === 1 || r === 2) { await c.fade(() => { S.time = r === 1 ? 18 * 60 : 20 * 60 + 30; }, 700); await c.n(r === 1 ? 'Bạn chợp mắt một lúc. Khi tỉnh dậy, nắng đã chuyển màu mật ong.' : 'Bạn chợp mắt. Khi tỉnh dậy, ngoài cửa sổ đã tối, và ngọn hải đăng đang quay.'); }
  },
  async desk(c) {
    const r = await c.choose(['Đọc lại nhật ký', 'Ghi lại (lưu game)', 'Thôi']);
    if (r === 0) ui.openMenu('journal');
    if (r === 1) { const ok = await saveGame(); await c.n(ok ? 'Bạn viết vài dòng vào cuốn sổ. Mọi thứ đã được ghi lại.' : 'Mực không ăn vào giấy (không lưu được trên trình duyệt này).'); }
  },
  async po_shelf(c) { await c.n('Hàng trăm ô thư nhỏ. Mỗi ô dán một cái tên viết tay. Có một ô không có tên, chỉ có hình một con chim nhỏ — và nó chật kín phong bì.'); if (S.chapter >= 5) await c.me('Đó là ô của mình.'); },
  async radio(c) {
    const tapes = ['cassette1', 'cassette2', 'cassette3'].filter(has);
    const opts = ['Mở radio', ...tapes.map(t => 'Nghe ' + ITEMS[t].name), 'Thôi'];
    const r = await c.choose(opts);
    if (r === 0) { await c.n('Rè… rè… Một giọng nói đọc dự báo thời tiết cho một vùng biển không có tên. "Sương mù dày phía tây bắc. Gió nhẹ. Đêm nay có đom đóm."'); return; }
    if (r > 0 && r <= tapes.length) { const t = tapes[r - 1]; const T2 = CASSETTES[t]; c.sfx('clock'); await ui.textPanel(T2.title, T2.lines); if (!f('heard_' + t)) { c.set('heard_' + t); if (t === 'cassette1') c.journal('Giọng một người đàn ông và một đứa trẻ trên cuộn băng. "Hành khách nhỏ nhất xin giữ chặt vé, và nhớ đường về." Tôi tua lại đoạn đó ba lần.'); if (t === 'cassette2') c.journal('Một bài hát ru không lời. Tôi biết nốt tiếp theo trước khi nó vang lên.'); if (t === 'cassette3') c.journal('Biên bản ghi "an toàn". Cả hai mẹ con đều an toàn đêm đó. Vậy thì tại sao tôi luôn nhớ đêm ấy như một tai họa?'); } }
  },

  // ---------------- café
  async npc_odette(c) {
    if (has('cafe_letter') && !f('cafe_letter_given')) {
      await c.say('odette', 'Khách mới à? Hiếm lắm đấy. Quán Lặng, đúng như cái tên — ít ai nói chuyện ở đây.', 'smile');
      await c.me('Ông Keeper nhờ cháu mang lá thư này cho cô.');
      c.take('cafe_letter'); c.set('cafe_letter_given');
      await c.say('odette', '"Gửi quán Lặng — bàn cạnh cửa sổ." Ký tên… M.');
      await c.say('odette', 'Tôi vẫn dọn cái bàn ấy mỗi Chủ nhật. Ba cái tách. Chưa bao giờ có ai ngồi.', 'sad');
      await c.say('odette', 'Buồn cười nhỉ. Tôi không nhớ họ là ai, cũng không nhớ mỗi người ngồi chỗ nào. Chỉ nhớ là phải dọn.');
      await c.say('odette', 'Cháu đọc lá thư giúp tôi được không? Mắt tôi kém rồi. Nếu trong thư có ghi, cháu sắp lại cái bàn cho đúng nhé.');
      const r = await c.choose(['Để cháu thử', 'Để sau']); if (r === 0) await scripts.sunday_table(c);
      return;
    }
    if (f('cafe_letter_given') && !f('cafe_done')) { await c.say('odette', 'Cái bàn cạnh cửa sổ đấy. Ba tách — trà gừng, cà phê sữa, ca cacao. Mỗi tách một chỗ.'); return; }
    if (!f('cafe_letter_given')) { await c.say('odette', 'Quán mở từ sáu giờ. Ngồi đâu cũng được — trừ cái bàn cạnh cửa sổ.', 'smile'); return; }
    const L: [string, Mood][] = S.chapter === 1 && !f('elian_met') ? [['Tách trà đó không nguội đâu. Cứ mang đến cho ông Elian ở nhà ga.', 'smile']] : [
      ['Thằng bé ngồi góc kia ngày nào cũng vẽ. Tôi không biết nhà nó ở đâu. Nó cũng không biết.', 'neutral'],
      ['Có hôm tôi pha thêm một tách mà không hiểu vì sao. Rồi tôi để nó đó, đến khi nguội.', 'sad'],
      ['Uống gì không cháu? Cà phê ở đây đắng, nhưng đắng kiểu dễ chịu.', 'smile'],
      [f('elian_released') ? 'Hôm qua ông Elian ghé quán. Lần đầu tiên sau bao năm. Ông gọi trà gừng, ngồi đúng cái ghế cạnh cửa sổ.' : 'Ông Elian vẫn chưa ghé. Có lẽ ông sợ bỏ lỡ chuyến tàu.', f('elian_released') ? 'smile' : 'sad'],
    ];
    const k = (f('odette_i') as number) || 0; c.set('odette_i', k + 1); await c.say('odette', L[k % L.length][0], L[k % L.length][1]);
  },
  async sunday_table(c) {
    if (!f('cafe_letter_given')) { await c.n('Một chiếc bàn trải khăn, ba chiếc ghế. Chiếc ghế ở giữa thấp hơn hai chiếc còn lại.'); return; }
    if (f('cafe_done')) { await c.n('Ba chiếc tách đã về đúng chỗ. Ánh nắng từ cửa sổ rơi đúng vào chiếc ghế ở giữa.'); return; }
    const ok = await PZ.cafeTable(); if (!ok) return;
    c.set('cafe_done'); c.area('cafe', 'remembered');
    await c.say('odette', 'Ồ… đúng rồi. Ghế giữa thấp hơn. Sao tôi lại quên được nhỉ — chính tôi đóng cái ghế ấy cho một đứa bé.', 'smile');
    await c.mem('c1');
    await c.say('odette', 'Người ngồi cạnh cửa sổ, uống trà gừng… tôi nghĩ là ông Elian ở nhà ga. Ông ấy không đến quán nữa. Ngày nào cũng ngồi ở sân ga.');
    await c.say('odette', 'Cháu mang cho ông ấy tách trà này nhé. Đừng lo nó nguội — ở quán này, trà không bao giờ nguội.'); c.give('tea');
    await c.say('odette', 'À, và… cái này nữa. Ai đó để quên dưới bình hoa trên bàn, lâu lắm rồi. Tôi không nỡ vứt.'); c.give('diary2');
    c.journal('Ba chiếc tách. Một chiếc ghế thấp hơn ở giữa. Tôi đứng nhìn chiếc ghế ấy lâu hơn mức cần thiết.');
    await chapterCard(1, 'Chapter 1', 'People Who Wait', 'Chờ đợi có thể trở thành cả một đời, nếu ta không học cách bước tiếp.');
  },
  async coffee(c) {
    await c.n('Bạn xay một nắm cà phê, nghe tiếng máy rền nhẹ. Mùi đắng thơm lan ra khắp quán.');
    if (!f('coffee_once')) { c.set('coffee_once'); await c.say('odette', 'Cháu pha khéo đấy. Như người từng đứng quầy rồi.', 'smile'); await c.me('Cháu chưa bao giờ… Hình như cháu từng đứng xem ai đó pha. Rất lâu, khi còn phải kiễng chân.'); }
    S.time += 10;
  },

  // ---------------- noah
  async npc_noah(c) {
    if (f('woods_solved')) { const L = ['Mình thích ngồi đây nhìn đèn hải đăng. Nó quay chậm như đang nghĩ.', 'Bạn có nhớ đường về không? Mình nhớ rồi. Mình chỉ chưa muốn đi thôi.', 'Bức tranh của mình đẹp hơn rồi, đúng không?']; const k = (f('noah_i') as number) || 0; c.set('noah_i', k + 1); await c.say('noah', L[k % L.length], 'smile'); return; }
    if (!f('noah_met')) {
      c.set('noah_met');
      await c.n('Một đứa trẻ quàng khăn đỏ đang cúi gằm vào tờ giấy. Cây bút chì gần như chỉ còn đầu.');
      await c.say('noah', '…');
      await c.say('noah', 'Bạn có bút màu không? Mình hết màu rồi.');
      await PZ.showDrawing(stage(), 'Một ngôi nhà, ba người que. Không có màu.');
      await c.say('noah', 'Mình đang vẽ nhà mình. Nhưng mình không nhớ nó màu gì. Cũng không nhớ những người này là ai.', 'sad');
      await c.say('noah', 'Mình tên Noah. Ít ra thì mình nghĩ vậy.');
      await c.mem('n1');
    }
    let gave = false;
    for (const [it, k, line] of [['crayon_red', 'noah_red', 'Màu đỏ! Cho cái khăn của người nhỏ nhất. …Giống cái khăn của bạn ghê.'], ['crayon_yellow', 'noah_yellow', 'Vàng. Cho đom đóm. Nhà mình ở gần rừng, tối nào cũng có đom đóm bay vào cửa sổ.'], ['crayon_blue', 'noah_blue', 'Xanh! Nhà mình màu xanh. Màu xanh bạc. Bố sơn lại mỗi mùa xuân.']] as const) {
      if (has(it) && !f(k)) { c.take(it); c.set(k); gave = true; await c.say('noah', line, 'smile'); await PZ.showDrawing(stage(), 'Bức tranh vừa có thêm một màu.'); if (it === 'crayon_blue') await c.mem('n2'); }
    }
    const shells = S.items.filter(i => i.startsWith('shell_')).length;
    if (shells >= 3 && !f('shells_given')) { await c.say('noah', 'Vỏ sò! Mình vẽ thêm vào góc tranh được không?', 'smile'); S.items = S.items.filter(i => !i.startsWith('shell_')); c.set('shells_given', shells); c.set('shells_n', shells); gave = true; }
    if (f('noah_red') && f('noah_yellow') && f('noah_blue') && !f('noah_ready')) {
      c.set('noah_ready');
      await c.say('noah', 'Mình nhớ ra rồi. Nhà mình ở trong rừng — chỗ có đom đóm.');
      await c.say('noah', 'Nhưng rừng chỉ mở khi trời tối, khi đom đóm bay ra. Ban ngày sương dày lắm.', 'sad');
      await c.say('noah', 'Bạn đi tìm nó giúp mình nhé? Nếu lạc, cứ nghe tiếng chuông gió. Nó luôn kêu về phía nhà.');
      c.journal('Noah vẽ một ngôi nhà màu xanh ở bìa rừng. Người nhỏ nhất trong tranh quàng khăn đỏ. Tôi đã nhìn chiếc khăn của mình rất lâu trong gương ở bưu điện.');
      await checkCh3(c); return;
    }
    if (!gave) {
      const need = [!f('noah_red') && 'đỏ', !f('noah_yellow') && 'vàng', !f('noah_blue') && 'xanh'].filter(Boolean).join(', ');
      await c.say('noah', need ? `Mình còn thiếu màu ${need}. Mình nhớ là có làm rơi một cây ở nhà ga… mấy cây kia thì không biết.` : 'Bạn ngồi xem mình vẽ nhé?');
    }
  },

  // ---------------- station / Elian
  async npc_elian(c) {
    if (S.chapter < 1 || (!has('tea') && !f('elian_met'))) { await c.say('elian', '…'); await c.n('Người đàn ông đội mũ lái tàu không ngẩng lên. Ông đang đếm một xấp vé, rất chậm, như sợ đếm sai.'); return; }
    if (!f('elian_met')) {
      c.take('tea'); c.set('elian_met');
      await c.say('elian', 'Trà gừng…', 'neutral'); await c.say('elian', 'Lâu lắm rồi. Odette vẫn nhớ à.', 'smile');
      await c.say('elian', 'Cảm ơn cháu. Ngồi đi, nếu cháu không vội. Ở ga này chẳng ai vội cả.');
      const r = await c.choose(['Ông đang đợi ai ạ?', 'Sao ga không có tàu?']);
      if (r === 0) { await c.say('elian', 'Con tôi. Nó hứa sẽ về chuyến 6 giờ 40.'); await c.say('elian', 'Tôi mua vé mỗi ngày. Cùng một ngày — mười bốn tháng Chín. Phòng khi nó quên mất ngày về.', 'sad'); }
      else { await c.say('elian', 'Có chứ. Chỉ là đồng hồ ga đứng rồi, nên tàu không biết lúc nào phải đến.'); await c.say('elian', 'Tôi đang chờ chuyến 6 giờ 40. Con tôi hứa sẽ về chuyến ấy.', 'sad'); }
      await c.say('elian', 'Mà tôi cũng chẳng biết bây giờ mấy giờ. Tôi đánh rơi chiếc đồng hồ bỏ túi rồi — hình như ở bãi cát cạnh bến, tôi hay ra đó nhìn phà.');
      c.journal('Một người đàn ông chờ đứa con hứa sẽ về chuyến 6:40. Ông giữ hàng trăm vé tàu cho cùng một ngày. Tôi muốn hỏi ông đã chờ bao lâu, nhưng tôi sợ câu trả lời.');
      return;
    }
    if (has('watch') && !f('watch_returned')) {
      c.take('watch'); c.set('watch_returned');
      await c.say('elian', 'Đây rồi!', 'smile'); await c.say('elian', 'Con tôi tặng đấy. Nó dành dụm cả mùa hè. Chữ khắc lệch hết cả, nhưng tôi thích thế.', 'smile');
      await c.say('elian', 'Vẫn 6 giờ 40. Nó dừng đúng lúc chuyến tàu đi.', 'sad');
      await c.say('elian', 'Đồng hồ ga cũng chết từ hôm ấy. Có lẽ phải xếp lại bảng giờ tàu thì nó mới chạy được.');
      await c.say('elian', 'Những tấm vé cũ có ghi giờ. Tôi để rơi khắp nơi: một tấm trong hộp đồ thất lạc, một tấm trên đường ray, còn mấy tấm cũ hơn trong ngăn kéo ở nhà.');
      await c.say('elian', 'Nhà tôi ngay phía nam đường ray. Chìa khóa đây.'); c.give('cottage_key');
      return;
    }
    if (f('got_L2') && !f('ch1_done')) return scripts.elian_letter(c);
    if (f('ch1_done')) {
      if (f('elian_released')) { const L: [string, Mood][] = [['Hiên nhà tôi có nắng buổi chiều. Tôi quên mất là mình thích nắng.', 'smile'], ['Tôi vẫn xem đồng hồ. Nhưng giờ chỉ để biết mấy giờ thôi.', 'smile'], ['Có người phụ nữ ở tiệm hoa… tôi thấy cô ấy quen lắm. Cháu có thấy vậy không?', 'neutral']]; const k = (f('elian_i') as number) || 0; c.set('elian_i', k + 1); await c.say('elian', L[k % L.length][0], L[k % L.length][1]); }
      else { const L: [string, Mood][] = [['Đồng hồ chạy rồi. Tôi thích nghe tiếng tích tắc.', 'smile'], ['Tôi vẫn ngồi đây. Không phải vì chờ — mà vì ở đây tôi nhớ nó rõ nhất.', 'neutral']]; const k = (f('elian_i') as number) || 0; c.set('elian_i', k + 1); await c.say('elian', L[k % L.length][0], L[k % L.length][1]); }
      return;
    }
    if (f('timetable_done')) { await c.say('elian', 'Cháu nghe không? Tích, tắc. Vậy là tàu sẽ biết đường về.', 'smile'); return; }
    await c.say('elian', 'Ba tấm vé: hộp đồ thất lạc, đường ray, ngăn kéo nhà tôi. Bảng giờ tàu ở ngay cạnh cửa bán vé.');
  },
  async watch_spot(c) {
    c.give('watch'); await c.n('Một chiếc đồng hồ bỏ túi vùi trong cát ướt. Kim dừng ở 6 giờ 40.');
    await c.n('Mặt sau khắc nguệch ngoạc: "Cho bố — để bố không bao giờ trễ chuyến. W."');
    await c.me('W…'); await c.mem('e1');
  },
  async lostfound(c) {
    if (f('lostfound_open')) { await c.n('Hộp đồ thất lạc giờ chỉ còn một chiếc găng tay len lẻ loi.'); return; }
    c.set('lostfound_open'); await c.n('Một chiếc hộp gỗ ghi "ĐỒ THẤT LẠC". Bên trong có vài thứ chẳng ai đến nhận.');
    c.give('ticket2'); c.give('crayon_red'); c.give('cassette1');
    await c.me('Một cây bút sáp đỏ, mòn gần hết. Ai lại đi tìm một cây bút sáp thất lạc chứ.');
  },
  async ticket_rail(c) { c.give('ticket1'); await c.n('Một tấm vé kẹt giữa hai thanh tà vẹt. "Vé trẻ em · MỘT CHIỀU". Giấy đã ố, nhưng chữ "một chiều" vẫn rõ.'); },
  async station_notice(c) { await c.n('Những tờ thông báo đã bạc màu. "Tàu thư chạy trước tiên mỗi sáng." "Chuyến cuối ngày luôn trở về ga." Một tờ viết tay, ghim lệch: "Ai thấy chiếc đồng hồ bỏ túi, xin trả lại ông Elian."'); },
  async station_clock(c) { await c.n(f('timetable_done') ? 'Kim đồng hồ ga đã chạy. Tích. Tắc.' : 'Chiếc đồng hồ lớn trên mái ga dừng ở 6 giờ 40.'); },
  async timetable(c) {
    if (f('timetable_done')) { await c.n('Bảng giờ tàu đã ngay ngắn: 05:50 tàu thư · 06:40 Đất liền · 12:15 Đồi Hải Đăng · 18:30 Chuyến về ga.'); return; }
    const n = ['ticket1', 'ticket2', 'ticket3'].filter(has).length;
    if (n < 3) { await c.n('Bảng giờ tàu trống trơn. Những tấm biển điểm đến nằm lộn xộn dưới chân.'); await c.me(`Mình cần thêm manh mối từ những tấm vé cũ. (${n}/3)`); return; }
    const ok = await PZ.timetable(); if (!ok) return;
    c.set('timetable_done'); c.area('station', 'remembered'); c.sfx('clock'); ['ticket1', 'ticket2', 'ticket3'].forEach(t => c.take(t));
    await c.n('Có tiếng "cạch" rất khẽ trên mái ga. Rồi chiếc đồng hồ lớn bắt đầu chạy.');
    // flashback
    await c.fade(() => { c.memMode(true); c.pan(23, 37); }, 700);
    c.ghost('elian', 22.2, 38.9, 'right'); c.ghost('noah', 24, 38.9, 'left'); await c.wait(900);
    c.sfx('whistle');
    await c.say('child', 'Bố ơi, đồng hồ của con có chạy đúng không?');
    await c.say('father', 'Chạy đúng từng giây. Con xem — sáu giờ bốn mươi.');
    await c.say('child', 'Con về chuyến sau, bố nhé. Chuyến sau thôi.');
    await c.say('father', 'Bố sẽ đợi. Bố sẽ đứng đúng chỗ này.');
    await c.n('Tiếng còi tàu. Một bàn tay nhỏ áp lên cửa kính toa. Rồi sân ga chỉ còn một người.');
    c.clearGhosts(); await c.wait(700);
    await c.fade(() => { c.memMode(false); c.pan(null); }, 700);
    await c.mem('e2');
    await c.say('elian', 'Cháu nghe thấy không? Đồng hồ chạy rồi.', 'smile');
    c.journal('Tôi đã thấy một đứa trẻ quàng khăn đỏ trên sân ga. Tôi đang quàng một chiếc khăn đỏ. Tôi không nhớ mình đã mua nó ở đâu — hay có ai đó đã đan nó cho tôi.');
    await c.me('Trời sắp tối rồi. Có lẽ đêm nay hòm thư sẽ có gì đó.');
  },
  async cottage_photo(c) {
    await c.n('Một bức ảnh lồng khung gỗ: người đàn ông đội mũ lái tàu bế một đứa trẻ quàng khăn đỏ.');
    await c.n('Khuôn mặt đứa trẻ bị nước làm nhòe, như ai đó đã khóc lên nó.');
    if (!S.memories.includes('e3')) { await c.mem('e3'); c.journal('Trong nhà Elian có một bức ảnh. Ông bế một đứa trẻ quàng khăn đỏ. Tôi đặt tay lên chiếc khăn của mình, như để chắc là nó vẫn còn đó.'); }
  },
  async cottage_drawer(c) {
    if (f('drawer_open')) { await c.n('Ngăn kéo còn lại vài tấm vé — tất cả đều đề ngày mười bốn tháng Chín.'); return; }
    c.set('drawer_open'); await c.n('Ngăn kéo đầy vé tàu, xếp ngay ngắn theo từng xấp. Tấm nào cũng đề cùng một ngày: 14/9.');
    c.give('ticket3'); await c.n('Dưới đáy ngăn kéo có một chiếc cầu chì sứ, dán nhãn bằng nét chữ run run: "phòng khi thư viện cần".'); c.give('fuse');
  },
  async cottage_bed(c) { await c.n('Chiếc giường được dọn phẳng phiu, như chưa ai nằm từ rất lâu. Gối có hai chiếc. Một chiếc chưa từng lõm.'); },
  async elian_letter(c) {
    await c.say('elian', 'Cháu lại đến. Có chuyện gì à?');
    const r = await c.choose(['Đưa lá thư "Gửi bố" cho Elian', 'Chưa phải lúc']); if (r === 1) return;
    await c.n('Elian mở lá thư. Ông đọc rất lâu, lâu hơn nhiều so với số chữ trong đó.');
    await c.say('elian', '"Bố đừng chờ con nữa nhé."', 'sad');
    await c.say('elian', 'Nhưng nếu tôi không chờ, thì tôi là ai?', 'sad');
    const k = await c.choose(['Ngồi xuống cạnh ông. Nói rằng chuyến tàu ấy đã về rồi.', 'Gấp lá thư lại. Để ông tiếp tục chờ — ít nhất ông còn một lý do.']);
    if (k === 0) {
      c.set('elian_released'); c.score('face'); c.score('release'); c.area('station', 'restored');
      await c.say('elian', 'Đã về rồi à?');
      await c.n('Ông nhìn bạn. Nhìn chiếc khăn đỏ. Có gì đó trong mắt ông dịch chuyển, như một toa tàu cuối cùng vào đúng đường ray.');
      await c.say('elian', 'Lạ thật. Tôi cứ nghĩ khi nó về, tôi sẽ nhận ra ngay.', 'sad');
      await c.say('elian', 'Nhưng có lẽ người ta không nhận ra nhau bằng mắt. Người ta nhận ra nhau bằng việc thôi không phải chờ nữa.', 'smile');
      await c.say('elian', 'Cháu giữ giùm tôi xấp vé này nhé. Tôi nghĩ… tôi muốn về nhà.', 'smile');
      c.journal('Elian đứng dậy khỏi chiếc ghế ở sân ga. Ông đi chậm, nhưng không ngoái lại. Tôi ở lại một mình nghe đồng hồ chạy, và thấy mình nhẹ đi một chút — cũng mất đi một chút.');
    } else {
      c.set('elian_waits'); c.score('hold');
      await c.say('elian', 'Cháu nói đúng. Chờ đợi cũng là một cách để nhớ.', 'smile');
      await c.say('elian', 'Tôi sẽ ở đây. Đồng hồ chạy rồi, nên ít ra tôi biết mình đã chờ bao lâu.');
      c.journal('Tôi gấp lá thư lại và để Elian tiếp tục chờ. Có thể tôi đã tử tế. Có thể tôi chỉ chưa đủ can đảm. Tối nay đồng hồ ga vẫn chạy, và ông vẫn ngồi đó.');
    }
    await c.mem('e4');
    await c.say('elian', 'À, còn cái này. Tôi tìm thấy trong túi áo sáng nay — chìa khóa khu vườn phía đông.');
    await c.say('elian', 'Tôi không nhớ vì sao mình có nó. Hình như tôi từng tưới cây ở đó. Cho một người.'); c.give('garden_key');
    c.set('ch1_done');
    await chapterCard(2, 'Chapter 2', 'Flowers That Never Fade', 'Nhớ lại có thể đau, nhưng cũng giúp ta hiểu điều đẹp đẽ từng tồn tại.');
  },

  // ---------------- garden / Mira
  async npc_mira(c) {
    const night = hr() >= 21 || hr() < 6;
    if (night && f('garden_open') && !f('ch2_done')) { await c.say('mira', 'Ban đêm hoa dễ nói chuyện hơn. Cháu không thấy à?', 'smile'); return; }
    if (!f('mira_met')) {
      c.set('mira_met');
      await c.say('mira', 'Chào cháu. Cháu muốn mua hoa à? Tôi chỉ có một kiểu bó thôi.', 'smile');
      await c.say('mira', 'Lưu ly, cúc trắng, và một bông gì đó mà tôi luôn tìm mãi không thấy. Sáng nào tôi cũng cắm một bó y như thế.');
      await c.say('mira', 'Đừng hỏi tôi vì sao. Tôi cũng không biết.');
      const r = await c.choose(['Tấm ảnh úp trên quầy là gì vậy?', 'Khu vườn phía sau là của cô?']);
      if (r === 0) { await c.say('mira', 'Tôi không lật nó lên. Mỗi lần định lật, tay tôi lại run.', 'sad'); await c.say('mira', 'Nó còn bị xé mất mấy góc. Gió thổi đi đâu đó trong vườn.'); }
      else { await c.say('mira', 'Từng là của tôi. Giờ khô héo cả rồi, cổng thì khóa. Tôi đánh mất chìa khóa từ lâu… hay là tôi đã đưa cho ai đó?'); }
      if (S.chapter < 2) await c.me('Mùi hoa ở đây làm ngực mình thắt lại. Mình muốn đi đường khác.');
      return;
    }
    if (S.chapter < 2) { await c.say('mira', 'Lưu ly, cúc trắng… và còn thiếu một bông.', 'sad'); return; }
    if (!f('garden_open')) { await c.say('mira', has('garden_key') ? 'Chìa khóa vườn à? Cổng ở phía tây khu vườn, cạnh giếng.' : 'Khu vườn khóa lâu rồi.'); return; }
    const pages = has('diary1') && has('diary2') && has('diary3');
    if (pages && !f('bouquet_done')) {
      await c.say('mira', 'Cháu cầm gì thế? Mấy trang giấy này… chữ ai mà giống chữ tôi.');
      const r = await c.choose(['Cô thử cắm một bó khác hôm nay xem?', 'Để sau']); if (r === 1) return;
      const ok = await PZ.bouquet(); if (!ok) return;
      c.set('bouquet_done');
      await c.n('Mira buộc ba loại hoa lại bằng một sợi dây gai. Tay cô không run nữa.');
      await c.fade(() => { c.memMode(true); c.pan(75, 45); }, 700);
      c.ghost('mira', 75.5, 46, 'down'); c.ghost('noah', 75.5, 47.4, 'up'); await c.wait(900);
      await c.say('child', 'Mẹ nhắm mắt lại đi!'); await c.say('mother', 'Nhắm rồi đây.');
      await c.say('child', 'Lưu ly, vì nó màu biển. Cúc trắng, vì bố bảo mẹ thích. Còn bông này con tự chọn — hoa đom đóm!');
      await c.n('Người mẹ bật cười. Rồi ho, ho mãi không dứt.');
      await c.say('mother', 'Đẹp quá… Đây là bó hoa đẹp nhất mẹ từng nhận.');
      await c.say('child', 'Mẹ ho kìa.'); await c.say('mother', 'Mẹ ho vì cười đấy, chim nhỏ.');
      c.clearGhosts(); await c.wait(700); await c.fade(() => { c.memMode(false); c.pan(null); }, 700);
      await c.mem('m3');
      await c.say('mira', 'Lạ thật. Hôm nay tay tôi biết phải cắm bông nào.', 'smile');
      return;
    }
    const pieces = has('photo1') && has('photo2') && has('photo3');
    if (pieces && f('bouquet_done') && !f('ch2_done')) return scripts.mira_photo(c);
    if (f('ch2_done')) {
      if (f('mira_face')) { const L: [string, Mood][] = [['Tôi cắm hai bó mỗi sáng. Một bó cho quầy, một bó mang ra ga.', 'smile'], ['Đôi khi nhớ lại cũng như tưới cây — đau tay, nhưng đất mềm ra.', 'smile']]; const k = (f('mira_i') as number) || 0; c.set('mira_i', k + 1); await c.say('mira', L[k % L.length][0], L[k % L.length][1]); }
      else await c.say('mira', 'Tấm ảnh vẫn ở đó, dưới mặt kính. Biết nó ở đó là đủ rồi.', 'smile');
      if (S.chapter === 3 && !f('mira_lib_hint')) { c.set('mira_lib_hint'); await c.say('mira', 'Thư viện trên đồi tối om nhiều năm rồi. Người thủ thư ở đó… ông ấy giữ mọi thứ, hoặc xóa mọi thứ. Tôi không chắc là cái nào.'); }
      return;
    }
    const n = ['diary1', 'diary2', 'diary3'].filter(has).length; const pc = ['photo1', 'photo2', 'photo3'].filter(has).length;
    await c.say('mira', n < 3 ? 'Nếu luống hoa nở lại, có khi tôi sẽ nhớ ra bông thứ ba.' : 'Tấm ảnh còn thiếu mấy góc… chắc vẫn ở đâu đó trong vườn.');
    if (pc && pc < 3) await c.me(`Mình đã có ${pc}/3 mảnh ảnh.`);
  },
  async mira_photo(c) {
    await c.say('mira', 'Cháu tìm đủ các mảnh ảnh rồi à?');
    const ok = await PZ.photoPuzzle(); if (!ok) return;
    c.take('photo1'); c.take('photo2'); c.take('photo3');
    await c.say('mira', 'Cháu ghép xong rồi.', 'sad'); await c.say('mira', 'Tôi… vẫn chưa dám nhìn.', 'sad');
    const r = await c.choose(['Lật tấm ảnh lên, cùng cô nhìn.', 'Cô không cần phải nhớ. Để nó úp như vậy cũng được.']);
    if (r === 0) {
      c.set('mira_face'); c.score('face'); c.area('garden', 'restored');
      await c.n('Ba người trước một ngôi nhà màu xanh. Người đàn ông đội mũ lái tàu. Một người phụ nữ tóc đỏ. Và ở giữa, một đứa trẻ quàng khăn đỏ.');
      await c.say('mira', 'Người đội mũ… Tôi biết đôi mắt này. Ông ấy ngồi ở ga, ngày nào tôi cũng đi ngang qua.', 'sad');
      await c.say('mira', 'Và đứa bé này. Con chim nhỏ của tôi.', 'sad');
      await c.say('mira', 'Tôi đã quên con mình. Làm sao một người mẹ lại có thể quên con mình?', 'sad');
      await c.me('Có lẽ không phải cô quên. Có lẽ đứa bé đã quên cô trước.');
      await c.n('Mira nhìn bạn rất lâu.');
      await c.say('mira', 'Đôi mắt cháu… giống hệt.', 'smile'); await c.say('mira', 'Cảm ơn cháu đã mang nó về.', 'smile');
      c.journal('Mira lật tấm ảnh lên. Ba người, một ngôi nhà xanh. Tôi không dám nói điều mình đang nghĩ thành lời — như thể nói ra thì nó sẽ thành thật, và không nói ra thì nó vẫn thật.');
    } else {
      c.set('mira_accept'); c.score('release'); c.area('garden', 'remembered');
      await c.say('mira', 'Cảm ơn cháu.', 'smile');
      await c.say('mira', 'Có những thứ tôi muốn giữ nguyên như vậy. Không phải vì sợ — mà vì tôi biết nó vẫn ở đó, dưới mặt kính, an toàn.', 'smile');
      c.journal('Tôi để Mira giữ tấm ảnh úp xuống. Lúc ghép các mảnh, tôi đã nhìn thấy những khuôn mặt — nhưng tôi không nói với cô. Có những điều chỉ một người cần biết là đủ.');
    }
    await c.mem('m4');
    c.set('ch2_done');
    await chapterCard(3, 'Chapter 3', 'The Things We Cannot Say', 'Sự thật không phải lúc nào cũng giống điều ta muốn tin.');
    await c.say('mira', 'Thư viện trên đồi tối om nhiều năm rồi. Người thủ thư ở đó… ông ấy giữ mọi thứ, hoặc xóa mọi thứ.'); c.set('mira_lib_hint');
  },
  async garden_gate(c) {
    if (!has('garden_key')) { await c.n('Cổng vườn khóa. Qua song gỗ, bạn thấy những luống hoa khô héo màu tro.'); return; }
    c.take('garden_key'); c.set('garden_open'); c.sfx('door'); await c.n('Ổ khóa gỉ, nhưng chìa xoay ngọt như mới. Cổng kêu kẽo kẹt rồi mở ra.');
    await c.me('Mình cần bình tưới. Có lẽ trong nhà kho ở góc vườn.');
  },
  async shed(c) {
    if (!f('garden_open')) { await c.n('Nhà kho nằm bên trong hàng rào.'); return; }
    if (f('shed_open')) { await c.n('Nhà kho chỉ còn mấy bao hạt giống đã mọt.'); return; }
    c.set('shed_open'); await c.n('Trong nhà kho có một bình tưới bằng thiếc, quai quấn vải.'); c.give('can');
    await c.n('Kẹp dưới bao hạt giống là một trang giấy viết tay.'); c.give('diary1');
    await c.n('Và một cuộn băng cassette, nhãn ghi "ru con".'); c.give('cassette2');
  },
  async well(c) {
    if (has('can_full')) { await c.n('Bình tưới đã đầy.'); return; }
    if (has('can')) { c.take('can'); c.give('can_full', true); c.sfx('water'); await c.n('Bạn thả gàu xuống giếng. Nước lạnh và trong, đổ đầy bình tưới.'); return; }
    await c.n('Một chiếc giếng cũ. Nước ở dưới sâu phản chiếu một mảnh trời tròn.');
  },
  ...Object.fromEntries([0, 1, 2].map(i => [`bed_${i}`, async (c: Ctx) => {
    if (!f('garden_open')) return;
    const st = bedState(i);
    if (st === 'dry') {
      if (!has('can_full')) { await c.n(has('can') ? 'Luống hoa khô nứt. Bình tưới trống rỗng — giếng ở ngay ngoài cổng.' : 'Luống hoa khô nứt, những thân cây gãy gập màu tro.'); return; }
      c.take('can_full'); c.give('can', true); c.set('bedw_' + i, absMin()); c.sfx('water');
      await c.n('Đất uống nước rất nhanh, như đã khát từ lâu lắm. Vài mầm xanh nhỏ xíu ngóc lên.');
      if ([0, 1, 2].every(j => f('bedw_' + j) !== undefined)) c.set('beds_all_watered');
      await c.me('Hoa không nở ngay được. Mình nên đi đâu đó một lúc rồi quay lại.');
      return;
    }
    if (st === 'watered') { await c.n('Những mầm xanh đang lớn. Cần thêm một chút thời gian.'); return; }
    if (f('bedtaken_' + i)) { await c.n(['Lưu ly xanh như biển lúc sáng sớm.', 'Cúc trắng, mộc mạc như một lời xin lỗi vụng về.', 'Hoa vàng li ti. Ban đêm, chúng trông như đom đóm đậu trên cành.'][i]); return; }
    c.set('bedtaken_' + i); c.set('garden_bloom_any'); c.area('garden', 'remembered');
    if (i === 0) { await c.n('Luống hoa nở bung một màu xanh. Giữa những bông lưu ly có một mảnh ảnh vương lại.'); c.give('photo1'); await c.mem('m1'); }
    if (i === 1) { await c.n('Cúc trắng nở kín luống. Dưới gốc có một mảnh ảnh, mép đã quăn.'); c.give('photo2'); await c.mem('m2'); }
    if (i === 2) { await c.n('Một luống hoa vàng li ti bung nở — không ai trồng chúng ở đây, nhưng chúng vẫn mọc.'); c.give('photo3'); await c.n('Giữa đám rễ có một trang giấy gấp tư, và một mẩu bút sáp vàng.'); c.give('diary3'); c.give('crayon_yellow'); }
  }])),

  // ---------------- library / Rowan
  async generator(c) {
    if (f('library_power')) { await c.n('Máy phát điện chạy rì rì, ấm như một con mèo nằm ngủ.'); return; }
    if (!has('fuse')) { await c.n('Một máy phát điện cũ. Hộp cầu chì trống rỗng.'); if (S.chapter >= 3) await c.me('Cầu chì… Mình nhớ đã thấy một cái ở đâu đó. Ngăn kéo nhà Elian?'); return; }
    c.take('fuse'); c.set('library_power'); c.area('library', 'remembered'); c.sfx('confirm');
    await c.n('Bạn lắp chiếc cầu chì sứ vào. Máy phát ho khan vài tiếng, rồi chạy. Từng ô cửa sổ thư viện lần lượt sáng lên.');
  },
  async npc_rowan(c) {
    if (!f('library_power')) {
      if (!f('rowan_dark')) { c.set('rowan_dark'); await c.say('rowan', 'Ai đấy? …Một người mới. Đóng cửa giúp tôi, gió làm tắt nến.'); await c.say('rowan', 'Thư viện không cần ánh sáng. Những gì ở đây không phải để đọc.'); }
      else await c.say('rowan', 'Tối thế này mà cháu vẫn tìm được đường vào. Lạ thật.');
      return;
    }
    if (!f('rowan_lit_talk')) {
      c.set('rowan_lit_talk');
      await c.say('rowan', 'Ai bật đèn?', 'sad'); await c.say('rowan', 'Thôi được. Nếu cháu đã thấy thì cứ nhìn. Nhưng đừng mong đọc được gì — tôi đã xóa gần hết rồi.');
      await c.say('rowan', 'Tôi là người giữ thư viện. Hay đúng hơn, người dọn dẹp. Có những câu chuyện làm người ta đau. Tôi xóa chúng, từng dòng một. Đó là lòng tốt.');
      const r = await c.choose(['Ai cho ông quyền quyết định điều đó?', 'Ông đang xóa chuyện gì?']);
      if (r === 0) await c.say('rowan', 'Không ai cả. Chỉ là… có người đã nhờ tôi. Rất lâu rồi. Một người còn nhỏ lắm.', 'sad');
      else await c.say('rowan', 'Chuyện của một gia đình. Một mùa hè, một cơn bão, một chuyến tàu. Chẳng có gì đáng đọc.', 'sad');
      await c.say('rowan', 'Cuốn Sổ đăng bạ tập IX trên giá đọc kia — tôi đã xé bốn trang. Tôi giấu chúng trong các giá sách, ở những chỗ không ai tìm.');
      c.journal('Người thủ thư xóa những câu chuyện làm người ta đau. Ông nói đó là lòng tốt. Tôi đã từng nghĩ y như vậy — tôi nhận ra điều đó khi nghe ông nói.');
      return;
    }
    if (f('register_done') && !f('rowan_done')) {
      if (!has('doctor_note')) { await c.say('rowan', 'Sổ đã đủ trang. Nhưng trang sổ chỉ ghi ngày tháng. Ngày tháng thì không nói lên lý do.'); await c.me('Mình cần thứ gì đó cho biết chuyện gì đã thật sự xảy ra. Hồ sơ… sổ khám bệnh?'); return; }
      await c.say('rowan', 'Cháu muốn nghe câu chuyện tôi giữ lại chứ gì. Được thôi.');
      const ok = await PZ.contradiction(); if (!ok) return;
      await c.say('rowan', '…Phải. Câu cuối không đúng. Tôi biết từ lâu rồi.', 'sad');
      await c.say('rowan', 'Tôi không viết câu đó. Một đứa trẻ viết. Nó ngồi đúng chỗ cháu đang đứng, khóc đến mức không cầm nổi bút.');
      await c.say('rowan', 'Nó bảo tôi: "Nếu chú xóa hết đi, cháu sẽ không phải nhớ là lỗi tại cháu nữa." Và tôi đã xóa. Không phải câu sai — mà là tất cả những câu xung quanh nó.', 'sad');
      await c.say('rowan', 'Cháu biết điều tệ nhất là gì không? Khi người ta xóa nỗi đau, họ xóa luôn những gì đẹp đẽ nằm cạnh nó. Đêm bão ấy… cũng là đêm có đom đóm.');
      await c.mem('r3');
      await c.say('rowan', 'Giờ cháu quyết định đi. Cuốn sổ này, ta làm gì với nó?');
      const k = await c.choose(['Viết lại sự thật vào sổ. Kể cả những phần đau.', 'Gấp sổ lại. Biết là đủ, không cần đọc lại nữa.', 'Đốt nó đi. Không ai cần nhớ chuyện này.']);
      if (k === 0) { c.set('rowan_choice', 'restore'); c.score('face'); c.area('library', 'restored'); await c.say('rowan', 'Nó sẽ nặng đấy. Nhưng một sự thật nặng vẫn dễ mang hơn một lời nói dối nhẹ.', 'smile'); c.journal('Tôi viết lại từng dòng vào Sổ đăng bạ. Tay tôi run ở dòng tháng Chín. Rowan đứng bên cạnh, đưa cho tôi lọ mực, không nói gì.'); }
      else if (k === 1) { c.set('rowan_choice', 'close'); c.score('release'); await c.say('rowan', 'Đó cũng là một cách. Tôi sẽ giữ nó ở nơi cháu tìm được, nếu có ngày cháu cần.'); c.journal('Tôi gấp cuốn sổ lại. Biết sự thật không có nghĩa là phải đọc nó mỗi ngày.'); }
      else { c.set('rowan_choice', 'burn'); c.score('avoid'); await c.n('Lửa nến liếm vào mép giấy. Rowan nhìn theo, không ngăn lại. Trong một khoảnh khắc bạn thấy nhẹ đi — rồi thấy trống rỗng.'); await c.say('rowan', '…Nếu cháu muốn.', 'sad'); c.journal('Tôi đã đốt cuốn sổ. Tôi tưởng mình sẽ thấy nhẹ nhõm. Tôi chỉ thấy mùi khói, và một khoảng trống trên giá.'); }
      c.set('rowan_done'); await checkCh3(c); return;
    }
    if (f('rowan_done')) { const L: Record<string, string> = { restore: 'Tôi đang xếp sách lên giá lại. Lâu lắm rồi tôi mới thấy chúng đứng thẳng như vậy.', close: 'Cuốn sổ ở ngăn dưới cùng. Không khóa.', burn: 'Giá sách trống thì dễ lau bụi hơn. Chỉ vậy thôi.' }; await c.say('rowan', L[f('rowan_choice') as string] || '…', f('rowan_choice') === 'burn' ? 'sad' : 'smile'); return; }
    await c.say('rowan', 'Bốn trang. Cháu cứ tìm. Tôi sẽ không cản — nhưng cũng không giúp.');
  },
  ...Object.fromEntries([1, 2, 3, 4].map(i => [`lib_shelf_${i}`, async (c: Ctx) => {
    if (!f('library_power')) { await c.n('Tối quá, chẳng đọc được gì. Chỉ sờ thấy gáy sách lạnh và trơn.'); return; }
    if (!f('rowan_lit_talk')) { await c.n('Những cuốn sách bị tẩy trắng từng trang.'); return; }
    if (i === 3 && !has('doctor_note') && !f('register_done') && has('page3')) { c.give('doctor_note'); await c.n('Một cuốn "Sổ khám bệnh" mỏng. Rowan đã tẩy gần hết, nhưng tờ phiếu kẹp giữa thì còn nguyên.'); await c.mem('r2'); return; }
    if (has('page' + i) || f('register_done')) { if (i === 3 && !has('doctor_note') && f('register_done')) { c.give('doctor_note'); await c.n('Giữa những cuốn sách bị tẩy trắng, có một tờ phiếu khám còn nguyên.'); await c.mem('r2'); return; } await c.n('Những cuốn sách bị tẩy trắng. Chỉ còn số trang.'); return; }
    c.give('page' + i);
    await c.n(['Kẹp giữa cuốn "Thủy triều và gió mùa" là một trang giấy gấp đôi.', 'Sau hàng sách thiếu nhi có một trang sổ bị nhét vội.', 'Trong cuốn "Sổ khám bệnh" có một trang sổ đăng bạ kẹp lẫn.', 'Một trang sổ được dùng làm thẻ đánh dấu, đặt đúng ở chương "Những điều không nói".'][i - 1]);
  }])),
  async lib_book_a(c) { if (!f('library_power')) { await c.n('Tối quá.'); return; } const b = BOOKS[(((f('book_i') as number) || 0)) % 2]; c.set('book_i', ((f('book_i') as number) || 0) + 1); await ui.textPanel('Một cuốn sách', b); },
  async lib_book_b(c) { if (!f('library_power')) { await c.n('Tối quá.'); return; } const b = BOOKS[2 + (((f('book_j') as number) || 0)) % 2]; c.set('book_j', ((f('book_j') as number) || 0) + 1); await ui.textPanel('Một cuốn sách', b); if (!has('cassette3') && f('rowan_lit_talk')) { await c.n('Sau cuốn sách có một cuộn băng cassette, nhãn đánh máy.'); c.give('cassette3'); } },
  async lib_kids(c) {
    if (!f('library_power')) { await c.n('Một góc nhỏ có tấm thảm tròn. Tối quá.'); return; }
    if (!has('crayon_blue') && !f('noah_blue')) { await c.n('Góc thiếu nhi. Trong hộp bút màu chỉ còn một cây — màu xanh bạc.'); c.give('crayon_blue'); return; }
    await c.n('Những cuốn truyện tranh mỏng. Một cuốn về đom đóm, gáy đã sờn vì được đọc quá nhiều lần.');
  },
  async lectern(c) {
    if (!f('library_power')) { await c.n('Một cuốn sổ lớn mở trên giá đọc. Tối quá.'); return; }
    if (f('register_done')) { await c.n(f('rowan_choice') === 'restore' ? 'Sổ đăng bạ tập IX, đủ trang, đủ chữ. Có thêm một dòng mới bằng nét chữ của bạn.' : f('rowan_choice') === 'burn' ? 'Giá đọc trống.' : 'Sổ đăng bạ tập IX, đã đủ trang.'); return; }
    const n = ['page1', 'page2', 'page3', 'page4'].filter(has).length;
    if (n < 4) { await c.n(`Sổ đăng bạ, tập IX. Bốn trang bị xé, chỉ còn những gờ giấy lởm chởm. (${n}/4 trang)`); return; }
    const ok = await PZ.registerOrder(); if (!ok) return;
    ['page1', 'page2', 'page3', 'page4'].forEach(p => c.take(p)); c.set('register_done');
    await c.mem('r1');
    await c.me('Tháng Tư: bác sĩ đến khám. Tháng Tám: đêm bão. Tháng Chín: một đám tang, rồi một chuyến tàu.');
    await c.me('Bốn dòng. Cả một năm trời chỉ còn bốn dòng.');
  },

  // ---------------- woods
  async sign_woods(c) { await c.n('Tấm biển gỗ mục: "WHISPERING WOODS. Lối đi chỉ hiện khi đom đóm thức." Có ai đó viết thêm bằng phấn: "Nghe chuông gió."'); },
  async woods_gate(c) {
    if ((W as any).dir === 'right') return; // leaving
    if (f('woods_solved')) return;
    if (S.chapter < 4) { await c.n('Sương trong rừng dày như một bức tường. Bạn có cảm giác khu rừng chưa muốn cho mình vào.'); c.warp(40, 28, 'right'); return; }
    if (!isNight()) {
      await c.n('Giữa ban ngày mà trong rừng tối om, sương cuộn dày đặc. Noah nói rừng chỉ mở khi đom đóm ra.');
      const r = await c.choose(['Ngồi dưới gốc cây chờ đến tối', 'Quay lại sau']);
      if (r === 0) { await c.fade(() => { S.time = 20 * 60 + 30; }, 900); await c.n('Trời tối dần. Từ sâu trong rừng, đốm sáng đầu tiên bay lên.'); }
      else { c.warp(40, 28, 'right'); return; }
    }
    if (!f('woods_entered')) { c.set('woods_entered'); c.area('woods', 'remembered'); await c.me('Có tiếng chuông gió đâu đó trong rừng. Nghe như đang gọi mình.'); await c.n('(Đeo tai nghe sẽ dễ nghe hướng của tiếng chuông hơn. Đom đóm cũng bay về phía đó.)'); }
  },
  ...(() => { const o: Record<string, (c: Ctx) => Promise<void>> = {}; WOODS.junctions.forEach((J, j) => { for (const d of Object.keys(J.exits)) o[`wj_${j}_${d}`] = async (c: Ctx) => {
    if (f('woods_solved')) return; const prog = junctionProgress();
    if (j === 2 && d === 'N' && f('bluehouse_done')) return;
    if (d === J.correct) { if (prog === j) { c.set('wj', j + 1); c.sfx('chime'); } return; }
    if (prog > j && d === ({ W: 'E', E: 'W', N: 'S', S: 'N' } as any)[WOODS.junctions[j].correct]) return;
    if (j === 0 && d === 'E') return;
    const L = ['Sương cuộn lại quanh chân. Khi nó tan, bạn lại đứng ở chỗ cũ.', 'Tiếng chuông gió im bặt. Bạn đi mãi, rồi nhận ra mình đang quay về điểm xuất phát.', 'Một con đom đóm đậu lên vai bạn, rồi bay ngược lại. Bạn đi theo nó — về chỗ cũ.'];
    await c.fade(() => { c.warp(J.c.x, J.c.y, 'down'); }, 600); await c.n(L[(j + d.length + S.time) % 3]);
  }; }); return o; })(),
  async locked_cottage(c) { await c.n('Cửa nhà khóa. Qua ô cửa sổ bụi mờ, bạn thấy một chiếc bàn có khung ảnh úp nghiêng.'); },
  async locked_bluehouse(c) { await c.n('Dây leo phủ kín cánh cửa. Ngôi nhà như đang ngủ.'); },
  async bh_jar(c) {
    await c.n('Một chiếc lọ thủy tinh trên bàn cạnh cửa sổ. Nắp có đục mấy lỗ nhỏ — để đom đóm thở.');
    await c.me('Mình đã đục những cái lỗ này. Bằng một chiếc đinh của bố.'); c.set('bh_jar');
    await bhCheck(c);
  },
  async bh_drawing(c) {
    await c.n('Một bức tranh trẻ con ghim trên tường: ngôi nhà xanh, ba người que. Người nhỏ nhất quàng khăn đỏ. Góc tranh có chữ ký: "Wren, 8 tuổi".');
    await c.me('Wren.'); await c.wait(400); await c.me('…Là tên mình.'); c.set('bh_drawing'); c.set('name_known');
    await bhCheck(c);
  },
  async bh_letter(c) {
    await ui.letter('x', { title: 'Thư của ông, chưa bao giờ gửi đi', from: 'nét chữ của The Keeper', date: 'cuối tháng Chín, mười chín năm trước', body: ['Hạnh con,', 'Con bé không chịu nói chuyện từ sau đám tang. Nó bảo đêm bão là lỗi của nó. Ông đã nói với nó cả trăm lần rằng không phải, nhưng nó không tin ông.', 'Elian thì ngồi ở ga cả ngày, nhìn đường ray. Nó không ăn, không ngủ. Ông không biết phải làm gì cho cả hai.', 'Có lẽ đất liền sẽ tốt cho con bé hơn. Chỉ một thời gian thôi. Ông sẽ giữ thư của nó, và để đèn sáng.'] });
    c.set('bh_letter');
    await c.me('Mình không bị bỏ đi. Mọi người đã định cho mình đi một thời gian.');
    await c.me('Chính mình đã quyết định không bao giờ quay lại.');
    await c.mem('w2');
    await bhCheck(c);
  },
  async bh_bed(c) { await c.n('Một chiếc giường nhỏ. Tấm chăn thêu hình một con chim, mũi chỉ đã sờn.'); },
  async bh_dino(c) {
    if (f('bh_dino')) { await c.n('Dino vẫn ngồi đó, mặt quay ra cửa. Chưa ai dặn nó thôi đợi.'); return; }
    await c.n('Dưới chân giường có một con khủng long vải màu rêu. Đường khâu ở bụng không thẳng, nhưng rất chặt.');
    await c.n('Cổ nó quấn một mẩu len đỏ, cắt ra từ đuôi một chiếc khăn.');
    await c.me('Dino. Nó thức canh để mình ngủ.'); c.set('bh_dino');
  },
  async clearing(c) {
    if (f('woods_solved')) return;
    await c.fade(() => { c.memMode(true); c.pan(29, 6.5); S.time = Math.max(S.time, 21 * 60); }, 900);
    c.ghost('mira', 29.5, 6.2, 'down'); c.ghost('noah', 28, 7.6, 'right'); await c.wait(900);
    await c.n('Đêm hai mươi mốt tháng Tám. Mưa vừa tạnh.');
    await c.say('child', 'Mẹ! Mẹ ra đây làm gì? Mẹ đang ốm mà!');
    await c.say('mother', 'Con chạy vào rừng giữa đêm bão, mẹ không ra thì ai ra?');
    await c.say('child', 'Mẹ bảo mẹ muốn thấy đom đóm một lần nữa. Con định bắt đầy một lọ mang về cho mẹ…');
    await c.say('mother', 'Không cần lọ đâu, chim nhỏ. Con nhìn xem.');
    await c.n('Khoảng rừng bừng sáng. Hàng trăm, hàng nghìn đốm sáng nhỏ bay lên từ cỏ ướt, như sao rơi ngược.');
    await c.say('mother', 'Đêm nay là đêm đẹp nhất. Con nhớ giùm mẹ nhé. Nhớ đêm nay thôi, đừng nhớ mấy đêm khác.');
    await c.say('child', 'Con nhớ mà. Con sẽ nhớ mãi.');
    await c.n('Đứa trẻ đã không nhớ. Đứa trẻ chỉ nhớ cơn mưa, căn phòng bệnh, và câu "lỗi tại mình".');
    c.clearGhosts(); await c.wait(800);
    await c.fade(() => { c.memMode(false); c.pan(null); c.set('noah_in_woods'); }, 900);
    await c.mem('w1');
    await c.say('noah', 'Bạn tìm thấy rồi.', 'smile');
    await c.say('noah', 'Mình là Noah. Nhưng trước đây, có người gọi mình là chim nhỏ.');
    await c.me('…Wren.');
    await c.say('noah', 'Ừ. Bạn nhớ ra rồi.', 'smile');
    await c.say('noah', 'Mình đã ở đây suốt. Mình là phần bạn để lại — cái phần chín tuổi, cái phần vẫn tin là tất cả là lỗi của mình.', 'sad');
    await c.say('noah', 'Nhưng giờ thì mình biết rồi. Không phải lỗi của ai cả. Mẹ đã được thấy đom đóm.', 'smile');
    await c.say('noah', 'Bức tranh còn trống một chỗ, bên cạnh ba người. Mình để trống lâu lắm rồi. Bạn có muốn vẽ thêm ai không?');
    const r = await c.choose(['Vẽ thêm một người lớn quàng khăn đỏ — là mình bây giờ.', 'Để bức tranh như cũ. Đó là ngôi nhà của em.']);
    if (r === 0) { c.set('noah_me'); c.score('face'); await PZ.showDrawing(stage(), 'Bốn người trước ngôi nhà xanh.'); await c.say('noah', 'Đẹp ghê. Giờ thì đủ người rồi.', 'smile'); }
    else { c.set('noah_keep'); c.score('release'); await c.say('noah', 'Ừ. Bức tranh này là của ngày xưa. Bạn hãy vẽ bức tranh mới của bạn, ở ngoài kia.', 'smile'); }
    await c.say('noah', 'À, ông bảo đưa cái này cho bạn khi bạn nhớ ra. Ông đang chờ ở ngọn hải đăng.'); c.give('iron_key');
    c.set('woods_solved'); c.area('woods', 'restored'); c.set('noah_done');
    if (f('cafe_done')) c.area('cafe', 'restored');
    c.journal('Tên tôi là Wren. Tôi đã quên tên mình lâu đến mức nghe nó như tên một người lạ. Nhưng khi Noah gọi, tôi quay lại ngay.');
    await chapterCard(5, 'Final', 'A Place for the Forgotten', 'Có người không thể cứu ta, nhưng có thể giúp ta tìm đường về.');
  },

  // ---------------- lighthouse / final
  async iron_gate(c) {
    if (!has('iron_key')) { await c.n('Cổng sắt khóa chặt. Trên đỉnh tháp, ngọn đèn vẫn quay.'); return; }
    c.take('iron_key'); c.set('gate_open'); c.area('lighthouse', 'remembered'); c.sfx('door'); await c.n('Ổ khóa gỉ sét, nhưng chìa khóa xoay một vòng là mở. Cổng sắt rít lên rồi lặng im.');
  },
  async locked_lighthouse(c) { await c.n('Cửa ngọn hải đăng đóng. Phải qua được cổng sắt trước đã.'); },
  async lh_desk(c) { await c.n('Hàng trăm lá thư, buộc thành từng xấp bằng dây gai. Phong bì nào cũng có hình một con chim nhỏ. Không lá thư nào có tem.'); if (f('final_talk')) await c.me('Mười chín năm. Mình đã viết nhiều như vậy sao.'); },
  async final(c) {
    if (f('ending_seen')) { await c.say('keeper', 'Ông vẫn ở đây. Đèn vẫn sáng.', 'smile'); return; }
    if (!f('final_talk')) {
      c.set('final_talk'); c.set('final_started');
      await c.say('keeper', 'Cháu lên đến đây rồi.', 'smile');
      await c.say('keeper', 'Ông thắp ngọn đèn này mỗi đêm, mười chín năm. Ông không biết cháu có nhìn thấy không.');
      const r = await c.choose(['Ông là ông của cháu.', 'Ông đã gửi tấm bưu thiếp?']);
      if (r === 0) await c.say('keeper', 'Ông ngoại. Người đóng dấu lên những phong bì — như cháu viết trong thư đấy.', 'smile');
      else await c.say('keeper', 'Có lẽ. Hoặc có lẽ cháu tự gửi cho mình. Ở hòn đảo này, hai việc ấy không khác nhau mấy đâu.', 'smile');
      await c.say('keeper', 'Hòn đảo này không có ngoài kia đâu, Wren. Nó là nơi cháu để lại mọi thứ.');
      await c.say('keeper', 'Một người bố chờ ở sân ga. Một người mẹ cắm hoa mà không nhớ vì sao. Một đứa trẻ chín tuổi vẽ mãi một ngôi nhà. Một người thủ thư xóa những trang sách theo lời nhờ của một đứa bé.', 'sad');
      await c.say('keeper', 'Và một ông già giữ những lá thư cháu không bao giờ gửi.');
      await c.say('keeper', 'Ông không cứu được cháu. Không ai cứu được ai cả. Ông chỉ có thể để đèn sáng, cho cháu tìm đường về.');
      await c.say('keeper', 'Còn một lá thư cuối. Cháu viết nó năm chín tuổi, trước khi lên tàu, và nhờ ông giữ. Mực nhòe rồi. Chỉ cháu mới đọc được.');
      await PZ.finalLetter();
      await c.mem('l1'); c.area('lighthouse', 'restored');
      await c.n('Bạn gấp lá thư lại. Ngọn đèn sau lưng quay thêm một vòng, rồi một vòng nữa.');
    }
    await c.say('keeper', 'Giờ cháu muốn làm gì?');
    const helped = ['cafe_done', 'ch1_done', 'ch2_done', 'rowan_done', 'noah_done'].filter(k => f(k)).length;
    const letters = ['L1', 'L2', 'L3', 'L4', 'L5'].filter(k => f('got_' + k)).length;
    const canRemember = S.memories.length >= 13 && S.score.face >= 2;
    const canKeep = helped >= 5 && letters >= 3 && S.score.avoid === 0;
    const r = await c.choose([
      { text: 'Ở lại một thời gian. Giúp những người ở đây, và nhớ.', disabled: !canRemember, hint: canRemember ? '' : 'Bạn chưa đủ dũng cảm để ở lại cùng tất cả ký ức (cần nhiều ký ức hơn, và đối diện nhiều hơn).' },
      { text: 'Đi chuyến phà sáng mai. Mang theo những gì cần mang.' },
      { text: 'Nhận chìa khóa bưu điện. Thắp đèn thay ông.', disabled: !canKeep, hint: canKeep ? '' : 'Bạn chưa đủ gắn bó với hòn đảo (đọc nhiều thư hơn, giúp mọi người, không trốn tránh).' },
      { text: 'Xin được quên. Tất cả.' },
    ]);
    const id = ['remember', 'letgo', 'keeper', 'forgotten'][r];
    if (id === 'remember') await c.say('keeper', 'Vậy thì ở lại đi. Ông sẽ dạy cháu pha trà gừng. Bố cháu thích uống đậm.', 'smile');
    if (id === 'letgo') await c.say('keeper', 'Phà sẽ đến lúc bình minh. Đừng ngoái lại nhiều quá, nhưng ngoái lại một lần thì được.', 'smile');
    if (id === 'keeper') await c.say('keeper', 'Ông biết mà. Cháu luôn là đứa trẻ giữ thư cẩn thận nhất.', 'smile');
    if (id === 'forgotten') { await c.say('keeper', 'Nếu đó là điều cháu cần.', 'sad'); await c.say('keeper', 'Ông sẽ vẫn để đèn sáng. Đề phòng thôi.', 'sad'); }
    await runEnding(c, id);
  },
  async fish(c) {
    if (f('fish_day') === S.day) { await c.n('Hôm nay câu đủ rồi. Biển cũng cần nghỉ.'); return; }
    c.set('fish_day', S.day); await c.n('Bạn thả dây câu xuống làn nước sẫm màu, rồi ngồi chờ…'); c.sfx('splash'); S.time += 20;
    if (!f('bottle_caught') && S.day >= 2) { c.set('bottle_caught'); c.give('bottle'); await c.n('Dây câu căng lên. Bạn kéo lên một chiếc chai thủy tinh, nút gỗ còn nguyên.'); await c.letter('bottle'); return; }
    const L = ['Một con cá bạc lấp lánh cắn câu, nhìn bạn một lúc, rồi bạn thả nó về.', 'Không có gì cắn câu. Nhưng bạn cũng không vội.', 'Bạn câu được một chiếc lá. Nó đã trôi từ đâu đó rất xa.'];
    await c.n(L[S.day % 3]);
  },
  ...Object.fromEntries(['bench_plaza', 'bench_pier', 'bench_beach'].map(id => [id, async (c: Ctx) => {
    const r = await c.choose(['Ngồi một lúc', 'Ngồi đến khi trời tối', 'Thôi']); if (r === 2) return;
    const q = QUIET[((f('quiet_i') as number) || 0) % QUIET.length]; c.set('quiet_i', ((f('quiet_i') as number) || 0) + 1);
    await c.fade(() => { if (r === 1 && (hr() < 20 && hr() >= 5)) S.time = 20 * 60 + 30; else S.time = (S.time + 60) % 1440; }, 900);
    await c.n(q);
    if (!f('quiet_journal')) { c.set('quiet_journal'); c.journal('Tôi ngồi trên ghế đá, không làm gì cả. Lần cuối tôi làm vậy là khi nào? Tôi không nhớ. Có lẽ đó cũng là một thứ tôi đã đánh mất.'); }
  }])),
  async sign_plaza(c) { await c.n('↑ Thư viện · Ngọn hải đăng   ← Ga Lặng   → Quán Lặng · Tiệm hoa   ↓ Bến cũ'); await c.n('Ai đó đã khắc thêm một dòng nhỏ dưới chân cột: "W. đã ở đây."'); },
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(i => [`shell_${i}`, async (c: Ctx) => { giveItem('shell_' + i); audio.sfxPlay('item'); ui.toast('Nhặt được · Vỏ sò', 'item', icon('shell')); const n = S.items.filter(x => x.startsWith('shell_')).length; if (n === 1) await c.me('Một vỏ sò hồng nhạt. Tay mình tự cúi xuống nhặt, như một thói quen cũ.'); if (n === 3 && f('noah_met')) await c.me('Noah có lẽ sẽ thích mấy cái này.'); }])),
};

function stage() { return { blue: !!f('noah_blue'), yellow: !!f('noah_yellow'), red: !!f('noah_red'), me: !!f('noah_me'), shells: (f('shells_n') as number) || 0 }; }
async function checkCh3(c: Ctx) {
  if (S.chapter === 3 && f('rowan_done') && f('noah_ready')) {
    await chapterCard(4, 'Chapter 4', 'The Place We Left Behind', 'Ký ức tuổi thơ có thể trở lại qua những chi tiết rất nhỏ.');
    await c.me('Đợi trời tối. Rồi vào rừng.');
  } else if (S.chapter === 3 && f('rowan_done') && !f('noah_ready')) await c.me('Noah vẫn còn thiếu màu cho bức tranh.');
  else if (S.chapter === 3 && f('noah_ready') && !f('rowan_done')) await c.me('Nhưng trước đó, mình muốn biết điều Rowan đã xóa.');
}
async function bhCheck(c: Ctx) {
  if (f('bh_jar') && f('bh_drawing') && f('bh_letter') && !f('bluehouse_done')) {
    c.set('bluehouse_done');
    await c.me('Cái lọ thủy tinh… Đêm đó mình mang nó vào rừng. Khoảng rừng có đom đóm ở phía bắc. Tiếng chuông gió đã đổi hướng.');
  }
}

async function runEnding(c: Ctx, id: string) {
  c.set('ending_seen', id); c.set('ending_' + id); saveGame();
  await ui.fade(true, 1600);
  const E = ENDINGS[id]; const epi: string[] = [];
  epi.push(f('elian_released') ? 'Elian giờ ngồi trước hiên nhà mình. Thỉnh thoảng ông vẫn xem đồng hồ — nhưng chỉ để biết mấy giờ.' : 'Elian vẫn ngồi ở sân ga, tay cầm chiếc đồng hồ đã chạy lại. Ông không chờ một chuyến tàu nữa — ông chỉ thích nghe tiếng tích tắc.');
  epi.push(f('mira_face') ? 'Mỗi sáng, Mira cắm hai bó hoa. Một bó trên quầy, một bó mang ra ga.' : 'Tấm ảnh trên quầy của Mira vẫn úp xuống. Nhưng bó hoa mỗi sáng của cô giờ đã đủ ba bông.');
  epi.push({ restore: 'Sổ đăng bạ tập IX nằm trên giá đọc, đủ trang. Rowan thôi xóa sách — ông chuyển sang sửa gáy.', close: 'Sổ đăng bạ tập IX nằm ở ngăn dưới cùng, không khóa. Rowan bảo thế là đủ.', burn: 'Trên giá đọc của thư viện có một khoảng trống. Rowan lau bụi nó mỗi sáng.' }[f('rowan_choice') as string] || '');
  epi.push(f('noah_me') ? 'Bức tranh của Noah giờ treo ở bưu điện: bốn người trước một ngôi nhà xanh, và rất nhiều đom đóm.' : 'Noah vẫn vẽ ngôi nhà xanh. Giờ cậu vẽ thêm đom đóm — rất nhiều, rất nhiều đom đóm.');
  if (f('shells_given')) epi.push('Ở góc bức tranh có mấy vỏ sò nhỏ. Không ai nhớ ai đã vẽ chúng.');
  if (f('bh_dino')) epi.push('Con khủng long vải được đặt lên bậu cửa sổ nhà xanh. Từ đó nó nhìn thấy cả rừng, cả đường ray.');
  const mins = Math.round(S.playMs / 60000);
  const stats = `${S.memories.length}/17 mảnh ký ức · ${S.day} ngày trên đảo · ${mins} phút · đối diện ${S.score.face} · buông bỏ ${S.score.release}`;
  musicOv = id === 'forgotten' ? 'night' : id === 'letgo' ? 'title' : 'lighthouse';
  W.scene.start('ending', { id, epi: epi.filter(Boolean), stats, dawn: id === 'letgo' || id === 'remember' });
  void E; void c;
}
