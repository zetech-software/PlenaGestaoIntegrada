import { describe, expect, it, vi } from "vitest";
const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { checkInSession } from "@/services/attendance-service";
import { packageBalance } from "@/services/session-service";
import type { Session } from "@/types/session";
const session: Session = {
  id: "session",
  studentId: "student",
  therapistId: "a",
  secondTherapistId: "b",
  date: "2026-12-05",
  start: "10:00",
  duration: 45,
  type: "Conjunta",
  status: "Realizado",
};
describe("presença e pacotes", () => {
  it("presença de 45 minutos desconta uma vez do pacote de 12 horas mesmo com dois profissionais", () => {
    expect(packageBalance(12, [session], "student")).toMatchObject({ used: 45, remaining: 675 });
  });
  it("falta não desconta aulas", () => {
    expect(packageBalance(12, [{ ...session, status: "Faltou" }], "student")).toMatchObject({
      used: 0,
      remaining: 720,
    });
  });
  it("corrigir presença para falta devolve os 45 minutos", () => {
    const before = packageBalance(12, [session], "student");
    const after = packageBalance(12, [{ ...session, status: "Faltou" }], "student");
    expect((after?.remaining ?? 0) - (before?.remaining ?? 0)).toBe(45);
  });
  it("reler a mesma presença mantém o saldo sem novo desconto", () => {
    expect(packageBalance(12, [session], "student")?.remaining).toBe(675);
    expect(packageBalance(12, [{ ...session }], "student")?.remaining).toBe(675);
  });
  it("envia confirmação e justificativa em uma operação", async () => {
    rpc.mockResolvedValue({ error: null });
    await checkInSession("session", "Faltou", " Justificativa ");
    expect(rpc).toHaveBeenCalledWith("check_in_session", {
      _session_id: "session",
      _status: "Faltou",
      _note: "Justificativa",
    });
  });
  it("recusa gravação quando não há acesso", async () => {
    rpc.mockResolvedValue({ error: { message: "private detail" } });
    await expect(checkInSession("other-clinic", "Realizado")).rejects.toThrow(
      "Nenhuma alteração foi salva.",
    );
  });
});
