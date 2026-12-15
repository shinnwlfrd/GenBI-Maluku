import {
  ApiRequestLike,
  ApiResponseLike,
  hasValidSession,
  isAdminConfigured,
} from '../_session.js';

// GET /api/admin/me -> { loggedIn, configured }
export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    configured: isAdminConfigured(),
    loggedIn: hasValidSession(req),
  });
}
