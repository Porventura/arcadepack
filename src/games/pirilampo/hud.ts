import type { ScoreEntry, SharedAudio, SharedI18n, SharedStorage } from '../../shared/types';
import {
  BOMB_BTN,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  H,
  ITEM_INFO,
  LEVEL_INFO,
  OUT,
  PERKS,
  TAU,
  W,
} from './constants';
import { ell, rrect, seg, txt } from './draw';
import { comboMultiplier, drawItem, drawPlayer } from './entities';
import type { Difficulty, PerkId, PirilampoState } from './types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const DIFF_RECTS: { id: Difficulty; rect: Rect }[] = DIFFICULTY_ORDER.map((id, i) => ({
  id,
  rect: { x: 350 + i * 126, y: 400, w: 116, h: 36 },
}));

export const TOP5_BTN: Rect = { x: 750, y: 400, w: 120, h: 36 };

export const PERK_CARDS: Rect[] = [
  { x: 75, y: 158, w: 252, h: 274 },
  { x: 354, y: 158, w: 252, h: 274 },
  { x: 633, y: 158, w: 252, h: 274 },
];

export function hitRect(pt: { x: number; y: number }, r: Rect): boolean {
  return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y + 6 * s);
  ctx.bezierCurveTo(x - 10 * s, y - 2 * s, x - 5 * s, y - 9 * s, x, y - 3 * s);
  ctx.bezierCurveTo(x + 5 * s, y - 9 * s, x + 10 * s, y - 2 * s, x, y + 6 * s);
  ctx.fillStyle = '#ff5d7a';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUT;
  ctx.stroke();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  fill: string,
  stroke = OUT,
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 10;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = stroke;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function pips(ctx: CanvasRenderingContext2D, x: number, y: number, n: number, max: number, col: string): void {
  for (let i = 0; i < max; i++) {
    rrect(ctx, x + i * 10, y - 7, 7, 14, 2.5, i < n ? col : 'rgba(255,255,255,.18)', OUT, 2);
  }
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, fontSize: number): string[] {
  ctx.font = `700 ${fontSize}px 'Fredoka','Trebuchet MS','Segoe UI',sans-serif`;
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawPerkIcon(ctx: CanvasRenderingContext2D, id: PerkId, x: number, y: number, scale = 1): void {
  const col = PERKS[id].color;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ell(ctx, 0, 0, 34, 34, 'rgba(255,255,255,0.12)', col, 3.5);
  switch (id) {
    case 'homing':
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, TAU);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = col;
      ctx.stroke();
      seg(ctx, -22, 0, -11, 0, col, 3);
      seg(ctx, 11, 0, 22, 0, col, 3);
      seg(ctx, 0, -22, 0, -11, col, 3);
      seg(ctx, 0, 11, 0, 22, col, 3);
      ell(ctx, 0, 0, 6, 6, '#fff06a', OUT, 2);
      break;
    case 'rapid':
      for (const oy of [-10, 0, 10]) {
        ell(ctx, oy === 0 ? 4 : -4, oy, 12, 4.5, '#fff06a', '#e08a1e', 2);
      }
      break;
    case 'magnet':
      ctx.beginPath();
      ctx.arc(0, -4, 15, Math.PI, 0, false);
      ctx.lineTo(15, 13);
      ctx.lineTo(7, 13);
      ctx.lineTo(7, -4);
      ctx.arc(0, -4, 7, 0, Math.PI, true);
      ctx.lineTo(-7, 13);
      ctx.lineTo(-15, 13);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-15, 7, 8, 6);
      ctx.fillRect(7, 7, 8, 6);
      break;
    case 'regen':
      ell(ctx, 0, 0, 19, 19, 'rgba(76,230,160,.32)', '#8affdf', 3.5);
      ell(ctx, -6, -7, 5, 3, 'rgba(255,255,255,.7)', null, 0, -0.6);
      seg(ctx, 0, -8, 0, 8, '#fff', 3.5);
      seg(ctx, -8, 0, 8, 0, '#fff', 3.5);
      break;
    case 'megaflash':
      drawStar(ctx, 0, 0, 20, 9, '#ffd84a', OUT);
      ell(ctx, 0, 0, 6, 6, '#fff', null);
      break;
    case 'vitality':
      heart(ctx, 0, 2, 2.2);
      break;
  }
  ctx.restore();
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
  rrect(ctx, x, y, w, h, 16, 'rgba(20,14,38,.9)', '#ffd84a', 3);
  txt(ctx, i18n.pick('TOP 5 RECORDES', 'TOP 5 HIGH SCORES'), x + w / 2, y + 26, 20, '#ffd84a', 'center', OUT, 5);
  if (scores.length === 0) {
    txt(
      ctx,
      i18n.pick('Ainda sem pontuações guardadas.', 'No saved scores yet.'),
      x + w / 2,
      y + h / 2 + 6,
      16,
      '#b6aed4',
      'center',
      null,
    );
    return;
  }
  scores.slice(0, 5).forEach((entry, idx) => {
    const ry = y + 60 + idx * 32;
    const rankCol = idx === 0 ? '#ffd84a' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#f4a261' : '#9fd8ff';
    rrect(ctx, x + 14, ry - 13, w - 28, 26, 8, 'rgba(255,255,255,.06)', null);
    txt(ctx, `#${idx + 1}`, x + 28, ry, 15, rankCol, 'left', null);
    txt(ctx, String(entry.score).padStart(7, '0'), x + 68, ry, 17, '#fff', 'left', null);
    if (entry.meta) {
      txt(ctx, entry.meta, x + w - 24, ry, 12, '#c8f7a0', 'right', null);
    }
  });
}

