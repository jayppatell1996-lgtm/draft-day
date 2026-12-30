import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { MIN_PLAYOFF_TEAMS } from '../lib/playoffs';
import { HOME_PATH } from '../lib/constants';
import AdminScoringConfig from './AdminScoringConfig';
import AdminLeagueSettings from './AdminLeagueSettings';
import AdminTradeRules from './AdminTradeRules';
import AdminSquadStructure from './AdminSquadStructure';
import AdminLeagueMembers from './AdminLeagueMembers';
import AdminPlayers from './AdminPlayers';
import AdminLockTimes from './AdminLockTimes';
import AdminAudit from './AdminAudit';

export default function AdminPanel() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [bootstrap, setBootstrap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [clearTransfers, setClearTransfers] = useState(false);
  const [roundNumber, setRoundNumber] = useState('1');
  const [scorePayload, setScorePayload] = useState(
    JSON.stringify(
      {
        externalFixtureId: 900001,
        localTeamName: 'Team A',
        visitorTeamName: 'Team B',
        entries: [
          {
            playerId: 'REPLACE_WITH_PLAYER_UUID',
            featuredInXi: true,
            stats: { runs: 45, ballsFaced: 30, fours: 4, sixes: 1 },
          },
        ],
      },
      null,
      2
    )
  );

  useEffect(() => {
    if (status === 'loading') return;
    if (!session?.user?.isAdmin) {
      router.replace(HOME_PATH);
    }
  }, [session, status, router]);

  async function loadBootstrap() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/bootstrap', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load admin data');
      setBootstrap(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (session?.user?.isAdmin) {
      loadBootstrap();
    }
  }, [session?.user?.isAdmin]);

  async function runAction(action) {
    const labels = {
      reset: 'Reset tournament',
      regenerate: 'Regenerate schedule',
    };
    const confirmText =
      action === 'reset'
        ? clearTransfers
          ? 'Reset the H2H schedule AND delete all trade history? Squads are kept.'
          : 'Reset the H2H schedule? Squads and trade logs are kept (round links cleared).'
        : clearTransfers
          ? 'Regenerate schedule and clear all trade history?'
          : 'Regenerate the H2H schedule from current teams?';

    if (!window.confirm(confirmText)) return;

    setBusy(action);
    setError('');
    setMessage('');
    try {
      const endpoint =
        action === 'reset' ? '/api/admin/reset-tournament' : '/api/admin/regenerate-schedule';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clearTransfers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `${labels[action]} failed`);
      setMessage(data.message || 'Done.');
      await loadBootstrap();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  async function submitFixtureScores() {
    setBusy('score');
    setError('');
    setMessage('');
    try {
      const payload = JSON.parse(scorePayload);
      const res = await fetch('/api/admin/score-fixture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roundNumber: Number(roundNumber), ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit fixture scores');
      setMessage(data.message || 'Fixture scores saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  async function startPlayoffs() {
    if (!window.confirm(`Start IPL playoffs from current top-${MIN_PLAYOFF_TEAMS} standings?`)) return;
    setBusy('playoffs');
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/league/init-playoffs', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to start playoffs');
      setMessage(data.message || 'Playoffs started.');
      await loadBootstrap();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  async function recalculateRound() {
    if (!window.confirm(`Recalculate H2H results for round ${roundNumber}?`)) return;
    setBusy('recalc');
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/admin/recalculate-round', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roundNumber: Number(roundNumber) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to recalculate round');
      setMessage(data.message || 'Round recalculated.');
      await loadBootstrap();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-accent-500" />
      </div>
    );
  }

  if (!session?.user?.isAdmin) {
    return null;
  }

  const { league, teams, stats } = bootstrap || {};
  const playoffStatus = league?.playoffStatus;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-400">Admin</p>
          <h1 className="mt-2 text-2xl font-semibold text-white">League controls</h1>
          <p className="mt-2 text-sm text-zinc-400">
            League settings, trade rules, schedule, scoring, and audit tools.
          </p>
        </div>
        <Link href="/standings" className="btn-ghost text-sm">
          ← Standings
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 rounded-lg border border-accent-500/30 bg-accent-500/10 px-4 py-3 text-sm text-accent-200">
          {message}
        </div>
      )}

      {league && (
        <div className="surface-card mb-6 p-4">
          <h2 className="text-sm font-semibold text-white">Current state</h2>
          <dl className="mt-3 grid gap-2 text-sm text-zinc-300 sm:grid-cols-2">
            <div>
              <dt className="text-zinc-500">Season</dt>
              <dd>{league.seasonLabel}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Status</dt>
              <dd className="capitalize">{league.status}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Teams</dt>
              <dd>{league.teamCount}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Schedule</dt>
              <dd>{league.hasSchedule ? 'Live' : 'Not generated'}</dd>
            </div>
            {stats && (
              <>
                <div>
                  <dt className="text-zinc-500">Rounds</dt>
                  <dd>{stats.rounds}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Matchups</dt>
                  <dd>{stats.matchups}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Transfers logged</dt>
                  <dd>{stats.transfers}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Trade log entries</dt>
                  <dd>{stats.trade_log_entries}</dd>
                </div>
              </>
            )}
          </dl>
          {teams?.length > 0 && (
            <p className="mt-4 text-xs text-zinc-500">
              Teams:{' '}
              {teams
                .map((t) => `${t.name}${t.participating === false ? ' (excluded)' : ''}`)
                .join(', ')}
            </p>
          )}
          {league.schedulePlan && !league.hasSchedule && (
            <p className="mt-3 text-xs text-zinc-400">
              Next schedule: {league.schedulePlan.rounds} rounds,{' '}
              {league.schedulePlan.totalMatchups} matchups ({league.teamCount} teams).
            </p>
          )}
        </div>
      )}

      <AdminLeagueMembers
        disabled={Boolean(busy)}
        onMessage={setMessage}
        onError={setError}
        initialData={bootstrap?.members}
      />
      <AdminLeagueSettings
        disabled={Boolean(busy)}
        onMessage={setMessage}
        onError={setError}
        initialSettings={bootstrap?.leagueSettings}
      />
      <AdminTradeRules
        disabled={Boolean(busy)}
        onMessage={setMessage}
        onError={setError}
        initialData={bootstrap?.tradeRules}
      />
      <AdminSquadStructure
        disabled={Boolean(busy)}
        onMessage={setMessage}
        onError={setError}
        initialSlots={bootstrap?.squadStructure?.slots}
      />

      <div className="surface-card mt-6 p-4">
        <h2 className="text-sm font-semibold text-white">Tournament</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Use <strong className="font-medium text-zinc-300">Reset</strong> to clear the current
          H2H schedule so you can test signup → generate again. Squads are never deleted.
        </p>

        <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={clearTransfers}
            onChange={(e) => setClearTransfers(e.target.checked)}
            className="mt-1 rounded border-white/20 bg-surface-950"
          />
          <span>
            Also clear transfer history and reset free-trade banking on all squads
          </span>
        </label>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={Boolean(busy) || !league?.hasSchedule}
            onClick={() => runAction('reset')}
            className="btn-ghost border border-red-500/30 text-red-200 hover:bg-red-500/10"
          >
            {busy === 'reset' ? 'Resetting…' : 'Reset tournament'}
          </button>
          <button
            type="button"
            disabled={Boolean(busy) || (!league?.canGenerateSchedule && !league?.hasSchedule)}
            onClick={() => runAction('regenerate')}
            className="btn-primary"
          >
            {busy === 'regenerate' ? 'Working…' : 'Regenerate schedule'}
          </button>
        </div>

        <ul className="mt-4 list-inside list-disc space-y-1 text-xs text-zinc-500">
          <li>Reset — deletes rounds and matchups; league status returns to draft.</li>
          <li>Regenerate — reset (if needed) then builds a new round-robin from current teams.</li>
          <li>Does not delete fantasy teams, accounts, or squad players.</li>
        </ul>
      </div>

      <div className="surface-card mt-6 p-4">
        <h2 className="text-sm font-semibold text-white">Playoffs</h2>
        <p className="mt-2 text-sm text-zinc-400">
          After the regular season, the top {MIN_PLAYOFF_TEAMS} seeds enter the IPL bracket (Q1, Eliminator, Q2, Final).
          Playoff rounds advance automatically when you recalculate scores.
        </p>
        {playoffStatus && (
          <dl className="mt-3 grid gap-2 text-sm text-zinc-300 sm:grid-cols-2">
            <div>
              <dt className="text-zinc-500">Regular season</dt>
              <dd>
                {playoffStatus.regularSeasonProgress?.completedMatchups ?? 0} /{' '}
                {playoffStatus.regularSeasonProgress?.totalMatchups ?? 0} matchups
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500">Bracket</dt>
              <dd>{playoffStatus.hasPlayoffs ? 'Live' : 'Not started'}</dd>
            </div>
          </dl>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          {playoffStatus?.canStartPlayoffs && (
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={startPlayoffs}
              className="btn-primary"
            >
              {busy === 'playoffs' ? 'Starting…' : 'Start playoffs'}
            </button>
          )}
          {(playoffStatus?.hasPlayoffs || playoffStatus?.canStartPlayoffs) && (
            <Link href="/playoffs" className="btn-ghost text-sm">
              View bracket
            </Link>
          )}
        </div>
        {playoffStatus && !playoffStatus.canStartPlayoffs && !playoffStatus.hasPlayoffs && (
          <p className="mt-3 text-xs text-zinc-500">
            {playoffStatus.needsMoreTeams
              ? `Need at least ${playoffStatus.minPlayoffTeams} teams.`
              : 'Finish all regular-season matchups before starting playoffs.'}
          </p>
        )}
      </div>

      <AdminScoringConfig
        disabled={Boolean(busy)}
        onMessage={setMessage}
        onError={setError}
        initialData={bootstrap?.scoringConfig}
      />

      <div className="surface-card mt-6 p-4">
        <h2 className="text-sm font-semibold text-white">Scoring (testing)</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Submit mock fixture scores, then recalculate the H2H round. Use player UUIDs from your
          squad pool. Run <code className="text-accent-300">npm run migrate-scoring</code> once if
          tables are missing.
        </p>

        <label className="mt-4 block text-sm text-zinc-300">
          H2H round number
          <input
            type="number"
            min={1}
            value={roundNumber}
            onChange={(e) => setRoundNumber(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-surface-950 px-3 py-2 text-sm"
          />
        </label>

        <label className="mt-4 block text-sm text-zinc-300">
          Fixture score JSON
          <textarea
            rows={12}
            value={scorePayload}
            onChange={(e) => setScorePayload(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-surface-950 px-3 py-2 font-mono text-xs"
          />
        </label>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={submitFixtureScores}
            className="btn-primary"
          >
            {busy === 'score' ? 'Saving…' : 'Submit fixture scores'}
          </button>
          <button
            type="button"
            disabled={Boolean(busy) || !league?.hasSchedule}
            onClick={recalculateRound}
            className="btn-ghost"
          >
            {busy === 'recalc' ? 'Working…' : 'Recalculate round'}
          </button>
        </div>
      </div>

      <AdminAudit
        disabled={Boolean(busy)}
        onMessage={setMessage}
        onError={setError}
        initialAudit={bootstrap?.audit}
      />
      <AdminPlayers
        disabled={Boolean(busy)}
        onMessage={setMessage}
        onError={setError}
        initialPlayers={bootstrap?.players?.players}
      />
      <AdminLockTimes
        disabled={Boolean(busy)}
        onMessage={setMessage}
        onError={setError}
        initialData={bootstrap?.lockTimes}
      />
    </div>
  );
}
