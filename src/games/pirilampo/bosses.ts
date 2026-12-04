import type { SharedI18n } from '../../shared/types';
import type { PirilampoAudio } from './audio';
import { DIFFICULTIES, GROUND, OUT, TAU, W } from './constants';
import { clamp, ell, eye, rand, rrect, seg, wing } from './draw';
import { addScore, damageEnemy, explode, hurtPlayer, popup, spawnEnemy } from './entities';
import type { Boss, PirilampoState } from './types';

export function spawnBoss(G: PirilampoState, lv: 1 | 2 | 3 = G.level): void {
  const hpMult = DIFFICULTIES[G.difficulty].hpMult;
  if (lv === 1) {
    const max = Math.round(400 * hpMult * (1 + 0.4 * G.loop));
    G.boss = {
      kind: 'frog',
      x: W + 170,
      y: GROUND - 104,
      bx: W - 150,
      by: GROUND - 104,
      r: 78,
      hp: max,
      max,
      t: 0,
      state: 'enter',
      st: 0,
      flash: 0,
      mouth: 0,
      last: '',
      tl: 0,
      ta: Math.PI,
      tmax: 0,
      ty: 240,
      sx: 0,
      sy: 0,
      budget: 3,
    };
  } else if (lv === 2) {
    const max = Math.round(520 * hpMult * (1 + 0.4 * G.loop));
    G.boss = {
      kind: 'dragonfly',
      x: W + 170,
      y: 240,
      bx: W - 165,
      by: 240,
      r: 62,
      hp: max,
      max,
      t: 0,
      state: 'enter',
      st: 0,
      flash: 0,
      mouth: 0,
      last: '',
      tl: 0,
      ta: Math.PI,
      tmax: 0,
      ty: 240,
      sx: 0,
      sy: 0,
      budget: 3.2,
    };
  } else {
    const max = Math.round(640 * hpMult * (1 + 0.4 * G.loop));
    G.boss = {
      kind: 'owl',
      x: W + 170,
      y: 195,
      bx: W - 165,
      by: 195,
      r: 70,
      hp: max,
      max,
      t: 0,
      state: 'enter',
      st: 0,
      flash: 0,
      mouth: 0,
      last: '',
      tl: 0,
      ta: Math.PI,
      tmax: 0,
      ty: 195,
      sx: W - 165,
      sy: 195,
      budget: 3.5,
    };
  }
}

const bossMouth = (b: Boss) => ({ x: b.x - 34, y: b.y + 12 });

export function hitBoss(G: PirilampoState, n: number, audio: PirilampoAudio, i18n: SharedI18n): void {
  const b = G.boss;
  if (!b || b.state === 'dying') return;
  b.hp -= n;
  b.flash = 4;
  if (b.hp <= 0) {
    b.state = 'dying';
    b.st = 0;
    b.tl = 0;
    G.hitStop = 5;
    G.bullets = [];
    G.enemies.forEach(e => damageEnemy(G, e, 99, audio, i18n));
  }
}

