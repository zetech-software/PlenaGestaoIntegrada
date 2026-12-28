import { describe, expect, it } from "vitest";
import {
  planProgress,
  portalAccessMessage,
  portalFromJson,
  portalLoginUrl,
  passwordChangeError,
  validatePasswordChange,
} from "@/services/family-portal";
import {
  canApproveFamilyObservations,
  canManageFamilyAccess,
  isFamilyAccount,
} from "@/services/permissions";
import { canShareObservations, DemoRecordService } from "@/services/record-service";

describe("Portal da Família", () => {
  it("só administração e clínica liberam o acesso do responsável", () => {
    expect(canManageFamilyAccess("admin")).toBe(true);
    expect(canManageFamilyAccess("clinica")).toBe(true);
    expect(canManageFamilyAccess("terapeuta")).toBe(false);
    expect(canManageFamilyAccess("plataforma")).toBe(false);
    expect(canManageFamilyAccess(null)).toBe(false);
  });
  it("conta da equipe nunca abre o portal, mesmo vinculada como responsável", () => {
    expect(isFamilyAccount(null, true)).toBe(true);
    expect(isFamilyAccount(null, false)).toBe(false);
    expect(isFamilyAccount("terapeuta", true)).toBe(false);
    expect(isFamilyAccount("admin", true)).toBe(false);
  });
  it("lê atendimentos, cobranças, plano e relatório do aluno vinculado", () => {
    const [item] = portalFromJson([
      {
        id: "s1",
        name: "Lucas",
        guardian: "Ana",
        guardian_cpf: "52998224725",
        birth_date: "2018-03-02",
        school: "Escola Sol",
        grade: "3º ano",
        clinic: { name: "Clínica Piloto", document: "11.222.333/0001-81" },
        sessions: [
          {
            id: "a",
            date: "2026-12-20",
            start: "09:00",
            duration: 45,
            type: "Sessão",
            status: "Confirmado",
            therapist: "Bia",
          },
        ],
        charges: [
          {
            id: "c",
            description: "Mensalidade",
            amount_cents: 35000,
            due_date: "2026-12-10",
            status: "Pago",
            paid_on: "2026-12-09",
            method: "PIX",
          },
        ],
        plans: [
          {
            id: "p",
            kind: "PTI",
            title: "Plano",
            specialty: "Psicologia",
            start_date: "2026-10-01",
            review_date: "2027-01-01",
            status: "Ativo",
            summary: "",
            goals: [
              { id: "g1", description: "Meta 1", deadline: "2026-12-30", progress: 40 },
              { id: "g2", description: "Meta 2", deadline: "2026-12-30", progress: 80 },
            ],
          },
        ],
        report_allowed: true,
        records: [
          {
            id: "r",
            date: "2026-12-01",
            specialty: "Psicologia",
            objectives: "Atenção",
            activities: "Jogo",
            observations: "Obs",
            evolution: "Avançou",
            next_steps: "Ler",
            template_answers: [],
          },
        ],
      },
    ]);
    expect(item?.student.guardianCpf).toBe("52998224725");
    expect(item?.clinic.name).toBe("Clínica Piloto");
    expect(item?.sessions[0]?.therapist).toBe("Bia");
    expect(item?.charges[0]).toMatchObject({
      status: "Pago",
      paidOn: "2026-12-09",
      amountCents: 35000,
      studentId: "s1",
    });
    expect(item?.plans[0] ? planProgress(item.plans[0]) : -1).toBe(60);
    expect(item?.records[0]?.nextSteps).toBe("Ler");
  });
  it("sem consentimento o relatório não vem, e resposta malformada não quebra a tela", () => {
    const [item] = portalFromJson([{ id: "s1", name: "Lucas", report_allowed: false }]);
    expect(item?.reportAllowed).toBe(false);
    expect(item?.records).toEqual([]);
    expect(portalFromJson(null)).toEqual([]);
    expect(portalFromJson([{ name: "sem id" }, "x"])).toEqual([]);
  });
  it("mensagem de acesso leva endereço, e-mail e senha", () => {
    const m = portalAccessMessage({
      guardian: "Ana Paula",
      studentName: "Lucas",
      clinicName: "Piloto",
      email: "ana@example.com",
      password: "abc12345",
      loginUrl: "https://x.lovable.app",
    });
    expect(m).toContain("Olá, Ana!");
    expect(m).toContain("ana@example.com");
    expect(m).toContain("abc12345");
    expect(m).toContain("https://x.lovable.app");
  });
  it("mensagem nunca leva o endereço de pré-visualização", () => {
    const published = "https://plenagestaointegrada.lovable.app";
    expect(portalLoginUrl("http://localhost:8080")).toBe(published);
    expect(portalLoginUrl("https://id-preview--608dc163.lovable.app")).toBe(published);
    expect(portalLoginUrl(published)).toBe(published);
    expect(portalLoginUrl("https://app.clinica.com.br")).toBe("https://app.clinica.com.br");
  });
  it("só administração e clínica aprovam observações para a família", () => {
    expect(canApproveFamilyObservations("admin")).toBe(true);
    expect(canApproveFamilyObservations("clinica")).toBe(true);
    expect(canApproveFamilyObservations("terapeuta")).toBe(false);
    expect(canApproveFamilyObservations(null)).toBe(false);
  });
  it("observações começam sem aprovação e só registro com observação pode ser liberado", async () => {
    const base = {
      studentId: "s1",
      date: "2026-12-01",
      specialty: "Psicologia" as const,
      objectives: "Atenção sustentada",
      activities: "",
      evolution: "Estável" as const,
      nextSteps: "",
    };
    const service = new DemoRecordService(
      [],
      [
        { ...base, id: "a", observations: "Obs" },
        { ...base, id: "b", observations: "  " },
      ],
    );
    expect((await service.listRecords()).every((r) => !r.familyObservations)).toBe(true);
    await service.setFamilyObservations("a", true);
    expect((await service.listRecords()).find((r) => r.id === "a")?.familyObservations).toBe(true);
    await expect(service.setFamilyObservations("b", true)).rejects.toThrow();
    expect(canShareObservations({ observations: "" })).toBe(false);
  });
  it("portal mostra a observação que veio aprovada e nada quando veio vazia", () => {
    const rec = (id: string, observations: string) => ({
      id,
      date: "2026-12-01",
      specialty: "Psicologia",
      objectives: "x",
      activities: "",
      observations,
      evolution: "Estável",
      next_steps: "",
      template_answers: [],
    });
    const [item] = portalFromJson([
      {
        id: "s1",
        name: "Lucas",
        report_allowed: true,
        records: [rec("a", "Aprovada"), rec("b", "")],
      },
    ]);
    expect(item?.records.map((r) => r.observations)).toEqual(["Aprovada", ""]);
  });
  it("uma conta com dois filhos recebe os dois, cada um com os próprios dados", () => {
    const child = (id: string, name: string, charge: string) => ({
      id,
      name,
      clinic: { name: `Clínica de ${name}` },
      charges: [
        {
          id: charge,
          description: `Mensalidade ${name}`,
          amount_cents: 100,
          due_date: "2026-12-10",
          status: "Em aberto",
        },
      ],
    });
    const items = portalFromJson([child("s1", "Ana", "c1"), child("s2", "Beto", "c2")]);
    expect(items.map((i) => i.student.name)).toEqual(["Ana", "Beto"]);
    expect(items[0]?.charges.map((c) => c.studentId)).toEqual(["s1"]);
    expect(items[1]?.charges.map((c) => c.studentId)).toEqual(["s2"]);
    expect(items[1]?.clinic.name).toBe("Clínica de Beto");
  });
  it("troca de senha exige a atual, 8 caracteres, senha diferente e confirmação igual", () => {
    expect(validatePasswordChange("", "novasenha1", "novasenha1")).not.toBeNull();
    expect(validatePasswordChange("atual123", "curta", "curta")).not.toBeNull();
    expect(validatePasswordChange("atual123", "atual123", "atual123")).not.toBeNull();
    expect(validatePasswordChange("atual123", "novasenha1", "novasenha2")).not.toBeNull();
    expect(validatePasswordChange("atual123", "novasenha1", "novasenha1")).toBeNull();
    expect(passwordChangeError("current_password_invalid")).toBe("Senha atual incorreta.");
    expect(passwordChangeError("weak_password")).toContain("fácil de adivinhar");
    expect(passwordChangeError(undefined)).toContain("Não foi possível");
  });
});
