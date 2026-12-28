import { describe, expect, it, vi, beforeEach } from "vitest";
const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { CloudWaitlistService, waitlistFromRow } from "@/services/waitlist-cloud";
const draft = {
  studentId: "student",
  therapistId: "therapist",
  date: "2026-12-08",
  start: "14:00",
  duration: 45,
  type: "Fonoaudiologia",
};
describe("persistent waitlist scheduling", () => {
  beforeEach(() => vi.clearAllMocks());
  it("saves sessions and completes waiting entry through one atomic request", async () => {
    rpc.mockResolvedValue({ error: null });
    await new CloudWaitlistService().schedule("entry", [draft]);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("schedule_waitlist_entry", {
      _entry_id: "entry",
      _sessions: [
        {
          student_id: "student",
          therapist_id: "therapist",
          date: "2026-12-08",
          start: "14:00",
          duration: 45,
          type: "Fonoaudiologia",
          second_therapist_id: null,
        },
      ],
    });
  });
  it("does not conclude a waiting request when the time is occupied", async () => {
    rpc.mockResolvedValue({ error: { code: "23P01" } });
    await expect(new CloudWaitlistService().schedule("entry", [draft])).rejects.toThrow(
      "Este horário já está ocupado.",
    );
    expect(rpc).toHaveBeenCalledTimes(1);
  });
  it("reads saved student, date, preference and status", () => {
    expect(
      waitlistFromRow({
        id: "entry",
        student_id: "student",
        specialty: "Fonoaudiologia",
        period: "Tarde",
        notes: "Preferência",
        status: "Aguardando",
        created_on: "2026-12-05",
        tenant_id: "clinic",
        created_at: "",
        updated_at: "",
      }),
    ).toMatchObject({
      studentId: "student",
      createdOn: "2026-12-05",
      period: "Tarde",
      status: "Aguardando",
    });
  });
});