export function drawHUD(
  ctx: CanvasRenderingContext2D,
  G: PirilampoState,
  i18n: SharedI18n,
  audio: SharedAudio,
): void {
  const p = G.p;
  const lv = LEVEL_INFO[G.level - 1];
  const diff = DIFFICULTIES[G.difficulty];
  const muted = audio.isMuted();

  ctx.fillStyle = 'rgba(27,20,48,.82)';
  ctx.fillRect(0, 0, W, 38);

  txt(ctx, i18n.pick('PONTOS', 'SCORE'), 14, 20, 12, '#ffd84a', 'left', null);
  txt(ctx, String(G.score).padStart(7, '0'), 68, 20, 18, '#fff', 'left', null);
  txt(ctx, i18n.pick('RECORDE', 'BEST'), 172, 20, 12, '#9fd8ff', 'left', null);
  txt(ctx, String(Math.max(G.hi, G.score)).padStart(7, '0'), 234, 20, 18, '#fff', 'left', null);

  heart(ctx, 344, 19, 1.05);
  txt(ctx, '×' + Math.max(0, G.lives), 358, 20, 17, '#fff', 'left', null);
  ell(ctx, 404, 19, 8.5, 8.5, '#ffc830', OUT, 2);
  txt(ctx, '×' + G.bombs, 417, 20, 17, '#fff', 'left', null);
  if (p.shield) ell(ctx, 458, 19, 8.5, 8.5, '#4ce6a0', OUT, 2);

  txt(ctx, i18n.pick('TIRO', 'SHOT'), 482, 20, 12, '#ff9a9a', 'left', null);
  pips(ctx, 518, 19, p.power, 5, '#ff5d5d');
  txt(ctx, i18n.pick('VEL', 'SPD'), 582, 20, 12, '#9fd0ff', 'left', null);
  pips(ctx, 612, 19, p.speed + 1, 4, '#4aa8ff');

  // Difficulty pill
  rrect(ctx, 672, 8, 56, 22, 11, 'rgba(255,255,255,.1)', diff.color, 2);
  txt(ctx, i18n.t(diff.short).toUpperCase(), 700, 19, 11, diff.color, 'center', null);

  const loopTag = G.loop ? `${i18n.pick('V', 'L')}${G.loop + 1} · ` : '';
  const tag = `${loopTag}${i18n.pick('NÍVEL', 'LEVEL')} ${G.level}/3`;
  txt(ctx, tag, W - 14, 20, 15, '#c8f7a0', 'right', null);
  if (muted) txt(ctx, i18n.pick('SEM SOM', 'MUTED'), W - 118, 20, 12, '#ff9a9a', 'right', null);

  // Combo meter pill
  if (G.combo >= 2 && G.comboTimer > 0) {
    const mult = comboMultiplier(G.combo);
    const pulse = 1 + Math.sin(G.frame * 0.25) * (mult >= 2 ? 0.05 : 0.02);
    const col = mult >= 3 ? '#ff5d7a' : mult >= 2 ? '#ffd84a' : '#5ef2e4';
    ctx.save();
    ctx.translate(14, 48);
    ctx.scale(pulse, pulse);
    rrect(ctx, 0, 0, 166, 32, 10, 'rgba(27,20,48,.82)', col, 2.5);
    txt(ctx, `COMBO ${G.combo}`, 12, 13, 13, '#fff', 'left', null);
    txt(ctx, `×${mult}`, 154, 13, 15, col, 'right', null);
    rrect(ctx, 10, 23, 146, 5, 2.5, 'rgba(255,255,255,.15)', null);
    rrect(ctx, 10, 23, Math.max(4, (146 * G.comboTimer) / 210), 5, 2.5, col, null);
    ctx.restore();
  }

  // Active perks mini-badges (top-right below HUD)
  const owned = (Object.keys(G.perks) as PerkId[]).filter(k => G.perks[k] > 0);
  if (owned.length > 0) {
    owned.forEach((id, idx) => {
      const bx = W - 26 - idx * 32;
      const by = 56;
      ell(ctx, bx, by, 13, 13, 'rgba(27,20,48,.82)', PERKS[id].color, 2.5);
      drawPerkIcon(ctx, id, bx, by, 0.3);
      if (G.perks[id] > 1) {
        txt(ctx, String(G.perks[id]), bx + 9, by + 9, 10, '#fff', 'center', OUT, 3);
      }
    });
  }

  // Boss HP bar
  if (G.boss && G.boss.state !== 'enter') {
    const b = G.boss;
    const w = 420;
    const x = (W - w) / 2;
    const y = H - 26;
    rrect(ctx, x - 3, y - 3, w + 6, 16, 8, 'rgba(27,20,48,.8)', OUT, 3);
    if (b.hp > 0) {
      rrect(ctx, x, y, Math.max(10, (w * b.hp) / b.max), 10, 5, b.hp < b.max / 2 ? '#ff5d5d' : '#8be36a', null);
    }
    txt(ctx, i18n.t(lv.boss), W / 2, y - 14, 15, '#fff', 'center', OUT, 4);
  }

  if (G.touch) {
    ctx.globalAlpha = G.bombs > 0 ? 0.85 : 0.35;
    ell(ctx, BOMB_BTN.x, BOMB_BTN.y, BOMB_BTN.r, BOMB_BTN.r, '#ffc830', OUT, 4);
    txt(ctx, i18n.pick('CLARÃO', 'FLASH'), BOMB_BTN.x, BOMB_BTN.y, 14, '#fff', 'center', OUT, 4);
    ctx.globalAlpha = 1;
  }

  if (G.banner > 0) {
    ctx.globalAlpha = Math.min(1, G.banner / 30);
    const pre = G.loop ? `${i18n.pick('VOLTA', 'LOOP')} ${G.loop + 1} · ` : '';
    txt(ctx, `${pre}${i18n.pick('NÍVEL', 'LEVEL')} ${G.level} — ${i18n.t(lv.name)}`, W / 2, 210, 40, '#fff', 'center', OUT, 9);
    txt(
      ctx,
      G.loop ? i18n.pick('Os bichos voltaram mais zangados!', 'The critters are back and angrier!') : i18n.t(lv.sub),
      W / 2,
      256,
      22,
      '#ffe066',
      'center',
      OUT,
      6,
    );
    ctx.globalAlpha = 1;
  }

  // Dramatic Boss Warning Banner
  if (G.warn > 0) {
    const t = Math.min(1, (200 - G.warn) / 18, G.warn / 24);
    ctx.save();
    ctx.globalAlpha = t;
    ctx.fillStyle = 'rgba(27,10,30,.72)';
    ctx.fillRect(0, 178, W, 134);
    // Animated warning stripes
    ctx.fillStyle = '#ff4d5e';
    const shift = (G.frame * 4) % 40;
    for (let sx = -40; sx < W + 40; sx += 40) {
      ctx.fillRect(sx + shift, 178, 20, 8);
      ctx.fillRect(sx - shift, 304, 20, 8);
    }
    if ((G.warn >> 3) % 2) {
      txt(ctx, i18n.pick('ALERTA DE BOSS!', 'BOSS WARNING!'), W / 2, 224, 52, '#ff4d5e', 'center', '#fff', 10);
    } else {
      txt(ctx, i18n.pick('ALERTA DE BOSS!', 'BOSS WARNING!'), W / 2, 224, 52, '#ffd84a', 'center', OUT, 10);
    }
    txt(ctx, i18n.t(lv.boss), W / 2, 274, 26, '#fff', 'center', OUT, 6);
    ctx.restore();
  }

  // Level Clear + 1–3 Stars Rating
  if (G.clear > 24) {
    const title =
      G.level === 3
        ? i18n.pick('BOSQUE SALVO! VOLTA COMPLETA!', 'WOODS SAVED! LOOP CLEAR!')
        : i18n.pick(`NÍVEL ${G.level} CONCLUÍDO!`, `LEVEL ${G.level} COMPLETE!`);
    rrect(ctx, 180, 118, 600, 250, 22, 'rgba(22,15,42,.85)', '#ffd84a', 4);
    txt(ctx, title, W / 2, 158, 34, '#ffe066', 'center', OUT, 8);

    // 3 Star slots with pop-in timing
    for (let i = 0; i < 3; i++) {
      const earned = i < G.levelStars && G.clear > 45 + i * 24;
      const pop = earned ? Math.min(1, (G.clear - (45 + i * 24)) / 10) : 1;
      const sx = W / 2 + (i - 1) * 76;
      const sy = 222;
      drawStar(ctx, sx, sy, 28 * (earned ? 0.7 + 0.3 * pop : 0.9), 13 * (earned ? 0.7 + 0.3 * pop : 0.9), earned ? '#ffd84a' : 'rgba(255,255,255,.15)');
    }

    txt(
      ctx,
      `${i18n.pick('Bónus vidas', 'Lives bonus')}: ${Math.max(0, G.lives)}×2000  ·  ${i18n.pick('Estrelas', 'Stars')}: ${G.levelStars}×1500`,
      W / 2,
      284,
      18,
      '#fff',
      'center',
      OUT,
      5,
    );
    const cond = `${i18n.pick('Combo máx', 'Max combo')}: ${G.levelMaxCombo}  ·  ${
      G.levelDeaths === 0 ? i18n.pick('Sem mortes!', 'No deaths!') : i18n.pick(`Mortes: ${G.levelDeaths}`, `Deaths: ${G.levelDeaths}`)
    }`;
    txt(ctx, cond, W / 2, 316, 16, '#c8f7a0', 'center', OUT, 4);
    if (G.clear > 130) {
      txt(ctx, i18n.pick('A preparar melhorias…', 'Preparing upgrades…'), W / 2, 346, 16, '#ffd84a', 'center', OUT, 4);
    }
  }

  if (G.paused) {
    ctx.fillStyle = 'rgba(27,20,48,.58)';
    ctx.fillRect(0, 0, W, H);
    txt(ctx, i18n.pick('PAUSA', 'PAUSED'), W / 2, 232, 60, '#fff', 'center', OUT, 10);
    txt(
      ctx,
      G.touch
        ? i18n.pick('Toca para continuar', 'Tap to resume')
        : i18n.pick('P continuar · R recomeçar · M som', 'P resume · R restart · M mute'),
      W / 2,
      292,
      21,
      '#ffe066',
      'center',
      OUT,
      6,
    );
  }
}

