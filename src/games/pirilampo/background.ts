import { GROUND, H, TAU, W } from './constants';
import { ell, mulberry32, rrect } from './draw';
import type { PirilampoState } from './types';

interface FlowerProp {
  x: number;
  h: number;
  type: number;
  c: string;
}

const sr = mulberry32(7);
const clouds = Array.from({ length: 6 }, (_, i) => ({
  x: i * 240 + sr() * 120,
  y: 70 + sr() * 110,
  s: 0.7 + sr() * 0.7,
}));
const stars = Array.from({ length: 38 }, () => ({
  x: sr() * W,
  y: 40 + sr() * 240,
  r: 1 + sr() * 2,
  ph: sr() * TAU,
}));
const motes = Array.from({ length: 18 }, () => ({
  x: sr() * W,
  y: 60 + sr() * (GROUND - 80),
  v: 0.3 + sr() * 0.5,
  ph: sr() * TAU,
}));
const FCOL = ['#ffffff', '#ffb3d1', '#ffe27a', '#c9b6ff'];
const flowers: FlowerProp[] = Array.from({ length: 9 }, (_, i) => ({
  x: i * 210 + sr() * 90,
  h: 110 + sr() * 200,
  type: (sr() * 3) | 0,
  c: FCOL[(sr() * 4) | 0],
}));
const tufts = Array.from({ length: 16 }, (_, i) => ({
  x: i * 60 + sr() * 30,
  h: 14 + sr() * 18,
}));
const fore = Array.from({ length: 7 }, (_, i) => ({
  x: i * 190 + sr() * 80,
  h: 44 + sr() * 40,
  lean: sr() * 0.6 - 0.3,
}));

const wrap = (scroll: number, x: number, f: number, P: number, m: number): number =>
  (((x - scroll * f) % P) + P) % P - m;

function hills(
  ctx: CanvasRenderingContext2D,
  scroll: number,
  f: number,
  base: number,
  col: string,
  k: number,
  amp: number,
): void {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) {
    const wx = x + scroll * f;
    ctx.lineTo(x, base + Math.sin(wx * k) * amp + Math.sin(wx * k * 2.7 + 1) * amp * 0.35);
  }
  ctx.lineTo(W, H);
  ctx.fill();
}