export function updBoss(G: PirilampoState, audio: PirilampoAudio, i18n: SharedI18n): void {
  const b = G.boss;
  if (!b) return;
  const p = G.p;
  const ph2 = b.hp < b.max * 0.5;
  const sp = 2.45 * DIFFICULTIES[G.difficulty].bulletMult * (1 + 0.2 * G.loop + 0.08 * (G.level - 1));
  b.t++;
  b.st++;
  if (b.flash > 0) b.flash--;
  b.budget = Math.min(3.5, b.budget + 0.52);

  if (b.state === 'dying') {
    if (b.st % 8 === 0) {
      explode(G, b.x + rand(-70, 70), b.y + rand(-60, 60), 2);
      audio.sfx.boom();
    }
    if (b.st > 130) {
      explode(G, b.x, b.y, 5);
      audio.sfx.big();
      G.shake = 16;
      G.flash = 30;
      G.hitStop = 5;
      const pts = addScore(G, 10000 * G.level, audio, i18n, true);
      popup(G, b.x, b.y - 40, String(pts), '#ffe066');
      if (G.bombs < 5) G.bombs++;

      // Compute 1–3 star rating for this level
      let stars = 1;
      if (G.levelMaxCombo >= 8) stars++;
      if (G.levelDeaths === 0) stars++;
      G.levelStars = stars;

      G.boss = null;
      G.clear = 1;
    }
    return;
  }

  const idle = () => {
    b.state = 'idle';
    b.st = 0;
  };

  if (b.kind === 'frog') {
    let mouth = 0;
    const m = bossMouth(b);
    switch (b.state) {
      case 'enter':
        b.x -= 2;
        if (b.x <= W - 150) {
          b.x = W - 150;
          idle();
        }
        break;
      case 'idle':
        if (b.st > (ph2 ? 40 : 65)) {
          const opts = ph2 ? ['tongue', 'spit', 'rain', 'summon', 'tongue'] : ['tongue', 'spit', 'summon', 'spit'];
          let n = opts[(Math.random() * opts.length) | 0];
          if (n === b.last) n = opts[(opts.indexOf(n) + 1) % opts.length];
          b.last = n;
          b.state = n;
          b.st = 0;
          if (n === 'tongue') audio.sfx.croak();
        }
        break;
      case 'tongue':
        mouth = 1;
        if (b.st < 30) {
          b.ta = Math.atan2(p.y - m.y, p.x - m.x);
          b.tmax = clamp(Math.hypot(p.x - m.x, p.y - m.y) + 50, 200, 820);
        }
        if (b.st === 40) audio.sfx.lick();
        if (b.st < 40) b.tl = 0;
        else if (b.st < 50) b.tl = (b.st - 40) / 10;
        else if (b.st < 66) b.tl = 1;
        else if (b.st < 78) b.tl = 1 - (b.st - 66) / 12;
        else {
          b.tl = 0;
          idle();
        }
        break;
      case 'spit': {
        mouth = 0.8;
        const last = ph2 ? 85 : 60;
        if (b.st % 25 === 10 && b.st <= last) {
          const n = ph2 ? 9 : 7;
          const a0 = Math.atan2(p.y - m.y, p.x - m.x);
          for (let i = 0; i < n; i++) {
            const a = a0 + (i - (n - 1) / 2) * 0.2;
            G.bullets.push({
              x: m.x,
              y: m.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              r: 9,
              kind: 'bubble',
              g: 0,
              t: 0,
            });
          }
          audio.tone(520, 0.12, 'sine', 0.12, 300);
        }
        if (b.st > last + 20) idle();
        break;
      }
      case 'rain':
        mouth = 0.9;
        if (b.st > 10 && b.st < 70 && b.st % 6 === 0) {
          G.bullets.push({
            x: m.x,
            y: m.y,
            vx: -rand(1.5, 9.5),
            vy: -rand(7, 10.5),
            r: 6,
            kind: 'glob',
            g: 0.14,
            t: 0,
          });
          audio.tone(300, 0.06, 'sine', 0.07, 200);
        }
        if (b.st > 100) idle();
        break;
      case 'summon':
        mouth = 0.5;
        if (b.st === 20) {
          audio.sfx.croak();
          for (let i = 0; i < 4; i++) {
            spawnEnemy(G, 'mosq', { x: W + 30 + i * 36, y: 90 + i * 85, by: 90 + i * 85, amp: 34, ph: i });
          }
        }
        if (b.st > 60) idle();
        break;
    }
    b.mouth += (mouth - b.mouth) * 0.25;
    if (b.tl > 0 && !p.dead) {
      const L = b.tmax * b.tl;
      const ex = m.x + Math.cos(b.ta) * L;
      const ey = m.y + Math.sin(b.ta) * L;
      const u = clamp(((p.x - m.x) * (ex - m.x) + (p.y - m.y) * (ey - m.y)) / (L * L || 1), 0, 1);
      if (
        Math.hypot(p.x - (m.x + (ex - m.x) * u), p.y - (m.y + (ey - m.y) * u)) < 13 ||
        Math.hypot(p.x - ex, p.y - ey) < 17
      ) {
        hurtPlayer(G, audio, i18n);
      }
    }
  } else if (b.kind === 'dragonfly') {
    switch (b.state) {
      case 'enter':
        b.x -= 2.2;
        if (b.x <= b.bx) {
          b.x = b.bx;
          idle();
        }
        break;
      case 'idle':
        b.y = b.by + Math.sin(b.t * 0.05) * 90;
        b.x = b.bx + Math.cos(b.t * 0.04) * 20;
        if (b.st > (ph2 ? 36 : 56)) {
          const opts = ph2 ? ['dash', 'ring', 'sweep', 'summon'] : ['dash', 'ring', 'sweep'];
          let n = opts[(Math.random() * opts.length) | 0];
          if (n === b.last) n = opts[(opts.indexOf(n) + 1) % opts.length];
          b.last = n;
          b.state = n;
          b.st = 0;
          if (n === 'dash') b.ty = clamp(p.y, 90, GROUND - 80);
        }
        break;
      case 'ring': {
        b.y += Math.sin(b.t * 0.08) * 1.5;
        const shots = ph2 ? 12 : 9;
        if (b.st === 20 || (ph2 && b.st === 45)) {
          const off = b.st === 45 ? 0.16 : 0;
          for (let i = 0; i < shots; i++) {
            const a = (i * TAU) / shots + off;
            G.bullets.push({
              x: b.x - 20,
              y: b.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              r: 7,
              kind: 'ball',
              g: 0,
              t: 0,
            });
          }
          audio.tone(640, 0.15, 'triangle', 0.12, -200);
        }
        if (b.st > (ph2 ? 68 : 48)) idle();
        break;
      }
      case 'dash':
        if (b.st < 36) {
          b.y += (b.ty - b.y) * 0.15;
        } else if (b.st === 36) {
          audio.sfx.dash();
        } else if (b.st < 64) {
          b.x -= 17;
          if (b.st % 4 === 0) {
            G.bullets.push({
              x: b.x + 20,
              y: b.y,
              vx: 0,
              vy: b.st % 8 === 0 ? -1.4 : 1.4,
              r: 8,
              kind: 'bubble',
              g: 0,
              t: 0,
            });
          }
          b.x = Math.max(140, b.x);
        } else {
          b.x += (b.bx - b.x) * 0.1;
          if (b.st > 105) {
            b.x = b.bx;
            idle();
          }
        }
        break;
      case 'sweep':
        b.y = 260 + Math.sin(b.st * 0.06) * 165;
        if (b.st % 16 === 10 && b.st < 90) {
          [-0.3, -0.15, 0, 0.15, 0.3].forEach(d => {
            const a = Math.PI + d;
            G.bullets.push({
              x: b.x - 30,
              y: b.y,
              vx: Math.cos(a) * sp * 1.15,
              vy: Math.sin(a) * sp * 1.15,
              r: 9,
              kind: 'bubble',
              g: 0,
              t: 0,
            });
          });
          audio.tone(480, 0.08, 'sine', 0.1, 200);
        }
        if (b.st > 105) idle();
        break;
      case 'summon':
        if (b.st === 20) {
          audio.sfx.dash();
          [120, 260, 400].forEach(y => spawnEnemy(G, 'dragonfly', { x: W + 40, y }));
        }
        if (b.st > 60) idle();
        break;
    }
  } else {
    switch (b.state) {
      case 'enter':
        b.x -= 2;
        if (b.x <= b.bx) {
          b.x = b.bx;
          idle();
        }
        break;
      case 'idle':
        b.y = b.by + Math.sin(b.t * 0.045) * 65;
        if (b.st > (ph2 ? 34 : 52)) {
          const opts = ph2 ? ['feathers', 'hoot', 'swoop', 'summon'] : ['feathers', 'hoot', 'swoop'];
          let n = opts[(Math.random() * opts.length) | 0];
          if (n === b.last) n = opts[(opts.indexOf(n) + 1) % opts.length];
          b.last = n;
          b.state = n;
          b.st = 0;
          if (n === 'hoot') audio.sfx.hoot();
        }
        break;
      case 'feathers': {
        b.y = b.by + Math.sin(b.t * 0.08) * 50;
        const waves = ph2 ? 3 : 2;
        if (b.st % 22 === 12 && b.st <= waves * 22) {
          const n = ph2 ? 7 : 5;
          const a0 = Math.atan2(p.y - b.y, p.x - b.x);
          for (let i = 0; i < n; i++) {
            const a = a0 + (i - (n - 1) / 2) * 0.22;
            G.bullets.push({
              x: b.x - 24,
              y: b.y + 10,
              vx: Math.cos(a) * sp * 1.15,
              vy: Math.sin(a) * sp * 1.15,
              r: 6,
              kind: 'feather',
              g: 0,
              t: 0,
            });
          }
          audio.tone(420, 0.1, 'triangle', 0.1, -120);
        }
        if (b.st > waves * 22 + 24) idle();
        break;
      }
      case 'hoot':
        if (b.st === 18 || b.st === 36 || (ph2 && b.st === 54)) {
          const a0 = Math.atan2(p.y - b.y, p.x - b.x);
          [-0.24, 0, 0.24].forEach(d => {
            const a = a0 + d;
            G.bullets.push({
              x: b.x - 28,
              y: b.y - 6,
              vx: Math.cos(a) * sp * 0.95,
              vy: Math.sin(a) * sp * 0.95,
              r: 10,
              kind: 'sonic',
              g: 0,
              t: 0,
            });
          });
        }
        if (b.st > 74) idle();
        break;
      case 'swoop':
        if (b.st < 28) {
          b.y -= 1.8;
        } else if (b.st < 96) {
          const k = (b.st - 28) / 68;
          b.x = b.bx - Math.sin(k * Math.PI) * 540;
          b.y = 140 + Math.sin(k * Math.PI) * 240;
          if (b.st % 14 === 0) {
            G.bullets.push({ x: b.x, y: b.y + 20, vx: -1.5, vy: 2.2, r: 6, kind: 'feather', g: 0, t: 0 });
          }
        } else {
          b.x += (b.bx - b.x) * 0.14;
          b.y += (b.by - b.y) * 0.14;
          if (b.st > 122) {
            b.x = b.bx;
            b.y = b.by;
            idle();
          }
        }
        break;
      case 'summon':
        if (b.st === 20) {
          audio.sfx.hoot();
          for (let i = 0; i < 3; i++) {
            spawnEnemy(G, 'bat', { x: W + 30 + i * 60, y: 110, by: 110, amp: 140 + i * 35 });
          }
        }
        if (b.st > 55) idle();
        break;
    }
  }

  if (!p.dead && Math.hypot(p.x - b.x, p.y - (b.y + 6)) < b.r) hurtPlayer(G, audio, i18n);
}

