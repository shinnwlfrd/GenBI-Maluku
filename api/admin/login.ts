import {
  ApiRequestLike,
  ApiResponseLike,
  isAdminConfigured,
  isSameOrigin,
  loginRateLimit,
  parseBody,
  recordLoginFailure,
  recordLoginSuccess,
  setSessionCookie,
  authenticateUser,
} from '../_session.js';
import { publicUser } from '../_users.js';

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  res.setHeader('Cache-Control', 'no-store');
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
  const { password, username = '' } = parseBody(req);
  try {
    const user = await authenticateUser(username, password);
    if (!user) {
      recordLoginFailure(req);
      return res.status(401).json({ error: 'Nama pengguna atau kata sandi salah.' });
    }
    recordLoginSuccess(req);
    setSessionCookie(res, req, user);
    return res.status(200).json({ loggedIn: true, user: publicUser(user) });
  } catch {
    return res.status(503).json({ error: 'Layanan masuk tidak tersedia.' });
  }
}
