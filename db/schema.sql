CREATE TABLE IF NOT EXISTS links (
  id           BIGSERIAL PRIMARY KEY,
  code         TEXT        NOT NULL UNIQUE,
  original_url TEXT        NOT NULL,
  click_count  BIGINT      NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Abuse handling. Run before deploying code that reads this column.
-- To disable a link: UPDATE links SET disabled = true WHERE code = 'the-code';
ALTER TABLE links ADD COLUMN IF NOT EXISTS disabled BOOLEAN NOT NULL DEFAULT false;
