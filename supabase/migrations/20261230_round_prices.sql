-- Prices set by a round's results point at that round, so recalculating the round can undo them.

ALTER TABLE player_prices
  ADD COLUMN IF NOT EXISTS round_id UUID REFERENCES rounds(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_player_prices_round
  ON player_prices (round_id)
  WHERE round_id IS NOT NULL;
