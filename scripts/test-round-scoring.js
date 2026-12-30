const assert = require('assert');
const { computeTeamRoundPoints } = require('../lib/fantasyScoring');
const { DEFAULT_SCORING_CONFIG, configToForm, formToConfig } = require('../lib/scoringDefaults');

const starter = (id, index) => ({ slot_type: 'BAT', slot_index: index, player_id: id, is_playing: true });
const slots = [
  starter('cap', 0),
  starter('vc', 1),
  { slot_type: 'BENCH', slot_index: 0, player_id: 'bench', is_playing: false },
];
const row = (id, points, featured = true) => ({ player_id: id, base_points: points, featured_in_xi: featured });
const total = (...scoreRowsByFixture) =>
  computeTeamRoundPoints({
    slots,
    captainPlayerId: 'cap',
    viceCaptainPlayerId: 'vc',
    scoreRowsByFixture,
    scoringConfig: DEFAULT_SCORING_CONFIG,
  }).totalPoints;

// Everyone plays, in different matches: bench does not score, only the captain is doubled.
assert.strictEqual(total([row('cap', 50)], [row('vc', 40), row('bench', 30)]), 140);
// Captain plays no match: bench comes in and the vice-captain is doubled.
assert.strictEqual(total([row('cap', 0, false)], [row('vc', 40), row('bench', 30)]), 110);
// Points from two matches in one round add up.
assert.strictEqual(total([row('cap', 50), row('vc', 10)], [row('cap', 20)]), 150);
// Missing one of two matches is not enough for a substitution.
assert.strictEqual(total([row('cap', 50), row('vc', 10)], [row('cap', 0, false), row('bench', 90)]), 110);

// Saving the admin form without edits must not change any scoring value.
assert.deepStrictEqual(formToConfig(configToForm(DEFAULT_SCORING_CONFIG)), DEFAULT_SCORING_CONFIG);

console.log('All round scoring tests passed.');
