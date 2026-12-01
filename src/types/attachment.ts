export type AttachmentOrigin = "prontuario" | "anamnese";
export interface Attachment {
  id: string;
  studentId: string;
  origin: AttachmentOrigin;
  name: string;
  description: string;
  size: number;
  url: string; // endereço temporário no navegador (demonstração)
  addedOn: string;
}
