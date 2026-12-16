import {
  ApiRequestLike,
  ApiResponseLike,
  getSessionUser,
  isAdminConfigured,
} from '../_session.js';

// GET /api/admin/me -> { loggedIn, configured }
export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  res.setHeader('Cache-Control', 'no-store');
  try {
    const user = await getSessionUser(req);
    return res.status(200).json({ configured: isAdminConfigured(), loggedIn: Boolean(user), user });
  } catch {
    return res.status(503).json({ error: 'Layanan sesi tidak tersedia.' });
  }
}
