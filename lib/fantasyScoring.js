import { computeEffectiveLineup, splitSquadSlots } from './effectiveLineup.js';
import { normalizeMatchStats, scorePlayer } from './scoring.js';

/**
 * Total each player's points across a round's fixtures.
 * A player counts as featured if they played in at least one of them.
 * @param {Array<Array<{ player_id: string, base_points: number|string, featured_in_xi: boolean }>>} scoreRowsByFixture
 */
export function aggregateRoundScores(scoreRowsByFixture) {
  const playerPoints = {};
  const featuredPlayerIds = new Set();
  for (const scoreRows of scoreRowsByFixture || []) {
    for (const row of scoreRows || []) {
      if (!row.featured_in_xi) continue;
      featuredPlayerIds.add(row.player_id);
      playerPoints[row.player_id] =
        (playerPoints[row.player_id] ?? 0) + Number(row.base_points ?? 0);
    }
  }
  return { playerPoints, featuredPlayerIds };
}

/**
 * Compute a fantasy team's points for a whole round. Auto-subs and the captain
 * multiplier are applied once, to round totals, so a bench player only comes in
 * for a starter who played no match in the round.
 */
export function computeTeamRoundPoints({
  slots,
  captainPlayerId,
  viceCaptainPlayerId,
  scoreRowsByFixture,
  scoringConfig,
}) {
  const { playingSlots, benchSlots } = splitSquadSlots(slots);
  const { playerPoints, featuredPlayerIds } = aggregateRoundScores(scoreRowsByFixture);
  const lineup = computeEffectiveLineup({
    playingSlots,
    benchSlots,
    captainPlayerId,
    viceCaptainPlayerId,
    featuredPlayerIds,
    playerPoints,
    captainMultiplier: scoringConfig?.captainMultiplier ?? 2,
  });

  return { totalPoints: lineup.totalPoints, lineup };
}

/**
 * Score one player stat entry and return base points.
 */
export function scoreStatsPayload(stats, scoringConfig) {
  return scorePlayer(normalizeMatchStats(stats), scoringConfig);
}
