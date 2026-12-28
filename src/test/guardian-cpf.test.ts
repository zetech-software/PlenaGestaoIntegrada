import { describe, expect, it } from "vitest";
import { cpfDigits, formatCpf, validateGuardianCpf } from "@/services/cpf";
import { receiptPayer } from "@/services/receipt-service";
import { studentPatchToRow } from "@/services/clinical-mappers";

describe("CPF do responsável", () => {
  it("pode ficar em branco", () => {
    expect(validateGuardianCpf("")).toBeNull();
    expect(validateGuardianCpf("   ")).toBeNull();
  });
  it("aceita CPF válido, com ou sem pontuação", () => {
    expect(validateGuardianCpf("529.982.247-25")).toBeNull();
    expect(validateGuardianCpf("52998224725")).toBeNull();
  });
  it("recusa CPF incompleto, com dígito errado ou repetido", () => {
    expect(validateGuardianCpf("529.982.247")).not.toBeNull();
    expect(validateGuardianCpf("529.982.247-26")).not.toBeNull();
    expect(validateGuardianCpf("111.111.111-11")).not.toBeNull();
    expect(validateGuardianCpf("abc")).not.toBeNull();
  });
  it("guarda só os números e apaga quando fica em branco", () => {
    expect(studentPatchToRow({ guardianCpf: "529.982.247-25" }).guardian_cpf).toBe("52998224725");
    expect(studentPatchToRow({ guardianCpf: "" }).guardian_cpf).toBe("");
    expect(cpfDigits("529.982.247-25")).toBe("52998224725");
    expect(formatCpf("52998224725")).toBe("529.982.247-25");
  });
  it("recibo mostra o CPF só quando informado", () => {
    expect(
      receiptPayer({ name: "Lucas", guardian: "Ana Souza", guardianCpf: "52998224725" }),
    ).toEqual({
      name: "Ana Souza",
      cpf: "529.982.247-25",
    });
    expect(receiptPayer({ name: "Lucas", guardian: "Ana Souza", guardianCpf: "" }).cpf).toBeNull();
    expect(receiptPayer({ name: "Lucas", guardian: "" })).toEqual({ name: "Lucas", cpf: null });
  });
});
