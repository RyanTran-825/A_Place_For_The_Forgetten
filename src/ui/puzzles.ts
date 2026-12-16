import { ui, el, esc, $ } from './ui';
import { audio } from '../systems/audio';
import { S, has } from '../systems/state';
import { ITEMS } from '../data/story';
import { buildCharSheet, CHARS, FW, FH } from '../art/characters';
import { buildBuildings } from '../art/props';

function shell(title: string, sub: string, body: string): HTMLElement {
  return el('div', 'paper pz', `<h3>${esc(title)}</h3><div class="sub">${esc(sub)}</div>${body}<div class="msg"></div>
  <div class="row" style="justify-content:space-between;margin-top:calc(var(--u)*6)"><button class="btn light" data-x="cancel">Để sau</button><button class="btn" data-x="ok">Xác nhận</button></div>`);
}
function run(p: HTMLElement, check: () => boolean | string, onWin?: () => void): Promise<boolean> {
  return new Promise(res => {
    let won = false;
    const pr = ui.modal(p, { closeKeys: ['Escape'], clickClose: false });
    pr.then(() => res(won));
    ($('[data-x=cancel]', p)).onclick = () => (p as any)._close();
    ($('[data-x=ok]', p)).onclick = () => {
      const r = check();
      if (r === true) { won = true; audio.sfxPlay('confirm'); onWin?.(); setTimeout(() => (p as any)._close(), 500); }
      else { audio.sfxPlay('fail'); $('.msg', p).textContent = typeof r === 'string' ? r : 'Có gì đó chưa đúng.'; p.querySelector('.pz')?.classList.add('bad'); }
    };
  });
}
function cycler(container: HTMLElement, opts: string[], init = -1) {
  let i = init; const b = el('button', 'opt', i < 0 ? '— chọn —' : esc(opts[i])); container.appendChild(b);
  b.onclick = () => { i = (i + 1) % opts.length; b.innerHTML = esc(opts[i]); b.classList.add('on'); audio.sfxPlay('select'); };
  return () => i;
}

// 1. Café: the Sunday table
export function cafeTable(): Promise<boolean> {
  const cups = ['Trà gừng', 'Cà phê sữa', 'Ca cacao, hai viên kẹo dẻo'];
  const p = shell('Bàn Chủ nhật', 'Odette không còn nhớ mỗi người ngồi đâu. Lá thư của "M." có thể giúp.', `
    <div class="clue">"…Anh ấy luôn đòi ngồi sát cửa sổ để nhìn tàu chạy. Mình thì ngồi cạnh bình hoa, quen rồi. Còn con chim nhỏ phải ngồi giữa hai người — để không ai phải với tay xa mới chạm được con." — M.</div>
    <div class="ptable" id="seats"><span class="tm">Cửa sổ</span><span></span><span class="tm">Ghế giữa</span><span></span><span class="tm">Bình hoa</span><span></span></div>`);
  const cells = [...p.querySelectorAll('#seats > span:not(.tm)')] as HTMLElement[];
  const get = cells.map(c => cycler(c, cups));
  return run(p, () => { const v = get.map(g => g()); if (v.includes(-1)) return 'Còn chiếc ghế chưa có tách.'; return (v[0] === 0 && v[1] === 2 && v[2] === 1) || 'Odette lắc đầu: "Hình như không phải vậy…"'; });
}

// 2. Station timetable
export function timetable(): Promise<boolean> {
  const dests = ['Bến phà (tàu thư)', 'Đất liền', 'Đồi Hải Đăng', 'Chuyến về ga'];
  const clues = ['ticket1', 'ticket2', 'ticket3'].filter(has).map(t => `<div class="clue">${esc(ITEMS[t].desc)}</div>`).join('');
  const p = shell('Bảng giờ tàu', 'Những tấm biển bị gió thổi lộn xộn. Hãy xếp lại điểm đến cho từng chuyến.', `${clues}
    <div class="clue">Tấm biển dưới mái hiên: "Chuyến cuối ngày luôn trở về ga."</div>
    <div class="ptable" id="tt">${['05:50', '06:40', '12:15', '18:30'].map(t => `<span class="tm">${t}</span><span></span>`).join('')}</div>`);
  const cells = [...p.querySelectorAll('#tt > span:not(.tm)')] as HTMLElement[];
  const get = cells.map(c => cycler(c, dests));
  return run(p, () => { const v = get.map(g => g()); if (v.includes(-1)) return 'Vẫn còn chuyến chưa có điểm đến.'; return (v.join() === '0,1,2,3') || 'Kim đồng hồ rung lên rồi đứng yên.'; });
}

