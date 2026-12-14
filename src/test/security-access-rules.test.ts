import { describe, expect, it } from "vitest";
import { accessDelivery, recoveryRedirect } from "@/services/access-share";
import { canEditPackage } from "@/services/permissions";

describe("acesso do responsável pelo operador", () => {
  it("gera senha temporária só para quem nunca entrou", () => {
    expect(accessDelivery(null)).toBe("temporary");
    expect(accessDelivery(undefined)).toBe("temporary");
  });
  it("conta em uso recebe a troca no próprio e-mail, sem alterar a senha", () => {
    expect(accessDelivery("2026-12-01T10:00:00Z")).toBe("email");
  });
  it("o link do e-mail sempre retorna ao endereço oficial, independentemente da origem", () => {
    const origins = [
      "https://outro-projeto.lovable.app",
      "https://id-preview--x.lovable.app",
      "https://evil.example",
      "https://plenagestaointegrada.lovable.app.evil.example",
      "https://plenagestaointegrada.lovable.app:8443",
      "http://plenagestaointegrada.lovable.app",
      "https://plenagestaointegrada.lovable.app",
    ];
    for (const origin of origins) {
      // Reproduz argumentos extras de uma chamada direta: nenhum deles é usado.
      expect(Reflect.apply(recoveryRedirect, undefined, [origin, "https://evil.example"])).toBe(
        "https://plenagestaointegrada.lovable.app",
      );
    }
    expect(recoveryRedirect()).toBe("https://plenagestaointegrada.lovable.app");
  });
});

describe("pacote de horas", () => {
  it("só administração e clínica alteram as horas contratadas", () => {
    expect(canEditPackage("admin")).toBe(true);
    expect(canEditPackage("clinica")).toBe(true);
    expect(canEditPackage("terapeuta")).toBe(false);
    expect(canEditPackage("plataforma")).toBe(false);
    expect(canEditPackage(null)).toBe(false);
  });
});
