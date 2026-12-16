import type { AdminRole } from '../types';

export const ADMIN_PAGES = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'berita', label: 'Berita' },
  { id: 'divisi-program', label: 'Divisi & Program' },
  { id: 'beasiswa', label: 'Beasiswa' },
  { id: 'pengurus', label: 'Pengurus' },
  { id: 'media', label: 'Media' },
  { id: 'pelanggan', label: 'Pelanggan' },
  { id: 'audit', label: 'Audit' },
  { id: 'master', label: 'Master Data' },
  { id: 'kepengurusan', label: 'Kepengurusan' },
  { id: 'users', label: 'Pengguna' },
  { id: 'agenda', label: 'Agenda' },
] as const;

export type AdminPage = (typeof ADMIN_PAGES)[number]['id'];
export type PermissionAction = 'view' | 'create' | 'edit' | 'delete';
export type UserPermissions = Partial<Record<AdminPage, PermissionAction[]>>;

export interface AdminUserPublic {
  id: string;
  username: string;
  name: string;
  role: AdminRole;
  active: boolean;
  permissions: UserPermissions;
  revision?: number;
}

export function hasPermission(
  user: Pick<AdminUserPublic, 'role' | 'permissions'> & { active?: boolean } | null | undefined,
  page: AdminPage,
  action: PermissionAction,
): boolean {
  if (!user || user.active === false) return false;
  return user.role === 'Super Admin' || user.permissions[page]?.includes(action) === true;
}