// 3. Bouquet
export function bouquet(): Promise<boolean> {
  const fl = [['luuly', 'Lưu ly xanh'], ['hong', 'Hồng đỏ'], ['cuc', 'Cúc trắng'], ['oaihuong', 'Oải hương'], ['maoluong', 'Hoa vàng ven rừng'], ['huongduong', 'Hướng dương']];
  const pages = ['diary1', 'diary2', 'diary3'].filter(has).map(t => `<div class="clue">${esc(ITEMS[t].desc)}</div>`).join('');
  const p = shell('Bó hoa của Mira', 'Chọn đúng ba bông cho bó hoa cô cắm mỗi ngày mà không nhớ vì sao.', `${pages}<div class="row" id="fl" style="margin-top:calc(var(--u)*5)">${fl.map(f => `<button class="opt" data-f="${f[0]}">${f[1]}</button>`).join('')}</div>`);
  const sel = new Set<string>();
  p.querySelectorAll('#fl button').forEach(b => (b as HTMLElement).onclick = () => { const k = (b as HTMLElement).dataset.f!; if (sel.has(k)) sel.delete(k); else sel.add(k); b.classList.toggle('on', sel.has(k)); audio.sfxPlay('select'); });
  return run(p, () => { if (sel.size !== 3) return 'Bó hoa cần đúng ba loại.'; return (sel.has('luuly') && sel.has('cuc') && sel.has('maoluong')) || 'Mira nhìn bó hoa, ngập ngừng: "Không… không phải những bông này."'; });
}

// Family photo canvas (used by photo puzzle and memories)
let photoCache: HTMLCanvasElement | null = null;
export function familyPhoto(): HTMLCanvasElement {
  if (photoCache) return photoCache;
  const W = 112, H = 112; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#cfe0e6'); g.addColorStop(1, '#f1e6cc'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#86a46a'; x.fillRect(0, 84, W, 28);
  const bh = buildBuildings().b_bluehouse.c; x.drawImage(bh, 0, 0, bh.width, bh.height, 6, 2, 100, 100);
  const fig = (name: string, dx: number, dy: number) => { const s = buildCharSheet(CHARS[name]); x.drawImage(s, 0, 0, FW, FH, dx, dy, FW * 1.6, FH * 1.6); };
  fig('elian', 24, 64); fig('mira', 64, 64); fig('noah', 45, 70);
  const img = x.getImageData(0, 0, W, H); const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const r = d[i], gg = d[i + 1], b = d[i + 2]; d[i] = Math.min(255, r * 0.75 + gg * 0.2 + 25); d[i + 1] = Math.min(255, gg * 0.75 + r * 0.1 + 15); d[i + 2] = Math.min(255, b * 0.65 + 10); }
  x.putImageData(img, 0, 0); photoCache = c; return c;
}

// 4. Photo restore (rotate pieces)
export function photoPuzzle(): Promise<boolean> {
  const src = familyPhoto(); const half = src.width / 2;
  const p = shell('Tấm ảnh bị xé', 'Ghép bốn mảnh lại. Nhấn vào một mảnh để xoay nó.', `<div class="photo" id="ph"></div>`);
  const rot = [1, 2, 3, 1]; const box = $('#ph', p);
  for (let i = 0; i < 4; i++) {
    const cv = document.createElement('canvas'); cv.width = half; cv.height = half; cv.getContext('2d')!.drawImage(src, (i % 2) * half, Math.floor(i / 2) * half, half, half, 0, 0, half, half);
    cv.style.transform = `rotate(${rot[i] * 90}deg)`; cv.onclick = () => { rot[i] = (rot[i] + 1) % 4; cv.style.transform = `rotate(${rot[i] * 90}deg)`; audio.sfxPlay('select'); }; box.appendChild(cv);
  }
  return run(p, () => rot.every(r => r === 0) || 'Các mép ảnh vẫn chưa khớp.');
}

