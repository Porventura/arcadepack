import type { SharedI18n } from '../../shared/types';
import type { PirilampoAudio } from './audio';
import { DIFFICULTIES, GROUND, H, ITEM_INFO, OUT, TAU, W } from './constants';
import { clamp, ell, eye, rand, rrect, seg, txt, wing } from './draw';
import type { Bullet, BulletKind, Enemy, EnemyType, ItemKind, PickupItem, PirilampoState, Player } from './types';

/* ---------- Combo Helper ---------- */
export function comboMultiplier(combo: number): number {
  if (combo >= 35) return 4;
  if (combo >= 20) return 3;
  if (combo >= 10) return 2;
  if (combo >= 5) return 1.5;
  return 1;
}

/* ---------- Partículas ---------- */
export function explode(G: PirilampoState, x: number, y: number, size = 1, palette?: string[]): void {
  const cols = palette || ['#ffffff', '#ffe066', '#ff9a3d', '#ff6b5e'];
  for (let i = 0; i < 7 * size; i++) {
    const a = rand(0, TAU);
    const v = rand(1, 4) * Math.sqrt(size);
    G.parts.push({
      k: 'puff',
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0,
      max: rand(16, 30),
      r: rand(5, 11) * Math.sqrt(size),
      c: cols[(Math.random() * cols.length) | 0],
    });
  }
  for (let i = 0; i < 4 * size; i++) {
    const a = rand(0, TAU);
    const v = rand(3, 7);
    G.parts.push({
      k: 'star',
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0,
      max: rand(14, 26),
      r: rand(3, 6),
      c: '#fff7b0',
    });
  }
  G.parts.push({ k: 'ring', x, y, vx: 0, vy: 0, life: 0, max: 16, r: 14 * size, c: '#fff' });
  G.shake = Math.max(G.shake, 3 * size);
}

export function spawnTrail(G: PirilampoState, x: number, y: number, r: number, c: string, max = 16): void {
  G.parts.push({
    k: 'trail',
    x,
    y,
    vx: -G.scrollV * 0.6 + rand(-0.35, 0.2),
    vy: rand(-0.35, 0.35),
    life: 0,
    max,
    r,
    c,
  });
}

export function popup(G: PirilampoState, x: number, y: number, s: string, c = '#fff'): void {
  G.parts.push({ k: 'txt', x, y, vx: 0, vy: -0.9, life: 0, max: 50, s, c });
}

export function updParts(G: PirilampoState): void {
  for (const q of G.parts) {
    q.life++;
    q.x += q.vx;
    q.y += q.vy;
    if (q.k !== 'txt' && q.k !== 'trail') {
      q.vx *= 0.93;
      q.vy *= 0.93;
    }
  }
  G.parts = G.parts.filter(q => q.life < q.max);
}

export function drawParts(ctx: CanvasRenderingContext2D, G: PirilampoState): void {
  for (const q of G.parts) {
    const t = q.life / q.max;
    ctx.globalAlpha = 1 - t * t;
    if (q.k === 'trail') {
      ell(ctx, q.x, q.y, q.r * (1 - t * 0.7), q.r * (1 - t * 0.7), q.c, null);
    } else if (q.k === 'puff') {
      ell(ctx, q.x, q.y, q.r * (1 + t), q.r * (1 + t), q.c, OUT, 2);
    } else if (q.k === 'star') {
      ctx.fillStyle = q.c;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8 + q.life * 0.2;
        const r = i % 2 ? q.r * 0.4 : q.r;
        ctx.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r);
      }
      ctx.fill();
    } else if (q.k === 'ring') {
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r + t * q.r * 3, 0, TAU);
      ctx.lineWidth = 5 * (1 - t) + 1;
      ctx.strokeStyle = q.c;
      ctx.stroke();
    } else if (q.k === 'txt') {
      txt(ctx, q.s, q.x, q.y, 17, q.c, 'center', OUT, 4);
    }
  }
  ctx.globalAlpha = 1;
}

/* ---------- Jogador ---------- */
export function newPlayer(startShield = false): Player {
  return {
    x: 130,
    y: 270,
    power: 1,
    speed: 0,
    shield: startShield,
    cd: 0,
    inv: 150,
    dead: false,
    deadT: 0,
    volley: 0,
    regenTimer: 0,
  };
}

