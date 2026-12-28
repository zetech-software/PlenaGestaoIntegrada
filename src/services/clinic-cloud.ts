import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export interface ClinicInfo {
  name: string;
  document: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  responsible: string;
}
export const emptyClinic: ClinicInfo = {
  name: "",
  document: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  responsible: "",
};
type ClinicRow = Pick<Tables<"clinic_settings">, keyof ClinicInfo>;
export function clinicFromRow(row: ClinicRow): ClinicInfo {
  return {
    name: row.name,
    document: row.document,
    responsible: row.responsible,
    phone: row.phone,
    email: row.email,
    address: row.address,
    city: row.city,
  };
}
export function normalizeClinic(value: ClinicInfo): ClinicInfo {
  const clinic = {
    name: value.name.trim(),
    document: value.document.trim(),
    responsible: value.responsible.trim(),
    phone: value.phone.trim(),
    email: value.email.trim(),
    address: value.address.trim(),
    city: value.city.trim(),
  };
  if (clinic.name.length < 2) throw new Error("Informe o nome da clínica.");
  return clinic;
}
const columns = "name, document, responsible, phone, email, address, city";

/** Cadastro fiscal independente do cadastro comercial, sempre filtrado pela clínica via RLS. */
export class CloudClinicService {
  async load(): Promise<ClinicInfo> {
    const { data, error } = await supabase.from("clinic_settings").select(columns).maybeSingle();
    if (error) throw new Error("Não foi possível carregar os dados da clínica. Tente novamente.");
    return data ? clinicFromRow(data) : emptyClinic;
  }
  async save(value: ClinicInfo): Promise<ClinicInfo> {
    const clinic = normalizeClinic(value);
    const { data: tenantId, error: tenantError } = await supabase.rpc("current_tenant_id");
    if (tenantError || !tenantId)
      throw new Error("Não foi possível identificar a clínica da sua conta.");
    const { data, error } = await supabase
      .from("clinic_settings")
      .upsert({ ...clinic, tenant_id: tenantId }, { onConflict: "tenant_id" })
      .select(columns)
      .single();
    if (error || !data)
      throw new Error("Não foi possível salvar os dados da clínica. Tente novamente.");
    return clinicFromRow(data);
  }
}
