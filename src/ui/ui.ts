import { S, settings, saveSettings, AreaState } from '../systems/state';
import { audio } from '../systems/audio';
import { ITEMS, MEMORIES, LETTERS, Letter } from '../data/story';
import { icon } from '../art/icons';
import { buildPortrait } from '../art/characters';
import { AREAS, MW, MH } from '../world/layout';
import { installFrames } from './frames';

const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
function el(tag: string, cls = '', html = ''): HTMLElement { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
export function esc(s: string) { return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)); }

export const NAMES: Record<string, string> = { keeper: 'The Keeper', elian: 'Elian', mira: 'Mira', noah: 'Noah', rowan: 'Rowan', odette: 'Odette', player: 'Bạn', child: 'Đứa trẻ', mother: 'Người mẹ', father: 'Người cha' };
const portraitCache: Record<string, string> = {};
function portrait(who: string, mood: 'neutral' | 'sad' | 'smile') {
  const k = who + mood; if (!portraitCache[k]) portraitCache[k] = buildPortrait(who, mood).toDataURL(); return portraitCache[k];
}

type KeyFn = (k: string, e: KeyboardEvent) => boolean | void;
class UI {
  root!: HTMLElement; layer!: HTMLElement; keyStack: KeyFn[] = []; mapImg = ''; goalsFn: () => { text: string; done: boolean; ch: string }[] = () => [];
  dlgOpen = false; modalCount = 0; onSave?: () => Promise<boolean>; onQuit?: () => void; menuOpen = false;

