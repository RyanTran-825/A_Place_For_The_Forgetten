// Game state, save/load (IndexedDB with fallbacks), settings.
export type AreaState = 'forgotten' | 'remembered' | 'restored';
export const SAVE_VERSION = 2;

export interface GameState {
  v: number;
  day: number; time: number; // minutes 0..1440
  pos: { x: number; y: number; dir: 'down' | 'up' | 'left' | 'right' }; room: string | null;
  flags: Record<string, number | boolean | string>;
  items: string[]; letters: string[]; memories: string[]; journal: { day: number; text: string }[];
  areas: Record<string, AreaState>;
  score: { face: number; release: number; hold: number; avoid: number };
  chapter: number; playMs: number; savedAt?: number;
}

export function newState(): GameState {
  return {
    v: SAVE_VERSION, day: 0, time: 21 * 60 + 10, pos: { x: 51, y: 77, dir: 'up' }, room: null,
    flags: {}, items: ['postcard'], letters: ['postcard'], memories: [], journal: [],
    areas: { postoffice: 'remembered', cafe: 'forgotten', station: 'forgotten', garden: 'forgotten', library: 'forgotten', woods: 'forgotten', lighthouse: 'forgotten', pier: 'remembered', beach: 'remembered' },
    score: { face: 0, release: 0, hold: 0, avoid: 0 }, chapter: 0, playMs: 0,
  };
}

export let S: GameState = newState();
export function setState(s: GameState) { S = s; }

export interface Settings { master: number; music: number; sfx: number; textSpeed: number; shake: boolean; showHints: boolean }
export const settings: Settings = { master: 0.8, music: 0.7, sfx: 0.8, textSpeed: 2, shake: true, showHints: true };
try { const raw = localStorage.getItem('apftf_settings'); if (raw) Object.assign(settings, JSON.parse(raw)); } catch { /* storage unavailable */ }
export function saveSettings() { try { localStorage.setItem('apftf_settings', JSON.stringify(settings)); } catch { /* ignore */ } }

// ---- storage: IndexedDB -> localStorage -> memory
let mem: string | null = null;
const DB = 'apftf', STORE = 'saves', KEY = 'slot1';
function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
}
async function rawWrite(json: string) {
  mem = json;
  try { const db = await idb(); await new Promise<void>((res, rej) => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(json, KEY); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }); return; } catch { /* fallthrough */ }
  try { localStorage.setItem('apftf_save', json); } catch { /* ignore */ }
}
async function rawRead(): Promise<string | null> {
  try {
    const db = await idb();
    const v = await new Promise<string | null>((res, rej) => { const tx = db.transaction(STORE, 'readonly'); const q = tx.objectStore(STORE).get(KEY); q.onsuccess = () => res((q.result as string) ?? null); q.onerror = () => rej(q.error); });
    if (v) return v;
  } catch { /* fallthrough */ }
  try { const v = localStorage.getItem('apftf_save'); if (v) return v; } catch { /* ignore */ }
  return mem;
}

export function validate(o: unknown): GameState | null {
  if (!o || typeof o !== 'object') return null; const s = o as GameState;
  if (typeof s.day !== 'number' || typeof s.time !== 'number' || !s.pos || !Array.isArray(s.items) || !s.flags) return null;
  const d = newState();
  // migrate / fill missing keys
  return { ...d, ...s, v: SAVE_VERSION, areas: { ...d.areas, ...(s.areas || {}) }, score: { ...d.score, ...(s.score || {}) }, journal: s.journal || [], letters: s.letters || [], memories: s.memories || [] };
}

export async function saveGame(): Promise<boolean> {
  try { S.savedAt = Date.now(); await rawWrite(JSON.stringify(S)); try { (window as any).claude?.hot?.snapshot?.(() => ({ save: S })); } catch { /* ignore */ } return true; } catch { return false; }
}
export async function loadGame(): Promise<GameState | null> {
  const raw = await rawRead(); if (!raw) return null;
  try { return validate(JSON.parse(raw)); } catch { return null; }
}
export async function hasSave() { return !!(await loadGame()); }

// ---- helpers
export const f = (k: string) => S.flags[k];
export const setF = (k: string, v: number | boolean | string = true) => { S.flags[k] = v; };
export const has = (i: string) => S.items.includes(i);
export function give(i: string) { if (!S.items.includes(i)) S.items.push(i); }
export function take(i: string) { S.items = S.items.filter(x => x !== i); }
export function isNight() { const h = S.time / 60; return h >= 19.5 || h < 5; }
export function hour() { return S.time / 60; }
export function countIn(list: string[], prefix: string) { return list.filter(x => x.startsWith(prefix)).length; }
