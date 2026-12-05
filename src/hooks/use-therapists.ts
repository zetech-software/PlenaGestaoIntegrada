import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./use-auth";

export function useTherapists() {
  const { session, role } = useAuth();
  const query = useQuery({
    queryKey: ["therapists", session?.user.id],
    enabled: !!session && role !== "plataforma",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_therapists");
      if (error) throw error;
      return (data ?? []).map((r) => ({ id: r.id, name: r.full_name }));
    },
  });
  return { therapists: query.data ?? [], error: query.error, isLoading: query.isPending };
}
