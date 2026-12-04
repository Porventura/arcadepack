import type { SharedI18n } from '../../shared/types';
import type { PirilampoAudio } from './audio';
import { ALL_PERK_IDS, PERKS } from './constants';
import { addScore, explode, popup } from './entities';
import type { PerkId, PirilampoState } from './types';

export function emptyPerks(): Record<PerkId, number> {
  return { homing: 0, rapid: 0, magnet: 0, regen: 0, megaflash: 0, vitality: 0 };
}

export function rollPerkChoices(G: PirilampoState): PerkId[] {
  // Prefer perks not yet maxed, still allow vitality & megaflash repeatedly
  const pool = ALL_PERK_IDS.filter(id => {
    if (id === 'vitality' || id === 'megaflash') return true;
    return G.perks[id] < 2;
  });
  const src = pool.length >= 3 ? [...pool] : [...ALL_PERK_IDS];
  const out: PerkId[] = [];
  while (out.length < 3 && src.length > 0) {
    const idx = (Math.random() * src.length) | 0;
    out.push(src.splice(idx, 1)[0]);
  }
  return out;
}

export function applyPerk(G: PirilampoState, id: PerkId, audio: PirilampoAudio, i18n: SharedI18n): void {
  G.perks[id] = (G.perks[id] || 0) + 1;
  const p = G.p;

  switch (id) {
    case 'homing':
      break;
    case 'rapid':
      break;
    case 'magnet':
      break;
    case 'regen':
      p.shield = true;
      p.regenTimer = 0;
      break;
    case 'megaflash':
      if (G.bombs < 5) G.bombs++;
      else addScore(G, 1500, audio, i18n, false);
      break;
    case 'vitality':
      G.lives++;
      p.shield = true;
      if (p.power < 5) p.power++;
      else addScore(G, 2500, audio, i18n, false);
      break;
  }

  const def = PERKS[id];
  audio.sfx.life();
  explode(G, p.x, p.y, 1.4, ['#ffffff', def.color, '#ffe066']);
  popup(G, p.x, p.y - 32, i18n.t(def.title).toUpperCase(), def.color);
}
