import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { listTemplates } from "@/services/template-cloud";

export const templatesKey = (userId: string | undefined) => ["clinical-templates", userId] as const;
/** Modelos personalizados da clínica; lista vazia significa que valem os modelos padrão. */
export function useTemplates() {
  const { session } = useAuth();
  const query = useQuery({
    queryKey: templatesKey(session?.user.id),
    queryFn: listTemplates,
    enabled: Boolean(session),
  });
  return { templates: query.data ?? [], isLoading: query.isPending, error: query.error };
}
