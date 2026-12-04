import type { SharedAudio } from '../../shared/types';

export interface SuecaAudio {
  cardPlay: () => void;
  cardDeal: () => void;
  trickWinUs: () => void;
  trickWinThem: () => void;
  handWin: () => void;
  handLose: () => void;
  click: () => void;
}

export function createSuecaAudio(shared: SharedAudio): SuecaAudio {
  const tone = (
    freq: number,
    dur: number,
    type: OscillatorType = 'triangle',
    vol = 0.09,
    slide = 0,
    when = 0,
  ) => {
    const ac = shared.getContext();
    const out = shared.getSfxGain();
    if (!ac || !out) return;
    try {
      const t = ac.currentTime + when;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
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

  const snapNoise = (dur = 0.055, vol = 0.14) => {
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
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1600, t);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(out);
      s.start(t);
      s.stop(t + dur);
    } catch {
      // Ignore WebAudio exceptions
    }
  };

  return {
    cardPlay: () => {
      snapNoise(0.06, 0.15);
      tone(290, 0.055, 'triangle', 0.06, 120);
    },
    cardDeal: () => {
      for (let i = 0; i < 4; i++) {
        tone(340 + i * 55, 0.045, 'triangle', 0.05, 80, i * 0.05);
      }
    },
    trickWinUs: () => {
      tone(523.25, 0.1, 'triangle', 0.09, 0, 0);
      tone(659.25, 0.14, 'triangle', 0.1, 0, 0.08);
    },
    trickWinThem: () => {
      tone(330, 0.1, 'triangle', 0.07, -30, 0);
      tone(277, 0.14, 'triangle', 0.07, -20, 0.08);
    },
    handWin: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.18, 'triangle', 0.11, 0, i * 0.09));
    },
    handLose: () => {
      [392, 349.23, 311.13, 261.63].forEach((f, i) => tone(f, 0.2, 'sawtooth', 0.065, -15, i * 0.11));
    },
    click: () => tone(560, 0.04, 'triangle', 0.07, 90),
  };
}
