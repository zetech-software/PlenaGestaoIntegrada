import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { Copy, KeyRound, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resetTenantOwnerPassword } from "@/lib/tenants.functions";
import {
  accessMessage,
  recoveryGuidance,
  whatsappDigits,
  whatsappLink,
} from "@/services/access-share";
import type { Tenant } from "@/types/tenant";

export function ClientAccess({ tenant }: { tenant: Tenant }) {
  const reset = useServerFn(resetTenantOwnerPassword);
  const [result, setResult] = useState<{ email: string; password: string } | null>(null);
  const [error, setError] = useState("");
  const [inUse, setInUse] = useState(false);
  const [copied, setCopied] = useState(false);
  const mutation = useMutation({
    mutationFn: () => reset({ data: { tenantId: tenant.id } }),
    onSuccess: (r) => {
      if (r.inUse) {
        setError("");
        setResult(null);
        setCopied(false);
        setInUse(true);
        return;
      }
      if (r.error || !r.password) {
        setError(r.error ?? "Não foi possível gerar a senha.");
        return;
      }
      setError("");
      setInUse(false);
      setCopied(false);
      setResult({ email: r.email ?? tenant.ownerEmail, password: r.password });
    },
    onError: () => setError("Não foi possível gerar a senha."),
  });
  const loginUrl = typeof window === "undefined" ? "" : window.location.origin;
  const message = result
    ? accessMessage({
        ownerName: tenant.ownerName,
        clientName: tenant.name,
        email: result.email,
        password: result.password,
        loginUrl,
      })
    : inUse
      ? recoveryGuidance({ ownerName: tenant.ownerName, loginUrl })
      : "";
  const hasPhone = whatsappDigits(tenant.phone).length >= 12;

  return (
    <div className="demo-note" aria-label="Acesso do cliente">
      <p className="mb-2">
        Primeiro acesso: gere uma senha temporária para <strong>{tenant.ownerEmail}</strong> e envie
        por WhatsApp. Se o responsável já entrou no sistema, a senha dele não é alterada: ele mesmo
        pede a troca em “Esqueci minha senha”, na tela de entrada.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
          <KeyRound size={15} /> {mutation.isPending ? "Gerando..." : "Gerar acesso"}
        </Button>
        {message ? (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void navigator.clipboard.writeText(message).then(() => setCopied(true));
              }}
            >
              <Copy size={15} /> {copied ? "Copiado" : "Copiar mensagem"}
            </Button>
            {hasPhone ? (
              <Button size="sm" variant="outline" asChild>
                <a href={whatsappLink(tenant.phone, message)} target="_blank" rel="noreferrer">
                  <MessageCircle size={15} /> Enviar por WhatsApp
                </a>
              </Button>
            ) : null}
          </>
        ) : null}
      </div>
      {result ? (
        <p className="mt-2" role="status">
          Senha temporária: <strong data-testid="temp-password">{result.password}</strong>
          {hasPhone ? "" : " · Cadastre o telefone do cliente para enviar por WhatsApp."}
        </p>
      ) : null}
      {inUse ? (
        <p className="mt-2" role="status">
          Esta conta já está em uso, então nada foi alterado nem enviado. Oriente o responsável a
          usar “Esqueci minha senha” na tela de entrada
          {hasPhone
            ? "."
            : "; cadastre o telefone do cliente para enviar a orientação por WhatsApp."}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive mt-2">
          {error}
        </p>
      ) : null}
    </div>
  );
}
