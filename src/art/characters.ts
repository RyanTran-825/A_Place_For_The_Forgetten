import { Pix, hex } from './pix';

export type Dir = 'down' | 'up' | 'side';
export interface CharSpec {
  skin: string; hair: string; hairStyle: 'short' | 'long' | 'bun' | 'messy' | 'slick' | 'gray';
  coat: string; coatLong?: boolean; dress?: boolean; apron?: string; pants: string; shoes: string;
  scarf?: string; hat?: 'postal' | 'conductor' | null; hatColor?: string; beard?: string; mustache?: string;
  glasses?: boolean; kid?: boolean; blush?: boolean; buttons?: string;
}

export const CHARS: Record<string, CharSpec> = {
  player: { skin: '#f1c9a5', hair: '#3a2c2a', hairStyle: 'messy', coat: '#7d8a78', coatLong: true, pants: '#3b3f52', shoes: '#2b2422', scarf: '#c2453d' },
  keeper: { skin: '#e9bd98', hair: '#c9c6c0', hairStyle: 'gray', coat: '#34466b', coatLong: true, pants: '#2c3348', shoes: '#231d1d', hat: 'postal', hatColor: '#2b3a5c', beard: '#ece8df', buttons: '#e7c46a' },
  elian: { skin: '#e3b48f', hair: '#9b968e', hairStyle: 'short', coat: '#3c5a4c', coatLong: true, pants: '#2f3a35', shoes: '#211c1a', hat: 'conductor', hatColor: '#2e4639', mustache: '#bdb7ad', buttons: '#e2bb5c' },
  mira: { skin: '#f3cfb0', hair: '#a4523a', hairStyle: 'long', coat: '#8aa07e', dress: true, apron: '#efe6d2', pants: '#8aa07e', shoes: '#5a3b2e', blush: true },
  noah: { skin: '#f4d0b0', hair: '#2f2526', hairStyle: 'messy', coat: '#e8b84a', pants: '#43506b', shoes: '#3a2a24', scarf: '#c2453d', kid: true, blush: true },
  rowan: { skin: '#e6c0a0', hair: '#1f1d26', hairStyle: 'slick', coat: '#5d4a63', coatLong: true, pants: '#2a2733', shoes: '#18151b', glasses: true },
  odette: { skin: '#eec39f', hair: '#7a6656', hairStyle: 'bun', coat: '#c9944a', apron: '#e9ddc6', pants: '#4b3d38', shoes: '#2d2220', blush: true },
};

const FW = 18, FH = 26;
export { FW, FH };

