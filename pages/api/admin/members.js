import { requireAdmin } from '../../../lib/requireAdmin';
import {
  listLeagueMembers,
  setTeamParticipating,
  setUserAdmin,
} from '../../../lib/adminMembers';

export default async function handler(req, res) {
  const session = await requireAdmin(req, res);
  if (!session) return;

  try {
    if (req.method === 'GET') {
      const data = await listLeagueMembers();
      return res.status(200).json(data);
    }

    if (req.method === 'PUT') {
      const { action, userId, teamId, isAdmin, participating } = req.body ?? {};

      if (action === 'setAdmin') {
        const result = await setUserAdmin({ targetUserId: userId, isAdmin });
        return res.status(200).json({
          message: result.isAdmin ? 'Admin access granted.' : 'Admin access removed.',
          ...result,
        });
      }

      if (action === 'setParticipating') {
        const result = await setTeamParticipating({ teamId, participating });
        return res.status(200).json({
          message: result.participating
            ? 'Team included in the H2H season.'
            : 'Team excluded from the H2H season.',
          ...result,
        });
      }

      return res.status(400).json({ error: 'Unknown action. Use setAdmin or setParticipating.' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('/api/admin/members:', err);
    return res.status(400).json({ error: err.message || 'Failed to update league members' });
  }
}
