import { describe, expect, it } from "vitest";
import {
  answersConsentPurpose,
  buildHistoryReport,
  defaultAnswerChoice,
} from "@/services/history-export";
import type { Anamnesis, RecordEntry } from "@/types/record";
import type { Student } from "@/types/student";

const student = {
  id: "s1",
  name: "Lucas",
  guardian: "Marina",
  school: "Escola Sol",
  grade: "3º ano",
} as Student;
const rec = (id: string, date: string, extra: Partial<RecordEntry> = {}): RecordEntry => ({
  id,
  studentId: "s1",
  date,
  specialty: "Psicologia",
  objectives: "Atenção",
  activities: "Jogo",
  observations: "Obs clínica",
  evolution: "Avançou",
  nextSteps: `Passo ${id}`,
  ...extra,
});
const records = [
  rec("a", "2026-10-01"),
  rec("b", "2026-11-01", { evolution: "Estável" }),
  rec("c", "2026-11-10"),
  rec("x", "2026-11-11", { studentId: "s2" }),
];

describe("relatório de histórico", () => {
  it("escola nunca recebe observações clínicas", () => {
    const r = buildHistoryReport(student, records, "escola");
    expect(r.sessions.every((s) => s.observations === undefined)).toBe(true);
  });
  it("família recebe observações", () => {
    expect(buildHistoryReport(student, records, "familia").sessions[0]?.observations).toBe(
      "Obs clínica",
    );
  });
  it("filtra por período e pelo aluno, e conta evoluções", () => {
    const r = buildHistoryReport(student, records, "familia", { from: "2026-11-01" });
    expect(r.totals).toEqual({ sessions: 2, advanced: 1, stable: 1, attention: 0 });
    expect(r.period).toEqual({ from: "2026-11-01", to: "2026-11-10" });
    expect(r.recommendations).toEqual(["Passo c", "Passo b"]);
  });

  describe("respostas dos modelos", () => {
    const answer = { fieldId: "f1", label: "Como chegou hoje?", values: ["Tranquilo"] };
    const withAnswers = [
      rec("a", "2026-10-01", {
        templateAnswers: [answer, { fieldId: "f2", label: "Vazia", values: [] }],
      }),
    ];
    const anamnesis = {
      studentId: "s1",
      specialty: "Psicologia",
      mainComplaint: "",
      referral: "",
      gestation: "",
      development: "",
      health: "",
      family: "",
      school: "",
      expectations: "",
      updatedAt: "2026-09-01",
      templateAnswers: [{ fieldId: "q1", label: "Sono", values: ["Regular"] }],
    } as Anamnesis;
    const all = { consented: true, includeAnamnesis: true, includeEvolution: true, anamnesis };

    it("inclui anamnese e evolução para família e escola quando há consentimento", () => {
      for (const audience of ["familia", "escola"] as const) {
        const r = buildHistoryReport(student, withAnswers, audience, {}, all);
        expect(r.anamnesis?.answers).toEqual(anamnesis.templateAnswers);
        expect(r.sessions[0]?.answers).toEqual([answer]);
      }
    });
    it("sem consentimento vigente nenhuma resposta entra", () => {
      const r = buildHistoryReport(
        student,
        withAnswers,
        "escola",
        {},
        { ...all, consented: false },
      );
      expect(r.anamnesis).toBeNull();
      expect(r.sessions[0]?.answers).toBeUndefined();
    });
    it("respeita o que o profissional desmarcou e não usa anamnese de outro aluno", () => {
      const r = buildHistoryReport(
        student,
        withAnswers,
        "familia",
        {},
        { ...all, includeEvolution: false },
      );
      expect(r.sessions[0]?.answers).toBeUndefined();
      expect(r.anamnesis).not.toBeNull();
      const other = buildHistoryReport(
        student,
        withAnswers,
        "familia",
        {},
        { ...all, anamnesis: { ...anamnesis, studentId: "s2" } },
      );
      expect(other.anamnesis).toBeNull();
    });
    it("escola exige o consentimento de compartilhamento; família, o de tratamento", () => {
      expect(answersConsentPurpose("escola")).toBe("escola");
      expect(answersConsentPurpose("familia")).toBe("tratamento");
      expect(defaultAnswerChoice("escola").includeAnamnesis).toBe(false);
    });
    it("sem a opção de respostas o relatório segue como antes", () => {
      const r = buildHistoryReport(student, withAnswers, "familia");
      expect(r.anamnesis).toBeNull();
      expect(r.sessions[0]?.answers).toBeUndefined();
    });
  });
});
