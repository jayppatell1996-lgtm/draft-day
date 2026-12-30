import Head from 'next/head';
import LeagueStandings from '../components/LeagueStandings';
import { pageTitle } from '../lib/branding';

export default function StandingsPage() {
  return (
    <>
      <Head>
        <title>{pageTitle('Standings')}</title>
      </Head>
      <div className="app-shell min-h-[calc(100vh-3.5rem)]">
        <div className="border-b border-white/10 bg-surface-900/50">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-400">Head-to-head</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">League Standings</h1>
            <p className="mt-2 text-sm text-zinc-400">Everyone plays everyone once · Win 2 · Draw 1 · Loss 0</p>
          </div>
        </div>
        <LeagueStandings />
      </div>
    </>
  );
}