export function addScore(
  G: PirilampoState,
  base: number,
  audio: PirilampoAudio,
  i18n: SharedI18n,
  useMultiplier = true,
): number {
  const diffMult = DIFFICULTIES[G.difficulty].scoreMult;
  const magnetMult = 1 + (G.perks.magnet || 0) * 0.15;
  const cMult = useMultiplier ? comboMultiplier(G.combo) : 1;
  const gained = Math.round(base * (useMultiplier ? diffMult * magnetMult * cMult : 1));
  G.score += gained;
  if (G.score >= G.nextLife) {
    G.lives++;
    G.nextLife += 60000;
    audio.sfx.life();
    popup(G, G.p.x, G.p.y - 30, i18n.pick('+1 VIDA', '+1 LIFE'), '#ff8fa3');
  }
  return gained;
}

export function hurtPlayer(G: PirilampoState, audio: PirilampoAudio, i18n: SharedI18n): void {
  const p = G.p;
  if (p.inv > 0 || p.dead) return;
  p.regenTimer = 0;
  if (p.shield) {
    p.shield = false;
    p.inv = 100;
    G.shake = 6;
    G.hitStop = 3;
    G.combo = Math.floor(G.combo / 2);
    explode(G, p.x, p.y, 1.5, ['#ffffff', '#9ef5ff', '#4ce6a0']);
    popup(G, p.x, p.y - 26, i18n.pick('ESCUDO PARTIDO!', 'SHIELD BROKEN!'), '#9ef5ff');
    audio.sfx.sBreak();
    return;
  }
  p.dead = true;
  p.deadT = 0;
  G.lives--;
  G.levelDeaths++;
  G.combo = 0;
  G.comboTimer = 0;
  G.hitStop = 4;
  p.power = Math.max(1, p.power - 1);
  p.speed = Math.max(0, p.speed - 1);
  explode(G, p.x, p.y, 2);
  audio.sfx.die();
  G.shake = 10;
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  frame: number,
  x: number,
  y: number,
  alpha = 1,
  showShield = false,
): void {
  ctx.save();
  ctx.translate(x, y + Math.sin(frame * 0.15) * 1.5);
  ctx.globalAlpha = alpha;
  const gl = ctx.createRadialGradient(-17, 4, 2, -17, 4, 30 + Math.sin(frame * 0.2) * 4);
  gl.addColorStop(0, 'rgba(240,255,120,.85)');
  gl.addColorStop(1, 'rgba(240,255,120,0)');
  ctx.fillStyle = gl;
  ctx.beginPath();
  ctx.arc(-17, 4, 36, 0, TAU);
  ctx.fill();
  ell(ctx, -15, 4, 12, 9, '#eaff6e');
  wing(ctx, frame, -3, -8, 13, 6, -2.0, 0);
  wing(ctx, frame, -1, -8, 12, 5, -1.5, 1.5);
  seg(ctx, -2, 11, -5, 17);
  seg(ctx, 5, 11, 4, 17);
  ell(ctx, 0, 2, 13, 10, '#d9523f');
  seg(ctx, -4, -7, -6, 11, OUT, 2);
  ell(ctx, 13, -3, 10.5, 10, '#7a4b3a');
  ctx.beginPath();
  ctx.moveTo(10, -12);
  ctx.quadraticCurveTo(10, -24, 19, -24);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(15, -12);
  ctx.quadraticCurveTo(18, -21, 26, -19);
  ctx.stroke();
  ell(ctx, 19, -24, 2.5, 2.5, '#ffd84a', OUT, 2);
  ell(ctx, 26, -19, 2.5, 2.5, '#ffd84a', OUT, 2);
  ell(ctx, 12, -5, 5.5, 5.5, '#dff6ff', OUT, 2.5);
  ell(ctx, 20, -4, 5, 5, '#dff6ff', OUT, 2.5);
  ell(ctx, 13.5, -5, 2.2, 2.2, OUT, null);
  ell(ctx, 21.2, -4, 2, 2, OUT, null);
  ctx.beginPath();
  ctx.arc(17, 2, 3.5, 0.2, Math.PI - 0.6);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (showShield) {
    const r = 30 + Math.sin(frame * 0.18) * 2;
    ell(ctx, 2, -1, r, r, 'rgba(110,245,210,.22)', '#8affdf', 2.5);
    ell(ctx, -9, -12, 7, 4, 'rgba(255,255,255,.55)', null, 0, -0.6);
  }
  ctx.restore();
}

