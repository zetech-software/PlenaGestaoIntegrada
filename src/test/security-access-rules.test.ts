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
  it("o link do e-mail só retorna para endereços da Plena", () => {
    const fallback = "https://plenagestaointegrada.lovable.app";
    expect(recoveryRedirect("https://id-preview--x.lovable.app", fallback)).toBe(
      "https://id-preview--x.lovable.app",
    );
    expect(recoveryRedirect("https://evil.example", fallback)).toBe(fallback);
    expect(recoveryRedirect("http://plenagestaointegrada.lovable.app", fallback)).toBe(fallback);
    expect(recoveryRedirect(null, fallback)).toBe(fallback);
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
