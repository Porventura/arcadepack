import { FONT, OUT, TAU } from './constants';

export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const rand = (a: number, b: number): number => a + Math.random() * (b - a);
export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

export function ell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | null,
  stroke: string | null = OUT,
  lw = 3,
  rot = 0,
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, Math.abs(rx)), Math.max(0.5, Math.abs(ry)), rot, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function seg(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  col = OUT,
  lw = 3,
): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = lw;
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  ctx.stroke();
}

export function txt(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  fill = '#fff',
  align: CanvasTextAlign = 'center',
  stroke: string | null = OUT,
  lw = 5,
): void {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (stroke) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

export function rrect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | null,
  stroke: string | null,
  lw = 3,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function eye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  wx: number,
  wy: number,
  tx: number,
  ty: number,
  angry = false,
): void {
  ell(ctx, x, y, r, r, '#fff', OUT, 2.5);
  const a = Math.atan2(ty - wy, tx - wx);
  ell(ctx, x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4, r * 0.45, r * 0.45, OUT, null);
  if (angry) seg(ctx, x - r * 1.1, y - r * 1.3, x + r * 0.9, y - r * 0.5, OUT, 3);
}

export function wing(
  ctx: CanvasRenderingContext2D,
  frame: number,
  x: number,
  y: number,
  rx: number,
  ry: number,
  base: number,
  phase = 0,
  col = 'rgba(255,255,255,.78)',
): void {
  const f = Math.sin(frame * 0.9 + phase);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(base + f * 0.5);
  ell(ctx, rx, 0, rx, ry, col, OUT, 2);
  ctx.restore();
}