/* ---------- Inimigos ---------- */
const bulletSpeed = (G: PirilampoState): number =>
  2.75 * DIFFICULTIES[G.difficulty].bulletMult * (1 + 0.18 * G.loop + 0.08 * (G.level - 1));
const canShoot = (G: PirilampoState, e: Enemy): boolean => e.x > 90 && e.x < W - 20 && !G.p.dead;

function aimShot(
  G: PirilampoState,
  e: Enemy,
  spread = 0,
  kind: BulletKind = 'ball',
  sp = bulletSpeed(G),
): void {
  const a = Math.atan2(G.p.y - e.y, G.p.x - e.x) + spread;
  G.bullets.push({
    x: e.x - 8,
    y: e.y,
    vx: Math.cos(a) * sp,
    vy: Math.sin(a) * sp,
    r: kind === 'bubble' ? 9 : kind === 'sonic' ? 10 : 5.5,
    kind,
    g: 0,
    t: 0,
  });
}

interface EnemySpec {
  hp: number;
  r: number;
  score: number;
  drop?: ItemKind;
  upd: (G: PirilampoState, e: Enemy) => void;
}

const TYPES: Record<EnemyType, EnemySpec> = {
  mosq: {
    hp: 1,
    r: 13,
    score: 100,
    upd(G, e) {
      e.x -= 3.2;
      e.y = (e.by ?? e.y) + Math.sin(e.t * 0.07 + (e.ph ?? 0)) * (e.amp ?? 30);
      if ((G.loop > 0 || G.difficulty === 'hard') && e.t === 60 && canShoot(G, e) && Math.random() < 0.35) {
        aimShot(G, e);
      }
    },
  },
  vespa: {
    hp: 3,
    r: 16,
    score: 300,
    upd(G, e) {
      if (e.t < 50) e.x -= 4.2;
      else if (e.t < 110) {
        e.y += Math.sin(e.t * 0.25) * 1.2;
        if (e.t === 80 && canShoot(G, e)) aimShot(G, e);
      } else {
        if (e.t === 110) {
          e.vx = 0;
          e.vy = clamp((G.p.y - e.y) / 60, -1.6, 1.6);
        }
        e.vx = (e.vx ?? 0) - 0.28;
        e.x += e.vx;
        e.y += e.vy ?? 0;
      }
    },
  },
  beetle: {
    hp: 9,
    r: 25,
    score: 500,
    drop: 'P',
    upd(G, e) {
      e.x -= 1.2;
      e.y = (e.by ?? e.y) + Math.sin(e.t * 0.03) * 24;
      if (e.t % 100 === 60 && canShoot(G, e)) {
        aimShot(G, e, -0.22);
        aimShot(G, e, 0);
        aimShot(G, e, 0.22);
      }
    },
  },
  spider: {
    hp: 4,
    r: 17,
    score: 300,
    upd(G, e) {
      e.x -= G.scrollV;
      if (e.ph === 0) {
        e.y += 2.6;
        if (e.y >= (e.ty ?? 180)) {
          e.ph = 1;
          e.st = 0;
        }
      } else if (e.ph === 1) {
        e.st = (e.st ?? 0) + 1;
        e.y = (e.ty ?? 180) + Math.sin(e.st * 0.08) * 8;
        if (e.st % 70 === 35 && canShoot(G, e)) aimShot(G, e);
        if (e.st > 200) e.ph = 2;
      } else {
        e.y -= 2.2;
        if (e.y < -30) e.gone = true;
      }
    },
  },
  snail: {
    hp: 5,
    r: 19,
    score: 400,
    upd(G, e) {
      e.x -= G.scrollV + 0.5;
      if (e.t % 95 === 50 && canShoot(G, e)) {
        const d = clamp((e.x - G.p.x) / 70, 1.2, 7);
        G.bullets.push({ x: e.x - 12, y: e.y - 16, vx: -d, vy: -rand(6.5, 8), r: 6, kind: 'glob', g: 0.13, t: 0 });
      }
    },
  },
  moth: {
    hp: 2,
    r: 15,
    score: 200,
    upd(G, e) {
      const turned = e.turned ?? 0;
      const ang = e.ang ?? Math.PI;
      if (e.t > 55 && turned < Math.PI) {
        e.ang = ang - (e.d ?? 1) * 0.05;
        e.turned = turned + 0.05;
        if (Math.abs(e.turned - Math.PI / 2) < 0.026 && canShoot(G, e) && (G.loop > 0 || Math.random() < 0.3)) {
          aimShot(G, e);
        }
      }
      e.x += Math.cos(e.ang ?? Math.PI) * 4.2;
      e.y += Math.sin(e.ang ?? Math.PI) * 4.2;
      if ((e.turned ?? 0) >= Math.PI && e.x > W + 50) e.gone = true;
    },
  },
  carrier: {
    hp: 2,
    r: 17,
    score: 200,
    upd(_G, e) {
      e.x -= 2.5;
      e.y = (e.by ?? e.y) + Math.sin(e.t * 0.05) * 36;
    },
  },
  ladybug: {
    hp: 6,
    r: 18,
    score: 450,
    upd(G, e) {
      const cycle = e.t % 115;
      e.open = cycle >= 60 && cycle <= 88;
      if (!e.open) {
        e.x -= 1.85;
        e.y = (e.by ?? e.y) + Math.sin(e.t * 0.06) * 32;
      }
      if (cycle === 74 && canShoot(G, e)) {
        [-0.36, -0.12, 0.12, 0.36].forEach(a => aimShot(G, e, a));
      }
    },
  },
  dragonfly: {
    hp: 2,
    r: 15,
    score: 280,
    upd(G, e) {
      if (e.t < 24) {
        e.x -= 3.8;
      } else if (e.t < 58) {
        e.y += clamp(G.p.y - e.y, -2.8, 2.8);
        e.aim = true;
      } else {
        e.aim = false;
        e.x -= 9.8;
      }
    },
  },
  bumblebee: {
    hp: 7,
    r: 21,
    score: 500,
    upd(G, e) {
      e.x -= 1.35;
      e.y = (e.by ?? e.y) + Math.sin(e.t * 0.05) * 18;
      if (e.t % 68 === 35 && canShoot(G, e)) {
        G.bullets.push({ x: e.x, y: e.y + 14, vx: -0.9, vy: 1.4, r: 6.5, kind: 'glob', g: 0.09, t: 0 });
      }
      if (e.t % 130 === 95 && canShoot(G, e)) aimShot(G, e);
    },
  },
  mantis: {
    hp: 5,
    r: 19,
    score: 450,
    upd(G, e) {
      e.x -= G.scrollV + 0.9;
      if (e.vy === undefined) e.vy = 0;
      if (e.y >= GROUND - 20 && e.t % 85 === 30) {
        e.vy = -9.6;
        e.shot = false;
      }
      e.y += e.vy;
      e.vy += 0.28;
      if (!e.shot && e.vy > -1 && e.y < GROUND - 70 && canShoot(G, e)) {
        e.shot = true;
        aimShot(G, e, -0.16, 'slash', bulletSpeed(G) * 1.18);
        aimShot(G, e, 0.16, 'slash', bulletSpeed(G) * 1.18);
      }
      if (e.y >= GROUND - 20) {
        e.y = GROUND - 20;
        e.vy = 0;
      }
    },
  },
  bat: {
    hp: 3,
    r: 15,
    score: 320,
    upd(G, e) {
      e.x -= 3.2;
      e.y = (e.by ?? e.y) + Math.sin(clamp(e.t / 135, 0, Math.PI)) * (e.amp ?? 180);
      if (e.t === 68 && canShoot(G, e)) aimShot(G, e, 0, 'sonic', bulletSpeed(G) * 0.9);
    },
  },
  caterpillar: {
    hp: 8,
    r: 18,
    score: 600,
    upd(G, e) {
      e.x -= G.scrollV + 0.85;
      e.y = GROUND - 15;
      if (e.t % 95 === 55 && canShoot(G, e)) {
        [-3.5, -5.0, -6.5].forEach(vx =>
          G.bullets.push({ x: e.x - 10, y: e.y - 12, vx, vy: -rand(5.8, 7.6), r: 6, kind: 'glob', g: 0.13, t: 0 }),
        );
      }
    },
  },
};

