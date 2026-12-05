import { supabase } from "@/integrations/supabase/client";
import { clinicalToday } from "./clinical-date";
import { validateConsent } from "./consent-service";
import type { Consent, ConsentDraft, ConsentService } from "@/types/consent";
import type { AuditDraft, AuditEvent, AuditService } from "@/types/audit";
import type { Tables } from "@/integrations/supabase/types";
const consentRow = (r: Tables<"consents">): Consent => ({
  id: r.id,
  studentId: r.student_id,
  purpose: r.purpose as Consent["purpose"],
  guardian: r.guardian,
  grantedOn: r.granted_on,
  revokedOn: r.revoked_on,
  termVersion: r.term_version,
});
const auditRow = (r: Tables<"audit_log">): AuditEvent => ({
  id: r.id,
  at: r.at,
  userEmail: r.user_email,
  role: r.role,
  action: r.action as AuditEvent["action"],
  resource: r.resource as AuditEvent["resource"],
  studentId: r.student_id,
  detail: r.detail,
});
export class CloudConsentService implements ConsentService {
  async list() {
    const { data, error } = await supabase.from("consents").select("*");
    if (error) throw error;
    return (data ?? []).map(consentRow);
  }
  async grant(d: ConsentDraft) {
    const problem = validateConsent(d, await this.list());
    if (problem) throw new Error(problem);
    const { data, error } = await supabase
      .from("consents")
      .insert({ student_id: d.studentId, purpose: d.purpose, guardian: d.guardian.trim() })
      .select("*")
      .single();
    if (error) throw error;
    return consentRow(data);
  }
  async revoke(id: string) {
    const { error } = await supabase
      .from("consents")
      .update({ revoked_on: clinicalToday() })
      .eq("id", id)
      .is("revoked_on", null)
      .select("id")
      .single();
    if (error) throw error;
  }
}
export class CloudAuditService implements AuditService {
  async list() {
    const { data, error } = await supabase
      .from("audit_log")
      .select("*")
      .order("at", { ascending: false })
      .limit(500);
    if (error) throw error;
    return (data ?? []).map(auditRow);
  }
  async record(d: AuditDraft) {
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!auth.user) throw new Error("Conta não identificada.");
    const { error } = await supabase
      .from("audit_log")
      .insert({
        user_id: auth.user.id,
        action: d.action,
        resource: d.resource,
        student_id: d.studentId,
        detail: d.detail.slice(0, 500),
      });
    if (error) throw error;
    return { ...d, id: crypto.randomUUID(), at: new Date().toISOString() };
  }
}
