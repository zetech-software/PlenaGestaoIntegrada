import { describe, expect, it } from "vitest";
import { maskInput, maskedCaret } from "@/services/input-masks";
import { isValidCpf, isValidCnpj } from "@/services/tenant-service";

describe("máscaras de cadastro", () => {
  it("formata CPF completo e parcial e limita a 11 dígitos", () => {
    expect(maskInput("52998224725", "cpf")).toBe("529.982.247-25");
    expect(maskInput("52998", "cpf")).toBe("529.98");
    expect(maskInput("52998224725999", "cpf")).toBe("529.982.247-25");
    expect(isValidCpf(maskInput("52998224725", "cpf"))).toBe(true);
    expect(isValidCpf(maskInput("11111111111", "cpf"))).toBe(false);
  });
  it("formata CNPJ completo e parcial e limita a 14 dígitos", () => {
    expect(maskInput("11222333000181", "cnpj")).toBe("11.222.333/0001-81");
    expect(maskInput("11222", "cnpj")).toBe("11.222");
    expect(maskInput("1122233300018199", "cnpj")).toBe("11.222.333/0001-81");
    expect(isValidCnpj(maskInput("11222333000181", "cnpj"))).toBe(true);
  });
  it("adapta telefone com DDD para fixo e celular", () => {
    expect(maskInput("1134567890", "phone")).toBe("(11) 3456-7890");
    expect(maskInput("11988564013", "phone")).toBe("(11) 98856-4013");
    expect(maskInput("11988564013999", "phone")).toBe("(11) 98856-4013");
    expect(maskInput("119", "phone")).toBe("(11) 9");
  });
  it("aceita colagem formatada, ignora letras e limpa o campo", () => {
    expect(maskInput("CPF: 529.982.247-25", "cpf")).toBe("529.982.247-25");
    expect(maskInput("(11) 98856-4013", "phone")).toBe("(11) 98856-4013");
    expect(maskInput("abc", "cnpj")).toBe("");
    expect(maskInput("", "phone")).toBe("");
  });
  it("preserva a posição de edição contando os dígitos", () => {
    expect(maskedCaret("529.982.247-25", 4)).toBe(5);
    expect(maskedCaret("(11) 98856-4013", 3)).toBe(6);
    expect(maskedCaret("", 0)).toBe(0);
  });
});
