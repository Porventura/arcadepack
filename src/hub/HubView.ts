import type { GameCategory, GameContext, GameDefinition } from '../shared/types';
import { GAMES } from './registry';

type Filter = 'all' | GameCategory;

const CATEGORY_LABELS: Record<Filter, { pt: string; en: string }> = {
  all: { pt: 'Todos', en: 'All' },
  arcade: { pt: 'Arcade', en: 'Arcade' },
  puzzle: { pt: 'Puzzle', en: 'Puzzle' },
  cards: { pt: 'Cartas', en: 'Cards' },
};

export function mountHub(
  root: HTMLElement,
  ctx: GameContext,
  onLaunch: (game: GameDefinition) => void,
): () => void {
  let activeFilter: Filter = 'all';
  let audioPanelOpen = false;

  const render = () => {
    const { i18n, storage, audio } = ctx;
    const lang = i18n.getLang();
    const muted = audio.isMuted();
    const playableCount = GAMES.filter(g => g.status === 'playable').length;
    const filtered = activeFilter === 'all' ? GAMES : GAMES.filter(g => g.category === activeFilter);

    root.innerHTML = `
      <div class="hub-page">
        <header class="hub-header">
          <div class="hub-brand">
            <img class="hub-logo" src="./icon.svg" alt="" width="44" height="44" />
            <div>
              <h1 class="hub-title">Jogos Arcade</h1>
              <p class="hub-tagline">${i18n.pick(
                'Coleção de jogos de bolso · Joga no browser',
                'Pocket game collection · Play right in the browser',
              )}</p>
            </div>
          </div>

          <div class="hub-controls">
            <div class="lang-switch" role="group" aria-label="${i18n.pick('Idioma', 'Language')}">
              <button type="button" class="lang-opt ${lang === 'pt' ? 'active' : ''}" data-lang="pt">PT</button>
              <button type="button" class="lang-opt ${lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
            </div>

            <div class="audio-wrap">
              <button type="button" class="icon-btn" id="hub-audio-toggle" aria-expanded="${audioPanelOpen}" title="${i18n.pick('Som e volume', 'Sound & volume')}">
                <span>${muted ? '🔇' : '🔊'}</span>
                <span class="btn-label">${i18n.pick('Som', 'Sound')}</span>
              </button>
              ${audioPanelOpen ? `
                <div class="audio-popover" id="hub-audio-popover">
                  <div class="audio-row">
                    <span>${i18n.pick('Silenciar tudo', 'Mute all')}</span>
                    <button type="button" class="pill-mini ${muted ? 'on' : ''}" id="hub-mute-btn">
                      ${muted ? i18n.pick('Sem som', 'Muted') : i18n.pick('Ligado', 'On')}
                    </button>
                  </div>
                  <label class="audio-slider-row">
                    <span>${i18n.pick('Música', 'Music')}</span>
                    <input type="range" id="hub-music-vol" min="0" max="100" value="${Math.round(audio.getMusicVolume() * 100)}" />
                  </label>
                  <label class="audio-slider-row">
                    <span>${i18n.pick('Efeitos', 'SFX')}</span>
                    <input type="range" id="hub-sfx-vol" min="0" max="100" value="${Math.round(audio.getSfxVolume() * 100)}" />
                  </label>
                </div>
              ` : ''}
            </div>
          </div>
        </header>

        <section class="hub-toolbar">
          <div class="filter-pills" role="tablist">
            ${(['all', 'arcade', 'puzzle', 'cards'] as Filter[])
              .map(
                f => `
                <button type="button" class="filter-pill ${activeFilter === f ? 'active' : ''}" data-filter="${f}">
                  ${i18n.t(CATEGORY_LABELS[f])}
                </button>`,
              )
              .join('')}
          </div>
          <div class="hub-stats">
            ${i18n.pick(
              `${playableCount} de ${GAMES.length} jogos disponíveis`,
              `${playableCount} of ${GAMES.length} games playable`,
            )}
          </div>
        </section>

        <main class="games-grid">
          ${filtered
            .map(game => {
              const playable = game.status === 'playable';
              const hi = storage.getHighScore(game.id);
              return `
                <article class="game-card ${playable ? 'playable' : 'soon'}" style="--accent: ${game.accent}">
                  <div class="game-thumb">
                    ${game.thumbnailSvg}
                    ${game.badge ? `<span class="game-badge">${i18n.t(game.badge)}</span>` : ''}
                    <span class="game-cat">${i18n.t(CATEGORY_LABELS[game.category])}</span>
                  </div>
                  <div class="game-body">
                    <div class="game-head">
                      <div>
                        <h2 class="game-title">${i18n.t(game.title)}</h2>
                        <div class="game-sub">${i18n.t(game.subtitle)}</div>
                      </div>
                      ${playable && hi > 0 ? `
                        <div class="game-hi">
                          <span class="hi-label">${i18n.pick('RECORDE', 'BEST')}</span>
                          <span class="hi-val">${hi.toLocaleString(lang === 'pt' ? 'pt-PT' : 'en-US')}</span>
                        </div>
                      ` : ''}
                    </div>
                    <p class="game-desc">${i18n.t(game.description)}</p>
                    <div class="game-footer">
                      <span class="game-controls">${i18n.t(game.controlsHint)}</span>
                      ${playable
                        ? `<button type="button" class="play-btn" data-play="${game.id}">${i18n.pick('Jogar ▶', 'Play ▶')}</button>`
                        : `<span class="soon-pill">${i18n.pick('Em construção', 'In progress')}</span>`
                      }
                    </div>
                  </div>
                </article>
              `;
            })
            .join('')}
        </main>

        <footer class="hub-footer">
          <span>${i18n.pick(
            'Jogos Arcade · Novos jogos adicionados um a um',
            'Jogos Arcade · New games added one by one',
          )}</span>
        </footer>
      </div>
    `;

    // Wire language buttons
    root.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.lang === 'en' ? 'en' : 'pt';
        i18n.setLang(next);
      });
    });

    // Wire filter buttons
    root.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = (btn.dataset.filter as Filter) || 'all';
        render();
      });
    });

    // Wire audio popover
    const audioBtn = root.querySelector<HTMLButtonElement>('#hub-audio-toggle');
    audioBtn?.addEventListener('click', e => {
      e.stopPropagation();
      audio.init();
      audioPanelOpen = !audioPanelOpen;
      render();
    });

    const muteBtn = root.querySelector<HTMLButtonElement>('#hub-mute-btn');
    muteBtn?.addEventListener('click', () => {
      audio.init();
      audio.toggleMute();
    });

    const musicSlider = root.querySelector<HTMLInputElement>('#hub-music-vol');
    musicSlider?.addEventListener('input', () => {
      audio.init();
      audio.setMusicVolume(Number(musicSlider.value) / 100);
    });

    const sfxSlider = root.querySelector<HTMLInputElement>('#hub-sfx-vol');
    sfxSlider?.addEventListener('input', () => {
      audio.init();
      audio.setSfxVolume(Number(sfxSlider.value) / 100);
    });

    // Wire play buttons
    root.querySelectorAll<HTMLButtonElement>('[data-play]').forEach(btn => {
      btn.addEventListener('click', () => {
        audio.init();
        const game = GAMES.find(g => g.id === btn.dataset.play);
        if (game && game.status === 'playable') onLaunch(game);
      });
    });
  };

  // Update audio controls in place: a full render would destroy a slider mid-drag
  const syncAudio = () => {
    const { i18n, audio } = ctx;
    const muted = audio.isMuted();
    const icon = root.querySelector<HTMLElement>('#hub-audio-toggle span');
    if (icon) icon.textContent = muted ? '🔇' : '🔊';
    const muteBtn = root.querySelector<HTMLButtonElement>('#hub-mute-btn');
    if (muteBtn) {
      muteBtn.classList.toggle('on', muted);
      muteBtn.textContent = muted ? i18n.pick('Sem som', 'Muted') : i18n.pick('Ligado', 'On');
    }
  };

  const onDocClick = (e: MouseEvent) => {
    if (!audioPanelOpen) return;
    const target = e.target as HTMLElement | null;
    if (target && !target.closest('.audio-wrap')) {
      audioPanelOpen = false;
      render();
    }
  };

  document.addEventListener('click', onDocClick);
  const unsubLang = ctx.i18n.subscribe(render);
  const unsubAudio = ctx.audio.subscribe(syncAudio);

  render();

  return () => {
    document.removeEventListener('click', onDocClick);
    unsubLang();
    unsubAudio();
  };
}
