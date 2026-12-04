export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

// Authentic Portuguese Sueca ranks (40-card deck: no 8, 9, 10)
export type Rank = 'A' | '7' | 'K' | 'J' | 'Q' | '6' | '5' | '4' | '3' | '2';

export interface Card {
  id: string; // e.g. 'spades-A'
  suit: Suit;
  rank: Rank;
  points: number;
  strength: number; // 9 (Ace) down to 0 (Two)
}

// Counter-clockwise seats: 0=South (You), 1=East (Rival), 2=North (Partner), 3=West (Rival)
export type Seat = 0 | 1 | 2 | 3;

export type Team = 'us' | 'them';

export interface TrickPlay {
  seat: Seat;
  card: Card;
}

export interface LastTrickRecord {
  plays: TrickPlay[];
  winner: Seat;
  points: number;
}

export type HandOutcome = 'us' | 'them' | 'draw';

export interface HandSummary {
  usPoints: number;
  themPoints: number;
  outcome: HandOutcome;
  gamePointsAwarded: number; // 0, 1, 2 (capote), 4 (bandeira)
  label: 'normal' | 'capote' | 'bandeira' | 'draw';
}

export type SuecaPhase = 'title' | 'playing' | 'trick-pause' | 'hand-end' | 'match-end';

export interface SuecaState {
  phase: SuecaPhase;
  dealer: Seat;
  turn: Seat;
  trumpSuit: Suit;
  trumpCard: Card;
  hands: [Card[], Card[], Card[], Card[]];
  trick: TrickPlay[];
  trickWinner: Seat | null;
  playedCards: Card[];
  lastTrick: LastTrickRecord | null;
  handPoints: { us: number; them: number };
  tricksWon: { us: number; them: number };
  gameScore: { us: number; them: number }; // first to 4 wins the match
  handNumber: number;
  handSummary: HandSummary | null;
  matchWinner: Team | null;
  matchesWon: number;
  fastMode: boolean;
  showHints: boolean;
  showRules: boolean;
  showLastTrick: boolean;
  statusBanner: { pt: string; en: string } | null;
}
