export type AttachmentOrigin = "prontuario" | "anamnese";
export interface Attachment {
  id: string;
  studentId: string;
  origin: AttachmentOrigin;
  name: string;
  description: string;
  size: number;
  url: string; // URL assinada de curta duração
  storagePath?: string;
  addedOn: string;
}