function drawChar(s: CharSpec, dir: Dir, step: number): Pix {
  const p = new Pix(FW, FH, hex('#1b1724'));
  const O = 1; // inner offset
  const k = !!s.kid;
  const headY = (k ? 5 : 1) + O, headH = 9;
  const torsoY = headY + headH, torsoH = k ? 5 : 8;
  const legY = torsoY + torsoH, legH = k ? 2 : 3;
  const shoeY = legY + legH;
  const skin = p.mat(s.skin, { shk: -0.18 });
  const hair = p.mat(s.hair, { shk: -0.3, hik: 0.18 });
  const coat = p.mat(s.coat, { shk: -0.3, hik: 0.1 });
  const pants = p.mat(s.pants, { shk: -0.25 });
  const shoes = p.mat(s.shoes, { sh: null });
  const eye = p.mat('#231c2a', { flat: true });
  const ox = O;
  const X = (x: number) => ox + x;

  // ---- legs ----
  if (dir === 'side') {
    const a = step === 0 ? 6 : step > 0 ? 4 : 8; const b = step === 0 ? 8 : step > 0 ? 9 : 5;
    p.rect(X(a), legY, 2, legH, pants); p.rect(X(a), shoeY, 3, 2, shoes);
    p.rect(X(b), legY, 2, legH, pants); p.rect(X(b), shoeY, 3, 2, shoes);
  } else {
    const l = step > 0 ? -1 : 0, r = step < 0 ? -1 : 0;
    p.rect(X(5), legY, 2, legH + l, pants); p.rect(X(4), shoeY + l, 3, 2, shoes);
    p.rect(X(9), legY, 2, legH + r, pants); p.rect(X(9), shoeY + r, 3, 2, shoes);
  }
  // ---- torso ----
  if (dir === 'side') {
    p.rect(X(5), torsoY, 6, torsoH, coat);
    if (s.coatLong || s.dress) { p.rect(X(4), torsoY + torsoH - 3, 8, 3 + (s.dress ? 1 : 0), coat); }
    if (s.apron) p.rect(X(9), torsoY + 2, 2, torsoH - 1, p.mat(s.apron, { shk: -0.12 }));
  } else {
    p.rect(X(4), torsoY, 8, torsoH, coat);
    if (s.coatLong || s.dress) { p.rect(X(3), torsoY + torsoH - 3, 10, 3 + (s.dress ? 1 : 0), coat); }
    if (s.apron && dir === 'down') p.rect(X(5), torsoY + 2, 6, torsoH - (s.dress ? 0 : 1), p.mat(s.apron, { shk: -0.12 }));
    if (s.buttons && dir === 'down') { const b = p.mat(s.buttons, { flat: true }); for (let i = 1; i < torsoH - 1; i += 2) p.px(X(7), torsoY + i, b); }
  }
  // ---- arms ----
  const swing = step;
  if (dir === 'side') {
    const ax = 7 + swing;
    p.rect(X(ax), torsoY + 1, 2, torsoH - 2, p.mat(s.coat, { shk: -0.4 }));
    p.rect(X(ax), torsoY + torsoH - 1, 2, 1, skin);
  } else {
    const lY = swing > 0 ? 1 : 0, rY = swing < 0 ? 1 : 0;
    p.rect(X(2), torsoY + 1 - lY, 2, torsoH - 2, coat); p.rect(X(2), torsoY + torsoH - 1 - lY, 2, 1, skin);
    p.rect(X(12), torsoY + 1 - rY, 2, torsoH - 2, coat); p.rect(X(12), torsoY + torsoH - 1 - rY, 2, 1, skin);
  }
  // ---- head ----
  if (dir === 'side') p.rrect(X(4), headY, 9, headH, 3, skin); else p.rrect(X(3), headY, 10, headH, 3, skin);
  // scarf
  if (s.scarf) {
    const sc = p.mat(s.scarf, { shk: -0.3, hik: 0.12 });
    if (dir === 'side') { p.rect(X(5), torsoY - 1, 7, 2, sc); p.rect(X(4), torsoY + 1, 2, 3, sc); }
    else { p.rect(X(4), torsoY - 1, 8, 2, sc); if (dir === 'down') p.rect(X(9), torsoY + 1, 2, 3, sc); else p.rect(X(5), torsoY + 1, 2, 3, sc); }
  }
  // ---- hair ----
  const st = s.hairStyle;
  if (dir === 'up') {
    p.rrect(X(3), headY, 10, headH - 1, 3, hair);
    if (st === 'long') p.rect(X(3), headY + 4, 10, headH + 3, hair);
    if (st === 'bun') p.ell(X(8), headY + 1, 2.6, 2.4, hair);
    if (st === 'gray') p.rect(X(3), headY + 5, 10, 2, hair);
  } else if (dir === 'down') {
    p.rect(X(3), headY, 10, 3, hair); p.rrect(X(3), headY, 10, 4, 3, hair);
    if (st === 'messy') { p.px(X(4), headY + 3, hair); p.px(X(6), headY + 3, hair); p.px(X(7), headY + 4, hair); p.px(X(10), headY + 3, hair); p.rect(X(3), headY + 3, 1, 3, hair); p.rect(X(12), headY + 3, 1, 3, hair); }
    if (st === 'short' || st === 'gray') { p.rect(X(3), headY + 3, 1, 3, hair); p.rect(X(12), headY + 3, 1, 3, hair); }
    if (st === 'long') { p.rect(X(2), headY + 2, 2, headH + 3, hair); p.rect(X(12), headY + 2, 2, headH + 3, hair); p.px(X(5), headY + 3, hair); }
    if (st === 'bun') { p.ell(X(8), headY - 0.2, 2.4, 2, hair); p.rect(X(3), headY + 3, 1, 3, hair); p.rect(X(12), headY + 3, 1, 3, hair); }
    if (st === 'slick') { p.rect(X(3), headY + 3, 2, 2, hair); p.rect(X(3), headY + 3, 1, 3, hair); p.rect(X(12), headY + 3, 1, 3, hair); }
    // face
    const ey = headY + 5;
    p.rect(X(5), ey, 1, 2, eye); p.rect(X(10), ey, 1, 2, eye);
    if (s.blush) { const bl = p.mat('#e89b8f', { flat: true }); p.px(X(4), ey + 2, bl); p.px(X(11), ey + 2, bl); }
    if (s.glasses) { const g = p.mat('#d8d4c8', { flat: true }); p.rect(X(4), ey - 1, 3, 1, g); p.rect(X(9), ey - 1, 3, 1, g); p.px(X(4), ey, g); p.px(X(6), ey, g); p.px(X(9), ey, g); p.px(X(11), ey, g); p.px(X(7), ey - 1, g); p.px(X(8), ey - 1, g); }
    if (s.mustache) { const m = p.mat(s.mustache, { flat: true }); p.rect(X(6), ey + 2, 4, 1, m); p.px(X(5), ey + 3, m); p.px(X(10), ey + 3, m); }
    if (s.beard) { const b = p.mat(s.beard, { shk: -0.1 }); p.rect(X(4), ey + 2, 8, 2, b); p.rect(X(5), ey + 4, 6, 1, b); p.rect(X(6), ey + 2, 4, 1, p.mat(s.skin, { flat: true })); }
  } else { // side, facing right
    p.rrect(X(4), headY, 9, 4, 3, hair); p.rect(X(4), headY, 5, 7, hair);
    if (st === 'long') p.rect(X(3), headY + 2, 4, headH + 3, hair);
    if (st === 'bun') p.ell(X(4), headY + 2, 2.4, 2.4, hair);
    if (st === 'messy') { p.px(X(12), headY + 3, hair); p.px(X(10), headY + 4, hair); }
    const ey = headY + 5; p.rect(X(10), ey, 1, 2, eye);
    p.px(X(13), ey + 1, skin);
    if (s.blush) p.px(X(10), ey + 2, p.mat('#e89b8f', { flat: true }));
    if (s.glasses) { const g = p.mat('#d8d4c8', { flat: true }); p.rect(X(9), ey - 1, 3, 1, g); p.px(X(9), ey, g); p.px(X(11), ey, g); p.rect(X(5), ey - 1, 4, 1, g); }
    if (s.mustache) p.rect(X(10), ey + 2, 3, 1, p.mat(s.mustache, { flat: true }));
    if (s.beard) { const b = p.mat(s.beard, { shk: -0.1 }); p.rect(X(8), ey + 2, 5, 2, b); p.rect(X(9), ey + 4, 3, 1, b); }
  }
  // ---- hats ----
  if (s.hat) {
    const hc = p.mat(s.hatColor || '#333', { shk: -0.3, hik: 0.12 });
    const vis = p.mat(s.hatColor || '#333', { sh: null, flat: true }); // visor
    const badge = p.mat('#e2bb5c', { flat: true });
    if (dir === 'side') { p.rect(X(4), headY - 1, 9, 3, hc); p.rect(X(10), headY + 2, 4, 1, vis); if (s.hat === 'conductor') p.px(X(10), headY, badge); }
    else {
      p.rect(X(3), headY - 1, 10, 3, hc); p.rect(X(2), headY + 2, 12, 1, vis);
      if (dir === 'down') { p.px(X(7), headY, badge); p.px(X(8), headY, badge); }
    }
  }
  return p;
}

