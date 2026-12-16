import { neon } from '@neondatabase/serverless';
import { normalizeCmsDocument } from '../src/utils/adminManagement.js';
import { isRecord, type ContentDocument } from './_content.js';

export function bundledContent(): ContentDocument {
  return normalizeCmsDocument({}) as unknown as ContentDocument;
}

export async function readContent(fallbackOnError = false): Promise<{
  source: 'neon' | 'bundled'; data: ContentDocument; version: string | null;
}> {
  if (!process.env.DATABASE_URL) return { source: 'bundled', data: bundledContent(), version: null };
  try {
    const rows = await neon(process.env.DATABASE_URL).query(
      'SELECT data, updated_at::text AS version FROM site_content WHERE id = 1', [],
    );
    if (!rows.length) return { source: 'bundled', data: bundledContent(), version: null };
    if (!isRecord(rows[0].data)) throw new Error('Invalid stored document');
    return {
      source: 'neon',
      data: { ...rows[0].data, ...normalizeCmsDocument(rows[0].data) },
      version: rows[0].version,
    };
  } catch (error) {
    if (!fallbackOnError) throw error;
    return { source: 'bundled', data: bundledContent(), version: null };
  }
}
