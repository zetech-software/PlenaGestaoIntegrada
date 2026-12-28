import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { CloudClinicService, emptyClinic, type ClinicInfo } from "@/services/clinic-cloud";
export { emptyClinic, type ClinicInfo } from "@/services/clinic-cloud";
const service = new CloudClinicService();

/** Todos os consumidores compartilham o cadastro persistente, com cache separado por conta. */
export function useClinic() {
  const { session, ready, role } = useAuth();
  const queryClient = useQueryClient();
  const key = ["clinic-settings", session?.user.id] as const;
  const enabled = ready && !!session && !!role && role !== "plataforma";
  const query = useQuery({ queryKey: key, queryFn: () => service.load(), enabled });
  const mutation = useMutation({
    mutationFn: (value: ClinicInfo) => service.save(value),
    onSuccess: async (clinic) => {
      queryClient.setQueryData(key, clinic);
      await queryClient.invalidateQueries({ queryKey: key });
    },
  });
  return {
    clinic: enabled ? (query.data ?? emptyClinic) : emptyClinic,
    save: mutation.mutateAsync,
    isSaving: mutation.isPending,
    isLoading: enabled && query.isPending,
    error: query.error,
    reload: query.refetch,
  };
}
