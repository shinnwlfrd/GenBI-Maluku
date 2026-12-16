import { EditorialStatus, PostItem } from '../types';

export function setPostStatuses(posts: PostItem[], ids: string[], status: EditorialStatus): PostItem[] {
  const selected = new Set(ids);
  return posts.map(post => selected.has(post.id) ? { ...post, status } : post);
}
