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
  new.updated_at = greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end;
$$ language plpgsql;

drop trigger if exists site_content_touch on site_content;
create trigger site_content_touch
  before update on site_content
  for each row execute function touch_site_content_updated_at();

-- Additive admin modernization migration: apply this schema before using named
-- accounts. No accounts are seeded; ADMIN_PASSWORD remains the bootstrap login.
create table if not exists admin_users (
  id text primary key check (id <> 'bootstrap'),
  username text not null unique check (
    username = lower(username) and username ~ '^[a-z0-9][a-z0-9._-]{2,63}$'
    and username not in ('admin', 'bootstrap')
  ),
  name text not null,
  password_hash text not null,
  role text not null check (role in (
    'Super Admin', 'Admin Konten', 'Editor', 'Author', 'Media Manager',
    'Event Coordinator', 'Viewer/Auditor'
  )),
  active boolean not null default true,
  permissions jsonb not null default '{}'::jsonb check (jsonb_typeof(permissions) = 'object'),
  session_version integer not null default 1 check (session_version > 0)
);

-- Reapply this function when upgrading: the locked revision check prevents stale
-- edits/deletes, including a stale browser edit restoring a disabled account.
create or replace function manage_admin_user(
  actor_id text, operation text, target_id text, input jsonb
) returns jsonb language plpgsql as $$
declare
  previous admin_users%rowtype;
  result admin_users%rowtype;
begin
  lock table admin_users in share row exclusive mode;
  if target_id = 'bootstrap' then
    raise exception '400: Akun bootstrap tidak dapat diubah.';
  end if;
  if operation = 'create' then
    insert into admin_users (id, username, name, password_hash, role, active, permissions)
    values (target_id, input->>'username', input->>'name', input->>'password_hash',
            input->>'role', (input->>'active')::boolean, input->'permissions')
    returning * into result;
  elsif operation in ('update', 'delete') then
    select * into previous from admin_users where id = target_id;
    if not found then raise exception '404: Akun tidak ditemukan.'; end if;
    if jsonb_typeof(input->'expected_revision') is distinct from 'number'
      or (input->>'expected_revision') !~ '^[1-9][0-9]*$' then
      raise exception '400: Revisi akun wajib berupa bilangan bulat positif.';
    end if;
    if (input->>'expected_revision')::numeric is distinct from previous.session_version::numeric then
      raise exception '409: Akun telah berubah. Muat ulang sebelum menyimpan.';
    end if;
    if actor_id = target_id and (
      operation = 'delete' or not (input->>'active')::boolean or input->>'role' <> 'Super Admin'
    ) then raise exception '400: Tidak dapat mengunci akun sendiri.'; end if;
    if previous.active and previous.role = 'Super Admin' and (
      operation = 'delete' or not (input->>'active')::boolean or input->>'role' <> 'Super Admin'
    ) and (select count(*) from admin_users where active and role = 'Super Admin') <= 1 then
      raise exception '400: Super Admin aktif terakhir tidak dapat dihapus atau dinonaktifkan.';
    end if;
    if operation = 'delete' then
      delete from admin_users where id = target_id;
      return null;
    end if;
    update admin_users set
      username = input->>'username', name = input->>'name', role = input->>'role',
      active = (input->>'active')::boolean, permissions = input->'permissions',
      password_hash = coalesce(input->>'password_hash', previous.password_hash),
      session_version = session_version + 1
    where id = target_id returning * into result;
  else raise exception '400: Aksi tidak valid.';
  end if;
  return jsonb_build_object(
    'id', result.id, 'username', result.username, 'name', result.name,
    'role', result.role, 'active', result.active, 'permissions', result.permissions,
    'revision', result.session_version
  );
end;
$$;
