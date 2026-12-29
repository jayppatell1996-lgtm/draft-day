-- Team participation flag: admin selects which registered teams join the H2H season.

ALTER TABLE fantasy_teams
  ADD COLUMN IF NOT EXISTS participating BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_fantasy_teams_league_participating
  ON fantasy_teams (league_id, participating);