// 5. Register: order events
export function registerOrder(): Promise<boolean> {
  const items = [
    { k: 2, t: '"Đêm 21 tháng Tám: bão. Bé Wren mất tích trong rừng phía tây bắc. Người mẹ đi tìm."' },
    { k: 4, t: '"Ngày 14 tháng Chín: bé Wren lên chuyến 6:40 ra Đất liền, ở với dì. Ông Elian ở lại ga."' },
    { k: 1, t: '"Tháng Tư: bác sĩ Hale đến khám cho bà Mira tại ngôi nhà xanh."' },
    { k: 3, t: '"Ngày 2 tháng Chín: bà Mira qua đời. Đám tang nhỏ, có hoa lưu ly."' },
  ];
  const p = shell('Sổ đăng bạ, tập IX', 'Bốn trang bị xé. Xếp chúng lại theo đúng thứ tự thời gian.', `<div class="orderlist" id="ol"></div>`);
  const ol = $('#ol', p);
  const render = () => { ol.innerHTML = items.map((it, i) => `<div class="it"><span class="n">${i + 1}</span><span class="t">${esc(it.t)}</span><button data-u="${i}">▲</button><button data-d="${i}">▼</button></div>`).join('');
    ol.querySelectorAll('[data-u]').forEach(b => (b as HTMLElement).onclick = () => { const i = +(b as HTMLElement).dataset.u!; if (i > 0) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; render(); audio.sfxPlay('page'); } });
    ol.querySelectorAll('[data-d]').forEach(b => (b as HTMLElement).onclick = () => { const i = +(b as HTMLElement).dataset.d!; if (i < items.length - 1) { [items[i + 1], items[i]] = [items[i], items[i + 1]]; render(); audio.sfxPlay('page'); } }); };
  render();
  return run(p, () => items.every((it, i) => it.k === i + 1) || 'Thứ tự này không khớp với ngày tháng.');
}

// 6. Contradiction with Rowan
export function contradiction(): Promise<boolean> {
  return new Promise(res => {
    const sents = [
      { t: 'Tháng Tám năm ấy có một cơn bão lớn.', ok: false, r: 'Rowan: "Biên bản ghi bão cấp bảy. Câu này đúng."' },
      { t: 'Đứa trẻ chạy vào rừng giữa đêm.', ok: false, r: 'Rowan: "Đúng. Cả cuốn băng cũng nói vậy."' },
      { t: 'Người mẹ đi theo, và hai mẹ con được tìm thấy lúc gần sáng.', ok: false, r: 'Rowan: "Đúng, an toàn. Biên bản ghi rõ."' },
      { t: 'Vì đêm ấy, người mẹ đổ bệnh — đứa trẻ là nguyên nhân.', ok: true, r: '' },
    ];
    const ev = [has('doctor_note') ? `<div class="clue"><b>Phiếu khám tháng Tư:</b> ${esc(ITEMS.doctor_note.desc)}</div>` : '', has('diary3') ? `<div class="clue"><b>Nhật ký Mira:</b> ${esc(ITEMS.diary3.desc)}</div>` : `<div class="clue"><b>Sổ đăng bạ:</b> Tháng Tư — bác sĩ Hale đến khám cho bà Mira.</div>`].join('');
    const p = el('div', 'paper pz', `<h3>Lời kể của Rowan</h3><div class="sub">"Đây là câu chuyện tôi đã giữ lại. Nếu cháu nghĩ có chỗ sai, hãy chỉ ra." Nhấn vào câu mà bằng chứng phủ nhận.</div>
      <div class="clue" style="font-size:calc(var(--u)*10);line-height:1.6">${sents.map((s, i) => `<span class="sent" data-i="${i}">${esc(s.t)}</span> `).join('')}</div>
      <div class="ev">${ev}</div><div class="msg"></div><div class="row" style="justify-content:flex-start"><button class="btn light" data-x="cancel">Để sau</button></div>`);
    let won = false;
    ui.modal(p, { closeKeys: ['Escape'], clickClose: false }).then(() => res(won));
    ($('[data-x=cancel]', p)).onclick = () => (p as any)._close();
    p.querySelectorAll('.sent').forEach(sp => (sp as HTMLElement).onclick = () => {
      const s = sents[+(sp as HTMLElement).dataset.i!];
      if (s.ok) { won = true; audio.sfxPlay('confirm'); (sp as HTMLElement).style.textDecoration = 'line-through'; $('.msg', p).textContent = 'Mira đã bệnh từ tháng Tư — bốn tháng trước đêm bão.'; setTimeout(() => (p as any)._close(), 1600); }
      else { audio.sfxPlay('fail'); sp.classList.remove('bad'); void (sp as HTMLElement).offsetWidth; sp.classList.add('bad'); $('.msg', p).textContent = s.r; }
    });
  });
}

