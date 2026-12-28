import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { FinanceProvider } from "@/hooks/use-finance";
import { PlansProvider } from "@/hooks/use-plans";
import { RecordsProvider } from "@/hooks/use-records";
import { SessionsProvider } from "@/hooks/use-sessions";
import { StudentsProvider } from "@/hooks/use-students";
import {
  CloudStudentService,
  CloudSessionService,
  CloudRecordService,
} from "@/services/clinical-cloud";
import { CloudPlanService } from "@/services/plan-cloud";
import { CloudFinanceService } from "@/services/finance-cloud";
import { demoPlans } from "@/data/demo-plans";
import { demoCharges } from "@/data/demo-charges";
import { demoStudents } from "@/data/demo-students";
import { demoSessions } from "@/data/demo-sessions";
import { demoTherapists } from "@/data/demo-therapists";
import { demoAnamneses, demoRecords } from "@/data/demo-records";
import { Route } from "@/routes/relatorios";

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ role: "admin", assigned: [] }),
}));

vi.mock("@/hooks/use-therapists", () => ({
  useTherapists: () => ({ therapists: demoTherapists }),
}));
vi.mock("@/services/clinical-files", () => ({
  listAttachments: async () => [],
  addAttachment: vi.fn(),
  removeAttachment: vi.fn(),
}));
beforeEach(() => {
  vi.spyOn(CloudStudentService.prototype, "list").mockResolvedValue(demoStudents);
  vi.spyOn(CloudSessionService.prototype, "list").mockResolvedValue(demoSessions);
  vi.spyOn(CloudSessionService.prototype, "listBlocks").mockResolvedValue([]);
  vi.spyOn(CloudRecordService.prototype, "listAnamneses").mockResolvedValue(demoAnamneses);
  vi.spyOn(CloudRecordService.prototype, "listRecords").mockResolvedValue(demoRecords);
  vi.spyOn(CloudPlanService.prototype, "list").mockResolvedValue(demoPlans);
  vi.spyOn(CloudFinanceService.prototype, "list").mockResolvedValue(demoCharges);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
function renderReports() {
  const Page = Route.options.component as () => React.JSX.Element;
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <StudentsProvider>
        <SessionsProvider>
          <RecordsProvider>
            <PlansProvider>
              <FinanceProvider>
                <Page />
              </FinanceProvider>
            </PlansProvider>
          </RecordsProvider>
        </SessionsProvider>
      </StudentsProvider>
    </QueryClientProvider>,
  );
}
describe("página de relatórios", () => {
  it("mostra a frequência por terapeuta e o cabeçalho de impressão com a marca Plena", async () => {
    renderReports();
    await waitFor(() => expect(screen.getAllByText("Marina Duarte").length).toBeGreaterThan(0));
    expect(screen.getAllByText("Rafael Nogueira")[0]).toBeTruthy();
    expect(screen.getAllByText("Plena Gestão Integrada").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Exportar PDF/ })).toBeTruthy();
  });
  it("mostra carregamento e bloqueia a exportação até os dados chegarem", async () => {
    renderReports();
    expect(screen.getByRole("status").textContent).toMatch(/Carregando/);
    expect(
      (screen.getByRole("button", { name: /Exportar PDF/ }) as HTMLButtonElement).disabled,
    ).toBe(true);
    await waitFor(() => expect(screen.getAllByText("Marina Duarte").length).toBeGreaterThan(0));
    expect(screen.queryByRole("status")).toBeNull();
    expect(
      (screen.getByRole("button", { name: /Exportar PDF/ }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });
  it("bloqueia a exportação com período inválido", async () => {
    renderReports();
    await waitFor(() => expect(screen.getAllByText("Marina Duarte").length).toBeGreaterThan(0));
    const to = screen.getByLabelText("Até");
    fireEvent.change(to, { target: { value: "2026-10-01" } });
    expect(screen.getByRole("alert").textContent).toMatch(/anterior/);
    expect(
      (screen.getByRole("button", { name: /Exportar PDF/ }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});
