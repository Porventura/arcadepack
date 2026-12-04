import './sueca.css';
import type { GameContext } from '../../shared/types';
import { chooseAiCard } from './ai';
import { createSuecaAudio } from './audio';
import {
  dealHand,
  getLegalCards,
  getTrickWinner,
  nextSeat,
  scoreHand,
  SEAT_NAMES,
  SUIT_COLOR,
  SUIT_NAME,
  SUIT_SYMBOL,
  teamOf,
  trickPoints,
} from './rules';
import type { Card, Seat, SuecaState } from './types';

function renderCardHtml(
  card: Card,
  trumpSuit: SuecaState['trumpSuit'],
  opts: { small?: boolean; showPoints?: boolean; hintLabel?: string | null } = {},
): string {
  const color = SUIT_COLOR[card.suit];
  const sym = SUIT_SYMBOL[card.suit];
  const isTrump = card.suit === trumpSuit;
  return `
    <div class="playing-card ${color} ${isTrump ? 'is-trump' : ''} ${opts.small ? 'small' : ''}">
      ${opts.hintLabel ? `<span class="card-hint-tag">★ ${opts.hintLabel}</span>` : ''}
      <span class="card-corner tl">
        <span class="card-rank">${card.rank}</span>
        <span class="card-mini-suit">${sym}</span>
      </span>
      ${opts.showPoints && card.points > 0 ? `<span class="card-pts-badge">+${card.points}</span>` : ''}
      <span class="card-center-suit">${sym}</span>
      ${isTrump ? `<span class="card-trump-star" title="Trunfo">★</span>` : ''}
      <span class="card-corner br">
        <span class="card-rank">${card.rank}</span>
        <span class="card-mini-suit">${sym}</span>
      </span>
    </div>
  `;
}

function renderPips(score: number): string {
  return Array.from({ length: 4 }, (_, i) => `<span class="sueca-pip ${i < score ? 'filled' : ''}"></span>`).join('');
}

function renderAiFan(count: number, vertical = false): string {
  const visible = Math.min(count, 10);
  return `<div class="ai-fan ${vertical ? 'vertical' : ''}">${Array.from(
    { length: visible },
    () => '<span class="card-back-mini"></span>',
  ).join('')}</div>`;
}