// 7. Final letter: fill in blanks from memory
export function finalLetter(): Promise<boolean> {
  return new Promise(res => {
    const parts: (string | { ans: string })[] = [
      'Gửi mình khi lớn. Mình là Wren, chín tuổi. Mai mình đi chuyến ', { ans: '6 giờ 40' }, '. Mình đã hứa với bố là sẽ về chuyến sau, nhưng mình không chắc nữa. ',
      'Nếu mình quên hết, thì nhớ giùm mình mấy điều: mẹ thích hoa ', { ans: 'lưu ly' }, ' vì nó màu biển lúc sáng sớm. Nhà mình sơn màu ', { ans: 'xanh' }, ', bố sơn mỗi mùa xuân. ',
      'Và đêm bão không phải là đêm tồi tệ nhất. Đó là đêm mẹ được thấy ', { ans: 'đom đóm' }, ' lần cuối. Mẹ đã cười. ',
      'Nếu cậu đọc được thư này, thì về nhà đi. Ông sẽ để ', { ans: 'đèn' }, ' sáng.',
    ];
    const words = ['6 giờ 40', '12 giờ 15', 'lưu ly', 'hồng đỏ', 'xanh', 'vàng', 'đom đóm', 'mưa rào', 'đèn', 'cửa'];
    const blanks = parts.filter(x => typeof x !== 'string') as { ans: string }[];
    let cur = 0; const filled: string[] = [];
    const p = el('div', 'paper pz', `<h3>Lá thư dưới ngọn đèn</h3><div class="sub">Mực đã nhòe. Những chữ còn thiếu, chỉ người viết mới nhớ. Chọn từ phù hợp cho từng chỗ trống.</div>
      <div class="clue" id="lt" style="font-size:calc(var(--u)*10);line-height:1.55"></div><div class="row" id="wd"></div><div class="msg"></div>`);
    const lt = $('#lt', p), wd = $('#wd', p);
    const render = () => { let bi = 0; lt.innerHTML = parts.map(x => { if (typeof x === 'string') return esc(x); const i = bi++; return `<span class="blank ${i === cur ? 'cur' : ''}">${esc(filled[i] || '   ')}</span>`; }).join(''); };
    wd.innerHTML = words.map(w => `<button class="opt" data-w="${esc(w)}">${esc(w)}</button>`).join('');
    render();
    let won = false; ui.modal(p, { closeKeys: [], clickClose: false }).then(() => res(won));
    wd.querySelectorAll('button').forEach(b => (b as HTMLElement).onclick = () => {
      const w = (b as HTMLElement).dataset.w!;
      if (w === blanks[cur].ans) { filled[cur] = w; cur++; audio.sfxPlay('select'); render(); $('.msg', p).textContent = '';
        if (cur >= blanks.length) { won = true; audio.sfxPlay('memory'); $('.msg', p).textContent = ''; wd.innerHTML = '<button class="btn" id="fl_ok">Gấp lá thư lại</button>'; ($('#fl_ok', p)).onclick = () => (p as any)._close(); }
      } else { audio.sfxPlay('fail'); b.classList.remove('bad'); void (b as HTMLElement).offsetWidth; b.classList.add('bad'); $('.msg', p).textContent = 'Không phải chữ này. Thử nhớ lại.'; }
    });
  });
}

