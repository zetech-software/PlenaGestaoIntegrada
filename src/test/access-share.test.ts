import { describe, expect, it } from "vitest";
import { accessMessage, whatsappDigits, whatsappLink } from "@/services/access-share";

describe("envio do acesso por WhatsApp", () => {
  it("adiciona o código do Brasil a números com DDD", () => {
    expect(whatsappDigits("(11) 98856-4013")).toBe("5511988564013");
    expect(whatsappDigits("+55 11 98856-4013")).toBe("5511988564013");
  });
  it("leva e-mail e senha temporária na mensagem do link", () => {
    const msg = accessMessage({
      ownerName: "Helaine Souza",
      clientName: "Consultório Helaine",
      email: "h@x.com",
      password: "Abc12345xyz",
      loginUrl: "https://app",
    });
    expect(msg).toContain("Senha temporária: Abc12345xyz");
    const link = whatsappLink("11988564013", msg);
    expect(link.startsWith("https://wa.me/5511988564013?text=")).toBe(true);
    expect(decodeURIComponent(link.split("text=")[1] ?? "")).toBe(msg);
  });
});
