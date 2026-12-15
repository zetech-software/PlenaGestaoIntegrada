import { describe, expect, it } from "vitest";
import { accessDelivery, recoveryGuidance } from "@/services/access-share";
import { canEditPackage } from "@/services/permissions";

describe("acesso do responsável pelo operador", () => {
  it("gera senha temporária só para quem nunca entrou", () => {
    expect(accessDelivery(null)).toBe("temporary");
    expect(accessDelivery(undefined)).toBe("temporary");
  });
  it("conta em uso não recebe senha nem e-mail do operador: o próprio responsável pede a troca", () => {
    expect(accessDelivery("2026-12-01T10:00:00Z")).toBe("self");
  });
  it("a orientação enviada pelo operador não carrega senha nem link de troca", () => {
    const text = recoveryGuidance({
      ownerName: "Helaine Nascimento",
      loginUrl: "https://plenagestaointegrada.lovable.app",
    });
    expect(text).toContain("Olá, Helaine!");
    expect(text).toContain("Esqueci minha senha");
    expect(text).not.toMatch(/senha temporária/i);
    expect(text).not.toMatch(/type=recovery|token/i);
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
