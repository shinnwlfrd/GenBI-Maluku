import { neon } from '@neondatabase/serverless';
import {
  ApiRequestLike,
  ApiResponseLike,
  hasValidSession,
  isSameOrigin,
  parseBody,
} from './_session.js';
import {
  INITIAL_POSTS,
  INITIAL_PROGRAMS,
  INITIAL_DIVISIONS,
  INITIAL_ORG_UNITS,
  INITIAL_EVENTS,
  INITIAL_GALLERY_ALBUMS,
  INITIAL_MEMBERS,
  INITIAL_SCHOLARSHIP,
  INITIAL_PARTNERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_IMPACT_STATS,
  INITIAL_NEWSLETTER_SUBSCRIBERS,
} from '../src/utils/cmsLogic.js';

const BUNDLED_DATA = {
  posts: INITIAL_POSTS,
  programs: INITIAL_PROGRAMS,
  divisions: INITIAL_DIVISIONS,
  orgUnits: INITIAL_ORG_UNITS,
  events: INITIAL_EVENTS,
  galleryAlbums: INITIAL_GALLERY_ALBUMS,
  members: INITIAL_MEMBERS,
  scholarship: INITIAL_SCHOLARSHIP,
  partners: INITIAL_PARTNERS,
  auditLogs: INITIAL_AUDIT_LOGS,
  stats: INITIAL_IMPACT_STATS,
  subscribers: INITIAL_NEWSLETTER_SUBSCRIBERS,
};

// GET  /api/content — full CMS document for the public pages + admin panel.
// POST /api/content — persist the CMS document to Neon (admin session only).
// Source priority: Neon Postgres (DATABASE_URL set) -> bundled seed data.
// The site must never hard-fail because the database is unreachable, so any
// Neon error on GET falls back to the bundled data and reports `source`.
export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  if (req.method === 'POST') {
    return handlePost(req, res);
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader(
    'Cache-Control',
    'public, s-maxage=60, stale-while-revalidate=300'
  );

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return res.status(200).json({ source: 'bundled', data: BUNDLED_DATA });
  }

  try {
    const sql = neon(databaseUrl);
    const rows =
      await sql`SELECT data, updated_at FROM site_content WHERE id = 1`;
    if (rows.length > 0) {
      return res.status(200).json({
        source: 'neon',
        updatedAt: rows[0].updated_at,
        data: rows[0].data,
      });
    }
    return res.status(200).json({
      source: 'bundled',
      data: BUNDLED_DATA,
    });
  } catch (error) {
    console.error('[api/content] Neon read failed, serving bundled data:', error);
    return res.status(200).json({
      source: 'bundled-fallback',
      data: BUNDLED_DATA,
    });
  }
}

// POST — admin-only write. Requires the httpOnly session cookie set by
// /api/admin/login. Body: { data: { posts: [...], scholarship: {...}, ... } }
async function handlePost(req: ApiRequestLike, res: ApiResponseLike) {
  res.setHeader('Cache-Control', 'no-store');
  if (!isSameOrigin(req)) {
    return res.status(403).json({ error: 'Permintaan tidak sah.' });
  }
  if (!hasValidSession(req)) {
    return res
      .status(401)
      .json({ error: 'Tidak ada sesi admin yang valid. Silakan masuk dulu.' });
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return res.status(503).json({ error: 'Server belum dikonfigurasi.' });
  }
  const body = parseBody(req);
  const data = body.data as Record<string, unknown> | undefined;
  if (
    !data ||
    !Array.isArray(data.posts) ||
    typeof data.scholarship !== 'object' ||
    data.scholarship === null
  ) {
    return res
      .status(400)
      .json({ error: 'Payload tidak valid: wajib ada data.posts[] dan data.scholarship{}.' });
  }
  try {
    const sql = neon(databaseUrl);
    const rows = await sql.query(
      `INSERT INTO site_content (id, data) VALUES (1, $1::jsonb)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
       RETURNING updated_at`,
      [JSON.stringify(data)]
    );
    return res.status(200).json({
      source: 'neon',
      saved: true,
      updatedAt: rows[0]?.updated_at ?? null,
    });
  } catch (error) {
    console.error('[api/content] Neon write failed:', error);
    return res.status(502).json({
      error: 'Gagal menyimpan perubahan.',
    });
  }
}