export function drawPerkScreen(ctx: CanvasRenderingContext2D, G: PirilampoState, i18n: SharedI18n): void {
  ctx.fillStyle = 'rgba(18,12,36,.78)';
  ctx.fillRect(0, 0, W, H);

  txt(
    ctx,
    i18n.pick('ESCOLHE UMA MELHORIA!', 'CHOOSE AN UPGRADE!'),
    W / 2,
    82,
    42,
    '#ffe066',
    'center',
    OUT,
    9,
  );
  const nextInfo =
    G.level < 3
      ? `${i18n.pick('Próximo: ', 'Next: ')}${i18n.t(LEVEL_INFO[G.level].name)}`
      : i18n.pick(`Próximo: Volta ${G.loop + 2}!`, `Next: Loop ${G.loop + 2}!`);
  txt(ctx, nextInfo, W / 2, 122, 18, '#c8f7a0', 'center', OUT, 5);

  G.perkChoices.forEach((id, i) => {
    const def = PERKS[id];
    const r = PERK_CARDS[i];
    const selected = G.perkSelected === i;
    const bob = selected ? Math.sin(G.frame * 0.12) * 4 - 4 : 0;
    const y = r.y + bob;

    ctx.save();
    rrect(
      ctx,
      r.x,
      y,
      r.w,
      r.h,
      20,
      selected ? 'rgba(46,32,84,.96)' : 'rgba(28,20,54,.9)',
      selected ? '#ffd84a' : def.color,
      selected ? 5 : 3,
    );

    // Key badge [1] [2] [3]
    rrect(ctx, r.x + 14, y + 14, 34, 26, 8, 'rgba(0,0,0,.38)', selected ? '#ffd84a' : 'rgba(255,255,255,.25)', 2);
    txt(ctx, String(i + 1), r.x + 31, y + 27, 15, '#fff', 'center', null);

    // Owned level badge
    const lvl = G.perks[id] || 0;
    if (lvl > 0) {
      rrect(ctx, r.x + r.w - 66, y + 14, 52, 24, 8, def.color, OUT, 2);
      txt(ctx, `${i18n.pick('Nv', 'Lv')}.${lvl + 1}`, r.x + r.w - 40, y + 26, 12, '#1f1433', 'center', null);
    }

    drawPerkIcon(ctx, id, r.x + r.w / 2, y + 84, 1.12);
    txt(ctx, i18n.t(def.title), r.x + r.w / 2, y + 148, 20, '#fff', 'center', OUT, 5);

    const lines = wrapLines(ctx, i18n.t(def.desc), r.w - 32, 15);
    lines.forEach((line, li) => {
      txt(ctx, line, r.x + r.w / 2, y + 184 + li * 21, 15, '#d5cef0', 'center', null);
    });

    // Bottom select pill
    rrect(
      ctx,
      r.x + 36,
      y + r.h - 44,
      r.w - 72,
      30,
      15,
      selected ? '#ffd84a' : 'rgba(255,255,255,.12)',
      OUT,
      2.5,
    );
    txt(
      ctx,
      i18n.pick('ESCOLHER', 'PICK'),
      r.x + r.w / 2,
      y + r.h - 29,
      14,
      selected ? '#1f1433' : '#fff',
      'center',
      null,
    );
    ctx.restore();
  });

  txt(
    ctx,
    G.touch
      ? i18n.pick('Toca numa carta para continuar', 'Tap a card to continue')
      : i18n.pick('Clique, teclas 1-3, ou Setas + Enter', 'Click, keys 1-3, or Arrows + Enter'),
    W / 2,
    476,
    18,
    '#fff',
    'center',
    OUT,
    5,
  );
}