export function spawnEnemy(G: PirilampoState, type: EnemyType, o: Partial<Enemy>): Enemy {
  const T = TYPES[type];
  const hpMult = DIFFICULTIES[G.difficulty].hpMult;
  const e: Enemy = {
    type,
    x: W + 40,
    y: 200,
    t: 0,
    flash: 0,
    hp: Math.max(1, Math.ceil(T.hp * hpMult * (1 + 0.45 * G.loop))),
    r: T.r,
    ...o,
  };
  G.enemies.push(e);
  return e;
}

export function damageEnemy(
  G: PirilampoState,
  e: Enemy,
  n: number,
  audio: PirilampoAudio,
  i18n: SharedI18n,
): void {
  if (e.hp <= 0) return;
  e.hp -= n;
  e.flash = 4;
  if (e.hp <= 0) {
    const T = TYPES[e.type];
    G.combo++;
    G.comboTimer = 210;
    if (G.combo > G.comboMax) G.comboMax = G.combo;
    if (G.combo > G.levelMaxCombo) G.levelMaxCombo = G.combo;

    const pts = addScore(G, T.score, audio, i18n, true);
    const mult = comboMultiplier(G.combo);
    popup(G, e.x, e.y - 12, mult > 1 ? `${pts} ×${mult}` : String(pts), mult >= 2 ? '#ffe066' : '#fff');
    explode(G, e.x, e.y, e.r > 20 ? 2 : 1);
    if (e.r >= 20) G.hitStop = Math.max(G.hitStop, 2);
    audio.sfx.boom();

    let drop: ItemKind | undefined = e.drop || T.drop;
    if (!drop && Math.random() < 0.065) {
      const pool: ItemKind[] = ['P', 'P', 'S', 'B', 'E'];
      drop = pool[(Math.random() * pool.length) | 0];
    }
    if (drop) G.items.push({ x: e.x, y: e.y, kind: drop, t: 0 });
  } else {
    audio.sfx.hit();
  }
}

