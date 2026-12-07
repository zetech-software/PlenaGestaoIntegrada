import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { validateTenant } from "@/services/tenant-service";
import { accessDelivery, recoveryRedirect } from "@/services/access-share";

const PUBLISHED_URL = "https://plenagestaointegrada.lovable.app";
import type { TenantDraft, TenantKind } from "@/types/tenant";

export interface ProvisionResult {
  error?: string;
  id?: string;
}

function digits(v: unknown) {
  return String(v ?? "").replace(/\D/g, "");
}

export const provisionTenant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: TenantDraft) => {
    const kind: TenantKind = input.kind === "autonomo" ? "autonomo" : "clinica";
    const document = digits(input.document);
    const ownerEmail = String(input.ownerEmail ?? "")
      .trim()
      .toLowerCase();
    const name = String(input.name ?? "")
      .trim()
      .slice(0, 160);
    const ownerName = String(input.ownerName ?? "")
      .trim()
      .slice(0, 120);
    const seats = kind === "autonomo" ? 1 : Math.trunc(Number(input.seats));
    if (!name) throw new Error("Informe o nome.");
    if (kind === "clinica" ? document.length !== 14 : document.length !== 11)
      throw new Error("Documento inválido.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) throw new Error("E-mail inválido.");
    if (!(seats >= 1 && seats <= 200)) throw new Error("Vagas devem ficar entre 1 e 200.");
    const clean = {
      kind,
      name,
      document,
      ownerName,
      ownerEmail,
      phone: String(input.phone ?? "").slice(0, 40),
      registration: String(input.registration ?? "").slice(0, 60),
      seats,
    };
    // O navegador também valida, mas esta função pode ser chamada direto: confere de novo os dígitos
    // verificadores do CPF/CNPJ e as demais regras (a unicidade fica por conta do banco).
    const invalid = validateTenant(clean, []);
    if (invalid) throw new Error(invalid);
    return clean;
  })
  .handler(async ({ data, context }): Promise<ProvisionResult> => {
    const { data: isOperator } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "plataforma",
    });
    if (!isOperator) return { error: "Apenas o operador da plataforma cadastra clientes." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: tenant, error: tErr } = await supabaseAdmin
      .from("tenants")
      .insert({
        kind: data.kind,
        name: data.name,
        document: data.document,
        owner_name: data.ownerName,
        owner_email: data.ownerEmail,
        phone: data.phone,
        registration: data.registration,
        seats: data.seats,
      })
      .select("id")
      .single();
    if (tErr || !tenant) {
      if (tErr?.code === "23505")
        return { error: "Já existe cliente com este documento ou e-mail." };
      return { error: "Não foi possível cadastrar o cliente." };
    }

    let userId: string | null = null;
    const undo = async (message: string): Promise<ProvisionResult> => {
      if (userId) await supabaseAdmin.auth.admin.deleteUser(userId);
      await supabaseAdmin.from("tenants").delete().eq("id", tenant.id);
      return { error: message };
    };

    const { data: invited, error: iErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(
      data.ownerEmail,
      { data: { full_name: data.ownerName } },
    );
    if (iErr || !invited.user) {
      console.error("provisionTenant invite failed", iErr);
      return undo(
        /already/i.test(iErr?.message ?? "")
          ? "Já existe uma conta com este e-mail."
          : "Não foi possível enviar o convite. Nada foi cadastrado.",
      );
    }
    userId = invited.user.id;

    const { error: pErr } = await supabaseAdmin.from("profiles").upsert({
      id: userId,
      email: data.ownerEmail,
      full_name: data.ownerName,
      tenant_id: tenant.id,
    });
    if (pErr) return undo("Não foi possível criar o perfil do responsável.");
    await supabaseAdmin.from("user_roles").delete().eq("user_id", userId);
    const roles =
      data.kind === "autonomo" ? (["admin", "terapeuta"] as const) : (["admin"] as const);
    const { error: rErr } = await supabaseAdmin
      .from("user_roles")
      .insert(roles.map((role) => ({ user_id: userId as string, role })));
    if (rErr) return undo("Não foi possível atribuir o perfil do responsável.");
    return { id: tenant.id };
  });

export interface TempPasswordResult {
  error?: string;
  email?: string;
  password?: string;
  /** Conta já em uso: a troca de senha foi enviada ao e-mail do próprio responsável. */
  emailSent?: boolean;
}

/**
 * Primeiro acesso: o operador gera uma senha temporária para o responsável que ainda nunca entrou.
 * Conta já em uso: a senha não é alterada; o responsável recebe no próprio e-mail o link para trocá-la.
 */
export const resetTenantOwnerPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { tenantId: string }) => {
    const tenantId = String(input?.tenantId ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(tenantId)) throw new Error("Cliente inválido.");
    return { tenantId };
  })
  .handler(async ({ data, context }): Promise<TempPasswordResult> => {
    const { data: isOperator } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "plataforma",
    });
    if (!isOperator) return { error: "Apenas o operador da plataforma gera senhas." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: tenant } = await supabaseAdmin
      .from("tenants")
      .select("owner_email")
      .eq("id", data.tenantId)
      .maybeSingle();
    if (!tenant) return { error: "Cliente não encontrado." };
    const { data: owner } = await supabaseAdmin
      .from("profiles")
      .select("id, email")
      .eq("tenant_id", data.tenantId)
      .eq("email", tenant.owner_email)
      .maybeSingle();
    if (!owner) return { error: "O responsável deste cliente ainda não tem conta." };
    const { data: account, error: accountError } = await supabaseAdmin.auth.admin.getUserById(owner.id);
    if (accountError || !account?.user) return { error: "Não foi possível consultar a conta." };
    const ownerEmail = account.user.email ?? owner.email ?? tenant.owner_email;
    if (accessDelivery(account.user.last_sign_in_at) === "email") {
      const { getRequest } = await import("@tanstack/react-start/server");
      const redirectTo = recoveryRedirect(getRequest()?.headers.get("origin"), PUBLISHED_URL);
      const { error: mailError } = await supabaseAdmin.auth.resetPasswordForEmail(ownerEmail, {
        redirectTo,
      });
      if (mailError) {
        console.error("resetTenantOwnerPassword recovery mail failed", mailError);
        return { error: "Não foi possível enviar o e-mail de troca de senha." };
      }
      return { email: ownerEmail, emailSent: true };
    }
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    const bytes = crypto.getRandomValues(new Uint8Array(10));
    const password =
      Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("") + "#" + ((bytes[0] ?? 0) % 10);
    const { error } = await supabaseAdmin.auth.admin.updateUserById(owner.id, {
      password,
      email_confirm: true,
    });
    if (error) {
      console.error("resetTenantOwnerPassword failed", error);
      return { error: "Não foi possível gerar a senha." };
    }
    return { email: ownerEmail, password };
  });
