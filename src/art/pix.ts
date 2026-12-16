// Tiny procedural pixel-art toolkit: draw with "materials", then auto shade + outline.
export type RGB = [number, number, number];

export function hex(h: string): RGB {
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(Math.round) as RGB;
}
export function shade(c: RGB, k: number): RGB {
  // k<0 darker (towards a cool shadow), k>0 lighter (towards warm light)
  if (k < 0) return mix(c, [28, 24, 48], -k);
  return mix(c, [255, 244, 220], k);
}
export function css(c: RGB, a = 1) { return a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

export interface Mat { c: RGB; sh?: RGB | null; hi?: RGB | null; flat?: boolean; noOutline?: boolean; alpha?: number }

let seed = 1;
export function srand(s: number) { seed = s >>> 0 || 1; }
export function rnd() { seed ^= seed << 13; seed >>>= 0; seed ^= seed >> 17; seed ^= seed << 5; seed >>>= 0; return (seed % 100000) / 100000; }
export function hash2(x: number, y: number, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = (h ^ (h >>> 13)) * 1274126177; h = h ^ (h >>> 16);
  return ((h >>> 0) % 10000) / 10000;
}

export class Pix {
  w: number; h: number; m: Int16Array; mats: Mat[] = [];
  outline: RGB | null; private matIndex = new Map<string, number>();
  constructor(w: number, h: number, outline: RGB | null = [30, 26, 40]) {
    this.w = w; this.h = h; this.m = new Int16Array(w * h).fill(-1); this.outline = outline;
  }
  mat(c: string | RGB, opts: Partial<Mat> & { shk?: number; hik?: number } = {}): number {
    const col = typeof c === 'string' ? hex(c) : c;
    const key = col.join(',') + JSON.stringify(opts);
    const ex = this.matIndex.get(key); if (ex !== undefined) return ex;
    const m: Mat = { c: col, sh: opts.sh === undefined ? shade(col, opts.shk ?? -0.28) : opts.sh, hi: opts.hi === undefined ? (opts.hik ? shade(col, opts.hik) : null) : opts.hi, flat: opts.flat, noOutline: opts.noOutline, alpha: opts.alpha };
    this.mats.push(m); this.matIndex.set(key, this.mats.length - 1); return this.mats.length - 1;
  }
  px(x: number, y: number, m: number) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.m[y * this.w + x] = m; }
  get(x: number, y: number) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return -1; return this.m[y * this.w + x]; }
  rect(x: number, y: number, w: number, h: number, m: number) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, m); }
  clear(x: number, y: number, w: number, h: number) { this.rect(x, y, w, h, -1); }
  ell(cx: number, cy: number, rx: number, ry: number, m: number) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) this.px(x, y, m);
    }
  }
  rrect(x: number, y: number, w: number, h: number, r: number, m: number) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const cx = i < r ? r - i - 0.5 : i >= w - r ? i - (w - r) + 0.5 : 0;
      const cy = j < r ? r - j - 0.5 : j >= h - r ? j - (h - r) + 0.5 : 0;
      if (cx * cx + cy * cy <= r * r + 0.5) this.px(x + i, y + j, m);
    }
  }
  tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, m: number) {
    const minx = Math.floor(Math.min(x1, x2, x3)), maxx = Math.ceil(Math.max(x1, x2, x3));
    const miny = Math.floor(Math.min(y1, y2, y3)), maxy = Math.ceil(Math.max(y1, y2, y3));
    const s = (ax: number, ay: number, bx: number, by: number, px: number, py: number) => (bx - ax) * (py - ay) - (by - ay) * (px - ax);
    for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
      const px = x + 0.5, py = y + 0.5;
      const a = s(x1, y1, x2, y2, px, py), b = s(x2, y2, x3, y3, px, py), c = s(x3, y3, x1, y1, px, py);
      if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) this.px(x, y, m);
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, m: number) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy;
    for (;;) { this.px(x0, y0, m); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
  }
  mirrorX() { // mirror left half onto right half
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w >> 1; x++) this.m[y * this.w + (this.w - 1 - x)] = this.m[y * this.w + x];
  }
  flipX(): Pix { const p = new Pix(this.w, this.h, this.outline); p.mats = this.mats; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) p.m[y * this.w + x] = this.m[y * this.w + (this.w - 1 - x)]; return p; }
  render(scale = 1): HTMLCanvasElement {
    const { w, h } = this; const cv = document.createElement('canvas'); cv.width = w * scale; cv.height = h * scale;
    const ctx = cv.getContext('2d')!; const img = ctx.createImageData(w, h); const d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; const mi = this.m[i]; const o = i * 4;
      if (mi < 0) {
        if (this.outline) {
          let n = false;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = this.get(x + dx, y + dy); if (q >= 0 && !this.mats[q].noOutline) { n = true; break; } }
          if (n) { d[o] = this.outline[0]; d[o + 1] = this.outline[1]; d[o + 2] = this.outline[2]; d[o + 3] = 255; }
        }
        continue;
      }
      const mt = this.mats[mi]; let c = mt.c;
      if (!mt.flat) {
        const r = this.get(x + 1, y), b = this.get(x, y + 1), l = this.get(x - 1, y), t = this.get(x, y - 1);
        if (mt.sh && (r !== mi || b !== mi)) c = mt.sh;
        else if (mt.hi && (l !== mi || t !== mi)) c = mt.hi;
      }
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = Math.round(255 * (mt.alpha ?? 1));
    }
    if (scale === 1) { ctx.putImageData(img, 0, 0); return cv; }
    const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d')!.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(t, 0, 0, w * scale, h * scale); return cv;
  }
}

// radial glow texture (for lights)
export function glowCanvas(r: number, col: RGB, soft = 1): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = cv.height = r * 2; const ctx = cv.getContext('2d')!;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, css(col, 1)); g.addColorStop(0.25 * soft, css(col, 0.55)); g.addColorStop(0.6, css(col, 0.15)); g.addColorStop(1, css(col, 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, r * 2, r * 2); return cv;
}
