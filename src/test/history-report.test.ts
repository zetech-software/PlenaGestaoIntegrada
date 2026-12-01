import { describe, expect, it } from "vitest";
import { buildHistoryReport } from "@/services/history-export";
import type { RecordEntry } from "@/types/record";
import type { Student } from "@/types/student";

const student = { id: "s1", name: "Lucas", guardian: "Marina", school: "Escola Sol", grade: "3º ano" } as Student;
const rec = (id: string, date: string, extra: Partial<RecordEntry> = {}): RecordEntry => ({
  id, studentId: "s1", date, specialty: "Psicologia", objectives: "Atenção", activities: "Jogo",
  observations: "Obs clínica", evolution: "Avançou", nextSteps: `Passo ${id}`, ...extra,
});
const records = [rec("a", "2026-10-01"), rec("b", "2026-11-01", { evolution: "Estável" }), rec("c", "2026-11-10"), rec("x", "2026-11-11", { studentId: "s2" })];

describe("relatório de histórico", () => {
  it("escola nunca recebe observações clínicas", () => {
    const r = buildHistoryReport(student, records, "escola");
    expect(r.sessions.every((s) => s.observations === undefined)).toBe(true);
  });
  it("família recebe observações", () => {
    expect(buildHistoryReport(student, records, "familia").sessions[0]?.observations).toBe("Obs clínica");
  });
  it("filtra por período e pelo aluno, e conta evoluções", () => {
    const r = buildHistoryReport(student, records, "familia", { from: "2026-11-01" });
    expect(r.totals).toEqual({ sessions: 2, advanced: 1, stable: 1, attention: 0 });
    expect(r.period).toEqual({ from: "2026-11-01", to: "2026-11-10" });
    expect(r.recommendations).toEqual(["Passo c", "Passo b"]);
  });
});
