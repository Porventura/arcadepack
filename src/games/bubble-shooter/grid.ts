import {
  BOARD_R,
  BOARD_X,
  BOARD_Y,
  COLS_EVEN,
  COLS_ODD,
  D,
  DANGER_Y,
  PUZZLE_STAGES,
  R,
  ROW_H,
  SHOOTER_X,
  SHOOTER_Y,
} from './constants';
import type { BubbleColorId, BubbleState, CellBubble, GridRow, QueuedBubble } from './types';

export function colsForParity(parity: 0 | 1): number {
  return parity === 0 ? COLS_EVEN : COLS_ODD;
}

export function cellPos(rows: GridRow[], ceilingOffset: number, rowIdx: number, colIdx: number): { x: number; y: number } {
  const parity = rows[rowIdx]?.parity ?? (rowIdx % 2 === 0 ? 0 : 1);
  const x = BOARD_X + R + colIdx * D + (parity === 1 ? R : 0);
  const y = BOARD_Y + ceilingOffset + R + rowIdx * ROW_H;
  return { x, y };
}

export function makeEmptyRow(parity: 0 | 1): GridRow {
  return { parity, cells: Array.from({ length: colsForParity(parity) }, () => null) };
}

export function makeRandomRow(parity: 0 | 1, numColors: number): GridRow {
  const len = colsForParity(parity);
  const cells: (CellBubble | null)[] = [];
  for (let c = 0; c < len; c++) {
    // Slight clustering so patterns feel fun and matchable
    const prev = c > 0 ? cells[c - 1] : null;
    const color = (
      prev && Math.random() < 0.34
        ? prev.color
        : Math.floor(Math.random() * numColors)
    ) as BubbleColorId;
    cells.push({ color, kind: 'normal', wobble: 0 });
  }
  return { parity, cells };
}

export function buildEndlessBoard(wave: number): GridRow[] {
  const numColors = Math.min(6, 4 + Math.floor((wave - 1) / 2));
  const rowCount = Math.min(7, 5 + Math.floor((wave - 1) / 3));
  const rows: GridRow[] = [];
  for (let r = 0; r < rowCount; r++) {
    rows.push(makeRandomRow((r % 2) as 0 | 1, numColors));
  }
  return rows;
}

export function buildPuzzleBoard(stageNum: number): GridRow[] {
  const def = PUZZLE_STAGES[(stageNum - 1) % PUZZLE_STAGES.length];
  return def.pattern.map((line, r) => {
    const parity = (r % 2) as 0 | 1;
    const cols = colsForParity(parity);
    const cells: (CellBubble | null)[] = Array.from({ length: cols }, () => null);
    for (let c = 0; c < Math.min(cols, line.length); c++) {
      const ch = line[c];
      if (ch >= '0' && ch <= '5') {
        cells[c] = { color: Number(ch) as BubbleColorId, kind: 'normal', wobble: 0 };
      } else if (ch === 'B') {
        cells[c] = { color: 0, kind: 'bomb', wobble: 0 };
      } else if (ch === 'R') {
        cells[c] = { color: 0, kind: 'rainbow', wobble: 0 };
      }
    }
    return { parity, cells };
  });
}

export function trimTrailingEmptyRows(rows: GridRow[]): void {
  while (rows.length > 0 && rows[rows.length - 1].cells.every(c => c === null)) {
    rows.pop();
  }
}

export function getActiveColors(rows: GridRow[]): BubbleColorId[] {
  const set = new Set<BubbleColorId>();
  for (const row of rows) {
    for (const cell of row.cells) {
      if (cell && cell.kind === 'normal') set.add(cell.color);
    }
  }
  if (set.size === 0) return [0, 1, 2, 3];
  return Array.from(set);
}

export function pickQueuedBubble(rows: GridRow[], forceSpecial?: 'rainbow' | 'bomb'): QueuedBubble {
  const colors = getActiveColors(rows);
  const color = colors[(Math.random() * colors.length) | 0];
  if (forceSpecial) return { color, kind: forceSpecial };
  return { color, kind: 'normal' };
}

export function getNeighbors(rows: GridRow[], r: number, c: number): [number, number][] {
  const out: [number, number][] = [];
  const row = rows[r];
  if (!row) return out;

  // Same row
  if (c - 1 >= 0) out.push([r, c - 1]);
  if (c + 1 < row.cells.length) out.push([r, c + 1]);

  // Adjacent rows (handle arbitrary parity transitions safely!)
  for (const nr of [r - 1, r + 1]) {
    const nRow = rows[nr];
    if (!nRow) continue;
    if (nRow.parity === row.parity) {
      if (c < nRow.cells.length) out.push([nr, c]);
    } else if (row.parity === 0) {
      // 11-col row to 10-col row: neighbors are c-1 and c
      if (c - 1 >= 0 && c - 1 < nRow.cells.length) out.push([nr, c - 1]);
      if (c < nRow.cells.length) out.push([nr, c]);
    } else {
      // 10-col row to 11-col row: neighbors are c and c+1
      if (c < nRow.cells.length) out.push([nr, c]);
      if (c + 1 < nRow.cells.length) out.push([nr, c + 1]);
    }
  }
  return out;
}

