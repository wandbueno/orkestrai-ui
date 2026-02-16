/**
 * Role helpers for dashboard and admin access control.
 * Profissionais (ADMIN, PROFISSIONAL_SAUDE, ATENDENTE) see dashboard sidebar.
 * Médico = PROFISSIONAL_SAUDE (cargo "Médico" é posição; role é PROFISSIONAL_SAUDE).
 * Only ADMIN can access organization management, users, logs, and config actions.
 */

const DASHBOARD_SIDEBAR_ROLES = ['ADMIN', 'PROFISSIONAL_SAUDE', 'ATENDENTE'] as const;

export function shouldShowDashboardSidebar(role: string | null | undefined): boolean {
  if (!role) return false;
  const normalized = String(role).toUpperCase();
  return (DASHBOARD_SIDEBAR_ROLES as readonly string[]).some(
    (r) => r.toUpperCase() === normalized
  );
}

export function isAdmin(role: string | null | undefined): boolean {
  if (!role) return false;
  return role === 'ADMIN';
}

/** Admin e recepcionistas podem criar agendamentos; profissionais de saúde apenas visualizam. */
export function canCreateAppointments(role: string | null | undefined): boolean {
  if (!role) return false;
  const r = String(role).toUpperCase();
  return r === 'ADMIN' || r === 'ATENDENTE';
}
