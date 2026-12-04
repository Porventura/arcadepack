export type BubbleMode = 'endless' | 'puzzle';

export type BubbleColorId = 0 | 1 | 2 | 3 | 4 | 5;

export type BubbleKind = 'normal' | 'rainbow' | 'bomb';

export interface CellBubble {
  color: BubbleColorId;
  kind: BubbleKind;
  wobble: number; // bounce animation timer when snapped
}

export interface GridRow {
  parity: 0 | 1; // 0 = 11 cols (full), 1 = 10 cols (offset +R)
  cells: (CellBubble | null)[];
}

export interface FlyingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BubbleColorId;
  kind: BubbleKind;
  bounces: number;
}

export interface FallingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BubbleColorId;
  kind: BubbleKind;
  rot: number;
  vrot: number;
  life: number;
}

export type BubbleParticle =
  | { k: 'ring' | 'pop' | 'spark'; x: number; y: number; vx: number; vy: number; r: number; c: string; life: number; max: number }
  | { k: 'txt'; x: number; y: number; vx: number; vy: number; s: string; c: string; life: number; max: number };

export interface QueuedBubble {
  color: BubbleColorId;
  kind: BubbleKind;
}

export interface BubbleState {
  screen: 'title' | 'play' | 'stage-clear' | 'over';
  mode: BubbleMode;
  showTop5: boolean;
  paused: boolean;
  frame: number;
  score: number;
  hi: number;
  newHi: boolean;
  stage: number; // 1..8 in puzzle mode, or wave number in endless
  stageStars: number;
  shotsInStage: number;
  streak: number;
  maxStreak: number;
  specialCharge: number; // 0..5 -> awards rainbow/bomb at 5
  missesUntilDrop: number;
  maxMisses: number;
  ceilingOffset: number; // pixels pushed down (used in puzzle mode)
  aimAngle: number; // radians, negative (upwards), clamped [-PI + 0.14, -0.14]
  recoil: number;
  shake: number;
  dangerPulse: number;
  overT: number;
  clearT: number;
  touch: boolean;
  rows: GridRow[];
  current: QueuedBubble;
  next: QueuedBubble;
  flying: FlyingBubble | null;
  falling: FallingBubble[];
  parts: BubbleParticle[];
}
