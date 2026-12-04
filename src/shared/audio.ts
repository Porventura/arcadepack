import type { SharedAudio, SharedStorage } from './types';

export function createAudio(storage: SharedStorage): SharedAudio {
  let ac: AudioContext | null = null;
  let master: GainNode | null = null;
  let musicGain: GainNode | null = null;
  let sfxGain: GainNode | null = null;
  let noiseBuf: AudioBuffer | null = null;

  let muted = storage.getMuted();
  let musicVol = storage.getMusicVolume();
  let sfxVol = storage.getSfxVolume();

  const listeners = new Set<() => void>();
  const notify = () => {
    for (const cb of listeners) cb();
  };

  const syncGains = () => {
    if (master) master.gain.value = muted ? 0 : 0.55;
    if (musicGain) musicGain.gain.value = musicVol;
    if (sfxGain) sfxGain.gain.value = sfxVol;
  };

  const init = (): AudioContext | null => {
    try {
      if (!ac) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        ac = new AudioCtx();
        master = ac.createGain();
        musicGain = ac.createGain();
        sfxGain = ac.createGain();
        musicGain.connect(master);
        sfxGain.connect(master);
        master.connect(ac.destination);
        syncGains();

        noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.5), ac.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') {
        ac.resume().catch(() => {});
      }
      return ac;
    } catch {
      ac = null;
      return null;
    }
  };

  return {
    init,
    getContext: () => ac,
    getMasterGain: () => master,
    getMusicGain: () => musicGain,
    getSfxGain: () => sfxGain,
    getNoiseBuffer: () => noiseBuf,
    isMuted: () => muted,
    setMuted: (m: boolean) => {
      muted = m;
      storage.setMuted(muted);
      syncGains();
      notify();
    },
    toggleMute: () => {
      muted = !muted;
      storage.setMuted(muted);
      syncGains();
      notify();
      return muted;
    },
    getMusicVolume: () => musicVol,
    setMusicVolume: (vol: number) => {
      musicVol = Math.min(1, Math.max(0, vol));
      storage.setMusicVolume(musicVol);
      syncGains();
      notify();
    },
    getSfxVolume: () => sfxVol,
    setSfxVolume: (vol: number) => {
      sfxVol = Math.min(1, Math.max(0, vol));
      storage.setSfxVolume(sfxVol);
      syncGains();
      notify();
    },
    subscribe: (cb: () => void) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
  };
}
