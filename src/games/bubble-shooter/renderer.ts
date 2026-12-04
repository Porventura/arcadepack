import type { ScoreEntry, SharedI18n, SharedStorage } from '../../shared/types';
import {
  BOARD_H,
  BOARD_R,
  BOARD_W,
  BOARD_X,
  BOARD_Y,
  DANGER_Y,
  FONT,
  H,
  MODE_INFO,
  OUT,
  PALETTE,
  PUZZLE_STAGES,
  R,
  SHOOTER_X,
  SHOOTER_Y,
  TAU,
  W,
} from './constants';
import { cellPos, computeAimPreview } from './grid';
import type { BubbleColorId, BubbleKind, BubbleMode, BubbleState } from './types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const MODE_RECTS: { id: BubbleMode; rect: Rect }[] = [
  { id: 'endless', rect: { x: 248, y: 368, w: 222, h: 46 } },
  { id: 'puzzle', rect: { x: 490, y: 368, w: 222, h: 46 } },
];

export const TOP5_BTN: Rect = { x: 400, y: 426, w: 160, h: 34 };
export const SWAP_BTN: Rect = { x: 744, y: 126, w: 172, h: 40 };

export function hitRect(pt: { x: number; y: number }, r: Rect): boolean {
  return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
}

function rrect(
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

function txt(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  fill = '#fff',
  align: CanvasTextAlign = 'center',
  stroke: string | null = OUT,
  lw = 4.5,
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

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  fill: string,
  stroke: string | null = OUT,
  lw = 3,
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 10;
    const rad = i % 2 === 0 ? outerR : innerR;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

export function drawBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: BubbleColorId,
  kind: BubbleKind,
  frame: number,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (kind === 'rainbow') {
    const grad = ctx.createConicGradient(frame * 0.06, 0, 0);
    grad.addColorStop(0, '#ff5d7a');
    grad.addColorStop(0.2, '#ffd84a');
    grad.addColorStop(0.4, '#4ce6a0');
    grad.addColorStop(0.6, '#4aa8ff');
    grad.addColorStop(0.8, '#b77cff');
    grad.addColorStop(1, '#ff5d7a');
    ctx.beginPath();
    ctx.arc(0, 0, radius - 1, 0, TAU);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    drawStar(ctx, 0, 0, radius * 0.48, radius * 0.22, '#fff', OUT, 2);
  } else if (kind === 'bomb') {
    ctx.beginPath();
    ctx.arc(0, 0, radius - 1, 0, TAU);
    ctx.fillStyle = '#33294a';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUT;
    ctx.stroke();

    // Inner glowing ember ring
    const pulse = 0.65 + 0.35 * Math.sin(frame * 0.25);
    ctx.beginPath();
    ctx.arc(0, 1, radius * 0.56, 0, TAU);
    ctx.fillStyle = `rgba(255, 110, 60, ${pulse})`;
    ctx.fill();
    drawStar(ctx, 0, 1, radius * 0.42, radius * 0.2, '#ffe066', null);

    // Fuse spark on top
    ctx.beginPath();
    ctx.moveTo(0, -radius + 2);
    ctx.quadraticCurveTo(6, -radius - 5, 10, -radius - 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffd84a';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(10, -radius - 2, 3 + pulse * 1.5, 0, TAU);
    ctx.fillStyle = '#fff3a6';
    ctx.fill();
  } else {
    const pal = PALETTE[color];
    // Main sphere fill
    ctx.beginPath();
    ctx.arc(0, 0, radius - 1, 0, TAU);
    ctx.fillStyle = pal.fill;
    ctx.fill();

    // Bottom crescent shade
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius - 2, 0, TAU);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(4, 6, radius - 1, 0, TAU);
    ctx.fillStyle = pal.dark;
    ctx.globalAlpha = 0.32;
    ctx.fill();
    ctx.restore();

    // Subtle colorblind-friendly inner mark
    ctx.save();
    ctx.fillStyle = pal.light;
    ctx.strokeStyle = pal.light;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    if (pal.symbol === 'dot') {
      ctx.beginPath();
      ctx.arc(0, 2, 4.5, 0, TAU);
      ctx.fill();
    } else if (pal.symbol === 'drop') {
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.quadraticCurveTo(6, 3, 0, 6);
      ctx.quadraticCurveTo(-6, 3, 0, -5);
      ctx.fill();
    } else if (pal.symbol === 'star') {
      drawStar(ctx, 0, 1, 6, 2.8, pal.light, null);
    } else if (pal.symbol === 'leaf') {
      ctx.beginPath();
      ctx.ellipse(0, 1, 6, 3.2, -0.5, 0, TAU);
      ctx.fill();
    } else if (pal.symbol === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(5, 0.5);
      ctx.lineTo(0, 6.5);
      ctx.lineTo(-5, 0.5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 1, 4.5, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    // Crisp outline
    ctx.beginPath();
    ctx.arc(0, 0, radius - 1, 0, TAU);
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUT;
    ctx.stroke();
  }

  // Glossy cartoon highlight
  ctx.beginPath();
  ctx.ellipse(-radius * 0.32, -radius * 0.34, radius * 0.26, radius * 0.14, -0.6, 0, TAU);
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.fill();

  ctx.restore();
}

function drawBackdrop(ctx: CanvasRenderingContext2D, frame: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1e1440');
  g.addColorStop(0.55, '#19234d');
  g.addColorStop(1, '#121933');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative drifting ambient orbs outside board
  ctx.save();
  for (let i = 0; i < 12; i++) {
    const bx = i < 6 ? 40 + i * 38 : 740 + (i - 6) * 38;
    const by = ((i * 97 + frame * 0.25) % (H + 60)) - 30;
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = PALETTE[i % PALETTE.length].fill;
    ctx.beginPath();
    ctx.arc(bx, by, 12 + (i % 3) * 6, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawBoardFrame(ctx: CanvasRenderingContext2D, G: BubbleState): void {
  // Playfield interior
  rrect(ctx, BOARD_X - 6, BOARD_Y - 6, BOARD_W + 12, BOARD_H + 12, 18, 'rgba(13, 10, 30, 0.88)', '#5e4c9c', 4);

  // Subtle vertical guide sheen
  ctx.save();
  ctx.beginPath();
  ctx.rect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H);
  ctx.clip();

  // Ceiling bar (lowers in puzzle mode)
  if (G.ceilingOffset > 0) {
    const ch = G.ceilingOffset;
    const cg = ctx.createLinearGradient(BOARD_X, BOARD_Y, BOARD_X, BOARD_Y + ch);
    cg.addColorStop(0, '#362763');
    cg.addColorStop(1, '#584196');
    ctx.fillStyle = cg;
    ctx.fillRect(BOARD_X, BOARD_Y, BOARD_W, ch);
    ctx.fillStyle = '#ffd84a';
    ctx.fillRect(BOARD_X, BOARD_Y + ch - 4, BOARD_W, 4);
  }

  // Danger line
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle =
    G.dangerPulse > 0
      ? `rgba(255, 93, 122, ${0.45 + 0.45 * Math.sin(G.frame * 0.22)})`
      : 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.moveTo(BOARD_X + 8, DANGER_Y);
  ctx.lineTo(BOARD_R - 8, DANGER_Y);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawShooter(ctx: CanvasRenderingContext2D, G: BubbleState): void {
  // Trajectory preview while ready to shoot
  if (G.screen === 'play' && !G.paused && !G.flying) {
    const preview = computeAimPreview(G);
    const col =
      G.current.kind === 'rainbow'
        ? '#ffffff'
        : G.current.kind === 'bomb'
          ? '#ff9447'
          : PALETTE[G.current.color].light;

    ctx.save();
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = -(G.frame * 0.9);
    ctx.beginPath();
    preview.points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    // Ghost landing ring
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(preview.endX, preview.endY, R - 3, 0, TAU);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  // Turret base & rotating barrel
  ctx.save();
  ctx.translate(SHOOTER_X, SHOOTER_Y);

  // Rotating pointer nozzle
  ctx.save();
  ctx.rotate(G.aimAngle + Math.PI / 2);
  const kick = G.recoil * 6;
  rrect(ctx, -11, -38 + kick, 22, 26, 8, '#ffd84a', OUT, 3);
  ctx.fillStyle = '#fff2a6';
  ctx.fillRect(-5, -34 + kick, 5, 16);
  ctx.restore();

  // Base pedestal
  ctx.beginPath();
  ctx.arc(0, 4, 28, Math.PI, TAU);
  ctx.closePath();
  ctx.fillStyle = '#4b3b82';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = OUT;
  ctx.stroke();

  // Active loaded bubble
  if (!G.flying && G.screen !== 'over') {
    drawBubble(ctx, 0, 0, R - 1, G.current.color, G.current.kind, G.frame, 1 - G.recoil * 0.12);
  }

  ctx.restore();
}

function drawSidePanels(ctx: CanvasRenderingContext2D, G: BubbleState, i18n: SharedI18n): void {
  const modeCfg = MODE_INFO[G.mode];

  // --- LEFT PANEL (Score, Mode/Stage, Pressure, Combo/Special) ---
  rrect(ctx, 20, 18, 220, 114, 16, 'rgba(26, 19, 52, 0.88)', 'rgba(255,255,255,0.14)', 2.5);
  txt(ctx, i18n.pick('PONTOS', 'SCORE'), 130, 38, 13, '#ffd84a', 'center', null);
  txt(ctx, String(G.score).padStart(7, '0'), 130, 66, 26, '#fff', 'center', OUT, 5);
  txt(ctx, `${i18n.pick('RECORDE', 'BEST')}: ${Math.max(G.hi, G.score)}`, 130, 102, 14, '#9fd8ff', 'center', null);

  // Mode / Stage Card
  rrect(ctx, 20, 146, 220, 96, 16, 'rgba(26, 19, 52, 0.88)', modeCfg.color, 2.5);
  txt(ctx, i18n.t(modeCfg.label), 130, 168, 14, modeCfg.color, 'center', null);
  if (G.mode === 'puzzle') {
    const st = PUZZLE_STAGES[(G.stage - 1) % PUZZLE_STAGES.length];
    txt(ctx, `${i18n.pick('NÍVEL', 'STAGE')} ${G.stage}/${PUZZLE_STAGES.length}`, 130, 196, 20, '#fff', 'center', OUT, 4);
    txt(ctx, i18n.t(st.name), 130, 222, 14, '#c8f7a0', 'center', null);
  } else {
    txt(ctx, `${i18n.pick('ONDA', 'WAVE')} ${G.stage}`, 130, 198, 22, '#fff', 'center', OUT, 4);
    txt(ctx, i18n.pick('Rebenta sem parar!', 'Pop endlessly!'), 130, 223, 13, '#b6aed4', 'center', null);
  }

  // Ceiling drop pressure meter
  rrect(ctx, 20, 256, 220, 88, 16, 'rgba(26, 19, 52, 0.88)', 'rgba(255,255,255,0.14)', 2.5);
  txt(
    ctx,
    G.mode === 'endless' ? i18n.pick('PRÓXIMA LINHA', 'NEXT ROW IN') : i18n.pick('TETO DESCE EM', 'CEILING DROP'),
    130,
    278,
    13,
    '#ffb3c1',
    'center',
    null,
  );
  const totalDots = Math.max(1, G.maxMisses);
  const gap = Math.min(26, 170 / totalDots);
  const startX = 130 - ((totalDots - 1) * gap) / 2;
  for (let i = 0; i < totalDots; i++) {
    const filled = i < G.missesUntilDrop;
    ctx.beginPath();
    ctx.arc(startX + i * gap, 314, 8, 0, TAU);
    ctx.fillStyle = filled ? (G.missesUntilDrop <= 2 ? '#ff5d7a' : '#ffd84a') : 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = OUT;
    ctx.stroke();
  }

  // Combo & Special Bubble Charge
  rrect(ctx, 20, 358, 220, 164, 16, 'rgba(26, 19, 52, 0.88)', G.streak >= 2 ? '#ffd84a' : 'rgba(255,255,255,0.14)', 2.5);
  txt(ctx, i18n.pick('SEQUÊNCIA', 'STREAK'), 130, 380, 13, '#5ef2e4', 'center', null);
  const mult = G.streak >= 5 ? 4 : G.streak >= 3 ? 3 : G.streak >= 2 ? 2 : 1;
  txt(ctx, G.streak >= 2 ? `${G.streak}×  (×${mult})` : '—', 130, 408, 24, G.streak >= 2 ? '#ffd84a' : '#7b7399', 'center', OUT, 4);

  txt(ctx, i18n.pick('BOLHA ESPECIAL', 'SPECIAL METER'), 130, 448, 12, '#c8f7a0', 'center', null);
  rrect(ctx, 40, 464, 180, 16, 8, 'rgba(255,255,255,0.12)', OUT, 2);
  if (G.specialCharge > 0) {
    rrect(ctx, 42, 466, Math.max(12, (176 * G.specialCharge) / 5), 12, 6, '#5ef2e4', null);
  }
  txt(
    ctx,
    i18n.pick('5 combos = Bomba / Arco-Íris', '5 combos = Bomb / Rainbow'),
    130,
    498,
    11,
    '#b6aed4',
    'center',
    null,
  );

  // --- RIGHT PANEL (Next Bubble + Swap, Controls) ---
  rrect(ctx, 720, 18, 220, 164, 16, 'rgba(26, 19, 52, 0.88)', 'rgba(255,255,255,0.14)', 2.5);
  txt(ctx, i18n.pick('PRÓXIMA BOLHA', 'NEXT BUBBLE'), 830, 40, 13, '#ffd84a', 'center', null);
  drawBubble(ctx, 830, 84, R + 2, G.next.color, G.next.kind, G.frame);

  // Clickable Swap Button
  rrect(ctx, SWAP_BTN.x, SWAP_BTN.y, SWAP_BTN.w, SWAP_BTN.h, 12, '#3b2b6b', '#ffd84a', 2.5);
  txt(ctx, i18n.pick('⇄ TROCAR (C)', '⇄ SWAP (C)'), SWAP_BTN.x + SWAP_BTN.w / 2, SWAP_BTN.y + SWAP_BTN.h / 2 + 1, 14, '#fff', 'center', null);

  // Controls guide
  rrect(ctx, 720, 198, 220, 210, 16, 'rgba(26, 19, 52, 0.88)', 'rgba(255,255,255,0.14)', 2.5);
  txt(ctx, i18n.pick('CONTROLOS', 'CONTROLS'), 830, 220, 14, '#ffd84a', 'center', null);
  const tips: [string, string][] = G.touch
    ? [
        [i18n.pick('Arrastar', 'Drag'), i18n.pick('apontar', 'aim')],
        [i18n.pick('Soltar', 'Release'), i18n.pick('disparar', 'shoot')],
        [i18n.pick('Botão Trocar', 'Swap Btn'), i18n.pick('mudar cor', 'swap bubble')],
      ]
    : [
        [i18n.pick('Rato / Setas', 'Mouse / Keys'), i18n.pick('apontar', 'aim')],
        [i18n.pick('Clique / Espaço', 'Click / Space'), i18n.pick('disparar', 'shoot')],
        [i18n.pick('C / Botão Dir.', 'C / Right Click'), i18n.pick('trocar bolha', 'swap bubble')],
        ['P · R · M', i18n.pick('pausa · rein. · som', 'pause · reset · mute')],
      ];
  tips.forEach((row, idx) => {
    const ry = 252 + idx * 36;
    txt(ctx, row[0], 830, ry, 13, '#ffe066', 'center', null);
    txt(ctx, row[1], 830, ry + 16, 12, '#d5cef0', 'center', null);
  });

  // Legend for special bubbles
  rrect(ctx, 720, 422, 220, 100, 16, 'rgba(26, 19, 52, 0.88)', 'rgba(255,255,255,0.14)', 2.5);
  drawBubble(ctx, 752, 452, 13, 0, 'rainbow', G.frame);
  txt(ctx, i18n.pick('Arco-Íris: junta cores', 'Rainbow: wild match'), 774, 452, 12, '#fff', 'left', null);
  drawBubble(ctx, 752, 492, 13, 0, 'bomb', G.frame);
  txt(ctx, i18n.pick('Bomba: explode área', 'Bomb: blast area'), 774, 492, 12, '#fff', 'left', null);
}

function drawTop5Panel(
  ctx: CanvasRenderingContext2D,
  scores: ScoreEntry[],
  x: number,
  y: number,
  w: number,
  h: number,
  i18n: SharedI18n,
): void {
  rrect(ctx, x, y, w, h, 16, 'rgba(20,14,38,.94)', '#ffd84a', 3);
  txt(ctx, i18n.pick('TOP 5 RECORDES', 'TOP 5 HIGH SCORES'), x + w / 2, y + 26, 20, '#ffd84a', 'center', OUT, 5);
  if (scores.length === 0) {
    txt(
      ctx,
      i18n.pick('Ainda sem pontuações guardadas.', 'No saved scores yet.'),
      x + w / 2,
      y + h / 2 + 8,
      15,
      '#b6aed4',
      'center',
      null,
    );
    return;
  }
  scores.slice(0, 5).forEach((entry, idx) => {
    const ry = y + 58 + idx * 30;
    const rankCol = idx === 0 ? '#ffd84a' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#f4a261' : '#9fd8ff';
    rrect(ctx, x + 14, ry - 12, w - 28, 24, 8, 'rgba(255,255,255,.06)', null);
    txt(ctx, `#${idx + 1}`, x + 28, ry, 14, rankCol, 'left', null);
    txt(ctx, String(entry.score).padStart(7, '0'), x + 66, ry, 16, '#fff', 'left', null);
    if (entry.meta) txt(ctx, entry.meta, x + w - 22, ry, 12, '#c8f7a0', 'right', null);
  });
}

export function renderBubbleShooter(
  ctx: CanvasRenderingContext2D,
  G: BubbleState,
  i18n: SharedI18n,
  storage: SharedStorage,
): void {
  ctx.save();
  if (G.shake > 0.4 && !G.paused) {
    ctx.translate((Math.random() - 0.5) * G.shake * 2, (Math.random() - 0.5) * G.shake * 2);
  }

  drawBackdrop(ctx, G.frame);
  drawBoardFrame(ctx, G);
  drawSidePanels(ctx, G, i18n);

  // Draw board bubbles
  for (let r = 0; r < G.rows.length; r++) {
    const row = G.rows[r];
    for (let c = 0; c < row.cells.length; c++) {
      const cell = row.cells[c];
      if (!cell) continue;
      const pos = cellPos(G.rows, G.ceilingOffset, r, c);
      const wob = cell.wobble > 0 ? 1 + Math.sin(cell.wobble * 0.7) * 0.12 : 1;
      drawBubble(ctx, pos.x, pos.y, R, cell.color, cell.kind, G.frame, wob);
    }
  }

  // Falling detached clusters
  for (const fb of G.falling) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - fb.life / 55);
    drawBubble(ctx, fb.x, fb.y, R, fb.color, fb.kind, G.frame);
    ctx.restore();
  }

  // Flying projectile bubble
  if (G.flying) {
    drawBubble(ctx, G.flying.x, G.flying.y, R, G.flying.color, G.flying.kind, G.frame);
  }

  drawShooter(ctx, G);

  // Particles & score popups
  for (const p of G.parts) {
    const t = p.life / p.max;
    ctx.globalAlpha = 1 - t * t;
    if (p.k === 'ring') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + t * p.r * 2.4, 0, TAU);
      ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.strokeStyle = p.c;
      ctx.stroke();
    } else if (p.k === 'pop' || p.k === 'spark') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, p.r * (1 - t * 0.6)), 0, TAU);
      ctx.fillStyle = p.c;
      ctx.fill();
      if (p.k === 'pop') {
        ctx.lineWidth = 2;
        ctx.strokeStyle = OUT;
        ctx.stroke();
      }
    } else if (p.k === 'txt') {
      txt(ctx, p.s, p.x, p.y, 18, p.c, 'center', OUT, 4);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // --- Overlays ---
  if (G.screen === 'title') {
    ctx.fillStyle = 'rgba(14, 10, 30, 0.76)';
    ctx.fillRect(0, 0, W, H);

    // Decorative floating title bubbles
    const colors: BubbleColorId[] = [0, 1, 2, 3, 4, 5];
    colors.forEach((col, i) => {
      const bx = 170 + i * 124;
      const by = 78 + Math.sin(G.frame * 0.05 + i) * 8;
      drawBubble(ctx, bx, by, 18, col, 'normal', G.frame);
    });

    txt(
      ctx,
      i18n.pick('REBENTA-BOLHAS', 'BUBBLE SHOOTER'),
      W / 2,
      146,
      64,
      '#ffe066',
      'center',
      OUT,
      12,
    );
    txt(
      ctx,
      i18n.pick('APONTA · RICOCHETE · COMBO!', 'AIM · BOUNCE · POP!'),
      W / 2,
      198,
      22,
      '#5ef2e4',
      'center',
      OUT,
      6,
    );

    if (G.showTop5) {
      drawTop5Panel(ctx, storage.getTopScores('bubble-shooter'), 248, 224, 464, 134, i18n);
    } else {
      rrect(ctx, 248, 228, 464, 124, 18, 'rgba(26,19,52,.9)', 'rgba(255,255,255,.16)', 3);
      txt(
        ctx,
        i18n.pick('Junta 3 ou mais bolhas da mesma cor!', 'Match 3 or more bubbles of the same color!'),
        W / 2,
        258,
        17,
        '#fff',
        'center',
        null,
      );
      txt(
        ctx,
        i18n.pick('Derruba grupos soltos para pontos a dobrar!', 'Drop floating clusters for double points!'),
        W / 2,
        288,
        15,
        '#c8f7a0',
        'center',
        null,
      );
      txt(
        ctx,
        i18n.pick('5 combos seguidos dão Bomba ou Arco-Íris!', '5 combos in a row award a Bomb or Rainbow!'),
        W / 2,
        318,
        15,
        '#ffd84a',
        'center',
        null,
      );
    }

    // Mode selector buttons
    for (const m of MODE_RECTS) {
      const cfg = MODE_INFO[m.id];
      const active = G.mode === m.id;
      rrect(
        ctx,
        m.rect.x,
        m.rect.y,
        m.rect.w,
        m.rect.h,
        14,
        active ? cfg.color : 'rgba(26,19,52,.9)',
        active ? '#fff' : cfg.color,
        active ? 3.5 : 2,
      );
      txt(
        ctx,
        i18n.t(cfg.label),
        m.rect.x + m.rect.w / 2,
        m.rect.y + 16,
        16,
        active ? '#1d1336' : '#fff',
        'center',
        null,
      );
      txt(
        ctx,
        i18n.t(cfg.desc),
        m.rect.x + m.rect.w / 2,
        m.rect.y + 34,
        10.5,
        active ? '#2b1d3a' : '#b6aed4',
        'center',
        null,
      );
    }

    // Top 5 button
    rrect(
      ctx,
      TOP5_BTN.x,
      TOP5_BTN.y,
      TOP5_BTN.w,
      TOP5_BTN.h,
      12,
      G.showTop5 ? '#ffd84a' : 'rgba(26,19,52,.9)',
      '#ffd84a',
      2.5,
    );
    txt(
      ctx,
      G.showTop5 ? i18n.pick('INFO', 'INFO') : '🏆 TOP 5',
      TOP5_BTN.x + TOP5_BTN.w / 2,
      TOP5_BTN.y + TOP5_BTN.h / 2 + 1,
      14,
      G.showTop5 ? '#1d1336' : '#ffd84a',
      'center',
      null,
    );

    if ((G.frame >> 5) % 2) {
      txt(
        ctx,
        G.touch
          ? i18n.pick('TOCA PARA COMEÇAR', 'TAP TO START')
          : i18n.pick('ENTER OU CLIQUE PARA COMEÇAR', 'PRESS ENTER OR CLICK TO START'),
        W / 2,
        496,
        24,
        '#fff',
        'center',
        OUT,
        6,
      );
    }
  } else if (G.screen === 'stage-clear') {
    ctx.fillStyle = 'rgba(14, 10, 30, 0.72)';
    ctx.fillRect(0, 0, W, H);
    rrect(ctx, 210, 128, 540, 274, 22, 'rgba(26,19,52,.94)', '#ffd84a', 4);
    const isAllDone = G.mode === 'puzzle' && G.stage >= PUZZLE_STAGES.length;
    txt(
      ctx,
      isAllDone
        ? i18n.pick('TODOS OS NÍVEIS CONCLUÍDOS!', 'ALL STAGES CLEARED!')
        : i18n.pick(`NÍVEL ${G.stage} CONCLUÍDO!`, `STAGE ${G.stage} CLEAR!`),
      W / 2,
      174,
      34,
      '#ffe066',
      'center',
      OUT,
      7,
    );

    for (let i = 0; i < 3; i++) {
      const earned = i < G.stageStars;
      drawStar(ctx, W / 2 + (i - 1) * 76, 240, 28, 13, earned ? '#ffd84a' : 'rgba(255,255,255,.15)');
    }

    txt(
      ctx,
      `${i18n.pick('Disparos', 'Shots')}: ${G.shotsInStage}  ·  ${i18n.pick('Bónus', 'Bonus')}: +${G.stageStars * 1000}`,
      W / 2,
      306,
      19,
      '#c8f7a0',
      'center',
      OUT,
      4,
    );
    if (G.clearT > 30 && (G.frame >> 5) % 2) {
      txt(
        ctx,
        isAllDone
          ? i18n.pick('CLIQUE OU ENTER PARA JOGAR DE NOVO', 'CLICK OR ENTER TO PLAY AGAIN')
          : i18n.pick('CLIQUE OU ENTER PARA O PRÓXIMO NÍVEL', 'CLICK OR ENTER FOR NEXT STAGE'),
        W / 2,
        356,
        18,
        '#fff',
        'center',
        OUT,
        5,
      );
    }
  } else if (G.screen === 'over') {
    ctx.fillStyle = 'rgba(14, 10, 30, 0.78)';
    ctx.fillRect(0, 0, W, H);
    txt(ctx, i18n.pick('FIM DE JOGO', 'GAME OVER'), W / 2, 96, 60, '#ff6b7d', 'center', OUT, 12);

    rrect(ctx, 84, 152, 380, 232, 18, 'rgba(26,19,52,.92)', '#ff6b7d', 3);
    txt(ctx, `${i18n.pick('Pontos: ', 'Score: ')}${G.score}`, 274, 198, 30, '#fff', 'center', OUT, 6);
    txt(
      ctx,
      `${i18n.t(MODE_INFO[G.mode].label)}  ·  ${i18n.pick(G.mode === 'puzzle' ? 'Nível' : 'Onda', G.mode === 'puzzle' ? 'Stage' : 'Wave')} ${G.stage}`,
      274,
      244,
      17,
      '#c8f7a0',
      'center',
      null,
    );
    txt(
      ctx,
      `${i18n.pick('Melhor sequência', 'Best streak')}: ${G.maxStreak}`,
      274,
      278,
      16,
      '#5ef2e4',
      'center',
      null,
    );
    if (G.newHi) {
      txt(ctx, i18n.pick('★ NOVO RECORDE! ★', '★ NEW HIGH SCORE! ★'), 274, 324, 23, '#ffe066', 'center', OUT, 6);
    } else {
      txt(ctx, `${i18n.pick('Recorde: ', 'Best: ')}${G.hi}`, 274, 324, 20, '#9fd8ff', 'center', OUT, 5);
    }

    drawTop5Panel(ctx, storage.getTopScores('bubble-shooter'), 492, 152, 384, 232, i18n);

    if (G.overT > 45 && (G.frame >> 5) % 2) {
      txt(
        ctx,
        G.touch
          ? i18n.pick('TOCA PARA JOGAR OUTRA VEZ', 'TAP TO PLAY AGAIN')
          : i18n.pick('ENTER OU CLIQUE PARA JOGAR OUTRA VEZ', 'ENTER OR CLICK TO PLAY AGAIN'),
        W / 2,
        444,
        22,
        '#fff',
        'center',
        OUT,
        6,
      );
    }
  } else if (G.paused) {
    ctx.fillStyle = 'rgba(14, 10, 30, 0.65)';
    ctx.fillRect(0, 0, W, H);
    txt(ctx, i18n.pick('PAUSA', 'PAUSED'), W / 2, 234, 58, '#fff', 'center', OUT, 10);
    txt(
      ctx,
      G.touch
        ? i18n.pick('Toca para continuar', 'Tap to resume')
        : i18n.pick('P continuar · R recomeçar · M som', 'P resume · R restart · M mute'),
      W / 2,
      292,
      20,
      '#ffe066',
      'center',
      OUT,
      6,
    );
  }
}
