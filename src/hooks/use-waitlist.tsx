import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useContext, useState, type ReactNode } from "react";
import { createStableContext } from "@/lib/stable-context";
import { CloudWaitlistService } from "@/services/waitlist-cloud";
import type { SessionDraft } from "@/types/session";
import { useStudents } from "@/hooks/use-students";
import type { WaitlistDraft, WaitlistEntry, WaitlistService, WaitStatus } from "@/types/waitlist";
interface Ctx {
  entries: WaitlistEntry[];
  isLoading: boolean;
  error: Error | null;
  add: (draft: WaitlistDraft) => Promise<WaitlistEntry>;
  setStatus: (id: string, status: WaitStatus) => Promise<void>;
  remove: (id: string) => Promise<void>;
  schedule: (id: string, drafts: SessionDraft[]) => Promise<void>;
}
const WaitlistContext = createStableContext<Ctx>("Waitlist");
const waitlistKey = ["waitlist"] as const;
export function WaitlistProvider({ children }: { children: ReactNode }) {
  const [service] = useState(() => new CloudWaitlistService());
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: waitlistKey, queryFn: () => service.list() });
  const { students, isLoading: studentsLoading } = useStudents();
  const refresh = { onSuccess: () => queryClient.invalidateQueries({ queryKey: waitlistKey }) };
  const add = useMutation({ mutationFn: (d: WaitlistDraft) => service.add(d), ...refresh });
  const setStatus = useMutation({
    mutationFn: (v: { id: string; status: WaitStatus }) => service.setStatus(v.id, v.status),
    ...refresh,
  });
  const remove = useMutation({ mutationFn: (id: string) => service.remove(id), ...refresh });
  const visibleIds = new Set(students.map((s) => s.id));
  const value: Ctx = {
    entries: (query.data ?? []).filter((e) => visibleIds.has(e.studentId)),
    isLoading: query.isPending || studentsLoading,
    error: query.error,
    add: (d) => add.mutateAsync(d),
    setStatus: (id, status) => setStatus.mutateAsync({ id, status }),
    remove: (id) => remove.mutateAsync(id),
    schedule: async (id, drafts) => {
      await service.schedule(id, drafts);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: waitlistKey }),
        queryClient.invalidateQueries({ queryKey: ["sessions"] }),
      ]);
    },
  };
  return <WaitlistContext.Provider value={value}>{children}</WaitlistContext.Provider>;
}
export function useWaitlist() {
  const ctx = useContext(WaitlistContext);
  if (!ctx) throw new Error("WaitlistProvider is required");
  return ctx;
}
