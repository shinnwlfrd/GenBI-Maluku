import {
  ApiRequestLike,
  ApiResponseLike,
  clearSessionCookie,
} from '../_session.js';

// POST /api/admin/logout -> clears the session cookie
export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  clearSessionCookie(res, req);
  return res.status(200).json({ loggedIn: false });
}
