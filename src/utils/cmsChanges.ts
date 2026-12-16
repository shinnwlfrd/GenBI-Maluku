const editableSections = ['posts', 'programs', 'divisions', 'orgUnits', 'events', 'galleryAlbums', 'members',
  'scholarship', 'partners', 'stats', 'subscribers', 'masterData', 'leadership'] as const;

export function cmsChanges(previous: object, next: object): Record<string, unknown> {
  const before = previous as Record<string, unknown>;
  const after = next as Record<string, unknown>;
  return Object.fromEntries(editableSections
    .filter(key => JSON.stringify(before[key]) !== JSON.stringify(after[key]))
    .map(key => [key, after[key]]));
}
