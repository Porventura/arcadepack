import { isReservedKey } from '../../shared/keyboard';
import type { GameContext } from '../../shared/types';
import { createBubbleAudio } from './audio';
import {
  BOARD_R,
  BOARD_X,
  BOARD_Y,
  D,
  DANGER_Y,
  GAME_KEYS,
  H,
  MAX_ANGLE,
  MIN_ANGLE,
  MODE_INFO,
  PALETTE,
  PUZZLE_STAGES,
  R,
  ROW_H,
  SHOOTER_X,
  SHOOTER_Y,
  SHOT_SPEED,
  TAU,
  W,
} from './constants';
import {
  buildEndlessBoard,
  buildPuzzleBoard,
  cellPos,
  countBubbles,
  findFloatingCells,
  findMatchCluster,
  findSnapCell,
  getActiveColors,
  getNeighbors,
  hasReachedDanger,
  lowestBubbleY,
  makeRandomRow,
  pickQueuedBubble,
  trimTrailingEmptyRows,
} from './grid';
import { hitRect, MODE_RECTS, renderBubbleShooter, SWAP_BTN, TOP5_BTN } from './renderer';
import type { BubbleColorId, BubbleState } from './types';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export function mount(container: HTMLElement, gameCtx: GameContext): () => void {
  const { audio: sharedAudio, i18n, storage } = gameCtx;
  const audio = createBubbleAudio(sharedAudio);

  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.style.background = '#19234d';
  const syncAria = () => {
    cv.setAttribute(
      'aria-label',
      i18n.pick('Rebenta-Bolhas — jogo puzzle de bolhas', 'Bubble Shooter — bubble puzzle game'),
    );
  };
  syncAria();
  const unsubLang = i18n.subscribe(syncAria);
  container.appendChild(cv);

  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');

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

  const initialRows = buildEndlessBoard(1);
  const G: BubbleState = {
    screen: 'title',
    mode: 'endless',
    showTop5: false,
    paused: false,
    frame: 0,
    score: 0,
    hi: storage.getHighScore('bubble-shooter'),
    newHi: false,
    stage: 1,
    stageStars: 0,
    shotsInStage: 0,
    streak: 0,
    maxStreak: 0,
    specialCharge: 0,
    missesUntilDrop: 6,
    maxMisses: 6,
    ceilingOffset: 0,
    aimAngle: -Math.PI / 2,
    recoil: 0,
    shake: 0,
    dangerPulse: 0,
    overT: 0,
    clearT: 0,
    touch: false,
    rows: initialRows,
    current: pickQueuedBubble(initialRows),
    next: pickQueuedBubble(initialRows),
    flying: null,
    falling: [],
    parts: [],
  };

  const keys: Record<string, boolean> = {};
  let touchAiming = false;

  function spawnPopFX(x: number, y: number, color: string, ring = true): void {
    if (ring) {
      G.parts.push({ k: 'ring', x, y, vx: 0, vy: 0, r: R * 0.65, c: color, life: 0, max: 16 });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 + Math.random() * 0.5;
      const sp = 1.6 + Math.random() * 2.8;
      G.parts.push({
        k: 'pop',
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 4 + Math.random() * 4,
        c: color,
        life: 0,
        max: 18 + Math.random() * 10,
      });
    }
  }

  function popup(x: number, y: number, s: string, c = '#fff'): void {
    G.parts.push({ k: 'txt', x, y, vx: 0, vy: -1.0, s, c, life: 0, max: 48 });
  }

  function refreshQueueColors(): void {
    const active = getActiveColors(G.rows);
    if (G.current.kind === 'normal' && !active.includes(G.current.color)) {
      G.current.color = active[(Math.random() * active.length) | 0];
    }
    if (G.next.kind === 'normal' && !active.includes(G.next.color)) {
      G.next.color = active[(Math.random() * active.length) | 0];
    }
  }

  function loadStage(stageNum: number, resetScore = false): void {
    G.stage = stageNum;
    G.shotsInStage = 0;
    G.ceilingOffset = 0;
    G.flying = null;
    G.falling = [];
    if (resetScore) {
      G.score = 0;
      G.streak = 0;
      G.maxStreak = 0;
      G.specialCharge = 0;
      G.newHi = false;
      G.parts = [];
    }
    if (G.mode === 'puzzle') {
      const def = PUZZLE_STAGES[(stageNum - 1) % PUZZLE_STAGES.length];
      G.rows = buildPuzzleBoard(stageNum);
      G.maxMisses = def.dropsAfter;
      G.missesUntilDrop = def.dropsAfter;
    } else {
      G.rows = buildEndlessBoard(stageNum);
      G.maxMisses = Math.max(4, 7 - Math.floor((stageNum - 1) / 2));
      G.missesUntilDrop = G.maxMisses;
    }
    G.current = pickQueuedBubble(G.rows);
    G.next = pickQueuedBubble(G.rows);
    G.aimAngle = -Math.PI / 2;
    G.screen = 'play';
    G.paused = false;
  }

  function startGame(): void {
    G.showTop5 = false;
    audio.resetMusic();
    loadStage(1, true);
  }

  function triggerGameOver(): void {
    G.screen = 'over';
    G.overT = 0;
    G.flying = null;
    audio.sfx.over();
    const modeShort = MODE_INFO[G.mode].label.en.split(' ')[0];
    const isNew = storage.recordScore('bubble-shooter', G.score, `${modeShort} · S${G.stage}`);
    G.hi = storage.getHighScore('bubble-shooter');
    G.newHi = isNew;
  }

  function swapBubbles(): void {
    if (G.screen !== 'play' || G.paused || G.flying) return;
    const tmp = G.current;
    G.current = G.next;
    G.next = tmp;
    audio.sfx.swap();
  }

  function fireBubble(): void {
    if (G.screen !== 'play' || G.paused || G.flying) return;
    G.flying = {
      x: SHOOTER_X,
      y: SHOOTER_Y,
      vx: Math.cos(G.aimAngle) * SHOT_SPEED,
      vy: Math.sin(G.aimAngle) * SHOT_SPEED,
      color: G.current.color,
      kind: G.current.kind,
      bounces: 0,
    };
    G.shotsInStage++;
    G.recoil = 1;
    audio.sfx.shoot();

    G.current = G.next;
    G.next = pickQueuedBubble(G.rows);
  }

  function pushCeilingOrRow(): void {
    audio.sfx.ceiling();
    G.shake = 5;
    if (G.mode === 'endless') {
      const nextParity = G.rows.length > 0 ? (G.rows[0].parity === 0 ? 1 : 0) : 0;
      const numColors = Math.min(6, 4 + Math.floor((G.stage - 1) / 2));
      G.rows.unshift(makeRandomRow(nextParity, numColors));
      trimTrailingEmptyRows(G.rows);
    } else {
      G.ceilingOffset += ROW_H;
    }
    G.missesUntilDrop = G.maxMisses;
    if (hasReachedDanger(G.rows, G.ceilingOffset)) {
      triggerGameOver();
    }
  }

  function resolveLanding(row: number, col: number): void {
    const fb = G.flying!;
    G.flying = null;

    // Place snapped bubble on grid
    G.rows[row].cells[col] = { color: fb.color, kind: fb.kind, wobble: 10 };
    const snapPos = cellPos(G.rows, G.ceilingOffset, row, col);
    for (const [nr, nc] of getNeighbors(G.rows, row, col)) {
      const nCell = G.rows[nr]?.cells[nc];
      if (nCell) nCell.wobble = 8;
    }

    const toPop = new Map<string, [number, number]>();
    let triggeredBomb = false;

    const addBombBlast = (cx: number, cy: number) => {
      triggeredBomb = true;
      for (let r = 0; r < G.rows.length; r++) {
        for (let c = 0; c < G.rows[r].cells.length; c++) {
          const cell = G.rows[r].cells[c];
          if (!cell) continue;
          const pos = cellPos(G.rows, G.ceilingOffset, r, c);
          if (Math.hypot(pos.x - cx, pos.y - cy) <= R * 3.1) {
            const key = `${r},${c}`;
            if (!toPop.has(key)) {
              toPop.set(key, [r, c]);
              if (cell.kind === 'bomb' && !(pos.x === cx && pos.y === cy)) {
                addBombBlast(pos.x, pos.y);
              }
            }
          }
        }
      }
    };

    if (fb.kind === 'bomb') {
      addBombBlast(snapPos.x, snapPos.y);
    } else if (fb.kind === 'rainbow') {
      // Rainbow matches every adjacent color cluster of size >= 2 (plus itself = 3+)
      const adjColors = new Set<BubbleColorId>();
      for (const [nr, nc] of getNeighbors(G.rows, row, col)) {
        const nCell = G.rows[nr]?.cells[nc];
        if (!nCell) continue;
        if (nCell.kind === 'bomb') {
          const np = cellPos(G.rows, G.ceilingOffset, nr, nc);
          addBombBlast(np.x, np.y);
        } else if (nCell.kind === 'normal') {
          adjColors.add(nCell.color);
        }
      }
      for (const color of adjColors) {
        const cluster = findMatchCluster(G.rows, row, col, color);
        if (cluster.length >= 2) {
          for (const [cr, cc] of cluster) toPop.set(`${cr},${cc}`, [cr, cc]);
        }
      }
    } else {
      // Normal bubble: check adjacent board bombs first or match-3+
      const cluster = findMatchCluster(G.rows, row, col, fb.color);
      if (cluster.length >= 3) {
        for (const [cr, cc] of cluster) toPop.set(`${cr},${cc}`, [cr, cc]);
        // Any board bomb touching the popped cluster also detonates!
        for (const [cr, cc] of cluster) {
          for (const [nr, nc] of getNeighbors(G.rows, cr, cc)) {
            const nCell = G.rows[nr]?.cells[nc];
            if (nCell && nCell.kind === 'bomb') {
              const np = cellPos(G.rows, G.ceilingOffset, nr, nc);
              addBombBlast(np.x, np.y);
            }
          }
        }
      }
    }

    if (toPop.size > 0) {
      G.streak++;
      if (G.streak > G.maxStreak) G.maxStreak = G.streak;
      G.specialCharge++;

      const mult = G.streak >= 5 ? 4 : G.streak >= 3 ? 3 : G.streak >= 2 ? 2 : 1;
      let popIndex = 0;

      for (const [pr, pc] of toPop.values()) {
        const cell = G.rows[pr]?.cells[pc];
        if (!cell) continue;
        const pos = cellPos(G.rows, G.ceilingOffset, pr, pc);
        const colHex =
          cell.kind === 'bomb' ? '#ff9447' : cell.kind === 'rainbow' ? '#ffffff' : PALETTE[cell.color].fill;
        spawnPopFX(pos.x, pos.y, colHex, popIndex < 8);
        if (!triggeredBomb) audio.sfx.pop(popIndex);
        popIndex++;
        G.rows[pr].cells[pc] = null;
      }

      if (triggeredBomb) {
        audio.sfx.bomb();
        G.shake = 10;
        G.parts.push({ k: 'ring', x: snapPos.x, y: snapPos.y, vx: 0, vy: 0, r: 34, c: '#ffe066', life: 0, max: 22 });
      }

      const popPts = toPop.size * 50 * mult;
      G.score += popPts;
      popup(
        snapPos.x,
        snapPos.y - 10,
        mult > 1 ? `+${popPts} ×${mult}` : `+${popPts}`,
        mult >= 2 ? '#ffe066' : '#fff',
      );

      // Detach floating clusters
      const floating = findFloatingCells(G.rows);
      if (floating.length > 0) {
        audio.sfx.drop(floating.length);
        let sumX = 0;
        let sumY = 0;
        for (const [fr, fc] of floating) {
          const cell = G.rows[fr]?.cells[fc];
          if (!cell) continue;
          const pos = cellPos(G.rows, G.ceilingOffset, fr, fc);
          sumX += pos.x;
          sumY += pos.y;
          G.falling.push({
            x: pos.x,
            y: pos.y,
            vx: (Math.random() - 0.5) * 3.8,
            vy: -2.2 - Math.random() * 2.2,
            color: cell.color,
            kind: cell.kind,
            rot: 0,
            vrot: (Math.random() - 0.5) * 0.2,
            life: 0,
          });
          G.rows[fr].cells[fc] = null;
        }
        const dropPts = floating.length * 100 * mult;
        G.score += dropPts;
        popup(
          sumX / floating.length,
          sumY / floating.length,
          `${i18n.pick('QUEDA', 'DROP')} +${dropPts}!`,
          '#5ef2e4',
        );
      }

      // Award a special bubble every 5 combo pops!
      if (G.specialCharge >= 5) {
        G.specialCharge = 0;
        const special = Math.random() < 0.5 ? 'bomb' : 'rainbow';
        G.next = pickQueuedBubble(G.rows, special);
        popup(
          SHOOTER_X,
          SHOOTER_Y - 52,
          special === 'bomb'
            ? i18n.pick('BOMBA PRONTA!', 'BOMB READY!')
            : i18n.pick('ARCO-ÍRIS PRONTO!', 'RAINBOW READY!'),
          '#ffd84a',
        );
      }

      trimTrailingEmptyRows(G.rows);

      // Check board cleared!
      if (countBubbles(G.rows) === 0) {
        audio.sfx.clear();
        if (G.mode === 'puzzle') {
          const def = PUZZLE_STAGES[(G.stage - 1) % PUZZLE_STAGES.length];
          const stars = G.shotsInStage <= def.parShots ? 3 : G.shotsInStage <= def.parShots + 8 ? 2 : 1;
          G.stageStars = stars;
          G.score += stars * 1000;
          G.screen = 'stage-clear';
          G.clearT = 0;
          if (G.stage >= PUZZLE_STAGES.length) {
            storage.recordScore('bubble-shooter', G.score, 'Puzzle · Clear!');
            G.hi = storage.getHighScore('bubble-shooter');
          }
        } else {
          G.score += 3000;
          popup(W / 2, H / 2 - 40, i18n.pick('MESA LIMPA! +3000', 'BOARD CLEAR! +3000'), '#ffd84a');
          loadStage(G.stage + 1, false);
        }
        return;
      }

      refreshQueueColors();
    } else {
      audio.sfx.snap();
      G.streak = 0;
      G.missesUntilDrop--;
      if (G.missesUntilDrop <= 0) {
        pushCeilingOrRow();
        if (G.screen !== 'play') return;
      }
    }

    if (hasReachedDanger(G.rows, G.ceilingOffset)) {
      triggerGameOver();
    }
  }

  function stepFlying(): void {
    const fb = G.flying;
    if (!fb) return;

    // Sub-step 3x per frame for razor-sharp hex collision without tunneling
    const subSteps = 3;
    const ceilingY = BOARD_Y + G.ceilingOffset + R;
    const hitDist = D - 4;

    for (let s = 0; s < subSteps; s++) {
      fb.x += fb.vx / subSteps;
      fb.y += fb.vy / subSteps;

      // Wall bounce: mirror the overshoot, exactly like computeAimPreview
      if (fb.x < BOARD_X + R) {
        fb.x = 2 * (BOARD_X + R) - fb.x;
        fb.vx = Math.abs(fb.vx);
        fb.bounces++;
        audio.sfx.bounce();
        spawnPopFX(fb.x - R * 0.5, fb.y, '#ffffff', false);
      } else if (fb.x > BOARD_R - R) {
        fb.x = 2 * (BOARD_R - R) - fb.x;
        fb.vx = -Math.abs(fb.vx);
        fb.bounces++;
        audio.sfx.bounce();
        spawnPopFX(fb.x + R * 0.5, fb.y, '#ffffff', false);
      }

      // Ceiling collision
      if (fb.y <= ceilingY) {
        fb.y = ceilingY;
        const snap = findSnapCell(G.rows, G.ceilingOffset, fb.x, fb.y);
        resolveLanding(snap.row, snap.col);
        return;
      }

      // Collision with any existing grid bubble
      for (let r = 0; r < G.rows.length; r++) {
        const row = G.rows[r];
        for (let c = 0; c < row.cells.length; c++) {
          if (!row.cells[c]) continue;
          const pos = cellPos(G.rows, G.ceilingOffset, r, c);
          if (Math.hypot(fb.x - pos.x, fb.y - pos.y) <= hitDist) {
            const snap = findSnapCell(G.rows, G.ceilingOffset, fb.x, fb.y);
            resolveLanding(snap.row, snap.col);
            return;
          }
        }
      }
    }
  }

  function step(): void {
    G.frame++;
    if (G.recoil > 0) G.recoil = Math.max(0, G.recoil - 0.14);
    if (G.shake > 0) G.shake *= 0.84;

    // Update particles & falling bubbles even during transitions
    for (const p of G.parts) {
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      if (p.k === 'pop' || p.k === 'spark') {
        p.vx *= 0.93;
        p.vy *= 0.93;
      }
    }
    G.parts = G.parts.filter(p => p.life < p.max);

    for (const fb of G.falling) {
      fb.life++;
      fb.x += fb.vx;
      fb.y += fb.vy;
      fb.vy += 0.38;
      fb.rot += fb.vrot;
    }
    G.falling = G.falling.filter(fb => fb.life < 55 && fb.y < H + 40);

    if (G.screen === 'stage-clear') {
      G.clearT++;
      return;
    }
    if (G.screen === 'over') {
      G.overT++;
      return;
    }
    if (G.screen !== 'play' || G.paused) return;

    // Keyboard smooth aiming
    const aimSpeed = keys.ShiftLeft || keys.ShiftRight ? 0.016 : 0.036;
    if (keys.ArrowLeft || keys.KeyA) G.aimAngle = clamp(G.aimAngle - aimSpeed, MIN_ANGLE, MAX_ANGLE);
    if (keys.ArrowRight || keys.KeyD) G.aimAngle = clamp(G.aimAngle + aimSpeed, MIN_ANGLE, MAX_ANGLE);

    for (const row of G.rows) {
      for (const cell of row.cells) {
        if (cell && cell.wobble > 0) cell.wobble--;
      }
    }

    if (G.flying) stepFlying();

    // Update danger warning pulse
    const lowY = lowestBubbleY(G.rows, G.ceilingOffset);
    G.dangerPulse = lowY > DANGER_Y - ROW_H * 2.2 ? 1 : 0;
  }

  /* ---------- Event Listeners ---------- */
  const toGame = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const aimAt = (pt: { x: number; y: number }) => {
    const dx = pt.x - SHOOTER_X;
    const dy = pt.y - SHOOTER_Y;
    if (dy < -10) {
      G.aimAngle = clamp(Math.atan2(dy, dx), MIN_ANGLE, MAX_ANGLE);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (G.screen !== 'play' || G.paused) return;
    if (e.pointerType === 'touch' && !touchAiming) return;
    aimAt(toGame(e));
  };

  const onPointerDown = (e: PointerEvent) => {
    sharedAudio.init();
    cv.focus();
    e.preventDefault();
    const pt = toGame(e);
    if (e.pointerType === 'touch') G.touch = true;

    // Right click swaps bubbles
    if (e.button === 2) {
      swapBubbles();
      return;
    }

    if (G.screen === 'title') {
      for (const m of MODE_RECTS) {
        if (hitRect(pt, m.rect)) {
          G.mode = m.id;
          audio.sfx.click();
          return;
        }
      }
      if (hitRect(pt, TOP5_BTN)) {
        G.showTop5 = !G.showTop5;
        audio.sfx.click();
        return;
      }
      startGame();
      return;
    }

    if (G.screen === 'stage-clear') {
      if (G.clearT > 25) {
        if (G.stage >= PUZZLE_STAGES.length) startGame();
        else loadStage(G.stage + 1, false);
      }
      return;
    }

    if (G.screen === 'over') {
      if (G.overT > 45) startGame();
      return;
    }

    if (G.paused) {
      G.paused = false;
      return;
    }

    if (hitRect(pt, SWAP_BTN)) {
      swapBubbles();
      return;
    }

    aimAt(pt);
    if (e.pointerType === 'touch') {
      touchAiming = true;
    } else {
      fireBubble();
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (e.pointerType === 'touch' && touchAiming) {
      touchAiming = false;
      aimAt(toGame(e));
      fireBubble();
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (isReservedKey(e)) return;
    sharedAudio.init();
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys[e.code] = true;
    const k = e.key.toLowerCase();

    if (G.screen === 'title') {
      if (e.code === 'ArrowLeft' || e.key === 'ArrowLeft' || e.code === 'Digit1' || e.key === '1') {
        G.mode = 'endless';
        audio.sfx.click();
      } else if (e.code === 'ArrowRight' || e.key === 'ArrowRight' || e.code === 'Digit2' || e.key === '2') {
        G.mode = 'puzzle';
        audio.sfx.click();
      } else if (e.code === 'KeyT' || k === 't') {
        G.showTop5 = !G.showTop5;
        audio.sfx.click();
      } else if (e.code === 'Enter' || e.key === 'Enter' || e.code === 'Space' || e.key === ' ') {
        startGame();
      }
      return;
    }

    if (G.screen === 'stage-clear') {
      if ((e.code === 'Enter' || e.key === 'Enter' || e.code === 'Space' || e.key === ' ') && G.clearT > 25) {
        if (G.stage >= PUZZLE_STAGES.length) startGame();
        else loadStage(G.stage + 1, false);
      }
      return;
    }

    if (G.screen === 'over') {
      if ((e.code === 'Enter' || e.key === 'Enter' || e.code === 'Space' || e.key === ' ') && G.overT > 45) {
        startGame();
      }
      return;
    }

    if (e.code === 'KeyP' || e.code === 'Escape') G.paused = !G.paused;
    else if (e.code === 'KeyR' && G.paused) startGame();
    else if (e.code === 'KeyM') sharedAudio.toggleMute();
    else if (e.code === 'KeyC' || e.code === 'KeyS' || k === 'c' || k === 's') swapBubbles();
    else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') fireBubble();
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys[e.code] = false;
  };

  const onBlur = () => {
    for (const key in keys) keys[key] = false;
    touchAiming = false;
    if (G.screen === 'play') G.paused = true;
  };

  const onContextMenu = (e: MouseEvent) => e.preventDefault();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  cv.addEventListener('pointerdown', onPointerDown);
  cv.addEventListener('pointermove', onPointerMove);
  cv.addEventListener('pointerup', onPointerUp);
  cv.addEventListener('pointercancel', onPointerUp);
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
    ctx.setTransform(rs, 0, 0, rs, 0, 0);
    renderBubbleShooter(ctx, G, i18n, storage);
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
    cv.removeEventListener('pointerup', onPointerUp);
    cv.removeEventListener('pointercancel', onPointerUp);
    cv.removeEventListener('contextmenu', onContextMenu);
    cv.remove();
  };
}
