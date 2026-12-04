import type { GameContext, LocalizedText } from './types';

export interface GameShellHandle {
  stage: HTMLElement;
  destroy: () => void;
}

/**
 * Wraps any mounted game with a sleek, minimal top bar for returning to the Hub,
 * switching PT/EN live, toggling audio, and entering fullscreen.
 */
export function createGameShell(
  root: HTMLElement,
  title: LocalizedText,
  ctx: GameContext,
): GameShellHandle {
  const shell = document.createElement('div');
  shell.className = 'game-shell';

  const bar = document.createElement('header');
  bar.className = 'game-topbar';

  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'topbar-btn topbar-back';

  const titleEl = document.createElement('div');
  titleEl.className = 'topbar-title';

  const right = document.createElement('div');
  right.className = 'topbar-actions';

  const langBtn = document.createElement('button');
  langBtn.type = 'button';
  langBtn.className = 'topbar-btn';

  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'topbar-btn';

  const fsBtn = document.createElement('button');
  fsBtn.type = 'button';
  fsBtn.className = 'topbar-btn';

  right.append(langBtn, muteBtn, fsBtn);
  bar.append(backBtn, titleEl, right);

  const stage = document.createElement('main');
  stage.className = 'game-stage';

  shell.append(bar, stage);
  root.replaceChildren(shell);

  const renderLabels = () => {
    const lang = ctx.i18n.getLang();
    backBtn.innerHTML = `<span aria-hidden="true">←</span><span>${lang === 'pt' ? 'Jogos' : 'Games'}</span>`;
    titleEl.textContent = ctx.i18n.t(title);
    langBtn.textContent = lang === 'pt' ? 'PT / EN' : 'EN / PT';
    langBtn.title = lang === 'pt' ? 'Mudar para Inglês' : 'Switch to Portuguese';
    const muted = ctx.audio.isMuted();
    muteBtn.textContent = muted ? '🔇' : '🔊';
    muteBtn.title = muted
      ? lang === 'pt' ? 'Ativar som' : 'Unmute'
      : lang === 'pt' ? 'Silenciar' : 'Mute';
    fsBtn.textContent = '⛶';
    fsBtn.title = lang === 'pt' ? 'Ecrã inteiro' : 'Fullscreen';
  };

  renderLabels();
  const unsubLang = ctx.i18n.subscribe(renderLabels);
  const unsubAudio = ctx.audio.subscribe(renderLabels);

  const onBack = () => ctx.exitToHub();
  const onLang = () => {
    ctx.i18n.toggleLang();
    langBtn.blur();
  };
  const onMute = () => {
    ctx.audio.init();
    ctx.audio.toggleMute();
    muteBtn.blur();
  };
  const onFs = () => {
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else {
        shell.requestFullscreen().catch(() => {});
      }
    } catch {
      // Ignore fullscreen restrictions
    }
    fsBtn.blur();
  };

  backBtn.addEventListener('click', onBack);
  langBtn.addEventListener('click', onLang);
  muteBtn.addEventListener('click', onMute);
  fsBtn.addEventListener('click', onFs);

  return {
    stage,
    destroy: () => {
      unsubLang();
      unsubAudio();
      backBtn.removeEventListener('click', onBack);
      langBtn.removeEventListener('click', onLang);
      muteBtn.removeEventListener('click', onMute);
      fsBtn.removeEventListener('click', onFs);
    },
  };
}