export function drawTitle(
  ctx: CanvasRenderingContext2D,
  G: PirilampoState,
  i18n: SharedI18n,
  storage: SharedStorage,
): void {
  const f = G.frame;
  ctx.fillStyle = 'rgba(27,20,48,.28)';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, 106);
  ctx.rotate(Math.sin(f * 0.03) * 0.02);
  txt(ctx, 'PIRILAMPO', 0, 0, 96, '#fff06a', 'center', OUT, 16);
  txt(ctx, 'PIRILAMPO', 0, -3, 96, '#fff06a', 'center', '#e2681c', 5);
  ctx.restore();
  txt(
    ctx,
    i18n.pick('ZARAGATA NO PRADO · 3 NÍVEIS', 'MEADOW MAYHEM · 3 LEVELS'),
    W / 2,
    176,
    26,
    '#fff',
    'center',
    OUT,
    7,
  );

  ctx.save();
  ctx.translate(186, 304 + Math.sin(f * 0.05) * 10);
  ctx.scale(2.5, 2.5);
  drawPlayer(ctx, f, 0, 0, 1, true);
  ctx.restore();

  if (G.showTop5) {
    drawTop5Panel(ctx, storage.getTopScores('pirilampo'), 350, 212, 520, 180, i18n);
  } else {
    rrect(ctx, 350, 212, 520, 176, 18, 'rgba(27,20,48,.82)', OUT, 4);
    const rows: [string, string][] = G.touch
      ? [
          [i18n.pick('Arrastar o dedo', 'Drag finger'), i18n.pick('voar (dispara sozinho)', 'fly (auto-fire)')],
          [i18n.pick('Botão CLARÃO', 'FLASH button'), i18n.pick('limpa o ecrã', 'clears the screen')],
          ['', ''],
          ['', ''],
        ]
      : [
          [i18n.pick('Setas / WASD / 🎮', 'Arrows / WASD / 🎮'), i18n.pick('voar', 'fly')],
          [i18n.pick('Espaço ou Z', 'Space or Z'), i18n.pick('disparar (manter premido)', 'shoot (hold)')],
          ['X', i18n.pick('clarão — limpa o ecrã', 'flash — clears the screen')],
          ['P · M · F', i18n.pick('pausa · som · ecrã inteiro', 'pause · mute · fullscreen')],
        ];
    rows.forEach((r, i) => {
      txt(ctx, r[0], 374, 238 + i * 25, 16, '#ffe066', 'left', null);
      txt(ctx, r[1], 544, 238 + i * 25, 16, '#fff', 'left', null);
    });

    drawItem(ctx, 386, 356, 'P');
    txt(ctx, i18n.t(ITEM_INFO.P.short), 408, 357, 14, '#fff', 'left', null);
    drawItem(ctx, 470, 356, 'S');
    txt(ctx, i18n.t(ITEM_INFO.S.short), 492, 357, 14, '#fff', 'left', null);
    drawItem(ctx, 600, 356, 'B');
    txt(ctx, i18n.t(ITEM_INFO.B.short), 622, 357, 14, '#fff', 'left', null);
    drawItem(ctx, 706, 356, 'E');
    txt(ctx, i18n.t(ITEM_INFO.E.short), 728, 357, 14, '#fff', 'left', null);
  }

  // Difficulty selector pills
  for (const d of DIFF_RECTS) {
    const cfg = DIFFICULTIES[d.id];
    const active = G.difficulty === d.id;
    rrect(
      ctx,
      d.rect.x,
      d.rect.y,
      d.rect.w,
      d.rect.h,
      12,
      active ? cfg.color : 'rgba(27,20,48,.82)',
      active ? '#fff' : cfg.color,
      active ? 3.5 : 2,
    );
    txt(
      ctx,
      i18n.t(cfg.label),
      d.rect.x + d.rect.w / 2,
      d.rect.y + d.rect.h / 2 + 1,
      15,
      active ? '#1f1433' : '#fff',
      'center',
      null,
    );
  }

  // Top 5 toggle button
  rrect(
    ctx,
    TOP5_BTN.x,
    TOP5_BTN.y,
    TOP5_BTN.w,
    TOP5_BTN.h,
    12,
    G.showTop5 ? '#ffd84a' : 'rgba(27,20,48,.82)',
    '#ffd84a',
    2.5,
  );
  txt(
    ctx,
    G.showTop5 ? i18n.pick('CONTROLOS', 'CONTROLS') : '🏆 TOP 5',
    TOP5_BTN.x + TOP5_BTN.w / 2,
    TOP5_BTN.y + TOP5_BTN.h / 2 + 1,
    14,
    G.showTop5 ? '#1f1433' : '#ffd84a',
    'center',
    null,
  );

  if ((f >> 5) % 2) {
    txt(
      ctx,
      G.touch
        ? i18n.pick('TOCA PARA COMEÇAR', 'TAP TO START')
        : i18n.pick('ENTER OU CLIQUE PARA COMEÇAR', 'PRESS ENTER OR CLICK TO START'),
      W / 2,
      478,
      25,
      '#fff',
      'center',
      OUT,
      7,
    );
  }

  if (G.hi) {
    txt(
      ctx,
      `${i18n.pick('RECORDE', 'BEST')}  ${String(G.hi).padStart(7, '0')}`,
      W / 2,
      22,
      18,
      '#fff',
      'center',
      OUT,
      5,
    );
  }
  if (G.gamepadConnected) {
    rrect(ctx, W - 156, 10, 144, 26, 13, 'rgba(27,20,48,.8)', '#5ef2e4', 2);
    txt(ctx, i18n.pick('🎮 COMANDO', '🎮 GAMEPAD'), W - 84, 23, 12, '#5ef2e4', 'center', null);
  }
}

