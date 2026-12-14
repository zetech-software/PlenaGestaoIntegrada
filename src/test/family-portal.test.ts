import { describe, expect, it } from "vitest";
import { planProgress, portalAccessMessage, portalFromJson, portalLoginUrl } from "@/services/family-portal";
import { canManageFamilyAccess, isFamilyAccount } from "@/services/permissions";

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
        id: "s1", name: "Lucas", guardian: "Ana", guardian_cpf: "52998224725", birth_date: "2018-03-02",
        school: "Escola Sol", grade: "3º ano",
        clinic: { name: "Clínica Piloto", document: "11.222.333/0001-81" },
        sessions: [{ id: "a", date: "2026-12-20", start: "09:00", duration: 45, type: "Sessão", status: "Confirmado", therapist: "Bia" }],
        charges: [{ id: "c", description: "Mensalidade", amount_cents: 35000, due_date: "2026-12-10", status: "Pago", paid_on: "2026-12-09", method: "PIX" }],
        plans: [{ id: "p", kind: "PTI", title: "Plano", specialty: "Psicologia", start_date: "2026-10-01", review_date: "2027-01-01", status: "Ativo", summary: "",
          goals: [{ id: "g1", description: "Meta 1", deadline: "2026-12-30", progress: 40 }, { id: "g2", description: "Meta 2", deadline: "2026-12-30", progress: 80 }] }],
        report_allowed: true,
        records: [{ id: "r", date: "2026-12-01", specialty: "Psicologia", objectives: "Atenção", activities: "Jogo", observations: "Obs", evolution: "Avançou", next_steps: "Ler", template_answers: [] }],
      },
    ]);
    expect(item?.student.guardianCpf).toBe("52998224725");
    expect(item?.clinic.name).toBe("Clínica Piloto");
    expect(item?.sessions[0]?.therapist).toBe("Bia");
    expect(item?.charges[0]).toMatchObject({ status: "Pago", paidOn: "2026-12-09", amountCents: 35000, studentId: "s1" });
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
    const m = portalAccessMessage({ guardian: "Ana Paula", studentName: "Lucas", clinicName: "Piloto", email: "ana@example.com", password: "abc12345", loginUrl: "https://x.lovable.app" });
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
});
