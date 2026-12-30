import { useEffect, useState } from 'react';
import { economyRows, formatPoints, strikeRateRows } from '../lib/rulesDisplay';
import { MIN_PLAYOFF_TEAMS } from '../lib/playoffs';
import { PRICE_MOVE_RULES, expectedPoints } from '../lib/playerPricing';
import { STANDINGS_POINTS } from '../lib/roundRobin';

const SLOT_LABELS = {
  WK: 'wicketkeeper',
  BAT: 'batting',
  BOWL: 'bowling',
  FLEX: 'flex (any role)',
};
const SLOT_ORDER = ['WK', 'BAT', 'BOWL', 'FLEX'];

function Section({ title, children }) {
  return (
    <section className="surface-card p-5 sm:p-6">
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      {children}
    </section>
  );
}

function RuleList({ children }) {
  return (
    <ul className="mt-4 list-outside list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-400">
      {children}
    </ul>
  );
}

function PointsTable({ title, note, rows }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-zinc-200">{title}</h3>
      {note && <p className="mt-1 text-xs text-zinc-500">{note}</p>}
      <table className="mt-2 w-full text-sm">
        <tbody>
          {rows.map(({ label, points }) => (
            <tr key={label} className="border-t border-white/5">
              <th scope="row" className="py-2 pr-4 text-left font-normal text-zinc-400">
                {label}
              </th>
              <td className="py-2 text-right font-medium tabular-nums text-zinc-100">
                {formatPoints(points)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function LeagueRules() {
  const [rules, setRules] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/rules', { cache: 'no-store' });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load rules');
        setRules(json);
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }, []);

  if (error) {
    return (
      <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
        {error}
      </div>
    );
  }

  if (!rules) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-accent-500" />
      </div>
    );
  }

  const { salaryCap, structure, trades, scoring } = rules;
  const { batting, bowling, fielding } = scoring;
  const playing = structure
    .filter((slot) => slot.isPlaying && slot.requiredCount > 0)
    .sort((a, b) => SLOT_ORDER.indexOf(a.slotType) - SLOT_ORDER.indexOf(b.slotType));
  const count = (slots) => slots.reduce((sum, slot) => sum + slot.requiredCount, 0);
  const playingCount = count(playing);
  const benchCount = count(structure.filter((slot) => !slot.isPlaying));

  return (
    <div className="space-y-6">
      <Section title="How it works">
        <RuleList>
          <li>Build one squad for the whole season and stay under the salary cap.</li>
          <li>Each round you play one other team head to head. The higher fantasy score wins.</li>
          <li>Every team in the season plays every other team once, then the top {MIN_PLAYOFF_TEAMS} go to playoffs.</li>
        </RuleList>
      </Section>

      <Section title="Your squad">
        <RuleList>
          <li>
            Pick {playingCount + benchCount} players: {playingCount} starters and {benchCount} on the bench.
          </li>
          <li>The total price of your squad, bench included, can&apos;t go over {salaryCap} credits.</li>
          <li>
            Starting slots:{' '}
            {playing
              .map((slot) => `${slot.requiredCount} ${SLOT_LABELS[slot.slotType] ?? slot.slotType}`)
              .join(', ')}
            .
          </li>
          <li>All-rounders can fill batting or bowling slots. Bench slots take any role.</li>
          <li>There is no limit on overseas players.</li>
        </RuleList>
      </Section>

      <Section title="Captain and substitutes">
        <RuleList>
          <li>Your captain scores {scoring.captainMultiplier}× points. Your vice-captain scores normal points.</li>
          <li>
            If your captain doesn&apos;t play in any real match during the round, your vice-captain gets the{' '}
            {scoring.captainMultiplier}× instead.
          </li>
          <li>
            If a starter doesn&apos;t play in any real match during the round, your highest-scoring bench player
            who did play takes that spot automatically. Each bench player can fill one spot.
          </li>
          <li>Otherwise, bench players don&apos;t score for you.</li>
        </RuleList>
      </Section>

      <Section title="Scoring">
        <div className="mt-4 grid gap-8 sm:grid-cols-2">
          <PointsTable
            title="Batting"
            note="Only the highest run milestone counts."
            rows={[
              { label: 'Each run', points: batting.pointsPerRun },
              { label: 'Each four (extra)', points: batting.pointsPerFour },
              { label: 'Each six (extra)', points: batting.pointsPerSix },
              ...[...batting.milestones]
                .sort((a, b) => a.runs - b.runs)
                .map((m) => ({ label: `${m.runs} runs or more`, points: m.points })),
            ]}
          />
          <PointsTable
            title="Strike rate bonus"
            note={`Needs at least ${batting.srMinRuns} runs. Only the best bonus counts.`}
            rows={strikeRateRows(batting.strikeRateBonus)}
          />
          <PointsTable
            title="Bowling"
            note="The 5-wicket bonus replaces the 3-wicket bonus."
            rows={[
              { label: 'Each wicket', points: bowling.pointsPerWicket },
              { label: 'Each maiden over', points: bowling.pointsPerMaiden },
              { label: '3 or 4 wickets', points: bowling.threeWicketBonus },
              { label: '5 wickets or more', points: bowling.fiveWicketBonus },
            ]}
          />
          <PointsTable
            title="Economy rate"
            note="Runs conceded per over. The first row that fits counts."
            rows={economyRows(bowling.economyBonus)}
          />
          <PointsTable
            title="Fielding"
            rows={[
              { label: 'Catch', points: fielding.catch },
              { label: 'Stumping', points: fielding.stumping },
              { label: 'Run out (direct hit)', points: fielding.runOutDirect },
              { label: 'Run out (assisted)', points: fielding.runOutIndirect },
            ]}
          />
          <PointsTable
            title="Bonus"
            note="Super Overs don't count towards any points."
            rows={[{ label: 'Man of the Match', points: scoring.manOfMatchBonus }]}
          />
        </div>
      </Section>

      <Section title="Trades and locks">
        <RuleList>
          <li>Changes are unlimited until the season schedule is out and your squad is full.</li>
          <li>
            After that you get {trades.freeTradesPerRound} free trades each round. Unused ones carry over, up to{' '}
            {trades.maxBankedFreeTrades} saved. When you run out, you can&apos;t trade until the next round.
          </li>
          <li>You get {trades.playoffTradeAllowance} trades in total for the playoffs. Saved trades don&apos;t carry in.</li>
          <li>Once a real team&apos;s lock time passes, you can&apos;t trade its players in or out.</li>
          <li>Your opponent&apos;s squad stays hidden until your matchup has been scored.</li>
        </RuleList>
      </Section>

      {trades.priceChanges && (
        <Section title="Player prices">
          <RuleList>
            <li>
              Prices change after each round. Only players who played in that round move, by up to{' '}
              {PRICE_MOVE_RULES.maxChange} credit.
            </li>
            <li>
              A price goes up when a player&apos;s last {PRICE_MOVE_RULES.recentMatches} matches beat what their
              price expects, and down when they fall short. A 6-credit player is expected to average about{' '}
              {Math.round(expectedPoints(6))} points a match, and a 12-credit player about{' '}
              {Math.round(expectedPoints(12))}.
            </li>
            <li>Prices stay between {PRICE_MOVE_RULES.minPrice} and {PRICE_MOVE_RULES.maxPrice} credits.</li>
            <li>
              Your squad always counts at today&apos;s prices, so a player who rises uses up more of your cap.
              Trading them out frees up their new, higher price.
            </li>
            <li>
              If rising prices push you over the cap, you keep your squad and still score. Until you&apos;re back
              under, each player you bring in must cost no more than the one going out.
            </li>
          </RuleList>
        </Section>
      )}

      <Section title="Standings and playoffs">
        <RuleList>
          <li>
            Win: {STANDINGS_POINTS.win} points. Draw: {STANDINGS_POINTS.draw} point. Loss: {STANDINGS_POINTS.loss}{' '}
            points. Teams level on points are split by wins, then by total fantasy points.
          </li>
          <li>The top {MIN_PLAYOFF_TEAMS} teams in the standings go to the playoffs.</li>
          <li>Qualifier 1: 1st plays 2nd. The winner goes straight to the final.</li>
          <li>Eliminator: 3rd plays 4th. The loser is out.</li>
          <li>Qualifier 2: the Qualifier 1 loser plays the Eliminator winner for the other place in the final.</li>
          <li>If a playoff matchup is tied, the team that finished higher in the standings wins.</li>
        </RuleList>
      </Section>
    </div>
  );
}
