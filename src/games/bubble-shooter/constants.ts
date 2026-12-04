import type { LocalizedText } from '../../shared/types';
import type { BubbleColorId, BubbleMode } from './types';

export const W = 960;
export const H = 540;
export const TAU = Math.PI * 2;
export const OUT = '#2b1d3a';
export const FONT = "'Fredoka','Trebuchet MS','Segoe UI',sans-serif";

// Hexagonal playfield centered inside 960x540
export const R = 20;
export const D = R * 2;
export const ROW_H = 35; // ~ R * sqrt(3)
export const COLS_EVEN = 11;
export const COLS_ODD = 10;

export const BOARD_W = COLS_EVEN * D; // 440
export const BOARD_X = (W - BOARD_W) / 2; // 260
export const BOARD_R = BOARD_X + BOARD_W; // 700
export const BOARD_Y = 18;
export const BOARD_H = 504;
export const BOARD_B = BOARD_Y + BOARD_H; // 522

export const SHOOTER_X = W / 2; // 480
export const SHOOTER_Y = BOARD_B - 30; // 492
export const DANGER_Y = SHOOTER_Y - 58; // 434

export const SHOT_SPEED = 14.5;
export const MIN_ANGLE = -Math.PI + 0.16;
export const MAX_ANGLE = -0.16;

export interface BubblePalette {
  id: BubbleColorId;
  fill: string;
  light: string;
  dark: string;
  symbol: 'dot' | 'drop' | 'star' | 'leaf' | 'diamond' | 'ring';
}

export const PALETTE: BubblePalette[] = [
  { id: 0, fill: '#ff5d7a', light: '#ffa8b8', dark: '#c93452', symbol: 'dot' },
  { id: 1, fill: '#4aa8ff', light: '#a3d4ff', dark: '#2472c8', symbol: 'drop' },
  { id: 2, fill: '#ffd84a', light: '#fff2a6', dark: '#d49a16', symbol: 'star' },
  { id: 3, fill: '#4ce6a0', light: '#a6f7d0', dark: '#21a86d', symbol: 'leaf' },
  { id: 4, fill: '#b77cff', light: '#dec2ff', dark: '#7c45cc', symbol: 'diamond' },
  { id: 5, fill: '#ff9447', light: '#ffc89e', dark: '#cf5d17', symbol: 'ring' },
];

export const MODE_INFO: Record<BubbleMode, { label: LocalizedText; desc: LocalizedText; color: string }> = {
  endless: {
    label: { pt: 'CLÁSSICO', en: 'ENDLESS' },
    desc: { pt: 'Infinito com novas linhas a descer', en: 'Endless waves pushing from the top' },
    color: '#4aa8ff',
  },
  puzzle: {
    label: { pt: 'NÍVEIS (8)', en: 'PUZZLE (8)' },
    desc: { pt: '8 tabuleiros desenhados à mão', en: '8 handcrafted puzzle stages' },
    color: '#ffd84a',
  },
};

export interface StageDef {
  name: LocalizedText;
  dropsAfter: number;
  parShots: number;
  pattern: string[]; // '.' empty, '0'..'5' color, 'B' bomb, 'R' rainbow
}

export const PUZZLE_STAGES: StageDef[] = [
  {
    name: { pt: 'Arco-Íris', en: 'Rainbow Arch' },
    dropsAfter: 7,
    parShots: 16,
    pattern: [
      '00011222333',
      '0011223334',
      '.01122344..',
      '..122344..',
    ],
  },
  {
    name: { pt: 'Diamante', en: 'Diamond' },
    dropsAfter: 7,
    parShots: 18,
    pattern: [
      '....000....',
      '...01110..',
      '...01210...',
      '..012R21..',
      '...01210...',
      '....111...',
    ],
  },
  {
    name: { pt: 'Duas Torres', en: 'Twin Towers' },
    dropsAfter: 6,
    parShots: 20,
    pattern: [
      '111.....333',
      '121....343',
      '121.....343',
      '222....444',
      '000.....555',
      '.00....55.',
    ],
  },
  {
    name: { pt: 'Colmeia', en: 'Honeycomb' },
    dropsAfter: 6,
    parShots: 22,
    pattern: [
      '22.55.22.55',
      '2552255225',
      '55.22.55.22',
      '.522B5522.',
      '..22.55.2..',
    ],
  },
  {
    name: { pt: 'Coração', en: 'Sweetheart' },
    dropsAfter: 6,
    parShots: 22,
    pattern: [
      '.000...000.',
      '0440.0440.',
      '0444004440.',
      '.04444440.',
      '..044440...',
      '...0000...',
    ],
  },
  {
    name: { pt: 'Pirâmide', en: 'Pyramid' },
    dropsAfter: 5,
    parShots: 24,
    pattern: [
      '00112233445',
      '0112233445',
      '.11223344..',
      '..22R334..',
      '...2333....',
      '....33....',
    ],
  },
  {
    name: { pt: 'Castelo', en: 'Fortress' },
    dropsAfter: 5,
    parShots: 26,
    pattern: [
      '44.11111.44',
      '44.12221.4',
      '44112B21144',
      '3311222113',
      '333.555.333',
    ],
  },
  {
    name: { pt: 'Grande Final', en: 'Grand Finale' },
    dropsAfter: 5,
    parShots: 30,
    pattern: [
      '01234501234',
      '0123450123',
      '54321054321',
      '543B1R5432',
      '.00112233..',
      '..445500..',
    ],
  },
];

export const GAME_KEYS = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyC',
  'Space', 'Enter', 'KeyP', 'KeyM', 'KeyR', 'KeyT', 'Escape',
  'Digit1', 'Digit2',
]);
