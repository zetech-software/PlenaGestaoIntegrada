import { beforeEach, describe, expect, it, vi } from "vitest";
const { from, rpc } = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from, rpc } }));
import { CloudClinicService, emptyClinic } from "@/services/clinic-cloud";

const clinic = {
  name: "Clínica Fictícia",
  document: "00.000.000/0000-00",
  responsible: "Responsável fictício",
  phone: "",
  email: "",
  address: "Rua de teste, 10",
  city: "Cidade de teste / SP",
};
function builder(result: unknown) {
  return {
    select: vi.fn().mockReturnThis(),
    upsert: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue(result),
    single: vi.fn().mockResolvedValue(result),
  };
}
describe("cadastro fiscal compartilhado por clínica", () => {
  beforeEach(() => vi.clearAllMocks());
  it("grava todos os dados fiscais na clínica identificada pela conta", async () => {
    const query = builder({ data: clinic, error: null });
    from.mockReturnValue(query);
    rpc.mockResolvedValue({ data: "tenant-a", error: null });
    expect(await new CloudClinicService().save({ ...clinic, name: ` ${clinic.name} ` })).toEqual(
      clinic,
    );
    expect(rpc).toHaveBeenCalledWith("current_tenant_id");
    expect(from).toHaveBeenCalledWith("clinic_settings");
    expect(query.upsert).toHaveBeenCalledWith(
      { ...clinic, tenant_id: "tenant-a" },
      { onConflict: "tenant_id" },
    );
  });
  it("um novo serviço lê os dados persistidos, sem depender do armazenamento do navegador", async () => {
    from.mockReturnValue(builder({ data: clinic, error: null }));
    expect(await new CloudClinicService().load()).toEqual(clinic);
  });
  it("uma clínica sem cadastro começa vazia, sem dados de outra clínica", async () => {
    from.mockReturnValue(builder({ data: null, error: null }));
    expect(await new CloudClinicService().load()).toEqual(emptyClinic);
  });
  it("não grava sem uma clínica vinculada à conta", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    await expect(new CloudClinicService().save(clinic)).rejects.toThrow("identificar a clínica");
    expect(from).not.toHaveBeenCalled();
  });
  it("não anuncia sucesso quando a gravação falha", async () => {
    rpc.mockResolvedValue({ data: "tenant-a", error: null });
    from.mockReturnValue(builder({ data: null, error: { message: "denied" } }));
    await expect(new CloudClinicService().save(clinic)).rejects.toThrow("Não foi possível salvar");
  });
  it("não trata falha de leitura como cadastro vazio", async () => {
    from.mockReturnValue(builder({ data: null, error: { message: "offline" } }));
    await expect(new CloudClinicService().load()).rejects.toThrow("Não foi possível carregar");
  });
  it("mantém a exigência de nome com pelo menos dois caracteres", async () => {
    await expect(new CloudClinicService().save({ ...clinic, name: " A " })).rejects.toThrow(
      "Informe o nome",
    );
    expect(from).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });
});
