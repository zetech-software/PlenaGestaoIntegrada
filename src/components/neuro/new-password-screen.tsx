import { useState } from "react";
import { Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

/** Aberta só por quem chegou pelo link enviado ao próprio e-mail. */
export function NewPasswordScreen({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="login-shell">
      <div className="login-card">
        <div className="brand">
          <span className="brand-symbol">
            <Sprout size={24} strokeWidth={1.7} />
          </span>
          <span className="brand-copy">
            <span className="brand-name">
              Plena<span className="text-sand">.</span>
            </span>
            <span className="brand-caption block">Gestão Integrada · Ze Tech</span>
          </span>
        </div>
        <h1>Criar nova senha</h1>
        <p className="text-sm text-muted-foreground">Escolha a senha que você usará para entrar.</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (password.length < 8) return setError("Use pelo menos 8 caracteres.");
            if (password !== confirm) return setError("As senhas não são iguais.");
            setBusy(true);
            setError("");
            const { error: err } = await supabase.auth.updateUser({ password });
            setBusy(false);
            if (err) return setError("Não foi possível salvar. Tente outra senha.");
            onDone();
          }}
        >
          <div className="form-field">
            <label htmlFor="np-pass">Nova senha</label>
            <Input
              id="np-pass"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="np-confirm">Repita a nova senha</label>
            <Input
              id="np-confirm"
              type="password"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          {error ? (
            <p className="ai-error" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={busy}>
            {busy ? "Salvando..." : "Salvar nova senha"}
          </Button>
        </form>
      </div>
    </main>
  );
}
