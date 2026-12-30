const assert = require('assert');
const { economyRows, strikeRateRows, formatPoints } = require('../lib/rulesDisplay');
const { DEFAULT_SCORING_CONFIG } = require('../lib/scoringDefaults');
const { scorePlayer } = require('../lib/scoring');

const { batting, bowling } = DEFAULT_SCORING_CONFIG;

assert.deepStrictEqual(strikeRateRows(batting.strikeRateBonus), [
  { label: '170 or higher', points: 20 },
  { label: '160 or higher', points: 15 },
  { label: '150 or higher', points: 10 },
  { label: '120 or higher', points: 5 },
]);

const economy = economyRows(bowling.economyBonus);
assert.deepStrictEqual(economy, [
  { label: '3.99 or lower', points: 30 },
  { label: '4.99 or lower', points: 20 },
  { label: '5.99 or lower', points: 10 },
  { label: '6.99 or lower', points: 0 },
  { label: '7.99 or lower', points: -5 },
  { label: 'Above 7.99', points: -10 },
]);

// The rows must agree with the scoring engine.
const economyPoints = (runsConceded) => scorePlayer({ overs: 4, runsConceded });
assert.strictEqual(economyPoints(12), 30);
assert.strictEqual(economyPoints(30), -5);
assert.strictEqual(economyPoints(48), -10);

assert.deepStrictEqual(economyRows([{ maxEconomy: 999, points: 0 }]), [{ label: 'Any', points: 0 }]);
assert.strictEqual(formatPoints(5), '+5');
assert.strictEqual(formatPoints(-5), '-5');
assert.strictEqual(formatPoints(0), '0');

console.log('All rules display tests passed.');