export function mount(container: HTMLElement, gameCtx: GameContext): () => void {
  const { audio: sharedAudio, i18n, storage } = gameCtx;
  const audio = createSuecaAudio(sharedAudio);

  const root = document.createElement('div');
  root.className = 'sueca-root';
  container.appendChild(root);

  const timers = new Set<number>();
  let destroyed = false;

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (!destroyed) fn();
    }, ms);
    timers.add(id);
  };

  const clearTimers = () => {
    for (const id of timers) window.clearTimeout(id);
    timers.clear();
  };

  const initialDeal = dealHand(3);
  const S: SuecaState = {
    phase: 'title',
    dealer: 3,
    turn: initialDeal.firstLeader,
    trumpSuit: initialDeal.trumpSuit,
    trumpCard: initialDeal.trumpCard,
    hands: initialDeal.hands,
    trick: [],
    trickWinner: null,
    playedCards: [],
    lastTrick: null,
    handPoints: { us: 0, them: 0 },
    tricksWon: { us: 0, them: 0 },
    gameScore: { us: 0, them: 0 },
    handNumber: 1,
    handSummary: null,
    matchWinner: null,
    matchesWon: storage.getHighScore('sueca'),
    fastMode: false,
    showHints: true,
    showRules: false,
    showLastTrick: false,
    statusBanner: null,
  };

  function startNewHand(nextDealer: Seat, resetMatch = false): void {
    clearTimers();
    if (resetMatch) {
      S.gameScore = { us: 0, them: 0 };
      S.handNumber = 1;
      S.matchWinner = null;
    } else {
      S.handNumber++;
    }
    S.dealer = nextDealer;
    const dealt = dealHand(S.dealer);
    S.hands = dealt.hands;
    S.trumpCard = dealt.trumpCard;
    S.trumpSuit = dealt.trumpSuit;
    S.turn = dealt.firstLeader;
    S.trick = [];
    S.trickWinner = null;
    S.playedCards = [];
    S.lastTrick = null;
    S.handPoints = { us: 0, them: 0 };
    S.tricksWon = { us: 0, them: 0 };
    S.handSummary = null;
    S.showLastTrick = false;
    S.phase = 'playing';
    S.statusBanner = {
      pt: `Trunfo: ${SUIT_SYMBOL[S.trumpSuit]} ${SUIT_NAME[S.trumpSuit].pt} (${S.trumpCard.rank})`,
      en: `Trump: ${SUIT_SYMBOL[S.trumpSuit]} ${SUIT_NAME[S.trumpSuit].en} (${S.trumpCard.rank})`,
    };
    audio.cardDeal();
    render();
    schedule(() => {
      S.statusBanner = null;
      render();
      maybeAdvanceAi();
    }, S.fastMode ? 650 : 1150);
  }

  function playCard(seat: Seat, cardId: string): void {
    if (S.phase !== 'playing' || S.turn !== seat) return;
    const hand = S.hands[seat];
    const legal = getLegalCards(hand, S.trick);
    const chosen = legal.find(c => c.id === cardId);
    if (!chosen) return;

    S.hands[seat] = hand.filter(c => c.id !== chosen.id);
    S.trick.push({ seat, card: chosen });
    audio.cardPlay();

    if (S.trick.length < 4) {
      S.turn = nextSeat(seat);
      render();
      maybeAdvanceAi();
      return;
    }

    // Complete trick!
    const winnerPlay = getTrickWinner(S.trick, S.trumpSuit);
    const pts = trickPoints(S.trick);
    const winTeam = teamOf(winnerPlay.seat);
    S.trickWinner = winnerPlay.seat;
    S.phase = 'trick-pause';
    S.statusBanner = {
      pt: `${SEAT_NAMES[winnerPlay.seat].pt} ganha a vaza${pts > 0 ? ` (+${pts})` : ''}!`,
      en: `${SEAT_NAMES[winnerPlay.seat].en} wins trick${pts > 0 ? ` (+${pts})` : ''}!`,
    };
    if (winTeam === 'us') audio.trickWinUs();
    else audio.trickWinThem();
    render();

    schedule(() => {
      S.handPoints[winTeam] += pts;
      S.tricksWon[winTeam] += 1;
      S.lastTrick = { plays: [...S.trick], winner: winnerPlay.seat, points: pts };
      S.playedCards.push(...S.trick.map(t => t.card));
      S.trick = [];
      S.trickWinner = null;
      S.statusBanner = null;

      // Check if all 10 tricks are finished
      if (S.hands[0].length === 0) {
        finishHand();
      } else {
        S.turn = winnerPlay.seat;
        S.phase = 'playing';
        render();
        maybeAdvanceAi();
      }
    }, S.fastMode ? 750 : 1250);
  }

  function finishHand(): void {
    const summary = scoreHand(S.handPoints.us, S.handPoints.them, S.tricksWon.us, S.tricksWon.them);
    S.handSummary = summary;
    if (summary.outcome === 'us') {
      S.gameScore.us = Math.min(4, S.gameScore.us + summary.gamePointsAwarded);
      audio.handWin();
    } else if (summary.outcome === 'them') {
      S.gameScore.them = Math.min(4, S.gameScore.them + summary.gamePointsAwarded);
      audio.handLose();
    }

    if (S.gameScore.us >= 4 || S.gameScore.them >= 4) {
      S.matchWinner = S.gameScore.us >= 4 ? 'us' : 'them';
      S.phase = 'match-end';
      if (S.matchWinner === 'us') {
        S.matchesWon++;
        storage.setHighScore('sueca', S.matchesWon);
        storage.recordScore('sueca', S.matchesWon, `${S.gameScore.us}-${S.gameScore.them}`);
      }
    } else {
      S.phase = 'hand-end';
    }
    render();
  }

  function maybeAdvanceAi(): void {
    if (S.phase !== 'playing' || S.turn === 0) return;
    const seat = S.turn;
    const delay = S.fastMode ? 280 : 620;
    schedule(() => {
      if (S.phase !== 'playing' || S.turn !== seat) return;
      const aiCard = chooseAiCard(seat, S.hands[seat], S.trick, S.trumpSuit, S.playedCards);
      playCard(seat, aiCard.id);
    }, delay);
  }

  function render(): void {
    const isYourTurn = S.phase === 'playing' && S.turn === 0;
    const legalIds = new Set(isYourTurn ? getLegalCards(S.hands[0], S.trick).map(c => c.id) : []);
    const hintedId =
      isYourTurn && S.showHints && S.hands[0].length > 1
        ? chooseAiCard(0, S.hands[0], S.trick, S.trumpSuit, S.playedCards).id
        : null;

    const trumpColor = SUIT_COLOR[S.trumpSuit];
    const trumpSym = SUIT_SYMBOL[S.trumpSuit];
    const trumpName = i18n.t(SUIT_NAME[S.trumpSuit]);

    const seatTag = (seat: Seat) => `
      <div class="seat-tag ${S.phase === 'playing' && S.turn === seat ? 'active-turn' : ''}">
        <span>${i18n.t(SEAT_NAMES[seat])}</span>
        <span class="seat-count">${S.hands[seat].length}</span>
      </div>
    `;

    root.innerHTML = `
      <div class="sueca-hud">
        <div class="sueca-scores">
          <div class="sueca-team-pill us">
            <span class="sueca-team-label">${i18n.pick('NÓS', 'US')}</span>
            <div class="sueca-pips" title="${i18n.pick('Pontos do jogo (0–4)', 'Game points (0–4)')}">${renderPips(S.gameScore.us)}</div>
            <span class="sueca-hand-pts">${S.handPoints.us} pts</span>
          </div>
          <div class="sueca-team-pill them">
            <span class="sueca-team-label">${i18n.pick('ELES', 'THEM')}</span>
            <div class="sueca-pips" title="${i18n.pick('Pontos do jogo (0–4)', 'Game points (0–4)')}">${renderPips(S.gameScore.them)}</div>
            <span class="sueca-hand-pts">${S.handPoints.them} pts</span>
          </div>
          <div class="sueca-trump-pill">
            <span>${i18n.pick('Trunfo', 'Trump')}:</span>
            <span class="sueca-trump-suit ${trumpColor}">${S.trumpCard.rank}${trumpSym}</span>
            <span>${trumpName}</span>
          </div>
        </div>

        <div class="sueca-tools">
          <button type="button" class="sueca-tool-btn" id="sueca-last-btn" ${S.lastTrick ? '' : 'disabled'}>
            ${i18n.pick('Última Vaza', 'Last Trick')}
          </button>
          <button type="button" class="sueca-tool-btn ${S.showHints ? 'active' : ''}" id="sueca-hints-btn">
            ${i18n.pick('Dicas', 'Hints')}
          </button>
          <button type="button" class="sueca-tool-btn ${S.fastMode ? 'active' : ''}" id="sueca-speed-btn">
            ${S.fastMode ? i18n.pick('⚡ Rápido', '⚡ Fast') : i18n.pick('Normal', 'Normal')}
          </button>
          <button type="button" class="sueca-tool-btn" id="sueca-rules-btn">
            ${i18n.pick('Regras', 'Rules')}
          </button>
          <button type="button" class="sueca-tool-btn" id="sueca-restart-btn">
            ${i18n.pick('Novo Jogo', 'New Match')}
          </button>
        </div>
      </div>

      <div class="sueca-table">
        <div class="sueca-seat sueca-seat-north">
          ${seatTag(2)}
          ${renderAiFan(S.hands[2].length, false)}
        </div>

        <div class="sueca-seat sueca-seat-west">
          ${seatTag(3)}
          ${renderAiFan(S.hands[3].length, true)}
        </div>

        <div class="sueca-center">
          <div class="trick-arena">
            ${S.trick
              .map(
                play => `
              <div class="trick-slot seat-${play.seat} ${S.trickWinner === play.seat ? 'winning' : ''}">
                ${renderCardHtml(play.card, S.trumpSuit, { small: true, showPoints: S.showHints })}
              </div>
            `,
              )
              .join('')}
          </div>
          ${S.statusBanner ? `<div class="table-banner">${i18n.t(S.statusBanner)}</div>` : ''}
        </div>

        <div class="sueca-seat sueca-seat-east">
          ${seatTag(1)}
          ${renderAiFan(S.hands[1].length, true)}
        </div>

        <div class="sueca-seat sueca-seat-south">
          <div class="seat-tag ${isYourTurn ? 'active-turn' : ''}">
            <span>${i18n.t(SEAT_NAMES[0])}</span>
            ${
              isYourTurn
                ? `<span style="color:#ffd84a">· ${i18n.pick('A tua vez!', 'Your turn!')}</span>`
                : ''
            }
            <span class="seat-count">${S.hands[0].length}</span>
          </div>
          <div class="player-hand">
            ${S.hands[0]
              .map(card => {
                const playable = isYourTurn && legalIds.has(card.id);
                const dimmed = isYourTurn && !playable;
                const hinted = card.id === hintedId;
                return `
                  <button
                    type="button"
                    class="hand-card-btn ${playable ? 'playable' : ''} ${dimmed ? 'dimmed' : ''} ${hinted ? 'hinted' : ''}"
                    data-card="${card.id}"
                    ${playable ? '' : 'disabled'}
                    aria-label="${card.rank} ${i18n.t(SUIT_NAME[card.suit])}"
                  >
                    ${renderCardHtml(card, S.trumpSuit, {
                      showPoints: S.showHints,
                      hintLabel: hinted ? i18n.pick('Dica', 'Tip') : null,
                    })}
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>

      ${renderOverlays()}
    `;

    bindEvents();
  }

  function renderOverlays(): string {
    if (S.phase === 'title') {
      return `
        <div class="sueca-modal-backdrop">
          <div class="sueca-modal">
            <h2>♠ SUECA ♥</h2>
            <p class="modal-sub">${i18n.pick(
              'O clássico português de 4 jogadores (2 vs 2) com IA',
              'The classic Portuguese 4-player (2 vs 2) trick-taking card game',
            )}</p>
            <div class="sueca-rules-grid">
              <div><strong>${i18n.pick('Baralho de 40 cartas:', '40-card deck:')}</strong> ${i18n.pick('Sem 8, 9 nem 10.', 'No 8, 9, or 10.')}</div>
              <div><strong>${i18n.pick('Ordem e Pontos:', 'Rank & Points:')}</strong> Ás (11) &gt; 7 (10) &gt; K (4) &gt; J (3) &gt; Q (2) &gt; 6–2 (0)</div>
              <div><strong>${i18n.pick('Assistir ao naipe:', 'Follow suit:')}</strong> ${i18n.pick('É obrigatório jogar do naipe pedido se tiveres.', 'You must follow the led suit if you hold it.')}</div>
              <div><strong>${i18n.pick('Pontuação (120 pts):', 'Scoring (120 pts):')}</strong> 61–90 = 1 pt · 91–119 = 2 pts (<em>Capote</em>) · 120 = 4 pts (<em>Bandeira</em>)</div>
              <div><strong>${i18n.pick('Vitória:', 'Victory:')}</strong> ${i18n.pick('Primeira equipa a chegar aos 4 pontos ganha o jogo!', 'First team to 4 game points wins the match!')}</div>
            </div>
            ${
              S.matchesWon > 0
                ? `<p style="margin:0 0 14px;color:#ffd84a;font-weight:700">${i18n.pick(
                    `🏆 Vitórias totais: ${S.matchesWon}`,
                    `🏆 Total matches won: ${S.matchesWon}`,
                  )}</p>`
                : ''
            }
            <button type="button" class="sueca-cta" id="sueca-start-btn">
              ${i18n.pick('Dar Cartas ▶', 'Deal Cards ▶')}
            </button>
          </div>
        </div>
      `;
    }

    if (S.showRules) {
      return `
        <div class="sueca-modal-backdrop">
          <div class="sueca-modal">
            <h2>${i18n.pick('Regras da Sueca', 'Sueca Rules')}</h2>
            <p class="modal-sub">${i18n.pick('Resumo rápido', 'Quick reference')}</p>
            <div class="sueca-rules-grid">
              <div><strong>${i18n.pick('Equipas:', 'Teams:')}</strong> ${i18n.pick('Tu (Sul) + Parceiro (Norte) contra Oeste + Este.', 'You (South) + Partner (North) vs West + East.')}</div>
              <div><strong>${i18n.pick('Hierarquia:', 'Card strength:')}</strong> A (11) &gt; 7 (10) &gt; K (4) &gt; J (3) &gt; Q (2) &gt; 6 &gt; 5 &gt; 4 &gt; 3 &gt; 2</div>
              <div><strong>${i18n.pick('Trunfo:', 'Trump suit:')}</strong> ${i18n.pick('Corta qualquer outro naipe quando não tens o naipe pedido.', 'Beats any other suit when you are void in the led suit.')}</div>
              <div><strong>${i18n.pick('Mão (120 pontos):', 'Hand (120 points):')}</strong> 60–60 = Empate · 61+ = 1 risco · 91+ = 2 riscos (Capote) · 120 = 4 riscos (Bandeira).</div>
            </div>
            <button type="button" class="sueca-cta" id="sueca-close-modal">${i18n.pick('Fechar', 'Close')}</button>
          </div>
        </div>
      `;
    }

    if (S.showLastTrick && S.lastTrick) {
      const lt = S.lastTrick;
      return `
        <div class="sueca-modal-backdrop">
          <div class="sueca-modal">
            <h2>${i18n.pick('Última Vaza', 'Last Trick')}</h2>
            <p class="modal-sub">${i18n.pick(
              `Ganha por ${SEAT_NAMES[lt.winner].pt} (+${lt.points} pts)`,
              `Won by ${SEAT_NAMES[lt.winner].en} (+${lt.points} pts)`,
            )}</p>
            <div class="last-trick-row">
              ${lt.plays
                .map(
                  p => `
                <div class="last-trick-item ${p.seat === lt.winner ? 'winner' : ''}">
                  ${renderCardHtml(p.card, S.trumpSuit, { small: true, showPoints: true })}
                  <span>${i18n.t(SEAT_NAMES[p.seat])}</span>
                </div>
              `,
                )
                .join('')}
            </div>
            <button type="button" class="sueca-cta" id="sueca-close-modal">${i18n.pick('Fechar', 'Close')}</button>
          </div>
        </div>
      `;
    }

    if ((S.phase === 'hand-end' || S.phase === 'match-end') && S.handSummary) {
      const hs = S.handSummary;
      const isMatchEnd = S.phase === 'match-end';
      const title = isMatchEnd
        ? S.matchWinner === 'us'
          ? i18n.pick('VITÓRIA NO JOGO! 🏆', 'MATCH VICTORY! 🏆')
          : i18n.pick('DERROTA NO JOGO', 'MATCH LOST')
        : hs.outcome === 'us'
          ? i18n.pick('Ganhámos a Mão!', 'We Won the Hand!')
          : hs.outcome === 'them'
            ? i18n.pick('Eles Ganharam a Mão', 'They Won the Hand')
            : i18n.pick('Empate 60–60!', '60–60 Draw!');

      const badge =
        hs.label === 'bandeira'
          ? i18n.pick('🚩 BANDEIRA! (+4 pontos)', '🚩 CLEAN SWEEP! (+4 pts)')
          : hs.label === 'capote'
            ? i18n.pick('🔥 CAPOTE! (+2 pontos)', '🔥 CAPOTE! (+2 pts)')
            : hs.label === 'normal'
              ? i18n.pick('+1 ponto no jogo', '+1 game point')
              : i18n.pick('Sem pontos atribuídos', 'No game points awarded');

      return `
        <div class="sueca-modal-backdrop">
          <div class="sueca-modal">
            <h2>${title}</h2>
            <div class="badge-special">${badge}</div>
            <div class="sueca-summary-scores">
              <div class="summary-box us">
                <div style="color:#6ef5b8;font-weight:700">${i18n.pick('NÓS', 'US')}</div>
                <div class="big-num">${hs.usPoints}</div>
                <div style="font-size:0.84rem;color:#b6aed4">${i18n.pick('Jogo', 'Match')}: ${S.gameScore.us}/4</div>
              </div>
              <div class="summary-box them">
                <div style="color:#ff8fa3;font-weight:700">${i18n.pick('ELES', 'THEM')}</div>
                <div class="big-num">${hs.themPoints}</div>
                <div style="font-size:0.84rem;color:#b6aed4">${i18n.pick('Jogo', 'Match')}: ${S.gameScore.them}/4</div>
              </div>
            </div>
            <button type="button" class="sueca-cta" id="${isMatchEnd ? 'sueca-newmatch-btn' : 'sueca-nexthand-btn'}">
              ${
                isMatchEnd
                  ? i18n.pick('Jogar Outro Jogo ▶', 'Play New Match ▶')
                  : i18n.pick('Próxima Mão ▶', 'Next Hand ▶')
              }
            </button>
          </div>
        </div>
      `;
    }

    return '';
  }

  function bindEvents(): void {
    root.querySelector<HTMLButtonElement>('#sueca-start-btn')?.addEventListener('click', () => {
      sharedAudio.init();
      audio.click();
      startNewHand(3, true);
    });

    root.querySelector<HTMLButtonElement>('#sueca-nexthand-btn')?.addEventListener('click', () => {
      sharedAudio.init();
      audio.click();
      startNewHand(nextSeat(S.dealer), false);
    });

    root.querySelector<HTMLButtonElement>('#sueca-newmatch-btn')?.addEventListener('click', () => {
      sharedAudio.init();
      audio.click();
      startNewHand(nextSeat(S.dealer), true);
    });

    root.querySelector<HTMLButtonElement>('#sueca-close-modal')?.addEventListener('click', () => {
      audio.click();
      S.showRules = false;
      S.showLastTrick = false;
      render();
    });

    root.querySelector<HTMLButtonElement>('#sueca-last-btn')?.addEventListener('click', () => {
      if (!S.lastTrick) return;
      audio.click();
      S.showRules = false;
      S.showLastTrick = !S.showLastTrick;
      render();
    });

    root.querySelector<HTMLButtonElement>('#sueca-hints-btn')?.addEventListener('click', () => {
      audio.click();
      S.showHints = !S.showHints;
      render();
    });

    root.querySelector<HTMLButtonElement>('#sueca-speed-btn')?.addEventListener('click', () => {
      audio.click();
      S.fastMode = !S.fastMode;
      render();
    });

    root.querySelector<HTMLButtonElement>('#sueca-rules-btn')?.addEventListener('click', () => {
      audio.click();
      S.showLastTrick = false;
      S.showRules = !S.showRules;
      render();
    });

    root.querySelector<HTMLButtonElement>('#sueca-restart-btn')?.addEventListener('click', () => {
      sharedAudio.init();
      audio.click();
      startNewHand(nextSeat(S.dealer), true);
    });

    root.querySelectorAll<HTMLButtonElement>('[data-card]').forEach(btn => {
      btn.addEventListener('click', () => {
        sharedAudio.init();
        const cardId = btn.dataset.card;
        if (cardId) playCard(0, cardId);
      });
    });
  }

  const unsubLang = i18n.subscribe(render);
  render();

  return () => {
    destroyed = true;
    clearTimers();
    unsubLang();
    root.remove();
  };
}
