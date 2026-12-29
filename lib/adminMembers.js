import { getPool } from './db';
import { DEFAULT_LEAGUE_ID } from './constants';
import { scheduleExists } from './h2hLeague';
import { MIN_H2H_TEAMS } from './roundRobin';

export async function listLeagueMembers(leagueId = DEFAULT_LEAGUE_ID) {
  const pool = getPool();
  const hasSchedule = await scheduleExists(leagueId);

  const { rows } = await pool.query(
    `SELECT
       t.id AS team_id,
       t.name AS team_name,
       t.participating,
       t.created_at AS team_created_at,
       u.id AS user_id,
       u.email,
       u.is_admin,
       u.created_at AS user_created_at
     FROM fantasy_teams t
     LEFT JOIN league_users u ON u.team_id = t.id
     WHERE t.league_id = $1
     ORDER BY t.created_at ASC, t.name ASC`,
    [leagueId]
  );

  const members = rows.map((row) => ({
    teamId: row.team_id,
    teamName: row.team_name,
    participating: row.participating,
    teamCreatedAt: row.team_created_at,
    userId: row.user_id,
    email: row.email,
    isAdmin: Boolean(row.is_admin),
    userCreatedAt: row.user_created_at,
  }));

  return {
    members,
    adminCount: members.filter((m) => m.isAdmin).length,
    participatingCount: members.filter((m) => m.participating).length,
    registeredCount: members.length,
    scheduleLocked: hasSchedule,
  };
}

async function countLeagueAdmins(leagueId, client = getPool()) {
  const { rows } = await client.query(
    `SELECT COUNT(*)::int AS count
     FROM league_users u
     JOIN fantasy_teams t ON t.id = u.team_id
     WHERE t.league_id = $1 AND u.is_admin = TRUE`,
    [leagueId]
  );
  return rows[0].count;
}

export async function setUserAdmin(
  { targetUserId, isAdmin },
  leagueId = DEFAULT_LEAGUE_ID
) {
  if (!targetUserId) {
    throw new Error('User id is required');
  }

  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT u.id, u.is_admin, t.league_id
     FROM league_users u
     JOIN fantasy_teams t ON t.id = u.team_id
     WHERE u.id = $1 AND t.league_id = $2`,
    [targetUserId, leagueId]
  );

  const target = rows[0];
  if (!target) {
    throw new Error('User not found in this league');
  }

  const nextAdmin = Boolean(isAdmin);
  if (target.is_admin === nextAdmin) {
    return { userId: target.id, isAdmin: nextAdmin };
  }

  if (!nextAdmin) {
    const adminCount = await countLeagueAdmins(leagueId);
    if (adminCount <= 1) {
      throw new Error('Cannot remove the last league admin');
    }
  }

  await pool.query(
    `UPDATE league_users SET is_admin = $1 WHERE id = $2`,
    [nextAdmin, targetUserId]
  );

  return { userId: targetUserId, isAdmin: nextAdmin };
}

export async function setTeamParticipating(
  { teamId, participating },
  leagueId = DEFAULT_LEAGUE_ID
) {
  if (!teamId) {
    throw new Error('Team id is required');
  }

  if (await scheduleExists(leagueId)) {
    throw new Error('Reset the H2H schedule before changing team participation');
  }

  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT id, participating FROM fantasy_teams WHERE id = $1 AND league_id = $2`,
    [teamId, leagueId]
  );

  const team = rows[0];
  if (!team) {
    throw new Error('Team not found in this league');
  }

  const nextParticipating = Boolean(participating);
  if (team.participating === nextParticipating) {
    return { teamId, participating: nextParticipating };
  }

  if (!nextParticipating) {
    const { rows: counts } = await pool.query(
      `SELECT COUNT(*) FILTER (WHERE participating)::int AS participating,
              COUNT(*)::int AS registered
       FROM fantasy_teams
       WHERE league_id = $1`,
      [leagueId]
    );
    if (counts[0].participating <= MIN_H2H_TEAMS) {
      throw new Error(
        `At least ${MIN_H2H_TEAMS} teams must remain selected for the H2H season`
      );
    }
  }

  await pool.query(
    `UPDATE fantasy_teams SET participating = $1 WHERE id = $2`,
    [nextParticipating, teamId]
  );

  return { teamId, participating: nextParticipating };
}