export function updEnemies(G: PirilampoState): void {
  for (const e of G.enemies) {
    e.t++;
    if (e.flash > 0) e.flash--;
    TYPES[e.type].upd(G, e);
    if (e.x < -90 || e.y > H + 80) e.gone = true;
  }
  G.enemies = G.enemies.filter(e => e.hp > 0 && !e.gone);
}

export function drawEnemy(ctx: CanvasRenderingContext2D, G: PirilampoState, e: Enemy): void {
  const px = G.p.x;
  const py = G.p.y;
  const f = G.frame;
  ctx.save();
  ctx.translate(e.x, e.y);
  const hit = e.flash > 0;
  const C = (c: string) => (hit ? '#ffffff' : c);
  switch (e.type) {
    case 'mosq':
      wing(ctx, f, 4, -6, 11, 5, -1.2, e.ph ?? 0);
      wing(ctx, f, 2, -6, 10, 4, -1.7, (e.ph ?? 0) + 1.5);
      ell(ctx, 4, 1, 11, 7, C('#8fa3c7'));
      ell(ctx, -8, -2, 8, 8, C('#b4c2de'));
      seg(ctx, -15, 0, -29, 5, OUT, 2.5);
      eye(ctx, -10, -4, 4.5, e.x - 10, e.y - 4, px, py, true);
      break;
    case 'vespa':
      wing(ctx, f, 2, -9, 14, 6, -1.1, e.t);
      wing(ctx, f, 0, -9, 12, 5, -1.6, e.t + 1.5);
      ctx.beginPath();
      ctx.moveTo(18, 2);
      ctx.lineTo(30, 6);
      ctx.lineTo(18, 8);
      ctx.closePath();
      ctx.fillStyle = OUT;
      ctx.fill();
      ell(ctx, 6, 2, 15, 11, C('#ffd23f'));
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(6, 2, 15, 11, 0, 0, TAU);
      ctx.clip();
      ctx.fillStyle = hit ? '#fff' : OUT;
      ctx.fillRect(3, -12, 5, 28);
      ctx.fillRect(12, -12, 5, 28);
      ctx.restore();
      ell(ctx, -10, -2, 10, 10, C('#ffb347'));
      eye(ctx, -13, -4, 5, e.x - 13, e.y - 4, px, py, true);
      ctx.beginPath();
      ctx.arc(-11, 6, 3, Math.PI + 0.3, TAU - 0.3);
      ctx.lineWidth = 2;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      break;
    case 'beetle':
      seg(ctx, -8, 18, -12, 28);
      seg(ctx, 4, 20, 4, 30);
      seg(ctx, 14, 18, 20, 27);
      ell(ctx, -20, 4, 12, 11, C('#4a3b6b'));
      ctx.beginPath();
      ctx.moveTo(-28, -2);
      ctx.quadraticCurveTo(-42, -10, -36, -24);
      ctx.lineWidth = 5;
      ctx.strokeStyle = OUT;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(4, 8, 26, 26, 0, Math.PI, TAU);
      ctx.closePath();
      ctx.fillStyle = C('#7b5fd0');
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      seg(ctx, 4, -18, 4, 8, OUT, 2.5);
      ell(ctx, -8, -6, 5, 3, 'rgba(255,255,255,.45)', null, 0, -0.6);
      eye(ctx, -23, 1, 5, e.x - 23, e.y + 1, px, py, true);
      break;
    case 'spider':
      seg(ctx, 0, -12, 0, -e.y - 5, 'rgba(255,255,255,.8)', 2);
      for (let i = 0; i < 4; i++) {
        const k = Math.sin(f * 0.15 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(-8, i * 4 - 4);
        ctx.quadraticCurveTo(-24, -14 + i * 6, -26 - i, 6 + i * 5 + k);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = OUT;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(8, i * 4 - 4);
        ctx.quadraticCurveTo(24, -14 + i * 6, 26 + i, 6 + i * 5 - k);
        ctx.stroke();
      }
      ell(ctx, 0, 0, 16, 15, C('#8a3f9e'));
      ell(ctx, 0, -6, 5, 3, 'rgba(255,255,255,.3)', null);
      eye(ctx, -6, 3, 5, e.x - 6, e.y + 3, px, py, true);
      eye(ctx, 6, 3, 5, e.x + 6, e.y + 3, px, py);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(-3, 11);
      ctx.lineTo(-1, 16);
      ctx.lineTo(1, 11);
      ctx.lineTo(3, 16);
      ctx.lineTo(5, 11);
      ctx.fill();
      break;
    case 'snail':
      ctx.beginPath();
      ctx.moveTo(-26, 16);
      ctx.quadraticCurveTo(-30, 2, -20, -2);
      ctx.lineTo(-10, 6);
      ctx.lineTo(24, 8);
      ctx.quadraticCurveTo(30, 16, 22, 16);
      ctx.closePath();
      ctx.fillStyle = C('#9bd36b');
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      seg(ctx, -22, -2, -26, -16);
      seg(ctx, -16, -1, -15, -15);
      eye(ctx, -26, -17, 4.5, e.x - 26, e.y - 17, px, py);
      eye(ctx, -15, -16, 4.5, e.x - 15, e.y - 16, px, py);
      ell(ctx, 6, -4, 17, 17, C('#f29b4b'));
      ctx.beginPath();
      ctx.arc(6, -4, 10, 0.5, 5.2);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(7, -4, 4, 0.8, 4.8);
      ctx.stroke();
      break;
    case 'moth': {
      ctx.rotate((e.ang ?? Math.PI) - Math.PI);
      const fl = 0.55 + Math.abs(Math.sin(f * 0.45 + e.t)) * 0.45;
      ctx.fillStyle = C('#d9b98a');
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 2.5;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.lineTo(12, s * 26 * fl);
        ctx.lineTo(20, s * 8 * fl);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ell(ctx, 11, s * 13 * fl, 3, 3, '#8a5a3c', null);
      }
      ell(ctx, 4, 0, 13, 7, C('#b98f62'));
      ell(ctx, -8, 0, 7, 7, C('#e8d2ad'));
      ell(ctx, -10, -3, 2.5, 2.5, OUT, null);
      ell(ctx, -10, 3, 2.5, 2.5, OUT, null);
      break;
    }
    case 'carrier':
      seg(ctx, 0, 6, 0, 18, OUT, 2);
      rrect(ctx, -11, 18, 22, 18, 4, '#ff6b8b', OUT, 2.5);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(-2, 18, 4, 18);
      ctx.fillRect(-11, 25, 22, 4);
      wing(ctx, f, 2, -5, 17, 5, -1.0, e.t);
      wing(ctx, f, -2, -5, 16, 4, -1.9, e.t + 1.5);
      rrect(ctx, -4, -4, 38, 8, 4, C('#3cc7b4'), OUT, 2.5);
      ell(ctx, -8, 0, 9, 9, C('#59e0cd'));
      eye(ctx, -11, -2, 4.5, e.x - 11, e.y - 2, px, py);
      break;
    case 'ladybug':
      wing(ctx, f, 4, -7, 13, 6, -1.3, e.t);
      ell(ctx, 2, 2, 18, 16, C('#3a2947'));
      if (e.open) {
        ell(ctx, 8, -14, 15, 9, C('#ff4757'), OUT, 2.5, -0.5);
        ell(ctx, 10, 14, 15, 9, C('#ff4757'), OUT, 2.5, 0.5);
        ell(ctx, 0, 2, 7, 7, '#ffcf4a', OUT, 2);
      } else {
        ell(ctx, 4, 2, 17, 15, C('#ff4757'));
        ell(ctx, -2, -4, 3.5, 3.5, OUT, null);
        ell(ctx, 10, -3, 3, 3, OUT, null);
        ell(ctx, 5, 7, 3.5, 3.5, OUT, null);
        ell(ctx, -2, -9, 5, 2.5, 'rgba(255,255,255,.45)', null, 0, -0.4);
      }
      ell(ctx, -13, 0, 9, 9, C('#3a2947'));
      eye(ctx, -16, -2, 4.5, e.x - 16, e.y - 2, px, py, true);
      break;
    case 'dragonfly':
      if (e.aim && (f >> 2) % 2) {
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.setLineDash([8, 8]);
        seg(ctx, -18, 0, -360, 0, '#ff4d6d', 3);
        ctx.restore();
      }
      wing(ctx, f, 2, -4, 18, 5, -1.2, e.t * 1.4);
      wing(ctx, f, 6, -4, 16, 4.5, -1.8, e.t * 1.4 + 1.5);
      rrect(ctx, -4, -3, 38, 7, 3.5, C('#2ec4b6'), OUT, 2.5);
      ell(ctx, -9, 0, 9, 8, C('#5eead4'));
      ell(ctx, -12, -2, 4.5, 4.5, e.aim ? '#ff4d6d' : '#ffe066', OUT, 2);
      break;
    case 'bumblebee':
      wing(ctx, f, 2, -14, 12, 6, -1.2, e.t * 1.3);
      wing(ctx, f, -2, -14, 11, 5, -1.8, e.t * 1.3 + 1.5);
      ell(ctx, 4, 2, 20, 17, C('#ffd84a'));
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(4, 2, 20, 17, 0, 0, TAU);
      ctx.clip();
      ctx.fillStyle = hit ? '#fff' : OUT;
      ctx.fillRect(0, -18, 6, 40);
      ctx.fillRect(11, -18, 6, 40);
      ctx.restore();
      ell(ctx, 4, 2, 20, 17, null);
      ell(ctx, -13, 0, 10, 10, C('#ffb833'));
      ell(ctx, -14, 5, 3, 2, '#ff758f', null);
      eye(ctx, -16, -3, 4.5, e.x - 16, e.y - 3, px, py, true);
      break;
    case 'mantis':
      seg(ctx, -2, 10, -10, 22);
      seg(ctx, 10, 10, 18, 22);
      ell(ctx, 6, 4, 14, 9, C('#7ae54e'), OUT, 3, -0.3);
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.lineTo(-22, 6);
      ctx.lineTo(-14, 16);
      ctx.lineWidth = 4;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.lineTo(-22, 6);
      ctx.lineTo(-14, 16);
      ctx.lineWidth = 2;
      ctx.strokeStyle = C('#a3f77b');
      ctx.stroke();
      ell(ctx, -9, -8, 8, 9, C('#8ef060'), OUT, 3, -0.2);
      eye(ctx, -12, -10, 4.5, e.x - 12, e.y - 10, px, py, true);
      break;
    case 'bat': {
      const fl = Math.sin(f * 0.4 + e.t) * 10;
      ctx.fillStyle = C('#5b3c88');
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 2.5;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.quadraticCurveTo(s * 14, -18 + fl, s * 28, -4 + fl);
        ctx.quadraticCurveTo(s * 18, 6, s * 10, 4);
        ctx.quadraticCurveTo(s * 5, 10, 0, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-9, -8);
      ctx.lineTo(-12, -20);
      ctx.lineTo(-2, -12);
      ctx.lineTo(2, -12);
      ctx.lineTo(12, -20);
      ctx.lineTo(9, -8);
      ctx.closePath();
      ctx.fillStyle = C('#7350a8');
      ctx.fill();
      ctx.stroke();
      ell(ctx, 0, 0, 12, 12, C('#7350a8'));
      ell(ctx, -4, -2, 3.5, 3.5, '#ffe066', OUT, 1.5);
      ell(ctx, 4, -2, 3.5, 3.5, '#ffe066', OUT, 1.5);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(-4, 5);
      ctx.lineTo(-2, 10);
      ctx.lineTo(0, 5);
      ctx.moveTo(1, 5);
      ctx.lineTo(3, 10);
      ctx.lineTo(5, 5);
      ctx.fill();
      break;
    }
    case 'caterpillar':
      for (let i = 3; i >= 0; i--) {
        const bx = i * 14;
        const by = Math.sin(f * 0.25 + i) * 3;
        seg(ctx, bx - 3, by + 8, bx - 4, 15);
        seg(ctx, bx + 3, by + 8, bx + 4, 15);
        ell(ctx, bx, by, 10, 10, C(i === 0 ? '#a7f046' : i % 2 ? '#59c956' : '#7ae359'));
        seg(ctx, bx, by - 9, bx + 2, by - 15, OUT, 2);
      }
      seg(ctx, -4, -8, -8, -19);
      seg(ctx, 2, -8, 1, -19);
      eye(ctx, -4, -2, 4.5, e.x - 4, e.y - 2, px, py, true);
      break;
  }
  ctx.restore();
}

