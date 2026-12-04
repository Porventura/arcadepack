import type { Lang, ScoreEntry, SharedStorage } from './types';

const PREFIX = 'jogos_arcade:';

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function createStorage(): SharedStorage {
  const getHighScore = (gameId: string): number => {
    const val = parseInt(readRaw(`${PREFIX}hi:${gameId}`) || '0', 10) || 0;
    // Preserve any legacy Pirilampo high score from the standalone HTML version
    if (gameId === 'pirilampo') {
      const legacy = parseInt(readRaw('pirilampo_hi') || '0', 10) || 0;
      return Math.max(val, legacy);
    }
    return val;
  };

  const setHighScore = (gameId: string, score: number): void => {
    const clean = Math.max(0, Math.floor(score));
    if (clean > getHighScore(gameId)) {
      writeRaw(`${PREFIX}hi:${gameId}`, String(clean));
      if (gameId === 'pirilampo') {
        writeRaw('pirilampo_hi', String(clean));
      }
    }
  };

  const getTopScores = (gameId: string): ScoreEntry[] => {
    const raw = readRaw(`${PREFIX}top:${gameId}`);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const recordScore = (gameId: string, score: number, meta?: string): boolean => {
    const clean = Math.max(0, Math.floor(score));
    const prevHi = getHighScore(gameId);
    const isNewHi = clean > prevHi;
    if (isNewHi) setHighScore(gameId, clean);

    if (clean > 0) {
      const list = getTopScores(gameId);
      list.push({ score: clean, date: new Date().toISOString().slice(0, 10), meta });
      list.sort((a, b) => b.score - a.score);
      writeRaw(`${PREFIX}top:${gameId}`, JSON.stringify(list.slice(0, 5)));
    }
    return isNewHi;
  };

  return {
    getLang(): Lang {
      const stored = readRaw(`${PREFIX}lang`);
      if (stored === 'pt' || stored === 'en') return stored;
      const nav = (navigator.language || 'pt').toLowerCase();
      return nav.startsWith('pt') ? 'pt' : 'pt'; // Default to PT-PT, user can toggle freely
    },
    setLang(lang: Lang): void {
      writeRaw(`${PREFIX}lang`, lang);
    },
    getMuted(): boolean {
      return readRaw(`${PREFIX}muted`) === '1';
    },
    setMuted(muted: boolean): void {
      writeRaw(`${PREFIX}muted`, muted ? '1' : '0');
    },
    getMusicVolume(): number {
      const v = parseFloat(readRaw(`${PREFIX}vol_music`) || '0.75');
      return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.75;
    },
    setMusicVolume(vol: number): void {
      writeRaw(`${PREFIX}vol_music`, String(Math.min(1, Math.max(0, vol))));
    },
    getSfxVolume(): number {
      const v = parseFloat(readRaw(`${PREFIX}vol_sfx`) || '0.85');
      return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.85;
    },
    setSfxVolume(vol: number): void {
      writeRaw(`${PREFIX}vol_sfx`, String(Math.min(1, Math.max(0, vol))));
    },
    getHighScore,
    setHighScore,
    getTopScores,
    recordScore,
  };
}
