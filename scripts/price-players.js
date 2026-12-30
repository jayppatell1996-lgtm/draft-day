/**
 * Set starting prices from past T20 results, scored with this league's own rules.
 *
 * Preview: npm run price-players
 * Save:    npm run price-players -- --apply
 *
 * Old prices are kept in player_prices with an end date.
 */
const { Pool } = require('pg');

const LEAGUE_ID = '00000000-0000-4000-8000-000000000001';
/** T20 Internationals, Big Bash League, CSA T20 Challenge. */
const SPORTMONKS_LEAGUES = [3, 5, 10];
const YEARS_BACK = 3;
const API = 'https://cricket.sportmonks.com/api/v2.0/fixtures';

async function fetchFixtures(token, leagueId) {
  const now = new Date();
  const from = `${now.getUTCFullYear() - YEARS_BACK}-01-01`;
  const to = now.toISOString().slice(0, 10);
  const fixtures = [];
  let lastPage = 1;
  for (let page = 1; page <= lastPage; page += 1) {
    const query = new URLSearchParams({
      api_token: token,
      'filter[league_id]': String(leagueId),
      'filter[starts_between]': `${from},${to}`,
      'filter[status]': 'Finished',
      include: 'batting,bowling,lineup',
      per_page: '100',
      page: String(page),
    });
    const res = await fetch(`${API}?${query}`);
    if (!res.ok) throw new Error(`Sportmonks returned HTTP ${res.status} for league ${leagueId}`);
    const json = await res.json();
    fixtures.push(...json.data);
    lastPage = json.meta?.last_page ?? 1;
  }
  return fixtures;
}

async function main() {
  const apply = process.argv.includes('--apply');
  const token = process.env.SPORTMONKS_API_TOKEN;
  if (!token || !process.env.DATABASE_URL) {
    throw new Error('Set SPORTMONKS_API_TOKEN and DATABASE_URL in .env.local');
  }
  const { PRICE_RULES, REFRESH_BUDGETS_SQL, priceFromResults, scoreSportmonksFixture } = await import('../lib/playerPricing.js');

  const fixtures = (
    await Promise.all(SPORTMONKS_LEAGUES.map((id) => fetchFixtures(token, id)))
  )
    .flat()
    .filter((f) => f.batting?.length);

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 1,
    ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
  });
  try {
    const { rows: leagues } = await pool.query('SELECT scoring_config FROM leagues WHERE id = $1', [LEAGUE_ID]);
    const { rows: players } = await pool.query(
      `SELECT p.id, p.external_id, p.full_name, p.role, p.franchise_name, pp.price
       FROM players p
       LEFT JOIN player_prices pp ON pp.player_id = p.id AND pp.effective_to IS NULL
       WHERE p.league_id = $1`,
      [LEAGUE_ID]
    );

    const results = fixtures.flatMap((fixture) =>
      [...scoreSportmonksFixture(fixture, leagues[0]?.scoring_config)].map(([playerId, points]) => ({
        playerId,
        points,
        playedAt: fixture.starting_at,
      }))
    );
    const prices = priceFromResults(players.map((p) => p.external_id), results);
    const priced = players
      .map((p) => ({ ...p, ...prices.get(String(p.external_id)), oldPrice: Number(p.price) }))
      .sort((a, b) => b.price - a.price || (b.average ?? 0) - (a.average ?? 0));
    const changed = priced.filter((p) => p.price !== p.oldPrice);

    const rated = priced.filter((p) => p.average != null).length;
    console.log(`${fixtures.length} matches. ${rated} players priced on results; ${priced.length - rated} have under ${PRICE_RULES.minMatches} matches and get ${PRICE_RULES.noRecordPrice}.`);
    for (const role of ['WK', 'BAT', 'BOWL', 'AR']) {
      const top = priced.filter((p) => p.role === role).slice(0, 5);
      console.log(`${role}: ${top.map((p) => `${p.full_name} ${p.price} (avg ${p.average})`).join(', ')}`);
    }

    const { rows: started } = await pool.query(
      'SELECT 1 FROM player_prices WHERE league_id = $1 AND round_id IS NOT NULL LIMIT 1',
      [LEAGUE_ID]
    );
    if (apply && started[0]) {
      throw new Error('The season has already moved prices. Reset the tournament before setting new starting prices.');
    }

    if (!apply) {
      console.log(`Preview only: ${changed.length} prices would change. Add -- --apply to save them.`);
      return;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const ids = changed.map((p) => p.id);
      await client.query(
        'UPDATE player_prices SET effective_to = NOW() WHERE player_id = ANY($1::uuid[]) AND effective_to IS NULL',
        [ids]
      );
      await client.query(
        `INSERT INTO player_prices (league_id, player_id, price, effective_from)
         SELECT $1::uuid, t.*, NOW() FROM UNNEST($2::uuid[], $3::numeric[]) AS t`,
        [LEAGUE_ID, ids, changed.map((p) => p.price)]
      );
      await client.query(REFRESH_BUDGETS_SQL, [LEAGUE_ID]);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
    console.log(`Saved ${changed.length} new prices.`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Pricing failed:', err.message);
  process.exit(1);
});
