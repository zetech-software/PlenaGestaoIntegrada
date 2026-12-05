import { useRef, useState } from "react";
import { FileText, Paperclip, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRecords } from "@/hooks/use-records";
import { formatBytes, validateAttachment } from "@/services/attachment-service";
import { formatDate } from "@/services/student-service";
import { downloadClinicalFile } from "@/services/clinical-files";
import type { AttachmentOrigin } from "@/types/attachment";

export function AttachmentsSection({
  studentId,
  origin,
}: {
  studentId: string;
  origin: AttachmentOrigin;
}) {
  const { attachments, addAttachment, removeAttachment, error: loadError } = useRecords();
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const list = attachments.filter((a) => a.studentId === studentId && a.origin === origin);

  const [busy, setBusy] = useState(false);
  async function onFile(file: File | undefined) {
    if (!file) return;
    const problem = validateAttachment(file);
    if (problem) {
      setError(problem);
    } else {
      setBusy(true);
      try {
        await addAttachment(file, studentId, origin, description.trim());
        setDescription("");
        setError("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Não foi possível anexar o documento.");
      } finally {
        setBusy(false);
      }
    }
    if (input.current) input.current.value = "";
  }

  return (
    <section className="form-section no-print" aria-label="Documentos anexados">
      <h2>
        <Paperclip size={18} className="inline" /> Documentos anexados
      </h2>
      <p className="text-sm text-muted-foreground">
        Relatórios de pediatras, psicólogos e outros profissionais, em PDF (até 10 MB).
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Input
          aria-label="Descrição do documento"
          placeholder="Descrição (ex.: Relatório do pediatra)"
          value={description}
          maxLength={120}
          onChange={(e) => setDescription(e.target.value)}
          className="bg-card"
        />
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <Paperclip /> Anexar PDF
        </Button>
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          data-testid={`anexo-${origin}`}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </div>
      {error || loadError ? (
        <p className="ai-error" role="alert">
          {error || "Não foi possível carregar os documentos."}
        </p>
      ) : null}
      {list.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Nenhum documento anexado.</p>
      ) : (
        <ul className="mt-3 grid gap-2">
          {list.map((a) => (
            <li
              key={a.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border bg-card p-2"
            >
              <Button
                type="button"
                variant="ghost"
                className="flex h-auto min-w-0 justify-start gap-2 text-left"
                onClick={(event) => {
                  if (!a.storagePath) {
                    window.open(a.url, "_blank", "noopener,noreferrer");
                    return;
                  }
                  event.preventDefault();
                  const tab = window.open("about:blank", "_blank");
                  if (tab) tab.opener = null;
                  void downloadClinicalFile("student-attachments", a.storagePath)
                    .then((blob) => {
                      if (!tab) return;
                      const url = URL.createObjectURL(blob);
                      tab.location.href = url;
                      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
                    })
                    .catch((e: Error) => {
                      tab?.close();
                      setError(e.message);
                    });
                }}
              >
                <FileText className="shrink-0 text-primary" size={18} />
                <span className="min-w-0">
                  <strong className="block truncate">{a.description || a.name}</strong>
                  <small className="block truncate text-muted-foreground">
                    {a.name} · {formatBytes(a.size)} · {formatDate(a.addedOn)}
                  </small>
                </span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remover ${a.name}`}
                disabled={busy}
                onClick={() => {
                  setBusy(true);
                  void removeAttachment(a.id)
                    .catch((e: Error) => setError(e.message))
                    .finally(() => setBusy(false));
                }}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
