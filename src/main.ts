import './hub/hub.css';
import { createAudio } from './shared/audio';
import { createI18n } from './shared/i18n';
import { createGameShell } from './shared/overlay';
import { createStorage } from './shared/storage';
import type { GameContext, GameDefinition } from './shared/types';
import { mountHub } from './hub/HubView';
import { GAMES } from './hub/registry';

const app = document.getElementById('app');
if (!app) throw new Error('Missing #app root element');

const storage = createStorage();
const i18n = createI18n(storage);
const audio = createAudio(storage);

let cleanupActive: (() => void) | null = null;

function unmountCurrent(): void {
  if (cleanupActive) {
    cleanupActive();
    cleanupActive = null;
  }
}

const ctx: GameContext = {
  i18n,
  storage,
  audio,
  exitToHub: () => {
    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    showHub();
  },
};

function showHub(): void {
  unmountCurrent();
  document.title = 'Jogos Arcade';
  cleanupActive = mountHub(app!, ctx, launchGame);
}

async function launchGame(game: GameDefinition): Promise<void> {
  if (!game.load) return;
  unmountCurrent();

  const shell = createGameShell(app!, game.title, ctx);
  shell.stage.innerHTML = `<div class="loading-state">${i18n.pick('A carregar…', 'Loading…')}</div>`;
  document.title = `${i18n.t(game.title)} — Jogos Arcade`;

  if (window.location.hash !== `#${game.id}`) {
    history.replaceState(null, '', `#${game.id}`);
  }

  let cancelled = false;
  let unmountGame: (() => void) | null = null;

  cleanupActive = () => {
    cancelled = true;
    if (unmountGame) unmountGame();
    shell.destroy();
  };

  try {
    const mod = await game.load();
    if (cancelled) return;
    shell.stage.innerHTML = '';
    unmountGame = mod.mount(shell.stage, ctx);
  } catch (err) {
    if (cancelled) return;
    console.error('Failed to load game:', err);
    shell.stage.innerHTML = `<div class="loading-state">${i18n.pick('Erro ao carregar o jogo.', 'Failed to load game.')}</div>`;
  }
}

// Support direct deep-links like #pirilampo (handy when sharing a single game!)
const initialHash = window.location.hash.replace(/^#/, '');
const initialGame = GAMES.find(g => g.id === initialHash && g.status === 'playable');
if (initialGame) {
  void launchGame(initialGame);
} else {
  showHub();
}
