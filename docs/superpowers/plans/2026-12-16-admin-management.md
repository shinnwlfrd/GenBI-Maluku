# Admin Management Implementation Plan

**Goal:** CRUD master data, dashboard, user permissions and safe leadership rollover with public archives.
**Spec:** `docs/admin-modernization-analysis.md`, approved in conversation including public archive visibility.
**Architecture:** Keep the CMS document, add versioned section updates and private user storage. Reuse the existing admin shell and public gallery.

## Constraints
- No production seed, deploy, or destructive migration.
- Permissions enforced server-side. Private user records never in public CMS responses.
- Preserve old documents, photo consent, and historical member snapshots.
- Ruling: implement inline with independent helpers delegated, then integrate and verify in this branch.

## Tasks
- [x] 1. Domain tests and model: flexible masters, core/division/team assignment, referential deletion guards, draft and idempotent rollover.
- [x] 2. Server tests and implementation: users, session identity, permissions, section writes, atomic optimistic versions, public/private projection.
- [x] 3. Integrate admin shell: authenticated loading, dashboard, master CRUD, user CRUD/matrix, leadership draft and activation, assignment forms.
- [x] 4. Integrate public archive and dynamic public filters without losing existing content.
- [x] 5. Run all tests, lint/build, API and browser interaction checks at desktop/mobile; review and fix important findings.

## Review focus
- Last super admin cannot be removed or locked out.
- Concurrent writes return conflict without overwriting newer data.
- Revoked sessions and forbidden direct API requests fail.
- Referenced masters cannot be deleted and renamed labels stay synchronized.
- Activation is atomic and does not publish non-consenting photos.

## Progress
- Implementation and local verification complete on branch `feat/admin-management`; see `docs/admin-management-operations.md`.
- Not yet applied to a live database or deployed; apply `db/schema.sql` (without seed) in the target environment first.
