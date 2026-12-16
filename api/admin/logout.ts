import {
  ApiRequestLike,
  ApiResponseLike,
  clearSessionCookie,
  isSameOrigin,
} from '../_session.js';

// POST /api/admin/logout -> clears the session cookie
export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Permintaan tidak sah.' });
  clearSessionCookie(res, req);
  return res.status(200).json({ loggedIn: false });
}
