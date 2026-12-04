import type { SharedAudio } from '../../shared/types';
import type { PirilampoState } from './types';

interface ThemeDef {
  dur: number;
  wave: OscillatorType;
  bass: number[][];
  lead: number[][];
}

const THEMES: Record<1 | 2 | 3 | 'boss', ThemeDef> = {
  1: {
    dur: 0.11,
    wave: 'square',
    bass: [
      [48, 48, 55, 48, 52, 48, 55, 52],
      [45, 45, 52, 45, 48, 45, 52, 48],
      [41, 41, 48, 41, 45, 41, 48, 45],
      [43, 43, 50, 43, 47, 43, 50, 47],
    ],
    lead: [
      [72, 0, 76, 0, 79, 0, 76, 72, 0, 74, 76, 0, 79, 0, 84, 0],
      [81, 0, 76, 0, 72, 0, 76, 81, 0, 79, 76, 0, 72, 0, 69, 0],
      [77, 0, 81, 0, 84, 0, 81, 77, 0, 76, 77, 0, 81, 0, 84, 0],
      [83, 0, 79, 0, 74, 0, 79, 83, 0, 86, 83, 0, 79, 0, 74, 0],
    ],
  },
  2: {
    dur: 0.105,
    wave: 'triangle',
    bass: [
      [45, 45, 52, 45, 48, 45, 52, 55],
      [45, 45, 52, 45, 48, 45, 50, 48],
      [43, 43, 50, 43, 47, 43, 50, 47],
      [40, 40, 47, 40, 43, 40, 47, 52],
    ],
    lead: [
      [69, 0, 72, 76, 0, 74, 72, 0, 69, 0, 72, 0, 76, 79, 76, 0],
      [69, 0, 72, 76, 0, 79, 76, 0, 74, 0, 72, 0, 69, 0, 67, 0],
      [67, 0, 71, 74, 0, 72, 71, 0, 67, 0, 71, 0, 74, 76, 74, 0],
      [64, 0, 67, 71, 0, 76, 74, 0, 71, 0, 67, 0, 64, 0, 0, 0],
    ],
  },
  3: {
    dur: 0.098,
    wave: 'square',
    bass: [
      [40, 40, 47, 52, 40, 47, 52, 47],
      [41, 41, 48, 53, 41, 48, 53, 48],
      [38, 38, 45, 50, 38, 45, 50, 45],
      [39, 39, 47, 51, 47, 51, 54, 51],
    ],
    lead: [
      [76, 79, 83, 0, 79, 76, 72, 0, 76, 79, 83, 88, 83, 0, 79, 0],
      [77, 81, 84, 0, 81, 77, 72, 0, 77, 81, 84, 89, 84, 0, 81, 0],
      [74, 77, 81, 0, 77, 74, 69, 0, 74, 77, 81, 86, 81, 0, 77, 0],
      [75, 79, 83, 0, 87, 83, 79, 0, 75, 79, 83, 87, 91, 0, 83, 0],
    ],
  },
  boss: {
    dur: 0.086,
    wave: 'sawtooth',
    bass: [
      [45, 57, 45, 57, 45, 57, 48, 57],
      [43, 55, 43, 55, 43, 55, 47, 55],
      [41, 53, 41, 53, 41, 53, 45, 53],
      [40, 52, 40, 52, 43, 55, 44, 56],
    ],
    lead: [
      [69, 0, 72, 0, 76, 75, 76, 0, 81, 0, 79, 0, 76, 0, 72, 0],
      [67, 0, 71, 0, 74, 73, 74, 0, 79, 0, 76, 0, 74, 0, 71, 0],
      [65, 0, 69, 0, 72, 71, 72, 0, 77, 0, 76, 0, 72, 0, 69, 0],
      [64, 68, 71, 76, 80, 76, 71, 68, 64, 0, 76, 0, 80, 0, 83, 0],
    ],
  },
};

const midi = (n: number): number => 440 * Math.pow(2, (n - 69) / 12);

export interface PirilampoAudio {
  tone: (
    freq: number,
    dur: number,
    type?: OscillatorType,
    vol?: number,
    slide?: number,
    when?: number,
    bus?: 'sfx' | 'music',
  ) => void;
  sfx: {
    shot: () => void;
    hit: () => void;
    boom: () => void;
    big: () => void;
    item: () => void;
    shield: () => void;
    sBreak: () => void;
    life: () => void;
    die: () => void;
    bomb: () => void;
    warn: () => void;
    croak: () => void;
    lick: () => void;
    dash: () => void;
    hoot: () => void;
  };
  tickMusic: (G: PirilampoState) => void;
  resetMusic: () => void;
}