function drawFlower(ctx: CanvasRenderingContext2D, frame: number, x: number, f: FlowerProp): void {
  const sway = Math.sin(frame * 0.02 + f.x) * 6;
  const ST = '#4f9b52';
  if (f.type === 2) {
    const h = 70 + f.h * 0.25;
    rrect(ctx, x - 14, GROUND - h, 28, h + 2, 10, '#f3ead2', '#d9c9a3', 3);
    ctx.beginPath();
    ctx.ellipse(x, GROUND - h, 62, 36, 0, Math.PI, TAU);
    ctx.closePath();
    ctx.fillStyle = '#e8705f';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#c4544a';
    ctx.stroke();
    ell(ctx, x - 26, GROUND - h - 14, 9, 7, '#fff3ea', null);
    ell(ctx, x + 8, GROUND - h - 24, 11, 8, '#fff3ea', null);
    ell(ctx, x + 34, GROUND - h - 10, 7, 5, '#fff3ea', null);
    return;
  }
  const top = GROUND - f.h;
  ctx.beginPath();
  ctx.moveTo(x, GROUND + 2);
  ctx.quadraticCurveTo(x - 14, GROUND - f.h * 0.5, x + sway, top);
  ctx.lineWidth = 9;
  ctx.strokeStyle = ST;
  ctx.lineCap = 'round';
  ctx.stroke();
  ell(ctx, x - 20, GROUND - f.h * 0.42, 22, 8, '#63b262', null, 0, -0.5);
  ell(ctx, x + 12, GROUND - f.h * 0.6, 20, 7, '#63b262', null, 0, 0.5);
  if (f.type === 0) {
    ctx.fillStyle = f.c;
    for (let i = 0; i < 9; i++) {
      const a = (i * TAU) / 9 + frame * 0.003;
      ctx.beginPath();
      ctx.ellipse(x + sway + Math.cos(a) * 24, top + Math.sin(a) * 24, 17, 9, a, 0, TAU);
      ctx.fill();
    }
    ell(ctx, x + sway, top, 15, 15, '#ffcf4a', '#eeb42f', 3);
  } else {
    ctx.fillStyle = '#ff8f7a';
    ctx.beginPath();
    ctx.moveTo(x + sway - 26, top - 34);
    ctx.quadraticCurveTo(x + sway - 30, top + 16, x + sway, top + 16);
    ctx.quadraticCurveTo(x + sway + 30, top + 16, x + sway + 26, top - 34);
    ctx.lineTo(x + sway + 12, top - 14);
    ctx.lineTo(x + sway, top - 40);
    ctx.lineTo(x + sway - 12, top - 14);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSwampProp(ctx: CanvasRenderingContext2D, frame: number, x: number, f: FlowerProp): void {
  const sway = Math.sin(frame * 0.02 + f.x) * 5;
  const top = GROUND - f.h * 0.85;
  if (f.type === 2) {
    ell(ctx, x, GROUND - 2, 54, 12, '#4d9c5a', '#357844', 3);
    ctx.fillStyle = '#ff9ec4';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(x + i * 9, GROUND - 16, 9, 18, i * 0.25, 0, TAU);
      ctx.fill();
    }
    ell(ctx, x, GROUND - 14, 10, 6, '#ffe066', null);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x, GROUND + 2);
  ctx.quadraticCurveTo(x - 10, GROUND - f.h * 0.4, x + sway, top);
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#3d6e47';
  ctx.lineCap = 'round';
  ctx.stroke();
  rrect(ctx, x + sway - 9, top - 16, 18, 42, 8, '#7a452d', '#542c1a', 2.5);
  ell(ctx, x - 16, GROUND - f.h * 0.35, 22, 6, '#4d8254', null, 0, -0.6);
}

function drawNightProp(ctx: CanvasRenderingContext2D, x: number, f: FlowerProp): void {
  if (f.type === 2) {
    const h = 110 + f.h * 0.5;
    rrect(ctx, x - 18, GROUND - h, 36, h + 4, 12, '#3c2d52', '#261b38', 3);
    ell(ctx, x - 6, GROUND - h + 6, 48, 30, '#2a6b60', '#1d4d45', 3);
    ell(ctx, x + 22, GROUND - h + 16, 36, 22, '#347d6e', null);
    return;
  }
  const h = 75 + f.h * 0.35;
  const glow = f.type === 0 ? '#5ef2e4' : '#d28eff';
  rrect(ctx, x - 11, GROUND - h, 22, h + 2, 8, '#c6c9e8', '#8e92ba', 3);
  ell(
    ctx,
    x,
    GROUND - h - 4,
    62,
    34,
    glow === '#5ef2e4' ? 'rgba(94,242,228,.16)' : 'rgba(210,142,255,.16)',
    null,
  );
  ctx.beginPath();
  ctx.ellipse(x, GROUND - h, 50, 28, 0, Math.PI, TAU);
  ctx.closePath();
  ctx.fillStyle = glow;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3d2f66';
  ctx.stroke();
  ell(ctx, x - 18, GROUND - h - 11, 7, 5, '#ffffff', null);
  ell(ctx, x + 14, GROUND - h - 15, 9, 6, '#ffffff', null);
}

export function drawBackground(ctx: CanvasRenderingContext2D, G: PirilampoState): void {
  const lv = G.state === 'title' ? 1 : G.level;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (lv === 1) {
    g.addColorStop(0, '#6cc7f2');
    g.addColorStop(0.7, '#cfeecb');
    g.addColorStop(1, '#f6f3c2');
  } else if (lv === 2) {
    g.addColorStop(0, '#5a3d7a');
    g.addColorStop(0.55, '#d66b6b');
    g.addColorStop(1, '#ffcb7a');
  } else {
    g.addColorStop(0, '#1e1b4b');
    g.addColorStop(0.6, '#342e73');
    g.addColorStop(1, '#55499c');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (lv === 3) {
    for (const st of stars) {
      ctx.globalAlpha = 0.45 + 0.55 * Math.sin(G.frame * 0.05 + st.ph);
      ell(ctx, st.x, st.y, st.r, st.r, '#fff9cc', null);
    }
    ctx.globalAlpha = 1;
  }

  if (lv === 1) {
    ctx.save();
    ctx.translate(820, 105);
    ctx.rotate(G.frame * 0.002);
    ctx.fillStyle = 'rgba(255,240,170,.5)';
    for (let i = 0; i < 12; i++) {
      ctx.rotate(TAU / 12);
      ctx.beginPath();
      ctx.moveTo(-9, 52);
      ctx.lineTo(0, 86);
      ctx.lineTo(9, 52);
      ctx.fill();
    }
    ctx.restore();
    ell(ctx, 820, 105, 44, 44, '#fff3a6', '#ffd95e', 4);
  } else if (lv === 2) {
    ell(ctx, 770, 290, 74, 74, 'rgba(255,190,100,.28)', null);
    ell(ctx, 770, 290, 52, 52, '#ffbe6b', '#ff8b5a', 4);
  } else {
    ell(ctx, 810, 110, 52, 52, 'rgba(255,246,180,.18)', null);
    ell(ctx, 810, 110, 36, 36, '#fff7c2', '#e8d77a', 3);
    ell(ctx, 824, 100, 28, 28, '#26215c', null);
  }

  ctx.fillStyle =
    lv === 1 ? 'rgba(255,255,255,.85)' : lv === 2 ? 'rgba(255,205,175,.52)' : 'rgba(180,175,255,.2)';
  for (const c of clouds) {
    const x = wrap(G.scroll, c.x, 0.12, 1440, 160);
    if (x > W + 160) continue;
    ctx.beginPath();
    ctx.ellipse(x, c.y, 54 * c.s, 20 * c.s, 0, 0, TAU);
    ctx.ellipse(x - 26 * c.s, c.y - 13 * c.s, 26 * c.s, 19 * c.s, 0, 0, TAU);
    ctx.ellipse(x + 20 * c.s, c.y - 18 * c.s, 30 * c.s, 24 * c.s, 0, 0, TAU);
    ctx.fill();
  }

  if (lv === 1) {
    hills(ctx, G.scroll, 0.25, 372, '#a9dd93', 0.004, 34);
    hills(ctx, G.scroll, 0.45, 424, '#84cb6f', 0.006, 24);
  } else if (lv === 2) {
    hills(ctx, G.scroll, 0.25, 376, '#6e527c', 0.004, 30);
    hills(ctx, G.scroll, 0.45, 426, '#484f60', 0.006, 20);
  } else {
    hills(ctx, G.scroll, 0.25, 368, '#2b3668', 0.005, 36);
    hills(ctx, G.scroll, 0.45, 420, '#224559', 0.008, 26);
  }

  for (const f of flowers) {
    const x = wrap(G.scroll, f.x, 0.7, 1890, 130);
    if (x > W + 130) continue;
    if (lv === 1) drawFlower(ctx, G.frame, x, f);
    else if (lv === 2) drawSwampProp(ctx, G.frame, x, f);
    else drawNightProp(ctx, x, f);
  }

  ctx.fillStyle =
    lv === 1 ? 'rgba(207,238,214,.38)' : lv === 2 ? 'rgba(255,175,130,.14)' : 'rgba(52,46,115,.25)';
  ctx.fillRect(0, 0, W, GROUND);

  for (const m of motes) {
    const mx = (((m.x - G.scroll * 0.45) % W) + W) % W;
    const my = m.y + Math.sin(G.frame * 0.04 + m.ph) * 14;
    ctx.globalAlpha = lv === 3 ? 0.35 + 0.5 * Math.sin(G.frame * 0.08 + m.ph) : 0.45;
    ell(
      ctx,
      mx,
      my,
      lv === 3 ? 3 : 2.2,
      lv === 3 ? 3 : 2.2,
      lv === 1 ? '#fff7c2' : lv === 2 ? '#ffd28e' : '#baff7a',
      null,
    );
  }
  ctx.globalAlpha = 1;

  if (lv === 1) {
    ctx.fillStyle = '#5aa648';
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = '#4b9140';
    ctx.fillRect(0, GROUND, W, 6);
  } else if (lv === 2) {
    ctx.fillStyle = '#295f5b';
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = '#427c50';
    ctx.fillRect(0, GROUND, W, 8);
    ctx.fillStyle = 'rgba(255,190,120,.35)';
    for (let i = 0; i < 8; i++) {
      const rx = wrap(G.scroll, i * 150, 1.0, 1200, 80);
      ctx.fillRect(rx, GROUND + 18 + (i % 2) * 10, 46, 4);
    }
  } else {
    ctx.fillStyle = '#214d43';
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = '#183b34';
    ctx.fillRect(0, GROUND, W, 6);
  }

  ctx.fillStyle = lv === 1 ? '#6dbb55' : lv === 2 ? '#548e58' : '#35856d';
  for (const t of tufts) {
    const x = wrap(G.scroll, t.x, 1, 960, 30);
    ctx.beginPath();
    ctx.moveTo(x - 9, GROUND + 2);
    ctx.lineTo(x - 5, GROUND - t.h * 0.7);
    ctx.lineTo(x - 1, GROUND + 2);
    ctx.lineTo(x + 3, GROUND - t.h);
    ctx.lineTo(x + 7, GROUND + 2);
    ctx.lineTo(x + 11, GROUND - t.h * 0.6);
    ctx.lineTo(x + 14, GROUND + 2);
    ctx.fill();
  }
}

export function drawForeground(ctx: CanvasRenderingContext2D, G: PirilampoState): void {
  const lv = G.state === 'title' ? 1 : G.level;
  ctx.fillStyle =
    lv === 1 ? 'rgba(37,92,48,.6)' : lv === 2 ? 'rgba(32,48,46,.72)' : 'rgba(18,36,42,.75)';
  for (const b of fore) {
    const x = wrap(G.scroll, b.x, 1.8, 1330, 80);
    if (x > W + 80) continue;
    ctx.beginPath();
    ctx.moveTo(x - 16, H);
    ctx.quadraticCurveTo(x - 8 + b.lean * 40, H - b.h * 0.6, x + b.lean * 70, H - b.h);
    ctx.quadraticCurveTo(x + 10 + b.lean * 30, H - b.h * 0.5, x + 16, H);
    ctx.fill();
  }
}
