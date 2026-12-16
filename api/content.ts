import { neon } from '@neondatabase/serverless';
import { randomBytes } from 'node:crypto';
import { activateLeadership, validateManagementChange, type CmsDocument } from '../src/utils/adminManagement.js';
import { hasPermission, type AdminUserPublic } from '../src/utils/accessControl.js';
import { getSessionUser, isSameOrigin, parseBody, type ApiRequestLike, type ApiResponseLike } from './_session.js';
import {
  apiError, applyContentChanges, isRecord, projectAdminContent, projectPublicContent,
  saveContentVersion, type ContentDocument,
  validateContentShape,
  type QueryExecutor,
} from './_content.js';
import { readContent } from './_contentStore.js';

export function prepareContentWrite(
  previous: ContentDocument, body: Record<string, unknown>, user: AdminUserPublic, date: string,
): ContentDocument {
  if (!Object.hasOwn(body, 'version') || (body.version !== null && (typeof body.version !== 'string' || !body.version))) {
    throw new Error('400: Versi konten wajib disertakan.');
  }
  if (body.operation !== undefined) {
    if (body.operation !== 'activateLeadership' || Object.keys(body).some((key) => !['operation', 'version'].includes(key))) {
      throw new Error('400: Operasi tidak valid.');
    }
    if (!hasPermission(user, 'kepengurusan', 'edit')) throw new Error('403: Tidak memiliki izin aktivasi.');
    try {
      return {
        ...previous,
        ...activateLeadership(previous as unknown as CmsDocument, date),
      };
    } catch {
      throw new Error('400: Draf kepengurusan tidak dapat diaktifkan. Periksa periode, pengurus, dan referensinya.');
    }
  }
  if (Object.keys(body).some((key) => !['changes', 'version'].includes(key)) || !isRecord(body.changes)) {
    throw new Error('400: Kirim perubahan kolom, bukan dokumen lengkap.');
  }
  validateContentShape(body.changes);
  const next = applyContentChanges(previous, body.changes, user);
  try {
    validateManagementChange(previous as unknown as CmsDocument, next as unknown as CmsDocument);
  } catch {
    throw new Error('400: Perubahan tidak valid. Periksa data, referensi master, dan arsip kepengurusan.');
  }
  return next;
}

export function createContentHandler(dependencies: {
  getUser?: typeof getSessionUser;
  read?: typeof readContent;
  sql?: QueryExecutor;
} = {}) {
  return async function handler(req: ApiRequestLike, res: ApiResponseLike) {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ error: 'Method not allowed' });
    }
    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
      const content = await (dependencies.read ?? readContent)(true);
      return res.status(200).json({ source: content.source, data: projectPublicContent(content.data) });
    }
    res.setHeader('Cache-Control', 'no-store');
    if (!isSameOrigin(req)) return res.status(403).json({ error: 'Permintaan tidak sah.' });
    try {
      const user = await (dependencies.getUser ?? getSessionUser)(req);
      if (!user) return res.status(401).json({ error: 'Silakan masuk dulu.' });
      const sql = dependencies.sql ?? (process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null);
      if (!sql) return res.status(503).json({ error: 'Server belum dikonfigurasi.' });
      const body = parseBody(req);
      if (!Object.hasOwn(body, 'version') || body.version !== null &&
          (typeof body.version !== 'string' || !body.version)) throw new Error('400: Versi konten wajib disertakan.');
      const current = await (dependencies.read ?? readContent)();
      if (body.version !== current.version) throw new Error('409: Konten telah berubah. Muat ulang sebelum menyimpan.');
      const next = prepareContentWrite(current.data, body, user, new Date().toISOString().slice(0, 10));
      next.auditLogs = [
        ...(Array.isArray(current.data.auditLogs) ? current.data.auditLogs : []),
        {
          id: randomBytes(16).toString('hex'), actor: user.name, role: user.role,
          action: body.operation === 'activateLeadership' ? 'Aktivasi kepengurusan' : 'Perubahan konten',
          targetEntity: 'CMS', targetTitle: body.operation ?? Object.keys(body.changes as object).join(', '),
          timestamp: new Date().toISOString(),
        },
      ];
      const version = await saveContentVersion(sql, next, body.version as string | null);
      return res.status(200).json({ source: 'neon', saved: true, version, data: projectAdminContent(next, user) });
    } catch (error) {
      const safe = apiError(error);
      return res.status(safe.status).json({ error: safe.error });
    }
  };
}

export default createContentHandler();
