/** Unit tests for starting prices. Usage: node scripts/test-player-pricing.js */
const assert = require('assert');

async function run() {
  const { PRICE_RULES, PRICE_MOVE_RULES, expectedPoints, nextPrice, oversToDecimal, priceFromResults, scoreSportmonksFixture } = await import(
    '../lib/playerPricing.js'
  );
  const { assignPlayerToDraftSlot, draftCapError, saveOrder, validateDraftSquad } = await import('../lib/squadDraft.js');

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

  // Prices after a round
  const exp = expectedPoints(8);
  assert.strictEqual(nextPrice(8, [exp, exp, exp]), 8);
  assert.strictEqual(nextPrice(8, [exp + 25, exp + 25, exp + 25]), 8.5);
  assert.strictEqual(nextPrice(8, [exp + 75]), 8.5, 'one match counts for a third');
  assert.strictEqual(nextPrice(8, [300, 300, 300]), 8 + PRICE_MOVE_RULES.maxChange);
  assert.strictEqual(nextPrice(3.2, [-10, -10, -10]), PRICE_MOVE_RULES.minPrice);
  assert.strictEqual(nextPrice(14.9, [300, 300, 300]), PRICE_MOVE_RULES.maxPrice);

  // A squad pushed over the cap by price rises
  const slot = (id, price) => ({ id, slot_type: 'BENCH', player_id: `p${id}${price}`, player: { price } });
  const over = [slot('a', 6), slot('b', 6)];
  assert.strictEqual(draftCapError(over, over, 10), null, 'changing only the captain is fine');
  assert.strictEqual(draftCapError(over, [slot('a', 5), slot('b', 6)], 10), null);
  assert.match(draftCapError(over, [slot('a', 7), slot('b', 4)], 10), /over the salary cap/);
  assert.strictEqual(draftCapError(over, [slot('a', 7), slot('b', 3)], 10), null, 'back under the cap');
  assert.match(draftCapError([slot('a', 5), slot('b', 5)], [slot('a', 6), slot('b', 5)], 10), /exceeds/);
  assert.deepStrictEqual(
    saveOrder(over, [slot('a', 7), slot('b', 3)]).map((s) => s.id),
    ['b', 'a']
  );

  const { validateSwap } = await import('../lib/squadValidation.js');
  const swap = (price) =>
    validateSwap({ slots: over, slotId: 'a', salaryCap: 10, player: { id: 'new', role: 'BAT', price } }).ok;
  assert.strictEqual(swap(6), true);
  assert.strictEqual(swap(6.1), false);

  console.log('All player pricing tests passed.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