export function drawBoss(ctx: CanvasRenderingContext2D, G: PirilampoState): void {
  const b = G.boss;
  if (!b) return;
  const p = G.p;
  const hit = b.flash > 2;

  if (b.kind === 'frog') {
    const C = (c: string) => (hit ? '#c9f7b6' : c);
    const m = bossMouth(b);
    rrect(ctx, b.x - 34, GROUND - 46, 68, 50, 14, '#f3ead2', OUT, 3);
    ctx.beginPath();
    ctx.ellipse(b.x, GROUND - 42, 120, 40, 0, Math.PI, TAU);
    ctx.closePath();
    ctx.fillStyle = '#e8705f';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ell(ctx, b.x - 70, GROUND - 54, 12, 7, '#fff3ea', null);
    ell(ctx, b.x + 62, GROUND - 56, 14, 8, '#fff3ea', null);
    if (b.state === 'tongue' && b.st < 40) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(b.st * 0.6);
      ctx.setLineDash([14, 12]);
      seg(ctx, m.x, m.y, m.x + Math.cos(b.ta) * b.tmax, m.y + Math.sin(b.ta) * b.tmax, '#ff3b5c', 5);
      ctx.restore();
    }
    if (b.tl > 0) {
      const L = b.tmax * b.tl;
      const ex = m.x + Math.cos(b.ta) * L;
      const ey = m.y + Math.sin(b.ta) * L;
      seg(ctx, m.x, m.y, ex, ey, OUT, 22);
      seg(ctx, m.x, m.y, ex, ey, '#ff7fa0', 16);
      ell(ctx, ex, ey, 16, 16, '#ff7fa0', OUT, 3);
    }
    ctx.save();
    ctx.translate(b.x, b.y + Math.sin(b.t * 0.06) * 3);
    ell(ctx, -52, 62, 36, 18, C('#3f9a3a'), OUT, 4);
    ell(ctx, 54, 62, 36, 18, C('#3f9a3a'), OUT, 4);
    ell(ctx, 0, 10, 84, 68, C('#5cc24a'), OUT, 4);
    ell(ctx, -10, 34, 58, 40, '#e9f7b0', null);
    ell(ctx, 40, -20, 9, 6, '#49a83d', null);
    ell(ctx, 56, 6, 7, 5, '#49a83d', null);
    ell(ctx, 30, -40, 6, 4, '#49a83d', null);
    ell(ctx, -42, -50, 25, 25, C('#5cc24a'), OUT, 4);
    ell(ctx, 16, -56, 25, 25, C('#5cc24a'), OUT, 4);
    for (const [ox, oy] of [
      [-44, -52],
      [14, -58],
    ]) {
      ell(ctx, ox, oy, 17, 17, '#fff', OUT, 3);
      const a = Math.atan2(p.y - (b.y + oy), p.x - (b.x + ox));
      ell(ctx, ox + Math.cos(a) * 7, oy + Math.sin(a) * 7, 8, 8, OUT, null);
      seg(ctx, ox - 20, oy - 22, ox + 14, oy - 12 - (b.hp < b.max * 0.5 ? 6 : 0), OUT, 5);
    }
    if (b.mouth < 0.12) {
      ctx.beginPath();
      ctx.moveTo(-78, 2);
      ctx.quadraticCurveTo(-34, 30, 20, 8);
      ctx.lineWidth = 4;
      ctx.strokeStyle = OUT;
      ctx.stroke();
    } else {
      ell(ctx, -34, 12, 40, 6 + 26 * b.mouth, '#7a1f3a', OUT, 4);
      ell(ctx, -34, 12 + 14 * b.mouth, 24, 3 + 10 * b.mouth, '#ff7fa0', null);
    }
    ell(ctx, -16, 58, 14, 9, C('#49a83d'), OUT, 3);
    ell(ctx, 18, 60, 14, 9, C('#49a83d'), OUT, 3);
    ctx.restore();
  } else if (b.kind === 'dragonfly') {
    const C = (c: string) => (hit ? '#ffffff' : c);
    if (b.state === 'dash' && b.st < 36) {
      ctx.save();
      ctx.globalAlpha = 0.4 + 0.35 * Math.sin(b.st * 0.7);
      ctx.setLineDash([14, 10]);
      seg(ctx, b.x, b.y, 60, b.y, '#ff4d6d', 6);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(b.x, b.y + Math.sin(b.t * 0.08) * 4);
    wing(ctx, G.frame, 10, -18, 52, 16, -0.9, b.t * 1.4, 'rgba(130,255,245,.68)');
    wing(ctx, G.frame, 22, -16, 46, 14, -1.5, b.t * 1.4 + 1.4, 'rgba(200,175,255,.68)');
    wing(ctx, G.frame, 10, 18, 48, 14, 0.9, b.t * 1.4, 'rgba(130,255,245,.55)');
    for (let i = 4; i >= 1; i--) {
      ell(
        ctx,
        24 + i * 20,
        Math.sin(b.t * 0.15 + i) * 3,
        14 - i * 1.3,
        12 - i * 1.1,
        C(i % 2 ? '#2ec4b6' : '#7b61ff'),
        OUT,
        3,
      );
    }
    ell(ctx, 0, 0, 42, 32, C('#3b82f6'), OUT, 4);
    ell(ctx, -2, 10, 26, 16, '#9bf6ff', null);
    ell(ctx, -36, -2, 26, 26, C('#4be3d4'), OUT, 4);
    ctx.fillStyle = '#ffd84a';
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-48, -24);
    ctx.lineTo(-52, -44);
    ctx.lineTo(-39, -32);
    ctx.lineTo(-32, -48);
    ctx.lineTo(-24, -30);
    ctx.lineTo(-16, -42);
    ctx.lineTo(-18, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    eye(ctx, -44, -6, 12, b.x - 44, b.y - 6, p.x, p.y, true);
    ctx.beginPath();
    ctx.arc(-40, 12, 8, 0.2, Math.PI - 0.3);
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.restore();
  } else {
    const C = (c: string) => (hit ? '#ffe8b8' : c);
    const flap = Math.sin(b.t * 0.22) * 28;
    ctx.save();
    ctx.translate(b.x, b.y);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 20, -10);
      ctx.quadraticCurveTo(s * 96, -55 + flap, s * 106, 18 + flap * 0.7);
      ctx.quadraticCurveTo(s * 68, 44 + flap * 0.4, s * 22, 30);
      ctx.closePath();
      ctx.fillStyle = C('#7c4d3a');
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = OUT;
      ctx.stroke();
    }
    ell(ctx, 0, 12, 58, 68, C('#9c6644'), OUT, 4);
    ell(ctx, -6, 24, 42, 46, '#f3d5b5', null);
    for (let r = 0; r < 3; r++) {
      for (let c = -1; c <= 1; c++) {
        ctx.beginPath();
        ctx.arc(-6 + c * 15, 10 + r * 14, 6, 0.2, Math.PI - 0.2);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#9c6644';
        ctx.stroke();
      }
    }
    ctx.fillStyle = C('#7c4d3a');
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-42, -32);
    ctx.lineTo(-56, -70);
    ctx.lineTo(-22, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(32, -32);
    ctx.lineTo(48, -70);
    ctx.lineTo(14, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd84a';
    ctx.beginPath();
    ctx.moveTo(-22, -48);
    ctx.lineTo(-16, -74);
    ctx.lineTo(-4, -54);
    ctx.lineTo(4, -76);
    ctx.lineTo(16, -52);
    ctx.lineTo(22, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ell(ctx, -24, -22, 20, 20, '#ffd84a', OUT, 3.5);
    ell(ctx, 14, -22, 20, 20, '#ffd84a', OUT, 3.5);
    const a1 = Math.atan2(p.y - (b.y - 22), p.x - (b.x - 24));
    ell(ctx, -24 + Math.cos(a1) * 6, -22 + Math.sin(a1) * 6, 8, 8, OUT, null);
    ell(ctx, 14 + Math.cos(a1) * 6, -22 + Math.sin(a1) * 6, 8, 8, OUT, null);
    seg(ctx, -44, -40, -8, -28, OUT, 5);
    seg(ctx, 32, -40, 0, -28, OUT, 5);
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.lineTo(2, -10);
    ctx.lineTo(-6, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    seg(ctx, -22, 76, -28, 92, '#ff9f1c', 5);
    seg(ctx, 12, 76, 8, 92, '#ff9f1c', 5);
    ctx.restore();
  }
}