export function createPirilampoAudio(shared: SharedAudio): PirilampoAudio {
  let mStep = 0;
  let mNext = 0;

  const tone: PirilampoAudio['tone'] = (
    freq,
    dur,
    type = 'square',
    vol = 0.1,
    slide = 0,
    when = 0,
    bus = 'sfx',
  ) => {
    const ac = shared.getContext();
    const out = bus === 'music' ? shared.getMusicGain() : shared.getSfxGain();
    if (!ac || !out) return;
    try {
      const t = ac.currentTime + when;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch {
      // Ignore WebAudio scheduling exceptions
    }
  };

  const noise = (dur: number, vol = 0.2, cutoff = 1800) => {
    const ac = shared.getContext();
    const out = shared.getSfxGain();
    const buf = shared.getNoiseBuffer();
    if (!ac || !out || !buf) return;
    try {
      const t = ac.currentTime;
      const s = ac.createBufferSource();
      const g = ac.createGain();
      const f = ac.createBiquadFilter();
      s.buffer = buf;
      f.type = 'lowpass';
      f.frequency.setValueAtTime(cutoff, t);
      f.frequency.exponentialRampToValueAtTime(120, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(out);
      s.start(t);
      s.stop(t + dur);
    } catch {
      // Ignore WebAudio errors
    }
  };

  const sfx: PirilampoAudio['sfx'] = {
    shot: () => tone(880, 0.05, 'square', 0.025, -300),
    hit: () => tone(300, 0.05, 'square', 0.05, -120),
    boom: () => {
      noise(0.3, 0.22);
      tone(140, 0.25, 'triangle', 0.15, -90);
    },
    big: () => {
      noise(0.5, 0.35, 2600);
      tone(90, 0.5, 'sawtooth', 0.15, -50);
    },
    item: () => [660, 880, 1320].forEach((f, i) => tone(f, 0.09, 'square', 0.07, 0, i * 0.06)),
    shield: () => [523, 784, 1047, 1318].forEach((f, i) => tone(f, 0.1, 'sine', 0.09, 0, i * 0.05)),
    sBreak: () => {
      noise(0.22, 0.2, 3200);
      tone(760, 0.22, 'sine', 0.12, -520);
    },
    life: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', 0.08, 0, i * 0.09)),
    die: () => {
      tone(500, 0.6, 'sawtooth', 0.14, -440);
      noise(0.4, 0.2);
    },
    bomb: () => {
      noise(0.5, 0.4, 4000);
      tone(1200, 0.7, 'sine', 0.15, -1100);
    },
    warn: () => [0, 0.35, 0.7, 1.05].forEach(w => tone(440, 0.22, 'square', 0.08, 180, w)),
    croak: () => tone(110, 0.3, 'sawtooth', 0.13, -50),
    lick: () => tone(200, 0.2, 'triangle', 0.16, 500),
    dash: () => tone(340, 0.22, 'sawtooth', 0.11, 560),
    hoot: () => {
      tone(330, 0.16, 'sine', 0.14, -40);
      tone(270, 0.28, 'sine', 0.14, -50, 0.2);
    },
  };

  const tickMusic = (G: PirilampoState) => {
    const ac = shared.getContext();
    if (!ac || ac.state !== 'running' || G.state !== 'play' || G.paused) return;
    const th = G.boss ? THEMES.boss : THEMES[G.level];
    const stepDur = th.dur * (G.boss && G.boss.hp < G.boss.max * 0.5 ? 0.92 : 1);
    if (mNext < ac.currentTime) mNext = ac.currentTime + 0.05;
    while (mNext < ac.currentTime + 0.15) {
      const bar = (mStep >> 4) & 3;
      const s = mStep & 15;
      const when = mNext - ac.currentTime;
      if (s % 2 === 0) {
        tone(midi(th.bass[bar][s >> 1] - 12), stepDur * 1.7, 'triangle', 0.11, 0, when, 'music');
      }
      const n = th.lead[bar][s];
      if (n) tone(midi(n), stepDur * 1.3, th.wave, G.boss ? 0.025 : 0.032, 0, when, 'music');
      if (s % 4 === 2) tone(6000, 0.02, 'square', 0.008, 0, when, 'music');
      mNext += stepDur;
      mStep++;
    }
  };

  return {
    tone,
    sfx,
    tickMusic,
    resetMusic: () => {
      mStep = 0;
      mNext = 0;
    },
  };
}
