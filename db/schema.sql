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

-- Expiry, password, hidden preview and reports. Safe to run again. Run BEFORE deploying.
ALTER TABLE links ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS password_hash TEXT,
  ADD COLUMN IF NOT EXISTS hide_preview BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS reports (id BIGSERIAL PRIMARY KEY, code TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mendekin_app') THEN
    GRANT INSERT ON reports TO mendekin_app;
    GRANT USAGE ON SEQUENCE reports_id_seq TO mendekin_app;
  END IF;
END $$;

-- Developer API and webhooks. Safe to run again. Run BEFORE deploying.
CREATE TABLE IF NOT EXISTS api_keys (id BIGSERIAL PRIMARY KEY, key_hash TEXT NOT NULL UNIQUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), revoked_at TIMESTAMPTZ);
CREATE TABLE IF NOT EXISTS webhooks (id BIGSERIAL PRIMARY KEY, api_key_id BIGINT NOT NULL REFERENCES api_keys(id), url TEXT NOT NULL, secret TEXT NOT NULL, UNIQUE (api_key_id, url));
ALTER TABLE links ADD COLUMN IF NOT EXISTS api_key_id BIGINT;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mendekin_app') THEN
    GRANT SELECT, INSERT ON api_keys TO mendekin_app;
    GRANT UPDATE (revoked_at) ON api_keys TO mendekin_app;
    GRANT SELECT, INSERT, DELETE ON webhooks TO mendekin_app;
    GRANT UPDATE (disabled) ON links TO mendekin_app;
    GRANT USAGE ON SEQUENCE api_keys_id_seq, webhooks_id_seq TO mendekin_app;
  END IF;
END $$;