export function drawOver(
  ctx: CanvasRenderingContext2D,
  G: PirilampoState,
  i18n: SharedI18n,
  storage: SharedStorage,
): void {
  const lv = LEVEL_INFO[G.level - 1];
  const diff = DIFFICULTIES[G.difficulty];
  ctx.fillStyle = 'rgba(20,14,36,.72)';
  ctx.fillRect(0, 0, W, H);
  txt(ctx, i18n.pick('FIM DE JOGO', 'GAME OVER'), W / 2, 100, 62, '#ff6b7d', 'center', OUT, 12);

  // Left summary card
  rrect(ctx, 84, 156, 380, 234, 18, 'rgba(27,20,48,.9)', '#ff6b7d', 3);
  txt(ctx, `${i18n.pick('Pontos: ', 'Score: ')}${G.score}`, 274, 200, 30, '#fff', 'center', OUT, 6);
  txt(
    ctx,
    i18n.pick(`Nível ${G.level} — ${i18n.t(lv.name)}`, `Level ${G.level} — ${i18n.t(lv.name)}`),
    274,
    244,
    17,
    '#c8f7a0',
    'center',
    null,
  );
  txt(
    ctx,
    `${i18n.pick('Dificuldade', 'Difficulty')}: ${i18n.t(diff.label)}  ·  Combo: ${G.comboMax}`,
    274,
    278,
    16,
    diff.color,
    'center',
    null,
  );
  if (G.newHi) {
    txt(ctx, i18n.pick('★ NOVO RECORDE! ★', '★ NEW HIGH SCORE! ★'), 274, 326, 24, '#ffe066', 'center', OUT, 6);
  } else {
    txt(ctx, `${i18n.pick('Recorde: ', 'Best: ')}${G.hi}`, 274, 326, 20, '#9fd8ff', 'center', OUT, 5);
  }

  // Right Top 5 panel
  drawTop5Panel(ctx, storage.getTopScores('pirilampo'), 492, 156, 384, 234, i18n);

  if (G.overT > 60 && (G.frame >> 5) % 2) {
    txt(
      ctx,
      G.touch
        ? i18n.pick('TOCA PARA JOGAR OUTRA VEZ', 'TAP TO PLAY AGAIN')
        : i18n.pick('ENTER PARA JOGAR OUTRA VEZ', 'PRESS ENTER TO PLAY AGAIN'),
      W / 2,
      444,
      24,
      '#fff',
      'center',
      OUT,
      6,
    );
  }
}
