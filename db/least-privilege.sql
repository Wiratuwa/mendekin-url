-- Run once as the database owner, then put this role's connection string in DATABASE_URL.
-- psql "$OWNER_URL" -v pw='a-long-random-password' -f db/least-privilege.sql
CREATE ROLE mendekin_app LOGIN PASSWORD :'pw';
REVOKE ALL ON links FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO mendekin_app;
GRANT SELECT, INSERT ON links TO mendekin_app;
GRANT UPDATE (click_count) ON links TO mendekin_app;
GRANT USAGE ON SEQUENCE links_id_seq TO mendekin_app;
