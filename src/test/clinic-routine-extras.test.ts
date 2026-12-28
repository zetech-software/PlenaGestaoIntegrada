import { describe, expect, it } from "vitest";
import { DemoSessionService, packageBalance } from "@/services/session-service";
import { validateAttachment } from "@/services/attachment-service";
import { validateRecord } from "@/services/record-service";
import { validatePlan } from "@/services/plan-service";
import { historyMessage } from "@/services/history-export";
import { validatePhoto } from "@/services/student-service";
import { demoStudents } from "@/data/demo-students";
import type { Session } from "@/types/session";

const draft = {
  studentId: "1",
  therapistId: "t1",
  date: "2026-12-10",
  start: "09:00",
  duration: 45,
  type: "Atendimento individual",
};

describe("travas de agenda", () => {
  it("impede agendar o profissional dentro do período travado", async () => {
    const service = new DemoSessionService([]);
    await service.addBlock({
      therapistId: "t1",
      startDate: "2026-12-08",
      endDate: "2026-12-12",
      reason: "Férias",
    });
    await expect(service.create(draft)).rejects.toThrow(/travada/);
  });
  it("permite outro profissional e datas fora do período", async () => {
    const service = new DemoSessionService([]);
    await service.addBlock({
      therapistId: "t1",
      startDate: "2026-12-08",
      endDate: "2026-12-12",
      reason: "",
    });
    await expect(service.create({ ...draft, therapistId: "t2" })).resolves.toBeDefined();
    await expect(service.create({ ...draft, date: "2026-12-13" })).resolves.toBeDefined();
  });
  it("trava também o segundo profissional da sessão conjunta", async () => {
    const service = new DemoSessionService([]);
    await service.addBlock({
      therapistId: "t2",
      startDate: "2026-12-10",
      endDate: "2026-12-10",
      reason: "",
    });
    await expect(
      service.create({
        ...draft,
        type: "Sessão conjunta — dois profissionais",
        secondTherapistId: "t2",
      }),
    ).rejects.toThrow(/travada/);
  });
});

describe("saldo do pacote", () => {
  const s = (status: Session["status"], duration = 60): Session => ({
    ...draft,
    id: Math.random().toString(),
    duration,
    status,
  });
  it("desconta só as presenças confirmadas (Realizado)", () => {
    const b = packageBalance(12, [s("Realizado"), s("Realizado"), s("Faltou"), s("Pendente")], "1");
    expect(b?.remaining).toBe(10 * 60);
  });
  it("sem pacote não há saldo", () => {
    expect(packageBalance(undefined, [], "1")).toBeNull();
  });
});

describe("anexos e foto", () => {
  it("aceita só PDF", () => {
    expect(
      validateAttachment({ name: "laudo.pdf", type: "application/pdf", size: 1000 }),
    ).toBeNull();
    expect(validateAttachment({ name: "foto.png", type: "image/png", size: 1000 })).not.toBeNull();
  });
  it("aceita foto JPG e recusa outros formatos", () => {
    expect(validatePhoto({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(validatePhoto({ type: "application/pdf", size: 1000 })).not.toBeNull();
  });
});

describe("campos opcionais", () => {
  it("registro de sessão sem observações é aceito", () => {
    expect(
      validateRecord({
        studentId: "1",
        date: "2026-01-10",
        specialty: "Psicologia",
        objectives: "Objetivo da sessão",
        activities: "",
        observations: "",
        evolution: "Estável",
        nextSteps: "",
      }),
    ).toBeNull();
  });
  it("plano sem resumo é aceito", () => {
    expect(
      validatePlan({
        studentId: "1",
        kind: "PEI",
        title: "Plano",
        specialty: "Psicologia",
        startDate: "2026-01-01",
        reviewDate: "2026-06-01",
        status: "Ativo",
        summary: "",
        goals: [
          { description: "Meta de teste ok", strategy: "", deadline: "2026-03-01", progress: 0 },
        ],
      } as never),
    ).toBeNull();
  });
});

describe("histórico para a escola", () => {
  it("não leva observações clínicas", () => {
    const student = demoStudents[0]!;
    const text = historyMessage(
      student,
      [
        {
          id: "r",
          studentId: student.id,
          date: "2026-01-10",
          specialty: "Psicologia",
          objectives: "Atenção",
          activities: "",
          observations: "Dado sensível",
          evolution: "Avançou",
          nextSteps: "",
        },
      ],
      "escola",
    );
    expect(text).toContain("Atenção");
    expect(text).not.toContain("Dado sensível");
  });
});
