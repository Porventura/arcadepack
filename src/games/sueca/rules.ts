import type { LocalizedText } from '../../shared/types';
import type { Card, HandSummary, Rank, Seat, Suit, Team, TrickPlay } from './types';

export const SUITS: Suit[] = ['spades', 'hearts', 'clubs', 'diamonds'];

export const SUIT_SYMBOL: Record<Suit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

export const SUIT_NAME: Record<Suit, LocalizedText> = {
  spades: { pt: 'Espadas', en: 'Spades' },
  hearts: { pt: 'Copas', en: 'Hearts' },
  diamonds: { pt: 'Ouros', en: 'Diamonds' },
  clubs: { pt: 'Paus', en: 'Clubs' },
};

export const SUIT_COLOR: Record<Suit, 'red' | 'black'> = {
  spades: 'black',
  clubs: 'black',
  hearts: 'red',
  diamonds: 'red',
};

// Exact Portuguese Sueca ranking: A (11) > 7 (10) > K (4) > J (3) > Q (2) > 6..2 (0)
export const RANK_SPECS: { rank: Rank; points: number; strength: number }[] = [
  { rank: 'A', points: 11, strength: 9 },
  { rank: '7', points: 10, strength: 8 },
  { rank: 'K', points: 4, strength: 7 },
  { rank: 'J', points: 3, strength: 6 },
  { rank: 'Q', points: 2, strength: 5 },
  { rank: '6', points: 0, strength: 4 },
  { rank: '5', points: 0, strength: 3 },
  { rank: '4', points: 0, strength: 2 },
  { rank: '3', points: 0, strength: 1 },
  { rank: '2', points: 0, strength: 0 },
];

export const SEAT_NAMES: Record<Seat, LocalizedText> = {
  0: { pt: 'Tu (Sul)', en: 'You (South)' },
  1: { pt: 'Este', en: 'East' },
  2: { pt: 'Parceiro (Norte)', en: 'Partner (North)' },
  3: { pt: 'Oeste', en: 'West' },
};

export function teamOf(seat: Seat): Team {
  return seat === 0 || seat === 2 ? 'us' : 'them';
}

export function partnerOf(seat: Seat): Seat {
  return ((seat + 2) % 4) as Seat;
}

export function nextSeat(seat: Seat): Seat {
  return ((seat + 1) % 4) as Seat;
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const spec of RANK_SPECS) {
      deck.push({
        id: `${suit}-${spec.rank}`,
        suit,
        rank: spec.rank,
        points: spec.points,
        strength: spec.strength,
      });
    }
  }
  return deck;
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function sortHand(hand: Card[], trumpSuit: Suit): Card[] {
  const suitOrder = [trumpSuit, ...SUITS.filter(s => s !== trumpSuit)];
  return [...hand].sort((a, b) => {
    const sa = suitOrder.indexOf(a.suit);
    const sb = suitOrder.indexOf(b.suit);
    if (sa !== sb) return sa - sb;
    return b.strength - a.strength;
  });
}

export function dealHand(dealer: Seat): {
  hands: [Card[], Card[], Card[], Card[]];
  trumpCard: Card;
  trumpSuit: Suit;
  firstLeader: Seat;
} {
  const deck = shuffle(createDeck());
  const hands: [Card[], Card[], Card[], Card[]] = [[], [], [], []];

  // Deal 10 cards per player; the last card dealt to the dealer is revealed as the trump card
  for (let i = 0; i < 40; i++) {
    const seat = ((dealer + 1 + i) % 4) as Seat;
    hands[seat].push(deck[i]);
  }
  const dealerHand = hands[dealer];
  const trumpCard = dealerHand[dealerHand.length - 1];
  const trumpSuit = trumpCard.suit;

  for (let s = 0; s < 4; s++) {
    hands[s] = sortHand(hands[s], trumpSuit);
  }

  return {
    hands,
    trumpCard,
    trumpSuit,
    firstLeader: nextSeat(dealer),
  };
}

/**
 * Mandatory follow-suit ("assistir ao naipe"):
 * If player holds any card of the led suit, they must play one of those cards.
 */
export function getLegalCards(hand: Card[], trick: TrickPlay[]): Card[] {
  if (trick.length === 0) return hand;
  const ledSuit = trick[0].card.suit;
  const matching = hand.filter(c => c.suit === ledSuit);
  return matching.length > 0 ? matching : hand;
}

export function cardBeats(candidate: Card, currentBest: Card, ledSuit: Suit, trumpSuit: Suit): boolean {
  const candTrump = candidate.suit === trumpSuit;
  const bestTrump = currentBest.suit === trumpSuit;
  if (candTrump && !bestTrump) return true;
  if (!candTrump && bestTrump) return false;
  if (candidate.suit === currentBest.suit) return candidate.strength > currentBest.strength;
  if (candidate.suit === ledSuit && currentBest.suit !== ledSuit && !bestTrump) return true;
  return false;
}

export function getTrickWinner(trick: TrickPlay[], trumpSuit: Suit): TrickPlay {
  const ledSuit = trick[0].card.suit;
  let best = trick[0];
  for (let i = 1; i < trick.length; i++) {
    if (cardBeats(trick[i].card, best.card, ledSuit, trumpSuit)) {
      best = trick[i];
    }
  }
  return best;
}

export function trickPoints(trick: TrickPlay[]): number {
  return trick.reduce((sum, p) => sum + p.card.points, 0);
}

export function scoreHand(usPoints: number, themPoints: number, usTricks: number, themTricks: number): HandSummary {
  if (usPoints === themPoints) {
    return { usPoints, themPoints, outcome: 'draw', gamePointsAwarded: 0, label: 'draw' };
  }
  const usWon = usPoints > themPoints;
  const winnerPts = usWon ? usPoints : themPoints;
  const winnerTricks = usWon ? usTricks : themTricks;

  if (winnerPts === 120 || winnerTricks === 10) {
    return {
      usPoints,
      themPoints,
      outcome: usWon ? 'us' : 'them',
      gamePointsAwarded: 4,
      label: 'bandeira',
    };
  }
  if (winnerPts >= 91) {
    return {
      usPoints,
      themPoints,
      outcome: usWon ? 'us' : 'them',
      gamePointsAwarded: 2,
      label: 'capote',
    };
  }
  return {
    usPoints,
    themPoints,
    outcome: usWon ? 'us' : 'them',
    gamePointsAwarded: 1,
    label: 'normal',
  };
}
