import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import {
  studentPatchToRow,
  studentDraftToRow,
  sessionToRow,
  sessionFromRow,
  recordToRow,
} from "@/services/clinical-mappers";
import { clinicalFilePath, FILE_URL_SECONDS } from "@/services/clinical-files";
import { packageBalance } from "@/services/session-service";
import type { Tables } from "@/integrations/supabase/types";
const studentId = "00000000-0000-4000-8000-100000000001";
const tenant = "00000000-0000-4000-8000-00000000a001";
describe("persistência clínica", () => {
  it("salva alergias, intolerâncias, convulsões e contato de emergência", () => {
    expect(
      studentPatchToRow({
        allergies: "Amendoim",
        foodIntolerances: "Lactose",
        seizureHistory: "Histórico fictício",
        emergencyName: "Responsável",
        emergencyPhone: "11999999999",
        healthNotes: "Acompanhamento",
      }),
    ).toEqual({
      allergies: "Amendoim",
      food_intolerances: "Lactose",
      seizure_history: "Histórico fictício",
      emergency_name: "Responsável",
      emergency_phone: "11999999999",
      health_notes: "Acompanhamento",
    });
  });
  it("salva pacote de 12 horas sem sobrescrever outros campos", () => {
    expect(studentPatchToRow({ packageHours: 12 })).toEqual({ package_hours: 12 });
    expect(studentPatchToRow({ packageHours: undefined })).toEqual({ package_hours: null });
  });
  it("sessão conjunta preserva segundo profissional ao gravar e reler", () => {
    const draft = {
      studentId,
      therapistId: "a",
      secondTherapistId: "b",
      date: "2026-12-05",
      start: "10:00",
      duration: 45,
      type: "Sessão conjunta — dois profissionais",
    };
    const row = sessionToRow(draft);
    expect(row.second_therapist_id).toBe("b");
    const read = sessionFromRow({
      ...row,
      id: "s",
      status: "Confirmado",
      start: "10:00:00",
      tenant_id: tenant,
      created_at: "",
      updated_at: "",
    } as Tables<"sessions">);
    expect(read).toEqual({ ...draft, id: "s", status: "Confirmado" });
  });
  it("sessão conjunta de 45 minutos debita uma vez do pacote de 12h", () => {
    expect(
      packageBalance(
        12,
        [
          {
            id: "s",
            studentId,
            therapistId: "a",
            secondTherapistId: "b",
            date: "2026-12-05",
            start: "10:00",
            duration: 45,
            type: "Conjunta",
            status: "Realizado",
          },
        ],
        studentId,
      )?.remaining,
    ).toBe(675);
  });
  it("foto e anexo usam caminho privado com clínica e aluno", () => {
    expect(clinicalFilePath(tenant, studentId, "arquivo.pdf")).toBe(
      `${tenant}/${studentId}/arquivo.pdf`,
    );
    expect(() => clinicalFilePath(tenant, studentId, "../arquivo.pdf")).toThrow();
    expect(FILE_URL_SECONDS).toBe(300);
  });
  it("novo aluno não grava data URL nem URL pública no cadastro", () => {
    const row = studentDraftToRow({
      name: "Teste",
      birthDate: "2017-04-12",
      school: "",
      grade: "",
      guardian: "Família",
      relationship: "Mãe",
      phone: "",
      email: "",
      notes: "",
      status: "Ativo",
      photo: "data:image/png;base64,AA",
    });
    expect(row).not.toHaveProperty("photo");
    expect(row).not.toHaveProperty("photo_path");
  });
  it("observações opcionais permanecem vazias na gravação do prontuário", () => {
    expect(
      recordToRow({
        studentId,
        date: "2026-12-05",
        specialty: "Psicologia",
        objectives: "Objetivo fictício",
        activities: "",
        observations: "",
        evolution: "Estável",
        nextSteps: "",
      }).observations,
    ).toBe("");
  });
});
