import { isReservedKey } from '../../shared/keyboard';
import type { GameContext } from '../../shared/types';
import { createPirilampoAudio } from './audio';
import { drawBackground, drawForeground } from './background';
import { drawBoss, hitBoss, updBoss } from './bosses';
import {
  BOMB_BTN,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  GAME_KEYS,
  GROUND,
  H,
  SCROLL,
  W,
} from './constants';
import { clamp, ell, rand } from './draw';
import {
  addScore,
  collectItem,
  damageEnemy,
  drawBullet,
  drawEnemy,
  drawItem,
  drawParts,
  drawPlayer,
  hurtPlayer,
  newPlayer,
  popup,
  spawnTrail,
  updEnemies,
  updParts,
} from './entities';
import { createGamepadPoller } from './gamepad';
import {
  DIFF_RECTS,
  drawHUD,
  drawOver,
  drawPerkScreen,
  drawTitle,
  hitRect,
  PERK_CARDS,
  TOP5_BTN,
} from './hud';
import { buildLevel } from './levels';
import { applyPerk, emptyPerks, rollPerkChoices } from './perks';
import type { PirilampoState } from './types';

export function mount(container: HTMLElement, gameCtx: GameContext): () => void {
  const { audio: sharedAudio, i18n, storage } = gameCtx;
  const audio = createPirilampoAudio(sharedAudio);
  const pollGamepad = createGamepadPoller();

  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.style.background = '#7fd0f5';
  const syncAria = () => {
    cv.setAttribute(
      'aria-label',
      i18n.pick('Pirilampo — jogo de tiros horizontal', "Pirilampo — horizontal shoot 'em up"),
    );
  };
  syncAria();
  const unsubLang = i18n.subscribe(syncAria);
  container.appendChild(cv);

  const ctx = cv.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }

  let rs = 1;
  const resize = () => {
    const cw = Math.max(1, container.clientWidth || window.innerWidth);
    const ch = Math.max(1, container.clientHeight || window.innerHeight);
    const s = Math.min(cw / W, ch / H);
    cv.style.width = `${Math.floor(W * s)}px`;
    cv.style.height = `${Math.floor(H * s)}px`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    rs = Math.max(0.5, Math.min(s * dpr, 2.5));
    cv.width = Math.round(W * rs);
    cv.height = Math.round(H * rs);
  };
  resize();

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  window.addEventListener('resize', resize);

  const G: PirilampoState = {
    state: 'title',
    difficulty: 'normal',
    showTop5: false,
    gamepadConnected: false,
    paused: false,
    frame: 0,
    hitStop: 0,
    scroll: 0,
    scrollV: SCROLL,
    score: 0,
    hi: storage.getHighScore('pirilampo'),
    lives: 3,
    bombs: 2,
    level: 1,
    loop: 0,
    nextLife: 30000,
    combo: 0,
    comboTimer: 0,
    comboMax: 0,
    levelMaxCombo: 0,
    levelDeaths: 0,
    levelStars: 0,
    perks: emptyPerks(),
    perkChoices: [],
    perkSelected: 1,
    perkReadyT: 0,
    lt: 0,
    events: [],
    evi: 0,
    banner: 0,
    warn: 0,
    clear: 0,
    overT: 0,
    shake: 0,
    flash: 0,
    touch: false,
    newHi: false,
    p: newPlayer(false),
    shots: [],
    enemies: [],
    bullets: [],
    items: [],
    parts: [],
    boss: null,
  };

  const keys: Record<string, boolean> = {};
  let drag: { id: number; x: number; y: number } | null = null;

  function startLevel(): void {
    G.lt = 0;
    G.events = buildLevel(G, G.level, audio);
    G.evi = 0;
    G.enemies = [];
    G.bullets = [];
    G.shots = [];
    G.items = [];
    G.boss = null;
    G.banner = 180;
    G.warn = 0;
    G.clear = 0;
    G.levelMaxCombo = 0;
    G.levelDeaths = 0;
    G.levelStars = 0;
  }

  function startGame(): void {
    const diff = DIFFICULTIES[G.difficulty];
    G.state = 'play';
    G.showTop5 = false;
    G.paused = false;
    G.hitStop = 0;
    G.score = 0;
    G.lives = diff.lives;
    G.bombs = diff.bombs;
    G.level = 1;
    G.loop = 0;
    G.nextLife = 30000;
    G.combo = 0;
    G.comboTimer = 0;
    G.comboMax = 0;
    G.perks = emptyPerks();
    G.perkChoices = [];
    G.newHi = false;
    G.parts = [];
    G.p = newPlayer(diff.startShield);
    audio.resetMusic();
    startLevel();
  }

  function choosePerk(index: number): void {
    const id = G.perkChoices[index];
    if (!id) return;
    applyPerk(G, id, audio, i18n);
    if (G.level < 3) {
      G.level = (G.level + 1) as 1 | 2 | 3;
    } else {
      G.loop++;
      G.level = 1;
    }
    G.state = 'play';
    startLevel();
  }

  function gameOver(): void {
    G.state = 'over';
    G.overT = 0;
    drag = null;
    const diffShort = DIFFICULTIES[G.difficulty].short.en;
    const isNew = storage.recordScore('pirilampo', G.score, `L${G.level} · ${diffShort}`);
    G.hi = storage.getHighScore('pirilampo');
    G.newHi = isNew;
  }

  function useBomb(): void {
    const p = G.p;
    if (p.dead || G.bombs <= 0 || G.flash > 20) return;
    const mega = G.perks.megaflash || 0;
    G.bombs--;
    G.flash = 40 + mega * 8;
    p.inv = Math.max(p.inv, 100 + mega * 30);
    G.bullets = [];
    G.parts.push({ k: 'ring', x: p.x, y: p.y, vx: 0, vy: 0, life: 0, max: 30, r: 90 + mega * 25, c: '#fffbd0' });
    const enemyDmg = Math.round(12 * (1 + 0.5 * mega));
    const bossDmg = Math.round(28 * (1 + 0.5 * mega));
    for (const e of G.enemies) if (e.x < W + 20) damageEnemy(G, e, enemyDmg, audio, i18n);
    if (G.boss && G.boss.state !== 'enter' && G.boss.state !== 'dying') hitBoss(G, bossDmg, audio, i18n);
    audio.sfx.bomb();
    G.shake = 12;
  }

  function cycleDifficulty(dir: -1 | 1): void {
    const idx = DIFFICULTY_ORDER.indexOf(G.difficulty);
    G.difficulty = DIFFICULTY_ORDER[(idx + dir + DIFFICULTY_ORDER.length) % DIFFICULTY_ORDER.length];
    audio.sfx.hit();
  }

  function updPlayer(gpDx: number, gpDy: number, gpFire: boolean): void {
    const p = G.p;
    if (p.dead) {
      p.deadT++;
      if (p.deadT > 70) {
        if (G.lives < 0) {
          gameOver();
          return;
        }
        p.dead = false;
        p.x = 130;
        p.y = 270;
        p.inv = 160;
        G.bullets = [];
      }
      return;
    }

    let dx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
    let dy = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
    if (dx === 0 && dy === 0 && (gpDx !== 0 || gpDy !== 0)) {
      dx = gpDx;
      dy = gpDy;
    }
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      dx /= mag;
      dy /= mag;
    }

    const sp = 4.3 + p.speed * 0.7;
    p.x = clamp(p.x + dx * sp, 26, W - 26);
    p.y = clamp(p.y + dy * sp, 54, GROUND - 14);
    if (p.inv > 0) p.inv--;
    if (p.cd > 0) p.cd--;

    // Firefly glowing tail trail
    if (G.frame % 3 === 0) {
      spawnTrail(G, p.x - 18 + rand(-2, 2), p.y + 4 + rand(-3, 3), rand(2.5, 4.5), '#eaff6e', 18);
    }

    // Petal Shield auto-regeneration perk
    const regenLv = G.perks.regen || 0;
    if (regenLv > 0 && !p.shield) {
      p.regenTimer++;
      const threshold = regenLv >= 2 ? 780 : 1080; // 13s or 18s
      if (p.regenTimer >= threshold) {
        p.shield = true;
        p.regenTimer = 0;
        audio.sfx.shield();
        popup(G, p.x, p.y - 26, i18n.pick('ESCUDO REGENERADO!', 'SHIELD RESTORED!'), '#4ce6a0');
      }
    }

    const firing = Boolean(keys.Space || keys.KeyZ || keys.KeyJ || drag || gpFire);
    if (firing && p.cd <= 0) {
      const rapid = G.perks.rapid || 0;
      const spd = 13.5 * (1 + rapid * 0.12);
      const S = (oy: number, a = 0) =>
        G.shots.push({ x: p.x + 22, y: p.y + oy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd });

      if (p.power === 1) S(0);
      else if (p.power === 2) {
        S(-7);
        S(7);
      } else if (p.power === 3) {
        S(-7);
        S(7);
        S(-10, -0.26);
        S(10, 0.26);
      } else if (p.power === 4) {
        S(0);
        S(-11);
        S(11);
        S(-12, -0.26);
        S(12, 0.26);
      } else {
        S(0);
        S(-11);
        S(11);
        S(-12, -0.22);
        S(12, 0.22);
        S(-14, -0.44);
        S(14, 0.44);
      }

      // Homing Sparks perk
      p.volley++;
      const homingLv = G.perks.homing || 0;
      const homingEvery = homingLv >= 2 ? 2 : 3;
      if (homingLv > 0 && p.volley % homingEvery === 0) {
        G.shots.push({ x: p.x + 12, y: p.y - 12, vx: 6.5, vy: -3.2, homing: true, life: 0 });
        G.shots.push({ x: p.x + 12, y: p.y + 12, vx: 6.5, vy: 3.2, homing: true, life: 0 });
      }

      const baseCd = p.power >= 5 ? 5 : p.power >= 4 ? 6 : 7;
      p.cd = Math.max(3, Math.round(baseCd * Math.pow(0.8, rapid)));
      audio.sfx.shot();
    }
  }

  function steerHomingShot(s: { x: number; y: number; vx: number; vy: number; life?: number }): void {
    s.life = (s.life ?? 0) + 1;
    let tx: number | null = null;
    let ty: number | null = null;
    let bestD = 99999;

    for (const e of G.enemies) {
      if (e.hp > 0 && e.x > 0 && e.x < W + 20) {
        const d = Math.hypot(e.x - s.x, e.y - s.y);
        if (d < bestD) {
          bestD = d;
          tx = e.x;
          ty = e.y;
        }
      }
    }
    if (G.boss && G.boss.state !== 'enter' && G.boss.state !== 'dying') {
      const d = Math.hypot(G.boss.x - s.x, G.boss.y - s.y);
      if (d < bestD) {
        tx = G.boss.x;
        ty = G.boss.y + 6;
      }
    }

    if (tx !== null && ty !== null) {
      const want = Math.atan2(ty - s.y, tx - s.x);
      let cur = Math.atan2(s.vy, s.vx);
      let diff = want - cur;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      cur += clamp(diff, -0.14, 0.14);
      const speed = 10.5;
      s.vx = Math.cos(cur) * speed;
      s.vy = Math.sin(cur) * speed;
    }
    if (s.life % 2 === 0) {
      spawnTrail(G, s.x, s.y, 3, '#5ef2e4', 10);
    }
  }

  function updPlay(gpDx: number, gpDy: number, gpFire: boolean): void {
    const p = G.p;
    G.lt++;
    while (G.evi < G.events.length && G.events[G.evi].t <= G.lt) G.events[G.evi++].f();
    G.scrollV = G.boss ? Math.max(0, G.scrollV - 0.02) : Math.min(SCROLL, G.scrollV + 0.02);
    G.scroll += G.scrollV;
    if (G.banner > 0) G.banner--;
    if (G.warn > 0) G.warn--;
    if (G.flash > 0) G.flash--;
    if (G.comboTimer > 0) {
      G.comboTimer--;
      if (G.comboTimer <= 0) G.combo = 0;
    }

    updPlayer(gpDx, gpDy, gpFire);
    if (G.state !== 'play') return;

    for (const s of G.shots) {
      if (s.homing) steerHomingShot(s);
      s.x += s.vx;
      s.y += s.vy;
      for (const e of G.enemies) {
        if (e.hp > 0 && e.x < W + 10 && Math.hypot(s.x - e.x, s.y - e.y) < e.r + (s.homing ? 10 : 7)) {
          damageEnemy(G, e, 1, audio, i18n);
          s.dead = true;
          break;
        }
      }
      const b = G.boss;
      if (
        !s.dead &&
        b &&
        b.state !== 'enter' &&
        b.state !== 'dying' &&
        Math.hypot(s.x - b.x, s.y - (b.y + 6)) < b.r + 4
      ) {
        if (b.budget >= 1) {
          b.budget--;
          hitBoss(G, 1, audio, i18n);
        }
        s.dead = true;
        if (G.frame % 3 === 0) audio.sfx.hit();
        G.parts.push({ k: 'star', x: s.x, y: s.y, vx: -2, vy: rand(-2, 2), life: 0, max: 10, r: 5, c: '#fff7b0' });
      }
    }
    G.shots = G.shots.filter(
      s => !s.dead && s.x > -30 && s.x < W + 30 && s.y > -30 && s.y < H + 30 && (s.life ?? 0) < 180,
    );

    updEnemies(G);
    if (G.boss) updBoss(G, audio, i18n);

    for (const b of G.bullets) {
      b.t++;
      b.x += b.vx;
      b.y += b.vy;
      b.vy += b.g;
      if (b.g && b.y > GROUND + 4) b.dead = true;
      if (!p.dead && p.inv <= 0 && Math.hypot(b.x - p.x, b.y - p.y) < b.r + 3) {
        b.dead = true;
        hurtPlayer(G, audio, i18n);
      }
    }
    G.bullets = G.bullets.filter(b => !b.dead && b.x > -40 && b.x < W + 40 && b.y > -60 && b.y < H + 40);

    if (!p.dead) {
      for (const e of G.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < e.r * 0.72 + 5) {
          hurtPlayer(G, audio, i18n);
          break;
        }
      }
    }

    // Items + Pollen Magnet perk attraction
    const magnetLv = G.perks.magnet || 0;
    const magnetRange = magnetLv > 0 ? 220 + magnetLv * 140 : 0;
    for (const it of G.items) {
      it.t++;
      if (!p.dead && magnetRange > 0) {
        const dist = Math.hypot(p.x - it.x, p.y - it.y);
        if (dist < magnetRange && dist > 1) {
          const pull = 4.5 + magnetLv * 1.6;
          it.x += ((p.x - it.x) / dist) * pull;
          it.y += ((p.y - it.y) / dist) * pull;
        } else {
          it.x -= 1.3;
          it.y += Math.sin(it.t * 0.08) * 0.9;
        }
      } else {
        it.x -= 1.3;
        it.y += Math.sin(it.t * 0.08) * 0.9;
      }
      it.y = clamp(it.y, 60, GROUND - 20);
      if (!p.dead && Math.hypot(it.x - p.x, it.y - p.y) < 30) {
        it.dead = true;
        collectItem(G, it, audio, i18n);
      }
    }
    G.items = G.items.filter(it => !it.dead && it.x > -30);

    // Level Clear -> Bonuses -> Perk Choice Screen
    if (G.clear > 0) {
      G.clear++;
      if (G.clear === 60) {
        const bonus = Math.max(0, G.lives) * 2000 + G.levelStars * 1500;
        addScore(G, bonus, audio, i18n, false);
        audio.sfx.item();
      }
      if (G.clear > 185) {
        G.state = 'perk';
        G.perkChoices = rollPerkChoices(G);
        G.perkSelected = 1;
        G.perkReadyT = 0;
        G.clear = 0;
        drag = null;
      }
    }
  }

  function drawWorld(): void {
    const p = G.p;
    for (const it of G.items) drawItem(ctx!, it.x, it.y, it.kind);
    for (const e of G.enemies) drawEnemy(ctx!, G, e);
    if (G.boss) drawBoss(ctx!, G);
    for (const s of G.shots) {
      ctx!.save();
      ctx!.translate(s.x, s.y);
      ctx!.rotate(Math.atan2(s.vy, s.vx));
      if (s.homing) {
        ell(ctx!, 0, 0, 10, 5.5, '#5ef2e4', '#1d8a8a', 2);
        ell(ctx!, 2, 0, 4.5, 2.5, '#fff', null);
      } else {
        ell(ctx!, 0, 0, 11, 4.5, '#fff06a', '#e08a1e', 2);
        ell(ctx!, 2, 0, 5, 2, '#fff', null);
      }
      ctx!.restore();
    }
    if (!p.dead && (G.state === 'play' || G.state === 'perk')) {
      if (p.inv <= 0 || (G.frame >> 2) % 2) drawPlayer(ctx!, G.frame, p.x, p.y, 1, p.shield);
    }
    for (const b of G.bullets) drawBullet(ctx!, b);
    drawParts(ctx!, G);
  }

  function step(): void {
    G.frame++;
    const gp = pollGamepad();
    G.gamepadConnected = gp.connected;

    if (gp.connected) {
      if (G.state === 'title') {
        if (gp.leftPressed) cycleDifficulty(-1);
        if (gp.rightPressed) cycleDifficulty(1);
        if (gp.confirmPressed) {
          sharedAudio.init();
          startGame();
          return;
        }
      } else if (G.state === 'perk') {
        if (gp.leftPressed) {
          G.perkSelected = (G.perkSelected + 2) % 3;
          audio.sfx.hit();
        }
        if (gp.rightPressed) {
          G.perkSelected = (G.perkSelected + 1) % 3;
          audio.sfx.hit();
        }
        if (gp.confirmPressed && G.perkReadyT > 18) {
          choosePerk(G.perkSelected);
          return;
        }
      } else if (G.state === 'over') {
        if (gp.confirmPressed && G.overT > 60) {
          startGame();
          return;
        }
      } else if (G.state === 'play') {
        if (gp.pausePressed) G.paused = !G.paused;
        if (gp.bombPressed && !G.paused) useBomb();
      }
    }

    if (G.state === 'play') {
      if (!G.paused) {
        if (G.hitStop > 0) {
          G.hitStop--;
        } else {
          updPlay(gp.dx, gp.dy, gp.fire);
          updParts(G);
        }
      }
    } else if (G.state === 'perk') {
      G.perkReadyT++;
      G.scroll += SCROLL * 0.45;
      updParts(G);
    } else {
      G.scroll += SCROLL * 0.6;
      updParts(G);
      if (G.state === 'over') G.overT++;
    }

    if (G.shake > 0) G.shake *= 0.85;
  }

  function render(): void {
    ctx!.setTransform(rs, 0, 0, rs, 0, 0);
    ctx!.save();
    if (G.shake > 0.5 && !G.paused) ctx!.translate(rand(-G.shake, G.shake), rand(-G.shake, G.shake));
    drawBackground(ctx!, G);
    if (G.state !== 'title') drawWorld();
    drawForeground(ctx!, G);
    ctx!.restore();
    if (G.flash > 0) {
      ctx!.fillStyle = `rgba(255,255,230,${Math.min(0.8, G.flash / 40)})`;
      ctx!.fillRect(0, 0, W, H);
    }
    if (G.state === 'title') drawTitle(ctx!, G, i18n, storage);
    else if (G.state === 'perk') {
      drawHUD(ctx!, G, i18n, sharedAudio);
      drawPerkScreen(ctx!, G, i18n);
    } else {
      drawHUD(ctx!, G, i18n, sharedAudio);
      if (G.state === 'over') drawOver(ctx!, G, i18n, storage);
    }
  }

  /* ---------- Event Listeners ---------- */
  const onKeyDown = (e: KeyboardEvent) => {
    if (isReservedKey(e)) return;
    sharedAudio.init();
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys[e.code] = true;

    if (G.state === 'title') {
      const k = e.key.toLowerCase();
      if (e.code === 'ArrowLeft' || e.key === 'ArrowLeft' || e.code === 'KeyA' || k === 'a') cycleDifficulty(-1);
      else if (e.code === 'ArrowRight' || e.key === 'ArrowRight' || e.code === 'KeyD' || k === 'd') cycleDifficulty(1);
      else if (e.code === 'Digit1' || e.key === '1') {
        G.difficulty = 'easy';
        audio.sfx.hit();
      } else if (e.code === 'Digit2' || e.key === '2') {
        G.difficulty = 'normal';
        audio.sfx.hit();
      } else if (e.code === 'Digit3' || e.key === '3') {
        G.difficulty = 'hard';
        audio.sfx.hit();
      } else if (e.code === 'KeyT' || k === 't') {
        G.showTop5 = !G.showTop5;
        audio.sfx.hit();
      } else if (e.code === 'Enter' || e.key === 'Enter' || e.code === 'Space' || e.key === ' ') {
        startGame();
      }
      return;
    }

    if (G.state === 'perk') {
      const k = e.key.toLowerCase();
      if (e.code === 'ArrowLeft' || e.key === 'ArrowLeft' || e.code === 'KeyA' || k === 'a') {
        G.perkSelected = (G.perkSelected + 2) % 3;
        audio.sfx.hit();
      } else if (e.code === 'ArrowRight' || e.key === 'ArrowRight' || e.code === 'KeyD' || k === 'd') {
        G.perkSelected = (G.perkSelected + 1) % 3;
        audio.sfx.hit();
      } else if (G.perkReadyT > 15) {
        if (e.code === 'Digit1' || e.key === '1') choosePerk(0);
        else if (e.code === 'Digit2' || e.key === '2') choosePerk(1);
        else if (e.code === 'Digit3' || e.key === '3') choosePerk(2);
        else if (e.code === 'Enter' || e.key === 'Enter' || e.code === 'Space' || e.key === ' ') choosePerk(G.perkSelected);
      }
      return;
    }

    if (G.state === 'over') {
      if ((e.code === 'Enter' || e.code === 'Space') && G.overT > 60) startGame();
      return;
    }

    if ((e.code === 'KeyP' || e.code === 'Escape') && G.state === 'play') G.paused = !G.paused;
    if (e.code === 'KeyR' && G.state === 'play' && G.paused) startGame();
    if (e.code === 'KeyM') sharedAudio.toggleMute();
    if (e.code === 'KeyF') {
      try {
        (document.fullscreenElement ? document.exitFullscreen() : cv.requestFullscreen()).catch(() => {});
      } catch {
        // Ignore fullscreen restrictions
      }
    }
    if ((e.code === 'KeyX' || e.code === 'KeyK') && G.state === 'play' && !G.paused) useBomb();
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys[e.code] = false;
  };

  const onBlur = () => {
    for (const k in keys) keys[k] = false;
    if (G.state === 'play') G.paused = true;
  };

  const toGame = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const onPointerDown = (e: PointerEvent) => {
    sharedAudio.init();
    cv.focus();
    e.preventDefault();
    const pt = toGame(e);
    if (e.pointerType === 'touch') G.touch = true;

    if (G.state === 'title') {
      for (const d of DIFF_RECTS) {
        if (hitRect(pt, d.rect)) {
          G.difficulty = d.id;
          audio.sfx.hit();
          return;
        }
      }
      if (hitRect(pt, TOP5_BTN)) {
        G.showTop5 = !G.showTop5;
        audio.sfx.hit();
        return;
      }
      startGame();
      return;
    }

    if (G.state === 'perk') {
      if (G.perkReadyT <= 15) return;
      for (let i = 0; i < PERK_CARDS.length; i++) {
        if (hitRect(pt, PERK_CARDS[i])) {
          choosePerk(i);
          return;
        }
      }
      return;
    }

    if (G.state === 'over') {
      if (G.overT > 60) startGame();
      return;
    }

    if (G.paused) {
      G.paused = false;
      return;
    }
    if (e.pointerType !== 'touch') return;
    if (Math.hypot(pt.x - BOMB_BTN.x, pt.y - BOMB_BTN.y) < BOMB_BTN.r + 10) {
      useBomb();
      return;
    }
    drag = { id: e.pointerId, x: pt.x, y: pt.y };
  };

  const onPointerMove = (e: PointerEvent) => {
    const pt = toGame(e);
    if (G.state === 'perk' && e.pointerType !== 'touch') {
      for (let i = 0; i < PERK_CARDS.length; i++) {
        if (hitRect(pt, PERK_CARDS[i])) {
          G.perkSelected = i;
          break;
        }
      }
      return;
    }
    if (!drag || e.pointerId !== drag.id || G.p.dead) return;
    G.p.x += (pt.x - drag.x) * 1.25;
    G.p.y += (pt.y - drag.y) * 1.25;
    drag.x = pt.x;
    drag.y = pt.y;
  };

  const endDrag = (e: PointerEvent) => {
    if (drag && e.pointerId === drag.id) drag = null;
  };

  const onContextMenu = (e: MouseEvent) => e.preventDefault();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  cv.addEventListener('pointerdown', onPointerDown);
  cv.addEventListener('pointermove', onPointerMove);
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('contextmenu', onContextMenu);

  if (document.fonts && document.fonts.load) {
    document.fonts.load('700 20px Fredoka').catch(() => {});
  }

  let rafId = 0;
  let last = performance.now();
  let acc = 0;
  let destroyed = false;

  const loop = (now: number) => {
    if (destroyed) return;
    acc += Math.min(100, now - last);
    last = now;
    let n = 0;
    while (acc >= 1000 / 60 && n < 5) {
      step();
      acc -= 1000 / 60;
      n++;
    }
    if (n === 5) acc = 0;
    audio.tickMusic(G);
    render();
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
  cv.focus();

  return () => {
    destroyed = true;
    unsubLang();
    cancelAnimationFrame(rafId);
    ro.disconnect();
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    cv.removeEventListener('pointerdown', onPointerDown);
    cv.removeEventListener('pointermove', onPointerMove);
    cv.removeEventListener('pointerup', endDrag);
    cv.removeEventListener('pointercancel', endDrag);
    cv.removeEventListener('contextmenu', onContextMenu);
    cv.remove();
  };
}
