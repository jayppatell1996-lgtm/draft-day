/**
 * Starting prices from past matches (pure functions).
 * Each past match is scored with the league's own rules, then players are ranked
 * by average points per match and the ranking is turned into a price.
 */
import { normalizeMatchStats, scorePlayer } from './scoring.js';

export const PRICE_RULES = {
  minPrice: 4,
  maxPrice: 12,
  step: 0.5,
  /** Players with fewer matches than this on record all get noRecordPrice. */
  minMatches: 3,
  noRecordPrice: 4.5,
  /** Matches of "typical player" mixed into every average, so one big game doesn't set a price. */
  priorMatches: 6,
  /** A match this many days old counts half as much as one today. */
  halfLifeDays: 365,
  /** Above 1, most players are cheap and only the best are expensive. */
  curve: 1.6,
};

const STUMPED = new Set([21, 56]);
const CAUGHT = 54;

/** Scorecards write 3 overs and 4 balls as 3.4. */
export function oversToDecimal(overs) {
  const value = Number(overs) || 0;
  const whole = Math.trunc(value);
  return whole + Math.round((value - whole) * 10) / 6;
}

/** Points per player for one Sportmonks fixture that includes batting, bowling and lineup. */
export function scoreSportmonksFixture(fixture, scoringConfig) {
  const stats = new Map();
  const get = (id) => {
    if (!stats.has(id)) stats.set(id, {});
    return stats.get(id);
  };
  const add = (id, key, value) => {
    const s = get(id);
    s[key] = (s[key] ?? 0) + (Number(value) || 0);
  };
  const mainInnings = (row) => row.scoreboard === 'S1' || row.scoreboard === 'S2';

  for (const member of fixture.lineup ?? []) {
    if (!member.lineup?.substitution) get(member.id);
  }
  for (const row of (fixture.batting ?? []).filter(mainInnings)) {
    add(row.player_id, 'runs', row.score);
    add(row.player_id, 'ballsFaced', row.ball);
    add(row.player_id, 'fours', row.four_x);
    add(row.player_id, 'sixes', row.six_x);
    if (row.catch_stump_player_id) {
      if (row.wicket_id === CAUGHT) add(row.catch_stump_player_id, 'catches', 1);
      else if (STUMPED.has(row.wicket_id)) add(row.catch_stump_player_id, 'stumpings', 1);
    }
    if (row.runout_by_id) add(row.runout_by_id, 'runOutsDirect', 1);
  }
  for (const row of (fixture.bowling ?? []).filter(mainInnings)) {
    add(row.player_id, 'wickets', row.wickets);
    add(row.player_id, 'overs', oversToDecimal(row.overs));
    add(row.player_id, 'runsConceded', row.runs);
    add(row.player_id, 'maidens', row.medians);
  }
  if (fixture.man_of_match_id && stats.has(fixture.man_of_match_id)) {
    get(fixture.man_of_match_id).isManOfMatch = true;
  }

  return new Map(
    [...stats].map(([id, s]) => [id, scorePlayer(normalizeMatchStats(s), scoringConfig)])
  );
}

/**
 * Price every player from past results.
 * @param {Array<string|number>} playerIds
 * @param {Array<{ playerId: string|number, points: number, playedAt: string|Date }>} results
 * @returns {Map<string, { price: number, matches: number, average: number|null }>}
 */
export function priceFromResults(playerIds, results, { rules = PRICE_RULES, now = new Date() } = {}) {
  const totals = new Map(playerIds.map((id) => [String(id), { matches: 0, weight: 0, points: 0 }]));
  for (const { playerId, points, playedAt } of results) {
    const total = totals.get(String(playerId));
    if (!total) continue;
    const ageDays = Math.max(0, (now - new Date(playedAt)) / 86_400_000);
    const weight = 0.5 ** (ageDays / rules.halfLifeDays);
    total.matches += 1;
    total.weight += weight;
    total.points += weight * points;
  }

  const rated = [...totals].filter(([, t]) => t.matches >= rules.minMatches);
  const averages = rated.map(([, t]) => t.points / t.weight).sort((a, b) => a - b);
  const typical = averages[Math.floor(averages.length / 2)] ?? 0;
  const ratings = new Map(
    rated.map(([id, t]) => [
      id,
      (t.points + rules.priorMatches * typical) / (t.weight + rules.priorMatches),
    ])
  );
  const ranked = [...ratings.values()].sort((a, b) => a - b);

  return new Map(
    [...totals].map(([id, t]) => {
      if (!ratings.has(id)) return [id, { price: rules.noRecordPrice, matches: t.matches, average: null }];
      const rank = ranked.length > 1 ? ranked.indexOf(ratings.get(id)) / (ranked.length - 1) : 0;
      const raw = rules.minPrice + (rules.maxPrice - rules.minPrice) * rank ** rules.curve;
      return [
        id,
        {
          price: Math.round(raw / rules.step) * rules.step,
          matches: t.matches,
          average: Math.round((t.points / t.weight) * 10) / 10,
        },
      ];
    })
  );
}

/** Saved budgets, recalculated from today's prices. $1 is the league id. */
export const REFRESH_BUDGETS_SQL = `
  UPDATE squads s SET
    budget_remaining = l.salary_cap - COALESCE((
      SELECT SUM(pp.price) FROM squad_slots ss
      JOIN player_prices pp ON pp.player_id = ss.player_id AND pp.effective_to IS NULL
      WHERE ss.squad_id = s.id
    ), 0),
    updated_at = NOW()
  FROM leagues l
  WHERE l.id = s.league_id AND s.league_id = $1`;

export const PRICE_MOVE_RULES = {
  /** Points per match a price expects: base + perCredit * price. Measured on 2026 T20 matches. */
  expectedBase: 24.5,
  expectedPerCredit: 2.1,
  recentMatches: 3,
  /** Average points above expectation that add 1 credit. */
  pointsPerCredit: 50,
  maxChange: 1,
  minPrice: 3,
  maxPrice: 15,
};

export function expectedPoints(price, rules = PRICE_MOVE_RULES) {
  return rules.expectedBase + rules.expectedPerCredit * price;
}

/**
 * Price after a round, from a player's most recent matches (newest first).
 * Players with fewer matches than recentMatches move less, because missing
 * matches count as exactly what was expected.
 */
export function nextPrice(price, recentPoints, rules = PRICE_MOVE_RULES) {
  const recent = recentPoints.slice(0, rules.recentMatches);
  const above = recent.reduce((sum, p) => sum + (p - expectedPoints(price, rules)), 0) / rules.recentMatches;
  const change = Math.max(-rules.maxChange, Math.min(rules.maxChange, above / rules.pointsPerCredit));
  const next = Math.max(rules.minPrice, Math.min(rules.maxPrice, price + change));
  return Math.round(next * 10) / 10;
}
