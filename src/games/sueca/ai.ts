import { cardBeats, getLegalCards, getTrickWinner, partnerOf, teamOf, trickPoints } from './rules';
import type { Card, Seat, Suit, TrickPlay } from './types';

function isCardPlayed(played: Card[], suit: Suit, strength: number): boolean {
  return played.some(c => c.suit === suit && c.strength === strength);
}

function isHighestRemainingInSuit(card: Card, played: Card[], hand: Card[]): boolean {
  for (let s = 9; s > card.strength; s--) {
    const inHand = hand.some(c => c.suit === card.suit && c.strength === s);
    if (!inHand && !isCardPlayed(played, card.suit, s)) {
      return false;
    }
  }
  return true;
}

function lowestCard(cards: Card[]): Card {
  return [...cards].sort((a, b) => a.points - b.points || a.strength - b.strength)[0];
}

function highestPointCard(cards: Card[]): Card {
  return [...cards].sort((a, b) => b.points - a.points || b.strength - a.strength)[0];
}

/**
 * Smart 2v2 Portuguese Sueca AI:
 * - Tracks played high cards and trumps
 * - Feeds points ("dar pontos") when partner is safely winning the trick
 * - Cuts with the cheapest winning trump when opponents threaten valuable points
 * - Avoids wasting trumps on partner's winning tricks
 */
export function chooseAiCard(
  seat: Seat,
  hand: Card[],
  trick: TrickPlay[],
  trumpSuit: Suit,
  playedCards: Card[],
): Card {
  const legal = getLegalCards(hand, trick);
  if (legal.length === 1) return legal[0];

  const myTeam = teamOf(seat);
  const partner = partnerOf(seat);
  const allSeen = [...playedCards, ...trick.map(t => t.card)];

  // --- CASE 1: Leading the trick ---
  if (trick.length === 0) {
    const nonTrumps = legal.filter(c => c.suit !== trumpSuit);
    const trumps = legal.filter(c => c.suit === trumpSuit);

    // 1. Lead a guaranteed winner (Ace or highest remaining card) in a non-trump suit
    const safeWinners = nonTrumps.filter(
      c => c.points >= 10 && isHighestRemainingInSuit(c, allSeen, hand),
    );
    if (safeWinners.length > 0) {
      return highestPointCard(safeWinners);
    }

    // 2. If holding strong trump majority (4+ trumps including Ace), draw out opponent trumps
    if (trumps.length >= 4 && trumps.some(c => c.rank === 'A')) {
      return trumps.find(c => c.rank === 'A')!;
    }

    // 3. Lead a safe zero-point non-trump card (preferring a suit where we don't expose a bare 7)
    const zeroNonTrumps = nonTrumps.filter(c => c.points === 0);
    if (zeroNonTrumps.length > 0) {
      const safeZeros = zeroNonTrumps.filter(
        c => !nonTrumps.some(other => other.suit === c.suit && other.rank === '7' && !nonTrumps.some(a => a.suit === c.suit && a.rank === 'A')),
      );
      return lowestCard(safeZeros.length > 0 ? safeZeros : zeroNonTrumps);
    }

    // 4. Otherwise lead lowest non-trump, or lowest card overall
    if (nonTrumps.length > 0) return lowestCard(nonTrumps);
    return lowestCard(legal);
  }

  // --- CASE 2: Following or discarding ---
  const ledSuit = trick[0].card.suit;
  const currentBest = getTrickWinner(trick, trumpSuit);
  const partnerWinning = currentBest.seat === partner || teamOf(currentBest.seat) === myTeam;
  const isLastToAct = trick.length === 3;
  const ptsOnTable = trickPoints(trick);
  const followingSuit = legal[0].suit === ledSuit;

  const partnerSafe =
    partnerWinning &&
    (isLastToAct ||
      currentBest.card.suit === trumpSuit ||
      isHighestRemainingInSuit(currentBest.card, allSeen, hand));

  // Subcase 2A: Must follow led suit ("assistir")
  if (followingSuit) {
    if (partnerSafe) {
      // Feed points ("dar pontos") to partner! Prefer 7 or K/J/Q, or Ace if last to play
      const pointCards = legal.filter(c => c.points > 0);
      if (pointCards.length > 0) {
        if (isLastToAct) return highestPointCard(pointCards);
        const nonAcePoints = pointCards.filter(c => c.rank !== 'A');
        if (nonAcePoints.length > 0) return highestPointCard(nonAcePoints);
      }
      return lowestCard(legal);
    }

    // Try to win the trick if opponent is winning (or partner's card is vulnerable)
    const winningCards = legal.filter(c => cardBeats(c, currentBest.card, ledSuit, trumpSuit));
    if (winningCards.length > 0) {
      // If last to act or meaningful points on the table, take it!
      if (isLastToAct || ptsOnTable >= 4 || winningCards.some(c => isHighestRemainingInSuit(c, allSeen, hand))) {
        // When taking last, maximize points with Ace/7 if we have them, else cheapest winner
        if (isLastToAct) {
          const highPointWin = winningCards.filter(c => c.points >= 10);
          if (highPointWin.length > 0) return highestPointCard(highPointWin);
        }
        return [...winningCards].sort((a, b) => a.strength - b.strength)[0];
      }
      // Take with highest remaining card if safe
      const bossWin = winningCards.find(c => isHighestRemainingInSuit(c, allSeen, hand));
      if (bossWin) return bossWin;
    }

    // Cannot win cleanly: throw lowest card (avoid throwing 7/A to opponents!)
    return lowestCard(legal);
  }

  // Subcase 2B: Void in led suit ("baldar" ou "cortar com trunfo")
  const trumps = legal.filter(c => c.suit === trumpSuit);
  const nonTrumps = legal.filter(c => c.suit !== trumpSuit);

  if (partnerSafe) {
    // Partner owns this trick! Feed valuable non-trump points ("dar pontos")
    const feedable = nonTrumps.filter(c => c.points > 0 && c.rank !== 'A');
    if (feedable.length > 0) return highestPointCard(feedable);
    if (isLastToAct) {
      const anyNonTrumpPts = nonTrumps.filter(c => c.points > 0);
      if (anyNonTrumpPts.length > 0) return highestPointCard(anyNonTrumpPts);
    }
    if (nonTrumps.length > 0) return lowestCard(nonTrumps);
    return lowestCard(legal);
  }

  // Opponents are winning (or partner's lead is weak) — consider cutting with trump!
  const winningTrumps = trumps.filter(c => cardBeats(c, currentBest.card, ledSuit, trumpSuit));
  if (winningTrumps.length > 0) {
    const worthCutting = ptsOnTable >= 4 || (isLastToAct && ptsOnTable >= 2) || ptsOnTable >= 10;
    if (worthCutting) {
      // Cut with the cheapest winning trump (or high-point trump if last & safe)
      if (isLastToAct && ptsOnTable >= 10) {
        const ptTrump = winningTrumps.filter(c => c.points >= 10);
        if (ptTrump.length > 0) return highestPointCard(ptTrump);
      }
      return [...winningTrumps].sort((a, b) => a.points - b.points || a.strength - b.strength)[0];
    }
  }

  // Otherwise dump a worthless non-trump card
  if (nonTrumps.length > 0) return lowestCard(nonTrumps);
  return lowestCard(legal);
}
