import Head from 'next/head';
import LeagueRules from '../components/LeagueRules';
import { pageTitle } from '../lib/branding';

export default function Rules() {
  return (
    <>
      <Head>
        <title>{pageTitle('Rules')}</title>
        <meta name="description" content="League rules and scoring" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="app-shell min-h-[calc(100vh-3.5rem)]">
        <div className="border-b border-white/10 bg-surface-900/50">
          <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-400">League guide</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">Rules & scoring</h1>
          </div>
        </div>

        <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          <LeagueRules />
        </main>
      </div>
    </>
  );
}
