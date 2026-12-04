export type Lang = 'pt' | 'en';

export interface LocalizedText {
  pt: string;
  en: string;
}

export interface ScoreEntry {
  score: number;
  date: string;
  meta?: string;
}

export interface SharedAudio {
  init(): AudioContext | null;
  getContext(): AudioContext | null;
  getMasterGain(): GainNode | null;
  getMusicGain(): GainNode | null;
  getSfxGain(): GainNode | null;
  getNoiseBuffer(): AudioBuffer | null;
  isMuted(): boolean;
  setMuted(muted: boolean): void;
  toggleMute(): boolean;
  getMusicVolume(): number;
  setMusicVolume(vol: number): void;
  getSfxVolume(): number;
  setSfxVolume(vol: number): void;
  subscribe(cb: () => void): () => void;
}

export interface SharedStorage {
  getLang(): Lang;
  setLang(lang: Lang): void;
  getMuted(): boolean;
  setMuted(muted: boolean): void;
  getMusicVolume(): number;
  setMusicVolume(vol: number): void;
  getSfxVolume(): number;
  setSfxVolume(vol: number): void;
  getHighScore(gameId: string): number;
  setHighScore(gameId: string, score: number): void;
  getTopScores(gameId: string): ScoreEntry[];
  recordScore(gameId: string, score: number, meta?: string): boolean;
}

export interface SharedI18n {
  getLang(): Lang;
  setLang(lang: Lang): void;
  toggleLang(): Lang;
  t(text: LocalizedText): string;
  pick<T>(pt: T, en: T): T;
  subscribe(cb: (lang: Lang) => void): () => void;
}

export interface GameContext {
  i18n: SharedI18n;
  storage: SharedStorage;
  audio: SharedAudio;
  exitToHub: () => void;
}

export interface GameModule {
  mount(container: HTMLElement, ctx: GameContext): () => void;
}

export type GameCategory = 'arcade' | 'puzzle' | 'cards';

export interface GameDefinition {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  category: GameCategory;
  status: 'playable' | 'coming-soon';
  accent: string;
  badge?: LocalizedText;
  controlsHint: LocalizedText;
  thumbnailSvg: string;
  load?: () => Promise<GameModule>;
}
