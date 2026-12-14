import { createStableContext } from "@/lib/stable-context";
import { useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { recordAccess } from "@/services/access-report";
import { isGuardianAccount } from "@/services/family-portal";
import { primaryRole, type AppRole } from "@/services/permissions";
interface Ctx {
  session: Session | null;
  ready: boolean;
  role: AppRole | null;
  assigned: string[];
  /** Conta de responsável (Portal da Família): sem perfil na equipe e com aluno vinculado. */
  guardian: boolean;
  /** Chegou pelo link de troca de senha enviado ao próprio e-mail: precisa definir a nova senha. */
  recovering: boolean;
  finishRecovery: () => void;
  reloadAccess: () => Promise<void>;
  signOut: () => Promise<void>;
}
// Lido antes de o cliente de autenticação consumir o endereço do link.
const arrivedByRecoveryLink =
  typeof window !== "undefined" && /[#&?]type=recovery(&|$)/.test(window.location.hash);
const AuthContext = createStableContext<Ctx>("AuthContext");
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<AppRole | null>(null);
  const [assigned, setAssigned] = useState<string[]>([]);
  const [guardian, setGuardian] = useState(false);
  const [recovering, setRecovering] = useState(arrivedByRecoveryLink);
  const userId = session?.user.id;
  // Marca posta pelo servidor ao criar a conta do responsável; o usuário não consegue alterá-la.
  const guardianAccount = session?.user.app_metadata["guardian"] === true;
  const reloadAccess = useCallback(async () => {
    if (!userId) {
      setRole(null);
      setAssigned([]);
      setGuardian(false);
      return;
    }
    const [roles, links] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId),
      supabase.from("student_assignments").select("student_id, student_ref").eq("user_id", userId),
    ]);
    const primary = primaryRole((roles.data ?? []).map((r) => r.role));
    setGuardian(primary === null ? guardianAccount || (await isGuardianAccount(userId)) : false);
    setRole(primary);
    setAssigned((links.data ?? []).map((l) => l.student_ref ?? l.student_id));
  }, [userId, guardianAccount]);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "TOKEN_REFRESHED") return;
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      setSession(s);
      if (!s) setReady(true);
    });
    void supabase.auth.getSession().then(({ data: d }) => {
      setSession(d.session);
      if (!d.session) setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!userId) return;
    setReady(false);
    void recordAccess(false);
    void reloadAccess().then(() => setReady(true));
  }, [userId, reloadAccess]);
  return (
    <AuthContext.Provider
      value={{
        session,
        ready,
        role,
        assigned,
        guardian,
        recovering,
        finishRecovery: () => setRecovering(false),
        reloadAccess,
        signOut: async () => {
          await queryClient.cancelQueries();
          const { error } = await supabase.auth.signOut({ scope: "local" });
          if (error) throw error;
          queryClient.clear();
          setSession(null);
          setRole(null);
          setAssigned([]);
          setGuardian(false);
          await navigate({ to: "/", replace: true });
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("AuthProvider is required");
  return ctx;
}
