export type ItemKind = 'P' | 'S' | 'B' | 'E';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type PerkId = 'homing' | 'rapid' | 'magnet' | 'regen' | 'megaflash' | 'vitality';

export type EnemyType =
  | 'mosq'
  | 'vespa'
  | 'beetle'
  | 'spider'
  | 'snail'
  | 'moth'
  | 'carrier'
  | 'ladybug'
  | 'dragonfly'
  | 'bumblebee'
  | 'mantis'
  | 'bat'
  | 'caterpillar';

export type BulletKind = 'ball' | 'glob' | 'bubble' | 'sonic' | 'feather' | 'slash';

export interface Player {
  x: number;
  y: number;
  power: number;
  speed: number;
  shield: boolean;
  cd: number;
  inv: number;
  dead: boolean;
  deadT: number;
  volley: number;
  regenTimer: number;
}

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  homing?: boolean;
  life?: number;
  dead?: boolean;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: BulletKind;
  g: number;
  t: number;
  dead?: boolean;
}

export interface Enemy {
  type: EnemyType;
  x: number;
  y: number;
  t: number;
  flash: number;
  hp: number;
  r: number;
  gone?: boolean;
  drop?: ItemKind;
  by?: number;
  amp?: number;
  ph?: number;
  vx?: number;
  vy?: number;
  ty?: number;
  st?: number;
  ang?: number;
  d?: number;
  turned?: number;
  open?: boolean;
  aim?: boolean;
  shot?: boolean;
}

export interface Boss {
  kind: 'frog' | 'dragonfly' | 'owl';
  x: number;
  y: number;
  bx: number;
  by: number;
  r: number;
  hp: number;
  max: number;
  t: number;
  state: string;
  st: number;
  flash: number;
  last: string;
  budget: number;
  mouth: number;
  tl: number;
  ta: number;
  tmax: number;
  ty: number;
  sx: number;
  sy: number;
}

export interface PickupItem {
  x: number;
  y: number;
  kind: ItemKind;
  t: number;
  dead?: boolean;
}

export type Particle =
  | { k: 'puff' | 'star' | 'ring' | 'trail'; x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; c: string }
  | { k: 'txt'; x: number; y: number; vx: number; vy: number; life: number; max: number; s: string; c: string };

export interface LevelEvent {
  t: number;
  f: () => void;
}

export interface PirilampoState {
  state: 'title' | 'play' | 'perk' | 'over';
  difficulty: Difficulty;
  showTop5: boolean;
  gamepadConnected: boolean;
  paused: boolean;
  frame: number;
  hitStop: number;
  scroll: number;
  scrollV: number;
  score: number;
  hi: number;
  lives: number;
  bombs: number;
  level: 1 | 2 | 3;
  loop: number;
  nextLife: number;
  // Combo & level rating
  combo: number;
  comboTimer: number;
  comboMax: number;
  levelMaxCombo: number;
  levelDeaths: number;
  levelStars: number;
  // Perks
  perks: Record<PerkId, number>;
  perkChoices: PerkId[];
  perkSelected: number;
  perkReadyT: number;
  // Timers
  lt: number;
  events: LevelEvent[];
  evi: number;
  banner: number;
  warn: number;
  clear: number;
  overT: number;
  shake: number;
  flash: number;
  touch: boolean;
  newHi: boolean;
  p: Player;
  shots: Shot[];
  enemies: Enemy[];
  bullets: Bullet[];
  items: PickupItem[];
  parts: Particle[];
  boss: Boss | null;
}
