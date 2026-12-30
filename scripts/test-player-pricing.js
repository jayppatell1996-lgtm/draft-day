/** Unit tests for starting prices. Usage: node scripts/test-player-pricing.js */
const assert = require('assert');

async function run() {
  const { PRICE_RULES, oversToDecimal, priceFromResults, scoreSportmonksFixture } = await import(
    '../lib/playerPricing.js'
  );
  const { assignPlayerToDraftSlot, validateDraftSquad } = await import('../lib/squadDraft.js');

  assert.strictEqual(oversToDecimal(4), 4);
  assert.strictEqual(oversToDecimal(3.3), 3.5);

  const points = scoreSportmonksFixture({
    man_of_match_id: 1,
    lineup: [1, 2, 3, 4].map((id) => ({ id, lineup: { substitution: id === 4 } })),
    batting: [
      { scoreboard: 'S1', player_id: 1, score: 30, ball: 20, four_x: 2, six_x: 1, wicket_id: 54, catch_stump_player_id: 2 },
      { scoreboard: 'S3', player_id: 1, score: 20, ball: 6, four_x: 0, six_x: 3 },
    ],
    bowling: [{ scoreboard: 'S1', player_id: 2, overs: 4, runs: 26, wickets: 1, medians: 0 }],
  });
  assert.strictEqual(points.get(1), 30 + 2 + 2 + 10 + 50, 'Super Over runs do not count');
  assert.strictEqual(points.get(2), 25 + 12);
  assert.strictEqual(points.get(3), 0, 'played but did nothing');
  assert.strictEqual(points.has(4), false, 'substitutes are not counted as playing');

  const now = new Date('2027-01-01');
  const games = (playerId, list, playedAt = '2026-12-01') => list.map((p) => ({ playerId, points: p, playedAt }));
  const prices = priceFromResults(
    [1, 2, 3, 4, 5],
    [
      ...games(1, Array(20).fill(80)),
      ...games(2, Array(20).fill(40)),
      ...games(3, Array(20).fill(5)),
      ...games(4, [200, 200]),
      ...games(99, [10, 10, 10]),
    ],
    { now }
  );
  assert.strictEqual(prices.get('1').price, PRICE_RULES.maxPrice);
  assert.strictEqual(prices.get('3').price, PRICE_RULES.minPrice);
  assert.ok(prices.get('2').price > PRICE_RULES.minPrice && prices.get('2').price < PRICE_RULES.maxPrice);
  assert.strictEqual(prices.get('4').price, PRICE_RULES.noRecordPrice, 'two big games are not enough');
  assert.strictEqual(prices.get('5').price, PRICE_RULES.noRecordPrice);
  assert.strictEqual(prices.has('99'), false);

  // A wrong-role pick is caught before anything is sent, so the draft is kept.
  const slots = [{ id: 'wk', slot_type: 'WK', player_id: null, player: null }];
  const draft = assignPlayerToDraftSlot(slots, 'wk', { id: 'b', fullName: 'Bob', role: 'BOWL', price: 5 });
  assert.match(validateDraftSquad(draft, { salaryCap: 120, requiredCount: 1 }).error, /Bob can't fill the WK slot/);

  console.log('All player pricing tests passed.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
