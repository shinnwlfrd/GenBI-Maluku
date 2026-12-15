import {
  ApiRequestLike,
  ApiResponseLike,
  isAdminConfigured,
  isSameOrigin,
  loginRateLimit,
  parseBody,
  passwordMatches,
  recordLoginFailure,
  recordLoginSuccess,
  setSessionCookie,
} from '../_session.js';

// POST /api/admin/login { password } -> httpOnly session cookie
export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!isAdminConfigured()) {
    return res.status(503).json({ error: 'Server belum dikonfigurasi.' });
  }
  if (!isSameOrigin(req)) {
    return res.status(403).json({ error: 'Permintaan tidak sah.' });
  }
  const rate = loginRateLimit(req);
  if (rate.limited) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    return res
      .status(429)
      .json({ error: 'Terlalu banyak percobaan masuk. Coba lagi nanti.' });
  }
  const { password } = parseBody(req);
  if (!passwordMatches(password)) {
    recordLoginFailure(req);
    return res.status(401).json({ error: 'Kata sandi salah.' });
  }
  recordLoginSuccess(req);
  setSessionCookie(res, req);
  return res.status(200).json({ loggedIn: true });
}
