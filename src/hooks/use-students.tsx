import { createStableContext } from "@/lib/stable-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useContext, useState, type ReactNode } from "react";
import { CloudStudentService } from "@/services/clinical-cloud";
import { useAuth } from "@/hooks/use-auth";
import { canSeeStudent } from "@/services/permissions";
import type { Student, StudentDraft, StudentPatch, StudentService } from "@/types/student";
interface StudentContextValue {
  students: Student[];
  isLoading: boolean;
  error: Error | null;
  addStudent: (draft: StudentDraft) => Promise<Student>;
  updateStudent: (id: string, patch: StudentPatch) => Promise<Student>;
}
const StudentContext = createStableContext<StudentContextValue>("StudentContext");
const studentsKey = ["students"] as const;
export function StudentsProvider({ children }: { children: ReactNode }) {
  const [service] = useState<StudentService>(() => new CloudStudentService());
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: studentsKey,
    queryFn: () => service.list(),
    refetchInterval: 240000,
  });
  const create = useMutation({
    mutationFn: (draft: StudentDraft) => service.create(draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: studentsKey }),
  });
  const update = useMutation({
    mutationFn: (vars: { id: string; patch: StudentPatch }) => service.update(vars.id, vars.patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: studentsKey }),
  });
  const { role, assigned } = useAuth();
  const visible = (query.data ?? []).filter((s) => canSeeStudent(role, assigned, s.id));
  return (
    <StudentContext.Provider
      value={{
        students: visible,
        isLoading: query.isPending,
        error: query.error,
        addStudent: (draft) => create.mutateAsync(draft),
        updateStudent: (id, patch) => update.mutateAsync({ id, patch }),
      }}
    >
      {children}
    </StudentContext.Provider>
  );
}
export function useStudents() {
  const context = useContext(StudentContext);
  if (!context) throw new Error("StudentsProvider is required");
  return context;
}