// Noah's drawing
export function drawingCanvas(stage: { blue: boolean; yellow: boolean; red: boolean; me: boolean; shells: number }): HTMLCanvasElement {
  const W = 160, H = 100; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!;
  x.fillStyle = '#f6f0e2'; x.fillRect(0, 0, W, H);
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) - 0.5; };
  const wob = (pts: number[][], col: string, w = 1.6, close = false) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); pts.forEach((p, i) => { const px = p[0] + r() * 1.4, py = p[1] + r() * 1.4; i ? x.lineTo(px, py) : x.moveTo(px, py); }); if (close) x.closePath(); x.stroke(); };
  const scribble = (x0: number, y0: number, w: number, h: number, col: string) => { x.strokeStyle = col; x.lineWidth = 1.4; x.globalAlpha = 0.75; x.beginPath(); for (let i = 0; i < w + h; i += 3) { x.moveTo(x0 + Math.max(0, i - h), y0 + Math.min(h, i)); x.lineTo(x0 + Math.min(w, i), y0 + Math.max(0, i - w)); } x.stroke(); x.globalAlpha = 1; };
  x.fillStyle = '#a8c06e'; x.globalAlpha = 0.25; x.fillRect(0, 78, W, 22); x.globalAlpha = 1;
  if (stage.blue) scribble(44, 40, 46, 36, '#6f93b3');
  wob([[44, 40], [90, 40], [90, 76], [44, 76]], '#4b4b55', 1.6, true); wob([[40, 42], [67, 18], [94, 42]], '#4b4b55', 1.6);
  if (stage.red) scribble(50, 24, 30, 14, '#c2453d');
  wob([[62, 76], [62, 60], [72, 60], [72, 76]], '#4b4b55'); wob([[50, 48], [58, 48], [58, 56], [50, 56]], '#4b4b55', 1.3, true); wob([[76, 48], [84, 48], [84, 56], [76, 56]], '#4b4b55', 1.3, true);
  if (stage.yellow) { x.fillStyle = '#f2cc5a'; x.beginPath(); x.arc(136, 16, 8, 0, 7); x.fill(); for (let i = 0; i < 14; i++) { x.globalAlpha = 0.8; x.fillRect(10 + ((i * 37) % 140), 10 + ((i * 23) % 50), 2, 2); } x.globalAlpha = 1; }
  const person = (px: number, h: number, scarf: boolean, col = '#3a3440') => { x.strokeStyle = col; x.lineWidth = 1.5; x.beginPath(); x.arc(px, 92 - h, h * 0.16, 0, 7); x.stroke(); wob([[px, 92 - h * 0.84], [px, 92 - h * 0.35]], col); wob([[px - 5, 92 - h * 0.65], [px, 92 - h * 0.7], [px + 5, 92 - h * 0.65]], col); wob([[px - 4, 92], [px, 92 - h * 0.35], [px + 4, 92]], col); if (scarf && stage.red) wob([[px - 3, 92 - h * 0.8], [px + 3, 92 - h * 0.8], [px + 3, 92 - h * 0.62]], '#c2453d', 2.2); };
  person(108, 34, false); person(128, 32, false); person(118, 20, true);
  if (stage.me) person(146, 34, true, '#5a4a6a');
  for (let i = 0; i < Math.min(stage.shells, 6); i++) { x.fillStyle = '#e8b8a8'; x.beginPath(); x.arc(12 + i * 8, 94, 2.4, Math.PI, 0); x.fill(); }
  return c;
}
export function showDrawing(stage: Parameters<typeof drawingCanvas>[0], caption: string): Promise<void> {
  const cv = drawingCanvas(stage); cv.className = 'drawing';
  const p = el('div', 'paper pz', `<h3>Bức tranh của Noah</h3><div class="sub">${esc(caption)}</div>`); p.appendChild(cv);
  p.appendChild(el('div', 'close-hint', 'E · đóng'));
  return ui.modal(p, { clickClose: true });
}
export { S };
