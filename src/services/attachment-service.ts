export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
/** Só PDF, até 10 MB. Retorna mensagem de erro ou null. */
export function validateAttachment(file: { name: string; type: string; size: number }) {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return "Anexe apenas arquivos PDF.";
  if (file.size === 0) return "O arquivo está vazio.";
  if (file.size > MAX_ATTACHMENT_BYTES) return "O PDF deve ter no máximo 10 MB.";
  return null;
}
export function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