export function drawBullet(ctx: CanvasRenderingContext2D, b: Bullet): void {
  if (b.kind === 'ball') {
    ell(ctx, b.x, b.y, 6.5, 6.5, '#ff7a3d', OUT, 2.5);
    ell(ctx, b.x - 1.5, b.y - 1.5, 2.5, 2.5, '#ffe9b0', null);
  } else if (b.kind === 'glob') {
    ell(ctx, b.x, b.y, 7.5, 7.5, '#b6f04a', OUT, 2.5);
    ell(ctx, b.x - 2, b.y - 2, 2.5, 2.5, '#f3ffd0', null);
  } else if (b.kind === 'bubble') {
    ell(ctx, b.x, b.y, 10, 10, 'rgba(120,200,255,.75)', OUT, 2.5);
    ell(ctx, b.x - 3, b.y - 3, 3, 3, '#fff', null);
  } else if (b.kind === 'sonic') {
    const r = 10 + Math.sin(b.t * 0.4) * 2;
    ell(ctx, b.x, b.y, r, r, 'rgba(217,107,255,.35)', '#e07aff', 3);
    ell(ctx, b.x, b.y, 4.5, 4.5, '#fff', null);
  } else if (b.kind === 'feather') {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ell(ctx, 0, 0, 12, 4.5, '#ffca7a', OUT, 2);
    seg(ctx, -10, 0, 8, 0, '#8a5a3c', 2);
    ctx.restore();
  } else if (b.kind === 'slash') {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI);
    ctx.beginPath();
    ctx.arc(0, 0, 12, -1.1, 1.1);
    ctx.lineWidth = 6;
    ctx.strokeStyle = OUT;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#9eff8a';
    ctx.stroke();
    ctx.restore();
  }
}

