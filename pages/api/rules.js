import { getServerAuthSession } from '../../lib/getServerAuthSession';
import { getLeagueSettings } from '../../lib/leagueSettings';
import { getScoringConfig } from '../../lib/scoringConfig';
import { getSquadStructureAdmin } from '../../lib/squadStructureConfig';
import { getTradeRulesConfig } from '../../lib/tradeRulesConfig';

/** Current league rules for the /rules page. */
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const session = await getServerAuthSession(req, res);
    if (!session?.user?.teamId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const [league, structure, trades, scoring] = await Promise.all([
      getLeagueSettings(),
      getSquadStructureAdmin(),
      getTradeRulesConfig(),
      getScoringConfig(),
    ]);
    if (!league) {
      return res.status(404).json({ error: 'League not found' });
    }

    return res.status(200).json({
      salaryCap: league.salaryCap,
      structure,
      trades: trades.rules,
      scoring: scoring.config,
    });
  } catch (err) {
    console.error('GET /api/rules:', err);
    return res.status(500).json({ error: 'Failed to load rules' });
  }
}
