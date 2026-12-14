import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const input = z.object({
  studentId: z.string().uuid("Aluno inválido."),
  email: z.string().trim().toLowerCase().email("E-mail inválido.").max(255),
  fullName: z.string().trim().min(2, "Informe o nome do responsável.").max(120),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres.").max(72),
});

/**
 * Cria (ou reaproveita) a conta de um responsável e a vincula a um aluno.
 * A conta fica fora da equipe: sem clínica e sem perfil, só enxerga o Portal da Família.
 */
export const createGuardianAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => {
    const parsed = input.safeParse(d);
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Dados inválidos.");
    return parsed.data;
  })
  .handler(async ({ data, context }): Promise<{ error?: string; reused?: boolean }> => {
    const { data: staff } = await context.supabase.rpc("is_staff");
    if (!staff) return { error: "Apenas a administração da clínica libera o Portal da Família." };
    // Lido como quem pediu: só encontra o aluno da própria clínica ativa.
    const { data: student } = await context.supabase
      .from("students")
      .select("id, tenant_id")
      .eq("id", data.studentId)
      .maybeSingle();
    if (!student) return { error: "Aluno não encontrado." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin
      .from("profiles")
      .select("id, tenant_id")
      .eq("email", data.email)
      .maybeSingle();
    let userId: string;
    let reused = false;
    if (existing) {
      // Só reaproveita conta que já é de responsável; nunca conta da equipe nem cadastro avulso.
      const [{ count: roles }, { count: links }] = await Promise.all([
        supabaseAdmin
          .from("user_roles")
          .select("id", { count: "exact", head: true })
          .eq("user_id", existing.id),
        supabaseAdmin
          .from("guardian_links")
          .select("student_id", { count: "exact", head: true })
          .eq("user_id", existing.id),
      ]);
      if (existing.tenant_id || (roles ?? 0) > 0 || (links ?? 0) === 0)
        return { error: "Já existe uma conta com este e-mail. Use outro e-mail para o responsável." };
      userId = existing.id;
      reused = true;
    } else {
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email: data.email,
        password: data.password,
        email_confirm: true,
        user_metadata: { full_name: data.fullName },
      });
      if (error || !created.user) {
        const msg = error?.message ?? "";
        if (/already/i.test(msg))
          return { error: "Já existe uma conta com este e-mail. Use outro e-mail para o responsável." };
        if (/weak|pwned/i.test(msg))
          return { error: "Senha muito fácil de adivinhar. Escolha outra." };
        return { error: "Não foi possível criar o acesso." };
      }
      userId = created.user.id;
    }
    const { error: linkError } = await supabaseAdmin
      .from("guardian_links")
      .insert({ user_id: userId, student_id: student.id, tenant_id: student.tenant_id });
    if (linkError) {
      if (!reused) await supabaseAdmin.auth.admin.deleteUser(userId);
      if (linkError.code === "23505") return { error: "Este responsável já tem acesso a este aluno." };
      if (/4 responsáveis/.test(linkError.message))
        return { error: "Este aluno já tem 4 responsáveis com acesso ao portal." };
      return { error: "Não foi possível liberar o acesso." };
    }
    return reused ? { reused: true } : {};
  });
