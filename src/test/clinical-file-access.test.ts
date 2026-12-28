import { beforeEach, describe, expect, it, vi } from "vitest";
const { download, from } = vi.hoisted(() => {
  const download = vi.fn();
  return { download, from: vi.fn(() => ({ download })) };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { storage: { from } } }));
import { downloadClinicalFile } from "@/services/clinical-files";

describe("clinical file access", () => {
  beforeEach(() => vi.clearAllMocks());
  it("downloads using authenticated storage rather than issuing bearer links", async () => {
    const file = new Blob(["%PDF-1.7"], { type: "application/pdf" });
    download.mockResolvedValue({ data: file, error: null });
    expect(await downloadClinicalFile("student-attachments", "clinic/student/report.pdf")).toBe(
      file,
    );
    expect(from).toHaveBeenCalledWith("student-attachments");
    expect(download).toHaveBeenCalledWith("clinic/student/report.pdf");
  });
  it("checks permissions again after access is revoked", async () => {
    download.mockResolvedValueOnce({ data: new Blob(["photo"]), error: null });
    download.mockResolvedValueOnce({ data: null, error: { message: "internal detail" } });
    await downloadClinicalFile("student-photos", "clinic/student/photo.png");
    await expect(
      downloadClinicalFile("student-photos", "clinic/student/photo.png"),
    ).rejects.toThrow("Você não tem acesso ao arquivo ou ele não está disponível.");
    expect(download).toHaveBeenCalledTimes(2);
  });
});
