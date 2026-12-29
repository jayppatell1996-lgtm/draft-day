import { getServerAuthSession } from './getServerAuthSession';

import { findUserById } from './users';

export async function requireAdmin(req, res) {
  const session = await getServerAuthSession(req, res);
  if (!session?.user?.teamId) {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }

  const dbUser = await findUserById(session.user.id);
  if (!dbUser?.isAdmin) {
    res.status(403).json({ error: 'Admin only' });
    return null;
  }

  return {
    ...session,
    user: {
      ...session.user,
      isAdmin: true,
    },
  };
}