  init(root: HTMLElement) {
    this.root = root; installFrames();
    root.innerHTML = `<div id="hud" class="hidden fr-night"><div class="area"></div><div class="time"><span class="orb"></span><span class="t"></span></div></div>
      <div id="hint" class="hidden"><b>WASD</b> đi · <b>Shift</b> chạy · <b>E</b> tương tác<br><b>J</b> nhật ký · <b>I</b> túi đồ · <b>M</b> bản đồ · <b>Esc</b> tạm dừng</div>
      <div id="goal" class="hidden fr-slip"></div><div id="prompt" class="hidden fr-night"></div><div id="toasts"></div><div id="layer"></div><div id="fade"></div><div id="cine"></div>`;
    this.layer = $('#layer', root);
    window.addEventListener('keydown', e => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (['ArrowUp', 'ArrowDown', ' ', 'Tab'].includes(e.key) && this.keyStack.length) e.preventDefault();
      for (let i = this.keyStack.length - 1; i >= 0; i--) { const r = this.keyStack[i](k, e); if (r !== false) { e.stopPropagation(); return; } }
    }, true);
  }
  pushKeys(f: KeyFn) { this.keyStack.push(f); return () => { this.keyStack = this.keyStack.filter(x => x !== f); }; }
  blocking() { return this.keyStack.length > 0; }

  // ---------------- HUD
  showHud(v: boolean) { for (const id of ['#hud', '#hint', '#goal']) $(id, this.root).classList.toggle('hidden', !v || (id === '#hint' && !settings.showHints)); }
  setHud(area: string, day: number, time: number, night: boolean) {
    $('#hud .area', this.root).textContent = area;
    const h = Math.floor(time / 60) % 24, m = Math.floor(time % 60);
    $('#hud .t', this.root).textContent = `${day === 0 ? 'Đêm đầu tiên' : 'Ngày ' + day} · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    $('#hud .orb', this.root).classList.toggle('moon', night);
  }
  setGoal(t: string | null) { const g = $('#goal', this.root); if (g.textContent !== (t || '')) g.textContent = t || ''; g.style.visibility = t ? 'visible' : 'hidden'; }
  prompt(t: string | null) { const p = $('#prompt', this.root); if (!t) { p.classList.add('hidden'); return; } p.innerHTML = `<b>E</b>${esc(t)}`; p.classList.remove('hidden'); }
  toast(text: string, kind: 'item' | 'mem' | 'info' = 'info', ic?: string) {
    const t = el('div', 'toast fr-slip' + (kind === 'mem' ? ' mem' : '')); if (ic) { const i = document.createElement('img'); i.src = ic; t.appendChild(i); }
    t.appendChild(document.createTextNode(text)); const box = $('#toasts', this.root); box.appendChild(t); while (box.children.length > 4) box.firstElementChild!.remove(); setTimeout(() => t.remove(), 4000);
  }
  hideHintsAfter() { setTimeout(() => $('#hint', this.root).style.opacity = '0', 30000); }

  // ---------------- dialogue
  say(who: string | null, text: string, mood: 'neutral' | 'sad' | 'smile' = 'neutral', style: '' | 'narr' | 'think' = ''): Promise<void> {
    return new Promise(res => {
      let d = $('#dlg', this.root);
      if (!d) { d = el('div', 'pe'); d.id = 'dlg'; d.innerHTML = `<img class="por"><div class="body"><div class="name"></div><div class="txt"></div></div><div class="more">▼</div>`; this.root.insertBefore(d, $('#layer', this.root)); }
      this.dlgOpen = true;
      d.className = 'pe fr-night ' + (style || (who ? '' : 'narr'));
      const por = $('.por', d) as HTMLImageElement;
      const showPor = who && who !== 'player' && who !== 'child' && who !== 'mother' && who !== 'father' && NAMES[who];
      if (showPor) { por.src = portrait(who!, mood); por.classList.remove('none'); } else por.classList.add('none');
      $('.name', d).textContent = who ? (NAMES[who] || who) : '';
      const tx = $('.txt', d); const more = $('.more', d); more.style.visibility = 'hidden';
      const speed = [42, 26, 14, 0][settings.textSpeed] ?? 14;
      let i = 0, done = speed === 0; tx.textContent = done ? text : '';
      let timer: number | null = null;
      const finish = () => { done = true; if (timer) clearInterval(timer); tx.textContent = text; more.style.visibility = 'visible'; };
      if (!done) { timer = window.setInterval(() => { i++; tx.textContent = text.slice(0, i); if (i % 2 === 0 && text[i] !== ' ') audio.sfxPlay('blip'); if (i >= text.length) finish(); }, speed); } else finish();
      const adv = () => { if (!done) { finish(); return; } off(); d.onclick = null; res(); };
      const off = this.pushKeys(k => { if (k === ' ' || k === 'e' || k === 'Enter') { adv(); return true; } if (k === 'Escape') { adv(); return true; } return true; });
      d.onclick = adv;
    });
  }
  closeDialogue() { const d = $('#dlg', this.root); if (d) d.remove(); this.dlgOpen = false; }
  choose(opts: { text: string; disabled?: boolean; hint?: string }[]): Promise<number> {
    return new Promise(res => {
      const box = el('div'); box.id = 'choices'; this.root.insertBefore(box, $('#layer', this.root));
      let sel = opts.findIndex(o => !o.disabled); if (sel < 0) sel = 0;
      const btns = opts.map((o, i) => { const b = el('button', '', esc(o.text) + (o.hint ? `<small>${esc(o.hint)}</small>` : '')) as HTMLButtonElement; b.disabled = !!o.disabled; b.style.animationDelay = i * 60 + 'ms'; b.onclick = () => pick(i); b.onmouseenter = () => { if (!o.disabled) { sel = i; upd(); } }; box.appendChild(b); return b; });
      const upd = () => btns.forEach((b, i) => b.classList.toggle('sel', i === sel));
      const pick = (i: number) => { if (opts[i].disabled) return; audio.sfxPlay('confirm'); off(); box.remove(); res(i); };
      const move = (d: number) => { let n = sel; for (let k = 0; k < opts.length; k++) { n = (n + d + opts.length) % opts.length; if (!opts[n].disabled) break; } sel = n; upd(); audio.sfxPlay('select'); };
      const off = this.pushKeys(k => { if (k === 'ArrowUp' || k === 'w') move(-1); else if (k === 'ArrowDown' || k === 's') move(1); else if (k === ' ' || k === 'e' || k === 'Enter') pick(sel); else if (/^[1-9]$/.test(k) && +k <= opts.length) pick(+k - 1); return true; });
      upd();
    });
  }

  // ---------------- fades & cinematics
  fade(on: boolean, ms = 600): Promise<void> { if (on) this.closeDialogue(); const f = $('#fade', this.root); f.style.transition = `opacity ${ms}ms`; f.style.opacity = on ? '1' : '0'; return new Promise(r => setTimeout(r, ms + 30)); }
  skippableWait(ms: number): Promise<void> {
    return new Promise(r => { let done = false; const fin = () => { if (done) return; done = true; off(); clearTimeout(t); window.removeEventListener('pointerdown', fin); r(); }; const t = setTimeout(fin, ms); const off = this.pushKeys(k => { if (k === ' ' || k === 'e' || k === 'Enter' || k === 'Escape') fin(); return true; }); window.addEventListener('pointerdown', fin); });
  }
  async card(l1: string, l2: string, l3 = '', hold = 2600) {
    const c = $('#cine', this.root); c.innerHTML = `<div><div class="c1">${esc(l1)}</div><div class="c2">${esc(l2)}</div>${l3 ? `<div class="c3">${esc(l3)}</div>` : ''}</div>`;
    await this.skippableWait(hold + 400); (c.firstElementChild as HTMLElement).style.transition = 'opacity .9s'; (c.firstElementChild as HTMLElement).style.opacity = '0';
    await new Promise(r => setTimeout(r, 950)); c.innerHTML = '';
  }
  async narrate(lines: string[], hold = 2600) {
    const c = $('#cine', this.root);
    for (const l of lines) { c.innerHTML = `<div><div class="c3" style="font-size:calc(var(--u)*11.5);color:#e8dcc4">${esc(l)}</div></div>`; await new Promise(r => setTimeout(r, 500)); await this.skippableWait(hold + l.length * 25); (c.firstElementChild as HTMLElement).style.transition = 'opacity .7s'; (c.firstElementChild as HTMLElement).style.opacity = '0'; await new Promise(r => setTimeout(r, 750)); }
    c.innerHTML = '';
  }

  // ---------------- modal helper
  modal(inner: HTMLElement, opts: { closeKeys?: string[]; onKey?: KeyFn; clickClose?: boolean } = {}): Promise<void> {
    return new Promise(res => {
      const m = el('div', 'modal'); m.appendChild(inner); this.layer.appendChild(m); this.modalCount++;
      const close = () => { off(); m.remove(); this.modalCount--; res(); };
      (inner as any)._close = close;
      const off = this.pushKeys((k, e) => { if (opts.onKey && opts.onKey(k, e) === true) return true; if ((opts.closeKeys || ['Escape', ' ', 'e', 'Enter']).includes(k)) { close(); return true; } return true; });
      if (opts.clickClose !== false) m.addEventListener('click', e => { if (e.target === m || opts.clickClose) close(); });
    });
  }
  letter(id: string, override?: Letter): Promise<void> {
    const L = override || LETTERS[id]; audio.sfxPlay('page');
    const p = el('div', 'paper letter', `<i class="stamp"></i><i class="pm"></i><i class="seal"></i><h3>${esc(L.title)}</h3><div class="from">${esc(L.from)}${L.date ? ' · ' + esc(L.date) : ''}</div>${L.body.map(b => `<p>${esc(b) || '&nbsp;'}</p>`).join('')}<div class="close-hint">E · đóng</div>`);
    return this.modal(p, { clickClose: true });
  }
  memoryCard(id: string): Promise<void> {
    const M = MEMORIES[id]; audio.sfxPlay('memory');
    const p = el('div', 'memcard', `<div class="k">MẢNH KÝ ỨC · ${esc(M.who.toUpperCase())}</div><h3>${esc(M.title)}</h3><p>${esc(M.text)}</p><div class="close-hint">E · tiếp tục</div>`);
    return this.modal(p, { clickClose: true });
  }
  textPanel(title: string, lines: string[]): Promise<void> {
    const p = el('div', 'paper letter', `<h3>${esc(title)}</h3>${lines.map(b => `<p>${esc(b)}</p>`).join('')}<div class="close-hint">E · đóng</div>`);
    return this.modal(p, { clickClose: true });
  }

  // ---------------- menus
  openMenu(tab: 'journal' | 'items' | 'memories' | 'letters' | 'map') {
    if (this.menuOpen) return; this.menuOpen = true; audio.sfxPlay('page');
    const tabs: [string, string, string][] = [['journal', 'Nhật ký', 'J'], ['memories', 'Ký ức', 'K'], ['items', 'Túi đồ', 'I'], ['letters', 'Thư', 'L'], ['map', 'Bản đồ', 'M']];
    const p = el('div', 'paper menu'); const tb = el('div', 'tabs'); const body = el('div', 'mbody'); const foot = el('div', 'mfoot', `<span>← → đổi trang · Esc đóng</span><span></span>`);
    p.append(tb, body, foot);
    let cur = tab;
    const render = () => {
      tb.innerHTML = tabs.map(([k, n, key]) => `<button data-k="${k}" class="${k === cur ? 'on' : ''}">${n}<span class="key">${key}</span></button>`).join('');
      tb.querySelectorAll('button').forEach(b => (b as HTMLElement).onclick = () => { cur = (b as HTMLElement).dataset.k as any; render(); audio.sfxPlay('select'); });
      (foot.lastElementChild as HTMLElement).textContent = `${S.memories.length}/17 mảnh ký ức`;
      body.innerHTML = ''; body.scrollTop = 0;
      if (cur === 'journal') {
        const goals = this.goalsFn();
        body.innerHTML = `<h4>Điều cần làm</h4>${goals.length ? goals.map(g => `<div class="goal ${g.done ? 'done' : ''}">${esc(g.text)}</div>`).join('') : '<div class="goal">Đi dạo. Hòn đảo không vội.</div>'}
        <h4 style="margin-top:calc(var(--u)*8)">Nhật ký sống</h4>${S.journal.slice().reverse().map(j => `<div class="jentry"><span class="d">${j.day === 0 ? 'Đêm đầu tiên' : 'Ngày ' + j.day}</span>${esc(j.text)}</div>`).join('') || '<div class="jentry">Trang giấy còn trắng.</div>'}`;
      } else if (cur === 'items') {
        const its = S.items.filter(i => ITEMS[i]);
        const shells = S.items.filter(i => i.startsWith('shell')).length;
        body.innerHTML = `<div class="grid">${its.filter(i => !i.startsWith('shell')).map(i => `<div class="cell"><img src="${icon(ITEMS[i].icon)}"><div><b>${esc(ITEMS[i].name)}</b><span>${esc(ITEMS[i].desc)}</span></div></div>`).join('')}${shells ? `<div class="cell"><img src="${icon('shell')}"><div><b>Vỏ sò × ${shells}</b><span>${esc(ITEMS.shell.desc)}</span></div></div>` : ''}</div>`;
        if (!its.length && !shells) body.innerHTML = '<div class="jentry">Túi áo trống rỗng.</div>';
      } else if (cur === 'memories') {
        const ids = Object.keys(MEMORIES);
        body.innerHTML = `<div class="grid">${ids.map(id => { const got = S.memories.includes(id); const M = MEMORIES[id]; return `<div class="cell mem ${got ? 'clickable' : 'lock'}" data-id="${id}"><div><span class="who">${esc(M.who)}</span><b>${got ? esc(M.title) : '· · ·'}</b><span>${got ? esc(M.text) : 'Một khoảng trống. Có thứ gì đó từng ở đây.'}</span></div></div>`; }).join('')}</div>`;
      } else if (cur === 'letters') {
        body.innerHTML = `<div class="grid">${S.letters.map(id => `<div class="cell clickable" data-l="${id}"><img src="${icon('letter')}"><div><b>${esc(LETTERS[id]?.title || id)}</b><span>${esc(LETTERS[id]?.from || '')}</span></div></div>`).join('')}</div>`;
        body.querySelectorAll('[data-l]').forEach(c => (c as HTMLElement).onclick = () => this.letter((c as HTMLElement).dataset.l!));
      } else if (cur === 'map') {
        const area = (id: string) => AREAS.find(a => a.id === id)!;
        const pins = ['postoffice', 'cafe', 'station', 'garden', 'library', 'woods', 'lighthouse'].map(id => { const a = area(id); return `<div class="pin" style="left:${(a.r.x + a.r.w / 2) / 104 * 100}%;top:${(a.r.y + a.r.h / 2) / MH * 100}%">${esc(a.name.replace('The ', ''))}</div>`; }).join('');
        const px = S.room ? null : S.pos;
        const lab: Record<AreaState, string> = { forgotten: 'Bị lãng quên', remembered: 'Được nhớ lại', restored: 'Hồi sinh' };
        body.innerHTML = `<div class="mapwrap"><div class="mapimg"><img src="${this.mapImg}">${pins}${px ? `<div class="you" style="left:${px.x / 104 * 100}%;top:${px.y / MH * 100}%"></div>` : ''}</div>
          <div class="legend"><h4 style="margin-top:0">Các nơi chốn</h4>${['postoffice', 'cafe', 'station', 'garden', 'library', 'woods', 'lighthouse'].map(id => `<div><span>${esc(area(id).name.replace('The ', ''))}</span><span class="st ${S.areas[id]}">${lab[S.areas[id]]}</span></div>`).join('')}
          <p style="font-style:italic;font-size:calc(var(--u)*8);color:#6c5a48;margin-top:calc(var(--u)*6)">Mỗi nơi đổi màu khi được nhớ lại. Không phải nơi nào cũng cần hồi sinh trọn vẹn.</p></div></div>`;
      }
    };
    render();
    const order = tabs.map(t => t[0]);
    this.modal(p, { closeKeys: ['Escape'], onKey: (k) => {
      const map: Record<string, string> = { j: 'journal', i: 'items', m: 'map', k: 'memories', l: 'letters' };
      if (map[k]) { if (cur === map[k]) { (p as any)._close(); return true; } cur = map[k] as any; render(); return true; }
      if (k === 'ArrowRight' || k === 'd' || k === 'Tab') { cur = order[(order.indexOf(cur) + 1) % order.length] as any; render(); audio.sfxPlay('select'); return true; }
      if (k === 'ArrowLeft' || k === 'a') { cur = order[(order.indexOf(cur) + order.length - 1) % order.length] as any; render(); audio.sfxPlay('select'); return true; }
      if (k === 'ArrowDown' || k === 's') { body.scrollTop += 60; return true; } if (k === 'ArrowUp' || k === 'w') { body.scrollTop -= 60; return true; }
      return false;
    } }).then(() => { this.menuOpen = false; });
  }

  settingsPanel(): Promise<void> {
    const p = el('div', 'paper pz');
    const speeds = ['Chậm', 'Vừa', 'Nhanh', 'Tức thì'];
    p.innerHTML = `<h3>Cài đặt</h3><div class="sub">Âm thanh được tạo trực tiếp trong trình duyệt.</div>
      <div class="setrow">Âm lượng tổng<input type="range" id="s_master" min="0" max="1" step="0.05" value="${settings.master}"></div>
      <div class="setrow">Nhạc nền<input type="range" id="s_music" min="0" max="1" step="0.05" value="${settings.music}"></div>
      <div class="setrow">Hiệu ứng & môi trường<input type="range" id="s_sfx" min="0" max="1" step="0.05" value="${settings.sfx}"></div>
      <div class="setrow">Tốc độ chữ<div class="row" id="s_speed">${speeds.map((s, i) => `<button class="opt ${i === settings.textSpeed ? 'on' : ''}" data-i="${i}">${s}</button>`).join('')}</div></div>
      <div class="setrow">Hiện gợi ý phím<button class="opt ${settings.showHints ? 'on' : ''}" id="s_hints">${settings.showHints ? 'Bật' : 'Tắt'}</button></div>
      <div class="setrow" style="font-size:calc(var(--u)*8);color:#6c5a48;font-style:italic">Điều khiển thay thế: phím mũi tên để đi, Space/Enter để tương tác. Trên màn hình cảm ứng có cần điều khiển ảo.</div>
      <div class="row" style="justify-content:flex-end"><button class="btn light" id="s_ok">Xong</button></div>`;
    const pr = this.modal(p, { closeKeys: ['Escape'], clickClose: false });
    const bind = (id: string, k: 'master' | 'music' | 'sfx') => { ($('#' + id, p) as HTMLInputElement).oninput = (e) => { settings[k] = +(e.target as HTMLInputElement).value; audio.applyVolumes(); saveSettings(); }; };
    bind('s_master', 'master'); bind('s_music', 'music'); bind('s_sfx', 'sfx');
    p.querySelectorAll('#s_speed button').forEach(b => (b as HTMLElement).onclick = () => { settings.textSpeed = +(b as HTMLElement).dataset.i!; saveSettings(); p.querySelectorAll('#s_speed button').forEach(x => x.classList.toggle('on', x === b)); });
    ($('#s_hints', p)).onclick = (e) => { settings.showHints = !settings.showHints; saveSettings(); (e.target as HTMLElement).textContent = settings.showHints ? 'Bật' : 'Tắt'; (e.target as HTMLElement).classList.toggle('on', settings.showHints); };
    ($('#s_ok', p)).onclick = () => (p as any)._close();
    return pr;
  }

  pauseMenu(): Promise<void> {
    const p = el('div', 'paper pz'); p.style.width = 'min(calc(var(--u)*200), 90%)';
    p.innerHTML = `<h3>Tạm dừng</h3><div class="sub">${S.day === 0 ? 'Đêm đầu tiên' : 'Ngày ' + S.day} · ${S.memories.length}/17 mảnh ký ức</div>
      <div style="display:flex;flex-direction:column;gap:calc(var(--u)*4)"><button class="btn light" data-a="resume">Tiếp tục</button><button class="btn light" data-a="save">Lưu game</button><button class="btn light" data-a="journal">Nhật ký & bản đồ</button><button class="btn light" data-a="settings">Cài đặt</button><button class="btn light" data-a="quit">Về màn hình chính</button></div><div class="msg"></div>`;
    const pr = this.modal(p, { closeKeys: ['Escape'] });
    p.querySelectorAll('button').forEach(b => (b as HTMLElement).onclick = async () => {
      const a = (b as HTMLElement).dataset.a;
      if (a === 'resume') (p as any)._close();
      if (a === 'save') { const ok = await this.onSave?.(); $('.msg', p).textContent = ok ? 'Đã lưu. Hòn đảo sẽ chờ bạn.' : 'Không lưu được trên trình duyệt này.'; }
      if (a === 'settings') await this.settingsPanel();
      if (a === 'journal') { (p as any)._close(); setTimeout(() => this.openMenu('journal'), 50); }
      if (a === 'quit') { await this.onSave?.(); (p as any)._close(); this.onQuit?.(); }
    });
    return pr;
  }

  // ---------------- title
  title(canContinue: boolean): Promise<'new' | 'continue'> {
    return new Promise(res => {
      const t = el('div'); t.id = 'title';
      t.innerHTML = `<h1><em>A Place for</em>the Forgotten</h1><div class="tag">Some things are forgotten. Some things are waiting to be remembered.</div>
        <nav><button data-a="continue" ${canContinue ? '' : 'disabled'}>Tiếp tục</button><button data-a="new">Bắt đầu mới</button><button data-a="settings">Cài đặt</button><button data-a="credits">Credits</button></nav>
        <div class="foot">Tai nghe được khuyến khích · WASD / mũi tên · E tương tác</div>`;
      this.layer.appendChild(t);
      const btns = [...t.querySelectorAll('nav button')] as HTMLButtonElement[]; let sel = canContinue ? 0 : 1;
      const upd = () => btns.forEach((b, i) => b.classList.toggle('sel', i === sel));
      const act = async (a: string) => {
        audio.resume(); audio.sfxPlay('confirm');
        if (a === 'settings') { await this.settingsPanel(); return; }
        if (a === 'credits') { await this.textPanel('Credits', ['A Place for the Forgotten — một câu chuyện ngắn về những điều ta cố quên.', 'Thiết kế dựa trên Game Design Document ngày 16/12/2026.', 'Đồ họa pixel, ánh sáng, nhạc và âm thanh đều được tạo bằng code ngay trong trình duyệt. Xây dựng với Phaser 3, TypeScript và Vite.', 'Phông chữ: VT323, Cormorant Garamond (SIL Open Font License).']); return; }
        if (a === 'new' && canContinue) { const c = await this.confirm('Bắt đầu lại từ đầu? Bản lưu cũ sẽ bị ghi đè khi bạn lưu.'); if (!c) return; }
        off(); t.style.transition = 'opacity .8s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 800); res(a as any);
      };
      btns.forEach((b, i) => { b.onclick = () => act(b.dataset.a!); b.onmouseenter = () => { if (!b.disabled) { sel = i; upd(); } }; });
      const off = this.pushKeys(k => { audio.resume(); if (k === 'ArrowUp' || k === 'w') { do { sel = (sel + btns.length - 1) % btns.length; } while (btns[sel].disabled); upd(); audio.sfxPlay('select'); } else if (k === 'ArrowDown' || k === 's') { do { sel = (sel + 1) % btns.length; } while (btns[sel].disabled); upd(); audio.sfxPlay('select'); } else if (k === 'Enter' || k === ' ' || k === 'e') act(btns[sel].dataset.a!); return true; });
      upd();
    });
  }
  confirm(q: string): Promise<boolean> {
    return new Promise(res => {
      const p = el('div', 'paper pz'); p.style.width = 'min(calc(var(--u)*220), 90%)';
      p.innerHTML = `<div style="font-size:calc(var(--u)*10.5);margin-bottom:calc(var(--u)*8)">${esc(q)}</div><div class="row" style="justify-content:flex-end"><button class="btn light" data-v="0">Không</button><button class="btn" data-v="1">Đồng ý</button></div>`;
      let v = false; this.modal(p, { closeKeys: ['Escape'], clickClose: false, onKey: (k) => { if (k === 'Enter') { v = true; (p as any)._close(); return true; } return false; } }).then(() => res(v));
      p.querySelectorAll('button').forEach(b => (b as HTMLElement).onclick = () => { v = (b as HTMLElement).dataset.v === '1'; (p as any)._close(); });
    });
  }

  // ---------------- ending
  ending(e: { title: string; sub: string; lines: string[] }, epilogue: string[], stats: string): Promise<void> {
    return new Promise(res => {
      const d = el('div', 'ending');
      const all = [...e.lines.map(l => `<p>${esc(l)}</p>`), ...epilogue.map(l => `<p class="epi">${esc(l)}</p>`)];
      d.innerHTML = `<div class="inner"><div class="k">KẾT THÚC</div><h2>${esc(e.title)}</h2><div class="sub">${esc(e.sub)}</div>${all.join('')}<div class="stats">${esc(stats)}</div><div style="margin-top:calc(var(--u)*10)"><button class="btn" id="end_ok" style="opacity:0;animation:lfade 1s forwards">Về màn hình chính</button></div></div>`;
      this.layer.appendChild(d);
      const ps = [...d.querySelectorAll('p, .stats, #end_ok')] as HTMLElement[]; ps.forEach((p, i) => p.style.animationDelay = (1.2 + i * 2.2) + 's');
      const inner = $('.inner', d); ps.forEach(p => p.addEventListener('animationstart', () => { const r = p.offsetTop + p.offsetHeight - inner.clientHeight * 0.75; if (r > inner.scrollTop) inner.scrollTop = r; }));
      const total = 1.2 + ps.length * 2.2;
      let ready = false; setTimeout(() => ready = true, total * 1000 - 1500);
      const done = () => { if (!ready) { ps.forEach(p => { p.style.animationDelay = '0s'; }); ready = true; setTimeout(() => inner.scrollTop = inner.scrollHeight, 100); return; } off(); d.remove(); res(); };
      ($('#end_ok', d)).onclick = done;
      const off = this.pushKeys(k => { if (k === 'Enter' || k === ' ' || k === 'e' || k === 'Escape') done(); return true; });
    });
  }
  setMap(c: HTMLCanvasElement) { const t = document.createElement('canvas'); t.width = 104 * 4; t.height = MH * 4; const x = t.getContext('2d')!; x.fillStyle = '#2b5a6e'; x.fillRect(0, 0, t.width, t.height); x.imageSmoothingEnabled = true; x.drawImage(c, 0, 0, 104 * 16, MH * 16, 0, 0, t.width, t.height); this.mapImg = t.toDataURL(); void MW; }
}
export const ui = new UI();
export { el, $ };
