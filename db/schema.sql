-- GenBI Maluku — Neon Postgres schema
-- Run once in the Neon SQL editor (or via psql "$DATABASE_URL" -f db/schema.sql).
--
-- Design choice: the whole editable CMS document lives in a single JSONB row.
-- This matches the app's current state shape (posts, programs, members,
-- scholarship, gallery, subscribers, audit logs) and keeps the admin panel and
-- the public pages in sync with zero mapping code. Normalize into per-entity
-- tables only when write traffic or per-row queries outgrow this.
--
-- Writes from the browser go through /api/content (serverless, DATABASE_URL is
-- server-only). Never expose DATABASE_URL as a VITE_* variable.

create table if not exists site_content (
  id         int primary key check (id = 1),  -- singleton row
  data       jsonb not null,                  -- full CMS document (see scripts/export-seed.ts)
  updated_at timestamptz not null default now()
);

-- Keep updated_at honest on every write through the API.
create or replace function touch_site_content_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists site_content_touch on site_content;
create trigger site_content_touch
  before update on site_content
  for each row execute function touch_site_content_updated_at();
