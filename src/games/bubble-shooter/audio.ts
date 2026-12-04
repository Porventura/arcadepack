import type { SharedAudio } from '../../shared/types';
import type { BubbleState } from './types';

const POP_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

const GROOVE_BASS = [48, 48, 55, 52, 45, 45, 52, 48, 41, 41, 48, 45, 43, 43, 50, 47];
const GROOVE_LEAD = [72, 0, 76, 79, 0, 76, 72, 0, 74, 0, 79, 81, 0, 79, 76, 0];
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export interface BubbleAudio {
  sfx: {
    shoot: () => void;
    bounce: () => void;
    snap: () => void;
    pop: (comboIdx: number) => void;
    drop: (count: number) => void;
    bomb: () => void;
    swap: () => void;
    ceiling: () => void;
    clear: () => void;
    over: () => void;
    click: () => void;
  };
  tickMusic: (G: BubbleState) => void;
  resetMusic: () => void;
}

export function createBubbleAudio(shared: SharedAudio): BubbleAudio {
  let mStep = 0;
  let mNext = 0;

  const tone = (
    freq: number,
    dur: number,
    type: OscillatorType = 'sine',
    vol = 0.1,
    slide = 0,
    when = 0,
    bus: 'sfx' | 'music' = 'sfx',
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
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch {
      // Ignore WebAudio scheduling issues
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
      f.frequency.exponentialRampToValueAtTime(140, t + dur);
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

  return {
    sfx: {
      shoot: () => tone(360, 0.09, 'triangle', 0.12, 380),
      bounce: () => tone(520, 0.06, 'sine', 0.09, 140),
      snap: () => tone(240, 0.07, 'triangle', 0.1, -70),
      pop: (idx: number) => {
        const f = POP_SCALE[Math.min(POP_SCALE.length - 1, idx)];
        tone(f, 0.11, 'sine', 0.12, 180, idx * 0.032);
      },
      drop: (count: number) => {
        const n = Math.min(6, count);
        for (let i = 0; i < n; i++) {
          tone(660 + i * 95, 0.1, 'triangle', 0.09, 120, 0.06 + i * 0.045);
        }
      },
      bomb: () => {
        noise(0.4, 0.3, 2400);
        tone(120, 0.35, 'sawtooth', 0.16, -70);
      },
      swap: () => {
        tone(420, 0.06, 'triangle', 0.08, 180);
        tone(580, 0.06, 'triangle', 0.08, 120, 0.05);
      },
      ceiling: () => {
        tone(130, 0.22, 'sawtooth', 0.12, -50);
        noise(0.18, 0.14, 900);
      },
      clear: () => {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.18, 'triangle', 0.11, 0, i * 0.09));
      },
      over: () => {
        [440, 392, 349.23, 261.63].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.09, -20, i * 0.12));
      },
      click: () => tone(620, 0.04, 'triangle', 0.07, 80),
    },
    tickMusic: (G: BubbleState) => {
      const ac = shared.getContext();
      if (!ac || ac.state !== 'running' || G.screen !== 'play' || G.paused) return;
      const stepDur = 0.16;
      if (mNext < ac.currentTime) mNext = ac.currentTime + 0.05;
      while (mNext < ac.currentTime + 0.15) {
        const idx = mStep & 15;
        const when = mNext - ac.currentTime;
        if (idx % 2 === 0) {
          tone(midi(GROOVE_BASS[idx] - 12), stepDur * 1.5, 'triangle', 0.075, 0, when, 'music');
        }
        const lead = GROOVE_LEAD[idx];
        if (lead) {
          tone(midi(lead), stepDur * 1.15, 'sine', 0.045, 0, when, 'music');
        }
        mNext += stepDur;
        mStep++;
      }
    },
    resetMusic: () => {
      mStep = 0;
      mNext = 0;
    },
  };
}
