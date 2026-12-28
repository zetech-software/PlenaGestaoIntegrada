import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useState, type ReactNode } from "react";
import { CloudSessionService } from "@/services/clinical-cloud";
import { useStudents } from "@/hooks/use-students";
import type {
  ScheduleBlock,
  ScheduleBlockDraft,
  Session,
  SessionDraft,
  SessionService,
  SessionStatus,
} from "@/types/session";
interface Ctx {
  sessions: Session[];
  isLoading: boolean;
  error: Error | null;
  addSession: (draft: SessionDraft) => Promise<Session>;
  addSessions: (drafts: SessionDraft[]) => Promise<Session[]>;
  setStatus: (id: string, status: SessionStatus) => Promise<void>;
  blocks: ScheduleBlock[];
  addBlock: (draft: ScheduleBlockDraft) => Promise<ScheduleBlock>;
  removeBlock: (id: string) => Promise<void>;
}
const SessionContext = createContext<Ctx | null>(null);
const sessionsKey = ["sessions"] as const;
const blocksKey = ["schedule-blocks"] as const;
export function SessionsProvider({ children }: { children: ReactNode }) {
  const [service] = useState<SessionService>(() => new CloudSessionService());
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: sessionsKey, queryFn: () => service.list() });
  const { students, isLoading: studentsLoading } = useStudents();
  const create = useMutation({
    mutationFn: (draft: SessionDraft) => service.create(draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sessionsKey }),
  });
  const createMany = useMutation({
    mutationFn: (drafts: SessionDraft[]) => service.createMany(drafts),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sessionsKey }),
  });
  const changeStatus = useMutation({
    mutationFn: (vars: { id: string; status: SessionStatus }) =>
      service.setStatus(vars.id, vars.status),
    // Atualiza a tela na hora; se a gravação falhar, volta ao valor anterior.
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: sessionsKey });
      const previous = queryClient.getQueryData<Session[]>(sessionsKey);
      queryClient.setQueryData<Session[]>(sessionsKey, (current) =>
        current?.map((x) => (x.id === id ? { ...x, status } : x)),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(sessionsKey, context.previous);
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: sessionsKey }),
        queryClient.invalidateQueries({ queryKey: ["attendance-events"] }),
      ]);
    },
  });
  const blocks = useQuery({ queryKey: blocksKey, queryFn: () => service.listBlocks() });
  const addBlock = useMutation({
    mutationFn: (d: ScheduleBlockDraft) => service.addBlock(d),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: blocksKey }),
  });
  const removeBlock = useMutation({
    mutationFn: (id: string) => service.removeBlock(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: blocksKey }),
  });
  const visibleIds = new Set(students.map((x) => x.id));
  const value: Ctx = {
    sessions: (query.data ?? []).filter((x) => visibleIds.has(x.studentId)),
    isLoading: query.isPending || studentsLoading,
    error: query.error ?? blocks.error,
    addSession: (draft) => create.mutateAsync(draft),
    addSessions: (drafts) => createMany.mutateAsync(drafts),
    setStatus: (id, status) => changeStatus.mutateAsync({ id, status }),
    blocks: blocks.data ?? [],
    addBlock: (d) => addBlock.mutateAsync(d),
    removeBlock: (id) => removeBlock.mutateAsync(id),
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
export function useSessions() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("SessionsProvider is required");
  return ctx;
}