/** spritesheet: rows = down, up, right, left ; cols = idle, step+, idle, step- */
export function buildCharSheet(spec: CharSpec): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = FW * 4; cv.height = FH * 4; const ctx = cv.getContext('2d')!;
  const steps = [0, 1, 0, -1];
  (['down', 'up', 'side'] as Dir[]).forEach((d, row) => {
    steps.forEach((s, col) => {
      const p = drawChar(spec, d, s); const c = p.render();
      ctx.drawImage(c, col * FW, row * FH);
      if (d === 'side') ctx.drawImage(p.flipX().render(), col * FW, 3 * FH);
    });
  });
  return cv;
}

// ---------------------------------------------------------------- portraits (bust, 48x48)
export function buildPortrait(name: string, mood: 'neutral' | 'sad' | 'smile' = 'neutral'): HTMLCanvasElement {
  const s = CHARS[name]; const W = 48, H = 48;
  const p = new Pix(W, H, hex('#1b1724'));
  const skin = p.mat(s.skin, { shk: -0.15, hik: 0.08 });
  const hair = p.mat(s.hair, { shk: -0.32, hik: 0.2 });
  const coat = p.mat(s.coat, { shk: -0.3, hik: 0.12 });
  const dark = p.mat('#231c2a', { flat: true });
  const white = p.mat('#fff8ec', { flat: true });
  const k = !!s.kid; const fy = k ? 12 : 8; // face top
  // shoulders
  p.rrect(6, 36, 36, 14, 6, coat);
  if (s.apron) p.rect(16, 39, 16, 10, p.mat(s.apron, { shk: -0.12 }));
  if (s.buttons) { const b = p.mat(s.buttons, { flat: true }); p.px(24, 41, b); p.px(24, 45, b); }
  // neck
  p.rect(20, 30, 8, 8, p.mat(s.skin, { shk: -0.25, sh: null }));
  if (s.scarf) { const sc = p.mat(s.scarf, { shk: -0.3, hik: 0.15 }); p.rrect(13, 33, 22, 6, 3, sc); p.rect(26, 37, 5, 8, sc); }
  // hair back
  if (s.hairStyle === 'long') { p.rrect(9, fy - 1, 30, 36, 8, hair); }
  if (s.hairStyle === 'bun') p.ell(24, fy - 2, 6, 5, hair);
  // face
  p.rrect(12, fy, 24, 25 - (k ? 2 : 0), 9, skin);
  p.rect(10, fy + 11, 3, 5, skin); p.rect(35, fy + 11, 3, 5, skin); // ears
  // hair front
  const st = s.hairStyle;
  p.rrect(11, fy - 2, 26, 9, 6, hair);
  if (st === 'messy') { for (let i = 0; i < 6; i++) p.tri(13 + i * 4, fy + 5, 17 + i * 4, fy + 5, 15 + i * 4, fy + 9 + (i % 2) * 2, hair); p.rect(11, fy + 4, 3, 9, hair); p.rect(34, fy + 4, 3, 9, hair); }
  if (st === 'short' || st === 'gray') { p.rect(11, fy + 4, 3, 8, hair); p.rect(34, fy + 4, 3, 8, hair); p.rect(14, fy + 5, 10, 2, hair); }
  if (st === 'long') { p.tri(12, fy + 4, 26, fy + 4, 12, fy + 14, hair); p.rect(9, fy + 4, 4, 28, hair); p.rect(35, fy + 4, 4, 28, hair); }
  if (st === 'bun') { p.rect(11, fy + 4, 3, 7, hair); p.rect(34, fy + 4, 3, 7, hair); p.tri(14, fy + 5, 30, fy + 5, 14, fy + 9, hair); }
  if (st === 'slick') { p.tri(11, fy + 6, 32, fy + 5, 11, fy + 10, hair); p.rect(34, fy + 4, 3, 6, hair); }
  // eyes
  const ey = fy + 13;
  const eyeRow = (x: number) => {
    if (mood === 'smile') { p.rect(x, ey + 1, 4, 1, dark); p.px(x - 1, ey + 2, dark); p.px(x + 4, ey + 2, dark); }
    else { p.rect(x, ey, 3, 4, dark); p.px(x + 1, ey, white); if (mood === 'sad') { p.rect(x - 1, ey - 3, 4, 1, p.mat(s.hair, { flat: true })); p.px(x + (x < 24 ? 3 : -1), ey - 4, p.mat(s.hair, { flat: true })); } }
  };
  eyeRow(17); eyeRow(28);
  if (mood !== 'sad') { const br = p.mat(s.hair, { flat: true }); p.rect(16, ey - 3, 5, 1, br); p.rect(27, ey - 3, 5, 1, br); }
  if (s.blush || mood === 'smile') { const bl = p.mat('#ea9a8c', { flat: true }); p.rect(14, ey + 6, 3, 1, bl); p.rect(31, ey + 6, 3, 1, bl); }
  // mouth
  const my = fy + 21 - (k ? 1 : 0); const mo = p.mat('#9c5a52', { flat: true });
  if (mood === 'smile') { p.rect(22, my, 4, 1, mo); p.px(21, my - 1, mo); p.px(26, my - 1, mo); }
  else if (mood === 'sad') { p.rect(22, my, 4, 1, mo); p.px(21, my + 1, mo); p.px(26, my + 1, mo); }
  else p.rect(22, my, 4, 1, mo);
  p.px(24, ey + 4, p.mat(s.skin, { flat: true, sh: null }));
  p.rect(23, ey + 5, 2, 1, p.mat(s.skin, { shk: -0.22, flat: true }));
  if (s.glasses) { const g = p.mat('#e7e2d5', { flat: true }); for (const x of [15, 26]) { p.rect(x, ey - 2, 7, 1, g); p.rect(x, ey + 5, 7, 1, g); p.rect(x, ey - 2, 1, 8, g); p.rect(x + 6, ey - 2, 1, 8, g); } p.rect(22, ey, 4, 1, g); }
  if (s.mustache) { const m = p.mat(s.mustache, { shk: -0.15 }); p.rrect(18, my - 3, 12, 3, 1, m); }
  if (s.beard) { const b = p.mat(s.beard, { shk: -0.12, hik: 0.1 }); p.rrect(13, my - 4, 22, 12, 5, b); p.rect(21, my - 1, 6, 2, mo); }
  if (s.hat) {
    const hc = p.mat(s.hatColor!, { shk: -0.3, hik: 0.15 }); const vis = p.mat(s.hatColor!, { shk: -0.45, sh: null, flat: true });
    p.rrect(10, fy - 5, 28, 9, 3, hc); p.rect(9, fy + 3, 30, 3, vis);
    const g = p.mat('#e2bb5c', { flat: true, hik: 0.3 }); p.rect(22, fy - 2, 4, 3, g);
  }
  return p.render();
}