export function drawItem(ctx: CanvasRenderingContext2D, x: number, y: number, kind: ItemKind): void {
  ell(ctx, x, y, 15, 15, ITEM_INFO[kind].color, OUT, 3);
  ell(ctx, x - 5, y - 6, 5, 3, 'rgba(255,255,255,.55)', null, 0, -0.6);
  txt(ctx, kind, x, y + 1, 18, '#fff', 'center', OUT, 4);
}

export function collectItem(
  G: PirilampoState,
  it: PickupItem,
  audio: PirilampoAudio,
  i18n: SharedI18n,
): void {
  const p = G.p;
  if (it.kind === 'P') {
    if (p.power < 5) p.power++;
    else addScore(G, 1000, audio, i18n, false);
  } else if (it.kind === 'S') {
    if (p.speed < 3) p.speed++;
    else addScore(G, 1000, audio, i18n, false);
  } else if (it.kind === 'B') {
    if (G.bombs < 5) G.bombs++;
    else addScore(G, 1000, audio, i18n, false);
  } else if (it.kind === 'E') {
    if (!p.shield) {
      p.shield = true;
      audio.sfx.shield();
    } else {
      addScore(G, 1500, audio, i18n, false);
    }
  }
  popup(G, p.x, p.y - 28, i18n.t(ITEM_INFO[it.kind].label), ITEM_INFO[it.kind].color);
  if (it.kind !== 'E') audio.sfx.item();
}
