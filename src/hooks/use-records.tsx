import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useState, type ReactNode } from "react";
import type { Attachment } from "@/types/attachment";
import { CloudRecordService } from "@/services/clinical-cloud";
import {
  listAttachments,
  addAttachment as uploadAttachment,
  removeAttachment as deleteAttachment,
} from "@/services/clinical-files";
import type { AttachmentOrigin } from "@/types/attachment";
import type {
  Anamnesis,
  AnamnesisDraft,
  RecordDraft,
  RecordEntry,
  RecordService,
} from "@/types/record";
interface Ctx {
  anamneses: Anamnesis[];
  records: RecordEntry[];
  isLoading: boolean;
  error: Error | null;
  saveAnamnesis: (d: AnamnesisDraft) => Promise<Anamnesis>;
  addRecord: (d: RecordDraft) => Promise<RecordEntry>;
  setFamilyObservations: (id: string, approved: boolean) => Promise<void>;
  attachments: Attachment[];
  addAttachment: (
    file: File,
    studentId: string,
    origin: AttachmentOrigin,
    description: string,
  ) => Promise<void>;
  removeAttachment: (id: string) => Promise<void>;
}
const RecordContext = createContext<Ctx | null>(null);
const anamnesesKey = ["anamneses"] as const;
const recordsKey = ["records"] as const;
export function RecordsProvider({ children }: { children: ReactNode }) {
  const [service] = useState<RecordService>(() => new CloudRecordService());
  const queryClient = useQueryClient();
  const anamneses = useQuery({ queryKey: anamnesesKey, queryFn: () => service.listAnamneses() });
  const records = useQuery({ queryKey: recordsKey, queryFn: () => service.listRecords() });
  const saveAnamnesis = useMutation({
    mutationFn: (d: AnamnesisDraft) => service.saveAnamnesis(d),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: anamnesesKey }),
  });
  const addRecord = useMutation({
    mutationFn: (d: RecordDraft) => service.addRecord(d),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recordsKey }),
  });
  const share = useMutation({
    mutationFn: (d: { id: string; approved: boolean }) =>
      service.setFamilyObservations(d.id, d.approved),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recordsKey }),
  });
  const attachments = useQuery({
    queryKey: ["attachments"],
    queryFn: listAttachments,
    refetchInterval: 240000,
  });
  const upload = useMutation({
    mutationFn: (d: {
      file: File;
      studentId: string;
      origin: AttachmentOrigin;
      description: string;
    }) => uploadAttachment(d.file, d.studentId, d.origin, d.description),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["attachments"] }),
  });
  const remove = useMutation({
    mutationFn: deleteAttachment,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["attachments"] }),
  });
  const value: Ctx = {
    attachments: attachments.data ?? [],
    addAttachment: (file, studentId, origin, description) =>
      upload.mutateAsync({ file, studentId, origin, description }),
    removeAttachment: (id) => remove.mutateAsync(id),
    anamneses: anamneses.data ?? [],
    records: records.data ?? [],
    isLoading: anamneses.isPending || records.isPending,
    error: anamneses.error ?? records.error ?? attachments.error,
    saveAnamnesis: (d) => saveAnamnesis.mutateAsync(d),
    addRecord: (d) => addRecord.mutateAsync(d),
    setFamilyObservations: (id, approved) => share.mutateAsync({ id, approved }),
  };
  return <RecordContext.Provider value={value}>{children}</RecordContext.Provider>;
}
export function useRecords() {
  const ctx = useContext(RecordContext);
  if (!ctx) throw new Error("RecordsProvider is required");
  return ctx;
}
