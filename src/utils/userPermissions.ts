import type { AdminPage, PermissionAction, UserPermissions } from './accessControl';

export function setUserPermission(
  permissions: UserPermissions,
  page: AdminPage,
  action: PermissionAction,
  checked: boolean,
): UserPermissions {
  if (page === 'users') return { ...permissions, users: [] };
  const current = permissions[page] ?? [];
  const actions = checked
    ? [...new Set<PermissionAction>(['view', ...current, action])]
    : action === 'view'
      ? []
      : current.filter((item) => item !== action);
  return { ...permissions, [page]: actions };
}
