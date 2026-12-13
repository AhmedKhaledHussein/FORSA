export const ADMIN_PAGE_PERMISSIONS = Object.freeze({
  admin: 'dashboard.view',
  'admin-opportunities': 'opportunities.manage',
  'admin-review': 'opportunities.review',
  'admin-categories': 'catalog.manage',
  'admin-organizations': 'catalog.manage',
  'admin-countries': 'catalog.manage',
  'admin-skills': 'catalog.manage',
  'admin-languages': 'catalog.manage',
  'admin-education': 'catalog.manage',
  'admin-majors': 'catalog.manage',
  'admin-sources': 'sources.manage',
  'admin-courses': 'opportunities.manage',
  'admin-eligibility': 'eligibility.manage',
  'admin-matching': 'matching.manage',
  'admin-analytics': 'analytics.view',
  'admin-quality': 'quality.view',
  'admin-users': 'users.view',
  'admin-roles': 'roles.manage',
  'admin-permissions': 'roles.manage',
  'admin-homepage': 'cms.manage',
  'admin-reports': 'reports.manage',
  'admin-audit': 'audit.view',
  'admin-notifications': 'notifications.manage',
  'admin-health': 'system.view',
  'admin-settings': 'system.manage'
});

export function permissionForAdminPage(page, role = 'user') {
  if (page === 'admin-opportunities' && role === 'editor') return 'opportunities.edit_own';
  return ADMIN_PAGE_PERMISSIONS[page] || null;
}

export function canAccessAdminPage(page, role = 'user', permissions = []) {
  if (!page?.startsWith('admin')) return true;
  if (page === 'admin-permissions') return role === 'super_admin';
  if (role === 'super_admin') return true;
  if (role === 'editor' && page !== 'admin-opportunities') return false;
  const permission = permissionForAdminPage(page, role);
  return Boolean(permission && Array.isArray(permissions) && permissions.includes(permission));
}
