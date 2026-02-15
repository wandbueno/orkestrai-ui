/**
 * Role helpers for dashboard and admin access control.
 * Profissionais (ADMIN, PROFISSIONAL_SAUDE, ATENDENTE) see dashboard sidebar.
 * Only ADMIN can access organization management, users, logs, and config actions.
 */

const DASHBOARD_SIDEBAR_ROLES = ['ADMIN', 'PROFISSIONAL_SAUDE', 'ATENDENTE'] as const;

export function shouldShowDashboardSidebar(role: string | null | undefined): boolean {
  if (!role) return false;
  return (DASHBOARD_SIDEBAR_ROLES as readonly string[]).includes(role);
}

export function isAdmin(role: string | null | undefined): boolean {
  if (!role) return false;
  return role === 'ADMIN';
}
