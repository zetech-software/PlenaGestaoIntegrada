import { supabase } from "@/integrations/supabase/client";
import { validatePhoto } from "@/services/student-service";
import { validateAttachment } from "@/services/attachment-service";
import type { Attachment, AttachmentOrigin } from "@/types/attachment";

export function clinicalFilePath(tenantId: string, studentId: string, filename: string) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuid.test(tenantId) || !uuid.test(studentId) || !/^[\w.-]+$/.test(filename))
    throw new Error("Identificação do arquivo inválida.");
  return `${tenantId}/${studentId}/${filename}`;
}
export async function tenantId() {
  const { data, error } = await supabase.rpc("current_tenant_id");
  if (error) throw error;
  if (!data) throw new Error("Clínica não identificada.");
  return data;
}
/** Every download checks the current user's storage policies; no bearer links escape. */
export async function downloadClinicalFile(
  bucket: "student-photos" | "student-attachments",
  path: string,
) {
  const { data, error } = await supabase.storage.from(bucket).download(path);
  if (error || !data) throw new Error("Você não tem acesso ao arquivo ou ele não está disponível.");
  return data;
}
export async function signedFile(bucket: "student-photos" | "student-attachments", path: string) {
  const blob = await downloadClinicalFile(bucket, path);
  // Photos use local data, not remotely reusable signed storage links.
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Não foi possível abrir o arquivo."));
    reader.onerror = () => reject(new Error("Não foi possível abrir o arquivo."));
    reader.readAsDataURL(blob);
  });
}
export async function uploadPhoto(studentId: string, dataUrl: string) {
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(dataUrl)) throw new Error("Foto inválida.");
  const blob = await (await fetch(dataUrl)).blob();
  const problem = validatePhoto(blob);
  if (problem) throw new Error(problem);
  const ext = blob.type === "image/jpeg" ? "jpg" : blob.type === "image/png" ? "png" : "webp";
  const path = clinicalFilePath(await tenantId(), studentId, `${crypto.randomUUID()}.${ext}`);
  const { error } = await supabase.storage
    .from("student-photos")
    .upload(path, blob, { contentType: blob.type });
  if (error) throw error;
  return path;
}
export async function listAttachments(): Promise<Attachment[]> {
  const { data, error } = await supabase
    .from("student_attachments")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return Promise.all(
    (data ?? []).map(async (r) => ({
      id: r.id,
      studentId: r.student_id,
      origin: r.origin as AttachmentOrigin,
      name: r.name,
      description: r.description,
      size: r.size,
      url: "",
      storagePath: r.storage_path,
      addedOn: r.added_on,
    })),
  );
}
export async function addAttachment(
  file: File,
  studentId: string,
  origin: AttachmentOrigin,
  description: string,
) {
  const problem = validateAttachment(file);
  if (problem) throw new Error(problem);
  if (file.type && file.type !== "application/pdf") throw new Error("Anexe apenas arquivos PDF.");
  const header = await file.slice(0, 5).text();
  if (header !== "%PDF-") throw new Error("O arquivo não é um PDF válido.");
  const path = clinicalFilePath(await tenantId(), studentId, `${crypto.randomUUID()}.pdf`);
  const { error } = await supabase.storage
    .from("student-attachments")
    .upload(path, file, { contentType: "application/pdf" });
  if (error) throw error;
  const saved = await supabase
    .from("student_attachments")
    .insert({
      student_id: studentId,
      origin,
      name: file.name,
      description,
      size: file.size,
      storage_path: path,
    })
    .select("id")
    .single();
  if (saved.error) {
    await supabase.storage.from("student-attachments").remove([path]);
    throw saved.error;
  }
}
export async function removeAttachment(id: string) {
  const { data, error } = await supabase
    .from("student_attachments")
    .select("storage_path")
    .eq("id", id)
    .single();
  if (error) throw error;
  // Delete metadata first so a failed permission check never destroys the file.
  const removed = await supabase
    .from("student_attachments")
    .delete()
    .eq("id", id)
    .select("id")
    .single();
  if (removed.error) throw removed.error;
  const result = await supabase.storage.from("student-attachments").remove([data.storage_path]);
  if (result.error) throw result.error;
}
