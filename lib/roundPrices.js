import { getPool } from './db';
import { DEFAULT_LEAGUE_ID } from './constants';
import { getTradeRules } from './leagueConfig';
import { PRICE_MOVE_RULES, REFRESH_BUDGETS_SQL, nextPrice } from './playerPricing';

/** Undo prices set by one round (or every round when roundId is null), bringing back the price before. */
export async function undoRoundPrices(client, leagueId, roundId = null) {
  const { rows } = await client.query(
    `DELETE FROM player_prices
     WHERE league_id = $1 AND effective_to IS NULL
       AND round_id IS NOT NULL AND ($2::uuid IS NULL OR round_id = $2::uuid)
     RETURNING player_id`,
    [leagueId, roundId]
  );
  if (roundId === null) {
    // Closed round prices sit between the starting price and the ones just removed.
    await client.query('DELETE FROM player_prices WHERE league_id = $1 AND round_id IS NOT NULL', [leagueId]);
  }
  const playerIds = rows.map((r) => r.player_id);
  if (playerIds.length > 0) {
    await client.query(
      `UPDATE player_prices SET effective_to = NULL
       WHERE id IN (
         SELECT DISTINCT ON (player_id) id FROM player_prices
         WHERE player_id = ANY($1::uuid[])
         ORDER BY player_id, effective_from DESC, created_at DESC
       )`,
      [playerIds]
    );
  }
}

/**
 * Move the price of everyone who played in a round, based on their recent matches.
 * Safe to run again for the latest round: its earlier changes are undone first.
 */
export async function updateRoundPrices(roundId, leagueId = DEFAULT_LEAGUE_ID) {
  const { priceChanges } = await getTradeRules(leagueId);
  if (!priceChanges) return { changed: 0, skipped: 'Price changes are turned off.' };

  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    // One price update at a time per league.
    await client.query('SELECT id FROM leagues WHERE id = $1 FOR UPDATE', [leagueId]);

    const { rows: later } = await client.query(
      `SELECT r.round_number FROM player_prices pp
       JOIN rounds r ON r.id = pp.round_id
       WHERE pp.league_id = $1
         AND r.round_number > (SELECT round_number FROM rounds WHERE id = $2)
       LIMIT 1`,
      [leagueId, roundId]
    );
    if (later[0]) {
      await client.query('ROLLBACK');
      return { changed: 0, skipped: 'Prices were left alone because a later round has already moved them.' };
    }

    await undoRoundPrices(client, leagueId, roundId);

    // Players whose price an admin edited after this round keep the admin's price.
    const { rows: players } = await client.query(
      `WITH played AS (
         SELECT DISTINCT pms.player_id
         FROM player_match_scores pms
         JOIN round_fixtures rf ON rf.fixture_id = pms.fixture_id
         WHERE rf.round_id = $2 AND pms.featured_in_xi
       ), last_match AS (
         SELECT MAX(f.starts_at) AS at FROM round_fixtures rf
         JOIN fixtures f ON f.id = rf.fixture_id
         WHERE rf.round_id = $2
       )
       SELECT p.player_id, pp.price,
         ARRAY(
           SELECT pms.base_points::float8 FROM player_match_scores pms
           JOIN fixtures f ON f.id = pms.fixture_id
           WHERE pms.player_id = p.player_id AND pms.league_id = $1 AND pms.featured_in_xi
             AND f.starts_at <= (SELECT at FROM last_match)
           ORDER BY f.starts_at DESC, pms.created_at DESC
           LIMIT $3
         ) AS recent
       FROM played p
       JOIN player_prices pp ON pp.player_id = p.player_id AND pp.effective_to IS NULL
       WHERE NOT EXISTS (
         SELECT 1 FROM player_prices x WHERE x.player_id = p.player_id AND x.round_id = $2
       )`,
      [leagueId, roundId, PRICE_MOVE_RULES.recentMatches]
    );

    const moves = players
      .map((p) => ({ id: p.player_id, from: Number(p.price), to: nextPrice(Number(p.price), p.recent) }))
      .filter((m) => m.to !== m.from);

    if (moves.length > 0) {
      const ids = moves.map((m) => m.id);
      await client.query(
        `UPDATE player_prices SET effective_to = clock_timestamp()
         WHERE player_id = ANY($1::uuid[]) AND effective_to IS NULL`,
        [ids]
      );
      await client.query(
        `INSERT INTO player_prices (league_id, player_id, price, round_id, effective_from)
         SELECT $1::uuid, m.id, m.price, $2::uuid, clock_timestamp()
         FROM UNNEST($3::uuid[], $4::numeric[]) AS m(id, price)`,
        [leagueId, roundId, ids, moves.map((m) => m.to)]
      );
    }
    await client.query(REFRESH_BUDGETS_SQL, [leagueId]);
    await client.query('COMMIT');
    return { changed: moves.length, skipped: null };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** Starting price, then each round's price, oldest first. */
export async function getPriceHistory(playerId, leagueId = DEFAULT_LEAGUE_ID) {
  const { rows } = await getPool().query(
    `SELECT pp.price, r.name AS round_name, r.round_number
     FROM player_prices pp
     LEFT JOIN rounds r ON r.id = pp.round_id
     WHERE pp.player_id = $1 AND pp.league_id = $2
     ORDER BY pp.effective_from, pp.created_at`,
    [playerId, leagueId]
  );
  const firstRound = rows.findIndex((r) => r.round_number != null);
  // Earlier rows are prices from before the season; only the last of them was ever played with.
  return rows.slice(firstRound === -1 ? -1 : Math.max(0, firstRound - 1)).map((r, i) => ({
    price: Number(r.price),
    label: r.round_number != null ? `Round ${r.round_number}` : i === 0 ? 'Starting price' : 'Set by admin',
  }));
}
