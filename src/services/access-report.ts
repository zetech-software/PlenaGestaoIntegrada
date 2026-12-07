import { supabase } from "@/integrations/supabase/client";
import { roleLabels, type AppRole } from "@/services/permissions";

export interface AccessRow {
  userId: string;
  name: string;
  email: string;
  tenantId: string | null;
  tenantName: string;
  roles: string[];
  loginsTotal: number;
  logins30d: number;
  loginsToday: number;
  lastLoginAt: string | null;
  lastSeenOn: string | null;
  seenToday: boolean;
}
export type AccessFilter = "todos" | "hoje" | "ausentes" | "nunca";

interface ReportRow {
  user_id: string;
  full_name: string;
  email: string;
  tenant_id: string | null;
  tenant_name: string | null;
  roles: string[] | null;
  logins_total: number;
  logins_30d: number;
  logins_today: number;
  last_login_at: string | null;
  last_seen_on: string | null;
  seen_today: boolean;
}

export function accessRowFromReport(r: ReportRow): AccessRow {
  return {
    userId: r.user_id,
    name: r.full_name || r.email,
    email: r.email,
    tenantId: r.tenant_id,
    tenantName: r.tenant_name ?? "Plataforma",
    roles: (r.roles ?? []).map((role) => roleLabels[role as AppRole] ?? role),
    loginsTotal: r.logins_total,
    logins30d: r.logins_30d,
    loginsToday: r.logins_today,
    lastLoginAt: r.last_login_at,
    lastSeenOn: r.last_seen_on,
    seenToday: r.seen_today,
  };
}

/** Registra o acesso do dia e, quando a pessoa acabou de digitar a senha, conta um login. */
export async function recordAccess(login: boolean): Promise<void> {
  // O acompanhamento nunca pode impedir a entrada no sistema.
  try {
    await supabase.rpc("record_access", { _login: login });
  } catch {
    /* sem efeito para o usuário */
  }
}

export async function loadAccessReport(): Promise<AccessRow[]> {
  const { data, error } = await supabase.rpc("access_report");
  if (error) throw new Error("Não foi possível carregar os acessos.");
  return (data ?? []).map(accessRowFromReport);
}

export function summarizeAccess(rows: AccessRow[]) {
  return {
    people: rows.length,
    seenToday: rows.filter((r) => r.seenToday).length,
    loginsToday: rows.reduce((n, r) => n + r.loginsToday, 0),
    logins30d: rows.reduce((n, r) => n + r.logins30d, 0),
    never: rows.filter((r) => !r.lastSeenOn).length,
  };
}

export function filterAccess(
  rows: AccessRow[],
  f: { query: string; tenantId: string; show: AccessFilter },
): AccessRow[] {
  const q = f.query.trim().toLowerCase();
  return rows.filter((r) => {
    if (f.tenantId !== "todos" && (r.tenantId ?? "plataforma") !== f.tenantId) return false;
    if (f.show === "hoje" && !r.seenToday) return false;
    if (f.show === "ausentes" && r.seenToday) return false;
    if (f.show === "nunca" && r.lastSeenOn) return false;
    if (!q) return true;
    return [r.name, r.email, r.tenantName].some((v) => v.toLowerCase().includes(q));
  });
}

export function lastSeenText(r: AccessRow, formatDay: (iso: string) => string): string {
  if (r.seenToday) return "Entrou hoje";
  if (r.lastSeenOn) return `Último acesso em ${formatDay(r.lastSeenOn)}`;
  return "Nunca entrou";
}
