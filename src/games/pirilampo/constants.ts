import type { LocalizedText } from '../../shared/types';
import type { Difficulty, ItemKind, PerkId } from './types';

export const W = 960;
export const H = 540;
export const GROUND = H - 44;
export const TAU = Math.PI * 2;
export const OUT = '#2b1d3a';
export const FONT = "'Fredoka','Trebuchet MS','Segoe UI',sans-serif";
export const SCROLL = 1.65;

export interface LevelInfo {
  name: LocalizedText;
  sub: LocalizedText;
  boss: LocalizedText;
}

export const LEVEL_INFO: LevelInfo[] = [
  {
    name: { pt: 'O PRADO', en: 'THE MEADOW' },
    sub: { pt: 'Corre com a bicharada!', en: 'Chase the critters away!' },
    boss: { pt: 'SAPO BARRIGUDO', en: 'BELLY FROG' },
  },
  {
    name: { pt: 'PÂNTANO CREPUSCULAR', en: 'TWILIGHT SWAMP' },
    sub: { pt: 'Cuidado com o brejo ao entardecer!', en: 'Watch the marsh at dusk!' },
    boss: { pt: 'LIBÉLULA IMPERATRIZ', en: 'EMPRESS DRAGONFLY' },
  },
  {
    name: { pt: 'BOSQUE DA LUA', en: 'MOONLIT WOODS' },
    sub: { pt: 'A noite pertence aos caçadores!', en: 'The night belongs to the hunters!' },
    boss: { pt: 'MOCHO-REI', en: 'OWL KING' },
  },
];

export interface DifficultyConfig {
  id: Difficulty;
  label: LocalizedText;
  short: LocalizedText;
  color: string;
  lives: number;
  bombs: number;
  startShield: boolean;
  bulletMult: number;
  hpMult: number;
  scoreMult: number;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: { pt: 'FÁCIL', en: 'EASY' },
    short: { pt: 'Fác', en: 'Easy' },
    color: '#4ce6a0',
    lives: 4,
    bombs: 3,
    startShield: true,
    bulletMult: 0.82,
    hpMult: 0.8,
    scoreMult: 0.85,
  },
  normal: {
    id: 'normal',
    label: { pt: 'NORMAL', en: 'NORMAL' },
    short: { pt: 'Nor', en: 'Norm' },
    color: '#ffd84a',
    lives: 3,
    bombs: 2,
    startShield: false,
    bulletMult: 1.0,
    hpMult: 1.0,
    scoreMult: 1.0,
  },
  hard: {
    id: 'hard',
    label: { pt: 'DIFÍCIL', en: 'HARD' },
    short: { pt: 'Dif', en: 'Hard' },
    color: '#ff5d7a',
    lives: 2,
    bombs: 2,
    startShield: false,
    bulletMult: 1.2,
    hpMult: 1.25,
    scoreMult: 1.35,
  },
};

export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'normal', 'hard'];

export interface PerkDef {
  id: PerkId;
  title: LocalizedText;
  desc: LocalizedText;
  color: string;
  icon: 'homing' | 'rapid' | 'magnet' | 'regen' | 'megaflash' | 'vitality';
}

export const PERKS: Record<PerkId, PerkDef> = {
  homing: {
    id: 'homing',
    title: { pt: 'Faíscas Teleguiadas', en: 'Homing Sparks' },
    desc: { pt: 'Dispara faíscas que perseguem os inimigos.', en: 'Fires glowing sparks that lock onto enemies.' },
    color: '#5ef2e4',
    icon: 'homing',
  },
  rapid: {
    id: 'rapid',
    title: { pt: 'Fogo Rápido', en: 'Rapid Fire' },
    desc: { pt: '+25% cadência e tiros mais velozes.', en: '+25% fire rate and faster projectiles.' },
    color: '#ff7a3d',
    icon: 'rapid',
  },
  magnet: {
    id: 'magnet',
    title: { pt: 'Íman de Pólen', en: 'Pollen Magnet' },
    desc: { pt: 'Atrai itens à distância e +15% pontos.', en: 'Pulls items toward you and +15% score.' },
    color: '#c98cff',
    icon: 'magnet',
  },
  regen: {
    id: 'regen',
    title: { pt: 'Escudo Floral', en: 'Petal Shield' },
    desc: { pt: 'Ganha escudo agora e regenera sem sofrer dano.', en: 'Grants a shield and regenerates if unharmed.' },
    color: '#4ce6a0',
    icon: 'regen',
  },
  megaflash: {
    id: 'megaflash',
    title: { pt: 'Clarão Solar', en: 'Solar Flash' },
    desc: { pt: '+1 Clarão agora e +50% dano no Clarão.', en: '+1 Flash now and +50% Flash blast damage.' },
    color: '#ffd84a',
    icon: 'megaflash',
  },
  vitality: {
    id: 'vitality',
    title: { pt: 'Néctar Real', en: 'Royal Nectar' },
    desc: { pt: '+1 Vida, +1 Tiro e escudo imediato.', en: '+1 Life, +1 Shot Power, and instant shield.' },
    color: '#ff5d7a',
    icon: 'vitality',
  },
};

export const ALL_PERK_IDS: PerkId[] = ['homing', 'rapid', 'magnet', 'regen', 'megaflash', 'vitality'];

export const ITEM_INFO: Record<ItemKind, { color: string; label: LocalizedText; short: LocalizedText }> = {
  P: { color: '#ff5d5d', label: { pt: 'TIRO +', en: 'SHOT +' }, short: { pt: 'tiro', en: 'shot' } },
  S: { color: '#4aa8ff', label: { pt: 'VELOCIDADE +', en: 'SPEED +' }, short: { pt: 'velocidade', en: 'speed' } },
  B: { color: '#ffc830', label: { pt: 'CLARÃO +1', en: 'FLASH +1' }, short: { pt: 'clarão', en: 'flash' } },
  E: { color: '#4ce6a0', label: { pt: 'ESCUDO!', en: 'SHIELD!' }, short: { pt: 'escudo', en: 'shield' } },
};

export const BOMB_BTN = { x: W - 62, y: H - 62, r: 40 };

export const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'KeyZ', 'KeyX', 'KeyJ', 'KeyK',
  'Enter', 'KeyP', 'KeyM', 'KeyF', 'KeyR', 'KeyT', 'Escape',
  'Digit1', 'Digit2', 'Digit3',
]);