export function findSnapCell(
  rows: GridRow[],
  ceilingOffset: number,
  x: number,
  y: number,
): { row: number; col: number } {
  const approxRow = Math.max(0, Math.round((y - (BOARD_Y + ceilingOffset + R)) / ROW_H));
  const maxCheckRow = Math.max(rows.length, approxRow + 1);

  // Ensure row exists when checking
  while (rows.length <= maxCheckRow) {
    const prevParity = rows.length > 0 ? rows[rows.length - 1].parity : 1;
    rows.push(makeEmptyRow(prevParity === 0 ? 1 : 0));
  }

  let bestR = 0;
  let bestC = 0;
  let bestDist = Infinity;

  const rStart = Math.max(0, approxRow - 2);
  const rEnd = Math.min(rows.length - 1, approxRow + 2);

  for (let r = rStart; r <= rEnd; r++) {
    const row = rows[r];
    for (let c = 0; c < row.cells.length; c++) {
      if (row.cells[c] !== null) continue;
      const pos = cellPos(rows, ceilingOffset, r, c);
      const d = Math.hypot(pos.x - x, pos.y - y);
      if (d < bestDist) {
        bestDist = d;
        bestR = r;
        bestC = c;
      }
    }
  }

  return { row: bestR, col: bestC };
}

export function findMatchCluster(
  rows: GridRow[],
  startR: number,
  startC: number,
  targetColor: BubbleColorId,
): [number, number][] {
  const visited = new Set<string>();
  const queue: [number, number][] = [[startR, startC]];
  const cluster: [number, number][] = [];

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    const key = `${r},${c}`;
    if (visited.has(key)) continue;
    visited.add(key);

    const cell = rows[r]?.cells[c];
    if (!cell) continue;
    if (cell.kind === 'normal' && cell.color !== targetColor) continue;
    if (cell.kind === 'bomb') continue;

    cluster.push([r, c]);
    for (const [nr, nc] of getNeighbors(rows, r, c)) {
      if (!visited.has(`${nr},${nc}`)) queue.push([nr, nc]);
    }
  }
  return cluster;
}

export function findFloatingCells(rows: GridRow[]): [number, number][] {
  if (rows.length === 0) return [];
  const anchored = new Set<string>();
  const queue: [number, number][] = [];

  // Every occupied cell in row 0 is anchored to the ceiling
  for (let c = 0; c < rows[0].cells.length; c++) {
    if (rows[0].cells[c]) {
      anchored.add(`0,${c}`);
      queue.push([0, c]);
    }
  }

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    for (const [nr, nc] of getNeighbors(rows, r, c)) {
      const key = `${nr},${nc}`;
      if (!anchored.has(key) && rows[nr]?.cells[nc]) {
        anchored.add(key);
        queue.push([nr, nc]);
      }
    }
  }

  const floating: [number, number][] = [];
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].cells.length; c++) {
      if (rows[r].cells[c] && !anchored.has(`${r},${c}`)) {
        floating.push([r, c]);
      }
    }
  }
  return floating;
}

export function countBubbles(rows: GridRow[]): number {
  let n = 0;
  for (const row of rows) {
    for (const cell of row.cells) if (cell) n++;
  }
  return n;
}

export function hasReachedDanger(rows: GridRow[], ceilingOffset: number): boolean {
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].cells.length; c++) {
      if (rows[r].cells[c]) {
        const pos = cellPos(rows, ceilingOffset, r, c);
        if (pos.y + R >= DANGER_Y) return true;
      }
    }
  }
  return false;
}

export function lowestBubbleY(rows: GridRow[], ceilingOffset: number): number {
  let maxY = BOARD_Y;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].cells.length; c++) {
      if (rows[r].cells[c]) {
        const pos = cellPos(rows, ceilingOffset, r, c);
        if (pos.y + R > maxY) maxY = pos.y + R;
      }
    }
  }
  return maxY;
}

export interface AimPreview {
  points: { x: number; y: number }[];
  endX: number;
  endY: number;
}

/**
 * Simulates the bubble trajectory forward (including wall bounces) to render
 * an accurate dotted aim preview and landing ghost circle.
 */
export function computeAimPreview(G: BubbleState): AimPreview {
  let x = SHOOTER_X;
  let y = SHOOTER_Y;
  let vx = Math.cos(G.aimAngle) * 7;
  let vy = Math.sin(G.aimAngle) * 7;

  const points: { x: number; y: number }[] = [{ x, y }];
  let bounces = 0;
  const ceilingY = BOARD_Y + G.ceilingOffset + R;
  const hitDist = D - 4;

  for (let step = 0; step < 180; step++) {
    x += vx;
    y += vy;

    if (x < BOARD_X + R) {
      x = BOARD_X + R + (BOARD_X + R - x);
      vx = Math.abs(vx);
      bounces++;
      points.push({ x, y });
    } else if (x > BOARD_R - R) {
      x = BOARD_R - R - (x - (BOARD_R - R));
      vx = -Math.abs(vx);
      bounces++;
      points.push({ x, y });
    }

    if (y <= ceilingY) {
      y = ceilingY;
      points.push({ x, y });
      break;
    }

    let hit = false;
    for (let r = 0; r < G.rows.length; r++) {
      const row = G.rows[r];
      for (let c = 0; c < row.cells.length; c++) {
        if (!row.cells[c]) continue;
        const pos = cellPos(G.rows, G.ceilingOffset, r, c);
        if (Math.hypot(x - pos.x, y - pos.y) <= hitDist) {
          hit = true;
          break;
        }
      }
      if (hit) break;
    }

    if (hit || bounces > 2) {
      points.push({ x, y });
      break;
    }
  }

  const last = points[points.length - 1];
  return { points, endX: last.x, endY: last.y };
}
