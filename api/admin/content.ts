import { getSessionUser, type ApiRequestLike, type ApiResponseLike } from '../_session.js';
import { apiError, projectAdminContent } from '../_content.js';
import { readContent } from '../_contentStore.js';

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const user = await getSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Silakan masuk dulu.' });
    const content = await readContent();
    return res.status(200).json({ ...content, data: projectAdminContent(content.data, user) });
  } catch (error) {
    const safe = apiError(error);
    return res.status(safe.status).json({ error: safe.error });
  }
}
